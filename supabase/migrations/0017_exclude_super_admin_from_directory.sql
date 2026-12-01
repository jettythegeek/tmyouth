-- 0017_exclude_super_admin_from_directory.sql
-- Exclude active super_admin accounts from public and member directories

create or replace function private.is_super_admin_user(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.role_assignments ra
    join public.roles r on r.id = ra.role_id
    where ra.user_id = p_user_id
      and r.slug = 'super_admin'
      and ra.revoked_at is null
      and ra.starts_at <= now()
      and (ra.ends_at is null or ra.ends_at > now())
  );
$$;

revoke all on function private.is_super_admin_user(uuid) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_super_admin_user(uuid) to anon, authenticated;

-- Opt out any existing super_admin accounts from directory listing
update public.member_profiles mp
set directory_opt_in = false,
    show_email_in_directory = false,
    show_phone_in_directory = false
where (select private.is_super_admin_user(mp.id));

-- Enforce super_admin exclusion in directory RLS policies
alter policy member_profiles_select_anon on public.member_profiles
  using (
    directory_opt_in = true
    and membership_status = 'verified'
    and not (select private.is_super_admin_user(id))
  );

alter policy member_profiles_select_auth on public.member_profiles
  using (
    id = (select auth.uid())
    or (
      directory_opt_in = true
      and membership_status = 'verified'
      and not (select private.is_super_admin_user(id))
    )
    or (select private.has_permission('members.read'))
    or (select private.has_permission('applications.review'))
  );

alter policy member_skills_select_anon on public.member_skills
  using (
    exists (
      select 1
      from public.member_profiles mp
      where mp.id = user_id
        and mp.directory_opt_in = true
        and mp.membership_status = 'verified'
        and not (select private.is_super_admin_user(mp.id))
    )
  );

alter policy member_skills_select_auth on public.member_skills
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.member_profiles mp
      where mp.id = user_id
        and mp.directory_opt_in = true
        and mp.membership_status = 'verified'
        and not (select private.is_super_admin_user(mp.id))
    )
    or (select private.is_verified_member())
    or (select private.has_permission('members.read'))
  );
