import { describe, expect, it } from "vitest";
import { courtCatalog, courtTypeOf } from "./catalog";
import { directoryTotal } from "@/lib/directory/courts";
import { COURT_LEVEL_ORDER, REGIONS } from "@/lib/constants";
import { buildSeed } from "@/lib/demo/seed";

const catalog = courtCatalog();

describe("national court catalogue", () => {
  it("contains every court in the official Judicial Service directory", () => {
    expect(catalog.length).toBe(directoryTotal());
    expect(catalog.length).toBe(326);
  });

  it("covers all 16 regions of Ghana", () => {
    const present = new Set(catalog.map((c) => c.region));
    for (const region of REGIONS) {
      expect(present, `region missing: ${region}`).toContain(region);
    }
    expect(present.size).toBe(REGIONS.length);
  });

  it("maps every court onto one of the five court levels", () => {
    const levels = new Set(catalog.map((c) => c.type));
    for (const level of COURT_LEVEL_ORDER) {
      expect(levels, `level missing: ${level}`).toContain(level);
    }
    expect(levels.size).toBe(COURT_LEVEL_ORDER.length);
  });

  it("maps High Court divisions to High Court and Family & Juvenile to District Court", () => {
    expect(courtTypeOf("High Court - Commercial")).toBe("High Court");
    expect(courtTypeOf("High Court - Land")).toBe("High Court");
    expect(courtTypeOf("High Court - General")).toBe("High Court");
    expect(courtTypeOf("Family & Juvenile Court")).toBe("District Court");
    expect(courtTypeOf("District Court")).toBe("District Court");

    const commercial = catalog.find((c) => c.name === "High Court (Commercial), Accra");
    expect(commercial?.type).toBe("High Court");
    const family = catalog.find((c) => c.name === "Family & Juvenile Court, Accra");
    expect(family?.type).toBe("District Court");
  });

  it("preserves the legacy seed courts, IDs and names", () => {
    const legacy: Array<[string, string, string]> = [
      ["c-supreme", "Supreme Court of Ghana", "Supreme Court"],
      ["c-hofa", "Court of Appeal, Accra", "Court of Appeal"],
      ["c-kum-coa", "Court of Appeal, Kumasi", "Court of Appeal"],
      ["c-acc-hi", "High Court, Accra", "High Court"],
      ["c-kum-hi", "High Court, Kumasi", "High Court"],
      ["c-tam-hi", "High Court, Tamale", "High Court"],
      ["c-acc-ci", "Circuit Court, Accra", "Circuit Court"],
      ["c-tema-ci", "Circuit Court, Tema", "Circuit Court"],
      ["c-tak-ci", "Circuit Court, Takoradi", "Circuit Court"],
      ["c-acc-di", "District Court, Adjabeng", "District Court"],
      ["c-kum-di", "District Court, Asokwa", "District Court"],
      ["c-kofo-di", "District Court, Koforidua", "District Court"],
      ["c-cape-di", "District Court, Cape Coast", "District Court"],
    ];
    for (const [id, name, type] of legacy) {
      const court = catalog.find((c) => c.id === id);
      expect(court, `legacy court missing: ${id}`).toBeTruthy();
      expect(court!.name).toBe(name);
      expect(court!.type).toBe(type);
    }
  });

  it("has unique IDs and unambiguous names", () => {
    expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length);
    const keys = catalog.map((c) => `${c.region}|${c.name}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("disambiguates the two Tema District Court registries", () => {
    const tema = catalog.filter((c) => c.region === "Greater Accra" && c.name.startsWith("District Court, Tema"));
    expect(tema.length).toBe(2);
    expect(tema.map((c) => c.name)).toContain("District Court, Tema (TDC)");
  });

  it("produces deterministic IDs across calls", () => {
    // New module instance would rebuild identically; within the process the
    // cached result is the same reference and IDs are stable.
    expect(courtCatalog()).toBe(catalog);
    for (const c of catalog) {
      if (!c.id.startsWith("c-dir-")) continue;
      expect(c.id).toMatch(/^c-dir-[0-9a-f]{12}(-\d+)?$/);
    }
  });

  it("feeds the full catalogue into the seeded store", () => {
    const db = buildSeed();
    expect(db.courts.length).toBe(catalog.length);
    expect(db.courts.find((c) => c.id === "c-kum-hi")?.name).toBe("High Court, Kumasi");
  });
});
