"use client";

/**
 * Application wizard (§2) — five guided steps: case type, applicant
 * details, case details, documents and review. Documents collected in
 * the wizard are uploaded to the created application after submission
 * so the wizard stays stateless between steps.
 */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CaseTypeConfig } from "@/lib/types";
import { submitApplicationAction, uploadApplicationDocumentAction } from "@/app/actions/application-actions";
import {
  acceptedMimeTypes,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  UPLOAD_TOO_LARGE_MESSAGE,
} from "@/lib/validation";
import { formatGhs } from "@/lib/constants";
import { Steps } from "@/components/ui/steps";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STEPS = ["Case type", "Your information", "Case details", "Documents", "Review"] as const;

type Errors = Record<string, string>;

interface DocSlot {
  key: string;
  /** Which required document this satisfies ("" for extra documents). */
  requirement: string;
  label: string;
  file: File | null;
}

interface Props {
  caseTypes: CaseTypeConfig[];
  preselectedId?: string;
  userDefault: { fullName: string; email: string; phone: string };
}

export function ApplicationWizard({ caseTypes, preselectedId, userDefault }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [pendingApplicationId, setPendingApplicationId] = useState<string | null>(null);

  const [selectedTypeId, setSelectedTypeId] = useState(preselectedId ?? "");
  const caseType = caseTypes.find((t) => t.id === selectedTypeId);

  const [applicant, setApplicant] = useState({
    fullName: userDefault.fullName,
    email: userDefault.email,
    phone: userDefault.phone,
    address: "",
  });
  const [hasOpposing, setHasOpposing] = useState(false);
  const [opposing, setOpposing] = useState({ fullName: "", address: "", phone: "", email: "" });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});

  const [slots, setSlots] = useState<DocSlot[]>(() => {
    const initial = preselectedId ? caseTypes.find((t) => t.id === preselectedId) : undefined;
    return initial
      ? initial.requiredDocuments.map((req, i) => ({ key: `req-${i}`, requirement: req, label: req, file: null }))
      : [];
  });

  function selectType(id: string) {
    if (id === selectedTypeId) return;
    setSelectedTypeId(id);
    const type = caseTypes.find((t) => t.id === id);
    if (type) {
      /* Rebuild document slots for the new case type, keeping any
       * files already attached to a matching requirement. */
      setSlots((prev) => {
        const byReq = new Map(prev.filter((s) => s.requirement).map((s) => [s.requirement, s.file]));
        const reqSlots: DocSlot[] = type.requiredDocuments.map((req, i) => ({
          key: `req-${i}`,
          requirement: req,
          label: req,
          file: byReq.get(req) ?? null,
        }));
        return [...reqSlots, ...prev.filter((s) => s.key.startsWith("extra-"))];
      });
      setExtra(() => {
        const next: Record<string, string> = {};
        for (const f of type.requiredInfo) next[f.key] = "";
        return next;
      });
    }
  }

  function setSlot(key: string, patch: Partial<DocSlot>) {
    setSlots((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }

  function validate(upto: number): boolean {
    const errs: Errors = {};
    if (upto >= 0 && !selectedTypeId) errs.caseTypeId = "Choose a case type.";
    if (upto >= 1) {
      if (applicant.fullName.trim().length < 3) errs["applicant.fullName"] = "Enter your full name.";
      if (!/^\S+@\S+\.\S+$/.test(applicant.email.trim())) errs["applicant.email"] = "Enter a valid email address.";
      if (!/^[0+][0-9 ()-]{6,20}$/.test(applicant.phone.trim())) errs["applicant.phone"] = "Enter a valid phone number.";
      if (applicant.address.trim().length < 5) errs["applicant.address"] = "Enter your address.";
      if (hasOpposing) {
        if (opposing.fullName.trim().length < 3) errs["opposing.fullName"] = "Enter the other party's full name.";
        if (opposing.address.trim().length < 5) errs["opposing.address"] = "Enter the other party's address.";
      }
    }
    if (upto >= 2) {
      if (title.trim().length < 8) errs.title = "Give the matter a short title.";
      if (description.trim().length < 40) errs.description = "Describe the matter in 40 characters or more.";
      for (const f of caseType?.requiredInfo ?? []) {
        if (f.required && !(extra[f.key] ?? "").trim()) {
          errs[`extra.${f.key}`] = `“${f.label}” is required.`;
        }
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validate(2)) {
      setStep(2);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitApplicationAction({
        caseTypeId: selectedTypeId,
        applicant,
        opposingParty: hasOpposing ? opposing : undefined,
        title,
        description,
        extraInfo: extra,
      });
      if (!result.ok) {
        setSubmitError(result.error ?? "The application could not be submitted. Try again.");
        if (result.fieldErrors) setErrors(result.fieldErrors);
        return;
      }
      const applicationId = result.values?.applicationId ?? "";
      /* Upload the documents collected in step 4 — failures are
       * non-fatal: the client can retry from the application page. */
      let uploaded = 0;
      const failed: string[] = [];
      const withFiles = slots.filter((s) => s.file);
      for (const slot of withFiles) {
        if (!slot.file) continue;
        const fd = new FormData();
        fd.set("applicationId", applicationId);
        fd.set("name", slot.label || slot.file.name);
        if (slot.requirement) fd.set("requirement", slot.requirement);
        fd.set("category", "client");
        fd.set("file", slot.file);
        const res = await uploadApplicationDocumentAction(fd);
        if (res.ok) uploaded += 1;
        else failed.push(slot.label);
      }
      if (failed.length > 0) {
        setPendingApplicationId(applicationId);
        setUploadNote(
          `${uploaded} of ${withFiles.length} documents uploaded. The following could not be uploaded: ${failed.join(", ")}. You can upload them later from the application page.`,
        );
        return; // stay on the wizard; the note panel offers "Continue"
      }
      router.push(`/portal/applications/${applicationId}?submitted=1`);
    } finally {
      setSubmitting(false);
    }
  }

  const uploading = submitting && step === STEPS.length - 1;

  return (
    <div className="flex flex-col gap-8">
      <Steps steps={[...STEPS]} current={step} />

      {step === 0 && (
        <Section title="Choose a case type" intro="Pick the matter that fits your situation. Fees are shown before you pay.">
          {caseTypes.length === 0 ? (
            <p className="rounded-md border border-line bg-white px-5 py-4 text-sm text-muted">
              No case types are open for applications at the moment.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {caseTypes.map((t) => {
                const active = t.id === selectedTypeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectType(t.id)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-lg border bg-white p-5 text-left transition-colors",
                      active ? "border-ink ring-2 ring-ink/10" : "border-line hover:border-ink/40",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="gold">{t.category}</Badge>
                      <span className="text-[12.5px] text-muted">{t.applicableCourt}</span>
                    </div>
                    <p className="mt-2.5 font-display text-[17px] font-medium text-ink">{t.name}</p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{t.description}</p>
                    <p className="mt-3 text-[13.5px] text-muted">
                      Statutory fee {formatGhs(t.statutoryFee)} + service charge {formatGhs(t.serviceCharge)} ={" "}
                      <span className="font-medium text-ink">{formatGhs(t.statutoryFee + t.serviceCharge)}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          )}
          {errors.caseTypeId && <p className="text-[13px] font-medium text-danger" role="alert">{errors.caseTypeId}</p>}
        </Section>
      )}

      {step === 1 && (
        <Section title="Your information" intro="Who is applying. Prefilled from your profile where available.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="a-name" required error={errors["applicant.fullName"]}>
              <Input id="a-name" value={applicant.fullName} onChange={(e) => setApplicant({ ...applicant, fullName: e.target.value })} />
            </Field>
            <Field label="Email" htmlFor="a-email" required error={errors["applicant.email"]}>
              <Input id="a-email" type="email" value={applicant.email} onChange={(e) => setApplicant({ ...applicant, email: e.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="a-phone" required error={errors["applicant.phone"]}>
              <Input id="a-phone" value={applicant.phone} onChange={(e) => setApplicant({ ...applicant, phone: e.target.value })} />
            </Field>
            <Field label="Address" htmlFor="a-address" required error={errors["applicant.address"]}>
              <Input id="a-address" value={applicant.address} onChange={(e) => setApplicant({ ...applicant, address: e.target.value })} />
            </Field>
          </div>

          <label className="mt-6 flex items-center gap-2.5 text-[14.5px] text-ink">
            <input
              type="checkbox"
              checked={hasOpposing}
              onChange={(e) => setHasOpposing(e.target.checked)}
              className="size-4 rounded border-line accent-[#0b1f3a]"
            />
            Does this application involve another party?
          </label>

          {hasOpposing && (
            <div className="mt-4 grid gap-5 rounded-lg border border-line bg-white p-5 sm:grid-cols-2">
              <Field label="Other party's full name" htmlFor="o-name" required error={errors["opposing.fullName"]}>
                <Input id="o-name" value={opposing.fullName} onChange={(e) => setOpposing({ ...opposing, fullName: e.target.value })} />
              </Field>
              <Field label="Other party's address" htmlFor="o-address" required error={errors["opposing.address"]}>
                <Input id="o-address" value={opposing.address} onChange={(e) => setOpposing({ ...opposing, address: e.target.value })} />
              </Field>
              <Field label="Other party's phone (if known)" htmlFor="o-phone">
                <Input id="o-phone" value={opposing.phone} onChange={(e) => setOpposing({ ...opposing, phone: e.target.value })} />
              </Field>
              <Field label="Other party's email (if known)" htmlFor="o-email">
                <Input id="o-email" type="email" value={opposing.email} onChange={(e) => setOpposing({ ...opposing, email: e.target.value })} />
              </Field>
            </div>
          )}
        </Section>
      )}

      {step === 2 && (
        <Section
          title="Case details"
          intro={caseType ? `${caseType.name}. Answer the extra questions for this case type.` : "Choose a case type first."}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Title of the matter" htmlFor="t-title" required error={errors.title} hint="A short summary, e.g. “Recovery of unpaid invoice”." className="sm:col-span-2">
              <Input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field
              label="What happened?"
              htmlFor="t-desc"
              required
              error={errors.description}
              hint="Describe the matter in plain language (40+ characters)."
              className="sm:col-span-2"
            >
              <Textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>

            {(caseType?.requiredInfo ?? []).map((f) => (
              <Field
                key={f.key}
                label={f.label}
                htmlFor={`x-${f.key}`}
                required={f.required}
                error={errors[`extra.${f.key}`]}
                className={f.type === "textarea" ? "sm:col-span-2" : undefined}
              >
                {f.type === "textarea" ? (
                  <Textarea id={`x-${f.key}`} value={extra[f.key] ?? ""} onChange={(e) => setExtra({ ...extra, [f.key]: e.target.value })} />
                ) : (
                  <Input
                    id={`x-${f.key}`}
                    type={f.type === "number" ? "number" : "text"}
                    step={f.type === "number" ? "0.01" : undefined}
                    value={extra[f.key] ?? ""}
                    onChange={(e) => setExtra({ ...extra, [f.key]: e.target.value })}
                  />
                )}
              </Field>
            ))}
          </div>
        </Section>
      )}

      {step === 3 && (
        <Section
          title="Required documents"
          intro={
            caseType
              ? `Attach the documents this case type requires. PDF, JPG, PNG, DOC/DOCX — max ${MAX_UPLOAD_LABEL} each. They are uploaded after you submit.`
              : "Choose a case type first."
          }
        >
          {caseType && (
            <div className="flex flex-col gap-3">
              {slots.map((slot) => (
                <div key={slot.key} className="rounded-lg border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium text-ink">{slot.label}</p>
                      {slot.requirement && <p className="text-[12.5px] text-muted">Requirement: {slot.requirement}</p>}
                    </div>
                    {slot.file ? (
                      <div className="flex items-center gap-2">
                        <span className="max-w-[14rem] truncate text-[13px] text-muted">{slot.file.name}</span>
                        <Button variant="secondary" size="sm" onClick={() => setSlot(slot.key, { file: null })}>
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <label className="cursor-pointer rounded-md border border-ink/25 bg-white px-4 py-2 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink">
                        Choose file
                        <input
                          type="file"
                          className="sr-only"
                          accept={acceptedMimeTypes.join(",")}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            if (f && f.size > MAX_UPLOAD_BYTES) {
                              setErrors({ file: UPLOAD_TOO_LARGE_MESSAGE });
                              return;
                            }
                            setSlot(slot.key, { file: f });
                            setErrors((prev) => ({ ...prev, file: "" }));
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}

              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setSlots((prev) => [
                      ...prev,
                      { key: `extra-${prev.length}`, requirement: "", label: "", file: null },
                    ])
                  }
                >
                  + Add another document
                </Button>
              </div>

              {/* Extra documents added by the client (key prefix "extra-")
                  — editable name and requirement mapping. */}
              {slots
                .filter((s) => s.key.startsWith("extra-"))
                .map((slot) => (
                  <div key={slot.key} className="grid gap-4 rounded-lg border border-line bg-white p-4 sm:grid-cols-2">
                    <Field label="Document name" htmlFor={`dn-${slot.key}`}>
                      <Input id={`dn-${slot.key}`} value={slot.label} placeholder="e.g. Supporting affidavit" onChange={(e) => setSlot(slot.key, { label: e.target.value })} />
                    </Field>
                    <Field label="Satisfies requirement (optional)" htmlFor={`dr-${slot.key}`}>
                      <Select id={`dr-${slot.key}`} value={slot.requirement} onChange={(e) => setSlot(slot.key, { requirement: e.target.value })}>
                        <option value="">Not a required document</option>
                        {caseType.requiredDocuments.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </Select>
                    </Field>
                    <div className="sm:col-span-2">
                      <label className="cursor-pointer rounded-md border border-ink/25 bg-white px-4 py-2 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink">
                        {slot.file ? "Change file" : "Choose file"}
                        <input
                          type="file"
                          className="sr-only"
                          accept={acceptedMimeTypes.join(",")}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            if (f && f.size > MAX_UPLOAD_BYTES) {
                              setErrors({ file: UPLOAD_TOO_LARGE_MESSAGE });
                              return;
                            }
                            setSlot(slot.key, { file: f });
                            setErrors((prev) => ({ ...prev, file: "" }));
                          }}
                        />
                      </label>
                      {slot.file && <span className="ml-3 text-[13px] text-muted">{slot.file.name}</span>}
                    </div>
                  </div>
                ))}
              {errors.file && <p className="text-[13px] font-medium text-danger" role="alert">{errors.file}</p>}
            </div>
          )}
        </Section>
      )}

      {step === 4 && (
        <Section title="Review and submit" intro="Check every detail before submitting. A case processing officer will review the application.">
          <dl className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
            <Row label="Case type" value={caseType ? caseType.name : "—"} />
            <Row label="Applicant" value={[applicant.fullName, applicant.address, applicant.email].filter(Boolean).join(", ")} />
            {hasOpposing && <Row label="Other party" value={[opposing.fullName, opposing.address].filter(Boolean).join(", ")} />}
            <Row label="Title" value={title} />
            <Row label="Description" value={description} />
            {(caseType?.requiredInfo ?? []).map((f) => (
              <Row key={f.key} label={f.label} value={extra[f.key] || "—"} />
            ))}
            <Row label="Documents" value={slots.filter((s) => s.file).map((s) => s.label || s.file?.name).join(", ") || "None attached"} />
          </dl>

          {caseType && (
            <div className="mt-5 rounded-lg border border-line bg-paper px-5 py-4">
              <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink">Fee summary</p>
              <div className="mt-3 space-y-1.5 text-[14px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted">Statutory filing fee</span>
                  <span className="font-medium text-ink">{formatGhs(caseType.statutoryFee)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted">Service charge</span>
                  <span className="font-medium text-ink">{formatGhs(caseType.serviceCharge)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-line pt-1.5">
                  <span className="font-medium text-ink">Total</span>
                  <span className="font-display text-[16px] font-medium text-ink">
                    {formatGhs(caseType.statutoryFee + caseType.serviceCharge)}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-[13px] text-muted">Payment is collected via PayBay after submission.</p>
            </div>
          )}

          {submitError && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
              {submitError}
            </p>
          )}
          <p className="border-l-2 border-gold bg-white/70 px-4 py-3 text-[13.5px] leading-relaxed text-muted">
            By submitting, you confirm the details are true to the best of your knowledge. An
            application to eJustice Ghana is not yet a court case — the matter officially exists
            once the court accepts the filing.
          </p>
        </Section>
      )}

      {/* Upload note (partial document failures) */}
      {uploadNote && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 px-5 py-4">
          <p className="text-[14px] leading-relaxed text-warning" role="alert">{uploadNote}</p>
          <div className="mt-3">
            <Button onClick={() => router.push(`/portal/applications/${pendingApplicationId}?submitted=1`)}>
              Continue to the application
            </Button>
          </div>
        </div>
      )}

      {/* Wizard nav */}
      <div className="flex items-center justify-between border-t border-line pt-6">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || submitting}>
          Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => { if (validate(step)) setStep((s) => s + 1); }} disabled={submitting}>
            Continue
          </Button>
        ) : (
          <Button variant="gold" size="lg" onClick={handleSubmit} disabled={submitting}>
            {uploading ? "Submitting…" : "Submit application"}
          </Button>
        )}
      </div>
      {uploading && (
        <p className="text-[13.5px] text-muted">Submitting your application, then uploading documents…</p>
      )}
      <p className="text-[13px] text-muted">
        Already applied? <Link href="/portal/applications" className="underline decoration-gold underline-offset-4 hover:text-ink">View your applications</Link>.
      </p>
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
      <dd className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink">{value}</dd>
    </div>
  );
}
