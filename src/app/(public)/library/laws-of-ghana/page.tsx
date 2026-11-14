import Link from "next/link";
import { ArrowRight, BookOpen, Scale, FileText } from "lucide-react";

export const metadata = { title: "Laws of Ghana" };

const LEGISLATION_CATEGORIES = [
  {
    title: "Constitution",
    icon: Scale,
    description: "The 1992 Constitution of the Republic of Ghana",
    items: [
      {
        title: "Constitution of the Republic of Ghana, 1992",
        chapters: "25 Chapters",
        description: "The supreme law establishing the framework of government, fundamental human rights, and the rule of law.",
      },
      {
        title: "Constitutional Instruments",
        chapters: "Various",
        description: "Subsidiary legislation made pursuant to constitutional provisions.",
      },
    ],
  },
  {
    title: "Acts of Parliament",
    icon: BookOpen,
    description: "Primary legislation enacted by Parliament",
    items: [
      {
        title: "Criminal Offences Act, 1960 (Act 29)",
        chapters: "Multiple Parts",
        description: "Codification of criminal offences and related matters in Ghana.",
      },
      {
        title: "Courts Act, 1993 (Act 459)",
        chapters: "7 Parts",
        description: "Establishes the superior and lower courts and their jurisdiction.",
      },
      {
        title: "Evidence Act, 1975 (NRCD 323)",
        chapters: "Multiple Parts",
        description: "Governs the admissibility and evaluation of evidence in legal proceedings.",
      },
      {
        title: "Companies Act, 2019 (Act 992)",
        chapters: "25 Parts",
        description: "Regulates company formation, governance, and corporate matters.",
      },
      {
        title: "Labour Act, 2003 (Act 651)",
        chapters: "16 Parts",
        description: "Comprehensive employment and labour relations legislation.",
      },
      {
        title: "Land Act, 2020 (Act 1036)",
        chapters: "Multiple Parts",
        description: "Establishes the legal framework for land administration and management.",
      },
    ],
  },
  {
    title: "Legislative Instruments",
    icon: FileText,
    description: "Subsidiary legislation and regulations",
    items: [
      {
        title: "High Court (Civil Procedure) Rules, 2004 (C.I. 47)",
        chapters: "Multiple Orders",
        description: "Rules governing civil procedure in the High Court of Ghana.",
      },
      {
        title: "Legal Profession (Professional Conduct and Etiquette) Rules, 2020 (L.I. 2423)",
        chapters: "Various Rules",
        description: "Professional standards and ethical guidelines for legal practitioners.",
      },
      {
        title: "Companies Regulations, 2019 (L.I. 2397)",
        chapters: "Multiple Regulations",
        description: "Detailed regulations under the Companies Act.",
      },
    ],
  },
];

const LEGAL_CATEGORIES = [
  {
    area: "Criminal Law",
    count: "150+ provisions",
    description: "Offences, procedures, and penalties",
  },
  {
    area: "Civil Procedure",
    count: "200+ rules",
    description: "Court processes and litigation practice",
  },
  {
    area: "Commercial Law",
    count: "100+ sections",
    description: "Business, trade, and corporate regulation",
  },
  {
    area: "Family Law",
    count: "80+ provisions",
    description: "Marriage, divorce, and custody matters",
  },
  {
    area: "Property Law",
    count: "120+ sections",
    description: "Land, real estate, and ownership rights",
  },
  {
    area: "Labour Law",
    count: "180+ provisions",
    description: "Employment rights and industrial relations",
  },
];

