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
import { listPublicCourtNotices } from "@/lib/court-notice-data";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { AlertCircle } from "lucide-react";
import { PrintButton } from "@/components/ui/print-button";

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

  // Active notices are based on the sitting date. Publishing a future
  // cancellation early must not make it expire before people need it.
  const activeNotices = await listPublicCourtNotices();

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

      {/* How public hearing lists work — public-access guidance modelled on
          HMCTS hearing lists practice (free access, published by court,
          displayed at court buildings, check latest list, contact registry). */}
      <section aria-labelledby="how-hearing-lists-work" className="mb-14 rounded-xl border border-line bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
              Public access
            </p>
            <h2 id="how-hearing-lists-work" className="mt-1 font-display text-2xl font-medium tracking-tight text-ink">
              How public hearing lists work
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Hearing lists (cause lists) tell you which matters a court is
              sitting on, and when. They are a public record of the court day.
            </p>
          </div>
          <PrintButton label="Print guidance" />
        </div>
        <ul className="mt-6 grid gap-4 text-[14px] leading-relaxed text-text md:grid-cols-2">
          <li className="rounded-lg border border-line/70 bg-paper/50 p-4">
            <p className="font-medium text-ink">Free to check</p>
            <p className="mt-1 text-muted">
              Court hearing lists are public. Anyone may check which matters
              are listed for a court on a given day. Confidential case
              information is never published.
            </p>
          </li>
          <li className="rounded-lg border border-line/70 bg-paper/50 p-4">
            <p className="font-medium text-ink">Published by the court, daily or weekly</p>
            <p className="mt-1 text-muted">
              Courts publish lists on their own timetable (some daily, some
              weekly). On eJustice Ghana a schedule appears only after a
              registrar approves its publication. Always check the latest list
              before travelling — a list can change at short notice.
            </p>
          </li>
          <li className="rounded-lg border border-line/70 bg-paper/50 p-4">
            <p className="font-medium text-ink">Displayed at the court building</p>
            <p className="mt-1 text-muted">
              Printed cause lists are displayed at court registries. If your
              matter is not listed, or you cannot find your case, contact the
              registry directly —{" "}
              <Link
                href="/courts"
                className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                find your court&rsquo;s registry email
              </Link>
              .
            </p>
          </li>
          <li className="rounded-lg border border-warning/30 bg-warning/5 p-4">
            <p className="font-medium text-ink">No-sitting notices take precedence</p>
            <p className="mt-1 text-muted">
              If a court has published a &ldquo;Court will not sit&rdquo;
              notice for a date, that notice overrides any hearing listed for
              that court on that date. Affected parties and counsel receive an
              immediate email and in-app notice.
            </p>
          </li>
        </ul>
      </section>

      {/* Court notices section */}
      {activeNotices.length > 0 && (
        <section className="mb-14">
          <div className="mb-6 flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-warning" />
            <SectionHeading title="Court sitting notices" />
          </div>

          <div className="space-y-4">
            {activeNotices.map((notice) => (
              <div
                key={notice.id}
                className="rounded-lg border-l-4 border-warning bg-warning/5 p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge tone="warning">
                        Court will not sit
                      </Badge>
                      <span className="font-mono text-[11px] text-muted">
                        {notice.reference}
                      </span>
                    </div>
                    <p className="mt-2 text-[15px] font-semibold text-text">
                      {notice.courtName}
                    </p>
                    <p className="mt-1 text-[14px] text-muted">
                      <span className="font-medium">Date:</span>{" "}
                      {formatCourtDate(notice.courtDate)}
                    </p>
                    <p className="mt-1 text-[14px] text-muted">
                      <span className="font-medium">Reason:</span>{" "}
                      {noticeReasonLabel(notice.reason)}
                    </p>
                    {notice.nextSittingAt && (
                      <p className="mt-2 text-[13.5px] font-medium text-success">
                        Next sitting: {formatCourtDate(notice.nextSittingAt)}
                      </p>
                    )}
                  </div>
                  <p className="text-right text-[12px] text-muted">
                    {new Date(notice.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-text">
                  {notice.message}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
            Parties and counsel receive immediate email and in-app notifications when a court
            cannot sit. These notices implement Circular JS/2026/012 (12 October 2026) —
            mandatory notification without delay.
          </p>
        </section>
      )}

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
          <ul className="grid gap-5 md:grid-cols-2">
            {schedules.map((h) => (
              <li
                key={h.id}
                className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
              >
                {/* Left colored accent bar */}
                <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-gold-bright to-bronze" aria-hidden />
                
                <div className="pl-8 pr-6 py-6">
                  {/* Header with badges */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge tone="gold">{h.hearingType}</Badge>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-bronze/10 px-3 py-1 ring-1 ring-bronze/20">
                      <span className="size-1.5 rounded-full bg-bronze" aria-hidden />
                      <span className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-bronze">
                        {h.source}
                      </span>
                    </span>
                  </div>

                  {/* Case reference - prominent */}
                  {h.caseRef && (
                    <p className="mt-3 font-label text-[13px] font-semibold tracking-wide text-gold">
                      {h.caseRef}
                    </p>
                  )}

                  {/* Title */}
                  <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-ink group-hover:text-bronze">
                    {h.caseTitle || h.courtName}
                  </h3>

                  {/* Parties info */}
                  {h.partiesInfo && (
                    <p className="mt-2 text-[14px] leading-relaxed text-muted">
                      {h.partiesInfo}
                    </p>
                  )}

                  {/* Divider */}
                  <div className="my-5 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                  {/* Details grid */}
                  <dl className="grid gap-x-8 gap-y-3.5 text-[14.5px] sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold/10 ring-1 ring-gold/20">
                        <CalendarDays className="size-4 text-gold" aria-hidden />
                      </div>
                      <div>
                        <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Date & Time</dt>
                        <dd className="mt-0.5 font-medium text-ink">{fmtDateTime(h.scheduledAt)}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
                        <MapPin className="size-4 text-bronze" aria-hidden />
                      </div>
                      <div>
                        <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Location</dt>
                        <dd className="mt-0.5 font-medium text-ink">{h.location}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 sm:col-span-2">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink/5 ring-1 ring-ink/10">
                        <svg className="size-4 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Court</dt>
                        <dd className="mt-0.5 font-medium text-ink">{h.courtName}</dd>
                        {h.region && (
                          <dd className="mt-1 text-[13px] text-muted">{h.region}</dd>
                        )}
                      </div>
                    </div>
                  </dl>

                  {/* Note */}
                  {h.note && (
                    <div className="mt-5 rounded-lg bg-paper-shade p-4">
                      <p className="text-[13.5px] leading-relaxed text-muted">{h.note}</p>
                    </div>
                  )}
                </div>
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
        <ul className="grid gap-5 md:grid-cols-2">
          {hearings.map(({ hearing, court, caseTitle, caseReference }) => (
            <li
              key={hearing.id}
              className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-bronze hover:shadow-xl hover:shadow-bronze/10"
            >
              {/* Left colored accent bar - different color for filed cases */}
              <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-bronze via-bronze-deep to-ink" aria-hidden />
              
              <div className="pl-8 pr-6 py-6">
                {/* Header with badge and case reference */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge tone="ink">{HEARING_TYPE_LABELS[hearing.type]}</Badge>
                  <span className="font-label text-[12px] font-semibold tracking-wide text-gold">
                    {caseReference}
                  </span>
                </div>

                {/* Case title */}
                <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-ink group-hover:text-bronze-deep">
                  {caseTitle}
                </h2>

                {/* Divider */}
                <div className="my-5 h-px bg-gradient-to-r from-line via-bronze/20 to-line" aria-hidden />

                {/* Details grid */}
                <dl className="grid gap-x-8 gap-y-3.5 text-[14.5px] sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold/10 ring-1 ring-gold/20">
                      <CalendarDays className="size-4 text-gold" aria-hidden />
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Date & Time</dt>
                      <dd className="mt-0.5 font-medium text-ink">{fmtDateTime(hearing.startsAt)}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
                      <MapPin className="size-4 text-bronze" aria-hidden />
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Location</dt>
                      <dd className="mt-0.5 font-medium text-ink">{hearing.location}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink/5 ring-1 ring-ink/10">
                      <Clock className="size-4 text-ink" aria-hidden />
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Duration</dt>
                      <dd className="mt-0.5 font-medium text-ink">{hearing.durationMinutes} minutes</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink/5 ring-1 ring-ink/10">
                      <svg className="size-4 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                      </svg>
                    </div>
                    <div>
                      <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Court</dt>
                      <dd className="mt-0.5 font-medium text-ink">{court?.name ?? "—"}</dd>
                    </div>
                  </div>
                </dl>

                {/* Note */}
                {hearing.note && (
                  <div className="mt-5 rounded-lg bg-paper-shade p-4">
                    <p className="text-[13.5px] leading-relaxed text-muted">{hearing.note}</p>
                  </div>
                )}
              </div>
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
