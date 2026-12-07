"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hearingFormSchema } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManageHearings, canViewCase, userHasCourt } from "@/lib/permissions";
import { writeAudit, notifyMany } from "@/lib/audit";
import { sendHearingNoticeEmail } from "@/lib/email";
import { recipientsForCase, type SittingRecipient } from "@/lib/court-notices";
import type { ActionState } from "@/lib/action-state";

interface HearingEmailJob {
  recipients: SittingRecipient[];
  caseReference: string;
  caseTitle: string;
  heading: string;
  detail: string;
  when: string;
  location: string;
}

type HearingActionResult = ActionState & { emailJob?: HearingEmailJob };

/** Sends to external litigants as well as registered parties and counsel. */
async function deliverHearingEmail(job: HearingEmailJob): Promise<{ sent: number; failed: number; missing: number }> {
  let sent = 0;
  let failed = 0;
  let missing = 0;
  for (const recipient of job.recipients) {
    if (!recipient.email) {
      missing += 1;
      continue;
    }
    try {
      await sendHearingNoticeEmail({
        to: recipient.email,
        toName: recipient.name,
        caseReference: job.caseReference,
        caseTitle: job.caseTitle,
        heading: job.heading,
        detail: job.detail,
        when: job.when,
        location: job.location,
        portalUrl: recipient.userId ? "/portal/hearings" : "/hearings",
      });
      sent += 1;
    } catch (error) {
      failed += 1;
      console.error(`[hearing-email] ${job.caseReference}:`, error instanceof Error ? error.message : "send failed");
    }
  }
  return { sent, failed, missing };
}

async function finishHearingAction(result: HearingActionResult): Promise<ActionState> {
  if (!result.emailJob) return result;
  const { emailJob, ...state } = result;
  const { sent, failed, missing } = await deliverHearingEmail(emailJob);
  return {
    ...state,
    message: `Hearing saved. ${sent} email${sent === 1 ? "" : "s"} sent${failed ? `, ${failed} failed` : ""}${missing ? `, ${missing} recipient${missing === 1 ? "" : "s"} without email` : ""}. Registered parties received an in-app alert.`,
  };
}

const createSchema = hearingFormSchema.extend({
  caseId: z.string().min(1),
});

