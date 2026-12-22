"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function PortalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[portal-route-error]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-4 py-6">
      <p className="font-label text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        Portal error
      </p>
      <h1 className="font-display text-3xl font-medium tracking-tight text-ink">
        We could not load this page
      </h1>
      <p className="max-w-lg text-[15px] leading-relaxed text-muted">
        Your session is still active. Try loading the page again — if the problem persists, return to your dashboard.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
        >
          Try again
        </button>
        <Link
          href="/portal"
          className="inline-flex h-10 items-center rounded-md border border-line bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/30"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
