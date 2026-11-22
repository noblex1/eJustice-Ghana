"use server";

import { requireRole } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/lib/action-state";
import type { CourtNotice, CourtNoticeRecipient, NoticeEmailProvider } from "@/lib/types";
import {
  findAffectedSittings,
  groupNoticeRecipients,
  parseExtraRecipients,
  noticeSummary,
  formatCourtDate,
  noticeReasonLabel,
} from "@/lib/court-notices";
import { sendCourtNoticeEmail } from "@/lib/email";
import { createNotification } from "@/lib/queries";

/**
 * Creates and publishes a court-not-sitting notice, immediately sending
 * emails and in-app notifications to all affected counsel and litigants.
 *
 * This is the server action that implements circular JS/2026/012
 * (12 October 2026): mandatory notification without delay whenever a
 * court cannot sit.
 */
export async function createCourtNoticeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("registrar", "admin");

  const courtId = String(formData.get("courtId") ?? "");
  const courtName = String(formData.get("courtName") ?? "").trim();
  const courtDate = String(formData.get("courtDate") ?? "").trim();
  const reason = String(formData.get("reason") ?? "") as CourtNotice["reason"];
  const message = String(formData.get("message") ?? "").trim();
  const nextSittingAt = String(formData.get("nextSittingAt") ?? "").trim() || undefined;
  const wholeCourt = String(formData.get("wholeCourt") ?? "") === "true";
  const extraRecipientsRaw = String(formData.get("extraRecipients") ?? "");

  if (!courtName || !courtDate || !reason || !message) {
    return { error: "All fields are required." };
  }

  // Validate date format
  const dateMatch = /^\d{4}-\d{2}-\d{2}$/.test(courtDate);
  if (!dateMatch) {
    return { error: "Invalid court date format." };
  }

  if (nextSittingAt && !/^\d{4}-\d{2}-\d{2}$/.test(nextSittingAt)) {
    return { error: "Invalid next sitting date format." };
  }

  // Parse additional recipients
  const { recipients: extraRecipients, invalid: invalidLines } =
    parseExtraRecipients(extraRecipientsRaw);

  if (invalidLines.length > 0) {
    return {
      error: `Could not parse ${invalidLines.length} recipient line(s). Check the format and try again.`,
    };
  }

  return withDB(async (db) => {
    // Find affected sittings
    const sittings = findAffectedSittings(db, { courtId, courtName, courtDate });

    if (sittings.length === 0 && extraRecipients.length === 0) {
      return {
        error:
          "No hearings found for this court and date, and no additional recipients were added. Add recipients or check the date.",
      };
    }

    // Group recipients
    const groups = groupNoticeRecipients(sittings, extraRecipients);

    if (groups.length === 0) {
      return {
        error:
          "No recipients found. The affected matters may not have contact details on record.",
      };
    }

    // Create notice record
    const noticeId = `cn-${crypto.randomUUID()}`;
    const counter = ++db.counters.courtNotices;
    const reference = `CN-${new Date().getFullYear()}-${String(counter).padStart(6, "0")}`;

    const notice: CourtNotice = {
      id: noticeId,
      reference,
      courtId: courtId || sittings[0]?.courtId || "",
      courtName,
      courtDate,
      reason,
      message,
      nextSittingAt,
      wholeCourt,
      affectedSittingIds: sittings.map((s) => s.id),
      affectedCaseIds: [...new Set(sittings.map((s) => s.caseId).filter(Boolean) as string[])],
      published: true,
      createdById: user.id,
      createdByName: user.fullName,
      createdAt: new Date().toISOString(),
      recipientCount: groups.length,
      emailSentCount: 0,
      emailFailedCount: 0,
      missingEmailCount: 0,
    };

    db.courtNotices.push(notice);

    // Create recipient records and send notifications
    let emailSentCount = 0;
    let emailFailedCount = 0;
    let missingEmailCount = 0;

    for (const group of groups) {
      const recipientId = `cnr-${crypto.randomUUID()}`;

      const recipient: CourtNoticeRecipient = {
        id: recipientId,
        noticeId: notice.id,
        userId: group.userId,
        caseId: group.matters[0]?.caseId,
        caseReference: group.matters[0]?.reference,
        hearingId: group.matters[0]?.hearingId,
        recipientName: group.name,
        recipientRole: group.roles.join(", "),
        email: group.email,
        phone: group.phone,
        emailStatus: "skipped",
      };

      // Send email if address available
      if (group.email) {
        try {
          const portalUrl = group.userId ? "/portal/notifications" : "/hearings";

          const provider: NoticeEmailProvider = await sendCourtNoticeEmail({
            to: group.email,
            toName: group.name,
            reference: notice.reference,
            courtName: notice.courtName,
            courtDate: formatCourtDate(notice.courtDate),
            reasonLabel: noticeReasonLabel(notice.reason),
            message: notice.message,
            nextSitting: notice.nextSittingAt
              ? formatCourtDate(notice.nextSittingAt)
              : undefined,
            cases: group.matters.map((m) => ({
              reference: m.reference,
              title: m.title,
            })),
            portalUrl,
          });

          recipient.emailStatus = "sent";
          recipient.emailProvider = provider;
          recipient.sentAt = new Date().toISOString();
          emailSentCount++;
        } catch (error) {
          recipient.emailStatus = "failed";
          recipient.emailError =
            error instanceof Error ? error.message : "Unknown error";
          emailFailedCount++;
        }
      } else {
        missingEmailCount++;
      }

      db.courtNoticeRecipients.push(recipient);

      // Create in-app notification for registered users
      if (group.userId) {
        const summaryText = noticeSummary({
          courtName: notice.courtName,
          courtDate: notice.courtDate,
          reason: notice.reason,
          nextSittingAt: notice.nextSittingAt,
        });

        createNotification(db, {
          userId: group.userId,
          type: "court_notice",
          title: "Court will not sit",
          body: summaryText,
          caseId: group.matters[0]?.caseId,
          actionLabel: "View notice",
          actionUrl: `/portal/notices/${notice.id}`,
        });
      }
    }

    // Update notice counters
    notice.emailSentCount = emailSentCount;
    notice.emailFailedCount = emailFailedCount;
    notice.missingEmailCount = missingEmailCount;

    revalidatePath("/portal/registrar");
    revalidatePath("/portal/registrar/notices");
    revalidatePath("/portal/notices");
    revalidatePath("/hearings");

    return {
      ok: true,
      message: `Notice ${reference} published. ${emailSentCount} email(s) sent, ${missingEmailCount} without email address.${emailFailedCount > 0 ? ` ${emailFailedCount} failed.` : ""}`,
    };
  });
}

/**
 * Withdraws a published notice (for corrections or cancellations).
 */
export async function withdrawCourtNoticeAction(
  noticeId: string,
): Promise<ActionState> {
  const user = await requireRole("registrar", "admin");

  return withDB((db) => {
    const notice = db.courtNotices.find((n) => n.id === noticeId);

    if (!notice) {
      return { error: "Notice not found." };
    }

    if (notice.withdrawnAt) {
      return { error: "This notice has already been withdrawn." };
    }

    notice.withdrawnAt = new Date().toISOString();
    notice.withdrawnById = user.id;

    revalidatePath("/portal/registrar/notices");
    revalidatePath(`/portal/notices/${noticeId}`);

    return { ok: true, message: "Notice withdrawn." };
  });
}
