import Link from "next/link";
import Image from "next/image";
import {
  Landmark,
  FileText,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  Scale,
  Award,
  Briefcase,
} from "lucide-react";
import { listPublishedScheduledHearings, listFeaturedLawyers } from "@/lib/queries/services";
import { getJudges } from "@/lib/queries/directories";
import { getLawNewsFeed } from "@/lib/news";
import { fmtDate } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";
import { feeSchedules } from "@/lib/reference/fees";
import { eformsTotal } from "@/lib/reference/eforms";
import { directoryTotal } from "@/lib/directory/courts";
import {
  causeListPeriodLabel,
  causeListSource,
  formatCauseListDate,
  todayInAccra,
  upcomingCauseListDays,
  upcomingCauseListSittings,
} from "@/lib/reference/cause-list";

export default async function HomePage() {
  const [newsFeed, upcomingHearings, featuredLawyers, allJudges] = await Promise.all([
    getLawNewsFeed(),
    listPublishedScheduledHearings(),
    listFeaturedLawyers(4),
    getJudges({}),
  ]);
  const news = newsFeed.articles.slice(0, 3);
  const hearings = upcomingHearings.slice(0, 3);
  const judges = allJudges.slice(0, 2);

  const today = todayInAccra();
  const causeList = causeListSource();
  const causeListSittings = upcomingCauseListSittings(today, 3);
  const causeListUpcomingDays = upcomingCauseListDays(today).length;

  const officialTools = [
    {
      href: "/resources/fees",
      icon: Scale,
      title: "Court fees & allowances (C.I. 86)",
      description:
        "Statutory civil fees for every court level, with a writ-of-summons fee calculator and the full searchable schedule.",
      meta: `${feeSchedules().reduce(
        (n, s) => n + s.parts.reduce((m, p) => m + p.items.length, 0),
        0,
      )} fee items · 6 schedules`,
    },
    {
      href: "/resources/e-forms",
      icon: FileText,
      title: "Judicial Service e-forms",
      description:
        "Official High Court and Domestic Violence (L.I. 2237) forms, with direct links to the Judicial Service PDF downloads.",
      meta: `${eformsTotal()} official PDF forms`,
    },
    {
      href: "/courts",
      icon: Landmark,
      title: "National court directory",
      description:
        "Every court registry across all 16 regions, with locations and official @jsg.gov.gh email addresses.",
      meta: `${directoryTotal()} registries · 16 regions`,
    },
  ];

  const featuredProfessionals = [
    ...judges.map(j => ({ ...j, type: 'judge' as const })),
    ...featuredLawyers.slice(0, 4).map(l => ({ ...l, type: 'lawyer' as const })),
  ];

  return (
    <>
      {/* ────────────────────────────────────────────────
          Hero
          ──────────────────────────────────────────────── */}
      <section className="relative min-h-svh overflow-hidden">
        <HeroCarousel />

        <div className="relative z-10 flex min-h-svh items-end px-4 pb-16 sm:px-6 md:px-8 md:pb-32">
          <div className="max-w-3xl">
            <h1 className="font-display text-[2.5rem] font-medium leading-[1.1] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Digital Justice.<br />
              Accessible.<br />
              <span className="text-gold-bright">Transparent.</span>
            </h1>
            <div className="mt-8 flex flex-col gap-3 sm:mt-12 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <Link
                href="/case-filing"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-bronze px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-lg shadow-bronze/30 transition-all hover:bg-bronze-deep hover:shadow-xl hover:shadow-bronze/35 sm:h-14 sm:px-9 sm:text-[13px]"
              >
                File a Case Online
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/courts"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/40 bg-white/[0.06] px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-white/15 sm:h-14 sm:px-9 sm:text-[13px]"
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
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 md:px-12 md:pb-8 md:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl md:text-5xl">
              End-to-End Digital Justice
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted/90 sm:mt-6 sm:text-lg">
              Comprehensive infrastructure connecting courts, legal
              professionals, and citizens across Ghana and internationally.
            </p>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-5 px-4 pb-10 sm:px-6 md:grid-cols-2 md:gap-6 md:px-12 md:pb-16 lg:grid-cols-3 lg:gap-8">
          {[
            {
              icon: Landmark,
              banner: "from-ink via-ink-raise to-ink-deep",
              bannerImage: "/images/who-we-serve/courthouse.jpg",
              label: "Public Infrastructure",
              title: "National Court Infrastructure",
              body: "Complete directory of judicial institutions, live session monitoring, and operational dashboards across all 16 regions.",
              href: "/courts",
              cta: "Explore Courts",
            },
            {
              icon: FileText,
              banner: "from-bronze via-bronze-deep to-ink",
              bannerImage: "/images/who-we-serve/case-management.jpg",
              label: "Core Platform",
              title: "Digital Case Management",
              body: "Secure electronic filing, document management, hearing scheduling, and real-time case tracking from submission to judgment.",
              href: "/case-filing",
              cta: "File a Case",
              featured: true,
            },
            {
              icon: ShieldCheck,
              banner: "from-gold via-gold-bright to-gold",
              bannerImage: "/images/who-we-serve/directory.jpg",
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
                className={`relative flex h-28 items-end overflow-hidden bg-gradient-to-br p-5 sm:h-36 sm:p-6 ${card.banner}`}
              >
                {card.bannerImage && (
                  <Image
                    src={card.bannerImage}
                    alt=""
                    fill
                    className="object-cover opacity-30 transition-opacity duration-500 group-hover:opacity-40"
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-br ${card.banner} mix-blend-multiply" />
                <card.icon
                  className="absolute -right-4 -top-5 z-10 size-24 text-white/10 transition-transform duration-500 group-hover:scale-110 sm:size-28"
                  strokeWidth={0.75}
                  aria-hidden
                />
                <span className="relative z-10 font-label text-[9px] font-medium uppercase tracking-[0.18em] text-white/75 sm:text-[10px]">
                  {card.label}
                </span>
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <h3 className="font-display text-xl font-medium leading-tight text-ink sm:text-2xl">
                  {card.title}
                </h3>
                <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted/85 sm:mt-3.5 sm:text-[15px]">
                  {card.body}
                </p>
                <Link
                  href={card.href}
                  className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-bronze font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink shadow-sm transition-colors hover:bg-bronze-deep sm:mt-7 sm:h-12 sm:text-[12px]"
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
          Upcoming Hearings — shows real court activity
          ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-12 md:py-14">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10 md:mb-14 md:gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-medium leading-tight text-white sm:text-4xl md:text-5xl">
                Upcoming Hearings
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/70 sm:mt-4 sm:text-base">
                Real hearing schedules from court registries across Ghana — transparency in action.
              </p>
            </div>
            <Link
              href="/hearings"
              className="group inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-gold-bright transition-colors hover:text-gold sm:text-[11px]"
            >
              View All Hearings
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>

          {causeListSittings.length > 0 ? (
            <>
              <p className="mb-5 text-[12.5px] leading-relaxed text-white/60">
                Official cause list · {causeList.court} · week of{" "}
                {causeListPeriodLabel(causeList)} ·{" "}
                {causeListUpcomingDays} sitting day
                {causeListUpcomingDays === 1 ? "" : "s"} remaining
              </p>
              <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                {causeListSittings.map((sitting) => (
                  <div
                    key={`${sitting.date}-${sitting.suitNo}-${sitting.no}`}
                    className="relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-raise/80 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:bg-ink-raise"
                  >
                    <div className="absolute inset-x-0 top-0 h-1 bg-gold" aria-hidden />

                    <div className="flex items-center gap-2 text-gold-bright">
                      <Clock className="size-4" strokeWidth={1.5} aria-hidden />
                      <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em]">
                        {sitting.weekday} · {formatCauseListDate(sitting.date)}
                        {sitting.time ? ` · ${sitting.time}` : ""}
                      </p>
                    </div>

                    <p className="mt-3 font-label text-[13px] font-medium text-white">
                      {sitting.suitNo}
                    </p>

                    <h3 className="mt-2 font-display text-base font-medium leading-snug text-white">
                      {sitting.plaintiff} v {sitting.defendant}
                    </h3>

                    <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                      <div className="flex items-start gap-2 text-[13px] text-white/70">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                        <span>{causeList.court}</span>
                      </div>
                      <div className="flex items-start gap-2 text-[13px] text-white/70">
                        <Scale className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                        <span>{sitting.stage}</span>
                      </div>
                      <div className="flex items-start gap-2 text-[13px] text-white/70">
                        <Award className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                        <span>Before {sitting.judge}</span>
                      </div>
                    </div>

                    <Link
                      href="/hearings"
                      className="mt-4 inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-white/70 transition-colors hover:text-gold-bright"
                    >
                      More Details
                      <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" aria-hidden />
                    </Link>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-[12px] leading-relaxed text-white/45">
                Reproduced from the court&rsquo;s published cause list ({causeList.document}).
                Always check the latest list with the registry before travelling.
              </p>
            </>
          ) : hearings.length > 0 ? (
            <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {hearings.map((hearing) => (
                <div
                  key={hearing.id}
                  className="relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-raise/80 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:bg-ink-raise"
                >
                  {/* Gold accent bar */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gold" aria-hidden />
                  
                  {/* Date & Time */}
                  <div className="flex items-center gap-2 text-gold-bright">
                    <Clock className="size-4" strokeWidth={1.5} aria-hidden />
                    <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em]">
                      {new Date(hearing.scheduledAt).toLocaleDateString('en-GB', { 
                        day: 'numeric', 
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  {/* Case Reference */}
                  {hearing.caseRef && (
                    <p className="mt-3 font-label text-[13px] font-medium text-white">
                      {hearing.caseRef}
                    </p>
                  )}

                  {/* Case Title */}
                  <h3 className="mt-2 font-display text-base font-medium leading-snug text-white">
                    {hearing.caseTitle || 'Hearing Scheduled'}
                  </h3>

                  {/* Court & Type */}
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                    <div className="flex items-start gap-2 text-[13px] text-white/70">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                      <span>{hearing.courtName}</span>
                    </div>
                    <div className="flex items-start gap-2 text-[13px] text-white/70">
                      <Scale className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                      <span className="capitalize">{hearing.hearingType || 'Hearing'}</span>
                    </div>
                  </div>

                  {/* View Link */}
                  <Link
                    href="/hearings"
                    className="mt-4 inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-white/70 transition-colors hover:text-gold-bright"
                  >
                    More Details
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-ink-raise/60 px-8 py-12 text-center">
              <CalendarDays className="mx-auto size-12 text-white/20" strokeWidth={1} aria-hidden />
              <p className="mt-4 text-sm text-white/60">
                No upcoming hearings published at this time.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Featured Legal Professionals — verified lawyers & judges
          ──────────────────────────────────────────────── */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-12 md:py-14">
          <div className="mb-8 text-center sm:mb-10 md:mb-14">
            <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl md:text-5xl">
              Featured Legal Professionals
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted/90 sm:text-lg">
              Experienced judges and lawyers verified by Ghana&apos;s legal regulatory authorities.
            </p>
          </div>

          {featuredProfessionals.length > 0 ? (
            <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredProfessionals.map((professional) => (
                <div
                  key={professional.id}
                  className="group flex flex-col items-center rounded-xl border border-line bg-gradient-to-b from-bronze-deep/5 to-paper p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
                >
                  {/* Photo */}
                  <div className="relative size-20 overflow-hidden rounded-full ring-2 ring-gold/30 ring-offset-2">
                    {(professional.photoUrl || professional.photo_url) ? (
                      <Image
                        src={professional.photoUrl || professional.photo_url}
                        alt={'fullName' in professional ? professional.fullName : professional.full_name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-bronze/10">
                        <Award className="size-8 text-bronze/40" strokeWidth={1.5} aria-hidden />
                      </div>
                    )}
                  </div>

                  {/* Verified Badge */}
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-bronze/10 px-3 py-1 ring-1 ring-bronze/20">
                    <Award className="size-3 text-bronze" strokeWidth={2} aria-hidden />
                    <span className="font-label text-[9px] font-medium uppercase tracking-[0.12em] text-bronze">
                      Verified
                    </span>
                  </div>

                  {/* Name */}
                  <h3 className="mt-4 font-display text-base font-medium leading-snug text-ink sm:text-lg">
                    {'fullName' in professional ? professional.fullName : professional.full_name}
                  </h3>

                  {/* Role & Details */}
                  <div className="mt-2 space-y-1">
                    {'type' in professional && professional.type === 'judge' ? (
                      <>
                        <p className="text-[13px] font-medium text-bronze">
                          {('court_type' in professional && professional.court_type) || 'Judge'}
                        </p>
                        <p className="text-[12px] text-muted">
                          {'region' in professional && professional.region}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13px] font-medium text-bronze">
                          Legal Practitioner
                        </p>
                        <p className="text-[12px] text-muted">
                          {'practice' in professional && professional.practice}
                        </p>
                        {'areas' in professional && professional.areas && professional.areas.length > 0 && (
                          <p className="text-[11px] text-muted">
                            {professional.areas[0]}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* View Profile Link */}
                  <Link
                    href={'type' in professional && professional.type === 'judge' ? '/judges' : '/lawyers'}
                    className="mt-5 inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:text-bronze"
                  >
                    View Profile
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-paper px-8 py-12 text-center">
              <Briefcase className="mx-auto size-12 text-muted/30" strokeWidth={1} aria-hidden />
              <p className="mt-4 text-sm text-muted">
                No featured professionals at this time.
              </p>
            </div>
          )}

          {/* Links to directories */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/lawyers"
              className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:text-bronze sm:text-[11px]"
            >
              Browse All Lawyers
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
            <span className="text-muted">•</span>
            <Link
              href="/judges"
              className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:text-bronze sm:text-[11px]"
            >
              Browse All Judges
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Legal news — ink band with light cards
          ──────────────────────────────────────────────── */}
      <section className="bg-ink-deep">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-12 md:py-14">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10 md:mb-14 md:gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-medium leading-tight text-white sm:text-4xl md:text-5xl">
                Legal News Nationwide
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/60 sm:mt-4 sm:text-base">
                Curated updates on Ghana&apos;s courts, jurisprudence, and the legal
                profession — refreshed continuously.
              </p>
            </div>
            <Link
              href="/news"
              className="group inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-gold-bright transition-colors hover:text-gold sm:text-[11px]"
            >
              View All Legal News
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>

          {news.length > 0 ? (
            <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                      alt={n.title}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      /* Same as /news: article images come from arbitrary
                       * outlets — bypass the optimiser for reliability. */
                      unoptimized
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

                <div className="flex flex-1 flex-col p-6 sm:p-8">
                  <p className="font-label text-[9px] font-medium uppercase tracking-[0.16em] text-gold-bright/80 sm:text-[10px]">
                    {n.publishedAt ? fmtDate(n.publishedAt) : ""} · {n.source}
                  </p>
                  <h3 className="mt-3 flex-1 font-display text-lg font-medium leading-snug text-white sm:mt-4 sm:text-xl">
                    {n.title}
                  </h3>
                  <span className="mt-5 inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-white/60 transition-colors group-hover:text-gold-bright sm:mt-6 sm:text-[11px]">
                    Read the Story
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                  </span>
                </div>
              </a>
            ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-ink-raise/60 px-8 py-10 text-center">
              <p className="text-sm text-white/70">
                The live law-news feed is being refreshed. Follow the latest
                coverage on the news page or visit the Judicial Service of
                Ghana&rsquo;s official announcements.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/news"
                  className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-gold-bright transition-colors hover:text-gold sm:text-[11px]"
                >
                  Open Legal News
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <a
                  href="https://judicial.gov.gh/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-white/60 transition-colors hover:text-gold-bright sm:text-[11px]"
                >
                  Judicial Service of Ghana
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ────────────────────────────────────────────────
          Legal resource hub
          ──────────────────────────────────────────────── */}
      <section className="bg-paper-shade">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-12 md:py-14">
          <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-10 md:mb-14">
            <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl md:text-5xl">
              Legal Resource Hub
            </h2>
          </div>

          <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
            {officialTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5 sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <div className="inline-flex size-10 items-center justify-center rounded-lg bg-gold/10 ring-1 ring-gold/20 sm:size-11">
                      <Icon className="size-4.5 text-gold sm:size-5" strokeWidth={1.5} aria-hidden />
                    </div>
                    <span className="rounded-full bg-bronze/10 px-2.5 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                      {tool.meta}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-base font-medium leading-snug text-ink transition-colors group-hover:text-bronze sm:mt-6 sm:text-lg">
                    {tool.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-[13.5px] leading-relaxed text-muted/85 sm:mt-3 sm:text-[14.5px]">
                    {tool.description}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="mt-8 text-center sm:mt-10">
            <Link
              href="/resources"
              className="group inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:text-bronze sm:text-[11px]"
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
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-12 md:py-14">
          <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-10 md:mb-14">
            <h2 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl md:text-5xl">
              Built for the Entire Legal Ecosystem
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted/90 sm:mt-6 sm:text-lg">
              Connecting the entire legal ecosystem—from individual
              practitioners to the highest courts.
            </p>
          </div>

          <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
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
                className="relative overflow-hidden rounded-xl border border-line bg-paper/40 p-6 transition-colors duration-300 hover:border-gold/40 sm:p-8"
              >
                <span
                  className="absolute inset-x-0 top-0 h-1 bg-bronze/60"
                  aria-hidden
                />
                <h3 className="font-display text-lg font-medium leading-snug text-ink sm:text-xl">
                  {group.title}
                </h3>
                <ul className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[14px] text-muted/85 sm:gap-3 sm:text-[15px]"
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
        <div className="relative z-10 mx-auto max-w-4xl px-4 py-8 text-center sm:px-6 md:px-12 md:py-14">
          <h2 className="font-display text-3xl font-medium leading-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
            Begin Your First Case Today
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/75 sm:mt-6 sm:text-lg">
            Create a secure account in minutes — file submissions, follow every
            hearing, and collaborate with counsel from anywhere in the world.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
            <Link
              href="/case-filing"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-paper px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-lg shadow-ink/30 transition-all hover:bg-white sm:h-14 sm:px-9 sm:text-[13px]"
            >
              File a Case Online
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-ink/20 bg-ink px-7 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white shadow-lg shadow-ink-deep/40 transition-colors hover:bg-ink-raise sm:h-14 sm:px-9 sm:text-[13px]"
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
