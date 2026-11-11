"use client";

import { useActionState } from "react";
import { provideAssistanceInfoStateAction } from "@/app/actions/assistance-actions";
import { Field, Textarea } from "@/components/ui/form";

/** Lets the client append clarifying information to an open request. */
export function ProvideInfoForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(provideAssistanceInfoStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="requestId" value={requestId} />
      <Field
        label="Additional information"
        htmlFor="pi-note"
        required
        hint="Anything the team should know — appended to your request as a dated update."
      >
        <Textarea
          id="pi-note"
          name="note"
          required
          minLength={5}
          maxLength={2000}
          className="min-h-24"
        />
      </Field>
      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          {state.message ?? "Information added."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add information"}
      </button>
    </form>
  );
}
