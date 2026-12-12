// Captura de foto y clip Live de 3 s
import * as perf from './perf.js';

export function pickRecorderType() {
  if (!window.MediaRecorder) return null;
  const types = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  return types.find(t => MediaRecorder.isTypeSupported(t)) || null;
}

export async function photo(engine) {
  const blob = await engine.capturePhoto();
  return { blob, name: `aura35-photo-${Date.now()}.jpg`, isVideo: false };
}

// Rechaza con { fallback: true } si no se pudo iniciar (la UI cae a foto) o { fallback: false } si falló durante la grabación
export function live({ canvas, engine, onStart }) {
  return new Promise((resolve, reject) => {
    const fail = (msg, fallback) => reject(Object.assign(new Error(msg), { fallback }));
    const type = pickRecorderType();
    if (!type) return fail('formato no soportado', true);

    const p = perf.profile();
    const chunks = [];
    let stream, recorder, timer, stillBlob = null;

    const cleanup = () => {
      clearTimeout(timer);
      perf.lock(false);
      engine.lockSize(false);
      if (stream) stream.getTracks().forEach(t => t.stop());
    };

    try {
      stream = canvas.captureStream(p.recordFps);
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: p.bitrate });
      recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onerror = e => { console.error(e); cleanup(); fail('error de grabación', false); };
      recorder.onstart = () => {
        if (onStart) onStart();
        timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 3000);
      };
      recorder.onstop = () => {
        cleanup();
        if (!chunks.length) return fail('grabación vacía', false);
        const mime = type.split(';')[0];
        const ext = mime === 'video/mp4' ? 'mp4' : 'webm';
        const stamp = Date.now();
        resolve({
          blob: new Blob(chunks, { type: mime }),
          name: `aura35-live-${stamp}.${ext}`,
          isVideo: true,
          stillBlob,
          stillName: `aura35-live-${stamp}.jpg`,
          livePair: true
        });
      };
      // Guarda también el fotograma fijo que acompaña al clip de movimiento.
      // En la web se exportan como pareja JPG + vídeo; iOS no permite crear
      // un activo Live Photo nativo desde una PWA.
      canvas.toBlob(blob => {
        if (!blob) {
          cleanup();
          return fail('no se pudo crear la foto fija', true);
        }
        stillBlob = blob;
        perf.lock(true);
        engine.lockSize(true);
        try {
          recorder.start();
        } catch (e) {
          cleanup();
          fail('no se pudo iniciar', true);
        }
      }, 'image/jpeg', 0.95);
    } catch (e) {
      console.error(e);
      cleanup();
      fail('no se pudo iniciar', true);
    }
  });
}
