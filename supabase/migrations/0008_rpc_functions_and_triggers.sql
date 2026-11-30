-- 0008_rpc_functions_and_triggers.sql
-- Auth user provisioning trigger, privileged RPCs, public verification/RSVP RPCs, immutability guards, and updated_at triggers

-- ============================================================================
-- 1. Generic updated_at trigger
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Attach set_updated_at to mutable tables with updated_at
create trigger trg_officer_terms_updated_at before update on public.officer_terms for each row execute function public.set_updated_at();
create trigger trg_site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
create trigger trg_notification_preferences_updated_at before update on public.notification_preferences for each row execute function public.set_updated_at();
create trigger trg_member_profiles_updated_at before update on public.member_profiles for each row execute function public.set_updated_at();
create trigger trg_member_private_details_updated_at before update on public.member_private_details for each row execute function public.set_updated_at();
create trigger trg_membership_applications_updated_at before update on public.membership_applications for each row execute function public.set_updated_at();
create trigger trg_pages_updated_at before update on public.pages for each row execute function public.set_updated_at();
create trigger trg_announcements_updated_at before update on public.announcements for each row execute function public.set_updated_at();
create trigger trg_constitution_versions_updated_at before update on public.constitution_versions for each row execute function public.set_updated_at();
create trigger trg_opportunities_updated_at before update on public.opportunities for each row execute function public.set_updated_at();
create trigger trg_businesses_updated_at before update on public.businesses for each row execute function public.set_updated_at();
create trigger trg_business_listings_updated_at before update on public.business_listings for each row execute function public.set_updated_at();
create trigger trg_listing_reports_updated_at before update on public.listing_reports for each row execute function public.set_updated_at();
create trigger trg_events_updated_at before update on public.events for each row execute function public.set_updated_at();
create trigger trg_enquiries_updated_at before update on public.enquiries for each row execute function public.set_updated_at();
create trigger trg_committees_updated_at before update on public.committees for each row execute function public.set_updated_at();
create trigger trg_projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger trg_documents_updated_at before update on public.documents for each row execute function public.set_updated_at();
create trigger trg_welfare_cases_updated_at before update on public.welfare_cases for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. New auth user provisioning trigger
-- ============================================================================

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
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), '');
  v_avatar_url := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');

  insert into public.member_profiles (id, full_name, avatar_url)
  values (new.id, v_full_name, v_avatar_url)
  on conflict (id) do nothing;

  insert into public.member_private_details (user_id, email)
  values (new.id, new.email)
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

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. Immutability & privilege-escalation guards
-- ============================================================================

create or replace function public.block_immutable_record_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Records in %.% are append-only and cannot be modified or deleted.', tg_table_schema, tg_table_name;
end;
$$;

create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.block_immutable_record_mutation();

create trigger trg_ledger_entries_immutable
  before update or delete on public.ledger_entries
  for each row execute function public.block_immutable_record_mutation();

create or replace function public.guard_constitution_version_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_immutable = true then
    if tg_op = 'DELETE' then
      raise exception 'Published constitution versions are immutable and cannot be deleted.';
    end if;

    if tg_op = 'UPDATE' then
      -- Only allow archiving a published immutable constitution version
      if new.status is distinct from 'archived'
         or new.version_label is distinct from old.version_label
         or new.title is distinct from old.title
         or new.preamble is distinct from old.preamble
         or new.effective_date is distinct from old.effective_date
         or new.pdf_path is distinct from old.pdf_path
         or new.is_immutable is distinct from old.is_immutable
         or new.is_demo is distinct from old.is_demo
         or new.author_id is distinct from old.author_id
         or new.approved_by is distinct from old.approved_by
         or new.published_at is distinct from old.published_at
      then
        raise exception 'Published constitution versions are immutable; only archiving is permitted.';
      end if;
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger trg_constitution_versions_immutable
  before update or delete on public.constitution_versions
  for each row execute function public.guard_constitution_version_immutability();

create or replace function public.guard_constitution_child_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_version_id uuid;
  v_immutable boolean;
begin
  v_version_id := coalesce(new.version_id, old.version_id);

  select is_immutable into v_immutable
  from public.constitution_versions
  where id = v_version_id;

  if coalesce(v_immutable, false) = true then
    raise exception 'Cannot modify articles or amendments of an immutable constitution version.';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger trg_constitution_articles_immutable
  before insert or update or delete on public.constitution_articles
  for each row execute function public.guard_constitution_child_immutability();

create trigger trg_constitution_amendments_immutable
  before insert or update or delete on public.constitution_amendments
  for each row execute function public.guard_constitution_child_immutability();

