"use client";

import { useState, useTransition } from "react";
import { verifyPaymentAction } from "@/app/actions/payment-actions";
import { Button } from "@/components/ui/button";

/** Staff action: record verification of a completed PayBay payment. */
export function VerifyPaymentButton({ paymentId, confirm }: { paymentId: string; confirm?: boolean }) {
  const [pending, startVerify] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onVerify() {
    startVerify(async () => {
      const result = await verifyPaymentAction({ paymentId, confirm });
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="gold" onClick={onVerify} disabled={pending}>
        {pending ? "Verifying…" : "Verify this payment"}
      </Button>
      {error && (
        <p className="text-[13px] font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
