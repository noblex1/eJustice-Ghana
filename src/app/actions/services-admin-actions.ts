"use server";

/**
 * Service administration actions (§4, §8, §12) — case types, statutory
 * fees, featured listings and the service-charge configuration.
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes every mutation
 * through src/lib/supabase/services-db.ts (0010/0011 schema); otherwise
 * the demo JSON store is used. Permission checks (admin role) are
 * shared by both modes.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { writeAudit, notifyMany } from "@/lib/audit";
import { getServiceConfig } from "@/lib/queries/services";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getCaseTypeSb,
  upsertCaseTypeSb,
  setCaseTypeActiveSb,
  saveServiceConfigSb,
  getLawyerListingSb,
  setLawyerFeaturedSb,
} from "@/lib/supabase/services-db";
import type { ActionState } from "@/lib/action-state";
import type { CaseTypeInfoField, CaseTypeConfig, LawyerListing, ServiceConfig } from "@/lib/types";

function errorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** "Civil claim — debt recovery" -> "civil-claim-debt-recovery" */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/* ------------------------------------------------------------------ */
/* Case types & statutory fees (§4)                                     */

const requiredInfoFieldSchema = z.object({
  key: z.string().trim().min(1),
  label: z.string().trim().min(1),
  type: z.enum(["text", "textarea", "number"]).default("text"),
  required: z.boolean().default(false),
});

const caseTypeSchema = z.object({
  id: z.string().trim().max(80).optional(),
  name: z.string().trim().min(3, "Enter the case type name").max(160),
  category: z.string().trim().min(2, "Enter a category").max(80),
  description: z.string().trim().min(10, "Add a short client-facing description").max(2000),
  applicableCourt: z.string().trim().min(3, "Enter the applicable court").max(120),
  statutoryFee: z.coerce.number().min(0, "The statutory fee cannot be negative"),
  serviceCharge: z.coerce.number().min(0, "The service charge cannot be negative"),
  requiredDocuments: z.array(z.string().trim().min(1)).optional(),
  requiredInfo: z.array(z.union([requiredInfoFieldSchema, z.string()])).optional(),
});

/**
 * Tolerant parsing of required extra-information fields: accepts prebuilt
 * objects from the client island, or simple "Label|type|required" lines.
 */
function parseRequiredInfo(value: (CaseTypeInfoField | string)[] | undefined): CaseTypeInfoField[] {
  if (!value) return [];
  const out: CaseTypeInfoField[] = [];
  for (const raw of value.slice(0, 30)) {
    if (typeof raw === "string") {
      const line = raw.trim();
      if (!line) continue;
      const [label = "", type = "text", requiredFlag = ""] = line.split("|").map((p) => p.trim());
      if (!label) continue;
      const fieldType = ["text", "textarea", "number"].includes(type)
        ? (type as CaseTypeInfoField["type"])
        : "text";
      out.push({
        key: slugify(label).replace(/-/g, "_"),
        label,
        type: fieldType,
        required: requiredFlag.toLowerCase() === "required",
      });
    } else {
      out.push({
        key: raw.key?.trim() || slugify(raw.label).replace(/-/g, "_"),
        label: raw.label.trim(),
        type: ["text", "textarea", "number"].includes(raw.type) ? raw.type : "text",
        required: raw.required === true,
      });
    }
  }
  return out;
}

function parseDocuments(value: string[] | string | undefined): string[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : value.split(/\r?\n/);
  return list.map((d) => d.trim()).filter(Boolean).slice(0, 30);
}

