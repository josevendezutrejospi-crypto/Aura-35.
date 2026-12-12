const KEY = 'aura35:settings';
const DEFAULTS = {
  v: 2,
  preset: 0,
  live: true,
  date: true,
  grid: false,
  mode: 'photo',
  ev: 0,
  wmEnabled: false,
  wmText: ''
};
let state = { ...DEFAULTS };

function sanitizeText(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n]+/g, ' ').slice(0, 24);
}

function sanitizeEv(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(-2, Math.min(2, num));
  return Math.round(clamped * 10) / 10;
}

function sanitize(p) {
  const out = {};
  if (!p || typeof p !== 'object') return out;
  if (Number.isInteger(p.preset) && p.preset >= 0 && p.preset <= 3) out.preset = p.preset;
  if (typeof p.live === 'boolean') out.live = p.live;
  if (typeof p.date === 'boolean') out.date = p.date;
  if (typeof p.grid === 'boolean') out.grid = p.grid;
  if (p.mode === 'photo' || p.mode === 'portrait') out.mode = p.mode;
  if (p.ev !== undefined) out.ev = sanitizeEv(p.ev);
  if (typeof p.wmEnabled === 'boolean') out.wmEnabled = p.wmEnabled;
  if (p.wmText !== undefined) out.wmText = sanitizeText(p.wmText);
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
  if (key === 'ev') value = sanitizeEv(value);
  if (key === 'wmText') value = sanitizeText(value);
  state[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorado */ }
}
