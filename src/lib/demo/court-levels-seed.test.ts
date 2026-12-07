import { describe, it, expect } from "vitest";
import { buildSeed } from "@/lib/demo/seed";
import { COURT_LEVELS } from "@/lib/court-levels";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";
import { hash } from "@/lib/demo/seed";

/**
 * The demo environment must exercise all five court levels: one court,
 * one registrar and one judicial officer per level, at least one case
 * per level, and an appeal chain that climbs the hierarchy.
 */
describe("demo data covers the five court levels", () => {
  const db = buildSeed();

  it("has at least one court at every level", () => {
    for (const level of COURT_LEVELS) {
      const courts = db.courts.filter((c) => c.type === level);
      expect(courts.length, `${level} courts`).toBeGreaterThan(0);
    }
  });

  it("keeps individual courts distinct inside a level", () => {
    const district = db.courts.filter((c) => c.type === "District Court");
    expect(new Set(district.map((c) => c.id)).size).toBe(district.length);
    expect(district.length).toBeGreaterThan(1);
  });

  it("staffs every level with a registrar and a judicial officer", () => {
    for (const level of COURT_LEVELS) {
      const courtIds = db.courts.filter((c) => c.type === level).map((c) => c.id);
      const registrars = db.profiles.filter(
        (p) => p.role === "registrar" && p.status === "active" && courtIds.includes(p.courtId ?? ""),
      );
      const judicial = db.profiles.filter(
        (p) => p.role === "judge" && p.status === "active" && courtIds.includes(p.courtId ?? ""),
      );
      expect(registrars.length, `${level} registrars`).toBeGreaterThan(0);
      expect(judicial.length, `${level} judicial officers`).toBeGreaterThan(0);
    }
  });

  it("carries at least one case at every level", () => {
    for (const level of COURT_LEVELS) {
      const courtIds = db.courts.filter((c) => c.type === level).map((c) => c.id);
      const cases = db.cases.filter((k) => courtIds.includes(k.courtId));
      expect(cases.length, `${level} cases`).toBeGreaterThan(0);
    }
  });

  it("builds an appeal chain that climbs the hierarchy", () => {
    const byRef = (ref: string) => db.cases.find((c) => c.reference === ref);
    const high = byRef("EJ-2026-000003")!;
    const appeal = byRef("EJ-2026-000004")!;
    const further = byRef("EJ-2026-000005")!;
    expect(appeal.appealOfCaseId).toBe(high.id);
    expect(further.appealOfCaseId).toBe(appeal.id);
    const level = (id: string) => db.courts.find((c) => c.id === id)!.type;
    expect(level(high.courtId)).toBe("High Court");
    expect(level(appeal.courtId)).toBe("Court of Appeal");
    expect(level(further.courtId)).toBe("Supreme Court");
  });

  it("keeps every hearing at its case's court", () => {
    for (const hearing of db.hearings) {
      const kase = db.cases.find((c) => c.id === hearing.caseId);
      expect(kase, `hearing ${hearing.id} has a case`).toBeTruthy();
      expect(hearing.courtId).toBe(kase!.courtId);
    }
  });

  it("signs every demo account in with the shared demo password", () => {
    const seeded = new Map(db.profiles.map((p) => [p.email.toLowerCase(), p]));
    for (const account of DEMO_ACCOUNTS) {
      const record = seeded.get(account.email.toLowerCase());
      expect(record, `${account.email} exists in the seed`).toBeTruthy();
      expect(record!.passwordHash).toBe(hash(DEMO_PASSWORD));
    }
  });
});
