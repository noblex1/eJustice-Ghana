"use server";

/**
 * eJustice Ghana service-staff actions (§2, §3): application processing
 * workflow, staff documents, court filing records and physical delivery
 * of filing documents to the client.
 *
 * Every mutation is gated on the staff/admin role and (where relevant)
 * `canActOnApplication`, records an application event (with the correct
 * client visibility), notifies the applicant for client-visible changes,
 * writes an audit entry and revalidates the affected routes.
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes every mutation
 * through src/lib/supabase/services-db.ts (0010/0011 schema); otherwise
 * the demo JSON store is used. Permission checks are shared by both.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeFileSync } from "fs";
import path from "path";

import { requireRole } from "@/lib/auth";
import { withDB, uploadsDir } from "@/lib/demo/store";
import { canActOnApplication, PermissionError } from "@/lib/permissions";
import { notify, writeAudit } from "@/lib/audit";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getApplicationByIdSb,
  getCourtByIdSb,
  getDeliverySb,
  insertApplicationDocumentSb,
  insertApplicationEventSb,
  insertDeliverySb,
  listStaffProfilesSb,
  updateApplicationSb,
  updateDeliverySb,
} from "@/lib/supabase/services-db";
import { applicationObjectPath, uploadToCaseFilesSb } from "@/lib/supabase/storage";
import {
  acceptedMimeTypes,
  MAX_UPLOAD_BYTES,
  UPLOAD_TOO_LARGE_MESSAGE,
  flattenIssues,
} from "@/lib/validation";
import { APPLICATION_STAGE_LABELS } from "@/lib/constants";
import type {
  ApplicationDocument,
  ApplicationEvent,
  ApplicationStage,
  CaseApplication,
  DeliveryRecord,
  Profile,
} from "@/lib/types";
import type { ActionState } from "@/lib/action-state";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */

/**
 * Delivery records live inside the application object. Typed as an
 * extension so the store migration (older rows without the field) and the
 * upstream `CaseApplication` definition both stay compatible.
 */
export type ApplicationWithDelivery = CaseApplication & {
  delivery?: DeliveryRecord[];
};

function getDelivery(application: CaseApplication): DeliveryRecord[] {
  return (application as ApplicationWithDelivery).delivery ?? [];
}

const DELIVERY_METHOD_LABELS: Record<DeliveryRecord["method"], string> = {
  pickup: "Pickup at our office",
  courier: "Courier",
  post: "Registered post",
  electronic: "Electronic delivery",
};

const DELIVERY_STATUS_LABELS: Record<DeliveryRecord["status"], string> = {
  pending: "Pending",
  dispatched: "Dispatched",
  delivered: "Delivered",
  failed: "Failed",
};

const DOC_CATEGORY_EVENT_LABELS: Record<
  Exclude<ApplicationDocument["category"], "client">,
  string
> = {
  filing: "Filing document uploaded",
  receipt: "Receipt uploaded",
  acknowledgement: "Court acknowledgement uploaded",
  other: "Other document uploaded",
};

function staffLabel(user: Profile): string {
  return user.role === "admin" ? `${user.fullName} (Administrator)` : `${user.fullName} (eJustice Staff)`;
}

function revalidateApplication(applicationId: string): void {
  revalidatePath(`/portal/staff/applications/${applicationId}`);
  revalidatePath("/portal/staff");
  revalidatePath(`/portal/applications/${applicationId}`);
}

type EventDB = { applicationEvents: ApplicationEvent[] };

function addEvent(
  db: EventDB,
  applicationId: string,
  type: ApplicationEvent["type"],
  label: string,
  detail: string,
  user: Profile,
  visibleToClient: boolean,
): void {
  db.applicationEvents.push({
    id: `ape-${crypto.randomUUID().slice(0, 12)}`,
    applicationId,
    type,
    label,
    detail,
    actorId: user.id,
    actorLabel: staffLabel(user),
    visibleToClient,
    at: new Date().toISOString(),
  });
}

/** Loads the application inside a transaction and enforces the staff gate. */
function loadChecked(
  db: { applications: CaseApplication[] },
  user: Profile,
  applicationId: string,
): { app: ApplicationWithDelivery } | { error: string } {
  const app = db.applications.find((a) => a.id === applicationId);
  if (!app) return { error: "Application not found." };
  if (!canActOnApplication(user, app)) throw new PermissionError();
  return { app: app as ApplicationWithDelivery };
}

function parseIsoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Supabase counterpart of loadChecked: loads the application from the
 *  services tables and enforces the same staff gate. */
async function loadCheckedSb(
  user: Profile,
  applicationId: string,
): Promise<{ app: CaseApplication } | { error: string }> {
  const app = await getApplicationByIdSb(applicationId);
  if (!app) return { error: "Application not found." };
  if (!canActOnApplication(user, app)) throw new PermissionError();
  return { app };
}

/* ------------------------------------------------------------------ */
/* Stage workflow                                                      */

const STAGE_VALUES = [
  "submitted",
  "under_review",
  "awaiting_info",
  "processing",
  "submitted_to_court",
  "completed",
  "rejected",
] as const;

const stageSchema = z.object({
  applicationId: z.string().min(1),
  stage: z.enum(STAGE_VALUES),
  note: z.string().trim().max(2000).optional(),
});

export async function updateApplicationStageAction(payload: {
  applicationId: string;
  stage: ApplicationStage;
  note?: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = stageSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Choose a valid stage.", fieldErrors: flattenIssues(parsed.error) };
  }
  const { applicationId, stage, note } = parsed.data;
  const trimmed = note?.trim() ?? "";

  if (stage === "rejected" && trimmed.length < 10) {
    return { error: "Give a rejection reason of at least 10 characters." };
  }

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    if (stage === "rejected") {
      await updateApplicationSb(app.id, { stage: "rejected", rejectionReason: trimmed });
    } else if (stage === "awaiting_info" && trimmed) {
      await updateApplicationSb(app.id, { stage, infoRequestNote: trimmed });
    } else {
      await updateApplicationSb(app.id, { stage });
    }

    const label = APPLICATION_STAGE_LABELS[stage];
    const detail =
      trimmed ||
      `Application marked as “${label}”.`;
    await insertApplicationEventSb({
      applicationId: app.id,
      type: stage === "rejected" ? "rejected" : "status_changed",
      label: stage === "rejected" ? "Application rejected" : label,
      detail,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.stage_changed",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${label}${trimmed ? `: ${trimmed}` : ""}`,
    });
    notify(
      app.applicantId,
      stage === "rejected" ? "Application rejected" : "Application update",
      `${app.reference}: ${detail}`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: `Status updated to “${APPLICATION_STAGE_LABELS[stage]}”.` };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    if (stage === "rejected") {
      app.stage = "rejected";
      app.rejectionReason = trimmed;
    } else {
      // Loosely validated: any forward move is accepted. Filing at court
      // without the official details is allowed, but a note is encouraged.
      app.stage = stage;
      if (stage === "awaiting_info" && trimmed) app.infoRequestNote = trimmed;
    }
    app.updatedAt = now;

    const label = APPLICATION_STAGE_LABELS[stage];
    const detail =
      trimmed ||
      `Application marked as “${label}”.`;
    addEvent(
      db,
      app.id,
      stage === "rejected" ? "rejected" : "status_changed",
      stage === "rejected" ? "Application rejected" : label,
      detail,
      user,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.stage_changed",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${label}${trimmed ? `: ${trimmed}` : ""}`,
    });
    notify(
      app.applicantId,
      stage === "rejected" ? "Application rejected" : "Application update",
      `${app.reference}: ${detail}`,
      `/portal/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: `Status updated to “${APPLICATION_STAGE_LABELS[stage]}”.` };
}

export async function updateApplicationStageStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateApplicationStageAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    stage: String(formData.get("stage") ?? "") as ApplicationStage,
    note: String(formData.get("note") ?? ""),
  });
}

/* ------------------------------------------------------------------ */

export async function assignApplicationAction(payload: {
  applicationId: string;
  staffId: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const applicationId = String(payload.applicationId ?? "");
  const staffId = String(payload.staffId ?? "");
  if (!applicationId || !staffId) return { error: "Choose a staff member to assign." };

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;
    const staff = (await listStaffProfilesSb()).find((p) => p.id === staffId);
    if (!staff) return { error: "That staff member is not available." };
    if (app.assignedStaffId === staff.id) return { error: "This application is already assigned to them." };

    await updateApplicationSb(app.id, { assignedStaffId: staff.id });
    await insertApplicationEventSb({
      applicationId: app.id,
      type: "note",
      label: "Application assigned",
      detail: `Assigned to ${staff.fullName} for processing.`,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: false,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.assigned",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${staff.fullName}`,
    });
    notify(
      staff.id,
      "Application assigned to you",
      `${app.reference} — “${app.title}” has been assigned to you for processing.`,
      `/portal/staff/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: "Application assigned." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const staff = db.profiles.find(
      (p) => p.id === staffId && p.status === "active" && (p.role === "staff" || p.role === "admin"),
    );
    if (!staff) return { error: "That staff member is not available." };
    if (app.assignedStaffId === staff.id) return { error: "This application is already assigned to them." };

    app.assignedStaffId = staff.id;
    app.updatedAt = new Date().toISOString();
    addEvent(
      db,
      app.id,
      "note",
      "Application assigned",
      `Assigned to ${staff.fullName} for processing.`,
      user,
      false,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.assigned",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${staff.fullName}`,
    });
    notify(
      staff.id,
      "Application assigned to you",
      `${app.reference} — “${app.title}” has been assigned to you for processing.`,
      `/portal/staff/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: "Application assigned." };
}

export async function assignApplicationStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return assignApplicationAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    staffId: String(formData.get("staffId") ?? ""),
  });
}

/* ------------------------------------------------------------------ */

const requestInfoSchema = z.object({
  applicationId: z.string().min(1),
  note: z.string().trim().min(10, "Describe what you need from the applicant (at least 10 characters).").max(2000),
});

export async function requestInfoAction(payload: {
  applicationId: string;
  note: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = requestInfoSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Write the information request." };
  }
  const { applicationId, note } = parsed.data;

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    await updateApplicationSb(app.id, { stage: "awaiting_info", infoRequestNote: note });
    await insertApplicationEventSb({
      applicationId: app.id,
      type: "info_requested",
      label: "Additional information requested",
      detail: note,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.info_requested",
      targetType: "application",
      targetId: app.id,
      detail: note,
    });
    notify(
      app.applicantId,
      "We need more information",
      `${app.reference}: we have requested additional information from you. ${note}`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: "Information request sent to the applicant." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    app.stage = "awaiting_info";
    app.infoRequestNote = note;
    app.updatedAt = now;
    addEvent(db, app.id, "info_requested", "Additional information requested", note, user, true);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.info_requested",
      targetType: "application",
      targetId: app.id,
      detail: note,
    });
    notify(
      app.applicantId,
      "We need more information",
      `${app.reference}: we have requested additional information from you. ${note}`,
      `/portal/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: "Information request sent to the applicant." };
}

