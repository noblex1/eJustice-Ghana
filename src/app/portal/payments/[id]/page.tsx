import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { getPayment, getApplicationById, getCaseType } from "@/lib/queries/services";
import { atLeast } from "@/lib/permissions";
import { PAYMENT_PURPOSE_LABELS, formatGhs } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";
import { BackLink } from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { isPayBayConfigured } from "@/lib/paybay";
import { PayBayCheckout } from "./paybay-checkout";
import { PrintReceiptButton } from "./print-receipt-button";
import { VerifyPaymentButton } from "./verify-payment-button";

export const metadata = { title: "Payment" };

/** Minimal print styles: strip chrome and flatten cards onto paper. */
const PRINT_CSS = `
@media print {
  .no-print { display: none !important; }
  body { background: #fff !important; }
  .print-flat { border: none !important; box-shadow: none !important; }
  a { text-decoration: none !important; color: inherit !important; }
}
`;

/** One amount line of the fee breakdown table. */
function FeeRow({ label, note, amount, total }: { label: string; note?: string; amount: number; total?: boolean }) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-b-0 ${
        total ? "border-t-2 border-t-ink/20" : ""
      }`}
    >
      <div>
        <p className={`text-[14.5px] ${total ? "font-semibold text-ink" : "text-ink"}`}>{label}</p>
        {note && <p className="mt-0.5 text-[12.5px] text-muted">{note}</p>}
      </div>
      <p className={`whitespace-nowrap text-[15px] ${total ? "font-semibold text-ink" : "text-ink"}`}>
        {formatGhs(amount)}
      </p>
    </div>
  );
}

export default async function PaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const payment = await getPayment(id);
  if (!payment) notFound();

  const isStaff = atLeast(user, ["staff", "admin"]);
  if (payment.payerId !== user.id && !isStaff) notFound();

  const caseType = payment.caseTypeId ? await getCaseType(payment.caseTypeId) : undefined;
  const application =
    payment.purpose === "case_filing" && payment.linkedId
      ? await getApplicationById(payment.linkedId)
      : undefined;
  const sandbox = !isPayBayConfigured() || !payment.checkoutUrl;
  const isPaid = payment.status === "paid";

  return (
    <>
      <style>{PRINT_CSS}</style>

      <BackLink href="/portal/payments" label={isStaff ? "All payments" : "My payments"} />

      <header className="mt-4 flex flex-wrap items-center gap-3">
        <p className="font-serif text-[15px] font-medium tracking-wide text-gold">
          {payment.reference}
        </p>
        <Badge tone={isPaid ? "success" : payment.status === "pending" ? "warning" : "danger"}>
          {isPaid ? "Paid" : payment.status === "pending" ? "Pending payment" : payment.status}
        </Badge>
        <Badge tone="neutral">{PAYMENT_PURPOSE_LABELS[payment.purpose]}</Badge>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        {/* Breakdown / receipt column */}
        <Card className="print-flat">
          <CardHeader>
            <CardTitle>{isPaid ? "Official receipt" : "Fee breakdown"}</CardTitle>
          </CardHeader>
          <CardBody>
            <dl className="grid gap-x-10 gap-y-2 text-sm text-muted sm:grid-cols-2">
              <div className="flex gap-2">
                <dt className="font-medium text-ink">Payer:</dt>
                <dd>{payment.payerName}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-ink">Created:</dt>
                <dd>{fmtDateTime(payment.createdAt)}</dd>
              </div>
              {isPaid && (
                <>
                  <div className="flex gap-2">
                    <dt className="font-medium text-ink">Receipt no.:</dt>
                    <dd className="font-medium">{payment.receiptNumber ?? "—"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-ink">PayBay ref.:</dt>
                    <dd className="font-mono text-[13px]">{payment.paybayReference ?? "—"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-ink">Paid:</dt>
                    <dd>{payment.paidAt ? fmtDateTime(payment.paidAt) : "—"}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-ink">Verified by:</dt>
                    <dd>
                      {payment.verifiedByName
                        ? `${payment.verifiedByName}${payment.verifiedAt ? ` on ${fmtDateTime(payment.verifiedAt)}` : ""}`
                        : "Not yet verified"}
                    </dd>
                  </div>
                </>
              )}
              {application && (
                <div className="flex gap-2 sm:col-span-2">
                  <dt className="font-medium text-ink">Application:</dt>
                  <dd>
                    <Link
                      href={`/portal/applications/${application.id}`}
                      className="underline decoration-gold underline-offset-4"
                    >
                      {application.reference}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6">
              {payment.purpose === "case_filing" && payment.statutoryFee > 0 && (
                <FeeRow
                  label="Statutory court filing fee"
                  note={caseType ? `${caseType.name} — official fee schedule` : "Official fee schedule"}
                  amount={payment.statutoryFee}
                />
              )}
              <FeeRow
                label="eJustice Ghana service charge"
                note="Filing assistance and case handling by our service team"
                amount={payment.serviceCharge}
              />
              <FeeRow label="Total" amount={payment.total} total />
            </div>

            <p className="mt-5 text-[13px] leading-relaxed text-muted">
              All amounts are in Ghana Cedis (GH₵). Payments are processed exclusively through
              PayBay, the official payment provider for eJustice Ghana.
            </p>
          </CardBody>
        </Card>

        {/* Action column */}
        <div className="no-print">
          {!isPaid ? (
            <PayBayCheckout
              paymentId={payment.id}
              checkoutUrl={payment.checkoutUrl}
              sandbox={sandbox}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <Card>
                <CardBody>
                  <CardTitle>Payment complete</CardTitle>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    {payment.verifiedAt
                      ? "This transaction has been verified and recorded."
                      : "Thank you — the payment has been recorded."}{" "}
                    Keep the receipt for your records.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <PrintReceiptButton />
                    {isStaff && !payment.verifiedAt && (
                      <VerifyPaymentButton paymentId={payment.id} confirm />
                    )}
                  </div>
                </CardBody>
              </Card>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
