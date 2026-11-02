import Link from "next/link";
import Image from "next/image";
import { Landmark, FileText, ShieldCheck, ArrowRight, ArrowUpRight, Scale, Clock } from "lucide-react";
import {
  listApprovedResources,
} from "@/lib/queries";
import { getLawNewsFeed } from "@/lib/news";
import { fmtDate } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";

export default async function HomePage() {
  const [newsFeed, resources] = await Promise.all([
    getLawNewsFeed(),
    listApprovedResources(),
  ]);
  const news = newsFeed.articles.slice(0, 3);

  return (
    <>
      {/* Hero Section with Carousel */}
      <section className="relative min-h-screen overflow-hidden">
        {/* Background Carousel */}
        <HeroCarousel />

        {/* Content */}
        <div className="relative z-10 flex min-h-screen items-end px-5 pb-20 md:px-8 md:pb-32">
          <div className="max-w-3xl">
            <h1 className="font-display text-5xl font-medium leading-[1.1] tracking-tight text-white drop-shadow-2xl md:text-6xl lg:text-7xl">
              Digital Justice.<br />
              Accessible.<br />
              <span className="text-gold-bright drop-shadow-xl">Transparent.</span>
            </h1>
            <div className="mt-12 flex flex-wrap items-center gap-4">
              <Link
                href="/signin"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-gold px-8 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white shadow-lg shadow-gold/20 transition-all hover:scale-105 hover:shadow-xl hover:shadow-gold/30"
              >
                File a Claim
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/courts"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-lg border-2 border-white/90 bg-white/10 px-8 font-label text-[13px] font-medium uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                Explore Courts
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Overview */}
      <section className="border-t border-line/50 bg-gradient-to-b from-white via-paper/30 to-white">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
              A Connected Justice System
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl lg:text-6xl">
              End-to-End Digital Justice
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted/90 md:text-xl">
              Comprehensive infrastructure connecting courts, legal professionals, and citizens across Ghana and internationally.
            </p>
          </div>

          <div className="mt-20 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {[
              {
                icon: Landmark,
                title: "National Court Infrastructure",
                body: "Complete directory of judicial institutions, live session monitoring, and operational dashboards across all 16 regions.",
                href: "/courts",
                cta: "Explore Courts",
              },
              {
                icon: FileText,
                title: "Digital Case Management",
                body: "Secure electronic filing, document management, hearing scheduling, and real-time case tracking from submission to judgment.",
                href: "/portal",
                cta: "File a Case",
              },
              {
                icon: ShieldCheck,
                title: "Professional Directories",
                body: "Verified registries of lawyers, judges, law firms, arbitrators, and mediators in Ghana and Ghanaian professionals abroad.",
                href: "/signin",
                cta: "View Directory",
              },
            ].map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-line/50 bg-white p-10 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/30 hover:shadow-2xl hover:shadow-gold/5"
              >
                <div className="absolute right-8 top-8 opacity-5 transition-opacity duration-300 group-hover:opacity-10">
                  <card.icon className="size-32 text-ink" strokeWidth={0.5} aria-hidden />
                </div>
                <div className="relative z-10">
                  <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gold/10 to-gold/5 ring-1 ring-gold/20">
                    <card.icon className="size-8 text-gold" strokeWidth={1.5} aria-hidden />
                  </div>
                  <h3 className="mt-8 font-display text-2xl font-medium leading-tight text-ink">{card.title}</h3>
                  <p className="mt-4 flex-1 text-[15px] leading-relaxed text-muted/80">{card.body}</p>
                  <span className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition-colors group-hover:text-gold">
                    {card.cta}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section className="border-t border-line/50 bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto mb-20 max-w-3xl text-center">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
              Complete Platform
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              Comprehensive Legal Infrastructure
            </h2>
          </div>

          <div className="grid gap-px overflow-hidden rounded-3xl border border-line/50 bg-line/50 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "National Directories",
                features: [
                  "All lawyers registered in Ghana",
                  "Judges and court assignments",
                  "Law firms domestic and abroad",
                  "Verified professional credentials",
                ],
              },
              {
                title: "Cross-Region Collaboration",
                features: [
                  "Lawyer-to-lawyer referrals",
                  "Secure document sharing",
                  "Regional case assignments",
                  "Client consent workflows",
                ],
              },
              {
                title: "International Discovery",
                features: [
                  "Ghanaian lawyers abroad",
                  "Practice area search",
                  "Jurisdiction expertise",
                  "Client service profiles",
                ],
              },
              {
                title: "eJustice Draft",
                features: [
                  "Legal document workspace",
                  "Statement templates",
                  "Judgment drafting tools",
                  "Version history",
                ],
              },
              {
                title: "Live Court Sessions",
                features: [
                  "National operational dashboard",
                  "Real-time session tracking",
                  "Delay and status monitoring",
                  "Chief Justice oversight view",
                ],
              },
              {
                title: "Professional Services",
                features: [
                  "Arbitrator directory",
                  "Mediator profiles",
                  "Service advertising",
                  "International client access",
                ],
              },
            ].map((block) => (
              <div
                key={block.title}
                className="bg-white p-10 transition-colors hover:bg-paper/50"
              >
                <h3 className="font-display text-xl font-medium text-ink">
                  {block.title}
                </h3>
                <ul className="mt-6 space-y-3">
                  {block.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-3 text-[15px] leading-relaxed text-muted/80"
                    >
                      <span className="mt-1.5 block size-1.5 shrink-0 rounded-full bg-gold" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Security */}
      <section className="relative overflow-hidden border-y border-line/50">
        <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink/95 to-ink/90" />
        <div className="absolute inset-0 opacity-5">
          <Image
            src="/images/trust-library.jpg"
            alt="Legal archives background"
            fill
            sizes="100vw"
            className="object-cover"
          />
        </div>
        
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">
            <div>
              <p className="font-label text-[11px] font-medium uppercase tracking-[0.2em] text-gold-bright">
                Built for Professionals
              </p>
              <h2 className="mt-6 font-display text-4xl font-medium leading-[1.15] text-white md:text-5xl lg:text-6xl">
                Enterprise-Grade Security & Compliance
              </h2>
              <p className="mt-8 text-lg leading-relaxed text-white/75 md:text-xl">
                Complete audit trails, role-based access control, and end-to-end encryption ensure that every judicial transaction meets the highest standards of integrity and confidentiality.
              </p>
              <div className="mt-12 space-y-6">
                {[
                  { 
                    icon: Scale, 
                    title: "Judicial Independence", 
                    text: "Impartial systems designed to uphold the rule of law and protect judicial process integrity" 
                  },
                  { 
                    icon: ShieldCheck, 
                    title: "Data Protection", 
                    text: "Military-grade encryption, secure storage, and comprehensive access controls" 
                  },
                  { 
                    icon: Clock, 
                    title: "Complete Auditability", 
                    text: "Every action logged with immutable timestamps for full transparency and accountability" 
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-5">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                      <item.icon className="size-6 text-gold-bright" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="font-medium text-white">{item.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-white/60">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="aspect-[3/4] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/10">
                <Image
                  src="/images/trust-documents.jpg"
                  alt="Secure legal documentation system"
                  fill
                  sizes="(min-width: 1024px) 45vw, 0px"
                  className="object-cover"
                />
              </div>
              <div className="absolute -right-8 -top-8 -z-10 size-64 rounded-full bg-gold/10 blur-3xl" />
              <div className="absolute -bottom-12 -left-8 -z-10 size-80 rounded-full bg-gold/5 blur-3xl" />
            </div>
          </div>
        </div>
      </section>

      {/* For Professionals */}
      <section className="border-t border-line/50 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto mb-20 max-w-3xl text-center">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
              Who We Serve
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              Built for Legal Professionals
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted/90">
              Connecting the entire legal ecosystem—from individual practitioners to the highest courts.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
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
                className="rounded-2xl border border-line/50 bg-paper/30 p-8"
              >
                <h3 className="font-display text-xl font-medium text-ink">
                  {group.title}
                </h3>
                <ul className="mt-6 space-y-3">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] text-muted/80"
                    >
                      <span className="mt-2 block size-1 shrink-0 rounded-full bg-gold" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Updates Section */}
      <section className="border-y border-line/50 bg-gradient-to-b from-paper/50 to-white">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto mb-20 max-w-3xl text-center">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
              Stay Informed
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl lg:text-6xl">
              Latest Updates & Resources
            </h2>
          </div>

          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Legal news (live feed, law-filtered) */}
            <div>
              <div className="mb-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                    <FileText className="size-6 text-gold" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-2xl font-medium text-ink md:text-3xl">
                    Legal News
                  </h3>
                </div>
              </div>
              <div className="space-y-5">
                {news.map((n, i) => (
                  <a
                    key={`${n.url}-${i}`}
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block overflow-hidden rounded-2xl border border-line/50 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/30 hover:shadow-xl hover:shadow-gold/5"
                  >
                    <p className="font-label text-[10px] font-medium uppercase tracking-[0.14em] text-gold">
                      {n.publishedAt ? fmtDate(n.publishedAt) : ""} · {n.source}
                    </p>
                    <p className="mt-3 flex items-start justify-between gap-4 font-display text-xl font-medium leading-snug text-ink">
                      {n.title}
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-gold" aria-hidden />
                    </p>
                  </a>
                ))}
              </div>
              <Link
                href="/news"
                className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:text-gold"
              >
                View All Legal News
                <ArrowRight className="size-4" />
              </Link>
            </div>

            {/* Resources */}
            <div>
              <div className="mb-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                    <ShieldCheck className="size-6 text-gold" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-2xl font-medium text-ink md:text-3xl">
                    Legal Resources
                  </h3>
                </div>
              </div>
              <div className="space-y-5">
                {resources.slice(0, 3).map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="group block overflow-hidden rounded-2xl border border-line/50 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/30 hover:shadow-xl hover:shadow-gold/5"
                  >
                    <div className="flex items-start justify-between gap-5">
                      <div className="flex-1">
                        <p className="font-display text-xl font-medium leading-snug text-ink">{r.title}</p>
                        <p className="mt-3 text-[15px] leading-relaxed text-muted/80">{r.description}</p>
                      </div>
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-gold" aria-hidden />
                    </div>
                  </a>
                ))}
              </div>
              <Link 
                href="/resources"
                className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:text-gold"
              >
                View All Resources
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Legal Notice */}
      <section className="border-t border-line/50 bg-gradient-to-b from-white to-paper">
        <div className="mx-auto max-w-4xl px-5 py-20 md:px-12 md:py-28">
          <div className="text-center">
            <h2 className="font-display text-2xl font-medium text-ink md:text-3xl">
              Important Legal Notice
            </h2>
            <div className="mx-auto mt-8 max-w-2xl space-y-4 text-[15px] leading-relaxed text-muted/90">
              <p>
                Information provided on this platform is for general guidance purposes. For specific legal matters and professional advice, please consult a qualified legal practitioner registered with the appropriate regulatory authority.
              </p>
              <p>
                eJustice Ghana is committed to maintaining the highest standards of security, confidentiality, and judicial integrity in all platform operations.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

