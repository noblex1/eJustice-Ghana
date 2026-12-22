"use client";

import { useActionState } from "react";
import { uploadStaffDocumentStateAction } from "@/app/actions/staff-actions";
import { Field, Input, Select } from "@/components/ui/form";
import { MAX_UPLOAD_LABEL } from "@/lib/validation";

export interface DocCategoryOption {
  value: string;
  label: string;
}

export function DocUploadForm({
  applicationId,
  categories,
  requirements,
}: {
  applicationId: string;
  categories: DocCategoryOption[];
  requirements: string[];
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; message?: string },
    FormData
  >(uploadStaffDocumentStateAction, {});

  return (
    <form action={action} className="mt-3 grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="applicationId" value={applicationId} />
      <Field label="Document name" htmlFor="doc-name" required>
        <Input id="doc-name" name="name" required maxLength={160} placeholder="e.g. Filed writ and statement of claim" />
      </Field>
      <Field label="Category" htmlFor="doc-category" required>
        <Select id="doc-category" name="category" defaultValue="filing">
          {categories.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </Select>
      </Field>
      <Field
        label="Satisfies requirement"
        htmlFor="doc-requirement"
        hint="Optional — links the upload to a required document on the checklist."
      >
        <Select id="doc-requirement" name="requirement" defaultValue="">
          <option value="">— Not linked to a requirement —</option>
          {requirements.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
      </Field>
      <Field label="File" htmlFor="doc-file" required hint={`PDF, JPG, PNG, DOC or DOCX — up to ${MAX_UPLOAD_LABEL}.`}>
        <input
          id="doc-file"
          name="file"
          type="file"
          required
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,application/pdf,image/jpeg,image/png,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="h-11 w-full rounded-md border border-line bg-white px-3 py-2.5 text-[14px] file:mr-3 file:rounded-md file:border-0 file:bg-paper file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-ink"
        />
      </Field>
      <div className="sm:col-span-2">
        {state.error && <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>}
        {state.ok && <p className="text-[13.5px] font-medium text-success" role="status">{state.message ?? "Document uploaded."}</p>}
        <button
          type="submit"
          disabled={pending}
          className="mt-1 inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          {pending ? "Uploading…" : "Upload document"}
        </button>
      </div>
    </form>
  );
}
