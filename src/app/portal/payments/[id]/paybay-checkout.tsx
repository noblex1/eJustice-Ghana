"use client";

/**
 * PayBay checkout panel for a pending payment. In live mode the payer is
 * handed off to the hosted PayBay checkout and can ask for verification
 * on return; in sandbox mode a clearly-labelled local checkout simulates
 * a successful payment so the full flow stays exercisable.
 */
import { useActionState, useState, useTransition } from "react";
import {
  confirmPayBayPaymentStateAction,
  verifyPaymentAction,
} from "@/app/actions/payment-actions";
import type { ActionState } from "@/lib/action-state";
import { Card, CardBody } from "@/components/ui/card";

export function PayBayCheckout({
  paymentId,
  checkoutUrl,
  sandbox,
}: {
  paymentId: string;
  checkoutUrl?: string;
  sandbox: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    confirmPayBayPaymentStateAction,
    {},
  );
  const [verifyState, setVerifyState] = useState<ActionState>({});
  const [verifying, startVerify] = useTransition();

  function onVerify() {
    startVerify(async () => {
      const result = await verifyPaymentAction({ paymentId });
      setVerifyState(result);
    });
  }

  return (
    <Card>
      {/* PayBay wordmark */}
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <p className="font-display text-[20px] tracking-tight text-ink">
          Pay<span className="font-bold text-gold">Bay</span>
        </p>
        <span className="font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">
          Secure checkout
        </span>
      </div>

      <CardBody>
        {sandbox ? (
          <p
            role="note"
            className="rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-[13.5px] leading-relaxed text-warning"
          >
            <strong className="font-semibold">PayBay sandbox</strong> — this is a simulated
            checkout for testing. No real charge will be made. PayBay is the exclusive payment
            provider for eJustice Ghana.
          </p>
        ) : (
          <p className="text-[14px] leading-relaxed text-muted">
            Complete your payment on the secure PayBay checkout, then return here to confirm.
            The payment is verified with PayBay before any service proceeds.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3">
          {!sandbox && checkoutUrl && (
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              Continue to PayBay ↗
            </a>
          )}

          {!sandbox && (
            <button
              type="button"
              onClick={onVerify}
              disabled={verifying}
              className="inline-flex h-10 w-fit items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper disabled:opacity-60"
            >
              {verifying ? "Verifying with PayBay…" : "I have completed the payment — verify"}
            </button>
          )}

          {sandbox && (
            <form action={action} className="flex flex-col gap-3">
              <input type="hidden" name="paymentId" value={paymentId} />
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 w-fit items-center rounded-md bg-gold px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:brightness-95 disabled:opacity-60"
              >
                {pending ? "Processing…" : "Simulate successful PayBay payment"}
              </button>
              {state.error && (
                <p className="text-[13.5px] font-medium text-danger" role="alert">
                  {state.error}
                </p>
              )}
              {state.ok && (
                <p className="text-[13.5px] font-medium text-success" role="status">
                  {state.message ?? "Payment completed."}
                </p>
              )}
            </form>
          )}

          {!sandbox && verifyState.error && (
            <p className="text-[13.5px] font-medium text-danger" role="alert">
              {verifyState.error}
            </p>
          )}
          {!sandbox && verifyState.ok && (
            <p className="text-[13.5px] font-medium text-success" role="status">
              {verifyState.message ?? "Payment verified."}
            </p>
          )}
        </div>

        <p className="mt-6 border-t border-line pt-4 text-[12.5px] leading-relaxed text-muted">
          PayBay is the exclusive payment provider for eJustice Ghana. Staff never accept cash
          or direct transfers outside a PayBay transaction.
        </p>
      </CardBody>
    </Card>
  );
}
