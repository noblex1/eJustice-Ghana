import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, FileText, Search } from "lucide-react";
import {
  eformCategories,
  eformsSource,
  eformsTotal,
  listEforms,
} from "@/lib/reference/eforms";
import { EmptyState } from "@/components/ui/empty";

export const metadata = {
  title: "Judicial Service e-forms",
  description:
    "Official Judicial Service of Ghana court forms: Domestic Violence (L.I. 2237) forms and High Court e-forms, linking directly to the official PDF downloads.",
};

export default async function EFormsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const category = eformCategories().some((c) => c.id === params.category)
    ? params.category!
    : "";

  const forms = listEforms({ q, category: category || undefined });
  const source = eformsSource();
  const total = eformsTotal();

  const byCategory = eformCategories()
    .map((cat) => ({
      ...cat,
      forms: forms.filter((f) => f.category === cat.id),
      allCount: listEforms({ category: cat.id }).length,
    }))
    .filter((cat) => cat.forms.length > 0);

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Judicial Service E-Forms
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Official court forms published by the Judicial Service of Ghana —
            Domestic Violence (L.I. 2237) forms and High Court e-forms, with
            direct links to the official PDF downloads.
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

        {/* Provenance */}
        <aside className="mb-8 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            Official source
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-text">
            All {total} forms are taken from the Judicial Service of Ghana&rsquo;s
            official{" "}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              E-Forms page
            </a>
            , captured {source.captured}. Each download button opens the
            original PDF hosted on judicial.gov.gh. The official page remains
            the authoritative list if a form is updated or added.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Forms are provided in the format published by the Judicial Service.
            Complete them in accordance with the applicable rules and practice
            directions; registries may require additional copies or fees.
          </p>
        </aside>

        {/* Search + category pills */}
        <form
          className="mb-5 grid gap-4 rounded-xl border border-line bg-gradient-to-br from-white via-paper to-white p-6 shadow-sm md:grid-cols-[1fr_auto] md:items-end"
          role="search"
        >
          {category && <input type="hidden" name="category" value={category} />}
          <div>
            <label htmlFor="q" className="font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
              Search forms
            </label>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="q"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="e.g. adoption, subpoena, garnishee, protection order"
                className="h-12 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-bronze px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
          >
            Search forms
          </button>
        </form>

        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link
            href={q ? `/resources/e-forms?q=${encodeURIComponent(q)}` : "/resources/e-forms"}
            className={`inline-flex items-center rounded-full border px-4 py-1.5 font-label text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
              !category
                ? "border-bronze bg-bronze/15 text-ink"
                : "border-line bg-white text-muted hover:border-bronze/50 hover:text-ink"
            }`}
          >
            All forms ({total})
          </Link>
          {eformCategories().map((cat) => {
            const count = listEforms({ category: cat.id }).length;
            const href = `/resources/e-forms?category=${cat.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
            return (
              <Link
                key={cat.id}
                href={href}
                className={`inline-flex items-center rounded-full border px-4 py-1.5 font-label text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
                  category === cat.id
                    ? "border-bronze bg-bronze/15 text-ink"
                    : "border-line bg-white text-muted hover:border-bronze/50 hover:text-ink"
                }`}
              >
                {cat.label} ({count})
              </Link>
            );
          })}
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            Showing {forms.length} {forms.length === 1 ? "form" : "forms"}
            {(q || category) && " matching your filters"}
          </p>
          {(q || category) && (
            <Link
              href="/resources/e-forms"
              className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              Clear filters
            </Link>
          )}
        </div>

        {byCategory.length === 0 ? (
          <EmptyState
            title="No forms found"
            description="Try a different search term or choose another category."
          />
        ) : (
          <div className="flex flex-col gap-12">
            {byCategory.map((cat) => (
              <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
                <div className="mb-4 border-b border-line pb-3">
                  <h2 id={`cat-${cat.id}`} className="font-display text-2xl font-medium tracking-tight text-ink">
                    {cat.label}
                  </h2>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">
                    {cat.description}
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {cat.forms.map((form) => (
                    <li
                      key={`${form.category}-${form.title}`}
                      className="flex min-w-0 flex-col rounded-xl border border-line bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="inline-flex max-w-full items-center rounded-full bg-bronze/10 px-2.5 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                          {form.topic}
                        </span>
                        <span className="min-w-0 text-[11.5px] text-muted">{form.court}</span>
                      </div>
                      <h3 className="mt-3 break-words font-display text-[17px] font-medium leading-snug text-ink">
                        {form.title}
                      </h3>
                      <p className="mt-2 flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                        <FileText className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                        <span className="break-all font-mono text-[11.5px]">{form.filename}</span>
                      </p>
                      <div className="mt-auto pt-5">
                        <a
                          href={form.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center gap-2 rounded-lg bg-bronze px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
                        >
                          <Download className="size-4" aria-hidden />
                          Download PDF
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <p className="mt-12 flex items-center gap-2 text-[13px] text-muted">
          <ExternalLink className="size-3.5" aria-hidden />
          Looking for a form not listed? Check the{" "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            official Judicial Service E-Forms page
          </a>
          .
        </p>
      </div>
    </>
  );
}
