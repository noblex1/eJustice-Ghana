import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, Building2, Globe, User, Scale, MessageSquare, Star, HandHeart } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getLawyers, getSpecializations, getLocations } from "@/lib/queries/directories";
import { listFeaturedLawyers } from "@/lib/queries/services";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import type { LawyerListing } from "@/lib/types";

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
  const user = await getSessionUser();
  const featured = await listFeaturedLawyers(6);
  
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

      {/* Service CTAs (§7, §9) */}
      <div className="mb-10 flex flex-wrap items-center gap-3">
        <Link
          href={user ? "/portal/assistance/new" : `/signin?next=${encodeURIComponent("/portal/assistance/new")}`}
          className="inline-flex h-12 items-center gap-2 rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
        >
          <HandHeart className="size-4" aria-hidden />
          Request legal assistance
        </Link>
        <a
          href="#lawyers-directory"
          className="inline-flex h-12 items-center gap-2 rounded-lg border border-ink/25 bg-white px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink"
        >
          <Scale className="size-4" aria-hidden />
          Find a lawyer
        </a>
      </div>

      {/* GBA Lawyer Locator verification callout */}
      <aside className="mb-10 rounded-xl border border-gold/25 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
          Verify a lawyer&rsquo;s standing
        </p>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-text">
          This directory lists practitioners registered on eJustice Ghana — a
          listing here is not proof of a current practising certificate or good
          standing. To verify standing, use the Ghana Bar Association&rsquo;s
          official free{" "}
          <a
            href="https://locator.ghanabar.org/lawyers"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            Lawyer Locator
          </a>
          , searchable by name, region, practice area and gender (10,671 lawyers
          listed at the time of capture), or browse{" "}
          <a
            href="https://locator.ghanabar.org/chambers"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            GBA chambers
          </a>
          . The locator is run by the Ghana Bar Association; confirm directly with
          the Bar if you need authoritative confirmation.
        </p>
      </aside>

      {/* Featured lawyers (§8) — demo-store listings with an active paid
          promotion window. Renders nothing when there are none. */}
      {featured.length > 0 && (
        <section className="mb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
            <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
              Featured lawyers
            </h2>
            <p className="text-[12.5px] text-muted">Promoted listing — paid placement.</p>
          </div>
          <ul className="grid gap-5 md:grid-cols-2">
            {featured.map((listing) => (
              <FeaturedLawyerCard key={listing.id} listing={listing} />
            ))}
          </ul>
        </section>
      )}

      {/* Filters */}
      <form id="lawyers-directory" className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-7 shadow-sm md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end scroll-mt-24">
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
            <li key={lawyer.id} className="group overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              {/* Profile Header with Image */}
              <div className="relative h-32 bg-gradient-to-br from-bronze/10 via-gold/10 to-bronze/5">
                <div className="absolute -bottom-10 left-7">
                  <div className="relative size-20 overflow-hidden rounded-full border-4 border-white bg-paper shadow-md">
                    {lawyer.photo_url ? (
                      <Image
                        src={lawyer.photo_url}
                        alt={lawyer.full_name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-gradient-to-br from-bronze/20 to-gold/10">
                        <User className="size-10 text-bronze/60" />
                      </div>
                    )}
                  </div>
                </div>
                {lawyer.is_international && (
                  <div className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
                    <div className="flex items-center gap-1.5">
                      <Globe className="size-3.5 text-gold" />
                      <span className="font-label text-[10px] font-medium uppercase tracking-wider text-ink">International</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Content */}
              <div className="px-7 pb-7 pt-14">
                <div className="flex-1">
                  <h2 className="font-display text-xl font-medium leading-snug text-ink">
                    {lawyer.full_name}
                  </h2>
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

                {lawyer.practice_areas && lawyer.practice_areas.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {lawyer.practice_areas.slice(0, 3).map((spec: string) => (
                      <li key={spec} className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                        {spec}
                      </li>
                    ))}
                    {lawyer.practice_areas.length > 3 && (
                      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-muted/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">
                        +{lawyer.practice_areas.length - 3}
                      </span>
                    )}
                  </ul>
                )}

                <dl className="mt-5 space-y-2 text-[14.5px] text-muted">
                  {lawyer.region && (
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
                      <dt className="sr-only">Location</dt>
                      <dd>{lawyer.region}{lawyer.district && `, ${lawyer.district}`}</dd>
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
                  {lawyer.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 shrink-0 text-gold" aria-hidden />
                      <dt className="sr-only">Email</dt>
                      <dd>
                        <a
                          href={`mailto:${lawyer.email}`}
                          className="text-[13px] text-ink underline decoration-gold/60 underline-offset-2 transition-colors hover:text-gold"
                        >
                          {lawyer.email}
                        </a>
                      </dd>
                    </div>
                  )}
                  {lawyer.year_called && (
                    <div>
                      <dt className="sr-only">Year Called to the Bar</dt>
                      <dd className="text-[13px]">Called {lawyer.year_called}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
    </>
  );
}

/** Featured (promoted) demo-store listing card, with a "Message" CTA
 *  that opens a private enquiry thread with the linked lawyer. */
function FeaturedLawyerCard({ listing }: { listing: LawyerListing }) {
  return (
    <li className="group overflow-hidden rounded-xl border border-gold/40 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lg hover:shadow-ink/5">
      <div className="flex h-20 items-center justify-end bg-gradient-to-br from-gold/20 via-bronze/10 to-transparent px-5">
        <Badge tone="gold" className="gap-1.5">
          <Star className="size-3" aria-hidden />
          Featured
        </Badge>
      </div>
      <div className="px-6 pb-6">
        <div className="flex items-start gap-4">
          <span className="relative -mt-10 flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-paper shadow-md">
            {listing.photoUrl ? (
              <Image src={listing.photoUrl} alt={listing.fullName} fill className="object-cover" />
            ) : (
              <User className="size-7 text-bronze/60" />
            )}
          </span>
          <div className="flex-1 pt-1">
            <h3 className="font-display text-lg font-medium leading-snug text-ink">{listing.fullName}</h3>
            <p className="mt-0.5 text-[13.5px] text-muted">{listing.practice}</p>
          </div>
        </div>
        <dl className="mt-4 space-y-2 text-[14px] text-muted">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
            <dt className="sr-only">Location</dt>
            <dd>
              {listing.town}, {listing.region}
            </dd>
          </div>
        </dl>
        {listing.areas.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {listing.areas.slice(0, 3).map((area) => (
              <li
                key={area}
                className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20"
              >
                {area}
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/portal/messages/new?lawyer=${encodeURIComponent(listing.id)}`}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-md border border-ink/25 bg-white px-4 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink"
        >
          <MessageSquare className="size-4" aria-hidden />
          Message
        </Link>
      </div>
    </li>
  );
}
