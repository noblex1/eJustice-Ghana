"use client";

import { useTransition } from "react";
import { refreshNewsAction } from "./refresh-action";

export function RefreshNewsButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => refreshNewsAction())}
      className="inline-flex h-10 w-fit items-center gap-2 rounded-md border border-line bg-white px-4 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-paper hover:border-ink/30 disabled:opacity-60"
    >
      {pending ? "Refreshing…" : "Load latest"}
    </button>
  );
}
