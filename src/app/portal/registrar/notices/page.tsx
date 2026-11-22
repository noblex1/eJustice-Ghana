import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { Bell } from "lucide-react";

export const metadata = { title: "Court notices" };

export default async function CourtNoticesPage() {
  const user = await requireRole("registrar", "admin");
  const db = getDB();

  const courtFilter = user.role === "registrar" && user.courtId ? user.courtId : undefined;

  const notices = db.courtNotices
    .filter((n) => {
      if (courtFilter && n.courtId !== courtFilter) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Court notices"
        intro="Mandatory notification whenever a court cannot sit (Circular JS/2026/012). All affected counsel and litigants receive immediate email and in-app alerts."
        actions={
          <Link
            href="/portal/registrar/notices/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink-raise"
          >
            Create notice
          </Link>
        }
      />

      {notices.length === 0 ? (
        <EmptyState
          title="No notices yet"
          description="Court-not-sitting notices you publish will appear here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {notices.map((notice) => (
            <CardBody key={notice.id}>
              <Link
                href={`/portal/registrar/notices/${notice.id}`}
                className="block transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-[13px] font-medium text-ink">
                        {notice.reference}
                      </p>
                      {notice.withdrawnAt && (
                        <Badge tone="danger">
                          Withdrawn
                        </Badge>
                      )}
                    </div>
                    <p className="text-[15px] font-medium text-text">
                      {notice.courtName} — {formatCourtDate(notice.courtDate)}
                    </p>
                    <p className="text-[13.5px] text-muted">
                      {noticeReasonLabel(notice.reason)} • {notice.recipientCount} recipient
                      {notice.recipientCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right">
                    <p className="text-[12px] text-muted">
                      {new Date(notice.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    <div className="flex items-center gap-2 text-[11.5px]">
                      {notice.emailSentCount > 0 && (
                        <span className="text-success">
                          ✓ {notice.emailSentCount} sent
                        </span>
                      )}
                      {notice.emailFailedCount > 0 && (
                        <span className="text-error">
                          ✗ {notice.emailFailedCount} failed
                        </span>
                      )}
                      {notice.missingEmailCount > 0 && (
                        <span className="text-warning">
                          {notice.missingEmailCount} no email
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </CardBody>
          ))}
        </div>
      )}
    </div>
  );
}
