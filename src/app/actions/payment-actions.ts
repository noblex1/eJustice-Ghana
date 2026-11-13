"use server";

/**
 * PayBay payment actions (§5). PayBay is the exclusive payment provider
 * for eJustice Ghana — all service charges (case filing fees, featured
 * lawyer listings, legal assistance) are collected through it.
 *
 * Flow: create a pending Payment with a platform reference (EGP-…),
 * open a PayBay checkout, then confirm/verify — which stamps the receipt
 * number and applies the linked record's effects (application timeline,
 * featured window, assistance request).
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes every store
 * mutation through src/lib/supabase/services-db.ts (0010/0011 schema);
 * otherwise the demo JSON store is used. Permission checks, Zod
 * validation and the PayBay gateway interaction are shared by both.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import type { DemoDB } from "@/lib/demo/seed";
import { canProcessApplications, PermissionError } from "@/lib/permissions";
import { notifyMany, writeAudit } from "@/lib/audit";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getApplicationByIdSb,
  getAssistanceRequestSb,
  getCaseTypeSb,
  getLawyerListingSb,
  getPaymentSb,
  getServiceConfigSb,
  insertApplicationEventSb,
  insertPaymentSb,
  listStaffProfilesSb,
  nextPaymentReferenceSb,
  setLawyerFeaturedSb,
  updateApplicationSb,
  updateAssistanceRequestSb,
  updatePaymentSb,
} from "@/lib/supabase/services-db";
import {
  createCheckout,
  isPayBayConfigured,
  paymentReference,
  receiptNumber,
  SANDBOX_PREFIX,
  verifyPayment,
} from "@/lib/paybay";
import type { ActionState } from "@/lib/action-state";
import type { Payment, Profile } from "@/lib/types";
import { formatGhs } from "@/lib/constants";

const idSchema = z.string().min(1, "A valid reference is required.");

const applicationSchema = z.object({ applicationId: idSchema });
const lawyerSchema = z.object({ lawyerId: idSchema });
const requestSchema = z.object({ requestId: idSchema });
const confirmSchema = z.object({ paymentId: idSchema });
const verifySchema = z.object({
  paymentId: idSchema,
  /** Staff manual confirmation of an external PayBay transfer. */
  confirm: z.boolean().optional(),
});

/** Absolute site URL used as the PayBay callback base. */
function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/** Unique receipt number derived from the (unique) platform reference. */
function receiptFor(payment: Pick<Payment, "reference">, fallbackSequence: number): string {
  return receiptNumber(Number(payment.reference.replace(/\D/g, "").slice(-6)) || fallbackSequence);
}

type SeedResult =
  | { ok: false; error: string }
  | {
      ok: true;
      paymentId: string;
      reference: string;
      total: number;
      description: string;
      payer: { name: string; email: string };
      linkedId?: string;
    };

/**
 * Opens the PayBay checkout for a freshly-created pending payment and
 * stores the transaction reference + hosted checkout URL on it.
 */
async function runCheckout(
  seed: Extract<SeedResult, { ok: true }>,
): Promise<{ ok: boolean; checkoutUrl: string; sandbox: boolean; error?: string }> {
  const result = await createCheckout({
    reference: seed.reference,
    totalGhs: seed.total,
    description: seed.description,
    payer: seed.payer,
    callbackUrl: `${siteUrl()}/portal/payments/${seed.paymentId}`,
  });

  if (!result.ok) {
    // The checkout could not be opened — park the payment as failed so
    // the linked record does not sit on "pending" forever.
    if (isSupabaseDataMode()) {
      const payment = await getPaymentSb(seed.paymentId);
      if (payment && payment.status === "pending") {
        await updatePaymentSb(payment.id, { status: "failed" });
      }
    } else {
      withDB((db) => {
        const payment = db.payments.find((p) => p.id === seed.paymentId);
        if (payment && payment.status === "pending") {
          payment.status = "failed";
          payment.updatedAt = new Date().toISOString();
        }
      });
    }
    return { ok: false, checkoutUrl: "", sandbox: false, error: result.error ?? "PayBay could not start the checkout. Please try again." };
  }

  if (isSupabaseDataMode()) {
    await updatePaymentSb(seed.paymentId, {
      paybayReference: result.paybayReference,
      // Sandbox mode: the local checkout page on this payment handles it.
      ...(result.sandbox ? {} : { checkoutUrl: result.checkoutUrl }),
    });
  } else {
    withDB((db) => {
      const payment = db.payments.find((p) => p.id === seed.paymentId);
      if (payment) {
        payment.paybayReference = result.paybayReference;
        // Sandbox mode: the local checkout page on this payment handles it.
        if (!result.sandbox) payment.checkoutUrl = result.checkoutUrl;
        payment.updatedAt = new Date().toISOString();
      }
    });
  }
  return { ok: true, checkoutUrl: result.checkoutUrl, sandbox: result.sandbox };
}

