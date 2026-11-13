"use server";

/**
 * Hearing schedule management (§6). eJustice Ghana staff obtain hearing
 * lists from court registries, publish them and keep them up to date.
 * The source and last-updated date accompany every published entry.
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes every mutation
 * through src/lib/supabase/services-db.ts (0010/0011 schema); otherwise
 * the demo JSON store is used. Permission checks are shared by both.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireRole } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { canManageHearingSchedule, PermissionError } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import { flattenIssues } from "@/lib/validation";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  deleteScheduledHearingSb,
  getCourtByIdSb,
  insertScheduledHearingSb,
  listScheduledHearingsSb,
  updateScheduledHearingSb,
} from "@/lib/supabase/services-db";
import type { Profile, ScheduledHearing, ScheduledHearingStatus } from "@/lib/types";
import type { ActionState } from "@/lib/action-state";

function revalidateSchedule(): void {
  revalidatePath("/portal/staff/hearings");
  revalidatePath("/hearings");
}

function staffLabel(user: Profile): string {
  return user.role === "admin" ? `${user.fullName} (Administrator)` : `${user.fullName} (eJustice Staff)`;
}

/* ------------------------------------------------------------------ */
/* Scheduling payload validation                                       */

const OPTIONAL = z.string().trim().max(300).optional();

/**
 * Accepts an ISO datetime, a datetime-local value ("YYYY-MM-DDTHH:mm"),
 * a "YYYY-MM-DD HH:mm" string or a bare date. Bare dates default to
 * 09:00. Returns an ISO 8601 string, or undefined when unparseable.
 */
function parseScheduleDate(value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  let candidate = v;
  if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) candidate = `${candidate}T09:00`;
  else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(candidate)) candidate = candidate.replace(" ", "T");
  const d = new Date(candidate);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

const createHearingSchema = z.object({
  courtId: z.string().trim().optional(),
  courtName: z.string().trim().max(160).optional(),
  region: OPTIONAL,
  location: z.string().trim().min(3, "Enter the courtroom or venue.").max(200),
  scheduledAt: z.string().trim().min(1, "Choose the date and time."),
  hearingType: z.string().trim().min(2, "Enter the hearing type.").max(80),
  caseRef: OPTIONAL,
  caseTitle: OPTIONAL,
  partiesInfo: OPTIONAL,
  source: z.string().trim().min(3, "Enter the source of this schedule entry.").max(160),
  note: OPTIONAL,
  published: z.boolean().optional().default(true),
});

export async function createScheduledHearingAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  if (!canManageHearingSchedule(user)) throw new PermissionError();
  const parsed = createHearingSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the hearing details.", fieldErrors: flattenIssues(parsed.error) };
  }
  const data = parsed.data;
  const scheduledAt = parseScheduleDate(data.scheduledAt);
  if (!scheduledAt) return { error: "Enter a valid date and time." };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(scheduledAt).getTime() < today.getTime()) {
    return { error: "The hearing date must be today or in the future." };
  }

  if (isSupabaseDataMode()) {
    let courtName = data.courtName?.trim() ?? "";
    let courtId: string | undefined;
    if (data.courtId) {
      const court = await getCourtByIdSb(data.courtId);
      if (!court) return { error: "That court is not in the register." };
      courtId = court.id;
      courtName = court.name;
    }
    if (!courtName) return { error: "Choose a court or enter the court name." };

    const { id } = await insertScheduledHearingSb({
      courtId,
      courtName,
      region: data.region || undefined,
      location: data.location,
      caseRef: data.caseRef || undefined,
      caseTitle: data.caseTitle || undefined,
      partiesInfo: data.partiesInfo || undefined,
      hearingType: data.hearingType,
      scheduledAt,
      source: data.source,
      note: data.note || undefined,
      published: data.published ?? true,
      addedById: user.id,
      addedByName: user.fullName,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.created",
      targetType: "scheduled_hearing",
      targetId: id,
      detail: `${courtName} — ${scheduledAt}`,
    });
    revalidateSchedule();
    return { ok: true, message: "Hearing added to the schedule." };
  }

  const result = withDB((db): { error: string } | { hearing: ScheduledHearing } => {
    let courtName = data.courtName?.trim() ?? "";
    let courtId: string | undefined;
    if (data.courtId) {
      const court = db.courts.find((c) => c.id === data.courtId);
      if (!court) return { error: "That court is not in the register." };
      courtId = court.id;
      courtName = court.name;
    }
    if (!courtName) return { error: "Choose a court or enter the court name." };

    const now = new Date().toISOString();
    const hearing: ScheduledHearing = {
      id: `sh-${crypto.randomUUID().slice(0, 10)}`,
      courtId,
      courtName,
      region: data.region || undefined,
      location: data.location,
      caseRef: data.caseRef || undefined,
      caseTitle: data.caseTitle || undefined,
      partiesInfo: data.partiesInfo || undefined,
      hearingType: data.hearingType,
      scheduledAt,
      status: "scheduled",
      source: data.source,
      note: data.note || undefined,
      published: data.published ?? true,
      addedById: user.id,
      addedByName: user.fullName,
      createdAt: now,
      updatedAt: now,
    };
    db.scheduledHearings.push(hearing);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.created",
      targetType: "scheduled_hearing",
      targetId: hearing.id,
      detail: `${hearing.courtName} — ${hearing.scheduledAt}`,
    });
    return { hearing };
  });

  if ("error" in result) return { error: result.error };
  revalidateSchedule();
  return { ok: true, message: "Hearing added to the schedule." };
}

