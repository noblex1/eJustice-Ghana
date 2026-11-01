import Link from "next/link";
import Image from "next/image";
import { Landmark, FileText, ShieldCheck, ArrowRight, ArrowUpRight, Scale, Clock } from "lucide-react";
import {
  listPublishedAnnouncements,
  listApprovedResources,
} from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { HeroCarousel } from "@/components/hero-carousel";

export default async function HomePage() {
  const [announcements, resources] = await Promise.all([
    listPublishedAnnouncements(),
    listApprovedResources(),
  ]);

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
                className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-gold px-8 font-label text-[13px] font-semibold uppercase tracking-[0.08em] text-white shadow-lg shadow-gold/20 transition-all hover:scale-105 hover:shadow-xl hover:shadow-gold/30"
              >
                File a Claim
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/courts"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-lg border-2 border-white/90 bg-white/10 px-8 font-label text-[13px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                Explore Courts
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Services Section */}
      <section className="border-t border-line/50 bg-gradient-to-b from-white via-paper/30 to-white">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-label text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              Platform Capabilities
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl lg:text-6xl">
              A Complete Judicial Ecosystem
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted/90 md:text-xl">
              Unified digital infrastructure for the entire justice system—from filing to judgment.
            </p>
          </div>

          <div className="mt-20 grid gap-6 md:grid-cols-3 lg:gap-8">
            {[
              {
                icon: Landmark,
                title: "National Court Directory",
                body: "Comprehensive registry of all judicial institutions across Ghana's 16 regions. Real-time access to court information, jurisdictions, and operational status.",
                href: "/courts",
                cta: "Explore Courts",
              },
              {
                icon: FileText,
                title: "Digital Case Filing",
                body: "End-to-end electronic filing system with intelligent forms, document validation, and automated workflows. Track case progression at every stage.",
                href: "/portal",
                cta: "File a Case",
              },
              {
                icon: ShieldCheck,
                title: "Secure Access Portal",
                body: "Enterprise-grade security with role-based permissions. Dedicated interfaces for judiciary, legal practitioners, and registry officials.",
                href: "/signin",
                cta: "Portal Access",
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
                  <span className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors group-hover:text-gold">
                    {card.cta}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Excellence Section */}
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
              <p className="font-label text-[11px] font-bold uppercase tracking-[0.2em] text-gold-bright">
                Institutional Integrity
              </p>
              <h2 className="mt-6 font-display text-4xl font-medium leading-[1.15] text-white md:text-5xl lg:text-6xl">
                Built on Transparency & Trust
              </h2>
              <p className="mt-8 text-lg leading-relaxed text-white/75 md:text-xl">
                Every transaction is auditable. Every document is tracked. Every action is logged. The platform provides complete visibility across the judicial process while maintaining the highest standards of security and confidentiality.
              </p>
              <div className="mt-12 space-y-6">
                {[
                  { 
                    icon: Scale, 
                    title: "Judicial Independence", 
                    text: "Secure, impartial systems designed to uphold the rule of law" 
                  },
                  { 
                    icon: Clock, 
                    title: "Real-Time Tracking", 
                    text: "Monitor case progression with complete timeline visibility" 
                  },
                  { 
                    icon: ShieldCheck, 
                    title: "Enterprise Security", 
                    text: "Military-grade encryption and role-based access control" 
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
                  alt="Organized legal documentation"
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

      {/* Latest Updates Section */}
      <section className="border-y border-line/50 bg-gradient-to-b from-paper/50 to-white">
        <div className="mx-auto max-w-7xl px-5 py-28 md:px-12 md:py-36">
          <div className="mx-auto mb-20 max-w-3xl text-center">
            <p className="font-label text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              Stay Informed
            </p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ink md:text-5xl lg:text-6xl">
              Latest Updates & Resources
            </h2>
          </div>

          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Announcements */}
            <div>
              <div className="mb-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                    <FileText className="size-6 text-gold" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-2xl font-medium text-ink md:text-3xl">
                    Announcements
                  </h3>
                </div>
              </div>
              <div className="space-y-5">
                {announcements.slice(0, 3).map((a) => (
                  <Link 
                    key={a.id} 
                    href={`/announcements/${a.slug}`} 
                    className="group block overflow-hidden rounded-2xl border border-line/50 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/30 hover:shadow-xl hover:shadow-gold/5"
                  >
                    <p className="font-label text-[10px] font-bold uppercase tracking-[0.14em] text-gold">
                      {a.publishedAt ? fmtDate(a.publishedAt) : ""}
                    </p>
                    <p className="mt-3 flex items-start justify-between gap-4 font-display text-xl font-medium leading-snug text-ink">
                      {a.title}
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-gold" aria-hidden />
                    </p>
                  </Link>
                ))}
              </div>
              <Link 
                href="/announcements"
                className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:text-gold"
              >
                View All Announcements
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
                className="mt-8 inline-flex items-center gap-2 font-label text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:text-gold"
              >
                View All Resources
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Important Notice Section */}
      <section className="border-t border-line/50 bg-gradient-to-br from-paper-shade via-paper to-paper-shade">
        <div className="mx-auto max-w-5xl px-5 py-24 md:px-12 md:py-32">
          <div className="rounded-3xl border border-warning/20 bg-gradient-to-br from-warning/5 to-warning/10 p-10 text-center md:p-14">
            <div className="mx-auto inline-flex items-center gap-3 rounded-full bg-warning/20 px-5 py-2.5 ring-1 ring-warning/30">
              <div className="size-2 animate-pulse rounded-full bg-warning" />
              <span className="font-label text-[11px] font-bold uppercase tracking-[0.14em] text-warning">
                Prototype Environment
              </span>
            </div>
            <h2 className="mt-8 font-display text-3xl font-medium text-ink md:text-4xl">
              Platform Status Notice
            </h2>
            <div className="mx-auto mt-8 max-w-2xl space-y-5 text-left">
              <p className="text-[15px] leading-relaxed text-muted/90">
                This platform is currently in prototype stage for demonstration and stakeholder review. All court listings, case records, announcements, and legal resources displayed are illustrative demo data for testing purposes only.
              </p>
              <p className="text-[15px] leading-relaxed text-muted/90">
                Information provided is for general guidance and does not constitute legal advice. For specific legal matters, please consult a qualified legal practitioner. Digital filing capabilities are under development and not yet legally binding.
              </p>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-sm font-medium">
              <Link href="/resources" className="text-ink transition-colors hover:text-gold">
                Legal Resources →
              </Link>
              <Link href="/courts" className="text-ink transition-colors hover:text-gold">
                Court Directory →
              </Link>
              <Link href="/signin" className="text-ink transition-colors hover:text-gold">
                Access Portal →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

