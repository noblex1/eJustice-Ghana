import Link from "next/link";
import Image from "next/image";
import {
  Landmark,
  FileText,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import {
  listApprovedResources,
} from "@/lib/queries";
import { getLawNewsFeed } from "@/lib/news";
import { fmtDate } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";
import { directoryTotal } from "@/lib/directory/courts";

export default async function HomePage() {
  const [newsFeed, resources] = await Promise.all([
    getLawNewsFeed(),
    listApprovedResources(),
  ]);
  const news = newsFeed.articles.slice(0, 3);
  const courtsCount = directoryTotal();

  return (
    <>
      {/* ────────────────────────────────────────────────
          Hero
          ──────────────────────────────────────────────── */}
      <section className="relative min-h-svh overflow-hidden">
        <HeroCarousel />

        <div className="relative z-10 flex min-h-svh items-end px-5 pb-24 md:px-8 md:pb-32">
          <div className="max-w-3xl">
            <h1 className="font-display text-5xl font-medium leading-[1.08] tracking-tight text-white md:text-6xl lg:text-7xl">
              Digital Justice.<br />
              Accessible.<br />
              <span className="text-gold-bright">Transparent.</span>
            </h1>
            <div className="mt-12 flex flex-wrap items-center gap-4">
              <Link
                href="/signin"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-md bg-bronze px-9 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-ink shadow-lg shadow-bronze/30 transition-all hover:bg-bronze-deep hover:shadow-xl hover:shadow-bronze/35"
              >
                File a Claim
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/courts"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-md border border-white/40 bg-white/[0.06] px-9 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-white/15"
              >
                Explore Courts
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Platform overview — three flagship cards
          ──────────────────────────────────────────────── */}
      <section className="bg-paper">
        <div className="mx-auto max-w-7xl px-5 pb-6 pt-24 md:px-12 md:pb-8 md:pt-32">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              End-to-End Digital Justice
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted/90">
              Comprehensive infrastructure connecting courts, legal
              professionals, and citizens across Ghana and internationally.
            </p>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-6 px-5 pb-24 md:grid-cols-2 md:px-12 md:pb-32 lg:grid-cols-3 lg:gap-8">
          {[
            {
              icon: Landmark,
              banner: "from-ink via-ink-raise to-ink-deep",
              label: "Public Infrastructure",
              title: "National Court Infrastructure",
              body: "Complete directory of judicial institutions, live session monitoring, and operational dashboards across all 16 regions.",
              href: "/courts",
              cta: "Explore Courts",
            },
            {
              icon: FileText,
              banner: "from-bronze via-bronze-deep to-ink",
              label: "Core Platform",
              title: "Digital Case Management",
              body: "Secure electronic filing, document management, hearing scheduling, and real-time case tracking from submission to judgment.",
              href: "/portal",
              cta: "File a Case",
              featured: true,
            },
            {
              icon: ShieldCheck,
              banner: "from-gold via-gold-bright to-gold",
              label: "Verified Directory",
              title: "Professional Directories",
              body: "Verified registries of lawyers, judges, law firms, arbitrators, and mediators in Ghana and Ghanaian professionals abroad.",
              href: "/signin",
              cta: "View Directory",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10"
            >
              {/* Banner */}
              <div
                className={`relative flex h-36 items-end overflow-hidden bg-gradient-to-br p-6 ${card.banner}`}
              >
                <card.icon
                  className="absolute -right-4 -top-5 size-28 text-white/10 transition-transform duration-500 group-hover:scale-110"
                  strokeWidth={0.75}
                  aria-hidden
                />
                <span className="font-label text-[10px] font-medium uppercase tracking-[0.18em] text-white/75">
                  {card.label}
                </span>
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col p-8">
                <h3 className="font-display text-2xl font-medium leading-tight text-ink">
                  {card.title}
                </h3>
                <p className="mt-3.5 flex-1 text-[15px] leading-relaxed text-muted/85">
                  {card.body}
                </p>
                <Link
                  href={card.href}
                  className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-bronze font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink shadow-sm transition-colors hover:bg-bronze-deep"
                >
                  {card.cta}
                  {card.featured ? (
                    <ArrowRight className="size-4" aria-hidden />
                  ) : (
                    <ArrowUpRight className="size-4" aria-hidden />
                  )}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Stats band — institutional proof points
          ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-bronze">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          aria-hidden
        >
          <Image
            src="/images/trust-library.jpg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover grayscale"
          />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-20">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {[
              {
                value: "16",
                label: "Regions Covered Nationwide",
              },
              {
                value: courtsCount.toLocaleString("en-GH"),
                label: "Courts in the Official Directory",
              },
              {
                value: "5",
                label: "Judicial Tiers, District to Supreme",
              },
              {
                value: "100%",
                label: "Actions Immutably Audited",
              },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-5xl font-medium tracking-tight text-white md:text-6xl">
                  {stat.value}
                </p>
                <p className="mx-auto mt-3 max-w-44 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Legal news — ink band with light cards
          ──────────────────────────────────────────────── */}
      <section className="bg-ink-deep">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-20">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-4xl font-medium leading-tight text-white md:text-5xl">
                Legal News Nationwide
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/60">
                Curated updates on Ghana&apos;s courts, jurisprudence, and the legal
                profession — refreshed continuously.
              </p>
            </div>
            <Link
              href="/news"
              className="group inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-gold-bright transition-colors hover:text-gold"
            >
              View All Legal News
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {news.map((n, i) => (
              <a
                key={`${n.url}-${i}`}
                href={n.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-raise/80 transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:bg-ink-raise"
              >
                {/* Article image (falls back to a quiet placeholder when the
                    source provides none) */}
                <div className="relative aspect-[16/9] overflow-hidden bg-ink">
                  {n.urlToImage ? (
                    <Image
                      src={n.urlToImage}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-ink/60">
                      <FileText
                        className="size-9 text-white/15"
                        strokeWidth={1}
                        aria-hidden
                      />
                    </div>
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-ink-deep/50 via-transparent to-transparent"
                    aria-hidden
                  />
                </div>

                <div className="flex flex-1 flex-col p-8">
                  <p className="font-label text-[10px] font-medium uppercase tracking-[0.16em] text-gold-bright/80">
                    {n.publishedAt ? fmtDate(n.publishedAt) : ""} · {n.source}
                  </p>
                  <h3 className="mt-4 flex-1 font-display text-xl font-medium leading-snug text-white">
                    {n.title}
                  </h3>
                  <span className="mt-6 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-white/60 transition-colors group-hover:text-gold-bright">
                    Read the Story
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Legal resource hub
          ──────────────────────────────────────────────── */}
      <section className="bg-paper-shade">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <h2 className="font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              Legal Resource Hub
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {resources.slice(0, 3).map((r) => (
              <a
                key={r.id}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="group flex flex-col rounded-xl border border-line bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex size-11 items-center justify-center rounded-lg bg-gold/10 ring-1 ring-gold/20">
                    <BookOpen className="size-5 text-gold" strokeWidth={1.5} aria-hidden />
                  </div>
                  <ArrowUpRight
                    className="size-5 text-muted/60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-bronze"
                    aria-hidden
                  />
                </div>
                <h3 className="mt-6 font-display text-lg font-medium leading-snug text-ink">
                  {r.title}
                </h3>
                <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-muted/85">
                  {r.description}
                </p>
              </a>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/resources"
              className="group inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:text-bronze"
            >
              Browse the Full Library
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Who we serve
          ──────────────────────────────────────────────── */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <h2 className="font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              Built for the Entire Legal Ecosystem
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted/90">
              Connecting the entire legal ecosystem—from individual
              practitioners to the highest courts.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {[
              {
                title: "Judiciary",
                items: [
                  "Judges & Magistrates",
                  "Chief Justice Oversight",
                  "Court Registrars",
                  "Judicial Service Staff",
                ],
              },
              {
                title: "Legal Practitioners",
                items: [
                  "Lawyers & Advocates",
                  "Law Firms",
                  "Legal Consultants",
                  "In-House Counsel",
                ],
              },
              {
                title: "Alternative Dispute Resolution",
                items: [
                  "Arbitrators",
                  "Mediators",
                  "Conciliators",
                  "ADR Institutions",
                ],
              },
              {
                title: "Citizens & Entities",
                items: [
                  "Individual Litigants",
                  "Corporate Entities",
                  "Government Agencies",
                  "International Clients",
                ],
              },
            ].map((group) => (
              <div
                key={group.title}
                className="relative overflow-hidden rounded-xl border border-line bg-paper/40 p-8 transition-colors duration-300 hover:border-gold/40"
              >
                <span
                  className="absolute inset-x-0 top-0 h-1 bg-bronze/60"
                  aria-hidden
                />
                <h3 className="font-display text-xl font-medium leading-snug text-ink">
                  {group.title}
                </h3>
                <ul className="mt-6 space-y-3">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] text-muted/85"
                    >
                      <span
                        className="mt-2 block size-1 shrink-0 rounded-full bg-gold"
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Closing CTA — burgundy statement band
          ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze-deep via-bronze to-bronze-deep">
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-gold/10 blur-3xl"
          aria-hidden
        />
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-16 text-center md:px-12 md:py-20">
          <h2 className="font-display text-4xl font-medium leading-tight text-white md:text-5xl lg:text-6xl">
            Begin Your First Case Today
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            Create a secure account in minutes — file submissions, follow every
            hearing, and collaborate with counsel from anywhere in the world.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signin"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-md bg-paper px-9 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-ink shadow-lg shadow-ink/30 transition-all hover:bg-white"
            >
              File a Claim
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-md border border-ink/20 bg-ink px-9 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white shadow-lg shadow-ink-deep/40 transition-colors hover:bg-ink-raise"
            >
              Talk to Us
            </Link>
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Legal notice
          ──────────────────────────────────────────────── */}
      <section className="border-t border-line bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-12 md:px-12 md:py-16">
          <div className="text-center">
            <h2 className="font-display text-2xl font-medium text-ink md:text-3xl">
              Important Legal Notice
            </h2>
            <div className="mx-auto mt-6 max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted/90">
              <p>
                Information provided on this platform is for general guidance
                purposes. For specific legal matters and professional advice,
                please consult a qualified legal practitioner registered with
                the appropriate regulatory authority.
              </p>
              <p>
                eJustice Ghana is committed to maintaining the highest
                standards of security, confidentiality, and judicial integrity
                in all platform operations.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
