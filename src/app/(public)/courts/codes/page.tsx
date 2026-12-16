import Link from "next/link";
import { AlertTriangle, ArrowLeft, Search } from "lucide-react";
import {
  courtCodeRegions,
  courtCodeTypes,
  courtCodesMeta,
  courtCodesSource,
  courtCodesTotal,
  duplicateCourtCodes,
  listCourtCodeRegions,
} from "@/lib/reference/court-codes";
import { EmptyState } from "@/components/ui/empty";

export const metadata = {
  title: "Court codes",
  description:
    "Regional court codes published by the Judicial Service of Ghana for courts in Central, Western, Western North, Brong Ahafo, Greater Accra and Ashanti.",
};

export default async function CourtCodesPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; type?: string; q?: string }>;
}) {
  const { region, type, q } = await searchParams;
  const regions = listCourtCodeRegions({ region, type, q });
  const shown = courtCodesTotal(regions);
  const source = courtCodesSource();
  const meta = courtCodesMeta();
  const duplicateCodes = new Set(duplicateCourtCodes());
  const duplicateNames = new Set(meta.duplicateNames.map((v) => v.toLowerCase()));
  const regionOptions = courtCodeRegions();
  const typeOptions = courtCodeTypes();
  const filtered = Boolean(region || type || q);

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Regional Court Codes
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Numeric court codes published by the Judicial Service of Ghana —
            searchable by code, court name or region, alongside the national
            court directory.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">
        <Link
          href="/courts"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
        >
          <ArrowLeft className="size-4" aria-hidden />
          National court directory
        </Link>

        {/* Provenance */}
        <aside className="mb-8 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            Official source
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-text">
            Compiled from the {source.publisher}&rsquo;s official publication{" "}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
            >
              {source.title}
            </a>
            , captured {source.captured}. {source.coverage} Court names have
            been lightly normalised for spelling and abbreviations; the
            published wording is shown where it differs.
          </p>
          <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-[13px] leading-relaxed text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <span>{meta.verificationNote}</span>
          </p>
        </aside>

        {/* Filters */}
        <form className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <div>
            <label htmlFor="q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Search
            </label>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="q"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Code, court or town"
                className="h-12 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>
          </div>
          <div>
            <label htmlFor="region" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Region
            </label>
            <select
              id="region"
              name="region"
              defaultValue={region ?? ""}
              className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            >
              <option value="">All regions</option>
              {regionOptions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Court type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={type ?? ""}
              className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            >
              <option value="">All types</option>
              {typeOptions.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
          >
            Filter codes
          </button>
        </form>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            Showing {shown} {shown === 1 ? "court code" : "court codes"}
            {filtered && " matching your filters"}
          </p>
          {filtered && (
            <Link
              href="/courts/codes"
              className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              Clear filters
            </Link>
          )}
        </div>

        {regions.length === 0 ? (
          <EmptyState
            title="No court codes found"
            description="Try a different code, court name, region or court type."
          />
        ) : (
          <div className="flex flex-col gap-10">
            {regions.map((r) => (
              <section key={r.region} aria-labelledby={`codes-${r.region.replace(/\s+/g, "-")}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <h2
                    id={`codes-${r.region.replace(/\s+/g, "-")}`}
                    className="font-display text-xl font-medium text-ink md:text-2xl"
                  >
                    {r.region}
                    <span className="ml-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                      {r.courts.length} {r.courts.length === 1 ? "code" : "codes"}
                    </span>
                  </h2>
                </div>
                <ul className="grid gap-3.5 md:grid-cols-2">
                  {r.courts.map((c, idx) => {
                    const isDupCode = duplicateCodes.has(c.code);
                    const isDupName = duplicateNames.has(`${r.region}: ${c.name}`.toLowerCase());
                    return (
                      <li
                        key={`${r.region}-${c.code}-${idx}`}
                        className="flex items-start gap-4 rounded-xl border border-line bg-white px-5 py-4 shadow-sm transition-colors hover:border-bronze/50"
                      >
                        <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-ink px-2.5 py-1.5 font-mono text-[15px] font-semibold tracking-wide text-gold-bright">
                          {c.code}
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-[16px] font-medium leading-snug text-ink">
                            {c.name}
                          </p>
                          <p className="mt-0.5 text-[12.5px] text-muted">
                            {c.type}
                            {c.division ? ` · ${c.division}` : ""}
                          </p>
                          {c.publishedName && (
                            <p className="mt-1 text-[11.5px] text-muted">
                              Published as &ldquo;{c.publishedName}&rdquo;
                            </p>
                          )}
                          {(isDupCode || isDupName) && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {isDupCode && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-0.5 font-label text-[10px] font-medium uppercase tracking-[0.06em] text-text ring-1 ring-warning/25">
                                  <AlertTriangle className="size-3 text-warning" aria-hidden />
                                  Repeated code in source
                                </span>
                              )}
                              {isDupName && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-0.5 font-label text-[10px] font-medium uppercase tracking-[0.06em] text-text ring-1 ring-warning/25">
                                  <AlertTriangle className="size-3 text-warning" aria-hidden />
                                  Duplicate entry in source
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        {meta.duplicateCodes.length > 0 && (
          <p className="mt-8 text-[12.5px] leading-relaxed text-muted">
            Codes repeated in the published table:{" "}
            <span className="font-mono text-ink">{meta.duplicateCodes.join(", ")}</span>.
            Where the same code is assigned to more than one court, confirm with
            the registry which code applies before using it on a court document.
          </p>
        )}
      </div>
    </>
  );
}
