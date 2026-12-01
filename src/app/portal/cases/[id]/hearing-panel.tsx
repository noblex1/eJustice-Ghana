"use client";

import { useActionState } from "react";
import { scheduleHearingStateAction, updateHearingFormVoidAction } from "@/app/actions/hearing-actions";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { fmtDateTime } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty";
import { HEARING_TYPE_LABELS } from "@/lib/constants";
import type { Hearing } from "@/lib/types";
import type { ActionState } from "@/lib/action-state";

export function HearingPanel({
  hearings,
  ctx,
  canManage,
}: {
  hearings: Hearing[];
  ctx: { caseId: string };
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(scheduleHearingStateAction, {});

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardBody>
          <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
            Hearings ({hearings.length})
          </h2>
          {hearings.length === 0 ? (
            <EmptyState
              className="mt-4 items-start text-left"
              title="No hearings scheduled"
              description="Once the case is accepted, a registrar or administrator can schedule hearings."
            />
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-line">
              {hearings.map((h) => (
                <li key={h.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-gold">
                      {fmtDateTime(h.startsAt)}
                    </p>
                    <div className="flex gap-2">
                      <Badge tone="ink">{HEARING_TYPE_LABELS[h.type]}</Badge>
                      {h.status !== "scheduled" && <Badge tone={h.status === "held" ? "success" : "warning"}>{h.status}</Badge>}
                    </div>
                  </div>
                  <p className="mt-1.5 text-[15px] font-medium text-ink">{h.location}</p>
                  <p className="text-[13px] text-muted">
                    {h.durationMinutes} minutes · {h.isPublic ? "listed publicly (approved)" : "private"}
                  </p>
                  {h.note && <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{h.note}</p>}
                  {canManage && h.status === "scheduled" && (
                    <form action={updateHearingFormVoidAction} className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="hearingId" value={h.id} />
                      <label className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
                        Reschedule
                        <input
                          type="datetime-local"
                          name="startsAt"
                          className="ml-2 h-9 w-56 rounded border border-line bg-white px-2 text-[13px]"
                        />
                      </label>
                      <select name="status" defaultValue="rescheduled" className="h-9 rounded border border-line bg-white px-2 text-[13px]">
                        <option value="rescheduled">Reschedule</option>
                        <option value="held">Mark held</option>
                        <option value="vacated">Vacate</option>
                      </select>
                      <input
                        type="text"
                        name="note"
                        placeholder="Note (optional)"
                        className="h-9 w-44 rounded border border-line bg-white px-2 text-[13px]"
                      />
                      <button
                        type="submit"
                        className="h-9 rounded-md border border-ink/25 px-3 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink"
                      >
                        Update
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {canManage && (
        <Card>
          <CardBody>
            <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
              Schedule a hearing
            </h2>
            <form action={action} className="mt-4 flex flex-col gap-4">
              <input type="hidden" name="caseId" value={ctx.caseId} />
              <Field label="Date & time" htmlFor="h-when" required>
                <Input id="h-when" name="startsAt" type="datetime-local" required />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Type" htmlFor="h-type">
                  <Select id="h-type" name="type" defaultValue="directions">
                    <option value="directions">Directions</option>
                    <option value="mention">Mention</option>
                    <option value="trial">Trial</option>
                    <option value="judgment">Judgment</option>
                  </Select>
                </Field>
                <Field label="Minutes" htmlFor="h-min">
                  <Input id="h-min" name="durationMinutes" type="number" defaultValue={60} min="15" max="480" />
                </Field>
              </div>
              <Field label="Location" htmlFor="h-loc" required>
                <Input id="h-loc" name="location" placeholder="Court 2, High Court…" required />
              </Field>
              <Field label="Note" htmlFor="h-note" hint="Shown to the parties and on any public listing.">
                <Textarea id="h-note" name="note" className="min-h-20" />
              </Field>
              <label className="flex items-center gap-2.5 text-[14px] text-text">
                <input type="checkbox" name="isPublic" className="size-4 accent-[#0b1f3a]" />
                List this hearing publicly
                <span className="text-[12.5px] text-muted">(only when publication is approved)</span>
              </label>
              {state.error && (
                <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
              )}
              {state.ok && (
                <p className="text-[13.5px] font-medium text-success" role="status">
                  {state.message ?? "Hearing scheduled. Parties have been notified."}
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
              >
                {pending ? "Scheduling…" : "Schedule hearing"}
              </button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
