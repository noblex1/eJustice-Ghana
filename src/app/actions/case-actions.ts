"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  claimantSchema,
  claimDetailsSchema,
  defendantSchema,
  documentFormSchema,
  acceptedMimeTypes,
  MAX_UPLOAD_BYTES,
  UPLOAD_TOO_LARGE_MESSAGE,
} from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB, uploadsDir } from "@/lib/demo/store";
import { PermissionError, canAddCaseDocument, canAssignJudicialOfficer, canLinkAppeal, canReferCase, canReviewFilings, canSubmitCorrections, canViewCase, userHasCourt } from "@/lib/permissions";
import { writeAudit, notifyMany } from "@/lib/audit";
import { courtRoleLabel, isHigherCourt } from "@/lib/court-levels";
import { MVP_CASE_TYPE_LABEL } from "@/lib/constants";
import { CASE_TYPE_MVP, CaseEvent, CaseEventType } from "@/lib/types";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import type { ActionState } from "@/lib/action-state";

/* ------------------------------------------------------------------ */
/* Guided filing (the single MVP case type)                            */

export interface FilingDocumentInput {
  name: string;
  kind: string;
  file: File;
}

export async function submitFilingAction(
  payload: {
    claimant: unknown;
    defendant: unknown;
    claim: unknown;
    document?: FilingDocumentInput | null;
  },
): Promise<ActionState> {
  const user = await requireUser();

  const claimant = claimantSchema.safeParse(payload.claimant);
  const defendant = defendantSchema.safeParse(payload.defendant);
  const claim = claimDetailsSchema.safeParse(payload.claim);
  if (!claimant.success || !defendant.success || !claim.success) {
    return {
      error: "Some details need attention before you can submit.",
      fieldErrors: {
        ...(claimant.success ? {} : flatten(claimant.error)),
        ...(defendant.success ? {} : flatten(defendant.error)),
        ...(claim.success ? {} : flatten(claim.error)),
      },
    };
  }

  // Optional supporting document — validated up front, then stored in the
  // same request/transaction as the filing itself. Keeping both writes in
  // one server action avoids a second round trip failing halfway through
  // (and on serverless hosts, keeps the new case and its document together).
  const docMeta = payload.document
    ? documentFormSchema.safeParse({
        name: payload.document.name,
        kind: payload.document.kind,
      })
    : null;
  if (docMeta && !docMeta.success) {
    return {
      error: "Check the supporting document details.",
      fieldErrors: flatten(docMeta.error),
    };
  }
  const docFile = payload.document?.file;
  if (payload.document) {
    if (!(docFile instanceof File) || docFile.size === 0) {
      return {
        error: "Choose a file to upload, or remove the document.",
        fieldErrors: { file: "Choose a file to upload." },
      };
    }
    if (docFile.size > MAX_UPLOAD_BYTES) {
      return {
        error: UPLOAD_TOO_LARGE_MESSAGE,
        fieldErrors: { file: UPLOAD_TOO_LARGE_MESSAGE },
      };
    }
    if (!acceptedMimeTypes.includes(docFile.type)) {
      return {
        error: "Allowed file types: PDF, JPG, PNG, DOC, DOCX.",
        fieldErrors: { file: "Allowed file types: PDF, JPG, PNG, DOC, DOCX." },
      };
    }
  }
  const docBytes =
    payload.document && docFile ? Buffer.from(await docFile.arrayBuffer()) : null;

  const result = withDB((db) => {
    const court = db.courts.find((c) => c.id === claim.data!.courtId);
    if (!court) {
      return { error: "Choose the court you are filing in." } as const;
    }
    db.counters.cases += 1;
    const year = new Date().getFullYear();
    const reference = `EJ-${year}-${String(db.counters.cases).padStart(6, "0")}`;
    const now = new Date().toISOString();
    const id = `cs-${crypto.randomUUID().slice(0, 10)}`;

    db.cases.push({
      id,
      reference,
      caseType: CASE_TYPE_MVP,
      courtId: court.id,
      title: claim.data!.title,
      status: "submitted",
      parties: [
        {
          userId: user.id,
          role: "claimant",
          fullName: claimant.data!.fullName,
          isRegistered: true,
          address: claimant.data!.address,
          email: claimant.data!.email,
          phone: claimant.data!.phone,
        },
        {
          userId: "",
          role: "defendant",
          fullName: defendant.data!.fullName,
          isRegistered: false,
          address: defendant.data!.address,
          email: defendant.data!.email || undefined,
        },
      ],
      filedById: user.id,
      amountClaimed: claim.data!.amountClaimed,
      description: claim.data!.description,
      createdAt: now,
      updatedAt: now,
    });
    addEvent(db, id, "filed", "Filing submitted",
      `${MVP_CASE_TYPE_LABEL} submitted for registrar review.`, user.id, user.fullName);

    // Attach the optional document. A storage failure must never lose the
    // filing itself — the party can retry from the case workspace.
    let documentId: string | undefined;
    let documentError: string | undefined;
    if (payload.document && docMeta?.success && docFile && docBytes) {
      try {
        const dir = uploadsDir();
        const storagePath = `${id}/${crypto.randomUUID()}-${docFile.name.replace(/[^\w.-]+/g, "-")}`;
        const destination = path.join(dir, storagePath);
        mkdirSync(path.dirname(destination), { recursive: true });
        writeFileSync(destination, docBytes);
        db.counters.docs += 1;
        documentId = `d-${crypto.randomUUID().slice(0, 10)}`;
        db.documents.push({
          id: documentId,
          caseId: id,
          name: docMeta.data.name,
          mime: docFile.type,
          size: docFile.size,
          kind: docMeta.data.kind,
          uploadedById: user.id,
          uploadedByName: user.fullName,
          uploadedAt: now,
          storagePath,
        });
        addEvent(db, id, "document_added", "Document filed",
          `${docMeta.data.name} uploaded by ${user.fullName}.`, user.id, user.fullName);
        writeAudit({
          actorId: user.id,
          actorLabel: user.fullName,
          action: "document.added",
          targetType: "case",
          targetId: id,
          detail: docMeta.data.name,
        });
      } catch (error) {
        documentError =
          "The filing was received, but the supporting document could not be saved. Add it from the case workspace.";
        console.error("Filing document upload failed:", error);
      }
    }

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "case.filed",
      targetType: "case",
      targetId: id,
      detail: `${MVP_CASE_TYPE_LABEL} — ${reference}`,
    });

    const registrars = db.profiles.filter(
      (p) => p.role === "registrar" && userHasCourt(p, court.id),
    );
    const receipt = {
      id,
      reference,
      courtName: court.name,
      documentId,
      documentError,
    };
    notifyMany(
      registrars.map((r) => r.id),
      "New filing awaiting review",
      `${reference} has been submitted at ${court.name}.`,
      `/portal/cases/${id}`,
    );
    return receipt;
  });

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/portal/cases");
  revalidatePath("/portal/registrar");
  return {
    ok: true,
    values: {
      caseId: result.id,
      reference: result.reference,
      court: result.courtName,
      ...(result.documentId ? { documentId: result.documentId } : {}),
      ...(result.documentError ? { documentError: result.documentError } : {}),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Registrar review workflow                                           */

const reviewSchema = z.object({
  caseId: z.string().min(1),
  decision: z.enum(["accept", "reject", "request_correction"]),
  note: z.string().trim().max(2000).optional(),
});

const referSchema = z.object({
  caseId: z.string().min(1),
  toCourtId: z.string().min(1),
  note: z.string().trim().min(10, "Give the receiving registry a short reason (at least 10 characters).").max(2000),
});

/** §7 Referral workflow — transfer the case file to another court.
 *  Status is preserved; the file simply moves registers together with a
 *  documented reason, and the receiving registrar is notified. */
export async function referCaseAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = referSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the referral request." };
  const { caseId, toCourtId, note } = parsed.data;

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase || !canReferCase(user, kase)) throw new PermissionError();
    const toCourt = db.courts.find((c) => c.id === toCourtId);
    if (!toCourt) return { error: "Choose the receiving court." };
    if (toCourt.id === kase.courtId) return { error: "Choose a court other than the current one." };

    const fromCourt = db.courts.find((c) => c.id === kase.courtId);
    const now = new Date().toISOString();
    kase.courtId = toCourt.id;
    // Judges sit at a specific court; the case must be reassigned by the
    // receiving registry.
    kase.assignedJudgeId = undefined;
    kase.updatedAt = now;
    // Hearings follow the case file.
    for (const h of db.hearings) {
      if (h.caseId === kase.id) h.courtId = toCourt.id;
    }
    addEvent(
      db,
      kase.id,
      "referred",
      "Case referred to another court",
      `${fromCourt?.name ?? "Previous court"} → ${toCourt.name}: ${note}`,
      user.id,
      staffLabel(user),
    );
    const partyIds = kase.parties.filter((p) => p.isRegistered).map((p) => p.userId);
    notifyMany(partyIds, "Case referral",
      `${kase.reference} has been referred to ${toCourt.name}.`,
      `/portal/cases/${kase.id}`);
    const receiving = db.profiles.filter((p) => p.role === "registrar" && userHasCourt(p, toCourt.id));
    notifyMany(receiving.map((r) => r.id), "Referred case received",
      `${kase.reference} was referred to your registry. Reason: ${note}`,
      `/portal/cases/${kase.id}`);
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "case.referred",
      targetType: "case",
      targetId: kase.id,
      detail: `${fromCourt?.id ?? ""} -> ${toCourt.id}`,
    });
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/cases");
    revalidatePath("/portal/registrar");
    return { ok: true };
  });
}

