import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listAssistanceRequestsForUser } from "@/lib/queries/services";
import { ASSISTANCE_STAGE_LABELS } from "@/lib/constants";
import { fmtDate } from "@/lib/format";
import type { AssistanceStage } from "@/lib/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Legal assistance" };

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

export default async function AssistancePage() {
  const user = await requireRole("party", "lawyer", "admin");
  const requests = await listAssistanceRequestsForUser(user.id);

  return (
    <>
      <PageHeader
        title="Legal assistance"
        intro="Ask eJustice Ghana to help you find the right legal help. Our team reviews each request, proposes a suitable verified lawyer and supports the engagement."
        actions={
          <Link
            href="/portal/assistance/new"
            className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
          >
            Request legal assistance
          </Link>
        }
      />

      {requests.length === 0 ? (
        <EmptyState
          title="No assistance requests yet"
          description="Describe what you need help with and our team will propose a suitable verified lawyer."
          action={
            <Link
              href="/portal/assistance/new"
              className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              Request legal assistance
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <table className="w-full text-left">
            <caption className="sr-only">Your legal assistance requests</caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Reference", "Area", "Urgency", "Status", "Opened"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-b-0 hover:bg-paper/70">
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/portal/assistance/${r.id}`}
                      className="font-serif text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4"
                    >
                      {r.reference}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-[13.5px] text-ink">{r.areaOfPractice ?? "—"}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={r.urgency === "urgent" ? "danger" : "neutral"}>
                      {r.urgency === "urgent" ? "Urgent" : "Normal"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={stageTone(r.stage)}>{ASSISTANCE_STAGE_LABELS[r.stage]}</Badge>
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
