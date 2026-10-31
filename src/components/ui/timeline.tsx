import { cn } from "@/lib/utils";
import { fmtDate, fmtShortDateTime } from "@/lib/format";
import { EVENT_LABELS } from "@/lib/constants";
import type { CaseEvent } from "@/lib/types";

/** Case activity timeline — most recent first. */
export function Timeline({ events }: { events: CaseEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-muted">No activity yet.</p>;
  }
  return (
    <ol className="relative flex flex-col">
      {events.map((e, i) => (
        <li key={e.id} className="relative flex gap-4 pb-8 last:pb-0">
          {/* connector */}
          <span aria-hidden className="absolute left-[7px] top-4 h-full w-px bg-line" style={{ display: i === events.length - 1 ? "none" : undefined }} />
          <span
            aria-hidden
            className={cn(
              "relative mt-1 block size-3.5 shrink-0 rounded-full border-2",
              e.type === "rejected" ? "border-danger bg-danger/20"
              : e.type === "correction_requested" ? "border-warning bg-warning/20"
              : e.type === "accepted" ? "border-success bg-success/20"
              : "border-ink bg-paper",
            )}
          />
          <div className="min-w-0">
            <p className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {fmtShortDateTime(e.at)}
            </p>
            <p className="mt-0.5 text-[15px] font-semibold text-ink">{e.label}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{e.detail}</p>
            <p className="mt-1 text-[13px] text-muted">— {e.actorLabel}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export { EVENT_LABELS, fmtDate };
