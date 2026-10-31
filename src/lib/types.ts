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

export interface Announcement {
  id: string;
  slug: string;
  title: string;
  body: string;
  status: "draft" | "published";
  publishedAt?: string;
  createdAt: string;
}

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

export interface Invitation {
  id: string;
  email: string;
  role: Exclude<Role, "party">;
  courtId?: string;
  status: "pending" | "accepted" | "revoked";
  invitedBy: string;
  invitedAt: string;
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
}
