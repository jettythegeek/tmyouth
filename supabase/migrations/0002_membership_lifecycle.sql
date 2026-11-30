-- 0002_membership_lifecycle.sql
-- Membership sequence, public/directory profiles, private details, skills, applications, status history, and cards

create sequence if not exists public.tpya_member_number_seq start with 1 increment by 1;

create table if not exists public.member_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  membership_number text unique,
  membership_status text not null default 'visitor'
    check (membership_status in ('visitor','applicant','pending_review','clarification_requested','verified','rejected','suspended','inactive')),
  occupation text,
  employment_status text,
  industry text,
  education_qualification text,
  bio text,
  interests text[] not null default '{}',
  owns_business boolean not null default false,
  committee_interests text[] not null default '{}',
  directory_opt_in boolean not null default false,
  show_email_in_directory boolean not null default false,
  show_phone_in_directory boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.member_private_details (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,
  contact_verified_at timestamptz,
  date_of_birth date,
  street_name text,
  house_number text,
  residency_status text,
  ndpa_consent_at timestamptz,
  ndpa_consent_version text,
  data_request_status text,
  data_request_note text,
  data_requested_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  category text not null
);

create table if not exists public.member_skills (
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (user_id, skill_id)
);

create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','clarification_requested','approved','rejected')),
  submitted_snapshot jsonb not null default '{}'::jsonb,
  clarification_request_note text,
  reviewer_id uuid references auth.users(id) on delete set null,
  reviewer_notes text,
  rejection_reason text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.membership_status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  from_status text,
  to_status text not null,
  reason text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.membership_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  membership_number text not null,
  verification_token text unique not null,
  status text not null default 'active'
    check (status in ('active','revoked','expired')),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text
);
