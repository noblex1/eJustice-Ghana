"use client";

import { useActionState } from "react";
import { addCaseNoteStateAction, closeCaseStateAction } from "@/app/actions/case-actions";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/form";

export function NotePanel({ ctx, canClose }: { ctx: { caseId: string }; canClose?: boolean }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(addCaseNoteStateAction, {});
  const [closeState, closeAction, closePending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(closeCaseStateAction, {});

  return (
    <Card>
      <CardBody>
        <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
          Registry note
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Add a note to the case record. Notes appear in the party-visible activity
          timeline — do not include anything you would not share with the parties.
        </p>
        <form action={action} className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="caseId" value={ctx.caseId} />
          <Field label="Note" htmlFor="note" required>
            <Textarea id="note" name="note" required className="min-h-20" />
          </Field>
          {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
          {state.ok && <p className="text-[13.5px] font-medium text-success" role="status">Note added.</p>}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
          >
            {pending ? "Adding…" : "Add note"}
          </button>
        </form>

        {canClose && (
          <form action={closeAction} className="mt-8 border-t border-line pt-5">
            <input type="hidden" name="caseId" value={ctx.caseId} />
            <h3 className="font-label text-[11.5px] font-semibold uppercase tracking-[0.12em] text-muted">
              Close the case file
            </h3>
            <p className="mt-1 text-[13px] text-muted">Only when all activity is complete.</p>
            {closeState.error && <p className="mt-2 text-[13.5px] font-medium text-danger" role="alert">{closeState.error}</p>}
            {closeState.ok && <p className="mt-2 text-[13.5px] font-medium text-success" role="status">Case closed.</p>}
            <button
              type="submit"
              disabled={closePending}
              className="mt-3 inline-flex h-9 items-center rounded-md border border-danger/40 px-4 font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-60"
            >
              {closePending ? "Closing…" : "Close case"}
            </button>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
