"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  announcementSchema,
  courtFormSchema,
  invitationFormSchema,
  resourceFormSchema,
} from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManageCourts, canManagePublicContent, canManageUsers } from "@/lib/permissions";
import { writeAudit, notify } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

function errorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join(".")] = issue.message;
  return out;
}

function slugify(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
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
    db.invitations.push({
      id: `i-${crypto.randomUUID().slice(0, 10)}`,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      courtId: parsed.data.courtId,
      status: "pending",
      invitedBy: user.id,
      invitedAt: new Date().toISOString(),
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "invitation.created",
      targetType: "invitation",
      targetId: parsed.data.email,
      detail: `Role: ${parsed.data.role}`,
    });
    revalidatePath("/portal/admin/invitations");
    return { ok: true };
  });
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
  if (!["party", "lawyer", "judge", "registrar", "admin"].includes(role)) {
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
    const before = `${target.role}/${target.status}`;
    target.role = role as typeof target.role;
    target.courtId = courtId;
    target.status = status as typeof target.status;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "account.updated",
      targetType: "profile",
      targetId: target.email,
      detail: `${before} -> ${role}/${status}`,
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

export async function saveAnnouncementAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManagePublicContent(user)) throw new PermissionError();
  const parsed = announcementSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    status: String(formData.get("status") ?? "published"),
  });
  if (!parsed.success) return { error: "Check the announcement.", fieldErrors: errorsOf(parsed.error) };

  return withDB((db) => {
    const slug = slugify(parsed.data.title) || `announcement-${Date.now()}`;
    const now = new Date().toISOString();
    db.announcements.push({
      id: `a-${crypto.randomUUID().slice(0, 10)}`,
      slug,
      title: parsed.data.title,
      body: parsed.data.body,
      status: parsed.data.status,
      publishedAt: parsed.data.status === "published" ? now : undefined,
      createdAt: now,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: `announcement.${parsed.data.status}`,
      targetType: "announcement",
      targetId: parsed.data.title,
    });
    revalidatePath("/portal/admin/content");
    revalidatePath("/announcements");
    if (parsed.data.status === "published") revalidatePath("/");
    return { ok: true };
  });
}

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

export async function saveAnnouncementStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return saveAnnouncementAction(formData);
}

export async function saveResourceStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return saveResourceAction(formData);
}
