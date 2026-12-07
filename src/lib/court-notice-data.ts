import "server-only";

import { getDB, withDB } from "./demo/store";
import { isSupabaseDataMode, serviceSupabase } from "./supabase/server";
import { userHasCourt } from "./permissions";
import { courtDayWindow, toCourtDateInput, type CourtNoticeSource } from "./court-notices";
import type {
  CaseParty,
  CaseRecord,
  CaseStatus,
  Court,
  CourtNotice,
  CourtNoticeRecipient,
  Hearing,
  NoticeDeliveryStatus,
  NoticeEmailProvider,
  Profile,
  Role,
  ScheduledHearing,
} from "./types";
import type { AffectedSitting } from "./court-notices";

/* Row mapping is kept here so pages and server actions never accept or
 * persist snake_case client payloads. */
type Row = Record<string, unknown>;

const str = (value: unknown): string => String(value ?? "");
const optional = (value: unknown): string | undefined =>
  value === null || value === undefined || value === "" ? undefined : String(value);

export function check(error: { message: string } | null, operation: string): void {
  if (error) throw new Error(`${operation} failed: ${error.message}`);
}

export function mapProfile(row: Row): Profile {
  return {
    id: str(row.id),
    email: str(row.email),
    fullName: str(row.full_name),
    role: str(row.role) as Role,
    courtId: optional(row.court_id),
    phone: optional(row.phone),
    status: str(row.status) === "suspended" ? "suspended" : "active",
    createdAt: str(row.created_at),
  };
}

export function mapCourt(row: Row): Court {
  return {
    id: str(row.id),
    name: str(row.name),
    type: str(row.type) as Court["type"],
    region: str(row.region) as Court["region"],
    district: str(row.district),
    createdAt: str(row.created_at),
  };
}

export function mapCase(row: Row): CaseRecord {
  const parties = (row.case_parties ?? []) as Row[];
  return {
    id: str(row.id),
    reference: str(row.reference),
    caseType: str(row.case_type) as CaseRecord["caseType"],
    courtId: str(row.court_id),
    title: str(row.title),
    status: str(row.status) as CaseStatus,
    filedById: str(row.filed_by_id),
    amountClaimed: Number(row.amount_claimed ?? 0),
    description: str(row.description),
    correctionsNote: optional(row.corrections_note),
    assignedJudgeId: optional(row.assigned_judge_id),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
    parties: parties.map(
      (party): CaseParty => ({
        userId: str(party.user_id),
        role: str(party.party_role) === "defendant" ? "defendant" : "claimant",
        fullName: str(party.full_name),
        isRegistered: Boolean(party.is_registered),
        address: str(party.address),
        email: optional(party.email),
        phone: optional(party.phone),
        repLawyerId: optional(party.rep_lawyer_id),
        repLawyerStatus: optional(party.rep_lawyer_status) as CaseParty["repLawyerStatus"],
      }),
    ),
  };
}

