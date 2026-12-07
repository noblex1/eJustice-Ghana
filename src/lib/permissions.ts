/**
 * Pure permission logic. Server-side authorisation MUST call these
 * functions — hiding buttons in the UI is not security.
 */
import type { CaseRecord, Profile, Role, StoredDocument } from "./types";
import { courtsOf, isAffiliatedWith } from "./court-levels";

export class PermissionError extends Error {
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "PermissionError";
  }
}

/** Every court a user may act for (primary + additional affiliations). */
export function userCourtIds(user: Profile | null): string[] {
  return courtsOf(user);
}

/** True when the user is affiliated with the court. Admins are not
 *  implicitly affiliated — use `canAccessCourt` for that question. */
export function userHasCourt(user: Profile | null, courtId: string | undefined): boolean {
  return isAffiliatedWith(user, courtId);
}

/** Court-level access: administrators act platform-wide, officials only
 *  for the courts they are attached to. */
export function canAccessCourt(user: Profile | null, courtId: string | undefined): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "admin") return true;
  if (user.role !== "registrar" && user.role !== "judge") return false;
  return userHasCourt(user, courtId);
}

/** The registrar role, whatever the court level. */
export function isRegistrar(user: Profile | null): boolean {
  return !!user && user.status === "active" && user.role === "registrar";
}

/** The judicial role, whatever the court level (Judge, Justice, Magistrate). */
export function isJudicialOfficer(user: Profile | null): boolean {
  return !!user && user.status === "active" && user.role === "judge";
}

/** Users who can see the confidential workspace for a specific case. */
export function canViewCase(user: Profile | null, kase: CaseRecord): boolean {
  if (!user || user.status !== "active") return false;
  switch (user.role) {
    case "admin":
      return true; // administrators may support any court
    case "registrar":
    case "judge":
      // An official role does NOT grant access to every case —
      // staff are scoped to the courts they serve, and judges to their
      // assignment unless they sit at the case's court.
      return userHasCourt(user, kase.courtId) || kase.assignedJudgeId === user.id;
    case "lawyer":
    case "party": {
      const isParty = kase.parties.some((p) => p.userId === user.id);
      if (isParty || kase.filedById === user.id) return true;
      // Engaged counsel: actively representing a party sees the whole
      // file; an invited lawyer gets read access so they can review the
      // matter before accepting the engagement.
      if (user.role !== "lawyer") return false;
      return kase.parties.some(
        (p) =>
          p.repLawyerId === user.id &&
          (p.repLawyerStatus === "active" || p.repLawyerStatus === "invited"),
      );
    }
    default:
      return false;
  }
}

/** Registrars review filings for their own court(s); admins may review any. */
export function canReviewFilings(
  user: Profile | null,
  courtId: string,
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "registrar") return userHasCourt(user, courtId);
  return user.role === "admin";
}

/** Hearings are created/updated by registrars (or administrators). */
export function canManageHearings(user: Profile | null): boolean {
  return !!user && (user.role === "registrar" || user.role === "admin");
}

/** Court-not-sitting notices are court-scoped for registrars. Administrators
 *  may act for any court (circular JS/2026/012). */
export function canPublishCourtNotice(user: Profile | null, courtId: string): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "admin") return true;
  return user.role === "registrar" && userHasCourt(user, courtId);
}

