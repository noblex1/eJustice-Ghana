/**
 * Pure legal-research logic for the AI assistant.
 *
 * The assistant strengthens its answers by retrieving authoritative
 * Ghanaian legal material — legislation and judgments — through the
 * Laws.Africa Knowledge Bases API, the sanctioned machine access route
 * for GhaLII content (GhaLII's terms of use permit API access and
 * prohibit scraping). This module holds the pure mapping/formatting
 * rules so they can be unit-tested without any network.
 */
import type { RetrievedPortion } from "./kb-types";

export type LegalSourceKind = "legislation" | "judgment";

export interface LegalSource {
  kind: LegalSourceKind;
  /** Document title, e.g. "Rent Act, 1963" or "Mensah v Addo". */
  title: string;
  /** Public, citable URL (portion-level when available). */
  url: string;
  /** Human citation line, e.g. "Rent Act, 1963 — s 17" or "[2026] GHASC 85". */
  citation: string;
  /** Excerpt of the retrieved text (already trimmed). */
  excerpt: string;
}

/** A retrieved portion mapped into the app's citation model. */
export function toLegalSource(
  item: RetrievedPortion,
  kind: LegalSourceKind,
): LegalSource | null {
  const title = item.metadata?.title?.trim();
  const url = (
    item.metadata?.portion_public_url ||
    item.metadata?.public_url ||
    ""
  ).trim();
  const text = item.content?.text?.trim();
  if (!title || !url || !text) return null;

  return {
    kind,
    title,
    url,
    citation: citationLine(item),
    excerpt: text.slice(0, 1400),
  };
}

/** One-line citation: statute section, or judgment court + citation. */
export function citationLine(item: RetrievedPortion): string {
  const meta = item.metadata;
  const base = meta?.title?.trim() ?? "";

  // Judgments cite the case: title + neutral citation (or court, date).
  // A retrieved portion of a judgment is usually a page or paragraph,
  // which adds noise rather than authority.
  if (kindOfItem(item) === "judgment") {
    const neutral = meta?.neutral_citation?.trim();
    const court = meta?.court?.name?.trim();
    const when = meta?.expression_date?.trim();
    const tail = neutral ? [neutral] : court ? (when ? [court, when] : [court]) : [];
    return tail.length > 0 ? `${base} — ${tail.join(", ")}` : base;
  }

  // Legislation cites the specific provision retrieved.
  const portion = meta?.portion_title?.trim();
  return portion ? `${base} — ${portion}` : base;
}

function kindOfItem(item: RetrievedPortion): LegalSourceKind {
  // FRBR doctype: "act"/"by-law"/… are legislation; "judgment" is case law.
  const doctype = item.metadata?.frbr_doctype ?? "";
  if (doctype === "judgment") return "judgment";
  return "legislation";
}

/**
 * Whether a question is worth spending Knowledge-Base quota on. Service
 * questions (fees, how to file, greetings) are answered exactly from the
 * live platform configuration and need no case law; anything that touches
 * the law itself — statutes, rights, precedent, drafting, procedure in
 * court — is grounded in retrieved sources.
 */
export function needsLegalResearch(question: string): boolean {
  const q = question.toLowerCase();
  // Short service/greeting turns never need retrieval.
  if (q.trim().length < 12) return false;
  if (
    /^(hi|hello|hey|good\s(morning|afternoon|evening)|thanks|thank you|please\b)/.test(
      q,
    ) &&
    q.length < 40
  )
    return false;

  // Pure platform-service questions are answered from live config.
  const serviceOnly =
    /\b(cost|fee|fees|charge|charges|price|prices|how much|pay|payment|paybay)\b/.test(
      q,
    ) ||
    /\b(how do i file|file a case online|apply for case filing|track my|my application|message the staff|find a lawyer|featured)\b/.test(
      q,
    );
  const legalTouch =
    /\b(law|act|acts|statute|bill|regulation|constitution|section|s\s?\d|order \d+|rule|rules|rights|remedy|remedies|jurisdiction|precedent|case law|judg?ment|court held|decided|appeal|limitation|tenancy|rent|landlord|tenant|evict|eviction|notice to quit|debt|contract|breach|damages|divorce|custody|probate|estate|will|inherit|defamation|employment|dismiss|wrongful|tort|negligence|criminal|offence|bail|custody of children|maintenance|draft|writ|statement of claim|statement of defence|demand letter|affidavit|subpoena|summons|ghana)\b/.test(
      q,
    );
  if (serviceOnly && !legalTouch) return false;
  if (legalTouch) return true;

  // Long, unfamiliar questions get the benefit of retrieval.
  return q.length > 80;
}

/**
 * Formats retrieved sources into the system-prompt context block with
 * strict citation instructions for the LLM.
 */
export function buildResearchContext(sources: LegalSource[]): string {
  if (sources.length === 0) return "";
  const blocks = sources.map((s, i) => {
    const label = s.kind === "judgment" ? "JUDGMENT" : "LEGISLATION";
    return `[${label} ${i + 1}] ${s.citation}\nSource URL: ${s.url}\nText: ${s.excerpt}`;
  });
  return [
    "LEGAL RESEARCH CONTEXT (retrieved from Ghana Legal Information Institute / GhaLII via the Laws.Africa knowledge base):",
    ...blocks,
    "Use this context when it helps answer. Cite what you use inline as short bracketed references like [Rent Act, 1963 — s 17] and list the full source URLs under a final 'Sources:' heading when the answer relies on them. If the context does not cover the question, say plainly that you could not find the specific provision and recommend verifying on ghalii.org — never invent citations, cases or section numbers.",
  ].join("\n\n");
}

/** Public source chips for the widget (title trimmed for display). */
export function sourceChips(sources: LegalSource[]): Array<{
  label: string;
  url: string;
  kind: LegalSourceKind;
}> {
  return sources.map((s) => ({
    label: s.citation.length > 64 ? `${s.citation.slice(0, 61)}…` : s.citation,
    url: s.url,
    kind: s.kind,
  }));
}

/** Keeps the best distinct sources, capped for prompt size and quota. */
export function dedupeAndCap(
  sources: Array<{ kind: LegalSourceKind } & LegalSource>,
  cap = 6,
): LegalSource[] {
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const out: LegalSource[] = [];
  for (const s of sources) {
    const urlKey = s.url.split("#")[0] ?? s.url;
    const titleKey = s.title.toLowerCase();
    if (seenUrl.has(urlKey) || seenTitle.has(titleKey)) continue;
    seenUrl.add(urlKey);
    seenTitle.add(titleKey);
    out.push({
      kind: s.kind,
      title: s.title,
      url: s.url,
      citation: s.citation,
      excerpt: s.excerpt,
    });
    if (out.length >= cap) break;
  }
  return out;
}
