import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { fmtDate, fmtDateTime, fmtAmount } from "@/lib/format";
import { BackLink } from "@/components/ui/empty";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";
import { EmptyState } from "@/components/ui/empty";
import { CorrectionBanner } from "./correction-banner";
import { RegistrarReview } from "./registrar-review";
import { ReferralPanel, type CourtOption } from "./referral-panel";
import { AppealPanel, AssignmentPanel } from "./assignment-panels";
import { DocPanel } from "./doc-panel";
import { HearingPanel } from "./hearing-panel";
import { NotePanel } from "./note-panel";
import { CounselPanel } from "./counsel-panel";
import { acknowledgeServiceVoidAction, servePartyVoidAction } from "@/app/actions/serve-actions";
import {
  appealCandidatesFor,
  appealsOfCase,
  caseAppealedFrom,
  getCaseView,
  getProfileById,
  listCourtJudges,
  listCourts,
} from "@/lib/queries";
import { canAssignJudicialOfficer, canLinkAppeal } from "@/lib/permissions";
import { COURT_LEVEL_META, courtRoleLabel } from "@/lib/court-levels";

/* Service-of-process method options (mirrors serve-actions.ts). */
const SERVICE_METHOD_OPTIONS = [
  ["personal", "Personal delivery"],
  ["post", "Registered post"],
  ["electronic", "Electronic (via portal)"],
  ["substituted", "Substituted service"],
] as const;

const SERVICE_METHOD_LABELS: Record<string, string> = Object.fromEntries(
  SERVICE_METHOD_OPTIONS.map(([value, label]) => [value, label]),
);

