/**
 * Application detail (§2, §3, §5) — the client's view of a case
 * application: stage progress, information requests, documents,
 * PayBay payment, deliveries and the official court-filing boundary.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { getApplicationView } from "@/lib/queries/services";
import { fmtDate, fmtDateTime, fmtFileSize } from "@/lib/format";
import {
  APPLICATION_STAGE_LABELS,
  APPLICATION_DOC_CATEGORIES,
  formatGhs,
} from "@/lib/constants";
import type { ApplicationEvent, ApplicationStage, CaseEventType, DeliveryRecord } from "@/lib/types";
import { APPLICATION_STAGE_ORDER } from "@/lib/types";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { BackLink } from "@/components/ui/empty";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";
import { Steps } from "@/components/ui/steps";
import { ProvideInfoForm } from "./provide-info-form";
import { UploadDocForm } from "./upload-doc-form";
import { PayFilingPanel } from "./pay-filing-panel";

const DOC_CATEGORY_LABELS = Object.fromEntries(
  APPLICATION_DOC_CATEGORIES.map((c) => [c.value, c.label] as const),
);

const DELIVERY_METHOD_LABELS: Record<string, string> = {
  pickup: "Office pickup",
  courier: "Courier",
  post: "Registered post",
  electronic: "Electronic (via portal)",
};

const DELIVERY_STATUS_TONES: Record<string, BadgeTone> = {
  pending: "warning",
  dispatched: "ink",
  delivered: "success",
  failed: "danger",
};

/** Maps application events onto the case timeline primitive. */
const TIMELINE_TYPE_MAP: Record<ApplicationEvent["type"], CaseEventType> = {
  submitted: "filed",
  status_changed: "review",
  info_requested: "correction_requested",
  info_provided: "corrections_submitted",
  document_added: "document_added",
  payment: "note",
  court_filing: "note",
  delivery: "note",
  message: "note",
  rejected: "rejected",
  note: "note",
};

