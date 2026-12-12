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

const fxDrawerToggle = $('fxDrawerToggle');
const fxDrawer = $('fxDrawer');
const fxResetBtn = $('fxResetBtn');
const fxGrid = $('fxGrid');
const fxIntensityEl = $('fxLevelSlider');
const fxIntensityVal = $('fxIntensityVal');
const fxHud = $('fxHud');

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

const aiEnhanceBtn = $('aiEnhanceBtn');
const shareBtn = $('shareBtn');
const igStoryBtn = $('igStoryBtn');
const downloadLink = $('downloadLink');
const mediaContainer = $('mediaContainer');

const FX_CATALOG = [
  { id: 'none', name: 'Original', cat: 'color', filter: 'none', tint: null },
  { id: 'y2k_digicam', name: '2000s Digicam', cat: 'y2k', filter: 'contrast(1.22) saturate(1.38) brightness(1.06)', tint: 'rgba(255, 236, 179, 0.12)' },
  { id: 'y2k_flash', name: '2000s Flash Pop', cat: 'y2k', filter: 'contrast(1.32) saturate(1.25) brightness(1.14)', tint: 'rgba(255, 250, 235, 0.18)' },
  { id: 'y2k_cyber', name: '2000s Cyber Gloss', cat: 'y2k', filter: 'hue-rotate(14deg) saturate(1.45) contrast(1.15)', tint: 'rgba(130, 210, 255, 0.14)' },
  { id: 'retro_90s', name: 'Retro 90s', cat: 'retro', filter: 'sepia(0.28) contrast(1.12) saturate(1.18)', tint: 'rgba(235, 178, 110, 0.14)' },
  { id: 'retro_vhs', name: 'VHS Tape', cat: 'retro', filter: 'contrast(1.18) saturate(1.3) hue-rotate(-8deg)', tint: 'rgba(180, 60, 140, 0.10)' },
  { id: 'retro_polaroid', name: 'Polaroid 600', cat: 'retro', filter: 'sepia(0.22) brightness(1.06) contrast(0.96)', tint: 'rgba(255, 224, 158, 0.16)' },
  { id: 'retro_sepia', name: 'Sepia Clásico', cat: 'retro', filter: 'sepia(0.82) contrast(1.08)', tint: 'rgba(120, 78, 32, 0.12)' },
  { id: 'trend_halation', name: 'Halation Glow', cat: 'trend', filter: 'brightness(1.05) contrast(1.08) saturate(1.22)', tint: 'rgba(255, 95, 65, 0.16)' },
  { id: 'trend_dream', name: 'Dreamy Mist', cat: 'trend', filter: 'brightness(1.08) contrast(0.92) saturate(1.15)', tint: 'rgba(255, 215, 240, 0.16)' },
  { id: 'trend_neon', name: 'Neon Night', cat: 'trend', filter: 'contrast(1.26) saturate(1.65) hue-rotate(8deg)', tint: 'rgba(95, 110, 255, 0.16)' },
  { id: 'trend_prism', name: 'Prism Vibe', cat: 'trend', filter: 'saturate(1.48) contrast(1.14) hue-rotate(-14deg)', tint: 'rgba(120, 245, 225, 0.12)' },
  { id: 'trend_softglow', name: 'Soft Skin Glow', cat: 'trend', filter: 'brightness(1.05) contrast(0.95) saturate(1.1)', tint: 'rgba(255, 200, 175, 0.14)' },
  { id: 'trend_golden', name: 'Golden Hour', cat: 'trend', filter: 'sepia(0.32) saturate(1.36) brightness(1.05)', tint: 'rgba(255, 175, 65, 0.18)' },
  { id: 'color_teal_orange', name: 'Teal & Orange', cat: 'color', filter: 'contrast(1.18) saturate(1.32) hue-rotate(-6deg)', tint: 'rgba(255, 140, 50, 0.10)' },
  { id: 'color_pastel', name: 'Pastel Soft', cat: 'color', filter: 'brightness(1.08) contrast(0.88) saturate(0.85)', tint: 'rgba(245, 225, 245, 0.15)' },
  { id: 'color_velvia', name: 'Vivid Chrome', cat: 'color', filter: 'contrast(1.24) saturate(1.52)', tint: null },
  { id: 'color_noir_silver', name: 'Silver Noir', cat: 'color', filter: 'grayscale(1) contrast(1.28) brightness(1.02)', tint: null }
];

