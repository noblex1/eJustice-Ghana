import { describe, expect, it } from "vitest";
import {
  courtCodeRegions,
  courtCodeTypes,
  courtCodesMeta,
  courtCodesSource,
  courtCodesTotal,
  duplicateCourtCodes,
  findCourtsByCode,
  listCourtCodeRegions,
} from "./court-codes";

describe("court codes dataset", () => {
  it("covers the six published regions with 170 court codes", () => {
    expect(courtCodeRegions()).toEqual([
      "Central",
      "Western",
      "Western North",
      "Brong Ahafo",
      "Greater Accra",
      "Ashanti",
    ]);
    expect(courtCodesTotal()).toBe(170);
    expect(courtCodesMeta().courtsTotal).toBe(170);
  });

  it("carries provenance to the Judicial Service website", () => {
    const src = courtCodesSource();
    expect(src.publisher).toContain("Judicial Service of Ghana");
    expect(src.url).toContain("judicial.gov.gh");
    expect(src.captured).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("every entry has a four-digit code, name, region and known court type", () => {
    const types = new Set(courtCodeTypes());
    for (const r of listCourtCodeRegions()) {
      for (const c of r.courts) {
        expect(c.code, `${c.name}: code`).toMatch(/^\d{4}$/);
        expect(c.name.length, `${r.region}: name`).toBeGreaterThan(5);
        expect(c.region).toBe(r.region);
        expect(types.has(c.type), `${c.name}: ${c.type}`).toBe(true);
      }
    }
  });

  it("normalises published abbreviations while keeping the original wording", () => {
    const all = listCourtCodeRegions().flatMap((r) => r.courts);
    const bibiani = all.find((c) => c.code === "7300")!;
    expect(bibiani.name).toBe("District Court, Bibiani");
    expect(bibiani.publishedName).toBe("D/C Bibiani");
    expect(all.find((c) => c.code === "7264")?.name).toBe("Circuit Court, Axim");

    const sunyani = all.find((c) => c.code === "7110")!;
    expect(sunyani.name).toBe("High Court, Sunyani");
    expect(sunyani.type).toBe("High Court");

    const commercial = all.find((c) => c.code === "7122")!;
    expect(commercial.name).toBe("Commercial Court, Sunyani");
    expect(commercial.type).toBe("High Court");
    expect(commercial.division).toBe("Commercial");

    const land = all.find((c) => c.code === "7010")!;
    expect(land.name).toBe("High Court (Land), Tema");
    expect(land.division).toBe("Land");
  });

  it("flags the repeated codes and duplicate names in the source table", () => {
    expect(duplicateCourtCodes()).toEqual(["7019", "7024", "7027", "7028"]);
    const byCode = findCourtsByCode("7027");
    expect(byCode.map((c) => c.name)).toEqual(
      expect.arrayContaining(["Circuit Court, Ashiaman", "Circuit Court, Ada", "District Court, Teshie Nungua"]),
    );
    expect(courtCodesMeta().duplicateNames).toContain("Western: District Court, Ekma");
  });
});

describe("court code filtering", () => {
  it("filters by region", () => {
    const rows = listCourtCodeRegions({ region: "Ashanti" });
    expect(rows).toHaveLength(1);
    expect(rows[0].courts).toHaveLength(55);
  });

  it("filters by court type", () => {
    const rows = listCourtCodeRegions({ type: "High Court" });
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      for (const c of r.courts) expect(c.type).toBe("High Court");
    }
  });

  it("searches by code, name and published name", () => {
    expect(courtCodesTotal(listCourtCodeRegions({ q: "7140" }))).toBe(1);
    expect(listCourtCodeRegions({ q: "Cape Coast" })[0]?.region).toBe("Central");
    expect(courtCodesTotal(listCourtCodeRegions({ q: "D/C Bibiani" }))).toBe(1);
    expect(listCourtCodeRegions({ q: "no-such-court-xyz" })).toEqual([]);
  });

  it("exposes types in seniority order", () => {
    expect(courtCodeTypes()).toEqual([
      "High Court",
      "Circuit Court",
      "District Court",
    ]);
  });
});