export async function referCaseStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return referCaseAction({
    caseId: String(formData.get("caseId") ?? ""),
    toCourtId: String(formData.get("toCourtId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

export async function registrarReviewAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid review request." };
  const { caseId, decision, note } = parsed.data;

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) {
      return { error: "Case not found." };
    }
    if (!canReviewFilings(user, kase.courtId)) {
      throw new PermissionError();
    }
    if (kase.status !== "submitted" && kase.status !== "correction_requested") {
      return { error: "This filing is no longer awaiting review." };
    }
    const now = new Date().toISOString();
    const partyIds = kase.parties.filter((p) => p.isRegistered).map((p) => p.userId);

    if (decision === "accept") {
      kase.status = "accepted";
      kase.updatedAt = now;
      addEvent(db, kase.id, "accepted", "Case accepted",
        note?.trim() || "Filing accepted after registrar review.", user.id, staffLabel(user));
      notifyMany(partyIds, "Filing accepted",
        `Your filing ${kase.reference} has been accepted.`, `/portal/cases/${kase.id}`);
      writeAudit({ actorId: user.id, actorLabel: staffLabel(user), action: "case.accepted", targetType: "case", targetId: kase.id, detail: note });
    } else if (decision === "reject") {
      if (!note?.trim() || note.trim().length < 10) {
        return { error: "Give a reason for rejecting this filing." };
      }
      kase.status = "rejected";
      kase.updatedAt = now;
      addEvent(db, kase.id, "rejected", "Filing rejected", note, user.id, staffLabel(user));
      notifyMany(partyIds, "Filing rejected",
        `${kase.reference} was rejected: ${note}`, `/portal/cases/${kase.id}`);
      writeAudit({ actorId: user.id, actorLabel: staffLabel(user), action: "case.rejected", targetType: "case", targetId: kase.id, detail: note });
    } else {
      if (!note?.trim() || note.trim().length < 10) {
        return { error: "Describe the corrections the party must make." };
      }
      kase.status = "correction_requested";
      kase.correctionsNote = note;
      kase.updatedAt = now;
      addEvent(db, kase.id, "correction_requested", "Corrections requested", note, user.id, staffLabel(user));
      notifyMany(partyIds, "Corrections requested",
        `${kase.reference}: corrections are needed before review can continue.`, `/portal/cases/${kase.id}`);
      writeAudit({ actorId: user.id, actorLabel: staffLabel(user), action: "case.correction_requested", targetType: "case", targetId: kase.id, detail: note });
    }
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true };
  });
}

