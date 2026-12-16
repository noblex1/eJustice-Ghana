import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Scale,
  Search,
} from "lucide-react";
import { listApprovedResources } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/ui/demo-notice";
import { feeSchedules } from "@/lib/reference/fees";
import { eformsTotal } from "@/lib/reference/eforms";
import { courtCodesTotal, courtCodeRegions } from "@/lib/reference/court-codes";
import { directoryTotal } from "@/lib/directory/courts";

export const metadata = { title: "Legal resources" };

const CATEGORY_LABELS: Record<string, string> = {
  law: "Law & courts",
  form: "Forms",
  guide: "Guides",
};

const OFFICIAL_TOOLS = [
  {
    href: "/resources/fees",
    icon: Scale,
    title: "Court fees & allowances (C.I. 86)",
    body: "Statutory civil fees for every court level under C.I. 86 (in force 26 February 2015), with a writ-of-summons fee calculator and full searchable schedule.",
    meta: () =>
      `${feeSchedules().reduce(
        (n, s) => n + s.parts.reduce((m, p) => m + p.items.length, 0),
        0,
      )} fee items · 6 schedules`,
  },
  {
    href: "/resources/e-forms",
    icon: FileText,
    title: "Judicial Service e-forms",
    body: "Official court forms under the Domestic Violence (L.I. 2237) Regulations and High Court e-forms, with direct links to the Judicial Service PDF downloads.",
    meta: () => `${eformsTotal()} official PDF forms`,
  },
  {
    href: "/courts",
    icon: Building2,
    title: "National court directory",
    body: "Every court of the Judicial Service of Ghana across all 16 regions, with registry names, locations and official @jsg.gov.gh email addresses.",
    meta: () => `${directoryTotal()} registries · 16 regions`,
  },
  {
    href: "/courts/codes",
    icon: Landmark,
    title: "Regional court codes",
    body: "Numeric court codes published by the Judicial Service for courts in Central, Western, Western North, Brong Ahafo, Greater Accra and Ashanti, searchable by code or name.",
    meta: () =>
      `${courtCodesTotal()} court codes · ${courtCodeRegions().length} regions`,
  },
];

const EXTERNAL_SOURCES = [
  {
    href: "https://locator.ghanabar.org/lawyers",
    title: "Ghana Bar Association — Lawyer Locator",
    publisher: "Ghana Bar Association",
    body: "Free official tool for finding lawyers and chambers in good standing with the Ghana Bar Association. At capture the locator listed 10,671 lawyers, searchable by name, region, practice area and gender.",
    extra: {
      href: "https://locator.ghanabar.org/chambers",
      label: "Browse chambers",
    },
  },
  {
    href: "https://ghalii.org/judges/",
    title: "GhaLII — Judges",
    publisher: "Ghana Legal Information Institute",
    body: "756 judges indexed by judicial title, court and years of judgments, with profiles linked to decisions on GhaLII. Useful for checking a judge's reported judgments and citations.",
  },
  {
    href: "https://judicial.gov.gh/index.php/about-the-judiciary/judges-and-magistrates",
    title: "Judges and Magistrates",
    publisher: "Judicial Service of Ghana",
    body: "The Judicial Service's official listing of judges and magistrates of the courts of Ghana — the authoritative starting point for current judicial office-holders.",
  },
  {
    href: "https://ghalii.org/",
    title: "GhaLII — Ghana Legal Information Institute",
    publisher: "GhaLII / Laws.Africa",
    body: "Free public access to Ghanaian legislation, judgments and gazettes. eJustice Ghana's assistant Denning grounds its legal research in GhaLII content through the Laws.Africa knowledge base.",
  },
  {
    href: "https://judicial.gov.gh/",
    title: "Judicial Service of Ghana",
    publisher: "Judicial Service of Ghana",
    body: "Official website of the Judiciary of Ghana: practice directions, e-services, cause lists, news and announcements from the courts.",
  },
];

