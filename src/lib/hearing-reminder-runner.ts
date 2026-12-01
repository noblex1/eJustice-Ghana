import "server-only";

import { sendHearingReminderEmail } from "./email";
import { formatCourtDate } from "./court-notices";
import {
  DEFAULT_REMINDER_POLICY,
  groupReminderUnits,
  reminderUnitKey,
  type ReminderEmailJob,
  type ReminderPolicyConfig,
} from "./hearing-reminders";
import {
  collectFreshReminderUnits,
  enqueueHearingReminders,
  loadReminderSource,
  loadRetryableHearingReminders,
  markHearingReminderStatus,
  toReminderRow,
  unitFromReminderRow,
} from "./hearing-reminder-data";
import type { HearingReminderDelivery } from "./types";

export interface ReminderSweepSummary {
  ranAt: string;
  /** Sittings in the 48-hour window (excluding notice-covered ones). */
  consideredSittings: number;
  /** Sittings with a reminder due right now. */
  dueSittings: number;
  /** New (sitting, recipient, kind) reminders queued this sweep. */
  newReminders: number;
  /** Grouped email messages actually sent. */
  emailsSent: number;
  /** Unit counts by final status. */
  sent: number;
  failed: number;
  skipped: number;
}

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number.parseInt(process.env[name] ?? "", 10);
  if (Number.isNaN(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

/** Reminder hours are Ghana-local and configurable (see .env.example). */
export function reminderPolicyFromEnv(): ReminderPolicyConfig {
  return {
    dayBeforeHour: intEnv("HEARING_REMINDER_DAY_BEFORE_HOUR", DEFAULT_REMINDER_POLICY.dayBeforeHour, 0, 23),
    morningOfHour: intEnv("HEARING_REMINDER_MORNING_OF_HOUR", DEFAULT_REMINDER_POLICY.morningOfHour, 0, 23),
  };
}

/**
 * One sweep of the automatic hearing reminders:
 *
 *   1. load sittings due in the reminder window (48h, Ghana calendar),
 *   2. skip anything an active court-not-sitting notice already covers,
 *   3. queue idempotent delivery rows for each due (sitting, recipient, kind),
 *   4. send one grouped email per person per kind,
 *   5. record sent / failed / skipped evidence.
 *
 * Safe to run as often as every few minutes — every unit is delivered at
 * most once, keyed by (sitting, recipient, kind).
 */
export async function runHearingReminderSweep(
  options: { now?: Date } = {},
): Promise<ReminderSweepSummary> {
  const now = options.now ?? new Date();
  const ranAt = now.toISOString();
  const empty: ReminderSweepSummary = {
    ranAt,
    consideredSittings: 0,
    dueSittings: 0,
    newReminders: 0,
    emailsSent: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
  };

  const source = await loadReminderSource(now);
  if (!source) return empty;

  const config = reminderPolicyFromEnv();
  const collected = await collectFreshReminderUnits(source, { now, config });

  // Failed deliveries are retried on every sweep while their sitting is
  // still due — a transient provider outage must not silence a reminder.
  const retryRows = (
    await loadRetryableHearingReminders([...collected.dueKindsBySitting.keys()])
  ).filter((row) => collected.dueKindsBySitting.get(row.hearingId)?.includes(row.kind));

  if (collected.units.length === 0 && retryRows.length === 0) {
    return {
      ...empty,
      consideredSittings: collected.consideredSittings,
      dueSittings: collected.dueSittings,
    };
  }

  // Durable evidence first (pending/skipped), then delivery — the same
  // two-phase order the court-not-sitting notices use. Retried rows reuse
  // their existing delivery row instead of inserting a new one.
  const inserted = await enqueueHearingReminders(
    collected.units.map((unit) => toReminderRow({ unit, createdAt: ranAt })),
  );
  const queued: HearingReminderDelivery[] = [...inserted, ...retryRows];
  const retryUnits = retryRows.map(unitFromReminderRow);
  const unitsByKey = new Map(
    [...collected.units, ...retryUnits].map((u) => [reminderUnitKey(u), u]),
  );

  // Pair each persisted row back to its unit (hearing+recipient+kind).
  const rowByKey = new Map<string, HearingReminderDelivery>();
  for (const row of queued) {
    rowByKey.set(`${row.hearingId}::${row.recipientKey}::${row.kind}`, row);
  }
  const pendingRows = queued.filter(
    (row) => row.status === "pending" || row.status === "failed",
  );

  // Group per person per kind: one email, all their sittings.
  const jobs: ReminderEmailJob[] = groupReminderUnits(
    pendingRows
      .map((row) => unitsByKey.get(`${row.hearingId}::${row.recipientKey}::${row.kind}`))
      .filter((u): u is NonNullable<typeof u> => !!u),
  );

  let emailsSent = 0;
  let sent = 0;
  let failed = 0;
  const failedIds: string[] = [];
  const sentIds: string[] = [];

  for (const job of jobs) {
    const matters = job.sittings.map((sitting) => ({
      reference: sitting.caseReference ?? sitting.id,
      title: sitting.caseTitle ?? sitting.hearingType,
      courtName: sitting.courtName,
      location: sitting.location,
      when: `${formatCourtDate(sitting.startsAt.slice(0, 10))} at ${new Date(
        sitting.startsAt,
      ).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true })}`,
    }));

    let ok = true;
    try {
      await sendHearingReminderEmail({
        to: job.recipient.email!,
        toName: job.recipient.name,
        kind: job.kind,
        matters,
        portalUrl: job.recipient.userId ? "/portal/hearings" : "/hearings",
      });
      emailsSent += 1;
    } catch (error) {
      ok = false;
      console.error(
        `[reminders] email to ${job.recipient.email} failed:`,
        error instanceof Error ? error.message : "unknown error",
      );
    }

    for (const sitting of job.sittings) {
      const row = rowByKey.get(`${sitting.id}::${job.recipientKey}::${job.kind}`);
      if (!row || (row.status !== "pending" && row.status !== "failed")) continue;
      if (ok) {
        sentIds.push(row.id);
        sent += 1;
      } else {
        failedIds.push(row.id);
        failed += 1;
      }
    }
  }

  const sentAt = new Date().toISOString();
  for (const id of sentIds) {
    await markHearingReminderStatus(id, "sent", { sentAt });
  }
  for (const id of failedIds) {
    await markHearingReminderStatus(id, "failed", {
      emailError: "Email delivery failed — the next sweep retries this reminder automatically.",
    });
  }

  const skipped = queued.filter((row) => row.status === "skipped").length;
  const summary: ReminderSweepSummary = {
    ranAt,
    consideredSittings: collected.consideredSittings,
    dueSittings: collected.dueSittings,
    newReminders: inserted.length,
    emailsSent,
    sent,
    failed,
    skipped,
  };
  console.log(
    `[reminders] window=${summary.consideredSittings} due=${summary.dueSittings} queued=${summary.newReminders} retried=${retryRows.length} emails=${summary.emailsSent} sent=${summary.sent} failed=${summary.failed} no-email=${summary.skipped}`,
  );
  return summary;
}
