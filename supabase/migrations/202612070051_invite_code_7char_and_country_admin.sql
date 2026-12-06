-- 202612070051: 7-char helper invite codes (36^7 = 78,364,164,096; excludes I, O, 1, 0 until 1B codes issued)
-- and allows COUNTRY_ADMIN staff to issue/manage helper invite codes.

create or replace function public.svc__generate_helper_invite_code() returns text
  language plpgsql set search_path = '' as $$
declare
  v_issued bigint;
  v_alphabet text;
  v_len integer;
  v_code text;
  i integer;
begin
  select (select count(*) from public.svc_helpers where invite_code is not null)
       + (select count(*) from public.svc_helper_invite_codes)
  into v_issued;

  if v_issued < 1000000000 then
    -- 32 unambiguous chars (excludes I, O, 1, 0)
    v_alphabet := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  else
    -- Full 36 chars (A-Z, 0-9) -> 36^7 = 78,364,164,096 combinations
    v_alphabet := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  end if;
  v_len := length(v_alphabet);

  loop
    v_code := '';
    for i in 1..7 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * v_len)::integer, 1);
    end loop;
    exit when not exists (select 1 from public.svc_helpers where invite_code = v_code)
          and not exists (select 1 from public.svc_helper_invite_codes where code = v_code);
  end loop;
  return v_code;
end
$$;

-- Update svc_a_create_invite_code to also use the 7-char generator when p_code is omitted
create or replace function public.svc_a_create_invite_code(p_admin text, p_code text default null, p_label text default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_row public.svc_helper_invite_codes;
begin
  if btrim(coalesce(p_admin, '')) = '' then perform public.svc__fail('FORBIDDEN'); end if;
  v_code := upper(btrim(coalesce(p_code, '')));
  if v_code = '' then
    v_code := public.svc__generate_helper_invite_code();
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

-- COUNTRY_ADMIN staff invite code RPCs
create or replace function public.svc_s_list_invite_codes(p_cred text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  return public.svc_a_list_invite_codes('staff:' || s.id::text);
end
$$;

create or replace function public.svc_s_create_invite_code(p_cred text, p_code text default null, p_label text default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  return public.svc_a_create_invite_code('staff:' || s.id::text, p_code, p_label);
end
$$;

create or replace function public.svc_s_toggle_invite_code(p_cred text, p_id uuid, p_active boolean) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare s public.svc_staff;
begin
  s := public.svc__staff_by_cred(p_cred);
  if s.role <> 'COUNTRY_ADMIN' then perform public.svc__fail('NOT_ALLOWED'); end if;
  return public.svc_a_toggle_invite_code('staff:' || s.id::text, p_id, p_active);
end
$$;

revoke all on function public.svc_s_list_invite_codes(text) from public, anon, authenticated;
grant execute on function public.svc_s_list_invite_codes(text) to service_role;

revoke all on function public.svc_s_create_invite_code(text, text, text) from public, anon, authenticated;
grant execute on function public.svc_s_create_invite_code(text, text, text) to service_role;

revoke all on function public.svc_s_toggle_invite_code(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.svc_s_toggle_invite_code(text, uuid, boolean) to service_role;

select public.svc__lockdown_internals();
notify pgrst, 'reload schema';
