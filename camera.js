// Cámara (getUserMedia) y carga de fotos subidas
export function createCamera(video, notify) {
  let busy = false;
  let facing = 'environment';

  async function start() {
    if (busy) return false;
    busy = true;
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
      return true;
    } catch (e) {
      console.warn(e);
      notify('Cámara no disponible. Revisa los permisos o usa + para subir una foto.');
      return false;
    } finally {
      busy = false;
    }
  }

  function stop() {
    if (video.srcObject) {
      video.srcObject.getTracks().forEach(t => t.stop());
      video.srcObject = null;
    }
  }

  async function flip() {
    if (busy) return;
    const prev = facing;
    facing = facing === 'environment' ? 'user' : 'environment';
    if (!(await start())) facing = prev;
  }

  return { start, stop, flip, isBusy: () => busy, isActive: () => !!video.srcObject, isFront: () => facing === 'user' };
}

// Carga una foto subida y la reduce si excede el límite seguro de textura/canvas (evita canvas en blanco en iOS)
export async function loadStaticImage(file, maxSide) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('imagen inválida'));
      i.src = url;
    });
    const w = img.naturalWidth, h = img.naturalHeight;
    const k = Math.min(1, maxSide / Math.max(w, h));
    if (k === 1) return { source: img, width: w, height: h };
    const c = document.createElement('canvas');
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { source: c, width: c.width, height: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
