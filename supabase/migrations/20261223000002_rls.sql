-- 002 · Permisos y Row Level Security (documento 02, sección 5.2).
-- Hay dos capas: GRANT decide qué operación y qué columnas puede tocar la API;
-- las políticas RLS deciden qué filas.

create function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid()) and global_role = 'super_admin'
  );
$$;

create function private.has_business_role(p_business_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_memberships
    where business_id = p_business_id
      and user_id = (select auth.uid())
      and role = any (p_roles)
  );
$$;

create function private.is_operational(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses
    where id = p_business_id and plan_status <> 'suspended'
  );
$$;

revoke execute on all functions in schema private from public;
grant usage on schema private to anon, authenticated;
grant execute on function
  private.is_super_admin(),
  private.has_business_role(uuid, text[]),
  private.is_operational(uuid)
to anon, authenticated;

alter table public.businesses           enable row level security;
alter table public.users                enable row level security;
alter table public.business_memberships enable row level security;
alter table public.loyalty_cards        enable row level security;
alter table public.stamp_transactions   enable row level security;
alter table public.rewards              enable row level security;
alter table public.announcements        enable row level security;

-- Supabase puede conceder todo por defecto: se quita y se da solo lo necesario.
revoke all on
  public.businesses, public.users, public.business_memberships, public.loyalty_cards,
  public.stamp_transactions, public.rewards, public.announcements
from anon, authenticated;

-- businesses ---------------------------------------------------------------
-- plan_expires_at no es público; se consulta con la función business_plans().
grant select (id, slug, name, slogan, opening_hours, logo_url, whatsapp_link, location_url,
              theme_palette_id, stamps_required, reward_title, reward_description,
              plan_status, created_at)
  on public.businesses to anon, authenticated;
grant insert, delete on public.businesses to authenticated;
grant update (slug, name, slogan, opening_hours, logo_url, whatsapp_link, location_url,
              theme_palette_id, stamps_required, reward_title, reward_description,
              plan_status, plan_expires_at)
  on public.businesses to authenticated;

create policy "La marca del negocio es pública"
  on public.businesses for select to anon, authenticated
  using (true);
create policy "Solo el super admin da de alta negocios"
  on public.businesses for insert to authenticated
  with check ((select private.is_super_admin()));
create policy "Solo el super admin elimina negocios"
  on public.businesses for delete to authenticated
  using ((select private.is_super_admin()));
create policy "El super admin o el dueño no suspendido editan el negocio"
  on public.businesses for update to authenticated
  using (
    (select private.is_super_admin())
    or (plan_status <> 'suspended' and private.has_business_role(id, array['owner']))
  )
  with check (
    (select private.is_super_admin())
    or private.has_business_role(id, array['owner'])
  );

-- RLS filtra filas, no columnas: este trigger impide que el dueño cambie su plan
-- o su dirección web (cambiarla dejaría inservibles los QR ya impresos).
create function private.protect_business_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and not private.is_super_admin()
     and (new.plan_status, new.plan_expires_at, new.slug)
         is distinct from (old.plan_status, old.plan_expires_at, old.slug) then
    raise exception 'plan_change_forbidden' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_business_columns
  before update on public.businesses
  for each row execute function private.protect_business_columns();

-- users --------------------------------------------------------------------
-- El dueño no lee esta tabla: vería también el correo. Para nombre y QR de sus
-- clientes usa search_customers().
grant select on public.users to authenticated;
grant update (name) on public.users to authenticated;

create policy "Cada quien lee su perfil; el super admin lee todos"
  on public.users for select to authenticated
  using (id = (select auth.uid()) or (select private.is_super_admin()));
create policy "Cada quien edita su nombre"
  on public.users for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- business_memberships ----------------------------------------------------
grant select, insert, delete on public.business_memberships to authenticated;
grant update (role) on public.business_memberships to authenticated;

create policy "Leer membresías propias, de mi negocio o todas"
  on public.business_memberships for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner'])
    or (select private.is_super_admin())
  );
create policy "Vincularse solo como cliente"
  on public.business_memberships for insert to authenticated
  with check (
    (user_id = (select auth.uid()) and role = 'customer')
    or (select private.is_super_admin())
  );
-- El dueño puede hacer cajero a quien ya es cliente, pero no nombrar otro dueño.
create policy "El dueño asigna cajeros; el super admin, cualquier rol"
  on public.business_memberships for update to authenticated
  using (
    (role in ('staff', 'customer')
      and private.has_business_role(business_id, array['owner'])
      and private.is_operational(business_id))
    or (select private.is_super_admin())
  )
  with check (
    (role in ('staff', 'customer') and private.has_business_role(business_id, array['owner']))
    or (select private.is_super_admin())
  );
create policy "Solo el super admin elimina membresías"
  on public.business_memberships for delete to authenticated
  using ((select private.is_super_admin()));

-- loyalty_cards, stamp_transactions y rewards -----------------------------
-- Solo lectura: toda escritura pasa por grant_stamps() y redeem_reward().
grant select on public.loyalty_cards, public.stamp_transactions, public.rewards to authenticated;

create policy "Leer tarjetas propias o de mi negocio"
  on public.loyalty_cards for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner'])
    or (select private.is_super_admin())
  );
create policy "Leer historial propio o de mi negocio"
  on public.stamp_transactions for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner'])
    or (select private.is_super_admin())
  );
create policy "Leer premios propios o de mi negocio"
  on public.rewards for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_business_role(business_id, array['owner'])
    or (select private.is_super_admin())
  );

-- announcements -----------------------------------------------------------
grant select on public.announcements to anon, authenticated;
grant insert, delete on public.announcements to authenticated;
grant update (title, body, category, image_url, expires_at, is_active, is_featured)
  on public.announcements to authenticated;

create policy "Los avisos vigentes son públicos"
  on public.announcements for select to anon, authenticated
  using (is_active and (expires_at is null or expires_at > now()));
create policy "El dueño también lee sus avisos pausados o vencidos"
  on public.announcements for select to authenticated
  using (
    private.has_business_role(business_id, array['owner'])
    or (select private.is_super_admin())
  );
create policy "El dueño no suspendido publica avisos"
  on public.announcements for insert to authenticated
  with check (private.has_business_role(business_id, array['owner'])
              and private.is_operational(business_id));
create policy "El dueño no suspendido edita avisos"
  on public.announcements for update to authenticated
  using (private.has_business_role(business_id, array['owner'])
         and private.is_operational(business_id))
  with check (private.has_business_role(business_id, array['owner'])
              and private.is_operational(business_id));
create policy "El dueño no suspendido elimina avisos"
  on public.announcements for delete to authenticated
  using (private.has_business_role(business_id, array['owner'])
         and private.is_operational(business_id));
