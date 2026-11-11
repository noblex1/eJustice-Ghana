"use client";

import { useActionState } from "react";
import { addStaffNoteStateAction } from "@/app/actions/staff-actions";
import { Field, Textarea } from "@/components/ui/form";

export function StaffNoteForm({ applicationId }: { applicationId: string }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(addStaffNoteStateAction, {});

  return (
    <form action={action} className="mt-3 flex flex-col gap-4">
      <input type="hidden" name="applicationId" value={applicationId} />
      <Field
        label="Add a note"
        htmlFor="staff-note"
        required
        hint="Internal notes stay in this workspace. Notes marked visible to the client appear on their application timeline."
      >
        <Textarea id="staff-note" name="note" required className="min-h-20" />
      </Field>
      <label className="flex w-fit items-center gap-2.5 text-[14px] text-text">
        <input
          type="checkbox"
          name="visibleToClient"
          className="size-4 rounded border-line accent-[#b08d3e]"
        />
        Visible to client
      </label>
      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="text-[13.5px] font-medium text-success" role="status">{state.message ?? "Note added."}</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add note"}
      </button>
    </form>
  );
}
