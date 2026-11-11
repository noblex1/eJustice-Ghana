"use client";

import { useActionState } from "react";
import { rejectAssistanceRequestStateAction } from "@/app/actions/assistance-actions";
import { Field, Textarea } from "@/components/ui/form";

export function AssistanceRejectForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(rejectAssistanceRequestStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="requestId" value={requestId} />
      <Field
        label="Reason"
        htmlFor="rej-reason"
        required
        hint="Shared with the client — be clear and courteous."
      >
        <Textarea
          id="rej-reason"
          name="reason"
          required
          minLength={10}
          maxLength={2000}
          className="min-h-24"
        />
      </Field>
      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          {state.message ?? "Request rejected."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-danger px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Rejecting…" : "Reject request"}
      </button>
    </form>
  );
}
