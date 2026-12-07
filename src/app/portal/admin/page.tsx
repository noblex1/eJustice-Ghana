import { requireRole } from "@/lib/auth";
import {
  adminMetrics,
  courtLevelSummary,
  listCasesByStatus,
  listAuditEvents,
  listUpcomingHearingsScoped,
} from "@/lib/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { STATUS_LABELS, HEARING_TYPE_LABELS, ROLE_LABELS } from "@/lib/constants";
import type { CaseStatus } from "@/lib/types";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Operational overview" };

export default async function AdminOverviewPage() {
  await requireRole("admin");
  const [metrics, audit, upcoming, levels] = await Promise.all([
    adminMetrics(),
    listAuditEvents(),
    listUpcomingHearingsScoped(6),
    courtLevelSummary(),
  ]);

  // Filings by status (report)
  const byStatus = Object.entries(STATUS_LABELS).map(([status, label]) => ({
    label,
    count: listCasesByStatus([status as CaseStatus]).length,
  }));

  return (
    <>
      <PageHeader
        title="Operational overview"
        intro="Permission-scoped operational metrics. These are demo figures from labelled prototype data — they are not official court statistics."
      />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Cases in system", metrics.cases],
          ["Awaiting review", metrics.awaitingReview],
          ["Upcoming hearings", metrics.upcomingHearings],
          ["Pending invitations", metrics.pendingInvitations],
          ["Accounts", metrics.accounts],
          ["Directory: pending", metrics.pendingLawyerListings],
          ["Directory: verified", metrics.verifiedLawyerListings],
          ["Lawyer accounts", metrics.accountsByRole.lawyer],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <CardBody>
              <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">
                {label}
              </dt>
              <dd className="mt-1 font-display text-3xl font-medium text-ink">{String(value)}</dd>
            </CardBody>
          </Card>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        {/* Courts by level */}
        <section>
          <SectionHeading title="Courts by level" />
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
            {levels.map((row) => (
              <li key={row.level} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink">{row.meta.label}</p>
                  <p className="text-[12px] text-muted">
                    {row.courts} {row.courts === 1 ? "court" : "courts"} · {row.officials}{" "}
                    {row.officials === 1 ? "official" : "officials"} · {row.meta.judicialTitle}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-display text-lg text-ink">{row.cases}</span>
                  {row.awaitingReview > 0 && (
                    <span className="ml-1 text-[12px] text-muted">({row.awaitingReview} pending)</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Accounts by role */}
        <section>
          <SectionHeading title="Accounts by role" />
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
            {Object.entries(ROLE_LABELS).map(([role, label]) => (
              <li key={role} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-[14px] text-ink">{label}</span>
                <span className="font-display text-lg text-ink">
                  {metrics.accountsByRole[role as keyof typeof metrics.accountsByRole]}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Filings by status */}
        <section>
          <SectionHeading title="Filings by status" />
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
            {byStatus.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-[14px] text-ink">{row.label}</span>
                <span className="font-display text-lg text-ink">{row.count}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Upcoming hearings */}
        <section>
          <SectionHeading title="Upcoming hearings" />
          {upcoming.length === 0 ? (
            <EmptyState title="No hearings scheduled" />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {upcoming.map(({ hearing, kase }) => (
                <li key={hearing.id} className="px-5 py-3.5">
                  <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                    {fmtDateTime(hearing.startsAt)} · {HEARING_TYPE_LABELS[hearing.type]}
                  </p>
                  <p className="mt-0.5 text-[14.5px] font-medium text-ink">
                    {kase.reference} — {kase.title}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent administrator activity */}
      <section className="mt-10">
        <SectionHeading title="Recent administrative activity" />
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
          {audit.slice(0, 8).map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <span className="text-[14px] text-ink">
                {e.actorLabel} — {e.action} ({e.targetType})
              </span>
              <span className="text-[12.5px] text-muted">{fmtDate(e.at)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-muted">
          Full audit trail: <span className="font-medium text-ink">Administration → Audit log</span>.
        </p>
      </section>
    </>
  );
}
