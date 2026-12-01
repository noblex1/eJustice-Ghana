import { requireRole } from "@/lib/auth";
import {
  listHearingReminders,
  reminderWindowOverview,
} from "@/lib/hearing-reminder-data";
import { formatCourtDate } from "@/lib/court-notices";
import { REMINDER_KIND_LABELS, REMINDER_STATUS_LABELS } from "@/lib/constants";
import { fmtDateTime, fmtShortDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { AlertCircle, CheckCircle, Clock, XCircle } from "lucide-react";
import type { HearingReminderStatus } from "@/lib/types";

export const metadata = { title: "Hearing reminders" };

const STATUS_TONES: Record<HearingReminderStatus, BadgeTone> = {
  pending: "warning",
  sent: "success",
  failed: "danger",
  skipped: "neutral",
};

export default async function HearingRemindersPage() {
  const user = await requireRole("registrar", "admin");
  const [overview, reminders] = await Promise.all([
    reminderWindowOverview(),
    listHearingReminders(user),
  ]);

  const sent = reminders.filter((r) => r.status === "sent").length;
  const failed = reminders.filter((r) => r.status === "failed").length;
  const skipped = reminders.filter((r) => r.status === "skipped").length;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Hearing reminders"
        intro="Automatic day-before and morning-of nudges to every counsel and litigant on record (Circular JS/2026/012). Reminders fire from 09:00 the day before and 07:00 on the morning of a sitting, Ghana time; sittings covered by a no-sitting notice are never reminded."
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Summary label="Reminders sent" value={sent} tone="success" />
        <Summary label="Failed (auto-retried)" value={failed} tone="danger" />
        <Summary label="Without email" value={skipped} tone="warning" />
        <Summary label="Sittings in next 48h" value={overview.sittings.length} tone="ink" />
      </div>

      <section className="mt-10">
        <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
          Next 48 hours
        </h2>
        <p className="mt-1 text-[13.5px] text-muted">
          Every upcoming sitting with the contacts on record for it. As at{" "}
          {fmtShortDateTime(overview.now)}.
        </p>

        {overview.sittings.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No sittings in the reminder window"
            description="Hearings and published schedule entries within the next 48 hours will appear here with their reminder coverage."
          />
        ) : (
          <div
            className="mt-4 max-h-96 overflow-auto rounded-lg border border-line bg-white"
            role="region"
            aria-labelledby="window-table-caption"
            tabIndex={0}
          >
            <table className="w-full text-left text-[13.5px]">
              <caption id="window-table-caption" className="sr-only">
                Sittings within the reminder window
              </caption>
              <thead className="sticky top-0 z-10 bg-paper">
                <tr className="border-b border-line text-[12px] font-medium uppercase tracking-wider text-muted">
                  <th scope="col" className="px-4 py-2.5">Matter</th>
                  <th scope="col" className="px-4 py-2.5">Sitting</th>
                  <th scope="col" className="px-4 py-2.5">Contacts</th>
                  <th scope="col" className="px-4 py-2.5">Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {overview.sittings.map((s) => (
                  <tr key={`${s.sitting.sittingKind}-${s.sitting.id}`}>
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium text-text">
                        {s.sitting.caseReference ?? s.sitting.id}
                      </p>
                      {s.sitting.caseTitle && (
                        <p className="mt-0.5 text-[12.5px] text-muted">{s.sitting.caseTitle}</p>
                      )}
                      <p className="mt-0.5 text-[12px] text-muted">{s.sitting.courtName}</p>
                    </td>
                    <td className="px-4 py-3 align-top text-muted">
                      {fmtDateTime(s.sitting.startsAt)}
                    </td>
                    <td className="px-4 py-3 align-top text-muted">
                      {s.recipientCount === 0
                        ? "None on record"
                        : `${s.withEmail}/${s.recipientCount} with email`}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {s.coveredByNotice ? (
                        <Badge tone="danger">No-sitting notice — suppressed</Badge>
                      ) : s.kinds.length > 0 ? (
                        <span className="flex flex-col gap-1">
                          {s.kinds.map((kind) => (
                            <Badge key={kind} tone="gold">{REMINDER_KIND_LABELS[kind]}</Badge>
                          ))}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
                          <Clock className="size-3.5" aria-hidden />
                          Not yet due
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
          Delivery log
        </h2>
        <p className="mt-1 text-[13.5px] text-muted">
          Every reminder attempt is recorded once per sitting, person and kind — the
          accountability evidence required by the circular. Failed attempts are retried
          automatically on the next sweep.
        </p>

        {reminders.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No reminders delivered yet"
            description="Automatic reminders will appear here as sittings enter the reminder window."
          />
        ) : (
          <div
            className="mt-4 max-h-[32rem] overflow-auto rounded-lg border border-line bg-white"
            role="region"
            aria-labelledby="reminder-log-caption"
            tabIndex={0}
          >
            <table className="w-full text-left text-[13.5px]">
              <caption id="reminder-log-caption" className="sr-only">
                Hearing reminder delivery log
              </caption>
              <thead className="sticky top-0 z-10 bg-paper">
                <tr className="border-b border-line text-[12px] font-medium uppercase tracking-wider text-muted">
                  <th scope="col" className="px-4 py-2.5">Recipient and matter</th>
                  <th scope="col" className="px-4 py-2.5">Sitting</th>
                  <th scope="col" className="px-4 py-2.5">Kind</th>
                  <th scope="col" className="px-4 py-2.5">Delivery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reminders.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium text-text">{r.recipientName}</p>
                      <p className="mt-0.5 text-[12px] text-muted">{r.recipientRole}</p>
                      {r.caseReference && (
                        <p className="mt-0.5 text-[12.5px] text-muted">{r.caseReference}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-muted">
                      {fmtDateTime(r.startsAt)}
                      <p className="mt-0.5 text-[12px] text-muted">{r.courtName}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Badge tone="neutral">{REMINDER_KIND_LABELS[r.kind]}</Badge>
                      <p className="mt-1 text-[12px] text-muted">
                        {formatCourtDate(r.startsAt.slice(0, 10))}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Badge tone={STATUS_TONES[r.status]}>
                        {r.status === "sent" && <CheckCircle className="mr-1 size-3" aria-hidden />}
                        {r.status === "failed" && <XCircle className="mr-1 size-3" aria-hidden />}
                        {r.status === "skipped" && <AlertCircle className="mr-1 size-3" aria-hidden />}
                        {REMINDER_STATUS_LABELS[r.status]}
                      </Badge>
                      {r.email && <p className="mt-1 text-[12px] text-muted">{r.email}</p>}
                      {r.sentAt && (
                        <p className="mt-1 text-[11.5px] text-muted">
                          {fmtShortDateTime(r.sentAt)}
                        </p>
                      )}
                      {r.emailError && (
                        <p className="mt-1 max-w-64 text-[11.5px] text-danger">{r.emailError}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "ink" | "success" | "danger" | "warning";
}) {
  const tones = {
    ink: "border-line bg-sand/10 text-text",
    success: "border-success/30 bg-success/5 text-success",
    danger: "border-danger/30 bg-danger/5 text-danger",
    warning: "border-warning/30 bg-warning/5 text-warning",
  };
  return (
    <div className={`rounded-lg border p-4 ${tones[tone]}`}>
      <p className="text-[12px] font-medium uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-1 text-[24px] font-semibold">{value}</p>
    </div>
  );
}
