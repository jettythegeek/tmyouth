-- 0013_pwa_push_and_marketplace_messages.sql
-- Free Web Push (VAPID) subscriptions, notification preference columns,
-- marketplace buyer-seller messaging conversations, and authorized push dispatch RPCs.

-- ============================================================================
-- 1. Notification preference additions for Web Push & Messages
-- ============================================================================

alter table public.notification_preferences
  add column if not exists push_enabled boolean not null default true,
  add column if not exists in_app_messages boolean not null default true;

-- ============================================================================
-- 2. Private internal secrets table (unexposed schema, defense-in-depth RLS)
-- ============================================================================

create table if not exists private.internal_secrets (
  key text primary key,
  secret_sha256 text not null,
  updated_at timestamptz not null default now()
);

alter table private.internal_secrets enable row level security;
revoke all on table private.internal_secrets from public, anon, authenticated;

create or replace function private.verify_push_dispatch_secret(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.internal_secrets s
    where s.key = 'push_dispatch_secret'
      and nullif(trim(coalesce(p_secret, '')), '') is not null
      and s.secret_sha256 = encode(
        extensions.digest(convert_to(p_secret, 'UTF8'), 'sha256'),
        'hex'
      )
  );
$$;

revoke all on function private.verify_push_dispatch_secret(text) from public, anon, authenticated;

-- ============================================================================
-- 3. Web Push Subscriptions table (supports both signed-in members & guests)
-- ============================================================================

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  topics text[] not null default array['announcements', 'opportunities', 'events', 'marketplace', 'messages', 'system']::text[],
  is_active boolean not null default true,
  last_error text,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user_id
  on public.push_subscriptions (user_id);

create index if not exists idx_push_subscriptions_active
  on public.push_subscriptions (is_active)
  where is_active = true;

do $$
begin
  create trigger trg_push_subscriptions_updated_at
    before update on public.push_subscriptions
    for each row execute function public.set_updated_at();
exception
  when duplicate_object then null;
end $$;

alter table public.push_subscriptions enable row level security;

revoke all on table public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;

do $$
begin
  create policy push_subscriptions_select_auth on public.push_subscriptions
    for select to authenticated
    using (user_id = (select auth.uid()));
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy push_subscriptions_insert_auth on public.push_subscriptions
    for insert to authenticated
    with check (user_id = (select auth.uid()));
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy push_subscriptions_update_auth on public.push_subscriptions
    for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy push_subscriptions_delete_auth on public.push_subscriptions
    for delete to authenticated
    using (user_id = (select auth.uid()));
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 4. Marketplace Buyer-to-Seller Messaging Tables
-- ============================================================================

