import Link from "next/link";
import { ExternalLink, BookOpen } from "lucide-react";

export const metadata = { title: "Case Reports" };

const COURT_CATEGORIES = [
  {
    title: "Supreme Court — Constitutional & Public Law",
    browseUrl: "https://ghalii.org/judgments/",
    browseLabel: "Browse Supreme Court Judgments on GhaLII",
    description:
      "Final appellate decisions and constitutional interpretation — the jurisprudence that shapes the 1992 Constitution in practice.",
    cases: [
      {
        title: "Tuffuor v. Attorney-General",
        citation: "[1980] GLR 637",
        year: "1980",
        summary:
          "Landmark on the assumption of the office of Chief Justice under a new constitutional order and on the purposive, liberal interpretation of constitutional provisions.",
        url: "https://www.judy.legal/case/tuffuor-v-attorney-general-eedd1",
        source: "judy.legal",
      },
      {
        title: "In re Akoto",
        citation: "[1961] GLR 523",
        year: "1961",
        summary:
          "Habeas corpus application for a person detained under the Preventive Detention Act, 1958. The Court held the detention not justiciable — the cautionary landmark that framed rights enforcement before 1992.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "New Patriotic Party v. Attorney-General (31st December case)",
        citation: "[1993-94] 2 GLR 35",
        year: "1993",
        summary:
          "Constitutionality of the statutory observance of 31st December as a public holiday commemorating the 1981 coup — a foundational Fourth Republic interpretation case.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Attorney-General v. Sallah",
        citation: "(1970) C.C. 54",
        year: "1970",
        summary:
          "The celebrated interpretation of transitional provisions of the 1969 Constitution, which also adopted the real-likelihood-of-bias test for judicial disqualification.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Bilson v. Apaloo",
        citation: "[1980] GLR 15",
        year: "1980",
        summary:
          "Disqualification of adjudicators on grounds of bias — the real-likelihood-of-bias test and its three exceptions (waiver, statutory authority, necessity).",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Republic v. High Court, Accra; Ex parte CHRAJ (Richard Anane, Interested Party)",
        citation: "[2007-2008] 1 SCGLR 213",
        year: "2007",
        summary:
          "Leading decision on the investigative mandate of the Commission on Human Rights and Administrative Justice (CHRAJ) in matters of alleged misconduct in high office.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
  {
    title: "Supreme Court — Civil Procedure, Evidence & Family",
    browseUrl: "https://ghalii.org/judgments/",
    browseLabel: "Browse Supreme Court Judgments on GhaLII",
    description:
      "Decisions on procedure, proof and family property that govern daily litigation practice under C.I. 47 and article 22(3).",
    cases: [
      {
        title: "Sam Jonah v. Duodu-Kumi",
        citation: "[2003-2004] SCGLR 50",
        year: "2003",
        summary:
          "The objective of Order 14 of the High Court (Civil Procedure) Rules, 2004 (C.I. 47): facilitating early conclusion where the defendant has no cogent defence.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Republic v. High Court, Accra; Ex parte Osafo",
        citation: "[2011] 2 SCGLR 966",
        year: "2011",
        summary:
          "Judgment on admission — a case-management technique that allows judgment based on a party's unequivocal admissions without a full trial.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Doris Naadu Nartey v. Christian Kumi",
        citation: "Supreme Court, Civil Appeal No. J4/20/2006",
        year: "2006",
        summary:
          "A person cannot be found liable by an order or judgment unless given fair notice of the proceeding; a judgment obtained without fair notice is void.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
      {
        title: "Gladys Mensah v. Stephen Mensah",
        citation: "[2012] 1 SCGLR 391",
        year: "2012",
        summary:
          "Equitable distribution of jointly acquired marital property under articles 22(3) and 33(5) of the 1992 Constitution — the leading matrimonial-property authority.",
        url: "https://africalegalassociates.com/wp-content/uploads/2023/06/GLADYS-MENSAH-VRS.-STEPHEN-MENSAH.pdf",
        source: "Africa Legal Associates (PDF)",
      },
      {
        title: "Amaniampong v. The Republic",
        citation: "[2014] GHASC 163 (SC, J3/10/2013)",
        year: "2014",
        summary:
          "Criminal appeal revisiting the celebrated sentencing guidance in Kwashie v. Republic and the significance of the appellant's admission of guilt.",
        url: "https://sheriahub.com/cases/gh/caselaw/amaniampong-vrs-republic-j3-10-of-2013-2014-ghasc-163-28-may-2014",
        source: "SheriaHub",
      },
    ],
  },
  {
    title: "Court of Appeal & High Court",
    browseUrl: "https://www.judy.legal/",
    browseLabel: "Search Court of Appeal & High Court Judgments on judy.legal",
    description:
      "Appellate and first-instance decisions that guide sentencing, bail and customary family practice in the trial courts.",
    cases: [
      {
        title: "Kwashie v. Republic",
        citation: "[1971] 1 GLR 488",
        year: "1971",
        summary:
          "The Court laid down the factors a court must weigh in determining the length of sentence — the classic Ghanaian sentencing authority, cited across every subsequent criminal appeal.",
        url: "https://www.judy.legal/",
        source: "judy.legal",
      },
      {
        title: "Frank Obeng v. The Republic",
        citation: "High Court, 2024",
        year: "2024",
        summary:
          "Recent first-instance guidance on bail pending appeal, applying article 14(6) of the 1992 Constitution and the Kwashie principles.",
        url: "https://superlawgh.com/judgements/frank-obeng-vs-the-republic/",
        source: "SuperLaw GH",
      },
      {
        title: "Neequaye and Another v. Okoe",
        citation: "High Court, Accra (Lutterodt J)",
        year: "—",
        summary:
          "Under customary law, control of the corpse of a deceased person vests in the wider family, who are responsible for a befitting funeral — the foundation for modern burial-dispute practice.",
        url: "https://ghalii.org/judgments/",
        source: "GhaLII",
      },
    ],
  },
];

const FREE_ARCHIVES = [
  {
    title: "GhaLII",
    description:
      "The Ghana Legal Information Institute — free judgments and legislation, published in partnership with the Judicial Service of Ghana.",
    url: "https://ghalii.org/",
  },
  {
    title: "judy.legal",
    description:
      "Free searchable repository of Ghanaian case law, including classic GLR-era decisions.",
    url: "https://www.judy.legal/",
  },
  {
    title: "Dennis Law Ghana",
    description:
      "Case previews and consolidated Ghanaian law, with extensive judgment coverage.",
    url: "https://www.dennislawgh.com/",
  },
  {
    title: "SheriaHub",
    description:
      "Open caselaw collection of Ghanaian judgments with full-text search.",
    url: "https://sheriahub.com/",
  },
  {
    title: "SuperLaw GH",
    description:
      "Free access to Ghanaian judgments and practical legal commentary.",
    url: "https://superlawgh.com/",
  },
  {
    title: "AfricanLII",
    description:
      "Pan-African open-access legal research platform aggregating judgments from across the continent.",
    url: "https://africanlii.org/",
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
            legal precedents, and judicial interpretations that shape Ghanaian law — each entry 
            linked to a free full-text source.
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
                  Citations follow the standard Ghana Law Reports (GLR) and Supreme Court of Ghana Law 
                  Reports (SCGLR) format. Full texts of Ghanaian judgments are freely available through{" "}
                  <Link href="https://ghalii.org/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">GhaLII</Link>{" "}
                  (the Judicial Service's free-access partner),{" "}
                  <Link href="https://www.judy.legal/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">judy.legal</Link>,{" "}
                  <Link href="https://sheriahub.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">SheriaHub</Link> and{" "}
                  <Link href="https://superlawgh.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold/40 underline-offset-2 hover:text-gold">SuperLaw GH</Link>.
                  Official print reports are published by the Council for Law Reporting.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Case Categories */}
        <div className="space-y-12">
          {COURT_CATEGORIES.map((category) => (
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
                        <div className="flex items-center justify-between gap-4">
                          <a
                            href={caseItem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 font-label text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition-colors hover:text-gold"
                          >
                            Read Full Case
                            <ExternalLink className="size-3" strokeWidth={2} />
                          </a>
                          <span className="font-label text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                            Source · {caseItem.source}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-10 text-center">
                  <a
                    href={category.browseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/btn inline-flex h-14 items-center gap-3 rounded-xl border border-line/50 bg-gradient-to-br from-white to-paper px-8 font-label text-[12px] font-medium uppercase tracking-[0.1em] text-ink shadow-lg shadow-ink/5 transition-all hover:border-gold/50 hover:shadow-xl hover:shadow-gold/10"
                  >
                    {category.browseLabel}
                    <ExternalLink className="size-4 transition-transform group-hover/btn:translate-x-1" strokeWidth={2} />
                  </a>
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
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">
              Free online archives where the full text of Ghanaian judgments can be read, searched 
              and downloaded.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FREE_ARCHIVES.map((resource) => (
                <a
                  key={resource.title}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/resource overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition-all hover:bg-white/10"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-normal text-white">
                      {resource.title}
                    </h3>
                    <ExternalLink className="mt-1 size-4 shrink-0 text-gold-bright transition-colors group-hover/resource:text-white" />
                  </div>
                  <p className="mt-3 font-sans text-[14px] leading-relaxed text-white/70">
                    {resource.description}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
