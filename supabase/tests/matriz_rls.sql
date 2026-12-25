-- Matriz de verificación de seguridad (documento 02, paso 4).
-- Simula sesiones de dos negocios (A y B), un tercer dueño invitado, un cajero, una clienta, un super admin
-- y un visitante sin cuenta. Se puede pegar completa en el SQL Editor de Supabase.
-- Crea datos de prueba y los borra al final. Si una prueba falla, termina con error
-- y PostgreSQL deshace todo. Al terminar bien muestra la tabla de resultados.

create temp table matriz (n serial, caso text, esperado text, obtenido text);

-- Ejecuta p_sql como lo haría la app con la sesión de p_user (null = sin cuenta).
-- Devuelve el número de filas afectadas o el mensaje de error.
create function pg_temp.como(p_user uuid, p_sql text) returns text
language plpgsql as $$
declare v_rows bigint; v_out text;
begin
  perform set_config('request.jwt.claims',
    case when p_user is null then '' else json_build_object('sub', p_user)::text end, true);
  if p_user is null then set local role anon; else set local role authenticated; end if;
  begin
    execute p_sql;
    get diagnostics v_rows = row_count;
    v_out := v_rows || ' filas';
  exception when others then
    v_out := case
      when sqlerrm like 'permission denied%' or sqlerrm like '%row-level security%' then 'rechazado'
      else sqlerrm end;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return v_out;
end $$;

-- Igual que como(), pero deshace lo que hizo. Se usa en storage.objects, donde
-- Supabase no permite borrar filas con SQL.
create function pg_temp.ensayo(p_user uuid, p_sql text) returns text
language plpgsql as $$
declare v_out text;
begin
  begin
    v_out := pg_temp.como(p_user, p_sql);
    raise exception 'deshacer';
  exception when raise_exception then null;
  end;
  return v_out;
end $$;

create function pg_temp.prueba(p_caso text, p_user uuid, p_sql text, p_esperado text) returns void
language plpgsql as $$
declare v_out text := case when p_sql like '%storage.objects%'
  then pg_temp.ensayo(p_user, p_sql) else pg_temp.como(p_user, p_sql) end;
begin
  insert into matriz (caso, esperado, obtenido) values (p_caso, p_esperado, v_out);
end $$;