export default async function ApplicationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const { submitted } = await searchParams;
  const view = await getApplicationView(user, id);
  if (!view) notFound();

  const { application, caseType, court, events, documents, payments, assignedStaff } = view;
  const isClient = application.applicantId === user.id;
  const canUpload = isClient
    ? application.stage !== "completed" && application.stage !== "rejected"
    : user.role === "staff" || user.role === "admin";

  /* Deliveries live on the application record itself (staff record them
   * during processing). */
  const deliveries = (application as { delivery?: DeliveryRecord[] }).delivery ?? [];
  const pendingPayment = payments.find((p) => p.status === "pending");
  const paidPayments = payments.filter((p) => p.status === "paid");
  const stageIndex = APPLICATION_STAGE_ORDER.indexOf(application.stage as ApplicationStage);
  const timelineEvents = events.map((e) => ({
    id: e.id,
    caseId: application.id,
    type: TIMELINE_TYPE_MAP[e.type],
    label: e.label,
    detail: e.detail,
    actorId: e.actorId,
    actorLabel: e.actorLabel,
    at: e.at,
  }));

  return (
    <>
      <BackLink href="/portal/applications" label="All applications" />

      <header className="mt-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-serif text-[15px] font-medium tracking-wide text-gold">
            {application.reference}
          </p>
          <Badge tone={application.stage === "rejected" ? "danger" : "ink"}>
            {APPLICATION_STAGE_LABELS[application.stage]}
          </Badge>
          {caseType && <Badge tone="neutral">{caseType.category}</Badge>}
        </div>
        <h1 className="mt-3 max-w-2xl font-display text-[28px] font-medium leading-tight tracking-tight text-ink">
          {application.title}
        </h1>
        <p className="mt-3 rounded-md bg-paper px-4 py-2.5 text-[14px] font-medium text-ink">
          {application.courtFileRef
            ? `Officially filed at ${application.courtName ?? "the court"} — court reference ${application.courtFileRef}`
            : "Application with eJustice Ghana — not yet a court case."}
        </p>
        <dl className="mt-5 grid gap-x-10 gap-y-2 text-sm text-muted sm:grid-cols-2">
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Case type:</dt>
            <dd>{caseType?.name ?? "—"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Court:</dt>
            <dd>{court?.name ?? caseType?.applicableCourt ?? "To be confirmed"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Submitted:</dt>
            <dd>{fmtDateTime(application.createdAt)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-ink">Last update:</dt>
            <dd>{fmtDate(application.updatedAt)}</dd>
          </div>
        </dl>
      </header>

      {submitted === "1" && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-success/40 bg-success/10 px-6 py-3 text-[14.5px] font-medium text-success"
        >
          Application received. Our case processing team has been notified and will review it shortly.
        </p>
      )}

      {application.stage === "rejected" && (
        <div className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-6 py-4">
          <p className="text-[14.5px] font-medium text-danger">This application was rejected.</p>
          {application.rejectionReason && (
            <p className="mt-1 text-[14px] leading-relaxed text-danger/90">{application.rejectionReason}</p>
          )}
        </div>
      )}

      {/* Information request (§2) — the client answers in place. */}
      {application.stage === "awaiting_info" && isClient && (
        <Card className="mt-4 border-warning/40">
          <CardBody>
            <CardTitle className="text-warning">Additional information requested</CardTitle>
            {application.infoRequestNote && (
              <p className="mt-3 whitespace-pre-wrap rounded-md bg-warning/10 px-4 py-3 text-[14.5px] leading-relaxed text-text">
                {application.infoRequestNote}
              </p>
            )}
            <ProvideInfoForm applicationId={application.id} />
          </CardBody>
        </Card>
      )}

      {/* Stage progress */}
      <section className="mt-8 rounded-lg border border-line bg-white p-6">
        <Steps
          steps={APPLICATION_STAGE_ORDER.map((s) => APPLICATION_STAGE_LABELS[s])}
          current={stageIndex}
        />
        {application.stage === "rejected" && (
          <p className="mt-4 flex items-center gap-2 text-[13.5px] font-medium text-danger">
            <span className="inline-block size-2.5 rounded-full bg-danger" aria-hidden />
            Rejected — see the notice above and the activity timeline for the reason.
          </p>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        {/* Left column ------------------------------------------------ */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <CardTitle>The matter</CardTitle>
              <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-text">
                {application.description}
              </p>
              {caseType && caseType.requiredInfo.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
                    Case-type questions
                  </h3>
                  <dl className="mt-3 flex flex-col gap-2 text-[14px]">
                    {caseType.requiredInfo.map((f) => (
                      <div key={f.key} className="grid gap-0.5 sm:grid-cols-[14rem_1fr]">
                        <dt className="text-muted">{f.label}</dt>
                        <dd className="whitespace-pre-wrap text-ink">
                          {application.extraInfo[f.key] || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CardTitle>Documents ({documents.length})</CardTitle>
              {documents.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No documents uploaded yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-line">
                        {["Name", "Requirement", "Category", "Uploaded by", "Date", ""].map((h) => (
                          <th key={h} scope="col" className="px-3 py-2 font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted first:pl-0 last:pr-0">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((d) => (
                        <tr key={d.id} className="border-b border-line last:border-b-0">
                          <td className="py-2.5 pr-3 text-[14px] font-medium text-ink first:pl-0">
                            {d.name}
                            <span className="ml-2 text-[12px] font-normal text-muted">{fmtFileSize(d.size)}</span>
                          </td>
                          <td className="py-2.5 pr-3 text-[13px] text-muted">{d.requirement ?? "—"}</td>
                          <td className="py-2.5 pr-3 text-[13px] text-muted">{DOC_CATEGORY_LABELS[d.category] ?? d.category}</td>
                          <td className="py-2.5 pr-3 text-[13px] text-muted">{d.uploadedByName}</td>
                          <td className="whitespace-nowrap py-2.5 pr-3 text-[13px] text-muted">{fmtDate(d.uploadedAt)}</td>
                          <td className="py-2.5 text-right last:pr-0">
                            <a
                              href={`/api/documents/${d.id}`}
                              className="text-[13px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                            >
                              Download
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {canUpload && caseType && (
                <>
                  <h3 className="mt-6 border-t border-line pt-5 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
                    Upload additional document
                  </h3>
                  <UploadDocForm applicationId={application.id} requirements={caseType.requiredDocuments} />
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CardTitle>Activity</CardTitle>
              <div className="mt-4">
                <Timeline events={timelineEvents} />
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right column ----------------------------------------------- */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <CardTitle>Filing fees</CardTitle>
              {caseType && (
                <div className="mt-4 space-y-1.5 text-[14px]">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted">Statutory filing fee</span>
                    <span className="font-medium text-ink">{formatGhs(caseType.statutoryFee)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted">Service charge</span>
                    <span className="font-medium text-ink">{formatGhs(caseType.serviceCharge)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-line pt-1.5">
                    <span className="font-medium text-ink">Total</span>
                    <span className="font-display text-[16px] font-medium text-ink">
                      {formatGhs(caseType.statutoryFee + caseType.serviceCharge)}
                    </span>
                  </div>
                </div>
              )}
              <div className="mt-5">
                {application.paymentStatus === "unpaid" && caseType && (
                  <PayFilingPanel applicationId={application.id} reference={application.reference} />
                )}
                {application.paymentStatus === "pending" && (
                  <div>
                    <p className="text-sm text-muted">
                      A PayBay payment was started but is not yet complete.
                    </p>
                    {pendingPayment && (
                      <Link
                        href={`/portal/payments/${pendingPayment.id}`}
                        className="mt-3 inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
                      >
                        Complete your PayBay payment
                      </Link>
                    )}
                  </div>
                )}
                {application.paymentStatus === "paid" && (
                  <div>
                    <p className="rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success">
                      Filing fees paid. Thank you.
                    </p>
                    {paidPayments.length > 0 && (
                      <ul className="mt-3 flex flex-col gap-1.5 text-[13.5px]">
                        {paidPayments.map((p) => (
                          <li key={p.id}>
                            <Link
                              href={`/portal/payments/${p.id}`}
                              className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                            >
                              Receipt {p.receiptNumber ?? p.reference}
                            </Link>
                            {p.paidAt && <span className="ml-2 text-muted">— {fmtDate(p.paidAt)}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CardTitle>Delivery of filing documents</CardTitle>
              {deliveries.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  Once the matter is filed, our staff arrange delivery or pickup of your
                  filing documents. Nothing has been arranged yet.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {deliveries.map((d) => (
                    <li key={d.id} className="rounded-md border border-line bg-paper px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[14px] font-medium text-ink">{d.items}</p>
                        <Badge tone={DELIVERY_STATUS_TONES[d.status] ?? "neutral"}>
                          {d.status.charAt(0).toUpperCase() + d.status.slice(1)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">
                        {DELIVERY_METHOD_LABELS[d.method] ?? d.method}
                        {d.courier ? ` — ${d.courier}` : ""}
                        {d.trackingRef ? ` · Tracking ${d.trackingRef}` : ""}
                      </p>
                      <p className="mt-1 text-[13px] text-muted">
                        To: {d.recipientName}, {d.address}
                        {d.createdAt ? ` · Arranged ${fmtDate(d.createdAt)}` : ""}
                      </p>
                      {d.note && <p className="mt-1 text-[13px] text-muted">{d.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CardTitle>Questions about this application?</CardTitle>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Message our support team — the conversation is linked to this
                application so nothing is lost.
              </p>
              <Link
                href={`/portal/messages/new?application=${application.id}&subject=${encodeURIComponent("Application " + application.reference)}`}
                className="mt-4 inline-flex h-10 items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink"
              >
                Message support
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CardTitle>Applicant details</CardTitle>
              <dl className="mt-4 flex flex-col gap-2 text-[14px]">
                <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-muted">Applicant</dt>
                  <dd className="text-ink">{application.applicantName}</dd>
                </div>
                <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-muted">Contact</dt>
                  <dd className="text-ink">{application.applicantEmail} · {application.applicantPhone}</dd>
                </div>
                <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-muted">Address</dt>
                  <dd className="text-ink">{application.applicantAddress}</dd>
                </div>
                {application.opposingParty && (
                  <>
                    <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                      <dt className="text-muted">Other party</dt>
                      <dd className="text-ink">{application.opposingParty.fullName}</dd>
                    </div>
                    <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                      <dt className="text-muted">Their address</dt>
                      <dd className="text-ink">{application.opposingParty.address}</dd>
                    </div>
                  </>
                )}
                {assignedStaff && (
                  <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr]">
                    <dt className="text-muted">Processing</dt>
                    <dd className="text-ink">{assignedStaff.fullName} (eJustice staff)</dd>
                  </div>
                )}
              </dl>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
