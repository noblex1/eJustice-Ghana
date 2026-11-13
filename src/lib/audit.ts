import "server-only";
import { AuditEvent } from "./types";
import { withDB } from "./demo/store";
import { isSupabaseDataMode } from "./supabase/server";
import { serviceSupabase } from "./supabase/server";

/** Append-only audit trail for sensitive actions: role changes, case
 *  status changes, document operations and hearing updates. */
export function writeAudit(
  entry: Omit<AuditEvent, "id" | "at">,
): void {
  if (isSupabaseDataMode()) {
    serviceSupabase()
      .from("audit_events")
      .insert({
        actor_id: entry.actorId ?? null,
        actor_label: entry.actorLabel,
        action: entry.action,
        target_type: entry.targetType,
        target_id: entry.targetId,
        detail: entry.detail ?? null,
      })
      .then(({ error }) => {
        if (error) console.error("Supabase audit insert failed:", error.message);
      });
    return;
  }
  withDB((db) => {
    db.auditEvents.push({
      ...entry,
      id: `ae-${crypto.randomUUID().slice(0, 12)}`,
      at: new Date().toISOString(),
    });
  });
}

export function notify(userId: string, title: string, body: string, link?: string): void {
  if (isSupabaseDataMode()) {
    serviceSupabase()
      .from("notifications")
      .insert({ user_id: userId, title, body, link: link ?? null })
      .then(({ error }) => {
        if (error) console.error("Supabase notification insert failed:", error.message);
      });
    return;
  }
  withDB((db) => {
    db.notifications.push({
      id: `n-${crypto.randomUUID().slice(0, 12)}`,
      userId,
      title,
      body,
      link,
      readAt: null,
      createdAt: new Date().toISOString(),
    });
  });
}

export function notifyMany(userIds: string[], title: string, body: string, link?: string): void {
  for (const uid of userIds) notify(uid, title, body, link);
}
