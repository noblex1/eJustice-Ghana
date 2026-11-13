import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listAllAssistanceRequests, servicesMetrics } from "@/lib/queries/services";
import { ASSISTANCE_STAGE_LABELS, formatGhs } from "@/lib/constants";
import { fmtDate } from "@/lib/format";
import type { AssistanceStage } from "@/lib/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Assistance requests" };

function stageTone(stage: AssistanceStage): BadgeTone {
  switch (stage) {
    case "submitted":
    case "under_review":
      return "warning";
    case "lawyer_proposed":
    case "in_progress":
      return "gold";
    case "matched":
    case "completed":
      return "success";
    case "rejected":
      return "danger";
  }
}

export default async function StaffAssistancePage() {
  await requireRole("staff", "admin");
  const requests = await listAllAssistanceRequests(); // oldest first — the queue order
  const metrics = await servicesMetrics();

  return (
    <>
      <PageHeader
        title="Assistance requests"
        intro="Every request for legal assistance, oldest first. Review the description, propose a verified lawyer and keep the client informed at each stage."
        actions={
          <Badge tone="ink">
            {metrics.assistance.open} open · {metrics.assistance.total} total
          </Badge>
        }
      />

      {requests.length === 0 ? (
        <EmptyState
          title="No assistance requests"
          description="Client requests will appear here as soon as they are submitted."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[64rem] text-left">
            <caption className="sr-only">Legal assistance processing queue</caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Reference", "Client", "Area", "Region", "Urgency", "Status", "Charge", "Opened"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-b-0 hover:bg-paper/70">
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <Link
                      href={`/portal/staff/assistance/${r.id}`}
                      className="font-serif text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4"
                    >
                      {r.reference}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-[13.5px] text-ink">
                    <span className="font-medium">{r.clientName}</span>
                    {r.clientPhone && (
                      <span className="block text-[12.5px] text-muted">{r.clientPhone}</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-[13.5px] text-ink">{r.areaOfPractice ?? "—"}</td>
                  <td className="px-5 py-3.5 text-[13.5px] text-muted">{r.region ?? "—"}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={r.urgency === "urgent" ? "danger" : "neutral"}>
                      {r.urgency === "urgent" ? "Urgent" : "Normal"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={stageTone(r.stage)}>{ASSISTANCE_STAGE_LABELS[r.stage]}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-[13.5px] text-ink">
                    {r.serviceCharge > 0 ? formatGhs(r.serviceCharge) : "—"}
                    <span className={`ml-1 text-[12px] ${r.paymentStatus === "paid" ? "text-success" : "text-muted"}`}>
                      {r.paymentStatus}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-[13.5px] text-muted">{fmtDate(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
