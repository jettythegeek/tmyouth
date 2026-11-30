-- 0007_rls_and_storage.sql
-- Private RBAC helper functions, indexes on FKs & RLS predicates, explicit GRANTs, RLS policies, and Storage buckets

-- ============================================================================
-- 1. Private helper functions (SECURITY DEFINER, empty search_path)
-- ============================================================================

create or replace function private.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.role_assignments ra
    join public.role_permissions rp on rp.role_id = ra.role_id
    join public.permissions p on p.id = rp.permission_id
    where ra.user_id = (select auth.uid())
      and ra.revoked_at is null
      and ra.starts_at <= now()
      and (ra.ends_at is null or ra.ends_at > now())
      and p.code = p_code
  );
$$;

create or replace function private.is_verified_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.member_profiles mp
    where mp.id = (select auth.uid())
      and mp.membership_status = 'verified'
  );
$$;

create or replace function private.is_any_officer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.role_assignments ra
    join public.roles r on r.id = ra.role_id
    where ra.user_id = (select auth.uid())
      and ra.revoked_at is null
      and ra.starts_at <= now()
      and (ra.ends_at is null or ra.ends_at > now())
      and r.slug <> 'member'
  );
$$;

revoke all on function private.has_permission(text) from public, anon;
revoke all on function private.is_verified_member() from public, anon;
revoke all on function private.is_any_officer() from public, anon;

grant usage on schema private to authenticated;
grant execute on function private.has_permission(text) to authenticated;
grant execute on function private.is_verified_member() to authenticated;
grant execute on function private.is_any_officer() to authenticated;

-- ============================================================================
-- 2. Foreign Key & RLS Predicate Indexes
-- ============================================================================

-- 0001
create index if not exists idx_role_permissions_permission_id on public.role_permissions (permission_id);
create index if not exists idx_role_assignments_user_id on public.role_assignments (user_id);
create index if not exists idx_role_assignments_role_id on public.role_assignments (role_id);
create index if not exists idx_role_assignments_assigned_by on public.role_assignments (assigned_by);
create index if not exists idx_role_assignments_active_lookup on public.role_assignments (user_id, revoked_at, starts_at, ends_at);
create index if not exists idx_officer_terms_user_id on public.officer_terms (user_id);
create index if not exists idx_officer_terms_role_id on public.officer_terms (role_id);
create index if not exists idx_officer_terms_published on public.officer_terms (is_published, is_current, is_past);
create index if not exists idx_site_settings_updated_by on public.site_settings (updated_by);
create index if not exists idx_site_settings_is_public on public.site_settings (is_public);
create index if not exists idx_audit_logs_actor_id on public.audit_logs (actor_id);
create index if not exists idx_audit_logs_entity_created on public.audit_logs (entity_type, created_at desc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);

-- 0002
create index if not exists idx_member_profiles_status on public.member_profiles (membership_status);
create index if not exists idx_member_profiles_directory on public.member_profiles (directory_opt_in, membership_status);
create index if not exists idx_member_skills_skill_id on public.member_skills (skill_id);
create index if not exists idx_membership_applications_user_id on public.membership_applications (user_id);
create index if not exists idx_membership_applications_reviewer_id on public.membership_applications (reviewer_id);
create index if not exists idx_membership_applications_status on public.membership_applications (status);
create index if not exists idx_membership_status_history_user_id on public.membership_status_history (user_id);
create index if not exists idx_membership_status_history_actor_id on public.membership_status_history (actor_id);
create index if not exists idx_membership_cards_user_id on public.membership_cards (user_id);
create index if not exists idx_membership_cards_status on public.membership_cards (status);

-- 0003
create index if not exists idx_pages_author_id on public.pages (author_id);
create index if not exists idx_pages_reviewer_id on public.pages (reviewer_id);
create index if not exists idx_pages_status on public.pages (status);
create index if not exists idx_media_assets_uploaded_by on public.media_assets (uploaded_by);
create index if not exists idx_media_assets_bucket on public.media_assets (bucket, is_official);
create index if not exists idx_announcements_author_id on public.announcements (author_id);
create index if not exists idx_announcements_reviewer_id on public.announcements (reviewer_id);
create index if not exists idx_announcements_feed on public.announcements (status, audience, published_at desc);
create index if not exists idx_constitution_versions_author_id on public.constitution_versions (author_id);
create index if not exists idx_constitution_versions_approved_by on public.constitution_versions (approved_by);
create index if not exists idx_constitution_versions_status on public.constitution_versions (status);
create index if not exists idx_constitution_articles_version_sort on public.constitution_articles (version_id, sort_order);
create index if not exists idx_constitution_amendments_version_id on public.constitution_amendments (version_id);
create index if not exists idx_constitution_amendments_approved_by on public.constitution_amendments (approved_by);

-- 0004
create index if not exists idx_opportunities_submitted_by on public.opportunities (submitted_by);
create index if not exists idx_opportunities_reviewed_by on public.opportunities (reviewed_by);
create index if not exists idx_opportunities_feed on public.opportunities (status, category, deadline);
create index if not exists idx_saved_opportunities_opportunity_id on public.saved_opportunities (opportunity_id);
create index if not exists idx_businesses_owner_id on public.businesses (owner_id);
create index if not exists idx_businesses_reviewed_by on public.businesses (reviewed_by);
create index if not exists idx_businesses_feed on public.businesses (status, category);
create index if not exists idx_business_listings_business_status on public.business_listings (business_id, status);
create index if not exists idx_business_listings_owner_id on public.business_listings (owner_id);
create index if not exists idx_business_reviews_business_status on public.business_reviews (business_id, status);
create index if not exists idx_business_reviews_reviewer_id on public.business_reviews (reviewer_id);
create index if not exists idx_business_reviews_moderated_by on public.business_reviews (moderated_by);
create index if not exists idx_listing_reports_business_id on public.listing_reports (business_id);
create index if not exists idx_listing_reports_listing_id on public.listing_reports (listing_id);
create index if not exists idx_listing_reports_reporter_id on public.listing_reports (reporter_id);
create index if not exists idx_listing_reports_handled_by on public.listing_reports (handled_by);
create index if not exists idx_listing_reports_status on public.listing_reports (status);

