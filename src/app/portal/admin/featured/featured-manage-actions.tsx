"use client";

import { useState, useTransition } from "react";
import { manageFeaturedListingAction } from "@/app/actions/services-admin-actions";

/** Admin override actions for a lawyer's featured window: manual
 *  activation for N days (no payment), or removal. */
export function FeaturedManageActions({
  listingId,
  featuredActive,
  defaultDays,
}: {
  listingId: string;
  featuredActive: boolean;
  defaultDays: number;
}) {
  const [days, setDays] = useState(String(defaultDays));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (payload: { listingId: string; action: "activate" | "remove"; days?: string }) => {
    setError(null);
    startTransition(async () => {
      const state = await manageFeaturedListingAction(payload);
      if (!state.ok) setError(state.error ?? "Action failed — try again.");
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`fm-days-${listingId}`}>
          Days
        </label>
        <input
          id={`fm-days-${listingId}`}
          type="number"
          min={1}
          max={365}
          value={days}
          onChange={(e) => setDays(e.target.value)}
          className="h-8 w-16 rounded-md border border-line bg-white px-2 text-[13px] text-ink focus:border-ink/40 focus:outline-none"
          aria-label="Days to feature"
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => run({ listingId, action: "activate", days })}
          className="inline-flex h-8 items-center rounded-md border border-ink/25 bg-white px-3 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper disabled:opacity-60"
        >
          {pending ? "…" : featuredActive ? "Extend" : "Activate"}
        </button>
        {featuredActive && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run({ listingId, action: "remove" })}
            className="inline-flex h-8 items-center rounded-md px-2 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-danger/90 hover:text-danger disabled:opacity-60"
          >
            Remove
          </button>
        )}
      </div>
      {error && <p className="text-[12px] font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}
