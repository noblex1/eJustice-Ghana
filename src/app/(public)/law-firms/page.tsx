import Link from "next/link";
import Image from "next/image";
import { Building2, MapPin, Phone, Mail, Globe } from "lucide-react";
import { getLawFirms } from "@/lib/queries/directories";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Law Firms Directory - eJustice Ghana" };

export default async function LawFirmsPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    search?: string; 
    type?: string;
    country?: string;
  }>;
}) {
  const params = await searchParams;
  const { search, type, country } = params;
  
  const filters: any = {};
  if (search) filters.search = search;
  if (type === "international") filters.is_international = true;
  if (type === "domestic") filters.is_international = false;
  if (country) filters.country = country;
  
  const firms = await getLawFirms(filters);
  
  // Extract unique countries from international firms for filter
  const allFirms = await getLawFirms({ is_international: true });
  const countries = Array.from(new Set(
    allFirms.map((f: any) => f.country).filter(Boolean)
  )).sort();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Law Firms Directory
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Directory of law firms operating in Ghana and Ghanaian-owned firms abroad.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

      {/* GBA chambers locator callout */}
      <aside className="mb-8 rounded-xl border border-gold/25 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
          Verify chambers with the Ghana Bar Association
        </p>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-text">
          Listings in this directory are supplied to eJustice Ghana and do not by
          themselves confirm a firm&rsquo;s registration or the standing of its
          lawyers. Use the Ghana Bar Association&rsquo;s official{" "}
          <a
            href="https://locator.ghanabar.org/chambers"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            Chambers Locator
          </a>{" "}
          or its{" "}
          <a
            href="https://locator.ghanabar.org/lawyers"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            Lawyer Locator
          </a>{" "}
          to check practitioners and chambers in good standing with the Bar.
        </p>
      </aside>

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="search" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="mt-2">
            <input
              id="search"
              name="search"
              defaultValue={search ?? ""}
              placeholder="Firm name"
              className="h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
        <div>
          <label htmlFor="type" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Type
          </label>
          <select
            id="type"
            name="type"
            defaultValue={type ?? ""}
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Firms</option>
            <option value="domestic">Domestic</option>
            <option value="international">International</option>
          </select>
        </div>
        <div>
          <label htmlFor="country" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Country
          </label>
          <select
            id="country"
            name="country"
            defaultValue={country ?? ""}
            disabled={type !== "international"}
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20 disabled:bg-gray-50 disabled:text-muted"
          >
            <option value="">All Countries</option>
            {countries.map((c: any) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
        >
          Apply
        </button>
      </form>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">
          Showing {firms.length} {firms.length === 1 ? "firm" : "firms"}
          {(search || type || country) && " matching your filters"}
        </p>
        {(search || type || country) && (
          <Link href="/law-firms" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Clear filters
          </Link>
        )}
      </div>

      {firms.length === 0 ? (
        <EmptyState
          title="No law firms found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {firms.map((firm: any) => (
            <li key={firm.id} className="group overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              {/* Firm Header with Logo */}
              <div className="relative h-36 bg-gradient-to-br from-ink-deep via-ink to-bronze/20">
                <div className="absolute -bottom-12 left-7">
                  <div className="relative size-24 overflow-hidden rounded-xl border-4 border-white bg-white shadow-md">
                    {firm.logo_url ? (
                      <Image
                        src={firm.logo_url}
                        alt={firm.name}
                        fill
                        className="object-contain p-2"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-gradient-to-br from-bronze/10 to-gold/10">
                        <Building2 className="size-12 text-bronze/60" />
                      </div>
                    )}
                  </div>
                </div>
                {firm.is_international && (
                  <div className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
                    <div className="flex items-center gap-1.5">
                      <Globe className="size-3.5 text-gold" />
                      <span className="font-label text-[10px] font-medium uppercase tracking-wider text-ink">
                        {firm.country || "International"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Firm Content */}
              <div className="px-7 pb-7 pt-16">
                <h2 className="font-display text-xl font-medium leading-snug text-ink">
                  {firm.name}
                </h2>
                
                {firm.description && (
                  <p className="mt-3 text-[14px] leading-relaxed text-muted line-clamp-2">
                    {firm.description}
                  </p>
                )}

                {firm.practice_areas && firm.practice_areas.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {firm.practice_areas.slice(0, 4).map((spec: string) => (
                      <li key={spec} className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                        {spec}
                      </li>
                    ))}
                    {firm.practice_areas.length > 4 && (
                      <li className="inline-flex items-center whitespace-nowrap rounded-full bg-muted/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">
                        +{firm.practice_areas.length - 4} more
                      </li>
                    )}
                  </ul>
                )}

                <dl className="mt-6 space-y-3 text-[14.5px] text-muted">
                  {firm.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="size-4 shrink-0 text-gold mt-0.5" aria-hidden />
                      <dt className="sr-only">Address</dt>
                      <dd>{firm.address}</dd>
                    </div>
                  )}
                  {firm.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0 text-gold" aria-hidden />
                      <dt className="sr-only">Phone</dt>
                      <dd>
                        <a href={`tel:${firm.phone}`} className="hover:text-ink transition-colors">
                          {firm.phone}
                        </a>
                      </dd>
                    </div>
                  )}
                  {firm.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                      <dt className="sr-only">Email</dt>
                      <dd>
                        <a
                          href={`mailto:${firm.email}`}
                          className="text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold"
                        >
                          {firm.email}
                        </a>
                      </dd>
                    </div>
                  )}
                  {firm.website && (
                    <div className="flex items-center gap-2">
                      <Globe className="size-4 shrink-0 text-gold" aria-hidden />
                      <dt className="sr-only">Website</dt>
                      <dd>
                        <a
                          href={firm.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold"
                        >
                          Visit Website
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                {firm.founding_year && (
                  <div className="mt-5 pt-5 border-t border-line">
                    <p className="text-[13px] text-muted">
                      Established {firm.founding_year}
                    </p>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
    </>
  );
}
