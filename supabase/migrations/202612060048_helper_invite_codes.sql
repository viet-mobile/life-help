-- 202612060048: Helper registration requires a valid invite/referral code from an APPROVED helper or an active admin invite code.

alter table public.svc_helpers
  add column if not exists invite_code text unique,
  add column if not exists referred_by_code text,
  add column if not exists referred_by_helper_id uuid references public.svc_helpers(id);

create index if not exists svc_helpers_invite_code_idx
  on public.svc_helpers (invite_code)
  where invite_code is not null;

create table if not exists public.svc_helper_invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{4,32}$'),
  label text,
  created_by text not null,
  is_active boolean not null default true,
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.svc_helper_invite_codes enable row level security;
revoke all on table public.svc_helper_invite_codes from public, anon, authenticated;

-- Generates a collision-free personal invite code for an APPROVED helper (e.g. H-A1B2C3D4).
create or replace function public.svc__generate_helper_invite_code() returns text
  language plpgsql set search_path = '' as $$
declare
  v_code text;
begin
  loop
    v_code := 'H-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
    exit when not exists (select 1 from public.svc_helpers where invite_code = v_code)
          and not exists (select 1 from public.svc_helper_invite_codes where code = v_code);
  end loop;
  return v_code;
end
$$;

-- Include inviteCode and referredByCode in helper JSON payloads.
create or replace function public.svc__helper_json(h public.svc_helpers) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', h.id, 'displayName', h.display_name, 'status', h.status, 'isAvailable', h.is_available,
    'capabilities', to_jsonb(h.capabilities), 'primaryLocale', h.primary_locale, 'spokenLocales', to_jsonb(h.spoken_locales),
    'credentialExpiresAt', h.credential_expires_at, 'createdAt', h.created_at,
    'inviteCode', h.invite_code, 'referredByCode', h.referred_by_code,
    'regions', coalesce((select jsonb_agg(jsonb_build_object('country', g.country, 'sido', g.sido, 'gungu', g.gungu) order by g.id)
                          from public.svc_helper_regions g where g.helper_id = h.id), '[]'::jsonb))
$$;

-- Replace svc_h_register to require p_invite_code from an APPROVED helper or an active admin invite code.
drop function if exists public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text);

create function public.svc_h_register(
  p_cred text, p_expires timestamptz, p_name text, p_primary_locale text, p_spoken text[], p_capabilities text[], p_regions jsonb, p_email text, p_invite_code text
) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  h public.svc_helpers;
  g jsonb;
  v_pending integer;
  v_code text;
  v_referrer_helper_id uuid;
  v_admin_code_id uuid;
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

  insert into public.svc_helpers (credential_hash, credential_expires_at, display_name, primary_locale, spoken_locales, capabilities, contact_email, referred_by_code, referred_by_helper_id)
  values (p_cred, p_expires, btrim(p_name), p_primary_locale, coalesce(p_spoken, '{}'), p_capabilities, nullif(btrim(coalesce(p_email, '')), ''), v_code, v_referrer_helper_id)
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

