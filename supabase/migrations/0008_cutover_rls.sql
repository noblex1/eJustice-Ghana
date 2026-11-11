-- eJustice Ghana — Cutover RLS repair (Nov 2026)
--
-- Repairs the "infinite recursion detected in policy for relation
-- profiles" fault caused by migration 0002 (both variants): their
-- policies subquery public.profiles directly from inside the profiles
-- RLS policies, so every read of profiles re-enters its own policy.
--
-- Design rules here:
--   1. NO policy on profiles (or any table) may subquery profiles
--      directly. All role/court checks go through the SECURITY DEFINER
--      helpers below, which run as the migration owner and therefore
--      bypass RLS. This is the recursion kill-switch.
--   2. Policies mirror src/lib/permissions.ts exactly:
--        admin: everything; registrar/judge: own court (or assigned
--        judge); party/lawyer: filed-by, named party, or engaged
--        counsel (invited counts, per canViewCase).
--   3. Fully idempotent: re-runnable in any order against 0001..0007,
--      the live broken-0002 database, or a fresh project.
--
-- Run after 0007_accounting_delta.sql.

begin;

-- =========================================================================
-- 1. SECURITY DEFINER HELPERS — the only place profiles may be queried
-- =========================================================================

create or replace function public.get_my_role()
returns text
language sql stable security definer set search_path = public as
$$
  select role::text from public.profiles where id = auth.uid()
$$;

create or replace function public.get_my_court_id()
returns uuid
language sql stable security definer set search_path = public as
$$
  select court_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  )
$$;

-- Full canViewCase implementation from src/lib/permissions.ts.
create or replace function public.can_view_case(cid uuid)
returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from public.cases c
    where c.id = cid
      and (
        public.is_admin()
        or c.filed_by_id = auth.uid()
        or (
          public.get_my_role() in ('judge','registrar')
          and (c.court_id = public.get_my_court_id() or c.assigned_judge_id = auth.uid())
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
-- 2. TEAR DOWN every existing policy on the portal tables (the recursion
--    carriers), then rebuild. Dynamic drop so it works regardless of
--    which 0002 variant is installed.
-- =========================================================================

do $drop$
declare
  pol record;
begin
  for pol in
    select tablename::text as tbl, policyname::text as pol
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles','courts','cases','case_parties','case_events','documents',
        'hearings','notifications','audit_events','announcements','resources',
        'invitations','judgments'
      )
  loop
    execute format('drop policy if exists %I on public.%I', pol.pol, pol.tbl);
  end loop;
end
$drop$;

-- =========================================================================
-- 3. PROFILES — self read/update + admin; NO cross-profile policy
-- =========================================================================

create policy profiles_self_select on public.profiles
  for select using (id = auth.uid());

create policy profiles_admin_select on public.profiles
  for select using (public.is_admin());

-- Profile writes (photo, name, status, role, must_change_password) are
-- mediated by trusted server actions through the service client, which
-- validates and audits them. No user-facing update policy exists on
-- purpose: row-level security cannot guard column-level fields, and a
-- plain self-update policy would let any user promote their own role.
create policy profiles_admin_update on public.profiles
  for update using (public.is_admin())
  with check (public.is_admin());

-- =========================================================================
-- 4. COURTS — public directory read; admins manage
-- =========================================================================

create policy courts_public_read on public.courts
  for select using (true);

create policy courts_admin_write on public.courts
  for all using (public.is_admin())
  with check (public.is_admin());

-- =========================================================================
-- 5. CASES — visibility per can_view_case()
-- =========================================================================

create policy cases_read on public.cases
  for select using (public.can_view_case(id));

create policy cases_party_insert on public.cases
  for insert with check (filed_by_id = auth.uid());

-- Registrar of the case's court (or admin) advances review state and
-- referrals. Parties never update the case header directly; server
-- actions mediate the rest through the service client.
create policy cases_staff_update on public.cases
  for update using (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and court_id = public.get_my_court_id()
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() = 'registrar'
      and court_id = public.get_my_court_id()
    )
  );

-- =========================================================================
-- 6. CASE PARTIES — same visibility as the parent case
-- =========================================================================

create policy case_parties_read on public.case_parties
  for select using (
    user_id = auth.uid()
    or public.is_admin()
    or public.can_view_case(case_id)
  );

create policy case_parties_insert on public.case_parties
  for insert with check (
    exists (
      select 1 from public.cases c
      where c.id = case_parties.case_id and c.filed_by_id = auth.uid()
    )
    or public.is_admin()
  );

