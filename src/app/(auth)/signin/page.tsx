import type { Metadata } from "next";
import { isSupabaseAuthMode } from "@/lib/supabase/auth";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  /* The shortcut panel is tied to the demo sign-in path, not to whether
   * Supabase credentials merely exist — a half-configured environment
   * still authenticates against the demo store. */
  return <SignInForm demoMode={!isSupabaseAuthMode()} />;
}
