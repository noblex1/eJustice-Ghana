"use client";

import { useActionState } from "react";
import {
  bulkUploadScheduledHearingsStateAction,
  type BulkUploadResult,
} from "@/app/actions/schedule-actions";
import { Field, Textarea } from "@/components/ui/form";

const EXAMPLE = [
  "# Example format (remove these lines and paste your data):",
  "# courtName | location | scheduledAt | hearingType | caseRef | caseTitle | region | source | note",
  "",
  "High Court, Accra | Courtroom 4 | 2026-12-01 09:30 | Mention | EJ-2026-000041 | Brightline Supplies v. Asare | Greater Accra | High Court Registry, Accra",
  "District Court, Adjabeng | Courtroom 2 | 2026-12-03 | Directions | | | Greater Accra | Adjabeng District Registry | Adjourned from November list",
].join("\n");

export function BulkUploadForm() {
  const [state, action, pending] = useActionState<BulkUploadResult, FormData>(
    bulkUploadScheduledHearingsStateAction,
    {},
  );

  return (
    <form action={action} className="mt-3 flex flex-col gap-4">
      <Field
        label="Schedule lines"
        htmlFor="bulk-csv"
        required
        hint="Paste a registry list — one hearing per line, comma- or pipe-separated. Lines starting with # are ignored. Required columns: court name, location, date/time, hearing type and source."
      >
        <Textarea
          id="bulk-csv"
          name="csv"
          required
          placeholder="Paste your hearing schedule here (one per line)..."
          className="min-h-44 font-mono text-[12.5px]"
          defaultValue={EXAMPLE}
        />
      </Field>
      {state.error && !state.ok && (
        <p className="text-[13.5px] font-medium text-danger" role="alert">{state.message ?? state.error}</p>
      )}
      {state.ok && (
        <div className="text-[13.5px]" role="status">
          <p className="font-medium text-success">{state.message}</p>
        </div>
      )}
      {state.errors && state.errors.length > 0 && (
        <details className="rounded-md border border-warning/40 bg-warning/5 px-4 py-3 text-[13px]">
          <summary className="cursor-pointer font-medium text-warning">
            {state.errors.length} line{state.errors.length === 1 ? "" : "s"} skipped
          </summary>
          <ul className="mt-2 list-disc pl-5 text-muted">
            {state.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </details>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Importing…" : "Import hearings"}
      </button>
    </form>
  );
}
