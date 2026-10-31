import { requireRole } from "@/lib/auth";
import { listAuditEvents } from "@/lib/queries";
import { fmtShortDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Audit log" };

export default async function AdminAuditPage() {
  await requireRole("admin");
  const events = await listAuditEvents();

  return (
    <>
      <PageHeader
        kicker="Administration"
        title="Audit log"
        intro="Append-only record of role changes, case decisions, document operations and hearing updates (most recent 100)."
      />
      <div className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Audit events, most recent first</caption>
          <thead>
            <tr className="border-b border-line bg-paper-shade/60">
              {["When", "Actor", "Action", "Target", "Detail"].map((h) => (
                <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-line last:border-b-0">
                <td className="whitespace-nowrap px-5 py-3 text-[13px] text-muted">{fmtShortDateTime(e.at)}</td>
                <td className="px-5 py-3 text-[13.5px] text-ink">{e.actorLabel}</td>
                <td className="px-5 py-3">
                  <Badge tone="neutral">{e.action}</Badge>
                </td>
                <td className="px-5 py-3 text-[13px] text-muted">{e.targetType} · {e.targetId.slice(0, 40)}</td>
                <td className="max-w-72 px-5 py-3 text-[13px] text-muted">
                  <span className="line-clamp-2">{e.detail ?? "—"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
