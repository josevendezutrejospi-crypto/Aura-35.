const KEY = 'aura35:settings';
const DEFAULTS = { v: 1, preset: 0, live: true, date: true, grid: false, mode: 'photo' };
let state = { ...DEFAULTS };

function sanitize(p) {
  const out = {};
  if (p && Number.isInteger(p.preset) && p.preset >= 0 && p.preset <= 3) out.preset = p.preset;
  if (p && typeof p.live === 'boolean') out.live = p.live;
  if (p && typeof p.date === 'boolean') out.date = p.date;
  if (p && typeof p.grid === 'boolean') out.grid = p.grid;
  if (p && (p.mode === 'photo' || p.mode === 'portrait')) out.mode = p.mode;
  return out;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULTS, ...sanitize(JSON.parse(raw)) };
  } catch (e) { /* sin almacenamiento: se usan valores por defecto */ }
  return { ...state };
}

export function set(key, value) {
  state[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorado */ }
}
