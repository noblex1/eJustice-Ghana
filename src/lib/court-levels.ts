/**
 * Court levels.
 *
 * eJustice Ghana serves five levels of court. The domain keeps the two
 * *shared* official roles ("registrar" and "judge") and derives the
 * court-specific title from the court the officer sits at — a registrar at
 * the Supreme Court is a "Supreme Court Registrar", a judge at a District
 * Court is a "Magistrate". That keeps authentication and RBAC in one place
 * while still presenting every court level distinctly.
 *
 * Adding a level later means adding an entry here plus a `CourtType`
 * member; no dashboard or permission branch has to be duplicated.
 */
import type { Court, CourtType, Profile, Role } from "./types";

export interface CourtLevelMeta {
  /** 1 = highest. Used for appeal direction and directory ordering. */
  rank: number;
  /** Short display label. */
  label: string;
  /** Official description shown in admin/dashboard copy. */
  description: string;
  /** Title of a judge sitting at this level. */
  judicialTitle: string;
  /** Title of a registrar serving this level. */
  registrarTitle: string;
  /** Where an appeal from this level is lodged. */
  appealTargets: CourtType[];
  /** Workflow note surfaced on the court dashboard. */
  workflowNote: string;
}

export const COURT_LEVELS: CourtType[] = [
  "Supreme Court",
  "Court of Appeal",
  "High Court",
  "Circuit Court",
  "District Court",
];

export const COURT_LEVEL_META: Record<CourtType, CourtLevelMeta> = {
  "Supreme Court": {
    rank: 1,
    label: "Supreme Court",
    description:
      "The apex court. Final appeals and matters of constitutional interpretation.",
    judicialTitle: "Supreme Court Justice",
    registrarTitle: "Supreme Court Registrar",
    appealTargets: [],
    workflowNote:
      "Appeals from the Court of Appeal are lodged here. Leave requirements and constitutional references follow the Supreme Court Rules.",
  },
  "Court of Appeal": {
    rank: 2,
    label: "Court of Appeal",
    description:
      "Appellate court for judgments of the High Court and, where provided, the Circuit Court.",
    judicialTitle: "Court of Appeal Justice",
    registrarTitle: "Court of Appeal Registrar",
    appealTargets: ["Supreme Court"],
    workflowNote:
      "Appeals are entered from the lower court's record. The registry confirms the record, then lists the appeal for settlement of the record.",
  },
  "High Court": {
    rank: 3,
    label: "High Court",
    description:
      "Court of general jurisdiction for civil, criminal, matrimonial, probate and land matters.",
    judicialTitle: "High Court Judge",
    registrarTitle: "High Court Registrar",
    appealTargets: ["Court of Appeal"],
    workflowNote:
      "Original filings and appeals from the Circuit and District Courts. Case-management conferences precede trial.",
  },
  "Circuit Court": {
    rank: 4,
    label: "Circuit Court",
    description:
      "Intermediate court hearing civil claims and criminal cases within its jurisdictional limits.",
    judicialTitle: "Circuit Court Judge",
    registrarTitle: "Circuit Court Registrar",
    appealTargets: ["High Court", "Court of Appeal"],
    workflowNote:
      "Original filings within the Circuit Court's monetary and criminal jurisdiction. Appeals lie to the High Court.",
  },
  "District Court": {
    rank: 5,
    label: "District Court",
    description:
      "Magistrate Court for local civil claims, criminal matters and family proceedings.",
    judicialTitle: "District Court Magistrate",
    registrarTitle: "District Court Registrar",
    appealTargets: ["Circuit Court", "High Court"],
    workflowNote:
      "Magistrate Court business: local civil claims, criminal mentions and family matters. Appeals lie to the Circuit Court or High Court as provided by law.",
  },
};

/** Display label for a level, spelling out the Magistrate Court identity. */
export function courtLevelLabel(level: CourtType | undefined): string {
  if (!level) return "Unassigned";
  return COURT_LEVEL_META[level]?.label ?? level;
}

/** Secondary description used in dashboards ("Magistrate Court"). */
export function courtLevelDescription(level: CourtType | undefined): string {
  if (!level) return "No court assigned";
  if (level === "District Court") return "District Court (Magistrate Court)";
  return COURT_LEVEL_META[level]?.description ?? level;
}

/** Level of a court record; undefined when the court is unknown. */
export function levelOfCourt(court: Court | undefined): CourtType | undefined {
  return court?.type;
}

/** Court-specific title for an official role. */
export function courtRoleLabel(
  role: Role | string,
  level: CourtType | undefined,
): string {
  switch (role) {
    case "registrar":
      return level ? COURT_LEVEL_META[level].registrarTitle : "Registrar";
    case "judge":
      return level ? COURT_LEVEL_META[level].judicialTitle : "Judge / Magistrate";
    case "party":
      return "Case party";
    case "lawyer":
      return "Lawyer";
    case "staff":
      return "eJustice Staff";
    case "admin":
      return "Administrator";
    default:
      return role;
  }
}

/** Convenience: the label for a profile, given its court record. */
export function profileRoleLabel(
  user: Pick<Profile, "role">,
  court: Court | undefined,
): string {
  return courtRoleLabel(user.role, levelOfCourt(court));
}

/** All courts a user is affiliated with (primary + additional). */
export function courtsOf(user: Pick<Profile, "courtId" | "courtIds"> | null): string[] {
  if (!user) return [];
  const list = user.courtIds?.filter(Boolean) ?? [];
  if (user.courtId && !list.includes(user.courtId)) return [user.courtId, ...list];
  return list;
}

/** True when the user is affiliated with the given court. */
export function isAffiliatedWith(
  user: Pick<Profile, "courtId" | "courtIds"> | null,
  courtId: string | undefined,
): boolean {
  if (!user || !courtId) return false;
  return courtsOf(user).includes(courtId);
}

/**
 * Courts that can receive an appeal from the given level, ordered from the
 * nearest appellate court outwards.
 */
export function appealTargetsFor(level: CourtType | undefined): CourtType[] {
  if (!level) return [];
  return COURT_LEVEL_META[level]?.appealTargets ?? [];
}

/** True when `target` sits above `source` in the court hierarchy. */
export function isHigherCourt(target: CourtType, source: CourtType): boolean {
  return COURT_LEVEL_META[target].rank < COURT_LEVEL_META[source].rank;
}

/** Sort courts by level then name (highest court first). */
export function sortCourtsByLevel<T extends { type: CourtType; name: string }>(courts: T[]): T[] {
  return [...courts].sort(
    (a, b) =>
      COURT_LEVEL_META[a.type].rank - COURT_LEVEL_META[b.type].rank ||
      a.name.localeCompare(b.name),
  );
}

/** Group courts by level, preserving the hierarchy order. Accepts any
 *  record carrying `type` + `name` so pick-props work too. */
export function groupCourtsByLevel<T extends { type: CourtType; name: string }>(
  courts: T[],
): Array<{ level: CourtType; meta: CourtLevelMeta; courts: T[] }> {
  return COURT_LEVELS.map((level) => ({
    level,
    meta: COURT_LEVEL_META[level],
    courts: sortCourtsByLevel(
      courts.filter((c) => c.type === level),
    ),
  }));
}