/* ------------------------------------------------------------------ */

const updateHearingSchema = z.object({
  id: z.string().min(1),
  courtId: z.string().trim().optional(),
  courtName: z.string().trim().max(160).optional(),
  region: OPTIONAL,
  location: z.string().trim().min(3, "Enter the courtroom or venue.").max(200).optional(),
  scheduledAt: z.string().trim().optional(),
  hearingType: z.string().trim().min(2, "Enter the hearing type.").max(80).optional(),
  caseRef: OPTIONAL,
  caseTitle: OPTIONAL,
  partiesInfo: OPTIONAL,
  source: z.string().trim().min(3, "Enter the source of this schedule entry.").max(160).optional(),
  note: OPTIONAL,
  status: z.enum(["scheduled", "held", "postponed", "cancelled"]).optional(),
  published: z.boolean().optional(),
});

export async function updateScheduledHearingAction(payload: {
  id: string;
  courtId?: string;
  courtName?: string;
  region?: string;
  location?: string;
  scheduledAt?: string;
  hearingType?: string;
  caseRef?: string;
  caseTitle?: string;
  partiesInfo?: string;
  source?: string;
  note?: string;
  status?: ScheduledHearingStatus;
  published?: boolean;
}): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  if (!canManageHearingSchedule(user)) throw new PermissionError();
  const parsed = updateHearingSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the hearing details.", fieldErrors: flattenIssues(parsed.error) };
  }
  const { id, ...patch } = parsed.data;

  if (isSupabaseDataMode()) {
    const hearings = await listScheduledHearingsSb({});
    const hearing = hearings.find((h) => h.id === id);
    if (!hearing) return { error: "That schedule entry no longer exists." };

    const sbPatch: Parameters<typeof updateScheduledHearingSb>[1] = {};
    let courtName = hearing.courtName;
    let status = hearing.status;

    if (patch.courtId !== undefined) {
      if (patch.courtId) {
        const court = await getCourtByIdSb(patch.courtId);
        if (!court) return { error: "That court is not in the register." };
        sbPatch.courtId = court.id;
        sbPatch.courtName = court.name;
        courtName = court.name;
      } else {
        sbPatch.courtId = null;
      }
    }
    if (patch.courtName !== undefined && patch.courtName.trim()) {
      sbPatch.courtName = patch.courtName.trim();
      courtName = patch.courtName.trim();
    }
    if (patch.region !== undefined) sbPatch.region = patch.region || null;
    if (patch.location !== undefined) sbPatch.location = patch.location;
    if (patch.scheduledAt !== undefined && patch.scheduledAt.trim()) {
      const scheduledAt = parseScheduleDate(patch.scheduledAt);
      if (!scheduledAt) return { error: "Enter a valid date and time." };
      sbPatch.scheduledAt = scheduledAt;
    }
    if (patch.hearingType !== undefined) sbPatch.hearingType = patch.hearingType;
    if (patch.caseRef !== undefined) sbPatch.caseRef = patch.caseRef || null;
    if (patch.caseTitle !== undefined) sbPatch.caseTitle = patch.caseTitle || null;
    if (patch.partiesInfo !== undefined) sbPatch.partiesInfo = patch.partiesInfo || null;
    if (patch.source !== undefined) sbPatch.source = patch.source;
    if (patch.note !== undefined) sbPatch.note = patch.note || null;
    if (patch.status !== undefined) {
      sbPatch.status = patch.status;
      status = patch.status;
    }
    if (patch.published !== undefined) sbPatch.published = patch.published;

    if (Object.keys(sbPatch).length > 0) {
      await updateScheduledHearingSb(id, sbPatch);
    }

    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.updated",
      targetType: "scheduled_hearing",
      targetId: id,
      detail: `${courtName} — ${status}${patch.published === undefined ? "" : `, ${patch.published ? "published" : "unpublished"}`}`,
    });
    revalidateSchedule();
    return { ok: true, message: "Schedule entry updated." };
  }

  const result = withDB((db): { error: string } | { hearing: ScheduledHearing } => {
    const hearing = db.scheduledHearings.find((h) => h.id === id);
    if (!hearing) return { error: "That schedule entry no longer exists." };

    if (patch.courtId !== undefined) {
      if (patch.courtId) {
        const court = db.courts.find((c) => c.id === patch.courtId);
        if (!court) return { error: "That court is not in the register." };
        hearing.courtId = court.id;
        hearing.courtName = court.name;
      } else {
        hearing.courtId = undefined;
      }
    }
    if (patch.courtName !== undefined && patch.courtName.trim()) hearing.courtName = patch.courtName.trim();
    if (patch.region !== undefined) hearing.region = patch.region || undefined;
    if (patch.location !== undefined) hearing.location = patch.location;
    if (patch.scheduledAt !== undefined && patch.scheduledAt.trim()) {
      const scheduledAt = parseScheduleDate(patch.scheduledAt);
      if (!scheduledAt) return { error: "Enter a valid date and time." };
      hearing.scheduledAt = scheduledAt;
    }
    if (patch.hearingType !== undefined) hearing.hearingType = patch.hearingType;
    if (patch.caseRef !== undefined) hearing.caseRef = patch.caseRef || undefined;
    if (patch.caseTitle !== undefined) hearing.caseTitle = patch.caseTitle || undefined;
    if (patch.partiesInfo !== undefined) hearing.partiesInfo = patch.partiesInfo || undefined;
    if (patch.source !== undefined) hearing.source = patch.source;
    if (patch.note !== undefined) hearing.note = patch.note || undefined;
    if (patch.status !== undefined) hearing.status = patch.status;
    if (patch.published !== undefined) hearing.published = patch.published;
    hearing.updatedAt = new Date().toISOString();

    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.updated",
      targetType: "scheduled_hearing",
      targetId: hearing.id,
      detail: `${hearing.courtName} — ${hearing.status}${patch.published === undefined ? "" : `, ${patch.published ? "published" : "unpublished"}`}`,
    });
    return { hearing };
  });

  if ("error" in result) return { error: result.error };
  revalidateSchedule();
  return { ok: true, message: "Schedule entry updated." };
}

