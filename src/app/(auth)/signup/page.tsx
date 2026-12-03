import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";
import { isSupabaseAuthMode } from "@/lib/supabase/auth";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account" };

/**
 * A serverless demo deployment cannot keep new accounts: every function
 * instance has its own /tmp, cleared on cold start. Registration used to
 * "succeed" and then bounce the visitor back to /signin from the next
 * instance, which looked like a broken sign-up. Until Supabase is
 * connected, be explicit and point people at the seeded demo accounts.
 */
function HostedDemoRegistrationNotice() {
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

      <div className="mt-6 rounded-lg border border-gold/40 bg-black/25 px-4 py-3 text-[13px] leading-relaxed text-white/85">
        <strong className="font-semibold text-gold-bright">Public demo:</strong>{" "}
        self-registration is switched off here because this deployment has no
        persistent database yet — accounts created on it would disappear. Use
        one of the demo accounts below to explore the full portal.
      </div>

      <section className="mt-5">
        <h2 className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-bright">
          Demo accounts
        </h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-white/75">
          Password for every account:{" "}
          <code className="rounded bg-white/15 px-1.5 py-0.5 text-white">{DEMO_PASSWORD}</code>
        </p>
        <ul className="mt-3 grid gap-1.5">
          {DEMO_ACCOUNTS.map((account) => (
            <li
              key={account.email}
              className="flex flex-col rounded-lg border border-white/15 bg-white/5 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-[13px] font-medium text-white">{account.label}</span>
              <span className="text-[11.5px] text-white/60">{account.email}</span>
            </li>
          ))}
        </ul>
      </section>

      <Link
        href="/signin"
        className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-lg bg-gold px-8 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl"
      >
        Go to sign in
      </Link>
    </div>
  );
}

export default function SignUpPage() {
  const hostedDemo = !isSupabaseAuthMode() && Boolean(process.env.VERCEL);
  if (hostedDemo) return <HostedDemoRegistrationNotice />;
  return <SignUpForm />;
}