-- 0005
create index if not exists idx_events_created_by on public.events (created_by);
create index if not exists idx_events_feed on public.events (status, visibility, start_at);
create index if not exists idx_event_registrations_event_id on public.event_registrations (event_id);
create index if not exists idx_event_registrations_user_id on public.event_registrations (user_id);
create index if not exists idx_event_registrations_checked_in_by on public.event_registrations (checked_in_by);
create index if not exists idx_enquiries_user_id on public.enquiries (user_id);
create index if not exists idx_enquiries_assigned_to on public.enquiries (assigned_to);
create index if not exists idx_enquiries_inbox on public.enquiries (status, is_sensitive, created_at desc);
create index if not exists idx_enquiry_messages_enquiry_id on public.enquiry_messages (enquiry_id);
create index if not exists idx_enquiry_messages_sender_id on public.enquiry_messages (sender_id);

-- 0006
create index if not exists idx_committees_head_user_id on public.committees (head_user_id);
create index if not exists idx_committee_members_user_id on public.committee_members (user_id);
create index if not exists idx_committee_members_decided_by on public.committee_members (decided_by);
create index if not exists idx_projects_committee_id on public.projects (committee_id);
create index if not exists idx_projects_owner_id on public.projects (owner_id);
create index if not exists idx_projects_status_public on public.projects (status, is_public_summary);
create index if not exists idx_project_milestones_project_id on public.project_milestones (project_id);
create index if not exists idx_project_updates_project_id on public.project_updates (project_id);
create index if not exists idx_project_updates_author_id on public.project_updates (author_id);
create index if not exists idx_documents_author_id on public.documents (author_id);
create index if not exists idx_documents_visibility_status on public.documents (visibility, approval_status);
create index if not exists idx_document_versions_document_id on public.document_versions (document_id);
create index if not exists idx_document_versions_uploaded_by on public.document_versions (uploaded_by);
create index if not exists idx_welfare_cases_reporter_id on public.welfare_cases (reporter_id);
create index if not exists idx_welfare_cases_assigned_to on public.welfare_cases (assigned_to);
create index if not exists idx_welfare_cases_status on public.welfare_cases (status);
create index if not exists idx_welfare_case_notes_case_id on public.welfare_case_notes (case_id);
create index if not exists idx_welfare_case_notes_author_id on public.welfare_case_notes (author_id);
create index if not exists idx_dues_schedules_created_by on public.dues_schedules (created_by);
create index if not exists idx_payment_obligations_user_id on public.payment_obligations (user_id);
create index if not exists idx_transactions_user_id on public.transactions (user_id);
create index if not exists idx_transactions_obligation_id on public.transactions (obligation_id);
create index if not exists idx_transactions_verified_by on public.transactions (verified_by);
create index if not exists idx_receipts_user_id on public.receipts (user_id);
create index if not exists idx_ledger_entries_reverses_entry_id on public.ledger_entries (reverses_entry_id);
create index if not exists idx_ledger_entries_recorded_by on public.ledger_entries (recorded_by);
create index if not exists idx_financial_reports_approved_by on public.financial_reports (approved_by);
create index if not exists idx_financial_reports_status on public.financial_reports (status);
create index if not exists idx_fundraising_campaigns_status on public.fundraising_campaigns (status);
create index if not exists idx_polls_created_by on public.polls (created_by);
create index if not exists idx_polls_status on public.polls (status);
create index if not exists idx_poll_options_poll_id on public.poll_options (poll_id);
create index if not exists idx_poll_votes_option_id on public.poll_votes (option_id);
create index if not exists idx_poll_votes_user_id on public.poll_votes (user_id);

-- ============================================================================
-- 3. Enable RLS on EVERY table in public
-- ============================================================================

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.role_assignments enable row level security;
alter table public.officer_terms enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

alter table public.member_profiles enable row level security;
alter table public.member_private_details enable row level security;
alter table public.skills enable row level security;
alter table public.member_skills enable row level security;
alter table public.membership_applications enable row level security;
alter table public.membership_status_history enable row level security;
alter table public.membership_cards enable row level security;

alter table public.pages enable row level security;
alter table public.media_assets enable row level security;
alter table public.announcements enable row level security;
alter table public.constitution_versions enable row level security;
alter table public.constitution_articles enable row level security;
alter table public.constitution_amendments enable row level security;

alter table public.opportunities enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.businesses enable row level security;
alter table public.business_listings enable row level security;
alter table public.business_reviews enable row level security;
alter table public.listing_reports enable row level security;

alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.enquiries enable row level security;
alter table public.enquiry_messages enable row level security;

alter table public.committees enable row level security;
alter table public.committee_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.project_updates enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.welfare_cases enable row level security;
alter table public.welfare_case_notes enable row level security;
alter table public.dues_schedules enable row level security;
alter table public.payment_obligations enable row level security;
alter table public.transactions enable row level security;
alter table public.receipts enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.financial_reports enable row level security;
alter table public.fundraising_campaigns enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

-- ============================================================================
-- 4. Explicit GRANTs (least privilege for anon & authenticated)
-- ============================================================================

revoke all on all tables in schema public from anon, authenticated;

-- Public read-only tables (filtered by RLS)
grant select on public.officer_terms to anon;
grant select on public.site_settings to anon;
grant select on public.skills to anon;
grant select on public.pages to anon;
grant select on public.media_assets to anon;
grant select on public.announcements to anon;
grant select on public.constitution_versions to anon;
grant select on public.constitution_articles to anon;
grant select on public.constitution_amendments to anon;
grant select on public.opportunities to anon;
grant select on public.businesses to anon;
grant select on public.business_listings to anon;
grant select on public.business_reviews to anon;
grant select on public.events to anon;
grant select on public.projects to anon;
grant select on public.project_milestones to anon;
grant select on public.project_updates to anon;
grant select on public.documents to anon;
grant select on public.document_versions to anon;
grant select on public.financial_reports to anon;
grant select on public.fundraising_campaigns to anon;

-- Public write-only submission tables
grant insert on public.enquiries to anon;
grant insert on public.listing_reports to anon;

-- Authenticated privileges
grant select, insert, update, delete on public.roles to authenticated;
grant select on public.permissions to authenticated;
grant select, insert, delete on public.role_permissions to authenticated;
grant select, insert, update on public.role_assignments to authenticated;
grant select, insert, update, delete on public.officer_terms to authenticated;
grant select, insert, update on public.site_settings to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant select, insert, update on public.notifications to authenticated;
grant select, insert, update on public.notification_preferences to authenticated;

