import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ClipboardList, Gavel, ScrollText, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import {
  caseCourtLevel,
  courtMetrics,
  getCourt,
  listCourtCases,
  listCourtOfficers,
  listCourtUpcomingSittings,
  listCourtsForUser,
} from "@/lib/queries";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { StatusBadge } from "@/components/ui/status-badge";
import { COURT_LEVEL_META, courtLevelDescription, profileRoleLabel } from "@/lib/court-levels";

export const metadata = { title: "Court overview" };

/**
 * Court-specific environment. The same page serves every level: the
 * court's record decides the title, the roster titles and the workflow
 * guidance, while permissions decide which court(s) the viewer may see.
 */
export default async function CourtOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ courtId?: string }>;
}) {
  const user = await requireRole("registrar", "judge", "admin");
  const { courtId } = await searchParams;

  const available = listCourtsForUser(user);
  if (available.length === 0) {
    return (
      <>
        <PageHeader
          title="No court assigned"
          intro="Your account is not yet attached to a court. An administrator must assign you before court records can be shown."
        />
        <EmptyState
          title="Awaiting court assignment"
          description="Ask an administrator to attach your account to the court you serve."
        />
      </>
    );
  }

  const selectedId = courtId && available.some((c) => c.id === courtId)
    ? courtId
    : (user.courtId && available.some((c) => c.id === user.courtId) ? user.courtId : available[0].id);
  const court = getCourt(selectedId);
  if (!court) notFound();

  const meta = COURT_LEVEL_META[court.type];
  const metrics = courtMetrics(court.id);
  const officers = listCourtOfficers(court.id);
  const cases = listCourtCases(court.id);
  const sittings = listCourtUpcomingSittings(court.id, 8);

  return (
    <>
      <PageHeader
        title={court.name}
        intro={`${courtLevelDescription(court.type)} · ${court.district}, ${court.region} Region`}
        actions={
          available.length > 1 ? (
            <form className="flex items-end gap-2">
              <label className="flex flex-col gap-1 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">
                Court
                <select
                  name="courtId"
                  defaultValue={court.id}
                  className="h-10 w-64 rounded-md border border-line bg-white px-2.5 text-[13.5px] normal-case tracking-normal text-ink"
                >
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className="h-10 rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
              >
                View
              </button>
            </form>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge tone="ink">{meta.label}</Badge>
        <Badge tone="neutral">{court.district}</Badge>
        {user.courtId === court.id && <Badge tone="success">Your court</Badge>}
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Cases on file", metrics.cases],
          ["Awaiting review", metrics.awaitingReview],
          ["Upcoming sittings", metrics.upcomingSittings],
          ["Judicial officers", metrics.judicialOfficers],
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

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody>
            <h2 className="font-label text-[12px] font-medium uppercase tracking-[0.12em] text-ink">
              {meta.label} workflow
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-text">{meta.workflowNote}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {meta.judicialTitle}s and the {meta.registrarTitle} work from this court&rsquo;s own
              records. Cases, sittings, notices and cause lists are scoped to this registry.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="font-label text-[12px] font-medium uppercase tracking-[0.12em] text-ink">
              Registry actions
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-[14px]">
              {user.role !== "judge" && (
                <>
                  <li>
                    <Link className="inline-flex items-center gap-2 text-ink hover:text-gold" href="/portal/registrar">
                      <ClipboardList className="size-4 text-muted" aria-hidden /> Filing queue
                    </Link>
                  </li>
                  <li>
                    <Link className="inline-flex items-center gap-2 text-ink hover:text-gold" href="/portal/registrar/notices">
                      <ScrollText className="size-4 text-muted" aria-hidden /> Court-not-sitting notices
                    </Link>
                  </li>
                  <li>
                    <Link className="inline-flex items-center gap-2 text-ink hover:text-gold" href="/portal/registrar/reminders">
                      <CalendarDays className="size-4 text-muted" aria-hidden /> Hearing reminders
                    </Link>
                  </li>
                </>
              )}
              <li>
                <Link className="inline-flex items-center gap-2 text-ink hover:text-gold" href="/portal/cause-list">
                  <Gavel className="size-4 text-muted" aria-hidden /> Daily cause list
                </Link>
              </li>
              <li>
                <Link className="inline-flex items-center gap-2 text-ink hover:text-gold" href="/portal/cases">
                  <Users className="size-4 text-muted" aria-hidden /> Case files
                </Link>
              </li>
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1fr]">
        <section>
          <SectionHeading title={`Court roster (${officers.length})`} />
          {officers.length === 0 ? (
            <EmptyState
              title="No officials attached"
              description="An administrator can invite or assign the registrar and judicial officers for this court."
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
        </section>

        <section>
          <SectionHeading title="Upcoming sittings" />
          {sittings.length === 0 ? (
            <EmptyState
              title="Nothing listed"
              description="Sittings scheduled for this court will appear here and on the daily cause list."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
              {sittings.map(({ hearing, kase }) => (
                <li key={hearing.id} className="px-5 py-3.5">
                  <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                    {fmtDateTime(hearing.startsAt)} · {hearing.location}
                  </p>
                  <Link
                    href={kase ? `/portal/cases/${kase.id}` : "/portal/cause-list"}
                    className="mt-1 block truncate text-[14.5px] font-medium text-ink hover:underline"
                  >
                    {kase?.title ?? "Registry sitting"}
                  </Link>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {kase ? `${kase.reference} · ${hearing.type}` : hearing.type}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-10">
        <SectionHeading title={`Cases at this court (${cases.length})`} />
        {cases.length === 0 ? (
          <EmptyState
            title="No cases yet"
            description="Filings accepted at this court will be listed here."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {cases.slice(0, 10).map((kase) => (
              <li key={kase.id}>
                <Link
                  href={`/portal/cases/${kase.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 hover:border-ink/25"
                >
                  <div className="min-w-0">
                    <p className="font-serif text-[13px] font-medium text-gold">{kase.reference}</p>
                    <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{kase.title}</p>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      Filed {fmtDate(kase.createdAt)} · {caseCourtLevel(kase) ?? court.type}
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
