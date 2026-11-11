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

/**
 * Service-role client. Bypasses RLS entirely — for trusted server
 * actions only (signup provisioning, registrar writes, invitation
 * token lookups, audit inserts). NEVER import from client components:
 * the key must never reach the browser bundle.
 */
export function serviceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. Set it in .env.local from Supabase Dashboard → Settings → API.",
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Data-mode switch. When Supabase is the system of record, user data
 * (auth, profiles, cases, hearings, documents, notifications) is read
 * and written through Supabase; the JSON demo store remains available
 * as an offline/dev fallback only.
 *
 *   SUPABASE_DATA_MODE=supabase  → Supabase is authoritative
 *   unset / anything else        → demo store (current behaviour)
 */
export type DataMode = "demo" | "supabase";

export function dataMode(): DataMode {
  return process.env.SUPABASE_DATA_MODE === "supabase"
    ? "supabase"
    : "demo";
}

export function isSupabaseDataMode(): boolean {
  return dataMode() === "supabase";
}
