-- 0009_seed_roles_permissions_and_demo.sql
-- Provisional RBAC roles (11), granular permissions (29), site settings, skills, and clearly labeled is_demo = true content

-- ============================================================================
-- 1. Provisional Roles (11 roles; NO assistant_secretary)
-- ============================================================================

insert into public.roles (slug, name, description, is_system, is_provisional) values
  ('super_admin', 'Super Admin', 'Technical platform administrator responsible for system settings, RBAC, and audit oversight. Excluded from confidential welfare and sensitive enquiries.', true, true),
  ('president', 'President', 'Chief executive officer of TPYA providing overall leadership and governance sign-off.', false, true),
  ('vice_president', 'Vice President', 'Supports the President and oversees committee and project coordination.', false, true),
  ('secretary', 'Secretary', 'Maintains official records, minutes, constitution drafts, and association correspondence.', false, true),
  ('treasurer_financial_secretary', 'Treasurer / Financial Secretary', 'Manages association dues, ledger entries, financial reports, and receipts.', false, true),
  ('pro', 'Public Relations Officer (PRO)', 'Manages public communications, announcements, media, events, and community outreach.', false, true),
  ('provost', 'Provost', 'Maintains order at meetings/events, oversees check-ins, and supports marketplace compliance.', false, true),
  ('welfare_officer', 'Welfare Officer', 'Handles confidential member welfare cases and sensitive community enquiries.', false, true),
  ('committee_head', 'Committee Head', 'Leads assigned standing or ad-hoc committees and project delivery.', false, true),
  ('membership_admin', 'Membership Admin', 'Reviews membership applications, verifies residency/eligibility, and manages member status.', false, true),
  ('member', 'Member', 'Default registered community user / verified association member.', true, false)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    is_system = excluded.is_system,
    is_provisional = excluded.is_provisional;

-- ============================================================================
-- 2. Granular Permissions (29 permissions)
-- ============================================================================

insert into public.permissions (code, module, description) values
  ('roles.manage', 'rbac', 'Assign, revoke, and configure roles and permissions'),
  ('settings.manage', 'settings', 'Modify platform settings and feature flags'),
  ('audit.view', 'audit', 'View immutable platform audit logs'),
  ('members.read', 'membership', 'View member profiles and membership status'),
  ('members.view_private', 'membership', 'View private residency and contact details of members'),
  ('members.manage_status', 'membership', 'Suspend, reactivate, or update member status'),
  ('applications.review', 'membership', 'Approve, reject, or request clarification on membership applications'),
  ('directory.manage', 'membership', 'Manage member directory settings and visibility'),
  ('cms.manage', 'cms', 'Manage CMS pages and officer terms'),
  ('media.manage', 'cms', 'Manage official media assets'),
  ('announcements.create', 'announcements', 'Draft announcements for review'),
  ('announcements.publish', 'announcements', 'Approve and publish announcements'),
  ('constitution.edit', 'constitution', 'Draft constitution versions, articles, and amendments'),
  ('constitution.approve', 'constitution', 'Approve and publish immutable constitution versions'),
  ('opportunities.moderate', 'opportunities', 'Review, publish, and close youth opportunities'),
  ('marketplace.moderate', 'marketplace', 'Review, suspend, and moderate youth businesses, listings, and reviews'),
  ('events.manage', 'events', 'Create, update, publish, and cancel community events'),
  ('events.checkin', 'events', 'Check in event attendees and manage event attendance'),
  ('enquiries.manage', 'enquiries', 'Respond to general, membership, partnership, and suggestion enquiries'),
  ('enquiries.manage_sensitive', 'enquiries', 'Access and respond to sensitive welfare and complaint enquiries'),
  ('welfare.manage', 'welfare', 'Manage confidential member welfare cases and private notes'),
  ('committees.manage', 'committees', 'Create committees and manage committee membership'),
  ('projects.manage', 'projects', 'Create and update community projects and milestones'),
  ('documents.manage', 'documents', 'Create and upload governance documents'),
  ('documents.approve', 'documents', 'Approve and publish governance documents'),
  ('finance.manage', 'finance', 'Manage dues schedules, transactions, receipts, and append-only ledger entries'),
  ('finance.view_reports', 'finance', 'View financial summaries and reports'),
  ('polls.manage', 'polls', 'Create and manage member polls'),
  ('notifications.send', 'notifications', 'Dispatch in-app member notifications')
on conflict (code) do update
set module = excluded.module,
    description = excluded.description;

-- ============================================================================
-- 3. Role-to-Permission Mappings
-- ============================================================================

