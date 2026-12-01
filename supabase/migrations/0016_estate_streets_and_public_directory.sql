-- 0016_estate_streets_and_public_directory.sql
-- 1. Create and seed public.estate_streets for managed Trademore Estate street dropdowns
-- 2. Enable public (anon + authenticated) read access to verified, directory-opted-in member profiles and their skills

-- ============================================================================
-- 1. Estate Streets Table & Seed Data
-- ============================================================================

create table if not exists public.estate_streets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_estate_streets_name_lower
  on public.estate_streets (lower(trim(name)));

create index if not exists idx_estate_streets_active_sort
  on public.estate_streets (is_active, sort_order, name);

create or replace trigger trg_estate_streets_updated_at
  before update on public.estate_streets
  for each row execute function public.set_updated_at();

alter table public.estate_streets enable row level security;

grant select on public.estate_streets to anon;
grant select, insert, update, delete on public.estate_streets to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_streets' and policyname = 'estate_streets_select_anon'
  ) then
    create policy estate_streets_select_anon on public.estate_streets
      for select to anon
      using (is_active = true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_streets' and policyname = 'estate_streets_select_auth'
  ) then
    create policy estate_streets_select_auth on public.estate_streets
      for select to authenticated
      using (
        is_active = true
        or (select private.has_permission('settings.manage'))
        or (select private.has_permission('members.manage_status'))
        or (select private.has_permission('directory.manage'))
        or (select private.has_permission('members.read'))
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_streets' and policyname = 'estate_streets_insert_auth'
  ) then
    create policy estate_streets_insert_auth on public.estate_streets
      for insert to authenticated
      with check (
        (select private.has_permission('settings.manage'))
        or (select private.has_permission('members.manage_status'))
        or (select private.has_permission('directory.manage'))
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_streets' and policyname = 'estate_streets_update_auth'
  ) then
    create policy estate_streets_update_auth on public.estate_streets
      for update to authenticated
      using (
        (select private.has_permission('settings.manage'))
        or (select private.has_permission('members.manage_status'))
        or (select private.has_permission('directory.manage'))
      )
      with check (
        (select private.has_permission('settings.manage'))
        or (select private.has_permission('members.manage_status'))
        or (select private.has_permission('directory.manage'))
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'estate_streets' and policyname = 'estate_streets_delete_auth'
  ) then
    create policy estate_streets_delete_auth on public.estate_streets
      for delete to authenticated
      using (
        (select private.has_permission('settings.manage'))
        or (select private.has_permission('members.manage_status'))
        or (select private.has_permission('directory.manage'))
      );
  end if;
end $$;

-- Seed initial Trademore Estate streets (idempotent)
insert into public.estate_streets (name, sort_order, is_active)
select v.name, v.sort_order, true
from (
  values
    ('Ndubuisi Kanu', 1),
    ('Eze Ukandu', 2),
    ('Bob Ogbuagu', 3),
    ('Bro Ben', 4),
    ('Ochendo', 5),
    ('Navy Captain', 6)
) as v(name, sort_order)
where not exists (
  select 1
  from public.estate_streets es
  where lower(trim(es.name)) = lower(trim(v.name))
);

-- ============================================================================
-- 2. Public Member Directory Read Access (Verified + Opt-In Profiles Only)
-- ============================================================================

-- Restrict anon column privileges to strictly directory-safe public fields
-- (never exposing membership_number, gender, state_of_origin, or private details).
grant select (
  id,
  full_name,
  username,
  avatar_url,
  occupation,
  employment_status,
  industry,
  academic_level,
  education_qualification,
  bio,
  interests,
  committee_interests,
  owns_business,
  social_link,
  directory_opt_in,
  show_email_in_directory,
  show_phone_in_directory,
  membership_status,
  is_demo,
  created_at
) on public.member_profiles to anon;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'member_profiles' and policyname = 'member_profiles_select_anon'
  ) then
    create policy member_profiles_select_anon on public.member_profiles
      for select to anon
      using (
        directory_opt_in = true
        and membership_status = 'verified'
      );
  end if;
end $$;

alter policy member_profiles_select_auth on public.member_profiles
  using (
    id = (select auth.uid())
    or (directory_opt_in = true and membership_status = 'verified')
    or (select private.has_permission('members.read'))
    or (select private.has_permission('applications.review'))
  );

grant select on public.member_skills to anon;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'member_skills' and policyname = 'member_skills_select_anon'
  ) then
    create policy member_skills_select_anon on public.member_skills
      for select to anon
      using (
        exists (
          select 1
          from public.member_profiles mp
          where mp.id = user_id
            and mp.directory_opt_in = true
            and mp.membership_status = 'verified'
        )
      );
  end if;
end $$;

alter policy member_skills_select_auth on public.member_skills
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.member_profiles mp
      where mp.id = user_id
        and mp.directory_opt_in = true
        and mp.membership_status = 'verified'
    )
    or (select private.is_verified_member())
    or (select private.has_permission('members.read'))
  );
