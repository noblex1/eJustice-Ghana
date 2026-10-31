"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { withDB } from "@/lib/demo/store";
import type { ActionState } from "@/lib/action-state";

/** Plain form variant (discards the result). */
export async function markAllReadVoidAction(): Promise<void> {
  await markAllNotificationsReadAction();
}

export async function markAllNotificationsReadAction(): Promise<ActionState> {
  const user = await requireUser();
  return withDB((db) => {
    for (const n of db.notifications) {
      if (n.userId === user.id && !n.readAt) n.readAt = new Date().toISOString();
    }
    revalidatePath("/portal/notifications");
    return { ok: true };
  });
}

export async function markNotificationReadAction(_formData: FormData): Promise<void> {
  await markAllNotificationsReadAction();
}

export async function updateProfileStateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return updateProfileAction(formData);
}

export async function updateProfileAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (fullName.length < 3) return { error: "Enter your full name." };
  return withDB((db) => {
    const target = db.profiles.find((p) => p.id === user.id);
    if (!target) return { error: "Account not found." };
    target.fullName = fullName;
    target.phone = phone || undefined;
    return { ok: true };
  });
}