with mapping (role_slug, perm_code) as (
  values
    -- Super Admin: all technical/operational permissions EXCEPT welfare.manage and enquiries.manage_sensitive
    ('super_admin', 'roles.manage'),
    ('super_admin', 'settings.manage'),
    ('super_admin', 'audit.view'),
    ('super_admin', 'members.read'),
    ('super_admin', 'members.view_private'),
    ('super_admin', 'members.manage_status'),
    ('super_admin', 'applications.review'),
    ('super_admin', 'directory.manage'),
    ('super_admin', 'cms.manage'),
    ('super_admin', 'media.manage'),
    ('super_admin', 'announcements.create'),
    ('super_admin', 'announcements.publish'),
    ('super_admin', 'constitution.edit'),
    ('super_admin', 'constitution.approve'),
    ('super_admin', 'opportunities.moderate'),
    ('super_admin', 'marketplace.moderate'),
    ('super_admin', 'events.manage'),
    ('super_admin', 'events.checkin'),
    ('super_admin', 'enquiries.manage'),
    ('super_admin', 'committees.manage'),
    ('super_admin', 'projects.manage'),
    ('super_admin', 'documents.manage'),
    ('super_admin', 'documents.approve'),
    ('super_admin', 'finance.view_reports'),
    ('super_admin', 'polls.manage'),
    ('super_admin', 'notifications.send'),

    -- President (executive governance; excluded from confidential welfare & sensitive enquiries)
    ('president', 'audit.view'),
    ('president', 'members.read'),
    ('president', 'members.manage_status'),
    ('president', 'applications.review'),
    ('president', 'cms.manage'),
    ('president', 'announcements.create'),
    ('president', 'announcements.publish'),
    ('president', 'constitution.approve'),
    ('president', 'opportunities.moderate'),
    ('president', 'marketplace.moderate'),
    ('president', 'events.manage'),
    ('president', 'enquiries.manage'),
    ('president', 'committees.manage'),
    ('president', 'projects.manage'),
    ('president', 'documents.approve'),
    ('president', 'finance.view_reports'),
    ('president', 'polls.manage'),
    ('president', 'notifications.send'),

    -- Vice President
    ('vice_president', 'members.read'),
    ('vice_president', 'applications.review'),
    ('vice_president', 'announcements.create'),
    ('vice_president', 'events.manage'),
    ('vice_president', 'committees.manage'),
    ('vice_president', 'projects.manage'),
    ('vice_president', 'documents.manage'),
    ('vice_president', 'finance.view_reports'),
    ('vice_president', 'polls.manage'),

    -- Secretary
    ('secretary', 'members.read'),
    ('secretary', 'cms.manage'),
    ('secretary', 'announcements.create'),
    ('secretary', 'announcements.publish'),
    ('secretary', 'constitution.edit'),
    ('secretary', 'events.manage'),
    ('secretary', 'enquiries.manage'),
    ('secretary', 'documents.manage'),
    ('secretary', 'documents.approve'),
    ('secretary', 'polls.manage'),
    ('secretary', 'notifications.send'),

    -- Treasurer / Financial Secretary
    ('treasurer_financial_secretary', 'members.read'),
    ('treasurer_financial_secretary', 'finance.manage'),
    ('treasurer_financial_secretary', 'finance.view_reports'),
    ('treasurer_financial_secretary', 'documents.manage'),

    -- PRO
    ('pro', 'cms.manage'),
    ('pro', 'media.manage'),
    ('pro', 'announcements.create'),
    ('pro', 'announcements.publish'),
    ('pro', 'opportunities.moderate'),
    ('pro', 'marketplace.moderate'),
    ('pro', 'events.manage'),
    ('pro', 'enquiries.manage'),
    ('pro', 'notifications.send'),

    -- Provost
    ('provost', 'members.read'),
    ('provost', 'events.manage'),
    ('provost', 'events.checkin'),
    ('provost', 'marketplace.moderate'),

    -- Welfare Officer (dedicated access to confidential welfare & sensitive enquiries)
    ('welfare_officer', 'members.read'),
    ('welfare_officer', 'welfare.manage'),
    ('welfare_officer', 'enquiries.manage'),
    ('welfare_officer', 'enquiries.manage_sensitive'),
    ('welfare_officer', 'notifications.send'),

    -- Committee Head
    ('committee_head', 'committees.manage'),
    ('committee_head', 'projects.manage'),
    ('committee_head', 'documents.manage'),

    -- Membership Admin
    ('membership_admin', 'members.read'),
    ('membership_admin', 'members.view_private'),
    ('membership_admin', 'members.manage_status'),
    ('membership_admin', 'applications.review'),
    ('membership_admin', 'directory.manage'),
    ('membership_admin', 'notifications.send')
)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from mapping m
join public.roles r on r.slug = m.role_slug
join public.permissions p on p.code = m.perm_code
on conflict do nothing;

-- ============================================================================
-- 4. Site Settings (honest unconfirmed defaults & Phase 2/3 flags disabled)
-- ============================================================================

