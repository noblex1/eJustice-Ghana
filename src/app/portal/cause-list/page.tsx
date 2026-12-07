import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { getCourt, listCourtsForUser } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { HEARING_TYPE_LABELS } from "@/lib/constants";
import { COURT_LEVEL_META } from "@/lib/court-levels";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Cause list" };

/**
 * Print-ready daily cause list for a court. The physical ritual of a
 * Ghanaian courtroom — now generated from live scheduling data instead
 * of a secretary's clipboard. Registry staff choose the court/date;
 * judges default to their own sitting. Officials attached to more than
 * one court pick between theirs; administrators may inspect any court.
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
      return { hearing: h, kase, judge };
    });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Daily cause list"
          intro="Sittings for the selected court and day. The table below is formatted for printing and posting at the registry."
        />
        <form className="flex flex-wrap items-end gap-3">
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
        </form>
      </div>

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

            <table className="mt-4 w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-line font-label text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  <th className="py-2.5 pr-3">Time</th>
                  <th className="py-2.5 pr-3">Case no.</th>
                  <th className="py-2.5 pr-3">Matter</th>
                  <th className="py-2.5 pr-3">Type</th>
                  <th className="py-2.5 pr-3">Presiding</th>
                  <th className="py-2.5 pr-3">Parties</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ hearing, kase, judge }) => (
                  <tr key={hearing.id} className="border-b border-line/70 align-top">
                    <td className="py-3 pr-3 whitespace-nowrap font-medium text-ink">
                      {fmtDateTime(hearing.startsAt).split(", ")[1] ?? fmtDateTime(hearing.startsAt)}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap font-serif text-[13px] text-gold">
                      {kase?.reference ?? "—"}
                    </td>
                    <td className="py-3 pr-3 text-ink">{kase?.title}</td>
                    <td className="py-3 pr-3 text-muted">{HEARING_TYPE_LABELS[hearing.type]}</td>
                    <td className="py-3 pr-3 whitespace-nowrap text-ink">{judge?.fullName ?? "—"}</td>
                    <td className="py-3 text-muted">
                      {kase?.parties.map((p) => p.fullName).join(" v ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[11.5px] text-muted">
              Generated by eJustice Ghana on {new Date().toLocaleString("en-GB")} ·
              Registrar certification pending digitised signature registry-wide rollout.
            </p>
          </CardBody>
        </Card>
      )}
    </>
  );
}
