import { AlertCircle } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { getCourt, listCourtsForUser } from "@/lib/queries";
import { COURT_LEVEL_META } from "@/lib/court-levels";
import { hasActiveCourtNotice } from "@/lib/court-notice-data";
import type { Hearing } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { PrintButton } from "@/components/ui/print-button";

export const metadata = { title: "Cause list" };

/** Hearing type → the stage wording used on Ghanaian cause lists. */
const STAGE_LABELS: Record<Hearing["type"], string> = {
  mention: "FOR MENTION",
  directions: "FOR DIRECTIONS",
  trial: "FOR TRIAL",
  judgment: "FOR JUDGMENT",
};

function sittingTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Print-ready daily cause list for a court. The physical ritual of a
 * Ghanaian courtroom — now generated from live scheduling data instead
 * of a secretary's clipboard. Registry staff choose the court/date;
 * judges default to their own sitting. Officials attached to more than
 * one court pick between theirs; administrators may inspect any court.
 *
 * Layout follows the cause lists posted at Ghanaian registries: numbered
 * rows with SUIT NO. / PLAINTIFF / DEFENDANT / STAGE / TIME, grouped under
 * the presiding judge ("BEFORE ..."). A published no-sitting notice for
 * the day is shown prominently at the top.
 */
export default async function CauseListPage({
  searchParams,
}: {
  searchParams: Promise<{ courtId?: string; date?: string }>;
}) {
  const user = await requireRole("registrar", "admin", "judge");
  const params = await searchParams;
  const db = getDB();

  const courts = listCourtsForUser(user);
  const defaultCourtId =
    user.role === "registrar" || user.role === "judge"
      ? (user.courtId ?? courts[0]?.id)
      : (params.courtId ?? courts[0]?.id);
  const courtId = params.courtId || defaultCourtId || "";
  const date = params.date || new Date().toISOString().slice(0, 10);
  const dayStart = `${date}T00:00:00.000Z`;
  const dayEnd = `${date}T23:59:59.999Z`;

  const court = getCourt(courtId);
  const noSitting = courtId ? await hasActiveCourtNotice(courtId, date) : false;

  const rows = db.hearings
    .filter((h) => {
      if (h.courtId !== courtId) return false;
      if (h.startsAt < dayStart || h.startsAt > dayEnd) return false;
      return h.status === "scheduled" || h.status === "rescheduled";
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((h) => {
      const kase = db.cases.find((c) => c.id === h.caseId);
      const judge = db.profiles.find((p) => p.id === kase?.assignedJudgeId);
      const plaintiffs =
        kase?.parties.filter((p) => p.role === "claimant") ?? [];
      const defendants =
        kase?.parties.filter((p) => p.role === "defendant") ?? [];
      return {
        hearing: h,
        kase,
        judge,
        plaintiff:
          plaintiffs.map((p) => p.fullName).join(", ") || kase?.title || "—",
        defendant: defendants.map((p) => p.fullName).join(", ") || "—",
      };
    });

  // Group sittings under the presiding judge, preserving time order.
  const groups: Array<{
    key: string;
    judgeName: string;
    rows: typeof rows;
  }> = [];
  for (const row of rows) {
    const key = row.judge?.id ?? "__unassigned__";
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        judgeName: row.judge?.fullName ?? "Presiding Judge",
        rows: [],
      };
      groups.push(group);
    }
    group.rows.push(row);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <PageHeader
          title="Daily cause list"
          intro="Sittings for the selected court and day, formatted for printing and posting at the registry."
        />
        <form className="flex flex-wrap items-end gap-3 print:hidden">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink">
            Court
            <select
              name="courtId"
              defaultValue={courtId}
              disabled={courts.length <= 1}
              className="h-10 w-56 rounded-md border border-line bg-white px-2.5 text-[14px] disabled:opacity-60"
            >
              {courts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-medium text-ink">
            Date
            <input
              type="date"
              name="date"
              defaultValue={date}
              className="h-10 rounded-md border border-line bg-white px-3 text-[14px]"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
          >
            Build list
          </button>
          <PrintButton label="Print list" className="inline-flex h-10 items-center gap-2 rounded-md border border-ink/25 bg-white px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink" />
        </form>
      </div>

      {noSitting && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 px-5 py-4 print:border-2 print:border-ink print:bg-white">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-warning print:text-ink" aria-hidden />
          <div>
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink">
              Court will not sit
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-text">
              A court notice has been published for {court?.name ?? "this court"} on{" "}
              {new Date(`${date}T09:00:00`).toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              . The sittings below will not proceed as listed — affected parties and
              counsel have been notified. Contact the registry for the next sitting
              date.
            </p>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="No sittings on this day"
          description="Hearings scheduled for the selected court and date will appear here."
        />
      ) : (
        <Card className="mt-6">
          <CardBody className="print:shadow-none">
            {/* Print masthead */}
            <div className="border-b-2 border-ink pb-4 print:pb-3">
              <p className="font-label text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
                Judicial Service of Ghana
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium text-ink">
                {court?.name ?? "Court"} — Cause List
              </h2>
              <p className="mt-1 text-[14px] text-ink/70">
                {court ? `${COURT_LEVEL_META[court.type].label} · ${court.district} · ` : ""}
                {new Date(`${date}T09:00:00`).toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>

            {groups.map((group) => (
              <section key={group.key} className="mt-6 break-inside-avoid">
                <div className="mb-3 border-y border-ink/80 bg-paper px-3 py-2 print:bg-white">
                  <p className="text-center font-display text-[15px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Before {group.judgeName}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13.5px]">
                    <thead>
                      <tr className="border-b border-ink/60 font-label text-[10px] uppercase tracking-[0.08em] text-muted">
                        <th className="w-10 py-2.5 pr-2">No.</th>
                        <th className="py-2.5 pr-3">Suit No.</th>
                        <th className="py-2.5 pr-3">Plaintiff</th>
                        <th className="py-2.5 pr-3">Defendant</th>
                        <th className="whitespace-nowrap py-2.5 pr-3">Stage</th>
                        <th className="whitespace-nowrap py-2.5">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map(({ hearing, kase, plaintiff, defendant }, idx) => (
                        <tr key={hearing.id} className="border-b border-line/70 align-top">
                          <td className="py-3 pr-2 font-medium text-ink">{idx + 1}</td>
                          <td className="whitespace-nowrap py-3 pr-3 font-serif text-[13px] text-gold">
                            {kase?.reference ?? "—"}
                          </td>
                          <td className="py-3 pr-3 text-ink">{plaintiff}</td>
                          <td className="py-3 pr-3 text-ink">{defendant}</td>
                          <td className="whitespace-nowrap py-3 pr-3 font-label text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
                            {STAGE_LABELS[hearing.type]}
                          </td>
                          <td className="whitespace-nowrap py-3 font-medium text-ink">
                            {sittingTime(hearing.startsAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}

            <p className="mt-5 text-[11.5px] text-muted">
              Generated by eJustice Ghana on {new Date().toLocaleString("en-GB")} ·
              Registrar certification pending digitised signature registry-wide rollout.
            </p>
          </CardBody>
        </Card>
      )}
    </>
  );
}
