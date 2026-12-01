-- 0018_listing_product_service_details.sql
-- Add structured product & service fields (type, pricing unit, delivery/pickup, payment methods, service timing & location) to business_listings

alter table public.business_listings
  add column if not exists listing_type text not null default 'product',
  add column if not exists pricing_unit text not null default 'fixed',
  add column if not exists fulfillment_options text[] not null default '{}',
  add column if not exists payment_methods text[] not null default '{}',
  add column if not exists delivery_note text,
  add column if not exists item_condition text,
  add column if not exists duration_estimate text,
  add column if not exists service_location_mode text,
  add column if not exists booking_required boolean not null default false,
  add column if not exists service_schedule text,
  add column if not exists additional_notes text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_listing_type_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_listing_type_check
      check (listing_type in ('product', 'service'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_pricing_unit_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_pricing_unit_check
      check (pricing_unit in ('fixed', 'starting_from', 'per_hour', 'per_session', 'per_day', 'per_project', 'per_item'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_fulfillment_options_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_fulfillment_options_check
      check (fulfillment_options <@ array['delivery', 'pickup']::text[]);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_payment_methods_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_payment_methods_check
      check (payment_methods <@ array['cash', 'transfer', 'pos']::text[]);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_item_condition_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_item_condition_check
      check (item_condition is null or item_condition in ('new', 'pre_owned', 'handmade', 'fresh'));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_listings_service_location_mode_check'
      and conrelid = 'public.business_listings'::regclass
  ) then
    alter table public.business_listings
      add constraint business_listings_service_location_mode_check
      check (service_location_mode is null or service_location_mode in ('home_visit', 'in_shop', 'both', 'remote'));
  end if;
end $$;

create index if not exists idx_business_listings_type_status
  on public.business_listings (listing_type, status);
