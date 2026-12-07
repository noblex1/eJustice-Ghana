"use client";

import { useActionState } from "react";
import { updateAccountStateAction } from "@/app/actions/admin-actions";
import { Badge } from "@/components/ui/badge";
import { COURT_LEVEL_META, groupCourtsByLevel } from "@/lib/court-levels";
import type { Court, Profile } from "@/lib/types";

type CourtOption = Pick<Court, "id" | "name" | "type">;

export function RoleChanger({
  target,
  courts,
}: {
  target: Profile;
  courts: CourtOption[];
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(updateAccountStateAction, {});

  const groups = groupCourtsByLevel(courts as Court[]);
  const primary = target.courtId ?? "";
  const additional = new Set(
    (target.courtIds ?? []).filter((id) => id !== primary),
  );
  const isOfficial = target.role === "judge" || target.role === "registrar";

  return (
    <details className="mt-3 rounded-md border border-line bg-paper px-4 py-3">
      <summary className="cursor-pointer font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink">
        Change role, court or status
      </summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="userId" value={target.id} />
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
            Role
            <select name="role" defaultValue={target.role} className="h-9 rounded border border-line bg-white px-2 text-[13px]">
              <option value="party">Case party</option>
              <option value="lawyer">Lawyer</option>
              <option value="judge">Judge / Justice / Magistrate</option>
              <option value="registrar">Registrar</option>
              <option value="staff">eJustice Staff</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
            Primary court (officials)
            <select
              name="courtId"
              defaultValue={primary}
              className="h-9 w-64 rounded border border-line bg-white px-2 text-[13px]"
            >
              <option value="">— none —</option>
              {groups
                .filter((g) => g.courts.length > 0)
                .map((g) => (
                  <optgroup key={g.level} label={COURT_LEVEL_META[g.level].label}>
                    {g.courts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
            Status
            <select name="status" defaultValue={target.status} className="h-9 rounded border border-line bg-white px-2 text-[13px]">
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
        </div>

        <details className="rounded border border-line bg-white px-3 py-2">
          <summary className="cursor-pointer text-[12.5px] font-medium text-ink">
            Additional courts {additional.size > 0 ? `(${additional.size} selected)` : "(optional)"}
          </summary>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            For officials who serve more than one registry. The primary court is
            always included.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {groups
              .filter((g) => g.courts.length > 0)
              .map((g) => (
                <fieldset key={g.level} className="rounded border border-line/70 px-2.5 py-2">
                  <legend className="px-1 font-label text-[9.5px] font-medium uppercase tracking-[0.12em] text-muted">
                    {COURT_LEVEL_META[g.level].label}
                  </legend>
                  <div className="flex flex-col gap-1">
                    {g.courts.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-[12.5px] text-ink">
                        <input
                          type="checkbox"
                          name="courtIds"
                          value={c.id}
                          defaultChecked={additional.has(c.id)}
                          className="size-3.5 accent-ink"
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
          </div>
        </details>

        {isOfficial && !primary && (
          <p className="text-[12px] text-muted">
            Officials must have a primary court before they can sign in to a court dashboard.
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="h-9 w-fit rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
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
