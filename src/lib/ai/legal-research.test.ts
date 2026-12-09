import { describe, it, expect } from "vitest";
import {
  buildResearchContext,
  citationLine,
  dedupeAndCap,
  needsLegalResearch,
  sourceChips,
  toLegalSource,
  type LegalSource,
} from "@/lib/ai/legal-research";
import type { RetrievedPortion } from "@/lib/ai/kb-types";

const portion = (over: Partial<RetrievedPortion> = {}): RetrievedPortion => ({
  content: {
    text: "17. A landlord shall not… determine the tenancy except by notice.",
    ...over.content,
  },
  metadata: {
    title: "Rent Act, 1963",
    frbr_doctype: "act",
    frbr_place: "gh",
    public_url: "https://ghalii.org/akn/gh/act/1963/17",
    portion_title: "Section 17 — Determination of tenancies",
    portion_public_url: "https://ghalii.org/akn/gh/act/1963/17#sec_17",
    ...over.metadata,
  },
});

describe("mapping retrieved portions to citable sources", () => {
  it("maps a legislation portion with its section and public URL", () => {
    const source = toLegalSource(portion(), "legislation");
    expect(source).not.toBeNull();
    expect(source!.title).toBe("Rent Act, 1963");
    expect(source!.url).toContain("#sec_17");
    expect(source!.citation).toBe(
      "Rent Act, 1963 — Section 17 — Determination of tenancies",
    );
    expect(source!.kind).toBe("legislation");
  });

  it("maps a judgment with its court and neutral citation", () => {
    const item = portion({
      metadata: {
        title: "Mensah v Addo Transport Ltd",
        frbr_doctype: "judgment",
        court: { name: "Supreme Court", code: "ghasc" },
        neutral_citation: "[2026] GHASC 85",
        public_url: "https://ghalii.org/akn/gh/judgment/ghasc/2026/85",
      },
    });
    const source = toLegalSource(item, "judgment");
    expect(source!.citation).toBe("Mensah v Addo Transport Ltd — [2026] GHASC 85");
    expect(source!.kind).toBe("judgment");
  });

  it("rejects portions without a citable public URL", () => {
    const item = portion({
      metadata: { title: "X", public_url: "", portion_public_url: "" },
    });
    expect(toLegalSource(item, "legislation")).toBeNull();
  });

  it("falls back to the document URL when no portion URL exists", () => {
    const item = portion({ metadata: { portion_public_url: undefined } });
    expect(toLegalSource(item, "legislation")!.url).toContain("/akn/gh/act/1963/17");
  });
});

describe("citation lines", () => {
  it("uses court and date when no neutral citation exists", () => {
    const line = citationLine(
      portion({
        metadata: {
          title: "Tetteh v Adams",
          frbr_doctype: "judgment",
          court: { name: "High Court", code: "ghahc" },
          expression_date: "2026-10-21",
        },
      }),
    );
    expect(line).toBe("Tetteh v Adams — High Court, 2026-10-21");
  });
});

describe("when to spend Knowledge-Base quota", () => {
  it("skips greetings, short turns and pure service questions", () => {
    expect(needsLegalResearch("Hello")).toBe(false);
    expect(needsLegalResearch("What does it cost to file a case?")).toBe(false);
    expect(needsLegalResearch("How do I file a case online?")).toBe(false);
    expect(needsLegalResearch("Track my application")).toBe(false);
  });

  it("researches questions about the law, drafting and procedure", () => {
    expect(needsLegalResearch("What does the Rent Act say about notice to quit?")).toBe(
      true,
    );
    expect(needsLegalResearch("Draft a tenancy demand letter for rent arrears")).toBe(
      true,
    );
    expect(needsLegalResearch("How long do I have to sue for a debt in Ghana?")).toBe(
      true,
    );
    expect(needsLegalResearch("Can my landlord evict me without a court order?")).toBe(
      true,
    );
    expect(
      needsLegalResearch(
        "What did the Supreme Court hold about specific performance in Ghana?",
      ),
    ).toBe(true);
  });

  it("still researches when a service question touches the law", () => {
    expect(
      needsLegalResearch("What are the court fees for divorce under Ghana law?"),
    ).toBe(true);
  });
});

describe("prompt context and UI chips", () => {
  const sources: LegalSource[] = [
    {
      kind: "legislation",
      title: "Rent Act, 1963",
      url: "https://ghalii.org/akn/gh/act/1963/17#sec_17",
      citation: "Rent Act, 1963 — Section 17",
      excerpt: "A landlord shall not determine the tenancy except by notice.",
    },
  ];

  it("formats context with citation rules and never invents citations", () => {
    const context = buildResearchContext(sources);
    expect(context).toContain("LEGAL RESEARCH CONTEXT");
    expect(context).toContain("Rent Act, 1963 — Section 17");
    expect(context).toContain("https://ghalii.org/akn/gh/act/1963/17#sec_17");
    expect(context).toContain("never invent citations");
    expect(context).toContain("Sources:");
  });

  it("renders no context when nothing was retrieved", () => {
    expect(buildResearchContext([])).toBe("");
  });

  it("trims long citations for the widget chips", () => {
    const long: LegalSource = {
      ...sources[0]!,
      citation:
        "An Extremely Long Judgment Title Between Many Parties as Delivered by the Supreme Court of Ghana on a Certain Day",
    };
    const chips = sourceChips([long]);
    expect(chips[0]!.label.length).toBeLessThanOrEqual(64);
    expect(chips[0]!.label.endsWith("…")).toBe(true);
    expect(chips[0]!.url).toBe(long.url);
  });

  it("deduplicates by URL anchor and title, and caps the list", () => {
    const a = { ...sources[0]! };
    const samePortion = { ...sources[0]!, excerpt: "different excerpt" };
    const other = {
      ...sources[0]!,
      title: "Limitation Act, 1972",
      url: "https://ghalii.org/x",
      citation: "Limitation Act, 1972 — s 6",
    };
    const out = dedupeAndCap([a, samePortion, other], 2);
    expect(out).toHaveLength(2);
  });
});
