-- 0013_hearing_reminders.sql
-- Automatic hearing reminders (circular JS/2026/012 — timely notices).
--
-- One row per (sitting, recipient, kind) is BOTH the idempotency key
-- (a reminder is never sent twice) and the delivery evidence the circular
-- demands. Failed rows are retried by the sweep while their sitting is
-- still due; sent/skipped rows never fire again.
--
-- Writes happen only in trusted server jobs (in-process scheduler or the
-- protected /api/cron/reminders route) through the service role.

create type public.reminder_kind as enum ('day_before', 'morning_of');
create type public.reminder_status as enum ('pending', 'sent', 'failed', 'skipped');

create table public.hearing_reminders (
  id              uuid primary key default gen_random_uuid(),
  hearing_id      text not null,            -- platform hearing uuid or schedule-entry uuid
  sitting_kind    text not null check (sitting_kind in ('case_hearing','schedule_entry')),
  starts_at       timestamptz not null,
  court_id        uuid references public.courts (id),
  court_name      text not null,
  case_id         uuid references public.cases (id),
  case_reference  text,
  case_title      text,
  location        text,
  kind            public.reminder_kind not null,
  user_id         uuid references public.profiles (id),
  recipient_name  text not null,
  recipient_role  text not null,
  email           text,
  phone           text,
  recipient_key   text not null,
  status          public.reminder_status not null default 'pending',
  email_error     text,
  sent_at         timestamptz,
  created_at      timestamptz not null default now()
);

-- The dedupe contract: at most one delivery per sitting, person and kind.
create unique index hearing_reminders_dedupe_idx
  on public.hearing_reminders (hearing_id, recipient_key, kind);
create index hearing_reminders_recent_idx
  on public.hearing_reminders (created_at desc);
create index hearing_reminders_retry_idx
  on public.hearing_reminders (hearing_id, status)
  where status = 'failed';
create index hearing_reminders_user_idx
  on public.hearing_reminders (user_id, created_at desc)
  where user_id is not null;

alter table public.hearing_reminders enable row level security;

-- Recipients may see their own reminder history; the responsible registry
-- and administrators see their court's delivery evidence.
create policy hearing_reminders_read on public.hearing_reminders
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'registrar'
        and p.court_id = hearing_reminders.court_id
        and p.status = 'active'
    )
  );
