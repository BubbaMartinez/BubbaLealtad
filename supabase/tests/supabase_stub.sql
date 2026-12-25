-- Imita lo mínimo de Supabase para probar en un PostgreSQL normal.
-- NO se ejecuta en Supabase: allá todo esto ya existe.
create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  phone text,
  encrypted_password text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb
);
create table auth.sessions (id uuid primary key);
create table auth.mfa_amr_claims (session_id uuid, authentication_method text);
create function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid;
$$;

create schema storage;
create table storage.buckets (
  id text primary key, name text not null, public boolean,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  metadata jsonb
);
alter table storage.objects enable row level security;

grant usage on schema public, auth, storage to anon, authenticated;
grant all on all tables in schema storage to anon, authenticated;
-- Supabase concede todo por defecto en public; se imita para probar el peor caso.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
