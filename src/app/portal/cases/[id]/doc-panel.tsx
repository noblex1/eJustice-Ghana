"use client";

import { useActionState } from "react";
import { addCaseDocumentStateAction } from "@/app/actions/case-actions";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { fmtDate, fmtFileSize } from "@/lib/format";
import { MAX_UPLOAD_LABEL } from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import type { StoredDocument } from "@/lib/types";

export function DocPanel({
  docList,
  ctx,
  canAdd,
  statusClosed,
}: {
  docList: StoredDocument[];
  ctx: { caseId: string };
  canAdd: boolean;
  statusClosed: boolean;
}) {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string; documentId?: string },
    FormData
  >(addCaseDocumentStateAction, {});
  const showForm = canAdd && !statusClosed;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardBody>
          <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
            Case documents ({docList.length})
          </h2>
          {docList.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              No documents filed yet. Supporting documents are first submitted as part of
              the filing, then managed here.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-line">
              {docList.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0">
                  <div className="min-w-0">
                    <a
                      href={`/api/documents/${d.id}`}
                      className="text-[15px] font-medium text-ink underline decoration-gold underline-offset-4"
                    >
                      {d.name}
                    </a>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {fmtFileSize(d.size)} · {d.kind} · {fmtDate(d.uploadedAt)} · {d.uploadedByName}
                    </p>
                  </div>
                  <Badge tone="neutral">{d.mime.split("/")[1]?.toUpperCase() ?? "FILE"}</Badge>
                </li>
              ))}
            </ul>
          )}
          {statusClosed && (
            <p className="mt-4 rounded-md border border-line bg-paper px-4 py-3 text-[13px] text-muted">
              Documents cannot be added after a case is closed or rejected.
            </p>
          )}
        </CardBody>
      </Card>

      {showForm && (
        <Card>
          <CardBody>
            <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
              Add a document
            </h2>
            <form action={action} className="mt-4 flex flex-col gap-4">
              <input type="hidden" name="caseId" value={ctx.caseId} />
              <Field label="Choose file" htmlFor="file" hint={`PDF, JPG, PNG, DOC/DOCX — max ${MAX_UPLOAD_LABEL}.`} required>
                <input
                  id="file"
                  name="file"
                  type="file"
                  required
                  accept="application/pdf,image/jpeg,image/png,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="block w-full rounded-md border border-line bg-white p-2 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1.5 file:font-label file:text-[11px] file:font-medium file:uppercase file:tracking-[0.08em] file:text-white"
                />
              </Field>
              <Field label="Document name" htmlFor="doc-name" required>
                <Input id="doc-name" name="name" required />
              </Field>
              <Field label="Category" htmlFor="doc-kind">
                <Select id="doc-kind" name="kind" defaultValue="evidence">
                  <option value="pleadings">Pleadings</option>
                  <option value="evidence">Evidence</option>
                  <option value="correspondence">Correspondence</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              {state.error && (
                <p className="text-[13.5px] font-medium text-danger" role="alert">{state.error}</p>
              )}
              {state.ok && (
                <p className="text-[13.5px] font-medium text-success" role="status">
                  Document filed to the case.
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
              >
                {pending ? "Uploading…" : "File document"}
              </button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
