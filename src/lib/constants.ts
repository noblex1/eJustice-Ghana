import type { CaseEventType, CaseStatus, Region } from "./types";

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
  note: "Note added",
  closed: "Case closed",
};

export const ROLE_LABELS: Record<string, string> = {
  party: "Case party",
  lawyer: "Lawyer",
  judge: "Judge / Magistrate",
  registrar: "Registrar",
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
