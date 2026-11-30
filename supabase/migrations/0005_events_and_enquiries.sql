-- 0005_events_and_enquiries.sql
-- Community events, registrations/RSVPs, public & member enquiries, and enquiry thread messages

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  category text not null
    check (category in ('meeting','sports','social','sanitation','empowerment','workshop','outreach')),
  venue text,
  start_at timestamptz not null,
  end_at timestamptz,
  time_tbd boolean not null default false,
  venue_tbd boolean not null default false,
  capacity integer check (capacity is null or capacity > 0),
  rsvp_deadline timestamptz,
  visibility text not null default 'public'
    check (visibility in ('public','members_only')),
  organiser_name text,
  schedule jsonb not null default '[]'::jsonb,
  gallery_urls text[] not null default '{}',
  cover_image_url text,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','cancelled','completed','archived')),
  is_demo boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  guest_name text,
  guest_email text,
  guest_phone text,
  status text not null default 'registered'
    check (status in ('registered','cancelled','attended','no_show')),
  checked_in_at timestamptz,
  checked_in_by uuid references auth.users(id) on delete set null,
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz
);

create unique index if not exists event_registrations_event_user_active_uidx
  on public.event_registrations (event_id, user_id)
  where status = 'registered' and user_id is not null;

create unique index if not exists event_registrations_event_guest_email_active_uidx
  on public.event_registrations (event_id, lower(guest_email))
  where status = 'registered' and guest_email is not null;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  sender_name text not null,
  sender_contact text not null,
  category text not null
    check (category in ('general','membership','welfare','partnership','complaint','suggestion')),
  is_sensitive boolean generated always as (category in ('welfare','complaint')) stored,
  subject text not null,
  message text not null,
  consent_given boolean not null,
  status text not null default 'open'
    check (status in ('open','in_progress','resolved','closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiry_messages (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  is_staff_reply boolean not null default false,
  body text not null,
  created_at timestamptz not null default now()
);
