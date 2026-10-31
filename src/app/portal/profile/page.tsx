import { requireUser } from "@/lib/auth";
import { listCourts } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/constants";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const courts = await listCourts();
  const court = courts.find((c) => c.id === user.courtId);

  return (
    <>
      <PageHeader
        kicker="Secure portal"
        title="Your profile"
        intro="Your details and account role. Role changes are made by administrators and are always audited."
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardBody>
            <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
              Account
            </h2>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <dt className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Email</dt>
                <dd className="text-ink">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <dt className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Role</dt>
                <dd><Badge tone="ink">{ROLE_LABELS[user.role] ?? user.role}</Badge></dd>
              </div>
              {(user.role === "registrar" || user.role === "judge") && (
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Court</dt>
                  <dd className="text-ink">{court?.name ?? "—"}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Member since</dt>
                <dd className="text-ink">{fmtDate(user.createdAt)}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="font-label text-[13px] font-semibold uppercase tracking-[0.12em] text-ink">
              Contact details
            </h2>
            <ProfileForm user={{ fullName: user.fullName, phone: user.phone }} />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
