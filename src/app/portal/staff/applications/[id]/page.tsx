import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getApplicationStaffView, listStaffProfiles } from "@/lib/queries/services";
import { listCourts } from "@/lib/queries";
import { APPLICATION_DOC_CATEGORIES, APPLICATION_STAGE_LABELS, formatGhs } from "@/lib/constants";
import { fmtDate, fmtDateTime, fmtFileSize, fmtShortDateTime } from "@/lib/format";
import { BackLink } from "@/components/ui/empty";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { DocUploadForm, type DocCategoryOption } from "./doc-upload-form";
import { ApplicationActionsPanel, type CourtOption, type StaffOption } from "./application-actions";
import { StaffNoteForm } from "./staff-note-form";
import { DeliveryPanel } from "./delivery-panel";
import type { ApplicationStage, CaseApplication, DeliveryRecord } from "@/lib/types";

export const metadata = { title: "Application workspace" };

/** Delivery records live inside the application object (may be absent on
 *  rows persisted before the field existed). */
function getDelivery(application: CaseApplication): DeliveryRecord[] {
  return (application as { delivery?: DeliveryRecord[] }).delivery ?? [];
}

const STAGE_TONES: Record<ApplicationStage, BadgeTone> = {
  submitted: "warning",
  under_review: "gold",
  awaiting_info: "warning",
  processing: "gold",
  submitted_to_court: "ink",
  completed: "success",
  rejected: "danger",
};

const PAYMENT_TONES: Record<string, BadgeTone> = {
  unpaid: "danger",
  pending: "warning",
  paid: "success",
};

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Unpaid",
  pending: "Awaiting verification",
  paid: "Paid",
};

const CATEGORY_TONES: Record<string, BadgeTone> = {
  client: "neutral",
  filing: "ink",
  receipt: "success",
  acknowledgement: "gold",
  other: "neutral",
};

const DELIVERY_STATUS_TONES: Record<DeliveryRecord["status"], BadgeTone> = {
  pending: "warning",
  dispatched: "gold",
  delivered: "success",
  failed: "danger",
};

const DELIVERY_METHOD_LABELS: Record<DeliveryRecord["method"], string> = {
  pickup: "Pickup at our office",
  courier: "Courier",
  post: "Registered post",
  electronic: "Electronic delivery",
};

