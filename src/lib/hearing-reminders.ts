/**
 * Automatic hearing reminders — pure scheduling policy.
 *
 * Circular JS/2026/012 requires timely notices: parties must hear about a
 * sitting *before* they travel, not after. Every counsel and litigant on
 * record is nudged:
 *
 *   • the day before the sitting ("hearing tomorrow"), from a configurable
 *     morning hour (default 09:00 Ghana time), and
 *   • again on the morning of the sitting ("hearing today"), from a
 *     configurable early hour (default 07:00).
 *
 * Ghana's calendar is authoritative: sittings are dated in Africa/Accra
 * regardless of the server's timezone. Each (sitting, recipient, kind)
 * triple is delivered at most once — the delivery row is the idempotency
 * key and the evidence.
 */
import {
  recipientsForCase,
  type CourtNoticeSource,
  type SittingRecipient,
} from "./court-notices";
import type { HearingReminderKind } from "./types";

export const ACCRA_TIMEZONE = "Africa/Accra";

/** Reminder window in hours: only today's and tomorrow's sittings matter. */
export const REMINDER_WINDOW_HOURS = 48;

export interface ReminderPolicyConfig {
  /** Ghana hour from which day-before reminders may go out. */
  dayBeforeHour: number;
  /** Ghana hour from which morning-of reminders may go out. */
  morningOfHour: number;
}

export const DEFAULT_REMINDER_POLICY: ReminderPolicyConfig = {
  dayBeforeHour: 9,
  morningOfHour: 7,
};

/* ------------------------------------------------------------------ */
/* Ghana time                                                          */

export interface AccraParts {
  year: string;
  month: string;
  day: string;
  hour: number;
  minute: number;
}

/** Calendar parts of an instant in Ghana (Africa/Accra, UTC+0). */
export function accraParts(date: Date): AccraParts {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: ACCRA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) parts[part.type] = part.value;
  return {
    year: parts.year ?? "",
    month: parts.month ?? "",
    day: parts.day ?? "",
    hour: Number(parts.hour ?? 0),
    minute: Number(parts.minute ?? 0),
  };
}