/* ------------------------------------------------------------------ */

export async function removeScheduledHearingAction(payload: { id: string }): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  if (!canManageHearingSchedule(user)) throw new PermissionError();
  const id = String(payload.id ?? "");
  if (!id) return { error: "Schedule entry not found." };

  if (isSupabaseDataMode()) {
    const hearings = await listScheduledHearingsSb({});
    const hearing = hearings.find((h) => h.id === id);
    if (!hearing) return { error: "That schedule entry no longer exists." };
    await deleteScheduledHearingSb(id);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.removed",
      targetType: "scheduled_hearing",
      targetId: id,
      detail: `${hearing.courtName} — ${hearing.scheduledAt}`,
    });
    revalidateSchedule();
    return { ok: true, message: "Schedule entry removed." };
  }

  const result = withDB((db): { error: string } | { courtName: string } => {
    const index = db.scheduledHearings.findIndex((h) => h.id === id);
    if (index === -1) return { error: "That schedule entry no longer exists." };
    const [removed] = db.scheduledHearings.splice(index, 1);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "schedule.removed",
      targetType: "scheduled_hearing",
      targetId: id,
      detail: `${removed.courtName} — ${removed.scheduledAt}`,
    });
    return { courtName: removed.courtName };
  });

  if ("error" in result) return { error: result.error };
  revalidateSchedule();
  return { ok: true, message: "Schedule entry removed." };
}

