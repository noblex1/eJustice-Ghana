import Link from "next/link";
import { ArrowRight, BookOpen, Scale, FileText, ExternalLink } from "lucide-react";

export const metadata = { title: "Laws of Ghana" };

const LEGISLATION_CATEGORIES = [
  {
    title: "Constitution",
    icon: Scale,
    description: "The 1992 Constitution of the Republic of Ghana",
    items: [
      {
        title: "Constitution of the Republic of Ghana, 1992",
        ref: "1992 · In force",
        description: "The supreme law establishing the framework of government, fundamental human rights, and the rule of law. 25 chapters and the full complement of constitutional commissions.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Constitutional Instruments & Amendments",
        ref: "Various",
        description: "Subsidiary legislation made pursuant to constitutional provisions, together with amendment instruments to the 1992 Constitution.",
        url: "https://ghalii.org/legislation/",
        source: "GhaLII",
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
        ref: "Act 29 · 1960",
        description: "Codification of criminal offences and related matters in Ghana — the core of Ghanaian substantive criminal law.",
        url: "https://repository.parliament.gh/server/api/core/bitstreams/c47e21a5-365c-4bb1-aef0-a6b67179c0f0/content",
        source: "Parliament of Ghana (PDF)",
      },
      {
        title: "Criminal Procedure Code, 1960 (Act 30)",
        ref: "Act 30 · 1960",
        description: "Governs the procedure for criminal prosecutions, trials and appeals — including adjournment and trial-management provisions relied on by the practice directions.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Courts Act, 1993 (Act 459)",
        ref: "Act 459 · 1993",
        description: "Establishes the superior and lower courts and their jurisdiction; sections 72–73 promote court-annexed settlement of disputes.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Evidence Act, 1975 (NRCD 323)",
        ref: "NRCD 323 · 1975",
        description: "Governs the admissibility and evaluation of evidence in legal proceedings, including the privileges recognised in Ghanaian courts.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Alternative Dispute Resolution Act, 2010 (Act 798)",
        ref: "Act 798 · 2010",
        description: "Statutory framework for mediation and arbitration, including court referrals to mediation and enforcement of settlement agreements and arbitral awards.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Companies Act, 2019 (Act 992)",
        ref: "Act 992 · 2019",
        description: "Regulates company formation, governance, and corporate matters — including representative actions on behalf of a class of members.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Labour Act, 2003 (Act 651)",
        ref: "Act 651 · 2003",
        description: "Comprehensive employment and labour relations legislation covering contracts of employment, conditions of work and industrial relations.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Land Act, 2020 (Act 1036)",
        ref: "Act 1036 · 2020",
        description: "Establishes the legal framework for land administration and management, consolidating interests in land including the allodial title.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Electronic Transactions Act, 2008 (Act 772)",
        ref: "Act 772 · 2008",
        description: "Legal recognition of electronic transactions and communications; section 101 governs court-ordered disclosure of electronic communications.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Right to Information Act, 2019 (Act 989)",
        ref: "Act 989 · 2019",
        description: "Gives effect to article 21(1)(f) of the Constitution by providing for the right of access to official information held by public bodies.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Domestic Violence and Victim Support Act, 2005 (Act 732)",
        ref: "Act 732 · 2005",
        description: "Provides protection for victims of domestic violence and establishes the framework for support and redress.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Whistleblower Act, 2006 (Act 720)",
        ref: "Act 720 · 2006",
        description: "Provides for the manner in which persons may disclose information on corruption and other unlawful conduct, with protections for whistleblowers.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Data Protection Act, 2012 (Act 843)",
        ref: "Act 843 · 2012",
        description: "Protects the privacy of individuals and personal data, and establishes the Data Protection Commission.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Children's Act, 1998 (Act 560)",
        ref: "Act 560 · 1998",
        description: "Consolidates the law relating to children, including custody, paternity, fosterage and the best-interests principle.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
    ],
  },
  {
    title: "Subsidiary Legislation & Rules of Court",
    icon: FileText,
    description: "Legislative instruments and the procedural rules that govern the courts",
    items: [
      {
        title: "High Court (Civil Procedure) Rules, 2004 (C.I. 47)",
        ref: "C.I. 47 · 2004",
        description: "The procedural code for High Court civil litigation, as amended by the High Court (Civil Procedure) Amendment Rules, 2014 (C.I. 87) and 2020 (C.I. 133).",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Supreme Court Rules, 1996 (C.I. 16)",
        ref: "C.I. 16 · 1996",
        description: "Procedure before the Supreme Court, including constitutional references, presidential election petitions and appellate practice.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Court of Appeal Rules, 1997 (C.I. 19)",
        ref: "C.I. 19 · 1997",
        description: "Governs the filing and prosecution of appeals from the High Court to the Court of Appeal.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "District Court Rules, 2009 (C.I. 50)",
        ref: "C.I. 50 · 2009",
        description: "Procedure in the district courts, including provisions encouraging early settlement through ADR.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Circuit Court Rules, 2007 (C.I. 59)",
        ref: "C.I. 59 · 2007",
        description: "Procedure in the circuit courts, including case-management and adjournment provisions.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Legal Profession (Professional Conduct and Etiquette) Rules, 2020 (L.I. 2423)",
        ref: "L.I. 2423 · 2020",
        description: "Professional standards and ethical guidelines for legal practitioners, including contingency-fee rules.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Foreign Judgments and Maintenance Orders (Reciprocal Enforcement) Instrument, 1993 (L.I. 1575)",
        ref: "L.I. 1575 · 1993",
        description: "Lists the countries whose superior-court judgments are registrable and enforceable in Ghana.",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
      {
        title: "Companies Regulations, 2019 (L.I. 2397)",
        ref: "L.I. 2397 · 2019",
        description: "Detailed regulations made under the Companies Act, 2019 (Act 992).",
        url: "https://lawsghana.com/",
        source: "Laws Ghana",
      },
    ],
  },
];

const LEGAL_CATEGORIES = [
  {
    area: "Criminal Law",
    count: "Act 29 · Act 30",
    description: "Offences, procedure, and penalties",
    url: "https://lawsghana.com/",
  },
  {
    area: "Civil Procedure",
    count: "C.I. 47 · C.I. 87 · C.I. 133",
    description: "Court processes and litigation practice",
    url: "https://lawsghana.com/",
  },
  {
    area: "Commercial Law",
    count: "Act 992 · L.I. 2397",
    description: "Business, trade, and corporate regulation",
    url: "https://lawsghana.com/",
  },
  {
    area: "Family Law",
    count: "Act 732 · Act 560",
    description: "Marriage, divorce, and custody matters",
    url: "https://lawsghana.com/",
  },
  {
    area: "Property Law",
    count: "Act 1036 · NRCD 54",
    description: "Land, real estate, and ownership rights",
    url: "https://lawsghana.com/",
  },
  {
    area: "Labour Law",
    count: "Act 651",
    description: "Employment rights and industrial relations",
    url: "https://lawsghana.com/",
  },
];

const RESEARCH_TOOLS = [
  {
    name: "GhaLII",
    description: "Free judgments and legislation published in partnership with the Judicial Service of Ghana.",
    url: "https://ghalii.org/",
  },
  {
    name: "Laws Ghana",
    description: "Over 200 consolidated laws of Ghana — Acts, Regulations and Constitutional Instruments — free to search and read.",
    url: "https://lawsghana.com/",
  },
  {
    name: "GhaLII Pocket Law",
    description: "An offline copy of Ghanaian legislation, case law and other legal materials for use without an internet connection.",
    url: "https://ghalii.org/pocketlaw",
  },
  {
    name: "My GhaLII",
    description: "A free personal research account for saving, organising and annotating Ghanaian legal materials.",
    url: "https://ghalii.org/subscribe",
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
            Legislative Instruments, and the Rules of Court — each entry linked to a free full-text source.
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
              Legislation is freely available from the{" "}
              <Link href="https://ghalii.org/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">Ghana Legal Information Institute (GhaLII)</Link>,{" "}
              <Link href="https://lawsghana.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">Laws Ghana</Link> and the{" "}
              <Link href="https://repository.parliament.gh/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">Parliament of Ghana repository</Link>. 
              Verify current status and amendments before relying on any provision.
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
                          {item.ref}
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
                        <div className="flex items-center justify-between gap-4">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:text-gold"
                          >
                            Read Full Text
                            <ExternalLink className="size-3" strokeWidth={2} />
                          </a>
                          <span className="font-label text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                            Source · {item.source}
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

        {/* Legal Areas */}
        <section className="mt-16">
          <h2 className="mb-8 font-display text-3xl font-normal text-ink md:text-4xl">
            Browse by Legal Area
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {LEGAL_CATEGORIES.map((area) => (
              <a
                key={area.area}
                href={area.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group/area block overflow-hidden rounded-2xl border border-line/30 bg-gradient-to-br from-white to-paper p-8 shadow-lg shadow-ink/5 transition-all hover:border-gold/40 hover:shadow-xl hover:shadow-gold/10"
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
                <span className="mt-6 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted transition-colors group-hover/area:text-gold">
                  Explore
                  <ExternalLink className="size-3.5" strokeWidth={2} />
                </span>
              </a>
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
              Free search, cross-referencing, and citation tools for comprehensive legal research.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {RESEARCH_TOOLS.map((tool) => (
                <a
                  key={tool.name}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/tool overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition-all hover:bg-white/10"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-normal text-white">
                      {tool.name}
                    </h3>
                    <ExternalLink className="mt-1 size-4 shrink-0 text-gold-bright transition-colors group-hover/tool:text-white" />
                  </div>
                  <p className="mt-3 font-sans text-[14px] leading-relaxed text-white/70">
                    {tool.description}
                  </p>
                </a>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/library/practice-direction"
                className="inline-flex h-14 items-center gap-3 rounded-xl bg-gold px-8 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink shadow-xl shadow-gold/20 transition-all hover:bg-gold-bright hover:shadow-2xl hover:shadow-gold/30"
              >
                Practice Directions & Rules
                <ArrowRight className="size-4" strokeWidth={2} />
              </Link>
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
