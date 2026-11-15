import Link from "next/link";
import { ExternalLink, FileText, Gavel, Scale, Monitor } from "lucide-react";

export const metadata = { title: "Practice Direction" };

const PRACTICE_DIRECTIONS = [
  {
    court: "Judiciary-Wide · LEADing Justice Initiative",
    icon: Gavel,
    directions: [
      {
        title: "Practice Directions on Adjournments and Adoption of Proceedings in Part-Heard Trials",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Tightens control of adjournments in both civil and criminal trials: written requests must reach the registry three days before the hearing date and be copied to opposing counsel, adjournments are granted only when extremely necessary, and provisions govern the adoption of proceedings in part-heard cases to prevent delays.",
      },
      {
        title: "Practice Direction on Applications for Injunctions to Restrain Burial of a Deceased Person",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Applications brought less than fourteen days before a scheduled burial shall not be entertained absent compelling reasons. Courts must weigh the inconvenience to bereaved families, balance of convenience, and undertakings in damages — applying the public-policy principle in Ex parte Nsiah.",
      },
      {
        title: "Practice Direction in Respect of Prerogative Writs Involving Chiefs and Chieftaincy Issues",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Guidance for determining prerogative-writ applications where chieftaincy questions arise, delineating the interface between the High Court's supervisory jurisdiction and chieftaincy forums.",
      },
      {
        title: "Practice Directions on the Award of Costs",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Standardises the assessment of costs in civil litigation through fixed cost bands and structured assessment — summarily on a bill of costs, or in detail after trial based on expenditure, time spent and attendance.",
      },
    ],
  },
  {
    court: "Court-Connected ADR & Pre-Trial Settlement",
    icon: Scale,
    directions: [
      {
        title: "Practice Directions on Court-Connected ADR (under C.I. 133)",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Guidelines for effective case planning and referral of disputes before the High Court and lower courts to mediation. A party may apply for referral to mediation with the consent of the other party, in line with sections 72–73 of the Courts Act, 1993 (Act 459) and the ADR Act, 2010 (Act 798).",
      },
      {
        title: "Practice Directions on Commercial Pre-Trial Settlement (under C.I. 133)",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Conduct of pre-trial settlement conferences in commercial claims: within 14 days of assignment the judge invites the parties to attempt ADR; proceedings may be stayed for up to 30 days for mediation, extendable by 14 days, and a signed settlement agreement is enforceable as a judgment of the court.",
      },
    ],
  },
  {
    court: "Criminal Proceedings",
    icon: FileText,
    directions: [
      {
        title: "Practice Directions on Plea Bargaining",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Framework for negotiated pleas in criminal cases, providing structure for plea agreements between the prosecution and accused persons and their consideration by the trial court.",
      },
      {
        title: "Administrative Directions to Aid Expeditious Disposal of Trial by Jury",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Administrative directions designed to speed the conduct of jury trials, complementing sections 169, 186 and 263 of the Criminal Procedure Code, 1960 (Act 30).",
      },
      {
        title: "Practice Direction on Disclosures and Case Management in Criminal Proceedings",
        ref: "Issued 2018",
        date: "2018",
        summary:
          "Standing direction governing disclosure obligations and case management in criminal prosecutions.",
      },
    ],
  },
  {
    court: "Registry Operations & Digital Justice",
    icon: Monitor,
    directions: [
      {
        title: "Administrative Guideline for the Online Publication of Judgments and Rulings",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Judgments and rulings must be uploaded by registrars to the e-judgment platform within 48 hours of receipt, with finalised judgments uploaded within seven days of delivery and standardised typography — consolidating publication on the Judicial Service E-Judgment website.",
      },
      {
        title: "Administrative Guidelines on Courtroom Proceedings",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Hearings are to be conducted in public; proceedings must be typed continuously rather than at the conclusion of trial; audio or video recording of proceedings without the presiding judge's permission constitutes contempt.",
      },
      {
        title: "Administrative Guidelines on Generation of Suit Numbers",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Standardises the generation of suit numbers across registries to support the e-Justice case-management system and accurate case tracking.",
      },
      {
        title: "Administrative Guidelines on Using the Supreme Court Registry",
        ref: "Issued 8 April 2024",
        date: "April 2024",
        summary:
          "Practical guidance for filing and processing processes in the Supreme Court Registry under its e-Justice workflows.",
      },
      {
        title: "Practice Direction on Virtual Court Hearings",
        ref: "Issued 2023 · Amended 2024",
        date: "2023–2024",
        summary:
          "Chief Justice's direction on remote court sittings in civil and criminal cases, amended in 2024 to permit lawyers to participate in virtual hearings; complements C.I. 47's video-link provisions for evidence and judgment delivery.",
      },
    ],
  },
];