create or replace function public.guard_member_profile_privileged_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Allow privileged database roles / SECURITY DEFINER RPCs
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  -- Allow officers with explicit status management permission
  if (select private.has_permission('members.manage_status'))
     or (select private.has_permission('applications.review')) then
    return new;
  end if;

  if new.membership_number is distinct from old.membership_number then
    raise exception 'membership_number cannot be modified directly.';
  end if;

  if new.is_demo is distinct from old.is_demo then
    raise exception 'is_demo cannot be modified directly.';
  end if;

  if new.membership_status is distinct from old.membership_status then
    -- Members may only advance their own status from visitor -> applicant or applicant/clarification_requested -> pending_review
    if not (
      (old.membership_status = 'visitor' and new.membership_status in ('applicant', 'pending_review'))
      or (old.membership_status in ('applicant', 'clarification_requested') and new.membership_status = 'pending_review')
    ) then
      raise exception 'Unauthorized membership_status transition.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_member_profiles_guard
  before update on public.member_profiles
  for each row execute function public.guard_member_profile_privileged_fields();

-- ============================================================================
-- 4. Membership workflow RPCs
-- ============================================================================

create or replace function public.approve_membership_application(
  p_application_id uuid,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_app public.membership_applications%rowtype;
  v_profile public.member_profiles%rowtype;
  v_member_no text;
  v_token text;
begin
  if v_actor_id is null or not (select private.has_permission('applications.review')) then
    raise exception 'Forbidden: missing applications.review permission';
  end if;

  select * into v_app
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found';
  end if;

  if v_app.status = 'approved' then
    raise exception 'Membership application is already approved';
  end if;

  select * into v_profile
  from public.member_profiles
  where id = v_app.user_id
  for update;

  if not found then
    raise exception 'Member profile not found';
  end if;

  v_member_no := v_profile.membership_number;
  if v_member_no is null or trim(v_member_no) = '' then
    v_member_no := 'TPYA-' || lpad(nextval('public.tpya_member_number_seq')::text, 6, '0');
  end if;

  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  update public.membership_applications
  set status = 'approved',
      reviewer_id = v_actor_id,
      reviewer_notes = p_notes,
      reviewed_at = now(),
      updated_at = now()
  where id = p_application_id;

  update public.member_profiles
  set membership_status = 'verified',
      membership_number = v_member_no,
      updated_at = now()
  where id = v_app.user_id;

  update public.membership_cards
  set status = 'revoked',
      revoked_at = now(),
      revoked_reason = 'Superseded by new approval'
  where user_id = v_app.user_id and status = 'active';

  insert into public.membership_cards (user_id, membership_number, verification_token, status)
  values (v_app.user_id, v_member_no, v_token, 'active');

  insert into public.membership_status_history (user_id, from_status, to_status, reason, actor_id)
  values (v_app.user_id, v_profile.membership_status, 'verified', coalesce(nullif(trim(p_notes), ''), 'Application approved'), v_actor_id);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'membership.application_approved',
    'membership_application',
    p_application_id::text,
    'Approved membership application and issued membership card ' || v_member_no,
    jsonb_build_object('applicant_id', v_app.user_id, 'membership_number', v_member_no)
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    v_app.user_id,
    'Membership Approved',
    'Your TPYA membership application has been approved. Your membership number is ' || v_member_no || '.',
    'membership',
    '/dashboard/card'
  );

  return jsonb_build_object(
    'user_id', v_app.user_id,
    'membership_number', v_member_no,
    'verification_token', v_token
  );
end;
$$;

create or replace function public.request_application_clarification(
  p_application_id uuid,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_app public.membership_applications%rowtype;
  v_prev_status text;
begin
  if v_actor_id is null or not (select private.has_permission('applications.review')) then
    raise exception 'Forbidden: missing applications.review permission';
  end if;

  if trim(coalesce(p_note, '')) = '' then
    raise exception 'Clarification note is required';
  end if;

  select * into v_app
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found';
  end if;

  select membership_status into v_prev_status
  from public.member_profiles
  where id = v_app.user_id
  for update;

  update public.membership_applications
  set status = 'clarification_requested',
      clarification_request_note = p_note,
      reviewer_id = v_actor_id,
      reviewed_at = now(),
      updated_at = now()
  where id = p_application_id;

  update public.member_profiles
  set membership_status = 'clarification_requested',
      updated_at = now()
  where id = v_app.user_id;

  insert into public.membership_status_history (user_id, from_status, to_status, reason, actor_id)
  values (v_app.user_id, v_prev_status, 'clarification_requested', p_note, v_actor_id);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'membership.clarification_requested',
    'membership_application',
    p_application_id::text,
    'Requested clarification on membership application',
    jsonb_build_object('applicant_id', v_app.user_id)
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    v_app.user_id,
    'Clarification Requested on Your Application',
    p_note,
    'membership',
    '/apply'
  );
