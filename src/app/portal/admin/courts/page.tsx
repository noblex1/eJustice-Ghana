import { requireRole } from "@/lib/auth";
import { listCourts } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { CourtForm } from "./court-form";

export const metadata = { title: "Court directory" };

export default async function AdminCourtsPage() {
  await requireRole("admin");
  const courts = await listCourts();

  return (
    <>
      <PageHeader
        kicker="Administration"
        title="Court directory"
        intro="Structured court records shown on the public directory. Edit only from authorised data — pending official directory data, seeded records stay clearly labelled as demo."
      />

      <div className="rounded-lg border border-line bg-white p-6">
        <h2 className="font-label text-[12px] font-semibold uppercase tracking-[0.12em] text-ink">
          Add a court
        </h2>
        <div className="mt-4">
          <CourtForm />
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-label text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted">
        Existing courts ({courts.length})
      </h2>
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
        {courts.map((c) => (
          <li key={c.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-medium text-ink">{c.name}</p>
                <p className="text-[13px] text-muted">{c.district}, {c.region} Region</p>
              </div>
              <Badge tone="neutral">{c.type}</Badge>
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer font-label text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Edit
              </summary>
              <div className="mt-3">
                <CourtForm court={c} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
