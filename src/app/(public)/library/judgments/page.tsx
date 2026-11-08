import Link from "next/link";
import { Search, Gavel } from "lucide-react";
import { searchJudgments } from "@/lib/queries";
import { EmptyState } from "@/components/ui/empty";

export const metadata = {
  title: "Judgments Library - eJustice Ghana",
  description:
    "Search the full text of published court decisions — headnotes, holdings and reasoning.",
};

/**
 * Public, searchable judgments registry (Tier 3 #6). Decisions are
 * published by the registry's editorial administrators and are matched
 * against every word of the query (AND semantics) across title,
 * headnote and full body — the demo-store stand-in for the GIN
 * tsvector index created in migration 0007.
 */
export default async function JudgmentsLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const results = searchJudgments(q);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Judgments Library
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Search published decisions of the courts — by party name, citation, subject or any word of the reasoning.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-12 md:px-8 md:py-16">
        {/* Full-text search */}
        <form className="mb-10 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm">
          <label htmlFor="q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Full-text search
          </label>
          <div className="mt-3 flex gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="e.g. defective works, mandamus, storekeeper, audi alteram partem…"
                className="h-12 w-full rounded-lg border border-line bg-white pl-11 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-12 items-center rounded-lg bg-ink px-6 font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-ink-raise"
            >
              Search
            </button>
            {q && (
              <Link
                href="/library/judgments"
                className="inline-flex h-12 items-center rounded-lg border border-line px-4 text-[14px] text-ink-raise hover:bg-white"
              >
                Clear
              </Link>
            )}
          </div>
          {q && (
            <p className="mt-3 text-[13px] text-muted">
              {results.length} result{results.length === 1 ? "" : "s"} for “{q}” — every word must appear in the decision.
            </p>
          )}
        </form>

        {results.length === 0 ? (
          <EmptyState
            title={q ? "No decision matches that search" : "No judgments published yet"}
            description={
              q
                ? "Try fewer or different words — party names, subjects or phrases from the reasoning."
                : "Published decisions will appear here once the registry publishes them."
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {results.map((j) => (
              <article
                key={j.id}
                className="rounded-xl border border-line bg-white p-6 shadow-sm transition-shadow hover:shadow-md md:p-8"
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted">
                  {j.court && (
                    <span className="inline-flex items-center gap-1.5">
                      <Gavel className="h-3.5 w-3.5 text-bronze" />
                      {j.court.name}
                    </span>
                  )}
                  <span>
                    Decided{" "}
                    {new Date(`${j.decidedOn}T09:00:00`).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  {j.caseRef && <span className="font-serif text-gold">{j.caseRef}</span>}
                </div>
                <h2 className="mt-2 font-display text-[22px] font-medium leading-snug text-ink md:text-2xl">
                  {j.title}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-ink/85">{j.summary}</p>
                <details className="group mt-4">
                  <summary className="inline-flex cursor-pointer select-none items-center gap-1.5 font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-bronze hover:text-bronze-deep">
                    Read the full decision
                  </summary>
                  <div className="mt-4 whitespace-pre-line border-l-2 border-line pl-4 font-serif text-[14.5px] leading-relaxed text-ink/90">
                    {j.body}
                  </div>
                </details>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
