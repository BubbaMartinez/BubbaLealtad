# Publicación en Cloudflare

Cada cambio que llega a `main` se compila y se publica solo, con HTTPS. HTTPS es obligatorio para instalar la app y para usar la cámara.

## Conectar la cuenta (una sola vez)

`wrangler.jsonc` tiene que estar ya en `main` antes de empezar.

1. Crea una cuenta gratuita en [Cloudflare](https://dash.cloudflare.com/sign-up).
2. En **Workers & Pages** elige **Create application** y luego **GitHub**. Autoriza el acceso al repositorio `BubbaLealtad` y selecciónalo.
3. Configura el proyecto así:

   | Campo          | Valor                                                                  |
   | -------------- | ---------------------------------------------------------------------- |
   | Nombre         | `lealtad` (debe ser igual al `name` de `wrangler.jsonc`, si no, falla) |
   | Rama           | `main`                                                                 |
   | Build command  | `npm run build`                                                        |
   | Deploy command | `npx wrangler deploy` (viene por defecto)                              |

4. Elige **Save and Deploy**. Al terminar tendrás una dirección como `https://lealtad.tu-cuenta.workers.dev`.

Cada pull request recibe además una versión de prueba con su propia dirección. Usa la misma base de datos que la app publicada, así que lo que registres ahí es real. No imprimas un QR generado en esa dirección.

No hacen falta variables de entorno: la URL y la llave pública de Supabase ya están en el código.

## Permitir la dirección nueva en Supabase

En [URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration):

- **Site URL:** la dirección publicada.
- **Redirect URLs:** agrega la dirección publicada seguida de `/**`. Conserva la de `localhost`.

En Google no hay que cambiar nada, porque Google siempre regresa a Supabase.

## Comprobar

1. Abre la dirección en el celular, entra con Google y recarga la página: la sesión debe seguir abierta.
2. Instálala: en Android, menú de Chrome → **Instalar app**; en iPhone, Safari → **Compartir** → **Agregar a inicio**.