/** `YYYY-MM-DD` for the Ghana calendar date of an instant. */
export function accraDateInput(date: Date): string {
  const p = accraParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/** `YYYY-MM-DD` plus n days (UTC arithmetic — Ghana has no DST). */
export function dateInputPlusDays(dateInput: string, days: number): string {
  const d = new Date(`${dateInput}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Due kinds                                                           */

/** Which reminders are due for a sitting right now. */
export function dueReminderKinds(
  now: Date,
  startsAt: Date,
  config: ReminderPolicyConfig = DEFAULT_REMINDER_POLICY,
): HearingReminderKind[] {
  if (startsAt.getTime() <= now.getTime()) return [];
  const today = accraDateInput(now);
  const tomorrow = dateInputPlusDays(today, 1);
  const sittingDate = accraDateInput(startsAt);
  const nowHour = accraParts(now).hour;

  const kinds: HearingReminderKind[] = [];
  if (sittingDate === tomorrow && nowHour >= config.dayBeforeHour) kinds.push("day_before");
  if (sittingDate === today && nowHour >= config.morningOfHour) kinds.push("morning_of");
  return kinds;
}

/* ------------------------------------------------------------------ */
/* Sitting + recipient resolution                                      */

export interface ReminderSittingRef {
  id: string;
  sittingKind: "case_hearing" | "schedule_entry";
  caseId?: string;
  caseReference?: string;
  caseTitle?: string;
  courtId?: string;
  courtName: string;
  startsAt: string;
  location: string;
  hearingType: string;
}

export interface WindowSitting {
  sitting: ReminderSittingRef;
  recipients: SittingRecipient[];
  kinds: HearingReminderKind[];
  /** True when an active court-not-sitting notice covers this sitting — no
   *  reminder may be sent, but the registry still sees it in the overview. */
  coveredByNotice: boolean;
}

export interface ReminderUnit {
  kind: HearingReminderKind;
  sitting: ReminderSittingRef;
  recipient: SittingRecipient;
  recipientKey: string;
}

export function recipientKeyOf(recipient: SittingRecipient): string {
  return recipient.userId
    ? `u:${recipient.userId}`
    : recipient.email
      ? `e:${recipient.email.toLowerCase()}`
      : `n:${recipient.name.toLowerCase()}:${recipient.phone ?? ""}`;
}

export function reminderUnitKey(unit: {
  sitting: { id: string };
  recipientKey: string;
  kind: HearingReminderKind;
}): string {
  return `${unit.sitting.id}::${unit.recipientKey}::${unit.kind}`;
}

/**
 * Every sitting in the reminder window — including ones already covered by
 * an active court-not-sitting notice (flagged, no reminders due for them).
 */
export function listWindowSittings(
  source: CourtNoticeSource,
  options: {
    now: Date;
    config?: ReminderPolicyConfig;
    /** `${courtId ?? courtName-lower}::${accra date}` — notice already sent. */
    blockedCourtDates?: Set<string>;
  },
): WindowSitting[] {
  const config = options.config ?? DEFAULT_REMINDER_POLICY;
  const nowMs = options.now.getTime();
  const windowEnd = nowMs + REMINDER_WINDOW_HOURS * 3_600_000;
  const blocked = (courtId: string | undefined, courtName: string, startsAt: string): boolean =>
    !!options.blockedCourtDates?.has(
      `${courtId ?? courtName.trim().toLowerCase()}::${accraDateInput(new Date(startsAt))}`,
    );

  const out: WindowSitting[] = [];
  const push = (sitting: ReminderSittingRef, recipients: SittingRecipient[], startsAt: string, covered: boolean): void => {
    out.push({
      sitting,
      recipients,
      kinds: covered ? [] : dueReminderKinds(options.now, new Date(startsAt), config),
      coveredByNotice: covered,
    });
  };

  for (const hearing of source.hearings) {
    if (hearing.status !== "scheduled" && hearing.status !== "rescheduled") continue;
    const startMs = new Date(hearing.startsAt).getTime();
    if (startMs <= nowMs || startMs >= windowEnd) continue;

    const court = source.courts.find((c) => c.id === hearing.courtId);
    const courtName = court?.name ?? "";
    const kase = source.cases.find((c) => c.id === hearing.caseId);
    if (!kase) continue; // no structured party record → nobody to remind

    push(
      {
        id: hearing.id,
        sittingKind: "case_hearing",
        caseId: kase.id,
        caseReference: kase.reference,
        caseTitle: kase.title,
        courtId: hearing.courtId,
        courtName,
        startsAt: hearing.startsAt,
        location: hearing.location,
        hearingType: hearing.type,
      },
      recipientsForCase(source, kase),
      hearing.startsAt,
      blocked(hearing.courtId, courtName, hearing.startsAt),
    );
  }

  for (const entry of source.scheduledHearings) {
    if (entry.status !== "scheduled" || !entry.published) continue;
    const startMs = new Date(entry.scheduledAt).getTime();
    if (startMs <= nowMs || startMs >= windowEnd) continue;

    // Registry entries carry no structured contacts unless they reference a
    // platform case; unlinked entries cannot be reminded by email.
    const linkedCase = entry.caseRef
      ? source.cases.find(
          (c) => c.reference.trim().toLowerCase() === entry.caseRef!.trim().toLowerCase(),
        )
      : undefined;
    if (!linkedCase) continue;

    push(
      {
        id: entry.id,
        sittingKind: "schedule_entry",
        caseId: linkedCase.id,
        caseReference: linkedCase.reference ?? entry.caseRef,
        caseTitle: linkedCase.title ?? entry.caseTitle,
        courtId: entry.courtId,
        courtName: entry.courtName,
        startsAt: entry.scheduledAt,
        location: entry.location,
        hearingType: entry.hearingType,
      },
      recipientsForCase(source, linkedCase),
      entry.scheduledAt,
      blocked(entry.courtId, entry.courtName, entry.scheduledAt),
    );
  }

  return out.sort((a, b) => a.sitting.startsAt.localeCompare(b.sitting.startsAt));
}

/** Flattens window sittings into due (sitting, recipient, kind) units. */
export function collectDueReminderUnits(
  source: CourtNoticeSource,
  options: {
    now: Date;
    config?: ReminderPolicyConfig;
    blockedCourtDates?: Set<string>;
    /** reminderUnitKey values already delivered — never repeat a nudge. */
    alreadySentKeys?: Set<string>;
  },
): {
  units: ReminderUnit[];
  consideredSittings: number;
  dueSittings: number;
  /** sitting id → kinds currently due (for retry filtering of failed rows). */
  dueKindsBySitting: Map<string, HearingReminderKind[]>;
} {
  const sittings = listWindowSittings(source, options);
  const units: ReminderUnit[] = [];
  const dueKindsBySitting = new Map<string, HearingReminderKind[]>();
  let dueSittings = 0;

  for (const s of sittings) {
    if (s.coveredByNotice || s.kinds.length === 0) continue;
    dueSittings += 1;
    dueKindsBySitting.set(s.sitting.id, s.kinds);
    for (const kind of s.kinds) {
      for (const recipient of s.recipients) {
        const unit: ReminderUnit = {
          kind,
          sitting: s.sitting,
          recipient,
          recipientKey: recipientKeyOf(recipient),
        };
        if (options.alreadySentKeys?.has(reminderUnitKey(unit))) continue;
        units.push(unit);
      }
    }
  }

  return { units, consideredSittings: sittings.length, dueSittings, dueKindsBySitting };
}

/* ------------------------------------------------------------------ */
/* One email per person per kind                                       */

export interface ReminderEmailJob {
  kind: HearingReminderKind;
  recipient: SittingRecipient;
  recipientKey: string;
  /** Every sitting covered by this one message (deduplicated). */
  sittings: ReminderSittingRef[];
}

/** Groups units so a lawyer with three matters tomorrow gets ONE email. */
export function groupReminderUnits(units: ReminderUnit[]): ReminderEmailJob[] {
  const jobs = new Map<string, ReminderEmailJob>();
  for (const unit of units) {
    const key = `${unit.kind}::${unit.recipientKey}`;
    let job = jobs.get(key);
    if (!job) {
      job = {
        kind: unit.kind,
        recipient: unit.recipient,
        recipientKey: unit.recipientKey,
        sittings: [],
      };
      jobs.set(key, job);
    }
    if (!job.sittings.some((s) => s.id === unit.sitting.id)) {
      job.sittings.push(unit.sitting);
    }
  }
  return [...jobs.values()].sort((a, b) => a.recipient.name.localeCompare(b.recipient.name));
}
