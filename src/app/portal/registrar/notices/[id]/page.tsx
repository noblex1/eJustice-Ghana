import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export const metadata = { title: "Court notice" };

export default async function CourtNoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("registrar", "admin");
  const { id } = await params;
  const db = getDB();

  const notice = db.courtNotices.find((n) => n.id === id);

  if (!notice) {
    notFound();
  }

  const recipients = db.courtNoticeRecipients.filter((r) => r.noticeId === notice.id);

  const affectedCases = db.cases.filter((c) => notice.affectedCaseIds.includes(c.id));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Notice ${notice.reference}`}
        actions={
          <Link
            href="/portal/registrar/notices"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to notices
          </Link>
        }
      />

      {notice.withdrawnAt && (
        <div className="mb-6 rounded-lg border border-error/30 bg-error/5 p-4">
          <p className="text-[13.5px] font-medium text-error">
            This notice was withdrawn on{" "}
            {new Date(notice.withdrawnAt).toLocaleString("en-GB")}
          </p>
        </div>
      )}

      <div className="space-y-6">
        <Card>
          <CardBody>
            <h2 className="mb-4 text-[15px] font-semibold text-text">Notice details</h2>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Court
                </dt>
                <dd className="mt-1 text-[14px] text-text">{notice.courtName}</dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Date not sitting
                </dt>
                <dd className="mt-1 text-[14px] text-text">
                  {formatCourtDate(notice.courtDate)}
                </dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Reason
                </dt>
                <dd className="mt-1 text-[14px] text-text">
                  {noticeReasonLabel(notice.reason)}
                </dd>
              </div>

              {notice.nextSittingAt && (
                <div>
                  <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                    Next sitting
                  </dt>
                  <dd className="mt-1 text-[14px] text-text">
                    {formatCourtDate(notice.nextSittingAt)}
                  </dd>
                </div>
              )}

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Scope
                </dt>
                <dd className="mt-1 text-[14px] text-text">
                  {notice.wholeCourt ? "Entire court" : "Specific hearings"}
                </dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Published by
                </dt>
                <dd className="mt-1 text-[14px] text-text">
                  {notice.createdByName}
                  <br />
                  <span className="text-[12px] text-muted">
                    {new Date(notice.createdAt).toLocaleString("en-GB")}
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-line pt-4">
              <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                Official message
              </dt>
              <dd className="mt-2 text-[14px] leading-relaxed text-text">{notice.message}</dd>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="mb-4 text-[15px] font-semibold text-text">Delivery summary</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="rounded-lg border border-line bg-sand/10 p-4">
                <p className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Total recipients
                </p>
                <p className="mt-1 text-[24px] font-semibold text-text">
                  {notice.recipientCount}
                </p>
              </div>

              <div className="rounded-lg border border-success/30 bg-success/5 p-4">
                <p className="text-[12px] font-medium uppercase tracking-wider text-success">
                  Sent
                </p>
                <p className="mt-1 text-[24px] font-semibold text-success">
                  {notice.emailSentCount}
                </p>
              </div>

              <div className="rounded-lg border border-error/30 bg-error/5 p-4">
                <p className="text-[12px] font-medium uppercase tracking-wider text-error">
                  Failed
                </p>
                <p className="mt-1 text-[24px] font-semibold text-error">
                  {notice.emailFailedCount}
                </p>
              </div>

              <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
                <p className="text-[12px] font-medium uppercase tracking-wider text-warning">
                  No email
                </p>
                <p className="mt-1 text-[24px] font-semibold text-warning">
                  {notice.missingEmailCount}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        {affectedCases.length > 0 && (
          <Card>
            <CardBody>
              <h2 className="mb-4 text-[15px] font-semibold text-text">Affected cases</h2>

              <ul className="flex flex-col divide-y divide-line">
                {affectedCases.map((kase) => (
                  <li key={kase.id} className="py-3">
                    <Link
                      href={`/portal/cases/${kase.id}`}
                      className="block hover:text-ink"
                    >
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
            <h2 className="mb-4 text-[15px] font-semibold text-text">
              Recipients ({recipients.length})
            </h2>

            {recipients.length === 0 ? (
              <p className="text-[13.5px] text-muted">No recipients recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-line text-[12px] font-medium uppercase tracking-wider text-muted">
                      <th className="pb-2">Name</th>
                      <th className="pb-2">Role</th>
                      <th className="pb-2">Email</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recipients.map((recipient) => (
                      <tr key={recipient.id}>
                        <td className="py-3">
                          <p className="font-medium text-text">{recipient.recipientName}</p>
                          {recipient.caseReference && (
                            <p className="text-[12px] text-muted">
                              {recipient.caseReference}
                            </p>
                          )}
                        </td>
                        <td className="py-3 text-muted">{recipient.recipientRole}</td>
                        <td className="py-3 text-muted">{recipient.email || "—"}</td>
                        <td className="py-3">
                          {recipient.emailStatus === "sent" && (
                            <Badge tone="success">
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Sent
                            </Badge>
                          )}
                          {recipient.emailStatus === "failed" && (
                            <Badge tone="danger">
                              <XCircle className="mr-1 h-3 w-3" />
                              Failed
                            </Badge>
                          )}
                          {recipient.emailStatus === "skipped" && (
                            <Badge tone="neutral">
                              <AlertCircle className="mr-1 h-3 w-3" />
                              No email
                            </Badge>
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
