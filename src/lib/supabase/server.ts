/**
 * Supabase integration clients.
 *
 * The demo store (src/lib/demo/) is not a production data store. When the
 * organisation provides Supabase credentials these clients, together with
 * the schema and row-level-security policies in supabase/migrations/,
 * become the system of record:
 *
 *   1. Copy .env.example to .env.local and fill in the placeholders.
 *   2. Run the migrations (supabase db push) and the seed file.
 *   3. Auth switches to Supabase Auth; case files move to the private
 *      `case-files` bucket and are served as short-lived signed URLs.
 *
 * Nothing in the browser may hold service-role keys.
 */
import { createClient } from "@supabase/supabase-js";

export const CASE_FILES_BUCKET = "case-files";

/** Server-side client (anon key, enforced by RLS). */
export function serverSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and set the placeholder variables.",
    );
  }
  return createClient(url, anon, { auth: { persistSession: false } });
}

export function supabaseConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL;
}
