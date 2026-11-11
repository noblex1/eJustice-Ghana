"use client";

import { useActionState } from "react";
import { createScheduledHearingStateAction } from "@/app/actions/schedule-actions";
import { REGIONS } from "@/lib/constants";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export interface CourtSelectOption {
  id: string;
  name: string;
}

export function HearingForm({ courts }: { courts: CourtSelectOption[] }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> },
    FormData
  >(createScheduledHearingStateAction, {});

  return (
    <form action={action} className="mt-3 grid gap-4 sm:grid-cols-2">
      <Field label="Court (register)" htmlFor="h-court" hint="Pick from the court register, or leave blank and enter the court name below.">
        <Select id="h-court" name="courtId" defaultValue="">
          <option value="">— Other / enter manually —</option>
          {courts.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Court name (fallback)" htmlFor="h-court-name" hint="Required when no register court is selected.">
        <Input id="h-court-name" name="courtName" maxLength={160} placeholder="e.g. High Court, Ho" />
      </Field>
      <Field label="Region" htmlFor="h-region">
        <Select id="h-region" name="region" defaultValue="">
          <option value="">— Not specified —</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
      </Field>
      <Field label="Location / courtroom" htmlFor="h-location" required>
        <Input id="h-location" name="location" required maxLength={200} placeholder="e.g. Courtroom 4" />
      </Field>
      <Field label="Date & time" htmlFor="h-when" required>
        <Input id="h-when" name="scheduledAt" type="datetime-local" required />
      </Field>
      <Field label="Hearing type" htmlFor="h-type" required>
        <Input id="h-type" name="hearingType" required maxLength={80} placeholder="e.g. Mention, trial, directions" />
      </Field>
      <Field label="Case reference" htmlFor="h-ref">
        <Input id="h-ref" name="caseRef" maxLength={60} placeholder="e.g. EJ-2026-000041" />
      </Field>
      <Field label="Case title" htmlFor="h-title">
        <Input id="h-title" name="caseTitle" maxLength={160} placeholder="e.g. Brightline Supplies v. Asare" />
      </Field>
      <Field label="Parties information" htmlFor="h-parties" className="sm:col-span-2">
        <Textarea id="h-parties" name="partiesInfo" className="min-h-16" placeholder="Claimant and defendant names as they appear on the court list" />
      </Field>
      <Field label="Source" htmlFor="h-source" required hint="Where the entry came from, e.g. “High Court Registry, Accra”. Shown publicly with the entry.">
        <Input id="h-source" name="source" required maxLength={160} placeholder="e.g. High Court Registry, Accra" />
      </Field>
      <Field label="Note" htmlFor="h-note">
        <Input id="h-note" name="note" maxLength={300} />
      </Field>
      <label className="flex w-fit items-center gap-2.5 text-[14px] text-text sm:col-span-2">
        <input
          type="checkbox"
          name="published"
          defaultChecked
          className="size-4 rounded border-line accent-[#b08d3e]"
        />
        Published (appears on the public hearings page)
      </label>
      <div className="sm:col-span-2">
        {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
        {state.fieldErrors?.scheduledAt && (
          <p className="text-[13.5px] font-medium text-danger" role="alert">{state.fieldErrors.scheduledAt}</p>
        )}
        {state.ok && <p className="text-[13.5px] font-medium text-success" role="status">{state.message ?? "Hearing added."}</p>}
        <button
          type="submit"
          disabled={pending}
          className="mt-1 inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add hearing"}
        </button>
      </div>
    </form>
  );
}
