/**
 * Court-not-sitting notices — pure resolution logic.
 *
 * Judicial Secretary circular JS/2026/012 (12 October 2026) directs every
 * Registrar and Court Clerk to tell all affected counsel and litigants
 * "without delay" whenever a court cannot sit, and to keep accurate
 * contact details for that purpose.
 *
 * This module answers one question: given a court and a calendar date,
 * who must be told, about which matters, and through which address? The
 * server action in `src/app/actions/court-notice-actions.ts` persists the
 * answer, sends the emails and records the delivery log.
 */
import type {
  CaseParty,
  CaseRecord,
  Court,
  CourtNoticeReason,
  Hearing,
  Profile,
  ScheduledHearing,
} from "./types";
import { COURT_NOTICE_REASON_LABELS } from "./constants";

/** The records needed to resolve affected sittings in either data mode. */
export interface CourtNoticeSource {
  profiles: Profile[];
  courts: Court[];
  cases: CaseRecord[];
  hearings: Hearing[];
  scheduledHearings: ScheduledHearing[];
}

/* ------------------------------------------------------------------ */
/* Calendar helpers                                                    */

/** Local-day window for a `YYYY-MM-DD` court date. */
export function courtDayWindow(courtDate: string): { start: number; end: number } {
  const start = new Date(`${courtDate}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.getTime(), end: end.getTime() };
}

export function isWithinCourtDay(iso: string, courtDate: string): boolean {
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return false;
  const { start, end } = courtDayWindow(courtDate);
  return at >= start && at < end;
}

/** Local `YYYY-MM-DD` value for native date inputs and comparisons. */
export function toCourtDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** e.g. "Tuesday, 24 November 2026" — used in emails and notices. */
export function formatCourtDate(courtDate: string): string {
  const d = new Date(`${courtDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return courtDate;
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function noticeReasonLabel(reason: CourtNoticeReason): string {
  return COURT_NOTICE_REASON_LABELS[reason] ?? "Other reason";
}

/* ------------------------------------------------------------------ */
/* Recipient drafts                                                    */

export interface SittingRecipient {
  userId?: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
}

export interface AffectedSitting {
  kind: "case_hearing" | "schedule_entry";
  /** Platform hearing id or schedule-entry id. */
  id: string;
  caseId?: string;
  caseReference?: string;
  caseTitle?: string;
  courtId?: string;
  courtName: string;
  startsAt: string;
  location: string;
  hearingType: string;
  recipients: SittingRecipient[];
}

export interface NoticeMatter {
  caseId?: string;
  reference: string;
  title: string;
  hearingId?: string;
}

/** One person, with every affected matter merged into a single email. */
export interface NoticeRecipientGroup {
  /** Stable key: user id when known, otherwise the lower-cased email. */
  key: string;
  userId?: string;
  name: string;
  email?: string;
  phone?: string;
  roles: string[];
  matters: NoticeMatter[];
}

export interface ExtraRecipient {
  name: string;
  email?: string;
  phone?: string;
}

/* ------------------------------------------------------------------ */
/* Extra recipients typed in by the registry                           */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normaliseEmail(value: string | undefined): string | undefined {
  const email = value?.trim().toLowerCase();
  return email && EMAIL_RE.test(email) ? email : undefined;
}

/**
 * Parses the "additional recipients" box. One person per line:
 *   Nana Abafo <counsel@example.com>
 *   counsel@example.com
 *   Nana Abafo | counsel@example.com | 024 000 0000
 * Invalid lines are returned so the registrar can correct them.
 */
export function parseExtraRecipients(raw: string): {
  recipients: ExtraRecipient[];
  invalid: string[];
} {
  const recipients: ExtraRecipient[] = [];
  const invalid: string[] = [];

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const pipe = line.split("|").map((part) => part.trim());
    if (pipe.length > 1) {
      const [name, emailRaw, phone] = pipe;
      const email = normaliseEmail(emailRaw);
      if (!name || !email) {
        invalid.push(line);
        continue;
      }
      recipients.push({ name, email, phone: phone || undefined });
      continue;
    }

    const angled = line.match(/^(.*?)\s*<([^>]+)>$/);
    if (angled) {
      const name = angled[1]!.trim() || angled[2]!.trim();
      const email = normaliseEmail(angled[2]);
      if (!email) {
        invalid.push(line);
        continue;
      }
      recipients.push({ name, email });
      continue;
    }

    const email = normaliseEmail(line);
    if (email) {
      recipients.push({ name: email, email });
      continue;
    }
    invalid.push(line);
  }

  return { recipients, invalid };
}

/* ------------------------------------------------------------------ */
/* Who is on record for a case                                         */

function partyRoleLabel(party: CaseParty): string {
  return party.role === "claimant" ? "Claimant" : "Defendant";
}

export function recipientsForCase(source: CourtNoticeSource, kase: CaseRecord): SittingRecipient[] {
  const out: SittingRecipient[] = [];
  const seen = new Set<string>();

  const add = (recipient: SittingRecipient) => {
    const key = recipient.userId
      ? `u:${recipient.userId}`
      : recipient.email
        ? `e:${recipient.email.toLowerCase()}`
        : `n:${recipient.name.toLowerCase()}:${recipient.phone ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(recipient);
  };

  for (const party of kase.parties) {
    const profile = party.isRegistered
      ? source.profiles.find((p) => p.id === party.userId)
      : undefined;
    const email = normaliseEmail(profile?.email) ?? normaliseEmail(party.email);
    const phone = profile?.phone ?? party.phone;

    add({
      userId: profile?.id ?? (party.isRegistered ? party.userId : undefined),
      name: profile?.fullName ?? party.fullName,
      role: partyRoleLabel(party),
      email,
      phone,
    });

    if (party.repLawyerId && (party.repLawyerStatus === "active" || party.repLawyerStatus === "invited")) {
      const counsel = source.profiles.find((p) => p.id === party.repLawyerId);
      if (counsel) {
        add({
          userId: counsel.id,
          name: counsel.fullName,
          role: `Counsel for ${partyRoleLabel(party).toLowerCase()}`,
          email: normaliseEmail(counsel.email),
          phone: counsel.phone,
        });
      }
    }
  }

  /* The filer may not appear in the parties list (e.g. a representative). */
  if (kase.filedById && !out.some((r) => r.userId === kase.filedById)) {
    const filer = source.profiles.find((p) => p.id === kase.filedById);
    if (filer) {
      add({
        userId: filer.id,
        name: filer.fullName,
        role: "Filer",
        email: normaliseEmail(filer.email),
        phone: filer.phone,
      });
    }
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Which sittings are affected                                         */

export interface AffectedSittingsInput {
  courtId?: string;
  courtName: string;
  courtDate: string;
  /** Restrict to specific sittings when the registrar picked them. */
  hearingIds?: string[];
}

/**
 * Finds every scheduled sitting at a court on a date: platform hearings
 * (which carry structured party records) and registry schedule entries
 * (which may only carry a case reference). Both are returned so the
 * notice can be published even when a registry list is not linked to a
 * platform case.
 */
export function findAffectedSittings(
  source: CourtNoticeSource,
  input: AffectedSittingsInput,
): AffectedSitting[] {
  const courtName = input.courtName.trim().toLowerCase();
  const only = input.hearingIds?.length ? new Set(input.hearingIds) : null;
  const out: AffectedSitting[] = [];

  for (const hearing of source.hearings) {
    if (hearing.status !== "scheduled" && hearing.status !== "rescheduled") continue;
    if (input.courtId && hearing.courtId !== input.courtId) continue;
    if (!isWithinCourtDay(hearing.startsAt, input.courtDate)) continue;
    if (only && !only.has(hearing.id)) continue;

    const kase = source.cases.find((c) => c.id === hearing.caseId);
    const court = source.courts.find((c) => c.id === hearing.courtId);
    out.push({
      kind: "case_hearing",
      id: hearing.id,
      caseId: kase?.id,
      caseReference: kase?.reference,
      caseTitle: kase?.title,
      courtId: hearing.courtId,
      courtName: court?.name ?? input.courtName,
      startsAt: hearing.startsAt,
      location: hearing.location,
      hearingType: hearing.type,
      recipients: kase ? recipientsForCase(source, kase) : [],
    });
  }

  for (const entry of source.scheduledHearings) {
    if (entry.status !== "scheduled") continue;
    if (input.courtId && entry.courtId && entry.courtId !== input.courtId) continue;
    if (!entry.courtId && entry.courtName.trim().toLowerCase() !== courtName) continue;
    if (!isWithinCourtDay(entry.scheduledAt, input.courtDate)) continue;
    if (only && !only.has(entry.id)) continue;

    const linkedCase = entry.caseRef
      ? source.cases.find(
          (c) => c.reference.trim().toLowerCase() === entry.caseRef!.trim().toLowerCase(),
        )
      : undefined;

    out.push({
      kind: "schedule_entry",
      id: entry.id,
      caseId: linkedCase?.id,
      caseReference: linkedCase?.reference ?? entry.caseRef,
      caseTitle: linkedCase?.title ?? entry.caseTitle,
      courtId: entry.courtId,
      courtName: entry.courtName,
      startsAt: entry.scheduledAt,
      location: entry.location,
      hearingType: entry.hearingType,
      recipients: linkedCase ? recipientsForCase(source, linkedCase) : [],
    });
  }

  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/* ------------------------------------------------------------------ */
/* Group people so each receives one email                             */

export function groupNoticeRecipients(
  sittings: AffectedSitting[],
  extra: ExtraRecipient[] = [],
): NoticeRecipientGroup[] {
  const groups: NoticeRecipientGroup[] = [];
  const byUser = new Map<string, NoticeRecipientGroup>();
  const byEmail = new Map<string, NoticeRecipientGroup>();
  const byAnonymous = new Map<string, NoticeRecipientGroup>();

  const upsert = (seed: {
    userId?: string;
    name: string;
    email?: string;
    phone?: string;
    role?: string;
  }) => {
    const email = seed.email?.toLowerCase();
    const anonymousKey = `${seed.name.toLowerCase()}:${seed.phone ?? ""}`;
    // A registered party and a manually-added address for the same person
    // may arrive under different keys. Match BOTH aliases so nobody gets a
    // second copy of the same cancellation email.
    let group =
      (seed.userId ? byUser.get(seed.userId) : undefined) ??
      (email ? byEmail.get(email) : undefined) ??
      (!seed.userId && !email ? byAnonymous.get(anonymousKey) : undefined);
    if (!group) {
      group = {
        key: seed.userId ? `u:${seed.userId}` : email ? `e:${email}` : `n:${anonymousKey}`,
        userId: seed.userId,
        name: seed.name,
        email,
        phone: seed.phone,
        roles: [],
        matters: [],
      };
      groups.push(group);
    }
    if (seed.role && !group.roles.includes(seed.role)) group.roles.push(seed.role);
    if (!group.email && email) group.email = email;
    if (!group.phone && seed.phone) group.phone = seed.phone;
    if (!group.userId && seed.userId) group.userId = seed.userId;
    if (group.userId) byUser.set(group.userId, group);
    if (group.email) byEmail.set(group.email, group);
    if (!group.userId && !group.email) byAnonymous.set(anonymousKey, group);
    return group;
  };

  for (const sitting of sittings) {
    const matter: NoticeMatter = {
      caseId: sitting.caseId,
      reference: sitting.caseReference ?? `Sitting ${sitting.id}`,
      title:
        sitting.caseTitle ??
        `${sitting.hearingType} at ${sitting.location} (${sitting.courtName})`,
      hearingId: sitting.id,
    };

    for (const recipient of sitting.recipients) {
      const group = upsert(recipient);
      if (!group.matters.some((m) => m.hearingId === matter.hearingId && m.reference === matter.reference)) {
        group.matters.push(matter);
      }
    }
  }

  for (const recipient of extra) {
    const group = upsert({ ...recipient, role: "Added by registry" });
    if (group.matters.length === 0) {
      group.matters.push({
        reference: "Registry notice",
        title: "Court not sitting",
      });
    }
  }

  return groups.sort((a, b) => a.name.localeCompare(b.name));
}

/* ------------------------------------------------------------------ */
/* Human-readable summary used in notifications                        */

export function noticeSummary(input: {
  courtName: string;
  courtDate: string;
  reason: CourtNoticeReason;
  nextSittingAt?: string;
}): string {
  const next = input.nextSittingAt
    ? ` Next sitting: ${formatCourtDate(input.nextSittingAt.slice(0, 10))}.`
    : "";
  return `The court will not sit at ${input.courtName} on ${formatCourtDate(input.courtDate)} — ${noticeReasonLabel(input.reason).toLowerCase()}.${next}`;
}
