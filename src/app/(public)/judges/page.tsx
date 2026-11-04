import Link from "next/link";
import { Scale, MapPin, Building2 } from "lucide-react";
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
            <li key={judge.id} className="group overflow-hidden rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5">
              <div className="flex items-start gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
                  <Scale className="size-6 text-bronze" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-display text-lg font-medium leading-snug text-ink truncate">
                    {judge.title} {judge.profile?.first_name} {judge.profile?.last_name}
                  </h2>
                  <p className="mt-1 text-[13px] text-bronze font-label uppercase tracking-wider">
                    {judge.court_type}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-[14.5px] text-muted">
                {judge.court && (
                  <div className="flex items-start gap-2">
                    <Building2 className="size-4 shrink-0 text-gold mt-0.5" aria-hidden />
                    <div>
                      <dt className="sr-only">Court Assignment</dt>
                      <dd className="text-ink font-medium">{judge.court.name}</dd>
                      {judge.court.region && (
                        <dd className="text-[13px] text-muted mt-0.5">{judge.court.region}</dd>
                      )}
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

                {judge.seniority_level !== null && (
                  <div>
                    <dt className="text-[12px] text-muted">Seniority Level</dt>
                    <dd className="text-ink mt-0.5">{judge.seniority_level}</dd>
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
