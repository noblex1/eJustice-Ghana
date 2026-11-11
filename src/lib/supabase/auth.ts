/**
 * Supabase Auth (server side, cookie-bound).
 *
 * Phase 1 of the cutover: when SUPABASE_DATA_MODE=supabase the sign-in
 * / signup / password flows authenticate against Supabase Auth using
 * @supabase/ssr cookie sessions instead of the signed demo-store
 * cookie. Session cookies are httpOnly and managed entirely by the
 * Supabase JS client; no session tokens ever cross the wire to JS.
 *
 * Keep this module server-only.
 */
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseDataMode } from "./server";

/**
 * Server client bound to the Next.js cookie jar. Reads the auth
 * cookies for `getUser()` verification and writes refreshed ones when
 * the access token rotates.
 */
export async function authSupabase() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return jar.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              jar.set(name, value, options);
            }
          } catch {
            // Server Components may not mutate cookies — the refresh
            // then happens in the next middleware/server-action pass.
          }
        },
      },
    },
  );
}

/** Whether the running app authenticates against Supabase Auth. */
export function isSupabaseAuthMode(): boolean {
  return isSupabaseDataMode();
}
