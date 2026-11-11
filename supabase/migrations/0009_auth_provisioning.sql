-- eJustice Ghana — Supabase Auth provisioning (cutover phase 1)
--
-- When Supabase Auth is the credential source, user rows arrive in
-- auth.users. This trigger provisions the application rows:
--   * profiles row (party default; official roles need court metadata)
--   * lawyers pending directory listing for lawyer signups
--   * admin notifications for new accounts / verification queue
--
-- SECURITY DEFINER so the insert path bypasses RLS inside the trigger
-- (the signing-up user is anon at this instant).
--
-- Metadata contract (passed from src/lib/auth.ts signUp options):
--   full_name, phone, role: 'party'|'lawyer',
--   lawyers only: bar_number, practice (chambers name), region, town,
--   areas (json array), called_year, photo_url

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'party');
  v_name text := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    split_part(new.email, '@', 1)
  );
begin
  insert into public.profiles (
    id, email, full_name, role, court_id, phone, photo_url, status, must_change_password
  ) values (
    new.id,
    new.email,
    v_name,
    (case when v_role in ('judge','registrar','admin') then v_role else 'party' end)::app_role,
    (new.raw_user_meta_data ->> 'court_id')::uuid,
    new.raw_user_meta_data ->> 'phone',
    nullif(new.raw_user_meta_data ->> 'photo_url', ''),
    'active',
    coalesce((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)
  );

  if v_role = 'lawyer' then
    insert into public.lawyers (
      user_id, full_name, ghana_bar_number, email, phone,
      chambers_name, practice_areas, year_called,
      region, district, photo_url, is_verified, status
    ) values (
      new.id,
      v_name,
      nullif(new.raw_user_meta_data ->> 'bar_number', ''),
      new.email,
      new.raw_user_meta_data ->> 'phone',
      new.raw_user_meta_data ->> 'practice',
      coalesce(
        (
          select array_agg(a::text)
          from jsonb_array_elements_text(
            case
              when jsonb_typeof(new.raw_user_meta_data -> 'areas') = 'array'
              then new.raw_user_meta_data -> 'areas'
              else '[]'::jsonb
            end
          ) a
        ),
        '{}'
      ),
      nullif(new.raw_user_meta_data ->> 'called_year', '')::integer,
      coalesce(new.raw_user_meta_data ->> 'region', 'Greater Accra'),
      new.raw_user_meta_data ->> 'town',
      nullif(new.raw_user_meta_data ->> 'photo_url', ''),
      false,                    -- verification is an official act
      'active'
    );

    insert into public.notifications (user_id, title, body, link, read_at)
    select
      p.id,
      'New lawyer listing',
      v_name || ' registered as a legal practitioner. Their directory listing is awaiting verification.',
      '/portal/admin/directory',
      null
    from public.profiles p
    where p.role = 'admin' and p.status = 'active';
  else
    insert into public.notifications (user_id, title, body, link, read_at)
    select
      p.id,
      'New account',
      v_name || ' (case party) created an account.',
      '/portal/admin/users',
      null
    from public.profiles p
    where p.role = 'admin' and p.status = 'active';
  end if;

  return new;
end
$$;

-- One trigger per auth.users lifecycle (idempotent re-apply).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The signed-in user clears their own forced-password-change flag after
-- a successful password update. Profiles has no user-facing update
-- policy (it would allow role self-promotion), so this narrow RPC does
-- exactly one thing for exactly one user.
create or replace function public.clear_must_change()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles set must_change_password = false where id = auth.uid();
$$;

grant execute on function public.clear_must_change() to authenticated;
