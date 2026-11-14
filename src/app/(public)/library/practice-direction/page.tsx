import Link from "next/link";
import { ArrowRight, Download, FileText, Gavel, Scale } from "lucide-react";

export const metadata = { title: "Practice Direction" };

const PRACTICE_DIRECTIONS = [
  {
    court: "Supreme Court",
    icon: Gavel,
    directions: [
      {
        title: "Practice Direction on Electronic Filing",
        ref: "SC/PD/01/2023",
        date: "January 2023",
        summary: "Guidelines for electronic submission of documents and court processes to the Supreme Court Registry.",
      },
      {
        title: "Practice Direction on Case Management",
        ref: "SC/PD/02/2022",
        date: "March 2022",
        summary: "Procedures for case management conferences and timelines for appellate proceedings.",
      },
      {
        title: "Practice Direction on Constitutional References",
        ref: "SC/PD/03/2021",
        date: "November 2021",
        summary: "Special procedures for constitutional interpretation and reference matters.",
      },
    ],
  },
  {
    court: "Court of Appeal",
    icon: FileText,
    directions: [
      {
        title: "Practice Direction on Appeals",
        ref: "CA/PD/01/2023",
        date: "February 2023",
        summary: "Comprehensive guidelines for filing and prosecuting appeals from the High Court.",
      },
      {
        title: "Practice Direction on Motion Practice",
        ref: "CA/PD/02/2022",
        date: "July 2022",
        summary: "Rules governing interlocutory applications and motions before the Court of Appeal.",
      },
      {
        title: "Practice Direction on Record of Proceedings",
        ref: "CA/PD/03/2022",
        date: "May 2022",
        summary: "Requirements for compilation and transmission of records from lower courts.",
      },
    ],
  },
  {
    court: "High Court",
    icon: Scale,
    directions: [
      {
        title: "Practice Direction on Pre-Trial Applications",
        ref: "HC/PD/01/2023",
        date: "April 2023",
        summary: "Guidelines for case management and pre-trial conferences in civil matters.",
      },
      {
        title: "Practice Direction on Alternative Dispute Resolution",
        ref: "HC/PD/02/2023",
        date: "January 2023",
        summary: "Court-connected mediation and settlement conference procedures.",
      },
      {
        title: "Practice Direction on Fast Track Procedure",
        ref: "HC/PD/03/2022",
        date: "September 2022",
        summary: "Expedited procedure for commercial and financial crimes cases.",
      },
      {
        title: "Practice Direction on Virtual Hearings",
        ref: "HC/PD/04/2021",
        date: "December 2021",
        summary: "Protocol for conducting remote hearings and virtual court proceedings.",
      },
    ],
  },
];

const PROCEDURAL_GUIDES = [
  {
    title: "Filing Procedures",
    description: "Step-by-step guide to document filing and service requirements",
    topics: ["Document Preparation", "Filing Fees", "Service of Process", "Time Limits"],
  },
  {
    title: "Court Etiquette",
    description: "Professional conduct and courtroom behavior standards",
    topics: ["Dress Code", "Forms of Address", "Court Protocol", "Professional Courtesy"],
  },
  {
    title: "Motion Practice",
    description: "Guidelines for preparing and arguing motions",
    topics: ["Notice Requirements", "Supporting Affidavits", "Oral Arguments", "Rulings"],
  },
  {
    title: "Electronic Systems",
    description: "Using digital filing and case management platforms",
    topics: ["E-Filing Portal", "Document Format", "Technical Support", "Access Codes"],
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
          Practice Directions are issued pursuant to the constitutional and statutory authority of the 
          Chief Justice and Rules of Court Committee. All legal practitioners, litigants, and court users 
          must comply with these directions. Failure to comply may result in sanctions or dismissal of proceedings.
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
                    {courtGroup.directions.length} Active Directions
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

                      {/* Divider */}
                      <div className="my-5 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                      {/* Actions */}
                      <div className="flex items-center gap-4">
                        <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:text-gold">
                          View Full Text
                          <ArrowRight className="size-3" />
                        </button>
                        <button className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition-colors hover:text-gold">
                          <Download className="size-3" />
                          PDF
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

      {/* Procedural Guides */}
      <section className="mt-12">
        <h2 className="mb-6 font-display text-2xl font-medium text-ink md:text-3xl">
          Procedural Guides
        </h2>
        <p className="mb-8 max-w-3xl text-[15px] leading-relaxed text-muted">
          Comprehensive guides to court procedures, filing requirements, and best practices for legal professionals.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          {PROCEDURAL_GUIDES.map((guide) => (
            <div
              key={guide.title}
              className="rounded-xl border border-line bg-white p-6"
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
              <button className="mt-4 inline-flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-gold transition-colors hover:text-ink">
                Read Guide
                <ArrowRight className="size-3" />
              </button>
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
              judicial policy. Subscribe to receive notifications of new directions and amendments.
            </p>
            <button className="mt-6 inline-flex h-12 items-center gap-2 rounded-md bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-all hover:bg-ink-raise hover:shadow-lg">
              Subscribe to Updates
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}