/* ------------------------------------------------------------------ */
/* Bulk CSV import                                                     */

export interface BulkUploadResult extends ActionState {
  /** Skipped lines with their line numbers, for display under the form. */
  errors?: string[];
}

/**
 * One entry per line, comma- or pipe-separated (a leading `#` marks a
 * comment/heading line):
 *   courtName, location, scheduledAt, hearingType, caseRef, caseTitle,
 *   region, source, note
 * e.g.
 *   # courtName, location, scheduledAt, hearingType, caseRef, caseTitle, region, source, note
 *   High Court, Accra | Courtroom 4 | 2026-12-01 09:30 | Mention | EJ-2026-000041 | Brightline Supplies v. Asare | Greater Accra | High Court Registry, Accra
 */
export async function bulkUploadScheduledHearingsAction(formData: FormData): Promise<BulkUploadResult> {
  const user = await requireRole("staff", "admin");
  if (!canManageHearingSchedule(user)) throw new PermissionError();
  const csv = String(formData.get("csv") ?? "");
  if (!csv.trim()) return { ok: false, message: "Paste the schedule lines to import." };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let created = 0;
  const skipped: string[] = [];

  if (isSupabaseDataMode()) {
    const lines = csv.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const raw = lines[i].trim();
      if (!raw || raw.startsWith("#")) continue;
      const cells = raw.split(/\s*[|,]\s*/).map((c) => c.trim());
      const [courtName, location, scheduledAtRaw, hearingType, caseRef, caseTitle, region, source, note] = cells;
      const fail = (reason: string) => {
        skipped.push(`Line ${i + 1}: ${reason}`);
      };

      if (!courtName || !location || !scheduledAtRaw || !hearingType) {
        fail("Each line needs at least court name, location, date and hearing type.");
        continue;
      }
      const scheduledAt = parseScheduleDate(scheduledAtRaw);
      if (!scheduledAt) {
        fail(`could not read the date “${scheduledAtRaw}”.`);
        continue;
      }
      if (new Date(scheduledAt).getTime() < today.getTime()) {
        fail("the hearing date is in the past.");
        continue;
      }
      if (!source || source.length < 3) {
        fail("enter the source of the entry (at least 3 characters).");
        continue;
      }

      try {
        await insertScheduledHearingSb({
          courtName,
          region: region || undefined,
          location,
          caseRef: caseRef || undefined,
          caseTitle: caseTitle || undefined,
          hearingType,
          scheduledAt,
          source,
          note: note || undefined,
          published: true,
          addedById: user.id,
          addedByName: user.fullName,
        });
      } catch (err) {
        fail(err instanceof Error ? err.message : "the entry could not be saved.");
        continue;
      }
      created += 1;
    }

    if (created > 0) {
      writeAudit({
        actorId: user.id,
        actorLabel: staffLabel(user),
        action: "schedule.bulk_import",
        targetType: "scheduled_hearing",
        targetId: "bulk",
        detail: `${created} entries imported`,
      });
    }

    revalidateSchedule();
    return {
      ok: created > 0,
      message: `Imported ${created} hearing${created === 1 ? "" : "s"} (${skipped.length} skipped).`,
      errors: skipped.length > 0 ? skipped : undefined,
    };
  }

  withDB((db) => {
    const now = new Date().toISOString();
    const lines = csv.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const raw = lines[i].trim();
      if (!raw || raw.startsWith("#")) continue;
      const cells = raw.split(/\s*[|,]\s*/).map((c) => c.trim());
      const [courtName, location, scheduledAtRaw, hearingType, caseRef, caseTitle, region, source, note] = cells;
      const fail = (reason: string) => {
        skipped.push(`Line ${i + 1}: ${reason}`);
      };

      if (!courtName || !location || !scheduledAtRaw || !hearingType) {
        fail("Each line needs at least court name, location, date and hearing type.");
        continue;
      }
      const scheduledAt = parseScheduleDate(scheduledAtRaw);
      if (!scheduledAt) {
        fail(`could not read the date “${scheduledAtRaw}”.`);
        continue;
      }
      if (new Date(scheduledAt).getTime() < today.getTime()) {
        fail("the hearing date is in the past.");
        continue;
      }
      if (!source || source.length < 3) {
        fail("enter the source of the entry (at least 3 characters).");
        continue;
      }

      db.scheduledHearings.push({
        id: `sh-${crypto.randomUUID().slice(0, 10)}`,
        courtId: undefined,
        courtName,
        region: region || undefined,
        location,
        caseRef: caseRef || undefined,
        caseTitle: caseTitle || undefined,
        partiesInfo: undefined,
        hearingType,
        scheduledAt,
        status: "scheduled",
        source,
        note: note || undefined,
        published: true,
        addedById: user.id,
        addedByName: user.fullName,
        createdAt: now,
        updatedAt: now,
      });
      created += 1;
    }

    if (created > 0) {
      writeAudit({
        actorId: user.id,
        actorLabel: staffLabel(user),
        action: "schedule.bulk_import",
        targetType: "scheduled_hearing",
        targetId: "bulk",
        detail: `${created} entries imported`,
      });
    }
  });

  revalidateSchedule();
  return {
    ok: created > 0,
    message: `Imported ${created} hearing${created === 1 ? "" : "s"} (${skipped.length} skipped).`,
    errors: skipped.length > 0 ? skipped : undefined,
  };
}