do $matriz$
declare
  dueno_a  constant uuid := '00000000-0000-4000-a000-0000000000a1';
  dueno_b  constant uuid := '00000000-0000-4000-a000-0000000000b1';
  cajero_a constant uuid := '00000000-0000-4000-a000-0000000000a2';
  clienta  constant uuid := '00000000-0000-4000-a000-0000000000c1';
  nuevo    constant uuid := '00000000-0000-4000-a000-0000000000c2';
  dueno_c  constant uuid := '00000000-0000-4000-a000-0000000000d1';
  con_clave constant uuid := '00000000-0000-4000-a000-0000000000d2';
  super    constant uuid := '00000000-0000-4000-a000-0000000000f1';
  neg_a    constant uuid := '00000000-0000-4000-b000-00000000000a';
  neg_b    constant uuid := '00000000-0000-4000-b000-00000000000b';
  qr text; qr_nuevo text; cupon text; cupon_b text; dato text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select id, 'matriz-' || right(id::text, 2) || '@example.com',
         jsonb_build_object('name', 'Prueba ' || right(id::text, 2), 'global_role', 'super_admin')
  from unnest(array[dueno_a, dueno_b, cajero_a, clienta, nuevo, super]) as id;

  select count(*)::text into dato from public.users
    where id in (dueno_a, dueno_b, cajero_a, clienta, nuevo, super) and global_role = 'user';
  insert into matriz (caso, esperado, obtenido)
    values ('Registro crea el perfil e ignora un rol inventado en los metadatos', '6', dato);

  update public.users set global_role = 'super_admin' where id = super;
  select customer_qr_code into qr from public.users where id = clienta;
  select customer_qr_code into qr_nuevo from public.users where id = nuevo;

  -- Alta de negocios
  perform pg_temp.prueba('Super admin da de alta el negocio A', super,
    format($q$insert into public.businesses (id, slug, name, stamps_required, reward_title) values (%L, 'matriz-prueba-a', 'A', 5, 'Café gratis')$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Super admin da de alta el negocio B', super,
    format($q$insert into public.businesses (id, slug, name, stamps_required, reward_title) values (%L, 'matriz-prueba-b', 'B', 3, 'Corte gratis')$q$, neg_b), '1 filas');
  perform pg_temp.prueba('Un usuario común no da de alta negocios', dueno_a,
    $q$insert into public.businesses (slug, name, reward_title) values ('matriz-pirata', 'X', 'X')$q$, 'rechazado');
  perform pg_temp.prueba('Super admin asigna dueños y cajero', super,
    format($q$insert into public.business_memberships (business_id, user_id, role) values (%L, %L, 'owner'), (%L, %L, 'owner'), (%L, %L, 'staff')$q$,
      neg_a, dueno_a, neg_b, dueno_b, neg_a, cajero_a), '3 filas');

  -- Escalamiento de privilegios
  perform pg_temp.prueba('Clienta se vincula como cliente', clienta,
    format('insert into public.business_memberships (business_id, user_id) values (%L, %L)', neg_a, clienta), '1 filas');
  perform pg_temp.prueba('Nadie se nombra dueño a sí mismo', nuevo,
    format($q$insert into public.business_memberships (business_id, user_id, role) values (%L, %L, 'owner')$q$, neg_a, nuevo), 'rechazado');
  perform pg_temp.prueba('Nadie vincula a otra persona', dueno_b,
    format('insert into public.business_memberships (business_id, user_id) values (%L, %L)', neg_b, clienta), 'rechazado');
  perform pg_temp.prueba('Clienta no cambia su propio rol', clienta,
    format($q$update public.business_memberships set role = 'staff' where user_id = %L$q$, clienta), '0 filas');
  perform pg_temp.prueba('Dueño A no nombra a otro dueño', dueno_a,
    format($q$update public.business_memberships set role = 'owner' where user_id = %L$q$, clienta), 'rechazado');
  perform pg_temp.prueba('Dueño B no toca membresías de A', dueno_b,
    format($q$update public.business_memberships set role = 'staff' where business_id = %L$q$, neg_a), '0 filas');
  perform pg_temp.prueba('Nadie se vuelve super admin', clienta,
    format($q$update public.users set global_role = 'super_admin' where id = %L$q$, clienta), 'rechazado');

  -- Sellos y premios
  perform pg_temp.prueba('Dueño B no da sellos en A', dueno_b,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr), 'not_business_operator');
  perform pg_temp.prueba('Clienta no se da sellos con la función', clienta,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr), 'not_business_operator');
  perform pg_temp.prueba('Visitante sin cuenta no da sellos', null,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr), 'rechazado');
  perform pg_temp.prueba('No se dan sellos negativos', dueno_a,
    format('select public.grant_stamps(%L, %L, -3)', neg_a, qr), 'invalid_stamp_count');
  perform pg_temp.prueba('Código de cliente inexistente', dueno_a,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, 'NO-EXISTE'), 'customer_not_found');
  perform pg_temp.prueba('Dueño A da 7 sellos (meta 5), con guion y minúsculas', dueno_a,
    format('select public.grant_stamps(%L, %L, 7)', neg_a, lower(left(qr, 4) || '-' || right(qr, 4))), '1 filas');
  select format('%s sellos, %s premio', current_stamps,
      (select count(*) from public.rewards where user_id = clienta and business_id = neg_a))
    into dato from public.loyalty_cards where user_id = clienta and business_id = neg_a;
  insert into matriz (caso, esperado, obtenido)
    values ('Se emite 1 premio y sobran 2 sellos', '2 sellos, 1 premio', dato);
  perform pg_temp.prueba('Cajero A da un sello a un cliente nuevo y lo vincula', cajero_a,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr_nuevo), '1 filas');
  perform pg_temp.prueba('Dueño B da 3 sellos a la misma clienta en B', dueno_b,
    format('select public.grant_stamps(%L, %L, 3)', neg_b, qr), '1 filas');
  select format('A=%s B=%s',
      (select current_stamps from public.loyalty_cards where user_id = clienta and business_id = neg_a),
      (select current_stamps from public.loyalty_cards where user_id = clienta and business_id = neg_b)) into dato;
  insert into matriz (caso, esperado, obtenido)
    values ('Los saldos de A y B no se mezclan', 'A=2 B=0', dato);

  -- Escritura directa, como desde DevTools
  perform pg_temp.prueba('Clienta no edita su contador', clienta,
    'update public.loyalty_cards set current_stamps = 99', 'rechazado');
  perform pg_temp.prueba('Dueño A no edita contadores a mano', dueno_a,
    'update public.loyalty_cards set current_stamps = 99', 'rechazado');
  perform pg_temp.prueba('Nadie borra el historial de sellos', dueno_a,
    'delete from public.stamp_transactions', 'rechazado');
  perform pg_temp.prueba('Nadie inventa un premio', clienta,
    format($q$insert into public.rewards (business_id, user_id, reward_title) values (%L, %L, 'X')$q$, neg_a, clienta), 'rechazado');

  -- Lectura cruzada
  perform pg_temp.prueba('Dueño B no lee tarjetas de A', dueno_b,
    format('select 1 from public.loyalty_cards where business_id = %L', neg_a), '0 filas');
  perform pg_temp.prueba('Dueño B no lee historial de A', dueno_b,
    format('select 1 from public.stamp_transactions where business_id = %L', neg_a), '0 filas');
  perform pg_temp.prueba('Dueño B no lee premios de A', dueno_b,
    format('select 1 from public.rewards where business_id = %L', neg_a), '0 filas');
  perform pg_temp.prueba('Dueño B no lee membresías de A', dueno_b,
    format('select 1 from public.business_memberships where business_id = %L', neg_a), '0 filas');
  perform pg_temp.prueba('Dueño B no busca clientes de A', dueno_b,
    format('select * from public.search_customers(%L)', neg_a), 'not_business_operator');
  perform pg_temp.prueba('Dueño A sí lee las tarjetas de A', dueno_a,
    format('select 1 from public.loyalty_cards where business_id = %L', neg_a), '2 filas');
  perform pg_temp.prueba('Dueño A busca a sus clientes', dueno_a,
    format('select * from public.search_customers(%L, %L)', neg_a, 'prueba c'), '2 filas');
  perform pg_temp.prueba('Dueño A no lee el correo de sus clientes', dueno_a,
    format('select email_or_phone from public.users where id = %L', clienta), '0 filas');
  perform pg_temp.prueba('Otro cliente no lee tarjetas ajenas', nuevo,
    format('select 1 from public.loyalty_cards where user_id = %L', clienta), '0 filas');
  perform pg_temp.prueba('Clienta lee sus tarjetas de ambos negocios', clienta,
    'select 1 from public.loyalty_cards', '2 filas');
  perform pg_temp.prueba('Visitante sin cuenta no lee usuarios', null,
    'select 1 from public.users', 'rechazado');
  perform pg_temp.prueba('Super admin lee tarjetas de ambos negocios', super,
    format('select 1 from public.loyalty_cards where business_id in (%L, %L)', neg_a, neg_b), '3 filas');

  -- Canje
  select redeem_code into cupon from public.rewards where user_id = clienta and business_id = neg_a;
  select redeem_code into cupon_b from public.rewards where user_id = clienta and business_id = neg_b;
  perform pg_temp.prueba('Premio de A no se canjea en B', dueno_b,
    format('select public.redeem_reward(%L, %L)', neg_b, cupon), 'reward_from_other_business');
  perform pg_temp.prueba('Dueño B no canjea dentro de A', dueno_b,
    format('select public.redeem_reward(%L, %L)', neg_a, cupon), 'not_business_operator');
  perform pg_temp.prueba('Clienta no canjea su propio premio', clienta,
    format('select public.redeem_reward(%L, %L)', neg_a, cupon), 'not_business_operator');
  perform pg_temp.prueba('Dueño A canjea el premio', dueno_a,
    format('select public.redeem_reward(%L, %L)', neg_a, cupon), '1 filas');
  perform pg_temp.prueba('El mismo premio no se canjea dos veces', dueno_a,
    format('select public.redeem_reward(%L, %L)', neg_a, cupon), 'reward_already_redeemed');
  perform pg_temp.prueba('Cupón inexistente', dueno_a,
    format('select public.redeem_reward(%L, %L)', neg_a, 'NOEXISTE1'), 'reward_not_found');

  -- Métricas
  perform pg_temp.prueba('Dueño A ve sus métricas: 2 clientes, 8 sellos, 1 premio canjeado', dueno_a,
    format($q$select 1 where public.business_metrics(%L, now() - interval '1 hour', now() - interval '1 day')
      = '{"customers": 2, "stamps_today": 8, "stamps_month": 8, "rewards_available": 0, "rewards_redeemed": 1}'$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Los sellos de antes de hoy cuentan solo en el mes', dueno_a,
    format($q$select 1 from public.business_metrics(%L, now() + interval '1 hour', now() - interval '1 day') m
      where m ->> 'stamps_today' = '0' and m ->> 'stamps_month' = '8'$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Dueño B no ve las métricas de A', dueno_b,
    format('select public.business_metrics(%L, now(), now())', neg_a), 'not_business_owner');
  perform pg_temp.prueba('El cajero no ve las métricas', cajero_a,
    format('select public.business_metrics(%L, now(), now())', neg_a), 'not_business_owner');
  perform pg_temp.prueba('Visitante sin cuenta no ve métricas', null,
    format('select public.business_metrics(%L, now(), now())', neg_a), 'rechazado');
  perform pg_temp.prueba('Super admin ve las métricas de A', super,
    format('select public.business_metrics(%L, now(), now())', neg_a), '1 filas');
  perform pg_temp.prueba('Super admin ve el uso global', super,
    $q$select 1 from public.platform_metrics() m where (m ->> 'customers')::int >= 2
      and (m ->> 'stamps_30_days')::int >= 11 and (m ->> 'database_bytes')::bigint > 0$q$, '1 filas');
  perform pg_temp.prueba('Un dueño no ve el uso global', dueno_a,
    'select public.platform_metrics()', 'not_super_admin');

  -- Marca y plan
  perform pg_temp.prueba('Visitante lee la marca pública', null,
    format('select name, theme_palette_id from public.businesses where id = %L', neg_a), '1 filas');
  perform pg_temp.prueba('Visitante no lee la vigencia del plan', null,
    'select plan_expires_at from public.businesses', 'rechazado');
  perform pg_temp.prueba('Dueño A cambia su paleta', dueno_a,
    format($q$update public.businesses set theme_palette_id = 'terracota' where id = %L$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Dueño A guarda su marca, premio y datos', dueno_a,
    format($q$update public.businesses set name = 'A', slogan = 'Hola', opening_hours = 'L a V',
      logo_url = 'https://example.com/logo.webp', whatsapp_link = 'https://wa.me/525512345678',
      location_url = 'https://maps.app.goo.gl/x', theme_palette_id = 'terracota',
      stamps_required = stamps_required, reward_title = reward_title, reward_description = 'Uno'
      where id = %L returning id$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Dueño B no cambia la marca de A', dueno_b,
    format($q$update public.businesses set name = 'Hackeado' where id = %L$q$, neg_a), '0 filas');
  perform pg_temp.prueba('Dueño A no cambia su plan', dueno_a,
    format($q$update public.businesses set plan_status = 'active' where id = %L$q$, neg_a), 'plan_change_forbidden');
  perform pg_temp.prueba('Dueño A no extiende su vigencia', dueno_a,
    format($q$update public.businesses set plan_expires_at = now() + interval '1 year' where id = %L$q$, neg_a), 'plan_change_forbidden');
  perform pg_temp.prueba('Dueño A solo ve su propio plan', dueno_a,
    'select * from public.business_plans()', '1 filas');

  -- Avisos
  perform pg_temp.prueba('Dueño A publica un aviso vigente, uno vencido y uno pausado', dueno_a,
    format($q$insert into public.announcements (business_id, title, body, expires_at, is_active) values
      (%1$L, 'Vigente', '', null, true), (%1$L, 'Vencido', '', now() - interval '1 day', true), (%1$L, 'Pausado', '', null, false)$q$, neg_a), '3 filas');
  perform pg_temp.prueba('Visitante solo ve el aviso vigente', null,
    format('select 1 from public.announcements where business_id = %L', neg_a), '1 filas');
  perform pg_temp.prueba('Dueño A ve los tres', dueno_a,
    format('select 1 from public.announcements where business_id = %L', neg_a), '3 filas');
  perform pg_temp.prueba('Dueño B no publica en A', dueno_b,
    format($q$insert into public.announcements (business_id, title, body) values (%L, 'X', '')$q$, neg_a), 'rechazado');
  perform pg_temp.prueba('Dueño B no borra avisos de A', dueno_b,
    format('delete from public.announcements where business_id = %L', neg_a), '0 filas');

  -- Imágenes
  perform pg_temp.prueba('Dueño A sube su logo', dueno_a,
    format($q$insert into storage.objects (bucket_id, name) values ('business-assets', 'businesses/%s/logo.webp')$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Dueño B no sube a la carpeta de A', dueno_b,
    format($q$insert into storage.objects (bucket_id, name) values ('business-assets', 'businesses/%s/logo.webp')$q$, neg_a), 'rechazado');
  perform pg_temp.prueba('No se suben archivos fuera de la estructura', dueno_a,
    format($q$insert into storage.objects (bucket_id, name) values ('business-assets', 'businesses/%s/otro.html')$q$, neg_a), 'rechazado');

  -- Suspensión
  perform pg_temp.prueba('Super admin suspende A', super,
    format($q$update public.businesses set plan_status = 'suspended' where id = %L$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Suspendido: no da sellos', dueno_a,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr), 'business_suspended');
  perform pg_temp.prueba('Suspendido: no canjea premios', dueno_a,
    format('select public.redeem_reward(%L, %L)', neg_a, cupon), 'business_suspended');
  perform pg_temp.prueba('Suspendido: no edita su marca', dueno_a,
    format($q$update public.businesses set name = 'X' where id = %L$q$, neg_a), '0 filas');
  perform pg_temp.prueba('Suspendido: no publica avisos', dueno_a,
    format($q$insert into public.announcements (business_id, title, body) values (%L, 'X', '')$q$, neg_a), 'rechazado');
  perform pg_temp.prueba('Suspendido: conserva y puede leer sus datos', dueno_a,
    format('select 1 from public.loyalty_cards where business_id = %L', neg_a), '2 filas');
  perform pg_temp.prueba('B sigue operando', dueno_b,
    format('select public.redeem_reward(%L, %L)', neg_b, cupon_b), '1 filas');
  perform pg_temp.prueba('Suspendido: el dueño conserva sus métricas', dueno_a,
    format('select public.business_metrics(%L, now(), now())', neg_a), '1 filas');
  perform pg_temp.prueba('Super admin reactiva A con nueva vigencia', super,
    format($q$update public.businesses set plan_status = 'active', plan_expires_at = now() + interval '30 days'
      where id = %L returning id$q$, neg_a), '1 filas');
  perform pg_temp.prueba('Dueño A ve su nueva vigencia', dueno_a,
    $q$select 1 from public.business_plans() where plan_status = 'active' and plan_expires_at > now()$q$, '1 filas');
  perform pg_temp.prueba('Reactivado: vuelve a dar sellos', dueno_a,
    format('select public.grant_stamps(%L, %L, 1)', neg_a, qr), '1 filas');

  -- Alta con dueño por correo
  perform pg_temp.prueba('Un dueño no da de alta negocios con la función', dueno_a,
    $q$select public.create_business('matriz-prueba-c', 'C', 'x@example.com', 'terracota', 5, 'X')$q$, 'not_super_admin');
  perform pg_temp.prueba('Visitante sin cuenta no da de alta negocios', null,
    $q$select public.create_business('matriz-prueba-c', 'C', 'x@example.com', 'terracota', 5, 'X')$q$, 'rechazado');
  perform pg_temp.prueba('Un dueño no lee la lista global de negocios', dueno_a,
    'select * from public.list_businesses()', 'not_super_admin');
  perform pg_temp.prueba('Nadie lee las invitaciones pendientes', super,
    'select 1 from private.owner_invitations', 'rechazado');
  perform pg_temp.prueba('No se da de alta con un correo mal escrito', super,
    $q$select public.create_business('matriz-prueba-c', 'C', 'sin-arroba', 'terracota', 5, 'X')$q$, 'invalid_owner_email');
  perform pg_temp.prueba('Super admin da de alta C; su dueño aún no tiene cuenta', super,
    $q$select public.create_business('matriz-prueba-c', 'C', ' Matriz-D1@Example.com ', 'terracota', 5, 'X')$q$, '1 filas');
  insert into auth.users (id, email) values (dueno_c, 'matriz-d1@example.com');
  select count(*)::text into dato from public.business_memberships where user_id = dueno_c;
  insert into matriz (caso, esperado, obtenido)
    values ('Registrarse sin confirmar el correo no da el negocio', '0', dato);
  update auth.users set email_confirmed_at = now() where id = dueno_c;
  select string_agg(b.slug || ' ' || m.role, ', ') into dato
    from public.business_memberships m join public.businesses b on b.id = m.business_id where m.user_id = dueno_c;
  insert into matriz (caso, esperado, obtenido)
    values ('Al confirmar su correo queda como dueño de C', 'matriz-prueba-c owner', dato);
  perform pg_temp.prueba('Super admin da de alta D con un dueño que ya tiene cuenta', super,
    $q$select public.create_business('matriz-prueba-d', 'D', 'matriz-d1@example.com', 'terracota', 5, 'X')$q$, '1 filas');
  select string_agg(b.slug || ' ' || m.role, ', ' order by b.slug) into dato
    from public.business_memberships m join public.businesses b on b.id = m.business_id where m.user_id = dueno_c;
  insert into matriz (caso, esperado, obtenido)
    values ('Queda vinculado en el acto', 'matriz-prueba-c owner, matriz-prueba-d owner', dato);
  perform pg_temp.prueba('Super admin ve la lista con el correo del dueño', super,
    $q$select 1 from public.list_businesses() where slug like 'matriz-prueba-%' and owner_email = 'matriz-d1@example.com' and not owner_pending$q$, '2 filas');

  insert into auth.users (id, email, encrypted_password) values (con_clave, 'matriz-d2@example.com', 'x');
  update auth.users set encrypted_password = 'y' where id = con_clave;
  select count(*)::text into dato from auth.users where id = con_clave and encrypted_password is not null;
  insert into matriz (caso, esperado, obtenido)
    values ('Ninguna cuenta conserva una contraseña', '0', dato);

  select count(*)::text into dato from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
  insert into matriz (caso, esperado, obtenido)
    values ('Tablas de public sin RLS', '0', dato);

  if exists (select 1 from matriz where obtenido is distinct from esperado) then
    raise exception 'Fallaron pruebas: %', (
      select string_agg(format('%s [esperado: %s, obtenido: %s]', caso, esperado, obtenido), '; ')
      from matriz where obtenido is distinct from esperado);
  end if;
end $matriz$;

-- Limpieza de los datos de prueba
delete from public.businesses where slug like 'matriz-prueba-_';
delete from auth.users where id::text like '00000000-0000-4000-a000-0000000000%';

select n, caso, esperado, obtenido, 'OK' as resultado from matriz order by n;
