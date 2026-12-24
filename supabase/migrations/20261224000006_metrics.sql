-- 006 · Métricas del dueño (RF-13) y panel global del super admin (RF-20).
-- Solo agrega dos funciones de lectura: no cambia tablas ni datos.

-- El teléfono manda cuándo empezaron su día y su mes, porque la base de datos
-- trabaja en UTC y "hoy" depende de la zona horaria del negocio.
create function public.business_metrics(
  p_business_id uuid,
  p_day_start timestamptz,
  p_month_start timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.has_business_role(p_business_id, array['owner']) or private.is_super_admin()) then
    raise exception 'not_business_owner' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'customers', (
        select count(*) from public.business_memberships
        where business_id = p_business_id and role = 'customer'),
      'stamps_today', s.today,
      'stamps_month', s.month,
      'rewards_available', r.available,
      'rewards_redeemed', r.redeemed
    )
    from (
      select coalesce(sum(stamps_added) filter (where created_at >= p_day_start), 0) as today,
             coalesce(sum(stamps_added), 0) as month
      from public.stamp_transactions
      where business_id = p_business_id and created_at >= p_month_start
    ) s,
    (
      select count(*) filter (where status = 'available') as available,
             count(*) filter (where status = 'redeemed') as redeemed
      from public.rewards
      where business_id = p_business_id
    ) r
  );
end;
$$;

-- Uso de toda la plataforma. Los tamaños sirven para anticipar cuándo se
-- llenará el plan gratuito de Supabase.
create function public.platform_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_super_admin() then
    raise exception 'not_super_admin' using errcode = '42501';
  end if;

  return jsonb_build_object(
    -- Quien es cliente de varios negocios cuenta una sola vez.
    'customers', (
      select count(distinct user_id) from public.business_memberships where role = 'customer'),
    'stamps_30_days', (
      select coalesce(sum(stamps_added), 0) from public.stamp_transactions
      where created_at >= now() - interval '30 days'),
    'rewards_redeemed', (select count(*) from public.rewards where status = 'redeemed'),
    'accounts', (select count(*) from public.users),
    'database_bytes', pg_database_size(current_database()),
    'images_bytes', (
      select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects)
  );
end;
$$;

revoke execute on function
  public.business_metrics(uuid, timestamptz, timestamptz),
  public.platform_metrics()
from public, anon;
grant execute on function
  public.business_metrics(uuid, timestamptz, timestamptz),
  public.platform_metrics()
to authenticated;