const FX_MAP = new Map(FX_CATALOG.map(item => [item.id, item]));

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
    const fxItem = FX_MAP.get(st.fx) || FX_MAP.get('none');
    const intensityRatio = Math.max(0, Math.min(1, (st.fxIntensity ?? 80) / 100));

    workCtx.save();
    workCtx.clearRect(0, 0, w, h);

    const evFactor = Math.max(0.5, Math.min(1.65, 1 + st.ev * 0.22));
    const isPortrait = st.mode === 'portrait';
    const activeFxFilter = (!isLow && fxItem && fxItem.id !== 'none' && intensityRatio > 0)
      ? fxItem.filter
      : '';

    const combinedFilter = [
      !isLow ? `brightness(${evFactor.toFixed(3)})` : '',
      activeFxFilter
    ].filter(Boolean).join(' ');

    if (isPortrait && !isLow) {
      const zoom = 1.06;
      const fx = st.focusX;
      const fy = st.focusY;
      const ox = (0.5 - fx) * w * 0.08;
      const oy = (0.5 - fy) * h * 0.08;

      workCtx.save();
      const blurPx = Math.max(4, Math.round(Math.min(w, h) * 0.012));
      workCtx.filter = [
        `brightness(${(evFactor * 0.92).toFixed(3)})`,
        `blur(${blurPx}px)`,
        activeFxFilter
      ].filter(Boolean).join(' ');
      workCtx.drawImage(src, -w * (zoom - 1) / 2 + ox, -h * (zoom - 1) / 2 + oy, w * zoom, h * zoom);
      workCtx.restore();

      workCtx.save();
      workCtx.beginPath();
      const rx = w * 0.34;
      const ry = h * 0.34;
      workCtx.ellipse(fx * w, fy * h, rx, ry, 0, 0, Math.PI * 2);
      workCtx.clip();
      if (combinedFilter) workCtx.filter = combinedFilter;
      workCtx.drawImage(src, 0, 0, w, h);
      workCtx.restore();
    } else {
      if (combinedFilter) workCtx.filter = combinedFilter;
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

    if (fxItem && fxItem.tint && intensityRatio > 0) {
      workCtx.save();
      workCtx.globalAlpha = Math.min(0.45, intensityRatio * 0.45);
      workCtx.fillStyle = fxItem.tint;
      workCtx.fillRect(0, 0, w, h);
      workCtx.restore();
    }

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
  let fx = saved.fx;
  let fxLevel = saved.fxIntensity;
  let flash = saved.flash;
  let timer = saved.timer;
  let mirror = saved.mirror;
  let activeCat = 'all';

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
    fx,
    fxIntensity: fxLevel,
    focusX,
    focusY
  }));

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
    const fxItem = FX_MAP.get(fx) || FX_MAP.get('none');
    const factor = Math.max(0.5, Math.min(1.65, 1 + ev * 0.22));
    const ratio = Math.max(0, Math.min(1, fxLevel / 100));

    if (canvas) {
      const filters = [];
      if (!isLow) filters.push(`brightness(${factor.toFixed(3)})`);
      if (!isLow && fxItem && fxItem.id !== 'none' && ratio > 0) {
        filters.push(fxItem.filter);
      }
      canvas.style.filter = filters.length ? filters.join(' ') : 'none';
      canvas.style.transform = mirror ? 'scaleX(-1)' : 'none';
    }

    if (fxHud) {
      const hasFx = fxItem && fxItem.id !== 'none' && ratio > 0;
      fxHud.textContent = hasFx ? `FX: ${fxItem.name}` : '';
      fxHud.classList.toggle('hidden', !hasFx);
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

  function renderFxChips() {
    if (!fxGrid) return;
    const list = activeCat === 'all'
      ? FX_CATALOG
      : FX_CATALOG.filter(item => item.cat === activeCat || item.id === 'none');
    fxGrid.innerHTML = '';
    list.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fx-chip${item.id === fx ? ' active' : ''}`;
      btn.textContent = item.name;
      btn.addEventListener('click', () => {
        fx = item.id;
        settings.set('fx', fx);
        renderFxChips();
        applyCanvasVisuals();
      });
      fxGrid.appendChild(btn);
    });
    try { if (fxIntensityEl && typeof fxIntensityEl === 'object') fxIntensityEl.value = String(fxLevel); } catch (_) {}
    if (fxIntensityVal) fxIntensityVal.textContent = `${fxLevel}%`;
  }

  function applyLiveUi() {
    if (liveLabel) liveLabel.textContent = isLive ? 'LIVE ON' : 'LIVE OFF';
    liveToggle.classList.toggle('live-on', isLive);
    shutterBtn.classList.toggle('live-mode', isLive && mode !== 'video');
  }

  function applyFlashUi() {
    if (!flashToggle) return;
    const labels = { off: '⚡ OFF', on: '⚡ ON', auto: '⚡ AUTO' };
    flashToggle.textContent = labels[flash] || '⚡ OFF';
    flashToggle.classList.toggle('active', flash !== 'off');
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
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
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
    if (!shouldFlash || !screenFlash) return;
    screenFlash.classList.add('active');
    await sleep(140);
    screenFlash.classList.remove('active');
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

  async function enhanceCurrentPhotoWithAi() {
    const img = mediaContainer && mediaContainer.querySelector('img');
    if (!img || !img.src) {
      notify('La mejora IA rápida está disponible en capturas de foto.');
      return;
    }
    aiEnhanceBtn.disabled = true;
    aiEnhanceBtn.textContent = '✦ Mejorando...';
    try {
      const tempImg = new Image();
      tempImg.crossOrigin = 'anonymous';
      await new Promise((res, rej) => {
        tempImg.onload = res;
        tempImg.onerror = rej;
        tempImg.src = img.src;
      });
      const w = tempImg.naturalWidth || 1080;
      const h = tempImg.naturalHeight || 1440;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.filter = 'contrast(1.14) saturate(1.16) brightness(1.04)';
      ctx.drawImage(tempImg, 0, 0, w, h);
      ctx.filter = 'none';

      // Micro-nitidez / realce de borde suave
      const up = document.createElement('canvas');
      up.width = w;
      up.height = h;
      const uctx = up.getContext('2d');
      uctx.filter = 'blur(1.2px)';
      uctx.drawImage(c, 0, 0, w, h);
      uctx.filter = 'none';

      ctx.globalAlpha = 0.22;
      ctx.globalCompositeOperation = 'difference';
      ctx.drawImage(up, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.95));
      if (blob) {
        const nextUrl = URL.createObjectURL(blob);
        img.src = nextUrl;
        if (downloadLink) {
          downloadLink.href = nextUrl;
          downloadLink.download = 'aura35-ai-hd.jpg';
        }
        notify('Calidad mejorada con realce IA.');
      }
    } catch (e) {
      console.warn(e);
      notify('No se pudo aplicar la mejora en esta imagen.');
    } finally {
      aiEnhanceBtn.disabled = false;
      aiEnhanceBtn.textContent = '✦ Mejorar IA';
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
      notify('Archivo listo para tu Historia de Instagram: se abrió la descarga y el acceso directo.');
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

  baseEngine.setPreset(saved.preset);
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.preset, 10) === saved.preset);
  });

  renderFxChips();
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

  if (fxDrawerToggle) {
    fxDrawerToggle.addEventListener('click', () => {
      quickDrawer.classList.remove('open');
      drawerToggle.setAttribute('aria-expanded', 'false');
      const isOpen = fxDrawer.classList.toggle('open');
      fxDrawerToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.querySelectorAll('.fx-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.fx-cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCat = btn.dataset.cat || 'all';
      renderFxChips();
    });
  });

  if (fxIntensityEl) {
    fxIntensityEl.addEventListener('input', (e) => {
      fxLevel = Number(e.target.value);
      if (fxIntensityVal) fxIntensityVal.textContent = `${fxLevel}%`;
      settings.set('fxIntensity', fxLevel);
      applyCanvasVisuals();
    });
  }

  if (fxResetBtn) {
    fxResetBtn.addEventListener('click', () => {
      fx = 'none';
      settings.set('fx', fx);
      renderFxChips();
      applyCanvasVisuals();
    });
  }

  if (flashToggle) {
    flashToggle.addEventListener('click', () => {
      const order = ['off', 'on', 'auto'];
      flash = order[(order.indexOf(flash) + 1) % order.length];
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

  if (aiEnhanceBtn) {
    aiEnhanceBtn.addEventListener('click', enhanceCurrentPhotoWithAi);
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

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const n = parseInt(btn.dataset.preset, 10);
      baseEngine.setPreset(n);
      settings.set('preset', n);
    });
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRecordingVideo) stopVideoRecording();
      const nextMode = btn.dataset.mode;
      mode = (nextMode === 'portrait' || nextMode === 'video') ? nextMode : 'photo';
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
    fxDrawer.classList.remove('open');
    fxDrawerToggle.setAttribute('aria-expanded', 'false');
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
    baseEngine.setStatic(null);
    await camera.flip();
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
        fxDrawer.classList.remove('open');
        drawerToggle.setAttribute('aria-expanded', 'false');
        fxDrawerToggle.setAttribute('aria-expanded', 'false');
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
    fxDrawer.classList.remove('open');
    drawerToggle.setAttribute('aria-expanded', 'false');
    fxDrawerToggle.setAttribute('aria-expanded', 'false');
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
