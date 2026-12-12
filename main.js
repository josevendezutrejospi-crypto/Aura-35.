import * as settings from './settings.js';
import * as perf from './perf.js';
import { createEngine } from './engine.js';
import { createCamera, loadStaticImage } from './camera.js';
import * as capture from './capture.js';
import { notify, initPreview, showPreview } from './ui.js';

window.__auraBoot = true;
const $ = (id) => document.getElementById(id);

const video = $('video');
const canvas = $('glCanvas');
const viewport = $('viewport');
const focusReticle = $('focusReticle');
const shutterBtn = $('shutterBtn');
const badge = $('liveBadge');
const gridOverlay = $('gridOverlay');
const screenFlash = $('screenFlash');
const timerCountdown = $('timerCountdown');

const quickDrawer = $('quickDrawer');
const drawerToggle = $('drawerToggle');
const flashToggle = $('flashToggle');
const timerToggle = $('timerToggle');
const mirrorToggle = $('mirrorToggle');
const gridToggle = $('gridToggle');
const dateToggle = $('dateToggle');
const dateHud = $('dateHud');
const liveToggle = $('liveToggle');
const liveLabel = $('liveLabel');

const glassSlider = $('glassSlider');
const glassPct = $('glassPct');

const evSlider = $('evSlider');
const evValue = $('evValue');
const evMinus = $('evMinus');
const evPlus = $('evPlus');
const evReset = $('evReset');
const evHud = $('evHud');

const wmToggle = $('wmToggle');
const wmInput = $('wmInput');
const wmCount = $('wmCount');
const wmHud = $('wmHud');

const shareBtn = $('shareBtn');
const igStoryBtn = $('igStoryBtn');
const downloadLink = $('downloadLink');
const mediaContainer = $('mediaContainer');

function formatEv(v) {
  const n = Number(v) || 0;
  const fixed = n.toFixed(1);
  return `${n > 0 ? '+' : ''}${fixed} EV`;
}