end;
$$;

create or replace function public.reject_membership_application(
  p_application_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_app public.membership_applications%rowtype;
  v_prev_status text;
begin
  if v_actor_id is null or not (select private.has_permission('applications.review')) then
    raise exception 'Forbidden: missing applications.review permission';
  end if;

  if trim(coalesce(p_reason, '')) = '' then
    raise exception 'Rejection reason is required';
  end if;

  select * into v_app
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found';
  end if;

  select membership_status into v_prev_status
  from public.member_profiles
  where id = v_app.user_id
  for update;

  update public.membership_applications
  set status = 'rejected',
      rejection_reason = p_reason,
      reviewer_id = v_actor_id,
      reviewed_at = now(),
      updated_at = now()
  where id = p_application_id;

  update public.member_profiles
  set membership_status = 'rejected',
      updated_at = now()
  where id = v_app.user_id;

  insert into public.membership_status_history (user_id, from_status, to_status, reason, actor_id)
  values (v_app.user_id, v_prev_status, 'rejected', p_reason, v_actor_id);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'membership.application_rejected',
    'membership_application',
    p_application_id::text,
    'Rejected membership application',
    jsonb_build_object('applicant_id', v_app.user_id)
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    v_app.user_id,
    'Membership Application Update',
    'Your application was not approved at this time: ' || p_reason,
    'membership',
    '/apply'
  );
end;
$$;

create or replace function public.update_member_status(
  p_user_id uuid,
  p_new_status text,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_profile public.member_profiles%rowtype;
  v_member_no text;
  v_has_active_card boolean;
begin
  if v_actor_id is null or not (select private.has_permission('members.manage_status')) then
    raise exception 'Forbidden: missing members.manage_status permission';
  end if;

  if p_new_status not in ('visitor','applicant','pending_review','clarification_requested','verified','rejected','suspended','inactive') then
    raise exception 'Invalid membership status: %', p_new_status;
  end if;

  select * into v_profile
  from public.member_profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'Member profile not found';
  end if;

  v_member_no := v_profile.membership_number;
  if p_new_status = 'verified' and (v_member_no is null or trim(v_member_no) = '') then
    v_member_no := 'TPYA-' || lpad(nextval('public.tpya_member_number_seq')::text, 6, '0');
  end if;

  update public.member_profiles
  set membership_status = p_new_status,
      membership_number = v_member_no,
      updated_at = now()
  where id = p_user_id;

  if p_new_status in ('suspended','inactive','rejected') then
    update public.membership_cards
    set status = 'revoked',
        revoked_at = now(),
        revoked_reason = coalesce(nullif(trim(p_reason), ''), 'Membership status changed to ' || p_new_status)
    where user_id = p_user_id and status = 'active';
  elsif p_new_status = 'verified' then
    select exists (
      select 1 from public.membership_cards
      where user_id = p_user_id and status = 'active'
    ) into v_has_active_card;

    if not v_has_active_card then
      insert into public.membership_cards (user_id, membership_number, verification_token, status)
      values (p_user_id, v_member_no, encode(extensions.gen_random_bytes(24), 'hex'), 'active');
    end if;
  end if;

  insert into public.membership_status_history (user_id, from_status, to_status, reason, actor_id)
  values (p_user_id, v_profile.membership_status, p_new_status, p_reason, v_actor_id);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'membership.status_updated',
    'member_profile',
    p_user_id::text,
    'Updated member status from ' || v_profile.membership_status || ' to ' || p_new_status,
    jsonb_build_object('from_status', v_profile.membership_status, 'to_status', p_new_status, 'reason', p_reason)
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    p_user_id,
    'Membership Status Updated',
    'Your membership status is now ' || p_new_status || coalesce(': ' || nullif(trim(p_reason), ''), '.'),
    'membership',
    '/dashboard'
  );
end;
$$;

-- ============================================================================
-- 5. Public / Member Verification, RSVP, and Constitution Publish RPCs
-- ============================================================================

