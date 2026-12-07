-- Allow helper registration without an invite code while still validating and attributing if one is provided.

drop function if exists public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text, jsonb);

create function public.svc_h_register(
  p_cred text,
  p_expires timestamptz,
  p_name text,
  p_primary_locale text,
  p_spoken text[],
  p_capabilities text[],
  p_regions jsonb,
  p_email text,
  p_invite_code text default null,
  p_service_rates jsonb default '{}'::jsonb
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

  v_code := nullif(upper(btrim(coalesce(p_invite_code, ''))), '');
  if v_code is not null then
    if v_code !~ '^[A-Z0-9-]{4,32}$' then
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

revoke all on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.svc_h_register(text, timestamptz, text, text, text[], text[], jsonb, text, text, jsonb) to service_role;
