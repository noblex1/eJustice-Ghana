import Link from "next/link";
import { Mail, MapPin, Search } from "lucide-react";
import {
  DIRECTORY_TYPES,
  countLabels,
  directorySource,
  directoryTotal,
  listDirectoryRegions,
} from "@/lib/directory/courts";
import { REGIONS } from "@/lib/constants";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Court directory" };

export default async function CourtsPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; type?: string; q?: string }>;
}) {
  const { region, type, q } = await searchParams;
  const regions = listDirectoryRegions({ region, type, q });
  const shown = directoryTotal(regions);
  const source = directorySource();
  const labels = countLabels();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Court Directory
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Find courts across all 16 regions of Ghana: Supreme, Court of Appeal, High Court, Circuit, District, Family & Juvenile by region, registry locality or court email.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

      {/* Official data source + capture date (required attribution) */}
      <aside className="mb-8 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
          Official Source
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-text">
          Compiled from the Judicial Service of Ghana&rsquo;s official
          publication{" "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            {source.title}
          </a>
          {" "}
          — captured {source.captured}. Court counts per region are quoted from
          the same publication. Registry details can change; verify with the
          court registry before relying on an entry.
        </p>
      </aside>

      {/* Regional court codes cross-link */}
      <div className="mb-8 flex flex-col gap-3 rounded-xl border border-line bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div>
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            Looking for a court code?
          </p>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
            Search the numeric court codes published by the Judicial Service of
            Ghana for Central, Western, Western North, Brong Ahafo, Greater Accra
            and Ashanti.
          </p>
        </div>
        <Link
          href="/courts/codes"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-5 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink-raise"
        >
          Regional court codes
        </Link>
      </div>

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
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
              placeholder="Registry, locality, email"
              className="h-12 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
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
              {REGIONS.map((r) => (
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
              {DIRECTORY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
        >
          Apply Filters
        </button>
      </form>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          Showing {shown} {shown === 1 ? "registry" : "registries"}
          {(region || type || q) && " matching your filters"}
        </p>
        {(region || type || q) && (
          <Link href="/courts" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Clear filters
          </Link>
        )}
      </div>

      {shown === 0 ? (
        <EmptyState
          title="No courts found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <div className="flex flex-col gap-10">
          {regions.map((r) => (
            <section key={r.region} aria-labelledby={`region-${r.region.replace(/\s+/g, "-")}`}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                <h2
                  id={`region-${r.region.replace(/\s+/g, "-")}`}
                  className="font-display text-xl font-medium text-ink md:text-2xl"
                >
                  {r.region}
                  <span className="ml-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {r.courts.length} {r.courts.length === 1 ? "registry" : "registries"}
                  </span>
                </h2>
                {Object.entries(r.counts).length > 0 && (
                  <p className="font-label text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                    Official court count:{" "}
                    {Object.entries(r.counts)
                      .map(([k, v]) => `${labels[k] ?? k} ${v}`)
                      .join(" · ")}
                  </p>
                )}
              </div>
              <ul className="grid gap-5 md:grid-cols-2">
                {r.courts.map((c, idx) => (
                  <li
                    key={`${r.region}-${c.type}-${c.registry}-${idx}`}
                    className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-bronze hover:shadow-xl hover:shadow-bronze/10"
                  >
                    {/* Left colored accent bar */}
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                    
                    <div className="pl-7 pr-6 py-6">
                      {/* Header with court type and division badge */}
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="flex-1 font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze">
                          {c.type}
                        </h3>
                        {c.division && (
                          <span className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1.5 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                            {c.division}
                          </span>
                        )}
                      </div>

                      {/* Registry name - prominent */}
                      {c.registry && (
                        <p className="mt-3 font-display text-[15px] font-medium text-bronze-deep">
                          {c.registry}
                        </p>
                      )}

                      {/* Divider */}
                      <div className="my-4 h-px bg-gradient-to-r from-line via-bronze/20 to-line" aria-hidden />

                      {/* Details */}
                      <dl className="space-y-3 text-[14.5px]">
                        {c.location && (
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold/10 ring-1 ring-gold/20">
                              <MapPin className="size-4 text-gold" aria-hidden />
                            </div>
                            <div className="flex-1">
                              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Location</dt>
                              <dd className="mt-0.5 text-ink">{c.location}</dd>
                            </div>
                          </div>
                        )}

                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
                            <Mail className="size-4 text-bronze" aria-hidden />
                          </div>
                          <div className="flex-1">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Official Email</dt>
                            <dd className="mt-0.5">
                              <a
                                href={`mailto:${c.email.split(" ; ")[0]}`}
                                className="break-all font-mono text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold hover:decoration-gold"
                              >
                                {c.email}
                              </a>
                            </dd>
                          </div>
                        </div>
                      </dl>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
    </>
  );
}
