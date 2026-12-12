# AURA 35 — cámara Liquid Glass (prototipo funcional)

## Archivos
- `index.html`: estructura de la interfaz.
- `styles.css`: estilos Liquid Glass y diseño adaptable.
- `app.js`: acceso a cámara, selector de modos y controles.

## Cómo probar
1. Sube los tres archivos a una carpeta de tu repositorio.
2. Si GitHub Pages publica desde la raíz, coloca los tres en la raíz. Si publica desde `/docs`, colócalos juntos dentro de `docs/`.
3. Abre la URL HTTPS de GitHub Pages desde el teléfono.
4. Pulsa **Activar cámara** y concede permisos.

No abras `index.html` directamente como `file://`: los navegadores normalmente bloquean el acceso a la cámara en ese contexto. Se necesita HTTPS o localhost.

## Funciones implementadas
- Vista previa en vivo mediante `getUserMedia`.
- Cambio entre cámara frontal y trasera.
- Foto: captura JPEG y descarga.
- Video: grabación mediante `MediaRecorder` y descarga WebM.
- Live: clip de vídeo de aproximadamente 3 segundos.
- Selector deslizable Foto / Video / Retrato / Live.
- Cuadrícula, espejo, fechador y marca de agua aplicados a las fotografías.
- Temporizador de 3 segundos.
- Flash/linterna y zoom si el navegador expone esas capacidades.
- Exposición si el dispositivo expone `exposureCompensation`.

## Limitaciones importantes
- `Retrato` es por ahora un modo de interfaz; no aplica desenfoque computacional ni segmentación de sujeto.
- `Live` genera un clip de 3 segundos; no crea un archivo Live Photo nativo de iOS.
- La grabación se descarga en WebM cuando el navegador lo admite; la compatibilidad de formatos varía.
- El flash continuo depende de soporte `torch` del navegador/dispositivo.
- Los controles de exposición y zoom solo funcionan si el hardware expone esas capacidades.
- La app solicita audio para grabar vídeo con sonido. El usuario debe conceder el permiso correspondiente.
- No se ha integrado almacenamiento de galería, filtros ni motor de procesamiento de imagen.

## Seguridad y privacidad
El vídeo se procesa en el navegador y no se envía a un servidor. La cámara y el micrófono solo se solicitan después de pulsar el botón de activación.


## AURA 35 Liquid Glass Gold (v0.9.4)
- Interfaz actualizada a Liquid Glass oscuro con acentos dorados/amarillos.
- Selector horizontal táctil con Foto, Retrato, Video y Live.
- El modo activo se centra suavemente y se ilumina con cristal dorado.
- En el modo Live se exportan dos archivos: clip de movimiento y foto fija acompañante.

### Nota sobre Live Photo de Apple
Una PWA no puede crear ni guardar directamente un activo Live Photo nativo en la fototeca de iOS. Apple requiere un par de recursos con metadatos de emparejamiento y la integración de Fotos/AVFoundation que no está expuesta a una página web. Esta versión ofrece una pareja JPG + vídeo descargable/compartible, no un Live Photo nativo. En Android y otros navegadores el vídeo puede ser WebM según soporte.
