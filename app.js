(() => {
  const video = document.getElementById('video');
  const canvas = document.getElementById('glCanvas');
  const liveToggle = document.getElementById('liveToggle');
  const dateToggle = document.getElementById('dateToggle');
  const liveBadge = document.getElementById('liveBadge');
  const flipBtn = document.getElementById('flipBtn');
  const shutterBtn = document.getElementById('shutterBtn');
  const uploadInput = document.getElementById('uploadInput');
  const previewModal = document.getElementById('previewModal');
  const mediaContainer = document.getElementById('mediaContainer');
  const downloadLink = document.getElementById('downloadLink');
  const closeModal = document.getElementById('closeModal');
  const presetButtons = Array.from(document.querySelectorAll('.preset-btn'));

  if (!video || !canvas) return;

  const ctx = canvas.getContext('2d');
  let stream = null;
  let facingMode = 'environment';
  let isLive = true;
  let showDate = true;
  let isRecording = false;
  let isFlipping = false;
  let currentPreset = 0;
  let currentUrl = null;
  let staticImg = null;
  let rafId = null;

  const PRESET_FILTERS = [
    'contrast(1.04) saturate(1.08)',
    'contrast(1.12) saturate(1.15) hue-rotate(-8deg)',
    'contrast(1.06) saturate(1.22) sepia(0.18)',
    'grayscale(1) contrast(1.25)'
  ];

  function revokeUrl() {
    if (currentUrl) {
      URL.revokeObjectURL(currentUrl);
      currentUrl = null;
    }
  }

  function showNotice(msg) {
    let box = document.getElementById('auraNotice');
    if (!box) {
      box = document.createElement('div');
      box.id = 'auraNotice';
      box.style.cssText =
        'position:fixed;bottom:140px;left:50%;transform:translateX(-50%);background:#202225;color:#F1EFE8;border:1px solid #D69B55;padding:8px 14px;border-radius:10px;font-size:12px;z-index:40;max-width:90%;text-align:center;';
      document.body.appendChild(box);
    }
    box.textContent = msg;
    box.style.display = 'block';
    clearTimeout(box._timer);
    box._timer = setTimeout(() => {
      box.style.display = 'none';
    }, 2800);
  }

  async function startCamera() {
    if (isFlipping) return;
    isFlipping = true;
    staticImg = null;

    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showNotice('Cámara no disponible en este navegador. Usa "+" para subir foto.');
      isFlipping = false;
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
    } catch (_) {
      showNotice('Permiso de cámara denegado o no disponible. Usa "+" para subir foto.');
    } finally {
      isFlipping = false;
    }
  }

  function drawFrame() {
    const source = staticImg || (video.readyState >= 2 ? video : null);
    if (source && ctx) {
      const w = staticImg ? staticImg.naturalWidth : (video.videoWidth || 1080);
      const h = staticImg ? staticImg.naturalHeight : (video.videoHeight || 1920);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.save();
      ctx.filter = PRESET_FILTERS[currentPreset] || 'none';
      if (!staticImg && facingMode === 'user') {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, 0, 0, w, h);
      ctx.restore();

      if (showDate) {
        ctx.save();
        ctx.font = `600 ${Math.max(16, Math.round(w * 0.03))}px monospace`;
        ctx.fillStyle = 'rgba(214, 155, 85, 0.85)';
        ctx.textAlign = 'right';
        ctx.fillText("'98", w - Math.round(w * 0.04), h - Math.round(h * 0.04));
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(drawFrame);
  }

  function openPreview(blob, isVideo) {
    revokeUrl();
    currentUrl = URL.createObjectURL(blob);
    mediaContainer.innerHTML = '';

    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = currentUrl;
      vid.controls = true;
      vid.autoplay = true;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.style.maxWidth = '100%';
      vid.style.maxHeight = '65dvh';
      mediaContainer.appendChild(vid);
      downloadLink.download = `aura35-live.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
    } else {
      const img = document.createElement('img');
      img.src = currentUrl;
      img.alt = 'Captura AURA 35';
      img.style.maxWidth = '100%';
      img.style.maxHeight = '65dvh';
      mediaContainer.appendChild(img);
      downloadLink.download = 'aura35-foto.jpg';
    }

    downloadLink.href = currentUrl;
    previewModal.style.display = 'flex';
  }

  function pickMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const list = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    return list.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  }

  function capturePhoto() {
    canvas.toBlob((blob) => {
      if (!blob) {
        showNotice('No se pudo generar la foto.');
        return;
      }
      openPreview(blob, false);
    }, 'image/jpeg', 0.92);
  }

  function captureLive3s() {
    const mimeType = pickMime();
    if (!mimeType || !canvas.captureStream) {
      showNotice('Grabación Live no soportada aquí; capturando foto.');
      capturePhoto();
      return;
    }

    try {
      isRecording = true;
      shutterBtn.disabled = true;
      const recStream = canvas.captureStream(30);
      const recorder = new MediaRecorder(recStream, { mimeType });
      const chunks = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onerror = () => {
        isRecording = false;
        shutterBtn.disabled = false;
        if (liveBadge) liveBadge.style.display = 'none';
        showNotice('Error grabando clip; capturando foto.');
        capturePhoto();
      };

      recorder.onstart = () => {
        if (liveBadge) liveBadge.style.display = 'inline-flex';
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.requestData();
            recorder.stop();
          }
        }, 3000);
      };

      recorder.onstop = () => {
        isRecording = false;
        shutterBtn.disabled = false;
        if (liveBadge) liveBadge.style.display = 'none';
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size) {
          capturePhoto();
          return;
        }
        openPreview(blob, true);
      };

      recorder.start(250);
    } catch (_) {
      isRecording = false;
      shutterBtn.disabled = false;
      if (liveBadge) liveBadge.style.display = 'none';
      capturePhoto();
    }
  }

  if (liveBadge) liveBadge.style.display = 'none';

  liveToggle?.addEventListener('click', () => {
    isLive = !isLive;
    liveToggle.textContent = isLive ? 'LIVE 3s: ON' : 'LIVE 3s: OFF';
    liveToggle.classList.toggle('active', isLive);
    shutterBtn.classList.toggle('live-mode', isLive);
  });

  dateToggle?.addEventListener('click', () => {
    showDate = !showDate;
    dateToggle.classList.toggle('active', showDate);
  });

  presetButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      presetButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentPreset = idx;
    });
  });

  flipBtn?.addEventListener('click', () => {
    facingMode = facingMode === 'environment' ? 'user' : 'environment';
    startCamera();
  });

  uploadInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      staticImg = img;
    };
    img.src = URL.createObjectURL(file);
  });

  shutterBtn?.addEventListener('click', () => {
    if (isRecording) return;
    if (isLive && !staticImg) {
      captureLive3s();
    } else {
      capturePhoto();
    }
  });

  closeModal?.addEventListener('click', () => {
    previewModal.style.display = 'none';
    revokeUrl();
  });

  startCamera();
  rafId = requestAnimationFrame(drawFrame);

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    revokeUrl();
  });
})();