grant select, insert, update on public.member_profiles to authenticated;
grant select, insert, update on public.member_private_details to authenticated;
grant select, insert, update, delete on public.skills to authenticated;
grant select, insert, delete on public.member_skills to authenticated;
grant select, insert, update on public.membership_applications to authenticated;
grant select on public.membership_status_history to authenticated;
grant select on public.membership_cards to authenticated;

grant select, insert, update, delete on public.pages to authenticated;
grant select, insert, delete on public.media_assets to authenticated;
grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert, update, delete on public.constitution_versions to authenticated;
grant select, insert, update, delete on public.constitution_articles to authenticated;
grant select, insert, update, delete on public.constitution_amendments to authenticated;

grant select, insert, update, delete on public.opportunities to authenticated;
grant select, insert, delete on public.saved_opportunities to authenticated;
grant select, insert, update, delete on public.businesses to authenticated;
grant select, insert, update, delete on public.business_listings to authenticated;
grant select, insert, update, delete on public.business_reviews to authenticated;
grant select, insert, update on public.listing_reports to authenticated;

grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update on public.event_registrations to authenticated;
grant select, insert, update on public.enquiries to authenticated;
grant select, insert on public.enquiry_messages to authenticated;

grant select, insert, update, delete on public.committees to authenticated;
grant select, insert, update, delete on public.committee_members to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_milestones to authenticated;
grant select, insert, update, delete on public.project_updates to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, delete on public.document_versions to authenticated;
grant select, insert, update on public.welfare_cases to authenticated;
grant select, insert on public.welfare_case_notes to authenticated;
grant select, insert, update on public.dues_schedules to authenticated;
grant select, insert, update on public.payment_obligations to authenticated;
grant select, insert, update on public.transactions to authenticated;
grant select, insert on public.receipts to authenticated;
grant select, insert on public.ledger_entries to authenticated;
grant select, insert, update on public.financial_reports to authenticated;
grant select, insert, update on public.fundraising_campaigns to authenticated;
grant select, insert, update on public.polls to authenticated;
grant select, insert, update, delete on public.poll_options to authenticated;
grant select, insert on public.poll_votes to authenticated;

-- ============================================================================
-- 5. RLS Policies (single policy per role+command to avoid permissive overlap)
-- ============================================================================

-- roles
create policy roles_select_auth on public.roles
  for select to authenticated
  using (true);

create policy roles_insert_auth on public.roles
  for insert to authenticated
  with check ((select private.has_permission('roles.manage')));

create policy roles_update_auth on public.roles
  for update to authenticated
  using ((select private.has_permission('roles.manage')))
  with check ((select private.has_permission('roles.manage')));

create policy roles_delete_auth on public.roles
  for delete to authenticated
  using ((select private.has_permission('roles.manage')) and is_system = false);

-- permissions
create policy permissions_select_auth on public.permissions
  for select to authenticated
  using ((select private.is_any_officer()) or (select private.has_permission('roles.manage')));

-- role_permissions
create policy role_permissions_select_auth on public.role_permissions
  for select to authenticated
  using ((select private.is_any_officer()) or (select private.has_permission('roles.manage')));

create policy role_permissions_insert_auth on public.role_permissions
  for insert to authenticated
  with check ((select private.has_permission('roles.manage')));

create policy role_permissions_delete_auth on public.role_permissions
  for delete to authenticated
  using ((select private.has_permission('roles.manage')));

-- role_assignments
create policy role_assignments_select_auth on public.role_assignments
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('roles.manage'))
    or (select private.has_permission('members.read'))
  );

create policy role_assignments_insert_auth on public.role_assignments
  for insert to authenticated
  with check ((select private.has_permission('roles.manage')));

create policy role_assignments_update_auth on public.role_assignments
  for update to authenticated
  using ((select private.has_permission('roles.manage')))
  with check ((select private.has_permission('roles.manage')));

-- officer_terms
create policy officer_terms_select_anon on public.officer_terms
  for select to anon
  using (is_published = true);

create policy officer_terms_select_auth on public.officer_terms
  for select to authenticated
  using (
    is_published = true
    or user_id = (select auth.uid())
    or (select private.has_permission('cms.manage'))
    or (select private.has_permission('roles.manage'))
  );

create policy officer_terms_insert_auth on public.officer_terms
  for insert to authenticated
  with check ((select private.has_permission('cms.manage')) or (select private.has_permission('roles.manage')));

create policy officer_terms_update_auth on public.officer_terms
  for update to authenticated
  using ((select private.has_permission('cms.manage')) or (select private.has_permission('roles.manage')))
  with check ((select private.has_permission('cms.manage')) or (select private.has_permission('roles.manage')));

create policy officer_terms_delete_auth on public.officer_terms
  for delete to authenticated
  using ((select private.has_permission('cms.manage')) or (select private.has_permission('roles.manage')));

-- site_settings
create policy site_settings_select_anon on public.site_settings
  for select to anon
  using (is_public = true);

create policy site_settings_select_auth on public.site_settings
  for select to authenticated
  using (
    is_public = true
    or (select private.has_permission('settings.manage'))
    or (select private.is_any_officer())
  );

create policy site_settings_insert_auth on public.site_settings
  for insert to authenticated
  with check ((select private.has_permission('settings.manage')));

create policy site_settings_update_auth on public.site_settings
  for update to authenticated
  using ((select private.has_permission('settings.manage')))
  with check ((select private.has_permission('settings.manage')));

-- audit_logs
create policy audit_logs_select_auth on public.audit_logs
  for select to authenticated
  using ((select private.has_permission('audit.view')));

create policy audit_logs_insert_auth on public.audit_logs
  for insert to authenticated
  with check (actor_id = (select auth.uid()));

-- notifications
create policy notifications_select_auth on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_insert_auth on public.notifications
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or (select private.has_permission('notifications.send'))
    or (select private.has_permission('applications.review'))
    or (select private.has_permission('announcements.publish'))
  );

create policy notifications_update_auth on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- notification_preferences
create policy notification_preferences_select_auth on public.notification_preferences
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notification_preferences_insert_auth on public.notification_preferences
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy notification_preferences_update_auth on public.notification_preferences
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- member_profiles
create policy member_profiles_select_auth on public.member_profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (directory_opt_in = true and membership_status = 'verified' and (select private.is_verified_member()))
    or (select private.has_permission('members.read'))
    or (select private.has_permission('applications.review'))
  );

