"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[route-error]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-5 text-center">
      <p className="font-label text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
        Something went wrong
      </p>
      <h1 className="max-w-xl font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
        This page could not be loaded
      </h1>
      <p className="max-w-md text-[15px] leading-relaxed text-muted">
        There was a temporary problem preparing this page. Try again, or return to the public portal if the problem continues.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md border border-line bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/30"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}
