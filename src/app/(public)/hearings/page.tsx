import Link from "next/link";
import { CalendarDays, Clock, MapPin, Search } from "lucide-react";
import { format } from "date-fns";
import { listPublicHearings } from "@/lib/queries";
import {
  listPublishedScheduledHearings,
  scheduleLastUpdated,
} from "@/lib/queries/services";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { SectionHeading } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/ui/demo-notice";
import { HEARING_TYPE_LABELS } from "@/lib/constants";

export const metadata = { title: "Public hearings" };

export default async function PublicHearingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const hearings = listPublicHearings();
  const schedules = await listPublishedScheduledHearings({ q: q?.trim() || undefined });
  const lastUpdated = await scheduleLastUpdated();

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

      {/* Hearing schedules published by eJustice Ghana (§6) */}
      <section className="mb-14">
        <SectionHeading title="Upcoming hearing schedules — published by eJustice Ghana" />

        <form className="mb-5 flex gap-3" role="search">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search by case reference, title, parties or court"
              aria-label="Search hearing schedules"
              className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center rounded-lg bg-bronze px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
          >
            Search
          </button>
        </form>

        {schedules.length === 0 ? (
          <EmptyState
            title="No scheduled hearings"
            description={
              q
                ? "Nothing in the published schedules matches your search."
                : "When staff publish hearing lists from court registries, they will appear here."
            }
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {schedules.map((h) => (
              <li
                key={h.id}
                className="overflow-hidden rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="gold">{h.hearingType}</Badge>
                  <Badge tone="neutral">Source: {h.source}</Badge>
                </div>
                <h3 className="mt-3 font-display text-lg font-medium leading-snug text-ink">
                  {h.caseTitle || h.courtName}
                </h3>
                {(h.caseRef || h.partiesInfo) && (
                  <p className="mt-1 text-[13.5px] text-muted">
                    {h.caseRef}
                    {h.caseRef && h.partiesInfo ? " — " : ""}
                    {h.partiesInfo}
                  </p>
                )}
                <dl className="mt-4 grid gap-x-8 gap-y-2.5 text-[14.5px] text-muted sm:grid-cols-2">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="size-4 text-gold" aria-hidden />
                    <dt className="sr-only">Date</dt>
                    <dd>{fmtDateTime(h.scheduledAt)}</dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <MapPin className="size-4 text-gold" aria-hidden />
                    <dt className="sr-only">Location</dt>
                    <dd>{h.location}</dd>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <dt className="font-medium text-ink">Court:</dt>
                    <dd>{h.courtName}</dd>
                  </div>
                  {h.region && (
                    <div className="flex items-center gap-2.5">
                      <dt className="font-medium text-ink">Region:</dt>
                      <dd>{h.region}</dd>
                    </div>
                  )}
                </dl>
                {h.note && (
                  <p className="mt-4 text-[14px] leading-relaxed text-muted">{h.note}</p>
                )}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 text-[13px] leading-relaxed text-muted">
          Schedule last updated:{" "}
          {lastUpdated ? format(new Date(lastUpdated), "d MMMM yyyy") : "not yet published"} — Source:
          court registries (published by eJustice Ghana staff).
        </p>
      </section>

      {/* Hearings approved for publication in platform cases */}
      <SectionHeading title="Hearings in cases filed through eJustice Ghana" />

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
