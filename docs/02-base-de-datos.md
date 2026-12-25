# Base de datos y seguridad

El SQL vive en `supabase/migrations/` y es la única fuente; aquí se explica. Un cambio posterior se hace con un archivo nuevo, no editando uno que ya se ejecutó.

| Archivo             | Contenido                                                             |
| ------------------- | --------------------------------------------------------------------- |
| `…01_tables`        | Las 7 tablas, índices y el trigger que crea el perfil al registrarse  |
| `…02_rls`           | Permisos por operación y columna, y políticas por fila                |
| `…03_rpc_functions` | `grant_stamps`, `redeem_reward`, `search_customers`, `business_plans` |
| `…04_storage`       | Bucket `business-assets` (solo WebP, 150 KB) y quién puede subir      |
| `…05_onboarding`    | `create_business`, `list_businesses` e invitaciones de dueños         |
| `…06_metrics`       | `business_metrics` y `platform_metrics`                               |
| `…07_no_passwords`  | Descarta toda contraseña: solo se entra con correo o Google           |

## Diagrama

```mermaid
erDiagram
  users ||--o{ business_memberships : tiene
  businesses ||--o{ business_memberships : tiene
  users ||--o{ loyalty_cards : acumula
  businesses ||--o{ loyalty_cards : emite
  users ||--o{ stamp_transactions : recibe
  businesses ||--o{ stamp_transactions : registra
  users ||--o{ rewards : gana
  businesses ||--o{ rewards : emite
  businesses ||--o{ announcements : publica
```

## Quién puede hacer qué

| Tabla                  | Visitante        | Cliente                        | Dueño (solo su negocio)                                  | Super admin |
| ---------------------- | ---------------- | ------------------------------ | -------------------------------------------------------- | ----------- |
| `businesses`           | Lee la marca     | Lee la marca                   | Edita marca y reglas; no su plan ni su slug              | Todo        |
| `users`                | Nada             | Su perfil; edita su nombre     | Nombre y código de sus clientes con `search_customers()` | Lee todos   |
| `business_memberships` | Nada             | Las suyas; se une como cliente | Lee; cambia entre cliente y cajero                       | Todo        |
| `loyalty_cards`        | Nada             | Lee las suyas                  | Lee                                                      | Lee         |
| `stamp_transactions`   | Nada             | Lee las suyas                  | Lee                                                      | Lee         |
| `rewards`              | Nada             | Lee los suyos                  | Lee                                                      | Lee         |
| `announcements`        | Lee los vigentes | Lee los vigentes               | Todo                                                     | Lee todos   |

Un negocio suspendido conserva y puede leer sus datos, pero no da sellos, no canjea y no edita. La fecha `plan_expires_at` es informativa: al vencer, el super admin decide si suspende.

El cajero (`staff`) puede dar sellos, canjear y buscar clientes; no ve métricas ni historial.

## Funciones

**`grant_stamps(p_business_id, p_customer_qr, p_stamps_to_add, p_note)`** suma de 1 a 20 sellos, vincula al cliente si es su primera visita y emite un premio por cada meta completa. Los sellos que sobran se conservan.

**`redeem_reward(p_business_id, p_redeem_code)`** canjea un cupón una sola vez.

**`create_business(...)`** da de alta un negocio con 14 días de prueba y vincula a su dueño por correo. Solo para el super admin.

**`list_businesses()`** devuelve todos los negocios con el correo de su dueño. Solo para el super admin.

**`business_metrics(p_business_id, p_day_start, p_month_start)`** devuelve clientes, sellos de hoy y del mes, y premios por canjear y canjeados. Solo para el dueño y el super admin. La app manda el inicio del día y del mes porque la base de datos trabaja en UTC.

**`platform_metrics()`** devuelve el uso de toda la plataforma y el espacio ocupado en la base de datos y en imágenes. Solo para el super admin.

Suspender y reactivar no usa una función: el super admin actualiza `plan_status` y `plan_expires_at` en `businesses`, y las políticas lo permiten solo a él.

Si el dueño aún no tiene cuenta, su invitación espera en `private.owner_invitations`, que la API no puede leer. Se convierte en dueño al entrar por primera vez, y solo con el correo ya confirmado: Supabase crea la cuenta antes de comprobarlo, así que de otro modo cualquiera podría registrarse con el correo ajeno.

Los códigos se aceptan con o sin guion y en minúsculas. La app debe traducir estos errores:

| `error.message`              | Significado                                           |
| ---------------------------- | ----------------------------------------------------- |
| `not_business_operator`      | No es dueño ni cajero de este negocio                 |
| `business_suspended`         | El negocio está suspendido                            |
| `invalid_stamp_count`        | La cantidad no está entre 1 y 20                      |
| `customer_not_found`         | El código de cliente no existe                        |
| `reward_not_found`           | El código de cupón no existe                          |
| `reward_from_other_business` | El cupón es de otro negocio                           |
| `reward_already_redeemed`    | Ya se canjeó; `error.details` trae la fecha del canje |
| `not_business_owner`         | Solo el dueño o el super admin ven esos totales       |
| `not_super_admin`            | Solo el super admin puede usar esa función            |
| `invalid_owner_email`        | El correo del dueño está incompleto                   |
| `plan_change_forbidden`      | Un dueño intentó cambiar su plan o su slug            |

## Ajustes respecto al documento 02

- **El dueño no lee la tabla `users`.** RLS filtra filas, no columnas, así que también vería correos. `search_customers()` entrega solo nombre, código y sellos.
- **`plan_expires_at` no es público.** Por eso `select('*')` sobre `businesses` falla: hay que nombrar las columnas.
- **Columnas agregadas:** `slogan`, `opening_hours` y `location_url` (RF-16), `is_featured` en avisos (RF-08).
- **El dueño no puede nombrar a otro dueño**, solo cajeros. Eso queda para el super admin.
- **El dueño no puede cambiar su slug**, porque los QR impresos dejarían de funcionar.

## Nombrar al primer super admin

Después de que esa persona se registre, en el SQL Editor:

```sql
update public.users set global_role = 'super_admin' where email_or_phone = 'correo@ejemplo.com';
```

## Pruebas

`supabase/tests/matriz_rls.sql` simula dos negocios, un dueño invitado, un cajero, dos clientes, un super admin y un visitante. GitHub la ejecuta en cada cambio junto con una prueba de dos cajas canjeando el mismo cupón a la vez. Esa ejecución usa un PostgreSQL normal con una imitación mínima de Supabase (`supabase_stub.sql`), así que hay que correr la matriz una vez en el proyecto real.
