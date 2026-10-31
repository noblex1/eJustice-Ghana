"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInAction } from "@/app/actions/auth-actions";
import { DEMO_PASSWORD } from "@/lib/constants";
import { Field, Input } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="rounded-2xl border-2 border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-xl md:p-8">
      <header className="text-center">
        <h1 className="font-display text-3xl font-medium tracking-tight text-white drop-shadow-lg md:text-4xl">
          Sign In
        </h1>
        <p className="mt-2 text-sm text-white/90 drop-shadow md:text-base">
          Access your secure portal
        </p>
      </header>

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        {state.error && (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-white" role="alert">
            {state.error}
          </p>
        )}
        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email} required labelClassName="!text-white !font-semibold !text-sm">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <Field label="Password" htmlFor="password" error={state.fieldErrors?.password} required labelClassName="!text-white !font-semibold !text-sm">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border-white/30 bg-white text-ink placeholder:text-muted h-11"
          />
        </Field>
        <button
          type="submit"
          disabled={pending}
          className="mt-2 inline-flex h-12 items-center justify-center rounded-lg bg-gold px-8 font-label text-[13px] font-semibold uppercase tracking-[0.08em] text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <div className="flex items-center justify-center text-sm text-white">
          <Link href="/signup" className="font-medium underline-offset-4 hover:underline hover:text-gold-bright">
            Create account
          </Link>
        </div>
      </form>

      {/* Demo hint */}
      <div className="mt-6 rounded-lg border-2 border-gold/30 bg-gold/10 p-4 text-center backdrop-blur-sm">
        <p className="text-sm font-medium text-white">
          Demo: Use <strong className="text-gold-bright">admin@ejustice.demo</strong> / <strong className="text-gold-bright">{DEMO_PASSWORD}</strong>
        </p>
      </div>
    </div>
  );
}