-- Issue personal invite_code automatically when a helper is APPROVED for the first time.
create or replace function public.svc_a_set_helper_status(p_admin text, p_helper uuid, p_status text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare h public.svc_helpers; r public.svc_requests; v_invite_code text;
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  select * into h from public.svc_helpers where id = p_helper for update;
  if not found then perform public.svc__fail('NOT_FOUND'); end if;
  if not ((h.status = 'PENDING' and p_status in ('APPROVED', 'DISABLED'))
       or (h.status = 'APPROVED' and p_status in ('SUSPENDED', 'DISABLED'))
       or (h.status = 'SUSPENDED' and p_status in ('APPROVED', 'DISABLED'))) then
    perform public.svc__fail('INVALID_STATE');
  end if;

  if p_status = 'APPROVED' and h.invite_code is null then
    v_invite_code := public.svc__generate_helper_invite_code();
  end if;

  update public.svc_helpers
  set status = p_status,
      is_available = (p_status = 'APPROVED' and is_available),
      invite_code = coalesce(invite_code, v_invite_code),
      status_changed_at = now(),
      status_changed_by = p_admin
  where id = h.id returning * into h;

  if p_status in ('SUSPENDED', 'DISABLED') then
    for r in select * from public.svc_requests where helper_id = h.id and status = 'ASSIGNED' for update loop
      perform public.svc__set_status(r, 'WAITING', 'SYSTEM', null, 'helper ' || lower(p_status));
      update public.svc_requests set status = 'WAITING', helper_id = null, assigned_by = null, assigned_at = null, updated_at = now() where id = r.id returning * into r;
      perform public.svc__announce_request(r);
    end loop;
  end if;

  insert into public.svc_audit (actor_kind, actor_id, action, entity, entity_id, metadata) values ('ADMIN', p_admin, 'HELPER_STATUS', 'helper', h.id::text, jsonb_build_object('to', p_status));
  return public.svc__helper_json(h);
end
$$;

-- Admin invite code management RPCs.
create or replace function public.svc_a_list_invite_codes(p_admin text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id,
      'code', c.code,
      'label', c.label,
      'createdBy', c.created_by,
      'isActive', c.is_active,
      'usedCount', c.used_count,
      'createdAt', c.created_at
    ) order by c.created_at desc)
    from public.svc_helper_invite_codes c
  ), '[]'::jsonb);
end
$$;

create or replace function public.svc_a_create_invite_code(p_admin text, p_code text default null, p_label text default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_row public.svc_helper_invite_codes;
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  v_code := upper(btrim(coalesce(p_code, '')));
  if v_code = '' then
    loop
      v_code := 'LH-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
      exit when not exists (select 1 from public.svc_helpers where invite_code = v_code)
            and not exists (select 1 from public.svc_helper_invite_codes where code = v_code);
    end loop;
  else
    if v_code !~ '^[A-Z0-9-]{4,32}$' then perform public.svc__fail('INVALID_INPUT'); end if;
    if exists (select 1 from public.svc_helpers where invite_code = v_code)
       or exists (select 1 from public.svc_helper_invite_codes where code = v_code) then
      perform public.svc__fail('INVALID_STATE');
    end if;
  end if;

  insert into public.svc_helper_invite_codes (code, label, created_by)
  values (v_code, nullif(btrim(coalesce(p_label, '')), ''), p_admin)
  returning * into v_row;

  insert into public.svc_audit (actor_kind, actor_id, action, entity, entity_id, metadata)
  values ('ADMIN', p_admin, 'INVITE_CODE_CREATED', 'invite_code', v_row.id::text, jsonb_build_object('code', v_row.code));

  return jsonb_build_object(
    'id', v_row.id,
    'code', v_row.code,
    'label', v_row.label,
    'createdBy', v_row.created_by,
    'isActive', v_row.is_active,
    'usedCount', v_row.used_count,
    'createdAt', v_row.created_at
  );
end
$$;

create or replace function public.svc_a_toggle_invite_code(p_admin text, p_id uuid, p_active boolean) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_row public.svc_helper_invite_codes;
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  update public.svc_helper_invite_codes
  set is_active = coalesce(p_active, false)
  where id = p_id
  returning * into v_row;
  if not found then perform public.svc__fail('NOT_FOUND'); end if;

  return jsonb_build_object(
    'id', v_row.id,
    'code', v_row.code,
    'label', v_row.label,
    'createdBy', v_row.created_by,
    'isActive', v_row.is_active,
    'usedCount', v_row.used_count,
    'createdAt', v_row.created_at
  );
end
$$;

revoke all on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text) from public, anon, authenticated;
grant execute on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text) to service_role;

revoke all on function public.svc_a_list_invite_codes(text) from public, anon, authenticated;
grant execute on function public.svc_a_list_invite_codes(text) to service_role;

revoke all on function public.svc_a_create_invite_code(text, text, text) from public, anon, authenticated;
grant execute on function public.svc_a_create_invite_code(text, text, text) to service_role;

revoke all on function public.svc_a_toggle_invite_code(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.svc_a_toggle_invite_code(text, uuid, boolean) to service_role;

select public.svc__lockdown_internals();
notify pgrst, 'reload schema';
