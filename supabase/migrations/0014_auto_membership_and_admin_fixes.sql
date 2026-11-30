-- 0014_auto_membership_and_admin_fixes.sql
-- 1. Automatic membership activation RPC (no manual approval required)
-- 2. Reissue QR digital membership card RPC for admins
-- 3. Admin push subscription aggregate diagnostics RPC
-- 4. Fix legacy notification link_url values in membership RPCs
-- 5. Fix RLS gaps for officer notifications & marketplace conversation moderation

-- ============================================================================
-- 1. Automatic membership activation RPC (self-service on registration)
-- ============================================================================

create or replace function public.complete_automatic_membership()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile public.member_profiles%rowtype;
  v_member_no text;
  v_token text;
  v_existing_token text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile
  from public.member_profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Member profile not found';
  end if;

  if v_profile.membership_status in ('suspended', 'inactive') then
    raise exception 'Your membership account is currently % and cannot be self-activated. Please contact the secretariat.', v_profile.membership_status;
  end if;

  v_member_no := v_profile.membership_number;
  if v_member_no is null or trim(v_member_no) = '' then
    v_member_no := 'TPYA-' || lpad(nextval('public.tpya_member_number_seq')::text, 6, '0');
  end if;

  select mc.verification_token into v_existing_token
  from public.membership_cards mc
  where mc.user_id = v_uid
    and mc.status = 'active'
  order by mc.issued_at desc
  limit 1;

  if v_profile.membership_status = 'verified' and v_existing_token is not null then
    return jsonb_build_object(
      'user_id', v_uid,
      'membership_number', v_member_no,
      'verification_token', v_existing_token,
      'already_verified', true
    );
  end if;

  update public.member_profiles
  set membership_status = 'verified',
      membership_number = v_member_no,
      updated_at = now()
  where id = v_uid;

  if v_existing_token is not null then
    v_token := v_existing_token;
  else
    v_token := encode(extensions.gen_random_bytes(24), 'hex');
    insert into public.membership_cards (user_id, membership_number, verification_token, status)
    values (v_uid, v_member_no, v_token, 'active');
  end if;

  update public.membership_applications
  set status = 'approved',
      reviewer_notes = coalesce(reviewer_notes, 'Automatically verified upon registration'),
      reviewed_at = coalesce(reviewed_at, now()),
      updated_at = now()
  where user_id = v_uid
    and status in ('draft', 'submitted', 'under_review', 'clarification_requested');

  insert into public.membership_status_history (user_id, from_status, to_status, reason, actor_id)
  values (
    v_uid,
    v_profile.membership_status,
    'verified',
    'Automatic membership activation upon registration',
    v_uid
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    v_uid,
    'Welcome to TPYA — Membership Active',
    'Your TPYA membership is now active! Your membership number is ' || v_member_no || '. Open your Digital Membership Card anytime from your portal.',
    'membership',
    '/member/membership'
  );

  return jsonb_build_object(
    'user_id', v_uid,
    'membership_number', v_member_no,
    'verification_token', v_token,
    'already_verified', false
  );
end;
$$;

revoke all on function public.complete_automatic_membership() from public, anon;
grant execute on function public.complete_automatic_membership() to authenticated;

-- ============================================================================
-- 2. Admin QR Digital Membership Card Reissue RPC
-- ============================================================================

