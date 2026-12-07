import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getCourt, listAssignedCases, listAssignedHearings } from "@/lib/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { HEARING_TYPE_LABELS, STATUS_LABELS } from "@/lib/constants";
import { COURT_LEVEL_META } from "@/lib/court-levels";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Judicial docket" };

/**
 * Judicial workbench. The same route serves a Supreme Court Justice, a
 * Court of Appeal Justice, a High Court Judge, a Circuit Court Judge and
 * a District Court Magistrate — the court's level supplies the title and
 * the roster context, while the docket stays personal to the officer.
 */
export default async function JudgeDashboardPage() {
  const user = await requireRole("judge", "admin");
  const court = user.courtId ? getCourt(user.courtId) : undefined;
  const [assigned, hearings] = await Promise.all([
    listAssignedCases(user.id),
    listAssignedHearings(user.id),
  ]);

  const awaitingJudgment = assigned.filter((c) => c.status === "accepted");
  const closed = assigned.filter((c) => c.status === "closed");
  const meta = court ? COURT_LEVEL_META[court.type] : undefined;
  const title = meta ? `${meta.judicialTitle} dashboard` : "Judicial docket";

  return (
    <>
      <PageHeader
        title={title}
        intro={
          court
            ? `Cases assigned to your docket and your upcoming sittings at ${court.name}.`
            : "Cases assigned to your docket and your upcoming sittings."
        }
        actions={
          court ? (
            <Link
              href="/portal/court"
              className="inline-flex h-10 items-center rounded-md border border-line bg-white px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/40"
            >
              Court overview
            </Link>
          ) : undefined
        }
      />

      {court && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge tone="ink">{court.type}</Badge>
          <Badge tone="neutral">{court.name}</Badge>
          <Badge tone="gold">{meta?.judicialTitle}</Badge>
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Assigned cases", assigned.length],
          ["Active matters", awaitingJudgment.length],
          ["Upcoming sittings", hearings.length],
          ["Concluded", closed.length],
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

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <SectionHeading title="Assigned cases" />
          {assigned.length === 0 ? (
            <EmptyState
              title="No assignments yet"
              description="Cases assigned to you by the registrar will appear here."
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {assigned.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/portal/cases/${c.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 hover:border-ink/25"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-[13.5px] font-medium text-gold">{c.reference}</p>
                      <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{c.title}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        Filed {fmtDate(c.createdAt)} · updated {fmtDate(c.updatedAt)}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionHeading title="Upcoming sittings" />
          {hearings.length === 0 ? (
            <EmptyState title="No sittings scheduled" description="Scheduled hearings on your assigned cases appear here." />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {hearings.slice(0, 6).map(({ hearing, kase }) => (
                <li key={hearing.id} className="px-5 py-3.5">
                  <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                    {fmtDateTime(hearing.startsAt)} · {HEARING_TYPE_LABELS[hearing.type]}
                  </p>
                  <Link href={`/portal/cases/${kase.id}`} className="mt-1 block truncate text-[15px] font-medium text-ink hover:underline">
                    {kase.title}
                  </Link>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {kase.reference} · {STATUS_LABELS[kase.status]}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
