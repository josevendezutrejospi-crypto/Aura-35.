# AURA 35

PWA gratuita de cámara y revelador con estética analógica (35 mm y Super 8). Todo el procesamiento se realiza en el dispositivo.

**Estado:** v0.1.0 — Fase 0 (estabilización) + PWA base desplegada en GitHub Pages.  
**Dirección y gobierno:** Proyecto dirigido por el **Director José**. Ningún cambio pasa a `main` sin su autorización.

## Estructura actual
- `index.html`, `css/app.css`, `js/app.js`: interfaz, estilos y lógica de cámara/captura.
- `sw.js`, `manifest.webmanifest`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`: configuración PWA e iconos.
- `CHANGELOG.md`: historial de cambios por versión.

## Publicación y pruebas (GitHub Pages)
1. Mantener la rama `main` configurada en **Settings → Pages** (`Deploy from a branch` → `main` / `/ (root)`).
2. Abrir la URL pública `https://<usuario>.github.io/<repo>/` bajo **HTTPS** (obligatorio para acceder a la cámara).
3. Verificar en móvil y escritorio:
   - Permisos de cámara, cambio de cámara (`↺`) y carga de imagen (`+`).
   - Alternancia de `LIVE 3s` y `'98 DATE`, selección de carretes y vista previa tras capturar.
   - Evitar doble disparo accidental durante una grabación y comprobar aviso si se niega la cámara.
   - Probar instalación en pantalla de inicio y comportamiento sin conexión.

## Alcance y limitaciones actuales
- **Formato Live:** En navegador/PWA el clip de 3 s se exporta como video (`mp4`/`webm`), no como Live Photo nativo de iOS.
- **Fases siguientes:** La tabla definitiva de carretes, marcos, `FIT`/`FILL`, zonas seguras, fechador compuesto y acabados visuales avanzados se incorporan en las fases siguientes con valores marcados como propuesta hasta su aprobación.
- **Caché:** Al actualizar archivos, incrementar `CACHE_VERSION` en `sw.js` para refrescar la versión en los dispositivos.
- 
