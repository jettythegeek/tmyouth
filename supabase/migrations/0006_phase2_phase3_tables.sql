-- 0006_phase2_phase3_tables.sql
-- Committees, projects, documents repository, welfare cases, dues/finance/ledger, fundraising, and polls

create table if not exists public.committees (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  mandate text,
  head_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'active'
    check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.committee_members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.committees(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_in_committee text not null default 'member',
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','removed')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  unique (committee_id, user_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  objectives text,
  committee_id uuid references public.committees(id) on delete set null,
  owner_id uuid references auth.users(id) on delete set null,
  start_date date,
  end_date date,
  approved_budget_ngn numeric(14,2),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  status text not null default 'planned'
    check (status in ('planned','active','on_hold','completed','cancelled')),
  outcomes text,
  is_public_summary boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  due_date date,
  is_completed boolean not null default false,
  completed_at timestamptz,
  sort_order integer not null default 0
);

create table if not exists public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  doc_type text not null
    check (doc_type in ('agenda','minutes','executive_report','resolution','policy','committee_report','project_update','handover','other')),
  visibility text not null default 'members'
    check (visibility in ('public','members','officers','restricted')),
  author_id uuid references auth.users(id) on delete set null,
  approval_status text not null default 'draft'
    check (approval_status in ('draft','pending_review','approved','rejected','archived')),
  meeting_date date,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_number integer not null default 1,
  file_path text,
  content_markdown text,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.welfare_cases (
  id uuid primary key default gen_random_uuid(),
  reference_number text unique not null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  summary text not null,
  urgency text not null default 'normal'
    check (urgency in ('low','normal','high','urgent')),
  status text not null default 'open'
    check (status in ('open','assigned','in_progress','resolved','closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.welfare_case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.welfare_cases(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  is_private_officer_note boolean not null default true,
  note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.dues_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null check (kind in ('dues','levy','donation_campaign')),
  amount_ngn numeric(12,2) not null check (amount_ngn >= 0),
  currency text not null default 'NGN',
  due_date date,
  approval_reference text,
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_obligations (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.dues_schedules(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ngn numeric(12,2) not null,
  status text not null default 'unpaid'
    check (status in ('unpaid','pending','paid','waived')),
  due_date date,
  created_at timestamptz not null default now(),
  unique (schedule_id, user_id)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  obligation_id uuid references public.payment_obligations(id) on delete set null,
  provider text not null default 'manual',
  provider_reference text unique,
  idempotency_key text unique,
  amount_ngn numeric(12,2) not null,
  currency text not null default 'NGN',
  status text not null default 'pending'
    check (status in ('pending','succeeded','failed','refunded')),
  verified_by uuid references auth.users(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid unique not null references public.transactions(id) on delete cascade,
  receipt_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  amount_ngn numeric(12,2) not null,
  issued_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null check (entry_type in ('income','expenditure','reversal')),
  category text not null,
  description text not null,
  amount_ngn numeric(12,2) not null,
  currency text not null default 'NGN',
  reference_code text,
  reverses_entry_id uuid references public.ledger_entries(id) on delete set null,
  recorded_by uuid references auth.users(id) on delete set null,
  occurred_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_reports (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  period_label text not null,
  summary jsonb not null default '{}'::jsonb,
  total_income_ngn numeric(14,2) not null default 0,
  total_expenditure_ngn numeric(14,2) not null default 0,
  status text not null default 'draft'
    check (status in ('draft','approved','published')),
  approved_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.fundraising_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  goal_ngn numeric(14,2) not null,
  description text,
  status text not null default 'draft'
    check (status in ('draft','active','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  eligible_scope text not null default 'verified_members'
    check (eligible_scope in ('verified_members','all_authenticated')),
  opens_at timestamptz,
  closes_at timestamptz,
  status text not null default 'draft'
    check (status in ('draft','open','closed','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null,
  sort_order integer not null default 0
);

create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, user_id)
);
