"use client";

import { useActionState } from "react";
import {
  recordDeliveryStateAction,
  updateDeliveryStatusStateAction,
} from "@/app/actions/staff-actions";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { DeliveryRecord } from "@/lib/types";

const METHOD_OPTIONS: Array<[DeliveryRecord["method"], string]> = [
  ["pickup", "Pickup at our office"],
  ["courier", "Courier"],
  ["post", "Registered post"],
  ["electronic", "Electronic delivery"],
];

const STATUS_OPTIONS: Array<[Exclude<DeliveryRecord["status"], "pending">, string]> = [
  ["dispatched", "Dispatched"],
  ["delivered", "Delivered"],
  ["failed", "Failed"],
];

function Banner({ state }: { state: { ok?: boolean; error?: string; message?: string } }) {
  if (state.error) {
    return <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>;
  }
  if (state.ok) {
    return <p className="text-[13.5px] font-medium text-success" role="status">{state.message ?? "Saved."}</p>;
  }
  return null;
}

export function DeliveryPanel({
  applicationId,
  deliveries,
}: {
  applicationId: string;
  deliveries: DeliveryRecord[];
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(recordDeliveryStateAction, {});

  return (
    <div className="mt-3 flex flex-col gap-6">
      {deliveries.filter((d) => d.status === "pending" || d.status === "dispatched").length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
            Update delivery status
          </h3>
          {deliveries
            .filter((d) => d.status === "pending" || d.status === "dispatched")
            .map((d) => (
              <DeliveryStatusForm key={d.id} applicationId={applicationId} delivery={d} />
            ))}
        </div>
      )}

      <div>
        <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
          Record a delivery
        </h3>
        <form action={action} className="mt-3 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="applicationId" value={applicationId} />
          <Field label="Items delivered" htmlFor="dl-items" required className="sm:col-span-2">
            <Textarea
              id="dl-items"
              name="items"
              required
              className="min-h-16"
              placeholder="e.g. Sealed court process set, certified copies and payment receipt"
            />
          </Field>
          <Field label="Method" htmlFor="dl-method" required>
            <Select id="dl-method" name="method" defaultValue="courier">
              {METHOD_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Courier" htmlFor="dl-courier" hint="For courier deliveries.">
            <Input id="dl-courier" name="courier" maxLength={120} placeholder="e.g. Ghana Post EMS" />
          </Field>
          <Field label="Tracking reference" htmlFor="dl-tracking">
            <Input id="dl-tracking" name="trackingRef" maxLength={80} />
          </Field>
          <Field label="Recipient name" htmlFor="dl-recipient" required>
            <Input id="dl-recipient" name="recipientName" required maxLength={120} />
          </Field>
          <Field label="Delivery address" htmlFor="dl-address" required className="sm:col-span-2">
            <Input id="dl-address" name="address" required maxLength={300} />
          </Field>
          <Field label="Note (optional)" htmlFor="dl-note" className="sm:col-span-2">
            <Textarea id="dl-note" name="note" className="min-h-16" />
          </Field>
          <div className="sm:col-span-2">
            <Banner state={state} />
            <button
              type="submit"
              disabled={pending}
              className="mt-1 inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
            >
              {pending ? "Recording…" : "Record delivery"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeliveryStatusForm({
  applicationId,
  delivery,
}: {
  applicationId: string;
  delivery: DeliveryRecord;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(updateDeliveryStatusStateAction, {});

  return (
    <form action={action} className="flex flex-wrap items-end gap-3 rounded-md border border-line bg-paper px-4 py-3">
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="deliveryId" value={delivery.id} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium text-ink">{delivery.items}</p>
        <label htmlFor={`dl-status-${delivery.id}`} className="sr-only">
          New status
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            id={`dl-status-${delivery.id}`}
            name="status"
            defaultValue="dispatched"
            className="h-9 rounded-md border border-line bg-white px-2 text-[13px]"
          >
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input
            name="note"
            placeholder="Note (optional)"
            aria-label={`Status note for ${delivery.items}`}
            className="h-9 w-56 rounded-md border border-line bg-white px-3 text-[13px] placeholder:text-muted/70"
          />
        </div>
        <div className="mt-2">
          <Banner state={state} />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-9 items-center rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Updating…" : "Update"}
      </button>
    </form>
  );
}
