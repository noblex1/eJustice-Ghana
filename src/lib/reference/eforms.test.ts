import { describe, expect, it } from "vitest";
import {
  eformCategories,
  eformCategoryLabel,
  eformTopics,
  eformsSource,
  eformsTotal,
  listEforms,
} from "./eforms";

describe("Judicial Service e-forms dataset", () => {
  it("contains all 37 official forms in two categories", () => {
    expect(eformsTotal()).toBe(37);
    expect(eformCategories().map((c) => c.id)).toEqual([
      "domestic-violence",
      "high-court",
    ]);
    expect(listEforms({ category: "domestic-violence" })).toHaveLength(7);
    expect(listEforms({ category: "high-court" })).toHaveLength(30);
  });

  it("links directly to Judicial Service PDFs with no query strings", () => {
    const src = eformsSource();
    expect(src.url).toContain("judicial.gov.gh");
    expect(src.captured).toMatch(/\d{4}-\d{2}-\d{2}/);
    for (const form of listEforms()) {
      expect(form.url.startsWith(src.downloadBase)).toBe(true);
      expect(form.url.endsWith(".pdf")).toBe(true);
      expect(form.url).not.toContain("?");
      expect(form.url).not.toContain(" ");
      expect(form.title.length).toBeGreaterThan(3);
    }
  });

  it("tags every form with a topic and labelling category", () => {
    for (const form of listEforms()) {
      expect(form.topic.length).toBeGreaterThan(3);
      expect(form.court.length).toBeGreaterThan(3);
      expect(eformCategoryLabel(form.category)).not.toBe(form.category);
    }
    expect(eformTopics("domestic-violence")).toEqual([
      "Domestic violence — L.I. 2237",
    ]);
    expect(eformTopics("high-court")).toContain("Adoption");
    expect(eformTopics("high-court")).toContain("Probate & administration");
  });

  it("searches across title, topic and filename", () => {
    expect(listEforms({ q: "garnishee" })).toHaveLength(1);
    expect(listEforms({ q: "protection order" }).length).toBeGreaterThanOrEqual(5);
    expect(listEforms({ q: "adoption" })).toHaveLength(6);
    expect(listEforms({ q: "no-such-form-xyz" })).toEqual([]);
    // Category filter combines with search.
    expect(listEforms({ category: "high-court", q: "adoption" })).toHaveLength(6);
    expect(listEforms({ category: "domestic-violence", q: "adoption" })).toEqual([]);
  });

  it("keeps the published title spelling from the Judicial Service page", () => {
    const titles = listEforms().map((f) => f.title);
    expect(titles).toContain("WRIT OF SUMMONS FOR HIGH COURT");
    expect(titles).toContain("CRIMINAL PROCEDURE CODE(SECTION 326)");
    expect(titles).toContain("APPLICATION FOR PROTECTION ORDER");
  });
});
