"use server";

/**
 * Case-application actions (§1–§3) — the eJustice Ghana filing-assistant
 * service. An application is the organisation's own pipeline record; it
 * becomes a court case only after staff file it at the court and the
 * court accepts the filing.
 *
 * Dual data mode: `SUPABASE_DATA_MODE=supabase` routes every mutation
 * through src/lib/supabase/services-db.ts (0010/0011 schema); otherwise
 * the demo JSON store is used. Permission checks are shared by both.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeFileSync } from "fs";
import path from "path";
import {
  acceptedMimeTypes,
  MAX_UPLOAD_BYTES,
  UPLOAD_TOO_LARGE_MESSAGE,
  flattenIssues,
} from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { withDB, uploadsDir } from "@/lib/demo/store";
import {
  PermissionError,
  canClientUpdateApplication,
  canProcessApplications,
} from "@/lib/permissions";
import { writeAudit, notifyMany } from "@/lib/audit";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getApplicationByIdSb,
  getCaseTypeSb,
  getCourtByIdSb,
  insertApplicationEventSb,
  insertApplicationSb,
  insertApplicationDocumentSb,
  listStaffProfilesSb,
  nextApplicationReferenceSb,
  updateApplicationSb,
  type ApplicationEventType,
  type AppDocCategory,
} from "@/lib/supabase/services-db";
import { applicationObjectPath, uploadToCaseFilesSb } from "@/lib/supabase/storage";
import type { ActionState } from "@/lib/action-state";
import type { ApplicationEvent } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Validation                                                          */

