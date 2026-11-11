"use client";

import { useActionState } from "react";
import { updateAssistanceRequestStateAction } from "@/app/actions/assistance-actions";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { AssistanceStage } from "@/lib/types";

const STAGE_OPTIONS: { value: AssistanceStage; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "lawyer_proposed", label: "Lawyer proposed" },
  { value: "in_progress", label: "In progress" },
  { value: "matched", label: "Matched with a lawyer" },
  { value: "completed", label: "Completed" },
];

interface LawyerOption {
  id: string;
  fullName: string;
  practice: string;
  town: string;
  region: string;
}

export function AssistanceStatusUpdater({
  request,
  lawyers,
}: {
  request: {
    id: string;
    stage: AssistanceStage;
    proposalNote: string;
    proposedLawyerId: string;
    serviceCharge: number;
    staffNotes: string;
  };
  lawyers: LawyerOption[];
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> },
    FormData
  >(updateAssistanceRequestStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="requestId" value={request.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Stage" htmlFor="as-stage" required>
          <Select id="as-stage" name="stage" defaultValue={request.stage}>
            {STAGE_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Proposed lawyer" htmlFor="as-lawyer" hint="Verified lawyers only.">
          <Select id="as-lawyer" name="proposedLawyerId" defaultValue={request.proposedLawyerId}>
            <option value="">— none —</option>
            {lawyers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.fullName} — {l.practice}, {l.town}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Proposal note"
        htmlFor="as-proposal"
        hint="Shown to the client alongside the proposed lawyer."
      >
        <Textarea id="as-proposal" name="proposalNote" defaultValue={request.proposalNote} className="min-h-20" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Service charge (GH₵)" htmlFor="as-charge">
          <Input
            id="as-charge"
            name="serviceCharge"
            type="number"
            min={0}
            step={0.01}
            defaultValue={request.serviceCharge}
          />
        </Field>
        <Field label="Internal staff note" htmlFor="as-note" hint="Never shown to the client.">
          <Input id="as-note" name="staffNote" defaultValue={request.staffNotes} />
        </Field>
      </div>

      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          {state.message ?? "Request updated."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save update"}
      </button>
    </form>
  );
}
