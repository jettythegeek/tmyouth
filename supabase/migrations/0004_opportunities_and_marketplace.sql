-- 0004_opportunities_and_marketplace.sql
-- Youth opportunities, saved opportunities, youth businesses, listings, reviews, and moderation reports

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  organisation text not null,
  category text not null
    check (category in ('jobs_internships','scholarships','grants_funding','training_skills','entrepreneurship','volunteering')),
  description text not null,
  eligibility text,
  location text,
  work_mode text not null default 'onsite'
    check (work_mode in ('onsite','remote','hybrid')),
  deadline timestamptz,
  application_url text,
  source_name text,
  source_url text,
  cover_image_url text,
  status text not null default 'pending_review'
    check (status in ('draft','pending_review','published','rejected','closed','archived')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  submitted_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  rejection_reason text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_opportunities (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text unique not null,
  logo_url text,
  cover_url text,
  description text not null,
  category text not null
    check (category in ('fashion','food_catering','technology','professional_services','artisans_home','beauty','retail','other')),
  service_area text,
  public_phone text,
  public_whatsapp text,
  public_email text,
  contact_consent_given boolean not null default false,
  opening_hours text,
  website_url text,
  social_links jsonb not null default '{}'::jsonb,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','rejected','suspended','archived')),
  suspension_reason text,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  reviewed_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_listings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  images text[] not null default '{}',
  price_ngn numeric(12,2),
  price_on_request boolean not null default false,
  availability text not null default 'available'
    check (availability in ('available','limited','out_of_stock','by_order')),
  category text,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','rejected','suspended','archived')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  status text not null default 'pending_review'
    check (status in ('pending_review','published','rejected')),
  moderated_by uuid references auth.users(id) on delete set null,
  moderation_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  listing_id uuid references public.business_listings(id) on delete cascade,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open'
    check (status in ('open','reviewing','resolved','dismissed')),
  handled_by uuid references auth.users(id) on delete set null,
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