create or replace function public.reissue_membership_card(
  p_user_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_profile public.member_profiles%rowtype;
  v_member_no text;
  v_token text;
  v_reason text := coalesce(nullif(trim(coalesce(p_reason, '')), ''), 'Reissued by TPYA officer');
begin
  if v_actor_id is null or not (select private.has_permission('members.manage_status')) then
    raise exception 'Forbidden: missing members.manage_status permission';
  end if;

  select * into v_profile
  from public.member_profiles
  where id = p_user_id
  for update;

  if not found then
    raise exception 'Member profile not found';
  end if;

  if v_profile.membership_status <> 'verified' then
    raise exception 'Only verified members can have an active digital membership card issued';
  end if;

  v_member_no := v_profile.membership_number;
  if v_member_no is null or trim(v_member_no) = '' then
    v_member_no := 'TPYA-' || lpad(nextval('public.tpya_member_number_seq')::text, 6, '0');
    update public.member_profiles
    set membership_number = v_member_no,
        updated_at = now()
    where id = p_user_id;
  end if;

  update public.membership_cards
  set status = 'revoked',
      revoked_at = now(),
      revoked_reason = v_reason
  where user_id = p_user_id
    and status = 'active';

  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  insert into public.membership_cards (user_id, membership_number, verification_token, status)
  values (p_user_id, v_member_no, v_token, 'active');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  values (
    v_actor_id,
    'membership.card_reissued',
    'member_profile',
    p_user_id::text,
    'Reissued QR digital membership card for ' || v_member_no || ': ' || v_reason,
    jsonb_build_object('user_id', p_user_id, 'membership_number', v_member_no, 'reason', v_reason)
  );

  insert into public.notifications (user_id, title, body, category, link_url)
  values (
    p_user_id,
    'Digital Membership Card Reissued',
    'A new QR verification token has been issued for your TPYA Digital Membership Card (' || v_member_no || '). Previous QR codes have been revoked.',
    'membership',
    '/member/membership'
  );

  return jsonb_build_object(
    'user_id', p_user_id,
    'membership_number', v_member_no,
    'verification_token', v_token
  );
end;
$$;

revoke all on function public.reissue_membership_card(uuid, text) from public, anon;
grant execute on function public.reissue_membership_card(uuid, text) to authenticated;

-- ============================================================================
-- 3. Admin Web Push Subscription Aggregate Diagnostics RPC
-- ============================================================================

create or replace function public.get_admin_push_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_stats jsonb;
begin
  if v_actor_id is null or not (
    (select private.has_permission('notifications.send'))
    or (select private.has_permission('settings.manage'))
    or (select private.has_permission('audit.view'))
  ) then
    raise exception 'Forbidden: missing notification or settings permission';
  end if;

  select jsonb_build_object(
    'total_subscriptions', count(*),
    'active_subscriptions', count(*) filter (where is_active = true),
    'active_member_devices', count(*) filter (where is_active = true and user_id is not null),
    'active_guest_devices', count(*) filter (where is_active = true and user_id is null),
    'inactive_subscriptions', count(*) filter (where is_active = false),
    'errored_subscriptions', count(*) filter (where last_error is not null and trim(last_error) <> ''),
    'unique_member_subscribers', count(distinct user_id) filter (where is_active = true and user_id is not null)
  )
  into v_stats
  from public.push_subscriptions;

  return coalesce(v_stats, '{}'::jsonb);
end;
$$;

revoke all on function public.get_admin_push_stats() from public, anon;
grant execute on function public.get_admin_push_stats() to authenticated;

-- ============================================================================
-- 4. Fix legacy notification link_url values in 0008 membership RPCs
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
    '/member/membership'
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
    '/member/membership'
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
    '/member/membership'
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
    '/member/dashboard'
  );
end;
$$;

-- Fix any existing legacy notification URLs
update public.notifications set link_url = '/member/membership' where link_url in ('/dashboard/card', '/apply');
update public.notifications set link_url = '/member/dashboard' where link_url = '/dashboard';

-- ============================================================================
-- 5. Fix RLS policies for officer notifications, directory, & marketplace moderation
-- ============================================================================

alter policy notifications_insert_auth on public.notifications
  with check (
    user_id = (select auth.uid())
    or (select private.has_permission('notifications.send'))
    or (select private.has_permission('applications.review'))
    or (select private.has_permission('announcements.publish'))
    or (select private.has_permission('marketplace.moderate'))
    or (select private.has_permission('opportunities.moderate'))
    or (select private.has_permission('events.manage'))
    or (select private.has_permission('enquiries.manage'))
    or (select private.has_permission('enquiries.manage_sensitive'))
    or (select private.has_permission('welfare.manage'))
    or (select private.has_permission('committees.manage'))
    or (select private.has_permission('finance.manage'))
    or (select private.has_permission('documents.approve'))
    or (select private.has_permission('polls.manage'))
  );

alter policy marketplace_conversations_update_auth on public.marketplace_conversations
  using (
    seller_id = (select auth.uid())
    or buyer_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  )
  with check (
    seller_id = (select auth.uid())
    or buyer_id = (select auth.uid())
    or (select private.has_permission('marketplace.moderate'))
  );

alter policy member_profiles_update_auth on public.member_profiles
  using (
    id = (select auth.uid())
    or (select private.has_permission('members.manage_status'))
    or (select private.has_permission('directory.manage'))
  )
  with check (
    id = (select auth.uid())
    or (select private.has_permission('members.manage_status'))
    or (select private.has_permission('directory.manage'))
  );