export async function saveCaseTypeAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("admin");
  const parsed = caseTypeSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the case type details.", fieldErrors: errorsOf(parsed.error) };
  }
  const data = parsed.data;

  if (isSupabaseDataMode()) {
    let caseTypeId: string;
    let existing: CaseTypeConfig | undefined;

    if (data.id) {
      existing = await getCaseTypeSb(data.id);
      if (!existing) return { error: "Case type not found." };
      caseTypeId = existing.id;
    } else {
      const slug = slugify(data.name) || `case-type-${Date.now()}`;
      if (await getCaseTypeSb(slug)) {
        return { error: `A case type with the id "${slug}" already exists.` };
      }
      caseTypeId = slug;
    }

    // Fee configuration is never deleted — only updated (audit keeps the trail).
    await upsertCaseTypeSb({
      id: caseTypeId,
      name: data.name,
      category: data.category,
      description: data.description,
      applicableCourt: data.applicableCourt,
      statutoryFee: data.statutoryFee,
      serviceCharge: data.serviceCharge,
      requiredDocuments: parseDocuments(data.requiredDocuments),
      requiredInfo: parseRequiredInfo(data.requiredInfo),
      // A new case type starts active; an existing one keeps its flag.
      active: existing ? existing.active : true,
    });

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "case_type.saved",
      targetType: "case_type",
      targetId: caseTypeId,
      detail: `${data.name} — statutory ${data.statutoryFee}, service ${data.serviceCharge}`,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/case-filing");
    return { ok: true, message: `Case type "${data.name}" saved.` };
  }

  return withDB((db) => {
    const now = new Date().toISOString();
    let caseType: CaseTypeConfig | undefined;

    if (data.id) {
      caseType = db.caseTypes.find((t) => t.id === data.id);
      if (!caseType) return { error: "Case type not found." };
    } else {
      const slug = slugify(data.name) || `case-type-${Date.now()}`;
      if (db.caseTypes.some((t) => t.id === slug)) {
        return { error: `A case type with the id "${slug}" already exists.` };
      }
      caseType = {
        id: slug,
        name: data.name,
        category: data.category,
        description: data.description,
        applicableCourt: data.applicableCourt,
        statutoryFee: data.statutoryFee,
        serviceCharge: data.serviceCharge,
        requiredDocuments: [],
        requiredInfo: [],
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      db.caseTypes.push(caseType);
    }

    // Fee configuration is never deleted — only updated (audit keeps the trail).
    caseType.name = data.name;
    caseType.category = data.category;
    caseType.description = data.description;
    caseType.applicableCourt = data.applicableCourt;
    caseType.statutoryFee = data.statutoryFee;
    caseType.serviceCharge = data.serviceCharge;
    caseType.requiredDocuments = parseDocuments(data.requiredDocuments);
    caseType.requiredInfo = parseRequiredInfo(data.requiredInfo);
    caseType.updatedAt = now;

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "case_type.saved",
      targetType: "case_type",
      targetId: caseType.id,
      detail: `${caseType.name} — statutory ${caseType.statutoryFee}, service ${caseType.serviceCharge}`,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/case-filing");
    return { ok: true, message: `Case type "${caseType.name}" saved.` };
  });
}

export async function saveCaseTypeStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return saveCaseTypeAction({
    id: String(formData.get("id") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    applicableCourt: String(formData.get("applicableCourt") ?? ""),
    statutoryFee: String(formData.get("statutoryFee") ?? "0"),
    serviceCharge: String(formData.get("serviceCharge") ?? "0"),
    requiredDocuments: String(formData.get("requiredDocuments") ?? ""),
    requiredInfo: String(formData.get("requiredInfo") ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
  });
}

const toggleSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export async function toggleCaseTypeAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("admin");
  const parsed = toggleSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid request." };

  if (isSupabaseDataMode()) {
    const caseType = await getCaseTypeSb(parsed.data.id);
    if (!caseType) return { error: "Case type not found." };
    await setCaseTypeActiveSb(caseType.id, parsed.data.active);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: parsed.data.active ? "case_type.activated" : "case_type.deactivated",
      targetType: "case_type",
      targetId: caseType.id,
      detail: caseType.name,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/case-filing");
    return { ok: true, message: parsed.data.active ? "Case type activated." : "Case type deactivated." };
  }

  return withDB((db) => {
    const caseType = db.caseTypes.find((t) => t.id === parsed.data.id);
    if (!caseType) return { error: "Case type not found." };
    caseType.active = parsed.data.active;
    caseType.updatedAt = new Date().toISOString();
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: parsed.data.active ? "case_type.activated" : "case_type.deactivated",
      targetType: "case_type",
      targetId: caseType.id,
      detail: caseType.name,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/case-filing");
    return { ok: true, message: parsed.data.active ? "Case type activated." : "Case type deactivated." };
  });
}

