"use server";

/**
 * Lawyer directory self-service actions (§7) — profile maintenance for
 * signed-in lawyers.
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes the mutation
 * through src/lib/supabase/services-db.ts (directories `lawyers` row
 * keyed by user_id); otherwise the demo JSON store is used. The profile
 * validation is shared by both modes.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { writeAudit } from "@/lib/audit";
import { REGIONS } from "@/lib/constants";
import { lawyerPracticeAreas } from "@/lib/queries";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getLawyerListingForUserSb,
  updateLawyerProfileSb,
} from "@/lib/supabase/services-db";
import type { ActionState } from "@/lib/action-state";
import type { LawyerListing, PracticeArea, Profile, Region } from "@/lib/types";

function errorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Empty strings -> undefined, so optional numbers stay optional. */
const optionalNumber = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce.number().int().min(0).max(70).optional(),
);

const lawyerProfileSchema = z.object({
  practice: z.string().trim().min(2, "Enter your firm or chambers name").max(160),
  region: z
    .string()
    .trim()
    .refine((r): r is Region => REGIONS.includes(r as Region), "Choose a valid region"),
  town: z.string().trim().min(2, "Enter your town or city").max(120),
  areas: z
    .array(z.string().trim())
    .min(1, "Choose at least one practice area")
    .refine(
      (arr) => arr.every((a) => lawyerPracticeAreas.includes(a as PracticeArea)),
      "Choose practice areas from the list",
    ),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
  contactAddress: z.string().trim().max(300).optional().or(z.literal("")),
  experienceYears: optionalNumber,
  bio: z.string().trim().max(2000, "Keep the biography under 2000 characters").optional().or(z.literal("")),
  /** Client island sends an array; a newline-separated string is also accepted. */
  qualifications: z
    .union([z.array(z.string()), z.string()])
    .optional(),
});

/** Normalises qualifications: array of strings, or newline-separated text. */
function normalizeQualifications(
  value: string[] | string | undefined,
): string[] | undefined {
  if (!value) return undefined;
  const list = Array.isArray(value) ? value : value.split(/\r?\n/);
  const cleaned = list.map((q) => q.trim()).filter(Boolean).slice(0, 20);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** The signed-in lawyer's directory listing, creating one on demand from
 *  the platform profile (registration is free; verification is official). */
function findOrCreateListing(db: { lawyers: LawyerListing[] }, user: Profile): LawyerListing {
  let listing = db.lawyers.find((l) => l.userId === user.id);
  if (listing) return listing;
  const now = new Date().toISOString();
  listing = {
    id: `lw-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    fullName: user.fullName,
    practice: "",
    region: "Greater Accra",
    town: "",
    areas: [],
    phone: user.phone,
    email: user.email,
    photoUrl: user.photoUrl,
    verification: "pending",
    createdAt: now,
  };
  db.lawyers.push(listing);
  return listing;
}

/* ------------------------------------------------------------------ */

export async function updateLawyerProfileAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("lawyer");
  const parsed = lawyerProfileSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the profile details.", fieldErrors: errorsOf(parsed.error) };
  }
  const data = parsed.data;
  const qualifications = normalizeQualifications(data.qualifications);

  if (isSupabaseDataMode()) {
    /* Supabase keeps the directories `lawyers` row keyed by user_id —
     * same field meanings as the demo LawyerListing. Only the profile
     * fields the form exposes are ever written (directory fields such
     * as practice/region/town/areas belong to the registration and
     * verification flow). Empty strings clear the column, matching the
     * demo store's `|| undefined` assignments. */
    const listing = await getLawyerListingForUserSb(user.id);
    await updateLawyerProfileSb(user.id, {
      bio: data.bio || null,
      qualifications: qualifications ?? [],
      experienceYears: data.experienceYears ?? null,
      contactAddress: data.contactAddress || null,
      phone: data.phone || null,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "lawyer.profile_updated",
      targetType: "lawyer_listing",
      targetId: listing?.id ?? user.id,
      detail: `${listing?.fullName ?? user.fullName} — ${data.practice}, ${data.town}`,
    });
    revalidatePath("/portal/lawyer/profile");
    revalidatePath("/lawyers");
    return { ok: true, message: "Professional profile saved." };
  }

  return withDB((db) => {
    const listing = findOrCreateListing(db, user);
    listing.practice = data.practice;
    listing.region = data.region;
    listing.town = data.town;
    listing.areas = data.areas as LawyerListing["areas"];
    listing.phone = data.phone || undefined;
    listing.contactAddress = data.contactAddress || undefined;
    listing.experienceYears = data.experienceYears;
    listing.bio = data.bio || undefined;
    listing.qualifications = qualifications;

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "lawyer.profile_updated",
      targetType: "lawyer_listing",
      targetId: listing.id,
      detail: `${listing.fullName} — ${data.practice}, ${data.town}`,
    });
    revalidatePath("/portal/lawyer/profile");
    revalidatePath("/lawyers");
    return { ok: true, message: "Professional profile saved." };
  });
}

/** useActionState wrapper — areas arrive as repeated form fields,
 *  qualifications as one textarea value (one credential per line). */
export async function updateLawyerProfileStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateLawyerProfileAction({
    practice: String(formData.get("practice") ?? ""),
    region: String(formData.get("region") ?? ""),
    town: String(formData.get("town") ?? ""),
    areas: formData.getAll("areas").map(String),
    phone: String(formData.get("phone") ?? ""),
    contactAddress: String(formData.get("contactAddress") ?? ""),
    experienceYears: String(formData.get("experienceYears") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    qualifications: String(formData.get("qualifications") ?? ""),
  });
}
