"use client";

import { signOutAction } from "@/app/actions/auth-actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="rounded-md border border-white/25 px-3 py-1.5 font-label text-[11px] font-semibold uppercase tracking-[0.08em] text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        Sign out
      </button>
    </form>
  );
}
