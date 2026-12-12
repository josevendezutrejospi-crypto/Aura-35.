// Ajustes del usuario en una sola clave de localStorage (siempre con try/catch: puede fallar o estar vacío)
const KEY = 'aura35:settings';
const DEFAULTS = { v: 1, preset: 0, live: true, date: true };
let state = { ...DEFAULTS };

function sanitize(p) {
  const out = {};
  if (p && Number.isInteger(p.preset) && p.preset >= 0 && p.preset <= 3) out.preset = p.preset;
  if (p && typeof p.live === 'boolean') out.live = p.live;
  if (p && typeof p.date === 'boolean') out.date = p.date;
  return out;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULTS, ...sanitize(JSON.parse(raw)) };
  } catch (e) { /* sin almacenamiento: se usan los valores por defecto */ }
  return { ...state };
}

export function set(key, value) {
  state[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* se ignora */ }
}
