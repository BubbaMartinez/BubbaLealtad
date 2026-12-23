-- 001 · Las 7 tablas del dominio (documento 02, sección 5.1).
-- Los scripts se ejecutan en orden: tables, rls, rpc_functions, storage.

-- Funciones internas. Este esquema no se expone en la API de Supabase.
create schema if not exists private;
revoke all on schema private from public;

-- Código corto y aleatorio para el QR del cliente y el cupón de premio.
-- Alfabeto de 32 símbolos sin I, O, 0 ni 1, que se confunden al teclearlos.
-- Usa solo los bytes de un UUID v4 que son 100 % aleatorios.
create function private.new_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(r.bytes, i) % 32 + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as bytes) r,
       unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as i;
$$;

create table public.businesses (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique,
  name               text not null check (char_length(btrim(name)) between 1 and 80),
  slogan             text check (char_length(slogan) <= 120),
  opening_hours      text check (char_length(opening_hours) <= 200),
  logo_url           text check (logo_url ~ '^https://'),
  whatsapp_link      text check (whatsapp_link ~ '^https://'),
  location_url       text check (location_url ~ '^https://'),
  theme_palette_id   text not null default 'cafe-artesanal'
    check (theme_palette_id in ('cafe-artesanal', 'azul-moderno', 'verde-fresco',
                                'terracota', 'coral-vibrante', 'elegante-oscuro')),
  stamps_required    integer not null default 10 check (stamps_required between 2 and 50),
  reward_title       text not null check (char_length(btrim(reward_title)) between 1 and 80),
  reward_description text check (char_length(reward_description) <= 300),
  plan_status        text not null default 'trial'
    check (plan_status in ('trial', 'active', 'suspended')),
  plan_expires_at    timestamptz,
  created_at         timestamptz not null default now(),
  constraint businesses_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  -- Estas palabras ya son rutas de la aplicación.
  constraint businesses_slug_reserved
    check (slug not in ('login', 'wallet', 'super-admin', 'admin', 'auth', 'api',
                        'assets', 'icons', 'promos', 'negocio'))
);

create table public.users (
  id               uuid primary key references auth.users (id) on delete cascade,
  global_role      text not null default 'user' check (global_role in ('user', 'super_admin')),
  name             text not null default '' check (char_length(name) <= 80),
  email_or_phone   text,
  customer_qr_code text not null unique default private.new_code(),
  created_at       timestamptz not null default now()
);

create table public.business_memberships (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id     uuid not null references public.users (id) on delete cascade,
  role        text not null default 'customer' check (role in ('owner', 'staff', 'customer')),
  joined_at   timestamptz not null default now(),
  unique (business_id, user_id)
);
create index business_memberships_user_id_idx on public.business_memberships (user_id);

create table public.loyalty_cards (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses (id) on delete cascade,
  user_id             uuid not null references public.users (id) on delete cascade,
  current_stamps      integer not null default 0 check (current_stamps >= 0),
  total_stamps_earned integer not null default 0 check (total_stamps_earned >= 0),
  updated_at          timestamptz not null default now(),
  unique (business_id, user_id)
);
create index loyalty_cards_user_id_idx on public.loyalty_cards (user_id);

create table public.stamp_transactions (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses (id) on delete cascade,
  user_id      uuid not null references public.users (id) on delete cascade,
  admin_id     uuid references public.users (id) on delete set null,
  stamps_added integer not null check (stamps_added > 0),
  note         text check (char_length(note) <= 200),
  created_at   timestamptz not null default now()
);
create index stamp_transactions_business_idx on public.stamp_transactions (business_id, created_at desc);
create index stamp_transactions_user_idx on public.stamp_transactions (user_id, business_id, created_at desc);
create index stamp_transactions_admin_idx on public.stamp_transactions (admin_id);

create table public.rewards (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references public.businesses (id) on delete cascade,
  user_id              uuid not null references public.users (id) on delete cascade,
  -- Copia del premio al emitirlo: si el dueño lo cambia después, el cupón no cambia.
  reward_title         text not null,
  redeem_code          text not null unique default private.new_code(),
  status               text not null default 'available' check (status in ('available', 'redeemed')),
  issued_at            timestamptz not null default now(),
  redeemed_at          timestamptz,
  redeemed_by_admin_id uuid references public.users (id) on delete set null,
  constraint rewards_redeemed_at_matches_status
    check ((status = 'redeemed') = (redeemed_at is not null))
);
create index rewards_business_idx on public.rewards (business_id, status);
create index rewards_user_idx on public.rewards (user_id, business_id);
create index rewards_redeemed_by_idx on public.rewards (redeemed_by_admin_id);

create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 100),
  body        text not null check (char_length(body) <= 1000),
  category    text not null default 'aviso' check (category in ('promocion', 'aviso', 'nuevo')),
  image_url   text check (image_url ~ '^https://'),
  expires_at  timestamptz,
  is_active   boolean not null default true,
  is_featured boolean not null default false,
  created_at  timestamptz not null default now()
);
create index announcements_business_idx on public.announcements (business_id, created_at desc);

-- Al registrarse alguien en Supabase Auth se crea su perfil. El rol nunca se
-- toma de los metadatos, porque los escribe el propio usuario.
create function private.sync_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.users (id, name, email_or_phone)
    values (
      new.id,
      left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
      coalesce(nullif(new.email, ''), nullif(new.phone, ''))
    );
  else
    update public.users
    set email_or_phone = coalesce(nullif(new.email, ''), nullif(new.phone, ''))
    where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.sync_auth_user();

create trigger on_auth_user_contact_changed
  after update of email, phone on auth.users
  for each row execute function private.sync_auth_user();
