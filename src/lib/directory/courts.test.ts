import { describe, expect, it } from "vitest";
import {
  DIRECTORY_TYPES,
  directorySource,
  directoryTotal,
  listDirectoryRegions,
} from "./courts";
import { REGIONS } from "@/lib/constants";

/**
 * The national court directory is compiled from the official Judicial
 * Service of Ghana publication. These tests guard the dataset's integrity:
 * complete region coverage, valid registry emails, and working filters.
 */
describe("court directory dataset", () => {
  const all = listDirectoryRegions();

  it("covers all 16 regions of Ghana", () => {
    const present = new Set(all.map((r) => r.region));
    for (const region of REGIONS) {
      expect(present, `region missing: ${region}`).toContain(region);
    }
    expect(all.length).toBe(REGIONS.length);
  });

  it("has a positive national court total", () => {
    expect(directoryTotal()).toBeGreaterThan(200);
    expect(directoryTotal(all)).toBe(directoryTotal());
  });

  it("carries provenance (official source + capture date)", () => {
    const src = directorySource();
    expect(src.title).toContain("Judicial Service of Ghana");
    expect(src.url).toContain("judicial.gov.gh");
    expect(src.captured).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("every court record is complete (type, registry, location, official email)", () => {
    for (const r of all) {
      for (const c of r.courts) {
        expect(c.type.length, `${r.region}: type missing`).toBeGreaterThan(3);
        expect(c.registry, `${r.region}/${c.type}: registry missing`).toBeTruthy();
        expect(c.location, `${r.region}/${c.type}: location missing`).toBeTruthy();
        expect(c.email, `${r.region}/${c.type}: email missing`).toMatch(/^[a-z0-9._%+-]+@jsg\.gov\.gh( ; [a-z0-9._%+-]+@jsg\.gov\.gh)*$/);
      }
    }
  });

  it("no duplicate records", () => {
    const keys = all.flatMap((r) =>
      r.courts.map((c) => `${r.region}|${c.type}|${c.division}|${c.registry}|${c.location}|${c.email}`),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("court directory filtering", () => {
  it("filters by region", () => {
    const rows = listDirectoryRegions({ region: "Ashanti" });
    expect(rows.length).toBe(1);
    expect(rows[0].region).toBe("Ashanti");
  });

  it("filters by court type (coarse type includes divisions)", () => {
    const rows = listDirectoryRegions({ region: "Greater Accra", type: "High Court" });
    expect(rows.length).toBe(1);
    for (const c of rows[0].courts) {
      expect(c.type).toContain("High Court");
    }
    // Circuit filter must NOT return High Court rows.
    const circuits = listDirectoryRegions({ region: "Greater Accra", type: "Circuit Court" });
    expect(circuits[0].courts.every((c) => c.type.startsWith("Circuit Court"))).toBe(true);
  });

  it("searches across registry, location, division and email", () => {
    const byEmail = listDirectoryRegions({ q: "landregistrylcc" });
    expect(directoryTotal(byEmail)).toBe(1);

    const byLocation = listDirectoryRegions({ region: "Volta", q: "Ho" });
    expect(byLocation[0]?.region).toBe("Volta");
    expect(directoryTotal(byLocation)).toBeGreaterThan(0);
    for (const r of byLocation) {
      for (const c of r.courts) {
        const hay = `${c.type} ${c.division ?? ""} ${c.registry ?? ""} ${c.location ?? ""} ${c.email}`.toLowerCase();
        expect(hay).toContain("ho");
      }
    }
  });

  it("returns nothing for unmatched filters", () => {
    expect(listDirectoryRegions({ q: "no-such-registry-xyz" })).toEqual([]);
  });

  it("exposes the coarse type list used by the filter UI", () => {
    expect(DIRECTORY_TYPES).toContain("District Court");
    expect(DIRECTORY_TYPES).toContain("Supreme Court");
    expect(DIRECTORY_TYPES.length).toBe(6);
  });
});
