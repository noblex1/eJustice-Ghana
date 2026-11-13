"use server";

/**
 * Legal-assistance request actions (§9). Dual data mode:
 * `SUPABASE_DATA_MODE=supabase` routes every mutation through
 * src/lib/supabase/services-db.ts (0010/0011 schema); otherwise the demo
 * JSON store is used. Permission checks are shared by both.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser, requireRole } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { writeAudit, notifyMany } from "@/lib/audit";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getAssistanceRequestSb,
  getLawyerListingSb,
  getServiceConfigSb,
  insertAssistanceRequestSb,
  listStaffProfilesSb,
  nextAssistanceReferenceSb,
  updateAssistanceRequestSb,
} from "@/lib/supabase/services-db";
import { REGIONS } from "@/lib/constants";
import { getServiceConfig } from "@/lib/queries/services";
import { lawyerPracticeAreas } from "@/lib/queries";
import type { ActionState } from "@/lib/action-state";
import type { AssistanceRequest, AssistanceStage, PracticeArea, Region } from "@/lib/types";

function errorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

const ASSISTANCE_STAGES: AssistanceStage[] = [
  "submitted",
  "under_review",
  "lawyer_proposed",
  "in_progress",
  "matched",
  "completed",
  "rejected",
];

const optionalArea = z
  .string()
  .trim()
  .refine(
    (a) => a === "" || lawyerPracticeAreas.includes(a as PracticeArea),
    "Choose a practice area from the list",
  )
  .transform((a) => (a === "" ? undefined : a));

const optionalRegion = z
  .string()
  .trim()
  .refine(
    (r) => r === "" || REGIONS.includes(r as Region),
    "Choose a valid region",
  )
  .transform((r) => (r === "" ? undefined : r));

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

/** `description` lives in the assistance_requests table but is not part
 *  of the typed patch surface of updateAssistanceRequestSb (it is spread
 *  straight into the PostgREST update). The client clarification flow
 *  appends to it, so it is passed through with a narrow assertion. */
type AssistancePatchSb = Parameters<typeof updateAssistanceRequestSb>[1];

/* Submit (client) ---------------------------------------------------- */

const submitSchema = z.object({
  description: z
    .string()
    .trim()
    .min(40, "Describe what you need help with in at least 40 characters")
    .max(4000),
  areaOfPractice: optionalArea.optional(),
  region: optionalRegion.optional(),
  urgency: z.enum(["normal", "urgent"]).default("normal"),
});

export async function submitAssistanceRequestAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("party", "lawyer");
  const parsed = submitSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the request details.", fieldErrors: errorsOf(parsed.error) };
  }

  if (isSupabaseDataMode()) {
    const reference = await nextAssistanceReferenceSb();
    const serviceCharge = (await getServiceConfigSb()).assistanceServiceCharge;
    const { id } = await insertAssistanceRequestSb({
      reference,
      clientId: user.id,
      clientName: user.fullName,
      clientEmail: user.email,
      clientPhone: user.phone ?? "",
      areaOfPractice: parsed.data.areaOfPractice,
      region: parsed.data.region,
      description: parsed.data.description,
      urgency: parsed.data.urgency,
      serviceCharge,
    });

    notifyMany(
      await activeStaffIds(),
      "New legal assistance request",
      `${user.fullName} submitted request ${reference}.`,
      `/portal/staff/assistance/${id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.submitted",
      targetType: "assistance_request",
      targetId: id,
      detail: `${reference}${parsed.data.areaOfPractice ? ` — ${parsed.data.areaOfPractice}` : ""}`,
    });
    revalidatePath("/portal/assistance");
    revalidatePath("/portal/staff/assistance");
    return { ok: true, values: { requestId: id, reference } };
  }

  /* Demo branch: resolve the (now async) service config before the
   * synchronous store transaction. */
  const serviceCharge = (await getServiceConfig()).assistanceServiceCharge;

  return withDB((db) => {
    const now = new Date().toISOString();
    const seq = ++db.counters.assistance;
    const reference = `ASR-${new Date().getFullYear()}-${String(seq).padStart(6, "0")}`;
    const request: AssistanceRequest = {
      id: `ar-${crypto.randomUUID().slice(0, 10)}`,
      reference,
      clientId: user.id,
      clientName: user.fullName,
      clientEmail: user.email,
      clientPhone: user.phone ?? "",
      areaOfPractice: parsed.data.areaOfPractice,
      region: parsed.data.region,
      description: parsed.data.description,
      urgency: parsed.data.urgency,
      stage: "submitted",
      serviceCharge,
      paymentStatus: "unpaid",
      createdAt: now,
      updatedAt: now,
    };
    db.assistanceRequests.push(request);

    notifyMany(
      db.profiles.filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active").map((p) => p.id),
      "New legal assistance request",
      `${user.fullName} submitted request ${reference}.`,
      `/portal/staff/assistance/${request.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.submitted",
      targetType: "assistance_request",
      targetId: request.id,
      detail: `${reference}${parsed.data.areaOfPractice ? ` — ${parsed.data.areaOfPractice}` : ""}`,
    });
    revalidatePath("/portal/assistance");
    revalidatePath("/portal/staff/assistance");
    return { ok: true, values: { requestId: request.id, reference } };
  });
}

