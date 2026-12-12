# AURA 35 — corrección de carga de interfaz

## Causa visible en la captura
El `index.html` publicado era una maqueta distinta: cargaba `styles.css` y `app.js`, mientras que el motor real del repositorio esperaba el HTML de cámara con IDs concretos y `main.js` como módulo. El CSS de la maqueta no contenía las reglas `.app-shell`, `.quick-drawer`, `.viewport`, etc. Por eso el navegador mostraba el panel de ajustes como texto y controles HTML sin estilo.

## Corrección aplicada en esta copia
- Restaurado el `index.html` de la aplicación AURA 35 v0.9.2 incluido en el propio bundle del repositorio.
- Reunectado con `tokens.css`, `glass.css`, `app.css` y `main.js`.
- Conservados `engine.js`, `camera.js`, `capture.js`, `perf.js`, `settings.js` y `ui.js`.
- Añadido control de intensidad Liquid Glass conectado a `glassSlider`/`glassPct` que el `main.js` ya admite.
- Actualizada la versión de caché del Service Worker a `aura35-v0.9.3` para evitar que sirva la maqueta anterior.

## Instalación
Reemplazar el contenido publicado de la raíz por el contenido de esta carpeta, manteniendo la estructura de archivos. No mezclar con el antiguo `index.html`, `app.js` ni `styles.css` de la maqueta anterior. Tras publicar, cerrar la PWA, borrar datos/caché del sitio o desregistrar el Service Worker antiguo y volver a abrir la URL HTTPS.

## Importante
Esta corrección restaura la interfaz y el cableado del motor original; no afirma que el aspecto sea una réplica píxel por píxel de la cámara iPhone. La prueba final de cámara, frontal/trasera y rendimiento debe hacerse en el dispositivo real.
