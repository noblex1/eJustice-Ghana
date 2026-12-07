import "server-only";

import { getDB, withDB } from "./demo/store";
import { isSupabaseDataMode, serviceSupabase } from "./supabase/server";
import { userHasCourt } from "./permissions";
import {
  accraDateInput,
  collectDueReminderUnits,
  dateInputPlusDays,
  listWindowSittings,
  reminderUnitKey,
  REMINDER_WINDOW_HOURS,
  type ReminderPolicyConfig,
  type ReminderSittingRef,
  type ReminderUnit,
} from "./hearing-reminders";
import {
  check,
  mapCase,
  mapHearing,
  mapProfile,
  mapScheduledHearing,
} from "./court-notice-data";
import type { CourtNoticeSource } from "./court-notices";
import type {
  CaseRecord,
  HearingReminderDelivery,
  HearingReminderKind,
  HearingReminderStatus,
  Profile,
} from "./types";

type Row = Record<string, unknown>;

const str = (value: unknown): string => String(value ?? "");
const optional = (value: unknown): string | undefined =>
  value === null || value === undefined || value === "" ? undefined : String(value);

/* ------------------------------------------------------------------ */
/* Reminder window source                                              */

/** Only sittings inside the reminder window are loaded in Supabase mode. */
export async function loadReminderSource(now: Date): Promise<CourtNoticeSource | null> {
  if (!isSupabaseDataMode()) return getDB();

  const from = now.toISOString();
  const to = new Date(now.getTime() + REMINDER_WINDOW_HOURS * 3_600_000).toISOString();
  const supabase = serviceSupabase();

  const [hearingsResult, schedulesResult] = await Promise.all([
    supabase
      .from("hearings")
      .select("*")
      .in("status", ["scheduled", "rescheduled"])
      .gt("starts_at", from)
      .lt("starts_at", to),
    supabase
      .from("scheduled_hearings")
      .select("*")
      .eq("status", "scheduled")
      .eq("published", true)
      .gt("scheduled_at", from)
      .lt("scheduled_at", to),
  ]);
  check(hearingsResult.error, "Reminder hearings lookup");
  check(schedulesResult.error, "Reminder schedule lookup");

  const hearings = ((hearingsResult.data ?? []) as Row[]).map(mapHearing);
  const schedules = ((schedulesResult.data ?? []) as Row[]).map(mapScheduledHearing);

  const caseIds = [...new Set(hearings.map((h) => h.caseId))];
  const caseRefs = [
    ...new Set(
      schedules
        .map((entry) => entry.caseRef?.trim())
        .filter((ref): ref is string => !!ref),
    ),
  ];

  const cases: CaseRecord[] = [];
  const [byId, byRef] = await Promise.all([
    caseIds.length > 0
      ? supabase.from("cases").select("*,case_parties(*)").in("id", caseIds)
      : Promise.resolve({ data: [], error: null }),
    caseRefs.length > 0
      ? supabase.from("cases").select("*,case_parties(*)").in("reference", caseRefs)
      : Promise.resolve({ data: [], error: null }),
  ]);
  check(byId.error, "Reminder cases lookup (by id)");
  check(byRef.error, "Reminder cases lookup (by reference)");
  const seenCaseIds = new Set<string>();
  for (const row of [...((byId.data ?? []) as Row[]), ...((byRef.data ?? []) as Row[])]) {
    const kase = mapCase(row);
    if (seenCaseIds.has(kase.id)) continue;
    seenCaseIds.add(kase.id);
    cases.push(kase);
  }

  const profileIds = new Set<string>();
  for (const kase of cases) {
    profileIds.add(kase.filedById);
    for (const party of kase.parties) {
      if (party.userId) profileIds.add(party.userId);
      if (party.repLawyerId) profileIds.add(party.repLawyerId);
    }
  }

  let profiles: Profile[] = [];
  if (profileIds.size > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id,email,full_name,role,court_id,phone,status,created_at")
      .in("id", [...profileIds]);
    check(error, "Reminder profile lookup");
    profiles = ((data ?? []) as Row[]).map(mapProfile);
  }

  return { profiles, courts: [], cases, hearings, scheduledHearings: schedules };
}