function revalidateForPayment(payment: { id: string; purpose: Payment["purpose"]; linkedId?: string }): void {
  revalidatePath("/portal/payments");
  revalidatePath(`/portal/payments/${payment.id}`);
  if (payment.purpose === "case_filing" && payment.linkedId) {
    revalidatePath(`/portal/applications/${payment.linkedId}`);
    revalidatePath("/portal/applications");
  } else if (payment.purpose === "featured_lawyer") {
    revalidatePath("/portal/lawyer/featured");
    revalidatePath("/lawyers");
  } else if (payment.purpose === "assistance") {
    revalidatePath("/portal/assistance");
  }
}

/**
 * Effects applied once a payment is marked paid: the linked record's
 * payment status, timeline event / promotion window and the staff
 * notifications. Called inside the caller's `withDB` transaction.
 */
function applyPaymentEffects(db: DemoDB, payment: Payment, actor: Profile): void {
  const now = payment.paidAt ?? new Date().toISOString();
  switch (payment.purpose) {
    case "case_filing": {
      const application = db.applications.find((a) => a.id === payment.linkedId);
      if (!application) break;
      application.paymentStatus = "paid";
      application.updatedAt = now;
      db.applicationEvents.push({
        id: `ape-${crypto.randomUUID().slice(0, 12)}`,
        applicationId: application.id,
        type: "payment",
        label: "Payment received",
        detail: `Filing fees paid via PayBay — ${formatGhs(payment.total)}.`,
        actorId: actor.id,
        actorLabel: actor.fullName,
        visibleToClient: true,
        at: now,
      });
      notifyMany(
        db.profiles
          .filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
          .map((p) => p.id),
        "Payment received",
        `${application.reference}: filing fees (${formatGhs(payment.total)}) received via PayBay.`,
        `/portal/applications/${application.id}`,
      );
      break;
    }
    case "featured_lawyer": {
      const listing = db.lawyers.find((l) => l.id === payment.linkedId);
      if (!listing) break;
      const config = db.serviceConfig;
      const days =
        Number(payment.metadata?.days ?? "") || config.featuredDurationDays;
      // An already-active featured window is extended from its end.
      const base =
        listing.featuredUntil && listing.featuredUntil > now
          ? new Date(listing.featuredUntil)
          : new Date(now);
      base.setDate(base.getDate() + days);
      listing.featuredUntil = base.toISOString();
      listing.featuredPaymentId = payment.id;
      notifyMany(
        db.profiles
          .filter((p) => p.role === "admin" && p.status === "active")
          .map((p) => p.id),
        "Featured listing paid",
        `${listing.fullName} paid ${formatGhs(payment.total)} for a ${days}-day featured listing via PayBay.`,
        "/portal/admin/directory",
      );
      break;
    }
    case "assistance": {
      const request = db.assistanceRequests.find((r) => r.id === payment.linkedId);
      if (!request) break;
      request.paymentStatus = "paid";
      request.paymentId = payment.id;
      request.updatedAt = now;
      notifyMany(
        db.profiles
          .filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
          .map((p) => p.id),
        "Assistance payment received",
        `${request.reference}: the service charge (${formatGhs(payment.total)}) was received via PayBay.`,
        "/portal/assistance",
      );
      break;
    }
  }
}

/**
 * Supabase counterpart of {@link applyPaymentEffects} — same effects,
 * same events, same notifications, via the services-db data layer.
 */
