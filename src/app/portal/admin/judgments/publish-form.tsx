"use client";

import { useActionState } from "react";
import { createJudgmentStateAction } from "@/app/actions/judgment-actions";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function PublishJudgmentForm({ courts }: { courts: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createJudgmentStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Case title" htmlFor="j-title" required hint="e.g. Asare v. Mensah (demo)">
        <Input id="j-title" name="title" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Decision date" htmlFor="j-date" required>
          <Input id="j-date" name="decidedOn" type="date" required />
        </Field>
        <Field label="Court" htmlFor="j-court">
          <Select id="j-court" name="courtId" defaultValue="">
            <option value="">— Not specified —</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field
        label="Case reference"
        htmlFor="j-ref"
        hint="Optional — links a platform matter in the cause list."
      >
        <Input id="j-ref" name="caseRef" placeholder="EJ-2026-000001" />
      </Field>
      <Field label="Headnote / summary" htmlFor="j-summary" required>
        <Textarea id="j-summary" name="summary" rows={3} required />
      </Field>
      <Field label="Full judgment text" htmlFor="j-body" required hint="Plain text. Powers the full-text search.">
        <Textarea id="j-body" name="body" rows={8} required />
      </Field>
      <Field label="Hosted PDF (optional)" htmlFor="j-file">
        <Input id="j-file" name="fileUrl" type="url" placeholder="https://…" />
      </Field>
      {state.error && (
        <p className="text-[13px] font-medium text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="text-[13px] font-medium text-success" role="status">
          {state.message ?? "Judgment published to the library."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Publishing…" : "Publish judgment"}
      </button>
    </form>
  );
}
