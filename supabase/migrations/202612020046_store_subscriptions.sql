-- 202612020046: in-app store subscriptions (App Store / Google Play via RevenueCat) -> learning Premium entitlements.
--
-- ADDITIVE, LEARNING OBJECTS ONLY, applied AFTER 202611210045. Two tables and one service_role-only RPC; nothing existing changes.
--   public.learn_store_subscriptions  one row per store subscription (store + original transaction id): plan, cycle, status, period end
--   public.learn_billing_events       every webhook event id seen, so a redelivered event is applied once
--   learn_apply_store_event(...)      the ONLY writer: records the event, upserts the subscription, and grants / extends / ends the
--                                     learn_entitlements row (source 'subscription') in one transaction. Older events never overwrite newer state.
-- Access stays decided by resolveAccess() over learn_entitlements; this migration only feeds it. Progress tables are untouched.
-- Manual rollback: supabase/rollbacks/202612020046_store_subscriptions.down.sql

create table public.learn_store_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  store text not null check (store in ('app_store', 'play_store', 'other')),
  original_transaction_id text not null,
  product_id text not null,
  plan text not null check (plan in ('basic', 'pro')),
  cycle text not null check (cycle in ('monthly', 'annual')),
  status text not null check (status in ('active', 'cancelled', 'grace', 'expired', 'refunded')),
  current_period_end timestamptz,
  entitlement_id uuid references public.learn_entitlements(id),
  last_event_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store, original_transaction_id)
);
create index learn_store_subscriptions_user_idx on public.learn_store_subscriptions(user_id);

create table public.learn_billing_events (
  event_id text primary key,
  event_type text not null,
  app_user_id text,
  outcome text not null,
  received_at timestamptz not null default now()
);

alter table public.learn_store_subscriptions enable row level security;
alter table public.learn_billing_events enable row level security;
revoke all on public.learn_store_subscriptions from public, anon, authenticated, service_role;
revoke all on public.learn_billing_events from public, anon, authenticated, service_role;
grant select on public.learn_store_subscriptions to service_role;

create function public.learn_apply_store_event(
  p_event_id text, p_event_type text, p_user uuid, p_store text, p_original_txn text, p_product_id text,
  p_plan text, p_cycle text, p_status text, p_period_end timestamptz, p_event_at timestamptz
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_sub public.learn_store_subscriptions;
  v_ent uuid;
begin
  insert into public.learn_billing_events(event_id, event_type, app_user_id, outcome)
  values (p_event_id, p_event_type, p_user::text, 'pending')
  on conflict (event_id) do nothing;
  if not found then return 'duplicate'; end if;

  select * into v_sub from public.learn_store_subscriptions where store = p_store and original_transaction_id = p_original_txn for update;
  if found and v_sub.last_event_at > p_event_at then
    update public.learn_billing_events set outcome = 'stale' where event_id = p_event_id;
    return 'stale';
  end if;
  if found and v_sub.user_id <> p_user then
    update public.learn_billing_events set outcome = 'user_mismatch' where event_id = p_event_id;
    return 'user_mismatch';
  end if;

  v_ent := v_sub.entitlement_id;
  if p_status in ('active', 'cancelled', 'grace') then
    if p_period_end is null then
      update public.learn_billing_events set outcome = 'no_period_end' where event_id = p_event_id;
      return 'no_period_end';
    end if;
    if v_ent is null then
      insert into public.learn_entitlements(user_id, scope, source, starts_at, expires_at, note)
      values (p_user, 'all', 'subscription', now(), greatest(p_period_end, now() + interval '1 minute'), left('store ' || p_store || ' ' || p_product_id, 200))
      returning id into v_ent;
    else
      update public.learn_entitlements set expires_at = greatest(p_period_end, starts_at + interval '1 minute'), revoked_at = null where id = v_ent;
    end if;
  elsif v_ent is not null then
    if p_status = 'refunded' then
      update public.learn_entitlements set revoked_at = coalesce(revoked_at, now()) where id = v_ent;
    else
      update public.learn_entitlements set expires_at = greatest(least(coalesce(p_period_end, now()), now()), starts_at + interval '1 minute') where id = v_ent;
    end if;
  end if;

  insert into public.learn_store_subscriptions(user_id, store, original_transaction_id, product_id, plan, cycle, status, current_period_end, entitlement_id, last_event_at)
  values (p_user, p_store, p_original_txn, p_product_id, p_plan, p_cycle, p_status, p_period_end, v_ent, p_event_at)
  on conflict (store, original_transaction_id) do update
    set product_id = excluded.product_id, plan = excluded.plan, cycle = excluded.cycle, status = excluded.status,
        current_period_end = excluded.current_period_end, entitlement_id = excluded.entitlement_id,
        last_event_at = excluded.last_event_at, updated_at = now();

  update public.learn_billing_events set outcome = 'applied:' || p_status where event_id = p_event_id;
  return 'applied';
end $$;

revoke all on function public.learn_apply_store_event(text, text, uuid, text, text, text, text, text, text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.learn_apply_store_event(text, text, uuid, text, text, text, text, text, text, timestamptz, timestamptz) to service_role;
