# Arquitectura

## Capas

```mermaid
flowchart LR
  P[Pantallas<br/>features/] --> R[Rutas y resolvers<br/>core/resolvers]
  R --> S[Servicios con signals<br/>core/services]
  S --> DB[(Supabase<br/>PostgreSQL + RLS + RPC)]
```

La app habla directo con Supabase usando una llave pública. Por eso **ninguna regla de seguridad vive en Angular**: lo que la app oculta es comodidad; lo que protege los datos está en [la base de datos](02-base-de-datos.md).

## Carpetas

```text
src/app/
├── core/
│   ├── config/      paletas disponibles
│   ├── models/      tipos de datos (camelCase)
│   ├── resolvers/   carga el negocio de /:slug antes de mostrar la página
│   └── services/    Supabase, sesión, negocio actual, tema
├── features/        una carpeta por pantalla
└── shared/          piezas reutilizables
supabase/
├── migrations/      tablas, permisos, funciones e imágenes
└── tests/           matriz de verificación de seguridad
```

Las demás carpetas del documento 02 se crean cuando exista su contenido.

## Qué pasa al abrir `/mi-cafe`

1. `businessSlugResolver` pide a `TenantService` el negocio con ese slug.
2. `ThemeService` pone `data-theme` en `<html>`, el nombre en el título y el color en la barra del navegador.
3. Se muestra la página ya con la marca. Si el negocio no existe o no hay red, aparece un aviso distinto en cada caso.

## Paletas

Los colores están en `src/styles.css`. Cada variable es también una clase de Tailwind: `--color-primary` se usa como `bg-primary` o `text-primary`. Para agregar una paleta hay que tocar tres lugares: ese archivo, `theme-palettes.config.ts` y la restricción `theme_palette_id` de la tabla `businesses` (con una migración nueva).

## Decisiones

| Decisión                                                   | Por qué                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular 22                                                 | Es la versión estable vigente; el documento pide "v19+ (versión estable vigente)". Exige Node 22.22.3 o más nuevo.                                                                                                                                                                                                |
| Tailwind 4, sin `tailwind.config.js`                       | En la versión 4 la configuración vive en el CSS, dentro de `@theme`. Encaja con el cambio de paletas por variables.                                                                                                                                                                                               |
| `environment.development.ts` en vez de `.prod`             | Es la convención actual de Angular: `environment.ts` es producción.                                                                                                                                                                                                                                               |
| Variable extra `--color-accent-contrast`                   | El texto blanco no se lee sobre el coral. Cada paleta define qué color va encima de su acento.                                                                                                                                                                                                                    |
| Los saldos no se guardan en caché                          | El Service Worker solo guarda la app, no las respuestas de Supabase. La estrategia `freshness` mostraría un saldo viejo con red lenta, y en caja eso causa discusiones.                                                                                                                                           |
| Cloudflare Workers en vez de Pages                         | Cloudflare ya recomienda Workers para proyectos nuevos conectados a GitHub. También es gratis y la configuración queda en el repositorio.                                                                                                                                                                         |
| Lector de QR `html5-qrcode`                                | Es el que pide el documento y lee tanto en Android como en iPhone. Se descarga solo al abrir la cámara.                                                                                                                                                                                                           |
| El QR dice `CLIENTE` o `PREMIO` y su código                | Así un solo lector sirve para dar sellos y canjear, y no confunde el QR del mostrador.                                                                                                                                                                                                                            |
| La tarjeta abierta se consulta cada 5 segundos             | El cliente ve llegar sus sellos sin recargar. Se detiene con la página oculta. Supabase Realtime sería más inmediato, pero requiere cambiar la base de datos.                                                                                                                                                     |
| Imágenes con `@jsquash/webp`                               | El documento pide `browser-image-compression`, pero esa librería usa el codificador del navegador y [Safari no crea WebP](https://caniuse.com/mdn-api_htmlcanvaselement_toblob_type_parameter_webp). Esta trae su propio codificador y funciona igual en iPhone y Android. Se descarga solo al elegir una imagen. |
| La imagen de una promoción lleva `?v=`                     | Al cambiarla se guarda en la misma ruta. La versión evita que el teléfono siga mostrando la anterior.                                                                                                                                                                                                             |
| El logo se guarda cuadrado, de 480 px y con fondo blanco   | Se ve igual en la tarjeta, en Mis tarjetas y en el cartel, sobre cualquier paleta y aunque el original sea transparente.                                                                                                                                                                                          |
| WhatsApp y ubicación se escriben como teléfono y dirección | El dueño no tiene que armar ligas. `core/contact-links.ts` las convierte; un teléfono de 10 dígitos se toma como de México.                                                                                                                                                                                       |

## Publicación

La app se publica en Cloudflare cada vez que cambia `main`. La configuración está en `wrangler.jsonc` y los pasos en [05-publicacion.md](05-publicacion.md).