export async function scheduleHearingAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageHearings(user)) throw new PermissionError();

  const parsed = createSchema.safeParse({
    caseId: String(formData.get("caseId") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    durationMinutes: String(formData.get("durationMinutes") ?? "60"),
    type: String(formData.get("type") ?? ""),
    location: String(formData.get("location") ?? ""),
    note: String(formData.get("note") ?? "") || undefined,
    isPublic: formData.get("isPublic") === "on",
  });
  if (!parsed.success) {
    const out: Record<string, string> = {};
    for (const issue of parsed.error.issues) out[issue.path.join(".")] = issue.message;
    return { error: "Check the hearing details.", fieldErrors: out };
  }
  const data = parsed.data;

  const result = withDB((db): HearingActionResult => {
    const kase = db.cases.find((c) => c.id === data.caseId);
    if (!kase) return { error: "Case not found." };
    if (user.role === "registrar" && !userHasCourt(user, kase.courtId)) {
      throw new PermissionError();
    }
    if (kase.status !== "accepted") {
      return { error: "Hearings can only be scheduled for accepted cases." };
    }

    /* Scheduling deconfliction — a hearing must not overlap on:
     *   (a) the court itself (courtroom capacity per location),
     *   (b) the assigned judge's calendar,
     *   (c) any already-scheduled party in another matter.        */
    const start = new Date(data.startsAt).getTime();
    const end = start + data.durationMinutes * 60_000;
    const active = db.hearings.filter(
      (h) => h.status === "scheduled" || h.status === "rescheduled",
    );
    const overlaps = (o: { startsAt: string; durationMinutes: number }): boolean => {
      const os = new Date(o.startsAt).getTime();
      const oe = os + o.durationMinutes * 60_000;
      return os < end && start < oe;
    };
    const fmt = (id: string) => db.cases.find((c) => c.id === id)?.reference ?? id;

    const courtClash = active.filter(
      (h) => h.courtId === kase.courtId && h.location.toLowerCase() === data.location.trim().toLowerCase() && overlaps(h),
    );
    if (courtClash.length > 0) {
      return {
        error: `Courtroom clash: "${data.location}" is already in use at that time (${courtClash.map((h) => fmt(h.caseId)).join(", ")}). Pick another seat or slot.`,
      };
    }

    const judge = db.profiles.find((p) => p.id === kase.assignedJudgeId);
    const judgeClash = active
      .filter((h) => {
        const jcase = db.cases.find((c) => c.id === h.caseId);
        return jcase?.assignedJudgeId === kase.assignedJudgeId && overlaps(h);
      });
    if (judge && judgeClash.length > 0) {
      return {
        error: `${judge.fullName} is already scheduled then (${judgeClash.map((h) => fmt(h.caseId)).join(", ")}). Choose another time.`,
      };
    }

    const partyIds = kase.parties.filter((p) => p.isRegistered).map((p) => p.userId);
    const partyClash = active.filter((h) => {
      if (!overlaps(h)) return false;
      const hcase = db.cases.find((c) => c.id === h.caseId);
      return hcase?.parties.some((p) => p.isRegistered && partyIds.includes(p.userId));
    });
    if (partyClash.length > 0) {
      return {
        error: `A party in this matter is already in a hearing at that time (${partyClash.map((h) => fmt(h.caseId)).join(", ")}).`,
      };
    }

    const now = new Date().toISOString();
    const id = `h-${crypto.randomUUID().slice(0, 10)}`;
    db.hearings.push({
      id,
      caseId: kase.id,
      courtId: kase.courtId,
      startsAt: new Date(data.startsAt).toISOString(),
      durationMinutes: data.durationMinutes,
      type: data.type,
      status: "scheduled",
      location: data.location,
      note: data.note,
      isPublic: data.isPublic ?? false,
      createdAt: now,
      updatedAt: now,
    });
    db.caseEvents.push({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: kase.id,
      type: "hearing_scheduled",
      label: "Hearing scheduled",
      detail: `${labelFor(data.type)} — ${formatWhen(data.startsAt)} at ${data.location}${data.isPublic ? " (listed publicly)" : ""}`,
      actorId: user.id,
      actorLabel: staff(user),
      at: now,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staff(user),
      action: "hearing.scheduled",
      targetType: "case",
      targetId: kase.id,
      detail: formatWhen(data.startsAt),
    });
    notifyMany(
      kase.parties.filter((p) => p.isRegistered).map((p) => p.userId),
      "Hearing scheduled",
      `${kase.reference}: a ${labelFor(data.type)} hearing is set for ${formatWhen(data.startsAt)}.`,
      `/portal/cases/${kase.id}`,
    );
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/hearings");
    return {
      ok: true,
      emailJob: {
        recipients: recipientsForCase(db, kase),
        caseReference: kase.reference,
        caseTitle: kase.title,
        heading: "Hearing scheduled",
        detail: `A ${labelFor(data.type).toLowerCase()} hearing has been scheduled. Attend at the date, time and location shown above unless the court sends a later cancellation notice.`,
        when: formatWhen(data.startsAt),
        location: data.location,
      },
    };
  });
  return finishHearingAction(result);
}

const updateSchema = z.object({
  hearingId: z.string().min(1),
  status: z.enum(["scheduled", "rescheduled", "held", "vacated"]),
  startsAt: z.string().optional(),
  note: z.string().max(1000).optional(),
});

