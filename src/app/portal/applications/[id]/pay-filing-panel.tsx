"use client";

/**
 * PayBay payment trigger for case-filing fees (§5). Calls the payment
 * action and redirects to the gateway checkout (or the payment record
 * page when no checkout URL is returned — e.g. sandbox mode).
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCaseFilingPaymentAction } from "@/app/actions/payment-actions";
import { Button } from "@/components/ui/button";

export function PayFilingPanel({
  applicationId,
  reference,
}: {
  applicationId: string;
  reference: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function startPayment() {
    setError(null);
    startTransition(async () => {
      const result = await createCaseFilingPaymentAction({ applicationId });
      if (result.ok && result.values) {
        const checkoutUrl = result.values.checkoutUrl;
        const paymentId = result.values.paymentId;
        router.push(checkoutUrl || `/portal/payments/${paymentId}`);
      } else {
        setError(result.error ?? "The payment could not be started. Try again.");
      }
    });
  }

  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">
        Filing fees for {reference} are collected via PayBay — the statutory court
        fee plus the eJustice Ghana service charge, as shown below.
      </p>
      <div className="mt-4">
        <Button variant="gold" onClick={startPayment} disabled={pending}>
          {pending ? "Starting payment…" : "Pay filing fees via PayBay"}
        </Button>
      </div>
      {error && (
        <p className="mt-3 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
