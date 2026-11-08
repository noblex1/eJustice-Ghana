"use client";

import { useActionState } from "react";
import { changePasswordAction } from "@/app/actions/auth-actions";
import { Field, Input } from "@/components/ui/form";

export function PasswordForm() {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> },
    FormData
  >(changePasswordAction, {});

  return (
    <form action={action} className="mt-4 flex flex-col gap-4">
      <Field label="Current password" htmlFor="currentPassword" error={state.fieldErrors?.currentPassword} required>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="h-11" />
      </Field>
      <Field
        label="New password"
        htmlFor="newPassword"
        error={state.fieldErrors?.newPassword}
        required
        hint="At least 8 characters"
      >
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required className="h-11" />
      </Field>
      <Field label="Repeat new password" htmlFor="confirmPassword" error={state.fieldErrors?.confirmPassword} required>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required className="h-11" />
      </Field>

      {state.error && (
        <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          Password changed — your further visits go straight to your dashboard.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}
