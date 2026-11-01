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
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
      <PageHeader
        kicker="Public portal"
        title="Court directory"
        intro="Find courts across all 16 regions of Ghana — Supreme, Court of Appeal, High Court, Circuit, District, Family & Juvenile — by region, registry locality or court email."
      />

      {/* Official data source + capture date (required attribution) */}
      <aside className="mb-8 rounded-xl border border-gold/40 bg-white p-5 md:p-6">
        <p className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
          Official source
        </p>
        <p className="mt-2 text-sm leading-relaxed text-text">
          Compiled from the Judicial Service of Ghana&rsquo;s official
          publication{" "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            {source.title}
          </a>
          {" "}
          — captured {source.captured}. Court counts per region are quoted from
          the same publication. Registry details can change; verify with the
          court registry before relying on an entry.
        </p>
      </aside>

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="q" className="font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="q"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Registry, locality, email"
              className="h-11 w-full rounded-md border border-line bg-white pl-9 pr-3.5 text-[15px] placeholder:text-muted/70 focus:border-ink/40 focus:outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="region" className="font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink">
              Region
            </label>
            <select
              id="region"
              name="region"
              defaultValue={region ?? ""}
              className="mt-1.5 h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-ink/40 focus:outline-none"
            >
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink">
              Court type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={type ?? ""}
              className="mt-1.5 h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-ink/40 focus:outline-none"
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
          className="inline-flex h-11 items-center justify-center rounded-md bg-ink px-6 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink-raise"
        >
          Apply filters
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
                  <span className="ml-2 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    {r.courts.length} {r.courts.length === 1 ? "registry" : "registries"}
                  </span>
                </h2>
                {Object.entries(r.counts).length > 0 && (
                  <p className="font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Official court count:{" "}
                    {Object.entries(r.counts)
                      .map(([k, v]) => `${labels[k] ?? k} ${v}`)
                      .join(" · ")}
                  </p>
                )}
              </div>
              <ul className="grid gap-4 md:grid-cols-2">
                {r.courts.map((c, idx) => (
                  <li
                    key={`${r.region}-${c.type}-${c.registry}-${idx}`}
                    className="rounded-xl border border-line bg-white p-6 shadow-sm transition hover:border-gold/40 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-medium text-ink">{c.type}</h3>
                      {c.division && (
                        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-ink/15 px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                          {c.division}
                        </span>
                      )}
                    </div>
                    <dl className="mt-3 space-y-1.5 text-sm text-muted">
                      {c.registry && (
                        <div className="flex gap-1.5">
                          <dt className="sr-only">Registry</dt>
                          <dd className="font-medium text-text">{c.registry}</dd>
                        </div>
                      )}
                      {c.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="size-4 shrink-0" aria-hidden />
                          <dt className="sr-only">Location</dt>
                          <dd>{c.location}</dd>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Mail className="size-4 shrink-0" aria-hidden />
                        <dt className="sr-only">Official email</dt>
                        <dd>
                          <a
                            href={`mailto:${c.email.split(" ; ")[0]}`}
                            className="font-baskerville text-[13px] text-ink underline decoration-gold/60 underline-offset-2 hover:text-gold"
                          >
                            {c.email}
                          </a>
                        </dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
