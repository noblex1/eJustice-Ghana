import Link from "next/link";
import { requireUser } from "@/lib/auth";
import {
  listCasesForUser,
  listUpcomingHearingsForUser,
  listRegistrarQueue,
  adminMetrics,
} from "@/lib/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { STATUS_LABELS, ROLE_LABELS } from "@/lib/constants";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Dashboard" };

export default async function PortalDashboard({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const cases = await listCasesForUser(user);
  const hearings = await listUpcomingHearingsForUser(user);
  const metrics = await adminMetrics();

  const isPartySide = user.role === "party" || user.role === "lawyer";
  const open = cases.filter((c) => !["rejected", "closed"].includes(c.status));

  return (
    <>
      <PageHeader
        kicker={ROLE_LABELS[user.role]}
        title={`Welcome, ${user.fullName.split(" ")[0]}`}
        intro={
          isPartySide
            ? "Track your filings, submit corrections and follow scheduled hearings."
            : "Your caseload and pending actions, scoped to what you are authorised to see."
        }
        actions={
          isPartySide && (
            <Link
              href="/portal/cases/new"
              className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              File a claim
            </Link>
          )
        }
      />

      {denied && (
        <p className="mb-6 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          You do not have permission to view that page.
        </p>
      )}

      {/* Quick metrics */}
      <dl className="mb-10 grid gap-4 sm:grid-cols-3">
        {[
          [isPartySide ? "Active cases" : "Cases in view", open.length],
          ["Hearings ahead", hearings.length],
          ...(user.role === "registrar" || user.role === "admin"
            ? ([
                ["Awaiting your review", metrics.awaitingReview],
              ] as const)
            : []),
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

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        {/* Cases */}
        <section aria-labelledby="dash-cases">
          <div id="dash-cases">
            <SectionHeading title={isPartySide ? "Recent filings" : "Cases in view"} />
          </div>
          {cases.length === 0 ? (
            <EmptyState
              title="No cases yet"
              description={isPartySide ? "Start your first claim with the guided filing form." : undefined}
              action={
                isPartySide && (
                  <Link
                    href="/portal/cases/new"
                    className="font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-ink underline decoration-gold underline-offset-4"
                  >
                    File a claim
                  </Link>
                )
              }
            />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {cases.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/portal/cases/${c.id}`} className="group flex flex-col gap-2 px-5 py-4 hover:bg-paper">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-serif text-[13px] text-muted">{c.reference}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-[15px] font-medium text-ink group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">
                      {c.title}
                    </p>
                    <p className="text-[13px] text-muted">
                      {STATUS_LABELS[c.status]} · updated {fmtDate(c.updatedAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Hearings */}
        <section aria-labelledby="dash-hearings">
          <div id="dash-hearings">
            <SectionHeading title="Upcoming hearings" />
          </div>
          {hearings.length === 0 ? (
            <EmptyState title="Nothing scheduled" description="Hearings appear here once a registrar schedules them." />
          ) : (
            <ul className="flex flex-col gap-3">
              {hearings.map(({ hearing, kase }) => (
                <li key={hearing.id}>
                  <Link
                    href={`/portal/cases/${kase.id}`}
                    className="block rounded-lg border border-line bg-white p-4 hover:border-ink/25"
                  >
                    <p className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-gold">
                      {fmtDateTime(hearing.startsAt)}
                    </p>
                    <p className="mt-1 text-[14.5px] font-medium text-ink">
                      {kase.reference} — {kase.title}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted">{hearing.location}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
