"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { submitAssistanceRequestStateAction } from "@/app/actions/assistance-actions";
import { Field, Textarea } from "@/components/ui/form";

export function AssistanceRequestForm({
  areas,
  regions,
}: {
  areas: string[];
  regions: string[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<
    {
      ok?: boolean;
      error?: string;
      message?: string;
      fieldErrors?: Record<string, string>;
      values?: Record<string, string>;
    },
    FormData
  >(submitAssistanceRequestStateAction, {});

  useEffect(() => {
    if (state.ok && state.values?.requestId) {
      router.push(`/portal/assistance/${state.values.requestId}?submitted=1`);
    }
  }, [state, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="What do you need help with?"
        htmlFor="ar-description"
        required
        hint="Describe your situation in your own words — the more context, the better the proposed match. (40–4000 characters)"
      >
        <Textarea
          id="ar-description"
          name="description"
          required
          minLength={40}
          maxLength={4000}
          className="min-h-40"
          placeholder="e.g. My landlord has refused to return my two months' rent deposit after I moved out in good condition…"
        />
        {state.fieldErrors?.description && (
          <p className="text-[13px] font-medium text-danger" role="alert">{state.fieldErrors.description}</p>
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Area of practice" htmlFor="ar-area" hint="Optional — helps us pick the right lawyer.">
          <select
            id="ar-area"
            name="areaOfPractice"
            className="h-11 w-full rounded-md border border-line bg-white px-3.5 text-[15px] text-text focus:border-ink/40 focus:outline-none"
          >
            {areas.map((a) => (
              <option key={a} value={a}>{a || "Not sure yet"}</option>
            ))}
          </select>
        </Field>
        <Field label="Region" htmlFor="ar-region" hint="Optional — where you need the lawyer.">
          <select
            id="ar-region"
            name="region"
            className="h-11 w-full rounded-md border border-line bg-white px-3.5 text-[15px] text-text focus:border-ink/40 focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r} value={r}>{r || "Anywhere"}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Urgency" required>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { value: "normal", label: "Normal", hint: "Review within a few working days" },
            { value: "urgent", label: "Urgent", hint: "A court deadline or time-critical matter" },
          ].map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-white px-3.5 py-3 text-[13.5px] text-ink transition-colors hover:border-gold/40"
            >
              <input
                type="radio"
                name="urgency"
                value={opt.value}
                defaultChecked={opt.value === "normal"}
                className="mt-1 size-4 accent-[#b9975b]"
              />
              <span>
                <span className="font-medium">{opt.label}</span>
                <span className="block text-[12.5px] text-muted">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </Field>

      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-fit items-center rounded-md bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Submitting…" : "Submit request"}
      </button>
    </form>
  );
}