/** Party resubmits after corrections. */
export async function submitCorrectionsAction(
  payload: { caseId: string; description: string },
): Promise<ActionState> {
  const user = await requireUser();
  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === payload.caseId);
    if (!kase || !canSubmitCorrections(user, kase)) {
      throw new PermissionError();
    }
    const description = payload.description.trim();
    if (description.length < 40) {
      return { error: "The claim description needs at least 40 characters." };
    }
    const now = new Date().toISOString();
    kase.description = description;
    kase.status = "submitted";
    kase.updatedAt = now;
    addEvent(db, kase.id, "corrections_submitted", "Corrections submitted",
      "The party submitted corrections; the filing is back for registrar review.",
      user.id, user.fullName);
    writeAudit({ actorId: user.id, actorLabel: user.fullName, action: "case.corrections_submitted", targetType: "case", targetId: kase.id });
    const registrars = db.profiles.filter(
      (p) => p.role === "registrar" && p.courtId === kase.courtId,
    );
    notifyMany(registrars.map((r) => r.id), "Corrections submitted",
      `${kase.reference} has returned for review.`, `/portal/cases/${kase.id}`);
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true };
  });
}

/* ------------------------------------------------------------------ */
/* Documents                                                           */

export interface UploadResult extends ActionState {
  documentId?: string;
}

