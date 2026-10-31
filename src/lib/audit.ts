import "server-only";
import { AuditEvent } from "./types";
import { withDB } from "./demo/store";

/** Append-only audit trail for sensitive actions: role changes, case
 *  status changes, document operations and hearing updates. */
export function writeAudit(
  entry: Omit<AuditEvent, "id" | "at">,
): void {
  withDB((db) => {
    db.auditEvents.push({
      ...entry,
      id: `ae-${crypto.randomUUID().slice(0, 12)}`,
      at: new Date().toISOString(),
    });
  });
}

export function notify(userId: string, title: string, body: string, link?: string): void {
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