export async function requestInfoStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return requestInfoAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

/* ------------------------------------------------------------------ */

const filingSchema = z.object({
  applicationId: z.string().min(1),
  courtId: z.string().trim().optional(),
  courtName: z.string().trim().max(160).optional(),
  courtFileRef: z.string().trim().min(2, "Enter the court file reference.").max(80),
  filedAt: z.string().trim().optional(),
  filingNotes: z.string().trim().max(2000).optional(),
});

export async function recordCourtFilingAction(payload: {
  applicationId: string;
  courtId?: string;
  courtName: string;
  courtFileRef: string;
  filedAt?: string;
  filingNotes?: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = filingSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Enter the court and file reference.", fieldErrors: flattenIssues(parsed.error) };
  }
  const { applicationId, courtId, courtFileRef, filedAt, filingNotes } = parsed.data;
  if (filedAt && Number.isNaN(new Date(filedAt).getTime())) {
    return { error: "Enter a valid filing date." };
  }

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    let resolvedCourtId: string | undefined;
    let courtName: string | undefined;
    if (courtId) {
      const court = await getCourtByIdSb(courtId);
      if (!court) return { error: "That court is not in the register." };
      resolvedCourtId = court.id;
      // A register selection supplies the court name when no manual override was typed.
      courtName = court.name;
    }
    if (!courtName && !parsed.data.courtName) {
      return { error: "Enter the court and file reference." };
    }
    if (!courtName) courtName = parsed.data.courtName as string;
    if (courtName.trim().length < 2) {
      return { error: "Enter the court where the matter was filed." };
    }

    const now = new Date().toISOString();
    await updateApplicationSb(app.id, {
      courtId: resolvedCourtId ?? app.courtId ?? null,
      courtName: courtName.trim(),
      courtFileRef,
      courtFiledAt: parseIsoDate(filedAt) ?? now,
      filingNotes: filingNotes || null,
      stage: "submitted_to_court",
    });

    await insertApplicationEventSb({
      applicationId: app.id,
      type: "court_filing",
      label: "Filed at court",
      detail: `Filed at ${courtName} — court reference ${courtFileRef}.`,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.court_filing",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${courtName} (${courtFileRef})`,
    });
    notify(
      app.applicantId,
      "Your application has been filed at court",
      `${app.reference}: filed at ${courtName} — court reference ${courtFileRef}.`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    revalidatePath("/hearings");
    return { ok: true, message: "Court filing recorded." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    let resolvedCourtId: string | undefined;
    let courtName: string | undefined;
    if (courtId) {
      const court = db.courts.find((c) => c.id === courtId);
      if (!court) return { error: "That court is not in the register." };
      resolvedCourtId = court.id;
      // A register selection supplies the court name when no manual override was typed.
      courtName = court.name;
    }
    if (!courtName && !parsed.data.courtName) {
      return { error: "Enter the court and file reference." };
    }
    if (!courtName) courtName = parsed.data.courtName as string;
    if (courtName.trim().length < 2) {
      return { error: "Enter the court where the matter was filed." };
    }

    app.courtId = resolvedCourtId ?? app.courtId;
    app.courtName = courtName.trim();
    app.courtFileRef = courtFileRef;
    app.courtFiledAt = parseIsoDate(filedAt) ?? now;
    app.filingNotes = filingNotes || undefined;
    app.stage = "submitted_to_court";
    app.updatedAt = now;

    addEvent(
      db,
      app.id,
      "court_filing",
      "Filed at court",
      `Filed at ${courtName} — court reference ${courtFileRef}.`,
      user,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.court_filing",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} → ${courtName} (${courtFileRef})`,
    });
    notify(
      app.applicantId,
      "Your application has been filed at court",
      `${app.reference}: filed at ${courtName} — court reference ${courtFileRef}.`,
      `/portal/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  revalidatePath("/hearings");
  return { ok: true, message: "Court filing recorded." };
}

export async function recordCourtFilingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return recordCourtFilingAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    courtId: String(formData.get("courtId") ?? "") || undefined,
    courtName: String(formData.get("courtName") ?? ""),
    courtFileRef: String(formData.get("courtFileRef") ?? ""),
    filedAt: String(formData.get("filedAt") ?? ""),
    filingNotes: String(formData.get("filingNotes") ?? ""),
  });
}

/* ------------------------------------------------------------------ */

export async function completeApplicationAction(payload: {
  applicationId: string;
  note?: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const applicationId = String(payload.applicationId ?? "");
  const note = String(payload.note ?? "").trim();
  if (!applicationId) return { error: "Application not found." };

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    await updateApplicationSb(app.id, { stage: "completed" });
    await insertApplicationEventSb({
      applicationId: app.id,
      type: "status_changed",
      label: "Application completed",
      detail: note || "This application has been completed. Thank you for using eJustice Ghana.",
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.completed",
      targetType: "application",
      targetId: app.id,
      detail: app.reference,
    });
    notify(
      app.applicantId,
      "Application completed",
      `${app.reference} has been marked as completed.${note ? ` ${note}` : ""}`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: "Application marked as completed." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    app.stage = "completed";
    app.updatedAt = now;
    addEvent(
      db,
      app.id,
      "status_changed",
      "Application completed",
      note || "This application has been completed. Thank you for using eJustice Ghana.",
      user,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.completed",
      targetType: "application",
      targetId: app.id,
      detail: app.reference,
    });
    notify(
      app.applicantId,
      "Application completed",
      `${app.reference} has been marked as completed.${note ? ` ${note}` : ""}`,
      `/portal/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: "Application marked as completed." };
}

export async function completeApplicationStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return completeApplicationAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

/* ------------------------------------------------------------------ */

const staffNoteSchema = z.object({
  applicationId: z.string().min(1),
  note: z.string().trim().min(3, "Write the note first.").max(2000),
  visibleToClient: z.boolean().optional().default(false),
});

export async function addStaffNoteAction(payload: {
  applicationId: string;
  note: string;
  visibleToClient: boolean;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = staffNoteSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Write the note first." };
  }
  const { applicationId, note, visibleToClient } = parsed.data;

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    await insertApplicationEventSb({
      applicationId: app.id,
      type: "note",
      label: "Note added",
      detail: note,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.note",
      targetType: "application",
      targetId: app.id,
      detail: visibleToClient ? note : "(internal note)",
    });
    if (visibleToClient) {
      notify(
        app.applicantId,
        "Note added to your application",
        `${app.reference}: ${note}`,
        `/portal/applications/${app.id}`,
      );
    }

    revalidateApplication(app.id);
    return { ok: true, message: visibleToClient ? "Note added and shared with the client." : "Internal note added." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;

    addEvent(db, app.id, "note", "Note added", note, user, visibleToClient);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.note",
      targetType: "application",
      targetId: app.id,
      detail: visibleToClient ? note : "(internal note)",
    });
    if (visibleToClient) {
      notify(
        app.applicantId,
        "Note added to your application",
        `${app.reference}: ${note}`,
        `/portal/applications/${app.id}`,
      );
    }
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: visibleToClient ? "Note added and shared with the client." : "Internal note added." };
}

