/**
 * PayBay — the exclusive payment gateway for eJustice Ghana services.
 *
 * PayBay is the organisation's own payment application. All service
 * payments (case filing fees, featured lawyer listings, legal
 * assistance charges) are collected through PayBay only.
 *
 * Integration model (keep this file the single integration point):
 *
 *   1. Set PAYBAY_API_URL and PAYBAY_API_KEY in .env.local once the
 *      PayBay merchant API is live.
 *   2. createCheckout() POSTs the transaction to PayBay and returns the
 *      hosted checkout URL plus PayBay's own transaction reference.
 *   3. PayBay calls PAYBAY_CALLBACK_URL (or the merchant dashboard is
 *      checked by staff); verifyPayment() confirms a transaction by
 *      its reference before any service proceeds.
 *   4. Until the credentials exist the module runs in SANDBOX mode: a
 *      clearly-labelled local checkout is used so the full flow (pay →
 *      receipt → staff verification) can be exercised end-to-end.
 *      Sandbox records are marked with the "PBY-SBX-" reference prefix
 *      and every sandbox screen states that it is not a real charge.
 */
import "server-only";

export interface PayBayCheckoutInput {
  /** Platform payment reference (e.g. EGP-2026-000012). */
  reference: string;
  totalGhs: number;
  description: string;
  payer: { name: string; email: string };
  /** Absolute URL PayBay returns the payer to after payment. */
  callbackUrl: string;
}

export interface PayBayCheckoutResult {
  ok: boolean;
  /** PayBay transaction reference. */
  paybayReference: string;
  /** Where to send the payer to complete payment. */
  checkoutUrl: string;
  sandbox: boolean;
  error?: string;
}

export interface PayBayVerifyResult {
  ok: boolean;
  paid: boolean;
  paybayReference?: string;
  paidAt?: string;
  sandbox: boolean;
  error?: string;
}

export function isPayBayConfigured(): boolean {
  return !!(
    process.env.PAYBAY_API_URL &&
    process.env.PAYBAY_API_KEY
  );
}

/** Sandbox reference prefix — used to flag demo transactions. */
export const SANDBOX_PREFIX = "PBY-SBX-";

/**
 * Create a PayBay checkout for a payment. In live mode this is the
 * merchant "create transaction" call; adapt the request/response shape
 * here if the final PayBay API differs.
 */
export async function createCheckout(input: PayBayCheckoutInput): Promise<PayBayCheckoutResult> {
  if (isPayBayConfigured()) {
    try {
      const res = await fetch(`${process.env.PAYBAY_API_URL!.replace(/\/$/, "")}/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.PAYBAY_API_KEY}`,
        },
        body: JSON.stringify({
          amount: input.totalGhs,
          currency: "GHS",
          reference: input.reference,
          description: input.description,
          customer: { name: input.payer.name, email: input.payer.email },
          callback_url: input.callbackUrl,
        }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        checkout_url?: string;
        reference?: string;
        id?: string;
        message?: string;
      };
      if (!res.ok || !data.checkout_url) {
        return {
          ok: false,
          paybayReference: "",
          checkoutUrl: "",
          sandbox: false,
          error: data.message ?? "PayBay could not create the checkout. Try again.",
        };
      }
      return {
        ok: true,
        paybayReference: data.reference ?? data.id ?? input.reference,
        checkoutUrl: data.checkout_url,
        sandbox: false,
      };
    } catch (err) {
      console.error("[paybay] checkout failed:", err);
      return {
        ok: false,
        paybayReference: "",
        checkoutUrl: "",
        sandbox: false,
        error: "PayBay is unreachable right now. Please try again shortly.",
      };
    }
  }

  /* SANDBOX — no credentials configured. The payer completes a local,
   * clearly-labelled checkout so the flow is fully exercisable. */
  return {
    ok: true,
    paybayReference: `${SANDBOX_PREFIX}${Date.now().toString(36).toUpperCase()}`,
    checkoutUrl: "",
    sandbox: true,
  };
}

/**
 * Verify a PayBay transaction. In live mode this queries the merchant
 * transaction-status endpoint; in sandbox mode a transaction is
 * confirmed by staff/client action on the local checkout page.
 */
export async function verifyPayment(paybayReference: string): Promise<PayBayVerifyResult> {
  if (isPayBayConfigured()) {
    try {
      const res = await fetch(
        `${process.env.PAYBAY_API_URL!.replace(/\/$/, "")}/transactions/${encodeURIComponent(paybayReference)}`,
        {
          headers: { Authorization: `Bearer ${process.env.PAYBAY_API_KEY}` },
          cache: "no-store",
        },
      );
      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        paid_at?: string;
        message?: string;
      };
      if (!res.ok) {
        return { ok: false, paid: false, sandbox: false, error: data.message ?? "Could not verify the transaction." };
      }
      const paid = ["paid", "success", "successful", "completed"].includes(
        (data.status ?? "").toLowerCase(),
      );
      return {
        ok: true,
        paid,
        paybayReference,
        paidAt: data.paid_at,
        sandbox: false,
      };
    } catch (err) {
      console.error("[paybay] verification failed:", err);
      return { ok: false, paid: false, sandbox: false, error: "PayBay is unreachable right now." };
    }
  }
  return { ok: true, paid: false, sandbox: true };
}

/** Sequential receipt numbers, e.g. RCP-2026-000041. */
export function receiptNumber(sequence: number): string {
  return `RCP-${new Date().getFullYear()}-${String(sequence).padStart(6, "0")}`;
}

/** Human-readable payment reference, e.g. EGP-2026-000012. */
export function paymentReference(sequence: number): string {
  return `EGP-${new Date().getFullYear()}-${String(sequence).padStart(6, "0")}`;
}
