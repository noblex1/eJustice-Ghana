import { describe, expect, it } from "vitest";
import { parseBlocks, parseInline, safeHref } from "@/lib/ai/chat-markdown";

describe("block parsing", () => {
  it("splits paragraphs, headings, lists, quotes and rules", () => {
    const blocks = parseBlocks(
      [
        "## Fee structure",
        "",
        "Every filing fee has two parts.",
        "The statutory fee and our service charge.",
        "",
        "• Statutory court fee",
        "• Service charge",
        "",
        "1. Apply online",
        "2. Pay",
        "",
        "> This is general information.",
        "",
        "---",
      ].join("\n"),
    );

    expect(blocks).toEqual([
      { type: "heading", level: 2, text: "Fee structure" },
      {
        type: "paragraph",
        text: "Every filing fee has two parts.\nThe statutory fee and our service charge.",
      },
      {
        type: "list",
        ordered: false,
        start: 1,
        items: ["Statutory court fee", "Service charge"],
      },
      { type: "list", ordered: true, start: 1, items: ["Apply online", "Pay"] },
      { type: "quote", text: "This is general information." },
      { type: "divider" },
    ]);
  });

  it("keeps numbered-list start numbers and hyphen bullets", () => {
    const blocks = parseBlocks("3. third\n4. fourth\n\n- alpha\n- beta");
    expect(blocks).toEqual([
      { type: "list", ordered: true, start: 3, items: ["third", "fourth"] },
      { type: "list", ordered: false, start: 1, items: ["alpha", "beta"] },
    ]);
  });

  it("returns no blocks for empty text", () => {
    expect(parseBlocks("")).toEqual([]);
  });
});

describe("inline parsing", () => {
  it("renders bold, italic, code and links", () => {
    const nodes = parseInline(
      "A **draft** with *care*, `s 17`, and [GhaLII](https://ghalii.org/act).",
    );
    expect(nodes).toContainEqual({ type: "strong", value: "draft" });
    expect(nodes).toContainEqual({ type: "em", value: "care" });
    expect(nodes).toContainEqual({ type: "code", value: "s 17" });
    expect(nodes).toContainEqual({
      type: "link",
      text: "GhaLII",
      href: "https://ghalii.org/act",
    });
  });

  it("autolinks bare URLs but leaves trailing punctuation as text", () => {
    const nodes = parseInline("Source: https://ghalii.org/akn/gh/act/1963/17.");
    const link = nodes.find((node) => node.type === "link");
    expect(link).toEqual({
      type: "link",
      text: "https://ghalii.org/akn/gh/act/1963/17",
      href: "https://ghalii.org/akn/gh/act/1963/17",
    });
    expect(nodes.at(-1)).toEqual({ type: "text", value: "." });
  });

  it("never links non-http schemes", () => {
    const nodes = parseInline("[click](javascript:alert(1))");
    expect(nodes.some((node) => node.type === "link")).toBe(false);
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
    expect(safeHref("https://ghalii.org")).toBe("https://ghalii.org");
  });

  it("renders unfinished markers literally while streaming", () => {
    expect(parseInline("**A draft in pro")).toEqual([
      { type: "text", value: "**A draft in pro" },
    ]);
  });

  it("does not treat underscores inside a URL as emphasis", () => {
    const nodes = parseInline("https://ghalii.org/akn/gh/act/rent_act_1963");
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe("link");
  });
});