export async function addStaffNoteStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return addStaffNoteAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    note: String(formData.get("note") ?? ""),
    visibleToClient: formData.get("visibleToClient") === "on" || formData.get("visibleToClient") === "true",
  });
}

/* ------------------------------------------------------------------ */
/* Staff documents                                                     */

export interface StaffUploadResult extends ActionState {
  documentId?: string;
}

const staffDocSchema = z.object({
  applicationId: z.string().min(1),
  name: z.string().trim().min(3, "Name the document").max(160),
  category: z.enum(["filing", "receipt", "acknowledgement", "other"]),
  requirement: z.string().trim().optional(),
});

export async function uploadStaffDocumentAction(formData: FormData): Promise<StaffUploadResult> {
  const user = await requireRole("staff", "admin");
  const meta = staffDocSchema.safeParse({
    applicationId: String(formData.get("applicationId") ?? ""),
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? "other"),
    requirement: String(formData.get("requirement") ?? "") || undefined,
  });
  if (!meta.success) {
    return { error: "Name the document and choose its category.", fieldErrors: flattenIssues(meta.error) };
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: UPLOAD_TOO_LARGE_MESSAGE };
  if (!acceptedMimeTypes.includes(file.type)) {
    return { error: "Allowed file types: PDF, JPG, PNG, DOC, DOCX." };
  }
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, meta.data.applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    const safeName = file.name.replace(/[^\w.-]+/g, "-");
    const storagePath = applicationObjectPath(app.id, safeName);
    await uploadToCaseFilesSb(storagePath, bytes, file.type);

    const now = new Date().toISOString();
    const docId = `ad-${crypto.randomUUID().slice(0, 10)}`;
    await insertApplicationDocumentSb({
      id: docId,
      applicationId: app.id,
      name: meta.data.name,
      mime: file.type,
      size: file.size,
      requirement: meta.data.requirement || undefined,
      category: meta.data.category,
      uploadedById: user.id,
      uploadedByName: user.fullName,
      uploadedByRole: user.role,
      storagePath,
      uploadedAt: now,
    });

    const eventLabel = DOC_CATEGORY_EVENT_LABELS[meta.data.category];
    const visible = meta.data.category !== "other";
    await insertApplicationEventSb({
      applicationId: app.id,
      type: "document_added",
      label: eventLabel,
      detail: `${meta.data.name} uploaded by ${user.fullName}.`,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: visible,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.document_added",
      targetType: "application",
      targetId: app.id,
      detail: `${meta.data.name} (${meta.data.category})`,
    });
    if (visible) {
      notify(
        app.applicantId,
        "New document on your application",
        `${app.reference}: “${meta.data.name}” was added by our team.`,
        `/portal/applications/${app.id}`,
      );
    }

    revalidateApplication(app.id);
    return { ok: true, documentId: docId, message: "Document uploaded." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery; documentId: string } => {
    const found = loadChecked(db, user, meta.data.applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    const dir = uploadsDir();
    const storagePath = `${app.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
    // Node JS runtime — synchronous demo write. Supabase mode replaces this
    // with an upload to the private bucket (see case-actions.ts).
    writeFileSync(path.join(dir, storagePath), bytes);

    const docId = `ad-${crypto.randomUUID().slice(0, 10)}`;
    db.applicationDocuments.push({
      id: docId,
      applicationId: app.id,
      name: meta.data.name,
      mime: file.type,
      size: file.size,
      requirement: meta.data.requirement || undefined,
      category: meta.data.category,
      uploadedById: user.id,
      uploadedByName: user.fullName,
      uploadedByRole: user.role,
      storagePath,
      uploadedAt: now,
    });

    const eventLabel = DOC_CATEGORY_EVENT_LABELS[meta.data.category];
    const visible = meta.data.category !== "other";
    addEvent(db, app.id, "document_added", eventLabel, `${meta.data.name} uploaded by ${user.fullName}.`, user, visible);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.document_added",
      targetType: "application",
      targetId: app.id,
      detail: `${meta.data.name} (${meta.data.category})`,
    });
    if (visible) {
      notify(
        app.applicantId,
        "New document on your application",
        `${app.reference}: “${meta.data.name}” was added by our team.`,
        `/portal/applications/${app.id}`,
      );
    }
    return { app, documentId: docId };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, documentId: result.documentId, message: "Document uploaded." };
}

export async function uploadStaffDocumentStateAction(
  _prev: StaffUploadResult,
  formData: FormData,
): Promise<StaffUploadResult> {
  return uploadStaffDocumentAction(formData);
}

/* ------------------------------------------------------------------ */
/* Physical delivery of filing documents (§3)                          */

const deliverySchema = z.object({
  applicationId: z.string().min(1),
  items: z.string().trim().min(3, "List the items being delivered.").max(500),
  method: z.enum(["pickup", "courier", "post", "electronic"]),
  courier: z.string().trim().max(120).optional(),
  trackingRef: z.string().trim().max(80).optional(),
  recipientName: z.string().trim().min(3, "Enter the recipient's name.").max(120),
  address: z.string().trim().min(5, "Enter the delivery address.").max(300),
  note: z.string().trim().max(500).optional(),
});

export async function recordDeliveryAction(payload: {
  applicationId: string;
  items: string;
  method: "pickup" | "courier" | "post" | "electronic";
  courier?: string;
  trackingRef?: string;
  recipientName: string;
  address: string;
  note?: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = deliverySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the delivery details.", fieldErrors: flattenIssues(parsed.error) };
  }
  const { applicationId, items, method, courier, trackingRef, recipientName, address, note } = parsed.data;

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;

    // Supabase keeps deliveries in the application_deliveries table
    // (the demo embeds them inside the application object).
    await insertDeliverySb({
      applicationId: app.id,
      items,
      method,
      courier: courier || undefined,
      trackingRef: trackingRef || undefined,
      recipientName,
      address,
      recordedById: user.id,
      recordedByName: user.fullName,
      note: note || undefined,
    });

    await insertApplicationEventSb({
      applicationId: app.id,
      type: "delivery",
      label: "Delivery recorded",
      detail: `${items} — ${DELIVERY_METHOD_LABELS[method]} to ${recipientName}.`,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.delivery_recorded",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} — ${items} via ${method}`,
    });
    notify(
      app.applicantId,
      "Delivery of your documents recorded",
      `${app.reference}: ${items} will reach you by ${DELIVERY_METHOD_LABELS[method].toLowerCase()}.`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: "Delivery recorded." };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const now = new Date().toISOString();

    const record: DeliveryRecord = {
      id: `dv-${crypto.randomUUID().slice(0, 10)}`,
      applicationId: app.id,
      items,
      method,
      courier: courier || undefined,
      trackingRef: trackingRef || undefined,
      recipientName,
      address,
      status: "pending",
      note: note || undefined,
      recordedById: user.id,
      recordedByName: user.fullName,
      createdAt: now,
      updatedAt: now,
    };
    (app as ApplicationWithDelivery).delivery = [...getDelivery(app), record];

    addEvent(
      db,
      app.id,
      "delivery",
      "Delivery recorded",
      `${items} — ${DELIVERY_METHOD_LABELS[method]} to ${recipientName}.`,
      user,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.delivery_recorded",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} — ${items} via ${method}`,
    });
    notify(
      app.applicantId,
      "Delivery of your documents recorded",
      `${app.reference}: ${items} will reach you by ${DELIVERY_METHOD_LABELS[method].toLowerCase()}.`,
      `/portal/applications/${app.id}`,
    );
    return { app };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: "Delivery recorded." };
}

