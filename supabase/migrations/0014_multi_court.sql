-- eJustice Ghana — multi-court expansion (five court levels)
--
-- Extends the existing schema; nothing is replaced or reset:
--   * courts already carry a level (`courts.type`), and profiles already
--     have a primary `court_id`. This migration adds the many-to-many
--     affiliation table so an official may serve more than one registry.
--   * cases gain a denormalised `court_level` (kept in sync by trigger)
--     and an `appeal_of_case_id` relationship for cross-level appeals.
--   * RLS helpers grow a court-membership check; the shared
--     registrar/judge roles stay (the court's level supplies the title).
--
-- Safe to re-run. A "ROLLBACK" section at the bottom reverses it.

begin;

-- =========================================================================
-- 1. COURT MEMBERSHIPS — many-to-many affiliations for officials
-- =========================================================================

create table if not exists public.court_membersships (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  court_id   uuid not null references public.courts (id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (profile_id, court_id)
);

create index if not exists court_memberships_court_idx
  on public.court_membersships (court_id);

-- Backfill every existing official's primary court. profiles.court_id
-- stays the authoritative primary; memberships is the union view.
insert into public.court_membersships (profile_id, court_id, is_primary)
select p.id, p.court_id, true
from public.profiles p
where p.court_id is not null
on conflict do nothing;

-- Keep the primary flag consistent: exactly one primary per profile,
-- mirroring profiles.court_id.
create or replace function public.enforce_primary_membership()
returns trigger
language plpgsql as $$
begin
  if new.is_primary then
    update public.court_membersships m
       set is_primary = false
     where m.profile_id = new.profile_id and m.court_id <> new.court_id;
  end if;
  return new;
end;
$$;

drop trigger if exists court_memberships_primary on public.court_membersships;
create trigger court_memberships_primary
  after insert or update of is_primary
  on public.court_membersships
  for each row execute function public.enforce_primary_membership();

-- =========================================================================
-- 2. RLS HELPERS — court membership replaces single-court equality
-- =========================================================================

-- True when the caller is affiliated with the court (membership row or
-- the legacy primary court_id on the profile).
create or replace function public.is_court_member(cid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and (
        p.court_id = cid
        or exists (
          select 1 from public.court_membersships m
          where m.profile_id = p.id and m.court_id = cid
        )
      )
  )
$$;

-- can_view_case: court officials now follow memberships; assigned judges
-- keep access regardless of court (unchanged rule).
create or replace function public.can_view_case(cid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cases c
    where c.id = cid
      and (
        public.is_admin()
        or c.filed_by_id = auth.uid()
        or (
          public.get_my_role() in ('judge','registrar')
          and (public.is_court_member(c.court_id) or c.assigned_judge_id = auth.uid())
        )
        or exists (
          select 1 from public.case_parties cp
          where cp.case_id = c.id
            and (
              cp.user_id = auth.uid()
              or (cp.rep_lawyer_id = auth.uid()
                  and cp.rep_lawyer_status in ('invited','active'))
            )
        )
      )
  )
$$;

-- =========================================================================
-- 3. CASES — court level snapshot + appeal relationship
-- =========================================================================

alter table public.cases
  add column if not exists court_level text
    check (court_level in
      ('Supreme Court','Court of Appeal','High Court','Circuit Court','District Court'));

alter table public.cases
  add column if not exists appeal_of_case_id uuid
    references public.cases (id) on delete set null;

alter table public.cases
  add column if not exists assigned_registrar_id uuid
    references public.profiles (id) on delete set null;

-- Backfill the level snapshot from the court directory.
update public.cases c
   set court_level = ct.type
  from public.courts ct
 where ct.id = c.court_id
   and (c.court_level is null or c.court_level <> ct.type);

create index if not exists cases_court_level_idx on public.cases (court_level);
create index if not exists cases_appeal_of_idx on public.cases (appeal_of_case_id);
create index if not exists cases_court_status_idx on public.cases (court_id, status);

-- Keep court_level in sync with the court's level (referrals, new
-- filings, admin edits) — one source of truth: courts.type.
create or replace function public.sync_case_court_level()
returns trigger
language plpgsql as $$
begin
  select t.type into new.court_level from public.courts t where t.id = new.court_id;
  return new;
end;
$$;

drop trigger if exists cases_sync_court_level on public.cases;
create trigger cases_sync_court_level
  before insert or update of court_id
  on public.cases
  for each row execute function public.sync_case_court_level();

-- Appeals must point UP the hierarchy.
create or replace function public.check_appeal_direction()
returns trigger
language plpgsql as $$
declare
  lower_level text;
  appeal_level text;
begin
  if new.appeal_of_case_id is null then
    return new;
  end if;
  select c.court_level into lower_level
    from public.cases c where c.id = new.appeal_of_case_id;
  select co.court_level into appeal_level
    from public.cases co where co.id = new.id;

  if lower_level is not distinct from appeal_level then
    raise exception 'An appeal must be lodged at a higher court (not the same level).';
  end if;
  return new;
end;
$$;

drop trigger if exists cases_appeal_direction on public.cases;
create trigger cases_appeal_direction
  after insert or update of appeal_of_case_id, court_id
  on public.cases
  for each row execute function public.check_appeal_direction();

-- =========================================================================
-- 4. POLICY REPAIRS — court scoping that 0008 left single-court
-- =========================================================================

drop policy if exists cases_staff_update on public.cases;
create policy cases_staff_update on public.cases
  for update using (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  );

-- Hearing writes were open to every registrar; now the registrar must
-- belong to the hearing's court. Judges still read via case visibility.
drop policy if exists hearings_staff_write on public.hearings;
create policy hearings_staff_write on public.hearings
  for all using (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and public.is_court_member(court_id)
    )
  );

-- =========================================================================
-- 5. COURT MEMBERSHIP POLICIES
-- =========================================================================

alter table public.court_membersships enable row level security;

create policy memberships_self_read on public.court_membersships
  for select using (profile_id = auth.uid() or public.is_admin());

-- Writes are mediated by audited admin server actions (service client);
-- no user-facing insert/update policy on purpose — a member must never
-- be able to grant themselves another court.

commit;

-- =========================================================================
-- ROLLBACK (reversible by hand, not applied automatically)
-- =========================================================================
-- begin;
--   drop trigger if exists cases_appeal_direction on public.cases;
--   drop function if exists public.check_appeal_direction();
--   drop trigger if exists cases_sync_court_level on public.cases;
--   drop function if exists public.sync_case_court_level();
--   drop index if exists public.cases_court_status_idx;
--   drop index if exists public.cases_appeal_of_idx;
--   drop index if exists public.cases_court_level_idx;
--   alter table public.cases
--     drop column if exists assigned_registrar_id,
--     drop column if exists appeal_of_case_id,
--     drop column if exists court_level;
--   drop policy if exists memberships_self_read on public.court_membersships;
--   drop trigger if exists court_memberships_primary on public.court_membersships;
--   drop function if exists public.enforce_primary_membership();
--   drop table if exists public.court_membersships;
--   create or replace function public.can_view_case(cid uuid) … (restore the
--     0008 body with `c.court_id = public.get_my_court_id()`);
--   drop function if exists public.is_court_member(uuid);
-- commit;
