"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireRole } from "@/lib/auth";
import { canPublishCourtNotice, PermissionError } from "@/lib/permissions";
import { flattenIssues } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";
import { sendCourtNoticeEmail } from "@/lib/email";
import type { ActionState } from "@/lib/action-state";
import type { CourtNotice, CourtNoticeRecipient } from "@/lib/types";
import {
  findAffectedSittings,
  formatCourtDate,
  groupNoticeRecipients,
  noticeReasonLabel,
  noticeSummary,
  parseExtraRecipients,
  toCourtDateInput,
} from "@/lib/court-notices";
import {
  getRegistryCourtNotice,
  hasActiveCourtNotice,
  loadCourtNoticeSource,
  nextCourtNoticeReference,
  saveCourtNoticeDelivery,
  saveCourtNoticeDraft,
  withdrawCourtNotice,
  type NoticeDeliveryUpdate,
} from "@/lib/court-notice-data";

const createSchema = z.object({
  courtId: z.string().min(1, "Choose a court."),
  courtDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date the court will not sit."),
  reason: z.enum(
    [
      "judge_unavailable",
      "official_duty",
      "court_recess",
      "public_holiday",
      "security",
      "utility",
      "weather",
      "other",
    ],
    "Choose a reason.",
  ),
  message: z
    .string()
    .trim()
    .min(10, "Explain the cancellation in at least 10 characters.")
    .max(2000, "Keep the official message below 2,000 characters."),
  nextSittingAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid next sitting date.")
    .or(z.literal("")),
  extraRecipients: z.string().max(10_000).default(""),
});

function revalidateNotices(id?: string): void {
  revalidatePath("/portal/registrar");
  revalidatePath("/portal/registrar/notices");
  revalidatePath("/portal/notices");
  revalidatePath("/portal/notifications");
  revalidatePath("/portal/hearings");
  revalidatePath("/portal/cause-list");
  revalidatePath("/hearings");
  if (id) {
    revalidatePath(`/portal/registrar/notices/${id}`);
    revalidatePath(`/portal/notices/${id}`);
  }
}

/**
 * Declares that a court will not sit, immediately notifies every registered
 * party/counsel, emails each reachable person once, vacates the affected
 * sittings and records delivery evidence (circular JS/2026/012).
 *
 * Email delivery deliberately happens OUTSIDE `withDB`: that transaction is
 * synchronous, so awaiting sends inside it would save before delivery ends.
 */
