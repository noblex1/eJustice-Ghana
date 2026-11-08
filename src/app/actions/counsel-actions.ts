"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { PermissionError, canViewCase } from "@/lib/permissions";
import { writeAudit, notify } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import type { CaseRecord, CaseParty } from "@/lib/types";

function staff(user: { fullName: string; role: string }): string {
  return user.fullName + (user.role === "lawyer" ? " (Counsel)" : "");
}

function isActingParty(kase: CaseRecord, userId: string): CaseParty | undefined {
  // The party themself, or the person who filed on their behalf.
  return (
    kase.parties.find((p) => p.isRegistered && p.userId === userId) ??
    (kase.filedById === userId
      ? kase.parties.find((p) => p.isRegistered && p.userId === userId) ?? kase.parties[0]
      : undefined)
  );
}

/** A case party (or the admin on their behalf) invites a lawyer to act
 *  as counsel, identified by Ghana Bar enrolment number or by the
 *  platform email of their directory-listed account. */
export async function inviteCounselAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const caseId = String(formData.get("caseId") ?? "");
  const identifier = String(formData.get("identifier") ?? "").trim();
  const partyIndex = Number(String(formData.get("partyIndex") ?? ""));
  if (identifier.length < 3) return { error: "Enter the lawyer's Bar number or platform email." };

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) return { error: "Case not found." };
    if (!canViewCase(user, kase)) throw new PermissionError();

    const acting = isActingParty(kase, user.id);
    // Registrars/admin may invite on behalf of any party (administrative
    // assistance at the registry); parties only for themselves.
    const target =
      user.role === "admin" || user.role === "registrar"
        ? kase.parties[Number.isInteger(partyIndex) && partyIndex >= 0 && partyIndex < kase.parties.length ? partyIndex : 0]
        : acting;
    if (user.role !== "admin" && user.role !== "registrar" && !acting) {
      return { error: "Only a party to this case (or an administrator) may invite counsel." };
    }
    if (!target) return { error: "Party not found." };

    // Resolve the lawyer: bar number first, else directory email.
    const needle = identifier.toLowerCase();
    const listing =
      db.lawyers.find(
        (l) => (l.ghanaBarNumber ?? "").toLowerCase() === needle.replace(/\s+/g, ""),
      ) ?? db.lawyers.find((l) => (l.email ?? "").toLowerCase() === needle);
    const listingVerified =
      listing && (listing.verification === "verified" || listing.verification === undefined);

    if (!listing || !listingVerified) {
      return {
        error:
          "No verified legal practitioner matches that Bar number or email in the directory. Invite by verified Bar enrolment number.",
      };
    }
    if (!listing.userId) {
      return { error: "That practitioner is directory-listed but has no platform account yet — ask them to register at /signup with the same Bar number." };
    }
    if (target.repLawyerStatus === "active" && target.repLawyerId === listing.userId) {
      return { error: "That lawyer already represents this party on the case." };
    }

    target.repLawyerId = listing.userId;
    target.repLawyerStatus = "invited";

    const lawyer = db.profiles.find((p) => p.id === listing.userId);
    if (lawyer) {
      notify(
        lawyer.id,
        "Counsel engagement request",
        `${kase.reference}: ${target.fullName} asks you to appear as counsel. Review the case file and respond.`,
        `/portal/cases/${kase.id}`,
      );
    }
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "counsel.invited",
      targetType: "case",
      targetId: kase.id,
      detail: `${listing.fullName} for ${target.fullName} (bar ${listing.ghanaBarNumber})`,
    });

    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/cases");
    return { ok: true, message: `Invitation sent to ${listing.fullName}. It stands until they accept or decline in their dashboard.` };
  });
}

/** The invited lawyer accepts or declines the representation. */
export async function respondCounselAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const caseId = String(formData.get("caseId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!["accept", "decline"].includes(decision)) return { error: "Choose a response." };

  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) return { error: "Case not found." };
    const party = kase.parties.find(
      (p) => p.repLawyerId === user.id && p.repLawyerStatus === "invited",
    );
    if (!party) return { error: "You have no pending engagement for this case." };

    party.repLawyerStatus = decision === "accept" ? "active" : "declined";
    if (decision === "decline") {
      // Declining releases the slot — the party must re-invite.
      party.repLawyerId = undefined;
    }

    const now = new Date().toISOString();
    db.caseEvents.push({
      id: `e-${crypto.randomUUID().slice(0, 12)}`,
      caseId: kase.id,
      type: "note",
      label: decision === "accept" ? "Counsel engaged" : "Counsel declined",
      detail:
        decision === "accept"
          ? `${user.fullName} accepted to act as counsel for ${party.fullName}.`
          : `${user.fullName} declined the engagement for ${party.fullName}. The party may invite other counsel.`,
      actorId: user.id,
      actorLabel: staff(user),
      at: now,
    });
    for (const p of kase.parties.filter((x) => x.isRegistered && x.userId !== user.id)) {
      notify(
        p.userId,
        decision === "accept" ? "Counsel engaged" : "Counsel declined",
        decision === "accept"
          ? `${kase.reference}: ${user.fullName} now acts as your counsel and can see the case file.`
          : `${kase.reference}: ${user.fullName} declined your representation request.`,
        `/portal/cases/${kase.id}`,
      );
    }
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: decision === "accept" ? "counsel.accepted" : "counsel.declined",
      targetType: "case",
      targetId: kase.id,
      detail: `For ${party.fullName}`,
    });

    revalidatePath(`/portal/cases/${kase.id}`);
    revalidatePath("/portal/cases");
    return { ok: true, message: decision === "accept" ? "Engagement accepted — the case is in your list." : "Declined. The party may invite other counsel." };
  });
}

/** Party (or admin) ends the representation. */
export async function disengageCounselAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const caseId = String(formData.get("caseId") ?? "");
  const partyIndex = Number(String(formData.get("partyIndex") ?? ""));
  return withDB((db) => {
    const kase = db.cases.find((c) => c.id === caseId);
    if (!kase) return { error: "Case not found." };
    const acting = isActingParty(kase, user.id);
    const target =
      user.role === "admin" || user.role === "registrar"
        ? kase.parties[Number.isInteger(partyIndex) && partyIndex >= 0 && partyIndex < kase.parties.length ? partyIndex : 0]
        : acting;
    if (user.role !== "admin" && user.role !== "registrar" && !acting) {
      return { error: "Only the represented party (or an administrator) may end a representation." };
    }
    if (!target) return { error: "Party not found." };
    if (!target.repLawyerId) return { error: "This party has no counsel on record." };
    const oldId = target.repLawyerId;
    target.repLawyerId = undefined;
    target.repLawyerStatus = undefined;
    const old = db.profiles.find((p) => p.id === oldId);
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "counsel.disengaged",
      targetType: "case",
      targetId: kase.id,
      detail: `${old?.fullName ?? oldId} no longer acts for ${target.fullName}`,
    });
    revalidatePath(`/portal/cases/${kase.id}`);
    return { ok: true, message: "Representation ended." };
  });
}

/* State-aware forms (useActionState) --------------------------------- */

export async function inviteCounselStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return inviteCounselAction(formData);
}

export async function respondCounselStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return respondCounselAction(formData);
}

export async function respondCounselVoidAction(formData: FormData): Promise<void> {
  await respondCounselAction(formData);
}

export async function disengageCounselStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return disengageCounselAction(formData);
}
