/**
 * Server-only client for the Laws.Africa Knowledge Bases API — the
 * machine-access route to GhaLII (Ghana Legal Information Institute)
 * content. GhaLII's terms of use permit API access and prohibit
 * scraping, so this is the compliant way to ground the assistant in
 * Ghanaian legislation and judgments.
 *
 * Sign-up: https://platform.laws.africa/ → API keys.
 * Docs: https://developers.laws.africa/knowledge-bases/
 *
 * Free-plan quotas are small (≈30 requests/minute, ≈100/day), so this
 * client is deliberately conservative: short-lived result caching, a
 * single parallel retrieval per assistant turn, top_k of 3–4, and
 * silent degradation — a retrieval failure never breaks a reply.
 */
import "server-only";
import type { KnowledgeBaseSummary, RetrieveFilters, RetrievedPortion } from "./kb-types";
import {
  dedupeAndCap,
  needsLegalResearch,
  toLegalSource,
  type LegalSource,
} from "./legal-research";

const API_BASE = process.env.LAWSAFRICA_API_BASE ?? "https://api.laws.africa";
const LIST_ENDPOINT = `${API_BASE}/ai/v1/knowledge-bases`;
const retrieveEndpoint = (code: string) =>
  `${API_BASE}/ai/v1/knowledge-bases/${code}/retrieve`;

/** Ghana's FRBR place code in the Laws.Africa/Akoma Ntoso scheme. */
const GHANA_PLACE = "gh";

export function legalResearchConfigured(): boolean {
  return Boolean(process.env.LAWSAFRICA_API_TOKEN);
}

/* ------------------------------------------------------------------ */
/* Knowledge-base discovery                                            */

/** Cache of the account's Ghana knowledge-base codes (module memory). */
let kbCache: { legislation?: string; judgments?: string; at: number } | null = null;
const KB_CACHE_TTL_MS = 10 * 60 * 1000;

async function listKnowledgeBases(): Promise<KnowledgeBaseSummary[]> {
  const res = await fetch(LIST_ENDPOINT, {
    headers: { Authorization: `Bearer ${process.env.LAWSAFRICA_API_TOKEN}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`knowledge-base list responded ${res.status}`);
  const data = (await res.json()) as { results?: KnowledgeBaseSummary[] };
  return data.results ?? [];
}

/**
 * Resolves the Ghana legislation + judgments knowledge-base codes.
 * Explicit environment overrides win; otherwise the account's list is
 * scanned once and the Ghana entries are picked by code/name.
 */
async function ghanaKbCodes(): Promise<{ legislation?: string; judgments?: string }> {
  const legislationEnv = process.env.LAWSAFRICA_LEGISLATION_KB;
  const judgmentsEnv = process.env.LAWSAFRICA_JUDGMENTS_KB;
  if (legislationEnv && judgmentsEnv) {
    return { legislation: legislationEnv, judgments: judgmentsEnv };
  }
  if (kbCache && Date.now() - kbCache.at < KB_CACHE_TTL_MS) {
    return { legislation: kbCache.legislation, judgments: kbCache.judgments };
  }
  try {
    const all = await listKnowledgeBases();
    const isGhana = (kb: KnowledgeBaseSummary) =>
      /(^|[-_])gh([-_]|$)/i.test(kb.code) ||
      /ghana/i.test(`${kb.name} ${kb.description ?? ""}`);
    const legislation =
      legislationEnv ??
      all.find((kb) => isGhana(kb) && /legislat|law|act/i.test(`${kb.code} ${kb.name}`))
        ?.code;
    const judgments =
      judgmentsEnv ??
      all.find((kb) => isGhana(kb) && /judg|case|decision/i.test(`${kb.code} ${kb.name}`))
        ?.code;
    kbCache = { legislation, judgments, at: Date.now() };
    return { legislation, judgments };
  } catch (err) {
    console.error("[legal-research] knowledge-base discovery failed:", err);
    kbCache = { at: Date.now() };
    return {};
  }
}

/* ------------------------------------------------------------------ */
/* Retrieval                                                           */

/** Short-lived cache: repeated questions must not burn daily quota. */
const resultCache = new Map<string, { at: number; sources: LegalSource[] }>();
const RESULT_TTL_MS = 10 * 60 * 1000;
const RESULT_CACHE_MAX = 50;

async function retrieve(
  code: string,
  text: string,
  filters: RetrieveFilters,
  topK: number,
): Promise<RetrievedPortion[]> {
  const res = await fetch(retrieveEndpoint(code), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.LAWSAFRICA_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text, top_k: topK, filters }),
    signal: AbortSignal.timeout(12_000),
  });
  if (res.status === 429) throw new Error("knowledge-base quota exhausted");
  if (!res.ok) throw new Error(`knowledge-base retrieve responded ${res.status}`);
  const data = (await res.json()) as { results?: RetrievedPortion[] };
  return data.results ?? [];
}

/**
 * Retrieves Ghanaian legal context for a question: current principal
 * legislation plus judgments, in parallel, deduplicated and capped.
 * Returns [] when research is not needed, not configured, or the API
 * is unavailable — the assistant then answers without grounding.
 */
export async function retrieveLegalContext(question: string): Promise<LegalSource[]> {
  if (!legalResearchConfigured() || !needsLegalResearch(question)) return [];

  const trimmed = question.trim().slice(0, 500);
  const cached = resultCache.get(trimmed);
  if (cached && Date.now() - cached.at < RESULT_TTL_MS) return cached.sources;

  const { legislation, judgments } = await ghanaKbCodes();
  const jobs: Array<Promise<LegalSource[]>> = [];
  if (legislation) {
    jobs.push(
      retrieve(
        legislation,
        trimmed,
        { principal: true, repealed: false, frbr_place: GHANA_PLACE },
        4,
      ).then((items) =>
        items
          .map((item) => toLegalSource(item, "legislation"))
          .filter((s): s is LegalSource => Boolean(s)),
      ),
    );
  }
  if (judgments) {
    jobs.push(
      retrieve(judgments, trimmed, { frbr_place: GHANA_PLACE }, 3).then((items) =>
        items
          .map((item) => toLegalSource(item, "judgment"))
          .filter((s): s is LegalSource => Boolean(s)),
      ),
    );
  }
  if (jobs.length === 0) return [];

  try {
    const settled = await Promise.allSettled(jobs);
    const sources: LegalSource[] = [];
    for (const outcome of settled) {
      if (outcome.status === "fulfilled") sources.push(...outcome.value);
    }
    const capped = dedupeAndCap(sources, 6);
    resultCache.set(trimmed, { at: Date.now(), sources: capped });
    if (resultCache.size > RESULT_CACHE_MAX) {
      // Drop the oldest half before the map grows unbounded.
      const keys = [...resultCache.keys()].slice(0, Math.ceil(RESULT_CACHE_MAX / 2));
      for (const key of keys) resultCache.delete(key);
    }
    return capped;
  } catch (err) {
    console.error("[legal-research] retrieval failed:", err);
    return [];
  }
}
