"use client";

import { useActionState } from "react";
import { referCaseStateAction } from "@/app/actions/case-actions";
import { Field, Select, Textarea } from "@/components/ui/form";
import { Card, CardBody } from "@/components/ui/card";

export interface CourtOption {
  id: string;
  name: string;
  type: string;
  region: string;
}

/** §7 Referral workflow: transfer the case file to another court with a
 *  documented reason. Status is preserved; the receiving registry is
 *  notified. */
export function ReferralPanel({
  ctx,
  courts,
  currentCourtId,
}: {
  ctx: { caseId: string };
  courts: CourtOption[];
  currentCourtId: string;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(referCaseStateAction, {});

  return (
    <Card>
      <CardBody>
        <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
          Refer the case
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Transfer this case file to court with the proper jurisdiction. The
          status is preserved, the reason is recorded in the activity timeline,
          and the receiving registry is notified. Any assigned judge must be
          reassigned by the receiving registry.
        </p>
        <form action={action} className="mt-5 flex flex-col gap-4">
          <input type="hidden" name="caseId" value={ctx.caseId} />
          <Field label="Receiving court" htmlFor="ref-court" required>
            <Select id="ref-court" name="toCourtId" required defaultValue="">
              <option value="" disabled>
                Choose the receiving court…
              </option>
              {courts
                .filter((c) => c.id !== currentCourtId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.type}, {c.region}
                  </option>
                ))}
            </Select>
          </Field>
          <Field
            label="Reason for referral"
            htmlFor="ref-note"
            required
            hint="Minimum 10 characters. Visible to the receiving registry and in the activity timeline."
          >
            <Textarea id="ref-note" name="note" className="min-h-20" required />
          </Field>
          {state.error && (
            <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
          )}
          {state.ok && (
            <p className="text-[13.5px] font-medium text-success" role="status">
              Case referred. The receiving registry and the parties have been
              notified.
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 w-fit items-center rounded-md border border-ink/30 bg-white px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper disabled:opacity-60"
          >
            {pending ? "Referring…" : "Refer case"}
          </button>
        </form>
      </CardBody>
    </Card>
  );
}