export async function createCourtNoticeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("registrar", "admin");
  const parsed = createSchema.safeParse({
    courtId: String(formData.get("courtId") ?? ""),
    courtDate: String(formData.get("courtDate") ?? ""),
    reason: String(formData.get("reason") ?? ""),
    message: String(formData.get("message") ?? ""),
    nextSittingAt: String(formData.get("nextSittingAt") ?? ""),
    extraRecipients: String(formData.get("extraRecipients") ?? ""),
  });
  if (!parsed.success) {
    return { error: "Check the notice details.", fieldErrors: flattenIssues(parsed.error) };
  }
  const data = parsed.data;
  const today = toCourtDateInput(new Date());
  if (data.courtDate < today) {
    return { error: "The court date cannot be in the past.", fieldErrors: { courtDate: "Choose today or a future date." } };
  }
  if (!Number.isFinite(new Date(`${data.courtDate}T12:00:00`).getTime())) {
    return { error: "Choose a valid court date." };
  }
  if (data.nextSittingAt && data.nextSittingAt <= data.courtDate) {
    return {
      error: "The next sitting must be after the cancelled sitting.",
      fieldErrors: { nextSittingAt: "Choose a later date." },
    };
  }

  const { recipients: extraRecipients, invalid } = parseExtraRecipients(data.extraRecipients);
  if (invalid.length > 0) {
    return {
      error: `Check ${invalid.length} additional recipient line${invalid.length === 1 ? "" : "s"}. Use Name <email@example.com> or Name | email | phone.`,
      fieldErrors: { extraRecipients: invalid.join(" · ") },
    };
  }

  // The court name is always loaded from the trusted court directory; never
  // trust a hidden form field or allow a registrar to act for another court.
  const context = await loadCourtNoticeSource(data.courtId, data.courtDate);
  if (!context) return { error: "That court is not in the court directory." };
  if (!canPublishCourtNotice(user, context.court.id)) throw new PermissionError();
  if (await hasActiveCourtNotice(context.court.id, data.courtDate)) {
    return {
      error: `An active notice already exists for ${context.court.name} on ${formatCourtDate(data.courtDate)}. Withdraw that notice before publishing a replacement.`,
    };
  }

  const sittings = findAffectedSittings(context.source, {
    courtId: context.court.id,
    courtName: context.court.name,
    courtDate: data.courtDate,
  });
  if (sittings.length === 0 && extraRecipients.length === 0) {
    return {
      error:
        "No scheduled sittings were found for that court and date. Check the details or add additional recipients to publish a registry notice.",
    };
  }

  const groups = groupNoticeRecipients(sittings, extraRecipients);
  const reference = await nextCourtNoticeReference();
  const noticeId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const notice: CourtNotice = {
    id: noticeId,
    reference,
    courtId: context.court.id,
    courtName: context.court.name,
    courtDate: data.courtDate,
    reason: data.reason,
    message: data.message,
    nextSittingAt: data.nextSittingAt || undefined,
    wholeCourt: true,
    affectedSittingIds: sittings.map((s) => s.id),
    affectedCaseIds: [...new Set(sittings.map((s) => s.caseId).filter((id): id is string => !!id))],
    published: true,
    createdById: user.id,
    createdByName: user.fullName,
    createdAt,
    recipientCount: groups.length,
    emailSentCount: 0,
    emailFailedCount: 0,
    missingEmailCount: groups.filter((g) => !g.email).length,
  };

  const recipients: CourtNoticeRecipient[] = groups.map((group) => ({
    id: crypto.randomUUID(),
    noticeId,
    userId: group.userId,
    caseId: group.matters[0]?.caseId,
    caseReference: group.matters[0]?.reference,
    hearingId: group.matters[0]?.hearingId,
    recipientName: group.name,
    recipientRole: group.roles.join(", ") || "Party on record",
    email: group.email,
    phone: group.phone,
    emailStatus: "skipped",
    emailError: group.email ? undefined : "No email address on record.",
  }));

  const summary = noticeSummary({
    courtName: notice.courtName,
    courtDate: notice.courtDate,
    reason: notice.reason,
    nextSittingAt: notice.nextSittingAt,
  });
  const notificationBodies = new Map<string, string>();
  groups.forEach((group, index) => {
    if (!group.userId) return;
    const matters = group.matters.map((m) => m.reference).filter((r) => r !== "Registry notice");
    notificationBodies.set(
      group.userId,
      `${summary} ${notice.message}${matters.length ? ` Affected: ${matters.join(", ")}.` : ""} Dismiss this notice only after reading it. Reference ${reference}.`,
    );
    // Keep the recipient/case link aligned even if the data adapter reorders.
    recipients[index]!.caseId = group.matters.find((m) => m.caseId)?.caseId;
  });

  try {
    // This first save creates durable recipient rows and notifications before
    // any external request. Delivery statuses are filled in below.
    await saveCourtNoticeDraft({ notice, recipients, sittings, notificationBodies });
  } catch (error) {
    if (error instanceof Error && /duplicate|unique/i.test(error.message)) {
      return { error: "An active notice already exists for this court and date." };
    }
    throw error;
  }

  const updates: NoticeDeliveryUpdate[] = [];
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index]!;
    const recipient = recipients[index]!;
    if (!group.email) {
      updates.push({
        id: recipient.id,
        emailStatus: "skipped",
        emailError: "No email address on record.",
      });
      continue;
    }
    try {
      const provider = await sendCourtNoticeEmail({
        to: group.email,
        toName: group.name,
        reference,
        courtName: notice.courtName,
        courtDate: formatCourtDate(notice.courtDate),
        reasonLabel: noticeReasonLabel(notice.reason),
        message: notice.message,
        nextSitting: notice.nextSittingAt
          ? formatCourtDate(notice.nextSittingAt)
          : undefined,
        cases: group.matters
          .filter((m) => m.reference !== "Registry notice")
          .map((m) => ({ reference: m.reference, title: m.title })),
        portalUrl: group.userId ? `/portal/notices/${notice.id}` : "/hearings",
      });
      updates.push({
        id: recipient.id,
        emailStatus: "sent",
        emailProvider: provider,
        sentAt: new Date().toISOString(),
      });
    } catch (error) {
      updates.push({
        id: recipient.id,
        emailStatus: "failed",
        emailError: error instanceof Error ? error.message : "Email delivery failed.",
      });
    }
  }

  const counts = {
    emailSentCount: updates.filter((u) => u.emailStatus === "sent").length,
    emailFailedCount: updates.filter((u) => u.emailStatus === "failed").length,
    missingEmailCount: updates.filter((u) => u.emailStatus === "skipped").length,
  };
  await saveCourtNoticeDelivery(notice.id, updates, counts);

  writeAudit({
    actorId: user.id,
    actorLabel: `${user.fullName} (${user.role === "admin" ? "Administrator" : "Registrar"})`,
    action: "court_notice.published",
    targetType: "court_notice",
    targetId: notice.id,
    detail: `${notice.reference} — ${notice.courtName}, ${notice.courtDate}; ${sittings.length} sitting(s); ${counts.emailSentCount}/${groups.length} email(s) sent; ${counts.emailFailedCount} failed; ${counts.missingEmailCount} without email`,
  });
  revalidateNotices(notice.id);

  return {
    ok: true,
    id: notice.id,
    message: `Notice ${reference} published for ${sittings.length} sitting${sittings.length === 1 ? "" : "s"}. ${counts.emailSentCount} email${counts.emailSentCount === 1 ? "" : "s"} sent, ${counts.missingEmailCount} recipient${counts.missingEmailCount === 1 ? "" : "s"} without an email address${counts.emailFailedCount ? `, ${counts.emailFailedCount} failed` : ""}. Registered recipients also received an in-app alert.`,
  };
}

/** Withdraw the public announcement and stop repeat publications being
 *  blocked. Previously sent emails cannot be recalled and cancelled sittings
 *  are deliberately not reinstated automatically. */
export async function withdrawCourtNoticeStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("registrar", "admin");
  const noticeId = String(formData.get("noticeId") ?? "");
  const detail = await getRegistryCourtNotice(noticeId);
  if (!detail) return { error: "Notice not found." };
  if (!canPublishCourtNotice(user, detail.notice.courtId)) throw new PermissionError();
  if (detail.notice.withdrawnAt) return { error: "This notice has already been withdrawn." };

  await withdrawCourtNotice(noticeId, user.id);
  writeAudit({
    actorId: user.id,
    actorLabel: user.fullName,
    action: "court_notice.withdrawn",
    targetType: "court_notice",
    targetId: noticeId,
    detail: `${detail.notice.reference} withdrawn; affected sittings remain cancelled/vacated`,
  });
  revalidateNotices(noticeId);
  return {
    ok: true,
    message: "The notice has been withdrawn from the public board. Already-sent emails remain delivered and affected sittings stay cancelled.",
  };
}