create or replace function public.verify_membership_card(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'is_valid', true,
        'status_label', 'Active Verified Member',
        'membership_number', mc.membership_number,
        'full_name', mp.full_name,
        'avatar_url', mp.avatar_url,
        'issued_at', mc.issued_at
      )
      from public.membership_cards mc
      join public.member_profiles mp on mp.id = mc.user_id
      where mc.verification_token = trim(coalesce(p_token, ''))
        and mc.status = 'active'
        and mp.membership_status = 'verified'
      limit 1
    ),
    jsonb_build_object(
      'is_valid', false,
      'status_label', 'Not Active / Invalid'
    )
  );
$$;

create or replace function public.rsvp_to_event(
  p_event_id uuid,
  p_guest_name text default null,
  p_guest_email text default null,
  p_guest_phone text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_event public.events%rowtype;
  v_registered_count integer;
  v_reg_id uuid;
  v_clean_email text;
begin
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found';
  end if;

  if v_event.status <> 'published' then
    raise exception 'RSVPs are only accepted for published events';
  end if;

  if v_event.rsvp_deadline is not null and v_event.rsvp_deadline < now() then
    raise exception 'The RSVP deadline for this event has passed';
  end if;

  if v_event.visibility = 'members_only' then
    if v_user_id is null or not (select private.is_verified_member()) then
      raise exception 'This event is restricted to verified TPYA members';
    end if;
  end if;

  if v_user_id is null then
    v_clean_email := lower(trim(coalesce(p_guest_email, '')));
    if trim(coalesce(p_guest_name, '')) = '' or v_clean_email = '' then
      raise exception 'Guest name and email are required to RSVP';
    end if;

    if exists (
      select 1 from public.event_registrations er
      where er.event_id = p_event_id
        and er.status = 'registered'
        and lower(er.guest_email) = v_clean_email
    ) then
      raise exception 'This email is already registered for this event';
    end if;
  else
    if exists (
      select 1 from public.event_registrations er
      where er.event_id = p_event_id
        and er.status = 'registered'
        and er.user_id = v_user_id
    ) then
      raise exception 'You are already registered for this event';
    end if;
  end if;

  if v_event.capacity is not null then
    select count(*) into v_registered_count
    from public.event_registrations
    where event_id = p_event_id and status = 'registered';

    if v_registered_count >= v_event.capacity then
      raise exception 'This event has reached full capacity';
    end if;
  end if;

  insert into public.event_registrations (
    event_id,
    user_id,
    guest_name,
    guest_email,
    guest_phone,
    status
  )
  values (
    p_event_id,
    v_user_id,
    case when v_user_id is null then trim(p_guest_name) else null end,
    case when v_user_id is null then v_clean_email else null end,
    case when v_user_id is null then nullif(trim(coalesce(p_guest_phone, '')), '') else null end,
    'registered'
  )
  returning id into v_reg_id;

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'event_id', p_event_id,
    'status', 'registered'
  );
end;
$$;

create or replace function public.publish_constitution_version(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_target public.constitution_versions%rowtype;
begin
  if v_actor_id is null or not (select private.has_permission('constitution.approve')) then
    raise exception 'Forbidden: missing constitution.approve permission';
  end if;

  select * into v_target
  from public.constitution_versions
  where id = p_version_id
  for update;

  if not found then
    raise exception 'Constitution version not found';
  end if;

  update public.constitution_versions
  set status = 'archived',
      updated_at = now()
  where status = 'published' and id <> p_version_id;

  update public.constitution_versions
  set status = 'published',
      is_immutable = true,
      approved_by = v_actor_id,
      published_at = coalesce(published_at, now()),
      updated_at = now()
  where id = p_version_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'constitution.version_published',
    'constitution_version',
    p_version_id::text,
    'Published constitution version ' || v_target.version_label,
    jsonb_build_object('version_label', v_target.version_label)
  );
end;
$$;

-- Restrict and grant RPC execution appropriately
revoke all on function public.approve_membership_application(uuid, text) from public, anon;
revoke all on function public.request_application_clarification(uuid, text) from public, anon;
revoke all on function public.reject_membership_application(uuid, text) from public, anon;
revoke all on function public.update_member_status(uuid, text, text) from public, anon;
revoke all on function public.publish_constitution_version(uuid) from public, anon;

grant execute on function public.approve_membership_application(uuid, text) to authenticated;
grant execute on function public.request_application_clarification(uuid, text) to authenticated;
grant execute on function public.reject_membership_application(uuid, text) to authenticated;
grant execute on function public.update_member_status(uuid, text, text) to authenticated;
grant execute on function public.publish_constitution_version(uuid) to authenticated;

grant execute on function public.verify_membership_card(text) to anon, authenticated;
grant execute on function public.rsvp_to_event(uuid, text, text, text) to anon, authenticated;
