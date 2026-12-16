/**
 * Public "File a case online" page (§4) — explains the filing-assistant
 * service, lists the active case types with their statutory fees and
 * required documents, and links into the application wizard.
 */
import Link from "next/link";
import { listCaseTypes } from "@/lib/queries/services";
import { getSessionUser } from "@/lib/auth";
import { formatGhs } from "@/lib/constants";

export const metadata = { title: "File a case online - eJustice Ghana" };

export default async function CaseFilingPage() {
  const [user, caseTypes] = await Promise.all([getSessionUser(), listCaseTypes(true)]);

  /* Signed-in clients go straight to the wizard; visitors sign in first. */
  const applyHref = (id: string) =>
    user
      ? `/portal/apply?caseType=${id}`
      : `/signin?next=${encodeURIComponent(`/portal/apply?caseType=${id}`)}`;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-bronze via-bronze-deep to-ink-deep pt-28 md:pt-32">
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-10 text-center md:px-8 md:py-14">
          <h1 className="font-display text-[42px] font-medium leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
            File a case online
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-white/75">
            Choose a case type, complete the form online and our staff review, prepare
            and file the matter at the court on your behalf — no office visit required.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

        {/* How the service works */}
        <section className="grid gap-4 md:grid-cols-5">
          {[
            ["1", "Choose a case type", "Pick the matter that fits your situation below."],
            ["2", "Complete the form", "Fill in your details and upload the required documents."],
            ["3", "Staff review", "Our case processing team checks the application and may request more information."],
            ["4", "Pay the fees", "Statutory court fees and the service charge are collected via PayBay."],
            ["5", "We file and update you", "The matter is filed at the court and you can follow every step in your portal."],
          ].map(([n, title, body]) => (
            <div key={n} className="rounded-xl border border-line bg-white p-5 shadow-sm">
              <span className="flex size-8 items-center justify-center rounded-full bg-gold/15 font-label text-[13px] font-medium text-[#8a6d33] ring-1 ring-gold/30">
                {n}
              </span>
              <h2 className="mt-3 font-display text-[16px] font-medium text-ink">{title}</h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </section>

        {/* Important boundary note */}
        <div className="mt-8 rounded-xl border border-gold/40 bg-gold/10 px-6 py-4">
          <p className="text-[14.5px] leading-relaxed text-[#8a6d33]">
            An application to eJustice Ghana is not yet a court case — the matter
            officially exists once the court accepts the filing. Statutory fees are
            based on the Civil Proceedings (Fees and Allowances) (Amendment) Rules,
            2014 (C.I. 86), in force from 26 February 2015; the registry may apply
            the schedule differently, so check the official{" "}
            <Link
              href="/resources/fees"
              className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              C.I. 86 fee schedule and calculator
            </Link>
            .
          </p>
        </div>

        {/* Official references */}
        <div className="mt-4 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-2">
          <div>
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
              Official court fees
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
              Search the full C.I. 86 schedule across the District, Circuit, High,
              Commercial, Court of Appeal and Supreme Court, or estimate the writ
              fee with the calculator.
            </p>
            <Link
              href="/resources/fees"
              className="mt-2 inline-flex text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              Court fees &amp; allowances (C.I. 86)
            </Link>
          </div>
          <div>
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-gold">
              Official Judicial Service forms
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
              Download the forms published by the Judicial Service of Ghana,
              including High Court civil forms and Domestic Violence (L.I. 2237)
              forms.
            </p>
            <Link
              href="/resources/e-forms"
              className="mt-2 inline-flex text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
            >
              Judicial Service e-forms
            </Link>
          </div>
        </div>

        {/* Case types */}
        <section className="mt-12">
          <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
            Available case types
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            Fees shown are the statutory court filing fee plus the eJustice Ghana
            service charge. You will see the full breakdown before you pay.
          </p>

          {caseTypes.length === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-line bg-white/60 px-8 py-12 text-center text-sm text-muted">
              No case types are open for online applications at the moment. Please check
              back soon or contact our office.
            </p>
          ) : (
            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {caseTypes.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-col rounded-xl border border-line bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg hover:shadow-ink/5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20">
                      {t.category}
                    </span>
                    {t.applicableCourt && (
                      <span className="text-[12.5px] text-muted">{t.applicableCourt}</span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-xl font-medium leading-snug text-ink">
                    {t.name}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{t.description}</p>

                  <dl className="mt-5 space-y-1.5 rounded-lg bg-paper px-4 py-3 text-[14px]">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted">Statutory filing fee</dt>
                      <dd className="font-medium text-ink">{formatGhs(t.statutoryFee)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted">Service charge</dt>
                      <dd className="font-medium text-ink">{formatGhs(t.serviceCharge)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-t border-line pt-1.5">
                      <dt className="font-medium text-ink">Total</dt>
                      <dd className="font-display text-[16px] font-medium text-ink">
                        {formatGhs(t.statutoryFee + t.serviceCharge)}
                      </dd>
                    </div>
                  </dl>

                  {t.requiredDocuments.length > 0 && (
                    <div className="mt-5">
                      <p className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                        Required documents
                      </p>
                      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[13.5px] leading-relaxed text-muted">
                        {t.requiredDocuments.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-auto pt-6">
                    <Link
                      href={applyHref(t.id)}
                      className="inline-flex h-11 items-center justify-center rounded-lg bg-bronze px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
                    >
                      Start application
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* What happens after you submit */}
        <section className="mt-14 rounded-xl border border-line bg-white p-7 shadow-sm md:p-9">
          <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
            What happens after you submit
          </h2>
          <ol className="mt-6 flex list-decimal flex-col gap-3 pl-5 text-[14.5px] leading-relaxed text-muted">
            <li>You receive an application reference (EGA-…) and can track progress in your portal.</li>
            <li>A case processing officer reviews your application and documents.</li>
            <li>If something is missing, you are asked for additional information right in the portal.</li>
            <li>Once the review is complete you pay the statutory fee and service charge via PayBay.</li>
            <li>Our staff file the matter at the court; your portal shows the official court reference when it exists.</li>
            <li>You are notified at every step, and can message our support team about the application at any time.</li>
          </ol>
          <p className="mt-6 border-l-2 border-gold bg-paper px-4 py-3 text-[13.5px] leading-relaxed text-muted">
            Need help choosing a case type or preparing your documents? Ask Denning,
            our AI assistant, available in the portal to answer questions about the process.
          </p>
        </section>
      </div>
    </>
  );
}
