"use client";

import { useActionState } from "react";
import { registrarReviewStateAction } from "@/app/actions/case-actions";
import { Field, Textarea } from "@/components/ui/form";
import { Card, CardBody } from "@/components/ui/card";

export function RegistrarReview({ ctx }: { ctx: { caseId: string } }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(registrarReviewStateAction, {});

  return (
    <Card>
      <CardBody>
        <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
          Registrar review
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Accept the filing, reject it with a reason, or request corrections from the party.
        </p>
        <form action={action} className="mt-5 flex flex-col gap-4">
          <input type="hidden" name="caseId" value={ctx.caseId} />
          <Field
            label="Decision"
            htmlFor="decision"
            required
          >
            <select
              id="decision"
              name="decision"
              className="h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-ink/40 focus:outline-none"
              defaultValue="accept"
            >
              <option value="accept">Accept the filing</option>
              <option value="request_correction">Request corrections from the party</option>
              <option value="reject">Reject the filing</option>
            </select>
          </Field>
          <Field
            label="Note to the party or record"
            htmlFor="note"
            hint="Required to reject or request corrections. Minimum 10 characters."
          >
            <Textarea id="note" name="note" className="min-h-20" />
          </Field>
          {state.error && (
            <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
          )}
          {state.ok && (
            <p className="text-[13.5px] font-medium text-success" role="status">
              Review recorded. The parties have been notified.
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
          >
            {pending ? "Recording…" : "Record decision"}
          </button>
        </form>
      </CardBody>
    </Card>
  );
}
