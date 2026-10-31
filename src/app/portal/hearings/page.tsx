import { requireUser } from "@/lib/auth";
import { listUpcomingHearingsForUser } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { HEARING_TYPE_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import Link from "next/link";

export const metadata = { title: "Hearings" };

export default async function PortalHearingsPage() {
  const user = await requireUser();
  const hearings = await listUpcomingHearingsForUser(user);

  return (
    <>
      <PageHeader
        kicker="Secure portal"
        title="Hearings"
        intro="Dates relevant to you. Parties are notified whenever a registrar schedules or changes a hearing."
      />
      {hearings.length === 0 ? (
        <EmptyState
          title="Nothing scheduled"
          description="You will receive a notification when a hearing is scheduled for one of your cases."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {hearings.map(({ hearing, kase, court }) => (
            <li key={hearing.id} className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="ink">{HEARING_TYPE_LABELS[hearing.type]}</Badge>
                {hearing.isPublic && <Badge tone="gold">Publicly listed</Badge>}
              </div>
              <p className="mt-2.5 font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-gold">
                {fmtDateTime(hearing.startsAt)}
              </p>
              <Link
                href={`/portal/cases/${kase.id}?tab=hearings`}
                className="mt-1 block text-[15.5px] font-medium text-ink underline decoration-gold underline-offset-4"
              >
                {kase.reference} — {kase.title}
              </Link>
              <p className="mt-1 text-[13.5px] text-muted">
                {hearing.location} · {court?.name}
                {hearing.note ? ` · ${hearing.note}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
