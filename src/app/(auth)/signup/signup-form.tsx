"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction } from "@/app/actions/auth-actions";
import { Field, Input } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initialState);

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

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        {state.error && (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-white" role="alert">
            {state.error}
          </p>
        )}
        <Field label="Full name" htmlFor="fullName" error={state.fieldErrors?.fullName} required labelClassName="!text-white !font-semibold !text-sm">
          <Input 
            id="fullName" 
            name="fullName" 
            autoComplete="name" 
            required 
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email} required labelClassName="!text-white !font-semibold !text-sm">
          <Input 
            id="email" 
            name="email" 
            type="email" 
            autoComplete="email" 
            required 
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <Field label="Phone" htmlFor="phone" error={state.fieldErrors?.phone} required labelClassName="!text-white !font-semibold !text-sm">
          <Input 
            id="phone" 
            name="phone" 
            type="tel" 
            autoComplete="tel" 
            placeholder="024 000 0000" 
            required 
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={state.fieldErrors?.password}
          required
          labelClassName="!text-white !font-semibold !text-sm"
        >
          <Input 
            id="password" 
            name="password" 
            type="password" 
            autoComplete="new-password" 
            required 
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex h-12 items-center justify-center rounded-lg bg-gold px-8 font-label text-[13px] font-semibold uppercase tracking-[0.08em] text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:opacity-60"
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