export default async function CaseWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; reviewed?: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const { tab = "overview", reviewed } = await searchParams;
  const view = await getCaseView(user, id);
  if (!view) notFound();

  const { kase, events, documents, hearings, court } = view;
  const ctx = { caseId: kase.id };
  const isPartyWhoFiled = kase.filedById === user.id;
  const isStaff = user.role === "registrar" || user.role === "judge" || user.role === "admin";
  const canServe = user.role === "registrar" || user.role === "admin";
  const counselNames = new Map(
    kase.parties
      .map((p) => p.repLawyerId)
      .filter((v): v is string => Boolean(v))
      .map((lawyerId) => [lawyerId, getProfileById(lawyerId)?.fullName ?? "Counsel"] as const),
  );
  // Consultable list for referral targets (workflow courts).
  const courts: CourtOption[] = (await listCourts()).map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    region: c.region,
  }));

  /* Court-level context: assignment, appeals and level identity. */
  const levelMeta = court ? COURT_LEVEL_META[court.type] : undefined;
  const assignedJudge = kase.assignedJudgeId ? getProfileById(kase.assignedJudgeId) : null;
  const canAssign = isStaff && canAssignJudicialOfficer(user, kase);
  const judges = canAssign
    ? listCourtJudges(kase.courtId).map((j) => ({
        id: j.id,
        fullName: j.fullName,
        title: courtRoleLabel("judge", court?.type),
      }))
    : [];
  const canLink = isStaff && canLinkAppeal(user, kase);
  const appealOptions = canLink ? appealCandidatesFor(user, kase) : [];
  const appealedFrom = caseAppealedFrom(kase);
  const appeals = appealsOfCase(kase);

  const TABS = [
    ["overview", "Overview"],
    ["documents", `Documents (${documents.length})`],
    ["hearings", `Hearings (${hearings.length})`],
    ["activity", "Activity"],
  ] as const;

  return (
    <>
      <BackLink href="/portal/cases" label="All cases" />

      <header className="mt-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-serif text-[15px] font-medium tracking-wide text-gold">
            {kase.reference}
          </p>
          <StatusBadge status={kase.status} />
          {court && <Badge tone="ink">{court.type}</Badge>}
          {kase.appealOfCaseId && <Badge tone="gold">Appeal</Badge>}
          <Badge tone="neutral">Civil claim — debt recovery</Badge>
        </div>
        <h1 className="mt-3 max-w-2xl font-display text-[28px] font-medium leading-tight tracking-tight text-ink">
          {kase.title}
        </h1>
        <dl className="mt-5 grid gap-x-10 gap-y-2 text-sm text-muted sm:grid-cols-2">
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Court:</dt>
            <dd>
              {court ? `${court.name} (${court.type})` : "—"}
              {levelMeta ? ` · Level ${levelMeta.rank}` : ""}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Amount claimed:</dt>
            <dd className="font-medium">{fmtAmount(kase.amountClaimed)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Presiding:</dt>
            <dd>
              {assignedJudge
                ? `${assignedJudge.fullName}${court ? ` · ${courtRoleLabel("judge", court.type)}` : ""}`
                : "—"}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Filed:</dt>
            <dd>{fmtDateTime(kase.createdAt)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Last update:</dt>
            <dd>{fmtDate(kase.updatedAt)}</dd>
          </div>
        </dl>

        {/* Appeal relationships (cross-court, audited; files never move). */}
        {(appealedFrom || appeals.length > 0) && (
          <div className="mt-5 flex flex-col gap-2 rounded-md border border-gold/30 bg-gold/5 px-4 py-3">
            {appealedFrom && (
              <p className="text-[13.5px] text-ink">
                Appeal against{" "}
                <Link
                  href={`/portal/cases/${appealedFrom.kase.id}`}
                  className="font-medium underline decoration-gold underline-offset-4"
                >
                  {appealedFrom.kase.reference}
                </Link>
                {appealedFrom.court ? ` — ${appealedFrom.court.name}` : ""}
              </p>
            )}
            {appeals.map(({ kase: appeal, court: appealCourt }) => (
              <p key={appeal.id} className="text-[13.5px] text-ink">
                Appealed in{" "}
                <Link
                  href={`/portal/cases/${appeal.id}`}
                  className="font-medium underline decoration-gold underline-offset-4"
                >
                  {appeal.reference}
                </Link>
                {appealCourt ? ` — ${appealCourt.name}` : ""}
              </p>
            ))}
          </div>
        )}
      </header>

      {isStaff && reviewed === "1" && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-success/40 bg-success/10 px-6 py-3 text-[14.5px] font-medium text-success"
        >
          Review recorded. The parties have been notified.
        </p>
      )}

      {kase.status === "correction_requested" && isPartyWhoFiled && (
        <CorrectionBanner note={kase.correctionsNote ?? ""} ctx={ctx} currentDescription={kase.description} />
      )}

      {/* Tabs (server-rendered links — works without JavaScript) */}
      <nav aria-label="Case sections" className="mt-8 flex gap-1 overflow-x-auto border-b border-line pb-px">
        {TABS.map(([key, label]) => (
          <Link
            key={key}
            href={`/portal/cases/${kase.id}?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={`whitespace-nowrap rounded-t-md border-b-2 px-4 py-2.5 font-label text-[12px] font-medium uppercase tracking-[0.08em] transition-colors ${
              tab === key
                ? "border-gold bg-white text-ink"
                : "border-transparent text-muted hover:bg-white/60 hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "overview" && (
          <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
            <Card>
              <CardBody>
                <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                  Claim summary
                </h2>
                <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-text">
                  {kase.description}
                </p>
                <div className="mt-6">
                  <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
                    Parties
                  </h3>
                  <ul className="mt-3 flex flex-col gap-3">
                    {kase.parties.map((p, i) => {
                      const awaitingAck = p.isRegistered && p.userId === user.id && p.servedAt && !p.acknowledgedAt;
                      const canManageThisParty =
                        canServe || (p.isRegistered && p.userId === user.id);
                      return (
                        <li key={i} className="rounded-md border border-line bg-paper px-4 py-3">
                          <p className="text-[15px] font-medium text-ink">
                            {p.fullName}{" "}
                            <Badge tone={p.role === "claimant" ? "ink" : "gold"} className="ml-1">
                              {p.role}
                            </Badge>
                            {p.servedAt ? (
                              <Badge tone="success" className="ml-1">
                                Served · {SERVICE_METHOD_LABELS[p.serviceMethod ?? "personal"]}
                              </Badge>
                            ) : (
                              <Badge tone="warning" className="ml-1">
                                Unserved
                              </Badge>
                            )}
                            {p.acknowledgedAt && (
                              <Badge tone="neutral" className="ml-1">
                                Acknowledged
                              </Badge>
                            )}
                          </p>
                          <p className="mt-1 text-[13px] text-muted">
                            {p.address}
                            {p.isRegistered ? " · registered user" : " · unregistered party"}
                            {p.servedAt ? ` · served ${fmtDate(p.servedAt)}` : ""}
                          </p>

                          {/* Service of process (Tier 3 #7) */}
                          {canServe && !p.servedAt && (
                            <form
                              action={servePartyVoidAction}
                              className="mt-2 flex flex-wrap items-center gap-2"
                            >
                              <input type="hidden" name="caseId" value={kase.id} />
                              <input type="hidden" name="partyIndex" value={i} />
                              <select
                                name="method"
                                defaultValue="personal"
                                aria-label={`Service method for ${p.fullName}`}
                                className="h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                              >
                                {SERVICE_METHOD_OPTIONS.map(([value, label]) => (
                                  <option key={value} value={value}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                              <input
                                name="note"
                                placeholder="Note (optional)"
                                className="h-9 w-44 rounded-md border border-line bg-white px-3 text-[13px] placeholder:text-muted/70"
                              />
                              <button
                                type="submit"
                                className="rounded-md bg-ink px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-ink-raise"
                              >
                                Mark served
                              </button>
                            </form>
                          )}
                          {awaitingAck && (
                            <form action={acknowledgeServiceVoidAction} className="mt-2">
                              <input type="hidden" name="caseId" value={kase.id} />
                              <button
                                type="submit"
                                className="rounded-md border border-gold/50 bg-gold/10 px-3 py-1.5 text-[12px] font-medium text-[#8a6d33] hover:bg-gold/20"
                              >
                                Acknowledge receipt of case papers
                              </button>
                            </form>
                          )}

                          {/* Counsel representation (Tier 2 #3) */}
                          {canManageThisParty && (
                            <CounselPanel
                              caseId={kase.id}
                              partyIndex={i}
                              repLawyerStatus={p.repLawyerStatus}
                              counselName={
                                p.repLawyerId
                                  ? counselNames.get(p.repLawyerId)
                                  : undefined
                              }
                            />
                          )}
                          {!canManageThisParty && p.repLawyerStatus === "active" && p.repLawyerId && (
                            <p className="mt-2 text-[13px] text-muted">
                              Counsel for this party: {counselNames.get(p.repLawyerId)}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </CardBody>
            </Card>

            <div className="flex flex-col gap-6">
              {isStaff && kase.status === "submitted" && <RegistrarReview ctx={ctx} />}
              {canAssign && (
                <AssignmentPanel ctx={ctx} judges={judges} assignedJudgeId={kase.assignedJudgeId} />
              )}
              {canLink && (
                <AppealPanel
                  ctx={ctx}
                  appeals={appealOptions.map(({ kase: appeal, court: appealCourt }) => ({
                    id: appeal.id,
                    reference: appeal.reference,
                    title: appeal.title,
                    courtName: appealCourt?.name ?? appealCourt?.type ?? "higher court",
                    courtLevel: appealCourt?.type ?? "",
                  }))}
                />
              )}
              {isStaff && (kase.status === "submitted" || kase.status === "accepted") && (
                <ReferralPanel ctx={ctx} courts={courts} currentCourtId={kase.courtId} />
              )}
              {isStaff && kase.status === "correction_requested" && (
                <p className="rounded-md border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                  The party has been asked to make corrections; this filing returns for your
                  review once resubmitted.
                </p>
              )}
              {(user.role === "judge" || user.role === "admin") && kase.status === "accepted" && (
                <NotePanel ctx={ctx} canClose />
              )}
              {user.role === "registrar" && kase.status === "accepted" && <NotePanel ctx={ctx} canClose />}
              {isStaff && !["submitted", "correction_requested", "accepted"].includes(kase.status) && (
                <Card>
                  <CardBody>
                    <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                      Status
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {kase.status === "rejected"
                        ? "This filing was rejected. The decision and reason are in the activity timeline."
                        : "This case file is closed."}
                    </p>
                  </CardBody>
                </Card>
              )}
              {!isStaff && (
                <EmptyState
                  title="Confidential workspace"
                  description="Only the parties, their lawyer and authorised court staff can see this case."
                  className="items-start text-left"
                />
              )}
            </div>
          </div>
        )}

        {tab === "documents" && <DocPanel docList={documents} ctx={ctx} canAdd={isStaff || isPartyWhoFiled || kase.parties.some((p) => p.userId === user.id)} statusClosed={kase.status === "closed" || kase.status === "rejected"} />}

        {tab === "hearings" && <HearingPanel hearings={hearings} ctx={ctx} canManage={user.role === "registrar" || user.role === "admin"} />}

        {tab === "activity" && (
          <Card>
            <CardBody>
              <Timeline events={events} />
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
