"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  courtFormSchema,
  invitationFormSchema,
  resourceFormSchema,
} from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManageCourts, canManagePublicContent, canManageUsers } from "@/lib/permissions";
import { writeAudit, notify } from "@/lib/audit";
import { sendInvitationEmail } from "@/lib/email";
import { hash } from "@/lib/demo/seed";
import type { ActionState } from "@/lib/action-state";

function errorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join(".")] = issue.message;
  return out;
}

/** Temporary password format: EJ-xxxx-xxxx (readable over the phone). */
function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n: number): string =>
    Array.from(crypto.getRandomValues(new Uint32Array(n)))
      .map((v) => alphabet[v % alphabet.length])
      .join("");
  return `EJ-${pick(4)}-${pick(4)}`;
}

/* Invitations ------------------------------------------------------- */

export async function createInvitationAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageUsers(user)) throw new PermissionError();
  const parsed = invitationFormSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? ""),
    courtId: String(formData.get("courtId") ?? "") || undefined,
  });
  if (!parsed.success) return { error: "Check the invitation details.", fieldErrors: errorsOf(parsed.error) };
  if (parsed.data.role === "judge" || parsed.data.role === "registrar") {
    if (!parsed.data.courtId) return { error: "Officials must be attached to a court." };
  }

  return withDB((db) => {
    if (db.profiles.some((p) => p.email.toLowerCase() === parsed.data.email.toLowerCase())) {
      return { error: "An account already exists with this email." };
    }
    if (db.invitations.some((i) => i.email.toLowerCase() === parsed.data.email.toLowerCase() && i.status === "pending")) {
      return { error: "A pending invitation already exists for this email." };
    }

    // The account is created at invitation time with a temporary password
    // — the recipient changes it on first sign-in (mustChangePassword).
    const tempPassword = generateTempPassword();
    const now = new Date().toISOString();
    const token = crypto.randomUUID().replace(/-/g, "");
    const userId = `u-${crypto.randomUUID().slice(0, 8)}`;
    db.profiles.push({
      id: userId,
      email: parsed.data.email.toLowerCase(),
      fullName: "New official account (name pending first sign-in)",
      role: parsed.data.role,
      courtId: parsed.data.courtId,
      status: "active",
      createdAt: now,
      passwordHash: hash(tempPassword),
      mustChangePassword: true,
    });
    const invitation = {
      id: `i-${crypto.randomUUID().slice(0, 10)}`,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      courtId: parsed.data.courtId,
      status: "pending" as const,
      invitedBy: user.id,
      invitedAt: now,
      token,
      tempPassword, // demo-mode only: keeps the credentials displayable
    };
    db.invitations.push(invitation);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "invitation.created",
      targetType: "invitation",
      targetId: parsed.data.email,
      detail: `Role: ${parsed.data.role}`,
    });

    // Delivery: Brevo when configured, labelled local outbox otherwise.
    const courtName = db.courts.find((c) => c.id === invitation.courtId)?.name;
    void (async () => {
      try {
        await sendInvitationEmail({
          to: invitation.email,
          fullName: "New official account",
          role: invitation.role,
          courtName,
          tempPassword,
          acceptUrl: `${siteBaseUrl()}/accept-invite/${token}`,
        });
      } catch (err) {
        console.error("[email] invitation send failed:", err);
      }
    })();

    revalidatePath("/portal/admin/invitations");
    revalidatePath("/portal/admin/users");
    return { ok: true, message: `Invitation created. Temporary password: ${tempPassword} — ${emailDeliveryNote()}` };
  });
}

function siteBaseUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function emailDeliveryNote(): string {
  return process.env.BREVO_API_KEY
    ? "The credentials were emailed via Brevo."
    : "Brevo is not configured — the credentials were written to .data/outbox.json (demo mode).";
}

export async function revokeInvitationAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageUsers(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  return withDB((db) => {
    const inv = db.invitations.find((i) => i.id === id);
    if (!inv) return { error: "Invitation not found." };
    inv.status = "revoked";
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "invitation.revoked",
      targetType: "invitation",
      targetId: inv.email,
    });
    revalidatePath("/portal/admin/invitations");
    return { ok: true };
  });
}

/* Roles and accounts ------------------------------------------------ */

export async function updateAccountAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageUsers(user)) throw new PermissionError();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  const courtId = String(formData.get("courtId") ?? "") || undefined;
  const status = String(formData.get("status") ?? "");
  if (!["party", "lawyer", "judge", "registrar", "staff", "admin"].includes(role)) {
    return { error: "Choose a role." };
  }
  if (!["active", "suspended"].includes(status)) {
    return { error: "Choose an account status." };
  }
  if (userId === user.id) {
    return { error: "You cannot change your own account with this form." };
  }
  if ((role === "judge" || role === "registrar") && !courtId) {
    return { error: "Judges and registrars must be attached to a court." };
  }

  return withDB((db) => {
    const target = db.profiles.find((p) => p.id === userId);
    if (!target) return { error: "Account not found." };

    /* Court affiliations: the primary court plus any additional courts
     * selected in the form. Additional courts are validated against the
     * directory and de-duplicated; officials keep at least the primary. */
    const additional = formData
      .getAll("courtIds")
      .map((value) => String(value))
      .filter((value) => value && db.courts.some((c) => c.id === value));
    const affiliations = [courtId, ...additional].filter(
      (value, index, all): value is string =>
        Boolean(value) && all.indexOf(value) === index,
    );
    const isOfficial = role === "judge" || role === "registrar";
    if (!isOfficial && affiliations.length > 0) {
      // Non-official accounts never carry court scoping.
      affiliations.length = 0;
    }

    const before = `${target.role}/${target.status}${
      target.courtId ? `@${target.courtId}` : ""
    }`;
    target.role = role as typeof target.role;
    target.courtId = affiliations[0];
    target.courtIds = affiliations.length > 0 ? affiliations : undefined;
    target.status = status as typeof target.status;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "account.updated",
      targetType: "profile",
      targetId: target.email,
      detail: `${before} -> ${role}/${status}${
        affiliations.length > 0 ? `@${affiliations.join(",")}` : ""
      }`,
    });
    notify(
      target.id,
      "Account updated",
      `An administrator updated your account (role: ${role}).`,
      "/portal/profile",
    );
    revalidatePath("/portal/admin/users");
    return { ok: true };
  });
}

