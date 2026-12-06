// Small shared helpers: maths, easing, colour, randomness, noise.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));
export const smoothstep = (a, b, v) => { const t = clamp(invLerp(a, b, v)); return t * t * (3 - 2 * t); };
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angleLerp = (a, b, t) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; };
/** Frame-rate independent exponential approach. rate ~ "how much per second". */
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};

// ---------- randomness ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const chance = (p) => Math.random() < p;
export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
export function weightedPick(items, weightFn, rng = Math.random) {
  let total = 0;
  const ws = items.map((it) => { const w = Math.max(0, weightFn(it)); total += w; return w; });
  if (total <= 0) return items[Math.floor(rng() * items.length)];
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

// ---------- 1D value noise (smooth wandering) ----------
const NOISE_N = 256;
const noiseTable = Array.from({ length: NOISE_N }, () => Math.random());
export function noise1(x) {
  const i = Math.floor(x), f = x - i;
  const a = noiseTable[((i % NOISE_N) + NOISE_N) % NOISE_N];
  const b = noiseTable[(((i + 1) % NOISE_N) + NOISE_N) % NOISE_N];
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u; // 0..1
}

// ---------- colour ----------
export function hexToRgb(hex) {
  let h = String(hex || '#ffffff').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return { r: 255, g: 255, b: 255 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export const rgbToHex = ({ r, g, b }) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex({ r: lerp(A.r, B.r, t), g: lerp(A.g, B.g, t), b: lerp(A.b, B.b, t) });
}
export const darken = (hex, t) => mixHex(hex, '#2a1633', t);
export const lighten = (hex, t) => mixHex(hex, '#fff6ea', t);
export function rgba(hex, a) { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
/** Interpolate between colour keyframes [[t, hex], ...] for t in 0..1 (wraps). */
export function gradientAt(keys, t) {
  t = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, c0] = keys[i], [t1, c1] = keys[i + 1];
    if (t >= t0 && t <= t1) return mixHex(c0, c1, ease.inOutSine(invLerp(t0, t1, t)));
  }
  return keys[keys.length - 1][1];
}

// ---------- text ----------
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export function timeAgoText(ms) {
  const m = ms / 60000;
  if (m < 2) return 'a moment';
  if (m < 60) return `${Math.round(m)} minutes`;
  const h = m / 60;
  if (h < 2) return 'about an hour';
  if (h < 24) return `${Math.round(h)} hours`;
  const d = h / 24;
  if (d < 2) return 'a whole day';
  if (d < 14) return `${Math.round(d)} days`;
  const w = d / 7;
  if (w < 9) return `${Math.round(w)} weeks`;
  return 'ages and ages';
}
export function safe(fn, fallback) {
  try { return fn(); } catch (e) { console.warn('[safe]', e); return fallback; }
}
/** Keep `c.busyWith = tag` on exactly the characters in `who` (others with that tag are released). Stops
 *  chores, chats, curiosity and errands from pulling a witch out of a fight or a moment. */
export function markBusy(chars, who, tag) { for (const c of chars) { if (who.has(c)) c.busyWith = tag; else if (c.busyWith === tag) c.busyWith = null; } }
export const MAIN_S = 1.12;   // the main island's size multiplier (its rim radius is W * MAIN_S in the scene)