export async function toggleCaseTypeStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return toggleCaseTypeAction({
    id: String(formData.get("id") ?? ""),
    active: String(formData.get("active") ?? "") === "true",
  });
}

/* Service charges (§12) ---------------------------------------------- */

const serviceConfigSchema = z.object({
  assistanceServiceCharge: z.coerce.number().min(0, "The charge cannot be negative"),
  featuredLawyerPrice: z.coerce.number().min(0, "The price cannot be negative"),
  featuredDurationDays: z.coerce.number().int().min(1, "At least 1 day").max(365, "At most 365 days"),
});

export async function saveServiceConfigAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("admin");
  const parsed = serviceConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the service charges.", fieldErrors: errorsOf(parsed.error) };
  }

  if (isSupabaseDataMode()) {
    await saveServiceConfigSb(parsed.data, user.id);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "service_config.saved",
      targetType: "service_config",
      targetId: "default",
      detail: `assistance ${parsed.data.assistanceServiceCharge}, featured ${parsed.data.featuredLawyerPrice}/${parsed.data.featuredDurationDays}d`,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/portal/assistance/new");
    revalidatePath("/portal/lawyer/featured");
    return { ok: true, message: "Service charges updated." };
  }

  return withDB((db) => {
    const config: ServiceConfig = db.serviceConfig ?? {
      id: "default",
      assistanceServiceCharge: 0,
      featuredLawyerPrice: 0,
      featuredDurationDays: 30,
      updatedAt: new Date().toISOString(),
    };
    config.assistanceServiceCharge = parsed.data.assistanceServiceCharge;
    config.featuredLawyerPrice = parsed.data.featuredLawyerPrice;
    config.featuredDurationDays = parsed.data.featuredDurationDays;
    config.updatedAt = new Date().toISOString();
    db.serviceConfig = config;

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "service_config.saved",
      targetType: "service_config",
      targetId: "default",
      detail: `assistance ${config.assistanceServiceCharge}, featured ${config.featuredLawyerPrice}/${config.featuredDurationDays}d`,
    });
    revalidatePath("/portal/admin/case-types");
    revalidatePath("/portal/assistance/new");
    revalidatePath("/portal/lawyer/featured");
    return { ok: true, message: "Service charges updated." };
  });
}

export async function saveServiceConfigStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return saveServiceConfigAction({
    assistanceServiceCharge: String(formData.get("assistanceServiceCharge") ?? "0"),
    featuredLawyerPrice: String(formData.get("featuredLawyerPrice") ?? "0"),
    featuredDurationDays: String(formData.get("featuredDurationDays") ?? "30"),
  });
}

/* Featured listings (§8) — manual admin override ---------------------- */

const featuredManageSchema = z.object({
  listingId: z.string().min(1),
  action: z.enum(["activate", "remove"]),
  days: z.coerce.number().int().min(1).max(365).optional(),
});

