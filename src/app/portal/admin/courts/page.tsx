import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listCourts } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { COURT_LEVEL_META, groupCourtsByLevel } from "@/lib/court-levels";
import { CourtForm } from "./court-form";

export const metadata = { title: "Courts & levels" };

export default async function AdminCourtsPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  await requireRole("admin");
  const { level } = await searchParams;
  const courts = await listCourts();
  const groups = groupCourtsByLevel(
    level ? courts.filter((c) => c.type === level) : courts,
  );

  return (
    <>
      <PageHeader
        title="Courts & levels"
        intro="Every court record belongs to one of the five levels. Individual courts keep their own name, location and registry staff — courts of the same level are never merged into one."
      />

      <div className="rounded-lg border border-line bg-white p-6">
        <h2 className="font-label text-[12px] font-medium uppercase tracking-[0.12em] text-ink">
          Add a court
        </h2>
        <p className="mt-1 text-[13px] text-muted">
          Choose the level first; the registry name, region and district identify the
          individual court.
        </p>
        <div className="mt-4">
          <CourtForm />
        </div>
      </div>

      <form className="mt-8 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
          Filter by level
          <select
            name="level"
            defaultValue={level ?? ""}
            className="h-10 w-64 rounded-md border border-line bg-white px-2.5 text-[13.5px] normal-case tracking-normal text-ink"
          >
            <option value="">All levels</option>
            {Object.values(COURT_LEVEL_META).map((meta) => (
              <option key={meta.label} value={meta.label}>
                {meta.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-10 rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
        >
          Apply
        </button>
        {level && (
          <Link href="/portal/admin/courts" className="text-[13px] font-medium text-ink underline decoration-gold underline-offset-4">
            Clear filter
          </Link>
        )}
      </form>

      <div className="mt-8 flex flex-col gap-8">
        {groups
          .filter((group) => group.courts.length > 0)
          .map((group) => (
            <section key={group.level}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
                <h2 className="font-display text-lg font-medium text-ink">
                  {group.meta.label}
                  <span className="ml-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {group.courts.length} {group.courts.length === 1 ? "court" : "courts"}
                  </span>
                </h2>
                <p className="text-[12px] text-muted">
                  {group.meta.judicialTitle} · {group.meta.registrarTitle}
                </p>
              </div>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
                {group.courts.map((c) => (
                  <li key={c.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[15px] font-medium text-ink">{c.name}</p>
                        <p className="text-[13px] text-muted">{c.district}, {c.region} Region</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="ink">{c.type}</Badge>
                        <Link
                          href={`/portal/admin/courts/${c.id}`}
                          className="rounded-md border border-line px-3 py-1.5 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/40"
                        >
                          Manage
                        </Link>
                      </div>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
                        Edit details
                      </summary>
                      <div className="mt-3">
                        <CourtForm court={c} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </>
  );
}
