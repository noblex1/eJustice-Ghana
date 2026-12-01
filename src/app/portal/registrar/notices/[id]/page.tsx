import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, CheckCircle, ChevronLeft, XCircle } from "lucide-react";

import { requireRole } from "@/lib/auth";
import { canPublishCourtNotice } from "@/lib/permissions";
import { getRegistryCourtNotice } from "@/lib/court-notice-data";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WithdrawNoticeButton } from "./withdraw-button";

export const metadata = { title: "Court notice" };

export default async function CourtNoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("registrar", "admin");
  const { id } = await params;
  const detail = await getRegistryCourtNotice(id);
  if (!detail || !canPublishCourtNotice(user, detail.notice.courtId)) notFound();
  const { notice, recipients, cases: affectedCases } = detail;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Notice ${notice.reference}`}
        intro="The official announcement and its delivery evidence. Email addresses are visible only to the responsible registry and administrators."
        actions={
          <Link
            href="/portal/registrar/notices"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Back to notices
          </Link>
        }
      />

      {notice.withdrawnAt && (
        <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4" role="status">
          <p className="text-[13.5px] font-medium text-danger">
            Withdrawn on {new Date(notice.withdrawnAt).toLocaleString("en-GB")}. Affected sittings
            remain cancelled/vacated.
          </p>
        </div>
      )}

      <div className="space-y-6">
        <Card>
          <CardBody>
            <h2 className="mb-4 text-[15px] font-semibold text-text">Notice details</h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Detail label="Court" value={notice.courtName} />
              <Detail label="Date not sitting" value={formatCourtDate(notice.courtDate)} />
              <Detail label="Reason" value={noticeReasonLabel(notice.reason)} />
              <Detail
                label="Next sitting"
                value={notice.nextSittingAt ? formatCourtDate(notice.nextSittingAt) : "Registry to announce"}
              />
              <Detail
                label="Affected sittings"
                value={`${notice.affectedSittingIds.length} sitting${notice.affectedSittingIds.length === 1 ? "" : "s"} — marked vacated/cancelled`}
              />
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">Published by</dt>
                <dd className="mt-1 text-[14px] text-text">
                  {notice.createdByName}
                  <br />
                  <span className="text-[12px] text-muted">{new Date(notice.createdAt).toLocaleString("en-GB")}</span>
                </dd>
              </div>
            </dl>
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="text-[12px] font-medium uppercase tracking-wider text-muted">Official message</h3>
              <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-text">{notice.message}</p>
            </div>
            {!notice.withdrawnAt && <WithdrawNoticeButton noticeId={notice.id} />}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="mb-4 text-[15px] font-semibold text-text">Delivery summary</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Summary label="Recipients" value={notice.recipientCount} />
              <Summary label="Sent" value={notice.emailSentCount} tone="success" />
              <Summary label="Failed" value={notice.emailFailedCount} tone="danger" />
              <Summary label="No email" value={notice.missingEmailCount} tone="warning" />
            </div>
            {(notice.emailFailedCount > 0 || notice.missingEmailCount > 0) && (
              <p className="mt-4 text-[13px] leading-relaxed text-warning">
                Follow up failed deliveries and missing email addresses using another approved
                channel. The per-recipient reasons are recorded below.
              </p>
            )}
          </CardBody>
        </Card>

        {affectedCases.length > 0 && (
          <Card>
            <CardBody>
              <h2 className="mb-4 text-[15px] font-semibold text-text">Affected cases</h2>
              <ul className="flex flex-col divide-y divide-line">
                {affectedCases.map((kase) => (
                  <li key={kase.id} className="py-3">
                    <Link href={`/portal/cases/${kase.id}`} className="block hover:text-ink">
                      <p className="text-[14px] font-medium text-text">{kase.reference}</p>
                      <p className="mt-0.5 text-[13px] text-muted">{kase.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardBody>
            <h2 className="mb-4 text-[15px] font-semibold text-text">Recipients ({recipients.length})</h2>
            {recipients.length === 0 ? (
              <p className="text-[13.5px] text-muted">
                No recipients were on the electronic record. Use additional recipients or another
                approved channel for registry lists not linked to a platform case.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13.5px]">
                  <caption className="sr-only">Court notice email delivery log</caption>
                  <thead>
                    <tr className="border-b border-line text-[12px] font-medium uppercase tracking-wider text-muted">
                      <th scope="col" className="pb-2 pr-4">Name and matter</th>
                      <th scope="col" className="pb-2 pr-4">Role</th>
                      <th scope="col" className="pb-2 pr-4">Email</th>
                      <th scope="col" className="pb-2">Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recipients.map((recipient) => (
                      <tr key={recipient.id}>
                        <td className="py-3 pr-4 align-top">
                          <p className="font-medium text-text">{recipient.recipientName}</p>
                          {recipient.caseReference && <p className="text-[12px] text-muted">{recipient.caseReference}</p>}
                        </td>
                        <td className="py-3 pr-4 align-top text-muted">{recipient.recipientRole}</td>
                        <td className="py-3 pr-4 align-top text-muted">{recipient.email || "Not on record"}</td>
                        <td className="py-3 align-top">
                          {recipient.emailStatus === "sent" && (
                            <>
                              <Badge tone={recipient.emailProvider === "demo-outbox" ? "neutral" : "success"}>
                                <CheckCircle className="mr-1 h-3 w-3" aria-hidden />
                                {recipient.emailProvider === "demo-outbox" ? "Demo outbox" : "Sent"}
                              </Badge>
                              {recipient.sentAt && <p className="mt-1 text-[11.5px] text-muted">{new Date(recipient.sentAt).toLocaleString("en-GB")}</p>}
                            </>
                          )}
                          {recipient.emailStatus === "failed" && (
                            <>
                              <Badge tone="danger"><XCircle className="mr-1 h-3 w-3" aria-hidden />Failed</Badge>
                              {recipient.emailError && <p className="mt-1 max-w-56 text-[11.5px] text-danger">{recipient.emailError}</p>}
                            </>
                          )}
                          {recipient.emailStatus === "skipped" && (
                            <>
                              <Badge tone="neutral"><AlertCircle className="mr-1 h-3 w-3" aria-hidden />No email</Badge>
                              <p className="mt-1 text-[11.5px] text-warning">Update the party’s contact record and notify by another channel.</p>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 text-[14px] text-text">{value}</dd>
    </div>
  );
}

function Summary({
  label,
  value,
  tone = "ink",
}: {
  label: string;
  value: number;
  tone?: "ink" | "success" | "danger" | "warning";
}) {
  const tones = {
    ink: "border-line bg-sand/10 text-text",
    success: "border-success/30 bg-success/5 text-success",
    danger: "border-danger/30 bg-danger/5 text-danger",
    warning: "border-warning/30 bg-warning/5 text-warning",
  };
  return (
    <div className={`rounded-lg border p-4 ${tones[tone]}`}>
      <p className="text-[12px] font-medium uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-1 text-[24px] font-semibold">{value}</p>
    </div>
  );
}
