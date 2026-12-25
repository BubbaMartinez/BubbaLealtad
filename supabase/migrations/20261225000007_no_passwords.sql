-- 007 · Nadie entra con contraseña.
-- La app solo usa correo y Google, pero la API de Supabase también acepta
-- contraseñas y no permite apagar solo eso. Sin esto, alguien podría registrar el
-- correo de un dueño que aún no entra con una contraseña suya: si el dueño tocara
-- la liga que le llega, esa contraseña ya abriría su cuenta y su negocio.

create function private.discard_password()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.encrypted_password := null;
  return new;
end;
$$;

revoke execute on function private.discard_password() from public;

create trigger discard_password
  before insert or update on auth.users
  for each row
  when (new.encrypted_password is not null)
  execute function private.discard_password();

-- Lo que ya existía: borra las contraseñas y cierra las sesiones abiertas con una.
-- Quien entró con correo o Google no lo nota.
update auth.users set encrypted_password = null where encrypted_password is not null;
delete from auth.sessions where id in (
  select session_id from auth.mfa_amr_claims where authentication_method = 'password');
