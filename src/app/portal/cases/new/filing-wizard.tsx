"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  claimantSchema,
  defendantSchema,
  claimDetailsSchema,
  acceptedMimeTypes,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  UPLOAD_TOO_LARGE_MESSAGE,
} from "@/lib/validation";
import { submitFilingAction } from "@/app/actions/case-actions";
import { MVP_CASE_TYPE_LABEL } from "@/lib/constants";
import { fmtAmount } from "@/lib/format";
import { Steps } from "@/components/ui/steps";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CourtOption {
  id: string;
  name: string;
  type: string;
  region: string;
}

/** Level order, highest first, for grouped court pickers. */
const LEVEL_ORDER = [
  "Supreme Court",
  "Court of Appeal",
  "High Court",
  "Circuit Court",
  "District Court",
];

/** Display label for each level group; District Court = Magistrate Court. */
const LEVEL_GROUP_LABEL: Record<string, string> = {
  "Supreme Court": "Supreme Court",
  "Court of Appeal": "Court of Appeal",
  "High Court": "High Court",
  "Circuit Court": "Circuit Court",
  "District Court": "Magistrate / District Courts",
};

interface Props {
  courts: CourtOption[];
  userDefault: { fullName: string; email: string; phone: string };
}

const STEPS = ["Parties", "Claim", "Documents", "Review"] as const;

type Errors = Record<string, string>;

