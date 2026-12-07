import { describe, it, expect } from "vitest";
import {
  COURT_LEVEL_META,
  COURT_LEVELS,
  appealTargetsFor,
  courtLevelDescription,
  courtLevelLabel,
  courtRoleLabel,
  groupCourtsByLevel,
  isHigherCourt,
  isAffiliatedWith,
  courtsOf,
  sortCourtsByLevel,
} from "@/lib/court-levels";
import type { Court, CourtType } from "@/lib/types";

const court = (id: string, type: CourtType, name = id): Court => ({
  id,
  name,
  type,
  region: "Greater Accra",
  district: "Accra",
  createdAt: "2026-01-01T00:00:00Z",
});

describe("court levels (five-level structure)", () => {
  it("supports exactly the five levels of Ghana's judiciary, highest first", () => {
    expect(COURT_LEVELS).toEqual([
      "Supreme Court",
      "Court of Appeal",
      "High Court",
      "Circuit Court",
      "District Court",
    ]);
  });

  it("ranks levels so appeals can only go up", () => {
    expect(isHigherCourt("Supreme Court", "High Court")).toBe(true);
    expect(isHigherCourt("High Court", "Supreme Court")).toBe(false);
    expect(isHigherCourt("Circuit Court", "Circuit Court")).toBe(false);
  });

  it("gives every level a judicial and registrar title", () => {
    for (const level of COURT_LEVELS) {
      expect(COURT_LEVEL_META[level].judicialTitle.length).toBeGreaterThan(0);
      expect(COURT_LEVEL_META[level].registrarTitle.length).toBeGreaterThan(0);
    }
  });

  it("reserves Magistrate for the District Court only", () => {
    expect(COURT_LEVEL_META["District Court"].judicialTitle).toBe("District Court Magistrate");
    expect(COURT_LEVEL_META["Supreme Court"].judicialTitle).toBe("Supreme Court Justice");
    expect(COURT_LEVEL_META["Court of Appeal"].judicialTitle).toBe("Court of Appeal Justice");
    expect(COURT_LEVEL_META["High Court"].judicialTitle).toBe("High Court Judge");
    expect(COURT_LEVEL_META["Circuit Court"].judicialTitle).toBe("Circuit Court Judge");
  });

  it("describes the District Court as a Magistrate Court without a separate level", () => {
    expect(courtLevelDescription("District Court")).toContain("Magistrate Court");
    expect(COURT_LEVELS).not.toContain("Magistrate Court" as CourtType);
  });

  it("targets appeals upward and stops at the apex", () => {
    expect(appealTargetsFor("High Court")).toEqual(["Court of Appeal"]);
    expect(appealTargetsFor("Supreme Court")).toEqual([]);
    expect(isHigherCourt(appealTargetsFor("District Court")[0], "District Court")).toBe(true);
    expect(appealTargetsFor(undefined)).toEqual([]);
  });
});

describe("court-specific role labels", () => {
  it("derives the official's title from the court level", () => {
    expect(courtRoleLabel("registrar", "Supreme Court")).toBe("Supreme Court Registrar");
    expect(courtRoleLabel("registrar", "District Court")).toBe("District Court Registrar");
    expect(courtRoleLabel("judge", "Court of Appeal")).toBe("Court of Appeal Justice");
    expect(courtRoleLabel("judge", "District Court")).toBe("District Court Magistrate");
  });

  it("falls back to generic labels outside the court structure", () => {
    expect(courtRoleLabel("registrar", undefined)).toBe("Registrar");
    expect(courtRoleLabel("judge", undefined)).toBe("Judge / Magistrate");
    expect(courtRoleLabel("admin", "High Court")).toBe("Administrator");
    expect(courtLevelLabel(undefined)).toBe("Unassigned");
  });
});

describe("multi-court affiliations", () => {
  it("treats the primary court plus affiliations as one set", () => {
    expect(courtsOf({ courtId: "c-1", courtIds: ["c-2"] })).toEqual(["c-1", "c-2"]);
    expect(courtsOf({ courtId: "c-1" })).toEqual(["c-1"]);
    expect(courtsOf({ courtIds: ["c-2"] })).toEqual(["c-2"]);
    expect(courtsOf(null)).toEqual([]);
  });

  it("de-duplicates when the primary is repeated in the list", () => {
    expect(courtsOf({ courtId: "c-1", courtIds: ["c-1", "c-2"] })).toEqual(["c-1", "c-2"]);
  });

  it("answers affiliation questions for permission checks", () => {
    expect(isAffiliatedWith({ courtId: "c-1", courtIds: ["c-2"] }, "c-2")).toBe(true);
    expect(isAffiliatedWith({ courtId: "c-1", courtIds: ["c-2"] }, "c-3")).toBe(false);
    expect(isAffiliatedWith({ courtId: "c-1" }, undefined)).toBe(false);
    expect(isAffiliatedWith(null, "c-1")).toBe(false);
  });
});

describe("grouping and ordering", () => {
  it("groups individual courts under their level without merging them", () => {
    const groups = groupCourtsByLevel([
      court("c-di-1", "District Court", "District Court, Adjabeng"),
      court("c-hi-1", "High Court", "High Court, Accra"),
      court("c-di-2", "District Court", "District Court, Asokwa"),
    ]);
    expect(groups.map((g) => g.level)).toEqual(COURT_LEVELS);
    const district = groups.find((g) => g.level === "District Court")!;
    expect(district.courts.map((c) => c.name)).toEqual([
      "District Court, Adjabeng",
      "District Court, Asokwa",
    ]);
  });

  it("sorts highest court first, then by name", () => {
    const ordered = sortCourtsByLevel([
      court("c-hi", "High Court", "High Court, Accra"),
      court("c-di", "District Court", "District Court, Adjabeng"),
      court("c-sup", "Supreme Court", "Supreme Court of Ghana"),
    ]);
    expect(ordered.map((c) => c.type)).toEqual([
      "Supreme Court",
      "High Court",
      "District Court",
    ]);
  });
});
