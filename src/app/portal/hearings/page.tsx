import { requireActiveUser } from "@/lib/auth";
import { listUpcomingHearingsForUser } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { HEARING_TYPE_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import Link from "next/link";

export const metadata = { title: "Hearings" };

export default async function PortalHearingsPage() {
  const user = await requireActiveUser();
  const hearings = await listUpcomingHearingsForUser(user);

  return (
    <>
      <PageHeader
        title="Hearings"
        intro="Dates relevant to you. Parties are notified whenever a registrar schedules or changes a hearing."
      />
      {hearings.length === 0 ? (
        <EmptyState
          title="Nothing scheduled"
          description="You will receive a notification when a hearing is scheduled for one of your cases."
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {hearings.map(({ hearing, kase, court }) => (
            <li key={hearing.id} className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10">
              {/* Left colored accent bar */}
              <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
              
              <div className="pl-7 pr-6 py-6">
                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="ink">{HEARING_TYPE_LABELS[hearing.type]}</Badge>
                  {hearing.isPublic && <Badge tone="gold">Publicly listed</Badge>}
                </div>

                {/* Date/Time */}
                <p className="mt-4 font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
                  {fmtDateTime(hearing.startsAt)}
                </p>

                {/* Case link */}
                <Link
                  href={`/portal/cases/${kase.id}?tab=hearings`}
                  className="mt-2 block font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze"
                >
                  {kase.reference} — {kase.title}
                </Link>

                {/* Location & Court */}
                <p className="mt-3 text-[13.5px] text-muted">
                  {hearing.location} · {court?.name}
                  {hearing.note ? ` · ${hearing.note}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
