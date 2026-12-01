import Link from "next/link";
import { notFound } from "next/navigation";
import { Bell, ChevronLeft } from "lucide-react";

import { requireActiveUser } from "@/lib/auth";
import { canViewCase } from "@/lib/permissions";
import { getPortalCourtNotice } from "@/lib/court-notice-data";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";

export const metadata = { title: "Court notice" };

export default async function PortalNoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const detail = await getPortalCourtNotice(id, user.id);
  // A notice URL alone never grants access: only an addressed registered
  // recipient may open it, and only their own affected matters are listed.
  if (!detail) notFound();
  const { notice } = detail;
  const userCases = detail.cases.filter((kase) => canViewCase(user, kase));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Court sitting notice"
        intro="Official cancellation notice from the registry. Please do not attend on the cancelled date."
        actions={
          <Link
            href="/portal/notifications"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Back to notifications
          </Link>
        }
      />

      <div className="space-y-6" role="status">
        <Card>
          <CardBody>
            <div className="mb-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-warning/10">
                <Bell className="h-6 w-6 text-warning" aria-hidden />
              </div>
              <div className="flex-1">
                <h2 className="text-[18px] font-semibold text-text">The court will not sit</h2>
                <p className="mt-1 font-mono text-[12px] text-muted">{notice.reference}</p>
              </div>
            </div>

            <dl className="space-y-4 border-t border-line pt-6">
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">Court</dt>
                <dd className="mt-1 text-[15px] font-medium text-text">{notice.courtName}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">Date not sitting</dt>
                <dd className="mt-1 text-[15px] font-medium text-text">{formatCourtDate(notice.courtDate)}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">Reason</dt>
                <dd className="mt-1 text-[15px] font-medium text-text">{noticeReasonLabel(notice.reason)}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-muted">Next sitting date</dt>
                <dd className="mt-1 text-[15px] font-medium text-success">
                  {notice.nextSittingAt
                    ? formatCourtDate(notice.nextSittingAt)
                    : "The registry will announce a new date"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-line pt-6">
              <h3 className="text-[12px] font-medium uppercase tracking-wider text-muted">Official message</h3>
              <p className="mt-2 whitespace-pre-wrap text-[14.5px] leading-relaxed text-text">{notice.message}</p>
            </div>
          </CardBody>
        </Card>

        {userCases.length > 0 && (
          <Card>
            <CardBody>
              <h3 className="mb-4 text-[15px] font-semibold text-text">Your affected matters</h3>
              <ul className="flex flex-col divide-y divide-line">
                {userCases.map((kase) => (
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

        <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
          <p className="text-[13px] leading-relaxed text-text">
            <strong>Please do not attend court</strong> on the cancelled date. The affected sitting
            has been marked vacated/cancelled. You will receive another alert when a new hearing is
            scheduled.
          </p>
        </div>

        <p className="text-center text-[12px] text-muted">
          Published by {notice.createdByName} · {new Date(notice.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
    </div>
  );
}
