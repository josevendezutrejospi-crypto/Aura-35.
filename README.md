# AURA 35

PWA gratuita de cámara con estética de película analógica (35 mm, Super 8). Todo se procesa en el dispositivo.

**Estado:** v0.1.0 — Fase 0 (estabilización) + PWA base. Proyecto dirigido por el Director José; ningún cambio se fusiona en `main` sin su autorización.

## Estructura
- `index.html`, `css/app.css`, `js/app.js`: aplicación
- `sw.js`, `manifest.webmanifest`, `icons/`: PWA
- `CHANGELOG.md`

## Publicar (GitHub Pages)
1. Subir los archivos a la raíz del repositorio.
2. Settings → Pages → Deploy from a branch → `main` / `(root)`.
3. Abrir la URL `https://<usuario>.github.io/aura35/` (HTTPS; la cámara lo exige).

## Pruebas antes de dar por buena una versión
- iPhone (Safari): la cámara abre, Live graba, la vista previa se reproduce, "Guardar" abre la hoja de compartir y llega a Fotos.
- Android (Chrome): ídem; el archivo será mp4 o webm según la versión.
- Doble toque al obturador durante la grabación: se ignora.
- Permiso de cámara denegado: aparece un aviso.
- Instalar en pantalla de inicio y abrir sin conexión.

## Limitaciones conocidas (por fase)
- El botón `'98 DATE` aún no dibuja el fechador (Fase 3).
- Carretes, marcos, FIT/FILL, zonas seguras y Liquid Glass: Fases 2 a 4.
- El clip de 3 s es mp4/webm, no un Live Photo nativo de iOS.
- Iconos provisionales; sustituir por los definitivos.
- Si se cambia un archivo, subir `CACHE_VERSION` en `sw.js` o los usuarios verán la versión vieja.
- 
