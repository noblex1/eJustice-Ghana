"use client";

/**
 * Client response form for a staff information request (§2). Submitting
 * returns the application to "under review" and notifies the assigned
 * staff member.
 */
import { useActionState } from "react";
import { provideInfoStateAction } from "@/app/actions/application-actions";
import { Field, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export function ProvideInfoForm({ applicationId }: { applicationId: string }) {
  const [state, action, pending] = useActionState(provideInfoStateAction, {});

  return (
    <form action={action} className="mt-4 flex flex-col gap-4">
      <input type="hidden" name="applicationId" value={applicationId} />
      <Field
        label="Your response"
        htmlFor="info-note"
        required
        error={state.fieldErrors?.note}
        hint="Write at least 10 characters. You can also upload documents below — they attach to this application."
      >
        <Textarea id="info-note" name="note" required minLength={10} placeholder="Provide the requested information…" />
      </Field>
      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success" role="status">
          Information submitted — your application is back under review.
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Submitting…" : "Submit response"}
        </Button>
      </div>
    </form>
  );
}