/* ------------------------------------------------------------------ */
/* Court-notice overlap                                                */

/** Courts that already have an active not-sitting notice today/tomorrow —
 *  contradicting reminders must never go out for those dates. */
export async function loadBlockedCourtDates(now: Date): Promise<Set<string>> {
  const today = accraDateInput(now);
  const tomorrow = dateInputPlusDays(today, 1);

  const blockKey = (courtId: string | undefined, courtName: string, courtDate: string): string =>
    `${courtId ?? courtName.trim().toLowerCase()}::${courtDate}`;

  if (!isSupabaseDataMode()) {
    const blocked = new Set<string>();
    for (const notice of getDB().courtNotices) {
      if (!notice.published || notice.withdrawnAt) continue;
      if (notice.courtDate !== today && notice.courtDate !== tomorrow) continue;
      blocked.add(blockKey(notice.courtId, notice.courtName, notice.courtDate));
    }
    return blocked;
  }

  const { data, error } = await serviceSupabase()
    .from("court_notices")
    .select("court_id,court_name,court_date")
    .eq("published", true)
    .is("withdrawn_at", null)
    .in("court_date", [today, tomorrow]);
  check(error, "Court notice overlap lookup");
  const blocked = new Set<string>();
  for (const row of (data ?? []) as Row[]) {
    const courtDate = str(row.court_date);
    blocked.add(blockKey(optional(row.court_id), str(row.court_name), courtDate));
  }
  return blocked;
}

/* ------------------------------------------------------------------ */
/* Idempotency + persistence                                           */

export function toReminderRow(input: {
  unit: ReminderUnit;
  createdAt: string;
}): HearingReminderDelivery {
  const { unit } = input;
  return {
    id: crypto.randomUUID(),
    hearingId: unit.sitting.id,
    sittingKind: unit.sitting.sittingKind,
    startsAt: unit.sitting.startsAt,
    courtId: unit.sitting.courtId,
    courtName: unit.sitting.courtName,
    caseId: unit.sitting.caseId,
    caseReference: unit.sitting.caseReference,
    caseTitle: unit.sitting.caseTitle,
    location: unit.sitting.location,
    kind: unit.kind,
    userId: unit.recipient.userId,
    recipientName: unit.recipient.name,
    recipientRole: unit.recipient.role,
    email: unit.recipient.email,
    phone: unit.recipient.phone,
    recipientKey: unit.recipientKey,
    status: unit.recipient.email ? "pending" : "skipped",
    emailError: unit.recipient.email ? undefined : "No email address on record.",
    createdAt: input.createdAt,
  };
}

function reminderRow(row: HearingReminderDelivery): Row {
  return {
    id: row.id,
    hearing_id: row.hearingId,
    sitting_kind: row.sittingKind,
    starts_at: row.startsAt,
    court_id: row.courtId ?? null,
    court_name: row.courtName,
    case_id: row.caseId ?? null,
    case_reference: row.caseReference ?? null,
    case_title: row.caseTitle ?? null,
    location: row.location ?? null,
    kind: row.kind,
    user_id: row.userId ?? null,
    recipient_name: row.recipientName,
    recipient_role: row.recipientRole,
    email: row.email ?? null,
    phone: row.phone ?? null,
    recipient_key: row.recipientKey,
    status: row.status,
    email_error: row.emailError ?? null,
    sent_at: row.sentAt ?? null,
    created_at: row.createdAt,
  };
}

