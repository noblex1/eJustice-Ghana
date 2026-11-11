"use server";

/**
 * In-app messaging (§3, §10) server actions: start a conversation, send
 * messages, mark read and close. Every action re-checks the session and
 * participant permissions server-side — UI affordances are never the
 * security boundary.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import { writeAudit, notify, notifyMany } from "@/lib/audit";
import { canJoinConversation } from "@/lib/permissions";
import { getLawyerListingById, listStaffProfiles } from "@/lib/queries/services";
import type { ActionState } from "@/lib/action-state";
import type { ConversationMessage, Profile } from "@/lib/types";

const startSchema = z.object({
  context: z.enum(["application", "assistance", "lawyer", "general"]),
  contextRef: z.string().trim().max(120).optional(),
  subject: z.string().trim().min(4, "Give the enquiry a subject (at least 4 characters).").max(160, "Keep the subject under 160 characters."),
  lawyerId: z.string().trim().optional(),
  firstMessage: z.string().trim().min(5, "Write your first message (at least 5 characters).").max(4000, "Keep the message under 4000 characters."),
});

const sendSchema = z.object({
  conversationId: z.string().trim().min(1),
  body: z.string().trim().min(1, "Type a message before sending.").max(4000, "Keep the message under 4000 characters."),
});

const readSchema = z.object({ conversationId: z.string().trim().min(1) });

const closeSchema = z.object({ conversationId: z.string().trim().min(1) });

function messageOut(
  conversationId: string,
  user: { id: string; fullName: string; role: Profile["role"] },
  body: string,
  now: string,
): ConversationMessage {
  return {
    id: `msg-${crypto.randomUUID().slice(0, 12)}`,
    conversationId,
    senderId: user.id,
    senderName: user.fullName,
    senderRole: user.role,
    body,
    reads: { [user.id]: now },
    createdAt: now,
  };
}

/* ------------------------------------------------------------------ */
/* Start a conversation                                                */

export async function startConversationAction(payload: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = startSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const { context, subject, firstMessage } = parsed.data;
  const contextRef = parsed.data.contextRef || undefined;
  const lawyerIdInput = parsed.data.lawyerId || undefined;

  // Lawyer-context conversations are routed to the lawyer's platform
  // account — the listing must be linked to a registered user.
  let lawyerId: string | undefined;
  let lawyerName: string | undefined;
  if (context === "lawyer") {
    if (!lawyerIdInput) return { error: "This enquiry is not linked to a lawyer listing." };
    const listing = getLawyerListingById(lawyerIdInput);
    if (!listing) return { error: "That lawyer listing could not be found." };
    if (!listing.userId) {
      return { error: "This lawyer has not registered on the platform yet." };
    }
    if (listing.userId === user.id) return { error: "You cannot start an enquiry with your own listing." };
    lawyerId = listing.userId;
    lawyerName = listing.fullName;
  }

  const conversationId = withDB((db) => {
    const now = new Date().toISOString();

    // Reuse an open conversation with the same scope instead of spawning
    // a duplicate thread per message.
    const existing = db.conversations.find(
      (c) =>
        c.context === context &&
        c.clientId === user.id &&
        c.status === "open" &&
        (c.lawyerId ?? undefined) === lawyerId &&
        (c.contextRef ?? undefined) === contextRef,
    );
    if (existing) {
      db.messages.push(messageOut(existing.id, user, firstMessage, now));
      existing.lastMessageAt = now;
      writeAudit({
        actorId: user.id,
        actorLabel: user.fullName,
        action: "message.sent",
        targetType: "conversation",
        targetId: existing.id,
        detail: `Context: ${context}`,
      });
      return existing.id;
    }

    const id = `cv-${crypto.randomUUID().slice(0, 12)}`;
    db.conversations.push({
      id,
      context,
      contextRef,
      contextLabel: lawyerName ? `${lawyerName} — enquiry` : undefined,
      subject,
      clientId: user.id,
      clientName: user.fullName,
      lawyerId,
      lawyerName,
      status: "open",
      lastMessageAt: now,
      createdAt: now,
    });
    db.messages.push(messageOut(id, user, firstMessage, now));

    // Notify the counterpart: lawyer enquiries go to the lawyer;
    // application/assistance/general enquiries go to the service desk.
    if (lawyerId) {
      notify(
        lawyerId,
        "New enquiry from a client",
        `${user.fullName}: "${subject}"`,
        `/portal/messages/${id}`,
      );
    } else {
      notifyMany(
        listStaffProfiles().map((p) => p.id),
        "New client enquiry",
        `${user.fullName}: "${subject}"`,
        `/portal/messages/${id}`,
      );
    }

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "message.sent",
      targetType: "conversation",
      targetId: id,
      detail: `Context: ${context}`,
    });
    return id;
  });

  revalidatePath("/portal/messages");
  return { ok: true, id: conversationId, values: { conversationId } };
}

