-- 005 · Alta de negocios por el super admin (RF-17).
-- El dueño se indica por correo. Si ya tiene cuenta queda vinculado en el acto;
-- si no, su invitación espera aquí hasta que entre por primera vez.

-- En el esquema private: la API no puede leerla ni escribirla.
create table private.owner_invitations (
  business_id uuid not null references public.businesses (id) on delete cascade,
  email       text not null check (email = lower(email)),
  created_at  timestamptz not null default now(),
  primary key (business_id, email)
);
create index owner_invitations_email_idx on private.owner_invitations (email);

-- Convierte en dueño a quien tenga invitaciones pendientes en ese correo.
-- Quien la llama debe comprobar antes que el correo está confirmado.
create function private.accept_owner_invitations(p_user_id uuid, p_email text)
returns void
language sql
security definer
set search_path = ''
as $$
  with accepted as (
    delete from private.owner_invitations
    where email = lower(p_email)
    returning business_id
  )
  insert into public.business_memberships (business_id, user_id, role)
  select business_id, p_user_id, 'owner' from accepted
  on conflict (business_id, user_id) do update set role = 'owner';
$$;

create function private.on_auth_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.accept_owner_invitations(new.id, new.email);
  return new;
end;
$$;

-- Supabase crea la cuenta antes de comprobar el correo. Sin la condición
-- email_confirmed_at, cualquiera podría registrarse con el correo de un dueño.
-- PostgreSQL ejecuta los triggers en orden alfabético: este nombre debe ir después
-- de on_auth_user_created, que crea el perfil al que apunta la membresía.
create trigger on_auth_user_email_confirmed
  after insert or update of email, email_confirmed_at on auth.users
  for each row
  when (new.email_confirmed_at is not null and new.email <> '')
  execute function private.on_auth_email_confirmed();

-- Crea el negocio en periodo de prueba y vincula o invita a su dueño.
-- Un slug repetido, reservado o mal escrito lo rechazan las restricciones de la tabla.
create function public.create_business(
  p_slug text,
  p_name text,
  p_owner_email text,
  p_theme_palette_id text,
  p_stamps_required integer,
  p_reward_title text,
  p_reward_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email    text := lower(btrim(coalesce(p_owner_email, '')));
  v_business public.businesses;
  v_owner_id uuid;
begin
  if not private.is_super_admin() then
    raise exception 'not_super_admin' using errcode = '42501';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_owner_email' using errcode = '22023';
  end if;

  insert into public.businesses (slug, name, theme_palette_id, stamps_required,
                                 reward_title, reward_description, plan_expires_at)
  values (p_slug, btrim(p_name), p_theme_palette_id, p_stamps_required,
          btrim(p_reward_title), nullif(btrim(p_reward_description), ''),
          now() + interval '14 days')
  returning * into v_business;

  insert into private.owner_invitations (business_id, email) values (v_business.id, v_email);

  select id into v_owner_id from auth.users
  where lower(email) = v_email and email_confirmed_at is not null
  limit 1;
  if found then
    perform private.accept_owner_invitations(v_owner_id, v_email);
  end if;

  return jsonb_build_object(
    'id', v_business.id,
    'slug', v_business.slug,
    'owner_linked', v_owner_id is not null
  );
end;
$$;

-- Lista del super admin. owner_pending: el dueño todavía no entra a la app.
create function public.list_businesses()
returns table (
  id uuid, slug text, name text, plan_status text, plan_expires_at timestamptz,
  owner_email text, owner_pending boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_super_admin() then
    raise exception 'not_super_admin' using errcode = '42501';
  end if;

  return query
  select b.id, b.slug, b.name, b.plan_status, b.plan_expires_at,
         coalesce(o.emails, i.emails), o.emails is null and i.emails is not null
  from public.businesses b
  left join lateral (
    select string_agg(u.email_or_phone, ', ' order by m.joined_at) as emails
    from public.business_memberships m
    join public.users u on u.id = m.user_id
    where m.business_id = b.id and m.role = 'owner'
  ) o on true
  left join lateral (
    select string_agg(n.email, ', ' order by n.created_at) as emails
    from private.owner_invitations n
    where n.business_id = b.id
  ) i on true
  order by b.created_at desc, b.id;
end;
$$;

revoke all on private.owner_invitations from public, anon, authenticated;
revoke execute on function
  private.accept_owner_invitations(uuid, text),
  private.on_auth_email_confirmed()
from public;
revoke execute on function
  public.create_business(text, text, text, text, integer, text, text),
  public.list_businesses()
from public, anon;
grant execute on function
  public.create_business(text, text, text, text, integer, text, text),
  public.list_businesses()
to authenticated;
