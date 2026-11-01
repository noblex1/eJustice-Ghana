import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";
import { listLawyers, lawyerPracticeAreas } from "@/lib/queries";
import { REGIONS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Lawyers directory" };

export default async function LawyersPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; area?: string; q?: string }>;
}) {
  const { region, area, q } = await searchParams;
  const lawyers = listLawyers({ region, area, q });

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
      <PageHeader
        kicker="Public portal"
        title="Lawyers directory"
        intro="Find legal practitioners offering civil litigation, commercial, family, land and other services — by region, practice area or locality."
      />

      <aside className="mb-8 rounded-xl border border-warning/40 bg-warning/5 p-5 md:p-6">
        <p className="flex items-center gap-2 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-warning">
          <Badge tone="warning">Demo listing</Badge>
          Placeholder data — not an official roll
        </p>
        <p className="mt-2 text-sm leading-relaxed text-text">
          These entries are fictional demo records for the prototype. Admission,
          licensing and conduct for lawyers in Ghana are maintained exclusively by{" "}
          <a
            href="https://glcghana.org"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            the General Legal Council
          </a>
          . Before engaging any practitioner, verify their admitted status
          independently — nothing on this page is an endorsement.
        </p>
      </aside>

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="q" className="font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="mt-1.5">
            <input
              id="q"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Name, chambers, town or practice area"
              className="h-11 w-full rounded-md border border-line bg-white px-3.5 text-[15px] placeholder:text-muted/70 focus:border-ink/40 focus:outline-none"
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
            <label htmlFor="area" className="font-label text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink">
              Practice area
            </label>
            <select
              id="area"
              name="area"
              defaultValue={area ?? ""}
              className="mt-1.5 h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-ink/40 focus:outline-none"
            >
              <option value="">All areas</option>
              {lawyerPracticeAreas.map((a) => (
                <option key={a} value={a}>{a}</option>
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
          Showing {lawyers.length} {lawyers.length === 1 ? "listing" : "listings"}
          {(region || area || q) && " matching your filters"} · demo data
        </p>
        {(region || area || q) && (
          <Link href="/lawyers" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Clear filters
          </Link>
        )}
      </div>

      {lawyers.length === 0 ? (
        <EmptyState
          title="No listings found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {lawyers.map((l) => (
            <li key={l.id} className="rounded-xl border border-line bg-white p-6 shadow-sm transition hover:border-gold/40 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-medium text-ink">{l.fullName}</h2>
                  <p className="mt-0.5 text-sm text-muted">{l.practice}</p>
                </div>
                <Badge tone="warning">Demo</Badge>
              </div>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {l.areas.map((a) => (
                  <li key={a} className="inline-flex items-center whitespace-nowrap rounded-full border border-ink/15 px-2.5 py-0.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                    {a}
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-1.5 text-sm text-muted">
                <div className="flex items-center gap-1.5">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  <dt className="sr-only">Location</dt>
                  <dd>{l.town}, {l.region}</dd>
                </div>
                {l.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="size-4 shrink-0" aria-hidden />
                    <dt className="sr-only">Phone</dt>
                    <dd>{l.phone}</dd>
                  </div>
                )}
                {l.email && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="size-4 shrink-0" aria-hidden />
                    <dt className="sr-only">Email</dt>
                    <dd>
                      <a
                        href={`mailto:${l.email}`}
                        className="font-baskerville text-[13px] text-ink underline decoration-gold/60 underline-offset-2 hover:text-gold"
                      >
                        {l.email}
                      </a>
                    </dd>
                  </div>
                )}
                {l.calledYear && (
                  <div>
                    <dt className="sr-only">Year called to the bar</dt>
                    <dd>Year of admission (demo): {l.calledYear}</dd>
                  </div>
                )}
              </dl>
              {l.note && (
                <p className="mt-3 border-t border-line pt-3 text-[13px] leading-relaxed text-muted">
                  {l.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
