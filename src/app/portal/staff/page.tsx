import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { applicationMetrics, listAllApplications } from "@/lib/queries/services";
import { APPLICATION_STAGE_LABELS } from "@/lib/constants";
import type { ApplicationStage } from "@/lib/types";
import { fmtDate, fmtAmount } from "@/lib/format";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Applications queue" };

const STAGE_TONES: Record<ApplicationStage, BadgeTone> = {
  submitted: "warning",
  under_review: "gold",
  awaiting_info: "warning",
  processing: "gold",
  submitted_to_court: "ink",
  completed: "success",
  rejected: "danger",
};

const PAYMENT_TONES: Record<string, BadgeTone> = {
  unpaid: "danger",
  pending: "warning",
  paid: "success",
};

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Unpaid",
  pending: "Awaiting verification",
  paid: "Paid",
};

export default async function StaffApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; paymentStatus?: string; q?: string }>;
}) {
  await requireRole("staff", "admin");
  const filters = await searchParams;
  const rows = await listAllApplications({
    stage: filters.stage || undefined,
    paymentStatus: filters.paymentStatus || undefined,
    q: filters.q?.trim() || undefined,
  });
  const metrics = await applicationMetrics();

  const METRICS: Array<[string, number]> = [
    ["Submitted", metrics.submitted],
    ["Under review", metrics.underReview],
    ["Awaiting info", metrics.awaitingInfo],
    ["Processing", metrics.processing],
    ["Submitted to court", metrics.submittedToCourt],
    ["Unpaid", metrics.unpaid],
  ];

  const stageOptions = Object.entries(APPLICATION_STAGE_LABELS) as Array<[ApplicationStage, string]>;

  return (
    <>
      <PageHeader
        title="Applications queue"
        intro="Case applications submitted through the eJustice Ghana filing-assistance service. Review, request information, file at court and keep the applicant informed."
      />

      <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {METRICS.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-white px-4 py-3">
            <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
              {label}
            </dt>
            <dd className="mt-1 font-display text-2xl font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <form method="get" className="mb-6 grid gap-3 rounded-lg border border-line bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-stage" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Stage
          </label>
          <select
            id="f-stage"
            name="stage"
            defaultValue={filters.stage ?? ""}
            className="h-11 rounded-md border border-line bg-white px-3 text-[14px]"
          >
            <option value="">All stages</option>
            {stageOptions.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-payment" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Payment
          </label>
          <select
            id="f-payment"
            name="paymentStatus"
            defaultValue={filters.paymentStatus ?? ""}
            className="h-11 rounded-md border border-line bg-white px-3 text-[14px]"
          >
            <option value="">All payment states</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Awaiting verification</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <input
            id="f-q"
            type="search"
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Reference, applicant or title"
            className="h-11 rounded-md border border-line bg-white px-3.5 text-[14px] placeholder:text-muted/70"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
        >
          Apply filters
        </button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title="No applications match"
          description="No case applications match the current filters. Try clearing the stage, payment or search filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[880px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-paper font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                <th scope="col" className="px-4 py-3">Reference</th>
                <th scope="col" className="px-4 py-3">Case type</th>
                <th scope="col" className="px-4 py-3">Applicant</th>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Stage</th>
                <th scope="col" className="px-4 py-3">Payment</th>
                <th scope="col" className="px-4 py-3">Created</th>
                <th scope="col" className="px-4 py-3">Assigned</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ application: a, caseType, assignedStaffName }) => (
                <tr key={a.id} className="border-b border-line/60 last:border-0 align-top hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Link
                      href={`/portal/staff/applications/${a.id}`}
                      className="font-serif text-[13px] font-medium text-gold underline decoration-gold/40 underline-offset-2 hover:decoration-gold"
                    >
                      {a.reference}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted">{caseType?.name ?? a.caseTypeId}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{a.applicantName}</p>
                    <p className="mt-0.5 text-[12.5px] text-muted">{a.applicantPhone || "—"}</p>
                  </td>
                  <td className="max-w-[240px] px-4 py-3">
                    <p className="truncate font-medium text-ink">{a.title}</p>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {caseType ? `${fmtAmount(caseType.statutoryFee + caseType.serviceCharge)} total` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STAGE_TONES[a.stage]}>{APPLICATION_STAGE_LABELS[a.stage]}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={PAYMENT_TONES[a.paymentStatus] ?? "neutral"}>
                      {PAYMENT_LABELS[a.paymentStatus] ?? a.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{fmtDate(a.createdAt)}</td>
                  <td className="px-4 py-3 text-muted">{assignedStaffName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
