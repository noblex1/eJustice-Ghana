import type { Metadata } from "next";
import { isSupabaseAuthMode } from "@/lib/supabase/auth";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  /* A serverless demo deployment cannot persist new accounts (its /tmp
   * is per-instance and cleared on cold start), so tell visitors before
   * they fill the form. Real deployments and local runs are unaffected. */
  const hostedDemo = !isSupabaseAuthMode() && Boolean(process.env.VERCEL);
  return <SignUpForm hostedDemo={hostedDemo} />;
}
