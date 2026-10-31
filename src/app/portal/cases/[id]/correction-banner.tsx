"use client";

import { useActionState } from "react";
import { submitCorrectionsStateAction } from "@/app/actions/case-actions";
import { Field, Textarea } from "@/components/ui/form";

export function CorrectionBanner({
  note,
  ctx,
  currentDescription,
}: {
  note: string;
  ctx: { caseId: string };
  currentDescription: string;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(submitCorrectionsStateAction, {});

  return (
    <section className="mt-6 rounded-lg border border-warning/40 bg-warning/5 p-6">
      <p className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-warning">
        Corrections requested
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-text">
        A registrar has asked you to make corrections before review can continue:
      </p>
      <blockquote className="mt-3 border-l-2 border-warning/50 pl-4 text-[14.5px] italic leading-relaxed text-muted">
        {note}
      </blockquote>

      <form action={action} className="mt-5 flex flex-col gap-4">
        <input type="hidden" name="caseId" value={ctx.caseId} />
        <Field label="Updated claim description" htmlFor="correction-desc" required>
          <Textarea id="correction-desc" name="description" defaultValue={currentDescription} required />
        </Field>
        {state.error && (
          <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
        )}
        {state.ok && (
          <p className="text-[13.5px] font-medium text-success" role="status">
            Corrections submitted. The filing is back with the registrar.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Submit corrections"}
        </button>
      </form>
    </section>
  );
}