export async function addCaseDocumentAction(formData: FormData): Promise<UploadResult> {
  const user = await requireUser();
  const caseId = String(formData.get("caseId") ?? "");
  const meta = documentFormSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    kind: String(formData.get("kind") ?? "other"),
  });
  const file = formData.get("file");
  if (!meta.success) return { error: "Name the document.", fieldErrors: flatten(meta.error) };
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file to upload." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: UPLOAD_TOO_LARGE_MESSAGE };
  }
  if (!acceptedMimeTypes.includes(file.type)) {
    return { error: "Allowed file types: PDF, JPG, PNG, DOC, DOCX." };
  }
  const bytes = Buffer.from(await file.arrayBuffer());

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) {
      return { error: "This case could not be found. Open it from your case list and try again." };
    }
    if (!canAddCaseDocument(user, kase)) {
      return { error: "You do not have permission to add documents to this case." };
    }
    const dir = uploadsDir();
    const storagePath = `${kase.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
    const destination = path.join(dir, storagePath);
    // Node JS runtime — synchronous demo write. In Supabase mode this
    // becomes an upload to the private `case-files` bucket.
    try {
      mkdirSync(path.dirname(destination), { recursive: true });
      writeFileSync(destination, bytes);
    } catch (error) {
      console.error("Document upload failed:", error);
      return { error: "The document could not be saved. Please try again." };
    }
    db.counters.docs += 1;
    const now = new Date().toISOString();
    const docId = `d-${crypto.randomUUID().slice(0, 10)}`;
    db.documents.push({
      id: docId,
      caseId: kase.id,
      name: meta.data.name,
      mime: file.type,
      size: file.size,
      kind: meta.data.kind,
      uploadedById: user.id,
      uploadedByName: user.fullName,
      uploadedAt: now,
      storagePath,
    });
    addEvent(db, kase.id, "document_added", "Document filed",
      `${meta.data.name} uploaded by ${user.fullName}.`, user.id, user.fullName);
    writeAudit({ actorId: user.id, actorLabel: user.fullName, action: "document.added", targetType: "case", targetId: kase.id, detail: meta.data.name });
    revalidatePath(`/portal/cases/${kase.id}`);
    return { documentId: docId, ok: true };
  });
}

/* ------------------------------------------------------------------ */
/* Notes (judges / registrars may add non-binding case notes)          */

export async function addCaseNoteAction(
  payload: { caseId: string; note: string },
): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== "judge" && user.role !== "registrar" && user.role !== "admin") {
    throw new PermissionError();
  }
  const note = payload.note.trim();
  if (note.length < 3) return { error: "Write the note first." };
  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === payload.caseId);
    if (!kase || !canViewCase(user, kase)) throw new PermissionError();
    addEvent(db, kase.id, "note", "Note added", note, user.id, staffLabel(user));
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true };
  });
}

/* helpers ------------------------------------------------------------ */

/* Form-friendly entry points (state-aware for useActionState). */
export async function registrarReviewStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const caseId = String(formData.get("caseId") ?? "");
  const state = await registrarReviewAction({
    caseId,
    decision: String(formData.get("decision") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (state.ok) {
    // The review panel unmounts once the case status changes on revalidation,
    // so confirm the outcome via the page banner (?reviewed=1) instead of
    // in-panel text.
    redirect(`/portal/cases/${caseId}?reviewed=1`);
  }
  return state;
}

export async function closeCaseStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return closeCaseAction({ caseId: String(formData.get("caseId") ?? "") });
}

export async function submitCorrectionsStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return submitCorrectionsAction({
    caseId: String(formData.get("caseId") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
}

export async function addCaseNoteStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return addCaseNoteAction({
    caseId: String(formData.get("caseId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

export async function addCaseDocumentStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<UploadResult> {
  return addCaseDocumentAction(formData);
}

/* ------------------------------------------------------------------ */
/* Judicial assignment                                                 */

const assignSchema = z.object({
  caseId: z.string().min(1),
  judgeId: z.string().min(1),
});

/**
 * The registrar of the case's court (or an administrator) assigns the
 * judicial officer who will hear the matter. The assignee must be an
 * active judicial officer attached to that court, so the docket always
 * matches the court's own bench.
 */
export async function assignJudgeAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = assignSchema.safeParse(payload);
  if (!parsed.success) return { error: "Choose a judicial officer to assign." };
  const { caseId, judgeId } = parsed.data;

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase || !canAssignJudicialOfficer(user, kase)) throw new PermissionError();
    const judge = db.profiles.find((p) => p.id === judgeId);
    if (!judge || judge.status !== "active" || judge.role !== "judge") {
      return { error: "Choose an active judicial officer." };
    }
    if (!userHasCourt(judge, kase.courtId)) {
      return { error: "That officer does not sit at this court." };
    }

    const court = db.courts.find((c) => c.id === kase.courtId);
    const previous = kase.assignedJudgeId
      ? db.profiles.find((p) => p.id === kase.assignedJudgeId)?.fullName
      : undefined;
    const now = new Date().toISOString();
    kase.assignedJudgeId = judge.id;
    kase.updatedAt = now;
    addEvent(
      db,
      kase.id,
      "assigned",
      previous ? "Judicial assignment changed" : "Judicial assignment",
      `${previous ? `${previous} → ` : ""}${judge.fullName} (${courtRoleLabel("judge", court?.type)}).`,
      user.id,
      staffLabel(user),
    );
    notifyMany(
      [judge.id],
      "Case assigned to you",
      `${kase.reference} at ${court?.name ?? "your court"} has been assigned to your docket.`,
      `/portal/cases/${kase.id}`,
    );
    const partyIds = kase.parties.filter((p) => p.isRegistered && p.userId).map((p) => p.userId);
    notifyMany(
      partyIds,
      "Judicial officer assigned",
      `${kase.reference} will be heard by ${judge.fullName}.`,
      `/portal/cases/${kase.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "case.assigned",
      targetType: "case",
      targetId: kase.id,
      detail: `judge: ${judge.fullName}`,
    });
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/judge");
    revalidatePath("/portal/court");
    return { ok: true, message: `${judge.fullName} is now assigned to ${kase.reference}.` };
  });
}

