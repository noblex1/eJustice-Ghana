import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import {
  courtMetrics,
  getCourt,
  listCourtCases,
  listCourtOfficers,
  listCourtUpcomingSittings,
} from "@/lib/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { StatusBadge } from "@/components/ui/status-badge";
import { COURT_LEVEL_META, courtLevelDescription, profileRoleLabel } from "@/lib/court-levels";

export const metadata = { title: "Court management" };

export default async function AdminCourtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;
  const court = getCourt(id);
  if (!court) notFound();

  const meta = COURT_LEVEL_META[court.type];
  const metrics = courtMetrics(court.id);
  const officers = listCourtOfficers(court.id);
  const cases = listCourtCases(court.id);
  const sittings = listCourtUpcomingSittings(court.id, 6);

  return (
    <>
      <Link
        href="/portal/admin/courts"
        className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted hover:text-ink"
      >
        ← Courts & levels
      </Link>

      <PageHeader
        title={court.name}
        intro={`${courtLevelDescription(court.type)} · ${court.district}, ${court.region} Region`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/portal/admin/invitations"
              className="inline-flex h-10 items-center rounded-md border border-line bg-white px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/40"
            >
              Invite official
            </Link>
            <Link
              href={`/portal/court?courtId=${court.id}`}
              className="inline-flex h-10 items-center rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              Open court dashboard
            </Link>
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge tone="ink">{meta.label}</Badge>
        <Badge tone="neutral">{meta.judicialTitle}</Badge>
        <Badge tone="neutral">{meta.registrarTitle}</Badge>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Cases on file", metrics.cases],
          ["Awaiting review", metrics.awaitingReview],
          ["Upcoming sittings", metrics.upcomingSittings],
          ["Officials", metrics.registrars + metrics.judicialOfficers],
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

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <SectionHeading title={`Officials (${officers.length})`} />
          {officers.length === 0 ? (
            <EmptyState
              title="No officials yet"
              description="Invite a registrar or judicial officer and attach them to this court."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {officers.map((officer) => (
                <li key={officer.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-medium text-ink">{officer.fullName}</p>
                    <p className="text-[12.5px] text-muted">{officer.email}</p>
                  </div>
                  <Badge tone={officer.role === "judge" ? "gold" : "neutral"}>
                    {profileRoleLabel(officer, court)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[12.5px] text-muted">
            Roles and court affiliations are managed on{" "}
            <Link href="/portal/admin/users" className="text-ink underline decoration-gold underline-offset-4">
              Users &amp; roles
            </Link>
            .
          </p>
        </section>

        <section>
          <SectionHeading title="Upcoming sittings" />
          {sittings.length === 0 ? (
            <EmptyState title="Nothing listed" description="Sittings scheduled for this court will appear here." />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {sittings.map(({ hearing, kase }) => (
                <li key={hearing.id} className="px-5 py-3.5">
                  <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                    {fmtDateTime(hearing.startsAt)} · {hearing.location}
                  </p>
                  <p className="mt-1 truncate text-[14.5px] font-medium text-ink">
                    {kase?.title ?? "Registry sitting"}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {kase ? kase.reference : hearing.type}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-10">
        <SectionHeading title={`Cases (${cases.length})`} />
        {cases.length === 0 ? (
          <EmptyState title="No cases" description="Filings at this court will appear here." />
        ) : (
          <ul className="flex flex-col gap-3">
            {cases.slice(0, 12).map((kase) => (
              <li key={kase.id}>
                <Link
                  href={`/portal/cases/${kase.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 hover:border-ink/25"
                >
                  <div className="min-w-0">
                    <p className="font-serif text-[13px] font-medium text-gold">{kase.reference}</p>
                    <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{kase.title}</p>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      Filed {fmtDate(kase.createdAt)}
                      {kase.appealOfCaseId ? " · appeal" : ""}
                    </p>
                  </div>
                  <StatusBadge status={kase.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