/* ------------------------------------------------------------------ */
/* Send a message in an existing conversation                          */

export async function sendConversationMessageAction(
  payload: { conversationId: string; body: string },
): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = sendSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the message." };
  }
  const { conversationId, body } = parsed.data;

  const allowed = withDB((db) => {
    const conversation = db.conversations.find((c) => c.id === conversationId);
    if (!conversation) return null;
    if (!canJoinConversation(user, conversation)) return null;
    if (conversation.status === "closed") return null;

    const now = new Date().toISOString();
    db.messages.push(messageOut(conversationId, user, body, now));
    conversation.lastMessageAt = now;

    // Notify the other participants (client ↔ staff, or client ↔ lawyer).
    const others = [conversation.clientId, conversation.staffId, conversation.lawyerId].filter(
      (id): id is string => !!id && id !== user.id,
    );
    if (others.length > 0) {
      notifyMany(
        others,
        `New message — ${conversation.subject}`,
        `${user.fullName}: ${body.slice(0, 120)}${body.length > 120 ? "…" : ""}`,
        `/portal/messages/${conversationId}`,
      );
    } else if (conversation.clientId === user.id && !conversation.lawyerId) {
      // Unassigned support enquiry — the service desk must hear it.
      notifyMany(
        listStaffProfiles().map((p) => p.id),
        `New message — ${conversation.subject}`,
        `${user.fullName}: ${body.slice(0, 120)}${body.length > 120 ? "…" : ""}`,
        `/portal/messages/${conversationId}`,
      );
    }

    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "message.sent",
      targetType: "conversation",
      targetId: conversationId,
    });
    return conversationId;
  });

  if (!allowed) return { error: "You cannot send a message in this conversation." };
  revalidatePath(`/portal/messages/${conversationId}`);
  revalidatePath("/portal/messages");
  return { ok: true, values: { conversationId } };
}

/* ------------------------------------------------------------------ */
/* Mark read                                                           */

export async function markConversationReadAction(
  payload: { conversationId: string },
): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = readSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid request." };

  withDB((db) => {
    const conversation = db.conversations.find((c) => c.id === parsed.data.conversationId);
    if (!conversation || !canJoinConversation(user, conversation)) return;
    const now = new Date().toISOString();
    for (const m of db.messages) {
      if (m.conversationId !== conversation.id) continue;
      if (m.senderId === user.id) continue;
      if (m.reads[user.id]) continue;
      m.reads[user.id] = now;
    }
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Close a conversation                                                */

export async function closeConversationAction(payload: { conversationId: string }): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = closeSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid request." };

  const closed = withDB((db) => {
    const conversation = db.conversations.find((c) => c.id === parsed.data.conversationId);
    if (!conversation) return null;
    const mayClose =
      user.role === "admin" ||
      user.role === "staff" ||
      conversation.lawyerId === user.id ||
      conversation.staffId === user.id;
    if (!mayClose) return null;
    if (conversation.status === "closed") return conversation.id;
    conversation.status = "closed";
    notify(
      conversation.clientId,
      "Conversation closed",
      `"${conversation.subject}" was closed by ${user.fullName}. You may start a new enquiry at any time.`,
      `/portal/messages/${conversation.id}`,
    );
    writeAudit({
      actorId: user.id,
      actorLabel: user.fullName,
      action: "conversation.closed",
      targetType: "conversation",
      targetId: conversation.id,
    });
    return conversation.id;
  });

  if (!closed) return { error: "You do not have permission to close this conversation." };
  revalidatePath(`/portal/messages/${closed}`);
  revalidatePath("/portal/messages");
  return { ok: true, id: closed };
}

/* ------------------------------------------------------------------ */
/* State-aware / form wrappers (useActionState / plain forms)           */

export async function startConversationStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return startConversationAction({
    context: formData.get("context") ?? undefined,
    contextRef: formData.get("contextRef") ?? undefined,
    subject: formData.get("subject"),
    lawyerId: formData.get("lawyerId") ?? undefined,
    firstMessage: formData.get("firstMessage"),
  });
}

export async function sendConversationMessageStateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return sendConversationMessageAction({
    conversationId: String(formData.get("conversationId") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
}

export async function closeConversationFormVoidAction(formData: FormData): Promise<void> {
  try {
    await closeConversationAction({ conversationId: String(formData.get("conversationId") ?? "") });
  } catch {
    // Result discarded in plain-form mode; the thread still renders.
  }
}