create table if not exists public.marketplace_conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  listing_id uuid references public.business_listings(id) on delete set null,
  seller_id uuid not null references auth.users(id) on delete cascade,
  buyer_id uuid references auth.users(id) on delete set null,
  buyer_name text not null,
  buyer_contact text,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  seller_unread_count integer not null default 0 check (seller_unread_count >= 0),
  buyer_unread_count integer not null default 0 check (buyer_unread_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.marketplace_conversations(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  sender_role text not null check (sender_role in ('buyer', 'seller')),
  sender_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_marketplace_conversations_business_id
  on public.marketplace_conversations (business_id);
create index if not exists idx_marketplace_conversations_listing_id
  on public.marketplace_conversations (listing_id);
create index if not exists idx_marketplace_conversations_seller_last
  on public.marketplace_conversations (seller_id, last_message_at desc);
create index if not exists idx_marketplace_conversations_buyer_last
  on public.marketplace_conversations (buyer_id, last_message_at desc);
create index if not exists idx_marketplace_messages_conversation_created
  on public.marketplace_messages (conversation_id, created_at asc);
create index if not exists idx_marketplace_messages_sender_id
  on public.marketplace_messages (sender_id);

do $$
begin
  create trigger trg_marketplace_conversations_updated_at
    before update on public.marketplace_conversations
    for each row execute function public.set_updated_at();
exception
  when duplicate_object then null;
end $$;

alter table public.marketplace_conversations enable row level security;
alter table public.marketplace_messages enable row level security;

revoke all on table public.marketplace_conversations from anon, authenticated;
revoke all on table public.marketplace_messages from anon, authenticated;

grant select, insert, update on table public.marketplace_conversations to authenticated;
grant select, insert on table public.marketplace_messages to authenticated;

do $$
begin
  create policy marketplace_conversations_select_auth on public.marketplace_conversations
    for select to authenticated
    using (
      seller_id = (select auth.uid())
      or buyer_id = (select auth.uid())
      or (select private.has_permission('marketplace.moderate'))
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy marketplace_conversations_insert_auth on public.marketplace_conversations
    for insert to authenticated
    with check (
      buyer_id = (select auth.uid())
      and seller_id <> (select auth.uid())
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy marketplace_conversations_update_auth on public.marketplace_conversations
    for update to authenticated
    using (
      seller_id = (select auth.uid())
      or buyer_id = (select auth.uid())
    )
    with check (
      seller_id = (select auth.uid())
      or buyer_id = (select auth.uid())
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy marketplace_messages_select_auth on public.marketplace_messages
    for select to authenticated
    using (
      exists (
        select 1
        from public.marketplace_conversations mc
        where mc.id = conversation_id
          and (
            mc.seller_id = (select auth.uid())
            or mc.buyer_id = (select auth.uid())
            or (select private.has_permission('marketplace.moderate'))
          )
      )
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy marketplace_messages_insert_auth on public.marketplace_messages
    for insert to authenticated
    with check (
      sender_id = (select auth.uid())
      and exists (
        select 1
        from public.marketplace_conversations mc
        where mc.id = conversation_id
          and (
            (sender_role = 'seller' and mc.seller_id = (select auth.uid()))
            or (sender_role = 'buyer' and mc.buyer_id = (select auth.uid()))
          )
      )
    );
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 5. Safe Push Subscription & Marketplace Messaging RPCs
-- ============================================================================

create or replace function public.upsert_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null,
  p_topics text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_endpoint text := trim(coalesce(p_endpoint, ''));
  v_p256dh text := trim(coalesce(p_p256dh, ''));
  v_auth text := trim(coalesce(p_auth, ''));
  v_allowed text[] := array['announcements', 'opportunities', 'events', 'marketplace', 'messages', 'system'];
  v_topics text[];
  v_sub_id uuid;
begin
  if v_endpoint = '' or v_endpoint !~ '^https://' or length(v_endpoint) > 2048 then
    raise exception 'Invalid push subscription endpoint';
  end if;

  if v_p256dh = '' or v_auth = '' or length(v_p256dh) > 512 or length(v_auth) > 512 then
    raise exception 'Invalid push subscription keys';
  end if;

  if p_topics is not null and array_length(p_topics, 1) > 0 then
    select array_agg(distinct t) into v_topics
    from unnest(p_topics) as t
    where t = any(v_allowed);
  end if;

  if v_topics is null or array_length(v_topics, 1) is null then
    v_topics := v_allowed;
  end if;

  insert into public.push_subscriptions (
    user_id,
    endpoint,
    p256dh,
    auth,
    user_agent,
    topics,
    is_active,
    last_error,
    updated_at
  )
  values (
    v_uid,
    v_endpoint,
    v_p256dh,
    v_auth,
    left(nullif(trim(coalesce(p_user_agent, '')), ''), 300),
    v_topics,
    true,
    null,
    now()
  )
  on conflict (endpoint) do update
  set
    user_id = coalesce(excluded.user_id, public.push_subscriptions.user_id),
    p256dh = excluded.p256dh,
    auth = excluded.auth,
    user_agent = coalesce(excluded.user_agent, public.push_subscriptions.user_agent),
    topics = excluded.topics,
    is_active = true,
    last_error = null,
    updated_at = now()
  returning id into v_sub_id;

  return jsonb_build_object(
    'id', v_sub_id,
    'linked_to_user', v_uid is not null,
    'topics', v_topics
  );
end;
$$;

create or replace function public.remove_push_subscription(
  p_endpoint text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_endpoint text := trim(coalesce(p_endpoint, ''));
  v_updated integer := 0;
begin
  if v_endpoint = '' then
    return false;
  end if;

  update public.push_subscriptions
  set is_active = false, updated_at = now()
  where endpoint = v_endpoint
    and (
      user_id is null
      or (v_uid is not null and user_id = v_uid)
    );

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.create_marketplace_conversation(
  p_business_id uuid,
  p_listing_id uuid default null,
  p_buyer_name text default null,
  p_buyer_contact text default null,
  p_subject text default null,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_biz public.businesses%rowtype;
  v_listing_title text;
  v_buyer_name text;
  v_buyer_contact text;
  v_subject text;
  v_message text := trim(coalesce(p_message, ''));
  v_conv_id uuid;
  v_msg_id uuid;
begin
  if length(v_message) < 5 or length(v_message) > 2000 then
    raise exception 'Message must be between 5 and 2000 characters';
  end if;

  select * into v_biz
  from public.businesses
  where id = p_business_id
    and status = 'published';

  if not found then
    raise exception 'This business is not currently available for enquiries';
  end if;

  if v_uid is not null and v_uid = v_biz.owner_id then
    raise exception 'You cannot send a buyer enquiry to your own business';
  end if;

  if p_listing_id is not null then
    select title into v_listing_title
    from public.business_listings
    where id = p_listing_id
      and business_id = p_business_id
      and status = 'published';

    if v_listing_title is null then
      raise exception 'Selected product or service listing was not found';
    end if;
  end if;

  if v_uid is not null then
    select nullif(trim(mp.full_name), '') into v_buyer_name
    from public.member_profiles mp
    where mp.id = v_uid;

    if v_buyer_name is null then
      v_buyer_name := nullif(trim(coalesce(p_buyer_name, '')), '');
    end if;

    v_buyer_contact := nullif(trim(coalesce(p_buyer_contact, '')), '');
    if v_buyer_contact is null then
      select coalesce(nullif(trim(mpd.phone), ''), nullif(trim(mpd.email), ''))
      into v_buyer_contact
      from public.member_private_details mpd
      where mpd.user_id = v_uid;
    end if;
  else
    v_buyer_name := nullif(trim(coalesce(p_buyer_name, '')), '');
    v_buyer_contact := nullif(trim(coalesce(p_buyer_contact, '')), '');
    if v_buyer_name is null or length(v_buyer_name) < 2 then
      raise exception 'Your name is required';
    end if;
    if v_buyer_contact is null or length(v_buyer_contact) < 5 then
      raise exception 'Phone number, WhatsApp, or email is required so the seller can reach you';
    end if;
  end if;

  v_buyer_name := coalesce(v_buyer_name, 'TPYA Member');
  v_subject := nullif(trim(coalesce(p_subject, '')), '');
  if v_subject is null then
    v_subject := case
      when v_listing_title is not null then 'Enquiry about ' || v_listing_title
      else 'Buyer enquiry for ' || v_biz.name
    end;
  end if;
  v_subject := left(v_subject, 160);

  insert into public.marketplace_conversations (
    business_id,
    listing_id,
    seller_id,
    buyer_id,
    buyer_name,
    buyer_contact,
    subject,
    status,
    last_message_at,
    last_message_preview,
    seller_unread_count,
    buyer_unread_count
  )
  values (
    v_biz.id,
    p_listing_id,
    v_biz.owner_id,
    v_uid,
    left(v_buyer_name, 120),
    left(v_buyer_contact, 140),
    v_subject,
    'open',
    now(),
    left(v_message, 160),
    1,
    0
  )
  returning id into v_conv_id;

  insert into public.marketplace_messages (
    conversation_id,
    sender_id,
    sender_role,
    sender_name,
    body
  )
  values (
    v_conv_id,
    v_uid,
    'buyer',
    left(v_buyer_name, 120),
    v_message
  )
  returning id into v_msg_id;

  insert into public.notifications (
    user_id,
    title,
    body,
    category,
    link_url
  )
  values (
    v_biz.owner_id,
    'New Buyer Message: ' || v_biz.name,
    v_buyer_name || ' (' || v_subject || '): ' || left(v_message, 180),
    'marketplace',
    '/member/messages?thread=' || v_conv_id::text
  );

  return jsonb_build_object(
    'conversation_id', v_conv_id,
    'message_id', v_msg_id,
    'seller_id', v_biz.owner_id,
    'business_name', v_biz.name,
    'business_slug', v_biz.slug,
    'buyer_name', v_buyer_name,
    'subject', v_subject
  );
end;
$$;

create or replace function public.reply_marketplace_conversation(
  p_conversation_id uuid,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_body text := trim(coalesce(p_body, ''));
  v_conv public.marketplace_conversations%rowtype;
  v_biz_name text;
  v_sender_role text;
  v_sender_name text;
  v_recipient_id uuid;
  v_msg_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if length(v_body) < 1 or length(v_body) > 2000 then
    raise exception 'Message must be between 1 and 2000 characters';
  end if;

  select * into v_conv
  from public.marketplace_conversations
  where id = p_conversation_id
  for update;

  if not found then
    raise exception 'Conversation not found';
  end if;

  if v_conv.status <> 'open' then
    raise exception 'This conversation is closed';
  end if;

  select name into v_biz_name
  from public.businesses
  where id = v_conv.business_id;

  if v_uid = v_conv.seller_id then
    v_sender_role := 'seller';
    v_recipient_id := v_conv.buyer_id;
    select coalesce(nullif(trim(v_biz_name), ''), nullif(trim(mp.full_name), ''), 'Seller')
    into v_sender_name
    from public.member_profiles mp
    where mp.id = v_uid;
  elsif v_uid = v_conv.buyer_id then
    v_sender_role := 'buyer';
    v_recipient_id := v_conv.seller_id;
    select coalesce(nullif(trim(mp.full_name), ''), nullif(trim(v_conv.buyer_name), ''), 'Buyer')
    into v_sender_name
    from public.member_profiles mp
    where mp.id = v_uid;
  else
    raise exception 'Forbidden: you are not a participant in this conversation';
  end if;

  v_sender_name := coalesce(v_sender_name, 'TPYA Member');

  insert into public.marketplace_messages (
    conversation_id,
    sender_id,
    sender_role,
    sender_name,
    body
  )
  values (
    p_conversation_id,
    v_uid,
    v_sender_role,
    left(v_sender_name, 120),
    v_body
  )
  returning id into v_msg_id;

  update public.marketplace_conversations
  set
    last_message_at = now(),
    last_message_preview = left(v_body, 160),
    seller_unread_count = case when v_sender_role = 'buyer' then seller_unread_count + 1 else 0 end,
    buyer_unread_count = case when v_sender_role = 'seller' then buyer_unread_count + 1 else 0 end,
    updated_at = now()
  where id = p_conversation_id;

  if v_recipient_id is not null then
    insert into public.notifications (
      user_id,
      title,
      body,
      category,
      link_url
    )
    values (
      v_recipient_id,
      'New Message from ' || v_sender_name,
      left(v_body, 200),
      'marketplace',
      '/member/messages?thread=' || p_conversation_id::text
    );
  end if;

  return jsonb_build_object(
    'message_id', v_msg_id,
    'recipient_user_id', v_recipient_id,
    'sender_name', v_sender_name,
    'sender_role', v_sender_role,
    'subject', v_conv.subject,
    'business_name', coalesce(v_biz_name, 'TPYA Marketplace')
  );
end;
$$;

create or replace function public.get_push_targets_for_users(
  p_user_ids uuid[],
  p_category text default 'system',
  p_server_secret text default null
)
returns table (
  id uuid,
  user_id uuid,
  endpoint text,
  p256dh text,
  auth text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_authorized boolean := false;
begin
  if p_user_ids is null or array_length(p_user_ids, 1) is null then
    return;
  end if;

  if (select private.verify_push_dispatch_secret(p_server_secret)) then
    v_authorized := true;
  elsif v_actor is not null then
    if array_length(p_user_ids, 1) = 1 and p_user_ids[1] = v_actor then
      v_authorized := true;
    elsif (select private.has_permission('notifications.send'))
       or (select private.has_permission('announcements.publish'))
       or (select private.has_permission('opportunities.moderate'))
       or (select private.has_permission('events.manage'))
       or (select private.has_permission('applications.review'))
       or (select private.has_permission('members.manage_status'))
       or (select private.has_permission('enquiries.manage'))
       or (select private.has_permission('enquiries.manage_sensitive'))
       or (select private.has_permission('marketplace.moderate'))
       or (select private.has_permission('welfare.manage'))
       or (select private.has_permission('committees.manage'))
    then
      v_authorized := true;
    elsif array_length(p_user_ids, 1) = 1 and exists (
      select 1
      from public.marketplace_conversations mc
      where (
        (mc.buyer_id = v_actor and mc.seller_id = p_user_ids[1])
        or (mc.seller_id = v_actor and mc.buyer_id = p_user_ids[1])
      )
      and mc.last_message_at >= now() - interval '10 minutes'
    ) then
      v_authorized := true;
    end if;
  end if;

  if not v_authorized then
    raise exception 'Forbidden: not authorized to resolve push targets';
  end if;

  return query
  select ps.id, ps.user_id, ps.endpoint, ps.p256dh, ps.auth
  from public.push_subscriptions ps
  left join public.notification_preferences np on np.user_id = ps.user_id
  where ps.is_active = true
    and ps.user_id = any(p_user_ids)
    and coalesce(np.push_enabled, true) = true
    and (
      p_category = 'system'
      or p_category = 'membership'
      or (p_category = 'announcements' and coalesce(np.in_app_announcements, true) and 'announcements' = any(ps.topics))
      or (p_category = 'opportunities' and coalesce(np.in_app_opportunities, true) and 'opportunities' = any(ps.topics))
      or (p_category = 'events' and coalesce(np.in_app_events, true) and 'events' = any(ps.topics))
      or (p_category = 'marketplace' and coalesce(np.in_app_marketplace, true) and 'marketplace' = any(ps.topics))
      or (p_category = 'messages' and coalesce(np.in_app_messages, true) and 'messages' = any(ps.topics))
    );
end;
$$;

create or replace function public.get_push_targets_for_broadcast(
  p_category text default 'announcements',
  p_audience text default 'public',
  p_target_role_id uuid default null,
  p_server_secret text default null
)
returns table (
  id uuid,
  user_id uuid,
  endpoint text,
  p256dh text,
  auth text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_authorized boolean := false;
begin
  if (select private.verify_push_dispatch_secret(p_server_secret)) then
    v_authorized := true;
  elsif v_actor is not null and (
    (select private.has_permission('notifications.send'))
    or (select private.has_permission('announcements.publish'))
    or (select private.has_permission('opportunities.moderate'))
    or (select private.has_permission('events.manage'))
  ) then
    v_authorized := true;
  end if;

  if not v_authorized then
    raise exception 'Forbidden: missing broadcast push permission';
  end if;

  return query
  select ps.id, ps.user_id, ps.endpoint, ps.p256dh, ps.auth
  from public.push_subscriptions ps
  left join public.notification_preferences np on np.user_id = ps.user_id
  left join public.member_profiles mp on mp.id = ps.user_id
  where ps.is_active = true
    and coalesce(np.push_enabled, true) = true
    and (
      p_category = 'system'
      or p_category = 'membership'
      or (p_category = 'announcements' and coalesce(np.in_app_announcements, true) and 'announcements' = any(ps.topics))
      or (p_category = 'opportunities' and coalesce(np.in_app_opportunities, true) and 'opportunities' = any(ps.topics))
      or (p_category = 'events' and coalesce(np.in_app_events, true) and 'events' = any(ps.topics))
      or (p_category = 'marketplace' and coalesce(np.in_app_marketplace, true) and 'marketplace' = any(ps.topics))
      or (p_category = 'messages' and coalesce(np.in_app_messages, true) and 'messages' = any(ps.topics))
    )
    and (
      p_audience = 'public'
      or (p_audience in ('members', 'verified_members', 'members_only') and mp.membership_status = 'verified')
      or (
        p_audience = 'officers'
        and exists (
          select 1
          from public.role_assignments ra
          join public.roles r on r.id = ra.role_id
          where ra.user_id = ps.user_id
            and ra.revoked_at is null
            and ra.starts_at <= now()
            and (ra.ends_at is null or ra.ends_at > now())
            and r.slug <> 'member'
        )
      )
      or (
        p_audience = 'role'
        and p_target_role_id is not null
        and exists (
          select 1
          from public.role_assignments ra
          where ra.user_id = ps.user_id
            and ra.role_id = p_target_role_id
            and ra.revoked_at is null
            and ra.starts_at <= now()
            and (ra.ends_at is null or ra.ends_at > now())
        )
      )
    );
end;
$$;

create or replace function public.deactivate_push_subscriptions(
  p_subscription_ids uuid[],
  p_reason text default 'gone',
  p_server_secret text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer := 0;
begin
  if p_subscription_ids is null or array_length(p_subscription_ids, 1) is null then
    return 0;
  end if;

  if not (
    (select private.verify_push_dispatch_secret(p_server_secret))
    or (select private.is_any_officer())
  ) then
    raise exception 'Forbidden';
  end if;

  update public.push_subscriptions
  set
    is_active = false,
    last_error = left(coalesce(p_reason, 'gone'), 200),
    updated_at = now()
  where id = any(p_subscription_ids);

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

revoke all on function public.upsert_push_subscription(text, text, text, text, text[]) from public;
revoke all on function public.remove_push_subscription(text) from public;
revoke all on function public.create_marketplace_conversation(uuid, uuid, text, text, text, text) from public;
revoke all on function public.reply_marketplace_conversation(uuid, text) from public, anon;
revoke all on function public.get_push_targets_for_users(uuid[], text, text) from public;
revoke all on function public.get_push_targets_for_broadcast(text, text, uuid, text) from public, anon;
revoke all on function public.deactivate_push_subscriptions(uuid[], text, text) from public;

grant execute on function public.upsert_push_subscription(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.remove_push_subscription(text) to anon, authenticated;
grant execute on function public.create_marketplace_conversation(uuid, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.reply_marketplace_conversation(uuid, text) to authenticated;
grant execute on function public.get_push_targets_for_users(uuid[], text, text) to anon, authenticated;
grant execute on function public.get_push_targets_for_broadcast(text, text, uuid, text) to authenticated;
grant execute on function public.deactivate_push_subscriptions(uuid[], text, text) to anon, authenticated;
