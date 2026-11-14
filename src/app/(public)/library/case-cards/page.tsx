import Link from "next/link";
import { ArrowRight, BookmarkIcon, Scale, Search, FileText, Map } from "lucide-react";

export const metadata = { title: "Case Cards" };

const CASE_CARD_CATEGORIES = [
  {
    area: "Criminal Law",
    count: 45,
    icon: Scale,
    cards: [
      {
        title: "Republic v. Dumashie",
        citation: "[1975] 1 GLR 372",
        principle: "Burden of proof in criminal cases",
        facts: "Prosecution must prove guilt beyond reasonable doubt. The accused has no obligation to prove innocence.",
        holding: "The Supreme Court held that the prosecution bears the burden of proving all elements of the offence charged beyond reasonable doubt, and the accused is entitled to the benefit of any reasonable doubt.",
        application: "Apply in all criminal prosecutions to determine sufficiency of evidence and standard of proof required.",
      },
      {
        title: "Republic v. Asare",
        citation: "[1980] GLR 647",
        principle: "Right to remain silent",
        facts: "Accused exercised right to silence. Prosecution sought adverse inference.",
        holding: "An accused person's right to remain silent cannot be used against them. No adverse inference may be drawn from silence.",
        application: "Protects fundamental rights of accused persons during investigations and trials.",
      },
    ],
  },
  {
    area: "Contract Law",
    count: 38,
    icon: FileText,
    cards: [
      {
        title: "Akologo v. Damba",
        citation: "[1999-2000] 2 GLR 200",
        principle: "Consideration in contract formation",
        facts: "Dispute over whether sufficient consideration existed to support contract.",
        holding: "Consideration need not be adequate but must be sufficient. Courts will not inquire into adequacy of consideration provided parties are sui juris.",
        application: "Essential requirement for valid contract formation. Must have value in the eyes of the law.",
      },
    ],
  },
  {
    area: "Constitutional Law",
    count: 52,
    icon: BookmarkIcon,
    cards: [
      {
        title: "Tuffuor v. Attorney-General",
        citation: "[1980] GLR 637",
        principle: "Enforcement of fundamental human rights",
        facts: "Challenge to detention without trial under preventive detention law.",
        holding: "Court affirmed constitutional protection of personal liberty and held that fundamental human rights provisions must be given liberal interpretation to achieve their protective purpose.",
        application: "Establishes framework for enforcement of constitutional rights and judicial review of executive action.",
      },
    ],
  },
  {
    area: "Land Law",
    count: 41,
    icon: Map,
    cards: [
      {
        title: "Asamoah v. Mensah",
        citation: "[2012] 1 SCGLR 150",
        principle: "Customary land ownership",
        facts: "Dispute between family members over customary land inheritance and allocation.",
        holding: "Customary law principles govern traditional land ownership. Courts must apply relevant customary law of the locality while ensuring consistency with constitutional values.",
        application: "Guides resolution of customary land disputes and allocation of usufructuary rights.",
      },
    ],
  },
];

const QUICK_REFERENCE = [
  {
    topic: "Appellate Procedure",
    keyCase: "Amponsah v. Aboagye [2010]",
    principle: "Grounds of appeal must be specific and not general or vague",
  },
  {
    topic: "Evidence",
    keyCase: "Ababio v. State [1990]",
    principle: "Hearsay evidence is generally inadmissible unless exception applies",
  },
  {
    topic: "Civil Procedure",
    keyCase: "Mensah v. Larbi [2015]",
    principle: "Service of process must comply with Rules of Court",
  },
  {
    topic: "Family Law",
    keyCase: "Quartey v. Quartey [2005]",
    principle: "Best interests of the child paramount in custody matters",
  },
  {
    topic: "Torts",
    keyCase: "Kuma v. Aryee [1998]",
    principle: "Negligence requires duty of care, breach, and causation",
  },
  {
    topic: "Administrative Law",
    keyCase: "Boateng v. Commission [2018]",
    principle: "Administrative decisions must comply with principles of natural justice",
  },
];