/* Same field patterns as the court filing wizard (validation.ts). */
const applicantSchema = z.object({
  fullName: z.string().trim().min(3, "Enter the full name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[0+][0-9 ()-]{6,20}$/, "Enter a valid phone number"),
  address: z.string().trim().min(5, "Enter an address").max(400),
});

const opposingPartySchema = z.object({
  fullName: z.string().trim().min(3, "Enter the party's full name").max(120),
  address: z.string().trim().min(5, "Enter the party's address").max(400),
  phone: z
    .string()
    .trim()
    .regex(/^[0+][0-9 ()-]{6,20}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
});

const submitSchema = z.object({
  caseTypeId: z.string().min(1, "Choose a case type"),
  courtId: z.string().optional().or(z.literal("")),
  applicant: applicantSchema,
  opposingParty: opposingPartySchema.optional(),
  title: z
    .string()
    .trim()
    .min(8, "Give the matter a short title")
    .max(140),
  description: z
    .string()
    .trim()
    .min(
      40,
      "Describe the matter in 40 characters or more so our staff can review it",
    )
    .max(5000),
  extraInfo: z.record(z.string(), z.string()).optional().default({}),
});

const provideInfoSchema = z.object({
  applicationId: z.string().min(1),
  note: z.string().trim().max(5000).optional().or(z.literal("")),
  extraAnswers: z.record(z.string(), z.string()).optional(),
});

/* Shared helpers ----------------------------------------------------- */

/** All active staff/admin ids — notification recipients. Works in both
 *  data modes (audit.ts routes the writes). */
async function activeStaffIds(): Promise<string[]> {
  if (isSupabaseDataMode()) {
    return (await listStaffProfilesSb()).map((p) => p.id);
  }
  const { getDB } = await import("@/lib/demo/store");
  return getDB()
    .profiles.filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
    .map((p) => p.id);
}

/* ------------------------------------------------------------------ */
/* Submit an application (client side of the service)                  */

/** Creates a CaseApplication at stage "submitted" with an
 *  `EGA-YYYY-NNNNNN` reference and notifies eJustice staff. */
export async function submitApplicationAction(payload: unknown): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== "party" && user.role !== "lawyer") {
    throw new PermissionError("Only registered clients and lawyers can submit applications.");
  }

  const parsed = submitSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: "Some details need attention before you can submit.",
      fieldErrors: flattenIssues(parsed.error),
    };
  }
  const data = parsed.data;

  if (isSupabaseDataMode()) {
    const caseType = await getCaseTypeSb(data.caseTypeId);
    if (!caseType || !caseType.active) {
      return { error: "That case type is not currently available." };
    }
    if (data.courtId && !(await getCourtByIdSb(data.courtId))) {
      return { error: "Choose a valid court." };
    }

    const reference = await nextApplicationReferenceSb();
    const { id } = await insertApplicationSb({
      reference,
      caseTypeId: caseType.id,
      courtId: data.courtId || undefined,
      applicantId: user.id,
      applicantName: data.applicant.fullName,
      applicantEmail: data.applicant.email,
      applicantPhone: data.applicant.phone,
      applicantAddress: data.applicant.address,
      opposingParty:
        data.opposingParty && data.opposingParty.fullName
          ? {
              fullName: data.opposingParty.fullName,
              address: data.opposingParty.address,
              phone: data.opposingParty.phone || undefined,
              email: data.opposingParty.email || undefined,
            }
          : undefined,
      title: data.title,
      description: data.description,
      extraInfo: { ...data.extraInfo },
    });

    await insertApplicationEventSb({
      applicationId: id,
      type: "submitted",
      label: "Application submitted",
      detail: "Application submitted online; awaiting review by eJustice Ghana staff.",
      actorId: user.id,
      actorLabel: user.fullName,
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.submitted",
      targetType: "application",
      targetId: id,
      detail: `${caseType.name} — ${reference}`,
    });
    notifyMany(
      await activeStaffIds(),
      "New case application",
      `${reference} — ${caseType.name} submitted by ${user.fullName}.`,
      `/portal/staff/applications/${id}`,
    );

    revalidatePath("/portal/applications");
    revalidatePath("/portal/staff");
    return { ok: true, values: { applicationId: id, reference } };
  }

  const result = withDB((db) => {
    const caseType = db.caseTypes.find((t) => t.id === data.caseTypeId);
    if (!caseType || !caseType.active) {
      return { error: "That case type is not currently available." } as const;
    }
    if (data.courtId && !db.courts.some((c) => c.id === data.courtId)) {
      return { error: "Choose a valid court." } as const;
    }

    db.counters.applications += 1;
    const year = new Date().getFullYear();
    const reference = `EGA-${year}-${String(db.counters.applications).padStart(6, "0")}`;
    const now = new Date().toISOString();
    const id = `ap-${crypto.randomUUID().slice(0, 10)}`;

    db.applications.push({
      id,
      reference,
      caseTypeId: caseType.id,
      courtId: data.courtId || undefined,
      applicantId: user.id,
      applicantName: data.applicant.fullName,
      applicantEmail: data.applicant.email,
      applicantPhone: data.applicant.phone,
      applicantAddress: data.applicant.address,
      opposingParty:
        data.opposingParty && data.opposingParty.fullName
          ? {
              fullName: data.opposingParty.fullName,
              address: data.opposingParty.address,
              phone: data.opposingParty.phone || undefined,
              email: data.opposingParty.email || undefined,
            }
          : undefined,
      title: data.title,
      description: data.description,
      extraInfo: { ...data.extraInfo },
      stage: "submitted",
      paymentStatus: "unpaid",
      createdAt: now,
      updatedAt: now,
    });

    addApplicationEvent(
      db,
      id,
      "submitted",
      "Application submitted",
      "Application submitted online; awaiting review by eJustice Ghana staff.",
      user.id,
      user.fullName,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.submitted",
      targetType: "application",
      targetId: id,
      detail: `${caseType.name} — ${reference}`,
    });

    const staffIds = db.profiles
      .filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
      .map((p) => p.id);
    notifyMany(
      staffIds,
      "New case application",
      `${reference} — ${caseType.name} submitted by ${user.fullName}.`,
      `/portal/staff/applications/${id}`,
    );

    return { id, reference } as const;
  });

  if ("error" in result) {
    return { error: result.error };
  }

  revalidatePath("/portal/applications");
  revalidatePath("/portal/staff");
  return { ok: true, values: { applicationId: result.id, reference: result.reference } };
}

/* ------------------------------------------------------------------ */
/* Application documents                                               */

export interface UploadResult extends ActionState {
  documentId?: string;
}

const DOC_CATEGORIES: AppDocCategory[] = ["client", "filing", "receipt", "acknowledgement", "other"];

/** Client/staff upload for an application document. Bytes live under
 *  .data/uploads/<applicationId>/ in demo mode and in the private
 *  `case-files` bucket in Supabase mode. */
