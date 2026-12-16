"use client";

import { Printer } from "lucide-react";

export function PrintButton({
  label = "Print",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={
        className ??
        "inline-flex h-10 items-center gap-2 rounded-md border border-ink/25 bg-white px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink print:hidden"
      }
    >
      <Printer className="size-4" aria-hidden />
      {label}
    </button>
  );
}
