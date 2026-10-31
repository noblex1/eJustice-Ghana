-- eJustice Ghana — MVP schema
-- Migration 1 of 2. Apply with: supabase db push  (or psql \i)
-- Design notes:
--   * Confidential case data is separated from publicly publishable content
--     (announcements/resources + explicitly-approved public hearings).
--   * All ids use uuid; timestamps are timestamptz; status transitions are
--     constrained mirroring the documented workflow.

create extension if not exists "pgcrypto";

-- Enums ----------------------------------------------------------------
create type app_role          as enum ('party', 'lawyer', 'judge', 'registrar', 'admin');
create type account_status    as enum ('active', 'suspended');
create type case_status       as enum ('submitted', 'correction_requested', 'accepted', 'rejected', 'closed');
create type case_event_type   as enum ('filed','review','accepted','rejected','correction_requested',
                                       'corrections_submitted','document_added','hearing_scheduled',
                                       'hearing_updated','note','closed');
create type document_kind     as enum ('pleadings','evidence','correspondence','other');
create type hearing_type      as enum ('directions','mention','trial','judgment');
create type hearing_status    as enum ('scheduled','rescheduled','held','vacated');
create type content_status    as enum ('draft','published');
create type invitation_status as enum ('pending','accepted','revoked');

-- Profiles (mirrors auth.users; official roles granted by admins only) --
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  full_name   text not null,
  role        app_role not null default 'party',
  court_id    uuid,
  phone       text,
  status      account_status not null default 'active',
  created_at  timestamptz not null default now()
);

-- Locations / courts ----------------------------------------------------
create table public.courts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  type       text not null check (type in ('District Court','Circuit Court','High Court','Court of Appeal','Supreme Court')),
  region     text not null,
  district   text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_court_fk foreign key (court_id) references public.courts (id);

-- Cases (one MVP case type at first) ------------------------------------
create table public.cases (
  id                uuid primary key default gen_random_uuid(),
  reference         text unique not null,        -- EJ-2026-000041
  case_type         text not null default 'civil-debt-recovery',
  court_id          uuid not null references public.courts (id),
  title             text not null,
  status            case_status not null default 'submitted',
  filed_by_id       uuid not null references public.profiles (id),
  amount_claimed    numeric(14,2) not null check (amount_claimed > 0),
  description       text not null,
  corrections_note  text,
  assigned_judge_id uuid references public.profiles (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index cases_court_idx      on public.cases (court_id);
create index cases_filed_by_idx   on public.cases (filed_by_id);
create index cases_status_idx     on public.cases (status);

create table public.case_parties (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references public.cases (id) on delete cascade,
  user_id       uuid references public.profiles (id),
  party_role    text not null check (party_role in ('claimant','defendant')),
  full_name     text not null,
  is_registered boolean not null default false,
  address       text not null,
  email         text,
  phone         text
);
create index case_parties_case_idx on public.case_parties (case_id);
create index case_parties_user_idx on public.case_parties (user_id);

create table public.case_events (
  id          uuid primary key default gen_random_uuid(),
  case_id     uuid not null references public.cases (id) on delete cascade,
  type        case_event_type not null,
  label       text not null,
  detail      text not null,
  actor_id    uuid references public.profiles (id),
  actor_label text not null default 'System',
  at          timestamptz not null default now()
);
create index case_events_case_idx on public.case_events (case_id, at desc);

-- Documents: objects live in the private `case-files` bucket under
-- {case_id}/{object}; rows here hold metadata (least privilege).
create table public.documents (
  id              uuid primary key default gen_random_uuid(),
  case_id         uuid not null references public.cases (id) on delete cascade,
  name            text not null,
  mime            text not null,
  size            bigint not null check (size <= 10485760),
  kind            document_kind not null default 'other',
  storage_path    text not null unique,
  uploaded_by_id  uuid references public.profiles (id),
  uploaded_at     timestamptz not null default now()
);
create index documents_case_idx on public.documents (case_id);

-- Hearings ---------------------------------------------------------------
create table public.hearings (
  id               uuid primary key default gen_random_uuid(),
  case_id          uuid not null references public.cases (id) on delete cascade,
  court_id         uuid not null references public.courts (id),
  starts_at        timestamptz not null,
  duration_minutes int not null check (duration_minutes between 15 and 480),
  type             hearing_type not null,
  status           hearing_status not null default 'scheduled',
  location         text not null,
  note             text,
  is_public        boolean not null default false,  -- publication needs explicit approval
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index hearings_case_idx on public.hearings (case_id);
create index hearings_public_idx on public.hearings (is_public, starts_at) where is_public;

-- Notifications / audit --------------------------------------------------
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  title      text not null,
  body       text not null,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.audit_events (
  id          uuid primary key default gen_random_uuid(),
  at          timestamptz not null default now(),
  actor_id    uuid,
  actor_label text not null,
  action      text not null,
  target_type text not null,
  target_id   text not null,
  detail      text
);
create index audit_events_at_idx on public.audit_events (at desc);

-- Public content ---------------------------------------------------------
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null,
  body        text not null,
  status      content_status not null default 'published',
  published_at timestamptz,
  created_at  timestamptz not null default now()
);

create table public.resources (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text not null,
  url         text not null,
  category    text not null check (category in ('law','form','guide')),
  approved    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Invitations for official accounts --------------------------------------
create table public.invitations (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  role       app_role not null check (role <> 'party'),
  court_id   uuid references public.courts (id),
  status     invitation_status not null default 'pending',
  invited_by uuid references public.profiles (id),
  invited_at timestamptz not null default now()
);
create unique index invitations_email_pending_idx
  on public.invitations (lower(email)) where status = 'pending';

-- updated_at trigger ------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger cases_touch before update on public.cases
  for each row execute function public.touch_updated_at();
create trigger hearings_touch before update on public.hearings
  for each row execute function public.touch_updated_at();
