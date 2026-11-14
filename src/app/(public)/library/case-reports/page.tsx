import Link from "next/link";
import { ArrowRight, Download, ExternalLink, BookOpen } from "lucide-react";

export const metadata = { title: "Case Reports" };

const COURT_CATEGORIES = [
  {
    title: "Supreme Court",
    description: "Final appellate court decisions and constitutional interpretations",
    cases: [
      {
        title: "Ghana Commercial Bank v. Chandiram",
        citation: "[1960] GLR 159",
        year: "1960",
        summary: "Landmark case on banking law and commercial transactions in Ghana.",
      },
      {
        title: "Tuffuor v. Attorney-General",
        citation: "[1980] GLR 637",
        year: "1980",
        summary: "Constitutional law case regarding fundamental human rights and freedoms.",
      },
      {
        title: "New Patriotic Party v. Attorney-General",
        citation: "[1993-94] 2 GLR 35",
        year: "1993",
        summary: "Important decision on electoral law and constitutional governance.",
      },
      {
        title: "Adjei-Ampofo v. Attorney-General",
        citation: "[2002-2004] SCGLR 921",
        year: "2003",
        summary: "Case addressing administrative law and judicial review powers.",
      },
    ],
  },
  {
    title: "Court of Appeal",
    description: "Appellate decisions on civil and criminal matters",
    cases: [
      {
        title: "Republic v. High Court; Ex parte Accra Brewery Ltd",
        citation: "[1975] 1 GLR 393",
        year: "1975",
        summary: "Judicial review and administrative law principles.",
      },
      {
        title: "Asante v. Boateng",
        citation: "[1998-99] SCGLR 420",
        year: "1998",
        summary: "Contract law and principles of equity in Ghanaian jurisprudence.",
      },
      {
        title: "Amidu v. Electoral Commission",
        citation: "[2013] 56 GMJ 145",
        year: "2013",
        summary: "Electoral dispute and constitutional interpretation.",
      },
    ],
  },
  {
    title: "High Court",
    description: "Superior court decisions on diverse legal matters",
    cases: [
      {
        title: "Kwabena Owusu v. Attorney-General",
        citation: "[2012] 1 GHSC 32",
        year: "2012",
        summary: "Land law and traditional authority jurisdiction.",
      },
      {
        title: "Republic v. Fast Track High Court; Ex parte Tsatsu Tsikata",
        citation: "[2004-2005] SCGLR 200",
        year: "2004",
        summary: "Criminal procedure and fair trial rights.",
      },
      {
        title: "Mensah v. Mensah",
        citation: "[2011] 48 GMJ 87",
        year: "2011",
        summary: "Family law matters and matrimonial property rights.",
      },
    ],
  },
];

export default function CaseReportsPage() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Case Reports
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Authoritative judicial decisions from Ghana's superior courts. Access landmark cases, 
            legal precedents, and judicial interpretations that shape Ghanaian law.
          </p>
        </div>
      </section>

      <div className="min-h-screen bg-gradient-to-br from-paper via-white to-paper-shade">
        <div className="mx-auto max-w-7xl px-5 py-12 md:px-12 md:py-16">

        {/* Notice */}
        <aside className="mb-16 overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-white to-paper shadow-xl shadow-gold/5">
          <div className="p-8 md:p-10">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                <BookOpen className="size-6 text-gold" strokeWidth={1.5} />
              </div>
              <div className="flex-1">
                <p className="font-label text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
                  Access Note
                </p>
                <p className="mt-3 font-sans text-[15px] leading-relaxed text-muted">
                  Full case reports and judgments are sourced from the Ghana Law Reports and official court records. 
                  Citations follow the standard Ghana Law Reports format. For complete text and detailed analysis, 
                  refer to official law libraries and legal databases.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Case Categories */}
        <div className="space-y-12">
          {COURT_CATEGORIES.map((category, categoryIdx) => (
            <section 
              key={category.title} 
              className="group overflow-hidden rounded-3xl border border-line/50 bg-white shadow-2xl shadow-ink/5 transition-all duration-500 hover:shadow-3xl hover:shadow-ink/10"
            >
              <div className="border-b border-line/30 bg-gradient-to-br from-paper/50 to-white px-8 py-8 md:px-12 md:py-10">
                <h2 className="font-display text-3xl font-normal text-ink md:text-4xl">
                  {category.title}
                </h2>
                <p className="mt-3 font-sans text-[15px] leading-relaxed text-muted">
                  {category.description}
                </p>
              </div>

              <div className="p-8 md:p-12">
                <div className="grid gap-6 md:grid-cols-2">
                  {category.cases.map((caseItem, idx) => (
                    <div
                      key={idx}
                      className="group/card relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
                    >
                      {/* Left colored accent bar */}
                      <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                      
                      <div className="pl-7 pr-6 py-6">
                        {/* Year badge */}
                        <span className="inline-flex items-center rounded-full bg-gold/10 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-gold ring-1 ring-gold/20">
                          {caseItem.year}
                        </span>

                        {/* Title */}
                        <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink group-hover/card:text-bronze">
                          {caseItem.title}
                        </h3>

                        {/* Citation */}
                        <p className="mt-2 font-label text-[12px] font-medium tracking-wide text-gold">
                          {caseItem.citation}
                        </p>

                        {/* Summary */}
                        <p className="mt-4 text-[14px] leading-relaxed text-muted">
                          {caseItem.summary}
                        </p>

                        {/* Divider */}
                        <div className="my-5 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                        {/* Actions */}
                        <div className="flex items-center gap-4">
                          <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:text-gold">
                            Read Full Case
                            <ArrowRight className="size-3" strokeWidth={2} />
                          </button>
                          <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition-colors hover:text-gold">
                            <Download className="size-3" strokeWidth={2} />
                            PDF
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-10 text-center">
                  <button className="group/btn inline-flex h-14 items-center gap-3 rounded-xl border border-line/50 bg-gradient-to-br from-white to-paper px-8 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink shadow-lg shadow-ink/5 transition-all hover:border-gold/50 hover:shadow-xl hover:shadow-gold/10">
                    View All {category.title} Cases
                    <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-1" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* Resources Section */}
        <section className="mt-16 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-ink via-ink-raise to-ink shadow-2xl shadow-ink/20">
          <div className="p-10 md:p-14">
            <h2 className="font-display text-3xl font-normal text-white md:text-4xl">
              Additional Resources
            </h2>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {[
                {
                  title: "Ghana Law Reports",
                  description: "Official series of reported cases from superior courts",
                },
                {
                  title: "Court Registries",
                  description: "Access official court records and certified copies",
                },
                {
                  title: "Legal Research",
                  description: "Comprehensive legal databases and research tools",
                },
              ].map((resource) => (
                <div 
                  key={resource.title} 
                  className="group/resource overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition-all hover:bg-white/10"
                >
                  <h3 className="font-display text-xl font-normal text-white">
                    {resource.title}
                  </h3>
                  <p className="mt-3 font-sans text-[14px] leading-relaxed text-white/70">
                    {resource.description}
                  </p>
                  <Link
                    href="/resources"
                    className="mt-6 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-gold-bright transition-colors hover:text-white"
                  >
                    Learn More
                    <ArrowRight className="size-3.5 transition-transform group-hover/resource:translate-x-1" strokeWidth={2} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
