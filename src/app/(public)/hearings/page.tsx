import Link from "next/link";
import { AlertCircle, CalendarDays, Clock, MapPin, Search } from "lucide-react";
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
import { HEARING_TYPE_LABELS } from "@/lib/constants";
import { listPublicCourtNotices } from "@/lib/court-notice-data";
import { formatCourtDate, noticeReasonLabel } from "@/lib/court-notices";
import { PrintButton } from "@/components/ui/print-button";
import {
  causeListDays,
  causeListPeriodLabel,
  causeListSource,
  causeListTotal,
  flattenCauseListDays,
  formatCauseListDate,
  isCauseListDayPast,
  searchCauseListDays,
  todayInAccra,
  upcomingCauseListDays,
} from "@/lib/reference/cause-list";

export const metadata = { title: "Public hearings" };

export default async function PublicHearingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; view?: string }>;
}) {
  const { q, view } = await searchParams;
  const query = (q ?? "").trim();
  const hearings = listPublicHearings();
  const schedules = await listPublishedScheduledHearings({ q: query || undefined });
  const lastUpdated = await scheduleLastUpdated();

  // Active notices are based on the sitting date. Publishing a future
  // cancellation early must not make it expire before people need it.
  const activeNotices = await listPublicCourtNotices();

  const today = todayInAccra();
  const allDays = causeListDays();
  const source = causeListSource();
  const totalEntries = causeListTotal(allDays);
  const upcomingDays = upcomingCauseListDays(today, allDays);
  const noUpcoming = upcomingDays.length === 0;
  const showingFullWeek = noUpcoming || view === "all";
  const matchedDays = query ? searchCauseListDays(query, allDays) : [];
  const visibleDays = query ? matchedDays : showingFullWeek ? allDays : upcomingDays;
  const visibleCount = flattenCauseListDays(visibleDays).length;
  const matchedCount = flattenCauseListDays(matchedDays).length;

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Public Hearings
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Official cause lists, court sitting notices and hearing schedules from
            Ghana&rsquo;s courts. Hearings in cases filed through eJustice Ghana
            appear publicly only when a registrar has explicitly approved their
            publication.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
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
                weekly). Official cause lists are reproduced from the
                registry&rsquo;s published list, and a hearing schedule appears
                only after a registrar approves its publication. Always check
                the latest list before travelling — a list can change at short
                notice.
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

        {/* Official cause list published by the court registry */}
        <section aria-labelledby="official-cause-list" className="mb-14">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
                Official cause list
              </p>
              <h2 id="official-cause-list" className="mt-1 font-display text-2xl font-medium tracking-tight text-ink md:text-3xl">
                {source.court}
              </h2>
              <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-muted">
                Cause list for the week of{" "}
                <strong className="font-medium text-ink">{causeListPeriodLabel(source)}</strong>,
                before Her Ladyship Justice Arit Nsemoh and His Lordship Justice
                Senyo Amedahe. Reproduced from the court&rsquo;s published list.
              </p>
            </div>
            <PrintButton label="Print cause list" />
          </div>

          <aside className="mb-6 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-5 text-[13.5px] leading-relaxed text-text shadow-sm md:p-6">
            <dl className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              <div>
                <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                  Court
                </dt>
                <dd className="mt-0.5 font-medium text-ink">{source.court}</dd>
              </div>
              <div>
                <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                  Registry
                </dt>
                <dd className="mt-0.5 text-ink">
                  {source.registry} · {source.region} Region
                </dd>
              </div>
              <div>
                <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                  Sitting period
                </dt>
                <dd className="mt-0.5 text-ink">{causeListPeriodLabel(source)}</dd>
              </div>
              <div>
                <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                  Signed
                </dt>
                <dd className="mt-0.5 text-ink">{source.signedBy}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                  Source document
                </dt>
                <dd className="mt-0.5 text-ink">
                  {source.document} · court stamp: {source.stamp} · captured{" "}
                  {source.captured}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">{source.note}</p>
          </aside>

          <form className="mb-5 flex gap-3" role="search">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Search by suit number, party, stage or judge"
                aria-label="Search the official cause list"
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

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-[13px] leading-relaxed text-muted">
            <p role="status">
              {query
                ? `${matchedCount} of ${totalEntries} listed entries match “${query}” across the published week.`
                : showingFullWeek
                  ? noUpcoming
                    ? `All ${totalEntries} listed entries for the published week (the sittings in this list have passed).`
                    : `Showing all ${totalEntries} listed entries for the published week.`
                  : `Showing ${visibleCount} upcoming entries from today, ${formatCauseListDate(today)} (${totalEntries} in the published week).`}
            </p>
            {!query && !noUpcoming && (
              <Link
                href={showingFullWeek ? "/hearings" : "/hearings?view=all"}
                className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                {showingFullWeek ? "Show today onwards" : "Show the full week"}
              </Link>
            )}
            {query && (
              <Link
                href="/hearings"
                className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                Clear search
              </Link>
            )}
          </div>

          {visibleDays.length === 0 ? (
            <EmptyState
              title={query ? "No matching entries" : "No upcoming sittings"}
              description={
                query
                  ? "No entry in the published cause list matches your search. Check the spelling of the suit number or party name, or search the full week."
                  : "There are no further sittings in the current published cause list. Check back for the next list or contact the registry."
              }
            />
          ) : (
            <div className="space-y-10">
              {visibleDays.map((day) => {
                const past = isCauseListDayPast(day, today);
                const isToday = day.date === today;
                return (
                  <section
                    key={day.date}
                    aria-labelledby={`day-${day.date}`}
                    className={past ? "opacity-85" : undefined}
                  >
                    <div className="mb-4 flex flex-wrap items-center gap-2.5 border-b border-line pb-2.5">
                      <h3
                        id={`day-${day.date}`}
                        className="font-display text-xl font-medium tracking-tight text-ink md:text-2xl"
                      >
                        {day.heading}
                      </h3>
                      {isToday && <Badge tone="gold">Today</Badge>}
                      {past && !isToday && <Badge tone="ink">Earlier this week</Badge>}
                    </div>

                    <div className="space-y-7">
                      {day.groups.map((group) => (
                        <div key={`${day.date}-${group.judge}`}>
                          <div className="mb-3">
                            <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.12em] text-gold">
                              Before
                            </p>
                            <p className="font-display text-lg font-medium text-ink">
                              {group.judge}
                            </p>
                            {group.heading && (
                              <p className="mt-0.5 text-[12.5px] font-medium uppercase tracking-wide text-muted">
                                {group.heading}
                              </p>
                            )}
                          </div>

                          {group.entries.length === 0 ? (
                            group.note ? (
                              <p className="rounded-lg border border-line/70 bg-paper/60 p-4 text-[13.5px] leading-relaxed text-muted">
                                {group.note}
                              </p>
                            ) : null
                          ) : (
                            <>
                              <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
                                <table className="w-full min-w-[860px] border-collapse text-left text-[13px]">
                                  <thead>
                                    <tr className="border-b border-line bg-paper/70 font-label text-[10.5px] uppercase tracking-[0.08em] text-muted">
                                      <th scope="col" className="w-14 px-3 py-3 text-center font-medium">
                                        No
                                      </th>
                                      <th scope="col" className="px-3 py-3 font-medium">
                                        Suit No.
                                      </th>
                                      <th scope="col" className="px-3 py-3 font-medium">
                                        Plaintiff
                                      </th>
                                      <th scope="col" className="px-3 py-3 font-medium">
                                        Defendant
                                      </th>
                                      <th scope="col" className="px-3 py-3 font-medium">
                                        Stage
                                      </th>
                                      <th scope="col" className="px-3 py-3 font-medium">
                                        Time
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {group.entries.map((entry, index) => (
                                      <tr
                                        key={`${entry.suitNo}-${entry.no}-${index}`}
                                        className="border-b border-line/60 align-top last:border-b-0"
                                      >
                                        <td className="px-3 py-3 text-center tabular-nums text-muted">
                                          {entry.no || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3 font-mono text-[12px] font-medium text-ink">
                                          {entry.suitNo}
                                        </td>
                                        <td className="px-3 py-3 font-medium uppercase text-ink">
                                          {entry.plaintiff}
                                        </td>
                                        <td className="px-3 py-3 font-medium uppercase text-ink">
                                          {entry.defendant}
                                        </td>
                                        <td className="px-3 py-3 uppercase text-text">
                                          {entry.stage}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3 font-medium tabular-nums text-ink">
                                          {entry.time ?? "—"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                              {group.note && (
                                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                                  {group.note}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <aside className="mt-8 rounded-xl border border-line bg-paper/50 p-5 text-[13px] leading-relaxed text-muted">
            <p className="font-medium text-ink">Notes on the printed list</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              {source.quirks.map((quirk) => (
                <li key={quirk}>{quirk}</li>
              ))}
            </ul>
            <p className="mt-3">
              Always check the latest list with the registry before travelling.
              Registry contact details are in the{" "}
              <Link
                href="/courts"
                className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
              >
                court directory
              </Link>
              .
            </p>
          </aside>
        </section>

        {/* Hearing schedules published by eJustice Ghana (§6) */}
        <section className="mb-14">
          <SectionHeading title="Hearing schedules published by eJustice Ghana" />

          {schedules.length === 0 ? (
            <EmptyState
              title={query ? "No matching scheduled hearings" : "No hearing schedules published yet"}
              description={
                query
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
                          <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Date &amp; Time</dt>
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

          {lastUpdated && (
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              Schedule last updated: {format(new Date(lastUpdated), "d MMMM yyyy")} — Source:
              court registries (published by eJustice Ghana staff).
            </p>
          )}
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
                        <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">Date &amp; Time</dt>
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