export default async function ApplicationWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("staff", "admin");
  const { id } = await params;
  const view = await getApplicationStaffView(id);
  if (!view) notFound();

  const { application: app, caseType, court, events, documents, payments, assignedStaff } = view;
  const staff = await listStaffProfiles();
  const courts = await listCourts();
  const delivery = getDelivery(app);
  const internalNotes = events.filter((e) => !e.visibleToClient);
  const docCategories: DocCategoryOption[] = APPLICATION_DOC_CATEGORIES.filter(
    (c) => c.value !== "client",
  ).map((c) => ({ value: c.value, label: c.label }));
  const staffOptions: StaffOption[] = staff.map((p) => ({ id: p.id, fullName: p.fullName }));
  const courtOptions: CourtOption[] = courts.map((c) => ({ id: c.id, name: `${c.name} (${c.type})` }));

  const provided = new Set(
    documents.filter((d) => d.requirement).map((d) => d.requirement as string),
  );

  const infoRows: Array<[string, string]> = Object.entries(app.extraInfo ?? {}).map(([key, value]) => [
    caseType?.requiredInfo.find((f) => f.key === key)?.label ?? key,
    value,
  ]);

  return (
    <>
      <BackLink href="/portal/staff" label="Applications queue" />

      {/* Header ------------------------------------------------------- */}
      <header className="mt-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-serif text-[15px] font-medium tracking-wide text-gold">{app.reference}</p>
          <Badge tone={STAGE_TONES[app.stage]}>{APPLICATION_STAGE_LABELS[app.stage]}</Badge>
          <Badge tone={PAYMENT_TONES[app.paymentStatus] ?? "neutral"}>
            {PAYMENT_LABELS[app.paymentStatus] ?? app.paymentStatus}
          </Badge>
        </div>
        <h1 className="mt-3 max-w-2xl font-display text-[28px] font-medium leading-tight tracking-tight text-ink">
          {app.title}
        </h1>
        <p className="mt-2 text-[13.5px] text-muted">
          Created {fmtDateTime(app.createdAt)} · last updated {fmtDate(app.updatedAt)}
          {assignedStaff ? ` · assigned to ${assignedStaff.fullName}` : " · unassigned"}
        </p>
        {app.courtFileRef ? (
          <p
            role="status"
            className="mt-4 rounded-md border border-success/40 bg-success/10 px-4 py-2.5 text-[13.5px] font-medium text-success"
          >
            Officially filed at {app.courtName} ({app.courtFileRef}) on {fmtDate(app.courtFiledAt ?? app.updatedAt)}.
          </p>
        ) : (
          <p className="mt-4 rounded-md border border-warning/30 bg-warning/10 px-4 py-2.5 text-[13.5px] font-medium text-warning">
            Not yet filed at court.
          </p>
        )}
      </header>

      {/* Applicant & case details ------------------------------------ */}
      <Card className="mt-8">
        <CardBody>
          <CardTitle>Applicant &amp; case details</CardTitle>
          <dl className="mt-5 grid gap-x-10 gap-y-3 text-[14.5px] sm:grid-cols-2">
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Applicant</dt>
              <dd className="mt-1 font-medium text-ink">{app.applicantName}</dd>
            </div>
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Contact</dt>
              <dd className="mt-1 text-text">{app.applicantEmail || "—"}</dd>
              <dd className="text-text">{app.applicantPhone || "—"}</dd>
            </div>
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Address</dt>
              <dd className="mt-1 text-text">{app.applicantAddress || "—"}</dd>
            </div>
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Opposing party</dt>
              <dd className="mt-1 text-text">
                {app.opposingParty
                  ? `${app.opposingParty.fullName} — ${app.opposingParty.address}${app.opposingParty.phone ? ` · ${app.opposingParty.phone}` : ""}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Case type</dt>
              <dd className="mt-1 text-text">
                {caseType ? (
                  <>
                    <span className="font-medium text-ink">{caseType.name}</span>
                    <span className="text-muted">
                      {" "}· applicable court: {caseType.applicableCourt} · statutory fee {formatGhs(caseType.statutoryFee)} · service charge {formatGhs(caseType.serviceCharge)}
                    </span>
                  </>
                ) : (
                  app.caseTypeId
                )}
              </dd>
            </div>
            <div>
              <dt className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Preferred court</dt>
              <dd className="mt-1 text-text">{court ? `${court.name} (${court.type})` : "—"}</dd>
            </div>
          </dl>

          <div className="mt-6">
            <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
              Description
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-text">{app.description}</p>
          </div>

          {infoRows.length > 0 && (
            <div className="mt-6">
              <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
                Additional information
              </h3>
              <dl className="mt-2 divide-y divide-line">
                {infoRows.map(([label, value]) => (
                  <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:gap-6">
                    <dt className="text-[13px] font-medium text-ink">{label}</dt>
                    <dd className="whitespace-pre-wrap text-[14.5px] text-text">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Required documents checklist --------------------------------- */}
      {caseType && caseType.requiredDocuments.length > 0 && (
        <Card className="mt-6">
          <CardBody>
            <CardTitle>Required documents</CardTitle>
            <ul className="mt-4 flex flex-col divide-y divide-line">
              {caseType.requiredDocuments.map((name) => (
                <li key={name} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-[14.5px] text-text">{name}</span>
                  {provided.has(name) ? (
                    <Badge tone="success">✓ Provided</Badge>
                  ) : (
                    <Badge tone="warning">✗ Missing</Badge>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">
              A document counts as provided once uploaded with that requirement selected — by the client or by staff.
            </p>
          </CardBody>
        </Card>
      )}

      {/* Documents ---------------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Documents ({documents.length})</CardTitle>
          {documents.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No documents have been uploaded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-md border border-line">
              <table className="w-full min-w-[640px] text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-line bg-paper font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    <th scope="col" className="px-3 py-2.5">Name</th>
                    <th scope="col" className="px-3 py-2.5">Category</th>
                    <th scope="col" className="px-3 py-2.5">Requirement</th>
                    <th scope="col" className="px-3 py-2.5">Uploaded by</th>
                    <th scope="col" className="px-3 py-2.5">Date</th>
                    <th scope="col" className="px-3 py-2.5"><span className="sr-only">Download</span></th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((d) => (
                    <tr key={d.id} className="border-b border-line/60 last:border-0 align-top">
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-ink">{d.name}</p>
                        <p className="text-[12px] text-muted">{fmtFileSize(d.size)}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone={CATEGORY_TONES[d.category] ?? "neutral"}>{d.category}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{d.requirement ?? "—"}</td>
                      <td className="px-3 py-2.5 text-muted">
                        {d.uploadedByName}
                        <span className="ml-1 text-[12px]">({d.uploadedByRole})</span>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{fmtDate(d.uploadedAt)}</td>
                      <td className="px-3 py-2.5">
                        <a
                          href={`/api/documents/${d.id}`}
                          className="font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink underline decoration-gold decoration-2 underline-offset-4"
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
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
              Upload a staff document
            </h3>
            <DocUploadForm
              applicationId={app.id}
              categories={docCategories}
              requirements={caseType?.requiredDocuments ?? []}
            />
          </div>
        </CardBody>
      </Card>

      {/* Processing actions ------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Processing actions</CardTitle>
          <p className="mt-2 text-[13.5px] text-muted">
            Every status change, information request and court filing is recorded on the client&apos;s timeline and the client is notified.
          </p>
          <ApplicationActionsPanel
            applicationId={app.id}
            currentStage={app.stage}
            staffOptions={staffOptions}
            courtOptions={courtOptions}
          />
        </CardBody>
      </Card>

      {/* Staff notes -------------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Staff notes ({internalNotes.length})</CardTitle>
          {internalNotes.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No internal notes yet.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {internalNotes.map((e) => (
                <li key={e.id} className="rounded-md border border-line bg-paper px-4 py-3">
                  <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                    {fmtShortDateTime(e.at)} · {e.label} · {e.actorLabel}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[14.5px] text-text">{e.detail}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 border-t border-line pt-5">
            <StaffNoteForm applicationId={app.id} />
          </div>
        </CardBody>
      </Card>

      {/* Payments ----------------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Payments ({payments.length})</CardTitle>
          {payments.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No payment has been raised for this application.</p>
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-serif text-[13px] font-medium text-gold">{p.reference}</p>
                    <p className="mt-0.5 text-[13.5px] text-muted">
                      Total {formatGhs(p.total)} · {p.status === "paid" && p.paidAt ? `paid ${fmtDate(p.paidAt)}` : "not yet paid"}
                      {p.verifiedAt ? " · verified" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={PAYMENT_TONES[p.status] ?? "neutral"}>{PAYMENT_LABELS[p.status] ?? p.status}</Badge>
                    <Link
                      href={`/portal/payments/${p.id}`}
                      className="inline-flex h-9 items-center rounded-md border border-ink/25 bg-white px-3.5 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
                    >
                      Open payment / verify
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {/* Delivery ----------------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Delivery of filing documents ({delivery.length})</CardTitle>
          {delivery.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No document deliveries recorded for this application.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {delivery.map((d) => (
                <li key={d.id} className="rounded-md border border-line bg-paper px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[14.5px] font-medium text-ink">{d.items}</p>
                    <Badge tone={DELIVERY_STATUS_TONES[d.status]}>{d.status}</Badge>
                  </div>
                  <p className="mt-1 text-[13px] text-muted">
                    {DELIVERY_METHOD_LABELS[d.method]}
                    {d.courier ? ` · ${d.courier}` : ""}
                    {d.trackingRef ? ` · tracking ${d.trackingRef}` : ""} · to {d.recipientName}, {d.address}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Recorded {fmtShortDateTime(d.createdAt)} by {d.recordedByName}
                    {d.dispatchedAt ? ` · dispatched ${fmtShortDateTime(d.dispatchedAt)}` : ""}
                    {d.deliveredAt ? ` · delivered ${fmtShortDateTime(d.deliveredAt)}` : ""}
                    {d.note ? ` · note: ${d.note}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 border-t border-line pt-5">
            <DeliveryPanel applicationId={app.id} deliveries={delivery} />
          </div>
        </CardBody>
      </Card>

      {/* Messages ----------------------------------------------------- */}
      <Card className="mt-6">
        <CardBody>
          <CardTitle>Messages</CardTitle>
          <p className="mt-2 text-[13.5px] text-muted">
            Use the support inbox to correspond with the applicant about this application.
          </p>
          <a
            href={`/portal/messages/new?application=${app.id}&subject=${encodeURIComponent(`Application ${app.reference}`)}`}
            className="mt-4 inline-flex h-10 items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
          >
            Open conversation with client
          </a>
        </CardBody>
      </Card>

      {app.stage === "rejected" && app.rejectionReason && (
        <Card className="mt-6 border-danger/30">
          <CardBody>
            <CardTitle>Rejection reason on record</CardTitle>
            <p className="mt-3 whitespace-pre-wrap text-[14.5px] text-text">{app.rejectionReason}</p>
          </CardBody>
        </Card>
      )}
    </>
  );
}
