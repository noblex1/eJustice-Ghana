import Link from "next/link";
import { MapPin, Search } from "lucide-react";
import { listCourts } from "@/lib/queries";
import { COURT_TYPES, REGIONS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/ui/demo-notice";

export const metadata = { title: "Court directory" };

export default async function CourtsPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; type?: string; q?: string }>;
}) {
  const { region, type, q } = await searchParams;
  const courts = listCourts({ region, type, q });

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
      <PageHeader
        kicker="Public portal"
        title="Court directory"
        intro="Find courts by region, district and type. Filings and hearings appear in the secure portal once you sign in."
      />
      <DemoNotice className="mb-10" />

      {/* Filters */}
      <form className="mb-8 grid gap-4 rounded-lg border border-line bg-white p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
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
              placeholder="Court or district name"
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
              {COURT_TYPES.map((t) => (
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

      <p className="mb-4 text-sm text-muted">
        Showing {courts.length} {courts.length === 1 ? "court" : "courts"}
        {(region || type || q) && (
          <> — <Link href="/courts" className="underline decoration-gold underline-offset-4">clear filters</Link></>
        )}
      </p>

      {courts.length === 0 ? (
        <EmptyState
          title="No courts match those filters"
          description="Try a different region, court type or search term."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {courts.map((c) => (
            <li key={c.id} className="rounded-lg border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,31,58,0.05)] transition-colors hover:border-ink/25">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl font-medium text-ink">{c.name}</h2>
                <Badge tone="ink">{c.type}</Badge>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="size-3.5" aria-hidden />
                {c.district}, {c.region} Region
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
