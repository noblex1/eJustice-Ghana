import Link from "next/link";
import { Landmark, FileText, ShieldCheck, ArrowRight, ArrowUpRight, Scale, Users, Clock } from "lucide-react";
import {
  listPublishedAnnouncements,
  listApprovedResources,
  publicMetrics,
} from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/ui/demo-notice";

export default async function HomePage() {
  const [announcements, resources, metrics] = await Promise.all([
    listPublishedAnnouncements(),
    listApprovedResources(),
    publicMetrics(),
  ]);

  return (
    <>
      {/* Hero Section with Large Image */}
      <section className="relative min-h-screen overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=2670&auto=format&fit=crop"
            alt=""
            className="h-full w-full object-cover object-center"
          />
        </div>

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
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
          <div className="text-center">
            <h2 className="font-display text-3xl font-medium text-ink md:text-4xl">
              Comprehensive Legal Services
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">
              Modern tools designed to make the justice system more accessible
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {[
              {
                icon: Landmark,
                title: "Court Directory",
                body: "Access information about courts across all regions. Find locations, contact details, and operating hours.",
                href: "/courts",
                cta: "Browse Courts",
              },
              {
                icon: FileText,
                title: "File Claims Online",
                body: "Submit civil claims digitally with guided forms. Track your case status in real-time.",
                href: "/portal",
                cta: "Start Filing",
              },
              {
                icon: ShieldCheck,
                title: "Secure Portal",
                body: "Role-based access for all parties. Lawyers, judges, and registrars work in one secure system.",
                href: "/signin",
                cta: "Sign In",
              },
            ].map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="group flex flex-col rounded-xl border border-line bg-paper p-8 shadow-sm transition-all hover:scale-105 hover:border-gold/40 hover:shadow-xl"
              >
                <div className="flex size-14 items-center justify-center rounded-xl bg-gold/10">
                  <card.icon className="size-7 text-gold" strokeWidth={1.8} aria-hidden />
                </div>
                <h3 className="mt-6 font-display text-xl font-medium text-ink">{card.title}</h3>
                <p className="mt-3 flex-1 leading-relaxed text-muted">{card.body}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-label text-[12px] font-semibold uppercase tracking-[0.1em] text-ink transition-colors group-hover:text-gold">
                  {card.cta}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Image Feature Section */}
      <section className="relative overflow-hidden border-y border-line">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=2670&auto=format&fit=crop"
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-ink/80" />
        </div>
        
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="font-label text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-bright">
                Transparency & Accountability
              </p>
              <h2 className="mt-4 font-display text-3xl font-medium leading-tight text-white md:text-4xl">
                Built on Trust
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-white/80">
                Every action is logged and auditable. From filing to judgment, the entire process is tracked with complete transparency for all authorized parties.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  { icon: Scale, text: "Fair & impartial processes" },
                  { icon: Clock, text: "Real-time case tracking" },
                  { icon: ShieldCheck, text: "Secure document management" },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-gold/20">
                      <item.icon className="size-5 text-gold-bright" strokeWidth={2} />
                    </div>
                    <span className="text-white">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="aspect-[4/5] overflow-hidden rounded-2xl border-4 border-white/10 shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=2670&auto=format&fit=crop"
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Updates Section */}
      <section className="border-y border-line bg-gradient-to-b from-white to-paper">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
          <div className="grid gap-12 lg:grid-cols-2">
            {/* Announcements */}
            <div>
              <div className="mb-8">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-gold/10">
                    <FileText className="size-5 text-gold" strokeWidth={2} />
                  </div>
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Latest Announcements
                  </h2>
                </div>
                <Badge tone="warning" className="mt-3">Demo Data</Badge>
              </div>
              <div className="space-y-6">
                {announcements.slice(0, 3).map((a) => (
                  <Link 
                    key={a.id} 
                    href={`/announcements/${a.slug}`} 
                    className="group block rounded-xl border border-line bg-white p-6 shadow-sm transition-all hover:scale-[1.02] hover:border-gold/40 hover:shadow-lg"
                  >
                    <p className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-gold">
                      {a.publishedAt ? fmtDate(a.publishedAt) : ""}
                    </p>
                    <p className="mt-2 flex items-start justify-between gap-3 text-lg font-medium leading-snug text-ink">
                      {a.title}
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden />
                    </p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Resources */}
            <div>
              <div className="mb-8">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-gold/10">
                    <ShieldCheck className="size-5 text-gold" strokeWidth={2} />
                  </div>
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Legal Resources
                  </h2>
                </div>
                <Badge tone="warning" className="mt-3">Demo Data</Badge>
              </div>
              <div className="space-y-6">
                {resources.slice(0, 3).map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="group block rounded-xl border border-line bg-white p-6 shadow-sm transition-all hover:scale-[1.02] hover:border-gold/40 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-lg font-medium text-ink">{r.title}</p>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{r.description}</p>
                      </div>
                      <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden />
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Disclaimer Section */}
      <section className="border-t border-line bg-paper-shade">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-warning/10 px-4 py-2 text-warning">
              <div className="size-2 rounded-full bg-warning animate-pulse" />
              <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em]">
                Prototype Platform
              </span>
            </div>
            <h2 className="mt-6 font-display text-2xl font-medium text-ink md:text-3xl">
              Important Notice
            </h2>
            <div className="mt-8 space-y-4 text-left">
              <p className="leading-relaxed text-muted">
                This is a working prototype demonstration. Court listings, announcements, and resources shown are illustrative demo records. Official data integration is pending stakeholder approval.
              </p>
              <p className="leading-relaxed text-muted">
                Content on this platform provides general information and guidance, not legal advice. For advice about an individual case, consult a qualified lawyer. Filing processes in the prototype do not yet carry official legal force.
              </p>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm">
              <Link href="/resources" className="text-ink underline-offset-4 hover:underline">
                Legal Resources
              </Link>
              <span className="text-line">•</span>
              <Link href="/courts" className="text-ink underline-offset-4 hover:underline">
                Court Directory
              </Link>
              <span className="text-line">•</span>
              <Link href="/signin" className="text-ink underline-offset-4 hover:underline">
                Portal Access
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