export async function submitAssistanceRequestStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return submitAssistanceRequestAction({
    description: String(formData.get("description") ?? ""),
    areaOfPractice: String(formData.get("areaOfPractice") ?? ""),
    region: String(formData.get("region") ?? ""),
    urgency: String(formData.get("urgency") ?? "normal"),
  });
}

/* Client clarification ----------------------------------------------- */

const CLIENT_UPDATABLE_STAGES: AssistanceStage[] = ["submitted", "under_review", "lawyer_proposed"];

const infoSchema = z.object({
  requestId: z.string().min(1),
  note: z.string().trim().min(5, "Add at least a few words of information").max(2000),
});

/** The client adds clarifying information while the request is still
 *  open — appended to the description as a dated update. */
export async function provideAssistanceInfoAction(payload: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = infoSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the information.", fieldErrors: errorsOf(parsed.error) };
  }

  if (isSupabaseDataMode()) {
    const request = await getAssistanceRequestSb(parsed.data.requestId);
    if (!request) return { error: "Assistance request not found." };
    if (request.clientId !== user.id) return { error: "You can only update your own request." };
    if (!CLIENT_UPDATABLE_STAGES.includes(request.stage)) {
      return { error: "This request can no longer be updated here — use messages instead." };
    }

    const stamp = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    await updateAssistanceRequestSb(request.id, {
      description: `${request.description}\n\n[Client update ${stamp}] ${parsed.data.note}`,
    } as AssistancePatchSb);

    notifyMany(
      await activeStaffIds(),
      "Client added information",
      `${request.clientName} added clarifying information to ${request.reference}.`,
      `/portal/staff/assistance/${request.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.client_update",
      targetType: "assistance_request",
      targetId: request.id,
      detail: request.reference,
    });
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    return { ok: true, message: "Information added to your request." };
  }

  return withDB((db) => {
    const request = db.assistanceRequests.find((r) => r.id === parsed.data.requestId);
    if (!request) return { error: "Assistance request not found." };
    if (request.clientId !== user.id) return { error: "You can only update your own request." };
    if (!CLIENT_UPDATABLE_STAGES.includes(request.stage)) {
      return { error: "This request can no longer be updated here — use messages instead." };
    }

    const stamp = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    request.description = `${request.description}\n\n[Client update ${stamp}] ${parsed.data.note}`;
    request.updatedAt = new Date().toISOString();

    notifyMany(
      db.profiles.filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active").map((p) => p.id),
      "Client added information",
      `${request.clientName} added clarifying information to ${request.reference}.`,
      `/portal/staff/assistance/${request.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.client_update",
      targetType: "assistance_request",
      targetId: request.id,
      detail: request.reference,
    });
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    return { ok: true, message: "Information added to your request." };
  });
}