export async function recordDeliveryStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return recordDeliveryAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    items: String(formData.get("items") ?? ""),
    method: String(formData.get("method") ?? "pickup") as DeliveryRecord["method"],
    courier: String(formData.get("courier") ?? "") || undefined,
    trackingRef: String(formData.get("trackingRef") ?? "") || undefined,
    recipientName: String(formData.get("recipientName") ?? ""),
    address: String(formData.get("address") ?? ""),
    note: String(formData.get("note") ?? "") || undefined,
  });
}

/* ------------------------------------------------------------------ */

const deliveryStatusSchema = z.object({
  applicationId: z.string().min(1),
  deliveryId: z.string().min(1),
  status: z.enum(["pending", "dispatched", "delivered", "failed"]),
  note: z.string().trim().max(500).optional(),
});

export async function updateDeliveryStatusAction(payload: {
  applicationId: string;
  deliveryId: string;
  status: DeliveryRecord["status"];
  note?: string;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = deliveryStatusSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Choose a valid delivery status." };
  }
  const { applicationId, deliveryId, status, note } = parsed.data;

  if (isSupabaseDataMode()) {
    const found = await loadCheckedSb(user, applicationId);
    if ("error" in found) return { error: found.error };
    const { app } = found;
    const record = await getDeliverySb(deliveryId);
    if (!record || record.applicationId !== app.id) return { error: "Delivery record not found." };
    const now = new Date().toISOString();

    // Same timestamp semantics as the demo: dispatch/delivery stamp
    // dispatchedAt (once) and delivery stamps deliveredAt.
    const patch: Parameters<typeof updateDeliverySb>[1] = { status };
    if (note) patch.note = note;
    if (status === "dispatched" || status === "delivered") patch.dispatchedAt = record.dispatchedAt ?? now;
    if (status === "delivered") patch.deliveredAt = now;
    await updateDeliverySb(record.id, patch);

    const summary = `${record.items} — ${DELIVERY_STATUS_LABELS[status]}${note ? `: ${note}` : "."}`;
    await insertApplicationEventSb({
      applicationId: app.id,
      type: "delivery",
      label: `Delivery ${DELIVERY_STATUS_LABELS[status].toLowerCase()}`,
      detail: summary,
      actorId: user.id,
      actorLabel: staffLabel(user),
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.delivery_status",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} — ${record.id} → ${status}`,
    });
    notify(
      app.applicantId,
      "Delivery update",
      `${app.reference}: your document delivery is now “${DELIVERY_STATUS_LABELS[status]}”.${note ? ` ${note}` : ""}`,
      `/portal/applications/${app.id}`,
    );

    revalidateApplication(app.id);
    return { ok: true, message: `Delivery marked as ${DELIVERY_STATUS_LABELS[status].toLowerCase()}.` };
  }

  const result = withDB((db): { error: string } | { app: ApplicationWithDelivery; record: DeliveryRecord } => {
    const found = loadChecked(db, user, applicationId);
    if ("error" in found) return found;
    const { app } = found;
    const record = getDelivery(app).find((d) => d.id === deliveryId);
    if (!record) return { error: "Delivery record not found." };
    const now = new Date().toISOString();

    record.status = status;
    record.updatedAt = now;
    if (note) record.note = note;
    if (status === "dispatched" || status === "delivered") record.dispatchedAt = record.dispatchedAt ?? now;
    if (status === "delivered") record.deliveredAt = now;

    const summary = `${record.items} — ${DELIVERY_STATUS_LABELS[status]}${note ? `: ${note}` : "."}`;
    addEvent(db, app.id, "delivery", `Delivery ${DELIVERY_STATUS_LABELS[status].toLowerCase()}`, summary, user, true);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "application.delivery_status",
      targetType: "application",
      targetId: app.id,
      detail: `${app.reference} — ${record.id} → ${status}`,
    });
    notify(
      app.applicantId,
      "Delivery update",
      `${app.reference}: your document delivery is now “${DELIVERY_STATUS_LABELS[status]}”.${note ? ` ${note}` : ""}`,
      `/portal/applications/${app.id}`,
    );
    return { app, record };
  });

  if ("error" in result) return { error: result.error };
  revalidateApplication(result.app.id);
  return { ok: true, message: `Delivery marked as ${DELIVERY_STATUS_LABELS[parsed.data.status].toLowerCase()}.` };
}

export async function updateDeliveryStatusStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateDeliveryStatusAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    deliveryId: String(formData.get("deliveryId") ?? ""),
    status: String(formData.get("status") ?? "") as DeliveryRecord["status"],
    note: String(formData.get("note") ?? "") || undefined,
  });
}
