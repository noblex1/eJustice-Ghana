"use client";

/**
 * Additional-document upload form for an application (§2). Client
 * uploads are categorised "client"; the requirement field maps the file
 * to one of the case type's required documents (optional).
 */
import { useActionState, useEffect, useRef } from "react";
import { uploadApplicationDocumentStateAction } from "@/app/actions/application-actions";
import { acceptedMimeTypes, MAX_UPLOAD_LABEL } from "@/lib/validation";
import { Field, Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

interface Props {
  applicationId: string;
  requirements: string[];
  /** Extra documents only (staff flows may pass other categories). */
  category?: "client" | "other";
}

export function UploadDocForm({ applicationId, requirements, category = "client" }: Props) {
  const [state, action, pending] = useActionState(uploadApplicationDocumentStateAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  /* Clear the form after a successful upload so the next file starts
   * fresh; the success note stays visible above. */
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-4 flex flex-col gap-4">
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="category" value={category} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Document name" htmlFor="ud-name" required error={state.fieldErrors?.name}>
          <Input id="ud-name" name="name" required minLength={3} placeholder="e.g. Signed demand letter" />
        </Field>
        <Field label="Requirement (optional)" htmlFor="ud-req" hint="Which required document this satisfies, if any.">
          <Select id="ud-req" name="requirement" defaultValue="">
            <option value="">Not a required document</option>
            {requirements.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="File" htmlFor="ud-file" error={state.fieldErrors?.file} hint={`PDF, JPG, PNG, DOC/DOCX — max ${MAX_UPLOAD_LABEL}.`}>
        <input
          id="ud-file"
          name="file"
          type="file"
          required
          accept={acceptedMimeTypes.join(",")}
          className="block w-full text-[13.5px] text-muted file:mr-3 file:rounded-md file:border-0 file:bg-paper-shade file:px-3 file:py-2 file:text-[12px] file:font-medium file:text-ink hover:file:bg-line"
        />
      </Field>
      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-md border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success" role="status">
          Document uploaded. Our team has been notified.
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload document"}
        </Button>
      </div>
    </form>
  );
}
