"use server";

import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/lib/action-state";
import type { LawyerListing } from "@/lib/types";

/** Plain form variant (discards the result). */
export async function markAllReadVoidAction(): Promise<void> {
  await markAllNotificationsReadAction();
}

export async function markAllNotificationsReadAction(): Promise<ActionState> {
  const user = await requireUser();
  return withDB((db) => {
    for (const n of db.notifications) {
      if (n.userId === user.id && !n.readAt) n.readAt = new Date().toISOString();
    }
    revalidatePath("/portal/notifications");
    return { ok: true };
  });
}

export async function markNotificationReadAction(): Promise<void> {
  await markAllNotificationsReadAction();
}

const MAX_PHOTO_BYTES = 400 * 1024; // matches the client-side compression
const PHOTO_PREFIX = "data:image/jpeg;base64,";

/**
 * Extended profile save: account details, optional public photo, and the
 * lawyer's directory fields (kept in sync with the public listing).
 */
export async function updateProfileStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return updateProfileAction(formData);
}

export async function updateProfileAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (fullName.length < 3) return { error: "Enter your full name." };

  const photo = String(formData.get("photoUrl") ?? "");
  let photoUrl: string | undefined;
  if (photo === "REMOVE") {
    photoUrl = undefined;
  } else if (photo.startsWith(PHOTO_PREFIX)) {
    const bytes = Math.floor((photo.length - PHOTO_PREFIX.length) * 0.75);
    if (bytes > MAX_PHOTO_BYTES) return { error: "The photo is too large — choose a smaller image." };
    photoUrl = photo;
  }

  // Lawyer directory fields (only honoured for practitioners).
  const isLawyer = user.role === "lawyer";
  const practice = String(formData.get("practice") ?? "").trim();
  const town = String(formData.get("town") ?? "").trim();
  const region = String(formData.get("region") ?? "").trim();
  const ghanaBarNumber = String(formData.get("ghanaBarNumber") ?? "").trim();
  const calledYearRaw = String(formData.get("calledYear") ?? "").trim();
  const calledYear = calledYearRaw ? Number(calledYearRaw) : undefined;
  const areas = formData.getAll("areas").map(String);

  if (isLawyer) {
    if (practice.length < 3) return { error: "Enter your firm or chambers name." };
    if (town.length < 2) return { error: "Enter your town or city." };
    if (!region) return { error: "Choose a region." };
    if (areas.length === 0) return { error: "Choose at least one practice area." };
    if (calledYear && (!Number.isInteger(calledYear) || calledYear < 1950 || calledYear > new Date().getFullYear())) {
      return { error: "Enter a valid year of call." };
    }
  }

  return withDB((db) => {
    const target = db.profiles.find((p) => p.id === user.id);
    if (!target) return { error: "Account not found." };
    target.fullName = fullName;
    target.phone = phone || undefined;
    if (photo === "REMOVE") target.photoUrl = undefined;
    else if (photoUrl) target.photoUrl = photoUrl;

    if (isLawyer) {
      const listing = db.lawyers.find((l) => l.userId === target.id);
      if (listing) {
        // Swapping the bar number resets verification — an unverified
        // enrolment claim must not stay publicly "verified".
        const barChanged =
          Boolean(ghanaBarNumber) && ghanaBarNumber !== (listing.ghanaBarNumber ?? "");

        listing.fullName = fullName;
        listing.practice = practice;
        listing.town = town;
        listing.region = region as typeof listing.region;
        listing.phone = phone || undefined;
        listing.areas = areas as typeof listing.areas;
        listing.calledYear = calledYear;
        if (ghanaBarNumber) listing.ghanaBarNumber = ghanaBarNumber;
        listing.photoUrl = target.photoUrl;

        if (barChanged && listing.verification === "verified") {
          listing.verification = "pending";
        }
      } else {
        // A lawyer account without a listing (e.g. invited officials
        // switched to lawyer by an admin) gets a listing on first save.
        db.lawyers.push({
          id: `lw-${crypto.randomUUID().slice(0, 8)}`,
          userId: target.id,
          fullName,
          practice,
          region: region as LawyerListing["region"],
          town,
          areas: areas as LawyerListing["areas"],
          phone: phone || undefined,
          email: target.email,
          calledYear,
          ghanaBarNumber: ghanaBarNumber || undefined,
          photoUrl: target.photoUrl,
          verification: "pending",
          createdAt: new Date().toISOString(),
        });
      }
    }
    revalidatePath("/portal/profile");
    revalidatePath("/lawyers");
    return { ok: true, message: "Profile updated." };
  });
}
