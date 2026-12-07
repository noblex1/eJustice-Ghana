import type {
  ApplicationStage,
  AssistanceStage,
  CaseEventType,
  CaseStatus,
  ConversationContext,
  CourtNoticeReason,
  HearingReminderKind,
  HearingReminderStatus,
  PaymentPurpose,
  PaymentStatus,
  Region,
  ScheduledHearingStatus,
} from "./types";

export const APP_NAME = "eJustice Ghana";
export const APP_TAGLINE = "A Connected Justice System";

export const REGIONS: Region[] = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Western North",
  "Central",
  "Eastern",
  "Volta",
  "Oti",
  "Bono",
  "Bono East",
  "Ahafo",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
];

export const COURT_TYPES = [
  "District Court",
  "Circuit Court",
  "High Court",
  "Court of Appeal",
  "Supreme Court",
] as const;

/**
 * Court levels in hierarchy order (highest first). `COURT_TYPES` stays in
 * its original order because it feeds existing form enums; use this for
 * presentation and appeal direction.
 */
export const COURT_LEVEL_ORDER = [
  "Supreme Court",
  "Court of Appeal",
  "High Court",
  "Circuit Court",
  "District Court",
] as const;

export const STATUS_LABELS: Record<CaseStatus, string> = {
  submitted: "Awaiting registrar review",
  correction_requested: "Corrections requested",
  accepted: "Accepted — case open",
  rejected: "Rejected",
  closed: "Closed",
};

export const HEARING_TYPE_LABELS: Record<string, string> = {
  directions: "Directions hearing",
  mention: "Mention",
  trial: "Trial",
  judgment: "Judgment",
};

export const EVENT_LABELS: Record<CaseEventType, string> = {
  filed: "Filing submitted",
  review: "Registrar review",
  accepted: "Case accepted",
  rejected: "Filing rejected",
  correction_requested: "Corrections requested",
  corrections_submitted: "Corrections submitted",
  referred: "Case referred to another court",
  document_added: "Document filed",
  hearing_scheduled: "Hearing scheduled",
  hearing_updated: "Hearing updated",
  assigned: "Judicial assignment",
  appeal_linked: "Appeal recorded",
  note: "Note added",
  closed: "Case closed",
};

export const ROLE_LABELS: Record<string, string> = {
  party: "Case party",
  lawyer: "Lawyer",
  judge: "Judge / Magistrate",
  registrar: "Registrar",
  staff: "eJustice Staff",
  admin: "Administrator",
};

/**
 * Known limitation: the MVP supports one case type
 * ("Civil claim — debt recovery"). The filing wizard accepts additional
 * case types only after the organisation approves them (integration
 * boundary — see README, "Features awaiting official decisions").
 */
export const MVP_CASE_TYPE_LABEL = "Civil claim — debt recovery";

/** Demo accounts all share this placeholder password (demo mode only). */
export const DEMO_PASSWORD = "demo1234";

/**
 * The demo sign-in shortcuts shown on /signin while the app runs in demo
 * mode. Keeping the list next to DEMO_PASSWORD means the screen and the
 * seeded accounts can never drift apart silently.
 */
export const DEMO_ACCOUNTS: { email: string; label: string }[] = [
  { email: "admin@ejustice.demo", label: "Administrator" },
  { email: "registrar.accra@ejustice.demo", label: "High Court Registrar · Accra" },
  { email: "judge.tetteh@ejustice.demo", label: "High Court Judge · Accra" },
  { email: "registrar.supreme@ejustice.demo", label: "Supreme Court Registrar" },
  { email: "justice.apea@ejustice.demo", label: "Supreme Court Justice" },
  { email: "registrar.appeal@ejustice.demo", label: "Court of Appeal Registrar · Accra" },
  { email: "justice.asiedu@ejustice.demo", label: "Court of Appeal Justice · Accra" },
  { email: "registrar.circuit@ejustice.demo", label: "Circuit Court Registrar · Accra" },
  { email: "judge.circuit@ejustice.demo", label: "Circuit Court Judge · Accra" },
  { email: "registrar.district@ejustice.demo", label: "District Court Registrar · Adjabeng" },
  { email: "magistrate.amoah@ejustice.demo", label: "District Court Magistrate · Adjabeng" },
  { email: "counsel.abafo@ejustice.demo", label: "Legal practitioner" },
  { email: "party.efua@ejustice.demo", label: "Case party" },
  { email: "staff.amankwah@ejustice.demo", label: "eJustice staff" },
];

/* ------------------------------------------------------------------ */
/* Services platform (v2 MVP) labels                                   */

/** Client-facing application stages (§2). */
export const APPLICATION_STAGE_LABELS: Record<ApplicationStage, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  awaiting_info: "Awaiting additional information",
  processing: "Processing",
  submitted_to_court: "Submitted to court",
  completed: "Completed",
  rejected: "Rejected",
};

export const ASSISTANCE_STAGE_LABELS: Record<AssistanceStage, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  lawyer_proposed: "Lawyer proposed",
  in_progress: "In progress",
  matched: "Matched with a lawyer",
  completed: "Completed",
  rejected: "Rejected",
};

export const PAYMENT_PURPOSE_LABELS: Record<PaymentPurpose, string> = {
  case_filing: "Case filing service",
  featured_lawyer: "Featured lawyer listing",
  assistance: "Legal assistance service",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending payment",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const CONVERSATION_CONTEXT_LABELS: Record<ConversationContext, string> = {
  application: "Case application",
  assistance: "Legal assistance",
  lawyer: "Lawyer enquiry",
  general: "General enquiry",
};

export const SCHEDULED_HEARING_STATUS_LABELS: Record<ScheduledHearingStatus, string> = {
  scheduled: "Scheduled",
  held: "Held",
  postponed: "Postponed",
  cancelled: "Cancelled",
};

/* ------------------------------------------------------------------ */
/* Court-not-sitting notices (circular JS/2026/012)                    */

export const COURT_NOTICE_REASON_LABELS: Record<CourtNoticeReason, string> = {
  judge_unavailable: "Judge unavailable",
  official_duty: "Judge or staff on official duty",
  court_recess: "Court recess",
  public_holiday: "Public holiday",
  security: "Security concern",
  utility: "Court premises unavailable",
  weather: "Weather / emergency",
  other: "Other reason",
};

export const COURT_NOTICE_REASON_OPTIONS = (
  Object.entries(COURT_NOTICE_REASON_LABELS) as Array<[CourtNoticeReason, string]>
).map(([value, label]) => ({ value, label }));

export const REMINDER_KIND_LABELS: Record<HearingReminderKind, string> = {
  day_before: "Day-before reminder",
  morning_of: "Morning-of reminder",
};

export const REMINDER_STATUS_LABELS: Record<HearingReminderStatus, string> = {
  pending: "Sending",
  sent: "Sent",
  failed: "Failed",
  skipped: "No email",
};

export const APPLICATION_DOC_CATEGORIES = [
  { value: "client", label: "Client document" },
  { value: "filing", label: "Court filing document" },
  { value: "receipt", label: "Receipt / proof of payment" },
  { value: "acknowledgement", label: "Court acknowledgement" },
  { value: "other", label: "Other" },
] as const;

/** Currency formatting helper used across the services UI. */
export function formatGhs(amount: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 2,
  }).format(amount);
}
