# Changelog

## 0.2.0 — Fase A: módulos, ajustes y perfiles de rendimiento
- `app.js` dividido en módulos ES: `main`, `engine`, `camera`, `capture`, `ui`, `settings`, `perf`.
- Ajustes persistentes (`localStorage`, una clave, con try/catch): carrete, Live y fecha. Valores por defecto como en 0.1.0.
- Perfiles de rendimiento alto/medio/bajo (resolución del visor, fps y bitrate del clip) con degradación automática si baja la fluidez. Pruebas: `?profile=low|medium|high` fija el perfil; `?debug=1` muestra FPS (tocar el overlay cambia de perfil).
- Un solo bucle de render, que dibuja solo cuando hay un frame nuevo (`requestVideoFrameCallback`, con respaldo). Fotos subidas a 24 fps de grano.
- Foto capturada dentro del mismo frame del render y a resolución nativa (hasta 3840 px), independiente del perfil del visor.
- Textura reutilizada con `texSubImage2D`; un solo buffer de vértices.
- Fotos subidas se reducen a 3840 px máx. (evita canvas en blanco en iOS).
- `webglcontextlost` / `restored`.
- Render en pausa con la pestaña oculta; la cámara se libera tras 15 s oculta y se reactiva al volver.
- Service worker 0.2.0 y registro movido a `main.js`.
- Sin cambios visuales de interfaz.

## 0.1.0 — Fase 0 + PWA base
- Estabilización, formato de MediaRecorder, compartir/descarga, safe areas, PWA base.

## v0.9.4 — Liquid Glass Gold
- Rediseño de interfaz hacia Liquid Glass oscuro en capas, con reflejos ópticos y acentos champagne/dorados.
- Nuevo emblema de cámara 3D Liquid Glass Gold y actualización de los iconos PWA.
- Selector táctil horizontal con Foto, Retrato, Video y Live en una sola barra deslizable.
- Live ahora se elige desde la barra de modos; Foto, Retrato y Video desactivan ese modo al seleccionarse.
- Se retiró el bloque de diagnóstico antiguo que desregistraba el service worker y borraba todas las cachés tras unos segundos.
- Se incrementó la versión de caché del service worker para forzar la actualización de recursos.
