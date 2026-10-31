import { Badge, BadgeTone } from "./badge";
import type { CaseStatus } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/constants";

export function StatusBadge({ status, className }: { status: CaseStatus; className?: string }) {
  const tone: BadgeTone =
    status === "accepted" ? "success"
    : status === "submitted" ? "warning"
    : status === "correction_requested" ? "warning"
    : status === "rejected" ? "danger"
    : "neutral";
  return (
    <Badge tone={tone} className={className}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
