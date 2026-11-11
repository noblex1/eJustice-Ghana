"use client";

import { useActionState } from "react";
import { updateAccountStateAction } from "@/app/actions/admin-actions";
import { Badge } from "@/components/ui/badge";
import type { Profile } from "@/lib/types";

export function RoleChanger({ target }: { target: Profile }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(updateAccountStateAction, {});

  return (
    <details className="mt-3 rounded-md border border-line bg-paper px-4 py-3">
      <summary className="cursor-pointer font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink">
        Change role or status
      </summary>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="userId" value={target.id} />
        <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
          Role
          <select name="role" defaultValue={target.role} className="h-9 rounded border border-line bg-white px-2 text-[13px]">
            <option value="party">Case party</option>
            <option value="lawyer">Lawyer</option>
            <option value="judge">Judge / Magistrate</option>
            <option value="registrar">Registrar</option>
            <option value="staff">eJustice Staff</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
          Court (officials)
          <select name="courtId" defaultValue={target.courtId ?? ""} className="h-9 w-56 rounded border border-line bg-white px-2 text-[13px]">
            <option value="">— none —</option>
            <option value="c-acc-hi">High Court, Accra</option>
            <option value="c-kum-hi">High Court, Kumasi</option>
            <option value="c-tema-ci">Circuit Court, Tema</option>
            <option value="c-tam-hi">High Court, Tamale</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
          Status
          <select name="status" defaultValue={target.status} className="h-9 rounded border border-line bg-white px-2 text-[13px]">
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="h-9 rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </form>
      {state.error && <p className="mt-2 text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="mt-2 text-[13px] font-medium text-success" role="status">Account updated and audited.</p>}
      <Badge tone="neutral" className="mt-2">Changes are audited</Badge>
    </details>
  );
}