create policy member_profiles_insert_auth on public.member_profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy member_profiles_update_auth on public.member_profiles
  for update to authenticated
  using (
    id = (select auth.uid())
    or (select private.has_permission('members.manage_status'))
  )
  with check (
    id = (select auth.uid())
    or (select private.has_permission('members.manage_status'))
  );

-- member_private_details
create policy member_private_details_select_auth on public.member_private_details
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('members.view_private'))
    or (select private.has_permission('applications.review'))
  );

create policy member_private_details_insert_auth on public.member_private_details
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy member_private_details_update_auth on public.member_private_details
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- skills
create policy skills_select_anon on public.skills
  for select to anon
  using (true);

create policy skills_select_auth on public.skills
  for select to authenticated
  using (true);

create policy skills_insert_auth on public.skills
  for insert to authenticated
  with check ((select private.has_permission('settings.manage')) or (select private.has_permission('members.read')));

create policy skills_update_auth on public.skills
  for update to authenticated
  using ((select private.has_permission('settings.manage')) or (select private.has_permission('members.read')))
  with check ((select private.has_permission('settings.manage')) or (select private.has_permission('members.read')));

create policy skills_delete_auth on public.skills
  for delete to authenticated
  using ((select private.has_permission('settings.manage')));

-- member_skills
create policy member_skills_select_auth on public.member_skills
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_verified_member())
    or (select private.has_permission('members.read'))
  );

create policy member_skills_insert_auth on public.member_skills
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy member_skills_delete_auth on public.member_skills
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- membership_applications
create policy membership_applications_select_auth on public.membership_applications
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('applications.review'))
  );

create policy membership_applications_insert_auth on public.membership_applications
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status in ('draft','submitted'));

create policy membership_applications_update_auth on public.membership_applications
  for update to authenticated
  using (
    (user_id = (select auth.uid()) and status in ('draft','clarification_requested'))
    or (select private.has_permission('applications.review'))
  )
  with check (
    (user_id = (select auth.uid()) and status in ('draft','submitted'))
    or (select private.has_permission('applications.review'))
  );

-- membership_status_history
create policy membership_status_history_select_auth on public.membership_status_history
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('members.read'))
    or (select private.has_permission('applications.review'))
  );

-- membership_cards
create policy membership_cards_select_auth on public.membership_cards
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('members.read'))
    or (select private.has_permission('members.manage_status'))
  );

-- pages
create policy pages_select_anon on public.pages
  for select to anon
  using (status = 'published');

create policy pages_select_auth on public.pages
  for select to authenticated
  using (
    status = 'published'
    or author_id = (select auth.uid())
    or (select private.has_permission('cms.manage'))
  );

create policy pages_insert_auth on public.pages
  for insert to authenticated
  with check ((select private.has_permission('cms.manage')));

create policy pages_update_auth on public.pages
  for update to authenticated
  using ((select private.has_permission('cms.manage')))
  with check ((select private.has_permission('cms.manage')));

create policy pages_delete_auth on public.pages
  for delete to authenticated
  using ((select private.has_permission('cms.manage')));

-- media_assets
create policy media_assets_select_anon on public.media_assets
  for select to anon
  using (bucket = 'public-media');

create policy media_assets_select_auth on public.media_assets
  for select to authenticated
  using (
    bucket = 'public-media'
    or uploaded_by = (select auth.uid())
    or (select private.is_any_officer())
  );

create policy media_assets_insert_auth on public.media_assets
  for insert to authenticated
  with check (uploaded_by = (select auth.uid()));

create policy media_assets_delete_auth on public.media_assets
  for delete to authenticated
  using (
    uploaded_by = (select auth.uid())
    or (select private.has_permission('cms.manage'))
    or (select private.has_permission('media.manage'))
  );

-- announcements
create policy announcements_select_anon on public.announcements
  for select to anon
  using (status = 'published' and audience = 'public');

create policy announcements_select_auth on public.announcements
  for select to authenticated
  using (
    (
      status = 'published'
      and (
        audience = 'public'
        or (audience = 'members' and (select private.is_verified_member()))
        or (audience = 'officers' and (select private.is_any_officer()))
      )
    )
    or author_id = (select auth.uid())
    or (select private.has_permission('announcements.create'))
    or (select private.has_permission('announcements.publish'))
  );

create policy announcements_insert_auth on public.announcements
  for insert to authenticated
  with check (
    (select private.has_permission('announcements.publish'))
    or (
      (select private.has_permission('announcements.create'))
      and author_id = (select auth.uid())
      and status in ('draft','pending_review')
    )
  );

create policy announcements_update_auth on public.announcements
  for update to authenticated
  using (
    (select private.has_permission('announcements.publish'))
    or (author_id = (select auth.uid()) and status in ('draft','rejected') and (select private.has_permission('announcements.create')))
  )
  with check (
    (select private.has_permission('announcements.publish'))
    or (author_id = (select auth.uid()) and status in ('draft','pending_review') and (select private.has_permission('announcements.create')))
  );

create policy announcements_delete_auth on public.announcements
  for delete to authenticated
  using (
    (select private.has_permission('announcements.publish'))
    or (author_id = (select auth.uid()) and status = 'draft')
  );

-- constitution_versions
create policy constitution_versions_select_anon on public.constitution_versions
  for select to anon
  using (status in ('published','archived'));

create policy constitution_versions_select_auth on public.constitution_versions
  for select to authenticated
  using (
    status in ('published','archived')
    or (select private.has_permission('constitution.edit'))
    or (select private.has_permission('constitution.approve'))
  );

create policy constitution_versions_insert_auth on public.constitution_versions
  for insert to authenticated
  with check (
    ((select private.has_permission('constitution.edit')) and status in ('draft','pending_review') and is_immutable = false)
    or (select private.has_permission('constitution.approve'))
  );

create policy constitution_versions_update_auth on public.constitution_versions
  for update to authenticated
  using (
    (select private.has_permission('constitution.edit'))
    or (select private.has_permission('constitution.approve'))
  )
  with check (
    ((select private.has_permission('constitution.edit')) and status in ('draft','pending_review') and is_immutable = false)
    or (select private.has_permission('constitution.approve'))
  );

