# AURA 35 — restauración adaptada del repositorio

Este paquete parte del repositorio `Aura-35.-main.zip` proporcionado por el Director José.

## Qué se corrigió
- Se restauró `index.html` desde el bundle original del propio repositorio (`aura35-v092-bundle.txt`), porque el `index.html` de la raíz estaba apuntando a una maqueta distinta (`cameraFeed`/`app.js`) y no al motor WebGL modular (`main.js`, `engine.js`, `camera.js`).
- Se conservó el motor WebGL, el flujo de captura, los presets, los ajustes y la estructura modular existentes.
- Se adaptó el visor a pantalla completa y el panel inferior a una barra de modos Liquid Glass desplazable.
- Se añadió LIVE como modo visible del selector inferior; usa el flujo Live de 3 segundos que ya existía en `capture.js`.
- La vista previa de la cámara frontal ahora se refleja como en la previsualización selfie de iPhone. La imagen guardada permanece sin reflejar por defecto; el ajuste Espejo sigue controlando el reflejo de la captura.
- Se incrementó la versión de caché del service worker para que el navegador no siga mostrando el HTML antiguo.

## Archivos principales
`index.html`, `app.css`, `main.js`, `camera.js`, `sw.js`.

Se mantienen `engine.js`, `capture.js`, `perf.js`, `settings.js`, `ui.js`, `tokens.css`, `glass.css` y los recursos originales del repositorio.

## Instalación
1. Haz una copia de seguridad o crea una rama de prueba en GitHub.
2. Sustituye los archivos del repositorio por los de este paquete, conservando la estructura de carpetas.
3. Publica por HTTPS (por ejemplo, GitHub Pages).
4. En el teléfono, cierra la PWA y vuelve a abrirla. Si conserva la versión anterior, borra los datos del sitio o recarga la página para que se active la nueva caché.

## Límites que siguen vigentes
- La PWA no puede duplicar de forma exacta el procesamiento fotográfico nativo, los sensores ni la interfaz privada del sistema iOS.
- La calidad y velocidad dependen del navegador, GPU, cámara y perfil de rendimiento del teléfono.
- El modo Retrato del motor actual es un efecto aproximado de desenfoque, no segmentación de sujeto de calidad nativa.
- Flash/torch, exposición y zoom dependen de las capacidades que exponga el navegador/dispositivo.
- LIVE es un clip de 3 segundos exportado por navegador, no un archivo Live Photo nativo de Apple.

## Seguridad
No se modifica ni se publica automáticamente ningún repositorio remoto. Este ZIP es una copia de trabajo para revisión.