export default function LawsOfGhanaPage() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Laws of Ghana
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Comprehensive access to Ghana's legal framework. Browse the Constitution, Acts of Parliament, 
            Legislative Instruments, and subsidiary legislation.
          </p>
        </div>
      </section>

      <div className="min-h-screen bg-gradient-to-br from-paper via-white to-paper-shade">
        <div className="mx-auto max-w-7xl px-5 py-12 md:px-12 md:py-16">

        {/* Official Source Notice */}
        <aside className="mb-16 overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-white to-paper shadow-xl shadow-gold/5">
          <div className="p-8 md:p-10">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
              Official Source
            </p>
            <p className="mt-4 font-sans text-[15px] leading-relaxed text-muted">
              Legislation sourced from the <span className="font-medium text-ink">Ghana Legal Information Institute</span> and 
              the <span className="font-medium text-ink">Parliamentary Counsel's Office</span>. 
              Verify current status before relying on any provision.
            </p>
          </div>
        </aside>

        {/* Main Legislation */}
        <div className="space-y-10">
          {LEGISLATION_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <section
                key={category.title}
                className="overflow-hidden rounded-3xl border border-line/50 bg-white shadow-2xl shadow-ink/5"
              >
                <div className="border-b border-line/30 bg-gradient-to-br from-paper/50 to-white px-8 py-10 md:px-12">
                  <div className="flex items-start gap-6">
                    <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold/10 to-gold/5 ring-1 ring-gold/20 shadow-lg shadow-gold/5">
                      <Icon className="size-8 text-gold" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h2 className="font-display text-3xl font-normal text-ink md:text-4xl">
                        {category.title}
                      </h2>
                      <p className="mt-3 font-sans text-[15px] leading-relaxed text-muted">{category.description}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-6 p-8 md:grid-cols-2 md:p-12">
                  {category.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="group/item relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
                    >
                      {/* Left colored accent bar */}
                      <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                      
                      <div className="pl-7 pr-6 py-6">
                        {/* Badge */}
                        <span className="inline-flex items-center rounded-full bg-bronze/10 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-bronze ring-1 ring-bronze/20">
                          {item.chapters}
                        </span>

                        {/* Title */}
                        <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink group-hover/item:text-bronze">
                          {item.title}
                        </h3>

                        {/* Description */}
                        <p className="mt-3 text-[14px] leading-relaxed text-muted">
                          {item.description}
                        </p>

                        {/* Divider */}
                        <div className="my-5 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                        {/* Action */}
                        <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:text-gold">
                          Read Full Text
                          <ArrowRight className="size-3 transition-transform group-hover/item:translate-x-1" strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Legal Areas */}
        <section className="mt-16">
          <h2 className="mb-8 font-display text-3xl font-normal text-ink md:text-4xl">
            Browse by Legal Area
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {LEGAL_CATEGORIES.map((area) => (
              <div
                key={area.area}
                className="group/area overflow-hidden rounded-2xl border border-line/30 bg-gradient-to-br from-white to-paper p-8 shadow-lg shadow-ink/5 transition-all hover:border-gold/40 hover:shadow-xl hover:shadow-gold/10"
              >
                <h3 className="font-display text-xl font-normal text-ink md:text-2xl">
                  {area.area}
                </h3>
                <p className="mt-2 font-label text-[11px] uppercase tracking-[0.1em] text-gold">
                  {area.count}
                </p>
                <p className="mt-4 font-sans text-[14px] leading-relaxed text-muted">
                  {area.description}
                </p>
                <button className="mt-6 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted transition-colors group-hover/area:text-gold">
                  Explore
                  <ArrowRight className="size-3.5 transition-transform group-hover/area:translate-x-1" strokeWidth={2} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Research Tools */}
        <section className="mt-16 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-ink via-ink-raise to-ink shadow-2xl shadow-ink/20">
          <div className="p-10 md:p-14">
            <h2 className="font-display text-3xl font-normal text-white md:text-4xl">
              Legal Research Tools
            </h2>
            <p className="mt-4 max-w-2xl font-sans text-[15px] leading-relaxed text-white/75">
              Access advanced search, cross-referencing, and citation tools for comprehensive legal research.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <button className="inline-flex h-14 items-center gap-3 rounded-xl bg-gold px-8 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink shadow-xl shadow-gold/20 transition-all hover:bg-gold-bright hover:shadow-2xl hover:shadow-gold/30">
                Advanced Search
                <ArrowRight className="size-4" strokeWidth={2} />
              </button>
              <Link
                href="/resources"
                className="inline-flex h-14 items-center rounded-xl border border-white/20 px-8 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-white backdrop-blur-sm transition-all hover:border-white/40 hover:bg-white/10"
              >
                View All Resources
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