create policy constitution_versions_delete_auth on public.constitution_versions
  for delete to authenticated
  using (
    ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')))
    and is_immutable = false
  );

-- constitution_articles
create policy constitution_articles_select_anon on public.constitution_articles
  for select to anon
  using (
    exists (
      select 1 from public.constitution_versions cv
      where cv.id = version_id and cv.status in ('published','archived')
    )
  );

create policy constitution_articles_select_auth on public.constitution_articles
  for select to authenticated
  using (
    exists (
      select 1 from public.constitution_versions cv
      where cv.id = version_id and cv.status in ('published','archived')
    )
    or (select private.has_permission('constitution.edit'))
    or (select private.has_permission('constitution.approve'))
  );

create policy constitution_articles_insert_auth on public.constitution_articles
  for insert to authenticated
  with check ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

create policy constitution_articles_update_auth on public.constitution_articles
  for update to authenticated
  using ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')))
  with check ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

create policy constitution_articles_delete_auth on public.constitution_articles
  for delete to authenticated
  using ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

-- constitution_amendments
create policy constitution_amendments_select_anon on public.constitution_amendments
  for select to anon
  using (
    exists (
      select 1 from public.constitution_versions cv
      where cv.id = version_id and cv.status in ('published','archived')
    )
  );

create policy constitution_amendments_select_auth on public.constitution_amendments
  for select to authenticated
  using (
    exists (
      select 1 from public.constitution_versions cv
      where cv.id = version_id and cv.status in ('published','archived')
    )
    or (select private.has_permission('constitution.edit'))
    or (select private.has_permission('constitution.approve'))
  );

create policy constitution_amendments_insert_auth on public.constitution_amendments
  for insert to authenticated
  with check ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

create policy constitution_amendments_update_auth on public.constitution_amendments
  for update to authenticated
  using ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')))
  with check ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

create policy constitution_amendments_delete_auth on public.constitution_amendments
  for delete to authenticated
  using ((select private.has_permission('constitution.edit')) or (select private.has_permission('constitution.approve')));

-- opportunities
create policy opportunities_select_anon on public.opportunities
  for select to anon
  using (status = 'published');

create policy opportunities_select_auth on public.opportunities
  for select to authenticated
  using (
    status = 'published'
    or submitted_by = (select auth.uid())
    or (select private.has_permission('opportunities.moderate'))
  );

create policy opportunities_insert_auth on public.opportunities
  for insert to authenticated
  with check (
    (select private.has_permission('opportunities.moderate'))
    or (
      submitted_by = (select auth.uid())
      and (select private.is_verified_member())
      and status in ('draft','pending_review')
    )
  );

create policy opportunities_update_auth on public.opportunities
  for update to authenticated
  using (
    (select private.has_permission('opportunities.moderate'))
    or (submitted_by = (select auth.uid()) and status in ('draft','pending_review','rejected'))
  )
  with check (
    (select private.has_permission('opportunities.moderate'))
    or (submitted_by = (select auth.uid()) and status in ('draft','pending_review'))
  );

create policy opportunities_delete_auth on public.opportunities
  for delete to authenticated
  using (
    (select private.has_permission('opportunities.moderate'))
    or (submitted_by = (select auth.uid()) and status = 'draft')
  );

-- saved_opportunities
create policy saved_opportunities_select_auth on public.saved_opportunities
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy saved_opportunities_insert_auth on public.saved_opportunities
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy saved_opportunities_delete_auth on public.saved_opportunities
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- businesses
create policy businesses_select_anon on public.businesses
  for select to anon
  using (status = 'published');

create policy businesses_select_auth on public.businesses
  for select to authenticated
  using (
    status = 'published'
    or owner_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  );

create policy businesses_insert_auth on public.businesses
  for insert to authenticated
  with check (
    (select private.has_permission('marketplace.moderate'))
    or (
      owner_id = (select auth.uid())
      and (select private.is_verified_member())
      and status in ('draft','pending_review')
    )
  );

create policy businesses_update_auth on public.businesses
  for update to authenticated
  using (
    (select private.has_permission('marketplace.moderate'))
    or (owner_id = (select auth.uid()) and status <> 'suspended')
  )
  with check (
    (select private.has_permission('marketplace.moderate'))
    or (owner_id = (select auth.uid()) and status in ('draft','pending_review','archived'))
  );

create policy businesses_delete_auth on public.businesses
  for delete to authenticated
  using (
    (select private.has_permission('marketplace.moderate'))
    or (owner_id = (select auth.uid()) and status = 'draft')
  );

-- business_listings
create policy business_listings_select_anon on public.business_listings
  for select to anon
  using (
    status = 'published'
    and exists (
      select 1 from public.businesses b
      where b.id = business_id and b.status = 'published'
    )
  );

create policy business_listings_select_auth on public.business_listings
  for select to authenticated
  using (
    (
      status = 'published'
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.status = 'published'
      )
    )
    or owner_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  );

create policy business_listings_insert_auth on public.business_listings
  for insert to authenticated
  with check (
    (select private.has_permission('marketplace.moderate'))
    or (
      owner_id = (select auth.uid())
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.owner_id = (select auth.uid()) and b.status <> 'suspended'
      )
      and status in ('draft','pending_review')
    )
  );

create policy business_listings_update_auth on public.business_listings
  for update to authenticated
  using (
    (select private.has_permission('marketplace.moderate'))
    or (owner_id = (select auth.uid()) and status <> 'suspended')
  )
  with check (
    (select private.has_permission('marketplace.moderate'))
    or (owner_id = (select auth.uid()) and status in ('draft','pending_review','archived'))
  );

create policy business_listings_delete_auth on public.business_listings
  for delete to authenticated
  using (
    (select private.has_permission('marketplace.moderate'))
    or owner_id = (select auth.uid())
  );

-- business_reviews
create policy business_reviews_select_anon on public.business_reviews
  for select to anon
  using (status = 'published');

create policy business_reviews_select_auth on public.business_reviews
  for select to authenticated
  using (
    status = 'published'
    or reviewer_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  );

create policy business_reviews_insert_auth on public.business_reviews
  for insert to authenticated
  with check (reviewer_id = (select auth.uid()) and status = 'pending_review');