export async function assignJudgeStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return assignJudgeAction({
    caseId: String(formData.get("caseId") ?? ""),
    judgeId: String(formData.get("judgeId") ?? ""),
  });
}

/* ------------------------------------------------------------------ */
/* Appeals across court levels                                         */

const appealSchema = z.object({
  caseId: z.string().min(1),
  appealCaseId: z.string().min(1),
});

/**
 * Links an appeal (already filed at an appellate court) to the case it
 * appeals from. The lower-court file is never moved or duplicated — the
 * relationship is recorded on the appeal with a full audit trail, and
 * both registries are notified.
 */
export async function linkAppealAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = appealSchema.safeParse(payload);
  if (!parsed.success) return { error: "Choose the appeal to link." };
  const { caseId, appealCaseId } = parsed.data;

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase || !canLinkAppeal(user, kase)) throw new PermissionError();
    if (caseId === appealCaseId) return { error: "A case cannot be linked to itself." };

    const appeal = db.cases.find((c) => c.id === appealCaseId);
    if (!appeal) return { error: "Appeal case not found." };
    if (appeal.appealOfCaseId) {
      return { error: "That case is already linked as an appeal." };
    }

    const court = db.courts.find((c) => c.id === kase.courtId);
    const appealCourt = db.courts.find((c) => c.id === appeal.courtId);
    if (!court || !appealCourt) return { error: "Court records are missing." };
    // Direction check: an appeal must go UP the hierarchy.
    if (!isHigherCourt(appealCourt.type, court.type)) {
      return {
        error: `An appeal from the ${court.type} must be lodged at a higher court — not the ${appealCourt.type}.`,
      };
    }

    const now = new Date().toISOString();
    appeal.appealOfCaseId = kase.id;
    appeal.updatedAt = now;
    addEvent(
      db,
      kase.id,
      "appeal_linked",
      "Appeal recorded",
      `${appeal.reference} at ${appealCourt.name} is an appeal against this decision.`,
      user.id,
      staffLabel(user),
    );
    addEvent(
      db,
      appeal.id,
      "appeal_linked",
      "Appeal linked to the case appealed",
      `Appeal against ${kase.reference} (${court.name}).`,
      user.id,
      staffLabel(user),
    );
    const partyIds = [
      ...new Set(
        [...kase.parties, ...appeal.parties]
          .filter((p) => p.isRegistered && p.userId)
          .map((p) => p.userId),
      ),
    ];
    notifyMany(
      partyIds,
      "Appeal recorded",
      `${appeal.reference} has been recorded as an appeal against ${kase.reference}.`,
      `/portal/cases/${appeal.id}`,
    );
    const registries = db.profiles.filter(
      (p) => p.role === "registrar" && (userHasCourt(p, appeal.courtId) || userHasCourt(p, kase.courtId)),
    );
    notifyMany(
      registries.map((r) => r.id),
      "Appeal linked across courts",
      `${appeal.reference} (${appealCourt.name}) is an appeal against ${kase.reference} (${court.name}).`,
      `/portal/cases/${appeal.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: staffLabel(user),
      action: "case.appeal_linked",
      targetType: "case",
      targetId: appeal.id,
      detail: `appeal of ${kase.id}`,
    });
    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath(`/portal/cases/${appeal.id}`);
    return { ok: true, message: `${appeal.reference} is recorded as the appeal against ${kase.reference}.` };
  });
}

export async function linkAppealStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return linkAppealAction({
    caseId: String(formData.get("caseId") ?? ""),
    appealCaseId: String(formData.get("appealCaseId") ?? ""),
  });
}

function flatten(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

function staffLabel(user: { role: string; fullName: string }): string {
  const suffix =
    user.role === "judge" ? " (Judge)" :
    user.role === "registrar" ? " (Registrar)" :
    user.role === "admin" ? " (Administrator)" : "";
  return user.fullName + suffix;
}

function addEvent(
  db: { caseEvents: CaseEvent[] },
  caseId: string,
  type: CaseEventType,
  label: string,
  detail: string,
  actorId?: string,
  actorLabel = "System",
): void {
  db.caseEvents.push({
    id: `e-${crypto.randomUUID().slice(0, 12)}`,
    caseId,
    type,
    label,
    detail,
    actorId,
    actorLabel,
    at: new Date().toISOString(),
  });
}

export async function closeCaseAction(payload: { caseId: string }): Promise<ActionState> {
  const user = await requireUser();
  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === payload.caseId);
    if (!kase || kase.status !== "accepted") return { error: "Only accepted cases can be closed." };
    const allowed =
      user.role === "admin" ||
      (user.role === "judge" && kase.assignedJudgeId === user.id) ||
      (user.role === "registrar" && userHasCourt(user, kase.courtId));
    if (!allowed) throw new PermissionError();
    const now = new Date().toISOString();
    kase.status = "closed";
    kase.updatedAt = now;
    addEvent(db, kase.id, "closed", "Case closed", "The case file was closed.", user.id, staffLabel(user));
    writeAudit({ actorId: user.id, actorLabel: staffLabel(user), action: "case.closed", targetType: "case", targetId: kase.id });
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true };
  });
}
