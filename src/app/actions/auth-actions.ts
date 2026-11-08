"use server";

import { redirect } from "next/navigation";
import { flattenIssues, signInSchema, signUpSchema, changePasswordSchema } from "@/lib/validation";
import {
  changeOwnPassword,
  landingForRole,
  requireUser,
  signIn,
  signUp,
  startSession,
  signOutUser,
} from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/email";
import type { ActionState } from "@/lib/action-state";

export async function signInAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signInSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: flattenIssues(parsed.error) };
  }
  const result = await signIn(parsed.data.email, parsed.data.password);
  if (!result.ok) {
    return { error: result.error };
  }
  // RBAC post-login routing, with a forced stop for invited officials
  // who must replace their temporary password first.
  redirect(
    result.mustChangePassword
      ? "/portal/first-password"
      : landingForRole(result.role),
  );
}

export async function signUpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const roleRaw = String(formData.get("role") ?? "party");
  const formDataObject = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    password: String(formData.get("password") ?? ""),
    role: roleRaw === "lawyer" ? "lawyer" as const : "party" as const,
    ghanaBarNumber: String(formData.get("ghanaBarNumber") ?? ""),
    practice: String(formData.get("practice") ?? ""),
    region: String(formData.get("region") ?? ""),
    town: String(formData.get("town") ?? ""),
    areas: formData.getAll("areas").map(String),
    calledYear: formData.get("calledYear") ? Number(formData.get("calledYear")) : undefined,
    photoUrl: "",
  };
  const parsed = signUpSchema.safeParse(formDataObject);
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: flattenIssues(parsed.error) };
  }
  if (!["party", "lawyer"].includes(parsed.data.role)) {
    // Official roles are never self-registered — defensiveness in depth.
    return { error: "This account type is created by invitation only." };
  }
  const result = await signUp(
    {
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
      role: parsed.data.role,
    },
    parsed.data.role === "lawyer"
      ? {
          ghanaBarNumber: parsed.data.ghanaBarNumber ?? "",
          practice: parsed.data.practice ?? "",
          region: parsed.data.region,
          town: parsed.data.town ?? "",
          areas: parsed.data.areas ?? [],
          calledYear: parsed.data.calledYear,
        }
      : undefined,
  );
  if (!result.ok) {
    return { error: result.error };
  }
  await startSession(result.userId!);
  void sendWelcomeEmail({
    to: parsed.data.email,
    fullName: parsed.data.fullName,
    role: parsed.data.role,
  }).catch((err) => console.error("[email] welcome send failed:", err));
  redirect(landingForRole(result.role));
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: flattenIssues(parsed.error) };
  }
  const result = await changeOwnPassword(
    user.id,
    parsed.data.currentPassword,
    parsed.data.newPassword,
  );
  if (!result.ok) {
    return { error: result.error };
  }
  return { ok: true };
}

/* Sign out ------------------------------------------------------------- */

export async function signOutAction(): Promise<void> {
  await signOutUser();
  redirect("/signin");
}
