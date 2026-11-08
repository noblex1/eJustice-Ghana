"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManagePublicContent } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

const judgmentSchema = z.object({
  title: z.string().min(4, { message: "Enter the full case title." }),
  decidedOn: z.string().min(4, { message: "Enter the decision date." }),
  caseRef: z.string().optional(),
  courtId: z.string().optional(),
  summary: z.string().min(10, { message: "Write a short headnote (10+ characters)." }),
  body: z.string().min(30, { message: "Enter the judgment text (30+ characters)." }),
  fileUrl: z.string().optional(),
});

function errorsOf(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    out[String(issue.path[0] ?? "")] = issue.message;
  }
  return out;
}

/** Publishes a judgment to the public library (admin/editorial role). */
export async function createJudgmentAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManagePublicContent(user)) throw new PermissionError();

  const parsed = judgmentSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    decidedOn: String(formData.get("decidedOn") ?? ""),
    caseRef: String(formData.get("caseRef") ?? "").trim() || undefined,
    courtId: String(formData.get("courtId") ?? "") || undefined,
    summary: String(formData.get("summary") ?? ""),
    body: String(formData.get("body") ?? ""),
    fileUrl: String(formData.get("fileUrl") ?? "").trim() || undefined,
  });
  if (!parsed.success) {
    return { error: "Check the judgment form.", fieldErrors: errorsOf(parsed.error) };
  }

  return withDB((db) => {
    db.judgments.push({
      id: `j-${crypto.randomUUID().slice(0, 10)}`,
      title: parsed.data.title,
      decidedOn: parsed.data.decidedOn,
      caseRef: parsed.data.caseRef,
      courtId: parsed.data.courtId,
      summary: parsed.data.summary,
      body: parsed.data.body,
      fileUrl: parsed.data.fileUrl,
      approved: true, // administrators publish directly
      createdById: user.id,
      createdAt: new Date().toISOString(),
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "judgment.published",
      targetType: "judgment",
      targetId: parsed.data.title,
    });
    revalidatePath("/portal/admin/judgments");
    revalidatePath("/library/judgments");
    return { ok: true, message: "Judgment published to the library." };
  });
}

/** Approve or unpublish an existing judgment. */
export async function setJudgmentStateAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManagePublicContent(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  const approved = String(formData.get("approved") ?? "") === "true";
  return withDB((db) => {
    const judgment = db.judgments.find((j) => j.id === id);
    if (!judgment) return { error: "Judgment not found." };
    judgment.approved = approved;
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: approved ? "judgment.approved" : "judgment.unpublished",
      targetType: "judgment",
      targetId: judgment.title,
    });
    revalidatePath("/portal/admin/judgments");
    revalidatePath("/library/judgments");
    return { ok: true, message: approved ? "Judgment is now public." : "Judgment unpublished." };
  });
}

export async function deleteJudgmentAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManagePublicContent(user)) throw new PermissionError();
  const id = String(formData.get("id") ?? "");
  return withDB((db) => {
    const idx = db.judgments.findIndex((j) => j.id === id);
    if (idx === -1) return { error: "Judgment not found." };
    const [removed] = db.judgments.splice(idx, 1);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "judgment.removed",
      targetType: "judgment",
      targetId: removed.title,
    });
    revalidatePath("/portal/admin/judgments");
    revalidatePath("/library/judgments");
    return { ok: true, message: "Judgment removed from the registry." };
  });
}

/* State-aware + void wrappers (useActionState / plain forms) ---------- */

export async function createJudgmentStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return createJudgmentAction(formData);
}

export async function setJudgmentStateVoidAction(formData: FormData): Promise<void> {
  await setJudgmentStateAction(formData);
}

export async function deleteJudgmentVoidAction(formData: FormData): Promise<void> {
  await deleteJudgmentAction(formData);
}