function formatStampDate() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `'${yy} ${mm} ${dd}`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function buildCompositeEngine(baseEngine, getState) {
  if (!baseEngine) return null;
  const workCanvas = document.createElement('canvas');
  const workCtx = workCanvas.getContext('2d');

  function renderFrameTo(targetCanvas) {
    const src = baseEngine.canvas || canvas;
    const w = src.width || 1280;
    const h = src.height || 720;
    if (workCanvas.width !== w || workCanvas.height !== h) {
      workCanvas.width = w;
      workCanvas.height = h;
    }

    const st = getState();
    const pName = (perf.profile() && perf.profile().name) || 'high';
    const isLow = pName === 'low';

    workCtx.save();
    workCtx.clearRect(0, 0, w, h);
    if (st.mirror) {
      workCtx.translate(w, 0);
      workCtx.scale(-1, 1);
    }

    const evFactor = Math.max(0.5, Math.min(1.65, 1 + st.ev * 0.22));
    const isPortrait = st.mode === 'portrait';
    const evFilter = !isLow ? `brightness(${evFactor.toFixed(3)})` : '';

    if (isPortrait && !isLow) {
      const zoom = 1.06;
      const fx = st.focusX;
      const fy = st.focusY;
      const ox = (0.5 - fx) * w * 0.08;
      const oy = (0.5 - fy) * h * 0.08;

      workCtx.save();
      const blurPx = Math.max(4, Math.round(Math.min(w, h) * 0.012));
      workCtx.filter = [`brightness(${(evFactor * 0.92).toFixed(3)})`, `blur(${blurPx}px)`].join(' ');
      workCtx.drawImage(src, -w * (zoom - 1) / 2 + ox, -h * (zoom - 1) / 2 + oy, w * zoom, h * zoom);
      workCtx.restore();

      workCtx.save();
      workCtx.beginPath();
      workCtx.ellipse(fx * w, fy * h, w * 0.34, h * 0.34, 0, 0, Math.PI * 2);
      workCtx.clip();
      if (evFilter) workCtx.filter = evFilter;
      workCtx.drawImage(src, 0, 0, w, h);
      workCtx.restore();
    } else {
      if (evFilter) workCtx.filter = evFilter;
      workCtx.drawImage(src, 0, 0, w, h);
      if (isLow && Math.abs(st.ev) > 0.05) {
        workCtx.filter = 'none';
        if (st.ev > 0) {
          workCtx.fillStyle = `rgba(255, 245, 220, ${Math.min(0.28, st.ev * 0.12)})`;
          workCtx.fillRect(0, 0, w, h);
        } else {
          workCtx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.36, Math.abs(st.ev) * 0.16)})`;
          workCtx.fillRect(0, 0, w, h);
        }
      }
    }

    workCtx.filter = 'none';

    const fontSize = Math.max(16, Math.round(Math.min(w, h) * 0.032));
    workCtx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    workCtx.textBaseline = 'bottom';

    if (st.date) {
      const stamp = formatStampDate();
      const margin = Math.round(fontSize * 0.9);
      workCtx.textAlign = 'right';
      workCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      workCtx.fillText(stamp, w - margin + 1.5, h - margin + 1.5);
      workCtx.fillStyle = '#f5a623';
      workCtx.fillText(stamp, w - margin, h - margin);
    }

    if (st.wmEnabled && st.wmText && st.wmText.trim().length > 0) {
      const text = st.wmText.trim().slice(0, 24);
      const margin = Math.round(fontSize * 0.9);
      workCtx.textAlign = 'left';
      workCtx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      workCtx.fillText(text, margin + 1.5, h - margin + 1.5);
      workCtx.fillStyle = 'rgba(247, 248, 250, 0.92)';
      workCtx.fillText(text, margin, h - margin);
    }

    workCtx.restore();

    if (targetCanvas) {
      targetCanvas.width = w;
      targetCanvas.height = h;
      const tCtx = targetCanvas.getContext('2d');
      tCtx.clearRect(0, 0, w, h);
      tCtx.drawImage(workCanvas, 0, 0, w, h);
    }
    return workCanvas;
  }

  return {
    ...baseEngine,
    get canvas() {
      return renderFrameTo(null);
    },
    capturePhotoBlob(mimeType = 'image/jpeg', quality = 0.92) {
      const outCanvas = renderFrameTo(document.createElement('canvas'));
      return new Promise((resolve, reject) => {
        outCanvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo exportar la foto'))),
          mimeType,
          quality
        );
      });
    },
    renderLiveFrame(destCanvas) {
      renderFrameTo(destCanvas);
    }
  };
}

const baseEngine = createEngine({ canvas, video, notify });
if (!baseEngine) {
  notify('Este dispositivo no soporta WebGL.');
} else {
  const camera = createCamera(video, notify);
  const saved = settings.load();

  let isLive = saved.live;
  let showDate = saved.date;
  let showGrid = saved.grid;
  let mode = saved.mode;
  let ev = saved.ev;
  let wmEnabled = saved.wmEnabled;
  let wmText = saved.wmText;
  let flash = saved.flash;
  let timer = saved.timer;
  let mirror = saved.mirror;
  let glassLevel = saved.glassLevel;
  let torchOn = false;

  let focusX = 0.5;
  let focusY = 0.5;
  let busy = false;
  let isRecordingVideo = false;
  let videoRecorder = null;
  let videoChunks = [];
  let hideTimer = null;
  let reticleTimer = null;

  const engine = buildCompositeEngine(baseEngine, () => ({
    live: isLive,
    date: showDate,
    grid: showGrid,
    mode,
    ev,
    wmEnabled,
    wmText,
    mirror,
    focusX,
    focusY
  }));

  function applyGlassSliderUi() {
    const clamped = Math.max(0, Math.min(100, Number(glassLevel) || 0));
    const mix = clamped / 100;
    const graffitiMix = 1 - mix;
    const root = document.documentElement;

    root.style.setProperty('--glass-mix', mix.toFixed(3));
    root.style.setProperty('--graffiti-mix', graffitiMix.toFixed(3));
    root.style.setProperty('--glass-blur', `${Math.round(8 + mix * 32)}px`);
    root.style.setProperty('--glass-saturate', `${Math.round(130 + mix * 120)}%`);
    root.style.setProperty('--glass-opacity', (0.76 - mix * 0.36).toFixed(3));
    root.style.setProperty('--glass-spec-opacity', (0.45 + mix * 0.55).toFixed(3));

    document.body.dataset.styleMode = clamped < 35 ? 'graffiti' : (clamped >= 80 ? 'liquid-extreme' : 'liquid');
    if (glassSlider && Number(glassSlider.value) !== clamped) glassSlider.value = String(clamped);
    if (glassPct) glassPct.textContent = `${clamped}%`;
  }

  async function setRearTorch(enable) {
    try {
      const stream = video && video.srcObject;
      const track = stream && stream.getVideoTracks && stream.getVideoTracks()[0];
      if (!track || !track.getCapabilities) return false;
      const caps = track.getCapabilities();
      if (!caps || !caps.torch) return false;
      await track.applyConstraints({ advanced: [{ torch: Boolean(enable) }] });
      torchOn = Boolean(enable);
      return true;
    } catch (_) {
      return false;
    }
  }

  function setEvValue(nextEv) {
    const num = Number(nextEv);
    const safe = Number.isFinite(num) ? Math.max(-2, Math.min(2, Math.round(num * 10) / 10)) : 0;
    ev = safe;
    applyEvVisual();
    settings.set('ev', ev);
  }

  function applyFocusVisual(showReticle) {
    const px = `${(focusX * 100).toFixed(1)}%`;
    const py = `${(focusY * 100).toFixed(1)}%`;
    if (viewport) {
      viewport.style.setProperty('--focus-x', px);
      viewport.style.setProperty('--focus-y', py);
    }
    if (focusReticle && showReticle) {
      focusReticle.classList.add('visible');
      clearTimeout(reticleTimer);
      reticleTimer = setTimeout(() => {
        focusReticle.classList.remove('visible');
      }, 1100);
    }
  }

  function applyCanvasVisuals() {
    const pName = (perf.profile() && perf.profile().name) || 'high';
    const isLow = pName === 'low';
    const factor = Math.max(0.5, Math.min(1.65, 1 + ev * 0.22));
    if (canvas) {
      canvas.style.filter = !isLow ? `brightness(${factor.toFixed(3)})` : 'none';
      canvas.style.transform = camera.isFront() ? 'scaleX(-1)' : 'none';
    }
  }

  function applyEvVisual() {
    const label = formatEv(ev);
    if (evSlider) evSlider.value = String(ev);
    if (evValue) evValue.textContent = label;
    if (evHud) {
      evHud.textContent = label;
      evHud.classList.toggle('hidden', Math.abs(ev) < 0.05);
    }
    applyCanvasVisuals();
  }

  function syncPerfBody() {
    const p = perf.profile();
    if (p && p.name) {
      document.body.dataset.perf = p.name;
      if (p.name === 'low' && mode === 'portrait') {
        notify('Perfil bajo activo: efecto Retrato suavizado para mantener fluidez.');
      }
    }
    applyEvVisual();
  }

  syncPerfBody();
  perf.onChange(syncPerfBody);

  if (badge) {
    badge.classList.remove('recording');
    badge.style.display = 'none';
    badge.style.visibility = 'hidden';
  }

  perf.setInfoProvider(baseEngine.info);
  initPreview();

  function applyLiveUi() {
    if (liveLabel) liveLabel.textContent = isLive ? 'LIVE ON' : 'LIVE OFF';
    liveToggle.classList.toggle('live-on', isLive);
    shutterBtn.classList.toggle('live-mode', isLive && mode !== 'video');
  }

  function applyFlashUi() {
    if (!flashToggle) return;
    const labels = { off: '⚡ OFF', on: '⚡ ON', auto: '⚡ AUTO' };
    flashToggle.textContent = labels[flash] || '⚡ OFF';
    flashToggle.classList.toggle('active', flash !== 'off' || torchOn);
  }

  function applyTimerUi() {
    if (!timerToggle) return;
    timerToggle.textContent = timer === 0 ? 'OFF' : `${timer}s`;
    timerToggle.classList.toggle('active', timer !== 0);
  }

  function applyMirrorUi() {
    if (!mirrorToggle) return;
    mirrorToggle.textContent = mirror ? 'ON' : 'OFF';
    mirrorToggle.classList.toggle('active', mirror);
    applyCanvasVisuals();
  }

  function applyGridUi() {
    gridOverlay.classList.toggle('visible', showGrid);
    gridToggle.textContent = showGrid ? 'ON' : 'OFF';
    gridToggle.classList.toggle('active', showGrid);
  }

  function applyDateUi() {
    dateToggle.textContent = showDate ? 'ON' : 'OFF';
    dateToggle.classList.toggle('active', showDate);
    if (dateHud) {
      dateHud.textContent = formatStampDate();
      dateHud.classList.toggle('hidden', !showDate);
    }
  }

  function applyModeUi() {
    const activeMode = isLive && mode === 'photo' ? 'live' : mode;
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === activeMode);
    });
    if (viewport) {
      viewport.classList.toggle('portrait-active', mode === 'portrait');
    }
    shutterBtn.classList.toggle('video-mode', mode === 'video');
    shutterBtn.classList.toggle('live-mode', isLive && mode !== 'video');
  }

  function applyWatermarkUi() {
    const clean = (wmText || '').slice(0, 24);
    if (wmInput && wmInput.value !== clean) wmInput.value = clean;
    if (wmCount) wmCount.textContent = `${clean.length}/24`;
    if (wmToggle) {
      wmToggle.textContent = wmEnabled ? 'ON' : 'OFF';
      wmToggle.classList.toggle('active', wmEnabled);
    }
    if (wmHud) {
      const hasText = wmEnabled && clean.trim().length > 0;
      wmHud.textContent = hasText ? `WM: ${clean.trim()}` : '';
      wmHud.classList.toggle('hidden', !hasText);
    }
  }

  async function triggerFlashIfNeeded() {
    const shouldFlash = flash === 'on' || (flash === 'auto' && ev < 0.2);
    if (!shouldFlash) return;
    const usedRearTorch = await setRearTorch(true);
    if (!usedRearTorch && screenFlash) {
      screenFlash.classList.add('active');
    }
    await sleep(220);
    if (usedRearTorch && flash !== 'on') {
      await setRearTorch(false);
    }
    if (screenFlash) {
      screenFlash.classList.remove('active');
    }
  }

  async function runCountdownIfNeeded() {
    if (!timer || !timerCountdown) return;
    for (let s = timer; s >= 1; s--) {
      timerCountdown.textContent = String(s);
      timerCountdown.classList.add('visible');
      await sleep(950);
    }
    timerCountdown.classList.remove('visible');
    timerCountdown.textContent = '';
  }

  function startVideoRecording() {
    if (!canvas || typeof MediaRecorder === 'undefined') {
      notify('La grabación de video no es compatible en este navegador.');
      return;
    }
    const stream = canvas.captureStream ? canvas.captureStream(30) : null;
    if (!stream) {
      notify('No se pudo iniciar el flujo de video.');
      return;
    }
    const mimeCandidates = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
    videoChunks = [];
    videoRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

    videoRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) videoChunks.push(e.data);
    };
    videoRecorder.onstop = () => {
      const blobType = mimeType || 'video/webm';
      const blob = new Blob(videoChunks, { type: blobType });
      const url = URL.createObjectURL(blob);
      const vidEl = document.createElement('video');
      vidEl.src = url;
      vidEl.controls = true;
      vidEl.autoplay = true;
      vidEl.loop = true;
      vidEl.playsInline = true;
      if (mediaContainer) {
        mediaContainer.innerHTML = '';
        mediaContainer.appendChild(vidEl);
      }
      if (downloadLink) {
        downloadLink.href = url;
        downloadLink.download = blobType.includes('mp4') ? 'aura35-video.mp4' : 'aura35-video.webm';
      }
      const modal = $('previewModal');
      if (modal) modal.style.display = 'flex';
    };

    videoRecorder.start(250);
    isRecordingVideo = true;
    shutterBtn.classList.add('video-recording');
    if (badge) {
      badge.textContent = '● GRABANDO VIDEO...';
      badge.classList.add('recording');
      badge.style.display = 'inline-flex';
      badge.style.visibility = 'visible';
    }
  }

  function stopVideoRecording() {
    if (videoRecorder && isRecordingVideo) {
      videoRecorder.stop();
    }
    isRecordingVideo = false;
    shutterBtn.classList.remove('video-recording');
    if (badge) {
      badge.classList.remove('recording');
      badge.style.display = 'none';
      badge.style.visibility = 'hidden';
    }
  }

  async function shareCurrentCapture(forInstagramStory = false) {
    const href = downloadLink && downloadLink.href;
    if (!href) return;
    try {
      const resp = await fetch(href);
      const blob = await resp.blob();
      const fileName = downloadLink.download || (blob.type.includes('video') ? 'aura35-clip.mp4' : 'aura35-foto.jpg');
      const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });

      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({
          files: [file],
          title: 'AURA 35',
          text: forInstagramStory ? 'Historia creada en AURA 35' : 'Capturado con AURA 35'
        });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }

    if (forInstagramStory) {
      notify('Archivo listo para tu Historia de Instagram: descarga abierta.');
      if (downloadLink) downloadLink.click();
      setTimeout(() => {
        window.location.href = 'instagram://story-camera';
      }, 350);
    } else if (navigator.share) {
      try {
        await navigator.share({ title: 'AURA 35', url: window.location.href });
      } catch (_) {}
    } else {
      notify('Guarda el archivo y compártelo desde Instagram.');
    }
  }

  if (typeof baseEngine.setPreset === 'function') baseEngine.setPreset(0);
  applyGlassSliderUi();
  applyLiveUi();
  applyFlashUi();
  applyTimerUi();
  applyMirrorUi();
  applyGridUi();
  applyDateUi();
  applyModeUi();
  applyEvVisual();
  applyWatermarkUi();
  applyFocusVisual(false);

  if (glassSlider) {
    glassSlider.addEventListener('input', (e) => {
      glassLevel = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
      applyGlassSliderUi();
      settings.set('glassLevel', glassLevel);
    });
  }

  if (flashToggle) {
    flashToggle.addEventListener('click', async () => {
      const order = ['off', 'on', 'auto'];
      flash = order[(order.indexOf(flash) + 1) % order.length];
      if (flash === 'on') {
        await setRearTorch(true);
      } else {
        await setRearTorch(false);
      }
      applyFlashUi();
      settings.set('flash', flash);
    });
  }

  if (timerToggle) {
    timerToggle.addEventListener('click', () => {
      const order = [0, 3, 10];
      timer = order[(order.indexOf(timer) + 1) % order.length];
      applyTimerUi();
      settings.set('timer', timer);
    });
  }

  if (mirrorToggle) {
    mirrorToggle.addEventListener('click', () => {
      mirror = !mirror;
      applyMirrorUi();
      settings.set('mirror', mirror);
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', () => shareCurrentCapture(false));
  }

  if (igStoryBtn) {
    igStoryBtn.addEventListener('click', () => shareCurrentCapture(true));
  }

  if (viewport) {
    viewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hud-badges')) return;
      const rect = viewport.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      focusX = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width));
      focusY = Math.max(0.1, Math.min(0.9, (e.clientY - rect.top) / rect.height));
      applyFocusVisual(true);
    });
  }

  if (evSlider) {
    evSlider.addEventListener('input', (e) => {
      setEvValue(e.target.value);
    });
  }

  if (evMinus) {
    evMinus.addEventListener('click', () => {
      setEvValue(ev - 1.0);
    });
  }

  if (evPlus) {
    evPlus.addEventListener('click', () => {
      setEvValue(ev + 1.0);
    });
  }

  if (evReset) {
    evReset.addEventListener('click', () => {
      setEvValue(0);
    });
  }

  if (wmToggle) {
    wmToggle.addEventListener('click', () => {
      wmEnabled = !wmEnabled;
      applyWatermarkUi();
      settings.set('wmEnabled', wmEnabled);
    });
  }

  if (wmInput) {
    wmInput.addEventListener('input', (e) => {
      wmText = String(e.target.value || '').replace(/[\r\n]+/g, ' ').slice(0, 24);
      applyWatermarkUi();
      settings.set('wmText', wmText);
    });
  }

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRecordingVideo) stopVideoRecording();
      const nextMode = btn.dataset.mode;
      if (nextMode === 'live') {
        mode = 'photo';
        isLive = true;
        applyLiveUi();
        settings.set('live', true);
      } else {
        mode = (nextMode === 'portrait' || nextMode === 'video') ? nextMode : 'photo';
        if (mode === 'photo') {
          isLive = false;
          applyLiveUi();
          settings.set('live', false);
        }
      }
      applyModeUi();
      settings.set('mode', mode);
      if (mode === 'portrait') {
        applyFocusVisual(true);
      }
    });
  });

  liveToggle.addEventListener('click', () => {
    isLive = !isLive;
    applyLiveUi();
    settings.set('live', isLive);
  });

  drawerToggle.addEventListener('click', () => {
    const isOpen = quickDrawer.classList.toggle('open');
    drawerToggle.setAttribute('aria-expanded', String(isOpen));
  });

  gridToggle.addEventListener('click', () => {
    showGrid = !showGrid;
    applyGridUi();
    settings.set('grid', showGrid);
  });

  dateToggle.addEventListener('click', () => {
    showDate = !showDate;
    applyDateUi();
    settings.set('date', showDate);
  });

  $('flipBtn').addEventListener('click', async () => {
    if (busy || camera.isBusy() || isRecordingVideo) return;
    await setRearTorch(false);
    baseEngine.setStatic(null);
    await camera.flip();
    applyCanvasVisuals();
  });

  $('uploadInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || busy) return;
    try {
      baseEngine.setStatic(await loadStaticImage(file, baseEngine.photoMaxSide()));
    } catch (err) {
      console.warn(err);
      notify('No se pudo abrir la imagen.');
    }
  });

  shutterBtn.addEventListener('click', async () => {
    if (mode === 'video') {
      if (isRecordingVideo) {
        stopVideoRecording();
      } else {
        quickDrawer.classList.remove('open');
        drawerToggle.setAttribute('aria-expanded', 'false');
        await runCountdownIfNeeded();
        await triggerFlashIfNeeded();
        startVideoRecording();
      }
      return;
    }

    if (busy) return;
    busy = true;
    shutterBtn.disabled = true;
    quickDrawer.classList.remove('open');
    drawerToggle.setAttribute('aria-expanded', 'false');
    if (focusReticle) focusReticle.classList.remove('visible');

    try {
      await runCountdownIfNeeded();
      await triggerFlashIfNeeded();

      if (isLive && !baseEngine.hasStatic()) {
        try {
          showPreview(await capture.live({
            canvas,
            engine,
            onStart: () => {
              liveToggle.classList.add('recording');
              if (badge) {
                badge.textContent = '● GRABANDO LIVE...';
                badge.classList.add('recording');
                badge.style.display = 'inline-flex';
                badge.style.visibility = 'visible';
              }
            }
          }));
        } catch (err) {
          if (err.fallback) {
            notify('No se pudo iniciar la grabación. Se guardará una foto.');
            showPreview(await capture.photo(engine));
          } else {
            console.error(err);
            notify('No se pudo grabar el clip.');
          }
        } finally {
          liveToggle.classList.remove('recording');
          if (badge) {
            badge.classList.remove('recording');
            badge.style.display = 'none';
            badge.style.visibility = 'hidden';
          }
        }
      } else {
        showPreview(await capture.photo(engine));
      }
    } catch (err) {
      console.error(err);
      notify('No se pudo capturar la foto.');
    } finally {
      busy = false;
      shutterBtn.disabled = false;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (isRecordingVideo) stopVideoRecording();
      setRearTorch(false);
      baseEngine.setPaused(true);
      hideTimer = setTimeout(() => camera.stop(), 15000);
    } else {
      clearTimeout(hideTimer);
      baseEngine.setPaused(false);
      if (!camera.isActive() && !baseEngine.hasStatic() && !busy) camera.start();
    }
  });

  baseEngine.start();
  camera.start();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(reg => reg.update().catch(() => {}))
      .catch(e => console.warn('SW no registrado', e));
  });
}
