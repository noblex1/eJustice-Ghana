"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  getDraftTemplate,
  renderDraftText,
  DRAFT_TEMPLATES,
  type DraftTemplate,
} from "@/lib/drafting-templates";
import type { DraftRecord } from "@/lib/types";
import { saveDraftAction, deleteDraftAction } from "@/app/actions/draft-actions";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function DraftEditor({ initial }: { initial: DraftRecord | null }) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(
    initial?.templateId ?? DRAFT_TEMPLATES[0].id,
  );
  const [values, setValues] = useState<Record<string, string>>(initial?.values ?? {});
  const [title, setTitle] = useState(initial?.title ?? "");
  const [savedId, setSavedId] = useState<string | null>(initial?.id ?? null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const template: DraftTemplate | undefined = useMemo(
    () => getDraftTemplate(templateId),
    [templateId],
  );
  const rendered = useMemo(
    () => (template ? renderDraftText(template.id, values) ?? "" : ""),
    [template, values],
  );
  const autoTitle = (t: DraftTemplate) =>
    title.trim() ||
    t.title
      .split("—")[1]
      ?.split("(")[0]
      .trim()
      .replace(/^ /, "") ||
    t.title;

  function save() {
    if (!template) return;
    start(async () => {
      const res = await saveDraftAction({
        id: savedId ?? undefined,
        templateId: template.id,
        title: title.trim() || autoTitle(template),
        values,
      });
      if (res.ok) {
        setSavedId(res.id ?? savedId);
        setMessage({ kind: "ok", text: "Draft saved to your workspace." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: res.error ?? "Could not save the draft." });
      }
    });
  }

  function remove() {
    if (!savedId) return;
    start(async () => {
      const res = await deleteDraftAction({ id: savedId });
      if (res.ok) {
        router.push("/portal/drafts");
        router.refresh();
      } else {
        setMessage({ kind: "error", text: res.error ?? "Could not delete the draft." });
      }
    });
  }

  function download() {
    if (!template) return;
    const blob = new Blob([rendered], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || autoTitle(template)).replace(/[^\w -]/g, "").slice(0, 60) || "draft"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(rendered);
      setMessage({ kind: "ok", text: "Draft text copied to the clipboard." });
    } catch {
      setMessage({ kind: "error", text: "Copying is not available in this browser." });
    }
  }

  if (!template) {
    return <p className="text-muted">Unknown template.</p>;
  }

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        {/* Left: fields */}
        <div className="flex flex-col gap-6 rounded-xl border border-line bg-white p-6 shadow-sm">
          <div className="grid gap-5">
            <Field label="Template" htmlFor="draft-template">
              <Select
                id="draft-template"
                value={templateId}
                onChange={(e) => {
                  setTemplateId(e.target.value);
                  setValues({});
                  setMessage(null);
                }}
              >
                {DRAFT_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="text-[13.5px] leading-relaxed text-muted">{template.description}</p>
            <Field label="Draft title (private to you)" htmlFor="draft-title" required>
              <Input
                id="draft-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={autoTitle(template)}
              />
            </Field>
          </div>
          <div className="grid gap-5 border-t border-line pt-5">
            {template.fields.map((f) => (
              <Field
                key={f.id}
                label={f.label}
                htmlFor={`draft-${f.id}`}
                required={f.required}
                hint={f.hint}
              >
                {f.multiline ? (
                  <Textarea
                    id={`draft-${f.id}`}
                    value={values[f.id] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                  />
                ) : (
                  <Input
                    id={`draft-${f.id}`}
                    value={values[f.id] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                  />
                )}
              </Field>
            ))}
          </div>
        </div>

        {/* Right: live preview */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-line bg-white shadow-sm">
            <div className="border-b border-line px-5 py-3">
              <p className="font-label text-[12px] font-semibold uppercase tracking-[0.1em] text-ink">
                Live preview
              </p>
            </div>
            <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap px-6 py-5 font-baskerville text-[14.5px] leading-relaxed text-text">
              {rendered}
            </pre>
          </div>
          {message && (
            <p
              role="status"
              className={`rounded-md border px-4 py-2.5 text-[13.5px] font-medium ${
                message.kind === "ok"
                  ? "border-success/40 bg-success/10 text-success"
                  : "border-danger/40 bg-danger/5 text-danger"
              }`}
            >
              {message.text}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
            >
              {pending ? "Saving…" : savedId ? "Save changes" : "Save draft"}
            </button>
            <button
              type="button"
              onClick={copy}
              disabled={pending}
              className="inline-flex h-10 items-center rounded-md border border-ink/30 bg-white px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
            >
              Copy text
            </button>
            <button
              type="button"
              onClick={download}
              disabled={pending}
              className="inline-flex h-10 items-center rounded-md border border-ink/30 bg-white px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-ink hover:border-ink hover:bg-paper"
            >
              Download .txt
            </button>
            {savedId && (
              <button
                type="button"
                onClick={remove}
                disabled={pending}
                className="inline-flex h-10 items-center rounded-md border border-danger/40 px-5 font-label text-[12px] font-semibold uppercase tracking-[0.08em] text-danger hover:bg-danger/5 disabled:opacity-60"
              >
                Delete draft
              </button>
            )}
          </div>
          <p className="text-[13px] leading-relaxed text-muted">
            Drafts are private working documents. The preview carries a
            constant disclaimer: these templates are demo drafting aids, not
            approved court forms — confirm current format requirements with
            the registry before filing.
          </p>
        </div>
      </div>
    </div>
  );
}