/* Court directory --------------------------------------------------- */

export async function upsertCourtAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageCourts(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  const parsed = courtFormSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ""),
    region: String(formData.get("region") ?? ""),
    district: String(formData.get("district") ?? ""),
  });
  if (!parsed.success) return { error: "Check the court details.", fieldErrors: errorsOf(parsed.error) };

  return withDB((db) => {
    if (id) {
      const court = db.courts.find((c) => c.id === id);
      if (!court) return { error: "Court not found." };
      Object.assign(court, parsed.data);
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "court.updated",
        targetType: "court",
        targetId: court.name,
      });
    } else {
      const courtId = `c-${crypto.randomUUID().slice(0, 8)}`;
      db.courts.push({
        id: courtId,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      });
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "court.created",
        targetType: "court",
        targetId: parsed.data.name,
      });
    }
    revalidatePath("/portal/admin/courts");
    revalidatePath("/courts");
    return { ok: true };
  });
}

/* Public content ----------------------------------------------------- */

export async function saveResourceAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManagePublicContent(user)) throw new PermissionError();
  const parsed = resourceFormSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    url: String(formData.get("url") ?? ""),
    category: String(formData.get("category") ?? ""),
  });
  if (!parsed.success) return { error: "Check the resource.", fieldErrors: errorsOf(parsed.error) };

  return withDB((db) => {
    db.resources.push({
      id: `r-${crypto.randomUUID().slice(0, 10)}`,
      ...parsed.data,
      approved: true,
      createdAt: new Date().toISOString(),
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "resource.approved",
      targetType: "resource",
      targetId: parsed.data.title,
    });
    revalidatePath("/portal/admin/content");
    revalidatePath("/resources");
    return { ok: true };
  });
}

/* Lawyer directory verification -------------------------------------- */

/** Approves (or re-pends) a lawyer's public directory listing. */
export async function setLawyerVerificationAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageUsers(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  const verify = String(formData.get("verify") ?? "");
  if (!["verified", "pending"].includes(verify)) {
    return { error: "Choose a verification status." };
  }
  return withDB((db) => {
    const listing = db.lawyers.find((l) => l.id === id);
    if (!listing) return { error: "Directory listing not found." };
    listing.verification = verify as "pending" | "verified";
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: verify === "verified" ? "lawyer.verified" : "lawyer.unverified",
      targetType: "lawyer_listing",
      targetId: listing.id,
      detail: `${listing.fullName} — bar no. ${listing.ghanaBarNumber ?? "not provided"}`,
    });
    if (listing.userId) {
      const linked = db.profiles.find((p) => p.id === listing.userId);
      notify(
        listing.userId,
        verify === "verified" ? "Directory listing verified" : "Directory listing returned for review",
        verify === "verified"
          ? "Your public listing in the national Lawyers directory is now live."
          : "Your directory listing needs attention from the registry before it can appear publicly.",
        "/portal/profile",
      );
      if (linked) revalidatePath("/portal/profile");
    }
    revalidatePath("/portal/admin/directory");
    revalidatePath("/lawyers");
    return { ok: true, message: verify === "verified" ? "Listing verified and published." : "Listing moved back to pending." };
  });
}

/** Server-actions usable directly as form `action` (must return void). */
export async function setLawyerVerificationVoidAction(formData: FormData): Promise<void> {
  await setLawyerVerificationAction(formData);
}

/** Admin-side removal of a linked listing that turns out to be invalid. */
export async function deleteLawyerListingAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageUsers(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  return withDB((db) => {
    const index = db.lawyers.findIndex((l) => l.id === id);
    if (index < 0) return { error: "Directory listing not found." };
    const [removed] = db.lawyers.splice(index, 1);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "lawyer.listing_removed",
      targetType: "lawyer_listing",
      targetId: id,
      detail: removed.fullName,
    });
    revalidatePath("/portal/admin/directory");
    revalidatePath("/lawyers");
    return { ok: true, message: "Listing removed." };
  });
}

export async function deleteLawyerListingVoidAction(formData: FormData): Promise<void> {
  await deleteLawyerListingAction(formData);
}

/* State-aware forms (useActionState) --------------------------------- */

export async function createInvitationStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return createInvitationAction(formData);
}

export async function revokeInvitationVoidAction(formData: FormData): Promise<void> {
  await revokeInvitationAction(formData);
}

export async function updateAccountStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return updateAccountAction(formData);
}

export async function upsertCourtStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return upsertCourtAction(formData);
}

export async function saveResourceStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return saveResourceAction(formData);
}
