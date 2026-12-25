# Auditoría de seguridad, celulares y velocidad

Fecha: 2026-12-25. Corresponde al paso 8 del documento 02. Se hizo con la app compilada para producción, el servidor local de Cloudflare (`wrangler dev`), PostgreSQL, PostgREST y la misma versión de Supabase Auth que usa el proyecto (v2.200.0), con datos inventados.

## Resultado de Lighthouse

Emulación de celular con red 4G lenta, mediana de 3 corridas por página:

| Página pública       | Rendimiento | Accesibilidad | Buenas prácticas | SEO | Contenido principal visible |
| -------------------- | ----------- | ------------- | ---------------- | --- | --------------------------- |
| `/`                  | 97          | 100           | 100              | 100 | 2.1 s                       |
| `/login`             | 100         | 100           | 100              | 100 | 0.8 s                       |
| `/mi-negocio`        | 100         | 100           | 100              | 100 | 0.8 s                       |
| `/mi-negocio/promos` | 96          | 100           | 100              | 100 | 2.7 s                       |

La meta era 90 o más. Son mediciones locales: hay que repetirlas en la dirección publicada. La portada y las promociones pasan de los 2 segundos que pide el documento 01 con esa red. Lighthouse ya no califica PWA; se comprobó aparte que el Service Worker se activa y que la app abre sin conexión.

## Defectos corregidos

| Defecto                                                                                                                                                      | Gravedad | Corrección                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------- |
| Alguien podía registrar por la API el correo de un dueño nuevo con una contraseña. Si el dueño tocaba la liga que le llegaba, esa contraseña abría su cuenta | Alta     | Migración 007: la base de datos descarta toda contraseña. La app nunca las usa                           |
| No había política de contenido completa, así que un código inyectado podría cargar o enviar datos a cualquier sitio                                          | Media    | `public/_headers` solo permite la propia app y Supabase; también exige HTTPS y limita la cámara a la app |
| Un correo o nombre largo sin espacios ensanchaba la pantalla en celulares chicos                                                                             | Baja     | El texto se corta dentro de su tarjeta                                                                   |
| Los lectores de pantalla recibían mal la cuadrícula de sellos                                                                                                | Baja     | Ahora se anuncia como una sola imagen: "3 de 10 sellos"                                                  |
| La liga del cartel QR era difícil de tocar y faltaba `robots.txt`                                                                                            | Baja     | Área más alta y archivo agregado                                                                         |

## Qué se comprobó

- **Aislamiento entre negocios:** 92 pruebas de `matriz_rls.sql` y dos cajas canjeando el mismo cupón a la vez.
- **Proyecto real de Supabase, solo lectura y sin cuenta:** no entrega usuarios, tarjetas, sellos, premios ni membresías, ni deja llamar a las funciones de administración.
- **Dependencias y secretos:** `npm audit` sin vulnerabilidades; ninguna llave secreta en el historial del repositorio.
- **Pantallas:** todas las de cliente, dueño y super admin a 320 y 412 px, con las 6 paletas y textos muy largos, revisadas con axe (WCAG 2.2 AA) sin fallas.
- **Recorrido con la nueva política de contenido:** abrir sesión desde la liga del correo, subir logo y foto, generar el cartel, leer un QR con la cámara simulada y dar un sello.

## Pendiente

- Probar en un iPhone y un Android reales. Aquí solo se usó Chromium, no Safari.
- Google no se pudo probar localmente.
- Falta el aviso que explica cómo instalar la app en iPhone, que pide el documento 02.
- Falta un aviso de privacidad, porque la app guarda nombres y correos.
