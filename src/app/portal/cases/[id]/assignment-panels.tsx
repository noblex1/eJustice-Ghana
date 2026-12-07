"use client";

import { useActionState } from "react";
import { assignJudgeStateAction, linkAppealStateAction } from "@/app/actions/case-actions";
import { Field, Select } from "@/components/ui/form";
import { Card, CardBody } from "@/components/ui/card";

export interface JudgeOption {
  id: string;
  fullName: string;
  /** Level-derived title, e.g. "High Court Judge", "District Court Magistrate". */
  title: string;
}

export interface AppealOption {
  id: string;
  reference: string;
  title: string;
  courtName: string;
  courtLevel: string;
}

/** Assign the judicial officer who will hear the matter. The list only
 *  contains officers attached to this court, so the docket always
 *  matches the court's own bench. */
export function AssignmentPanel({
  ctx,
  judges,
  assignedJudgeId,
}: {
  ctx: { caseId: string };
  judges: JudgeOption[];
  assignedJudgeId?: string;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(assignJudgeStateAction, {});

  return (
    <Card>
      <CardBody>
        <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
          Judicial assignment
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Assign the officer who will hear this matter. Only officers attached to
          this court are listed; parties and the officer are notified.
        </p>
        <form action={action} className="mt-5 flex flex-col gap-4">
          <input type="hidden" name="caseId" value={ctx.caseId} />
          <Field label="Presiding officer" htmlFor="assign-judge" required>
            <Select id="assign-judge" name="judgeId" required defaultValue={assignedJudgeId ?? ""}>
              <option value="" disabled>
                Choose an officer…
              </option>
              {judges.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.fullName} — {j.title}
                </option>
              ))}
            </Select>
          </Field>
          {state.error && (
            <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
          )}
          {state.ok && (
            <p className="text-[13.5px] font-medium text-success" role="status">
              {state.message ?? "Assignment recorded."}
            </p>
          )}
          <button
            type="submit"
            disabled={pending || judges.length === 0}
            className="inline-flex h-10 w-fit items-center rounded-md border border-ink/30 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper disabled:opacity-60"
          >
            {pending ? "Assigning…" : assignedJudgeId ? "Change assignment" : "Assign officer"}
          </button>
        </form>
      </CardBody>
    </Card>
  );
}

/** Record an appeal against this decision. The appeal is a separate
 *  case already lodged at a higher court; linking never moves or
 *  duplicates this file. */
export function AppealPanel({
  ctx,
  appeals,
}: {
  ctx: { caseId: string };
  appeals: AppealOption[];
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(linkAppealStateAction, {});

  return (
    <Card>
      <CardBody>
        <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
          Record an appeal
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          Link a case lodged at a higher court as the appeal against this
          decision. This file stays where it is — the relationship is recorded
          on the appeal and both registries are notified.
        </p>
        <form action={action} className="mt-5 flex flex-col gap-4">
          <input type="hidden" name="caseId" value={ctx.caseId} />
          <Field label="Appeal case" htmlFor="link-appeal" required>
            <Select id="link-appeal" name="appealCaseId" required defaultValue="">
              <option value="" disabled>
                {appeals.length === 0 ? "No eligible appeals found…" : "Choose the appeal case…"}
              </option>
              {appeals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.reference} — {a.courtName}
                </option>
              ))}
            </Select>
          </Field>
          {state.error && (
            <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
          )}
          {state.ok && (
            <p className="text-[13.5px] font-medium text-success" role="status">
              {state.message ?? "Appeal recorded."}
            </p>
          )}
          <button
            type="submit"
            disabled={pending || appeals.length === 0}
            className="inline-flex h-10 w-fit items-center rounded-md border border-ink/30 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper disabled:opacity-60"
          >
            {pending ? "Linking…" : "Link appeal"}
          </button>
        </form>
      </CardBody>
    </Card>
  );
}
