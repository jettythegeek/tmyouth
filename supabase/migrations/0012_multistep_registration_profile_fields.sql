-- 0012_multistep_registration_profile_fields.sql
-- Additive columns, constraints, unique indexes, and phone-first/email-optional provisioning support

alter table public.member_profiles
  add column if not exists username text,
  add column if not exists gender text,
  add column if not exists academic_level text,
  add column if not exists state_of_origin text,
  add column if not exists social_link text;

do $$
begin
  alter table public.member_profiles
    add constraint member_profiles_username_format
    check (username is null or username ~ '^[a-z0-9._]{3,30}$');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.member_profiles
    add constraint member_profiles_gender_check
    check (gender is null or gender in ('male', 'female', 'prefer_not_to_say'));
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter table public.member_profiles
    add constraint member_profiles_academic_level_check
    check (
      academic_level is null
      or academic_level in (
        'secondary_ssce',
        'undergraduate',
        'ond_nce',
        'hnd',
        'bachelors',
        'postgraduate',
        'vocational_trade',
        'other'
      )
    );
exception
  when duplicate_object then null;
end $$;

create unique index if not exists idx_member_profiles_username_lower
  on public.member_profiles (lower(username))
  where username is not null;

alter table public.member_private_details
  add column if not exists phone_normalized text,
  add column if not exists whatsapp_number text,
  add column if not exists estate_zone text,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text;

create unique index if not exists idx_member_private_details_phone_normalized
  on public.member_private_details (phone_normalized)
  where phone_normalized is not null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_role_id uuid;
  v_full_name text;
  v_avatar_url text;
  v_username text;
  v_real_email text;
  v_phone text;
  v_phone_digits text;
  v_phone_norm text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), '');
  v_avatar_url := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');
  v_username := nullif(lower(trim(coalesce(new.raw_user_meta_data ->> 'username', ''))), '');

  if v_username is not null and v_username !~ '^[a-z0-9._]{3,30}$' then
    v_username := null;
  end if;

  v_real_email := case
    when new.email is not null and lower(new.email) not like '%@users.tpya.internal'
      then lower(trim(new.email))
    else null
  end;

  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  v_phone_digits := regexp_replace(coalesce(v_phone, ''), '[^0-9]', '', 'g');

  if v_phone ~ '^\+[0-9]{8,15}$' then
    v_phone_norm := v_phone;
  elsif v_phone_digits ~ '^0[789][01][0-9]{8}$' then
    v_phone_norm := '+234' || substr(v_phone_digits, 2);
  elsif v_phone_digits ~ '^234[0-9]{10}$' then
    v_phone_norm := '+' || v_phone_digits;
  elsif length(v_phone_digits) between 8 and 15 then
    v_phone_norm := '+' || v_phone_digits;
  else
    v_phone_norm := null;
  end if;

  insert into public.member_profiles (id, full_name, avatar_url, username)
  values (new.id, v_full_name, v_avatar_url, v_username)
  on conflict (id) do nothing;

  insert into public.member_private_details (user_id, email, phone, phone_normalized)
  values (new.id, v_real_email, v_phone, v_phone_norm)
  on conflict (user_id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  select id into v_member_role_id
  from public.roles
  where slug = 'member'
  limit 1;

  if v_member_role_id is not null then
    insert into public.role_assignments (user_id, role_id, scope_type)
    values (new.id, v_member_role_id, 'global')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
