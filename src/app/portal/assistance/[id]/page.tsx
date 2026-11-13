import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { getAssistanceRequest, getLawyerListingById, getServiceConfig } from "@/lib/queries/services";
import { ASSISTANCE_STAGE_LABELS } from "@/lib/constants";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { AssistanceStage } from "@/lib/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { BackLink } from "@/components/ui/empty";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Steps } from "@/components/ui/steps";
import { AssistancePayButton } from "./assistance-pay-button";
import { ProvideInfoForm } from "./provide-info-form";

export const metadata = { title: "Assistance request" };

const CLIENT_UPDATABLE_STAGES: AssistanceStage[] = ["submitted", "under_review", "lawyer_proposed"];

const TIMELINE_STEPS = ["Submitted", "Under review", "Lawyer proposed", "Matched", "Completed"];

function timelineIndex(stage: AssistanceStage): number {
  switch (stage) {
    case "submitted": return 0;
    case "under_review": return 1;
    case "lawyer_proposed": return 2;
    case "in_progress": return 3;
    case "matched": return 3;
    case "completed": return 4;
    case "rejected": return 0; // not on the happy path — the badge carries the state
  }
}

function stageTone(stage: AssistanceStage): BadgeTone {
  switch (stage) {
    case "submitted":
    case "under_review":
      return "warning";
    case "lawyer_proposed":
    case "in_progress":
      return "gold";
    case "matched":
    case "completed":
      return "success";
    case "rejected":
      return "danger";
  }
}

export default async function AssistanceRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const { submitted } = await searchParams;
  const request = await getAssistanceRequest(user, id);
  if (!request) notFound();

  const isClient = request.clientId === user.id;
  const isStaffSide = user.role === "staff" || user.role === "admin";
  const proposedListing = request.proposedLawyerId
    ? await getLawyerListingById(request.proposedLawyerId)
    : undefined;
  const config = await getServiceConfig();

  const canPay =
    isClient &&
    !isStaffSide &&
    CLIENT_UPDATABLE_STAGES.includes(request.stage) &&
    request.paymentStatus !== "paid" &&
    request.serviceCharge > 0;
  const canProvideInfo = isClient && CLIENT_UPDATABLE_STAGES.includes(request.stage);

  return (
    <>
      <BackLink href="/portal/assistance" label="Legal assistance" />
      <PageHeader
        title={request.reference}
        intro="Legal assistance request with eJustice Ghana."
        className="mt-4"
        actions={
          <Badge tone={stageTone(request.stage)}>
            {ASSISTANCE_STAGE_LABELS[request.stage]}
          </Badge>
        }
      />

      {submitted === "1" && (
        <p
          className="mb-6 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-[14px] font-medium text-success"
          role="status"
        >
          Request submitted. Our team has been notified and will review it shortly.
        </p>
      )}

      {request.stage !== "rejected" && (
        <div className="mb-8">
          <Steps steps={TIMELINE_STEPS} current={timelineIndex(request.stage)} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-8">
          {/* Description ------------------------------------------------ */}
          <Card>
            <CardHeader>
              <CardTitle>What you asked for</CardTitle>
            </CardHeader>
            <CardBody>
              <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink">
                {request.description}
              </p>
              <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-[13.5px] sm:grid-cols-3">
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Area</dt>
                  <dd className="mt-1 text-ink">{request.areaOfPractice ?? "—"}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Region</dt>
                  <dd className="mt-1 text-ink">{request.region ?? "—"}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Urgency</dt>
                  <dd className="mt-1 text-ink">{request.urgency === "urgent" ? "Urgent" : "Normal"}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          {/* Proposed lawyer -------------------------------------------- */}
          {request.proposedLawyerId && proposedListing && (
            <Card className="border-gold/40">
              <CardHeader>
                <CardTitle>Proposed lawyer</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-display text-[19px] font-medium text-ink">{proposedListing.fullName}</p>
                  <Badge tone={proposedListing.verification === "verified" ? "success" : "warning"}>
                    {proposedListing.verification === "verified" ? "Verified" : "Pending"}
                  </Badge>
                </div>
                <p className="mt-1 text-[14px] text-muted">
                  {proposedListing.practice} — {proposedListing.town}, {proposedListing.region}
                </p>
                {request.proposalNote && (
                  <p className="mt-4 rounded-md border border-line bg-paper-shade/60 p-4 text-[14px] leading-relaxed text-ink">
                    <span className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted block mb-1">
                      Note from eJustice Ghana
                    </span>
                    {request.proposalNote}
                  </p>
                )}
                <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
                  To accept and continue with this lawyer, or to discuss the proposal,
                  message our team — the conversation is linked to this request.
                </p>
              </CardBody>
            </Card>
          )}

          {/* Client update ---------------------------------------------- */}
          {canProvideInfo && (
            <Card>
              <CardHeader>
                <CardTitle>Add information</CardTitle>
              </CardHeader>
              <CardBody>
                <ProvideInfoForm requestId={request.id} />
              </CardBody>
            </Card>
          )}
        </div>

        {/* Side panel --------------------------------------------------- */}
        <div className="flex flex-col gap-6 self-start">
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Payment
              </h2>
              {request.paymentStatus === "paid" ? (
                <p
                  className="mt-3 rounded-md border border-success/30 bg-success/10 px-4 py-3 text-[14px] font-medium text-success"
                  role="status"
                >
                  Service charge paid — thank you. No further payment is due for this facilitation.
                </p>
              ) : canPay ? (
                <>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
                    Once a lawyer has been proposed, the facilitation service
                    charge becomes payable via PayBay:
                  </p>
                  <p className="mt-3 font-display text-[26px] font-medium tracking-tight text-ink">
                    {fmtAmountGhs(request.serviceCharge, config.assistanceServiceCharge)}
                  </p>
                  <div className="mt-4">
                    <AssistancePayButton requestId={request.id} />
                  </div>
                </>
              ) : (
                <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
                  {request.serviceCharge > 0
                    ? `The service charge of ${fmtAmountGhs(request.serviceCharge, config.assistanceServiceCharge)} becomes payable when a lawyer is proposed.`
                    : "No service charge has been set for this request."}
                </p>
              )}
              {request.paymentId && (
                <p className="mt-3 text-[13px] text-muted">
                  Payment record:{" "}
                  <Link
                    href={`/portal/payments/${request.paymentId}`}
                    className="text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                  >
                    view status
                  </Link>
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Request details
              </h2>
              <dl className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Opened</dt>
                  <dd className="text-ink">{fmtDate(request.createdAt)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Last update</dt>
                  <dd className="text-ink">{fmtDateTime(request.updatedAt)}</dd>
                </div>
                {!isStaffSide && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Contact</dt>
                    <dd className="text-ink">{request.clientEmail}</dd>
                  </div>
                )}
              </dl>
              <Link
                href={`/portal/messages/new?assistance=${request.id}&subject=${encodeURIComponent("Legal assistance " + request.reference)}`}
                className="mt-5 inline-flex h-10 w-fit items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
              >
                Message about this request
              </Link>
            </CardBody>
          </Card>

          {request.stage === "rejected" && request.rejectionReason && (
            <Card className="border-danger/30">
              <CardBody>
                <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                  Rejection reason
                </h2>
                <p className="mt-3 text-[14.5px] leading-relaxed text-ink">{request.rejectionReason}</p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/** Shows the request's own charge, falling back to the configured one. */
function fmtAmountGhs(charge: number, fallback: number): string {
  const amount = charge > 0 ? charge : fallback;
  return new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(amount);
}