create policy business_reviews_update_auth on public.business_reviews
  for update to authenticated
  using ((select private.has_permission('marketplace.moderate')))
  with check ((select private.has_permission('marketplace.moderate')));

create policy business_reviews_delete_auth on public.business_reviews
  for delete to authenticated
  using ((select private.has_permission('marketplace.moderate')));

-- listing_reports
create policy listing_reports_select_auth on public.listing_reports
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  );

create policy listing_reports_insert_anon on public.listing_reports
  for insert to anon
  with check (reporter_id is null and status = 'open');

create policy listing_reports_insert_auth on public.listing_reports
  for insert to authenticated
  with check ((reporter_id = (select auth.uid()) or reporter_id is null) and status = 'open');

create policy listing_reports_update_auth on public.listing_reports
  for update to authenticated
  using ((select private.has_permission('marketplace.moderate')))
  with check ((select private.has_permission('marketplace.moderate')));

-- events
create policy events_select_anon on public.events
  for select to anon
  using (status in ('published','completed') and visibility = 'public');

create policy events_select_auth on public.events
  for select to authenticated
  using (
    (
      status in ('published','completed')
      and (
        visibility = 'public'
        or (visibility = 'members_only' and (select private.is_verified_member()))
      )
    )
    or created_by = (select auth.uid())
    or (select private.has_permission('events.manage'))
    or (select private.has_permission('events.checkin'))
  );

create policy events_insert_auth on public.events
  for insert to authenticated
  with check ((select private.has_permission('events.manage')));

create policy events_update_auth on public.events
  for update to authenticated
  using ((select private.has_permission('events.manage')))
  with check ((select private.has_permission('events.manage')));

create policy events_delete_auth on public.events
  for delete to authenticated
  using ((select private.has_permission('events.manage')));

-- event_registrations
create policy event_registrations_select_auth on public.event_registrations
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('events.manage'))
    or (select private.has_permission('events.checkin'))
  );

create policy event_registrations_insert_auth on public.event_registrations
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy event_registrations_update_auth on public.event_registrations
  for update to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('events.manage'))
    or (select private.has_permission('events.checkin'))
  )
  with check (
    (user_id = (select auth.uid()) and status in ('registered','cancelled'))
    or (select private.has_permission('events.manage'))
    or (select private.has_permission('events.checkin'))
  );

-- enquiries
create policy enquiries_insert_anon on public.enquiries
  for insert to anon
  with check (consent_given = true and user_id is null and status = 'open');

create policy enquiries_insert_auth on public.enquiries
  for insert to authenticated
  with check (consent_given = true and (user_id is null or user_id = (select auth.uid())) and status = 'open');

create policy enquiries_select_auth on public.enquiries
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (is_sensitive = false and (select private.has_permission('enquiries.manage')))
    or (
      is_sensitive = true
      and (
        (select private.has_permission('enquiries.manage_sensitive'))
        or (select private.has_permission('welfare.manage'))
      )
    )
  );

create policy enquiries_update_auth on public.enquiries
  for update to authenticated
  using (
    (is_sensitive = false and (select private.has_permission('enquiries.manage')))
    or (
      is_sensitive = true
      and (
        (select private.has_permission('enquiries.manage_sensitive'))
        or (select private.has_permission('welfare.manage'))
      )
    )
  )
  with check (
    (is_sensitive = false and (select private.has_permission('enquiries.manage')))
    or (
      is_sensitive = true
      and (
        (select private.has_permission('enquiries.manage_sensitive'))
        or (select private.has_permission('welfare.manage'))
      )
    )
  );

-- enquiry_messages
create policy enquiry_messages_select_auth on public.enquiry_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.enquiries e
      where e.id = enquiry_id
        and (
          e.user_id = (select auth.uid())
          or (e.is_sensitive = false and (select private.has_permission('enquiries.manage')))
          or (
            e.is_sensitive = true
            and (
              (select private.has_permission('enquiries.manage_sensitive'))
              or (select private.has_permission('welfare.manage'))
            )
          )
        )
    )
  );

create policy enquiry_messages_insert_auth on public.enquiry_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.enquiries e
      where e.id = enquiry_id
        and (
          (e.user_id = (select auth.uid()) and is_staff_reply = false)
          or (e.is_sensitive = false and (select private.has_permission('enquiries.manage')))
          or (
            e.is_sensitive = true
            and (
              (select private.has_permission('enquiries.manage_sensitive'))
              or (select private.has_permission('welfare.manage'))
            )
          )
        )
    )
  );

-- committees
create policy committees_select_auth on public.committees
  for select to authenticated
  using (
    (select private.is_verified_member())
    or head_user_id = (select auth.uid())
    or (select private.has_permission('committees.manage'))
  );

create policy committees_insert_auth on public.committees
  for insert to authenticated
  with check ((select private.has_permission('committees.manage')));

create policy committees_update_auth on public.committees
  for update to authenticated
  using ((select private.has_permission('committees.manage')))
  with check ((select private.has_permission('committees.manage')));

create policy committees_delete_auth on public.committees
  for delete to authenticated
  using ((select private.has_permission('committees.manage')));

-- committee_members
create policy committee_members_select_auth on public.committee_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('committees.manage'))
    or exists (
      select 1 from public.committees c
      where c.id = committee_id and c.head_user_id = (select auth.uid())
    )
  );

create policy committee_members_insert_auth on public.committee_members
  for insert to authenticated
  with check (
    (user_id = (select auth.uid()) and status = 'pending' and (select private.is_verified_member()))
    or (select private.has_permission('committees.manage'))
  );

create policy committee_members_update_auth on public.committee_members
  for update to authenticated
  using (
    (select private.has_permission('committees.manage'))
    or exists (
      select 1 from public.committees c
      where c.id = committee_id and c.head_user_id = (select auth.uid())
    )
  )
  with check (
    (select private.has_permission('committees.manage'))
    or exists (
      select 1 from public.committees c
      where c.id = committee_id and c.head_user_id = (select auth.uid())
    )
  );

create policy committee_members_delete_auth on public.committee_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('committees.manage'))
  );

-- projects
create policy projects_select_anon on public.projects
  for select to anon
  using (is_public_summary = true and status in ('active','completed'));

create policy projects_select_auth on public.projects
  for select to authenticated
  using (
    (is_public_summary = true and status in ('active','completed'))
    or (select private.is_verified_member())
    or owner_id = (select auth.uid())
    or (select private.has_permission('projects.manage'))
  );