export async function bulkUploadScheduledHearingsStateAction(
  _prev: BulkUploadResult,
  formData: FormData,
): Promise<BulkUploadResult> {
  const result = await bulkUploadScheduledHearingsAction(formData);
  return result.ok
    ? result
    : { ...result, error: result.errors?.length ? undefined : result.message };
}

/* ------------------------------------------------------------------ */
/* Form state wrappers                                                 */

export async function createScheduledHearingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return createScheduledHearingAction({
    courtId: String(formData.get("courtId") ?? "") || undefined,
    courtName: String(formData.get("courtName") ?? ""),
    region: String(formData.get("region") ?? ""),
    location: String(formData.get("location") ?? ""),
    scheduledAt: String(formData.get("scheduledAt") ?? ""),
    hearingType: String(formData.get("hearingType") ?? ""),
    caseRef: String(formData.get("caseRef") ?? ""),
    caseTitle: String(formData.get("caseTitle") ?? ""),
    partiesInfo: String(formData.get("partiesInfo") ?? ""),
    source: String(formData.get("source") ?? ""),
    note: String(formData.get("note") ?? ""),
    published: formData.get("published") === "on" || formData.get("published") === "true",
  });
}

export async function updateScheduledHearingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateScheduledHearingAction({
    id: String(formData.get("id") ?? ""),
    courtName: String(formData.get("courtName") ?? ""),
    region: String(formData.get("region") ?? ""),
    location: String(formData.get("location") ?? ""),
    scheduledAt: String(formData.get("scheduledAt") ?? ""),
    hearingType: String(formData.get("hearingType") ?? ""),
    caseRef: String(formData.get("caseRef") ?? ""),
    caseTitle: String(formData.get("caseTitle") ?? ""),
    source: String(formData.get("source") ?? ""),
    note: String(formData.get("note") ?? ""),
    status: (String(formData.get("status") ?? "") || undefined) as ScheduledHearingStatus | undefined,
    published: formData.get("published") === "on" || formData.get("published") === "true",
  });
}

export async function removeScheduledHearingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return removeScheduledHearingAction({ id: String(formData.get("id") ?? "") });
}
