-- 003 · Funciones que la app llama con supabase.rpc() (documento 02, sección 5.3).
-- Los errores usan un mensaje fijo (por ejemplo reward_already_redeemed) para que
-- la app lo traduzca; el campo detail lleva el dato extra.

create function private.assert_operator(p_business_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_business_role(p_business_id, array['owner', 'staff']) then
    raise exception 'not_business_operator' using errcode = '42501';
  end if;
  if not private.is_operational(p_business_id) then
    raise exception 'business_suspended' using errcode = 'P0001';
  end if;
end;
$$;

-- "abc-d 234" y "ABCD234" son el mismo código.
create function private.normalize_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
$$;

create function public.grant_stamps(
  p_business_id uuid,
  p_customer_qr text,
  p_stamps_to_add integer default 1,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business public.businesses;
  v_customer public.users;
  v_card     public.loyalty_cards;
  v_rewards  integer;
begin
  -- Bloquea el negocio para que no lo suspendan ni cambien su meta a media operación.
  select * into v_business from public.businesses where id = p_business_id for share;
  perform private.assert_operator(p_business_id);

  if p_stamps_to_add is null or p_stamps_to_add not between 1 and 20 then
    raise exception 'invalid_stamp_count' using errcode = '22023';
  end if;

  select * into v_customer from public.users
  where customer_qr_code = private.normalize_code(p_customer_qr);
  if not found then
    raise exception 'customer_not_found' using errcode = 'P0002';
  end if;

  -- Primera visita: se vincula y se le crea su tarjeta.
  insert into public.business_memberships (business_id, user_id, role)
  values (p_business_id, v_customer.id, 'customer')
  on conflict (business_id, user_id) do nothing;

  insert into public.loyalty_cards as c (business_id, user_id, current_stamps, total_stamps_earned)
  values (p_business_id, v_customer.id, p_stamps_to_add, p_stamps_to_add)
  on conflict (business_id, user_id) do update
    set current_stamps = c.current_stamps + excluded.current_stamps,
        total_stamps_earned = c.total_stamps_earned + excluded.total_stamps_earned,
        updated_at = now()
  returning * into v_card;

  insert into public.stamp_transactions (business_id, user_id, admin_id, stamps_added, note)
  values (p_business_id, v_customer.id, auth.uid(), p_stamps_to_add, nullif(btrim(p_note), ''));

  -- Un premio por cada meta completa; los sellos que sobran se conservan.
  v_rewards := v_card.current_stamps / v_business.stamps_required;
  if v_rewards > 0 then
    insert into public.rewards (business_id, user_id, reward_title)
    select p_business_id, v_customer.id, v_business.reward_title
    from generate_series(1, v_rewards);

    update public.loyalty_cards
    set current_stamps = current_stamps % v_business.stamps_required
    where id = v_card.id
    returning * into v_card;
  end if;

  return jsonb_build_object(
    'customer_id', v_customer.id,
    'customer_name', v_customer.name,
    'current_stamps', v_card.current_stamps,
    'stamps_required', v_business.stamps_required,
    'rewards_issued', v_rewards
  );
end;
$$;

create function public.redeem_reward(p_business_id uuid, p_redeem_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reward public.rewards;
begin
  perform private.assert_operator(p_business_id);

  -- FOR UPDATE: si dos cajas canjean el mismo cupón a la vez, la segunda espera
  -- y lo encuentra ya canjeado.
  select * into v_reward from public.rewards
  where redeem_code = private.normalize_code(p_redeem_code)
  for update;

  if not found then
    raise exception 'reward_not_found' using errcode = 'P0002';
  end if;
  if v_reward.business_id <> p_business_id then
    raise exception 'reward_from_other_business' using errcode = 'P0001';
  end if;
  if v_reward.status <> 'available' then
    raise exception 'reward_already_redeemed'
      using errcode = 'P0001', detail = to_json(v_reward.redeemed_at) #>> '{}';
  end if;

  update public.rewards
  set status = 'redeemed', redeemed_at = now(), redeemed_by_admin_id = auth.uid()
  where id = v_reward.id
  returning * into v_reward;

  return jsonb_build_object(
    'reward_id', v_reward.id,
    'reward_title', v_reward.reward_title,
    'customer_name', (select name from public.users where id = v_reward.user_id),
    'redeemed_at', v_reward.redeemed_at
  );
end;
$$;

-- Clientes del negocio, sin exponer su correo ni teléfono.
create function public.search_customers(p_business_id uuid, p_query text default '')
returns table (user_id uuid, name text, customer_qr_code text, current_stamps integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_business_role(p_business_id, array['owner', 'staff']) then
    raise exception 'not_business_operator' using errcode = '42501';
  end if;

  return query
  select u.id, u.name, u.customer_qr_code, coalesce(c.current_stamps, 0)
  from public.business_memberships m
  join public.users u on u.id = m.user_id
  left join public.loyalty_cards c on c.business_id = m.business_id and c.user_id = m.user_id
  where m.business_id = p_business_id
    and m.role = 'customer'
    and (strpos(lower(u.name), lower(btrim(coalesce(p_query, '')))) > 0
         or u.customer_qr_code = private.normalize_code(p_query))
  order by u.name, u.id
  limit 50;
end;
$$;

-- Plan y vigencia: el dueño ve los de sus negocios; el super admin, todos.
create function public.business_plans()
returns table (business_id uuid, plan_status text, plan_expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, b.plan_status, b.plan_expires_at
  from public.businesses b
  where private.is_super_admin()
     or private.has_business_role(b.id, array['owner']);
$$;

revoke execute on all functions in schema private from public;
revoke execute on function
  public.grant_stamps(uuid, text, integer, text),
  public.redeem_reward(uuid, text),
  public.search_customers(uuid, text),
  public.business_plans()
from public, anon;
grant execute on function
  public.grant_stamps(uuid, text, integer, text),
  public.redeem_reward(uuid, text),
  public.search_customers(uuid, text),
  public.business_plans()
to authenticated;