export function mapHearing(row: Row): Hearing {
  return {
    id: str(row.id),
    caseId: str(row.case_id),
    courtId: str(row.court_id),
    startsAt: str(row.starts_at),
    durationMinutes: Number(row.duration_minutes),
    type: str(row.type) as Hearing["type"],
    status: str(row.status) as Hearing["status"],
    location: str(row.location),
    note: optional(row.note),
    isPublic: Boolean(row.is_public),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function mapScheduledHearing(row: Row): ScheduledHearing {
  return {
    id: str(row.id),
    courtId: optional(row.court_id),
    courtName: str(row.court_name),
    region: optional(row.region) as ScheduledHearing["region"],
    location: str(row.location),
    caseRef: optional(row.case_ref),
    caseTitle: optional(row.case_title),
    partiesInfo: optional(row.parties_info),
    hearingType: str(row.hearing_type),
    scheduledAt: str(row.scheduled_at),
    status: str(row.status) as ScheduledHearing["status"],
    source: str(row.source),
    note: optional(row.note),
    published: Boolean(row.published),
    addedById: optional(row.added_by_id),
    addedByName: optional(row.added_by_name),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function mapCourtNotice(row: Row): CourtNotice {
  return {
    id: str(row.id),
    reference: str(row.reference),
    courtId: str(row.court_id),
    courtName: str(row.court_name),
    courtDate: str(row.court_date),
    reason: str(row.reason) as CourtNotice["reason"],
    message: str(row.message),
    nextSittingAt: optional(row.next_sitting_at),
    wholeCourt: Boolean(row.whole_court),
    affectedSittingIds: ((row.affected_sitting_ids ?? []) as unknown[]).map(str),
    affectedCaseIds: ((row.affected_case_ids ?? []) as unknown[]).map(str),
    published: Boolean(row.published),
    createdById: str(row.created_by_id),
    createdByName: str(row.created_by_name),
    createdAt: str(row.created_at),
    withdrawnAt: optional(row.withdrawn_at),
    withdrawnById: optional(row.withdrawn_by_id),
    recipientCount: Number(row.recipient_count ?? 0),
    emailSentCount: Number(row.email_sent_count ?? 0),
    emailFailedCount: Number(row.email_failed_count ?? 0),
    missingEmailCount: Number(row.missing_email_count ?? 0),
  };
}

export function mapCourtNoticeRecipient(row: Row): CourtNoticeRecipient {
  return {
    id: str(row.id),
    noticeId: str(row.notice_id),
    userId: optional(row.user_id),
    caseId: optional(row.case_id),
    caseReference: optional(row.case_reference),
    hearingId: optional(row.hearing_id),
    recipientName: str(row.recipient_name),
    recipientRole: str(row.recipient_role),
    email: optional(row.email),
    phone: optional(row.phone),
    emailStatus: str(row.email_status) as NoticeDeliveryStatus,
    emailProvider: optional(row.email_provider) as NoticeEmailProvider | undefined,
    emailError: optional(row.email_error),
    sentAt: optional(row.sent_at),
  };
}

function noticeRow(notice: CourtNotice): Row {
  return {
    id: notice.id,
    reference: notice.reference,
    court_id: notice.courtId,
    court_name: notice.courtName,
    court_date: notice.courtDate,
    reason: notice.reason,
    message: notice.message,
    next_sitting_at: notice.nextSittingAt ?? null,
    whole_court: notice.wholeCourt,
    affected_sitting_ids: notice.affectedSittingIds,
    affected_case_ids: notice.affectedCaseIds,
    published: notice.published,
    created_by_id: notice.createdById,
    created_by_name: notice.createdByName,
    created_at: notice.createdAt,
    withdrawn_at: notice.withdrawnAt ?? null,
    withdrawn_by_id: notice.withdrawnById ?? null,
    recipient_count: notice.recipientCount,
    email_sent_count: notice.emailSentCount,
    email_failed_count: notice.emailFailedCount,
    missing_email_count: notice.missingEmailCount,
  };
}

function recipientRow(recipient: CourtNoticeRecipient): Row {
  return {
    id: recipient.id,
    notice_id: recipient.noticeId,
    user_id: recipient.userId ?? null,
    case_id: recipient.caseId ?? null,
    case_reference: recipient.caseReference ?? null,
    hearing_id: recipient.hearingId ?? null,
    recipient_name: recipient.recipientName,
    recipient_role: recipient.recipientRole,
    email: recipient.email ?? null,
    phone: recipient.phone ?? null,
    email_status: recipient.emailStatus,
    email_provider: recipient.emailProvider ?? null,
    email_error: recipient.emailError ?? null,
    sent_at: recipient.sentAt ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Resolution sources                                                  */

/** Loads only the court/date records needed to resolve recipients. */
export async function loadCourtNoticeSource(
  courtId: string,
  courtDate: string,
): Promise<{ court: Court; source: CourtNoticeSource } | null> {
  if (!isSupabaseDataMode()) {
    const db = getDB();
    const court = db.courts.find((c) => c.id === courtId);
    return court ? { court, source: db } : null;
  }

  const { start, end } = courtDayWindow(courtDate);
  const supabase = serviceSupabase();
  const [courtResult, hearingsResult, schedulesResult, casesResult] = await Promise.all([
    supabase.from("courts").select("*").eq("id", courtId).maybeSingle(),
    supabase
      .from("hearings")
      .select("*")
      .eq("court_id", courtId)
      .in("status", ["scheduled", "rescheduled"])
      .gte("starts_at", new Date(start).toISOString())
      .lt("starts_at", new Date(end).toISOString()),
    // Registry entries may have only a court name and no court_id. Restrict
    // by day here; the pure resolver performs the exact court-name match.
    supabase
      .from("scheduled_hearings")
      .select("*")
      .eq("status", "scheduled")
      .gte("scheduled_at", new Date(start).toISOString())
      .lt("scheduled_at", new Date(end).toISOString()),
    supabase.from("cases").select("*,case_parties(*)").eq("court_id", courtId),
  ]);

  check(courtResult.error, "Court lookup");
  if (!courtResult.data) return null;
  check(hearingsResult.error, "Hearings lookup");
  check(schedulesResult.error, "Schedule lookup");
  check(casesResult.error, "Case lookup");

  const cases = ((casesResult.data ?? []) as Row[]).map(mapCase);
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
    check(error, "Recipient profile lookup");
    profiles = ((data ?? []) as Row[]).map(mapProfile);
  }

  return {
    court: mapCourt(courtResult.data as Row),
    source: {
      profiles,
      courts: [mapCourt(courtResult.data as Row)],
      cases,
      hearings: ((hearingsResult.data ?? []) as Row[]).map(mapHearing),
      scheduledHearings: ((schedulesResult.data ?? []) as Row[]).map(mapScheduledHearing),
    },
  };
}

export async function hasActiveCourtNotice(courtId: string, courtDate: string): Promise<boolean> {
  if (!isSupabaseDataMode()) {
    return getDB().courtNotices.some(
      (n) => n.courtId === courtId && n.courtDate === courtDate && !n.withdrawnAt,
    );
  }
  const { data, error } = await serviceSupabase()
    .from("court_notices")
    .select("id")
    .eq("court_id", courtId)
    .eq("court_date", courtDate)
    .is("withdrawn_at", null)
    .limit(1);
  check(error, "Duplicate notice check");
  return (data?.length ?? 0) > 0;
}

export async function nextCourtNoticeReference(): Promise<string> {
  if (isSupabaseDataMode()) {
    const { data, error } = await serviceSupabase().rpc("next_court_notice_reference");
    check(error, "Notice reference generation");
    return str(data);
  }
  return withDB((db) => {
    const counter = ++db.counters.courtNotices;
    return `CN-${new Date().getFullYear()}-${String(counter).padStart(6, "0")}`;
  });
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */

export interface NewCourtNoticeRecipient extends CourtNoticeRecipient {
  /** In-app notification recipient is the same registered user. */
  userId?: string;
}

export async function saveCourtNoticeDraft(input: {
  notice: CourtNotice;
  recipients: CourtNoticeRecipient[];
  sittings: AffectedSitting[];
  notificationBodies: Map<string, string>;
}): Promise<void> {
  const { notice, recipients, sittings } = input;
  const caseHearingIds = sittings.filter((s) => s.kind === "case_hearing").map((s) => s.id);
  const scheduleEntryIds = sittings.filter((s) => s.kind === "schedule_entry").map((s) => s.id);

  if (isSupabaseDataMode()) {
    const supabase = serviceSupabase();
    const { error: noticeError } = await supabase.from("court_notices").insert(noticeRow(notice));
    check(noticeError, "Court notice insert");
    if (recipients.length > 0) {
      const { error } = await supabase
        .from("court_notice_recipients")
        .insert(recipients.map(recipientRow));
      check(error, "Court notice recipients insert");
    }
    const notifications = recipients
      .filter((r) => r.userId)
      .map((r) => ({
        user_id: r.userId,
        title: `No sitting — ${notice.courtName}`,
        body: input.notificationBodies.get(r.userId!) ?? notice.message,
        link: `/portal/notices/${notice.id}`,
      }));
    if (notifications.length > 0) {
      const { error } = await supabase.from("notifications").insert(notifications);
      check(error, "Court notice notifications insert");
    }
    if (caseHearingIds.length > 0) {
      const { error } = await supabase
        .from("hearings")
        .update({ status: "vacated", updated_at: new Date().toISOString() })
        .in("id", caseHearingIds);
      check(error, "Affected hearings update");
    }
    if (scheduleEntryIds.length > 0) {
      const { error } = await supabase
        .from("scheduled_hearings")
        .update({ status: "cancelled", updated_at: new Date().toISOString() })
        .in("id", scheduleEntryIds);
      check(error, "Affected schedule entries update");
    }
    await insertNoticeCaseEventsSb(notice, sittings);
    return;
  }

  withDB((db) => {
    db.courtNotices.push(notice);
    db.courtNoticeRecipients.push(...recipients);
    for (const recipient of recipients) {
      if (!recipient.userId) continue;
      db.notifications.push({
        id: `n-${crypto.randomUUID().slice(0, 12)}`,
        userId: recipient.userId,
        type: "court_notice",
        title: `No sitting — ${notice.courtName}`,
        body: input.notificationBodies.get(recipient.userId) ?? notice.message,
        caseId: recipient.caseId,
        link: `/portal/notices/${notice.id}`,
        actionUrl: `/portal/notices/${notice.id}`,
        actionLabel: "View notice",
        readAt: null,
        createdAt: new Date().toISOString(),
      });
    }
    for (const sitting of sittings) {
      if (sitting.kind === "case_hearing") {
        const hearing = db.hearings.find((h) => h.id === sitting.id);
        if (hearing) {
          hearing.status = "vacated";
          hearing.updatedAt = new Date().toISOString();
        }
      } else {
        const entry = db.scheduledHearings.find((h) => h.id === sitting.id);
        if (entry) {
          entry.status = "cancelled";
          entry.updatedAt = new Date().toISOString();
        }
      }
    }
    appendNoticeCaseEvents(db, notice, sittings);
  });
}

async function insertNoticeCaseEventsSb(
  notice: CourtNotice,
  sittings: AffectedSitting[],
): Promise<void> {
  const events = caseEventsForNotice(notice, sittings).map((event) => ({
    // Supabase generates the UUID; the demo store supplies its own id.
    case_id: event.caseId,
    type: event.type,
    label: event.label,
    detail: event.detail,
    actor_id: event.actorId,
    actor_label: event.actorLabel,
    at: event.at,
  }));
  if (events.length === 0) return;
  const { error } = await serviceSupabase().from("case_events").insert(events);
  check(error, "Court notice case events insert");
}

function caseEventsForNotice(notice: CourtNotice, sittings: AffectedSitting[]) {
  return sittings
    .filter((sitting) => sitting.kind === "case_hearing" && sitting.caseId)
    .map((sitting) => ({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: sitting.caseId!,
      type: "hearing_updated" as const,
      label: "Court will not sit",
      detail: `${notice.reference}: the sitting on ${notice.courtDate} will not hold — ${notice.message}`,
      actorId: notice.createdById,
      actorLabel: notice.createdByName,
      at: new Date().toISOString(),
    }));
}

function appendNoticeCaseEvents(
  db: ReturnType<typeof getDB>,
  notice: CourtNotice,
  sittings: AffectedSitting[],
): void {
  db.caseEvents.push(...caseEventsForNotice(notice, sittings));
}

export interface NoticeDeliveryUpdate {
  id: string;
  emailStatus: NoticeDeliveryStatus;
  emailProvider?: NoticeEmailProvider;
  emailError?: string;
  sentAt?: string;
}

export async function saveCourtNoticeDelivery(
  noticeId: string,
  updates: NoticeDeliveryUpdate[],
  counts: { emailSentCount: number; emailFailedCount: number; missingEmailCount: number },
): Promise<void> {
  if (isSupabaseDataMode()) {
    const supabase = serviceSupabase();
    for (const update of updates) {
      const { error } = await supabase
        .from("court_notice_recipients")
        .update({
          email_status: update.emailStatus,
          email_provider: update.emailProvider ?? null,
          email_error: update.emailError ?? null,
          sent_at: update.sentAt ?? null,
        })
        .eq("id", update.id)
        .eq("notice_id", noticeId);
      check(error, "Court notice delivery update");
    }
    const { error } = await supabase
      .from("court_notices")
      .update({
        email_sent_count: counts.emailSentCount,
        email_failed_count: counts.emailFailedCount,
        missing_email_count: counts.missingEmailCount,
      })
      .eq("id", noticeId);
    check(error, "Court notice delivery summary update");
    return;
  }

  withDB((db) => {
    for (const update of updates) {
      const recipient = db.courtNoticeRecipients.find(
        (r) => r.id === update.id && r.noticeId === noticeId,
      );
      if (!recipient) continue;
      recipient.emailStatus = update.emailStatus;
      recipient.emailProvider = update.emailProvider;
      recipient.emailError = update.emailError;
      recipient.sentAt = update.sentAt;
    }
    const notice = db.courtNotices.find((n) => n.id === noticeId);
    if (notice) Object.assign(notice, counts);
  });
}

export async function withdrawCourtNotice(noticeId: string, userId: string): Promise<void> {
  const withdrawnAt = new Date().toISOString();
  if (isSupabaseDataMode()) {
    const { error } = await serviceSupabase()
      .from("court_notices")
      .update({ withdrawn_at: withdrawnAt, withdrawn_by_id: userId })
      .eq("id", noticeId);
    check(error, "Court notice withdrawal");
    return;
  }
  withDB((db) => {
    const notice = db.courtNotices.find((n) => n.id === noticeId);
    if (notice) {
      notice.withdrawnAt = withdrawnAt;
      notice.withdrawnById = userId;
    }
  });
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */

export async function listRegistryCourtNotices(user: Profile): Promise<CourtNotice[]> {
  if (!isSupabaseDataMode()) {
    return getDB()
      .courtNotices.filter((n) => user.role === "admin" || userHasCourt(user, n.courtId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  let query = serviceSupabase().from("court_notices").select("*");
  if (user.role !== "admin") query = query.eq("court_id", user.courtId ?? "");
  const { data, error } = await query.order("created_at", { ascending: false });
  check(error, "Court notice list");
  return ((data ?? []) as Row[]).map(mapCourtNotice);
}

export async function listPublicCourtNotices(): Promise<CourtNotice[]> {
  const today = toCourtDateInput(new Date());
  if (!isSupabaseDataMode()) {
    return getDB()
      .courtNotices.filter(
        (n) => n.published && !n.withdrawnAt && n.courtDate >= today,
      )
      .sort(
        (a, b) => a.courtDate.localeCompare(b.courtDate) || b.createdAt.localeCompare(a.createdAt),
      )
      .slice(0, 10);
  }
  const { data, error } = await serviceSupabase()
    .from("court_notices")
    .select("*")
    .eq("published", true)
    .is("withdrawn_at", null)
    .gte("court_date", today)
    .order("court_date")
    .order("created_at", { ascending: false })
    .limit(10);
  check(error, "Public court notices");
  return ((data ?? []) as Row[]).map(mapCourtNotice);
}

async function getNoticeSb(id: string): Promise<CourtNotice | null> {
  const { data, error } = await serviceSupabase()
    .from("court_notices")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  check(error, "Court notice lookup");
  return data ? mapCourtNotice(data as Row) : null;
}

async function getNoticeCasesSb(ids: string[]): Promise<CaseRecord[]> {
  if (ids.length === 0) return [];
  const { data, error } = await serviceSupabase()
    .from("cases")
    .select("*,case_parties(*)")
    .in("id", ids);
  check(error, "Notice affected cases");
  return ((data ?? []) as Row[]).map(mapCase);
}

export async function getRegistryCourtNotice(
  id: string,
): Promise<{ notice: CourtNotice; recipients: CourtNoticeRecipient[]; cases: CaseRecord[] } | null> {
  if (!isSupabaseDataMode()) {
    const db = getDB();
    const notice = db.courtNotices.find((n) => n.id === id);
    if (!notice) return null;
    return {
      notice,
      recipients: db.courtNoticeRecipients.filter((r) => r.noticeId === id),
      cases: db.cases.filter((c) => notice.affectedCaseIds.includes(c.id)),
    };
  }
  const notice = await getNoticeSb(id);
  if (!notice) return null;
  const [{ data, error }, cases] = await Promise.all([
    serviceSupabase().from("court_notice_recipients").select("*").eq("notice_id", id),
    getNoticeCasesSb(notice.affectedCaseIds),
  ]);
  check(error, "Notice recipients lookup");
  return {
    notice,
    recipients: ((data ?? []) as Row[]).map(mapCourtNoticeRecipient),
    cases,
  };
}

export async function getPortalCourtNotice(
  id: string,
  userId: string,
): Promise<{
  notice: CourtNotice;
  recipient: CourtNoticeRecipient;
  cases: CaseRecord[];
} | null> {
  if (!isSupabaseDataMode()) {
    const db = getDB();
    const notice = db.courtNotices.find((n) => n.id === id);
    const recipient = db.courtNoticeRecipients.find(
      (r) => r.noticeId === id && r.userId === userId,
    );
    if (!notice || notice.withdrawnAt || !recipient) return null;
    return {
      notice,
      recipient,
      cases: db.cases.filter((c) => notice.affectedCaseIds.includes(c.id)),
    };
  }
  const notice = await getNoticeSb(id);
  if (!notice || notice.withdrawnAt) return null;
  const { data, error } = await serviceSupabase()
    .from("court_notice_recipients")
    .select("*")
    .eq("notice_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  check(error, "Notice recipient authorisation");
  if (!data) return null;
  return {
    notice,
    recipient: mapCourtNoticeRecipient(data as Row),
    cases: await getNoticeCasesSb(notice.affectedCaseIds),
  };
}
