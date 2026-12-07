"use client";

import { useActionState } from "react";
import { upsertCourtStateAction } from "@/app/actions/admin-actions";
import { Field, Input, Select } from "@/components/ui/form";
import { COURT_TYPES, REGIONS } from "@/lib/constants";
import type { Court } from "@/lib/types";

export function CourtForm({ court }: { court?: Court }) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(upsertCourtStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      {court && <input type="hidden" name="id" value={court.id} />}
      <Field label="Court name" htmlFor={court ? `name-${court.id}` : "name"} required>
        <Input id={court ? `name-${court.id}` : "name"} name="name" defaultValue={court?.name} required />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Court level" htmlFor={court ? `type-${court.id}` : "type"} required>
          <Select id={court ? `type-${court.id}` : "type"} name="type" defaultValue={court?.type ?? "District Court"}>
            {COURT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Region" htmlFor={court ? `region-${court.id}` : "region"} required>
          <Select id={court ? `region-${court.id}` : "region"} name="region" defaultValue={court?.region ?? "Greater Accra"}>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
        </Field>
        <Field label="District / municipality" htmlFor={court ? `district-${court.id}` : "district"} required>
          <Input id={court ? `district-${court.id}` : "district"} name="district" defaultValue={court?.district} required />
        </Field>
      </div>
      {state.error && <p className="text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="text-[13px] font-medium text-success" role="status">{court ? "Court updated." : "Court added."}</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : court ? "Save court" : "Add court"}
      </button>
    </form>
  );
}
