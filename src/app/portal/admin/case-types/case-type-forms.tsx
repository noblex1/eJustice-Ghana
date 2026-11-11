"use client";

import { useActionState, useState, useTransition } from "react";
import {
  saveCaseTypeStateAction,
  toggleCaseTypeStateAction,
  saveServiceConfigStateAction,
} from "@/app/actions/services-admin-actions";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatGhs } from "@/lib/constants";
import type { CaseTypeConfig, ServiceConfig } from "@/lib/types";

type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
};

/* ------------------------------------------------------------------ */
/* Service charges                                                      */

export function ServiceConfigForm({ config }: { config: ServiceConfig }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveServiceConfigStateAction,
    {},
  );

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <Field
        label="Assistance service charge (GH₵)"
        htmlFor="sc-assist"
        hint="Charged when a lawyer is proposed on a legal assistance request."
      >
        <Input
          id="sc-assist"
          name="assistanceServiceCharge"
          type="number"
          min={0}
          step={0.01}
          defaultValue={config.assistanceServiceCharge}
        />
      </Field>
      <Field
        label="Featured lawyer price (GH₵)"
        htmlFor="sc-featured"
        hint="One-off price of a featured directory listing."
      >
        <Input
          id="sc-featured"
          name="featuredLawyerPrice"
          type="number"
          min={0}
          step={0.01}
          defaultValue={config.featuredLawyerPrice}
        />
      </Field>
      <Field label="Featured duration (days)" htmlFor="sc-days">
        <Input
          id="sc-days"
          name="featuredDurationDays"
          type="number"
          min={1}
          max={365}
          defaultValue={config.featuredDurationDays}
        />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-3">
        {state.error && <p className="text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
        {state.ok && (
          <p className="text-[13px] font-medium text-success" role="status">
            {state.message ?? "Service charges updated."}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save service charges"}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Case type rows (toggle + inline edit)                                */

export function CaseTypeRow({ caseType }: { caseType: CaseTypeConfig }) {
  const [editing, setEditing] = useState(false);

  return (
    <Card>
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-[16px] font-medium text-ink">{caseType.name}</p>
              <Badge tone={caseType.active ? "success" : "neutral"}>
                {caseType.active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              {caseType.category} · {caseType.applicableCourt}
            </p>
          </div>
          <div className="flex items-center gap-4 text-right">
            <div>
              <p className="text-[14px] font-medium text-ink">{formatGhs(caseType.statutoryFee)}</p>
              <p className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">statutory</p>
            </div>
            <div>
              <p className="text-[14px] font-medium text-ink">{formatGhs(caseType.serviceCharge)}</p>
              <p className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">service</p>
            </div>
            <div>
              <p className="text-[14px] font-medium text-ink">
                {formatGhs(caseType.statutoryFee + caseType.serviceCharge)}
              </p>
              <p className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">total</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3 text-[12.5px] text-muted">
          <span>{caseType.requiredDocuments.length} required document{caseType.requiredDocuments.length === 1 ? "" : "s"}</span>
          <span>{caseType.requiredInfo.length} extra question{caseType.requiredInfo.length === 1 ? "" : "s"}</span>
          <span className="ml-auto flex items-center gap-2">
            <CaseTypeToggle id={caseType.id} active={caseType.active} />
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              {editing ? "Close editor" : "Edit"}
            </button>
          </span>
        </div>

        {editing && (
          <div className="rounded-md border border-line bg-paper-shade/40 p-5">
            <CaseTypeForm initial={caseType} />
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function CaseTypeToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("id", id);
        fd.set("active", String(!active));
        startTransition(async () => {
          await toggleCaseTypeStateAction({}, fd);
        });
      }}
    >
      <button
        type="submit"
        disabled={pending}
        className="font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink underline decoration-gold underline-offset-4 hover:text-gold disabled:opacity-60"
      >
        {pending ? "…" : active ? "Deactivate" : "Activate"}
      </button>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Add / edit case type form                                            */

export function CaseTypeForm({ initial }: { initial?: CaseTypeConfig }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCaseTypeStateAction, {});
  const isEdit = !!initial;

  return (
    <form action={action} className="flex flex-col gap-4">
      {isEdit && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`ct-name-${initial?.id ?? "new"}`} required>
          <Input
            id={`ct-name-${initial?.id ?? "new"}`}
            name="name"
            defaultValue={initial?.name ?? ""}
            required
          />
        </Field>
        <Field label="Category" htmlFor={`ct-cat-${initial?.id ?? "new"}`} required>
          <Input
            id={`ct-cat-${initial?.id ?? "new"}`}
            name="category"
            defaultValue={initial?.category ?? ""}
            required
          />
        </Field>
      </div>
      <Field
        label="Client-facing description"
        htmlFor={`ct-desc-${initial?.id ?? "new"}`}
        required
        hint="Shown to clients before they apply."
      >
        <Textarea
          id={`ct-desc-${initial?.id ?? "new"}`}
          name="description"
          defaultValue={initial?.description ?? ""}
          required
          className="min-h-20"
        />
      </Field>
      <Field label="Applicable court" htmlFor={`ct-court-${initial?.id ?? "new"}`} required hint="From the official fee schedule, e.g. “High Court”.">
        <Input
          id={`ct-court-${initial?.id ?? "new"}`}
          name="applicableCourt"
          defaultValue={initial?.applicableCourt ?? ""}
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Statutory fee (GH₵)" htmlFor={`ct-fee-${initial?.id ?? "new"}`} required>
          <Input
            id={`ct-fee-${initial?.id ?? "new"}`}
            name="statutoryFee"
            type="number"
            min={0}
            step={0.01}
            defaultValue={initial?.statutoryFee ?? ""}
            required
          />
        </Field>
        <Field label="eJustice service charge (GH₵)" htmlFor={`ct-svc-${initial?.id ?? "new"}`} required>
          <Input
            id={`ct-svc-${initial?.id ?? "new"}`}
            name="serviceCharge"
            type="number"
            min={0}
            step={0.01}
            defaultValue={initial?.serviceCharge ?? ""}
            required
          />
        </Field>
      </div>
      <Field
        label="Required documents"
        htmlFor={`ct-docs-${initial?.id ?? "new"}`}
        hint="One document name per line. Clients must upload each."
      >
        <Textarea
          id={`ct-docs-${initial?.id ?? "new"}`}
          name="requiredDocuments"
          defaultValue={initial?.requiredDocuments.join("\n") ?? ""}
          className="min-h-24"
        />
      </Field>
      <Field
        label="Required information fields"
        htmlFor={`ct-info-${initial?.id ?? "new"}`}
        hint="One per line, format: Label|text|required — type is text, textarea or number. Example: Contract reference|text|required"
      >
        <Textarea
          id={`ct-info-${initial?.id ?? "new"}`}
          name="requiredInfo"
          defaultValue={
            initial?.requiredInfo
              .map((f) => `${f.label}|${f.type}|${f.required ? "required" : "optional"}`)
              .join("\n") ?? ""
          }
          className="min-h-24"
        />
      </Field>

      {state.error && <p className="text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13px] font-medium text-success" role="status">
          {state.message ?? "Case type saved."}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Saving…" : isEdit ? "Save changes" : "Create case type"}
      </Button>
    </form>
  );
}
