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
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Public Hearings
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Hearings are listed publicly only when a registrar has explicitly approved their publication. Confidential case information never appears on this page.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-12 md:px-8 md:py-16">
      <DemoNotice className="mb-8" />

      {hearings.length === 0 ? (
        <EmptyState
          title="No public hearings listed"
          description="When hearings are approved for publication, they will appear here with their court, date and time."
        />
      ) : (
        <ul className="flex flex-col gap-5">
          {hearings.map(({ hearing, court, caseTitle, caseReference }) => (
            <li
              key={hearing.id}
              className="group overflow-hidden rounded-xl border border-line bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone="ink">{HEARING_TYPE_LABELS[hearing.type]}</Badge>
                <p className="font-serif text-[13px] text-muted">{caseReference}</p>
              </div>
              <h2 className="mt-4 font-display text-xl font-medium leading-snug text-ink">{caseTitle}</h2>
              <dl className="mt-5 grid gap-x-8 gap-y-2.5 text-[14.5px] text-muted sm:grid-cols-2">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Date</dt>
                  <dd>{fmtDateTime(hearing.startsAt)}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Location</dt>
                  <dd>{hearing.location}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="size-4 text-gold" aria-hidden />
                  <dt className="sr-only">Duration</dt>
                  <dd>{hearing.durationMinutes} minutes — scheduled</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <dt className="font-medium text-ink">Court:</dt>
                  <dd>{court?.name ?? "—"}</dd>
                </div>
              </dl>
              <p className="mt-5 text-[14px] leading-relaxed text-muted">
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
    </>
  );
}
