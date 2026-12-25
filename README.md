# Lealtad

Aplicación de lealtad para negocios a cero costo. Una sola app web instalable (PWA) para muchos negocios pequeños: cada uno tiene su liga (`/mi-cafe`), su marca, su tarjeta de sellos y sus promociones, y ninguno puede ver los datos de otro.

**Estado:** la base está lista (pasos 1 a 4 de la guía), y la app ya apunta al proyecto de Supabase. Ya se puede entrar con correo o Google (requiere [configuración](docs/04-inicio-de-sesion.md)). El super admin ya puede dar de alta negocios y cada uno tiene su QR de mostrador para imprimir. El dueño da sellos con la cámara o buscando al cliente, y el cliente ve sus tarjetas. El dueño también canjea los premios y publica promociones y avisos, y edita su marca, su premio y sus datos.

## Qué necesitas

- Node.js 22.22.3 o más nuevo de la versión 22, o 24.15 en adelante de la 24 (`node -v`). Node 20 ya no funciona con Angular 22.
- Git.
- Una cuenta gratuita de [Supabase](https://supabase.com).

## Abrir la app en tu computadora

```bash
git clone https://github.com/BubbaMartinez/BubbaLealtad.git
cd BubbaLealtad
npm install
npm start
```

Abre <http://localhost:4200>. Verás la portada de la app.

## Conectar Supabase (una sola vez)

1. En Supabase crea un proyecto con el plan Free.
2. Abre **SQL Editor** y ejecuta, en este orden, el contenido completo de cada archivo de `supabase/migrations/`:
   1. `20261223000001_tables.sql`
   2. `20261223000002_rls.sql`
   3. `20261223000003_rpc_functions.sql`
   4. `20261223000004_storage.sql`
   5. `20261223000005_onboarding.sql`
   6. `20261224000006_metrics.sql`
   7. `20261225000007_no_passwords.sql`
3. En el mismo editor ejecuta `supabase/tests/matriz_rls.sql`. Debe terminar con una tabla donde todo dice `OK`. Borra sus propios datos de prueba.
4. Si usas otro proyecto de Supabase, en su configuración de API copia la **URL** y la llave pública (**anon** o **publishable**) en `src/environments/environment.ts` y `src/environments/environment.development.ts`.

> La llave `service_role` (o `secret`) nunca va en este repositorio ni en la app: se salta toda la seguridad.

## Registrar un negocio

1. Entra a la app con tu cuenta y [nómbrala super admin](docs/02-base-de-datos.md#nombrar-al-primer-super-admin) (una sola vez). Después recarga la app.
2. En la portada toca **Administrar negocios** y luego **Dar de alta un negocio**.
3. Al terminar se abre su QR para descargarlo, compartirlo o imprimirlo. También queda en `/su-liga/qr`.

El QR lleva la dirección desde la que abriste la app. Genera el que vas a imprimir desde la dirección definitiva, no desde `localhost`.

## Dar sellos

1. El cliente escanea el QR del mostrador y entra. Queda vinculado al negocio y ve su tarjeta con su QR personal.
2. El dueño abre la app con su correo, toca **Sellos y premios** y luego **Escanear QR del cliente o premio**. También puede buscarlo por nombre o código.
3. Elige cuántos sellos y confirma. La tarjeta del cliente se actualiza sola en unos segundos.

Solo el dueño o un cajero pueden dar sellos. El super admin no puede, salvo en los negocios donde también es dueño.

## Canjear un premio

1. El cliente abre su tarjeta y toca **Usar mi premio**. Aparece el QR de su cupón.
2. El dueño lo escanea con el mismo botón que usa para dar sellos, o escribe el código.
3. Revisa el premio y toca **Confirmar canje**. Cada cupón sirve una sola vez y solo en su negocio.

## Publicar promociones y avisos

1. El dueño toca **Promociones y avisos** en su inicio y luego **Publicar**. La imagen y el último día son opcionales.
2. Sus clientes las ven en su tarjeta y en `/su-liga/promos`: primero las destacadas y luego las más recientes. Las vencidas dejan de mostrarse solas.
3. Desde la lista puede editarlas, pausarlas, destacarlas, eliminarlas o compartirlas por WhatsApp.

Solo el dueño puede publicar; un cajero no.

## Cambiar la marca y los datos

1. El dueño toca **Marca y datos** en su inicio (`/su-liga/admin/marca`).
2. Sube y recorta su logo, elige colores, cambia la meta de sellos y el premio, y escribe su horario, WhatsApp y ubicación.
3. Al guardar, sus clientes lo ven la próxima vez que abran la tarjeta. El QR impreso sigue funcionando, pero conviene reimprimir el cartel si cambió el nombre, el logo o el premio.

La liga del negocio no se puede cambiar ahí, porque va dentro del QR.

## Suspender un negocio y ver totales

- **Super admin:** en **Administrar negocios**, el botón **Plan y totales** de cada negocio permite suspenderlo, reactivarlo y cambiar su vigencia. La suspensión es inmediata y conserva los datos. La fecha de vencimiento es un recordatorio: no suspende sola.
- **Resumen de la plataforma** muestra los negocios por vencer, el uso total y cuánto espacio queda en el plan gratuito de Supabase.
- **Dueño:** en **Resumen y plan** ve sus clientes, sellos de hoy y del mes, premios y vigencia.

## Comandos

| Comando           | Para qué sirve                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `npm start`       | Abre la app en modo desarrollo                                                             |
| `npm run lint`    | Revisa la calidad del código                                                               |
| `npm test`        | Ejecuta las pruebas de la app                                                              |
| `npm run build`   | Genera la versión de producción en `dist/loyalty-pwa/browser`                              |
| `npm run test:db` | Prueba la seguridad en un PostgreSQL local vacío (opcional; GitHub lo hace en cada cambio) |

## Documentación

- [Arquitectura y decisiones](docs/01-arquitectura.md)
- [Base de datos y seguridad](docs/02-base-de-datos.md)
- [Bitácora](docs/03-bitacora.md)
- [Publicación en Cloudflare](docs/05-publicacion.md)
- [Auditoría de seguridad, celulares y velocidad](docs/06-auditoria.md)
- [Inicio de sesión: configuración de correo y Google](docs/04-inicio-de-sesion.md)
