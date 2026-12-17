/**
 * Server-side queries over the demo store.
 * In Supabase mode these become typed queries enforced by RLS —
 * see supabase/migrations/ and README "Switching to Supabase".
 */
import "server-only";
import { cache } from "react";
import { getDB } from "./demo/store";
import type { DemoDB } from "./demo/seed";
import type { DraftRecord, Judgment, LawyerListing, Notification, PracticeArea, Profile, PublicResource, CaseRecord, Court, CourtType, Hearing } from "./types";
import { canViewCase, userHasCourt } from "./permissions";
import { COURT_LEVEL_META, appealTargetsFor, courtsOf, sortCourtsByLevel } from "./court-levels";
import { isSupabaseDataMode, serviceSupabase } from "./supabase/server";
import {
  isDemoCase,
  isDemoJudgment,
  isDemoResource,
} from "./demo/markers";

export interface CourtFilters {
  region?: string;
  type?: string;
  q?: string;
}

export const listCourts = cache((f: CourtFilters = {}): Court[] => {
  const db = getDB();
  let rows = [...db.courts];
  if (f.region) rows = rows.filter((c) => c.region === f.region);
  if (f.type) rows = rows.filter((c) => c.type === f.type);
  if (f.q) {
    const q = f.q.toLowerCase();
    rows = rows.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.district.toLowerCase().includes(q),
    );
  }
  return rows.sort(
    (a, b) =>
      a.region.localeCompare(b.region) || a.name.localeCompare(b.name),
  );
});

export const getCourt = cache((id: string): Court | undefined => {
  return getDB().courts.find((c) => c.id === id);
});

export const listApprovedResources = cache((): PublicResource[] =>
  getDB()
    .resources.filter((r) => r.approved && !isDemoResource(r))
    .sort((a, b) => a.title.localeCompare(b.title)),
);

export interface LawyerFilters {
  region?: string;
  area?: string;
  q?: string;
}

export const listLawyers = cache((f: LawyerFilters = {}): LawyerListing[] => {
  let rows = [...getDB().lawyers];
  if (f.region) rows = rows.filter((l) => l.region === f.region);
  if (f.area) rows = rows.filter((l) => l.areas.includes(f.area as LawyerListing["areas"][number]));
  if (f.q) {
    const q = f.q.toLowerCase();
    rows = rows.filter(
      (l) =>
        l.fullName.toLowerCase().includes(q) ||
        l.practice.toLowerCase().includes(q) ||
        l.town.toLowerCase().includes(q) ||
        l.areas.some((a) => a.toLowerCase().includes(q)),
    );
  }
  return rows.sort(
    (a, b) =>
      a.region.localeCompare(b.region) ||
      a.fullName.localeCompare(b.fullName),
  );
});

export const lawyerPracticeAreas: PracticeArea[] = [
  "Civil litigation",
  "Commercial",
  "Family",
  "Criminal",
  "Land & property",
  "Labour & employment",
  "Alternative dispute resolution",
];