export async function manageFeaturedListingAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("admin");
  const parsed = featuredManageSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the featured listing request.", fieldErrors: errorsOf(parsed.error) };
  }
  // Duration default comes from the dual-mode service configuration
  // (Supabase mode routes this through getServiceConfigSb). Hoisted so
  // the synchronous demo `withDB` callback can use it too.
  const defaultFeaturedDays = (await getServiceConfig()).featuredDurationDays;

  if (isSupabaseDataMode()) {
    const listing = await getLawyerListingSb(parsed.data.listingId);
    if (!listing) return { error: "Lawyer listing not found." };

    if (parsed.data.action === "activate") {
      const days = parsed.data.days ?? defaultFeaturedDays;
      const until = new Date();
      until.setDate(until.getDate() + days);
      // Manual comp — no payment record is created; an existing payment
      // link is left untouched, exactly as the demo store does.
      await setLawyerFeaturedSb(listing.id, {
        featuredUntil: until.toISOString(),
        featuredPaymentId: listing.featuredPaymentId ?? null,
      });
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "featured.activated",
        targetType: "lawyer_listing",
        targetId: listing.id,
        detail: `${listing.fullName} — featured until ${until.toISOString()} (${days} days, manual)`,
      });
      if (listing.userId) {
        notifyMany(
          [listing.userId],
          "Listing featured",
          "Your listing is now featured in the public directory.",
          "/portal/lawyer/featured",
        );
      }
      revalidatePath("/portal/admin/featured");
      revalidatePath("/portal/lawyer/featured");
      revalidatePath("/lawyers");
      return { ok: true, message: `${listing.fullName} is featured until ${until.toLocaleDateString("en-GB")}.` };
    }

    await setLawyerFeaturedSb(listing.id, {
      featuredUntil: null,
      featuredPaymentId: null,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "featured.removed",
      targetType: "lawyer_listing",
      targetId: listing.id,
      detail: listing.fullName,
    });
    if (listing.userId) {
      notifyMany(
        [listing.userId],
        "Featured listing removed",
        "Your listing is no longer featured in the public directory.",
        "/portal/lawyer/featured",
      );
    }
    revalidatePath("/portal/admin/featured");
    revalidatePath("/portal/lawyer/featured");
    revalidatePath("/lawyers");
    return { ok: true, message: `${listing.fullName} removed from featured listings.` };
  }

  return withDB((db) => {
    const listing: LawyerListing | undefined = db.lawyers.find((l) => l.id === parsed.data.listingId);
    if (!listing) return { error: "Lawyer listing not found." };

    if (parsed.data.action === "activate") {
      const days = parsed.data.days ?? defaultFeaturedDays;
      const until = new Date();
      until.setDate(until.getDate() + days);
      listing.featuredUntil = until.toISOString();
      // Manual comp — no payment record is created.
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "featured.activated",
        targetType: "lawyer_listing",
        targetId: listing.id,
        detail: `${listing.fullName} — featured until ${listing.featuredUntil} (${days} days, manual)`,
      });
      if (listing.userId) {
        notifyMany(
          [listing.userId],
          "Listing featured",
          "Your listing is now featured in the public directory.",
          "/portal/lawyer/featured",
        );
      }
      revalidatePath("/portal/admin/featured");
      revalidatePath("/portal/lawyer/featured");
      revalidatePath("/lawyers");
      return { ok: true, message: `${listing.fullName} is featured until ${until.toLocaleDateString("en-GB")}.` };
    }

    listing.featuredUntil = undefined;
    listing.featuredPaymentId = undefined;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "featured.removed",
      targetType: "lawyer_listing",
      targetId: listing.id,
      detail: listing.fullName,
    });
    if (listing.userId) {
      notifyMany(
        [listing.userId],
        "Featured listing removed",
        "Your listing is no longer featured in the public directory.",
        "/portal/lawyer/featured",
      );
    }
    revalidatePath("/portal/admin/featured");
    revalidatePath("/portal/lawyer/featured");
    revalidatePath("/lawyers");
    return { ok: true, message: `${listing.fullName} removed from featured listings.` };
  });
}

export async function manageFeaturedListingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return manageFeaturedListingAction({
    listingId: String(formData.get("listingId") ?? ""),
    action: String(formData.get("action") ?? ""),
    days: String(formData.get("days") ?? "") || undefined,
  });
}
