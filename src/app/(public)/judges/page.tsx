import Link from "next/link";
import Image from "next/image";
import { Scale, MapPin, Building2, User } from "lucide-react";
import { getJudges, getCourtTypes, getRegions } from "@/lib/queries/directories";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Judges Directory - eJustice Ghana" };

export default async function JudgesPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    search?: string; 
    court_type?: string; 
    region?: string;
  }>;
}) {
  const params = await searchParams;
  const { search, court_type, region } = params;
  
  const filters: any = {};
  if (search) filters.search = search;
  if (court_type) filters.court_type = court_type;
  if (region) filters.region = region;
  
  const judges = await getJudges(filters);
  const courtTypes = await getCourtTypes();
  const regions = await getRegions();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Judges Directory
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Complete directory of the judiciary serving in Ghana's courts — from District Courts to the Supreme Court.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

      {/* Official verification sources */}
      <aside className="mb-8 rounded-xl border border-gold/25 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
          Confirm current judicial office-holders
        </p>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-text">
          This directory is a platform listing and may not reflect every
          appointment, elevation or retirement immediately. For authoritative
          records, consult the Judicial Service of Ghana&rsquo;s official{" "}
          <a
            href="https://judicial.gov.gh/index.php/about-the-judiciary/judges-and-magistrates"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            Judges and Magistrates list
          </a>
          . For a judge&rsquo;s reported decisions, see the{" "}
          <a
            href="https://ghalii.org/judges/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 transition-colors hover:text-gold"
          >
            GhaLII Judges index
          </a>{" "}
          (756 judges indexed by judicial title, court and years of judgments at
          the time of capture).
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
              placeholder="Judge name"
              className="h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
        <div>
          <label htmlFor="court_type" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Court Type
          </label>
          <select
            id="court_type"
            name="court_type"
            defaultValue={court_type ?? ""}
            className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Courts</option>
            {courtTypes.map((ct) => (
              <option key={ct} value={ct}>{ct}</option>
            ))}
          </select>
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
            <option value="">All Regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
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
          Showing {judges.length} {judges.length === 1 ? "judge" : "judges"}
          {(search || court_type || region) && " matching your filters"}
        </p>
        {(search || court_type || region) && (
          <Link href="/judges" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Clear filters
          </Link>
        )}
      </div>

      {judges.length === 0 ? (
        <EmptyState
          title="No judges found"
          description="Try adjusting your filters or search term."
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {judges.map((judge: any) => (
            <li key={judge.id} className="group overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              {/* Profile Header with Image */}
              <div className="relative h-28 bg-gradient-to-br from-ink-deep/90 via-ink-deep to-bronze-deep/30">
                <div className="absolute -bottom-10 left-6">
                  <div className="relative size-20 overflow-hidden rounded-full border-4 border-white bg-paper shadow-md">
                    {judge.photo_url ? (
                      <Image
                        src={judge.photo_url}
                        alt={judge.full_name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-gradient-to-br from-ink/10 to-bronze/10">
                        <Scale className="size-9 text-bronze/60" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
                  <span className="font-label text-[10px] font-medium uppercase tracking-wider text-bronze">
                    {judge.court_type}
                  </span>
                </div>
              </div>

              {/* Profile Content */}
              <div className="px-6 pb-6 pt-14">
                <h2 className="font-display text-lg font-medium leading-snug text-ink">
                  {judge.title} {judge.full_name}
                </h2>

                <dl className="mt-5 space-y-3 text-[14.5px] text-muted">
                  {judge.region && (
                    <div className="flex items-start gap-2">
                      <MapPin className="size-4 shrink-0 text-gold mt-0.5" aria-hidden />
                      <div>
                        <dt className="sr-only">Region</dt>
                        <dd className="text-ink font-medium">{judge.region}</dd>
                      </div>
                    </div>
                  )}
                  
                  {judge.appointment_date && (
                    <div>
                      <dt className="text-[12px] text-muted">Appointed</dt>
                      <dd className="text-ink mt-0.5">
                        {new Date(judge.appointment_date).toLocaleDateString('en-GB', { 
                          year: 'numeric', 
                          month: 'long',
                          day: 'numeric'
                        })}
                      </dd>
                    </div>
                  )}

                  {judge.specializations && judge.specializations.length > 0 && (
                    <div>
                      <dt className="text-[12px] text-muted">Specializations</dt>
                      <dd className="text-ink mt-1 flex flex-wrap gap-1.5">
                        {judge.specializations.slice(0, 3).map((spec: string) => (
                          <span key={spec} className="rounded-full bg-bronze/10 px-2.5 py-0.5 text-[11.5px] text-bronze">
                            {spec}
                          </span>
                        ))}
                      </dd>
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
