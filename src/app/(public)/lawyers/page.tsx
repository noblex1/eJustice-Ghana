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
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Lawyers Directory
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Find legal practitioners offering civil litigation, commercial, family, land and other services — by region, practice area or locality.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

      <aside className="mb-8 rounded-xl border border-warning/20 bg-gradient-to-br from-warning/5 via-paper to-warning/10 p-6 shadow-sm md:p-7">
        <p className="flex items-center gap-2.5 font-label text-[11px] font-medium uppercase tracking-[0.12em] text-warning">
          <Badge tone="warning">Demo Listing</Badge>
          Placeholder Data — Not an Official Roll
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-text">
          These entries are fictional demo records for the prototype. Admission,
          licensing and conduct for lawyers in Ghana are maintained exclusively by{" "}
          <a
            href="https://glcghana.org"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            the General Legal Council
          </a>
          . Before engaging any practitioner, verify their admitted status
          independently — nothing on this page is an endorsement.
        </p>
      </aside>

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="mt-2">
            <input
              id="q"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Name, chambers, town or practice area"
              className="h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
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
            <label htmlFor="area" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Practice area
            </label>
            <select
              id="area"
              name="area"
              defaultValue={area ?? ""}
              className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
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
          className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
        >
          Apply Filters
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
        <ul className="grid gap-5 md:grid-cols-2">
          {lawyers.map((l) => (
            <li key={l.id} className="group overflow-hidden rounded-xl border border-line bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-medium leading-snug text-ink">{l.fullName}</h2>
                  <p className="mt-1 text-[14.5px] text-muted">{l.practice}</p>
                </div>
                <Badge tone="warning">Demo</Badge>
              </div>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.areas.map((a) => (
                  <li key={a} className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                    {a}
                  </li>
                ))}
              </ul>
              <dl className="mt-5 space-y-2 text-[14.5px] text-muted">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
                  <dt className="sr-only">Location</dt>
                  <dd>{l.town}, {l.region}</dd>
                </div>
                {l.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0 text-gold" aria-hidden />
                    <dt className="sr-only">Phone</dt>
                    <dd>{l.phone}</dd>
                  </div>
                )}
                {l.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                    <dt className="sr-only">Email</dt>
                    <dd>
                      <a
                        href={`mailto:${l.email}`}
                        className="font-baskerville text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold"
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
                <p className="mt-4 border-t border-line pt-4 text-[14px] leading-relaxed text-muted">
                  {l.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
    </>
  );
}
