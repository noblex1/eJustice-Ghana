"use client";

import { useActionState } from "react";
import { updateProfileStateAction } from "@/app/actions/notification-actions";
import { Field, Input } from "@/components/ui/form";

export function ProfileForm({ user }: { user: { fullName: string; phone?: string } }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(updateProfileStateAction, {});

  return (
    <form action={action} className="mt-4 flex flex-col gap-4">
      <Field label="Full name" htmlFor="fullName" required>
        <Input id="fullName" name="fullName" defaultValue={user.fullName} required />
      </Field>
      <Field label="Phone number" htmlFor="phone">
        <Input id="phone" name="phone" defaultValue={user.phone ?? ""} />
      </Field>
      {state.error && (
        <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
      )}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          Profile updated.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