insert into public.site_settings (key, value, category, description, is_public) values
  (
    'feature_flags',
    '{"committees": false, "projects": false, "documents": false, "welfare_cases": false, "dues_and_finance": false, "polls": false}'::jsonb,
    'features',
    'Controls visibility of Phase 2 and Phase 3 community governance modules.',
    true
  ),
  (
    'show_verified_impact_stats',
    'false'::jsonb,
    'transparency',
    'Must remain false until verified real association metrics exist.',
    true
  ),
  (
    'demo_mode_banner',
    'true'::jsonb,
    'transparency',
    'Displays a notice when sample demo content (is_demo = true) is present.',
    true
  ),
  (
    'official_contacts',
    '{"email": null, "phone": null, "office_address": "Trademore Estate, Ubani, Umuahia, Abia State (Official secretariat details pending leadership confirmation)", "confirmed": false}'::jsonb,
    'contacts',
    'Official TPYA secretariat contact information. Null values indicate unconfirmed details.',
    true
  ),
  (
    'governance_rules',
    '{"min_age": 18, "max_age": 35, "residency_required": true, "annual_dues_ngn": null, "confirmed": false}'::jsonb,
    'governance',
    'Provisional eligibility & governance parameters pending official constitution adoption.',
    true
  )
on conflict (key) do update
set value = excluded.value,
    category = excluded.category,
    description = excluded.description,
    is_public = excluded.is_public;

-- ============================================================================
-- 5. Estate-Relevant Skills Taxonomy (16 skills)
-- ============================================================================

insert into public.skills (name, category) values
  ('Software Engineering', 'Technology'),
  ('UI/UX & Product Design', 'Technology'),
  ('Data Analysis', 'Technology'),
  ('Digital Marketing & Media', 'Communications'),
  ('Graphic Design & Branding', 'Creative'),
  ('Photography & Videography', 'Creative'),
  ('Accounting & Bookkeeping', 'Finance & Business'),
  ('Business Development', 'Finance & Business'),
  ('Legal & Compliance', 'Professional Services'),
  ('Project Management', 'Operations'),
  ('Civil & Building Engineering', 'Engineering & Trades'),
  ('Electrical & Solar Installation', 'Engineering & Trades'),
  ('Plumbing & Facility Maintenance', 'Engineering & Trades'),
  ('Fashion Design & Tailoring', 'Vocational'),
  ('Catering & Hospitality', 'Vocational'),
  ('Community Health & First Aid', 'Health & Welfare')
on conflict (name) do update
set category = excluded.category;

-- ============================================================================
-- 6. Clearly Labeled Demo Content (is_demo = true; ZERO fake officers/stats)
-- ============================================================================

-- Demo Events (3)
insert into public.events (
  slug, title, description, category, venue, start_at, end_at,
  time_tbd, venue_tbd, capacity, visibility, organiser_name, status, is_demo, published_at
) values
  (
    'tpya-agm-2026-demo',
    'TPYA Annual General Meeting (AGM) 2026',
    'Sample AGM event entry for platform preview. Final agenda, venue within Trademore Estate, and exact start time will be confirmed by the executive committee.',
    'meeting',
    'Trademore Estate (Venue & time unconfirmed)',
    '2026-12-18T10:00:00Z',
    '2026-12-18T13:00:00Z',
    true,
    true,
    250,
    'public',
    'TPYA Provisional Secretariat (Demo)',
    'published',
    true,
    now()
  ),
  (
    'trademore-sanitation-day-demo',
    'Trademore Estate Clean-Up & Sanitation Day',
    'Sample community sanitation outreach to keep estate streets, parks, and drainage corridors clean and safe.',
    'sanitation',
    'Trademore Estate Central Park (Demo)',
    '2027-01-30T07:00:00Z',
    '2027-01-30T10:30:00Z',
    false,
    false,
    120,
    'public',
    'TPYA Community Outreach (Demo)',
    'published',
    true,
    now()
  ),
  (
    'youth-5-aside-unity-cup-demo',
    'Youth 5-Aside Unity Cup',
    'Sample weekend sports tournament bringing Trademore Estate youth together for fitness, teamwork, and community bonding.',
    'sports',
    'Trademore Estate Sports Pitch (Demo)',
    '2027-02-20T15:00:00Z',
    '2027-02-20T18:30:00Z',
    false,
    false,
    160,
    'public',
    'TPYA Sports Committee (Demo)',
    'published',
    true,
    now()
  )
on conflict (slug) do nothing;