export async function uploadApplicationDocumentAction(
  formData: FormData,
): Promise<UploadResult> {
  const user = await requireUser();
  const applicationId = String(formData.get("applicationId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const requirementRaw = String(formData.get("requirement") ?? "").trim();
  const categoryRaw = String(formData.get("category") ?? "client");
  const file = formData.get("file");

  if (name.length < 3) {
    return { error: "Name the document.", fieldErrors: { name: "Name the document." } };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file to upload.", fieldErrors: { file: "Choose a file to upload." } };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: UPLOAD_TOO_LARGE_MESSAGE, fieldErrors: { file: UPLOAD_TOO_LARGE_MESSAGE } };
  }
  if (!acceptedMimeTypes.includes(file.type)) {
    return {
      error: "Allowed file types: PDF, JPG, PNG, DOC, DOCX.",
      fieldErrors: { file: "Allowed file types: PDF, JPG, PNG, DOC, DOCX." },
    };
  }
  const category = (DOC_CATEGORIES as string[]).includes(categoryRaw)
    ? (categoryRaw as AppDocCategory)
    : "client";
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isSupabaseDataMode()) {
    const application = await getApplicationByIdSb(applicationId);
    if (!application) {
      return { error: "Application not found." };
    }
    const isClient = canClientUpdateApplication(user, application);
    const isStaff = canProcessApplications(user);
    if (!isClient && !isStaff) throw new PermissionError();

    let requirement: string | undefined;
    if (requirementRaw) {
      const caseType = await getCaseTypeSb(application.caseTypeId);
      if (!caseType || !caseType.requiredDocuments.includes(requirementRaw)) {
        return { error: "Choose a required document from this case type's list." };
      }
      requirement = requirementRaw;
    }

    const safeName = file.name.replace(/[^\w.-]+/g, "-");
    const storagePath = applicationObjectPath(application.id, safeName);
    await uploadToCaseFilesSb(storagePath, bytes, file.type);

    const docId = `ad-${crypto.randomUUID().slice(0, 10)}`;
    await insertApplicationDocumentSb({
      id: docId,
      applicationId: application.id,
      name,
      mime: file.type,
      size: file.size,
      requirement,
      category,
      uploadedById: user.id,
      uploadedByName: user.fullName,
      uploadedByRole: user.role,
      storagePath,
      uploadedAt: new Date().toISOString(),
    });

    await insertApplicationEventSb({
      applicationId: application.id,
      type: "document_added",
      label: "Document added",
      detail: `${name}${requirement ? ` (${requirement})` : ""} uploaded by ${user.fullName}.`,
      actorId: user.id,
      actorLabel: user.fullName,
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.document_added",
      targetType: "application",
      targetId: application.id,
      detail: name,
    });

    if (isClient) {
      notifyMany(
        await activeStaffIds(),
        "Document added to application",
        `${application.reference}: ${name} uploaded by the client.`,
        `/portal/staff/applications/${application.id}`,
      );
    }

    revalidatePath(`/portal/applications/${application.id}`);
    revalidatePath("/portal/applications");
    revalidatePath("/portal/staff");
    return { ok: true, documentId: docId };
  }

  const result = withDB((db) => {
    const application = db.applications.find((a) => a.id === applicationId);
    if (!application) {
      return { error: "Application not found." } as const;
    }
    const isClient = canClientUpdateApplication(user, application);
    const isStaff = canProcessApplications(user);
    if (!isClient && !isStaff) throw new PermissionError();

    const caseType = db.caseTypes.find((t) => t.id === application.caseTypeId);
    let requirement: string | undefined;
    if (requirementRaw) {
      if (!caseType || !caseType.requiredDocuments.includes(requirementRaw)) {
        return { error: "Choose a required document from this case type's list." } as const;
      }
      requirement = requirementRaw;
    }

    const safeName = file.name.replace(/[^\w.-]+/g, "-");
    const storagePath = `${application.id}/${crypto.randomUUID()}-${safeName}`;
    // Node JS runtime — synchronous demo write. In Supabase mode this
    // becomes an upload to the private `case-files` bucket.
    writeFileSync(path.join(uploadsDir(), storagePath), bytes);

    const now = new Date().toISOString();
    const docId = `ad-${crypto.randomUUID().slice(0, 10)}`;
    db.applicationDocuments.push({
      id: docId,
      applicationId: application.id,
      name,
      mime: file.type,
      size: file.size,
      requirement,
      category,
      uploadedById: user.id,
      uploadedByName: user.fullName,
      uploadedByRole: user.role,
      storagePath,
      uploadedAt: now,
    });
    application.updatedAt = now;

    addApplicationEvent(
      db,
      application.id,
      "document_added",
      "Document added",
      `${name}${requirement ? ` (${requirement})` : ""} uploaded by ${user.fullName}.`,
      user.id,
      user.fullName,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.document_added",
      targetType: "application",
      targetId: application.id,
      detail: name,
    });

    /* A client upload alerts the processing team (assigned staff first
     * is implicit — small-team model notifies all active staff). */
    if (isClient) {
      const staffIds = db.profiles
        .filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
        .map((p) => p.id);
      notifyMany(
        staffIds,
        "Document added to application",
        `${application.reference}: ${name} uploaded by the client.`,
        `/portal/staff/applications/${application.id}`,
      );
    }

    revalidatePath(`/portal/applications/${application.id}`);
    revalidatePath("/portal/applications");
    revalidatePath("/portal/staff");
    return { documentId: docId } as const;
  });

  if ("error" in result) {
    return { error: result.error };
  }
  return { ok: true, documentId: result.documentId };
}

