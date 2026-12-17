import { describe, expect, it } from "vitest";
import {
  causeListDays,
  causeListEntries,
  causeListPeriodLabel,
  causeListSource,
  causeListTotal,
  flattenCauseListDays,
  isCauseListDayPast,
  searchCauseListDays,
  todayInAccra,
  upcomingCauseListDays,
  upcomingCauseListSittings,
} from "./cause-list";

describe("Koforidua High Court cause list dataset", () => {
  it("carries the published court, week and source details", () => {
    const source = causeListSource();
    expect(source.court).toBe("High Court Three (3), Koforidua");
    expect(source.stamp).toBe("REGISTRAR HIGH COURT KOFORIDUA");
    expect(source.periodStart).toBe("2026-12-14");
    expect(source.periodEnd).toBe("2026-12-18");
    expect(source.signedBy).toContain("ANTHONY ATACHIE");
    expect(causeListPeriodLabel()).toBe("14 December 2026 – 18 December 2026");
    expect(source.quirks.length).toBeGreaterThan(3);
  });

  it("contains all five sitting days and 60 listed entries", () => {
    const days = causeListDays();
    expect(days.map((d) => d.date)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
    ]);
    expect(days.map((d) => causeListEntries(d).length)).toEqual([
      19, 15, 11, 13, 2,
    ]);
    expect(causeListTotal()).toBe(60);
  });

  it("preserves the printed spelling and numbering quirks", () => {
    const all = flattenCauseListDays(causeListDays());
    expect(all.some((e) => e.stage === "MOTON EX-PARTE FOR SUBSTITUTED SERVICE")).toBe(true);
    expect(all.some((e) => e.stage === "COMMENCEMENT OF TRAIL")).toBe(true);
    expect(all.some((e) => e.plaintiff === "THE REGISTERED TRUSTEES OF THE PRESBYTARIAN CHURCH OF GHANA")).toBe(true);
    expect(all.some((e) => e.defendant === "IBRAHIM ALIU &")).toBe(true);

    const thursday = all.filter((e) => e.date === "2026-12-17");
    expect(thursday.some((e) => e.no === "9")).toBe(false);
    expect(thursday.some((e) => e.no === "10" && e.suitNo === "C1/120/2013")).toBe(true);
    expect(thursday.at(-1)?.no).toBe("");
    expect(thursday.at(-1)?.suitNo).toBe("E1/40/2025");

    const friday = all.filter((e) => e.date === "2026-12-18");
    expect(friday.map((e) => e.no)).toEqual(["4", "5"]);
    expect(friday[0]?.judge).toContain("Senyo Amedahe");
  });

  it("filters to today and upcoming days in Africa/Accra", () => {
    expect(upcomingCauseListDays("2026-12-14")).toHaveLength(5);
    expect(upcomingCauseListDays("2026-12-17").map((d) => d.date)).toEqual([
      "2026-12-17",
      "2026-12-18",
    ]);
    expect(upcomingCauseListDays("2026-12-19")).toHaveLength(0);
    expect(upcomingCauseListSittings("2026-12-17")).toHaveLength(15);
    expect(upcomingCauseListSittings("2026-12-17", 3)).toHaveLength(3);
    expect(isCauseListDayPast(causeListDays()[0]!, "2026-12-17")).toBe(true);
  });

  it("resolves the Ghana calendar date regardless of server timezone", () => {
    expect(todayInAccra(new Date("2026-12-17T23:30:00Z"))).toBe("2026-12-17");
    expect(todayInAccra(new Date("2026-12-18T00:15:00Z"))).toBe("2026-12-18");
  });

  it("searches by suit number, party, stage and judge", () => {
    const bySuit = searchCauseListDays("C1/106/2021");
    expect(bySuit).toHaveLength(1);
    expect(bySuit[0]?.date).toBe("2026-12-18");

    const byParty = searchCauseListDays("mayfred owusu");
    expect(flattenCauseListDays(byParty).length).toBeGreaterThanOrEqual(5);

    const byStage = searchCauseListDays("empanelment of jury");
    expect(flattenCauseListDays(byStage)).toHaveLength(3);

    expect(searchCauseListDays("nonexistent-case-xyz")).toHaveLength(0);
  });
});
