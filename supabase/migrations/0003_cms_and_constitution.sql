-- 0003_cms_and_constitution.sql
-- Pages, media assets, announcements, constitution versions, articles, and amendments

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  sections jsonb not null default '[]'::jsonb,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','rejected','archived')),
  is_demo boolean not null default false,
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  rejection_reason text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  object_path text not null,
  alt_text text,
  caption text,
  mime_type text,
  size_bytes bigint,
  is_official boolean not null default false,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text,
  body text not null,
  audience text not null default 'public'
    check (audience in ('public','members','officers')),
  priority text not null default 'normal'
    check (priority in ('normal','important','urgent')),
  cover_image_url text,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','rejected','archived')),
  is_demo boolean not null default false,
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  rejection_reason text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.constitution_versions (
  id uuid primary key default gen_random_uuid(),
  version_label text not null,
  title text not null,
  preamble text,
  effective_date date,
  pdf_path text,
  status text not null default 'draft'
    check (status in ('draft','pending_review','published','archived')),
  is_immutable boolean not null default false,
  is_demo boolean not null default false,
  author_id uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.constitution_articles (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.constitution_versions(id) on delete cascade,
  article_number text not null,
  slug text not null,
  title text not null,
  body text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.constitution_amendments (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.constitution_versions(id) on delete cascade,
  title text not null,
  summary text not null,
  affected_articles text,
  adopted_date date,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
