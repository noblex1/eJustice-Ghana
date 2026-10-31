-- eJustice Ghana — Row Level Security (migration 2 of 2)
--
-- Principle: hiding buttons in the UI is not security. Every access rule
-- below is enforced in the database; server-side permission checks mirror
-- these rules in application code (src/lib/permissions.ts).
--
-- Access model:
--   * anon/public: only published announcements, approved resources and
--     hearings explicitly marked public. No case data whatsoever.
--   * party/lawyer: cases they are a party to (or filed).
--   * judge/registrar: cases at their own court only.
--   * admin: full support access, still audited.
--   * service_role bypasses RLS for trusted server jobs only.

alter table public.profiles      enable row level security;
alter table public.courts        enable row level security;
alter table public.cases         enable row level security;
alter table public.case_parties  enable row level security;
alter table public.case_events   enable row level security;
alter table public.documents     enable row level security;
alter table public.hearings      enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events  enable row level security;
alter table public.announcements enable row level security;
alter table public.resources     enable row level security;
alter table public.invitations   enable row level security;

-- Helper: current profile (a real production system extends this with
-- custom claims or a registry table maintained by a trigger on auth.users).
create or replace function public.current_profile()
returns public.profiles
language sql stable security definer set search_path = public as
$$
  select p.* from public.profiles p where p.id = auth.uid();
$$;

-- profiles: users read themselves; admins read and manage all.
create policy profiles_self_select on public.profiles
  for select using (id = auth.uid()
    or public.current_profile().role = 'admin');
create policy profiles_admin_update on public.profiles
  for update using (public.current_profile().role = 'admin');
-- (role changes additionally audited server-side; inserts happen through
--  admin invitations + service role, not directly by users)

-- courts: public directory read; admins manage.
create policy courts_public_read on public.courts
  for select using (true);
create policy courts_admin_write on public.courts
  for all using (public.current_profile().role = 'admin');

-- cases: visibility per the access model, via party or court.
create policy cases_read on public.cases
  for select using (
    public.current_profile().role = 'admin'
    or filed_by_id = auth.uid()
    or exists (
      select 1 from public.case_parties cp
      where cp.case_id = cases.id and cp.user_id = auth.uid()
    )
    or (
      public.current_profile().role in ('judge','registrar')
      and court_id = public.current_profile().court_id
    )
  );
create policy cases_party_insert on public.cases
  for insert with check (filed_by_id = auth.uid());
create policy cases_staff_update on public.cases
  for update using (
    public.current_profile().role = 'admin'
    or (public.current_profile().role = 'registrar'
        and court_id = public.current_profile().court_id)
  );

-- case_parties: same visibility as the parent case.
create policy case_parties_read on public.case_parties
  for select using (
    public.current_profile().role = 'admin'
    or user_id = auth.uid()
    or exists (
      select 1 from public.cases c
      where c.id = case_parties.case_id
        and (c.filed_by_id = auth.uid()
          or (public.current_profile().court_id is not null
              and c.court_id = public.current_profile().court_id))
    )
  );
create policy case_parties_insert on public.case_parties
  for insert with check (
    exists (select 1 from public.cases c where c.id = case_id and c.filed_by_id = auth.uid())
  );

-- case_events: visible to anyone who can see the case; writers are
-- parties (their own actions) and court staff.
create policy case_events_read on public.case_events
  for select using (
    exists (select 1 from public.cases c
            where c.id = case_id
              and (c.filed_by_id = auth.uid()
                or c.court_id = public.current_profile().court_id
                or public.current_profile().role = 'admin'))
  );
create policy case_events_write on public.case_events
  for insert with check (
    public.current_profile().role in ('registrar','judge','admin')
    or exists (select 1 from public.cases c where c.id = case_id and c.filed_by_id = auth.uid())
  );

-- documents: metadata rows follow the case; object access is granted by
-- the Storage policies below.
create policy documents_read on public.documents
  for select using (
    exists (select 1 from public.cases c
            where c.id = case_id
              and (c.filed_by_id = auth.uid()
                or c.court_id = public.current_profile().court_id
                or public.current_profile().role = 'admin'))
  );
create policy documents_write on public.documents
  for insert with check (
    exists (
      select 1 from public.cases c
      where c.id = case_id and c.status in ('submitted','correction_requested','accepted')
        and (c.filed_by_id = auth.uid()
          or public.current_profile().role in ('registrar','admin'))
    )
  );

-- hearings: registered users only through their cases; public list is
-- viewable by anon ONLY when is_public is true (explicitly approved),
-- and never exposes confidential columns because this table holds none.
create policy hearings_read on public.hearings
  for select using (
    is_public = true
    or exists (select 1 from public.cases c
               where c.id = case_id
                 and (c.filed_by_id = auth.uid()
                   or c.court_id = public.current_profile().court_id
                   or public.current_profile().role = 'admin'))
  );
create policy hearings_staff_write on public.hearings
  for all using (public.current_profile().role in ('registrar','admin'));

-- notifications: owner only (inserts via service role + audit trail).
create policy notifications_self on public.notifications
  for select using (user_id = auth.uid());
create policy notifications_self_update on public.notifications
  for update using (user_id = auth.uid());

-- audit events: written by service role; read by admins.
create policy audit_admin_read on public.audit_events
  for select using (public.current_profile().role = 'admin');

-- announcements/resources: published/approved rows public; content
-- management admins only.
create policy announcements_public_read on public.announcements
  for select using (status = 'published');
create policy announcements_admin on public.announcements
  for all using (public.current_profile().role = 'admin');

create policy resources_public_read on public.resources
  for select using (approved = true);
create policy resources_admin on public.resources
  for all using (public.current_profile().role = 'admin');

-- invitations: admins only for management; the named invitee can accept.
create policy invitations_admin on public.invitations
  for all using (public.current_profile().role = 'admin');
create policy invitations_named_select on public.invitations
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));

-- Storage: private case-files bucket (short-lived signed URLs are minted
-- server-side after the same authorisation checks).
insert into storage.buckets (id, name, public)
values ('case-files', 'case-files', false)
on conflict do nothing;

create policy case_files_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'case-files'
    and exists (
      select 1 from public.cases c
      where c.id = (storage.foldername(name))[1]::uuid
        and c.status in ('submitted','correction_requested','accepted')
        and (c.filed_by_id = auth.uid() or public.current_profile().role in ('registrar','admin'))
    )
  );

create policy case_files_select on storage.objects
  for select to authenticated using (
    bucket_id = 'case-files'
    and exists (
      select 1 from public.cases c
      where c.id = (storage.foldername(name))[1]::uuid
        and (c.filed_by_id = auth.uid()
          or c.court_id = public.current_profile().court_id
          or public.current_profile().role = 'admin')
    )
  );