export default async function ResourcesPage() {
  const resources = listApprovedResources();
  const groups = ["law", "form", "guide"] as const;

  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Legal Resources
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Authoritative Ghanaian legal reference tools: official court fees,
            Judicial Service e-forms, court directory and court codes — plus
            trusted external sources for verifying lawyers, judges and the law.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">
        {/* Official reference tools */}
        <section aria-labelledby="official-tools" className="mb-14">
          <div className="mb-5 border-b border-line pb-3">
            <h2 id="official-tools" className="font-display text-2xl font-medium tracking-tight text-ink">
              Official Judicial Service references
            </h2>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
              Curated from publications of the Judicial Service of Ghana and
              built to be searchable. Each page states its source and capture
              date; verify with the court registry before relying on an entry.
            </p>
          </div>
          <ul className="grid gap-5 md:grid-cols-2">
            {OFFICIAL_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    className="group flex h-full flex-col rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-lg hover:shadow-ink/5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-11 place-items-center rounded-lg bg-gold/10 ring-1 ring-gold/25">
                        <Icon className="size-5 text-[#8a6d33]" aria-hidden />
                      </span>
                      <span className="rounded-full bg-bronze/10 px-2.5 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                        {tool.meta()}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-bronze">
                      {tool.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-muted">{tool.body}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink group-hover:text-gold">
                      Open reference
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* External verification sources */}
        <section aria-labelledby="external-sources" className="mb-14">
          <div className="mb-5 border-b border-line pb-3">
            <h2 id="external-sources" className="font-display text-2xl font-medium tracking-tight text-ink">
              Directories &amp; research sources
            </h2>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
              Official and public-interest sources for verifying professional
              standing and researching Ghanaian law. Links open external sites.
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-white shadow-sm">
            {EXTERNAL_SOURCES.map((item) => (
              <li key={item.href} className="px-6 py-5 first:pt-6 last:pb-6 md:px-7">
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-[10.5px] font-medium uppercase tracking-[0.1em] text-gold">
                        {item.publisher}
                      </span>
                      <ExternalLink className="size-3 text-muted" aria-hidden />
                    </div>
                    <span className="mt-1 block text-[17px] font-medium leading-snug text-ink transition-colors group-hover:text-gold">
                      {item.title}
                    </span>
                    <span className="mt-1.5 block text-[14px] leading-relaxed text-muted">
                      {item.body}
                    </span>
                  </div>
                  <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold" aria-hidden />
                </a>
                {item.extra && (
                  <a
                    href={item.extra.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                  >
                    {item.extra.label}
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Internal library shortcuts */}
        <section aria-labelledby="library-shortcuts" className="mb-14 rounded-xl border border-gold/20 bg-gradient-to-br from-paper via-white to-paper-shade p-6 shadow-sm md:p-7">
          <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
            On eJustice Ghana
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2.5 text-[14.5px] font-medium">
            {[
              { href: "/library/judgments", label: "Judgments", icon: BookOpen },
              { href: "/library/laws-of-ghana", label: "Laws of Ghana", icon: Scale },
              { href: "/library/practice-direction", label: "Practice Directions", icon: FileText },
              { href: "/library/case-reports", label: "Case Reports", icon: BookOpen },
              { href: "/hearings", label: "Public Hearings", icon: MapPin },
              { href: "/lawyers", label: "Find a Lawyer", icon: Search },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center gap-1.5 text-ink underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Approved resources (demo listing) */}
        <section aria-labelledby="approved-resources">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div>
              <h2 id="approved-resources" className="font-display text-2xl font-medium tracking-tight text-ink">
                Community &amp; approved resources
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">
                Plain-language guides, forms and court information reviewed by
                the eJustice Ghana team.
              </p>
            </div>
            <Badge tone="warning">Demo listing</Badge>
          </div>
          <DemoNotice className="mb-6" />
          <div className="flex flex-col gap-10">
            {groups.map((cat) => {
              const items = resources.filter((r) => r.category === cat);
              if (items.length === 0) return null;
              return (
                <section key={cat} aria-labelledby={`cat-${cat}`}>
                  <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                    <h3 id={`cat-${cat}`} className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                      {CATEGORY_LABELS[cat]}
                    </h3>
                  </div>
                  <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-white shadow-sm">
                    {items.map((r) => (
                      <li key={r.id} className="py-5 px-7 first:pt-6 last:pb-6 transition-colors hover:bg-paper/40">
                        <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex items-start justify-between gap-4">
                          <span>
                            <span className="block text-[17px] font-medium leading-snug text-ink transition-colors group-hover:text-gold">
                              {r.title}
                            </span>
                            <span className="mt-2 block text-[14.5px] leading-relaxed text-muted">{r.description}</span>
                          </span>
                          <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold" aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
