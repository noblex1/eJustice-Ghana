"use client";

import { useMemo, useState } from "react";
import { Calculator, AlertTriangle } from "lucide-react";
import {
  formatCedis,
  writFeeFor,
  writFeeTables,
  type WritFeeLevel,
} from "@/lib/reference/fees";

const LEVELS = writFeeTables();

export function WritFeeCalculator() {
  const [level, setLevel] = useState<WritFeeLevel>("district");
  const [raw, setRaw] = useState("");

  const claim = useMemo(() => {
    const cleaned = raw.replace(/[₵¢,\s]/g, "").replace(/^ghs?/i, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }, [raw]);

  const result = useMemo(() => {
    if (claim === null || Number.isNaN(claim)) return null;
    return writFeeFor(level, claim);
  }, [level, claim]);

  const table = LEVELS.find((t) => t.id === level)!;

  const hint = (() => {
    if (raw.trim() === "") return "Enter the amount claimed in Ghana cedis.";
    if (claim !== null && Number.isNaN(claim)) return "Enter a valid amount, for example 15000.";
    if (claim === null) return "Enter the amount claimed in Ghana cedis.";
    if (result) return null;
    if (level === "circuit-high" && claim <= 5000) {
      return "The Circuit Court / High Court schedule starts at claims exceeding GH¢5,000.00. Check the District Court table for smaller claims.";
    }
    if (level === "district" && claim > 20000) {
      return "This exceeds the highest District Court band (GH¢20,000.00). Check the Circuit Court / High Court table.";
    }
    return "No band in the published schedule matches that amount.";
  })();

  return (
    <div className="rounded-xl border border-gold/25 bg-gradient-to-br from-white via-paper to-white p-6 shadow-sm md:p-8">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-gold/15 ring-1 ring-gold/25">
          <Calculator className="size-5 text-[#8a6d33]" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-xl font-medium text-ink md:text-2xl">
            Writ of Summons fee calculator
          </h2>
          <p className="mt-1 text-[14px] leading-relaxed text-muted">
            Estimate the C.I. 86 filing fee on a writ of summons from the claim value.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[1fr_1fr]">
        <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-ink">
          Court level
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as WritFeeLevel)}
            className="h-12 w-full min-w-0 rounded-lg border border-line bg-white px-3.5 text-[15px] font-normal transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            {LEVELS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-ink">
          Amount claimed (GH¢)
          <input
            inputMode="decimal"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="e.g. 15,000"
            className="h-12 w-full min-w-0 rounded-lg border border-line bg-white px-4 text-[15px] font-normal transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </label>
      </div>

      <div className="mt-5" aria-live="polite">
        {result ? (
          <div className="rounded-lg border border-gold/30 bg-gold/10 p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a6d33]">
                  Statutory writ fee — {result.label}
                </p>
                <p className="mt-1 font-display text-3xl font-medium tracking-tight text-ink">
                  {formatCedis(result.fee)}
                </p>
              </div>
              <p className="max-w-sm text-right text-[12.5px] leading-relaxed text-muted">
                Published band: {result.band.text}
              </p>
            </div>
            {result.ambiguous && (
              <p className="mt-4 flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2.5 text-[12.5px] leading-relaxed text-text">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <span>
                  The published Commercial Division bands overlap here. The figure
                  shown follows the band printed first; the overlapping band
                  ({result.alternatives.map((b) => b.text).join("; ")})
                  carries a fee of{" "}
                  {result.alternatives.map((b) => formatCedis(b.fee)).join(" / ")}.
                  Confirm with the registry.
                </span>
              </p>
            )}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-line bg-white/70 px-4 py-3 text-[13.5px] text-muted">
            {hint}
          </p>
        )}
      </div>

      <details className="mt-6 rounded-lg border border-line bg-white/70">
        <summary className="cursor-pointer px-4 py-3 text-[13px] font-medium text-ink marker:text-gold">
          View the {table.label} fee bands
        </summary>
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-line font-label text-[10px] uppercase tracking-[0.1em] text-muted">
                <th className="py-2 pr-3">Claim</th>
                <th className="py-2 text-right">Fee</th>
              </tr>
            </thead>
            <tbody>
              {table.bands.map((b, i) => (
                <tr key={i} className="border-b border-line/60 last:border-b-0">
                  <td className="py-2 pr-3 text-muted">{b.text}</td>
                  <td className="whitespace-nowrap py-2 text-right font-medium text-ink">
                    {formatCedis(b.fee)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        Calculates only the writ of summons fee under item 1 of the relevant
        schedule. Other fees (service, statement of claim, administrative fees,
        enforcement) apply separately. This is a reference tool, not legal advice.
      </p>
    </div>
  );
}
