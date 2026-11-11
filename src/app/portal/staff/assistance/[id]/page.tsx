import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { listLawyers } from "@/lib/queries";
import { ASSISTANCE_STAGE_LABELS, formatGhs } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { BackLink } from "@/components/ui/empty";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { AssistanceStatusUpdater } from "./assistance-status-updater";
import { AssistanceRejectForm } from "./assistance-reject-form";

export const metadata = { title: "Assistance workspace" };

export default async function StaffAssistanceWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("staff", "admin");
  const { id } = await params;
  const request = getDB().assistanceRequests.find((r) => r.id === id || r.reference === id);
  if (!request) notFound();

  const verifiedLawyers = listLawyers()
    .filter((l) => l.verification !== "pending")
    .map((l) => ({ id: l.id, fullName: l.fullName, practice: l.practice, town: l.town, region: l.region }));

  return (
    <>
      <BackLink href="/portal/staff/assistance" label="Assistance queue" />
      <PageHeader
        title={request.reference}
        intro="Legal assistance workspace."
        className="mt-4"
        actions={<Badge tone="ink">{ASSISTANCE_STAGE_LABELS[request.stage]}</Badge>}
      />

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-8">
          {/* Client + description -------------------------------------- */}
          <Card>
            <CardHeader>
              <CardTitle>Client &amp; request</CardTitle>
            </CardHeader>
            <CardBody>
              <dl className="grid gap-3 text-[13.5px] sm:grid-cols-2">
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Client</dt>
                  <dd className="mt-1 text-ink">{request.clientName}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Email</dt>
                  <dd className="mt-1 text-ink">{request.clientEmail}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Phone</dt>
                  <dd className="mt-1 text-ink">{request.clientPhone || "—"}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Urgency</dt>
                  <dd className="mt-1 text-ink">{request.urgency === "urgent" ? "Urgent" : "Normal"}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Area / region</dt>
                  <dd className="mt-1 text-ink">
                    {request.areaOfPractice ?? "—"} · {request.region ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Opened</dt>
                  <dd className="mt-1 text-ink">{fmtDateTime(request.createdAt)}</dd>
                </div>
              </dl>
              <p className="mt-5 whitespace-pre-wrap border-t border-line pt-4 text-[14.5px] leading-relaxed text-ink">
                {request.description}
              </p>
            </CardBody>
          </Card>

          {/* Status updater -------------------------------------------- */}
          <Card>
            <CardHeader>
              <CardTitle>Process request</CardTitle>
            </CardHeader>
            <CardBody>
              <AssistanceStatusUpdater
                request={{
                  id: request.id,
                  stage: request.stage,
                  proposalNote: request.proposalNote ?? "",
                  proposedLawyerId: request.proposedLawyerId ?? "",
                  serviceCharge: request.serviceCharge,
                  staffNotes: request.staffNotes ?? "",
                }}
                lawyers={verifiedLawyers}
              />
            </CardBody>
          </Card>
        </div>

        {/* Side panel --------------------------------------------------- */}
        <div className="flex flex-col gap-6 self-start">
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Payment
              </h2>
              <dl className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Service charge</dt>
                  <dd className="text-ink">{formatGhs(request.serviceCharge)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Payment status</dt>
                  <dd>
                    <Badge tone={request.paymentStatus === "paid" ? "success" : request.paymentStatus === "pending" ? "warning" : "neutral"}>
                      {{ unpaid: "Unpaid", pending: "Pending payment", paid: "Paid" }[request.paymentStatus] ?? request.paymentStatus}
                    </Badge>
                  </dd>
                </div>
                {request.paymentId && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Payment record</dt>
                    <dd>
                      <Link
                        href={`/portal/payments/${request.paymentId}`}
                        className="text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                      >
                        open
                      </Link>
                    </dd>
                  </div>
                )}
              </dl>
              <Link
                href={`/portal/messages/new?assistance=${request.id}&subject=${encodeURIComponent("Legal assistance " + request.reference)}`}
                className="mt-5 inline-flex h-10 w-fit items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
              >
                Message the client
              </Link>
            </CardBody>
          </Card>

          <Card className="border-danger/30">
            <CardHeader>
              <CardTitle>Reject request</CardTitle>
            </CardHeader>
            <CardBody>
              {request.stage === "rejected" ? (
                <p className="text-[13.5px] leading-relaxed text-muted">
                  Rejected. Reason: {request.rejectionReason ?? "—"}
                </p>
              ) : (
                <AssistanceRejectForm requestId={request.id} />
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