create policy projects_insert_auth on public.projects
  for insert to authenticated
  with check ((select private.has_permission('projects.manage')));

create policy projects_update_auth on public.projects
  for update to authenticated
  using ((select private.has_permission('projects.manage')) or owner_id = (select auth.uid()))
  with check ((select private.has_permission('projects.manage')) or owner_id = (select auth.uid()));

create policy projects_delete_auth on public.projects
  for delete to authenticated
  using ((select private.has_permission('projects.manage')));

-- project_milestones
create policy project_milestones_select_anon on public.project_milestones
  for select to anon
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.is_public_summary = true and p.status in ('active','completed')
    )
  );

create policy project_milestones_select_auth on public.project_milestones
  for select to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (
          (p.is_public_summary = true and p.status in ('active','completed'))
          or (select private.is_verified_member())
          or p.owner_id = (select auth.uid())
        )
    )
    or (select private.has_permission('projects.manage'))
  );

create policy project_milestones_insert_auth on public.project_milestones
  for insert to authenticated
  with check ((select private.has_permission('projects.manage')));

create policy project_milestones_update_auth on public.project_milestones
  for update to authenticated
  using ((select private.has_permission('projects.manage')))
  with check ((select private.has_permission('projects.manage')));

create policy project_milestones_delete_auth on public.project_milestones
  for delete to authenticated
  using ((select private.has_permission('projects.manage')));

-- project_updates
create policy project_updates_select_anon on public.project_updates
  for select to anon
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.is_public_summary = true and p.status in ('active','completed')
    )
  );

create policy project_updates_select_auth on public.project_updates
  for select to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (
          (p.is_public_summary = true and p.status in ('active','completed'))
          or (select private.is_verified_member())
          or p.owner_id = (select auth.uid())
        )
    )
    or (select private.has_permission('projects.manage'))
  );

create policy project_updates_insert_auth on public.project_updates
  for insert to authenticated
  with check ((select private.has_permission('projects.manage')) and author_id = (select auth.uid()));

create policy project_updates_update_auth on public.project_updates
  for update to authenticated
  using ((select private.has_permission('projects.manage')))
  with check ((select private.has_permission('projects.manage')));

create policy project_updates_delete_auth on public.project_updates
  for delete to authenticated
  using ((select private.has_permission('projects.manage')));

-- documents
create policy documents_select_anon on public.documents
  for select to anon
  using (visibility = 'public' and approval_status = 'approved');

create policy documents_select_auth on public.documents
  for select to authenticated
  using (
    (
      approval_status = 'approved'
      and (
        visibility = 'public'
        or (visibility = 'members' and (select private.is_verified_member()))
        or (visibility = 'officers' and (select private.is_any_officer()))
      )
    )
    or author_id = (select auth.uid())
    or (select private.has_permission('documents.manage'))
    or (select private.has_permission('documents.approve'))
  );

create policy documents_insert_auth on public.documents
  for insert to authenticated
  with check (
    (select private.has_permission('documents.manage'))
    or (select private.has_permission('documents.approve'))
  );

create policy documents_update_auth on public.documents
  for update to authenticated
  using (
    (select private.has_permission('documents.approve'))
    or ((select private.has_permission('documents.manage')) and author_id = (select auth.uid()))
  )
  with check (
    (select private.has_permission('documents.approve'))
    or ((select private.has_permission('documents.manage')) and approval_status in ('draft','pending_review'))
  );

create policy documents_delete_auth on public.documents
  for delete to authenticated
  using (
    (select private.has_permission('documents.approve'))
    or ((select private.has_permission('documents.manage')) and author_id = (select auth.uid()) and approval_status = 'draft')
  );

-- document_versions
create policy document_versions_select_anon on public.document_versions
  for select to anon
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id and d.visibility = 'public' and d.approval_status = 'approved'
    )
  );

create policy document_versions_select_auth on public.document_versions
  for select to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id
        and (
          (
            d.approval_status = 'approved'
            and (
              d.visibility = 'public'
              or (d.visibility = 'members' and (select private.is_verified_member()))
              or (d.visibility = 'officers' and (select private.is_any_officer()))
            )
          )
          or d.author_id = (select auth.uid())
        )
    )
    or (select private.has_permission('documents.manage'))
    or (select private.has_permission('documents.approve'))
  );

create policy document_versions_insert_auth on public.document_versions
  for insert to authenticated
  with check ((select private.has_permission('documents.manage')) or (select private.has_permission('documents.approve')));

create policy document_versions_delete_auth on public.document_versions
  for delete to authenticated
  using ((select private.has_permission('documents.approve')));

-- welfare_cases (Super Admin does NOT have welfare.manage)
create policy welfare_cases_select_auth on public.welfare_cases
  for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.has_permission('welfare.manage'))
  );

create policy welfare_cases_insert_auth on public.welfare_cases
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

create policy welfare_cases_update_auth on public.welfare_cases
  for update to authenticated
  using ((select private.has_permission('welfare.manage')))
  with check ((select private.has_permission('welfare.manage')));

-- welfare_case_notes
create policy welfare_case_notes_select_auth on public.welfare_case_notes
  for select to authenticated
  using (
    (select private.has_permission('welfare.manage'))
    or (
      is_private_officer_note = false
      and exists (
        select 1 from public.welfare_cases wc
        where wc.id = case_id and wc.reporter_id = (select auth.uid())
      )
    )
  );

create policy welfare_case_notes_insert_auth on public.welfare_case_notes
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (
      (select private.has_permission('welfare.manage'))
      or (
        is_private_officer_note = false
        and exists (
          select 1 from public.welfare_cases wc
          where wc.id = case_id and wc.reporter_id = (select auth.uid())
        )
      )
    )
  );

-- dues_schedules
create policy dues_schedules_select_auth on public.dues_schedules
  for select to authenticated
  using (
    (is_active = true and (select private.is_verified_member()))
    or (select private.has_permission('finance.manage'))
    or (select private.has_permission('finance.view_reports'))
  );

create policy dues_schedules_insert_auth on public.dues_schedules
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')));

create policy dues_schedules_update_auth on public.dues_schedules
  for update to authenticated
  using ((select private.has_permission('finance.manage')))
  with check ((select private.has_permission('finance.manage')));

