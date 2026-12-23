-- 004 · Imágenes de los negocios (documento 02, sección 5.4).
--   businesses/{business_id}/logo.webp
--   businesses/{business_id}/announcements/{announcement_id}.webp

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-assets', 'business-assets', true, 153600, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create function private.can_manage_asset(p_path text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_business_id uuid;
begin
  if p_path !~ '^businesses/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/(logo|announcements/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})\.webp$' then
    return false;
  end if;
  v_business_id := split_part(p_path, '/', 2)::uuid;
  return private.has_business_role(v_business_id, array['owner'])
     and private.is_operational(v_business_id);
end;
$$;

revoke execute on function private.can_manage_asset(text) from public;
grant execute on function private.can_manage_asset(text) to authenticated;

-- El bucket es público: las imágenes se ven por su URL sin política de lectura.
-- Esta política de SELECT solo sirve para que el dueño pueda reemplazar o borrar.
create policy "El dueño consulta las imágenes de su negocio"
  on storage.objects for select to authenticated
  using (bucket_id = 'business-assets' and private.can_manage_asset(name));
create policy "El dueño sube imágenes de su negocio"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'business-assets' and private.can_manage_asset(name));
create policy "El dueño reemplaza imágenes de su negocio"
  on storage.objects for update to authenticated
  using (bucket_id = 'business-assets' and private.can_manage_asset(name))
  with check (bucket_id = 'business-assets' and private.can_manage_asset(name));
create policy "El dueño elimina imágenes de su negocio"
  on storage.objects for delete to authenticated
  using (bucket_id = 'business-assets' and private.can_manage_asset(name));