async function applyPaymentEffectsSb(payment: Payment, actor: Profile): Promise<void> {
  const now = payment.paidAt ?? new Date().toISOString();
  switch (payment.purpose) {
    case "case_filing": {
      const application = payment.linkedId
        ? await getApplicationByIdSb(payment.linkedId)
        : undefined;
      if (!application) break;
      await updateApplicationSb(application.id, { paymentStatus: "paid" });
      await insertApplicationEventSb({
        applicationId: application.id,
        type: "payment",
        label: "Payment received",
        detail: `Filing fees paid via PayBay — ${formatGhs(payment.total)}.`,
        actorId: actor.id,
        actorLabel: actor.fullName,
        visibleToClient: true,
      });
      notifyMany(
        (await listStaffProfilesSb()).map((p) => p.id),
        "Payment received",
        `${application.reference}: filing fees (${formatGhs(payment.total)}) received via PayBay.`,
        `/portal/applications/${application.id}`,
      );
      break;
    }
    case "featured_lawyer": {
      const listing = payment.linkedId
        ? await getLawyerListingSb(payment.linkedId)
        : undefined;
      if (!listing) break;
      const config = await getServiceConfigSb();
      const days =
        Number(payment.metadata?.days ?? "") || config.featuredDurationDays;
      // An already-active featured window is extended from its end.
      const base =
        listing.featuredUntil && listing.featuredUntil > now
          ? new Date(listing.featuredUntil)
          : new Date(now);
      base.setDate(base.getDate() + days);
      await setLawyerFeaturedSb(listing.id, {
        featuredUntil: base.toISOString(),
        featuredPaymentId: payment.id,
      });
      notifyMany(
        (await listStaffProfilesSb())
          .filter((p) => p.role === "admin")
          .map((p) => p.id),
        "Featured listing paid",
        `${listing.fullName} paid ${formatGhs(payment.total)} for a ${days}-day featured listing via PayBay.`,
        "/portal/admin/directory",
      );
      break;
    }
    case "assistance": {
      const request = payment.linkedId
        ? await getAssistanceRequestSb(payment.linkedId)
        : undefined;
      if (!request) break;
      await updateAssistanceRequestSb(request.id, {
        paymentStatus: "paid",
        paymentId: payment.id,
      });
      notifyMany(
        (await listStaffProfilesSb()).map((p) => p.id),
        "Assistance payment received",
        `${request.reference}: the service charge (${formatGhs(payment.total)}) was received via PayBay.`,
        "/portal/assistance",
      );
      break;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Checkout creation                                                    */

/** Starts a PayBay checkout for a case filing application's fees. */
export async function createCaseFilingPaymentAction(
  payload: { applicationId: string },
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(payload);
  if (!parsed.success) return { error: "A valid application reference is required." };

  if (isSupabaseDataMode()) {
    const application = await getApplicationByIdSb(parsed.data.applicationId);
    if (!application) return { error: "Application not found." };
    if (application.applicantId !== user.id && !canProcessApplications(user)) {
      throw new PermissionError();
    }
    if (application.paymentStatus === "paid") {
      return { error: "This payment is already completed." };
    }
    const caseType = await getCaseTypeSb(application.caseTypeId);
    if (!caseType) {
      return { error: "The fee schedule for this case type is not configured yet." };
    }

    const statutoryFee = caseType.statutoryFee;
    const serviceCharge = caseType.serviceCharge;
    const total = statutoryFee + serviceCharge;
    const reference = await nextPaymentReferenceSb();
    const { id: paymentId } = await insertPaymentSb({
      reference,
      purpose: "case_filing",
      linkedId: application.id,
      caseTypeId: caseType.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee,
      serviceCharge,
    });
    await updateApplicationSb(application.id, { paymentStatus: "pending" });
    await insertApplicationEventSb({
      applicationId: application.id,
      type: "payment",
      label: "Payment initiated",
      detail: `PayBay checkout opened for ${formatGhs(total)} (ref ${reference}).`,
      actorId: user.id,
      actorLabel: user.fullName,
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: paymentId,
      detail: `Case filing checkout for ${application.reference} (${reference}).`,
    });

    const checkout = await runCheckout({
      ok: true,
      paymentId,
      reference,
      total,
      description: `Case filing — ${caseType.name} (${application.reference})`,
      payer: { name: user.fullName, email: user.email },
      linkedId: application.id,
    });
    if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

    revalidateForPayment({ id: paymentId, purpose: "case_filing", linkedId: application.id });
    return {
      ok: true,
      values: {
        paymentId,
        checkoutUrl: checkout.checkoutUrl,
        sandbox: String(checkout.sandbox),
      },
    };
  }

  const seed = withDB((db): SeedResult => {
    const application = db.applications.find((a) => a.id === parsed.data.applicationId);
    if (!application) return { ok: false, error: "Application not found." };
    if (application.applicantId !== user.id && !canProcessApplications(user)) {
      throw new PermissionError();
    }
    if (application.paymentStatus === "paid") {
      return { ok: false, error: "This payment is already completed." };
    }
    const caseType = db.caseTypes.find((t) => t.id === application.caseTypeId);
    if (!caseType) {
      return { ok: false, error: "The fee schedule for this case type is not configured yet." };
    }

    const now = new Date().toISOString();
    const statutoryFee = caseType.statutoryFee;
    const serviceCharge = caseType.serviceCharge;
    const total = statutoryFee + serviceCharge;
    const reference = paymentReference(++db.counters.payments);
    const payment: Payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      reference,
      purpose: "case_filing",
      linkedId: application.id,
      caseTypeId: caseType.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee,
      serviceCharge,
      total,
      method: "paybay",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    db.payments.push(payment);

    application.paymentStatus = "pending";
    application.updatedAt = now;
    db.applicationEvents.push({
      id: `ape-${crypto.randomUUID().slice(0, 12)}`,
      applicationId: application.id,
      type: "payment",
      label: "Payment initiated",
      detail: `PayBay checkout opened for ${formatGhs(total)} (ref ${reference}).`,
      actorId: user.id,
      actorLabel: user.fullName,
      visibleToClient: true,
      at: now,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: payment.id,
      detail: `Case filing checkout for ${application.reference} (${reference}).`,
    });

    return {
      ok: true,
      paymentId: payment.id,
      reference,
      total,
      description: `Case filing — ${caseType.name} (${application.reference})`,
      payer: { name: user.fullName, email: user.email },
      linkedId: application.id,
    };
  });

  if (!seed.ok) return { error: seed.error };
  const checkout = await runCheckout(seed);
  if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

  revalidateForPayment({ id: seed.paymentId, purpose: "case_filing", linkedId: seed.linkedId });
  return {
    ok: true,
    values: {
      paymentId: seed.paymentId,
      checkoutUrl: checkout.checkoutUrl,
      sandbox: String(checkout.sandbox),
    },
  };
}

/** Starts a PayBay checkout for a featured lawyer listing (§8). */
export async function createFeaturedPaymentAction(
  payload: { lawyerId: string },
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = lawyerSchema.safeParse(payload);
  if (!parsed.success) return { error: "A valid listing reference is required." };

  if (isSupabaseDataMode()) {
    const listing = await getLawyerListingSb(parsed.data.lawyerId);
    if (!listing) return { error: "Lawyer listing not found." };
    const isOwner = user.role === "lawyer" && listing.userId === user.id;
    if (!isOwner && user.role !== "admin") throw new PermissionError();

    const config = await getServiceConfigSb();
    const serviceCharge = config.featuredLawyerPrice;
    const days = config.featuredDurationDays;
    const total = serviceCharge; // statutory fee does not apply

    const reference = await nextPaymentReferenceSb();
    const { id: paymentId } = await insertPaymentSb({
      reference,
      purpose: "featured_lawyer",
      linkedId: listing.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee: 0,
      serviceCharge,
      metadata: { days: String(days) },
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: paymentId,
      detail: `Featured listing checkout for ${listing.fullName} (${reference}).`,
    });

    const checkout = await runCheckout({
      ok: true,
      paymentId,
      reference,
      total,
      description: `Featured lawyer listing — ${listing.fullName} (${days} days)`,
      payer: { name: user.fullName, email: user.email },
      linkedId: listing.id,
    });
    if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

    revalidateForPayment({ id: paymentId, purpose: "featured_lawyer" });
    return {
      ok: true,
      values: {
        paymentId,
        checkoutUrl: checkout.checkoutUrl,
        sandbox: String(checkout.sandbox),
      },
    };
  }

  const seed = withDB((db): SeedResult => {
    const listing = db.lawyers.find((l) => l.id === parsed.data.lawyerId);
    if (!listing) return { ok: false, error: "Lawyer listing not found." };
    const isOwner = user.role === "lawyer" && listing.userId === user.id;
    if (!isOwner && user.role !== "admin") throw new PermissionError();

    const config = db.serviceConfig;
    const serviceCharge = config.featuredLawyerPrice;
    const days = config.featuredDurationDays;
    const total = serviceCharge; // statutory fee does not apply

    const now = new Date().toISOString();
    const reference = paymentReference(++db.counters.payments);
    const payment: Payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      reference,
      purpose: "featured_lawyer",
      linkedId: listing.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee: 0,
      serviceCharge,
      total,
      method: "paybay",
      status: "pending",
      metadata: { days: String(days) },
      createdAt: now,
      updatedAt: now,
    };
    db.payments.push(payment);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: payment.id,
      detail: `Featured listing checkout for ${listing.fullName} (${reference}).`,
    });

    return {
      ok: true,
      paymentId: payment.id,
      reference,
      total,
      description: `Featured lawyer listing — ${listing.fullName} (${days} days)`,
      payer: { name: user.fullName, email: user.email },
      linkedId: listing.id,
    };
  });

  if (!seed.ok) return { error: seed.error };
  const checkout = await runCheckout(seed);
  if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

  revalidateForPayment({ id: seed.paymentId, purpose: "featured_lawyer" });
  return {
    ok: true,
    values: {
      paymentId: seed.paymentId,
      checkoutUrl: checkout.checkoutUrl,
      sandbox: String(checkout.sandbox),
    },
  };
}