/** Court directory records are editable only by authorised staff (admin). */
export function canManageCourts(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

/** Role assignment + invitations are admin-only. Official roles are never
 *  self-selected. */
export function canManageUsers(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

/** Publishing public content (announcements / approved legal resources). */
export function canManagePublicContent(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

export function canViewAuditLog(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

/** Referrals transfer a case to another court. Allowed while the file is
 *  awaiting review or already accepted (i.e. while a registrar or the
 *  assigned judge can still act); not during corrections or after
 *  closure. Registrars may refer their own court's cases; admins may
 *  refer any case. */
export function canReferCase(
  user: Profile | null,
  kase: CaseRecord,
): boolean {
  if (!user || user.status !== "active") return false;
  if (kase.status === "correction_requested" || kase.status === "closed" || kase.status === "rejected") {
    return false;
  }
  if (user.role === "admin") return true;
  return user.role === "registrar" && userHasCourt(user, kase.courtId);
}

/**
 * Judicial assignment. The registrar of the case's court (or an
 * administrator) assigns a judge/justice/magistrate to hear it. The
 * assignee must be an active judicial officer of that court.
 */
export function canAssignJudicialOfficer(
  user: Profile | null,
  kase: CaseRecord,
): boolean {
  if (!user || user.status !== "active") return false;
  if (kase.status === "rejected" || kase.status === "closed") return false;
  if (user.role === "admin") return true;
  return user.role === "registrar" && userHasCourt(user, kase.courtId);
}

/**
 * Appeal linkage. Only the registry of the court that decided the matter
 * (or an administrator) may record an appeal against it, and only while
 * the file is live. The appeal itself is a separate case at the appellate
 * court; the lower-court file is never moved or duplicated.
 */
export function canLinkAppeal(
  user: Profile | null,
  kase: CaseRecord,
): boolean {
  if (!user || user.status !== "active") return false;
  if (kase.status !== "accepted" && kase.status !== "closed") return false;
  if (kase.appealOfCaseId) return false; // this IS an appeal
  if (user.role === "admin") return true;
  return user.role === "registrar" && userHasCourt(user, kase.courtId);
}

/** Judicial officers see their own docket; the registrar sees the court's. */
export function canViewCourtRecords(user: Profile | null, courtId: string): boolean {
  return canAccessCourt(user, courtId);
}

/** Party (or their lawyer) may add documents; only before/while under
 *  review, or during an open case — never after closure. */
export function canAddCaseDocument(
  user: Profile | null,
  kase: CaseRecord,
): boolean {
  if (!canViewCase(user, kase)) return false;
  if (kase.status === "closed" || kase.status === "rejected") return false;
  if (user!.role === "registrar" || user!.role === "admin") return true;
  return (
    kase.filedById === user!.id ||
    kase.parties.some((p) => p.userId === user!.id)
  );
}

/** Only claimant/lawyer parties may submit corrections; officials may not
 *  edit the substance of a filing. */
export function canSubmitCorrections(
  user: Profile | null,
  kase: CaseRecord,
): boolean {
  return (
    canViewCase(user, kase) &&
    kase.status === "correction_requested" &&
    kase.filedById === user!.id
  );
}

/** Downloading a confidential case document requires visibility of the case
 *  (public assets are served separately). */
export function canDownloadDocument(
  user: Profile | null,
  doc: StoredDocument,
  courtIdOfKase: string,
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "admin") return true;
  if (user.role === "registrar" || user.role === "judge") {
    return userHasCourt(user, courtIdOfKase);
  }
  return false;
}

export function atLeast(
  user: Profile | null,
  roles: Role[],
): boolean {
  return !!user && roles.includes(user.role);
}

/* ------------------------------------------------------------------ */
/* Services platform (v2 MVP)                                          */

/** eJustice service staff (and admins) process client applications. */
export function canProcessApplications(user: Profile | null): boolean {
  return !!user && user.status === "active" &&
    (user.role === "staff" || user.role === "admin");
}

/** Staff see every application; admins too. Others only their own. */
export function canViewApplication(
  user: Profile | null,
  application: { applicantId: string },
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "staff" || user.role === "admin") return true;
  return application.applicantId === user.id;
}

/** Staff can act on an application (status changes, uploads, notes). */
export function canActOnApplication(
  user: Profile | null,
  application: { applicantId: string },
): boolean {
  if (!canProcessApplications(user)) return false;
  // Assigned staff own the file; admins and unassigned staff may act too
  // (small-team model — the assignment is a workflow aid, not a lock).
  return true;
}

/** Clients may upload additional documents to their own application while
 *  it is alive, and reply to an information request. */
export function canClientUpdateApplication(
  user: Profile | null,
  application: { applicantId: string; stage: string },
): boolean {
  if (!user || user.status !== "active") return false;
  if (application.applicantId !== user.id) return false;
  return application.stage !== "completed" && application.stage !== "rejected";
}

/** Hearing schedule publishing (§6) — staff or administrators. */
export function canManageHearingSchedule(user: Profile | null): boolean {
  return canProcessApplications(user);
}

/** Case types, statutory fees and service charges (§4, §12) — admins. */
export function canManageServiceConfig(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

/** Featured listings management (§8) — admins. */
export function canManageFeaturedListings(user: Profile | null): boolean {
  return !!user && user.role === "admin";
}

/** Assistance requests: clients see their own; staff/admin process. */
export function canViewAssistanceRequest(
  user: Profile | null,
  request: { clientId: string },
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "staff" || user.role === "admin") return true;
  return request.clientId === user.id;
}

/** A lawyer manages their own directory profile. */
export function canManageLawyerProfile(user: Profile | null, listingUserId?: string): boolean {
  if (!user || user.status !== "active" || user.role !== "lawyer") return false;
  return !!listingUserId && listingUserId === user.id;
}

/** Conversation participants only. Staff handle operational communication; 
 *  admin does NOT have message access (higher privileges for other functions). */
export function canJoinConversation(
  user: Profile | null,
  conversation: {
    clientId: string;
    staffId?: string;
    lawyerId?: string;
  },
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "staff") {
    // Staff handle all client communication (support, applications, assistance)
    // Lawyer-context conversations stay with the specific lawyer
    if (conversation.lawyerId) return conversation.lawyerId === user.id;
    return true;
  }
  return (
    conversation.clientId === user.id ||
    (conversation.lawyerId !== undefined && conversation.lawyerId === user.id)
  );
}
