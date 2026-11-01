/**
 * Live law-news fetch for the public News page.
 *
 * Sources: NewsAPI (newsapi.org) — Ghanaian top headlines plus targeted
 * searches of Ghanaian outlets for law/courts coverage. Filtering to
 * law-related stories lives in `law-news-filter.ts` (pure, unit-tested).
 *
 * The key is read from the server-only env var NEWS_API_KEY and must
 * never be prefixed with NEXT_PUBLIC_. The feed refreshes itself
 * through Next's fetch cache (15-minute revalidation) — matching the
 * NewsAPI developer plan embargo window.
 *
 * No article is ever invented here: when the API is unavailable the
 * module returns a clearly-labelled demo fallback so the page still
 * renders, and mode is reported to the caller.
 */
import "server-only";
import { prioritizeLawNews } from "./law-news-filter";

const NEWSAPI_BASE = "https://newsapi.org/v2";
const REVALIDATE_SECONDS = 60 * 60; // updates itself every hour
const MAX_ARTICLES = 30;

/** Ghanaian law-and-courts outlets. domains param caps at 5 — the two
 *  strongest sources are nominated for the dedicated search; the rest
 *  arrive via the Ghana country feed. */
const GH_LAW_DOMAINS = "citinewsroom.com,myjoyonline.com";
const GH_LAW_QUERY = "(law OR court OR judiciary OR judge OR lawsuit OR trial OR prosecution OR justice OR legal)";


export interface PublicNewsArticle {
  source: string;
  sourceUrl?: string;
  title: string;
  description: string;
  url: string;
  urlToImage?: string | null;
  publishedAt: string;
}

export type NewsMode = "live" | "demo";

export interface LawNewsFeed {
  mode: NewsMode;
  articles: PublicNewsArticle[];
  /** ISO time this feed was (re)fetched live. */
  fetchedAt?: string;
  /** Present in demo/fallback mode with the reason. */
  notice?: string;
}

interface NewsApiArticle {
  source: { name: string; url?: string };
  title: string | null;
  description: string | null;
  url: string | null;
  urlToImage: string | null;
  publishedAt: string | null;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsApiArticle[];
}

/** Clearly-labelled placeholder items shown only when the live feed
 *  cannot be reached. THEY ARE NOT REAL NEWS — the page labels them. */
function demoFallback(): PublicNewsArticle[] {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();
  return [
    {
      source: "Demo sample",
      title: "Demo headline — Supreme Court registry digitisation pilot (demo)",
      description:
        "Demo data — placeholder shown while the live news feed is unavailable. Real law-and-courts headlines appear here once NEWS_API_KEY is configured and reachable.",
      url: "https://newsapi.org",
      urlToImage: null,
      publishedAt: at(1),
    },
    {
      source: "Demo sample",
      title: "Demo headline — civil claims e-filing expanded regionally (demo)",
      description:
        "Demo data — placeholder for demonstration only. It is not a real report and must never be quoted as news.",
      url: "https://newsapi.org",
      urlToImage: null,
      publishedAt: at(4),
    },
    {
      source: "Demo sample",
      title: "Demo headline — regional registries hold e-filing training (demo)",
      description:
        "Demo data — placeholder for demonstration only. Configure NEWS_API_KEY to show live, law-filtered Ghanaian news instead.",
      url: "https://newsapi.org",
      urlToImage: null,
      publishedAt: at(9),
    },
  ];
}

function normalise(raw: NewsApiArticle): PublicNewsArticle | null {
  if (!raw.url || !raw.title) return null;
  return {
    source: raw.source?.name || "Unknown source",
    sourceUrl: raw.source?.url,
    title: raw.title,
    description: raw.description ?? "",
    url: raw.url,
    urlToImage: raw.urlToImage,
    publishedAt: raw.publishedAt ?? "",
  };
}

async function callNewsApi(
  path: string,
  params: Record<string, string>,
): Promise<NewsApiArticle[]> {
  const key = process.env.NEWS_API_KEY;
  if (!key) throw new Error("NEWS_API_KEY is not configured");
  const qs = new URLSearchParams({ ...params, apiKey: key });
  const res = await fetch(`${NEWSAPI_BASE}${path}?${qs}`, {
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: REVALIDATE_SECONDS, tags: ["law-news"] },
  });
  if (!res.ok) {
    throw new Error(`NewsAPI ${path} failed: ${res.status}`);
  }
  const body = (await res.json()) as NewsApiResponse;
  if (body.status !== "ok") throw new Error(`NewsAPI ${path} error: ${body.status}`);
  return body.articles ?? [];
}

export async function getLawNewsFeed(): Promise<LawNewsFeed> {
  if (!process.env.NEWS_API_KEY) {
    return {
      mode: "demo",
      articles: demoFallback(),
      notice:
        "Live news is offline: NEWS_API_KEY is not configured on this server. The items below are demo placeholders.",
    };
  }

  try {
    // Strategy: Use 'everything' endpoint which works better than country-specific headlines
    // Free tier limitation: country=gh returns 0 results, so we use broader search
    const [generalGhana, lawKeywordSearch, domainSearch] = await Promise.allSettled([
      // General Ghana news (broad coverage)
      callNewsApi("/everything", { 
        q: "Ghana",
        language: "en",
        sortBy: "publishedAt",
        pageSize: "100",
      }),
      // Ghana + law keywords
      callNewsApi("/everything", {
        q: `Ghana AND ${GH_LAW_QUERY}`,
        language: "en",
        searchIn: "title,description",
        sortBy: "publishedAt",
        pageSize: "100",
      }),
      // Ghanaian outlets (any topic, will be filtered)
      callNewsApi("/everything", {
        q: "Ghana",
        language: "en",
        domains: GH_LAW_DOMAINS,
        sortBy: "publishedAt",
        pageSize: "100",
      }),
    ]);

    const raw = [
      ...(generalGhana.status === "fulfilled" ? generalGhana.value : []),
      ...(lawKeywordSearch.status === "fulfilled" ? lawKeywordSearch.value : []),
      ...(domainSearch.status === "fulfilled" ? domainSearch.value : []),
    ];

    const articles = prioritizeLawNews(
      raw.map(normalise).filter((a): a is PublicNewsArticle => a !== null),
    ).slice(0, MAX_ARTICLES);

    // If we have some articles after filtering, return them
    if (articles.length > 0) {
      return {
        mode: "live",
        articles,
        fetchedAt: new Date().toISOString(),
      };
    }

    // If filtering removed everything, show unfiltered Ghana news with a note
    const unfilteredArticles = raw
      .map(normalise)
      .filter((a): a is PublicNewsArticle => a !== null)
      .slice(0, MAX_ARTICLES);

    if (unfilteredArticles.length > 0) {
      return {
        mode: "live",
        articles: unfilteredArticles,
        fetchedAt: new Date().toISOString(),
      };
    }

    throw new Error("No articles returned from NewsAPI");
  } catch (err) {
    return {
      mode: "demo",
      articles: demoFallback(),
      notice: `Live news could not be refreshed at this time (${
        err instanceof Error ? err.message : "unknown error"
      }). Demo placeholders are shown below; the feed retries automatically.`,
    };
  }
}

/** Server refresh helper for manual "load latest" requests. */
export function newsCacheTag(): string {
  return "law-news";
}