export async function provideAssistanceInfoStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return provideAssistanceInfoAction({
    requestId: String(formData.get("requestId") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
}

/* Staff/admin processing --------------------------------------------- */

const updateSchema = z.object({
  requestId: z.string().min(1),
  stage: z.string().optional(),
  proposalNote: z.string().trim().max(2000).optional(),
  proposedLawyerId: z.string().trim().optional(),
  serviceCharge: z.coerce.number().min(0).optional(),
  staffNote: z.string().trim().max(4000).optional(),
});

export async function updateAssistanceRequestAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = updateSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the request details.", fieldErrors: errorsOf(parsed.error) };
  }
  const { requestId, stage, proposalNote, proposedLawyerId, serviceCharge, staffNote } = parsed.data;
  if (stage !== undefined && !ASSISTANCE_STAGES.includes(stage as AssistanceStage)) {
    return { error: "Choose a valid stage." };
  }

  if (isSupabaseDataMode()) {
    const request = await getAssistanceRequestSb(requestId);
    if (!request) return { error: "Assistance request not found." };

    const patch: AssistancePatchSb = {};
    if (serviceCharge !== undefined) {
      patch.serviceCharge = serviceCharge;
    }
    if (staffNote !== undefined) {
      patch.staffNotes = staffNote || null;
    }
    if (proposedLawyerId !== undefined) {
      if (proposedLawyerId === "") {
        patch.proposedLawyerId = null;
        patch.proposedLawyerName = null;
      } else {
        const listing = await getLawyerListingSb(proposedLawyerId);
        if (!listing) return { error: "Choose a valid lawyer." };
        if (listing.verification === "pending") {
          return { error: "Only verified lawyers can be proposed to a client." };
        }
        patch.proposedLawyerId = listing.id;
        patch.proposedLawyerName = listing.fullName;
      }
    }
    if (proposalNote !== undefined) {
      patch.proposalNote = proposalNote || null;
    }

    const stageChanged = stage !== undefined && stage !== request.stage;
    if (stage !== undefined && stageChanged) {
      patch.stage = stage as AssistanceStage;
    }
    await updateAssistanceRequestSb(request.id, patch);

    if (stageChanged) {
      notifyMany(
        [request.clientId],
        "Assistance request update",
        `Your request ${request.reference} is now at stage: ${stage}.`,
        `/portal/assistance/${request.id}`,
      );
    }
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.updated",
      targetType: "assistance_request",
      targetId: request.id,
      detail: `${request.reference}${stageChanged ? ` — stage ${stage}` : ""}`,
    });
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    return { ok: true, message: "Request updated." };
  }

  return withDB((db) => {
    const request = db.assistanceRequests.find((r) => r.id === requestId);
    if (!request) return { error: "Assistance request not found." };

    if (serviceCharge !== undefined) {
      request.serviceCharge = serviceCharge;
    }
    if (staffNote !== undefined) {
      request.staffNotes = staffNote || undefined;
    }
    if (proposedLawyerId !== undefined) {
      if (proposedLawyerId === "") {
        request.proposedLawyerId = undefined;
        request.proposedLawyerName = undefined;
      } else {
        const listing = db.lawyers.find((l) => l.id === proposedLawyerId);
        if (!listing) return { error: "Choose a valid lawyer." };
        if (listing.verification === "pending") {
          return { error: "Only verified lawyers can be proposed to a client." };
        }
        request.proposedLawyerId = listing.id;
        request.proposedLawyerName = listing.fullName;
      }
    }
    if (proposalNote !== undefined) {
      request.proposalNote = proposalNote || undefined;
    }

    const stageChanged = stage !== undefined && stage !== request.stage;
    if (stage !== undefined && stageChanged) {
      request.stage = stage as AssistanceStage;
    }
    request.updatedAt = new Date().toISOString();

    if (stageChanged) {
      notifyMany(
        [request.clientId],
        "Assistance request update",
        `Your request ${request.reference} is now at stage: ${stage}.`,
        `/portal/assistance/${request.id}`,
      );
    }
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.updated",
      targetType: "assistance_request",
      targetId: request.id,
      detail: `${request.reference}${stageChanged ? ` — stage ${stage}` : ""}`,
    });
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    return { ok: true, message: "Request updated." };
  });
}

export async function updateAssistanceRequestStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return updateAssistanceRequestAction({
    requestId: String(formData.get("requestId") ?? ""),
    stage: String(formData.get("stage") ?? "") || undefined,
    proposalNote: String(formData.get("proposalNote") ?? "") || undefined,
    proposedLawyerId: String(formData.get("proposedLawyerId") ?? "") || undefined,
    serviceCharge: String(formData.get("serviceCharge") ?? "") || undefined,
    staffNote: String(formData.get("staffNote") ?? "") || undefined,
  });
}

/* Rejection ----------------------------------------------------------- */

const rejectSchema = z.object({
  requestId: z.string().min(1),
  reason: z.string().trim().min(10, "Give the client a reason (at least 10 characters)").max(2000),
});

export async function rejectAssistanceRequestAction(payload: unknown): Promise<ActionState> {
  const user = await requireRole("staff", "admin");
  const parsed = rejectSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: "Check the rejection details.", fieldErrors: errorsOf(parsed.error) };
  }

  if (isSupabaseDataMode()) {
    const request = await getAssistanceRequestSb(parsed.data.requestId);
    if (!request) return { error: "Assistance request not found." };
    await updateAssistanceRequestSb(request.id, {
      stage: "rejected",
      rejectionReason: parsed.data.reason,
    });

    notifyMany(
      [request.clientId],
      "Assistance request rejected",
      `Your request ${request.reference} was rejected. See the request page for the reason.`,
      `/portal/assistance/${request.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.rejected",
      targetType: "assistance_request",
      targetId: request.id,
      detail: request.reference,
    });
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    return { ok: true, message: "Request rejected and the client notified." };
  }

  return withDB((db) => {
    const request = db.assistanceRequests.find((r) => r.id === parsed.data.requestId);
    if (!request) return { error: "Assistance request not found." };
    request.stage = "rejected";
    request.rejectionReason = parsed.data.reason;
    request.updatedAt = new Date().toISOString();

    notifyMany(
      [request.clientId],
      "Assistance request rejected",
      `Your request ${request.reference} was rejected. See the request page for the reason.`,
      `/portal/assistance/${request.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "assistance.rejected",
      targetType: "assistance_request",
      targetId: request.id,
      detail: request.reference,
    });
    revalidatePath("/portal/staff/assistance");
    revalidatePath(`/portal/staff/assistance/${request.id}`);
    revalidatePath("/portal/assistance");
    revalidatePath(`/portal/assistance/${request.id}`);
    return { ok: true, message: "Request rejected and the client notified." };
  });
}

export async function rejectAssistanceRequestStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return rejectAssistanceRequestAction({
    requestId: String(formData.get("requestId") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
}
