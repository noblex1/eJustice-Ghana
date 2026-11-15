import Link from "next/link";
import { ArrowRight, BookmarkIcon, ExternalLink, Scale, Search, FileText, Map, Users } from "lucide-react";

export const metadata = { title: "Case Cards" };

const CASE_CARD_CATEGORIES = [
  {
    area: "Constitutional Law",
    icon: BookmarkIcon,
    cards: [
      {
        title: "Tuffuor v. Attorney-General",
        citation: "[1980] GLR 637",
        principle: "Purposive interpretation of constitutional provisions",
        facts: "Dispute over the assumption of the office of Chief Justice upon the coming into force of the 1979 Constitution.",
        holding: "The Court held that the incumbent Chief Justice was deemed to have been appointed under the Constitution and laid down that constitutional provisions must be given a purposive and liberal interpretation to achieve their object.",
        application: "Foundational authority on how courts approach constitutional interpretation, transitional provisions and public offices under a new constitutional order.",
        url: "https://www.judy.legal/case/tuffuor-v-attorney-general-eedd1",
        source: "judy.legal",
      },
      {
        title: "In re Akoto",
        citation: "[1961] GLR 523",
        principle: "Enforceability of fundamental rights — pre-1992",
        facts: "An applicant sought habeas corpus for his father detained under the Preventive Detention Act, 1958, invoking the fundamental-rights clause of the 1960 Republican Constitution.",
        holding: "The Supreme Court held that the courts could not inquire into the reasons for detention under the Act and that the fundamental-rights provision did not invalidate the preventive detention order.",
        application: "The cautionary landmark of Ghanaian rights jurisprudence. Contrast with article 33 of the 1992 Constitution, which creates direct enforcement of rights before the High Court.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "New Patriotic Party v. Attorney-General (31st December case)",
        citation: "[1993-94] 2 GLR 35",
        principle: "Constitutionality of national commemoration",
        facts: "The NPP challenged the statutory observance of 31st December as a public holiday commemorating the 1981 coup.",
        holding: "The Supreme Court upheld the observance of the day, holding that statutory recognition of a historical event did not contravene the Constitution.",
        application: "Key authority on constitutional interpretation, political questions and the limits of state commemoration in the Fourth Republic.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Attorney-General v. Sallah",
        citation: "(1970) C.C. 54",
        principle: "Transitional provisions and the real-likelihood-of-bias test",
        facts: "Dismissal of chairmen and members of public boards under the transitional provisions of the 1969 Constitution.",
        holding: "The Supreme Court delivered its celebrated interpretation of the transitional provisions and adopted the real-likelihood-of-bias test for the disqualification of adjudicators.",
        application: "Still the leading authority on bias/natural justice, repeatedly applied in later decisions such as Bilson v. Apaloo.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
  {
    area: "Criminal Law",
    icon: Scale,
    cards: [
      {
        title: "Kwashie v. Republic",
        citation: "[1971] 1 GLR 488",
        principle: "Factors governing sentencing",
        facts: "Criminal appeal raising the proper approach to the determination of sentence.",
        holding: "The Court laid down the factors a court must weigh in determining the length of sentence, including the nature of the offence and the circumstances of the offender.",
        application: "The classic Ghanaian sentencing authority, cited in virtually every subsequent appellate review of sentence.",
        url: "https://www.judy.legal",
        source: "judy.legal",
      },
      {
        title: "Amaniampong v. The Republic",
        citation: "[2014] GHASC 163 (SC, J3/10/2013)",
        principle: "Guilty pleas and the Kwashie sentencing guidance",
        facts: "Criminal appeal against conviction and sentence in which the appellant had admitted guilt when the charge was read and explained; counsel relied on the celebrated guidance in Kwashie v. Republic.",
        holding: "The Supreme Court revisited the Kwashie principles on sentence and appellate review, emphasising the significance of the circumstances surrounding the plea and admission of guilt.",
        application: "Use when reviewing sentences following a guilty plea and when advising on appellate prospects.",
        url: "https://sheriahub.com/cases/gh/caselaw/amaniampong-vrs-republic-j3-10-of-2013-2014-ghasc-163-28-may-2014",
        source: "SheriaHub",
      },
      {
        title: "Frank Obeng v. The Republic",
        citation: "High Court, 2024",
        principle: "Bail pending appeal — article 14(6)",
        facts: "Application for bail pending appeal considered alongside the guidance in Kwashie v. Republic and article 14(6) of the 1992 Constitution.",
        holding: "The Court applied article 14(6) to bail following conviction, with reference to the date of conviction for computing the applicant's entitlement.",
        application: "Recent first-instance guidance on post-conviction bail applications.",
        url: "https://superlawgh.com/judgements/frank-obeng-vs-the-republic/",
        source: "SuperLaw GH",
      },
    ],
  },
  {
    area: "Civil Procedure & Evidence",
    icon: FileText,
    cards: [
      {
        title: "Sam Jonah v. Duodu-Kumi",
        citation: "[2003-2004] SCGLR 50",
        principle: "Summary judgment under Order 14 of C.I. 47",
        facts: "A defendant with no genuinely arguable defence sought to hold the plaintiff to a full trial.",
        holding: "The Supreme Court emphasised that the objective of Order 14 is to facilitate the early conclusion of actions where it is clear from the pleadings that the defendant has no cogent defence.",
        application: "Invoke on applications for summary judgment where the defence discloses no triable issue.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Republic v. High Court, Accra; Ex parte Osafo",
        citation: "[2011] 2 SCGLR 966",
        principle: "Judgment on admission",
        facts: "Case-management application for judgment based on a party's unequivocal admissions.",
        holding: "Judgment may be entered on a party's clear admissions in the pleadings or other writings, subject to the court assessing the evidence and hearing all parties.",
        application: "A case-management tool for liquidated claims; unavailable for purely declaratory relief requiring evidence.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Doris Naadu Nartey v. Christian Kumi",
        citation: "Supreme Court, Civil Appeal No. J4/20/2006",
        principle: "Judgment without fair notice is void",
        facts: "Judgment entered against a party who had not been given fair notice of the proceedings.",
        holding: "A person cannot be found liable by an order or judgment unless given fair notice of the trial or proceeding to appear and defend; a judgment obtained otherwise is void.",
        application: "Grounds for setting aside default and undefended judgments; anchors the audi alteram partem rule in civil practice.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Bilson v. Apaloo",
        citation: "[1980] GLR 15",
        principle: "Disqualification of an adjudicator — real likelihood of bias",
        facts: "Objection to an adjudicator sitting in proceedings on grounds of alleged disqualifying circumstances.",
        holding: "The real-likelihood-of-bias test applies; a disqualifying element does not render the adjudicator incompetent where the parties waive objection, an enactment permits the adjudicator to sit, or necessity requires it.",
        application: "Test for recusal applications and for defending tribunals against bias challenges.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
  {
    area: "Land Law",
    icon: Map,
    cards: [
      {
        title: "Musah Baako",
        citation: "[2007-2008] SCGLR 686",
        principle: "Re-acquisition of the allodial title",
        facts: "Dispute over land whose allodial interest had passed out of the stool or family through grant.",
        holding: "The Supreme Court recognised the re-acquisition principle: where a grantee abandons the land, the grantor stool or family may re-acquire the allodial title.",
        application: "Central to stool-land recovery claims and to advising traditional authorities on abandoned grants.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Hannah Assi",
        citation: "[2005-2006] SCGLR 458",
        principle: "Adverse possession as sword and shield",
        facts: "Claim founded on long, open possession of land against the paper owner.",
        holding: "The Supreme Court held that a possessory title built on long adverse possession could be used both as a sword and as a shield.",
        application: "Guides limitation and squatter claims under the Limitation Decree, 1972 (NRCD 54).",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
  {
    area: "Family Law",
    icon: Users,
    cards: [
      {
        title: "Gladys Mensah v. Stephen Mensah",
        citation: "[2012] 1 SCGLR 391",
        principle: "Equitable distribution of marital property — article 22(3)",
        facts: "Divorce proceedings requiring distribution of property acquired during the marriage, with the wife's contribution unclear on the record.",
        holding: "The Supreme Court, per Dotse JSC, applied articles 22(3) and 33(5) to hold that jointly acquired property should be shared equitably; equality is the point of departure, though shares need not be mechanical half-and-half in every case.",
        application: "The leading authority on property distribution on divorce; guides applications under article 22(3).",
        url: "https://africalegalassociates.com/wp-content/uploads/2023/06/GLADYS-MENSAH-VRS.-STEPHEN-MENSAH.pdf",
        source: "Africa Legal Associates (PDF)",
      },
      {
        title: "Neequaye and Another v. Okoe",
        citation: "High Court, Accra (Lutterodt J)",
        principle: "Family control of the corpse under customary law",
        facts: "Dispute between the widow and the wider family over the body and funeral arrangements of a deceased family member.",
        holding: "Under customary law, death finally determines a member's authority over his own person; control of the corpse vests in the wider family, who are responsible for a befitting funeral.",
        application: "Foundation for corpse and funeral disputes, and the customary-law backdrop to the 2024 burial-injunction practice direction.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Republic v. High Court, Kumasi; Ex parte Nsiah",
        citation: "Supreme Court — prerogative order",
        principle: "Public policy against leaving a body unburied",
        facts: "Injunction proceedings had left the body of the late Benkumhene unburied in a mortuary pending litigation.",
        holding: "On grounds of public policy it is inexpedient to leave a body unburied; the Supreme Court ordered the body released for burial forthwith and revoked the injunction, with mortuary fees borne by the party who obtained it.",
        application: "Cited in burial-injunction applications and now reflected in the Chief Justice's 2024 practice direction on such applications.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
];

const QUICK_REFERENCE = [
  {
    topic: "Summary Judgment",
    keyCase: "Sam Jonah v. Duodu-Kumi [2003-2004] SCGLR 50",
    principle: "Order 14 of C.I. 47 exists to facilitate early conclusion where the defendant has no cogent defence.",
  },
  {
    topic: "Judgment on Admission",
    keyCase: "Republic v. High Court, Accra; Ex parte Osafo [2011] 2 SCGLR 966",
    principle: "Unequivocal admissions in pleadings or writings can ground judgment without a full trial.",
  },
  {
    topic: "Fair Notice",
    keyCase: "Doris Naadu Nartey v. Christian Kumi (SC, J4/20/2006)",
    principle: "A judgment against a party who was not given fair notice of the proceedings is void.",
  },
  {
    topic: "Natural Justice — Bias",
    keyCase: "Bilson v. Apaloo [1980] GLR 15",
    principle: "Real likelihood of bias disqualifies, save for waiver, statutory authority, or necessity.",
  },
  {
    topic: "Sentencing",
    keyCase: "Kwashie v. Republic [1971] 1 GLR 488",
    principle: "Sentencing courts must weigh all relevant factors, including the nature of the offence and the offender's circumstances.",
  },
  {
    topic: "Matrimonial Property",
    keyCase: "Gladys Mensah v. Stephen Mensah [2012] 1 SCGLR 391",
    principle: "Jointly acquired marital property is shared equitably under article 22(3) of the 1992 Constitution.",
  },
  {
    topic: "Adverse Possession",
    keyCase: "Hannah Assi [2005-2006] SCGLR 458",
    principle: "A long possessory title can be used both as a sword and as a shield.",
  },
  {
    topic: "Allodial Title",
    keyCase: "Musah Baako [2007-2008] SCGLR 686",
    principle: "A stool or family may re-acquire the allodial title where the grantee abandons the land.",
  },
  {
    topic: "Burial Injunctions",
    keyCase: "Republic v. High Court, Kumasi; Ex parte Nsiah",
    principle: "On grounds of public policy it is inexpedient to leave a body unburied pending litigation.",
  },
];

const RESEARCH_PORTALS = [
  {
    name: "GhaLII",
    description: "Free judgments and legislation, published in partnership with the Judicial Service of Ghana",
    url: "https://ghalii.org/",
  },
  {
    name: "judy.legal",
    description: "Free access to Ghanaian case law and judgments",
    url: "https://www.judy.legal/",
  },
  {
    name: "SheriaHub",
    description: "Free Ghanaian caselaw collection with full judgments",
    url: "https://sheriahub.com/",
  },
  {
    name: "SuperLaw GH",
    description: "Free Ghanaian judgments and legal commentary",
    url: "https://superlawgh.com/",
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
            Concise summaries of landmark Ghanaian cases organized by legal area. Quick reference cards 
            containing facts, holdings, legal principles, and practical applications — each linking to a 
            free full-text source.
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

      {/* Source Verification Note */}
      <aside className="mb-12 rounded-xl border border-gold/30 bg-white p-6">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
          Verified Sources
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Cards are editorial summaries of reported Ghanaian decisions. Every card links to a free full-text 
          source — <Link href="https://ghalii.org/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">GhaLII</Link>,{" "}
          <Link href="https://www.judy.legal/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">judy.legal</Link>,{" "}
          <Link href="https://sheriahub.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">SheriaHub</Link> or{" "}
          <Link href="https://superlawgh.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">SuperLaw GH</Link>. 
          Always verify the citation against the full judgment before relying on it in practice.
        </p>
      </aside>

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
                      {category.cards.length} Case Card{category.cards.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <Link
                  href="https://ghalii.org/judgments/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-gold transition-colors hover:text-ink"
                >
                  Browse All Judgments
                  <ExternalLink className="size-3" />
                </Link>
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
                        <BookmarkIcon className="mt-1 shrink-0 size-5 text-muted/40" aria-hidden />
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

                      <div className="flex items-center justify-between gap-4">
                        <a
                          href={card.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:text-gold"
                        >
                          View Full Case
                          <ExternalLink className="size-3" />
                        </a>
                        <span className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
                          Source · {card.source}
                        </span>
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
          Essential legal principles and key cases across practice areas — all drawn from reported 
          Ghanaian decisions.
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

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/library/case-reports"
            className="inline-flex h-12 items-center gap-2 rounded-md bg-gold px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-all hover:bg-gold-bright hover:shadow-lg"
          >
            Browse Case Reports
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/library/laws-of-ghana"
            className="inline-flex h-12 items-center rounded-md border border-white/30 px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-all hover:bg-white/10"
          >
            Laws of Ghana
          </Link>
        </div>
      </section>

      {/* Free Research Portals */}
      <section className="mt-12">
        <h2 className="mb-2 font-display text-2xl font-medium text-ink md:text-3xl">
          Free Research Portals
        </h2>
        <p className="mb-8 max-w-3xl text-[15px] leading-relaxed text-muted">
          Where these cards come from — open-access repositories for the full text of Ghanaian judgments.
        </p>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {RESEARCH_PORTALS.map((portal) => (
            <a
              key={portal.name}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-line bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-ink group-hover:text-bronze">
                  {portal.name}
                </h3>
                <ExternalLink className="size-4 text-muted transition-colors group-hover:text-gold" />
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
                {portal.description}
              </p>
            </a>
          ))}
        </div>
      </section>
      </div>
    </>
  );
}
