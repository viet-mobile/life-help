-- 202612060050: Staff & Counselor RBAC (COUNTRY_ADMIN & COUNSELOR scoped by allowed_countries / allowed_languages).

create table if not exists public.svc_staff (
  id uuid primary key default gen_random_uuid(),
  credential_hash text not null unique check (credential_hash ~ '^[0-9a-f]{64}$'),
  credential_expires_at timestamptz not null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  role text not null check (role in ('COUNTRY_ADMIN', 'COUNSELOR')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED', 'DISABLED')),
  allowed_countries text[] not null default '{}',
  allowed_languages text[] not null default '{}',
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.svc_staff enable row level security;
revoke all on table public.svc_staff from public, anon, authenticated;

create or replace function public.svc__staff_json(s public.svc_staff) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', s.id,
    'displayName', s.display_name,
    'role', s.role,
    'status', s.status,
    'allowedCountries', to_jsonb(s.allowed_countries),
    'allowedLanguages', to_jsonb(s.allowed_languages),
    'credentialExpiresAt', s.credential_expires_at,
    'createdBy', s.created_by,
    'createdAt', s.created_at
  )
$$;

create or replace function public.svc__staff_by_cred(p_cred text) returns public.svc_staff
  language plpgsql stable set search_path = '' as $$
declare s public.svc_staff;
begin
  if p_cred is null or p_cred !~ '^[0-9a-f]{64}$' then perform public.svc__fail('FORBIDDEN'); end if;
  select * into s from public.svc_staff where credential_hash = p_cred;
  if not found or s.status <> 'ACTIVE' or s.credential_expires_at <= now() then
    perform public.svc__fail('FORBIDDEN');
  end if;
  return s;
end
$$;

create or replace function public.svc__staff_can_access_request(s public.svc_staff, r public.svc_requests) returns boolean
  language sql stable set search_path = '' as $$
  select (coalesce(array_length(s.allowed_countries, 1), 0) = 0 or r.country = any(s.allowed_countries))
     and (coalesce(array_length(s.allowed_languages, 1), 0) = 0 or r.source_locale = any(s.allowed_languages))
$$;

create or replace function public.svc__staff_can_access_helper(s public.svc_staff, h public.svc_helpers) returns boolean
  language sql stable set search_path = '' as $$
  select (coalesce(array_length(s.allowed_countries, 1), 0) = 0 or exists (
            select 1 from public.svc_helper_regions g where g.helper_id = h.id and g.country = any(s.allowed_countries)
          ))
     and (coalesce(array_length(s.allowed_languages, 1), 0) = 0
          or h.primary_locale = any(s.allowed_languages)
          or h.spoken_locales && s.allowed_languages)
$$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- SUPER_ADMIN: Staff & Counselor management
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.svc_a_list_staff(p_admin text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  return coalesce((
    select jsonb_agg(public.svc__staff_json(s) order by s.created_at desc)
    from public.svc_staff s
  ), '[]'::jsonb);
end
$$;

create or replace function public.svc_a_create_staff(
  p_admin text, p_cred text, p_expires timestamptz, p_name text, p_role text, p_countries text[], p_languages text[]
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  s public.svc_staff;
  v_countries text[];
  v_languages text[];
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  if p_cred is null or p_cred !~ '^[0-9a-f]{64}$' or p_expires is null or p_expires <= now() or p_expires > now() + interval '400 days' then
    perform public.svc__fail('INVALID_INPUT');
  end if;
  if btrim(coalesce(p_name, '')) = '' or char_length(p_name) > 60 then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_role not in ('COUNTRY_ADMIN', 'COUNSELOR') then perform public.svc__fail('INVALID_INPUT'); end if;

  select coalesce(array_agg(distinct upper(btrim(c))), '{}') into v_countries
  from unnest(coalesce(p_countries, '{}')) c where btrim(c) ~ '^[A-Za-z]{2}$';

  select coalesce(array_agg(distinct btrim(l)), '{}') into v_languages
  from unnest(coalesce(p_languages, '{}')) l where char_length(btrim(l)) between 2 and 16;

  insert into public.svc_staff (credential_hash, credential_expires_at, display_name, role, allowed_countries, allowed_languages, created_by)
  values (p_cred, p_expires, btrim(p_name), p_role, v_countries, v_languages, p_admin)
  returning * into s;

  insert into public.svc_audit (actor_kind, actor_id, action, entity, entity_id, metadata)
  values ('ADMIN', p_admin, 'STAFF_CREATED', 'staff', s.id::text, jsonb_build_object('role', s.role, 'countries', v_countries, 'languages', v_languages));

  return public.svc__staff_json(s);
end
$$;

create or replace function public.svc_a_update_staff(
  p_admin text, p_staff uuid, p_status text default null, p_role text default null, p_countries text[] default null, p_languages text[] default null
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  s public.svc_staff;
  v_countries text[];
  v_languages text[];
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  if p_status is not null and p_status not in ('ACTIVE', 'SUSPENDED', 'DISABLED') then perform public.svc__fail('INVALID_INPUT'); end if;
  if p_role is not null and p_role not in ('COUNTRY_ADMIN', 'COUNSELOR') then perform public.svc__fail('INVALID_INPUT'); end if;

  select * into s from public.svc_staff where id = p_staff for update;
  if not found then perform public.svc__fail('NOT_FOUND'); end if;

  if p_countries is not null then
    select coalesce(array_agg(distinct upper(btrim(c))), '{}') into v_countries
    from unnest(p_countries) c where btrim(c) ~ '^[A-Za-z]{2}$';
  end if;
  if p_languages is not null then
    select coalesce(array_agg(distinct btrim(l)), '{}') into v_languages
    from unnest(p_languages) l where char_length(btrim(l)) between 2 and 16;
  end if;

  update public.svc_staff
  set status = coalesce(p_status, status),
      role = coalesce(p_role, role),
      allowed_countries = coalesce(v_countries, allowed_countries),
      allowed_languages = coalesce(v_languages, allowed_languages),
      updated_at = now()
  where id = s.id returning * into s;

  return public.svc__staff_json(s);
end
$$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- STAFF / COUNSELOR (/s/*) scoped operations
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.svc_s_me(p_cred text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
begin
  return public.svc__staff_json(public.svc__staff_by_cred(p_cred));
end
$$;

create or replace function public.svc_s_list_requests(p_cred text, p_status text default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff;
begin
  s := public.svc__staff_by_cred(p_cred);
  return coalesce((
    select jsonb_agg(public.svc__request_json(r, 'FULL') order by r.created_at desc)
    from public.svc_requests r
    where (p_status is null or r.status = p_status)
      and public.svc__staff_can_access_request(s, r)
  ), '[]'::jsonb);
end
$$;

create or replace function public.svc_s_get_request(p_cred text, p_request uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff; r public.svc_requests;
begin
  s := public.svc__staff_by_cred(p_cred);
  select * into r from public.svc_requests where id = p_request;
  if not found or not public.svc__staff_can_access_request(s, r) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  return jsonb_build_object(
    'request', public.svc__request_json(r, 'FULL'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('actorKind', e.actor_kind, 'from', e.from_status, 'to', e.to_status, 'at', e.created_at) order by e.id)
                        from public.svc_request_events e where e.request_id = r.id), '[]'::jsonb)
  );
end
$$;

create or replace function public.svc_s_msg_list(p_cred text, p_request uuid, p_after bigint, p_target_locale text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff; r public.svc_requests;
begin
  s := public.svc__staff_by_cred(p_cred);
  select * into r from public.svc_requests where id = p_request;
  if not found or not public.svc__staff_can_access_request(s, r) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  return coalesce((
    select jsonb_agg(public.svc__msg_json(m) || jsonb_build_object('translation', t.body, 'translationLocale', t.target_locale) order by m.seq)
    from (select * from public.svc_messages x where x.request_id = r.id and x.seq > coalesce(p_after, 0) order by x.seq limit 200) m
    left join public.svc_translations t on t.entity = 'MESSAGE' and t.entity_id = m.id and t.target_locale = p_target_locale
  ), '[]'::jsonb);
end
$$;

create or replace function public.svc_s_msg_send(p_cred text, p_request uuid, p_body text, p_locale text, p_client_id uuid default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff; r public.svc_requests; m public.svc_messages;
begin
  s := public.svc__staff_by_cred(p_cred);
  select * into r from public.svc_requests where id = p_request for update;
  if not found or not public.svc__staff_can_access_request(s, r) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  if r.status in ('COMPLETED', 'CANCELLED') then perform public.svc__fail('INVALID_STATE'); end if;
  m := public.svc__post_message(r, 'ADMIN', 'staff:' || s.id::text, p_body, coalesce(nullif(btrim(p_locale), ''), 'ko'), p_client_id);
  return public.svc__msg_json(m);
end
$$;

create or replace function public.svc_s_list_helpers(p_cred text, p_status text default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  return coalesce((
    select jsonb_agg(public.svc__helper_json(h) || jsonb_build_object('contactEmail', h.contact_email) order by h.created_at desc)
    from public.svc_helpers h
    where (p_status is null or h.status = p_status)
      and public.svc__staff_can_access_helper(s, h)
  ), '[]'::jsonb);
end
$$;

create or replace function public.svc_s_set_helper_status(p_cred text, p_helper uuid, p_status text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff; h public.svc_helpers;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  select * into h from public.svc_helpers where id = p_helper;
  if not found or not public.svc__staff_can_access_helper(s, h) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  return public.svc_a_set_helper_status('staff:' || s.id::text, p_helper, p_status);
end
$$;

create or replace function public.svc_s_assign(p_cred text, p_request uuid, p_helper uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff; r public.svc_requests; h public.svc_helpers;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  select * into r from public.svc_requests where id = p_request;
  if not found or not public.svc__staff_can_access_request(s, r) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  select * into h from public.svc_helpers where id = p_helper;
  if not found or not public.svc__staff_can_access_helper(s, h) then
    perform public.svc__fail('NOT_FOUND');
  end if;
  return public.svc_a_assign('staff:' || s.id::text, p_request, p_helper);
end
$$;

revoke all on function public.svc_a_list_staff(text) from public, anon, authenticated;
grant execute on function public.svc_a_list_staff(text) to service_role;

revoke all on function public.svc_a_create_staff(text, text, timestamptz, text, text, text[], text[]) from public, anon, authenticated;
grant execute on function public.svc_a_create_staff(text, text, timestamptz, text, text, text[], text[]) to service_role;

revoke all on function public.svc_a_update_staff(text, uuid, text, text, text[], text[]) from public, anon, authenticated;
grant execute on function public.svc_a_update_staff(text, uuid, text, text, text[], text[]) to service_role;

revoke all on function public.svc_s_me(text) from public, anon, authenticated;
grant execute on function public.svc_s_me(text) to service_role;

revoke all on function public.svc_s_list_requests(text, text) from public, anon, authenticated;
grant execute on function public.svc_s_list_requests(text, text) to service_role;

revoke all on function public.svc_s_get_request(text, uuid) from public, anon, authenticated;
grant execute on function public.svc_s_get_request(text, uuid) to service_role;

revoke all on function public.svc_s_msg_list(text, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.svc_s_msg_list(text, uuid, bigint, text) to service_role;

revoke all on function public.svc_s_msg_send(text, uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.svc_s_msg_send(text, uuid, text, text, uuid) to service_role;

revoke all on function public.svc_s_list_helpers(text, text) from public, anon, authenticated;
grant execute on function public.svc_s_list_helpers(text, text) to service_role;

revoke all on function public.svc_s_set_helper_status(text, uuid, text) from public, anon, authenticated;
grant execute on function public.svc_s_set_helper_status(text, uuid, text) to service_role;

revoke all on function public.svc_s_assign(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.svc_s_assign(text, uuid, uuid) to service_role;

select public.svc__lockdown_internals();
notify pgrst, 'reload schema';
