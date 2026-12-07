/**
 * Domain types for eJustice Ghana.
 *
 * All timestamps are ISO 8601 strings so records stay JSON-safe across
 * the demo store, server actions and (later) the Supabase schema.
 */

/**
 * Roles. "staff" are eJustice Ghana service staff who process client
 * case applications on the organisation's behalf (filing assistant
 * service). Judges and registrars remain the court-side official roles.
 */
export type Role = "party" | "lawyer" | "judge" | "registrar" | "staff" | "admin";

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
  /** Registrar currently carrying the file (court-level workflow). */
  assignedRegistrarId?: string;
  /**
   * Appeal relationship. Set on the appeal record to point at the case
   * being appealed; the lower court keeps its own file untouched. Cases
   * are never moved between courts without the referral workflow.
   */
  appealOfCaseId?: string;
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
  | "assigned"
  | "appeal_linked"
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
  type?: "general" | "case" | "hearing" | "payment" | "court_notice" | "message";
  title: string;
  body: string;
  link?: string;
  caseId?: string;
  actionLabel?: string;
  actionUrl?: string;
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
  /**
   * Additional court affiliations for officials who serve more than one
   * registry. `courtId` remains the primary court; permission checks use
   * the union of both.
   */
  courtIds?: string[];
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
  /** Professional profile extensions (§7). */
  bio?: string;
  /** Professional qualifications / credentials, e.g. "BL (Ghana)", "LLM". */
  qualifications?: string[];
  experienceYears?: number;
  contactAddress?: string;
  /** Featured listing window (§8) — set after a successful PayBay
   *  payment; the profile is promoted until this instant. */
  featuredUntil?: string;
  featuredPaymentId?: string;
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

/* ================================================================== */
/* Services platform (v2 MVP) — case filing assistance, payments,     */
/* messaging, hearing schedules, lawyers, legal assistance requests.  */
/* ================================================================== */

/** Configurable case type + fees (§4). Statutory fees and required
 *  documents are configured by administrators — the values seeded here
 *  are placeholders pending the official fee schedule. */
export interface CaseTypeInfoField {
  key: string;
  label: string;
  type: "text" | "textarea" | "number";
  required: boolean;
}

