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
const shutterBtn = $('shutterBtn');
const badge = $('liveBadge');
const gridOverlay = $('gridOverlay');
const quickDrawer = $('quickDrawer');
const drawerToggle = $('drawerToggle');
const gridToggle = $('gridToggle');
const dateToggle = $('dateToggle');
const liveToggle = $('liveToggle');
const liveLabel = $('liveLabel');

function syncPerfBody() {
  const p = perf.profile();
  if (p && p.name) document.body.dataset.perf = p.name;
}

const engine = createEngine({ canvas, video, notify });
if (!engine) {
  notify('Este dispositivo no soporta WebGL.');
} else {
  const camera = createCamera(video, notify);
  const saved = settings.load();
  let isLive = saved.live;
  let showDate = saved.date;
  let showGrid = saved.grid;
  let mode = saved.mode;
  let busy = false;
  let hideTimer = null;

  syncPerfBody();
  perf.onChange(syncPerfBody);

  if (badge) {
    badge.classList.remove('recording');
    badge.style.display = 'none';
    badge.style.visibility = 'hidden';
  }

  perf.setInfoProvider(engine.info);
  initPreview();

  function applyLiveUi() {
    if (liveLabel) liveLabel.textContent = isLive ? 'LIVE ON' : 'LIVE OFF';
    liveToggle.classList.toggle('live-on', isLive);
    shutterBtn.classList.toggle('live-mode', isLive);
  }

  function applyGridUi() {
    gridOverlay.classList.toggle('visible', showGrid);
    gridToggle.textContent = showGrid ? 'ON' : 'OFF';
    gridToggle.classList.toggle('active', showGrid);
  }

  function applyDateUi() {
    dateToggle.textContent = showDate ? 'ON' : 'OFF';
    dateToggle.classList.toggle('active', showDate);
  }

  function applyModeUi() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  engine.setPreset(saved.preset);
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.preset, 10) === saved.preset);
  });
  applyLiveUi();
  applyGridUi();
  applyDateUi();
  applyModeUi();

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const n = parseInt(btn.dataset.preset, 10);
      engine.setPreset(n);
      settings.set('preset', n);
    });
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode === 'portrait' ? 'portrait' : 'photo';
      applyModeUi();
      settings.set('mode', mode);
      if (mode === 'portrait') {
        notify('Modo Retrato seleccionado (efecto simulado en Fase D).');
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
    if (busy || camera.isBusy()) return;
    engine.setStatic(null);
    await camera.flip();
  });

  $('uploadInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || busy) return;
    try {
      engine.setStatic(await loadStaticImage(file, engine.photoMaxSide()));
    } catch (err) {
      console.warn(err);
      notify('No se pudo abrir la imagen.');
    }
  });

  shutterBtn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    shutterBtn.disabled = true;
    quickDrawer.classList.remove('open');
    drawerToggle.setAttribute('aria-expanded', 'false');
    try {
      if (isLive && !engine.hasStatic()) {
        try {
          showPreview(await capture.live({
            canvas,
            engine,
            onStart: () => {
              liveToggle.classList.add('recording');
              if (badge) {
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
      engine.setPaused(true);
      hideTimer = setTimeout(() => camera.stop(), 15000);
    } else {
      clearTimeout(hideTimer);
      engine.setPaused(false);
      if (!camera.isActive() && !engine.hasStatic() && !busy) camera.start();
    }
  });

  engine.start();
  camera.start();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW no registrado', e));
  });
}
