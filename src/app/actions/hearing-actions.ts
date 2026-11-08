"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hearingFormSchema } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManageHearings, canViewCase } from "@/lib/permissions";
import { writeAudit, notifyMany } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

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

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === data.caseId);
    if (!kase) return { error: "Case not found." };
    if (user.role === "registrar" && kase.courtId !== user.courtId) {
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
    return { ok: true };
  });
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

  return withDB((db) => {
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
    return { ok: true };
  });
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
