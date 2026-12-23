# Inicio de sesión

Se entra con correo (sin contraseña) o con Google. La primera vez se pide el nombre, porque es lo que ve el negocio en el mostrador. Al terminar, la persona regresa al negocio donde estaba (`/login?returnUrl=/mi-cafe`).

Teléfono con PIN queda fuera por ahora: el documento 01 lo menciona, el 02 no, y se puede agregar después.

## Configuración en Supabase

### 1. Direcciones permitidas (necesario para ambos)

En [Authentication → URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration):

- **Site URL:** `http://localhost:4200` por ahora; la dirección real cuando la app esté publicada.
- **Redirect URLs:** agrega `http://localhost:4200/**`. Al publicar, agrega también `https://tu-dominio/**`.

### 2. Google

1. En [Google Cloud](https://console.cloud.google.com/auth/clients) crea un proyecto y completa **Branding** y **Audience** (tipo externo).
2. En **Data Access** agrega `openid` y conserva los permisos de correo y perfil.
3. En **Clients** crea un cliente de tipo **Web application** con:
   - **Authorized JavaScript origins:** `http://localhost:4200`
   - **Authorized redirect URIs:** `https://skoylsqvtarlbnecpydp.supabase.co/auth/v1/callback`
4. Copia el Client ID y el Client Secret en Supabase, en **Authentication → Providers → Google**, y actívalo.

El Client Secret solo se pega en Supabase. Nunca va en este repositorio.

### 3. Correo

Sin configurar nada, Supabase **solo envía correos a los miembros de tu equipo en Supabase, y máximo 2 por hora**. Sirve para que tú lo pruebes, no para clientes.

Antes del piloto hay que conectar un servicio de correo propio en [Authentication → SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Al hacerlo el límite inicial sube a 30 por hora y se pueden editar las plantillas. Entonces conviene agregar el código a las plantillas **Magic link** y **Confirm sign up**:

```html
<p>Tu código para entrar es: <strong>{{ .Token }}</strong></p>
```

El código importa sobre todo en iPhone: el enlace del correo se abre en Safari, y la app instalada en la pantalla de inicio no comparte esa sesión. Escribiendo el código se entra dentro de la app.

## Cómo está hecho

- `AuthService` guarda la sesión y el perfil en signals. `userId` es `undefined` mientras se averigua, y `null` cuando no hay sesión.
- La sesión que llega en el enlace la recoge el propio cliente de Supabase al cargar `/login`.
- `returnUrl` solo acepta rutas de la app, para que nadie use la liga de entrada para mandar a otro sitio.
- Los permisos no dependen de esta pantalla: los aplica [la base de datos](02-base-de-datos.md).
- Los guards (`authGuard`, `superAdminGuard`...) se agregan junto con las pantallas que protegen.
