/**
 * Client case-applications tracker (§2) — the signed-in client's own
 * applications with stage, payment status and last activity.
 */
import Link from "next/link";
import { requireActiveUser } from "@/lib/auth";
import { listApplicationsForUser } from "@/lib/queries/services";
import { fmtDate } from "@/lib/format";
import { APPLICATION_STAGE_LABELS } from "@/lib/constants";
import type { ApplicationStage, ApplicationPaymentStatus } from "@/lib/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Case applications" };

const STAGE_TONES: Record<ApplicationStage, BadgeTone> = {
  submitted: "gold",
  under_review: "gold",
  awaiting_info: "warning",
  processing: "ink",
  submitted_to_court: "ink",
  completed: "success",
  rejected: "danger",
};

const PAYMENT_TONES: Record<ApplicationPaymentStatus, BadgeTone> = {
  unpaid: "warning",
  pending: "warning",
  paid: "success",
};

const PAYMENT_LABELS: Record<ApplicationPaymentStatus, string> = {
  unpaid: "Unpaid",
  pending: "Payment pending",
  paid: "Paid",
};

export default async function ApplicationsPage() {
  const user = await requireActiveUser();
  const rows = await listApplicationsForUser(user.id);

  return (
    <>
      <PageHeader
        title="Case applications"
        intro="Applications you have submitted to eJustice Ghana. The matter becomes an official court case once the court accepts the filing."
        actions={
          <Link
            href="/portal/case-filing"
            className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
          >
            New application
          </Link>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Start your first case application online — no office visit required."
          action={
            <Link
              href="/portal/case-filing"
              className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              Browse case types
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <table className="w-full text-left">
            <caption className="sr-only">{rows.length} case applications with stage and payment status</caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Reference", "Case type", "Title", "Stage", "Payment", "Last update"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ application, caseType }) => (
                <tr key={application.id} className="border-b border-line last:border-b-0 hover:bg-paper/70">
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/portal/applications/${application.id}`}
                      className="font-serif text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4"
                    >
                      {application.reference}
                    </Link>
                  </td>
                  <td className="max-w-[14rem] px-5 py-3.5 text-[13.5px] text-muted">
                    <span className="line-clamp-1">{caseType?.name ?? "—"}</span>
                  </td>
                  <td className="max-w-[16rem] px-5 py-3.5 text-[14.5px] text-ink">
                    <span className="line-clamp-1 font-medium">{application.title}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={STAGE_TONES[application.stage]}>
                      {APPLICATION_STAGE_LABELS[application.stage]}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={PAYMENT_TONES[application.paymentStatus]}>
                      {PAYMENT_LABELS[application.paymentStatus]}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-[13.5px] text-muted">{fmtDate(application.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
