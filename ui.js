// Avisos, vista previa y guardado/compartir
const $ = (id) => document.getElementById(id);

let currentUrl = null, currentBlob = null, currentName = '', stillUrl = null;

export function notify(msg) {
  const n = document.createElement('div');
  n.textContent = msg; // texto plano, nunca HTML
  n.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;padding:10px 16px;border-radius:12px;font-size:13px;z-index:100;max-width:80%;text-align:center;';
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 3500);
}

export function releasePreview() {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  if (stillUrl) URL.revokeObjectURL(stillUrl);
  stillUrl = null;
  currentUrl = null;
  currentBlob = null;
  $('mediaContainer').innerHTML = '';
}

export function showPreview({ blob, name, isVideo }) {
  releasePreview();
  currentBlob = blob;
  currentName = name;
  currentUrl = URL.createObjectURL(blob);
  const el = document.createElement(isVideo ? 'video' : 'img');
  el.src = currentUrl;
  if (isVideo) { el.muted = true; el.autoplay = true; el.loop = true; el.playsInline = true; }
  $('mediaContainer').appendChild(el);
  const dl = $('downloadLink');
  dl.href = currentUrl;
  dl.download = name;

  let stillLink = $('liveStillDownload');
  if (stillLink) stillLink.remove();
  if (arguments[0] && arguments[0].stillBlob) {
    stillUrl = URL.createObjectURL(arguments[0].stillBlob);
    stillLink = document.createElement('a');
    stillLink.id = 'liveStillDownload';
    stillLink.className = 'btn-secondary';
    stillLink.href = stillUrl;
    stillLink.download = arguments[0].stillName || 'aura35-live.jpg';
    stillLink.textContent = 'Guardar foto fija';
    $('previewModal').querySelector('.modal-actions').prepend(stillLink);
  }
  $('previewModal').style.display = 'flex';
}

export function initPreview() {
  // Compartir (llega a Fotos en iOS); si no hay soporte se mantiene la descarga normal
  $('downloadLink').addEventListener('click', async (e) => {
    if (!currentBlob) return;
    const file = new File([currentBlob], currentName, { type: currentBlob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      e.preventDefault();
      try { await navigator.share({ files: [file] }); }
      catch (err) { if (err.name !== 'AbortError') console.warn(err); }
    }
  });
  $('closeModal').addEventListener('click', () => {
    $('previewModal').style.display = 'none';
    releasePreview();
  });
}
