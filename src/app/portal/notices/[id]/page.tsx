import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Bell } from "lucide-react";

export const metadata = { title: "Court notice" };

export default async function PortalNoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const db = getDB();

  const notice = db.courtNotices.find((n) => n.id === id);

  if (!notice || notice.withdrawnAt) {
    notFound();
  }

  // Check if user is affected by this notice
  const recipient = db.courtNoticeRecipients.find(
    (r) => r.noticeId === notice.id && r.userId === user.id,
  );

  const userCases = recipient?.caseId
    ? [db.cases.find((c) => c.id === recipient.caseId)].filter(Boolean)
    : db.cases.filter((c) => notice.affectedCaseIds.includes(c.id));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Court sitting notice"
        actions={
          <Link
            href="/portal/notifications"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to notifications
          </Link>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardBody>
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-warning/10">
                <Bell className="h-6 w-6 text-warning" />
              </div>
              <div className="flex-1">
                <h2 className="text-[18px] font-semibold text-text">
                  The court will not sit
                </h2>
                <p className="mt-1 font-mono text-[12px] text-muted">{notice.reference}</p>
              </div>
            </div>

            <dl className="space-y-4 border-t border-line pt-6">
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Court
                </dt>
                <dd className="mt-1 text-[15px] font-medium text-text">{notice.courtName}</dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Date not sitting
                </dt>
                <dd className="mt-1 text-[15px] font-medium text-text">
                  {formatCourtDate(notice.courtDate)}
                </dd>
              </div>

              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                  Reason
                </dt>
                <dd className="mt-1 text-[15px] text-text">
                  {noticeReasonLabel(notice.reason)}
                </dd>
              </div>

              {notice.nextSittingAt && (
                <div>
                  <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                    Next sitting date
                  </dt>
                  <dd className="mt-1 text-[15px] font-medium text-success">
                    {formatCourtDate(notice.nextSittingAt)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6 border-t border-line pt-6">
              <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">
                Official message
              </dt>
              <dd className="mt-2 text-[14.5px] leading-relaxed text-text">
                {notice.message}
              </dd>
            </div>
          </CardBody>
        </Card>

        {userCases.length > 0 && (
          <Card>
            <CardBody>
              <h3 className="mb-4 text-[15px] font-semibold text-text">Your affected matters</h3>

              <ul className="flex flex-col divide-y divide-line">
                {userCases.map((kase) => (
                  <li key={kase!.id} className="py-3">
                    <Link
                      href={`/portal/cases/${kase!.id}`}
                      className="block hover:text-ink"
                    >
                      <p className="text-[14px] font-medium text-text">{kase!.reference}</p>
                      <p className="mt-0.5 text-[13px] text-muted">{kase!.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        <div className="rounded-lg border border-muted/20 bg-sand/10 p-4">
          <p className="text-[13px] leading-relaxed text-muted">
            <span className="font-medium text-text">Please do not attend court</span> on the
            date shown above. You will be notified when the matter is rescheduled.
            {!notice.nextSittingAt && " The registry will publish the new date soon."}
          </p>
        </div>

        <p className="text-center text-[12px] text-muted">
          Published by {notice.createdByName} •{" "}
          {new Date(notice.createdAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>
    </div>
  );
}
