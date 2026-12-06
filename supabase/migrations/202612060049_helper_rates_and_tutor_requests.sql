-- 202612060049: Helper per-service pricing (50-min lesson / per-service rate), public helper directory, duration plan, and preferred helper selection.

alter table public.svc_helpers
  add column if not exists service_rates jsonb not null default '{}'::jsonb;

alter table public.svc_requests
  add column if not exists preferred_helper_id uuid references public.svc_helpers(id),
  add column if not exists duration_plan text,
  add column if not exists quoted_price_krw integer;

-- Validate and sanitize service_rates jsonb: object of { "<slug>": positive integer KRW }
create or replace function public.svc__clean_service_rates(p_rates jsonb) returns jsonb
  language plpgsql immutable set search_path = '' as $$
declare
  v_out jsonb := '{}'::jsonb;
  k text;
  v text;
  n integer;
begin
  if p_rates is null or jsonb_typeof(p_rates) <> 'object' then
    return '{}'::jsonb;
  end if;
  for k, v in select key, value #>> '{}' from jsonb_each(p_rates) loop
    if k ~ '^[a-z0-9-]{1,64}$' and v ~ '^[0-9]{1,9}$' then
      n := v::integer;
      if n > 0 and n <= 10000000 then
        v_out := v_out || jsonb_build_object(k, n);
      end if;
    end if;
  end loop;
  return v_out;
end
$$;

-- Include serviceRates in helper JSON
create or replace function public.svc__helper_json(h public.svc_helpers) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', h.id, 'displayName', h.display_name, 'status', h.status, 'isAvailable', h.is_available,
    'capabilities', to_jsonb(h.capabilities), 'primaryLocale', h.primary_locale, 'spokenLocales', to_jsonb(h.spoken_locales),
    'credentialExpiresAt', h.credential_expires_at, 'createdAt', h.created_at,
    'inviteCode', h.invite_code, 'referredByCode', h.referred_by_code,
    'serviceRates', coalesce(h.service_rates, '{}'::jsonb),
    'regions', coalesce((select jsonb_agg(jsonb_build_object('country', g.country, 'sido', g.sido, 'gungu', g.gungu) order by g.id)
                          from public.svc_helper_regions g where g.helper_id = h.id), '[]'::jsonb))
$$;

-- Include preferredHelperId, durationPlan, quotedPriceKrw in request JSON
create or replace function public.svc__request_json(r public.svc_requests, p_view text) returns jsonb
  language plpgsql stable set search_path = '' as $$
declare
  v_h public.svc_helpers;
  v_helper jsonb := null;
  v_unmatched boolean := false;
begin
  if r.helper_id is not null then
    select * into v_h from public.svc_helpers where id = r.helper_id;
    v_helper := jsonb_build_object('id', v_h.id, 'displayName', v_h.display_name, 'primaryLocale', v_h.primary_locale, 'spokenLocales', to_jsonb(v_h.spoken_locales));
  end if;
  if r.status = 'WAITING' then
    v_unmatched := not exists (select 1 from public.svc_helpers h where public.svc__eligible(h, r, true));
  end if;
  return jsonb_build_object(
    'id', r.id, 'serviceSlug', r.service_slug, 'country', r.country, 'sido', r.sido, 'gungu', r.gungu,
    'address', case when p_view = 'PREVIEW' then null else r.address end,
    'description', r.description, 'sourceLocale', r.source_locale, 'selectedOptions', to_jsonb(r.selected_options),
    'status', r.status, 'unmatched', v_unmatched, 'helper', v_helper,
    'preferredHelperId', r.preferred_helper_id,
    'durationPlan', r.duration_plan,
    'quotedPriceKrw', r.quoted_price_krw,
    'createdAt', r.created_at, 'assignedAt', r.assigned_at, 'startedAt', r.started_at, 'completedAt', r.completed_at, 'cancelledAt', r.cancelled_at);
end
$$;

-- Extend svc_h_register with optional p_service_rates (default empty object so 9-arg callers stay compatible)
drop function if exists public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text);