-- Demo Public Announcements (3)
insert into public.announcements (
  slug, title, excerpt, body, audience, priority, status, is_demo, published_at
) values
  (
    'platform-beta-launch-notice-demo',
    'Platform Beta Launch Notice',
    'Welcome to the Trademore Progressive Youth Association (TPYA) digital portal preview.',
    'This is a sample announcement demonstrating the TPYA digital platform. Official leadership profiles, adopted constitution text, and secretariat contact lines will be published once confirmed by TPYA leadership.',
    'public',
    'important',
    'published',
    true,
    now()
  ),
  (
    'how-to-register-for-tpya-membership-demo',
    'How to Register for TPYA Membership',
    'Step-by-step guide to creating an account and submitting a resident youth membership application.',
    'Create an account, complete your profile and residency details under /apply, accept the NDPA data notice, and submit for membership review. Once verified, you will receive a digital membership card with QR verification.',
    'public',
    'normal',
    'published',
    true,
    now()
  ),
  (
    'save-the-date-agm-2026-demo',
    'Save the Date: 2026 Annual General Meeting',
    'Provisional placeholder notice for the upcoming 2026 AGM.',
    'This is a sample save-the-date notice for testing the events and announcements flow. Exact venue and schedule details remain to be confirmed by the association.',
    'public',
    'normal',
    'published',
    true,
    now()
  )
on conflict (slug) do nothing;

-- Demo Published Opportunities (4 across categories with 2027 deadlines)
insert into public.opportunities (
  slug, title, organisation, category, description, eligibility, location, work_mode, deadline, source_name, status, is_featured, is_demo, published_at
) values
  (
    'umuahia-junior-frontend-internship-demo',
    'Junior Frontend Developer Internship (Demo)',
    'Sample Civic Tech Studio',
    'jobs_internships',
    'Sample 6-month paid internship opportunity for young developers learning React, TypeScript, and modern web accessibility.',
    'Youth aged 18–30 residing in Abia State with foundational HTML/CSS/JS skills.',
    'Umuahia, Abia State',
    'hybrid',
    '2027-06-30T23:59:00Z',
    'Demo Opportunity Listing',
    'published',
    true,
    true,
    now()
  ),
  (
    'stem-undergraduate-scholarship-demo',
    'Undergraduate STEM & Innovation Scholarship (Demo)',
    'Sample Education Foundation',
    'scholarships',
    'Sample tuition support scholarship for university undergraduates studying engineering, computer science, or applied sciences.',
    'Full-time Nigerian undergraduates in 200L or above with strong academic standing.',
    'Nigeria (National)',
    'onsite',
    '2027-08-15T23:59:00Z',
    'Demo Opportunity Listing',
    'published',
    false,
    true,
    now()
  ),
  (
    'youth-micro-enterprise-grant-demo',
    'Abia Youth Micro-Enterprise Seed Grant (Demo)',
    'Sample Enterprise Support Initiative',
    'grants_funding',
    'Sample micro-grant programme supporting youth-led retail, food, artisan, and technology ventures with equipment and working capital.',
    'Registered or aspiring youth entrepreneurs aged 18–35.',
    'Umuahia, Abia State',
    'onsite',
    '2027-09-30T23:59:00Z',
    'Demo Opportunity Listing',
    'published',
    true,
    true,
    now()
  ),
  (
    'solar-installation-vocational-bootcamp-demo',
    'Solar PV & Inverter Installation Bootcamp (Demo)',
    'Sample Clean Energy Academy',
    'training_skills',
    'Sample 4-week practical technical training on residential solar sizing, installation, and maintenance.',
    'Open to youth interested in renewable energy trades.',
    'Ubani, Umuahia, Abia State',
    'onsite',
    '2027-05-20T23:59:00Z',
    'Demo Opportunity Listing',
    'published',
    false,
    true,
    now()
  )
on conflict (slug) do nothing;

-- Draft Constitution Version (status = 'draft', is_demo = true) so public /constitution stays honestly unavailable while /admin/constitution can preview
insert into public.constitution_versions (
  id, version_label, title, preamble, status, is_immutable, is_demo
) values (
  '00000000-0000-4000-8000-000000000001',
  'v0.1-draft',
  'TPYA Draft Constitution (Pending Adoption)',
  'DRAFT PLACEHOLDER: This draft constitution text is stored for administrative workflow preview only and has not been adopted or published.',
  'draft',
  false,
  true
)
on conflict (id) do nothing;

insert into public.constitution_articles (
  version_id, article_number, slug, title, body, sort_order
) values
  (
    '00000000-0000-4000-8000-000000000001',
    'Article I',
    'name-and-supremacy-draft',
    'Name and Purpose (Draft)',
    'Draft placeholder article defining the name Trademore Progressive Youth Association (TPYA) and its civic, welfare, and youth development objectives within Trademore Estate.',
    1
  ),
  (
    '00000000-0000-4000-8000-000000000001',
    'Article II',
    'membership-draft',
    'Membership Eligibility (Draft)',
    'Draft placeholder article outlining youth residency eligibility and membership obligations, subject to formal adoption by the General Assembly.',
    2
  )
on conflict do nothing;
