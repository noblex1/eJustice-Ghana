"use client";

import { useActionState, useState } from "react";
import { updateLawyerProfileStateAction } from "@/app/actions/lawyer-actions";
import { Field, Input, Textarea } from "@/components/ui/form";

interface ListingData {
  practice: string;
  region: string;
  town: string;
  areas: string[];
  phone: string;
  contactAddress: string;
  experienceYears?: number;
  qualifications: string[];
  bio: string;
}

export function LawyerProfileForm({
  fullName,
  phone,
  areas,
  regions,
  listing,
}: {
  fullName: string;
  phone: string;
  areas: string[];
  regions: string[];
  listing?: ListingData | null;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> },
    FormData
  >(updateLawyerProfileStateAction, {});

  const [checked, setChecked] = useState<string[]>(listing?.areas ?? []);
  const toggleArea = (area: string) => {
    setChecked((prev) => (prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]));
  };

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Full name" htmlFor="lp-fullName" hint="Shown exactly as on your account — change it on the Profile page.">
        <Input id="lp-fullName" value={fullName} disabled readOnly />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Firm or chambers" htmlFor="lp-practice" required>
          <Input
            id="lp-practice"
            name="practice"
            defaultValue={listing?.practice ?? ""}
            required
            placeholder="e.g. Abafo & Associates"
          />
        </Field>
        <Field label="Region" htmlFor="lp-region" required>
          <select
            id="lp-region"
            name="region"
            defaultValue={listing?.region ?? "Greater Accra"}
            className="h-11 w-full rounded-md border border-line bg-white px-3.5 text-[15px] text-text focus:border-ink/40 focus:outline-none"
          >
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Town / city" htmlFor="lp-town" required>
          <Input id="lp-town" name="town" defaultValue={listing?.town ?? ""} required />
        </Field>
        <Field label="Phone number" htmlFor="lp-phone" hint="Shown to clients who view your public listing.">
          <Input id="lp-phone" name="phone" defaultValue={listing?.phone ?? phone} />
        </Field>
      </div>

      <Field label="Contact address" htmlFor="lp-address" hint="Chambers address shown on your public listing.">
        <Input id="lp-address" name="contactAddress" defaultValue={listing?.contactAddress ?? ""} />
      </Field>

      <Field
        label="Practice areas"
        hint="Choose at least one — clients filter the directory by these."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {areas.map((area) => (
            <label
              key={area}
              className="flex cursor-pointer items-center gap-2.5 rounded-md border border-line bg-white px-3 py-2 text-[13.5px] text-ink transition-colors hover:border-gold/40"
            >
              <input
                type="checkbox"
                name="areas"
                value={area}
                checked={checked.includes(area)}
                onChange={() => toggleArea(area)}
                className="size-4 accent-[#b9975b]"
              />
              {area}
            </label>
          ))}
        </div>
        {state.fieldErrors?.areas && (
          <p className="text-[13px] font-medium text-danger" role="alert">{state.fieldErrors.areas}</p>
        )}
      </Field>

      <Field label="Years of experience" htmlFor="lp-exp">
        <Input
          id="lp-exp"
          name="experienceYears"
          type="number"
          min={0}
          max={70}
          defaultValue={listing?.experienceYears ?? ""}
        />
      </Field>

      <Field
        label="Qualifications"
        htmlFor="lp-qualifications"
        hint="One credential per line, e.g. “LLB (Ghana)”, “BL, Ghana School of Law”, “LLM”."
      >
        <Textarea
          id="lp-qualifications"
          name="qualifications"
          defaultValue={listing?.qualifications.join("\n") ?? ""}
          className="min-h-20"
        />
      </Field>

      <Field
        label="Professional biography"
        htmlFor="lp-bio"
        hint={`Up to 2000 characters. Tell clients about your practice. (${(listing?.bio.length ?? 0)}/2000)`}
      >
        <Textarea
          id="lp-bio"
          name="bio"
          defaultValue={listing?.bio ?? ""}
          maxLength={2000}
          className="min-h-32"
        />
      </Field>

      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          {state.message ?? "Profile saved."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save professional profile"}
      </button>
    </form>
  );
}
