// Perfiles de rendimiento, monitor de FPS con degradación automática y overlay de depuración (?debug=1)
const PROFILES = {
  high:   { name: 'high',   maxSide: 1920, recordFps: 30, bitrate: 8000000 },
  medium: { name: 'medium', maxSide: 1280, recordFps: 30, bitrate: 5000000 },
  low:    { name: 'low',    maxSide: 960,  recordFps: 24, bitrate: 3000000 }
};
const ORDER = ['high', 'medium', 'low'];
const params = new URLSearchParams(location.search);

let autoDegrade = true;
let level = (() => {
  const forced = params.get('profile'); // ?profile=low|medium|high para pruebas en dispositivos
  if (ORDER.includes(forced)) { autoDegrade = false; return ORDER.indexOf(forced); }
  const cores = navigator.hardwareConcurrency || 8;
  const mem = navigator.deviceMemory || 8;
  return (cores <= 4 || mem <= 3) ? 1 : 0;
})();

const listeners = new Set();
let locked = false;
let frames = 0, winStart = 0, startedAt = 0, baseline = 0, badWindows = 0, lastFps = 0;
let overlay = null, infoProvider = null;

export const profile = () => PROFILES[ORDER[level]];
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const lock = (v) => { locked = !!v; };
export const setInfoProvider = (fn) => { infoProvider = fn; };

function setLevel(n) {
  level = Math.max(0, Math.min(ORDER.length - 1, n));
  baseline = 0; badWindows = 0; startedAt = 0; winStart = 0; frames = 0;
  listeners.forEach(fn => fn(profile()));
}

export function resetMonitor() { winStart = 0; frames = 0; badWindows = 0; startedAt = 0; }

// Se llama una vez por requestAnimationFrame. Mide la salud del hilo principal, no la tasa de la cámara.
export function tick(now) {
  if (!winStart) { winStart = now; if (!startedAt) startedAt = now; frames = 0; return; }
  frames++;
  const el = now - winStart;
  if (el < 1000) return;
  if (el > 2500) { winStart = now; frames = 0; return; } // pestaña oculta o pausa: ventana descartada
  lastFps = frames * 1000 / el;
  frames = 0; winStart = now;
  if (now - startedAt > 3000) { // periodo de calentamiento
    if (lastFps > baseline) baseline = Math.min(lastFps, 120);
    if (baseline >= 20 && lastFps < baseline * 0.75) badWindows++; else badWindows = 0;
    if (autoDegrade && !locked && badWindows >= 3 && level < ORDER.length - 1) setLevel(level + 1);
  }
  if (overlay) {
    const extra = infoProvider ? infoProvider() : '';
    overlay.textContent = `${lastFps.toFixed(0)} fps · ${profile().name}${autoDegrade ? '' : ' (fijo)'} · ${extra}`;
  }
}

if (params.has('debug')) {
  overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;left:8px;top:calc(8px + env(safe-area-inset-top));z-index:200;background:rgba(0,0,0,.7);color:#9f9;font:11px/1.3 ui-monospace,monospace;padding:4px 8px;border-radius:6px;';
  overlay.title = 'Toca para cambiar de perfil';
  overlay.addEventListener('click', () => { autoDegrade = false; setLevel((level + 1) % ORDER.length); });
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
}