/** Drafting workspace: a user sees only their own drafts. */
export const listDraftsForUser = cache(
  (userId: string): DraftRecord[] =>
    getDB()
      .drafts.filter((d) => d.ownerId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
);

export interface PublicHearingView {
  hearing: DemoDB["hearings"][number];
  court?: Court;
  caseTitle: string;
  caseReference: string;
}

export const listPublicHearings = cache((): PublicHearingView[] => {
  const db = getDB();
  return db.hearings
    .filter((h) => {
      if (!h.isPublic || h.status === "held" || h.status === "vacated") return false;
      const kase = db.cases.find((c) => c.id === h.caseId);
      return !kase || !isDemoCase(kase);
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((hearing) => ({
      hearing,
      court: db.courts.find((c) => c.id === hearing.courtId),
      caseTitle: db.cases.find((c) => c.id === hearing.caseId)?.title ?? "",
      caseReference: db.cases.find((c) => c.id === hearing.caseId)?.reference ?? "",
    }));
});

/* ------------------------------------------------------------------ */
/* Authenticated views                                                 */

/** Dual-mode notifications read: the `notifications` table when Supabase
 *  is the system of record, the demo store otherwise. */
export const listNotifications = cache(async (userId: string): Promise<Notification[]> => {
  if (isSupabaseDataMode()) {
    const { data, error } = await serviceSupabase()
      .from("notifications")
      .select("id,user_id,title,body,link,read_at,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase notifications read failed: ${error.message}`);
    return (data ?? []).map((n: Record<string, unknown>) => ({
      id: String(n.id),
      userId: String(n.user_id),
      title: String(n.title),
      body: String(n.body ?? ""),
      link: n.link ? String(n.link) : undefined,
      readAt: n.read_at ? new Date(String(n.read_at)).toISOString() : null,
      createdAt: new Date(String(n.created_at)).toISOString(),
    }));
  }
  return getDB()
    .notifications.filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

export const unreadNotificationCount = cache(async (userId: string): Promise<number> => {
  if (isSupabaseDataMode()) {
    const { count, error } = await serviceSupabase()
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null);
    if (error) throw new Error(`Supabase notifications read failed: ${error.message}`);
    return count ?? 0;
  }
  return getDB().notifications.filter((n) => n.userId === userId && !n.readAt).length;
});

/** Cases visible to a user. A staff role must NOT expose every case —
 *  officials are scoped to their own court. */
export const listCasesForUser = cache((user: Profile): CaseRecord[] => {
  const db = getDB();
  const mine = db.cases.filter((k) => {
    if (k.filedById === user.id) return true;
    if (k.parties.some((p) => p.userId === user.id)) return true;
    // Cases the lawyer is engaged on as confirmed (or invited) counsel.
    if (user.role === "lawyer" && k.parties.some((p) => p.repLawyerId === user.id)) return true;
    if (user.role === "registrar" || user.role === "judge")
      return userHasCourt(user, k.courtId);
    if (user.role === "admin") return true;
    return false;
  });
  return mine.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
});

/** Counsel engagements pending the lawyer's response. */
export const listPendingCounselInvites = cache((user: Profile) => {
  const db = getDB();
  return db.cases
    .filter((k) =>
      k.parties.some((p) => p.repLawyerId === user.id && p.repLawyerStatus === "invited"),
    )
    .map((k) => {
      const inviting = k.parties.find((p) => p.repLawyerId === user.id);
      return { kase: k, party: inviting! };
    });
});

/** Name lookup for engaged counsel display (server-rendered case view). */
export const getProfileById = cache((id: string): Profile | null => {
  const db = getDB();
  return db.profiles.find((p) => p.id === id) ?? null;
});

/* -------------------------------------------------------------------- */
/* Judgments library (Tier 3 #6).                                       */

/** Full-text search over published judgments (title, summary, body) —
 *  the demo-store stand-in for the GIN tsvector index in migration 0007.
 *  Every word must match somewhere (AND semantics). */
export const searchJudgments = cache((q?: string): (Judgment & { court?: Court })[] => {
  const db = getDB();
  const words = (q ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  return db.judgments
    .filter((j) => {
      if (!j.approved || isDemoJudgment(j)) return false;
      if (words.length === 0) return true;
      const hay = `${j.title} ${j.summary} ${j.body} ${j.caseRef ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => b.decidedOn.localeCompare(a.decidedOn))
    .map((j) => ({ ...j, court: db.courts.find((c) => c.id === j.courtId) }));
});

/** Management view for the admin content screens — includes drafts. */
export const listAllJudgments = cache((): Judgment[] => {
  const db = getDB();
  return [...db.judgments].sort((a, b) => b.decidedOn.localeCompare(a.decidedOn));
});

export interface CaseView {
  kase: CaseRecord;
  events: DemoDB["caseEvents"];
  documents: DemoDB["documents"];
  hearings: DemoDB["hearings"];
  court?: Court;
}

export const getCaseView = cache((user: Profile, caseId: string): CaseView | null => {
  const db = getDB();
  const kase = db.cases.find((c) => c.id === caseId || c.reference === caseId);
  if (!kase || !canViewCase(user, kase)) return null;
  return {
    kase,
    events: db.caseEvents
      .filter((e) => e.caseId === kase.id)
      .sort((a, b) => b.at.localeCompare(a.at)),
    documents: db.documents
      .filter((d) => d.caseId === kase.id)
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
    hearings: db.hearings
      .filter((h) => h.caseId === kase.id)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    court: db.courts.find((c) => c.id === kase.courtId),
  };
});

/** Registrar filing queue for their court. */
export const listRegistrarQueue = cache((user: Profile): CaseRecord[] => {
  const db = getDB();
  const queue = db.cases.filter((k) => {
    if (k.status !== "submitted" && k.status !== "correction_requested")
      return false;
    if (user.role === "admin") return true;
    return userHasCourt(user, k.courtId);
  });
  return queue.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
});

export interface CaseRowView {
  kase: CaseRecord;
  court?: Court;
}

export const listCasesByStatus = cache(
  (statuses: CaseRecord["status"][]): CaseRowView[] => {
    const db = getDB();
    return db.cases
      .filter((c) => statuses.includes(c.status))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((kase) => ({
        kase,
        court: db.courts.find((c) => c.id === kase.courtId),
      }));
  },
);

export const listUpcomingHearingsForUser = cache((user: Profile) => {
  const db = getDB();
  const now = new Date().toISOString();
  return db.hearings
    .filter((h) => {
      if (h.startsAt < now) return false;
      const kase = db.cases.find((c) => c.id === h.caseId);
      if (!kase) return false;
      if (kase.parties.some((p) => p.userId === user.id) || kase.filedById === user.id)
        return true;
      if ((user.role === "registrar" || user.role === "judge") && userHasCourt(user, kase.courtId))
        return true;
      return user.role === "admin";
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 6)
    .map((hearing) => ({
      hearing,
      kase: db.cases.find((c) => c.id === hearing.caseId)!,
      court: db.courts.find((c) => c.id === hearing.courtId),
    }));
});

/* ------------------------------------------------------------------ */
/* Admin views ------------------------------------------------------- */

export const listUpcomingHearingsScoped = cache((limit = 6) => {
  const db = getDB();
  const now = new Date().toISOString();
  return db.hearings
    .filter((h) => h.startsAt >= now && h.status === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, limit)
    .map((hearing) => ({
      hearing,
      kase: db.cases.find((c) => c.id === hearing.caseId)!,
      court: db.courts.find((c) => c.id === hearing.courtId),
    }));
});

/* ------------------------------------------------------------------ */
/* Judge workbench ---------------------------------------------------- */

/** Cases assigned to a judge by their scope of work. */
export const listAssignedCases = cache((judgeId: string) =>
  getDB()
    .cases.filter((c) => c.assignedJudgeId === judgeId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
);

/** Upcoming hearings on cases assigned to a judge. */
export const listAssignedHearings = cache((judgeId: string) => {
  const db = getDB();
  const now = new Date().toISOString();
  return db.hearings
    .filter((h) => {
      if (h.startsAt < now) return false;
      const kase = db.cases.find((c) => c.id === h.caseId);
      return kase?.assignedJudgeId === judgeId;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((hearing) => ({
      hearing,
      kase: db.cases.find((c) => c.id === hearing.caseId)!,
      court: db.courts.find((c) => c.id === hearing.courtId),
    }));
});

export const listProfiles = cache((): Profile[] =>
  getDB()
    .profiles.map(({ passwordHash: _ph, ...p }) => {
      void _ph;
      return p as Profile;
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName)),
);

export const listInvitations = cache(() =>
  getDB()
    .invitations.sort((a, b) => b.invitedAt.localeCompare(a.invitedAt)),
);

export const listAuditEvents = cache(() =>
  getDB()
    .auditEvents.sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 100),
);

export const adminMetrics = cache(() => {
  const db = getDB();
  return {
    cases: db.cases.length,
    awaitingReview: db.cases.filter((c) => c.status === "submitted").length,
    upcomingHearings: db.hearings.filter(
      (h) => h.startsAt > new Date().toISOString() && h.status === "scheduled",
    ).length,
    pendingInvitations: db.invitations.filter((i) => i.status === "pending").length,
    accounts: db.profiles.length,
    accountsByRole: {
      party: db.profiles.filter((p) => p.role === "party").length,
      lawyer: db.profiles.filter((p) => p.role === "lawyer").length,
      judge: db.profiles.filter((p) => p.role === "judge").length,
      registrar: db.profiles.filter((p) => p.role === "registrar").length,
      admin: db.profiles.filter((p) => p.role === "admin").length,
    },
    /** Lawyer directory verification queue. */
    pendingLawyerListings: db.lawyers.filter((l) => l.verification === "pending").length,
    verifiedLawyerListings: db.lawyers.filter(
      (l) => l.verification === "verified" || l.verification === undefined,
    ).length,
  };
});

export const publicMetrics = cache(() => {
  const db = getDB();
  return {
    courts: db.courts.length,
    regions: new Set(db.courts.map((c) => c.region)).size,
    resources: db.resources.filter((r) => r.approved).length,
  };
});

/* ------------------------------------------------------------------ */
/* Court-level views                                                  */

/** All courts, ordered by level (highest first) then name. */
export const listCourtsByLevel = cache((): Court[] => sortCourtsByLevel(getDB().courts));

/** Courts that a user is allowed to see in a court picker. */
export const listCourtsForUser = cache((user: Profile): Court[] => {
  const db = getDB();
  if (user.role === "admin" || user.role === "staff") return sortCourtsByLevel(db.courts);
  if (user.role === "registrar" || user.role === "judge") {
    return sortCourtsByLevel(db.courts.filter((c) => userHasCourt(user, c.id)));
  }
  return sortCourtsByLevel(db.courts);
});

/** Level of the case's court. */
export const caseCourtLevel = cache((kase: CaseRecord): CourtType | undefined =>
  getDB().courts.find((c) => c.id === kase.courtId)?.type,
);

export interface CourtMetrics {
  cases: number;
  awaitingReview: number;
  open: number;
  closed: number;
  upcomingSittings: number;
  registrars: number;
  judicialOfficers: number;
  unassignedJudicial: number;
}

/** Operational statistics for a single court. */
export const courtMetrics = cache((courtId: string): CourtMetrics => {
  const db = getDB();
  const now = new Date().toISOString();
  const cases = db.cases.filter((c) => c.courtId === courtId);
  const officials = db.profiles.filter(
    (p) => p.status === "active" && userHasCourt(p, courtId),
  );
  return {
    cases: cases.length,
    awaitingReview: cases.filter(
      (c) => c.status === "submitted" || c.status === "correction_requested",
    ).length,
    open: cases.filter((c) => c.status === "accepted").length,
    closed: cases.filter((c) => c.status === "closed").length,
    upcomingSittings: db.hearings.filter(
      (h) => h.courtId === courtId && h.startsAt >= now && h.status === "scheduled",
    ).length,
    registrars: officials.filter((p) => p.role === "registrar").length,
    judicialOfficers: officials.filter((p) => p.role === "judge").length,
    unassignedJudicial: cases.filter(
      (c) => c.status === "accepted" && !c.assignedJudgeId,
    ).length,
  };
});

/** Court staff roster grouped by role. */
export const listCourtOfficers = cache((courtId: string): Profile[] => {
  const db = getDB();
  return db.profiles
    .filter(
      (p) =>
        p.status === "active" &&
        (p.role === "registrar" || p.role === "judge") &&
        userHasCourt(p, courtId),
    )
    .map(({ passwordHash: _ph, ...p }) => {
      void _ph;
      return p as Profile;
    })
    .sort((a, b) => a.role.localeCompare(b.role) || a.fullName.localeCompare(b.fullName));
});

/** Judicial officers available for assignment at a court. */
export const listCourtJudges = cache((courtId: string): Profile[] => {
  const db = getDB();
  return db.profiles
    .filter(
      (p) =>
        p.status === "active" &&
        p.role === "judge" &&
        userHasCourt(p, courtId),
    )
    .map(({ passwordHash: _ph, ...p }) => {
      void _ph;
      return p as Profile;
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
});

/** Cases at a court, newest first. */
export const listCourtCases = cache((courtId: string): CaseRecord[] =>
  getDB()
    .cases.filter((c) => c.courtId === courtId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
);

/** Upcoming sittings for a court. */
export const listCourtUpcomingSittings = cache(
  (courtId: string, limit = 8): Array<{ hearing: Hearing; kase?: CaseRecord }> => {
    const db = getDB();
    const now = new Date().toISOString();
    return db.hearings
      .filter(
        (h) =>
          h.courtId === courtId &&
          h.startsAt >= now &&
          (h.status === "scheduled" || h.status === "rescheduled"),
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, limit)
      .map((hearing) => ({
        hearing,
        kase: db.cases.find((c) => c.id === hearing.caseId),
      }));
  },
);

/* ------------------------------------------------------------------ */
/* Appeals across court levels                                         */

export interface AppealLinkView {
  kase: CaseRecord;
  court?: Court;
}

/** The case this record is an appeal against, when it is one. */
export const caseAppealedFrom = cache((kase: CaseRecord): AppealLinkView | undefined => {
  if (!kase.appealOfCaseId) return undefined;
  const db = getDB();
  const source = db.cases.find((c) => c.id === kase.appealOfCaseId);
  if (!source) return undefined;
  return {
    kase: source,
    court: db.courts.find((c) => c.id === source.courtId),
  };
});

/** Cases recorded as appeals against this decision. */
export const appealsOfCase = cache((kase: CaseRecord): AppealLinkView[] => {
  const db = getDB();
  return db.cases
    .filter((c) => c.appealOfCaseId === kase.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((appeal) => ({
      kase: appeal,
      court: db.courts.find((c) => c.id === appeal.courtId),
    }));
});

/**
 * Cases that may be linked as the appeal against this decision: already
 * lodged at a higher court, not themselves appeals, and not linked to
 * another file.
 *
 * This is a deliberate cross-registry workflow exception: appeal linkage
 * needs the deciding registry to see which appellate filings exist, the
 * same reference-level information a published cause list carries. Only
 * registrars (of the case's court, per canLinkAppeal) and admins reach
 * this list, and only reference-level fields (reference, title, court)
 * are exposed — never parties or documents.
 */
export const appealCandidatesFor = cache(
  (user: Profile, kase: CaseRecord): AppealLinkView[] => {
    const db = getDB();
    const court = db.courts.find((c) => c.id === kase.courtId);
    const targets = new Set(appealTargetsFor(court?.type));
    if (targets.size === 0) return [];
    const registrar =
      user.role === "admin" ||
      (user.role === "registrar" && userHasCourt(user, kase.courtId));
    if (!registrar) return [];
    return db.cases
      .filter((c) => {
        if (c.id === kase.id) return false;
        if (c.appealOfCaseId) return false;
        const targetCourt = db.courts.find((x) => x.id === c.courtId);
        if (!targetCourt || !targets.has(targetCourt.type)) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 50)
      .map((appeal) => ({
        kase: appeal,
        court: db.courts.find((c) => c.id === appeal.courtId),
      }));
  },
);

/** Court-level roll-up for the administrator dashboard. */
export const courtLevelSummary = cache(() => {
  const db = getDB();
  return (Object.keys(COURT_LEVEL_META) as CourtType[]).map((level) => {
    const courts = db.courts.filter((c) => c.type === level);
    const ids = new Set(courts.map((c) => c.id));
    const cases = db.cases.filter((c) => ids.has(c.courtId));
    return {
      level,
      meta: COURT_LEVEL_META[level],
      courts: courts.length,
      cases: cases.length,
      awaitingReview: cases.filter(
        (c) => c.status === "submitted" || c.status === "correction_requested",
      ).length,
      officials: db.profiles.filter(
        (p) =>
          p.status === "active" &&
          (p.role === "registrar" || p.role === "judge") &&
          courtsOf(p).some((id) => ids.has(id)),
      ).length,
    };
  });
});

/**
 * Creates a notification for a user with support for different notification types
 */
export function createNotification(
  db: DemoDB,
  input: {
    userId: string;
    type?: Notification["type"];
    title: string;
    body: string;
    link?: string;
    caseId?: string;
    actionLabel?: string;
    actionUrl?: string;
  },
): void {
  db.notifications.push({
    id: `n-${crypto.randomUUID().slice(0, 12)}`,
    userId: input.userId,
    type: input.type ?? "general",
    title: input.title,
    body: input.body,
    link: input.link,
    caseId: input.caseId,
    actionLabel: input.actionLabel,
    actionUrl: input.actionUrl,
    readAt: null,
    createdAt: new Date().toISOString(),
  });
}
