const KEY = 'aura35:settings';
const DEFAULTS = {
  v: 4,
  preset: -1,
  live: true,
  date: false,
  grid: false,
  mode: 'photo',
  ev: 0,
  wmEnabled: false,
  wmText: '',
  fx: 'none',
  fxIntensity: 80,
  flash: 'off',
  timer: 0,
  mirror: false
};
let state = { ...DEFAULTS };

const VALID_FX = new Set([
  'none',
  'beauty_lashes', 'beauty_retouch', 'beauty_radiant', 'beauty_rosy',
  'bw_elegant', 'bw_silver', 'bw_leica', 'bw_mist',
  'y2k_digicam', 'y2k_flash', 'y2k_cyber',
  'retro_90s', 'retro_vhs', 'retro_polaroid', 'retro_sepia',
  'trend_halation', 'trend_dream', 'trend_neon', 'trend_prism', 'trend_softglow', 'trend_golden',
  'color_teal_orange', 'color_pastel', 'color_velvia'
]);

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

function sanitizeIntensity(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 80;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitize(p) {
  const out = {};
  if (!p || typeof p !== 'object') return out;
  if (Number.isInteger(p.preset) && p.preset >= -1 && p.preset <= 3) out.preset = p.preset;
  if (typeof p.live === 'boolean') out.live = p.live;
  if (typeof p.date === 'boolean') out.date = p.date;
  if (typeof p.grid === 'boolean') out.grid = p.grid;
  if (p.mode === 'photo' || p.mode === 'portrait' || p.mode === 'video') out.mode = p.mode;
  if (p.ev !== undefined) out.ev = sanitizeEv(p.ev);
  if (typeof p.wmEnabled === 'boolean') out.wmEnabled = p.wmEnabled;
  if (p.wmText !== undefined) out.wmText = sanitizeText(p.wmText);
  if (typeof p.fx === 'string' && VALID_FX.has(p.fx)) out.fx = p.fx;
  if (p.fxIntensity !== undefined) out.fxIntensity = sanitizeIntensity(p.fxIntensity);
  if (typeof p.flash === 'string' && VALID_FLASH.has(p.flash)) out.flash = p.flash;
  if (p.timer !== undefined && VALID_TIMER.has(Number(p.timer))) out.timer = Number(p.timer);
  if (typeof p.mirror === 'boolean') out.mirror = p.mirror;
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
  if (key === 'fxIntensity') value = sanitizeIntensity(value);
  state[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorado */ }
}
