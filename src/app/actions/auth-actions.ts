"use server";

import { redirect } from "next/navigation";
import { flattenIssues, signInSchema, signUpSchema } from "@/lib/validation";
import { signIn, signOutUser, signUp, startSession } from "@/lib/auth";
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
  redirect("/portal");
}

export async function signUpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: flattenIssues(parsed.error) };
  }
  const result = await signUp(parsed.data);
  if (!result.ok) return { error: result.error };
  await startSession(result.userId!);
  redirect("/portal");
}

export async function signOutAction(): Promise<void> {
  await signOutUser();
  redirect("/");
}
