import Link from "next/link";
import { requireActiveUser } from "@/lib/auth";
import {
  getApplicationById,
  getAssistanceRequest,
  getLawyerListingById,
  listPayments,
  paymentMetrics,
} from "@/lib/queries/services";
import { atLeast } from "@/lib/permissions";
import { PAYMENT_PURPOSE_LABELS, formatGhs } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { PaymentStatus } from "@/lib/types";

export const metadata = { title: "Payments" };

const STATUS_TONES: Record<PaymentStatus, BadgeTone> = {
  pending: "warning",
  paid: "success",
  failed: "danger",
  refunded: "neutral",
};

const PURPOSE_OPTIONS = Object.entries(PAYMENT_PURPOSE_LABELS);
const STATUS_OPTIONS: [PaymentStatus, string][] = [
  ["pending", "Pending"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["refunded", "Refunded"],
];

/** Small metric card used in the staff revenue header. */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-white px-5 py-4">
      <p className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
        {label}
      </p>
      <p className="mt-1.5 font-display text-[22px] font-medium text-ink">{value}</p>
    </div>
  );
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string; status?: string }>;
}) {
  const user = await requireActiveUser();
  const { purpose = "", status = "" } = await searchParams;
  const isStaff = atLeast(user, ["staff", "admin"]);

  const rows = await listPayments({
    ...(isStaff ? {} : { payerId: user.id }),
    ...(purpose ? { purpose } : {}),
    ...(status ? { status } : {}),
  });
  const metrics = isStaff ? await paymentMetrics() : null;

  /* Linked-record lookups are async in both data modes, so they are
   * resolved per row before rendering. */
  const linkedInfo: Array<{ href?: string; label: string }> = await Promise.all(
    rows.map(async (payment) => {
      let linked: { href?: string; label: string } = { label: "—" };
      if (payment.purpose === "case_filing" && payment.linkedId) {
        const application = await getApplicationById(payment.linkedId);
        if (
          application &&
          (isStaff || application.applicantId === user.id)
        ) {
          linked = {
            href: `/portal/applications/${application.id}`,
            label: application.reference,
          };
        } else {
          linked = { label: "Case application" };
        }
      } else if (payment.purpose === "featured_lawyer" && payment.linkedId) {
        const listing = await getLawyerListingById(payment.linkedId);
        linked = {
          href: "/portal/lawyer/featured",
          label: listing ? `${listing.fullName} — featured` : "Featured listing",
        };
      } else if (payment.purpose === "assistance" && payment.linkedId) {
        const request = await getAssistanceRequest(user, payment.linkedId);
        linked = { label: request ? request.reference : "Legal assistance" };
      }
      return linked;
    }),
  );

  return (
    <>
      <PageHeader
        title={isStaff ? "Payments" : "My payments"}
        intro={
          isStaff
            ? "Every PayBay transaction across the services platform — case filing fees, featured listings and legal assistance charges."
            : "Your PayBay payments for case filings, legal assistance and featured listings. Receipts are available once a payment is completed."
        }
      />

      {metrics && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Total collected" value={formatGhs(metrics.totalCollected)} />
          <Metric label="Statutory fees" value={formatGhs(metrics.statutoryCollected)} />
          <Metric label="Service charges" value={formatGhs(metrics.serviceCollected)} />
          <Metric label="Pending" value={String(metrics.pending)} />
        </div>
      )}

      {/* Server-rendered filters (works without JavaScript). */}
      <form
        method="get"
        className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white px-5 py-4"
      >
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
            Purpose
          </span>
          <select
            name="purpose"
            defaultValue={purpose}
            className="h-10 rounded-md border border-line bg-white px-3 text-[14px] text-ink focus:border-ink/40 focus:outline-none"
          >
            <option value="">All purposes</option>
            {PURPOSE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
            Status
          </span>
          <select
            name="status"
            defaultValue={status}
            className="h-10 rounded-md border border-line bg-white px-3 text-[14px] text-ink focus:border-ink/40 focus:outline-none"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-10 rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
        >
          Apply
        </button>
        {(purpose || status) && (
          <Link
            href="/portal/payments"
            className="h-10 px-2 pt-2.5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-muted hover:text-ink"
          >
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title="No payments to show"
          description={
            isStaff
              ? "No transactions match the current filters."
              : "Payments appear here once you start a PayBay checkout."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[52rem] text-left">
            <caption className="sr-only">{rows.length} payments</caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Reference", "Purpose", "Linked to", "Amount (GH₵)", "Status", "Created"].map(
                  (h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((payment, index) => {
                const linked = linkedInfo[index] ?? { label: "—" };

                return (
                  <tr
                    key={payment.id}
                    className="border-b border-line last:border-b-0 hover:bg-paper/70"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/portal/payments/${payment.id}`}
                        className="font-serif text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4"
                      >
                        {payment.reference}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-[14px] text-ink">
                      {PAYMENT_PURPOSE_LABELS[payment.purpose]}
                    </td>
                    <td className="px-5 py-3.5 text-[13.5px] text-muted">
                      {linked.href ? (
                        <Link
                          href={linked.href}
                          className="underline decoration-line underline-offset-4 hover:decoration-ink"
                        >
                          {linked.label}
                        </Link>
                      ) : (
                        linked.label
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-[14.5px] font-medium text-ink">
                        {formatGhs(payment.total)}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-muted">
                        Statutory {formatGhs(payment.statutoryFee)} · Service{" "}
                        {formatGhs(payment.serviceCharge)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONES[payment.status]}>
                        {payment.status === "paid" && !payment.verifiedAt
                          ? "Paid — awaiting verification"
                          : payment.status === "pending"
                            ? "Pending payment"
                            : payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[13.5px] text-muted">
                      {fmtDateTime(payment.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