const PROCEDURAL_INSTRUMENTS = [
  {
    title: "High Court (Civil Procedure) Rules, 2004 (C.I. 47)",
    description:
      "The procedural code for High Court civil litigation, as amended by C.I. 87 (2014) and C.I. 133 (2020)",
    topics: ["Originating Process & Appearance", "Case Management & Pre-Trial", "Summary Judgment (Order 14)", "Enforcement & Costs (Order 74)"],
    url: "https://lawsghana.com/",
    source: "Laws Ghana",
  },
  {
    title: "Supreme Court Rules, 1996 (C.I. 16) & Court of Appeal Rules, 1997 (C.I. 19)",
    description:
      "Appellate procedure before the superior courts, including constitutional references and applications for leave",
    topics: ["Appeals & Leave to Appeal", "Constitutional References", "Records & Adoption of Proceedings", "Interlocutory Applications"],
    url: "https://lawsghana.com/",
    source: "Laws Ghana",
  },
  {
    title: "Alternative Dispute Resolution Act, 2010 (Act 798)",
    description:
      "Statutory framework for mediation and arbitration, including court-connected referrals and enforcement of awards",
    topics: ["Court-Connected Mediation", "Arbitration Agreements", "Settlement Agreements", "Recognition & Enforcement of Awards"],
    url: "https://lawsghana.com/",
    source: "Laws Ghana",
  },
  {
    title: "E-Justice & E-Judgment Platforms",
    description:
      "The Judicial Service's electronic case-management, filing and judgment-publication infrastructure",
    topics: ["E-Justice Case Management", "Electronic Filing", "Online Publication of Judgments", "Case Tracking"],
    url: "https://judicial.gov.gh/",
    source: "Judicial Service of Ghana",
  },
];

export default function PracticeDirectionPage() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 text-center md:px-8 md:py-12">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            Practice Direction
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Official practice directions, procedural guidelines, and court protocols issued by the 
            superior courts of Ghana to ensure efficient administration of justice.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">

      {/* Authority Notice */}
      <aside className="mb-12 rounded-xl border border-gold/30 bg-white p-6">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
          Issued by the Judiciary
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          On 8 April 2024 the Chief Justice launched the <span className="font-medium text-ink">LEADing Justice Initiative</span> — 
          Law, Ethics, Assets, Due Process and Digitalisation — and issued twelve practice directions 
          and administrative guidelines covering adjournments, ADR, costs, plea bargaining, jury trials 
          and registry operations. Practice Directions are issued pursuant to the constitutional and 
          statutory authority of the Chief Justice and the Rules of Court Committee; all legal 
          practitioners, litigants, and court users must comply. The directions listed here are current 
          to the best of our research — verify the latest position via the{" "}
          <Link href="https://judicial.gov.gh/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">
            Judicial Service of Ghana
          </Link>.
        </p>
      </aside>

      {/* Practice Directions by Court */}
      <div className="space-y-8">
        {PRACTICE_DIRECTIONS.map((courtGroup) => {
          const Icon = courtGroup.icon;
          return (
            <section
              key={courtGroup.court}
              className="rounded-2xl border border-line bg-white p-8 shadow-sm md:p-10"
            >
              <div className="mb-8 flex items-start gap-4">
                <div className="flex size-14 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/20">
                  <Icon className="size-7 text-gold" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-medium text-ink md:text-3xl">
                    {courtGroup.court}
                  </h2>
                  <p className="mt-1 font-label text-[11px] uppercase tracking-[0.08em] text-muted">
                    {courtGroup.directions.length} Active Direction{courtGroup.directions.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {courtGroup.directions.map((direction, idx) => (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
                  >
                    {/* Left colored accent bar */}
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                    
                    <div className="pl-7 pr-6 py-6">
                      {/* Reference and date */}
                      <p className="font-label text-[10px] font-medium uppercase tracking-[0.12em] text-gold">
                        {direction.ref} · {direction.date}
                      </p>

                      {/* Title */}
                      <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze">
                        {direction.title}
                      </h3>

                      {/* Summary */}
                      <p className="mt-3 text-[14px] leading-relaxed text-muted">
                        {direction.summary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Procedural Instruments */}
      <section className="mt-12">
        <h2 className="mb-6 font-display text-2xl font-medium text-ink md:text-3xl">
          Procedural Instruments & Guides
        </h2>
        <p className="mb-8 max-w-3xl text-[15px] leading-relaxed text-muted">
          The standing rules of court and statutory frameworks that the practice directions complement — 
          all freely available online.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          {PROCEDURAL_INSTRUMENTS.map((guide) => (
            <div
              key={guide.title}
              className="rounded-xl border border-line bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
            >
              <h3 className="font-display text-xl font-medium text-ink">
                {guide.title}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                {guide.description}
              </p>
              <ul className="mt-4 space-y-2">
                {guide.topics.map((topic) => (
                  <li key={topic} className="flex items-center gap-2 text-[13px] text-muted">
                    <span className="size-1.5 rounded-full bg-gold" />
                    {topic}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-between gap-4">
                <a
                  href={guide.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-gold transition-colors hover:text-ink"
                >
                  Read Full Text
                  <ExternalLink className="size-3" />
                </a>
                <span className="font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
                  Source · {guide.source}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Updates & Amendments */}
      <section className="mt-12 rounded-2xl border border-gold/20 bg-gradient-to-br from-paper to-paper-shade p-8 md:p-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink md:text-3xl">
              Stay Updated
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
              Practice Directions are updated periodically to reflect procedural improvements and 
              judicial policy. Track new directions and amendments through the official channels below.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link
                href="https://judicial.gov.gh/index.php/publications/news-publications"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-all hover:bg-ink-raise hover:shadow-lg"
              >
                Judiciary News & Publications
                <ExternalLink className="size-3.5" />
              </Link>
              <Link
                href="https://ghalii.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-md border border-ink/20 bg-white px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-all hover:border-gold hover:text-gold"
              >
                GhaLII — Free Ghana Law
                <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
