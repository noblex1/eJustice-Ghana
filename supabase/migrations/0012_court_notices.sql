-- 0012_court_notices.sql
-- Mandatory notification of court sittings and adjournments
-- (Judicial Secretary circular JS/2026/012, 12 October 2026).
--
-- A court notice is the official announcement; its recipient rows are the
-- delivery evidence required by the circular's accountability directive.
-- Writes happen only in trusted server actions through the service role.

create type public.court_notice_reason as enum (
  'judge_unavailable','official_duty','court_recess','public_holiday',
  'security','utility','weather','other'
);
create type public.notice_delivery_status as enum ('sent','failed','skipped');
create type public.notice_email_provider as enum ('brevo','demo-outbox');

create table public.court_notices (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  court_id uuid not null references public.courts (id),
  court_name text not null,
  court_date date not null,
  reason public.court_notice_reason not null,
  message text not null check (char_length(message) between 10 and 2000),
  next_sitting_at date,
  whole_court boolean not null default true,
  affected_sitting_ids text[] not null default '{}',
  affected_case_ids uuid[] not null default '{}',
  published boolean not null default true,
  created_by_id uuid not null references public.profiles (id),
  created_by_name text not null,
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  withdrawn_by_id uuid references public.profiles (id),
  recipient_count integer not null default 0 check (recipient_count >= 0),
  email_sent_count integer not null default 0 check (email_sent_count >= 0),
  email_failed_count integer not null default 0 check (email_failed_count >= 0),
  missing_email_count integer not null default 0 check (missing_email_count >= 0),
  check (next_sitting_at is null or next_sitting_at > court_date)
);

-- Accidental repeat submissions must not spam every lawyer and litigant.
create unique index court_notices_active_court_date_idx
  on public.court_notices (court_id, court_date)
  where withdrawn_at is null;
create index court_notices_public_idx
  on public.court_notices (court_date, created_at desc)
  where published and withdrawn_at is null;

create table public.court_notice_recipients (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.court_notices (id) on delete cascade,
  user_id uuid references public.profiles (id),
  case_id uuid references public.cases (id),
  case_reference text,
  hearing_id text,
  recipient_name text not null,
  recipient_role text not null,
  email text,
  phone text,
  email_status public.notice_delivery_status not null default 'skipped',
  email_provider public.notice_email_provider,
  email_error text,
  sent_at timestamptz
);
create index court_notice_recipients_notice_idx
  on public.court_notice_recipients (notice_id, recipient_name);
create index court_notice_recipients_user_idx
  on public.court_notice_recipients (user_id, notice_id)
  where user_id is not null;

alter table public.court_notices enable row level security;
alter table public.court_notice_recipients enable row level security;

-- Anyone may read a currently published notice. A withdrawn notice remains
-- visible only to the responsible registry and administrators.
create policy court_notices_read on public.court_notices
  for select using (
    (published = true and withdrawn_at is null)
    or public.is_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'registrar'
        and p.court_id = court_notices.court_id
        and p.status = 'active'
    )
  );

create policy court_notice_recipients_read on public.court_notice_recipients
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.court_notices n
      join public.profiles p on p.id = auth.uid()
      where n.id = court_notice_recipients.notice_id
        and p.role = 'registrar'
        and p.court_id = n.court_id
        and p.status = 'active'
    )
  );

create sequence if not exists public.court_notice_reference_seq;

create or replace function public.next_court_notice_reference()
returns text
language sql
as $$
  select 'CN-' || to_char(now(), 'YYYY') || '-'
    || lpad(nextval('public.court_notice_reference_seq')::text, 6, '0');
$$;

revoke all on function public.next_court_notice_reference() from public, anon, authenticated;
grant execute on function public.next_court_notice_reference() to service_role;
