-- eJustice Ghana — Row Level Security (migration 2 of 2) - FIXED VERSION
--
-- This version uses simpler helper functions that work reliably in RLS policies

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

-- Helper functions for RLS policies
create or replace function public.current_user_role()
returns text
language sql stable security definer set search_path = public as
$$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_court_id()
returns uuid
language sql stable security definer set search_path = public as
$$
  select court_id from public.profiles where id = auth.uid();
$$;

-- profiles: users read themselves; admins read and manage all.
create policy profiles_self_select on public.profiles
  for select using (
    id = auth.uid()
    or (select role from public.profiles where id = auth.uid()) = 'admin'
  );
  
create policy profiles_admin_update on public.profiles
  for update using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );

-- courts: public directory read; admins manage.
create policy courts_public_read on public.courts
  for select using (true);
  
create policy courts_admin_write on public.courts
  for all using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );

-- cases: visibility per the access model, via party or court.
create policy cases_read on public.cases
  for select using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
    or filed_by_id = auth.uid()
    or exists (
      select 1 from public.case_parties cp
      where cp.case_id = cases.id and cp.user_id = auth.uid()
    )
    or (
      (select role from public.profiles where id = auth.uid()) in ('judge','registrar')
      and court_id = (select court_id from public.profiles where id = auth.uid())
    )
  );
  
create policy cases_party_insert on public.cases
  for insert with check (filed_by_id = auth.uid());
  
create policy cases_staff_update on public.cases
  for update using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
    or (
      (select role from public.profiles where id = auth.uid()) = 'registrar'
      and court_id = (select court_id from public.profiles where id = auth.uid())
    )
  );

-- case_parties: same visibility as the parent case.
create policy case_parties_read on public.case_parties
  for select using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
    or user_id = auth.uid()
    or exists (
      select 1 from public.cases c
      where c.id = case_parties.case_id
        and (
          c.filed_by_id = auth.uid()
          or (
            (select court_id from public.profiles where id = auth.uid()) is not null
            and c.court_id = (select court_id from public.profiles where id = auth.uid())
          )
        )
    )
  );
  
create policy case_parties_insert on public.case_parties
  for insert with check (
    exists (select 1 from public.cases c where c.id = case_id and c.filed_by_id = auth.uid())
  );

-- case_events: visible to anyone who can see the case
create policy case_events_read on public.case_events
  for select using (
    exists (
      select 1 from public.cases c
      where c.id = case_id
        and (
          c.filed_by_id = auth.uid()
          or c.court_id = (select court_id from public.profiles where id = auth.uid())
          or (select role from public.profiles where id = auth.uid()) = 'admin'
        )
    )
  );
  
create policy case_events_write on public.case_events
  for insert with check (
    (select role from public.profiles where id = auth.uid()) in ('registrar','judge','admin')
    or exists (select 1 from public.cases c where c.id = case_id and c.filed_by_id = auth.uid())
  );

-- documents: metadata rows follow the case
create policy documents_read on public.documents
  for select using (
    exists (
      select 1 from public.cases c
      where c.id = case_id
        and (
          c.filed_by_id = auth.uid()
          or c.court_id = (select court_id from public.profiles where id = auth.uid())
          or (select role from public.profiles where id = auth.uid()) = 'admin'
        )
    )
  );
  
create policy documents_write on public.documents
  for insert with check (
    exists (
      select 1 from public.cases c
      where c.id = case_id 
        and c.status in ('submitted','correction_requested','accepted')
        and (
          c.filed_by_id = auth.uid()
          or (select role from public.profiles where id = auth.uid()) in ('registrar','admin')
        )
    )
  );

-- hearings: public when marked, otherwise follow case visibility
create policy hearings_read on public.hearings
  for select using (
    is_public = true
    or exists (
      select 1 from public.cases c
      where c.id = case_id
        and (
          c.filed_by_id = auth.uid()
          or c.court_id = (select court_id from public.profiles where id = auth.uid())
          or (select role from public.profiles where id = auth.uid()) = 'admin'
        )
    )
  );
  
create policy hearings_staff_write on public.hearings
  for all using (
    (select role from public.profiles where id = auth.uid()) in ('registrar','admin')
  );

-- notifications: owner only
create policy notifications_self on public.notifications
  for select using (user_id = auth.uid());
  
create policy notifications_self_update on public.notifications
  for update using (user_id = auth.uid());

-- audit events: read by admins only
create policy audit_admin_read on public.audit_events
  for select using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );

-- announcements: published content is public
create policy announcements_public_read on public.announcements
  for select using (status = 'published');
  
create policy announcements_admin on public.announcements
  for all using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );

-- resources: approved content is public
create policy resources_public_read on public.resources
  for select using (approved = true);
  
create policy resources_admin on public.resources
  for all using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );

-- invitations: admins manage, invitees can view theirs
create policy invitations_admin on public.invitations
  for all using (
    (select role from public.profiles where id = auth.uid()) = 'admin'
  );
  
create policy invitations_named_select on public.invitations
  for select using (
    lower(email) = lower(auth.jwt() ->> 'email')
  );

-- Storage: private case-files bucket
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
        and (
          c.filed_by_id = auth.uid() 
          or (select role from public.profiles where id = auth.uid()) in ('registrar','admin')
        )
    )
  );

create policy case_files_select on storage.objects
  for select to authenticated using (
    bucket_id = 'case-files'
    and exists (
      select 1 from public.cases c
      where c.id = (storage.foldername(name))[1]::uuid
        and (
          c.filed_by_id = auth.uid()
          or c.court_id = (select court_id from public.profiles where id = auth.uid())
          or (select role from public.profiles where id = auth.uid()) = 'admin'
        )
    )
  );