/** useActionState wrapper — form actions receive (prevState, formData). */
export async function uploadApplicationDocumentStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<UploadResult> {
  return uploadApplicationDocumentAction(formData);
}

/* ------------------------------------------------------------------ */
/* Information requests (§2) — client responds                         */

/** Client answers a staff information request: appends the note to the
 *  description, merges any extra answers and returns the file to review. */
export async function provideInfoAction(payload: {
  applicationId: string;
  note: string;
  extraAnswers?: Record<string, string>;
}): Promise<ActionState> {
  const user = await requireUser();
  const parsed = provideInfoSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the information you provided.", fieldErrors: flattenIssues(parsed.error) };
  }
  const { applicationId, note, extraAnswers } = parsed.data;
  const trimmedNote = (note ?? "").trim();
  const hasAnswers = extraAnswers && Object.values(extraAnswers).some((v) => v.trim());
  if (!trimmedNote && !hasAnswers) {
    return { error: "Write a response or answer the questions first.", fieldErrors: { note: "Write a response first." } };
  }
  if (trimmedNote && trimmedNote.length < 10) {
    return { error: "Write at least 10 characters.", fieldErrors: { note: "Write at least 10 characters." } };
  }

  if (isSupabaseDataMode()) {
    const application = await getApplicationByIdSb(applicationId);
    if (!application || !canClientUpdateApplication(user, application)) {
      throw new PermissionError();
    }
    if (application.stage !== "awaiting_info") {
      return { error: "This application is not currently awaiting information." };
    }

    const description = trimmedNote
      ? `${application.description}\n\nAdditional information (${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}): ${trimmedNote}`
      : application.description;
    const extraInfo = { ...application.extraInfo };
    for (const [key, value] of Object.entries(extraAnswers ?? {})) {
      if (value.trim()) extraInfo[key] = value.trim();
    }

    await updateApplicationSb(application.id, {
      description,
      extraInfo,
      stage: "under_review",
    });
    await insertApplicationEventSb({
      applicationId: application.id,
      type: "info_provided",
      label: "Information provided",
      detail: trimmedNote || "The client answered the requested questions.",
      actorId: user.id,
      actorLabel: user.fullName,
      visibleToClient: true,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.info_provided",
      targetType: "application",
      targetId: application.id,
    });

    const staffIds = application.assignedStaffId
      ? [application.assignedStaffId]
      : await activeStaffIds();
    notifyMany(
      staffIds,
      "Information provided",
      `${application.reference}: the client responded to your information request.`,
      `/portal/staff/applications/${application.id}`,
    );

    revalidatePath(`/portal/applications/${application.id}`);
    revalidatePath("/portal/staff");
    return { ok: true };
  }

  return withDB((db) => {
    const application = db.applications.find((a) => a.id === applicationId);
    if (!application || !canClientUpdateApplication(user, application)) {
      throw new PermissionError();
    }
    if (application.stage !== "awaiting_info") {
      return { error: "This application is not currently awaiting information." };
    }

    const now = new Date().toISOString();
    if (trimmedNote) {
      application.description = `${application.description}\n\nAdditional information (${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}): ${trimmedNote}`;
    }
    for (const [key, value] of Object.entries(extraAnswers ?? {})) {
      if (value.trim()) application.extraInfo[key] = value.trim();
    }
    application.stage = "under_review";
    application.updatedAt = now;

    addApplicationEvent(
      db,
      application.id,
      "info_provided",
      "Information provided",
      trimmedNote || "The client answered the requested questions.",
      user.id,
      user.fullName,
      true,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "application.info_provided",
      targetType: "application",
      targetId: application.id,
    });

    const staffIds = application.assignedStaffId
      ? [application.assignedStaffId]
      : db.profiles
          .filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
          .map((p) => p.id);
    notifyMany(
      staffIds,
      "Information provided",
      `${application.reference}: the client responded to your information request.`,
      `/portal/staff/applications/${application.id}`,
    );

    revalidatePath(`/portal/applications/${application.id}`);
    revalidatePath("/portal/staff");
    return { ok: true };
  });
}

/** useActionState wrapper for the client information form. */
export async function provideInfoStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return provideInfoAction({
    applicationId: String(formData.get("applicationId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

/* helpers ------------------------------------------------------------ */

function addApplicationEvent(
  db: { applicationEvents: ApplicationEvent[] },
  applicationId: string,
  type: ApplicationEventType,
  label: string,
  detail: string,
  actorId?: string,
  actorLabel = "System",
  visibleToClient = true,
): void {
  db.applicationEvents.push({
    id: `ape-${crypto.randomUUID().slice(0, 12)}`,
    applicationId,
    type,
    label,
    detail,
    actorId,
    actorLabel,
    visibleToClient,
    at: new Date().toISOString(),
  });
}
