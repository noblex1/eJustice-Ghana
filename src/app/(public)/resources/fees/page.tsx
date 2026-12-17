import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowUpRight, Search } from "lucide-react";
import {
  feeSchedules,
  feesMeta,
  feesSource,
  formatCedis,
  getFeeSchedule,
} from "@/lib/reference/fees";
import { WritFeeCalculator } from "@/components/reference/writ-fee-calculator";
import { EmptyState } from "@/components/ui/empty";

export const metadata = {
  title: "Court fees & allowances (C.I. 86)",
  description:
    "Statutory court fees under C.I. 86 for Ghana's District, Circuit, High, Commercial, Court of Appeal and Supreme Court, with a writ-of-summons fee calculator.",
};

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; schedule?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const scheduleId = params.schedule && getFeeSchedule(params.schedule) ? params.schedule : "";
  const needle = q.toLowerCase();

  const schedules = feeSchedules()
    .filter((s) => !scheduleId || s.id === scheduleId)
    .map((s) => ({
      ...s,
      parts: s.parts
        .map((p) => ({
          ...p,
          items: !needle
            ? p.items
            : p.items.filter((item) =>
                [item.no, item.description, item.feeText, item.note, s.title, p.title]
                  .filter(Boolean)
                  .some((v) => String(v).toLowerCase().includes(needle)),
              ),
        }))
        .filter((p) => p.items.length > 0),
    }))
    .filter((s) => s.parts.length > 0);

  const shown = schedules.reduce(
    (n, s) => n + s.parts.reduce((m, p) => m + p.items.length, 0),
    0,
  );
  const source = feesSource();
  const meta = feesMeta();

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Court Fees &amp; Allowances
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Statutory civil court fees under C.I. 86, in force since 26 February
            2015 — District, Circuit &amp; High Court, Commercial Division, Court
            of Appeal, Supreme Court and witness allowances.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">
        <Link
          href="/resources"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold print:hidden"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All legal resources
        </Link>

        {/* Provenance + verification */}
        <aside className="mb-8 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            Official instrument
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-text">
            <strong className="font-medium text-ink">{source.title}</strong>{" "}
            ({source.instrument}), made on 4 December 2014 and in force from 26
            February 2015. It substitutes a new Schedule for the Schedule to{" "}
            {source.replaces}. Published by the {source.publisher}.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Transcribed from the published C.I. 86 schedule and captured{" "}
            {source.captured}. Entries marked with a warning repeat wording or
            numbering exactly as printed in the source where it appears
            inconsistent.
          </p>
          <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-[13px] leading-relaxed text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <span>{meta.disclaimer}</span>
          </p>
        </aside>

        {/* Calculator */}
        <div className="mb-12 print:hidden">
          <WritFeeCalculator />
        </div>

        {/* Filter form */}
        <form
          className="mb-8 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-6 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end print:hidden"
          role="search"
        >
          <div>
            <label htmlFor="q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Search fees
            </label>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="q"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="e.g. writ of summons, probate, affidavit"
                className="h-12 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>
          </div>
          <div>
            <label htmlFor="schedule" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Schedule
            </label>
            <select
              id="schedule"
              name="schedule"
              defaultValue={scheduleId}
              className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            >
              <option value="">All schedules</option>
              {feeSchedules().map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
          >
            Filter fees
          </button>
        </form>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <p className="text-sm text-muted">
            Showing {shown} {shown === 1 ? "fee item" : "fee items"}
            {(q || scheduleId) && " matching your filters"}
          </p>
          {(q || scheduleId) && (
            <Link
              href="/resources/fees"
              className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              Clear filters
            </Link>
          )}
        </div>

        {schedules.length === 0 ? (
          <EmptyState
            title="No fees found"
            description="Try a different search term or schedule."
          />
        ) : (
          <div className="flex flex-col gap-14">
            {schedules.map((schedule) => (
              <section key={schedule.id} id={schedule.id} className="scroll-mt-24">
                <div className="mb-5 border-b border-line pb-3">
                  <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
                    {schedule.schedule} · {schedule.rule}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-ink">
                    {schedule.title}
                  </h2>
                </div>

                <div className="flex flex-col gap-8">
                  {schedule.parts.map((part) => (
                    <div key={part.title}>
                      {schedule.parts.length > 1 && (
                        <h3 className="mb-3 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink">
                          {part.title}
                        </h3>
                      )}
                      <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-sm">
                        <table className="w-full border-collapse text-left text-[14px]">
                          <thead>
                            <tr className="border-b border-line bg-paper font-label text-[10px] uppercase tracking-[0.1em] text-muted">
                              <th className="w-20 px-4 py-3">No.</th>
                              <th className="px-4 py-3">Fee item</th>
                              <th className="whitespace-nowrap px-4 py-3 text-right">Fee (GH¢)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {part.items.map((item, idx) => (
                              <tr
                                key={`${item.no}-${idx}`}
                                className="border-b border-line/70 align-top last:border-b-0"
                              >
                                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12.5px] text-gold">
                                  {item.no}
                                </td>
                                <td className="px-4 py-3.5 leading-relaxed text-ink">
                                  {item.description}
                                  {item.note && (
                                    <span className="mt-2 flex items-start gap-2 rounded-md bg-warning/5 px-3 py-2 text-[12.5px] leading-relaxed text-muted">
                                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                                      <span>{item.note}</span>
                                    </span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-ink">
                                  {item.fee !== undefined ? (
                                    formatCedis(item.fee)
                                  ) : (
                                    <span className="font-normal italic text-muted">
                                      {item.feeText}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Related links */}
        <section className="mt-14 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-2 md:p-7 print:hidden">
          <div>
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
              Filing through eJustice Ghana
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Every online filing shows the statutory court fee plus the eJustice
              Ghana service charge before you pay.
            </p>
            <Link
              href="/case-filing"
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              See filing fees and case types
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div>
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
              Forms &amp; practice
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Download the official Judicial Service e-forms that accompany
              these fees, or look up a court&rsquo;s code and registry contact.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              <Link href="/resources/e-forms" className="text-ink underline decoration-gold underline-offset-4 hover:text-gold">
                Judicial Service e-forms
              </Link>
              <Link href="/courts/codes" className="text-ink underline decoration-gold underline-offset-4 hover:text-gold">
                Regional court codes
              </Link>
              <Link href="/courts" className="text-ink underline decoration-gold underline-offset-4 hover:text-gold">
                Court directory
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