export interface CaseTypeConfig {
  /** Stable slug, e.g. "civil-debt-recovery". */
  id: string;
  name: string;
  category: string;
  description: string;
  /** Applicable court, e.g. "High Court" — free text from the official
   *  fee schedule; clients see this before applying. */
  applicableCourt: string;
  /** Statutory court filing fee (GH₵) — set from the official schedule. */
  statutoryFee: number;
  /** eJustice Ghana service charge (GH₵). */
  serviceCharge: number;
  /** Document names the client must upload. */
  requiredDocuments: string[];
  /** Extra application questions beyond the standard form. */
  requiredInfo: CaseTypeInfoField[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Application lifecycle (§2). Distinct from the court case status — an
 *  application is eJustice Ghana's own processing pipeline until the
 *  matter is officially filed and accepted by a court. */
export type ApplicationStage =
  | "submitted"
  | "under_review"
  | "awaiting_info"
  | "processing"
  | "submitted_to_court"
  | "completed"
  | "rejected";

export const APPLICATION_STAGE_ORDER: ApplicationStage[] = [
  "submitted",
  "under_review",
  "awaiting_info",
  "processing",
  "submitted_to_court",
  "completed",
];

export interface ApplicationEvent {
  id: string;
  applicationId: string;
  type:
    | "submitted"
    | "status_changed"
    | "info_requested"
    | "info_provided"
    | "document_added"
    | "payment"
    | "court_filing"
    | "delivery"
    | "message"
    | "rejected"
    | "note";
  label: string;
  detail: string;
  actorId?: string;
  actorLabel: string;
  /** Internal staff notes are hidden from the client timeline. */
  visibleToClient: boolean;
  at: string;
}

export interface ApplicationDocument {
  id: string;
  applicationId: string;
  name: string;
  mime: string;
  size: number;
  /** Which required document (from the case type) this satisfies. */
  requirement?: string;
  category: "client" | "filing" | "receipt" | "acknowledgement" | "other";
  uploadedById: string;
  uploadedByName: string;
  uploadedByRole: Role;
  storagePath: string;
  uploadedAt: string;
}

/** Physical delivery of filing documents to the client (§3). */
export interface DeliveryRecord {
  id: string;
  applicationId: string;
  items: string;
  method: "pickup" | "courier" | "post" | "electronic";
  courier?: string;
  trackingRef?: string;
  recipientName: string;
  address: string;
  status: "pending" | "dispatched" | "delivered" | "failed";
  note?: string;
  recordedById: string;
  recordedByName: string;
  createdAt: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  updatedAt: string;
}

export type ApplicationPaymentStatus = "unpaid" | "pending" | "paid";

export interface CaseApplication {
  id: string;
  /** Public reference, e.g. EGA-2026-000041 */
  reference: string;
  caseTypeId: string;
  /** Court the client prefers; staff confirm/adjust during processing. */
  courtId?: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantAddress: string;
  /** Other party (defendant/respondent), when applicable. */
  opposingParty?: { fullName: string; address: string; phone?: string; email?: string };
  title: string;
  description: string;
  /** Answers keyed by the case type's requiredInfo field keys. */
  extraInfo: Record<string, string>;
  stage: ApplicationStage;
  paymentStatus: ApplicationPaymentStatus;
  assignedStaffId?: string;
  /** Private staff-side working notes (never shown to the client). */
  staffNotes?: string;
  /** What the staff asked the client to provide. */
  infoRequestNote?: string;
  rejectionReason?: string;
  /** Official court record once the matter is filed — the boundary
   *  between "application with eJustice Ghana" and "case before a court". */
  courtName?: string;
  courtFileRef?: string;
  courtFiledAt?: string;
  filingNotes?: string;
  /** Physical deliveries of filing documents to the client (§3). */
  delivery?: DeliveryRecord[];
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */

export type PaymentPurpose = "case_filing" | "featured_lawyer" | "assistance";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface Payment {
  id: string;
  /** Platform reference, e.g. EGP-2026-000012 */
  reference: string;
  purpose: PaymentPurpose;
  /** case_filing → application id; featured_lawyer → lawyer listing id. */
  linkedId?: string;
  caseTypeId?: string;
  payerId: string;
  payerName: string;
  payerEmail: string;
  /** GH₵ breakdown shown to the payer before confirming. */
  statutoryFee: number;
  serviceCharge: number;
  total: number;
  method: "paybay";
  status: PaymentStatus;
  /** PayBay transaction reference returned by the gateway. */
  paybayReference?: string;
  checkoutUrl?: string;
  receiptNumber?: string;
  paidAt?: string;
  /** Admin manual verification (when the gateway is not auto-linked). */
  verifiedById?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  /** Featured listing duration etc. */
  metadata?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */

/** In-app messaging (§3, §10). A conversation links a client with a
 *  staff member (application support) or a lawyer (enquiries). */
export type ConversationContext = "application" | "assistance" | "lawyer" | "general";

export interface Conversation {
  id: string;
  context: ConversationContext;
  /** Application id, assistance request id, etc. */
  contextRef?: string;
  contextLabel?: string;
  subject: string;
  clientId: string;
  clientName: string;
  /** eJustice staff handling this conversation (optional until assigned). */
  staffId?: string;
  staffName?: string;
  /** Lawyer on the other side (lawyer-context conversations). */
  lawyerId?: string;
  lawyerName?: string;
  status: "open" | "closed";
  lastMessageAt: string;
  createdAt: string;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  body: string;
  /** userId → ISO timestamp of when each participant read it. */
  reads: Record<string, string>;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

/** Staff-uploaded hearing schedule entries (§6). eJustice Ghana obtains
 *  hearing lists from court registries and publishes them — the source
 *  and last-updated date are displayed with every entry. */
export type ScheduledHearingStatus = "scheduled" | "held" | "postponed" | "cancelled";

export interface ScheduledHearing {
  id: string;
  courtId?: string;
  courtName: string;
  region?: string;
  location: string;
  caseRef?: string;
  caseTitle?: string;
  partiesInfo?: string;
  hearingType: string;
  scheduledAt: string; // ISO 8601
  status: ScheduledHearingStatus;
  /** Where the schedule came from, e.g. "High Court Registry, Accra". */
  source: string;
  note?: string;
  published: boolean;
  addedById?: string;
  addedByName?: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */

/**
 * Court-not-sitting notices (Judicial Secretary circular JS/2026/012).
 *
 * When a court cannot sit, the registry must tell every affected counsel
 * and litigant "without delay" through an efficient digital channel, and
 * must be able to show that it did. A notice records the announcement,
 * the sittings it covers and one delivery row per recipient.
 */
export type CourtNoticeReason =
  | "judge_unavailable"
  | "official_duty"
  | "court_recess"
  | "public_holiday"
  | "security"
  | "utility"
  | "weather"
  | "other";

export type NoticeDeliveryStatus = "sent" | "failed" | "skipped";

export type NoticeEmailProvider = "brevo" | "demo-outbox";

export interface CourtNotice {
  id: string;
  /** Public reference, e.g. CN-2026-000007 */
  reference: string;
  courtId: string;
  courtName: string;
  /** Local calendar date of the sitting that will not hold (YYYY-MM-DD). */
  courtDate: string;
  reason: CourtNoticeReason;
  /** Official explanation shown to recipients and on the public board. */
  message: string;
  /** Next date the matter will be listed, when the court has fixed one. */
  nextSittingAt?: string;
  /** True when the whole court is not sitting that day. */
  wholeCourt: boolean;
  /** Sittings covered by the notice (platform hearings / schedule entries). */
  affectedSittingIds: string[];
  /** Affected platform case ids, for audit and display. */
  affectedCaseIds: string[];
  published: boolean;
  createdById: string;
  createdByName: string;
  createdAt: string;
  withdrawnAt?: string;
  withdrawnById?: string;
  /** Delivery counters, refreshed after each send. */
  recipientCount: number;
  emailSentCount: number;
  emailFailedCount: number;
  missingEmailCount: number;
}

export interface CourtNoticeRecipient {
  id: string;
  noticeId: string;
  /** Registered platform user (when the recipient has an account). */
  userId?: string;
  caseId?: string;
  caseReference?: string;
  hearingId?: string;
  recipientName: string;
  /** "Claimant", "Defendant", "Counsel for claimant", … */
  recipientRole: string;
  email?: string;
  phone?: string;
  emailStatus: NoticeDeliveryStatus;
  emailProvider?: NoticeEmailProvider;
  emailError?: string;
  sentAt?: string;
}

/* ------------------------------------------------------------------ */

/**
 * Automatic hearing reminders (circular JS/2026/012 — timely notices).
 *
 * The day before a sitting and again on the morning of the sitting, every
 * counsel and litigant on record is nudged by email. One delivery row per
 * (sitting, recipient, kind) is the idempotency key and the evidence that
 * the reminder went out.
 */
export type HearingReminderKind = "day_before" | "morning_of";

export type HearingReminderStatus = "pending" | "sent" | "failed" | "skipped";

export interface HearingReminderDelivery {
  id: string;
  /** Platform hearing id or registry schedule-entry id. */
  hearingId: string;
  sittingKind: "case_hearing" | "schedule_entry";
  startsAt: string;
  courtId?: string;
  courtName: string;
  caseId?: string;
  caseReference?: string;
  caseTitle?: string;
  /** Courtroom/venue, for retry emails rebuilt from the row. */
  location?: string;
  kind: HearingReminderKind;
  userId?: string;
  recipientName: string;
  recipientRole: string;
  email?: string;
  phone?: string;
  /** Deduplication key: userId, else normalised email, else name+phone. */
  recipientKey: string;
  status: HearingReminderStatus;
  emailError?: string;
  sentAt?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */

export type AssistanceStage =
  | "submitted"
  | "under_review"
  | "lawyer_proposed"
  | "in_progress"
  | "matched"
  | "completed"
  | "rejected";

export interface AssistanceRequest {
  id: string;
  /** Public reference, e.g. ASR-2026-000007 */
  reference: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  areaOfPractice?: string;
  region?: string;
  description: string;
  urgency: "normal" | "urgent";
  stage: AssistanceStage;
  assignedStaffId?: string;
  proposedLawyerId?: string;
  proposedLawyerName?: string;
  proposalNote?: string;
  /** eJustice Ghana service charge for facilitating the engagement. */
  serviceCharge: number;
  paymentStatus: ApplicationPaymentStatus;
  paymentId?: string;
  rejectionReason?: string;
  staffNotes?: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */

/** Global, administrator-configured service charges (§4, §9, §12). */
export interface ServiceConfig {
  id: "default";
  /** Service charge for legal assistance facilitation (GH₵). */
  assistanceServiceCharge: number;
  /** Price of a featured lawyer listing (GH₵). */
  featuredLawyerPrice: number;
  /** How long a featured listing stays promoted (days). */
  featuredDurationDays: number;
  updatedAt: string;
}

/** LawyerListing extensions (§7, §8) live in the listing itself: */
export interface LawyerProfileExtras {
  /** Professional biography. */
  bio?: string;
  /** Professional qualifications / credentials. */
  qualifications?: string[];
  experienceYears?: number;
  contactAddress?: string;
  /** Featured listing window (paid promotion). */
  featuredUntil?: string;
  featuredPaymentId?: string;
}
