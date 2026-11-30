-- Update location strings from Lugbe/Abuja/FCT to Trademore Estate, Ubani, Umuahia, Abia State

update public.site_settings
set
  value = jsonb_set(
    value,
    '{office_address}',
    '"Trademore Estate, Ubani, Umuahia, Abia State (Official secretariat details pending leadership confirmation)"'::jsonb,
    true
  ),
  updated_at = now()
where key = 'official_contacts';

update public.opportunities
set
  slug = 'umuahia-junior-frontend-internship-demo',
  eligibility = 'Youth aged 18–30 residing in Abia State with foundational HTML/CSS/JS skills.',
  location = 'Umuahia, Abia State',
  updated_at = now()
where is_demo = true
  and slug = 'abuja-junior-frontend-internship-demo';

update public.opportunities
set
  title = 'Abia Youth Micro-Enterprise Seed Grant (Demo)',
  location = 'Umuahia, Abia State',
  updated_at = now()
where is_demo = true
  and slug = 'youth-micro-enterprise-grant-demo';

update public.opportunities
set
  location = 'Ubani, Umuahia, Abia State',
  updated_at = now()
where is_demo = true
  and slug = 'solar-installation-vocational-bootcamp-demo';
