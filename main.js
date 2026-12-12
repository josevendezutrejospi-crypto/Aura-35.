// AURA 35 v0.2.0 — Fase A: módulos, ajustes y perfiles de rendimiento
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

const engine = createEngine({ canvas, video, notify });
if (!engine) {
  notify('Este dispositivo no soporta WebGL.');
} else {
  const camera = createCamera(video, notify);
  const saved = settings.load();
  let isLive = saved.live;
  let showDate = saved.date;
  let busy = false;
  let hideTimer = null;

  if (badge) {
    badge.classList.remove('recording');
    badge.style.display = 'none';
    badge.style.visibility = 'hidden';
  }

  perf.setInfoProvider(engine.info);
  initPreview();

  engine.setPreset(saved.preset);
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.preset, 10) === saved.preset);
  });
  $('liveToggle').textContent = isLive ? 'LIVE 3s: ON' : 'LIVE 3s: OFF';
  $('liveToggle').classList.toggle('active', isLive);
  shutterBtn.classList.toggle('live-mode', isLive);
  $('dateToggle').classList.toggle('active', showDate);

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const n = parseInt(btn.dataset.preset, 10);
      engine.setPreset(n);
      settings.set('preset', n);
    });
  });

  $('liveToggle').addEventListener('click', (e) => {
    isLive = !isLive;
    e.target.textContent = isLive ? 'LIVE 3s: ON' : 'LIVE 3s: OFF';
    e.target.classList.toggle('active', isLive);
    shutterBtn.classList.toggle('live-mode', isLive);
    settings.set('live', isLive);
  });

  $('dateToggle').addEventListener('click', (e) => {
    showDate = !showDate;
    e.target.classList.toggle('active', showDate);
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
    try {
      if (isLive && !engine.hasStatic()) {
        try {
          showPreview(await capture.live({
            canvas,
            engine,
            onStart: () => {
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

