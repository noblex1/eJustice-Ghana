"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signUpAction } from "@/app/actions/auth-actions";
import { Field, Input } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

const REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Western North",
  "Central",
  "Eastern",
  "Volta",
  "Oti",
  "Bono",
  "Bono East",
  "Ahafo",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
] as const;

const PRACTICE_AREAS = [
  "Civil litigation",
  "Commercial",
  "Family",
  "Criminal",
  "Land & property",
  "Labour & employment",
  "Alternative dispute resolution",
] as const;

type RoleChoice = "party" | "lawyer";

const inputClass = "border-white/30 bg-white text-ink placeholder:text-muted h-11";

export function SignUpForm({ hostedDemo = false }: { hostedDemo?: boolean }) {
  const [state, formAction, pending] = useActionState(signUpAction, initialState);
  const [roleChoice, setRoleChoice] = useState<RoleChoice>("party");
  const [areas, setAreas] = useState<string[]>([]);

  const toggleArea = (area: string) => {
    setAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    );
  };

  const roleCards: {
    role: RoleChoice;
    title: string;
    body: string;
  }[] = [
    {
      role: "party",
      title: "Member of the public",
      body: "File claims, follow your cases online and receive official notifications.",
    },
    {
      role: "lawyer",
      title: "Legal practitioner",
      body: "Everything above, plus a verified listing in the national Lawyers directory.",
    },
  ];

  return (
    <div className="rounded-2xl border-2 border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-xl md:p-8">
      <header className="text-center">
        <h1 className="font-display text-3xl font-medium tracking-tight text-white drop-shadow-lg md:text-4xl">
          Create Account
        </h1>
        <p className="mt-2 text-sm text-white/90 drop-shadow md:text-base">
          Join the eJustice platform
        </p>
      </header>

      {hostedDemo && (
        <p className="mt-5 rounded-lg border border-gold/40 bg-black/25 px-4 py-3 text-[12.5px] leading-relaxed text-white/85">
          <strong className="font-semibold text-gold-bright">Public demo:</strong>{" "}
          this deployment runs on a temporary demo store, so accounts created
          here can disappear when the demo server restarts. For the full tour,
          sign in with one of the{" "}
          <Link href="/signin" className="font-medium underline underline-offset-4 hover:text-gold-bright">
            demo accounts
          </Link>
          .
        </p>
      )}

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        {state.error && (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-white" role="alert">
            {state.error}
          </p>
        )}

        {/* Role choice ------------------------------------------------ */}
        <div role="radiogroup" aria-label="Account type" className="grid gap-3 sm:grid-cols-2">
          {roleCards.map(({ role, title, body }) => {
            const selected = roleChoice === role;
            return (
              <button
                key={role}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setRoleChoice(role)}
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  selected
                    ? "border-gold bg-white/20 shadow-lg"
                    : "border-white/20 bg-white/5 hover:border-white/40"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={`size-4 rounded-full border-2 ${
                      selected ? "border-gold bg-gold" : "border-white/50"
                    }`}
                  />
                  <span className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white">
                    {title}
                  </span>
                </span>
                <span className="mt-2 block text-[12.5px] leading-relaxed text-white/75">
                  {body}
                </span>
              </button>
            );
          })}
        </div>
        <input type="hidden" name="role" value={roleChoice} />
        {areas.map((a) => (
          <input key={a} type="hidden" name="areas" value={a} />
        ))}

        {/* Shared account fields -------------------------------------- */}
        <Field label="Full name" htmlFor="fullName" error={state.fieldErrors?.fullName} required labelClassName="!text-white !font-medium !text-sm">
          <Input id="fullName" name="fullName" autoComplete="name" required className={inputClass} />
        </Field>
        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email} required labelClassName="!text-white !font-medium !text-sm">
          <Input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label="Phone" htmlFor="phone" error={state.fieldErrors?.phone} required labelClassName="!text-white !font-medium !text-sm">
          <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="024 000 0000" required className={inputClass} />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={state.fieldErrors?.password}
          required
          labelClassName="!text-white !font-medium !text-sm"
        >
          <Input id="password" name="password" type="password" autoComplete="new-password" required className={inputClass} />
        </Field>

        {/* Lawyer professional section -------------------------------- */}
        {roleChoice === "lawyer" && (
          <fieldset className="mt-2 rounded-xl border border-white/20 bg-white/5 p-4 sm:p-5">
            <legend className="px-2 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-bright">
              Professional details
            </legend>
            <p className="mt-1 text-[12.5px] leading-relaxed text-white/75">
              These details build your directory listing. It is published only
              after the registry verifies your bar enrolment.
            </p>
            <div className="mt-4 flex flex-col gap-4">
              <Field label="Ghana Bar enrolment number" htmlFor="ghanaBarNumber" error={state.fieldErrors?.ghanaBarNumber} required labelClassName="!text-white !font-medium !text-sm">
                <Input id="ghanaBarNumber" name="ghanaBarNumber" placeholder="e.g. BAR/2011/0427" required className={inputClass} />
              </Field>
              <Field label="Firm or chambers" htmlFor="practice" error={state.fieldErrors?.practice} required labelClassName="!text-white !font-medium !text-sm">
                <Input id="practice" name="practice" placeholder="e.g. Abafo & Partners" required className={inputClass} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Region" htmlFor="region" error={state.fieldErrors?.region} required labelClassName="!text-white !font-medium !text-sm">
                  <select
                    id="region"
                    name="region"
                    required
                    defaultValue="Greater Accra"
                    className="h-11 w-full rounded-md border border-white/30 bg-white px-3 text-[14.5px] text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Town / city" htmlFor="town" error={state.fieldErrors?.town} required labelClassName="!text-white !font-medium !text-sm">
                  <Input id="town" name="town" placeholder="e.g. Accra" required className={inputClass} />
                </Field>
              </div>
              <Field label="Year called to the bar" htmlFor="calledYear" error={state.fieldErrors?.calledYear} labelClassName="!text-white !font-medium !text-sm">
                <Input id="calledYear" name="calledYear" type="number" min={1950} max="2026" inputMode="numeric" className={inputClass} />
              </Field>
              <div>
                <span className="block text-sm font-medium text-white">
                  Practice areas <span aria-hidden className="text-danger">*</span>
                </span>
                {state.fieldErrors?.areas && (
                  <p className="mt-1 text-[12.5px] text-danger" role="alert">{state.fieldErrors.areas}</p>
                )}
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {PRACTICE_AREAS.map((area) => (
                    <label
                      key={area}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-[13px] text-white transition-colors hover:border-white/40"
                    >
                      <input
                        type="checkbox"
                        checked={areas.includes(area)}
                        onChange={() => toggleArea(area)}
                        className="size-4 accent-[#b9975b]"
                      />
                      {area}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </fieldset>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex h-12 items-center justify-center rounded-lg bg-gold px-8 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:opacity-60"
        >
          {pending ? "Creating…" : "Create account"}
        </button>
        <div className="flex items-center justify-center text-sm text-white">
          <Link href="/signin" className="font-medium underline-offset-4 hover:underline hover:text-gold-bright">
            Already have an account?
          </Link>
        </div>
      </form>
    </div>
  );
}
