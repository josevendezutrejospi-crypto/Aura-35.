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

## v0.9.4 — Liquid Glass Gold
Esta revisión visual añade el emblema de cámara 3D, superficies Liquid Glass de varias capas con reflejos cálidos, acentos dorados y un selector horizontal táctil Foto / Retrato / Video / Live. El motor de cámara y los módulos WebGL existentes se mantienen.

Para probar la PWA, sirve el proyecto mediante HTTPS o localhost y concede permisos de cámara. El modo Live web guarda los recursos que soporta el navegador; no equivale por sí solo al formato Live Photo nativo de Apple.

## AURA 35 Liquid Glass Atelier v0.9.5

Esta revisión es una actualización visual sobre la base v0.9.4. Conserva el motor WebGL y los módulos de cámara/captura existentes.

### Cambios visuales
- Nuevo emblema de cámara 3D en cristal transparente con óptica oscura y acentos oro/ámbar.
- Iconos de instalación y Apple touch icon actualizados con el mismo emblema.
- Material Liquid Glass con capas translúcidas, reflejos especulares, bordes ópticos, blur y saturación reforzados.
- Paleta nocturna más limpia con tipografía marfil y oro champán; se eliminan mezclas visuales ajenas a la identidad elegida.
- Visor con marco óptico, reflejos y profundidad más refinados.
- Barra de modos con desplazamiento horizontal táctil y centrado suave del modo seleccionado: Foto, Retrato, Video y Live.
- Obturador y controles flotantes con acabado de vidrio multicapa.
- Panel de ajustes con superficie de cristal más profunda.

### Verificación realizada
- `node --check` para los módulos JavaScript principales.
- Referencias locales de `index.html` verificadas.
- JSON del manifest validado.
- Recursos precargados por el service worker verificados.

La comprobación estática no sustituye una prueba real de cámara, grabación, rendimiento GPU o permisos en cada dispositivo. La integración en GitHub Pages y la prueba en Android/iOS quedan pendientes de revisión.