/** Starts a PayBay checkout for a legal assistance request's charge (§9). */
export async function createAssistancePaymentAction(
  payload: { requestId: string },
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) return { error: "A valid request reference is required." };

  if (isSupabaseDataMode()) {
    const request = await getAssistanceRequestSb(parsed.data.requestId);
    if (!request) return { error: "Assistance request not found." };
    if (request.clientId !== user.id && user.role !== "admin") throw new PermissionError();
    if (request.paymentStatus === "paid") {
      return { error: "This payment is already completed." };
    }

    const total = request.serviceCharge; // statutory fee does not apply
    const reference = await nextPaymentReferenceSb();
    const { id: paymentId } = await insertPaymentSb({
      reference,
      purpose: "assistance",
      linkedId: request.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee: 0,
      serviceCharge: request.serviceCharge,
    });
    await updateAssistanceRequestSb(request.id, { paymentStatus: "pending" });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: paymentId,
      detail: `Assistance checkout for ${request.reference} (${reference}).`,
    });

    const checkout = await runCheckout({
      ok: true,
      paymentId,
      reference,
      total,
      description: `Legal assistance service — ${request.reference}`,
      payer: { name: user.fullName, email: user.email },
      linkedId: request.id,
    });
    if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

    revalidateForPayment({ id: paymentId, purpose: "assistance", linkedId: request.id });
    return {
      ok: true,
      values: {
        paymentId,
        checkoutUrl: checkout.checkoutUrl,
        sandbox: String(checkout.sandbox),
      },
    };
  }

  const seed = withDB((db): SeedResult => {
    const request = db.assistanceRequests.find((r) => r.id === parsed.data.requestId);
    if (!request) return { ok: false, error: "Assistance request not found." };
    if (request.clientId !== user.id && user.role !== "admin") throw new PermissionError();
    if (request.paymentStatus === "paid") {
      return { ok: false, error: "This payment is already completed." };
    }

    const now = new Date().toISOString();
    const total = request.serviceCharge; // statutory fee does not apply
    const reference = paymentReference(++db.counters.payments);
    const payment: Payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      reference,
      purpose: "assistance",
      linkedId: request.id,
      payerId: user.id,
      payerName: user.fullName,
      payerEmail: user.email,
      statutoryFee: 0,
      serviceCharge: request.serviceCharge,
      total,
      method: "paybay",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    db.payments.push(payment);

    request.paymentStatus = "pending";
    request.updatedAt = now;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.initiated",
      targetType: "payment",
      targetId: payment.id,
      detail: `Assistance checkout for ${request.reference} (${reference}).`,
    });

    return {
      ok: true,
      paymentId: payment.id,
      reference,
      total,
      description: `Legal assistance service — ${request.reference}`,
      payer: { name: user.fullName, email: user.email },
      linkedId: request.id,
    };
  });

  if (!seed.ok) return { error: seed.error };
  const checkout = await runCheckout(seed);
  if (!checkout.ok) return { error: checkout.error ?? "PayBay could not start the checkout." };

  revalidateForPayment({ id: seed.paymentId, purpose: "assistance", linkedId: seed.linkedId });
  return {
    ok: true,
    values: {
      paymentId: seed.paymentId,
      checkoutUrl: checkout.checkoutUrl,
      sandbox: String(checkout.sandbox),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Completion & verification                                            */

/**
 * Completes a payment: the sandbox confirm button and the PayBay
 * redirect-return path both funnel here. The payer or staff/admin may
 * confirm; the receipt is stamped and the linked record's effects applied.
 */
export async function confirmPayBayPaymentAction(
  payload: { paymentId: string },
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = confirmSchema.safeParse(payload);
  if (!parsed.success) return { error: "A valid payment reference is required." };

  if (isSupabaseDataMode()) {
    const payment = await getPaymentSb(parsed.data.paymentId);
    if (!payment) return { error: "Payment not found." };
    if (payment.payerId !== user.id && !canProcessApplications(user)) {
      throw new PermissionError();
    }
    if (payment.status === "paid") {
      return { error: "This payment is already completed." };
    }

    const now = new Date().toISOString();
    const paybayRef =
      payment.paybayReference ??
      `${SANDBOX_PREFIX}${Date.now().toString(36).toUpperCase()}`;
    const receipt = receiptFor(payment, 0);
    await updatePaymentSb(payment.id, {
      status: "paid",
      ...(payment.paybayReference ? {} : { paybayReference: paybayRef }),
      paidAt: now,
      receiptNumber: receipt,
    });
    await applyPaymentEffectsSb(
      {
        ...payment,
        status: "paid",
        paidAt: now,
        receiptNumber: receipt,
        paybayReference: paybayRef,
      },
      user,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.completed",
      targetType: "payment",
      targetId: payment.id,
      detail: `${payment.reference} paid via PayBay — ${formatGhs(payment.total)}.`,
    });
    revalidateForPayment({ id: payment.id, purpose: payment.purpose, linkedId: payment.linkedId });
    return { ok: true, message: "Payment completed. Your receipt is ready below." };
  }

  const result = withDB((db) => {
    const payment = db.payments.find((p) => p.id === parsed.data.paymentId);
    if (!payment) return { ok: false as const, error: "Payment not found." };
    if (payment.payerId !== user.id && !canProcessApplications(user)) {
      throw new PermissionError();
    }
    if (payment.status === "paid") {
      return { ok: false as const, error: "This payment is already completed." };
    }

    const now = new Date().toISOString();
    payment.status = "paid";
    if (!payment.paybayReference) {
      payment.paybayReference = `${SANDBOX_PREFIX}${Date.now().toString(36).toUpperCase()}`;
    }
    payment.paidAt = now;
    payment.receiptNumber = receiptFor(payment, db.counters.payments);
    payment.updatedAt = now;
    applyPaymentEffects(db, payment, user);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.completed",
      targetType: "payment",
      targetId: payment.id,
      detail: `${payment.reference} paid via PayBay — ${formatGhs(payment.total)}.`,
    });
    return {
      ok: true as const,
      message: "Payment completed. Your receipt is ready below.",
      snapshot: { id: payment.id, purpose: payment.purpose, linkedId: payment.linkedId },
    };
  });

  if (!result.ok) return { error: result.error };
  revalidateForPayment(result.snapshot);
  return { ok: true, message: result.message };
}