export function mapHearingReminder(row: Row): HearingReminderDelivery {
  return {
    id: str(row.id),
    hearingId: str(row.hearing_id),
    sittingKind: str(row.sitting_kind) === "schedule_entry" ? "schedule_entry" : "case_hearing",
    startsAt: str(row.starts_at),
    courtId: optional(row.court_id),
    courtName: str(row.court_name),
    caseId: optional(row.case_id),
    caseReference: optional(row.case_reference),
    caseTitle: optional(row.case_title),
    location: optional(row.location),
    kind: str(row.kind) === "morning_of" ? "morning_of" : "day_before",
    userId: optional(row.user_id),
    recipientName: str(row.recipient_name),
    recipientRole: str(row.recipient_role),
    email: optional(row.email),
    phone: optional(row.phone),
    recipientKey: str(row.recipient_key),
    status: (["pending", "sent", "failed", "skipped"] as const).includes(
      str(row.status) as HearingReminderStatus,
    )
      ? (str(row.status) as HearingReminderStatus)
      : "pending",
    emailError: optional(row.email_error),
    sentAt: optional(row.sent_at),
    createdAt: str(row.created_at),
  };
}

/** Keys of reminders that already went out (or are in flight). Failed rows
 *  are deliberately excluded so the next sweep retries them. */
export async function loadExistingReminderKeys(
  hearingIds: string[],
): Promise<Set<string>> {
  if (hearingIds.length === 0) return new Set();
  if (!isSupabaseDataMode()) {
    const keys = new Set<string>();
    for (const row of getDB().hearingReminders) {
      if (row.status === "failed") continue;
      if (hearingIds.includes(row.hearingId)) {
        keys.add(`${row.hearingId}::${row.recipientKey}::${row.kind}`);
      }
    }
    return keys;
  }
  const { data, error } = await serviceSupabase()
    .from("hearing_reminders")
    .select("hearing_id,recipient_key,kind")
    .in("hearing_id", hearingIds)
    .in("status", ["pending", "sent", "skipped"]);
  check(error, "Existing reminders lookup");
  const keys = new Set<string>();
  for (const row of (data ?? []) as Row[]) {
    keys.add(`${str(row.hearing_id)}::${str(row.recipient_key)}::${str(row.kind)}`);
  }
  return keys;
}

/** Failed deliveries worth another attempt (their sitting is still due). */
export async function loadRetryableHearingReminders(
  hearingIds: string[],
): Promise<HearingReminderDelivery[]> {
  if (hearingIds.length === 0) return [];
  if (!isSupabaseDataMode()) {
    return getDB().hearingReminders.filter(
      (r) => r.status === "failed" && hearingIds.includes(r.hearingId),
    );
  }
  const { data, error } = await serviceSupabase()
    .from("hearing_reminders")
    .select("*")
    .in("hearing_id", hearingIds)
    .eq("status", "failed");
  check(error, "Retryable reminders lookup");
  return ((data ?? []) as Row[]).map(mapHearingReminder);
}

/**
 * Persists new reminder rows and returns only the ones actually inserted —
 * a second sweep (or a concurrent cron hit) can never duplicate a nudge.
 */
export async function enqueueHearingReminders(
  rows: HearingReminderDelivery[],
): Promise<HearingReminderDelivery[]> {
  if (rows.length === 0) return [];

  if (!isSupabaseDataMode()) {
    return withDB((db) => {
      const inserted: HearingReminderDelivery[] = [];
      for (const row of rows) {
        const exists = db.hearingReminders.some(
          (r) =>
            r.hearingId === row.hearingId &&
            r.recipientKey === row.recipientKey &&
            r.kind === row.kind,
        );
        if (exists) continue;
        db.hearingReminders.push(row);
        inserted.push(row);
      }
      return inserted;
    });
  }

  const { data, error } = await serviceSupabase()
    .from("hearing_reminders")
    .upsert(rows.map(reminderRow), {
      onConflict: "hearing_id,recipient_key,kind",
      ignoreDuplicates: true,
    })
    .select();
  check(error, "Hearing reminder insert");
  return ((data ?? []) as Row[]).map(mapHearingReminder);
}

