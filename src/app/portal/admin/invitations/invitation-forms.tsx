"use client";

import { useActionState } from "react";
import { createInvitationStateAction, revokeInvitationVoidAction } from "@/app/actions/admin-actions";

export function InvitationForm() {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(createInvitationStateAction, {});

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
        Email
        <input name="email" type="email" required className="h-10 w-64 rounded-md border border-line bg-white px-3 text-[14px]" />
      </label>
      <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
        Role
        <select name="role" className="h-10 rounded-md border border-line bg-white px-2 text-[14px]">
          <option value="lawyer">Lawyer</option>
          <option value="judge">Judge / Magistrate</option>
          <option value="registrar">Registrar</option>
          <option value="staff">eJustice Staff</option>
          <option value="admin">Administrator</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
        Court (officials)
        <select name="courtId" className="h-10 w-56 rounded-md border border-line bg-white px-2 text-[14px]">
          <option value="">— none —</option>
          <option value="c-acc-hi">High Court, Accra</option>
          <option value="c-kum-hi">High Court, Kumasi</option>
          <option value="c-tema-ci">Circuit Court, Tema</option>
          <option value="c-tam-hi">High Court, Tamale</option>
          <option value="c-cape-di">District Court, Cape Coast</option>
          <option value="c-tak-ci">Circuit Court, Takoradi</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create invitation"}
      </button>
      {state.error && <p className="w-full text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="w-full text-[13px] font-medium text-success" role="status">Invitation created.</p>}
    </form>
  );
}

export function RevokeButton({ id }: { id: string }) {
  return (
    <form action={revokeInvitationVoidAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-md border border-danger/40 px-3 py-1.5 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-danger hover:bg-danger hover:text-white"
      >
        Revoke
      </button>
    </form>
  );
}
