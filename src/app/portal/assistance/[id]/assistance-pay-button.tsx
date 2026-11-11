"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAssistancePaymentAction } from "@/app/actions/payment-actions";

/** Pays the assistance service charge via PayBay. After the payment
 *  record is created the client is redirected to the gateway (or the
 *  pending-payment page when no hosted checkout is available). */
export function AssistancePayButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const pay = () => {
    setError(null);
    startTransition(async () => {
      const state = await createAssistancePaymentAction({ requestId });
      if (state.ok && state.values?.paymentId) {
        router.push(state.values.checkoutUrl || `/portal/payments/${state.values.paymentId}`);
      } else {
        setError(state.error ?? "Payment could not be started — try again.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={pay}
        disabled={pending}
        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-gold px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Opening PayBay…" : "Pay service charge via PayBay"}
      </button>
      {error && <p className="text-[13px] font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}
