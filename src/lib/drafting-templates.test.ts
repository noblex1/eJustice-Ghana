import { describe, expect, it } from "vitest";
import {
  DRAFT_TEMPLATES,
  draftValuesCompleteTemplate,
  getDraftTemplate,
  renderDraftText,
} from "./drafting-templates";

describe("drafting templates", () => {
  it("every template has unique ids and complete-field metadata", () => {
    const ids = DRAFT_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of DRAFT_TEMPLATES) {
      expect(t.fields.length).toBeGreaterThan(0);
      const fieldIds = t.fields.map((f) => f.id);
      expect(new Set(fieldIds).size).toBe(fieldIds.length);
      for (const f of t.fields) {
        expect(f.label.length).toBeGreaterThan(0);
      }
    }
  });

  it("resolves templates by id and handles unknown ids", () => {
    expect(getDraftTemplate("letter-of-demand")).toBeDefined();
    expect(getDraftTemplate("nope")).toBeUndefined();
  });
});

describe("renderDraftText", () => {
  it("renders the letter of demand with values and the disclaimer", () => {
    const text = renderDraftText("letter-of-demand", {
      date: "1 November 2026",
      debtorName: "Kofi Boateng (demo)",
      debtorAddress: "1 Test Lane, Accra",
      senderName: "Brightline Supplies Ltd (demo)",
      senderAddress: "44 Spintex Road, Accra",
      amount: "18,500.00",
      details: "Invoice INV-2026-041 remains unpaid.",
      deadline: "14 days from the date of this letter",
    });
    expect(text).toContain("LETTER OF DEMAND");
    expect(text).toContain("GH₵ 18,500.00");
    expect(text).toContain("Kofi Boateng (demo)");
    expect(text).toContain("NOT AN OFFICIAL COURT FORM");
    expect(text).not.toContain("[TO COMPLETE");
  });

  it("marks missing required values instead of silently omitting them", () => {
    const text = renderDraftText("claim-statement", {
      claimantName: "Efua Darko (demo)",
    });
    expect(text).toContain("[TO COMPLETE: Defendant name]");
    expect(text).toContain("[TO COMPLETE: Amount claimed]");
    expect(text).toContain("Efua Darko (demo)");
  });

  it("returns null for unknown template ids", () => {
    expect(renderDraftText("nope", {})).toBeNull();
  });
});

describe("draftValuesCompleteTemplate", () => {
  it("reports missing required fields", () => {
    const res = draftValuesCompleteTemplate("affidavit", {
      deponentName: "Kwame Asare (demo)",
      courtName: "High Court, Kumasi (demo)",
    });
    expect(res.ok).toBe(false);
    expect(res.missing).toContain("Deponent address");
    expect(res.missing).toContain("Related matter");
    expect(res.missing).toContain("Facts I can prove (numbered)");
  });

  it("passes when every required field is filled", () => {
    const t = getDraftTemplate("claim-statement")!;
    const values: Record<string, string> = {};
    for (const f of t.fields) values[f.id] = "Filled value (demo)";
    const res = draftValuesCompleteTemplate("claim-statement", values);
    expect(res.ok).toBe(true);
    expect(res.missing).toEqual([]);
  });

  it("rejects unknown template ids", () => {
    expect(draftValuesCompleteTemplate("nope", {}).ok).toBe(false);
  });
});