export async function markHearingReminderStatus(
  id: string,
  status: Exclude<HearingReminderStatus, "pending">,
  extra?: { emailError?: string; sentAt?: string },
): Promise<void> {
  if (!isSupabaseDataMode()) {
    withDB((db) => {
      const row = db.hearingReminders.find((r) => r.id === id);
      if (!row) return;
      row.status = status;
      row.emailError = extra?.emailError ?? (status === "sent" ? undefined : row.emailError);
      row.sentAt = status === "sent" ? extra?.sentAt ?? new Date().toISOString() : row.sentAt;
    });
    return;
  }
  const { error } = await serviceSupabase()
    .from("hearing_reminders")
    .update({
      status,
      email_error: extra?.emailError ?? null,
      sent_at: status === "sent" ? extra?.sentAt ?? new Date().toISOString() : null,
    })
    .eq("id", id)
    .neq("status", "sent"); // never overwrite a confirmed delivery
  check(error, "Hearing reminder status update");
}

/* ------------------------------------------------------------------ */
/* Registrar views                                                     */

export async function listHearingReminders(
  user: Profile,
  limit = 150,
): Promise<HearingReminderDelivery[]> {
  if (!isSupabaseDataMode()) {
    return getDB()
      .hearingReminders.filter((r) => user.role === "admin" || userHasCourt(user, r.courtId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
  let query = serviceSupabase()
    .from("hearing_reminders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (user.role !== "admin") query = query.eq("court_id", user.courtId ?? "");
  const { data, error } = await query;
  check(error, "Hearing reminders list");
  return ((data ?? []) as Row[]).map(mapHearingReminder);
}

export interface ReminderWindowSittingView {
  sitting: ReminderSittingRef;
  recipientCount: number;
  withEmail: number;
  coveredByNotice: boolean;
  kinds: HearingReminderKind[];
}

export interface ReminderWindowView {
  now: string;
  sittings: ReminderWindowSittingView[];
}

/** Pre-flight view: every sitting in the next 48h with contact coverage. */
export async function reminderWindowOverview(): Promise<ReminderWindowView> {
  const now = new Date();
  const source = await loadReminderSource(now);
  if (!source) return { now: now.toISOString(), sittings: [] };
  const blocked = await loadBlockedCourtDates(now);

  const sittings: ReminderWindowSittingView[] = listWindowSittings(source, {
    now,
    blockedCourtDates: blocked,
  }).map((s) => ({
    sitting: s.sitting,
    recipientCount: s.recipients.length,
    withEmail: s.recipients.filter((r) => r.email).length,
    coveredByNotice: s.coveredByNotice,
    kinds: s.kinds,
  }));

  return { now: now.toISOString(), sittings };
}

/** Recomputes due units against what has already been delivered. */
export async function collectFreshReminderUnits(
  source: CourtNoticeSource,
  options: { now: Date; config?: ReminderPolicyConfig },
): Promise<ReturnType<typeof collectDueReminderUnits>> {
  const blocked = await loadBlockedCourtDates(options.now);
  const collected = collectDueReminderUnits(source, {
    now: options.now,
    config: options.config,
    blockedCourtDates: blocked,
  });
  if (collected.units.length === 0 && collected.dueKindsBySitting.size === 0) {
    return collected;
  }

  const dueSittingIds = [...collected.dueKindsBySitting.keys()];
  const existing = await loadExistingReminderKeys(dueSittingIds);
  return {
    ...collected,
    units: collected.units.filter((u) => !existing.has(reminderUnitKey(u))),
  };
}

/** Rebuilds the sweep unit for an existing (failed) delivery row. */
export function unitFromReminderRow(row: HearingReminderDelivery): ReminderUnit {
  return {
    kind: row.kind,
    sitting: {
      id: row.hearingId,
      sittingKind: row.sittingKind,
      caseId: row.caseId,
      caseReference: row.caseReference,
      caseTitle: row.caseTitle,
      courtId: row.courtId,
      courtName: row.courtName,
      startsAt: row.startsAt,
      location: row.location ?? "",
      hearingType: "",
    },
    recipient: {
      userId: row.userId,
      name: row.recipientName,
      role: row.recipientRole,
      email: row.email,
      phone: row.phone,
    },
    recipientKey: row.recipientKey,
  };
}