/** `useActionState` wrapper around {@link confirmPayBayPaymentAction}. */
export async function confirmPayBayPaymentStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return confirmPayBayPaymentAction({ paymentId: String(formData.get("paymentId") ?? "") });
}

/**
 * Verification of a PayBay transaction. In live mode the gateway is
 * queried; `confirm: true` lets staff record a manual verification of an
 * external PayBay transfer. The payer may also trigger verification of
 * their own pending payment after returning from the hosted checkout.
 */
export async function verifyPaymentAction(
  payload: { paymentId: string; confirm?: boolean },
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = verifySchema.safeParse(payload);
  if (!parsed.success) return { error: "A valid payment reference is required." };
  const { paymentId, confirm } = parsed.data;

  const existing = isSupabaseDataMode()
    ? await getPaymentSb(paymentId)
    : getPaymentRow(paymentId);
  if (!existing) return { error: "Payment not found." };
  const isStaff = canProcessApplications(user);
  if (existing.payerId !== user.id && !isStaff) throw new PermissionError();
  if (confirm && !isStaff) throw new PermissionError(); // manual confirmation is an official act
  if (existing.status === "paid" && existing.verifiedAt) {
    return { error: "This payment is already completed." };
  }

  if (existing.status !== "paid") {
    if (isPayBayConfigured()) {
      if (!existing.paybayReference) {
        return { error: "No PayBay transaction reference is attached to this payment." };
      }
      const gateway = await verifyPayment(existing.paybayReference);
      if (!gateway.ok) {
        return { error: gateway.error ?? "PayBay could not verify this transaction right now. Try again." };
      }
      if (!gateway.paid && !(confirm && isStaff)) {
        return {
          error:
            "PayBay reports this transaction is not yet paid. Complete the payment and try again, or ask staff to verify it manually.",
        };
      }
    } else if (!(confirm && isStaff)) {
      return {
        error:
          "Sandbox transaction — confirm it through the local checkout, or ask staff to verify it manually.",
      };
    }
  }

  if (isSupabaseDataMode()) {
    const now = new Date().toISOString();
    if (existing.status !== "paid") {
      const paybayRef =
        existing.paybayReference ??
        `${SANDBOX_PREFIX}${Date.now().toString(36).toUpperCase()}`;
      const receipt = receiptFor(existing, 0);
      await updatePaymentSb(existing.id, {
        status: "paid",
        ...(existing.paybayReference ? {} : { paybayReference: paybayRef }),
        paidAt: now,
        receiptNumber: receipt,
      });
      await applyPaymentEffectsSb(
        {
          ...existing,
          status: "paid",
          paidAt: now,
          receiptNumber: receipt,
          paybayReference: paybayRef,
        },
        user,
      );
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "payment.completed",
        targetType: "payment",
        targetId: existing.id,
        detail: `${existing.reference} paid via PayBay — ${formatGhs(existing.total)}.`,
      });
    }
    await updatePaymentSb(existing.id, {
      verifiedById: user.id,
      verifiedByName: user.fullName,
      verifiedAt: now,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.verified",
      targetType: "payment",
      targetId: existing.id,
      detail: `${existing.reference} verified by ${user.fullName}.`,
    });
    revalidateForPayment({ id: existing.id, purpose: existing.purpose, linkedId: existing.linkedId });
    return {
      ok: true,
      message: existing.status === "paid"
        ? "Verification recorded."
        : "Payment verified. The receipt and effects have been applied.",
    };
  }

  const result = withDB((db) => {
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) return { ok: false as const, error: "Payment not found." };
    const now = new Date().toISOString();
    if (payment.status !== "paid") {
      payment.status = "paid";
      if (!payment.paybayReference) {
        payment.paybayReference = `${SANDBOX_PREFIX}${Date.now().toString(36).toUpperCase()}`;
      }
      payment.paidAt = now;
      payment.receiptNumber = receiptFor(payment, db.counters.payments);
      applyPaymentEffects(db, payment, user);
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "payment.completed",
        targetType: "payment",
        targetId: payment.id,
        detail: `${payment.reference} paid via PayBay — ${formatGhs(payment.total)}.`,
      });
    }
    payment.verifiedById = user.id;
    payment.verifiedByName = user.fullName;
    payment.verifiedAt = now;
    payment.updatedAt = now;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "payment.verified",
      targetType: "payment",
      targetId: payment.id,
      detail: `${payment.reference} verified by ${user.fullName}.`,
    });
    return {
      ok: true as const,
      message: existing.status === "paid"
        ? "Verification recorded."
        : "Payment verified. The receipt and effects have been applied.",
      snapshot: { id: payment.id, purpose: payment.purpose, linkedId: payment.linkedId },
    };
  });

  if (!result.ok) return { error: result.error };
  revalidateForPayment(result.snapshot);
  return { ok: true, message: result.message };
}

/** Read-only lookup used before opening a write transaction. */
function getPaymentRow(id: string): Payment | undefined {
  return withDB((db) => db.payments.find((p) => p.id === id || p.reference === id));
}
