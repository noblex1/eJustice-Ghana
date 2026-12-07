"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInAction } from "@/app/actions/auth-actions";
import { Field, Input } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";
import type { ActionState } from "@/lib/action-state";

const initialState: ActionState = {};

export function SignInForm({ demoMode = false }: { demoMode?: boolean }) {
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
        <Field label="Email" htmlFor="email" error={state.fieldErrors?.email} required labelClassName="!text-white !font-medium !text-sm">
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
        <Field label="Password" htmlFor="password" error={state.fieldErrors?.password} required labelClassName="!text-white !font-medium !text-sm">
          <PasswordInput
            id="password"
            name="password"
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
          className="mt-2 inline-flex h-12 items-center justify-center rounded-lg bg-gold px-8 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <div className="flex items-center justify-center text-sm text-white">
          <Link href="/signup" className="font-medium underline-offset-4 hover:underline hover:text-gold-bright">
            Create account
          </Link>
        </div>
      </form>

      {demoMode && (
        <section className="mt-6 rounded-xl border border-white/20 bg-black/25 p-4 text-white">
          <h2 className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-bright">
            Demo accounts
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-white/75">
            Password for every account: <code className="rounded bg-white/15 px-1.5 py-0.5 text-white">{DEMO_PASSWORD}</code>
          </p>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className="flex flex-col rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-left transition-colors hover:border-gold/60 hover:bg-white/10 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-[13px] font-medium">{account.label}</span>
                <span className="text-[11.5px] text-white/60">{account.email}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-white/55">
            Tap an account to fill the form, then sign in.
          </p>
        </section>
      )}
    </div>
  );
}
