const KEY = 'aura35:settings';
const DEFAULTS = {
  v: 6,
  live: false,
  date: false,
  grid: false,
  mode: 'photo',
  ev: 0,
  wmEnabled: false,
  wmText: '',
  flash: 'off',
  timer: 0,
  mirror: false,
  glassLevel: 100
};
let state = { ...DEFAULTS };

const VALID_FLASH = new Set(['off', 'on', 'auto']);
const VALID_TIMER = new Set([0, 3, 10]);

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

function sanitizeGlass(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 75;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitize(p) {
  const out = {};
  if (!p || typeof p !== 'object') return out;
  if (typeof p.live === 'boolean') out.live = p.live;
  if (typeof p.date === 'boolean') out.date = p.date;
  if (typeof p.grid === 'boolean') out.grid = p.grid;
  if (p.mode === 'photo' || p.mode === 'portrait' || p.mode === 'video') out.mode = p.mode;
  if (p.ev !== undefined) out.ev = sanitizeEv(p.ev);
  if (typeof p.wmEnabled === 'boolean') out.wmEnabled = p.wmEnabled;
  if (p.wmText !== undefined) out.wmText = sanitizeText(p.wmText);
  if (typeof p.flash === 'string' && VALID_FLASH.has(p.flash)) out.flash = p.flash;
  if (p.timer !== undefined && VALID_TIMER.has(Number(p.timer))) out.timer = Number(p.timer);
  if (typeof p.mirror === 'boolean') out.mirror = p.mirror;
  if (p.glassLevel !== undefined) out.glassLevel = sanitizeGlass(p.glassLevel);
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
  if (key === 'glassLevel') value = sanitizeGlass(value);
  state[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorado */ }
}
