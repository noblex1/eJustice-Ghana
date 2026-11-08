-- eJustice Ghana — accounts & directories delta (Nov 2026 feature set)
-- Carries the fields behind: photo upload + profile management, lawyer
-- directory verification, invitation temp-credentials & one-time links,
-- and counsel linking (Priority 2). Run after 0001..0006.

begin;

-- Profiles: public photo + forced first-password-change flag.
-- (auth.users is the credential source when Supabase Auth is active —
--  must_change_password is mirrored here until the cutover.)
alter table public.profiles
  add column if not exists photo_url text,
  add column if not exists must_change_password boolean not null default false;

-- Case parties: representation link (case party -> their counsel).
-- The invitation handshake is stored as an audited case event until
-- confirmed; rep_* columns are set when the lawyer accepts.
alter table public.case_parties
  add column if not exists rep_lawyer_id uuid,
  add column if not exists rep_lawyer_status text
    check (rep_lawyer_status is null or rep_lawyer_status in ('invited','active','declined')),
  add column if not exists served_at timestamptz,
  add column if not exists served_by_id uuid references public.profiles (id),
  add column if not exists service_method text
    check (service_method is null or service_method in ('personal','post','electronic','substituted')),
  add column if not exists acknowledged_at timestamptz;

create index if not exists case_parties_rep_idx on public.case_parties (rep_lawyer_id);

-- Lawyer listings: verification state + photo mirror from the profile.
alter table public.lawyers
  add column if not exists verification text not null default 'pending'
    check (verification in ('pending','verified'));

-- Existing seeded/registry rows are registry-verified records; only
-- platform-signup rows created after this migration arrive as pending.
update public.lawyers
  set verification = 'verified'
where user_id is null
   or is_verified = true;

-- Invitations: one-time accept link + demo-mode credential mirror.
alter table public.invitations
  add column if not exists token text unique,
  add column if not exists accepted_at timestamptz;

create index if not exists invitations_token_idx on public.invitations (token);

-- Judgments editorial registry (Priority 3: searchable case law).
create table if not exists public.judgments (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  court_id    uuid references public.courts (id),
  case_ref    text,
  decided_on  date not null,
  summary     text not null default '',
  body        text not null default '',          -- full text (plain)
  file_url    text,                              -- alternative: hosted PDF
  approved    boolean not null default false,    -- editorial gate
  created_by  uuid references public.profiles (id),
  created_at  timestamptz not null default now()
);

create index if not exists judgments_decided_idx on public.judgments (decided_on desc);
create index if not exists judgments_approved_idx on public.judgments (approved);
-- Full-text search over title + summary + body.
create index if not exists judgments_fts_idx on public.judgments
  using gin (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body,'')));

commit;
