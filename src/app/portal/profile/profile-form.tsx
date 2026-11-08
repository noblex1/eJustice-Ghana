"use client";

import { useActionState, useRef, useState } from "react";
import Image from "next/image";
import { updateProfileStateAction } from "@/app/actions/notification-actions";
import { Field, Input } from "@/components/ui/form";

const REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Western North",
  "Central",
  "Eastern",
  "Volta",
  "Oti",
  "Bono",
  "Bono East",
  "Ahafo",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
] as const;

const PRACTICE_AREAS = [
  "Civil litigation",
  "Commercial",
  "Family",
  "Criminal",
  "Land & property",
  "Labour & employment",
  "Alternative dispute resolution",
] as const;

/**
 * Compresses a chosen image to a square ≤512 px JPEG data URL (≤400 KB)
 * entirely in the browser — no uploads of arbitrary-size files.
 */
async function compressToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(
    bitmap,
    (bitmap.width - size) / 2,
    (bitmap.height - size) / 2,
    size,
    size,
    0,
    0,
    512,
    512,
  );
  bitmap.close?.();
  let quality = 0.85;
  let url = canvas.toDataURL("image/jpeg", quality);
  while (url.length * 0.75 > 400 * 1024 && quality > 0.4) {
    quality -= 0.15;
    url = canvas.toDataURL("image/jpeg", quality);
  }
  return url;
}

interface LawyerListingData {
  practice?: string;
  town?: string;
  region?: string;
  ghanaBarNumber?: string;
  calledYear?: number;
  areas?: string[];
  verification?: "pending" | "verified";
}

export function ProfileForm({
  user,
  listing,
}: {
  user: { fullName: string; phone?: string; role: string; photoUrl?: string };
  listing?: LawyerListingData | null;
}) {
  const isLawyer = user.role === "lawyer";
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(updateProfileStateAction, {});

  const [photo, setPhoto] = useState<string | null>(user.photoUrl ?? null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);

  const applyPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose an image file (JPEG or PNG).");
      return;
    }
    try {
      setPhoto(await compressToDataUrl(file));
      setRemovePhoto(false);
    } catch {
      setPhotoError("That image could not be processed — try another.");
    }
  };

  const selectedAreas = new Set(listing?.areas ?? []);
  const [checked, setChecked] = useState<string[]>([...selectedAreas]);
  const toggleArea = (area: string) => {
    setChecked((prev) => (prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]));
  };

  const inputClass =
    "mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20";

  return (
    <form
      action={action}
      onSubmit={() => {
        if (hiddenRef.current) hiddenRef.current.value = removePhoto ? "REMOVE" : photo ?? "";
      }}
      className="mt-4 flex flex-col gap-4"
    >
      {/* Photo -------------------------------------------------------- */}
      <div className="flex items-start gap-5">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-full border border-line bg-paper-shade">
          {photo && !removePhoto ? (
            <Image src={photo} alt="Profile photo" fill className="object-cover" unoptimized />
          ) : (
            <div className="flex size-full items-center justify-center font-display text-2xl text-muted">
              {user.fullName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
            Profile photo
          </span>
          <p className="text-[13px] text-muted">
            Square photos look best. Cropped and compressed automatically in your browser.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center rounded-md border border-line px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-gold hover:text-gold"
            >
              Choose photo
            </button>
            {photo && !removePhoto && (
              <button
                type="button"
                onClick={() => {
                  setRemovePhoto(true);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="inline-flex h-9 items-center rounded-md px-3 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-danger/90 transition-colors hover:text-danger"
              >
                Remove
              </button>
            )}
          </div>
          {photoError && <p className="text-[13px] font-medium text-danger" role="alert">{photoError}</p>}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void applyPhoto(e.target.files?.[0])}
          />
        </div>
        <input ref={hiddenRef} type="hidden" name="photoUrl" defaultValue={user.photoUrl ?? ""} />
      </div>

      {/* Account ------------------------------------------------------ */}
      <Field label="Full name" htmlFor="fullName" required>
        <Input id="fullName" name="fullName" defaultValue={user.fullName} required className="h-11" />
      </Field>
      <Field label="Phone number" htmlFor="phone">
        <Input id="phone" name="phone" defaultValue={user.phone ?? ""} className="h-11" />
      </Field>

      {/* Lawyer directory section ------------------------------------- */}
      {isLawyer && (
        <fieldset className="mt-1 rounded-xl border border-line bg-paper-shade/60 p-5">
          <legend className="px-2 font-label text-[12px] font-medium uppercase tracking-[0.12em] text-ink">
            Directory listing
          </legend>
          <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
            These fields are published in the public Lawyers directory once the
            registry verifies your bar enrolment.{" "}
            {listing?.verification === "verified" ? (
              <span className="font-medium text-success">Verified and public.</span>
            ) : (
              <span className="font-medium text-gold">Awaiting verification.</span>
            )}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Ghana Bar enrolment number" htmlFor="ghanaBarNumber">
              <Input id="ghanaBarNumber" name="ghanaBarNumber" defaultValue={listing?.ghanaBarNumber ?? ""} className="h-11" />
            </Field>
            <Field label="Year called to the bar" htmlFor="calledYear">
              <Input id="calledYear" name="calledYear" type="number" min={1950} max="2026" defaultValue={listing?.calledYear ?? ""} className="h-11" />
            </Field>
            <Field label="Firm or chambers" htmlFor="practice">
              <Input id="practice" name="practice" defaultValue={listing?.practice ?? ""} className="h-11" />
            </Field>
            <Field label="Town / city" htmlFor="town">
              <Input id="town" name="town" defaultValue={listing?.town ?? ""} className="h-11" />
            </Field>
            <Field label="Region" htmlFor="region">
              <select id="region" name="region" defaultValue={listing?.region ?? "Greater Accra"} className={inputClass}>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="mt-4">
            <span className="block text-[13.5px] font-medium text-ink">Practice areas</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PRACTICE_AREAS.map((area) => (
                <label
                  key={area}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] text-ink transition-colors hover:border-gold/40"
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
          </div>
        </fieldset>
      )}

      {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && (
        <p className="text-[13.5px] font-medium text-success" role="status">
          {state.message ?? "Profile updated."}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