create function public.svc_h_register(
  p_cred text, p_expires timestamptz, p_name text, p_primary_locale text, p_spoken text[], p_capabilities text[], p_regions jsonb, p_email text, p_invite_code text, p_service_rates jsonb default '{}'::jsonb
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  h public.svc_helpers;
  g jsonb;
  v_pending integer;
  v_code text;
  v_referrer_helper_id uuid;
  v_admin_code_id uuid;
  v_rates jsonb;
begin
  if p_cred is null or p_cred !~ '^[0-9a-f]{64}$' or p_expires is null or p_expires <= now() or p_expires > now() + interval '400 days' then perform public.svc__fail('INVALID_INPUT'); end if;
  if btrim(coalesce(p_name, '')) = '' or char_length(p_name) > 60 or p_primary_locale is null or char_length(p_primary_locale) not between 2 and 16 then perform public.svc__fail('INVALID_INPUT'); end if;
  if coalesce(array_length(p_capabilities, 1), 0) not between 1 and 30 or exists (select 1 from unnest(p_capabilities) c where c !~ '^[a-z0-9-]{1,64}$') then perform public.svc__fail('INVALID_INPUT'); end if;
  if jsonb_typeof(p_regions) <> 'array' or jsonb_array_length(p_regions) not between 1 and 50 then perform public.svc__fail('INVALID_INPUT'); end if;

  v_code := upper(btrim(coalesce(p_invite_code, '')));
  if v_code = '' or v_code !~ '^[A-Z0-9-]{4,32}$' then
    perform public.svc__fail('INVALID_INVITE_CODE');
  end if;

  select id into v_referrer_helper_id
  from public.svc_helpers
  where invite_code = v_code and status = 'APPROVED';

  if v_referrer_helper_id is null then
    select id into v_admin_code_id
    from public.svc_helper_invite_codes
    where code = v_code and is_active = true
    for update;

    if v_admin_code_id is null then
      perform public.svc__fail('INVALID_INVITE_CODE');
    end if;
  end if;

  select count(*) into v_pending from public.svc_helpers where status = 'PENDING';
  if v_pending >= 500 then perform public.svc__fail('RATE_LIMITED'); end if;

  if v_admin_code_id is not null then
    update public.svc_helper_invite_codes set used_count = used_count + 1 where id = v_admin_code_id;
  end if;

  v_rates := public.svc__clean_service_rates(p_service_rates);

  insert into public.svc_helpers (credential_hash, credential_expires_at, display_name, primary_locale, spoken_locales, capabilities, contact_email, referred_by_code, referred_by_helper_id, service_rates)
  values (p_cred, p_expires, btrim(p_name), p_primary_locale, coalesce(p_spoken, '{}'), p_capabilities, nullif(btrim(coalesce(p_email, '')), ''), v_code, v_referrer_helper_id, v_rates)
  returning * into h;

  for g in select * from jsonb_array_elements(p_regions) loop
    insert into public.svc_helper_regions (helper_id, country, sido, gungu)
    values (h.id, g->>'country', nullif(btrim(coalesce(g->>'sido', '')), ''), nullif(btrim(coalesce(g->>'gungu', '')), ''))
    on conflict do nothing;
  end loop;

  insert into public.svc_audit (actor_kind, actor_id, action, entity, entity_id, metadata)
  values ('HELPER', h.id::text, 'HELPER_REGISTERED', 'helper', h.id::text, jsonb_build_object('referredByCode', v_code, 'referredByHelperId', v_referrer_helper_id));

  return public.svc__helper_json(h);
end
$$;

-- Extend svc_h_update_profile to allow APPROVED or PENDING helpers to update their own service_rates
drop function if exists public.svc_h_update_profile(text, text, text, text[], text[], jsonb);

create function public.svc_h_update_profile(
  p_cred text, p_name text, p_primary_locale text, p_spoken text[], p_capabilities text[], p_regions jsonb, p_service_rates jsonb default null
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare h public.svc_helpers; g jsonb;
begin
  h := public.svc__helper_by_cred(p_cred);
  if (p_capabilities is not null or p_regions is not null) and h.status <> 'PENDING' then perform public.svc__fail('NOT_ALLOWED'); end if;
  if p_name is not null and (btrim(p_name) = '' or char_length(p_name) > 60) then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_primary_locale is not null and char_length(p_primary_locale) not between 2 and 16 then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_capabilities is not null and (coalesce(array_length(p_capabilities, 1), 0) not between 1 and 30 or exists (select 1 from unnest(p_capabilities) c where c !~ '^[a-z0-9-]{1,64}$')) then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_regions is not null and (jsonb_typeof(p_regions) <> 'array' or jsonb_array_length(p_regions) not between 1 and 50) then perform public.svc__fail('INVALID_INPUT'); end if;

  update public.svc_helpers
  set display_name = coalesce(btrim(p_name), display_name),
      primary_locale = coalesce(p_primary_locale, primary_locale),
      spoken_locales = coalesce(p_spoken, spoken_locales),
      capabilities = coalesce(p_capabilities, capabilities),
      service_rates = case when p_service_rates is not null then public.svc__clean_service_rates(p_service_rates) else service_rates end
  where id = h.id returning * into h;

  if p_regions is not null then
    delete from public.svc_helper_regions where helper_id = h.id;
    for g in select * from jsonb_array_elements(p_regions) loop
      insert into public.svc_helper_regions (helper_id, country, sido, gungu)
      values (h.id, g->>'country', nullif(btrim(coalesce(g->>'sido', '')), ''), nullif(btrim(coalesce(g->>'gungu', '')), '')) on conflict do nothing;
    end loop;
  end if;
  return public.svc__helper_json(h);
end
$$;

-- Public directory of APPROVED helpers for a given service (with their published rate)
create or replace function public.svc_c_list_helpers(
  p_service text, p_country text default null, p_sido text default null, p_gungu text default null
) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', h.id,
      'displayName', h.display_name,
      'primaryLocale', h.primary_locale,
      'spokenLocales', to_jsonb(h.spoken_locales),
      'isAvailable', h.is_available,
      'serviceRates', coalesce(h.service_rates, '{}'::jsonb),
      'priceKrw', case when (h.service_rates ->> p_service) ~ '^[0-9]+$' then (h.service_rates ->> p_service)::integer else null end,
      'matchesRegion', (
        p_sido is null or p_sido = '' or exists (
          select 1 from public.svc_helper_regions g
          where g.helper_id = h.id
            and (p_country is null or p_country = '' or g.country = upper(p_country))
            and (g.sido is null or g.sido = p_sido)
            and (g.gungu is null or p_gungu is null or p_gungu = '' or g.gungu = p_gungu)
        )
      ),
      'regions', coalesce((
        select jsonb_agg(jsonb_build_object('country', g.country, 'sido', g.sido, 'gungu', g.gungu) order by g.id)
        from public.svc_helper_regions g where g.helper_id = h.id
      ), '[]'::jsonb)
    )
    order by h.is_available desc, ((h.service_rates ->> p_service) is not null) desc, h.created_at asc
  ), '[]'::jsonb)
  from public.svc_helpers h
  where h.status = 'APPROVED'
    and p_service = any(h.capabilities)
