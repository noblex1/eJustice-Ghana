"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canManageHearings, canViewCase, userHasCourt } from "@/lib/permissions";
import { writeAudit, notify } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import type { CaseParty } from "@/lib/types";

const SERVICE_METHODS = ["personal", "post", "electronic", "substituted"] as const;
const METHOD_LABELS: Record<(typeof SERVICE_METHODS)[number], string> = {
  personal: "Personal delivery",
  post: "Registered post",
  electronic: "Electronic (via portal)",
  substituted: "Substituted service",
};

const serveSchema = z.object({
  caseId: z.string().min(1),
  partyIndex: z.coerce.number().int().min(0),
  method: z.enum(SERVICE_METHODS),
  note: z.string().optional(),
});

const errorsOf = (err: z.ZodError): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const issue of err.issues) out[String(issue.path[0] ?? "")] = issue.message;
  return out;
};

/** Service of process (Tier 3 #7): a registrar (their own court) or an
 *  administrator records that the case papers were served on a party.
 *  Registered parties are notified in the portal and must acknowledge. */
export async function servePartyAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!canManageHearings(user)) throw new PermissionError();

  const parsed = serveSchema.safeParse({
    caseId: String(formData.get("caseId") ?? ""),
    partyIndex: String(formData.get("partyIndex") ?? ""),
    method: String(formData.get("method") ?? ""),
    note: String(formData.get("note") ?? "") || undefined,
  });
  if (!parsed.success) {
    return { error: "Check the service details.", fieldErrors: errorsOf(parsed.error) };
  }
  const data = parsed.data;

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === data.caseId);
    if (!kase) return { error: "Case not found." };
    if (user.role === "registrar" && !userHasCourt(user, kase.courtId)) {
      throw new PermissionError();
    }
    const party = kase.parties[data.partyIndex] as CaseParty | undefined;
    if (!party) return { error: "Party not found on this case." };

    const now = new Date().toISOString();
    party.servedAt = now;
    party.servedById = user.id;
    party.serviceMethod = data.method;

    db.caseEvents.push({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: kase.id,
      type: "note",
      label: "Service effected",
      detail: `${METHOD_LABELS[data.method]} service on ${
        party.isRegistered ? party.fullName : `${party.fullName} (unregistered)`
      }${data.note ? ` — ${data.note}` : ""}.`,
      actorId: user.id,
      actorLabel: `${user.fullName} (${user.role === "admin" ? "Administrator" : "Registrar"})`,
      at: now,
    });
    if (party.isRegistered) {
      notify(
        party.userId,
        "Case papers served on you",
        `${kase.reference}: the case papers were served on you by ${METHOD_LABELS[
          data.method
        ].toLowerCase()}. Please acknowledge receipt in your portal.`,
        `/portal/cases/${kase.id}`,
      );
    }
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "service.effected",
      targetType: "case",
      targetId: kase.id,
      detail: `${METHOD_LABELS[data.method]} service on ${party.fullName}`,
    });

    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/registrar");
    return { ok: true, message: `${party.fullName} marked as served (${METHOD_LABELS[data.method].toLowerCase()}).` };
  });
}

/** The served, registered party acknowledges receipt. */
export async function acknowledgeServiceAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const caseId = String(formData.get("caseId") ?? "");

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) return { error: "Case not found." };
    if (!canViewCase(user, kase)) throw new PermissionError();
    const party = kase.parties.find(
      (p) => p.isRegistered && p.userId === user.id && p.servedAt && !p.acknowledgedAt,
    );
    if (!party) return { error: "There is no outstanding service awaiting your acknowledgement." };

    party.acknowledgedAt = new Date().toISOString();
    db.caseEvents.push({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: kase.id,
      type: "note",
      label: "Service acknowledged",
      detail: `${party.fullName} acknowledged receipt of the case papers.`,
      actorId: user.id,
      actorLabel: user.fullName,
      at: party.acknowledgedAt,
    });
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "service.acknowledged",
      targetType: "case",
      targetId: kase.id,
    });
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true, message: "Service acknowledged. Thank you." };
  });
}

/* Void + state wrappers ---------------------------------------------- */

export async function servePartyVoidAction(formData: FormData): Promise<void> {
  await servePartyAction(formData);
}

export async function servePartyStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return servePartyAction(formData);
}

export async function acknowledgeServiceVoidAction(formData: FormData): Promise<void> {
  await acknowledgeServiceAction(formData);
}

export async function acknowledgeServiceStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return acknowledgeServiceAction(formData);
}
