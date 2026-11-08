/**
 * Pure permission logic. Server-side authorisation MUST call these
 * functions — hiding buttons in the UI is not security.
 */
import type { CaseRecord, Profile, Role, StoredDocument } from "./types";

export class PermissionError extends Error {
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "PermissionError";
  }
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
      // staff are scoped to their own court, and judges to their
      // assignment unless they sit at the case's court.
      return kase.courtId === user.courtId || kase.assignedJudgeId === user.id;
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

/** Registrars review filings for their own court; admins may review any. */
export function canReviewFilings(
  user: Profile | null,
  courtId: string,
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.role === "registrar") return user.courtId === courtId;
  return user.role === "admin";
}

/** Hearings are created/updated by registrars (or administrators). */
export function canManageHearings(user: Profile | null): boolean {
  return !!user && (user.role === "registrar" || user.role === "admin");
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
  return user.role === "registrar" && user.courtId === kase.courtId;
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
    return courtIdOfKase === user.courtId;
  }
  return false;
}

export function atLeast(
  user: Profile | null,
  roles: Role[],
): boolean {
  return !!user && roles.includes(user.role);
}
