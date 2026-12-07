"use client";

import { useActionState } from "react";
import { createInvitationStateAction, revokeInvitationVoidAction } from "@/app/actions/admin-actions";
import { COURT_LEVEL_META, groupCourtsByLevel } from "@/lib/court-levels";
import type { Court } from "@/lib/types";

export function InvitationForm({ courts }: { courts: Array<Pick<Court, "id" | "name" | "type">> }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(createInvitationStateAction, {});
  const groups = groupCourtsByLevel(courts);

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
          <option value="judge">Judge / Justice / Magistrate</option>
          <option value="registrar">Registrar</option>
          <option value="staff">eJustice Staff</option>
          <option value="admin">Administrator</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
        Court (officials)
        <select
          name="courtId"
          className="h-10 w-64 rounded-md border border-line bg-white px-2 text-[14px]"
        >
          <option value="">— none —</option>
          {groups
            .filter((g) => g.courts.length > 0)
            .map((g) => (
              <optgroup key={g.level} label={COURT_LEVEL_META[g.level].label}>
                {g.courts.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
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
