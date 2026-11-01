/**
 * Pure law-relevance filtering for incoming news articles.
 *
 * The public News page must show only law-and-courts journalism —
 * legal proceedings, lawsuits, judgments, judicial appointments,
 * rule-of-law developments — never general news. This module holds
 * the strictly-textual decision logic so it is unit-testable.
 */

export interface FilterableArticle {
  title: string;
  description?: string | null;
  /** Source name — used to recognise Ghanaian outlets. */
  source?: string;
  url: string;
}

/**
 * Terms that mark an article as related to law, courts or an active
 * legal matter ("case yet to be decided", lawsuits, hearings,
 * judgments, prosecutions, constitutional questions…). Matching is
 * keyword-based, case-insensitive and conservative.
 * 
 * Covers: Courts, cases, lawsuits, judicial proceedings, legal officers,
 * law enforcement actions, constitutional matters, legal professionals.
 */
export const LAW_KEYWORDS: string[] = [
  // Courts & Judiciary
  "court",
  "courts",
  "judiciary",
  "judicial",
  "judge",
  "judges",
  "magistrate",
  "magistrates",
  "justice",
  "chief justice",
  "justice ministry",
  "supreme court",
  "high court",
  "circuit court",
  "district court",
  "appeal court",
  "court of appeal",
  "appellate court",
  "family court",
  "commercial court",
  "tribunal",
  "land court",
  
  // Legal Officers
  "attorney general",
  "attorney-general",
  "solicitor general",
  "prosecutor",
  "prosecution",
  "prosecuted",
  "prosecuting",
  "director of public prosecutions",
  "state attorney",
  "ombudsman",
  "registrar",
  "court registrar",
  
  // Legal Professionals
  "lawyer",
  "lawyers",
  "attorney",
  "attorneys",
  "counsel",
  "advocate",
  "barrister",
  "solicitor",
  "legal practitioner",
  "legal",
  "legally",
  "law firm",
  
  // Legal Proceedings & Cases
  "litigation",
  "litigant",
  "lawsuit",
  "lawsuits",
  "case",
  "cases",
  "legal case",
  "criminal case",
  "criminal trial",
  "civil case",
  "civil suit",
  "court case",
  "trial",
  "hearing",
  "proceedings",
  "legal proceedings",
  "judicial proceedings",
  "class action",
  
  // Legal Terms & Actions
  "law",
  "injunction",
  "contempt",
  "contempt of court",
  "verdict",
  "ruling",
  "judgment",
  "judgement",
  "acquitted",
  "acquittal",
  "convicted",
  "conviction",
  "sentenced",
  "sentencing",
  "sentence",
  "indicted",
  "indictment",
  "charged",
  "charges",
  "subpoena",
  "affidavit",
  "summons",
  "writ",
  "appeal",
  "appealed",
  "appealing",
  
  // Parties & Roles
  "plaintiff",
  "plaintiffs",
  "defendant",
  "defendants",
  "accused",
  "suspect",
  "complainant",
  "petitioner",
  "respondent",
  
  // Legal Status & Procedures
  "bail",
  "remand",
  "custody",
  "detention",
  "arraignment",
  "jurisdiction",
  "evidence",
  "testimony",
  "witness",
  "cross-examination",
  
  // Constitutional & Legal Areas
  "constitutional",
  "constitution",
  "human rights",
  "bill of rights",
  "fundamental rights",
  "perjury",
  "defamation",
  "libel",
  "slander",
  "fraud",
  "embezzlement",
  "corruption",
  "bribery",
  "breach",
  
  // Legal Actions
  "sued",
  "sue",
  "suing",
  "litigation",
  "prosecute",
  "legal action",
  "court action",
  "judicial review",
  "appeal",
  
  // Ghana-specific Legal
  "ghana bar association",
  "judicial service",
  "judicial service of ghana",
  "legal aid",
  "alternative dispute resolution",
  "arbitration",
  "mediation",
];

/** Words that uniquely identify non-law sections even if a law term appears. 
 * Excludes sports, entertainment, general business, tech etc. */
const EXCLUDE_TERMS: string[] = [
  // Sports
  "goal",
  "goals",
  "league",
  "cup final",
  "matchday",
  "striker",
  "midfielder",
  "goalkeeper",
  "transfer window",
  "fixture",
  "tournament",
  "champions league",
  "premier league",
  "fa cup",
  "olympics",
  "afcon",
  "world cup",
  "football",
  "soccer",
  "basketball",
  "tennis",
  "cricket",
  
  // Entertainment
  "album",
  "grammy",
  "movie premiere",
  "box office",
  "concert",
  "music video",
  "netflix",
  "streaming",
  "celebrity",
  "red carpet",
  
  // General non-legal
  "recipe",
  "cooking",
  "fashion week",
  "beauty tips",
  "workout",
  "fitness",
];

/** True when the source name or URL points at a Ghana-focused outlet. */
export function isGhanaSource(article: FilterableArticle): boolean {
  const source = (article.source ?? "").toLowerCase();
  const url = article.url.toLowerCase();
  return (
    source.includes("ghana") ||
    /(^|\W)gh(\W|$)/.test(source) ||
    url.includes("ghana") ||
    url.includes("/gh/") ||
    /\.gh(\W|$)/.test(url)
  );
}

/**
 * True when the headline or description clearly relates to law, courts
 * or an active legal matter. Keyword hit on the concatenated title +
 * description, with obvious non-law sections excluded.
 */
export function isLawRelated(article: FilterableArticle): boolean {
  const haystack = `${article.title} ${article.description ?? ""}`
    .toLowerCase()
    .replace(/\u00ad/g, ""); // strip soft hyphens
  if (!haystack.trim()) return false;

  if (!LAW_KEYWORDS.some((k) => haystack.includes(k))) return false;

  return !EXCLUDE_TERMS.some((k) => haystack.includes(k));
}

/** Keep the first article seen for each absolute URL. */
export function dedupeByUrl<T extends FilterableArticle>(articles: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const a of articles) {
    if (seen.has(a.url)) continue;
    seen.add(a.url);
    out.push(a);
  }
  return out;
}

/**
 * Filter, dedupe and order a mixed feed for the public News page:
 * 1. law-related only,
 * 2. deduped by URL,
 * 3. Ghanaian outlets first, then newest first.
 */
export function prioritizeLawNews<
  T extends FilterableArticle & { publishedAt: string },
>(articles: T[]): T[] {
  return dedupeByUrl(articles.filter(isLawRelated)).sort((a, b) => {
    const gh = Number(isGhanaSource(b)) - Number(isGhanaSource(a));
    if (gh !== 0) return gh;
    return b.publishedAt.localeCompare(a.publishedAt);
  });
}