/** Reschedule, vacate or mark held. Parties are notified of any change. */
export async function updateHearingAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageHearings(user)) throw new PermissionError();

  const parsed = updateSchema.safeParse({
    hearingId: String(formData.get("hearingId") ?? ""),
    status: String(formData.get("status") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    note: String(formData.get("note") ?? "") || undefined,
  });
  if (!parsed.success) {
    const out: Record<string, string> = {};
    for (const issue of parsed.error.issues) out[issue.path.join(".")] = issue.message;
    return { error: "Check the update details.", fieldErrors: out };
  }
  const { hearingId, status, startsAt, note } = parsed.data;

  const result = withDB((db): HearingActionResult => {
    const hearing = db.hearings.find((h) => h.id === hearingId);
    if (!hearing) return { error: "Hearing not found." };
    const kase = db.cases.find((c) => c.id === hearing.caseId);
    if (!kase || !canViewCase(user, kase)) throw new PermissionError();

    const now = new Date().toISOString();
    let detail = `Hearing marked as ${status}.`;
    if (status === "rescheduled" || status === "scheduled") {
      if (!startsAt || Number.isNaN(new Date(startsAt).getTime()) || new Date(startsAt).getTime() <= Date.now()) {
        return { error: "Enter a future date and time to reschedule." };
      }
      const newStart = new Date(startsAt).toISOString();
      const newStartMs = new Date(newStart).getTime();
      const newEnd = newStartMs + hearing.durationMinutes * 60_000;
      const overlaps = (o: { startsAt: string; durationMinutes: number }): boolean => {
        const os = new Date(o.startsAt).getTime();
        const oe = os + o.durationMinutes * 60_000;
        return os < newEnd && newStartMs < oe;
      };
      const clash = db.hearings.filter(
        (h) =>
          h.id !== hearing.id &&
          (h.status === "scheduled" || h.status === "rescheduled") &&
          h.courtId === hearing.courtId &&
          h.location.toLowerCase() === hearing.location.trim().toLowerCase() &&
          overlaps(h),
      );
      if (clash.length > 0) {
        const refs = clash
          .map((h) => db.cases.find((c) => c.id === h.caseId)?.reference ?? h.caseId)
          .join(", ");
        return { error: `Courtroom clash: "${hearing.location}" is in use then (${refs}).` };
      }
      hearing.startsAt = newStart;
      detail = `Hearing rescheduled to ${formatWhen(hearing.startsAt)}.`;
      hearing.status = "rescheduled";
    } else {
      hearing.status = status;
    }
    if (note) hearing.note = note;
    hearing.updatedAt = now;

    db.caseEvents.push({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: kase.id,
      type: "hearing_updated",
      label: "Hearing updated",
      detail: detail + (note ? ` Note: ${note}` : ""),
      actorId: user.id,
      actorLabel: staff(user),
      at: now,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: staff(user),
      action: "hearing.updated",
      targetType: "hearing",
      targetId: hearing.id,
      detail,
    });
    notifyMany(
      kase.parties.filter((p) => p.isRegistered).map((p) => p.userId),
      "Hearing update",
      `${kase.reference}: ${detail}`,
      `/portal/cases/${kase.id}`,
    );
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/hearings");
    return {
      ok: true,
      emailJob: {
        recipients: recipientsForCase(db, kase),
        caseReference: kase.reference,
        caseTitle: kase.title,
        heading: status === "vacated" ? "Hearing vacated — do not attend" : status === "rescheduled" ? "Hearing rescheduled" : "Hearing update",
        detail: status === "vacated" ? `${detail} Please do not attend on the original date.${note ? ` ${note}` : ""}` : detail + (note ? ` Note: ${note}` : ""),
        when: formatWhen(hearing.startsAt),
        location: hearing.location,
      },
    };
  });
  return finishHearingAction(result);
}

function labelFor(t: string): string {
  return { directions: "Directions hearing", mention: "Mention", trial: "Trial", judgment: "Judgment" }[t] ?? "Hearing";
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function staff(user: { role: string; fullName: string }): string {
  return user.fullName + (user.role === "registrar" ? " (Registrar)" : user.role === "admin" ? " (Administrator)" : "");
}

/* State-aware forms (useActionState) --------------------------------- */

export async function scheduleHearingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return scheduleHearingAction(formData);
}

export async function updateHearingStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateHearingAction(formData);
}

/** Plain-form variant (result discarded). */
export async function updateHearingFormVoidAction(formData: FormData): Promise<void> {
  await updateHearingAction(formData);
}
