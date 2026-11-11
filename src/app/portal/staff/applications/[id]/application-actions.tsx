"use client";

import { useActionState } from "react";
import {
  assignApplicationStateAction,
  completeApplicationStateAction,
  recordCourtFilingStateAction,
  requestInfoStateAction,
  updateApplicationStageStateAction,
} from "@/app/actions/staff-actions";
import { APPLICATION_STAGE_LABELS } from "@/lib/constants";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { ApplicationStage } from "@/lib/types";

export interface StaffOption {
  id: string;
  fullName: string;
}

export interface CourtOption {
  id: string;
  name: string;
}

const STAGE_OPTIONS = Object.entries(APPLICATION_STAGE_LABELS) as Array<[ApplicationStage, string]>;

function SubmitButton({ label, pending, tone = "ink" }: { label: string; pending: boolean; tone?: "ink" | "gold" }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex h-10 w-fit items-center rounded-md px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white disabled:opacity-60 ${
        tone === "gold" ? "bg-gold hover:brightness-95" : "bg-ink hover:bg-ink-raise"
      }`}
    >
      {pending ? "Working…" : label}
    </button>
  );
}

function Banner({ state }: { state: { ok?: boolean; error?: string; message?: string } }) {
  if (state.error) {
    return <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>;
  }
  if (state.ok) {
    return <p className="text-[13.5px] font-medium text-success" role="status">{state.message ?? "Saved."}</p>;
  }
  return null;
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
      {children}
    </h3>
  );
}

export function ApplicationActionsPanel({
  applicationId,
  currentStage,
  staffOptions,
  courtOptions,
}: {
  applicationId: string;
  currentStage: ApplicationStage;
  staffOptions: StaffOption[];
  courtOptions: CourtOption[];
}) {
  /* Update status -------------------------------------------------- */
  const [stageState, stageAction, stagePending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(updateApplicationStageStateAction, {});

  /* Request information -------------------------------------------- */
  const [infoState, infoAction, infoPending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(requestInfoStateAction, {});

  /* Assign ---------------------------------------------------------- */
  const [assignState, assignAction, assignPending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(assignApplicationStateAction, {});

  /* Court filing ---------------------------------------------------- */
  const [filingState, filingAction, filingPending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(recordCourtFilingStateAction, {});

  /* Complete -------------------------------------------------------- */
  const [completeState, completeAction, completePending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(completeApplicationStateAction, {});

  const finished = currentStage === "completed" || currentStage === "rejected";

  return (
    <div className="mt-4 flex flex-col gap-6">
      {/* Update status */}
      <form action={stageAction} className="grid gap-4 rounded-md border border-line bg-paper px-4 py-4">
        <input type="hidden" name="applicationId" value={applicationId} />
        <SubHeading>Update status</SubHeading>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New stage" htmlFor="stage-select" required>
            <Select id="stage-select" name="stage" defaultValue={currentStage}>
              {STAGE_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
          <Field
            label="Note / rejection reason"
            htmlFor="stage-note"
            hint="Required (at least 10 characters) when the stage is “Rejected”. Encouraged when moving to “Submitted to court” without filing details."
          >
            <Textarea id="stage-note" name="note" className="min-h-20" />
          </Field>
        </div>
        <Banner state={stageState} />
        <SubmitButton label="Update status" pending={stagePending} />
      </form>

      {/* Request information */}
      <form action={infoAction} className="grid gap-4 rounded-md border border-warning/30 bg-warning/5 px-4 py-4">
        <input type="hidden" name="applicationId" value={applicationId} />
        <SubHeading>Request information from the applicant</SubHeading>
        <Field
          label="What do you need?"
          htmlFor="info-note"
          required
          hint="The application moves to “Awaiting additional information” and the applicant is notified."
        >
          <Textarea id="info-note" name="note" required className="min-h-20" placeholder="e.g. Please upload a signed copy of the invoice and confirm the defendant's current address." />
        </Field>
        <Banner state={infoState} />
        <SubmitButton label="Request information" pending={infoPending} />
      </form>

      {/* Record court filing */}
      <form action={filingAction} className="grid gap-4 rounded-md border border-gold/40 bg-gold/5 px-4 py-4">
        <input type="hidden" name="applicationId" value={applicationId} />
        <SubHeading>Record court filing</SubHeading>
        <p className="text-[13px] text-muted">
          Marks the application as “Submitted to court” — the boundary between the eJustice pipeline and the official court record.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Court (register)" htmlFor="filing-court">
            <Select id="filing-court" name="courtId" defaultValue="">
              <option value="">— Other / enter manually —</option>
              {courtOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Court name (override)" htmlFor="filing-court-name" hint="Required when the register above is left blank.">
            <Input id="filing-court-name" name="courtName" maxLength={160} placeholder="e.g. High Court, Accra" />
          </Field>
          <Field label="Court file reference" htmlFor="filing-ref" required>
            <Input id="filing-ref" name="courtFileRef" required maxLength={80} placeholder="e.g. GJ/ACC/0231/2026" />
          </Field>
          <Field label="Filed on" htmlFor="filing-date">
            <Input id="filing-date" name="filedAt" type="date" />
          </Field>
        </div>
        <Field label="Filing notes (internal)" htmlFor="filing-notes">
          <Textarea id="filing-notes" name="filingNotes" className="min-h-16" />
        </Field>
        <Banner state={filingState} />
        <SubmitButton label="Record filing" pending={filingPending} />
      </form>

      {/* Assign */}
      <form action={assignAction} className="grid gap-4 rounded-md border border-line bg-paper px-4 py-4">
        <input type="hidden" name="applicationId" value={applicationId} />
        <SubHeading>Assign to staff</SubHeading>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Staff member" htmlFor="assign-staff" required>
            <Select id="assign-staff" name="staffId" required defaultValue="">
              <option value="" disabled>Choose a colleague…</option>
              {staffOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Banner state={assignState} />
        <SubmitButton label="Assign" pending={assignPending} />
      </form>

      {/* Complete */}
      {!finished && (
        <form action={completeAction} className="grid gap-4 rounded-md border border-success/30 bg-success/5 px-4 py-4">
          <input type="hidden" name="applicationId" value={applicationId} />
          <SubHeading>Complete the application</SubHeading>
          <Field label="Closing note (optional)" htmlFor="complete-note" hint="Shared with the applicant on their timeline.">
            <Textarea id="complete-note" name="note" className="min-h-16" />
          </Field>
          <Banner state={completeState} />
          <SubmitButton label="Mark completed" pending={completePending} />
        </form>
      )}
    </div>
  );
}