export function FilingWizard({ courts, userDefault }: Props) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    reference: string;
    court: string;
    caseId: string;
    documentError?: string;
  } | null>(null);
  const submittingRef = useRef(false);

  const [claimant, setClaimant] = useState({
    fullName: userDefault.fullName,
    email: userDefault.email,
    phone: userDefault.phone,
    address: "",
  });
  const [defendant, setDefendant] = useState({ fullName: "", address: "", email: "" });
  const [claim, setClaim] = useState({
    courtId: "",
    title: "",
    amountClaimed: "",
    description: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [docKind, setDocKind] = useState("pleadings");
  const [regionFilter, setRegionFilter] = useState<string>("all");

  const court = courts.find((c) => c.id === claim.courtId);

  const regions = useMemo(
    () => Array.from(new Set(courts.map((c) => c.region))).sort((a, b) => a.localeCompare(b)),
    [courts],
  );
  const regionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of courts) counts.set(c.region, (counts.get(c.region) ?? 0) + 1);
    return counts;
  }, [courts]);
  const visibleCourts = useMemo(
    () => (regionFilter === "all" ? courts : courts.filter((c) => c.region === regionFilter)),
    [courts, regionFilter],
  );

  function changeRegion(next: string) {
    setRegionFilter(next);
    // Never leave a hidden selection in another region.
    if (claim.courtId && next !== "all") {
      const selected = courts.find((c) => c.id === claim.courtId);
      if (selected && selected.region !== next) {
        setClaim((prev) => ({ ...prev, courtId: "" }));
      }
    }
  }

  function validate(upto: number): boolean {
    const errs: Errors = {};
    if (upto >= 0) {
      const r = claimantSchema.safeParse(claimant);
      if (!r.success) merge(r.error);
      const rd = defendantSchema.safeParse(defendant);
      if (!rd.success) merge(rd.error);
    }
    if (upto >= 1) {
      const r = claimDetailsSchema.safeParse(claim);
      if (!r.success) merge(r.error);
    }
    function merge(e: { issues: readonly { path: PropertyKey[]; message: string }[] }) {
      for (const i of e.issues) errs[`${i.path.map(String).join(".")}`] = i.message;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (submittingRef.current) return;
    if (!validate(1)) {
      setStep(1);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      // The optional document travels with the filing so the whole
      // submission succeeds (or fails) in one server action call.
      const result = await submitFilingAction({
        claimant,
        defendant,
        claim,
        document: file
          ? { name: docName || file.name, kind: docKind, file }
          : null,
      });
      if (!result.ok) {
        const fieldMessage = result.fieldErrors
          ? Object.values(result.fieldErrors)[0]
          : undefined;
        setSubmitError(
          fieldMessage ??
            result.error ??
            "The filing could not be submitted. Try again.",
        );
        if (result.fieldErrors?.file) setStep(2);
        return;
      }
      setReceipt({
        reference: result.values?.reference ?? "",
        court: result.values?.court ?? "",
        caseId: result.values?.caseId ?? "",
        documentError: result.values?.documentError,
      });
    } catch (error) {
      console.error("Filing submission failed:", error);
      const message = error instanceof Error ? error.message : "";
      setSubmitError(
        /unexpected response|413|too large|body exceeded/i.test(message)
          ? `The filing request was too large. Attachments must be ${MAX_UPLOAD_LABEL} or smaller — remove the attachment or choose a smaller file and try again.`
          : "The filing could not be submitted. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (receipt) {
    return <Receipt {...receipt} />;
  }

  return (
    <div className="flex flex-col gap-8">
      <Steps steps={[...STEPS]} current={step} />

      {step === 0 && (
        <Section title="Parties to the claim" intro="Who is claiming, and who is the claim against.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Your full name" htmlFor="c-name" required error={errors.fullName}>
              <Input id="c-name" value={claimant.fullName} onChange={(e) => setClaimant({ ...claimant, fullName: e.target.value })} />
            </Field>
            <Field label="Your email" htmlFor="c-email" required error={errors.email}>
              <Input id="c-email" type="email" value={claimant.email} onChange={(e) => setClaimant({ ...claimant, email: e.target.value })} />
            </Field>
            <Field label="Your phone" htmlFor="c-phone" required error={errors.phone}>
              <Input id="c-phone" value={claimant.phone} onChange={(e) => setClaimant({ ...claimant, phone: e.target.value })} />
            </Field>
            <Field label="Your address" htmlFor="c-address" required error={errors.address} className="sm:col-span-2">
              <Input id="c-address" value={claimant.address} onChange={(e) => setClaimant({ ...claimant, address: e.target.value })} />
            </Field>
            <Field label="Defendant full name" htmlFor="d-name" required error={errors["fullName"]} hint="The person or organisation the claim is against.">
              <Input id="d-name" value={defendant.fullName} onChange={(e) => setDefendant({ ...defendant, fullName: e.target.value })} />
            </Field>
            <Field label="Defendant email (if known)" htmlFor="d-email" error={errors.email || errors["email"]}>
              <Input id="d-email" type="email" value={defendant.email} onChange={(e) => setDefendant({ ...defendant, email: e.target.value })} />
            </Field>
            <Field label="Defendant address" htmlFor="d-address" required error={errors["0.address"] || errors.address} className="sm:col-span-2">
              <Input id="d-address" value={defendant.address} onChange={(e) => setDefendant({ ...defendant, address: e.target.value })} />
            </Field>
          </div>
        </Section>
      )}

      {step === 1 && (
        <Section title="Claim details" intro={`${MVP_CASE_TYPE_LABEL}. Choose the court handling your matter.`}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Filter by region"
              htmlFor="cl-region"
              hint={`All ${courts.length} courts across ${regions.length} regions are listed. Filter to narrow the picker.`}
              className="sm:col-span-2"
            >
              <Select id="cl-region" value={regionFilter} onChange={(e) => changeRegion(e.target.value)}>
                <option value="all">All regions — {courts.length} courts</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region} — {regionCounts.get(region) ?? 0} courts
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Court"
              htmlFor="cl-court"
              required
              error={errors.courtId}
              hint={`Showing ${visibleCourts.length} of ${courts.length} courts.`}
              className="sm:col-span-2"
            >
              <Select id="cl-court" value={claim.courtId} onChange={(e) => setClaim({ ...claim, courtId: e.target.value })}>
                <option value="">Choose a court…</option>
                {LEVEL_ORDER.map((level) => {
                  const group = visibleCourts
                    .filter((c) => c.type === level)
                    .sort(
                      (a, b) =>
                        a.region.localeCompare(b.region) || a.name.localeCompare(b.name),
                    );
                  if (group.length === 0) return null;
                  return (
                    <optgroup key={level} label={LEVEL_GROUP_LABEL[level] ?? level}>
                      {group.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {c.region}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
                {/* Any level added later still appears instead of vanishing. */}
                {visibleCourts
                  .filter((c) => !LEVEL_ORDER.includes(c.type))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.type}, {c.region}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Claim title" htmlFor="cl-title" required error={errors.title} hint="A short summary, e.g. “Payment of outstanding invoice”." className="sm:col-span-2">
              <Input id="cl-title" value={claim.title} onChange={(e) => setClaim({ ...claim, title: e.target.value })} />
            </Field>
            <Field label="Amount claimed (GH₵)" htmlFor="cl-amount" required error={errors.amountClaimed}>
              <Input id="cl-amount" type="number" min="1" step="0.01" value={claim.amountClaimed} onChange={(e) => setClaim({ ...claim, amountClaimed: e.target.value })} />
            </Field>
            <Field
              label="What happened?"
              htmlFor="cl-desc"
              required
              error={errors.description}
              hint="Describe the claim in plain language (40+ characters). You can add supporting documents next."
              className="sm:col-span-2"
            >
              <Textarea id="cl-desc" value={claim.description} onChange={(e) => setClaim({ ...claim, description: e.target.value })} />
            </Field>
          </div>
        </Section>
      )}

      {step === 2 && (
        <Section title="Supporting documents (optional)" intro={`Attach one document now, or add more later from the case workspace. Allowed: PDF, JPG, PNG, DOC/DOCX up to ${MAX_UPLOAD_LABEL}.`}>
          {file ? (
            <div className="rounded-md border border-line bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[15px] font-medium text-ink">{file.name}</p>
                <Button variant="secondary" size="sm" onClick={() => { setFile(null); setDocName(""); }}>
                  Remove
                </Button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Document name" htmlFor="doc-name" hint="How it will appear in the case file.">
                  <Input id="doc-name" value={docName} onChange={(e) => setDocName(e.target.value)} placeholder={file.name} />
                </Field>
                <Field label="Category" htmlFor="doc-kind">
                  <Select id="doc-kind" value={docKind} onChange={(e) => setDocKind(e.target.value)}>
                    <option value="pleadings">Pleadings</option>
                    <option value="evidence">Evidence</option>
                    <option value="correspondence">Correspondence</option>
                    <option value="other">Other</option>
                  </Select>
                </Field>
              </div>
            </div>
          ) : (
            <label
              htmlFor="doc-file"
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line bg-white px-8 py-10 text-center",
                "hover:border-ink/40",
              )}
            >
              <span className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Choose a file
              </span>
              <span className="text-sm text-muted">PDF, JPG, PNG, DOC/DOCX — max {MAX_UPLOAD_LABEL}</span>
              <input
                id="doc-file"
                type="file"
                className="sr-only"
                accept={acceptedMimeTypes.join(",")}
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f && f.size > MAX_UPLOAD_BYTES) {
                    setErrors({ file: UPLOAD_TOO_LARGE_MESSAGE });
                    return;
                  }
                  setFile(f);
                  setErrors({});
                }}
              />
              {errors.file && <p className="text-[13px] font-medium text-danger" role="alert">{errors.file}</p>}
            </label>
          )}
        </Section>
      )}

      {step === 3 && (
        <Section title="Review and submit" intro="Check every detail before submitting. A registrar will review the filing.">
          <dl className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
            {(court && (
              <Row label="Court" value={`${court.name} — ${court.type}, ${court.region}`} />
            )) ?? <Row label="Court" value="Not chosen" />}
            <Row label="Claim title" value={claim.title} />
            <Row label="Amount claimed" value={fmtAmount(Number(claim.amountClaimed) || 0)} />
            <Row label="Claimant" value={[claimant.fullName, claimant.address, claimant.email].filter(Boolean).join(", ")} />
            <Row label="Defendant" value={[defendant.fullName, defendant.address].filter(Boolean).join(", ")} />
            <Row label="Description" value={claim.description} />
            {file && <Row label="Document" value={docName || file.name} />}
          </dl>
          {submitError && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
              {submitError}
            </p>
          )}
          <p className="border-l-2 border-gold bg-white/70 px-4 py-3 text-[13.5px] leading-relaxed text-muted">
            By submitting, you confirm the details are true to the best of your knowledge.
          </p>
        </Section>
      )}

      {/* Wizard nav */}
      <div className="flex items-center justify-between border-t border-line pt-6">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || submitting}>
          Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => { if (validate(step)) setStep((s) => s + 1); }}>Continue</Button>
        ) : (
          <Button variant="gold" size="lg" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit filing"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Section({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-2xl font-medium text-ink">{title}</h2>
      <p className="mt-1.5 max-w-xl text-[14.5px] leading-relaxed text-muted">{intro}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-line px-5 py-3.5 last:border-b-0 sm:grid-cols-[10rem_1fr]">
      <dt className="font-label text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="text-[14.5px] leading-relaxed text-ink">{value}</dd>
    </div>
  );
}

function Receipt({
  reference,
  court,
  caseId,
  documentError,
}: {
  reference: string;
  court: string;
  caseId: string;
  documentError?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center">
      <Badge tone="success">Filing received</Badge>
      <div>
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
          Submission reference
        </p>
        <p className="mt-3 font-serif text-[34px] font-medium tracking-wide text-ink">
          {reference}
        </p>
        <p className="mt-2 text-[15px] text-muted">Filed at {court}</p>
      </div>
      {documentError && (
        <p
          className="w-full max-w-md rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-left text-sm text-ink"
          role="status"
        >
          {documentError}
        </p>
      )}
      <div className="w-full max-w-md rounded-lg border border-line bg-white p-6 text-left">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
          What happens next
        </p>
        <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[14.5px] leading-relaxed text-muted">
          <li>A registrar at the court reviews your filing.</li>
          <li>You will receive a notification when it is accepted, corrected or rejected.</li>
          <li>You can add supporting documents from the case workspace at any time during review.</li>
        </ol>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href={`/portal/cases/${caseId}`}
          className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
        >
          Open case workspace
        </Link>
        <Link href="/portal" className="inline-flex h-10 items-center rounded-md border border-ink/25 bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