$$;

-- Extend svc_c_create_request with optional preferredHelperId, durationPlan, and quotedPriceKrw
drop function if exists public.svc_c_create_request(text, text, text, text, text, text, text, text, text, text[], text);

create function public.svc_c_create_request(
  p_cred text, p_token text, p_locale text, p_service text, p_country text, p_sido text, p_gungu text, p_address text, p_description text, p_options text[], p_session text default null,
  p_preferred_helper uuid default null, p_duration_plan text default null, p_quoted_price_krw integer default null
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_cust uuid;
  r public.svc_requests;
  n integer;
  v_open integer;
  v_desc text := btrim(coalesce(p_description, ''));
  v_pref_id uuid := null;
  v_quote integer := null;
begin
  if p_cred is null or p_cred !~ '^[0-9a-f]{64}$' or p_token is null or p_token !~ '^[0-9a-f]{64}$' then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_session is not null and (p_session !~ '^[0-9a-f]{64}$' or p_session = p_token) then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_service is null or p_service !~ '^[a-z0-9-]{1,64}$' or p_country is null or p_country !~ '^[A-Z]{2}$' then perform public.svc__fail('INVALID_INPUT'); end if;
  if btrim(coalesce(p_sido, '')) = '' or btrim(coalesce(p_address, '')) = '' or v_desc = '' then perform public.svc__fail('INVALID_INPUT'); end if;
  if char_length(v_desc) > 2000 or char_length(p_address) > 300 or char_length(p_sido) > 60 or char_length(coalesce(p_gungu, '')) > 60 then perform public.svc__fail('INVALID_INPUT'); end if;
  if coalesce(array_length(p_options, 1), 0) > 20 or p_locale is null or char_length(p_locale) not between 2 and 16 then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_duration_plan is not null and char_length(p_duration_plan) > 64 then perform public.svc__fail('INVALID_INPUT'); end if;

  if p_preferred_helper is not null then
    select id, case when (service_rates ->> p_service) ~ '^[0-9]+$' then (service_rates ->> p_service)::integer else null end
    into v_pref_id, v_quote
    from public.svc_helpers
    where id = p_preferred_helper and status = 'APPROVED' and p_service = any(capabilities);
    if v_pref_id is null then
      perform public.svc__fail('NOT_FOUND');
    end if;
  end if;

  if p_quoted_price_krw is not null and p_quoted_price_krw > 0 and p_quoted_price_krw <= 10000000 then
    v_quote := p_quoted_price_krw;
  end if;

  insert into public.svc_customers (credential_hash, locale, last_seen_at) values (p_cred, p_locale, now())
  on conflict (credential_hash) do update set last_seen_at = now(), locale = excluded.locale
  returning id into v_cust;

  select count(*) into v_open from public.svc_requests where customer_id = v_cust and status in ('WAITING', 'ASSIGNED', 'IN_PROGRESS');
  if v_open >= 5 then perform public.svc__fail('RATE_LIMITED'); end if;

  insert into public.svc_requests (customer_id, token_hash, token_expires_at, service_slug, country, sido, gungu, address, description, source_locale, selected_options, preferred_helper_id, duration_plan, quoted_price_krw)
  values (v_cust, p_token, now() + interval '30 days', p_service, p_country, btrim(p_sido), btrim(coalesce(p_gungu, '')), btrim(p_address), v_desc, p_locale, coalesce(p_options, '{}'), v_pref_id, nullif(btrim(coalesce(p_duration_plan, '')), ''), v_quote)
  returning * into r;

  if p_session is not null then
    insert into public.svc_request_sessions (request_id, session_hash, link_version, via, expires_at) values (r.id, p_session, r.token_version, 'CREATE', now() + interval '90 days');
  end if;

  insert into public.svc_request_events (request_id, actor_kind, actor_id, from_status, to_status) values (r.id, 'CUSTOMER', v_cust::text, null, 'WAITING');
  n := public.svc__announce_request(r);
  return jsonb_build_object('request', public.svc__request_json(r, 'FULL'), 'eligibleHelpers', n);
end
$$;

revoke all on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text, jsonb) to service_role;

revoke all on function public.svc_h_update_profile(text, text, text, text[], text[], jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.svc_h_update_profile(text, text, text, text[], text[], jsonb, jsonb) to service_role;

revoke all on function public.svc_c_list_helpers(text, text, text, text) from public, anon, authenticated;
grant execute on function public.svc_c_list_helpers(text, text, text, text) to service_role;

revoke all on function public.svc_c_create_request(text, text, text, text, text, text, text, text, text, text[], text, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.svc_c_create_request(text, text, text, text, text, text, text, text, text, text[], text, uuid, text, integer) to service_role;

select public.svc__lockdown_internals();
notify pgrst, 'reload schema';
