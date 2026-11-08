/**
 * Domain types for eJustice Ghana.
 *
 * All timestamps are ISO 8601 strings so records stay JSON-safe across
 * the demo store, server actions and (later) the Supabase schema.
 */

export type Role = "party" | "lawyer" | "judge" | "registrar" | "admin";

export type Region =
  | "Greater Accra"
  | "Ashanti"
  | "Western"
  | "Western North"
  | "Central"
  | "Eastern"
  | "Volta"
  | "Oti"
  | "Bono"
  | "Bono East"
  | "Ahafo"
  | "Northern"
  | "Savannah"
  | "North East"
  | "Upper East"
  | "Upper West";

export type CourtType =
  | "District Court"
  | "Circuit Court"
  | "High Court"
  | "Court of Appeal"
  | "Supreme Court";

export interface Court {
  id: string;
  name: string;
  type: CourtType;
  region: Region;
  district: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

/**
 * Case status transitions (documented contract):
 *   submitted -> accepted | rejected | correction_requested
 *   correction_requested -> submitted        (party resubmits)
 *   accepted -> closed
 *   rejected is terminal
 */
export type CaseStatus =
  | "submitted"
  | "correction_requested"
  | "accepted"
  | "rejected"
  | "closed";

export const CASE_TYPE_MVP = "civil-debt-recovery" as const;

export interface CaseParty {
  userId: string;
  role: "claimant" | "defendant";
  fullName: string;
  isRegistered: boolean; // registered user, or unlisted external party
  address: string;
  email?: string;
  phone?: string;
  /** Counsel representation (user-directory integration): the lawyer
   *  platform user acting for this party, with a confirm handshake. */
  repLawyerId?: string;
  repLawyerStatus?: "invited" | "active" | "declined";
  /** Service of process (Tier 3 #7): when and how this party was served
   *  with the case papers, who effected service, and the recipient's
   *  acknowledgement. */
  servedAt?: string;
  servedById?: string;
  serviceMethod?: "personal" | "post" | "electronic" | "substituted";
  acknowledgedAt?: string;
}

export interface CaseRecord {
  id: string;
  /** Public reference, e.g. EJ-2026-000041 */
  reference: string;
  caseType: typeof CASE_TYPE_MVP;
  courtId: string;
  title: string;
  status: CaseStatus;
  parties: CaseParty[];
  filedById: string;
  amountClaimed: number;
  description: string;
  correctionsNote?: string;
  assignedJudgeId?: string;
  createdAt: string;
  updatedAt: string;
}

export type CaseEventType =
  | "filed"
  | "review"
  | "accepted"
  | "rejected"
  | "correction_requested"
  | "corrections_submitted"
  | "referred"
  | "document_added"
  | "hearing_scheduled"
  | "hearing_updated"
  | "note"
  | "closed";

export interface CaseEvent {
  id: string;
  caseId: string;
  type: CaseEventType;
  label: string;
  detail: string;
  actorId?: string;
  actorLabel: string;
  at: string;
}

/* ------------------------------------------------------------------ */

export interface StoredDocument {
  id: string;
  caseId: string;
  name: string;
  mime: string;
  size: number;
  kind: "pleadings" | "evidence" | "correspondence" | "other";
  uploadedById: string;
  uploadedByName: string;
  uploadedAt: string;
  /** demo mode: relative path in the private `.data/uploads` directory.
   *  supabase mode: object path in the private `case-files` bucket. */
  storagePath: string;
}

/* ------------------------------------------------------------------ */

export type HearingStatus = "scheduled" | "rescheduled" | "held" | "vacated";

export interface Hearing {
  id: string;
  caseId: string;
  courtId: string;
  startsAt: string; // ISO 8601
  durationMinutes: number;
  type: "directions" | "mention" | "trial" | "judgment";
  status: HearingStatus;
  location: string;
  note?: string;
  /** Public visibility must be explicitly approved by authorised staff. */
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  link?: string;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  actorId?: string;
  actorLabel: string;
  action: string;
  targetType: string;
  targetId: string;
  detail?: string;
}

/* ------------------------------------------------------------------ */

export interface PublicResource {
  id: string;
  title: string;
  description: string;
  url: string;
  category: "law" | "form" | "guide";
  approved: boolean;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

/** Editorial judgment registry (Tier 3 #6): a searchable library of
 *  court decisions. Admins publish; the public reads. Search runs over
 *  title, summary and full body text. */
export interface Judgment {
  id: string;
  title: string;
  courtId?: string;
  caseRef?: string;
  decidedOn: string; // ISO date
  summary: string;
  body: string;
  fileUrl?: string;
  approved: boolean;
  createdById?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

export interface Invitation {
  id: string;
  email: string;
  role: Exclude<Role, "party">;
  courtId?: string;
  status: "pending" | "accepted" | "revoked";
  invitedBy: string;
  invitedAt: string;
  /** One-time link token the email points at (/accept-invite/<token>). */
  token?: string;
  /**
   * Demo-mode only: the temporary password is kept so the accept page and
   * admin queue can display it locally. With Brevo configured it is
   * delivered by email and never stored.
   */
  tempPassword?: string;
  acceptedAt?: string;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  /** Official staff (judge/registrar) are attached to one court. */
  courtId?: string;
  phone?: string;
  status: "active" | "suspended";
  createdAt: string;
  /** Public profile photo (demo mode: compressed JPEG data URL ≤400 KB). */
  photoUrl?: string;
  /** Invited officials must replace their temporary password before use. */
  mustChangePassword?: boolean;
}

/* ------------------------------------------------------------------ */

/**
 * Professional-directory listing (§5). DEMO data only in this MVP.
 * Real production data would come from the General Legal Council's
 * official roll of admitted lawyers — the platform never fabricates
 * professional identities.
 */
export type PracticeArea =
  | "Civil litigation"
  | "Commercial"
  | "Family"
  | "Criminal"
  | "Land & property"
  | "Labour & employment"
  | "Alternative dispute resolution";

export type LawyerVerification = "pending" | "verified";

export interface LawyerListing {
  id: string;
  fullName: string;
  /** Firm or chambers name. */
  practice: string;
  region: Region;
  town: string;
  areas: PracticeArea[];
  phone?: string;
  email?: string;
  /** Year of admission to the bar (demo value). */
  calledYear?: number;
  /** Ghana Bar Association enrolment number — the verification anchor. */
  ghanaBarNumber?: string;
  /** Directory record created from a platform signup links here. */
  userId?: string;
  /** Public profile photo (same value as the linked profile's photoUrl). */
  photoUrl?: string;
  /**
   * Listings from lawyer signups start "pending" and are shown publicly
   * only after a registrar/admin confirms the bar number. Seeded records
   * from before this field existed are treated as verified (undefined).
   */
  verification?: LawyerVerification;
  note?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

/** Drafting workspace (§8): a legal drafting document being prepared
 *  from a template, saved by its author before use. */
export interface DraftRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  templateId: string;
  title: string;
  /** Field values keyed by the template's field ids. */
  values: Record<string, string>;
  linkedCaseId?: string;
  createdAt: string;
  updatedAt: string;
}