export default function CaseCardsPage() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Case Cards
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Concise summaries of landmark cases organized by legal area. Quick reference cards 
            containing facts, holdings, legal principles, and practical applications.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">

      {/* Search Bar */}
      <div className="mb-12">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder="Search by case name, citation, or legal principle..."
            className="h-14 w-full rounded-xl border border-line bg-white pl-12 pr-4 font-sans text-[15px] text-ink placeholder:text-muted/50 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </div>
      </div>

      {/* Case Cards by Category */}
      <div className="space-y-12">
        {CASE_CARD_CATEGORIES.map((category) => {
          const Icon = category.icon;
          return (
            <section
              key={category.area}
              className="rounded-2xl border border-line bg-white p-8 shadow-sm md:p-10"
            >
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                    <Icon className="size-6 text-gold" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-medium text-ink md:text-3xl">
                      {category.area}
                    </h2>
                    <p className="mt-1 font-label text-[11px] uppercase tracking-[0.08em] text-muted">
                      {category.count} Case Cards
                    </p>
                  </div>
                </div>
                <button className="inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-gold transition-colors hover:text-ink">
                  View All
                  <ArrowRight className="size-3" />
                </button>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {category.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
                  >
                    {/* Left colored accent bar */}
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                    
                    <div className="pl-7 pr-6 py-6">
                      <div className="mb-4 flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze">
                            {card.title}
                          </h3>
                          <p className="mt-1.5 font-label text-[12px] font-medium tracking-wide text-gold">
                            {card.citation}
                          </p>
                        </div>
                        <button className="mt-1 shrink-0 transition-colors hover:text-gold">
                          <BookmarkIcon className="size-5 text-muted" />
                        </button>
                      </div>

                      {/* Divider */}
                      <div className="my-4 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                      <div className="space-y-4">
                        <div>
                          <p className="flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.12em] text-gold">
                            <span className="size-1.5 rounded-full bg-gold" aria-hidden />
                            Legal Principle
                          </p>
                          <p className="mt-2 text-[14.5px] font-medium leading-relaxed text-ink">
                            {card.principle}
                          </p>
                        </div>

                        <div>
                          <p className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                            Facts
                          </p>
                          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                            {card.facts}
                          </p>
                        </div>

                        <div>
                          <p className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                            Holding
                          </p>
                          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                            {card.holding}
                          </p>
                        </div>

                        <div>
                          <p className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                            Application
                          </p>
                          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                            {card.application}
                          </p>
                        </div>
                      </div>

                      {/* Divider */}
                      <div className="my-5 h-px bg-gradient-to-r from-line via-bronze/20 to-line" aria-hidden />

                      <div className="flex items-center gap-4">
                        <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:text-gold">
                          View Full Case
                          <ArrowRight className="size-3" />
                        </button>
                        <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition-colors hover:text-gold">
                          Save Card
                          <BookmarkIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Quick Reference */}
      <section className="mt-12 rounded-2xl border border-gold/20 bg-gradient-to-br from-ink to-ink-raise p-8 text-white md:p-10">
        <h2 className="font-display text-2xl font-medium md:text-3xl">
          Quick Reference Guide
        </h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">
          Essential legal principles and key cases across practice areas.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {QUICK_REFERENCE.map((ref) => (
            <div
              key={ref.topic}
              className="rounded-lg border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
            >
              <p className="font-label text-[10px] uppercase tracking-[0.12em] text-gold-bright">
                {ref.topic}
              </p>
              <p className="mt-2 font-serif text-[13px] italic text-white/60">
                {ref.keyCase}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-white/90">
                {ref.principle}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <button className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-all hover:bg-gold-bright hover:shadow-lg">
            Download All Cards
            <ArrowRight className="size-4" />
          </button>
          <Link
            href="/resources"
            className="inline-flex h-12 items-center rounded-md border border-white/30 px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-all hover:bg-white/10"
          >
            Browse Resources
          </Link>
        </div>
      </section>
    </div>
    </>
  );
}
