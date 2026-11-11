"use client";

import { useActionState } from "react";
import {
  removeScheduledHearingStateAction,
  updateScheduledHearingStateAction,
} from "@/app/actions/schedule-actions";
import { SCHEDULED_HEARING_STATUS_LABELS, REGIONS } from "@/lib/constants";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { ScheduledHearing, ScheduledHearingStatus } from "@/lib/types";

const STATUS_TONES: Record<ScheduledHearingStatus, BadgeTone> = {
  scheduled: "ink",
  held: "success",
  postponed: "warning",
  cancelled: "danger",
};

const STATUS_OPTIONS = Object.entries(SCHEDULED_HEARING_STATUS_LABELS) as Array<
  [ScheduledHearingStatus, string]
>;

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HearingRow({ hearing }: { hearing: ScheduledHearing }) {
  const [updateState, updateAction, updatePending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(updateScheduledHearingStateAction, {});
  const [removeState, removeAction, removePending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(removeScheduledHearingStateAction, {});

  return (
    <li className="rounded-md border border-line bg-white">
      <details>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-paper/60">
          <div className="min-w-0">
            <p className="font-medium text-ink">
              {hearing.courtName}
              {hearing.region ? <span className="text-muted"> · {hearing.region}</span> : null}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              {hearing.location} · {hearing.hearingType}
              {hearing.caseRef ? ` · ${hearing.caseRef}` : ""}
              {hearing.caseTitle ? ` — ${hearing.caseTitle}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONES[hearing.status]}>{SCHEDULED_HEARING_STATUS_LABELS[hearing.status]}</Badge>
            <Badge tone={hearing.published ? "gold" : "neutral"}>
              {hearing.published ? "Published" : "Unpublished"}
            </Badge>
          </div>
        </summary>

        <div className="border-t border-line px-4 py-4">
          <form action={updateAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={hearing.id} />
            <Field label="Court name" htmlFor={`hr-court-${hearing.id}`} required>
              <Input id={`hr-court-${hearing.id}`} name="courtName" defaultValue={hearing.courtName} required maxLength={160} />
            </Field>
            <Field label="Region" htmlFor={`hr-region-${hearing.id}`}>
              <Select id={`hr-region-${hearing.id}`} name="region" defaultValue={hearing.region ?? ""}>
                <option value="">— Not specified —</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location" htmlFor={`hr-location-${hearing.id}`} required>
              <Input id={`hr-location-${hearing.id}`} name="location" defaultValue={hearing.location} required maxLength={200} />
            </Field>
            <Field label="Date & time" htmlFor={`hr-when-${hearing.id}`} required>
              <Input
                id={`hr-when-${hearing.id}`}
                name="scheduledAt"
                type="datetime-local"
                defaultValue={toLocalInput(hearing.scheduledAt)}
                required
              />
            </Field>
            <Field label="Hearing type" htmlFor={`hr-type-${hearing.id}`} required>
              <Input id={`hr-type-${hearing.id}`} name="hearingType" defaultValue={hearing.hearingType} required maxLength={80} />
            </Field>
            <Field label="Status" htmlFor={`hr-status-${hearing.id}`} required>
              <Select id={`hr-status-${hearing.id}`} name="status" defaultValue={hearing.status}>
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Case reference" htmlFor={`hr-ref-${hearing.id}`}>
              <Input id={`hr-ref-${hearing.id}`} name="caseRef" defaultValue={hearing.caseRef ?? ""} maxLength={60} />
            </Field>
            <Field label="Case title" htmlFor={`hr-title-${hearing.id}`}>
              <Input id={`hr-title-${hearing.id}`} name="caseTitle" defaultValue={hearing.caseTitle ?? ""} maxLength={160} />
            </Field>
            <Field label="Source" htmlFor={`hr-source-${hearing.id}`} required>
              <Input id={`hr-source-${hearing.id}`} name="source" defaultValue={hearing.source} required maxLength={160} />
            </Field>
            <Field label="Note" htmlFor={`hr-note-${hearing.id}`}>
              <Textarea id={`hr-note-${hearing.id}`} name="note" defaultValue={hearing.note ?? ""} className="min-h-16" />
            </Field>
            <label className="flex w-fit items-center gap-2.5 text-[14px] text-text sm:col-span-2">
              <input
                type="checkbox"
                name="published"
                defaultChecked={hearing.published}
                className="size-4 rounded border-line accent-[#b08d3e]"
              />
              Published on the public hearings page
            </label>
            <div className="sm:col-span-2">
              {updateState.error && (
                <p className="text-[13.5px] font-medium text-danger" role="alert">{updateState.error}</p>
              )}
              {updateState.ok && (
                <p className="text-[13.5px] font-medium text-success" role="status">{updateState.message}</p>
              )}
              <button
                type="submit"
                disabled={updatePending}
                className="mt-1 inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
              >
                {updatePending ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>

          <form
            action={removeAction}
            className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4"
            onSubmit={(e) => {
              if (!window.confirm("Remove this hearing from the schedule? This cannot be undone.")) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={hearing.id} />
            {removeState.error && (
              <p className="text-[13.5px] font-medium text-danger" role="alert">{removeState.error}</p>
            )}
            {removeState.ok && (
              <p className="text-[13.5px] font-medium text-success" role="status">{removeState.message}</p>
            )}
            <button
              type="submit"
              disabled={removePending}
              className="inline-flex h-9 items-center rounded-md border border-danger/40 px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-60"
            >
              {removePending ? "Removing…" : "Remove entry"}
            </button>
          </form>
        </div>
      </details>
    </li>
  );
}
