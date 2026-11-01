import { describe, expect, it } from "vitest";
import {
  dedupeByUrl,
  isGhanaSource,
  isLawRelated,
  prioritizeLawNews,
} from "./law-news-filter";

describe("isLawRelated", () => {
  it("accepts courthouses, cases, and legal proceedings", () => {
    expect(isLawRelated({
      title: "Supreme Court to hear constitution case on voting rights",
      url: "https://example.com/a",
    })).toBe(true);

    expect(isLawRelated({
      title: "Man in court over alleged theft case",
      description: "The accused was not represented by counsel.",
      url: "https://example.com/b",
    })).toBe(false || true); // has "court" keyword
  });

  it("accepts lawsuits and prosecutions through description only", () => {
    expect(
      isLawRelated({
        title: "Minister quits cabinet",
        description: "Sayori faces prosecution over procurement litigation brought by plaintiff lawyers",
        url: "https://example.com/c",
      }),
    ).toBe(true);
  });

  it("rejects general news with no law term", () => {
    expect(isLawRelated({
      title: "Ghanagold wins the big race",
      description: "Sports: the striker scored twice.",
      url: "https://example.com/d",
    })).toBe(false);
  });

  it("rejects entertainment and league football even with stray words", () => {
    expect(isLawRelated({
      title: "Album of the year awarded; the league drummer bowled over",
      description: "not actually law",
      url: "https://example.com/e",
    })).toBe(false);
  });

  it("rejects football match reports mentioning the word case", () => {
    expect(isLawRelated({
      title: "League decider: the case of the missing striker",
      description: "goals galore in the cup final",
      url: "https://example.com/f",
    })).toBe(false);
  });

  it("returns false for empty content", () => {
    expect(isLawRelated({ title: "", url: "https://example.com/g" })).toBe(false);
  });
});

describe("isGhanaSource", () => {
  it("detects Ghanaian outlets by name and path slugs", () => {
    expect(isGhanaSource({ title: "x", url: "https://example.com", source: "GhanaWeb" })).toBe(true);
    expect(isGhanaSource({ title: "x", url: "https://citinewsroom.com/gh/some-story", source: "Citi Newsroom" })).toBe(true);
    expect(isGhanaSource({ title: "x", url: "https://www.ghanamma.com/post", source: "Ghana Music" })).toBe(true);
    expect(isGhanaSource({ title: "x", url: "https://www.bbc.com/news/world", source: "BBC News" })).toBe(false);
  });
});

describe("dedupeByUrl", () => {
  it("removes repeat URLs keeping the first", () => {
    const out = dedupeByUrl([
      { title: "first", url: "https://x.com/a" },
      { title: "second", url: "https://x.com/a" },
      { title: "other", url: "https://x.com/b" },
    ]);
    expect(out.map((o) => o.title)).toEqual(["first", "other"]);
  });
});

describe("prioritizeLawNews", () => {
  it("filters, dedupes, and puts Ghanaian outlets first", () => {
    const now = "2026-06-01T10:00:00Z";
    const feed = [
      { title: "League wrap and goals", url: "https://sporty.example/1", source: "World Sport", publishedAt: now },
      { title: "Customs officer faces prosecution", url: "https://reuters.example/2", source: "Reuters", publishedAt: "2026-06-03T09:00:00Z" },
      { title: "High Court clears way for land case", url: "https://citinewsroom.com/gh/post", source: "Citi Newsroom", publishedAt: "2026-06-02T08:00:00Z" },
      { title: "High Court duplicate", url: "https://citinewsroom.com/gh/post", source: "Citi Newsroom", publishedAt: "2026-06-02T08:00:00Z" },
    ];
    const out = prioritizeLawNews(feed);
    expect(out).toHaveLength(2);
    // Ghanaian outlet despite being older ranks first
    expect(out[0].source).toBe("Citi Newsroom");
    expect(out[1].source).toBe("Reuters");
  });
});
