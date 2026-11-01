"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { writeAudit } from "@/lib/audit";
import { getDraftTemplate, draftValuesCompleteTemplate } from "@/lib/drafting-templates";
import { PermissionError } from "@/lib/permissions";
import type { ActionState } from "@/lib/action-state";

const saveDraftSchema = z.object({
  id: z.string().trim().optional(), // present on update
  templateId: z.string().min(1),
  title: z.string().trim().min(3, "Give the draft a title (at least 3 characters).").max(160),
  linkedCaseId: z.string().trim().optional(),
  values: z.record(z.string(), z.string()),
});

/** Create or update the signed-in user's draft. Ownership is enforced:
 *  drafts are personal working documents, never shared. */
export async function saveDraftAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = saveDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the draft." };
  }
  const { id, templateId, title, linkedCaseId, values } = parsed.data;
  const tpl = getDraftTemplate(templateId);
  if (!tpl) return { error: "Unknown template." };

  // Values are length-capped strings, keys limited to template fields.
  const cleanValues: Record<string, string> = {};
  for (const [k, v] of Object.entries(values)) {
    if (!tpl.fields.some((f) => f.id === k)) continue;
    cleanValues[k] = String(v).slice(0, 4000);
  }
  const { missing } = draftValuesCompleteTemplate(templateId, cleanValues);
  if (missing.length > 0) {
    return { error: `Complete these fields first: ${missing.join(", ")}.` };
  }

  return withDB((db) => {
    const now = new Date().toISOString();
    if (id) {
      const draft = db.drafts.find((d) => d.id === id);
      if (!draft || draft.ownerId !== user.id) throw new PermissionError();
      draft.templateId = templateId;
      draft.title = title;
      draft.values = cleanValues;
      draft.linkedCaseId = linkedCaseId || undefined;
      draft.updatedAt = now;
      writeAudit({ actorId: user.id, actorLabel: user.fullName, action: "draft.updated", targetType: "draft", targetId: draft.id });
      revalidatePath("/portal/drafts");
      return { ok: true, id: draft.id };
    }
    const newId = `dr-${crypto.randomUUID().slice(0, 12)}`;
    db.drafts.push({
      id: newId,
      ownerId: user.id,
      ownerName: user.fullName,
      templateId,
      title,
      values: cleanValues,
      linkedCaseId: linkedCaseId || undefined,
      createdAt: now,
      updatedAt: now,
    });
    writeAudit({ actorId: user.id, actorLabel: user.fullName, action: "draft.created", targetType: "draft", targetId: newId });
    revalidatePath("/portal/drafts");
    return { ok: true, id: newId };
  });
}

export async function deleteDraftAction(payload: { id: string }): Promise<ActionState> {
  const user = await requireUser();
  return withDB((db) => {
    const idx = db.drafts.findIndex((d) => d.id === payload.id);
    if (idx === -1) return { ok: true };
    if (db.drafts[idx].ownerId !== user.id) throw new PermissionError();
    const [removed] = db.drafts.splice(idx, 1);
    writeAudit({ actorId: user.id, actorLabel: user.fullName, action: "draft.deleted", targetType: "draft", targetId: removed.id });
    revalidatePath("/portal/drafts");
    return { ok: true };
  });
}
