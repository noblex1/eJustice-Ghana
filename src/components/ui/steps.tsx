"use client";

import { cn } from "@/lib/utils";

/** Progress tracker for the guided filing journey. */
export function Steps({
  steps,
  current,
  className,
}: {
  steps: string[];
  current: number; // 0-based; completed steps index < current
  className?: string;
}) {
  return (
    <ol className={cn("flex flex-wrap items-center gap-x-2 gap-y-3", className)}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex size-6 items-center justify-center rounded-full border font-label text-[11px] font-medium",
                done && "border-success bg-success text-white",
                active && "border-ink bg-ink text-white",
                !done && !active && "border-line bg-white text-muted",
              )}
            >
              {done ? "✓" : i + 1}
            </span>
            <span
              className={cn(
                "font-label text-[11px] font-medium uppercase tracking-[0.08em]",
                active ? "text-ink" : done ? "text-success" : "text-muted",
              )}
            >
              {label}
            </span>
            {i < steps.length - 1 && <span aria-hidden className="mx-1 h-px w-6 bg-line" />}
          </li>
        );
      })}
    </ol>
  );
}
