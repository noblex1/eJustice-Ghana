"use client";

import { useActionState } from "react";
import { saveAnnouncementStateAction, saveResourceStateAction } from "@/app/actions/admin-actions";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function AnnouncementForm() {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(saveAnnouncementStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Title" htmlFor="ann-title" required>
        <Input id="ann-title" name="title" required placeholder="e.g. Registry opening hours update (demo)" />
      </Field>
      <Field label="Body" htmlFor="ann-body" required hint='End demo items with “(demo)” so public readers see labelling.'>
        <Textarea id="ann-body" name="body" required />
      </Field>
      <Field label="Status" htmlFor="ann-status">
        <Select id="ann-status" name="status" defaultValue="published">
          <option value="published">Publish immediately</option>
          <option value="draft">Save as draft</option>
        </Select>
      </Field>
      {state.error && <p className="text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="text-[13px] font-medium text-success" role="status">Saved and audited.</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save announcement"}
      </button>
    </form>
  );
}

export function ResourceForm() {
  const [state, action, pending] = useActionState<
    { ok?: boolean; error?: string },
    FormData
  >(saveResourceStateAction, {});

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Title" htmlFor="res-title" required>
        <Input id="res-title" name="title" required />
      </Field>
      <Field label="Short description" htmlFor="res-desc" required>
        <Input id="res-desc" name="description" required />
      </Field>
      <Field label="URL" htmlFor="res-url" required hint="Only approved external or internal sources.">
        <Input id="res-url" name="url" type="url" required placeholder="https://…" />
      </Field>
      <Field label="Category" htmlFor="res-cat">
        <Select id="res-cat" name="category" defaultValue="guide">
          <option value="law">Law & courts</option>
          <option value="form">Forms</option>
          <option value="guide">Guides</option>
        </Select>
      </Field>
      {state.error && <p className="text-[13px] font-medium text-danger" role="alert">{state.error}</p>}
      {state.ok && <p className="text-[13px] font-medium text-success" role="status">Resource approved and published.</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 w-fit items-center rounded-md bg-ink px-5 font-label text-[11.5px] font-semibold uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Saving…" : "Approve & publish"}
      </button>
    </form>
  );
}
