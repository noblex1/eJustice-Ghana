import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { listPublicHearings } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/ui/demo-notice";
import { HEARING_TYPE_LABELS } from "@/lib/constants";

export const metadata = { title: "Public hearings" };

export default async function PublicHearingsPage() {
  const hearings = listPublicHearings();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 md:px-8 md:py-16">
      <PageHeader
        kicker="Public portal"
        title="Public hearings"
        intro="Hearings are listed publicly only when a registrar has explicitly approved their publication. Confidential case information never appears on this page."
      />
      <DemoNotice className="mb-8" />

      {hearings.length === 0 ? (
        <EmptyState
          title="No public hearings listed"
          description="When hearings are approved for publication, they will appear here with their court, date and time."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {hearings.map(({ hearing, court, caseTitle, caseReference }) => (
            <li
              key={hearing.id}
              className="rounded-lg border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,31,58,0.05)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone="ink">{HEARING_TYPE_LABELS[hearing.type]}</Badge>
                <p className="font-serif text-[13px] text-muted">{caseReference}</p>
              </div>
              <h2 className="mt-3 font-display text-xl font-medium text-ink">{caseTitle}</h2>
              <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm text-muted sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Date</dt>
                  <dd>{fmtDateTime(hearing.startsAt)}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Location</dt>
                  <dd>{hearing.location}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Duration</dt>
                  <dd>{hearing.durationMinutes} minutes — scheduled</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="font-medium text-ink">Court:</dt>
                  <dd>{court?.name ?? "—"}</dd>
                </div>
              </dl>
              <p className="mt-4 text-[13px] leading-relaxed text-muted">
                {hearing.note}
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 text-sm leading-relaxed text-muted">
        Parties and authorised users see their full hearing schedule in the{" "}
        <Link href="/portal" className="underline decoration-gold underline-offset-4">
          secure portal
        </Link>
        .
      </p>
    </div>
  );
}