-- payment_obligations
create policy payment_obligations_select_auth on public.payment_obligations
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('finance.manage'))
  );

create policy payment_obligations_insert_auth on public.payment_obligations
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')));

create policy payment_obligations_update_auth on public.payment_obligations
  for update to authenticated
  using ((select private.has_permission('finance.manage')))
  with check ((select private.has_permission('finance.manage')));

-- transactions
create policy transactions_select_auth on public.transactions
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('finance.manage'))
  );

create policy transactions_insert_auth on public.transactions
  for insert to authenticated
  with check (
    (user_id = (select auth.uid()) and status = 'pending')
    or (select private.has_permission('finance.manage'))
  );

create policy transactions_update_auth on public.transactions
  for update to authenticated
  using ((select private.has_permission('finance.manage')))
  with check ((select private.has_permission('finance.manage')));

-- receipts
create policy receipts_select_auth on public.receipts
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('finance.manage'))
  );

create policy receipts_insert_auth on public.receipts
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')));

-- ledger_entries (append-only)
create policy ledger_entries_select_auth on public.ledger_entries
  for select to authenticated
  using ((select private.has_permission('finance.manage')) or (select private.has_permission('finance.view_reports')));

create policy ledger_entries_insert_auth on public.ledger_entries
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')) and recorded_by = (select auth.uid()));

-- financial_reports
create policy financial_reports_select_anon on public.financial_reports
  for select to anon
  using (status = 'published');

create policy financial_reports_select_auth on public.financial_reports
  for select to authenticated
  using (
    status = 'published'
    or (select private.has_permission('finance.manage'))
    or (select private.has_permission('finance.view_reports'))
  );

create policy financial_reports_insert_auth on public.financial_reports
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')));

create policy financial_reports_update_auth on public.financial_reports
  for update to authenticated
  using ((select private.has_permission('finance.manage')))
  with check ((select private.has_permission('finance.manage')));

-- fundraising_campaigns
create policy fundraising_campaigns_select_anon on public.fundraising_campaigns
  for select to anon
  using (status = 'active');

create policy fundraising_campaigns_select_auth on public.fundraising_campaigns
  for select to authenticated
  using (
    status in ('active','closed')
    or (select private.has_permission('finance.manage'))
  );

create policy fundraising_campaigns_insert_auth on public.fundraising_campaigns
  for insert to authenticated
  with check ((select private.has_permission('finance.manage')));

create policy fundraising_campaigns_update_auth on public.fundraising_campaigns
  for update to authenticated
  using ((select private.has_permission('finance.manage')))
  with check ((select private.has_permission('finance.manage')));

-- polls
create policy polls_select_auth on public.polls
  for select to authenticated
  using (
    (
      status in ('open','closed')
      and (eligible_scope = 'all_authenticated' or (select private.is_verified_member()))
    )
    or (select private.has_permission('polls.manage'))
  );

create policy polls_insert_auth on public.polls
  for insert to authenticated
  with check ((select private.has_permission('polls.manage')));

create policy polls_update_auth on public.polls
  for update to authenticated
  using ((select private.has_permission('polls.manage')))
  with check ((select private.has_permission('polls.manage')));

-- poll_options
create policy poll_options_select_auth on public.poll_options
  for select to authenticated
  using (
    exists (
      select 1 from public.polls p
      where p.id = poll_id
        and (
          (p.status in ('open','closed') and (p.eligible_scope = 'all_authenticated' or (select private.is_verified_member())))
          or (select private.has_permission('polls.manage'))
        )
    )
  );

create policy poll_options_insert_auth on public.poll_options
  for insert to authenticated
  with check ((select private.has_permission('polls.manage')));

create policy poll_options_update_auth on public.poll_options
  for update to authenticated
  using ((select private.has_permission('polls.manage')))
  with check ((select private.has_permission('polls.manage')));

create policy poll_options_delete_auth on public.poll_options
  for delete to authenticated
  using ((select private.has_permission('polls.manage')));

-- poll_votes
create policy poll_votes_select_auth on public.poll_votes
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('polls.manage'))
  );

create policy poll_votes_insert_auth on public.poll_votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.polls p
      where p.id = poll_id
        and p.status = 'open'
        and (p.opens_at is null or p.opens_at <= now())
        and (p.closes_at is null or p.closes_at > now())
        and (p.eligible_scope = 'all_authenticated' or (select private.is_verified_member()))
    )
  );

-- ============================================================================
-- 6. Storage Buckets & storage.objects Policies
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']),
  ('private-documents', 'private-documents', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies (single policy per role+command on storage.objects)
create policy tpya_storage_select_anon on storage.objects
  for select to anon
  using (bucket_id = 'public-media');

create policy tpya_storage_select_auth on storage.objects
  for select to authenticated
  using (
    bucket_id = 'public-media'
    or (
      bucket_id = 'private-documents'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('documents.manage'))
        or (select private.has_permission('documents.approve'))
        or (select private.has_permission('constitution.edit'))
        or (select private.has_permission('applications.review'))
      )
    )
  );

create policy tpya_storage_insert_auth on storage.objects
  for insert to authenticated
  with check (
    (
      bucket_id = 'public-media'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.is_any_officer())
      )
    )
    or (
      bucket_id = 'private-documents'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('documents.manage'))
        or (select private.has_permission('constitution.edit'))
      )
    )
  );

create policy tpya_storage_update_auth on storage.objects
  for update to authenticated
  using (
    (
      bucket_id = 'public-media'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.is_any_officer())
      )
    )
    or (
      bucket_id = 'private-documents'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('documents.manage'))
        or (select private.has_permission('constitution.edit'))
      )
    )
  )
  with check (
    (
      bucket_id = 'public-media'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.is_any_officer())
      )
    )
    or (
      bucket_id = 'private-documents'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('documents.manage'))
        or (select private.has_permission('constitution.edit'))
      )
    )
  );

create policy tpya_storage_delete_auth on storage.objects
  for delete to authenticated
  using (
    (
      bucket_id = 'public-media'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('cms.manage'))
        or (select private.has_permission('marketplace.moderate'))
        or (select private.has_permission('media.manage'))
      )
    )
    or (
      bucket_id = 'private-documents'
      and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or (select private.has_permission('documents.manage'))
        or (select private.has_permission('documents.approve'))
      )
    )
  );
