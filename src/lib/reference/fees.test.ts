import { describe, expect, it } from "vitest";
import {
  feeSchedules,
  feesMeta,
  feesSource,
  formatCedis,
  getFeeSchedule,
  searchFees,
  writFeeFor,
  writFeeTables,
} from "./fees";

describe("C.I. 86 fee schedule dataset", () => {
  it("carries instrument details and effective date", () => {
    const src = feesSource();
    expect(src.instrument).toBe("C.I. 86");
    expect(src.inForce).toBe("2015-02-26");
    expect(src.made).toBe("2014-12-04");
    expect(src.replaces).toContain("C.I. 55");
    expect(feesMeta().disclaimer.length).toBeGreaterThan(40);
    expect(feesMeta().disclaimer.toLowerCase()).not.toContain("legal advice");
  });

  it("contains all six published schedules", () => {
    expect(feeSchedules().map((s) => s.id)).toEqual([
      "district",
      "circuit-high",
      "commercial",
      "court-of-appeal",
      "supreme",
      "witness-allowance",
    ]);
    expect(feeSchedules().every((s) => s.parts.length > 0)).toBe(true);
  });

  it("every fee item has a fixed fee or a published rate wording", () => {
    for (const schedule of feeSchedules()) {
      for (const part of schedule.parts) {
        expect(part.items.length).toBeGreaterThan(0);
        for (const item of part.items) {
          expect(item.description.length, `${schedule.id} ${item.no}`).toBeGreaterThan(3);
          const hasFee = typeof item.fee === "number" && item.fee >= 0;
          const hasText = typeof item.feeText === "string" && item.feeText.length > 0;
          expect(hasFee || hasText, `${schedule.id} ${item.no}: missing fee`).toBe(true);
        }
      }
    }
  });

  it("marks the published quirks instead of silently correcting them", () => {
    const commercial = getFeeSchedule("commercial")!;
    const a = commercial.parts[0].items.find((i) => i.no === "1(a)")!;
    expect(a.fee).toBe(300);
    expect(a.quirk).toBe(true);
    expect(a.note).toContain("overlap");

    const district = getFeeSchedule("district")!;
    const c = district.parts[1].items.find((i) => i.no === "5(c)")!;
    expect(c.fee).toBe(100);
    expect(c.quirk).toBe(true);
  });

  it("searches across schedules and can be scoped to one schedule", () => {
    const writ = searchFees("writ of summons");
    expect(writ.some((h) => h.scheduleId === "district")).toBe(true);
    expect(writ.some((h) => h.scheduleId === "circuit-high")).toBe(true);

    const extension = searchFees("extension of time");
    expect(extension.some((h) => h.scheduleId === "court-of-appeal")).toBe(true);
    expect(extension.some((h) => h.scheduleId === "supreme")).toBe(true);

    const scoped = searchFees("affidavit", "supreme");
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped.every((h) => h.scheduleId === "supreme")).toBe(true);
    expect(searchFees("no-such-fee-xyz")).toEqual([]);
  });
});

describe("writ of summons fee calculator", () => {
  it("District Court bands cover claims up to GH¢20,000.00", () => {
    expect(writFeeFor("district", 0)?.fee).toBe(10);
    expect(writFeeFor("district", 500)?.fee).toBe(10);
    expect(writFeeFor("district", 500.01)?.fee).toBe(30);
    expect(writFeeFor("district", 2500)?.fee).toBe(30);
    expect(writFeeFor("district", 2501)?.fee).toBe(50);
    expect(writFeeFor("district", 5000)?.fee).toBe(50);
    expect(writFeeFor("district", 5000.01)?.fee).toBe(100);
    expect(writFeeFor("district", 20000)?.fee).toBe(100);
    expect(writFeeFor("district", 20000.01)).toBeNull();
  });

  it("Circuit / High Court bands start above GH¢5,000.00 and are open-ended at the top", () => {
    expect(writFeeFor("circuit-high", 5000)).toBeNull();
    expect(writFeeFor("circuit-high", 5000.01)?.fee).toBe(50);
    expect(writFeeFor("circuit-high", 7000)?.fee).toBe(50);
    expect(writFeeFor("circuit-high", 7000.01)?.fee).toBe(100);
    expect(writFeeFor("circuit-high", 9000)?.fee).toBe(100);
    expect(writFeeFor("circuit-high", 9000.01)?.fee).toBe(200);
    expect(writFeeFor("circuit-high", 10000)?.fee).toBe(200);
    expect(writFeeFor("circuit-high", 10000.01)?.fee).toBe(300);
    expect(writFeeFor("circuit-high", 50000)?.fee).toBe(300);
    expect(writFeeFor("circuit-high", 50000.01)?.fee).toBe(500);
    expect(writFeeFor("circuit-high", 100000)?.fee).toBe(500);
    expect(writFeeFor("circuit-high", 100000.01)?.fee).toBe(1000);
    expect(writFeeFor("circuit-high", 100000000)?.fee).toBe(12000);
    expect(writFeeFor("circuit-high", 100000000.01)?.fee).toBe(20000);
    expect(writFeeFor("circuit-high", 1_000_000_000)?.fee).toBe(20000);
  });

  it("Commercial Division follows the printed bands and reports the overlap", () => {
    expect(writFeeFor("commercial", 20000)?.fee).toBe(300);
    expect(writFeeFor("commercial", 20000)?.ambiguous).toBe(true);
    expect(writFeeFor("commercial", 15000)?.fee).toBe(300);
    expect(writFeeFor("commercial", 15000)?.ambiguous).toBe(true);
    expect(writFeeFor("commercial", 15000)?.alternatives[0]?.fee).toBe(500);
    expect(writFeeFor("commercial", 20000.01)?.fee).toBe(500);
    expect(writFeeFor("commercial", 20000.01)?.ambiguous).toBe(false);
    expect(writFeeFor("commercial", 50000)?.fee).toBe(500);
    expect(writFeeFor("commercial", 50000.01)?.fee).toBe(1000);
    expect(writFeeFor("commercial", 100000000)?.fee).toBe(10000);
    expect(writFeeFor("commercial", 100000000.01)?.fee).toBe(15000);
    expect(writFeeFor("commercial", 1_000_000_000)?.fee).toBe(30000);
    expect(writFeeFor("commercial", 1_000_000_000.01)?.fee).toBe(50000);
  });

  it("rejects invalid claim values", () => {
    expect(writFeeFor("district", -1)).toBeNull();
    expect(writFeeFor("district", Number.NaN)).toBeNull();
    expect(writFeeFor("district", Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("exposes the three calculator tables and formats cedis", () => {
    const tables = writFeeTables();
    expect(tables.map((t) => t.id)).toEqual([
      "district",
      "circuit-high",
      "commercial",
    ]);
    expect(formatCedis(12000)).toBe("GH¢12,000.00");
    expect(formatCedis(50)).toBe("GH¢50.00");
  });
});
