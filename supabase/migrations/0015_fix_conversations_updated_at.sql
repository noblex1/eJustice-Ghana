-- 0015_fix_conversations_updated_at.sql
--
-- 0011_services_cutover.sql attached the shared `touch_updated_at()` trigger
-- to every services table, including `conversations`. However 0010 created
-- `conversations` with only `last_message_at` and `created_at` — no
-- `updated_at` column. Every UPDATE on conversations therefore failed with:
--
--   record "new" has no field "updated_at"
--
-- That broke sending messages in Supabase mode (POST /portal/messages/new)
-- and closing conversations. Add the missing column so the trigger works.

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Keep existing rows meaningful.
UPDATE public.conversations
SET updated_at = GREATEST(created_at, last_message_at)
WHERE updated_at IS NULL OR updated_at < created_at;

NOTIFY pgrst, 'reload schema';
