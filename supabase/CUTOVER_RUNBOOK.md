# eJustice Ghana — Supabase cutover runbook

## What is already in place (committed code)

| Artefact | Purpose |
| --- | --- |
| `supabase/migrations/0007_accounting_delta.sql` | Columns for photos, first-password gate, counsel/service linking, invitation tokens, `judgments` table. Idempotent. |
| `supabase/migrations/0008_cutover_rls.sql` | **Fixes the live `42P17 infinite recursion` fault** on `profiles`. Drops every existing policy on the portal tables and rebuilds them through `security definer` helpers (`get_my_role()`, `get_my_court_id()`, `is_admin()`, `can_view_case()`), which mirror `src/lib/permissions.ts` exactly — including engaged-counsel (invited/active) access and judge-assignment scope. No policy subqueries `profiles` directly, so recursion is structurally impossible. |
| `supabase/migrations/0009_auth_provisioning.sql` | Signup provisioning trigger for Supabase Auth: creates `profiles` (+ pending `lawyers` listing + admin notifications) from signup metadata; `clear_must_change()` RPC for the forced first-password flow. |
| `supabase/CUTOVER_SQL_EDITOR.sql` | 0007 + 0008 + 0009 concatenated into **one paste-ready script** for the Supabase Dashboard → SQL Editor. |
| `src/lib/supabase/server.ts` | `serviceSupabase()` (service-role, `persistSession: false`) + `SUPABASE_DATA_MODE` flag (`demo` \| `supabase`). |
| `src/lib/supabase/auth.ts` | `@supabase/ssr` cookie-bound auth client for Phase 1 (Supabase Auth sign-in). |

## Blocked: project-admin access

The eJustice project (`nyotpninsvayemuhckmp`) is **not owned by the local Supabase CLI
token** (only DocChat and cima_connect are), and the `SUPABASE_SERVICE_ROLE_KEY`
currently in `.env.local` returns **401 on all three projects** — it has been
rotated or was copied from the wrong place. Therefore no DDL can be executed and
no service client will authenticate until one of:

1. **A fresh `SUPABASE_SERVICE_ROLE_KEY`** — Supabase Dashboard → Project Settings → API → `service_role` secret (env `sb_secret_…`). Replace it in `.env.local`. *(Preferred — unblocks everything, including the SQL run if you also paste the script yourself.)*
2. **A project access token that owns eJustice** — Supabase Dashboard → Account → Access Tokens. Then `supabase link --project-ref nyotpninsvayemuhckmp && supabase db push` works directly.

## Run procedure (your chosen path: paste SQL yourself)

1. Open Supabase Dashboard → SQL Editor → New query, paste the whole of `supabase/CUTOVER_SQL_EDITOR.sql`, run it. It reports success even if re-run (idempotent).
2. Quick verify — run each in the SQL editor:
   - `select count(*) from policies;` (informational)
   - `select * from profiles limit 1;` — must **not** error with 42P17 anymore.
   - `select public.can_view_case('00000000-0000-0000-0000-000000000000');` → `false`.
3. Auth settings (Dashboard → Authentication → Providers/Email): decide email confirmation —
   - **Confirm OFF** (fastest path to parity with the current demo UX): accounts are usable immediately.
   - **Confirm ON**: our `signUp` handles it (`confirmationPending` → "check your inbox" state), but then configure a real SMTP sender (Brevo) under Authentication → SMTP, or confirmations never arrive.
4. Copy the fresh **service_role** key (Project Settings → API) into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY` — server actions (invitations, verification queue, registrar writes, photo upload) run with it. The anonymous key alone cannot write those tables; that is the RLS doing its job.
5. Tell me when steps 1–4 are done → I flip `SUPABASE_DATA_MODE=supabase` and we regression-test the whole portal on real auth.

## Phases

- **Phase 0 — done today.** RLS repair migration + service client + data-mode flag.
- **Phase 1 — auth.** Supabase Auth sign-in/signup/change-password via `authSupabase()`; on signup, create the `auth.users` row and mirror `profiles` + pending `lawyers` listing via `serviceSupabase()`; portal gating reads the profile from Supabase. Demo fallback stays when the flag is unset.
- **Phase 2 — directory + verification writes.** The public `lawyers/judges/law_firms` reads are already live; verification-queue actions switch to the service client.
- **Phase 3 — cases/hearings/documents/notifications/audit.** Port `src/lib/queries.ts` and the server actions; documents to the private `case-files` bucket with short-lived signed URLs.
- **Phase 4 — retire the demo store behind the data-mode flag.**

## You-side checklist (not code)

- Set a project DB password / note the connection string (for `db push`).
- Configure Brevo as the Supabase Auth custom SMTP sender; add SPF/DKIM for the sender domain.
- Never commit `.env.local`; rotate the leaked/invalid service key.