-- Service of process + representation state are registrar/court acts:
-- restricted to the case's own court staff and admins. The party's
-- acknowledgement runs through the audited server action (service
-- client), not this policy.
create policy case_parties_staff_update on public.case_parties
  for update using (
    public.is_admin()
    or (
      public.get_my_role() in ('registrar','judge')
      and exists (
        select 1 from public.cases c
        where c.id = case_parties.case_id
          and (
            c.court_id = public.get_my_court_id()
            or c.assigned_judge_id = auth.uid()
          )
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.get_my_role() in ('registrar','judge')
      and exists (
        select 1 from public.cases c
        where c.id = case_parties.case_id
          and (
            c.court_id = public.get_my_court_id()
            or c.assigned_judge_id = auth.uid()
          )
      )
    )
  );

-- =========================================================================
-- 7. CASE EVENTS — visible to anyone who can see the case; writers are
--    court staff and parties of the case
-- =========================================================================

create policy case_events_read on public.case_events
  for select using (public.can_view_case(case_id));

create policy case_events_write on public.case_events
  for insert with check (
    public.get_my_role() in ('registrar','judge','admin')
    or exists (
      select 1 from public.cases c
      where c.id = case_events.case_id
        and (
          c.filed_by_id = auth.uid()
          or exists (
            select 1 from public.case_parties cp
            where cp.case_id = c.id and cp.user_id = auth.uid()
          )
          or exists (
            select 1 from public.case_parties cp2
            where cp2.case_id = c.id
              and cp2.rep_lawyer_id = auth.uid()
              and cp2.rep_lawyer_status in ('invited','active')
          )
        )
    )
  );

-- =========================================================================
-- 8. DOCUMENTS — metadata rows follow the case
-- =========================================================================

create policy documents_read on public.documents
  for select using (public.can_view_case(case_id));

create policy documents_write on public.documents
  for insert with check (
    exists (
      select 1 from public.cases c
      where c.id = documents.case_id
        and c.status in ('submitted','correction_requested','accepted')
        and (
          c.filed_by_id = auth.uid()
          or public.get_my_role() in ('registrar','admin')
        )
    )
  );

-- =========================================================================
-- 9. HEARINGS — public when marked; otherwise case visibility. Writes:
--    registrar/admin (deconfliction and cause list run client-side
--    checks then write through RLS).
-- =========================================================================

create policy hearings_read on public.hearings
  for select using (
    is_public = true or public.can_view_case(case_id)
  );

create policy hearings_staff_write on public.hearings
  for all using (
    public.get_my_role() in ('registrar','admin')
  )
  with check (
    public.get_my_role() in ('registrar','admin')
  );

-- =========================================================================
-- 10. NOTIFICATIONS — owner only (inserts happen through service role)
-- =========================================================================

create policy notifications_self on public.notifications
  for select using (user_id = auth.uid());

create policy notifications_self_update on public.notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =========================================================================
-- 11. AUDIT EVENTS — service role writes; admins read
-- =========================================================================

create policy audit_admin_read on public.audit_events
  for select using (public.is_admin());

-- =========================================================================
-- 12. ANNOUNCEMENTS / RESOURCES — published rows public; admins manage
-- =========================================================================

create policy announcements_public_read on public.announcements
  for select using (status = 'published');

create policy announcements_admin on public.announcements
  for all using (public.is_admin())
  with check (public.is_admin());

create policy resources_public_read on public.resources
  for select using (approved = true);

create policy resources_admin on public.resources
  for all using (public.is_admin())
  with check (public.is_admin());

-- =========================================================================
-- 13. INVITATIONS — admins manage; the named recipient may accept
-- =========================================================================

create policy invitations_admin on public.invitations
  for all using (public.is_admin())
  with check (public.is_admin());

create policy invitations_named_select on public.invitations
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));

-- The accept-invite page resolves the token server-side via the service
-- client (RLS bypass, audited), so no anon token policy exists.

-- =========================================================================
-- 14. JUDGMENTS — approved rows are public case law; admins edit
-- =========================================================================

create policy judgments_public_read on public.judgments
  for select using (approved = true or public.is_admin());

create policy judgments_admin on public.judgments
  for all using (public.is_admin())
  with check (public.is_admin());

-- =========================================================================
-- 15. STORAGE — private case-files bucket + faithful policies
-- =========================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('case-files', 'case-files', false, 52428800)
on conflict (id) do update
  set public = false, file_size_limit = 52428800;

do $$
declare pol record;
begin
  for pol in
    select policyname::text as pol from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname in (
        'case_files_insert','case_files_select','case_files_update',
        'case_files_delete'
      )
  loop
    execute format(
      'drop policy if exists %I on storage.objects',
      pol.pol
    );
  end loop;
end
$$;

create policy case_files_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'case-files'
    and exists (
      select 1 from public.cases c
      where c.id = (storage.foldername(name))[1]::uuid
        and c.status in ('submitted','correction_requested','accepted')
        and (
          c.filed_by_id = auth.uid()
          or exists (
            select 1 from public.case_parties cp
            where cp.case_id = c.id
              and cp.rep_lawyer_id = auth.uid()
              and cp.rep_lawyer_status in ('invited','active')
          )
          or public.get_my_role() in ('registrar','admin')
        )
    )
  );

create policy case_files_select on storage.objects
  for select to authenticated using (
    bucket_id = 'case-files'
    and exists (
      select 1 from public.cases c
      where c.id = (storage.foldername(name))[1]::uuid
        and public.can_view_case(c.id)
    )
  );

commit;
