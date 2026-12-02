-- Rollback of 202612020046. Refuses while subscription rows exist (entitlements granted from them would lose their source of truth).
do $$ begin
  if exists (select 1 from public.learn_store_subscriptions) then raise exception 'learn_store_subscriptions is not empty; refusing to drop'; end if;
end $$;
drop function if exists public.learn_apply_store_event(text, text, uuid, text, text, text, text, text, text, timestamptz, timestamptz);
drop table if exists public.learn_billing_events;
drop table if exists public.learn_store_subscriptions;
