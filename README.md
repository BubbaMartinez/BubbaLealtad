# Lealtad

Aplicación de lealtad para negocios a cero costo. Una sola app web instalable (PWA) para muchos negocios pequeños: cada uno tiene su liga (`/mi-cafe`), su marca, su tarjeta de sellos y sus promociones, y ninguno puede ver los datos de otro.

**Estado:** la base está lista (pasos 1 a 4 de la guía), y la app ya apunta al proyecto de Supabase. Ya se puede entrar con correo o Google (requiere [configuración](docs/04-inicio-de-sesion.md)). El super admin ya puede dar de alta negocios y cada uno tiene su QR de mostrador para imprimir. Todavía no hay pantallas de sellos.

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
3. En el mismo editor ejecuta `supabase/tests/matriz_rls.sql`. Debe terminar con una tabla donde todo dice `OK`. Borra sus propios datos de prueba.
4. Si usas otro proyecto de Supabase, en su configuración de API copia la **URL** y la llave pública (**anon** o **publishable**) en `src/environments/environment.ts` y `src/environments/environment.development.ts`.

> La llave `service_role` (o `secret`) nunca va en este repositorio ni en la app: se salta toda la seguridad.

## Registrar un negocio

1. Entra a la app con tu cuenta y [nómbrala super admin](docs/02-base-de-datos.md#nombrar-al-primer-super-admin) (una sola vez). Después recarga la app.
2. En la portada toca **Administrar negocios** y luego **Dar de alta un negocio**.
3. Al terminar se abre su QR para descargarlo, compartirlo o imprimirlo. También queda en `/su-liga/qr`.

El QR lleva la dirección desde la que abriste la app. Genera el que vas a imprimir desde la dirección definitiva, no desde `localhost`.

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
- [Inicio de sesión: configuración de correo y Google](docs/04-inicio-de-sesion.md)
