import Link from "next/link";
import { MapPin, Phone, Mail, Building2, Globe } from "lucide-react";
import { getLawyers, getSpecializations, getLocations } from "@/lib/queries/directories";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Lawyers Directory - eJustice Ghana" };

export default async function LawyersPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    search?: string; 
    specialization?: string; 
    location?: string;
    type?: string;
  }>;
}) {
  const params = await searchParams;
  const { search, specialization, location, type } = params;
  
  const filters: any = {};
  if (search) filters.search = search;
  if (specialization) filters.specialization = specialization;
  if (location) filters.location = location;
  if (type === "international") filters.is_international = true;
  if (type === "domestic") filters.is_international = false;
  
  const lawyers = await getLawyers(filters);
  const specializations = await getSpecializations();
  const locations = await getLocations();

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

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="search" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="mt-2">
            <input
              id="search"
              name="search"
              defaultValue={search ?? ""}
              placeholder="Name or Bar Number"
              className="h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
        <div>
          <label htmlFor="specialization" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Specialization
          </label>
          <select
            id="specialization"
            name="specialization"
            defaultValue={specialization ?? ""}
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All</option>
            {specializations.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="location" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Location
          </label>
          <select
            id="location"
            name="location"
            defaultValue={location ?? ""}
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All</option>
            {locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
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
            <option value="">All</option>
            <option value="domestic">Domestic</option>
            <option value="international">International</option>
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
          Showing {lawyers.length} {lawyers.length === 1 ? "lawyer" : "lawyers"}
          {(search || specialization || location || type) && " matching your filters"}
        </p>
        {(search || specialization || location || type) && (
          <Link href="/lawyers" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Clear filters
          </Link>
        )}
      </div>

      {lawyers.length === 0 ? (
        <EmptyState
          title="No lawyers found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {lawyers.map((lawyer: any) => (
            <li key={lawyer.id} className="group overflow-hidden rounded-xl border border-line bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-medium leading-snug text-ink">
                      {lawyer.profile?.first_name} {lawyer.profile?.last_name}
                    </h2>
                    {lawyer.is_international && (
                      <Globe className="size-4 text-gold" aria-label="International Lawyer" />
                    )}
                  </div>
                  <p className="mt-1 text-[13px] text-muted">
                    Bar No: {lawyer.ghana_bar_number}
                  </p>
                  {lawyer.firm && (
                    <div className="mt-2 flex items-center gap-2">
                      <Building2 className="size-3.5 text-muted" />
                      <p className="text-[14px] text-muted">
                        {lawyer.firm.name}
                        {lawyer.firm.is_international && " (International)"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {lawyer.specializations && lawyer.specializations.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {lawyer.specializations.map((spec: string) => (
                    <li key={spec} className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                      {spec}
                    </li>
                  ))}
                </ul>
              )}

              <dl className="mt-5 space-y-2 text-[14.5px] text-muted">
                {lawyer.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
                    <dt className="sr-only">Location</dt>
                    <dd>{lawyer.location}</dd>
                  </div>
                )}
                {lawyer.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0 text-gold" aria-hidden />
                    <dt className="sr-only">Phone</dt>
                    <dd>
                      <a href={`tel:${lawyer.phone}`} className="hover:text-ink">
                        {lawyer.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {lawyer.profile?.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                    <dt className="sr-only">Email</dt>
                    <dd>
                      <a
                        href={`mailto:${lawyer.profile.email}`}
                        className="text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold"
                      >
                        {lawyer.profile.email}
                      </a>
                    </dd>
                  </div>
                )}
                {lawyer.years_of_experience && (
                  <div>
                    <dt className="sr-only">Years of Experience</dt>
                    <dd className="text-[13px]">{lawyer.years_of_experience}+ years experience</dd>
                  </div>
                )}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
    </>
  );
}
