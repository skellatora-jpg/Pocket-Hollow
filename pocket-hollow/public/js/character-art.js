// 3D procedural character models (Three.js primitives + canvas-drawn anime faces).
//  - Humanoids (anime proportions, jointed limbs): the main witch (bent hat + star charm, rosy bob
//    with side braids, lilac capelet, plum dress, striped stockings) and her witchy friends:
//    hedge-witch (flower crown, leaf shawl), alchemist (goggles, apron, glowing flask) and
//    star-seer (midnight hooded cloak, crescent clasp).
//  - Familiars: round squishy critters (puff, bun, mochi, drop, moth, bear).
//  - Egg: the sleepy mystery egg.
import * as THREE from 'three';
import { toon, outline, canvasTex, W } from './render.js';
import { clamp, damp, angleLerp, TAU, pick, lighten, darken, rgba, lerp } from './util.js';
import { applyPose, poseYaw } from './poses.js';

export const FAMILIAR_SPECIES = ['puff', 'bun', 'mochi', 'drop', 'moth', 'bear'];
export const FRIEND_SPECIES = ['hedgewitch', 'alchemist', 'starseer', 'wizard'];
/** Boys in the cast (for he/him in UI lines). Everyone else is she/her. */
export const HE_SPECIES = new Set(['wizard']);
export const isHe = (c) => HE_SPECIES.has(c?.look?.species || c?.species);
export const SPECIES = ['witch', ...FRIEND_SPECIES, ...FAMILIAR_SPECIES];
export const BODY_COLORS = ['#9fe3c8', '#ffc3a0', '#c9b0f0', '#ffe39b', '#ffb3c7', '#b8e0f0', '#f6d6ff', '#d7f0a8'];
export const WITCH_LOOKS = {
  hair: ['#c97b84', '#8a5a7a', '#f2c4a8', '#5e4a7a', '#e7a5b8', '#a86f5c'],
  hat: ['#5b3a7a', '#3f3a6e', '#7a3f62', '#2f4a5e'],
  cloak: ['#c9b0f0', '#9fe3c8', '#ffc3a0', '#ffb3c7'],
  dress: ['#7b4f9e', '#5d6aa8', '#9a5a7e', '#4f7c86'],
  eyes: ['#e0913a', '#5fae90', '#9b6bd6', '#d4607e', '#4e8fc4'],
};
// Default looks for the cast; each friend has a couple of palettes so two of a kind still differ.
const ROLE_LOOKS = {
  witch: [{ hair: '#c97b84', hat: '#5b3a7a', cloak: '#c9b0f0', dress: '#7b4f9e', eyeColor: '#e0913a', skin: '#ffe4d6', ribbon: '#9fe3c8', voice: 1.12 }],
  hedgewitch: [
    { hair: '#e8b07a', cloak: '#7fbf9a', dress: '#a9c98a', eyeColor: '#5fae90', skin: '#ffe0cc', voice: 1.05 },
    { hair: '#8a5a46', cloak: '#6fa88e', dress: '#d6b98a', eyeColor: '#7a9a4a', skin: '#f6d2b8', voice: 1.0 },
  ],
  alchemist: [
    { hair: '#e7a5b8', cloak: '#ffc3a0', dress: '#b5674e', eyeColor: '#4e8fc4', skin: '#ffe4d6', potion: '#9fe3c8', voice: 1.18 },
    { hair: '#3f3a6e', cloak: '#ffe39b', dress: '#7a4a5e', eyeColor: '#d4607e', skin: '#f3cfb6', potion: '#ffb3c7', voice: 1.1 },
  ],
  starseer: [
    { hair: '#e6e8ff', cloak: '#3b3a78', dress: '#7a86c8', eyeColor: '#9b6bd6', skin: '#fde6dc', voice: 0.95 },
    { hair: '#b8e0f0', cloak: '#2f3f6e', dress: '#c9b0f0', eyeColor: '#e0913a', skin: '#ffe4d6', voice: 0.98 },
  ],
  wizard: [
    { hair: '#7a5240', hat: '#33507e', cloak: '#3f5f96', dress: '#fff1dc', scarf: '#ffb08a', eyeColor: '#4e8fc4', skin: '#ffe4d6', voice: 0.86 },
    { hair: '#e8c07a', hat: '#4a3a7a', cloak: '#5d4a96', dress: '#f6e3c4', scarf: '#9fe3c8', eyeColor: '#5fae90', skin: '#fde6dc', voice: 0.9 },
    { hair: '#3e3550', hat: '#2f5a5e', cloak: '#3f7a7a', dress: '#fff1dc', scarf: '#ffe39b', eyeColor: '#e0913a', skin: '#f3cfb6', voice: 0.84 },
  ],
};
export function defaultLook(species = 'witch') {
  return { species, accessory: species === 'witch' ? 'star' : null, ...pick(ROLE_LOOKS[species] || ROLE_LOOKS.witch) };
}
export function defaultWitchLook() { return defaultLook('witch'); }
export const isHumanoid = (species) => species === 'witch' || FRIEND_SPECIES.includes(species);
const INK = '#2b1d33';
const OL = 0.022; // outline thickness

// ---------------------------------------------------------------- faces
const faceCache = new Map();
function faceTexture(look, a, style) {
  const blinkStep = a.blink > 0.75 ? 2 : a.blink > 0.3 ? 1 : 0;
  const lx = Math.round(clamp(a.lookX || 0, -1, 1) * 2), ly = Math.round(clamp(a.lookY || 0, -1, 1) * 1);
  const eyes = a.sleeping ? 'closed' : a.eyes || 'normal', mouth = a.sleeping ? 'sleep' : a.mouth || 'smile';
  const blushStep = Math.round(clamp(a.blush ?? 0.3) * 3);
  const munch = mouth === 'munch' ? Math.round(Math.abs(Math.sin((a.munch || 0) * 12)) * 2) : 0;
  const he = HE_SPECIES.has(look.species) || !!look.he;
  const key = `${style}|${he ? 'he' : ''}|${look.eyeStyle || ''}|${look.eyeColor}|${look.skin}|${eyes}|${mouth}|${blinkStep}|${lx}|${ly}|${blushStep}|${munch}`;
  let tex = faceCache.get(key);
  if (tex) { faceCache.delete(key); faceCache.set(key, tex); return tex; }
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  paintFace(g, { eyes, mouth, blink: [0, 0.55, 1][blinkStep], lx: lx / 2, ly, blush: blushStep / 3, munch: munch / 2, eyeColor: look.eyeColor || '#e0913a', skin: look.skin || '#ffe4d6', style, he, estyle: look.eyeStyle || 'classic' });
  tex = canvasTex(c);
  faceCache.set(key, tex);
  if (faceCache.size > 160) { const k = faceCache.keys().next().value; faceCache.get(k).dispose(); faceCache.delete(k); }
  return tex;
}

function paintFace(g, f) {
  const anime = f.style === 'witch';
  let ex = anime ? 74 : 70, ey = anime ? 98 : 104, rx = anime ? 30 : 22, ry = anime ? 38 : 26;
  // boys get narrower, calmer eyes set a touch lower, proper straight brows and only a hint of blush
  if (f.he) { ex -= 2; ey += 8; rx *= 0.86; ry *= 0.68; }
  // blush
  const bA = f.he ? 0.08 + f.blush * 0.3 : 0.25 + f.blush * 0.5;
  for (const s of [-1, 1]) {
    const bx = 128 + s * (anime ? 84 : 80), by = anime ? 160 : 150;
    const gr = g.createRadialGradient(bx, by, 2, bx, by, 26);
    gr.addColorStop(0, rgba('#ff7fa2', bA)); gr.addColorStop(1, rgba('#ff7fa2', 0));
    g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, 30, 18, 0, 0, TAU); g.fill();
    if (f.blush > 0.65) { g.strokeStyle = rgba('#e0607f', 0.7); g.lineWidth = 3; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(bx + i * 9 - 3, by + 6); g.lineTo(bx + i * 9 + 4, by - 6); g.stroke(); } }
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = 128 + s * ex + f.lx * 7, y = ey + f.ly * 5;
    g.strokeStyle = INK; g.fillStyle = INK;
    if (f.he && f.eyes !== 'sad' && f.eyes !== 'grumpy') {
      const lift = f.eyes === 'wide' ? 8 : f.eyes === 'happy' ? 4 : 0;
      g.lineWidth = 10; g.beginPath(); g.moveTo(x - s * rx * 0.95, y - ry - 20 - lift); g.quadraticCurveTo(x, y - ry - 27 - lift, x + s * rx * 1.05, y - ry - 22 - lift); g.stroke();
    }
    switch (f.eyes) {
      case 'happy': g.lineWidth = 9; g.beginPath(); g.arc(x, y + 14, rx * 0.85, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); break;
      case 'closed': g.lineWidth = 8; g.beginPath(); g.arc(x, y - 6, rx * 0.8, Math.PI * 0.18, Math.PI * 0.82); g.stroke(); if (anime && !f.he) { g.beginPath(); g.moveTo(x + s * rx * 0.75, y + 8); g.lineTo(x + s * rx * 1.05, y + 2); g.stroke(); } break;
      case 'heart': heart(g, x, y + 6, rx * 1.25, '#ff5f8a'); break;
      case 'sleepy':
        eyeShape(g, x, y + 10, rx, ry * 0.55, f, s, anime);
        g.lineWidth = 8; g.beginPath(); g.moveTo(x - rx * 1.05, y + 2); g.quadraticCurveTo(x, y - 6, x + rx * 1.05, y + 2); g.stroke(); break;
      default: {
        const wide = f.eyes === 'wide' ? 1.15 : 1;
        const open = 1 - f.blink * 0.94;
        if (open < 0.12) { g.lineWidth = 8; g.beginPath(); g.arc(x, y - 4, rx * 0.85, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); break; }
        eyeShape(g, x, y, rx * wide, ry * wide * open, f, s, anime, f.eyes === 'wide');
        if (f.eyes === 'sad') { g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * rx * 0.9, y - ry - 16); g.lineTo(x + s * rx * 0.6, y - ry - 26); g.stroke(); }
        if (f.eyes === 'grumpy') { g.lineWidth = 7; g.beginPath(); g.moveTo(x - s * rx * 0.9, y - ry - 26); g.lineTo(x + s * rx * 0.7, y - ry - 12); g.stroke(); }
      }
    }
  }
  // mouth
  const mx = 128, my = anime ? 176 : 170;
  g.strokeStyle = INK; g.lineWidth = 6;
  switch (f.mouth) {
    case 'open': case 'laugh':
      g.fillStyle = '#7a2e4c'; g.beginPath(); g.moveTo(mx - 16, my - 4); g.quadraticCurveTo(mx, my + 26, mx + 16, my - 4); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
      g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(mx, my + 8, 7, 4, 0, 0, TAU); g.fill(); break;
    case 'o': g.fillStyle = '#7a2e4c'; g.beginPath(); g.ellipse(mx, my + 2, 8, 10, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.stroke(); break;
    case 'yawn': g.fillStyle = '#7a2e4c'; g.beginPath(); g.ellipse(mx, my + 4, 12, 17, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.stroke(); break;
    case 'w': g.beginPath(); g.moveTo(mx - 15, my); g.quadraticCurveTo(mx - 7, my + 11, mx, my); g.quadraticCurveTo(mx + 7, my + 11, mx + 15, my); g.stroke(); break;
    case 'flat': g.beginPath(); g.moveTo(mx - 9, my + 3); g.lineTo(mx + 9, my + 3); g.stroke(); break;
    case 'frown': g.beginPath(); g.arc(mx, my + 14, 11, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); break;
    case 'wobble': g.beginPath(); g.moveTo(mx - 14, my + 3); for (let i = 1; i <= 4; i++) g.lineTo(mx - 14 + i * 7, my + 3 + (i % 2 ? -4 : 4)); g.stroke(); break;
    case 'munch': g.fillStyle = '#7a2e4c'; g.beginPath(); g.ellipse(mx, my + 2, 10, 3 + f.munch * 8, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.stroke(); break;
    case 'sleep': g.lineWidth = 4; g.beginPath(); g.ellipse(mx, my + 3, 4, 5, 0, 0, TAU); g.stroke(); break;
    default: g.beginPath(); g.arc(mx, my - 4, 11, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }
}
function eyeShape(g, x, y, rx, ry, f, s, anime, wide) {
  const es = f.estyle || 'classic';
  if (es === 'dot' || (!anime && es === 'classic')) anime = false;
  if (anime && es === 'gentle') { ry *= 0.78; y += ry * 0.18; }
  if (!anime && es === 'dot' && f.style === 'witch') { rx *= 0.62; ry *= 0.62; }
  if (anime) {
    // iris with vertical gradient (dark top -> warm bottom), pupil, big sparkles, thick upper lash
    const gr = g.createLinearGradient(x, y - ry, x, y + ry);
    gr.addColorStop(0, '#2b1d33'); gr.addColorStop(0.45, darken(f.eyeColor, 0.35)); gr.addColorStop(1, lighten(f.eyeColor, 0.25));
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(43,29,51,0.85)'; g.beginPath(); g.ellipse(x + f.lx * 4, y - ry * 0.05, rx * (wide ? 0.32 : 0.45), ry * (wide ? 0.35 : 0.5), 0, 0, TAU); g.fill();
    g.fillStyle = '#ffffff';
    if (f.he) {
      // one small, square-ish catchlight; a straight heavy upper lid; no lash flick
      g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.32, rx * 0.22, ry * 0.2, -0.3, 0, TAU); g.fill();
      g.strokeStyle = INK; g.lineWidth = 10;
      g.beginPath(); g.moveTo(x - rx * 1.08, y - ry * 0.62); g.quadraticCurveTo(x, y - ry * 1.18, x + rx * 1.08, y - ry * 0.62); g.stroke();
    } else {
    g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.42, rx * 0.34, ry * 0.28, -0.3, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + rx * 0.4, y + ry * 0.4, rx * 0.15, 0, TAU); g.fill();
    g.globalAlpha = 0.6; g.beginPath(); g.arc(x + rx * 0.1, y + ry * 0.62, rx * 0.08, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = INK; g.lineWidth = 9;
    g.beginPath(); g.ellipse(x, y + 2, rx * 1.08, ry * 1.02, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * rx * 0.95, y - ry * 0.55); g.lineTo(x + s * rx * 1.3, y - ry * 0.78); g.stroke();
    }
    g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rx * 0.95, ry * 0.98, 0, Math.PI * 0.3, Math.PI * 0.7); g.stroke();
    if (es === 'starry') { g.fillStyle = '#fff6c8'; starPath(g, x + f.lx * 4, y + ry * 0.05, rx * 0.42, rx * 0.18); g.fill(); }
    if (es === 'heart') heart(g, x + rx * 0.3, y + ry * 0.3, rx * 0.5, '#ffd6e4');
    if (es === 'gentle') { g.lineWidth = 4; g.beginPath(); g.moveTo(x - rx * 0.8, y + ry * 1.25); g.quadraticCurveTo(x, y + ry * 1.45, x + rx * 0.8, y + ry * 1.25); g.stroke(); }
    if (es === 'lashes' && !f.he) { g.lineWidth = 5; for (const k of [0.55, 0.85]) { g.beginPath(); g.moveTo(x + s * rx * k, y - ry * (1.05 - k * 0.3)); g.lineTo(x + s * rx * (k + 0.3), y - ry * (1.3 - k * 0.3)); g.stroke(); } }
  } else {
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.38, ry * 0.36, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + rx * 0.35, y + ry * 0.4, rx * 0.16, 0, TAU); g.fill();
  }
}
function starPath(g, x, y, r1, r2, n = 5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + (i / (n * 2)) * TAU; i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
function heart(g, x, y, s, color) {
  g.fillStyle = color; g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  g.fill();
}

function faceDecal(radius, style) {
  const geo = new THREE.SphereGeometry(radius * 1.012, 32, 20, Math.PI / 2 - 0.95, 1.9, 1.15, 1.25);
  const mat = new THREE.MeshToonMaterial({ transparent: true, alphaTest: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  mat.gradientMap = toon('#fff').gradientMap;
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 2;
  m.userData.style = style;
  return m;
}

// ---------------------------------------------------------------- shared bits
let shadowTex = null;
function shadowMesh() {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(30,12,44,0.55)'); gr.addColorStop(0.6, 'rgba(30,12,44,0.3)'); gr.addColorStop(1, 'rgba(30,12,44,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 1;
  return m;
}
const mesh = (geo, color, ol = OL, opts) => { const m = new THREE.Mesh(geo, toon(color, opts)); if (ol) outline(m, ol); return m; };
function stripeTex(a, b) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * 8, 8, 8); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); t.magFilter = THREE.NearestFilter; return t;
}
function starShape(r1, r2, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) { const r = i % 2 ? r2 : r1, a = (i / (n * 2)) * TAU + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  return s;
}

// ---------------------------------------------------------------- humanoids
// Chibi witches (about 2 heads tall) with jointed limbs: hips -> knees, shoulders -> elbows.
// The body is modelled at "body scale" and then squashed into a small, stubby `lower` group
// (BODY_Y tall, BODY_XZ wide); the head is built at "head scale" (skull radius 0.6) and scaled by HEAD_S.
const HIP = 0.92, THIGH = 0.4, SHIN = 0.38, NECK_TOP = 1.72;
const BODY_Y = 0.6, BODY_XZ = 0.82, HEAD_S = 0.8;

function lathe(points, color, ol = OL, opts, phi0 = 0, phiLen = TAU) {
  return mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 28, phi0, phiLen), color, ol, opts);
}
function leaf(color, s = 1) { const m = mesh(new THREE.SphereGeometry(0.08 * s, 8, 6), color, 0.01); m.scale.set(1, 0.45, 1.9); return m; }
function flower(color, r = 0.06) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const p = mesh(new THREE.SphereGeometry(r, 8, 6), color, 0.008); p.scale.set(1, 0.5, 1); p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(p); }
  const mid = mesh(new THREE.SphereGeometry(r * 0.6, 8, 6), '#ffe39b', 0.006); mid.position.y = r * 0.25; g.add(mid);
  return g;
}

function buildLegs(body, parts, look) {
  const legMat = look.stockings === 'stripes'
    ? new THREE.MeshToonMaterial({ map: stripeTex(look.stockA || '#9fe3c8', look.stockB || '#fff1dc'), gradientMap: toon('#fff').gradientMap })
    : toon(look.tights || '#4a3a5e');
  parts.legs = []; parts.knees = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.1, HIP, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, THIGH, 12), legMat); thigh.position.y = -THIGH / 2; outline(thigh, OL); leg.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -THIGH; leg.add(knee);
    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), legMat); knee.add(kneeBall);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.05, SHIN, 12), legMat); shin.position.y = -SHIN / 2; outline(shin, OL); knee.add(shin);
    const bootCol = look.boots || '#6b4a5e';
    const cuff = mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.14, 12), bootCol, 0.016); cuff.position.y = -SHIN + 0.06; knee.add(cuff);
    const boot = mesh(new THREE.SphereGeometry(0.085, 12, 8), bootCol, 0.016); boot.scale.set(1, 0.75, 1.55); boot.position.set(0, -SHIN - 0.02, 0.045); knee.add(boot);
    body.add(leg); parts.legs.push(leg); parts.knees.push(knee);
  }
}

function buildArms(body, parts, look, sleeveCol, opts = {}) {
  const skin = look.skin || '#ffe4d6';
  parts.arms = []; parts.elbows = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.21, 1.57, 0);
    const puff = mesh(new THREE.SphereGeometry(opts.puff ?? 0.085, 12, 8), sleeveCol, 0.016); puff.position.y = -0.03; arm.add(puff);
    const upper = mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.28, 10), opts.long ? sleeveCol : skin, 0.016); upper.position.y = -0.15; arm.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.29; arm.add(elbow);
    const fore = mesh(new THREE.CylinderGeometry(opts.long ? 0.08 : 0.05, opts.long ? 0.06 : 0.044, 0.25, 10), opts.long ? sleeveCol : skin, 0.016); fore.position.y = -0.12; elbow.add(fore);
    if (opts.cuff) { const c = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14), opts.cuff, 0.008); c.rotation.x = Math.PI / 2; c.position.y = -0.23; elbow.add(c); }
    const hand = mesh(new THREE.SphereGeometry(0.052, 10, 8), skin, 0.014); hand.scale.set(0.9, 1.15, 0.8); hand.position.y = -0.29; elbow.add(hand);
    arm.rotation.z = s * 0.14;
    body.add(arm); parts.arms.push(arm); parts.elbows.push(elbow);
  }
}

function buildTorso(body, parts, look, top, skirt, skirtLen = 0.5, hemR = 0.43) {
  const torso = lathe([[0.001, 1.18], [0.165, 1.18], [0.155, 1.3], [0.175, 1.42], [0.19, 1.52], [0.17, 1.6], [0.09, 1.66], [0.001, 1.67]], top); body.add(torso);
  const hemY = 1.24 - skirtLen;
  const sk = lathe([[0.001, hemY], [hemR, hemY], [hemR - 0.005, hemY + 0.05], [Math.min(0.3, hemR - 0.01), hemY + skirtLen * 0.55], [0.19, 1.2], [0.17, 1.26], [0.001, 1.26]], skirt); body.add(sk);
  parts.skirt = sk;
  const neck = mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.14, 10), look.skin || '#ffe4d6', 0.012); neck.position.y = 1.67; body.add(neck);
  return { hemY };
}

/** Head contents at head scale. Hair style: 'bob-braids' | 'long-wavy' | 'short-messy' | 'hime'. */
function buildHead(body, parts, look, style) {
  const skin = look.skin || '#ffe4d6';
  const head = new THREE.Group(); head.position.y = NECK_TOP * BODY_Y - 0.03; head.scale.setScalar(HEAD_S); (body.parent || body).add(head); parts.head = head;
  const skull = mesh(new THREE.SphereGeometry(0.6, 32, 24), skin); skull.position.y = 0.52; skull.scale.set(1.02, 0.97, 1); head.add(skull);
  // tiny ears peeking from the hair
  for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.09, 8, 6), skin, 0.02); ear.scale.set(0.6, 1, 0.8); ear.position.set(s * 0.6, 0.45, 0.02); head.add(ear); }
  const face = faceDecal(0.6, 'witch'); face.position.copy(skull.position); face.scale.copy(skull.scale); head.add(face); parts.face = face;
  const hairCol = look.hair || '#c97b84';
  const hairMat = toon(hairCol, { side: THREE.DoubleSide });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 16, 0, TAU, 0, 1.12), hairMat); cap.position.y = 0.53; outline(cap, OL); head.add(cap);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.665, 32, 16, Math.PI / 2 + 1.0, TAU - 2.0, 0.9, 1.35), hairMat); back.position.y = 0.53; outline(back, OL); head.add(back);
  // bangs
  const nB = style === 'short-messy' || style === 'tousled' ? 5 : 6;
  for (let i = 0; i < nB; i++) {
    const t = i / (nB - 1) - 0.5;
    const bang = mesh(new THREE.SphereGeometry(0.15, 12, 8), hairCol); bang.scale.set(1, style === 'hime' ? 1.35 : style === 'tousled' ? 1.2 : 1.55, 0.55);
    bang.position.set(t * 0.78, 0.86 - Math.abs(t) * 0.12, 0.5 - Math.abs(t) * 0.16); bang.rotation.set(-0.35, t * 0.6, -t * 0.5);
    head.add(bang);
  }
  // an ahoge (the single springy strand), because anime
  const ahoge = new THREE.Group(); ahoge.position.set(0.05, 1.15, 0.1); head.add(ahoge); parts.ahoge = ahoge;
  const strand = mesh(new THREE.TorusGeometry(0.12, 0.028, 6, 12, Math.PI * 1.2), hairCol, 0.012); strand.rotation.set(0, Math.PI / 2, 0.4); strand.position.y = 0.1; ahoge.add(strand);
  parts.braids = [];
  const chain = (s, x, y, z, links, r0, tieCol, tip = true) => {
    let parent = new THREE.Group(); parent.position.set(x, y, z); head.add(parent); parts.braids.push(parent);
    for (let k = 0; k < links; k++) {
      const r = r0 - k * (r0 * 0.1);
      const link = mesh(new THREE.SphereGeometry(r, 10, 8), hairCol, 0.015); link.scale.set(1, 1.3, 1); parent.add(link);
      const next = new THREE.Group(); next.position.y = -r * 2.15; parent.add(next); parent = next;
    }
    if (tieCol) { const tie = mesh(new THREE.SphereGeometry(0.06, 8, 6), tieCol, 0.012); parent.add(tie); }
    if (tip) { const tuft = mesh(new THREE.ConeGeometry(0.075, 0.18, 8), hairCol, 0.012); tuft.position.y = -0.1; tuft.rotation.x = Math.PI; parent.add(tuft); }
  };
  if (style === 'bob-braids') {
    for (const s of [-1, 1]) {
      const lock = mesh(new THREE.SphereGeometry(0.2, 12, 10), hairCol); lock.scale.set(1, 2.0, 1.3); lock.position.set(s * 0.56, 0.42, 0.12); lock.rotation.z = s * 0.12; head.add(lock);
      chain(s, s * 0.58, 0.08, 0.05, 5, 0.1, look.ribbon || '#9fe3c8');
    }
  } else if (style === 'long-wavy') {
    // a curtain of soft waves down the back, plus face-framing locks
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6 - 0.5) * 2.2;
      chain(0, Math.sin(a) * 0.5, 0.25, Math.cos(a) * 0.5 - 0.05, 6, 0.15, null);
    }
    for (const s of [-1, 1]) chain(s, s * 0.6, 0.25, 0.22, 4, 0.11, null);
  } else if (style === 'short-messy') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, el = 0.6 + (i % 3) * 0.25;
      const tuft = mesh(new THREE.ConeGeometry(0.13, 0.32, 8), hairCol, 0.015);
      tuft.position.set(Math.sin(a) * 0.6 * Math.sin(el), 0.53 + Math.cos(el) * 0.62, Math.cos(a) * 0.6 * Math.sin(el) - 0.04);
      tuft.lookAt(tuft.position.x * 3, tuft.position.y * 1.6 - 0.5, tuft.position.z * 3); tuft.rotateX(Math.PI / 2);
      if (Math.cos(a) < 0.5) head.add(tuft);
    }
    for (const s of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.16, 10, 8), hairCol); lock.scale.set(0.9, 1.6, 1.1); lock.position.set(s * 0.58, 0.36, 0.14); head.add(lock); }
  } else if (style === 'tousled') {
    // a boy's short, swept-up mop: chunky tufts over the crown and short sideburns
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.2, el = 0.45 + (i % 3) * 0.28;
      if (Math.cos(a) > 0.55 && el > 0.6) continue;   // keep the face clear
      const tuft = mesh(new THREE.ConeGeometry(0.14, 0.34, 8), hairCol, 0.015);
      tuft.position.set(Math.sin(a) * 0.62 * Math.sin(el), 0.55 + Math.cos(el) * 0.62, Math.cos(a) * 0.62 * Math.sin(el) - 0.04);
      tuft.lookAt(tuft.position.x * 3, tuft.position.y * 1.8 - 0.4, tuft.position.z * 3); tuft.rotateX(Math.PI / 2);
      head.add(tuft);
    }
    for (const s of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.13, 10, 8), hairCol); lock.scale.set(0.8, 1.15, 1); lock.position.set(s * 0.6, 0.48, 0.16); head.add(lock); }
    const nape = mesh(new THREE.SphereGeometry(0.42, 16, 10), hairCol, 0.018); nape.scale.set(1.05, 0.55, 0.7); nape.position.set(0, 0.34, -0.36); head.add(nape);
  } else if (style === 'hime') {
    // straight long hair with blunt side locks (hime cut)
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 1.5, 24, 1, true, 0.8, TAU - 1.6), hairMat); curtain.position.y = -0.1; outline(curtain, OL); head.add(curtain);
    for (const s of [-1, 1]) { const lock = mesh(new THREE.BoxGeometry(0.16, 0.95, 0.2), hairCol, 0.018); lock.position.set(s * 0.6, 0.12, 0.3); head.add(lock); }
  }
  return head;
}

function buildWitchHat(head, parts, look) {
  const hat = new THREE.Group(); hat.position.set(0, 0.98, -0.02); hat.rotation.set(-0.1, 0, 0.14); head.add(hat); parts.hat = hat;
  const hatCol = look.hat || '#5b3a7a';
  const brimProf = [[0.001, 0.07], [0.8, 0.06], [0.92, 0.1], [0.91, 0.05], [0.78, -0.02], [0.001, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  hat.add(mesh(new THREE.LatheGeometry(brimProf, 40), hatCol, 0.025));
  const seg1 = new THREE.Group(); seg1.position.y = 0.05; hat.add(seg1);
  const c1 = mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.6, 24), hatCol, 0.025); c1.position.y = 0.3; seg1.add(c1);
  const band = mesh(new THREE.CylinderGeometry(0.47, 0.505, 0.13, 24, 1, true), look.ribbon || '#9fe3c8', 0.012); band.position.y = 0.08; seg1.add(band);
  const buckle = mesh(new THREE.ExtrudeGeometry(starShape(0.1, 0.045), { depth: 0.03, bevelEnabled: false }), '#ffe39b', 0.01); buckle.position.set(0, 0.09, 0.49); seg1.add(buckle);
  const seg2 = new THREE.Group(); seg2.position.y = 0.6; seg2.rotation.z = -0.32; seg1.add(seg2);
  const c2 = mesh(new THREE.CylinderGeometry(0.19, 0.34, 0.5, 20), hatCol, 0.022); c2.position.y = 0.25; seg2.add(c2);
  const seg3 = new THREE.Group(); seg3.position.y = 0.5; seg3.rotation.z = -0.5; seg2.add(seg3);
  const c3 = mesh(new THREE.ConeGeometry(0.19, 0.48, 18), hatCol, 0.02); c3.position.y = 0.24; seg3.add(c3);
  const charm = new THREE.Group(); charm.position.y = 0.45; seg3.add(charm);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 4), toon('#fff1dc')); string.position.y = -0.14; charm.add(string);
  const star = mesh(new THREE.ExtrudeGeometry(starShape(0.15, 0.065), { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), '#ffe39b', 0.015, { emissive: '#7a5a10', emissiveIntensity: 0.25 });
  star.position.set(0, -0.34, -0.025); charm.add(star);
  parts.seg2 = seg2; parts.seg3 = seg3; parts.charm = charm; parts.star = star;
}

// --- the cast. Each is original to Pocket Hollow.
const ROLE_BUILDERS = {
  // Main character: the little hollow witch.
  witch(body, parts, look) {
    buildLegs(body, parts, { ...look, stockings: 'stripes' });
    buildTorso(body, parts, look, look.dress, look.dress, 0.48);
    const hem = mesh(new THREE.TorusGeometry(0.43, 0.025, 8, 36), '#fff1dc', 0.01); hem.rotation.x = Math.PI / 2; hem.position.y = 0.78; body.add(hem);
    // lilac capelet with a scalloped cream collar and a peach bow
    body.add(lathe([[0.001, 1.71], [0.12, 1.7], [0.24, 1.6], [0.33, 1.42], [0.34, 1.37], [0.001, 1.4]], look.cloak));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const sc = mesh(new THREE.SphereGeometry(0.048, 8, 6), '#fff1dc', 0.01); sc.position.set(Math.sin(a) * 0.15, 1.64, Math.cos(a) * 0.15); sc.scale.y = 0.6; body.add(sc); }
    const bow = new THREE.Group(); bow.position.set(0, 1.6, 0.17); body.add(bow);
    for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.06, 10, 8), '#ffb08a', 0.01); l.scale.set(1.25, 0.75, 0.5); l.position.x = s * 0.065; l.rotation.z = s * 0.3; bow.add(l); const tail = mesh(new THREE.BoxGeometry(0.035, 0.11, 0.02), '#ffb08a', 0.008); tail.position.set(s * 0.03, -0.075, 0); tail.rotation.z = s * 0.25; bow.add(tail); }
    buildArms(body, parts, look, look.cloak, { cuff: '#fff1dc' });
    const head = buildHead(body, parts, look, 'bob-braids');
    buildWitchHat(head, parts, look);
    return 3.25;
  },
  // Hedge-witch: a mossy herbalist with a flower crown and a leafy shawl.
  hedgewitch(body, parts, look) {
    buildLegs(body, parts, { ...look, tights: '#fff1dc', boots: '#7a5a46' });
    buildTorso(body, parts, look, look.dress, look.dress, 0.55);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const l = leaf(i % 2 ? '#8fd6a8' : '#6fb592', 1.1); l.position.set(Math.sin(a) * 0.29, 1.47, Math.cos(a) * 0.29); l.rotation.y = a; l.rotation.x = 0.9; body.add(l); }
    body.add(lathe([[0.001, 1.71], [0.13, 1.69], [0.25, 1.57], [0.3, 1.47], [0.001, 1.5]], look.cloak));
    const pouch = mesh(new THREE.SphereGeometry(0.08, 10, 8), '#a8805e', 0.012); pouch.scale.set(1, 0.8, 0.6); pouch.position.set(0.2, 1.1, 0.12); body.add(pouch);
    buildArms(body, parts, look, look.cloak, { long: true, puff: 0.08 });
    const head = buildHead(body, parts, look, 'long-wavy');
    const crown = new THREE.Group(); crown.position.set(0, 1.02, 0); crown.rotation.x = -0.15; head.add(crown); parts.crown = crown;
    const ring = mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 30), '#6fb592', 0.012); ring.rotation.x = Math.PI / 2; crown.add(ring);
    const cols = ['#ffb3c7', '#fff1dc', '#ffe39b', '#c9b0f0'];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const f = flower(cols[i % 4], 0.085); f.position.set(Math.sin(a) * 0.6, 0.04, Math.cos(a) * 0.6); f.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); crown.add(f); }
    return 2.55;
  },
  // Alchemist: an apprentice potion-brewer with goggles, an apron and a glowing flask.
  alchemist(body, parts, look) {
    buildLegs(body, parts, { ...look, tights: '#3e3450', boots: '#5a3d4c' });
    buildTorso(body, parts, look, '#fff1dc', look.dress, 0.4);
    const apron = mesh(new THREE.BoxGeometry(0.3, 0.62, 0.03), '#f6e3c4', 0.012); apron.position.set(0, 1.12, 0.2); apron.rotation.x = 0.17; body.add(apron);
    const pocket = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.02), '#e8c99c', 0.008); pocket.position.set(0, 1.0, 0.235); pocket.rotation.x = 0.17; body.add(pocket);
    const strap = mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 24), '#7a5a46', 0.008); strap.position.set(0, 1.4, 0); strap.rotation.set(Math.PI / 2, 0.75, 0); strap.scale.set(1, 1.2, 1); body.add(strap);
    const flaskG = new THREE.Group(); flaskG.position.set(-0.24, 1.0, 0.06); body.add(flaskG); parts.flask = flaskG;
    const flask = mesh(new THREE.SphereGeometry(0.075, 12, 10), look.potion || '#9fe3c8', 0.01, { emissive: look.potion || '#9fe3c8', emissiveIntensity: 0.45 }); flaskG.add(flask);
    const fneck = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.07, 8), '#e6f6ff', 0.008); fneck.position.y = 0.09; flaskG.add(fneck);
    const cork = mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.035, 8), '#a8805e', 0.006); cork.position.y = 0.14; flaskG.add(cork);
    buildArms(body, parts, look, look.cloak, { puff: 0.09, cuff: '#fff1dc' });
    const head = buildHead(body, parts, look, 'short-messy');
    const gog = new THREE.Group(); gog.position.set(0, 0.88, 0.05); gog.rotation.x = -0.35; head.add(gog);
    const gband = mesh(new THREE.TorusGeometry(0.63, 0.045, 6, 30), '#5a3d4c', 0.01); gband.rotation.x = Math.PI / 2; gog.add(gband);
    for (const s of [-1, 1]) { const rim = mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 16), '#d9a35e', 0.01); rim.position.set(s * 0.17, 0, 0.6); gog.add(rim); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), toon('#b8e0f0', { emissive: '#5f8fb0', emissiveIntensity: 0.2 })); lens.position.set(s * 0.17, 0, 0.61); gog.add(lens); }
    return 2.5;
  },
  // Star-seer: a quiet astronomer in a midnight hooded cloak with a crescent clasp.
  starseer(body, parts, look) {
    buildLegs(body, parts, { ...look, tights: '#2f2a4e', boots: '#3a3058' });
    buildTorso(body, parts, look, look.dress, look.dress, 0.5);
    // the cloak is open at the front so the dress shows
    const cloak = lathe([[0.001, 0.42], [0.47, 0.42], [0.46, 0.47], [0.36, 0.9], [0.27, 1.35], [0.22, 1.62], [0.12, 1.71], [0.001, 1.72]], look.cloak, OL, { side: THREE.DoubleSide }, 0.55, TAU - 1.1);
    body.add(cloak); parts.cloak = cloak;
    for (let i = 0; i < 16; i++) { const a = 0.75 + (i / 15) * (TAU - 1.5), y = 0.5 + (i * 7 % 5) * 0.2; const r = 0.47 - (y - 0.42) * 0.2 + 0.005; const st = mesh(new THREE.SphereGeometry(0.018, 6, 4), '#ffe39b', 0, { emissive: '#ffe39b', emissiveIntensity: 0.6 }); st.position.set(Math.sin(a) * r, y, Math.cos(a) * r); body.add(st); }
    const clasp = mesh(new THREE.TorusGeometry(0.05, 0.018, 6, 16, Math.PI * 1.3), '#ffe39b', 0.006, { emissive: '#7a5a10', emissiveIntensity: 0.3 }); clasp.position.set(0, 1.62, 0.15); clasp.rotation.z = 0.6; body.add(clasp);
    buildArms(body, parts, look, look.cloak, { long: true, puff: 0.09 });
    const head = buildHead(body, parts, look, 'hime');
    // hood resting back on the head with a soft point
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.74, 28, 16, Math.PI / 2 + 0.95, TAU - 1.9, 0.15, 1.85), toon(look.cloak, { side: THREE.DoubleSide })); hood.position.y = 0.5; outline(hood, OL); head.add(hood);
    const point = mesh(new THREE.ConeGeometry(0.22, 0.5, 14), look.cloak, 0.02); point.position.set(0, 0.95, -0.55); point.rotation.x = -1.1; head.add(point); parts.hoodTip = point;
    const moon = mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 16, Math.PI * 1.3), '#ffe39b', 0.008, { emissive: '#ffe39b', emissiveIntensity: 0.4 }); moon.position.set(0, 1.06, -0.72); moon.rotation.x = -1.1; head.add(moon);
    return 2.6;
  },
  // Wizard: a young lantern-wizard apprentice. Tall straight hat with a floppy tip, round glasses,
  // a long open robe over a tunic and trousers, a scarf whose ends flutter, a satchel of notes.
  wizard(body, parts, look) {
    buildLegs(body, parts, { ...look, tights: look.trousers || '#3a3550', boots: '#6b4a3a' });
    buildTorso(body, parts, look, look.dress, look.dress, 0.26, 0.24);
    const belt = mesh(new THREE.TorusGeometry(0.172, 0.026, 6, 24), '#7a5a46', 0.008); belt.rotation.x = Math.PI / 2; belt.position.y = 1.2; body.add(belt);
    const buckle = mesh(new THREE.BoxGeometry(0.07, 0.06, 0.02), '#ffe39b', 0.006, { emissive: '#7a5a10', emissiveIntensity: 0.25 }); buckle.position.set(0, 1.2, 0.18); body.add(buckle);
    // the long robe, open at the front, with a cream trim and a few silver stars
    const robe = lathe([[0.001, 0.5], [0.42, 0.5], [0.41, 0.55], [0.33, 0.95], [0.25, 1.35], [0.22, 1.6], [0.12, 1.7], [0.001, 1.71]], look.cloak, OL, { side: THREE.DoubleSide }, 0.62, TAU - 1.24);
    body.add(robe); parts.cloak = robe;
    for (const s of [-1, 1]) { const trim = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 6), '#fff1dc', 0.004); const a = s * 0.62; trim.position.set(Math.sin(a) * 0.33, 1.02, Math.cos(a) * 0.33); trim.rotation.set(-Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17 * s); body.add(trim); }
    for (let i = 0; i < 9; i++) { const a = 1.1 + (i / 8) * (TAU - 2.2), y = 0.62 + (i * 5 % 4) * 0.22; const r = 0.42 - (y - 0.5) * 0.17 + 0.006; const st = mesh(new THREE.ExtrudeGeometry(starShape(0.03, 0.013), { depth: 0.01, bevelEnabled: false }), '#e6eaff', 0, { emissive: '#8a90c0', emissiveIntensity: 0.4 }); st.position.set(Math.sin(a) * r, y, Math.cos(a) * r); st.rotation.y = a; body.add(st); }
    // scarf: a wrap round the neck and two tails
    const scarfCol = look.scarf || '#ffb08a';
    const wrap = mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 20), scarfCol, 0.012); wrap.rotation.x = Math.PI / 2; wrap.position.y = 1.66; body.add(wrap);
    const tails = new THREE.Group(); tails.position.set(0.08, 1.63, 0.12); body.add(tails); parts.scarf = tails;
    for (const [dx, len, rz] of [[0, 0.3, 0.15], [0.06, 0.22, -0.1]]) { const t = mesh(new THREE.BoxGeometry(0.075, len, 0.025), scarfCol, 0.01); t.position.set(dx, -len / 2, 0.02); t.rotation.z = rz; tails.add(t); const fr = mesh(new THREE.BoxGeometry(0.075, 0.03, 0.026), lighten(scarfCol, 0.35), 0.004); fr.position.set(dx + Math.sin(rz) * len / 2, -len + 0.01, 0.02); fr.rotation.z = rz; tails.add(fr); }
    // satchel on a strap, with a rolled scroll peeking out
    const strap = mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 24), '#7a5a46', 0.008); strap.position.set(0, 1.38, 0); strap.rotation.set(Math.PI / 2, -0.75, 0); strap.scale.set(1, 1.2, 1); body.add(strap);
    const bag = mesh(new THREE.BoxGeometry(0.16, 0.13, 0.07), '#a8805e', 0.012); bag.position.set(-0.24, 1.08, 0.1); bag.rotation.y = -0.5; body.add(bag);
    const flap = mesh(new THREE.BoxGeometry(0.165, 0.06, 0.075), '#8a6446', 0.008); flap.position.set(-0.24, 1.13, 0.105); flap.rotation.y = -0.5; body.add(flap);
    const scroll = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), '#fff1dc', 0.006); scroll.position.set(-0.2, 1.2, 0.08); scroll.rotation.z = 0.4; body.add(scroll);
    buildArms(body, parts, look, look.cloak, { long: true, puff: 0.085, cuff: '#fff1dc' });
    const head = buildHead(body, parts, look, 'tousled');
    // round glasses
    const glasses = new THREE.Group(); glasses.position.set(0, 0.42, 0.56); head.add(glasses); parts.glasses = glasses;
    for (const s of [-1, 1]) { const rim = mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 20), '#c9a15e', 0, { emissive: '#4a3a10', emissiveIntensity: 0.2 }); rim.position.set(s * 0.2, 0, s === 0 ? 0 : 0.02); rim.rotation.y = s * 0.28; glasses.add(rim); }
    const bridge = mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10, Math.PI), '#c9a15e', 0); bridge.position.set(0, 0.03, 0.05); glasses.add(bridge);
    // the hat: wide floppy brim, tall cone, a soft droop at the tip, a band with a little moon
    const hat = new THREE.Group(); hat.position.set(0, 0.98, -0.04); hat.rotation.set(-0.16, 0, -0.08); head.add(hat); parts.hat = hat;
    const hatCol = look.hat || '#33507e';
    const brimProf = [[0.001, 0.06], [0.86, 0.04], [0.98, -0.04], [0.95, -0.08], [0.82, -0.02], [0.001, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
    hat.add(mesh(new THREE.LatheGeometry(brimProf, 40), hatCol, 0.025));
    const cone = mesh(new THREE.CylinderGeometry(0.2, 0.5, 0.95, 24), hatCol, 0.025); cone.position.y = 0.5; hat.add(cone);
    const band = mesh(new THREE.CylinderGeometry(0.465, 0.5, 0.14, 24, 1, true), '#e6c27a', 0.012); band.position.y = 0.1; hat.add(band);
    const mshape = new THREE.Shape(); mshape.absarc(0, 0, 0.11, 0.6, TAU - 0.6, false); mshape.absarc(0.055, 0, 0.085, TAU - 0.9, 0.9, true);
    const moon = mesh(new THREE.ExtrudeGeometry(mshape, { depth: 0.03, bevelEnabled: false }), '#fff6c8', 0.008, { emissive: '#8a7a30', emissiveIntensity: 0.35 }); moon.position.set(0, 0.11, 0.49); hat.add(moon);
    const tip = new THREE.Group(); tip.position.y = 0.97; tip.rotation.z = 0.55; hat.add(tip); parts.wTip = tip;
    const c2 = mesh(new THREE.ConeGeometry(0.2, 0.42, 18), hatCol, 0.02); c2.position.y = 0.2; tip.add(c2);
    const bell = mesh(new THREE.SphereGeometry(0.06, 10, 8), '#ffe39b', 0.008, { emissive: '#7a5a10', emissiveIntensity: 0.3 }); bell.position.y = 0.42; tip.add(bell);
    return 3.35;
  },
};
export const HUMANOIDS = Object.keys(ROLE_BUILDERS);

function buildHumanoid(look) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const parts = {};
  const lower = new THREE.Group(); lower.scale.set(BODY_XZ, BODY_Y, BODY_XZ); body.add(lower);
  const role = ROLE_BUILDERS[look.species] ? look.species : 'witch';
  const h = ROLE_BUILDERS[role](lower, parts, look); // h = top of the model at the old head scale
  root.userData.height = NECK_TOP * BODY_Y + ((h - NECK_TOP + 0.02) / 0.6) * HEAD_S;
  return { root, body, parts };
}

// ---------------------------------------------------------------- familiars
function buildFamiliar(look) {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const col = look.color || '#9fe3c8', parts = { arms: [], legs: [] };
  const blob = mesh(new THREE.SphereGeometry(0.5, 28, 20), col); blob.position.y = 0.5; blob.scale.set(1.08, 0.95, 1); body.add(blob);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14, Math.PI / 2 - 0.7, 1.4, 1.5, 1.1), toon(lighten(col, 0.45))); belly.position.copy(blob.position); belly.scale.set(1.1, 0.97, 1.02); body.add(belly);
  const face = faceDecal(0.5, 'critter'); face.position.copy(blob.position); face.scale.copy(blob.scale); body.add(face); parts.face = face;
  for (const s of [-1, 1]) {
    const foot = mesh(new THREE.SphereGeometry(0.13, 10, 8), darken(col, 0.12)); foot.scale.set(1.2, 0.6, 1.3); foot.position.set(s * 0.22, 0.06, 0.08); body.add(foot); parts.legs.push(foot);
    const arm = new THREE.Group(); arm.position.set(s * 0.48, 0.48, 0); const nub = mesh(new THREE.SphereGeometry(0.1, 10, 8), col); nub.scale.y = 1.4; nub.position.y = -0.08; arm.add(nub); body.add(arm); parts.arms.push(arm);
  }
  const top = new THREE.Group(); top.position.y = 0.9; body.add(top); parts.head = top;
  const sp = look.species;
  if (sp === 'bun') for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.11, 10, 8), col); e.scale.set(1, 3.2, 0.7); e.position.set(s * 0.2, 0.3, 0); e.rotation.z = s * 0.2; top.add(e); }
  else if (sp === 'mochi') for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.15, 0.3, 10), col); e.position.set(s * 0.28, 0.02, 0); e.rotation.z = s * 0.35; top.add(e); }
  else if (sp === 'bear') for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.14, 10, 8), col); e.position.set(s * 0.33, -0.04, 0); top.add(e); }
  else if (sp === 'moth') { for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.3, 14, 10), lighten(col, 0.6)); w.scale.set(1, 0.7, 0.15); w.position.set(s * 0.55, -0.25, -0.25); w.rotation.z = s * 0.5; body.add(w); const an = mesh(new THREE.SphereGeometry(0.06, 8, 6), '#ffe39b', 0.012); an.position.set(s * 0.18, 0.25, 0); top.add(an); } }
  else if (sp === 'drop') { const tip = mesh(new THREE.ConeGeometry(0.28, 0.35, 16), col); tip.position.y = -0.05; top.add(tip); }
  else { const stem = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.18, 5), '#4f8a72', 0.01); stem.position.y = 0.05; top.add(stem); for (const s of [-1, 1]) { const leaf = mesh(new THREE.SphereGeometry(0.1, 8, 6), '#8fd6a8', 0.012); leaf.scale.set(1.6, 0.5, 0.8); leaf.position.set(s * 0.12, 0.15, 0); leaf.rotation.z = s * 0.5; top.add(leaf); } }
  root.userData.height = 1.25;
  return { root, body, parts };
}


// ---------------------------------------------------------------- accessories (unlocked cosmetics)
// Built in "unit head" space: head centre at the origin, radius 1, +z = face. Placed per body type below.
export const ACCESSORIES = ['acc_bow', 'acc_flowercrown', 'acc_starclip', 'acc_leafcape', 'acc_moonpin', 'acc_heartglasses', 'acc_bell', 'acc_mushroomcap'];
function buildAccessory(id, look) {
  const g = new THREE.Group();
  const ol = 0.03;
  switch (id) {
    case 'acc_bow': {
      const col = look.bowColor || '#ffb3c7';
      for (const s of [-1, 1]) { const loop = mesh(new THREE.SphereGeometry(0.22, 12, 10), col, ol); loop.scale.set(1.25, 0.8, 0.45); loop.position.set(s * 0.24, 0, 0); loop.rotation.z = s * 0.35; g.add(loop); }
      const knot = mesh(new THREE.SphereGeometry(0.1, 10, 8), col, ol); g.add(knot);
      g.position.set(1.0, 0.62, 0.25); g.rotation.set(0, 0.9, -0.45); g.scale.setScalar(1.35); break;
    }
    case 'acc_flowercrown': {
      const cols = ['#ffc3a0', '#ffb3c7', '#fff1dc', '#ffe39b', '#c9b0f0'];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const f = flower(cols[i % cols.length], 0.11); f.position.set(Math.sin(a) * 0.98, 0.5 + Math.cos(a * 2) * 0.03, Math.cos(a) * 0.98); f.lookAt(Math.sin(a) * 3, 1.2, Math.cos(a) * 3); f.rotateX(Math.PI / 2); g.add(f); const lf = leaf('#7fbf9a', 1.1); lf.position.set(Math.sin(a + 0.35) * 0.98, 0.48, Math.cos(a + 0.35) * 0.98); lf.rotation.y = a + Math.PI / 2; g.add(lf); }
      break;
    }
    case 'acc_starclip': {
      const st = mesh(new THREE.ExtrudeGeometry(starShape(0.2, 0.09), { depth: 0.06, bevelEnabled: false }), '#ffe39b', ol, { emissive: '#7a5a10', emissiveIntensity: 0.3 });
      st.position.set(-0.92, 0.5, 0.62); st.rotation.set(0, -0.7, 0.3); st.scale.setScalar(1.5); g.add(st); break;
    }
    case 'acc_leafcape': {
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const lf = leaf(i % 2 ? '#7fbf9a' : '#a9d98a', 1.6); lf.position.set(Math.sin(a) * 0.72, -1.02, Math.cos(a) * 0.72); lf.rotation.set(0.5, a, 0); g.add(lf); }
      const tail = leaf('#7fbf9a', 2.2); tail.position.set(0.35, -1.25, 0.7); tail.rotation.set(1.2, 0.4, 0.3); g.add(tail); break;
    }
    case 'acc_moonpin': {
      const shape = new THREE.Shape(); shape.absarc(0, 0, 0.2, 0.6, TAU - 0.6, false); shape.absarc(0.1, 0, 0.15, TAU - 0.9, 0.9, true);
      const m = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), '#fff6c8', ol, { emissive: '#8a7a30', emissiveIntensity: 0.3 });
      m.position.set(0.95, 0.45, 0.6); m.rotation.set(0, 0.8, 0.6); m.scale.setScalar(1.5); g.add(m); break;
    }
    case 'acc_heartglasses': {
      const hs = new THREE.Shape(); hs.moveTo(0, -0.17); hs.bezierCurveTo(-0.3, 0.02, -0.17, 0.24, 0, 0.1); hs.bezierCurveTo(0.17, 0.24, 0.3, 0.02, 0, -0.17);
      for (const sx of [-1, 1]) { const lens = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: false }), toon('#ff7fa2', { transparent: true, opacity: 0.75 })); outline(lens, 0.02); lens.position.set(sx * 0.34, -0.12, 1.02); lens.scale.setScalar(1.15); g.add(lens); }
      const bridge = mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), '#e0607f', 0); bridge.position.set(0, -0.08, 1.04); g.add(bridge); break;
    }
    case 'acc_bell': {
      const ribbon = mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 28), '#ffb3c7', 0.015); ribbon.rotation.x = Math.PI / 2; ribbon.position.y = -1.0; g.add(ribbon);
      const bell = mesh(new THREE.SphereGeometry(0.13, 12, 10), '#ffe39b', ol, { emissive: '#7a5a10', emissiveIntensity: 0.2 }); bell.position.set(0, -1.12, 0.62); g.add(bell); break;
    }
    case 'acc_mushroomcap': {
      const cap = mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, TAU, 0, Math.PI / 2), '#ff7f8f', ol); cap.scale.y = 0.7;
      for (let i = 0; i < 4; i++) { const d = mesh(new THREE.SphereGeometry(0.05, 6, 5), '#fff6ea', 0); const a = i * 1.6; d.position.set(Math.cos(a) * 0.18, 0.16, Math.sin(a) * 0.18); cap.add(d); }
      const stalk = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 8), '#fff1dc', ol); stalk.position.y = -0.06; cap.add(stalk);
      cap.position.set(-0.85, 1.0, 0.2); cap.rotation.z = 0.5; cap.scale.setScalar(1.5); g.add(cap); break;
    }
    // ---- temporary spell effects (phase 15)
    case 'fx_halo': {
      const ring = mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 32), look.fxCol || '#fff6c8', 0, { emissive: look.fxCol || '#fff6c8', emissiveIntensity: 0.7 });
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.75; g.add(ring); g.userData.spin = ring; break;
    }
    case 'fx_tinyhat': {
      const col = look.fxCol || '#ffb3c7';
      const brim = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 18), col, ol); brim.position.y = 1.08; g.add(brim);
      const top = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.32, 16), col, ol); top.position.y = 1.26; g.add(top);
      const band = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 16, 1, true), '#fff1dc', 0); band.position.y = 1.14; g.add(band);
      g.position.set(0.25, 0.35, 0.1); g.rotation.z = -0.25; g.userData.wiggle = true; break;
    }
    case 'fx_daisy': {
      const stem = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.4, 6), '#7fbf9a', 0.015); stem.position.y = 1.2; g.add(stem);
      const f = flower('#fff6ea', 0.2); f.position.y = 1.42; f.rotation.x = 0.3; g.add(f);
      const l = leaf('#a9d98a', 1.2); l.position.set(0.08, 1.15, 0); l.rotation.z = -0.8; g.add(l);
      g.userData.wiggle = true; break;
    }
    case 'fx_duck': {
      const col = '#ffe39b';
      const body = mesh(new THREE.SphereGeometry(0.42, 14, 10), col, ol); body.scale.set(1.15, 0.8, 1); body.position.y = 1.15; g.add(body);
      const head = mesh(new THREE.SphereGeometry(0.26, 12, 10), col, ol); head.position.set(0, 1.55, 0.25); g.add(head);
      const beak = mesh(new THREE.ConeGeometry(0.09, 0.22, 8), '#ffb36b', 0.012); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.52, 0.55); g.add(beak);
      for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.04, 6, 5), INK, 0); e.position.set(sx * 0.11, 1.62, 0.46); g.add(e); }
      const tail = mesh(new THREE.ConeGeometry(0.12, 0.25, 8), col, ol); tail.rotation.x = -1.1; tail.position.set(0, 1.25, -0.45); g.add(tail);
      g.userData.hidesHat = true; g.userData.wiggle = true; break;
    }
    default: return null;
  }
  return g;
}

/** Equipment pieces (phase 15): a wand in the hand, a charm on the chest, a hat tint + ornament. */
function buildWand(col) {
  const g = new THREE.Group();
  const stick = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.36, 6), '#8a5f4e', 0.008); stick.position.y = 0.12; g.add(stick);
  const grip = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 6), col, 0.006); grip.position.y = -0.03; g.add(grip);
  const tip = mesh(new THREE.OctahedronGeometry(0.04, 0), col, 0.008, { emissive: col, emissiveIntensity: 0.6 }); tip.position.y = 0.32; g.add(tip);
  g.userData.tip = tip;
  return g;
}
function buildCharm(col) {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 4, 20, Math.PI), toon('#fff1dc')); cord.rotation.z = Math.PI; cord.position.y = 0.06; g.add(cord);
  const gem = mesh(new THREE.OctahedronGeometry(0.045, 0), col, 0.008, { emissive: col, emissiveIntensity: 0.5 }); gem.scale.y = 1.3; g.add(gem);
  g.userData.gem = gem;
  return g;
}

// ---------------------------------------------------------------- public model API
export class CharacterModel {
  constructor(look, scene) {
    this.look = look;
    this.humanoid = isHumanoid(look.species || 'witch');
    this.isWitch = this.humanoid; // anime face style + bubble placement
    const built = this.humanoid ? buildHumanoid(look) : buildFamiliar(look);
    Object.assign(this, built);
    this.setAccessory(look.acc);
    this.shadow = shadowMesh();
    this.scale = this.humanoid ? 1.25 : 1.0;
    this.shadowSize = this.humanoid ? 1.6 : 1.4;
    scene.add(this.root); scene.add(this.shadow);
    this.yaw = 0; this.t = Math.random() * 10; this.sitK = 0;
    this.root.traverse((o) => { o.userData.charModel = this; });
  }
  setAccessory(id) {
    if (this.accGroup) { this.accGroup.parent?.remove(this.accGroup); this.accGroup = null; }
    if (!id || !this.parts.head) return;
    let g; try { g = buildAccessory(id, this.look); } catch (e) { console.warn('accessory', e); return; }
    if (!g) return;
    // humanoid head: skull centre (0, 0.52, 0), radius 0.6. familiar "top" sits 0.4 above the blob centre, radius 0.5.
    const holder = new THREE.Group(); holder.add(g);
    if (this.humanoid) { holder.position.y = 0.52; holder.scale.setScalar(0.62); }
    else { holder.position.y = -0.4; holder.scale.setScalar(0.52); } this.parts.head.add(holder); this.accGroup = holder;
    holder.traverse((o) => { o.userData.charModel = this; });
  }
  /** Short-lived spell effects that sit on the head (halo, tiny hat, daisy, the backfire duck). */
  setFx(id, col) {
    if (this.fxGroup) { this.fxGroup.parent?.remove(this.fxGroup); this.fxGroup = null; }
    if (this.parts.hat) this.parts.hat.visible = true;
    if (!id || !this.parts.head) return;
    let g; try { g = buildAccessory(id, { ...this.look, fxCol: col }); } catch (e) { console.warn('fx', e); return; }
    if (!g) return;
    const holder = new THREE.Group(); holder.add(g);
    if (this.humanoid) { holder.position.y = 0.52; holder.scale.setScalar(0.62); } else { holder.position.y = -0.4; holder.scale.setScalar(0.52); }
    if (g.userData.hidesHat && this.parts.hat) this.parts.hat.visible = false;
    this.parts.head.add(holder); this.fxGroup = holder; this.fxInner = g;
  }
  /** Equipment: { wand: colour, charm: colour, hat: colour } (any can be null). */
  setEquip(eq = {}) {
    const P = this.parts;
    for (const k of ['wandG', 'charmG', 'hatOrn']) if (this[k]) { this[k].parent?.remove(this[k]); this[k] = null; }
    // hat tint: recolour the meshes that carry the hat colour (materials are cloned so nobody else changes)
    if (P.hat) {
      if (!this.hatMats) { this.hatMats = []; const want = new THREE.Color(this.look.hat || '#5b3a7a'); P.hat.traverse((o) => { if (o.isMesh && o.material?.color && o.material.side !== THREE.BackSide && o.material.color.equals(want)) { o.material = o.material.clone(); this.hatMats.push(o.material); } }); }
      const c = new THREE.Color(eq.hat || this.look.hat || '#5b3a7a'); for (const m of this.hatMats) m.color.copy(c);
    } else if (eq.hat && P.head) {
      const h = new THREE.Group();
      const brim = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 24), eq.hat, 0.02); h.add(brim);
      const cone = mesh(new THREE.ConeGeometry(0.4, 0.8, 20), eq.hat, 0.02); cone.position.y = 0.42; cone.rotation.z = -0.15; h.add(cone);
      h.position.y = this.humanoid ? 1.05 : 0.45; h.scale.setScalar(this.humanoid ? 0.75 : 0.6); h.rotation.z = 0.12;
      P.head.add(h); this.hatOrn = h;
    }
    if (eq.wand && P.elbows?.[1]) { const w = buildWand(eq.wand); w.position.set(0, -0.31, 0.03); w.rotation.x = 1.1; P.elbows[1].add(w); this.wandG = w; }
    if (eq.charm) { const ch = buildCharm(eq.charm); if (this.humanoid) { ch.position.set(0, 1.5, 0.2); this.body.add(ch); } else { ch.position.set(0, 0.25, 0.48); this.body.add(ch); } this.charmG = ch; }
    for (const k of ['wandG', 'charmG', 'hatOrn']) this[k]?.traverse((o) => { o.userData.charModel = this; });
  }
  /** A prop held in the right hand ('rod' for fishing), or null to put it away. Returns the prop group. */
  setProp(kind = null) {
    if (this.propG) { this.propG.parent?.remove(this.propG); this.propG = null; }
    if (!kind) return null;
    const g = new THREE.Group();
    if (kind === 'rod') {
      const pole = mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.95, 6), '#b88a5e', 0.006); pole.position.y = 0.42; g.add(pole);
      const grip = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 6), '#7a4a6e', 0.006); grip.position.y = -0.02; g.add(grip);
      const reel = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), '#c9b0f0', 0.006); reel.rotation.z = Math.PI / 2; reel.position.set(0.03, 0.08, 0); g.add(reel);
      const tip = new THREE.Object3D(); tip.position.y = 0.9; g.add(tip); g.userData.tip = tip;
    }
    const hand = this.parts?.elbows?.[1];
    if (hand) { g.position.set(0, -0.3, 0.03); g.rotation.x = 0.75; hand.add(g); }
    else { g.position.set(0.25, 0.3, 0.3); g.rotation.x = 0.7; g.scale.setScalar(1.4); this.body.add(g); }
    g.traverse((o) => { o.userData.charModel = this; });
    this.propG = g; return g;
  }
  get height() { return (this.root.userData.height || 2) * this.scale * (1 - this.sitK * 0.14) / W; } // in world units

  update(c, dt, camera) {
    const a = c.anim; this.t += dt;
    const X = c.x * W, Z = c.y * W, Y = a.z * W;
    this.root.position.set(X, Y, Z);
    this.shadow.position.set(X, 0.03, Z);
    const sh = this.shadowSize * (1 - clamp(a.z * 3) * 0.4);
    this.shadow.scale.set(sh, sh, 1); this.shadow.material.opacity = 1 - clamp(a.z * 3) * 0.5;
    // yaw: walk direction, else look target, else toward the camera
    let want;
    const spd = Math.hypot(c.vx, c.vy);
    if (spd > 0.03) want = Math.atan2(c.vx, c.vy);
    else if (c.lookAtPt) want = Math.atan2(c.lookAtPt.x - c.x, c.lookAtPt.y - c.y);
    else want = Math.atan2(camera.position.x - X, camera.position.z - Z) + Math.sin(this.t * 0.4) * 0.2;
    if (c.action && c.action.type === 'dance') want = this.yaw + (a.facing > 0 ? 0.08 : -0.08) * 60 * dt;
    { const py = c.pose ? poseYaw(c, Math.atan2(camera.position.x - X, camera.position.z - Z)) : undefined; if (py !== undefined) want = py; }
    this.yaw = angleLerp(this.yaw, want, 1 - Math.exp(-7 * dt));
    this.root.rotation.y = this.yaw;
    // squash & stretch + lean (gentler on the tall humanoids)
    const sqAmt = this.humanoid ? 0.45 : 1;
    const sq = 1 + (a.squash - 1) * sqAmt, inv = 1 / Math.sqrt(sq), s = this.scale * (a.scale || 1);
    const sitting = this.humanoid && (a.sleeping || a.sitting);
    this.sitK = damp(this.sitK, sitting ? 1 : 0, 5, dt);
    const sk = ease(this.sitK);
    this.body.scale.set(inv * s, sq * s, inv * s);
    this.body.position.y = -sk * (HIP - SHIN - 0.1) * BODY_Y * s;
    this.body.rotation.z = -(a.lean || 0) * (this.humanoid ? 0.2 : 0.35);
    this.body.rotation.x = (a.walking ? (this.humanoid ? 0.06 : 0.1) : 0) + (a.sleeping && !this.humanoid ? 0.08 : 0);
    const P = this.parts;
    // breathing
    if (this.humanoid) { const br = Math.sin(this.t * (a.sleeping ? 1.4 : 2.2)) * 0.012; this.body.scale.x *= 1 + br; this.body.scale.z *= 1 + br; }
    // head
    if (P.head) {
      P.head.rotation.y = damp(P.head.rotation.y, clamp((a.lookX || 0) * 0.35, -0.5, 0.5) * (spd > 0.03 ? 0.3 : 1), 6, dt);
      P.head.rotation.x = a.sleeping ? 0.32 + Math.sin(this.t * 1.6) * 0.03 : -(a.lookY || 0) * 0.12 + Math.sin(this.t * 2.4) * 0.02;
      P.head.rotation.z = a.sleeping ? 0.18 : Math.sin(this.t * 0.9) * 0.03 + (c.emotion === 'curious' ? 0.15 : 0);
    }
    // arms
    const ph = a.walk;
    const walkSwing = a.walking ? Math.sin(ph) * (this.humanoid ? 0.5 : 0.55) : 0;
    P.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      const raise = a.arm || 0;
      const wave = raise > 0.5 ? Math.sin(a.armWave + i) * 0.35 : 0;
      arm.rotation.z = side * ((this.humanoid ? 0.1 : 0.18) + raise * 2.1 + wave + sk * 0.25);
      arm.rotation.x = walkSwing * side - sk * 0.5;
      if (P.elbows) P.elbows[i].rotation.x = -(0.18 + (a.walking ? 0.25 + Math.max(0, Math.sin(ph * side)) * 0.3 : 0) + raise * 0.4 + sk * 0.7);
    });
    // legs
    if (this.humanoid) {
      P.legs.forEach((leg, i) => {
        const p = ph + (i ? Math.PI : 0);
        const swing = a.walking ? -Math.sin(p) * 0.55 : 0;
        leg.rotation.x = lerp(swing, -1.5, sk);
        leg.rotation.z = (i ? 1 : -1) * sk * 0.12;
        P.knees[i].rotation.x = lerp(a.walking ? Math.max(0, Math.sin(p - 0.6)) * 0.95 + 0.05 : 0, 1.5, sk);
      });
    } else {
      P.legs.forEach((leg, i) => { const p = a.walk + (i ? Math.PI : 0); leg.position.y = a.walking ? Math.max(0, Math.sin(p)) * 0.05 : 0; });
    }
    if (P.skirt) { P.skirt.rotation.x = a.walking ? Math.sin(ph * 2) * 0.03 : 0; P.skirt.scale.set(1 + sk * 0.25, 1 - sk * 0.25, 1 + sk * 0.25); }
    // secondary motion: braids/hair, hat tip, star charm, ahoge, flask
    const vxl = c.vx * Math.cos(this.yaw) - c.vy * Math.sin(this.yaw);
    if (P.braids) P.braids.forEach((b, i) => { let n = b, k = 0; while (n) { n.rotation.z = Math.sin(this.t * 2 + i + k) * 0.05 - vxl * 0.8 + (b.position.x < 0 ? 0.04 : -0.04); n.rotation.x = -spd * 1.2 * (a.walking ? 1 : 0) + Math.sin(this.t * 1.5 + k + i) * 0.03 + (b.position.z < -0.1 ? 0.06 : 0); n = n.children.find((ch) => ch.isGroup); k++; } });
    if (P.ahoge) { P.ahoge.rotation.z = Math.sin(this.t * 3.1) * 0.12 - vxl * 0.6; P.ahoge.rotation.x = Math.sin(this.t * 2.3) * 0.08 + (a.walking ? Math.abs(Math.sin(ph)) * 0.2 : 0); }
    if (P.flask) P.flask.rotation.z = Math.sin(ph) * (a.walking ? 0.3 : 0.04) + Math.sin(this.t * 1.7) * 0.05;
    if (P.hoodTip) P.hoodTip.rotation.z = Math.sin(this.t * 1.4) * 0.08 - vxl * 0.5;
    if (P.wTip) P.wTip.rotation.z = 0.55 + Math.sin(this.t * 1.2) * 0.07 - vxl * 0.5;
    if (P.scarf) { P.scarf.rotation.x = 0.1 + (a.walking ? spd * 1.4 : 0) + Math.sin(this.t * 1.8) * 0.05; P.scarf.rotation.z = -vxl * 0.6 + Math.sin(this.t * 1.1) * 0.04; }
    if (P.seg2) {
      P.seg2.rotation.z = -0.32 + Math.sin(this.t * 1.3) * 0.05 - vxl * 0.3;
      P.seg3.rotation.z = -0.5 + Math.sin(this.t * 1.3 - 0.6) * 0.08 - vxl * 0.4;
      P.charm.rotation.z = 0.8 + Math.sin(this.t * 2.2) * 0.25 + vxl * 1.2;
      P.star.rotation.y = this.t * 1.2;
    }
    // object poses: bed, book, instruments, rope, swing, chair… (poses.js)
    try { applyPose(this, c, dt); } catch (e) { if (!this.poseErr) { this.poseErr = 1; console.warn('pose', e); } }
    // spell poses (phase 15): upside-down floats, shrink/grow, wobbles, spins
    const mp = c.magicPose;
    if (mp) {
      const k = mp.scale || 1; this.root.scale.setScalar(k);
      this.root.rotation.z = (mp.flip || 0) * Math.PI + (mp.wob || 0);
      if (mp.flip) this.root.position.y += mp.flip * this.height * W * 1.05;
      if (mp.spin) this.root.rotation.y += mp.spin;
    } else if (this.root.scale.x !== 1 || this.root.rotation.z) { this.root.scale.setScalar(1); this.root.rotation.z = 0; }
    // potion poses: a big head (and back), the frog disguise is handled by life/potions.js
    if (P.head) { const s0 = (P.head.userData.s0 ??= P.head.scale.x), hs = s0 * (mp?.head || 1); if (Math.abs(P.head.scale.x - hs) > 1e-4) P.head.scale.setScalar(hs); }
    if (this.fxInner?.userData.spin) this.fxInner.userData.spin.rotation.z += dt * 1.5;
    if (this.fxInner?.userData.wiggle) this.fxInner.rotation.z = Math.sin(this.t * 6) * 0.12;
    if (this.wandG) this.wandG.userData.tip.rotation.y += dt * 3;
    // face
    const tex = faceTexture(this.look, a, this.humanoid ? 'witch' : 'critter');
    if (P.face.material.map !== tex) { P.face.material.map = tex; P.face.material.needsUpdate = !P.face.material._hadMap; P.face.material._hadMap = true; }
  }
  dispose(scene) { scene.remove(this.root); scene.remove(this.shadow); }
}
const ease = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- egg
export class EggModel {
  constructor(scene) {
    const prof = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * Math.PI; const r = Math.sin(a) * (t < 0.5 ? 0.5 : 0.5 - (t - 0.5) * 0.12); prof.push(new THREE.Vector2(Math.max(0.001, r * (t > 0.5 ? 0.92 : 1)), 0.0 + (1 - Math.cos(a)) * 0.72)); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#f3d9f0'); gr.addColorStop(1, '#fff6ea'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(201,176,240,0.8)'; for (const [x, y, r] of [[30, 40, 14], [95, 85, 18], [160, 35, 12], [210, 90, 16], [60, 100, 9], [130, 20, 8], [240, 30, 10]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(159,227,200,0.85)'; g.fillRect(0, 58, 256, 12);
    this.mat = new THREE.MeshToonMaterial({ map: canvasTex(c), gradientMap: toon('#fff').gradientMap, emissive: '#ffe6b0', emissiveIntensity: 0 });
    this.root = new THREE.Group();
    this.egg = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), this.mat); outline(this.egg, 0.03);
    this.egg.scale.setScalar(1.25);
    this.root.add(this.egg);
    this.face = faceDecal(0.5, 'critter'); this.face.position.y = 0.62; this.face.scale.set(1.25, 1.15, 1.25); this.root.add(this.face);
    this.shadow = shadowMesh(); this.shadow.scale.setScalar(1.6);
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const gg = glowC.getContext('2d'); const ggr = gg.createRadialGradient(32, 32, 0, 32, 32, 32); ggr.addColorStop(0, 'rgba(255,236,200,0.9)'); ggr.addColorStop(1, 'rgba(255,236,200,0)'); gg.fillStyle = ggr; gg.fillRect(0, 0, 64, 64);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    this.halo.scale.setScalar(4); this.halo.position.y = 0.9; this.root.add(this.halo);
    scene.add(this.root); scene.add(this.shadow);
    this.faceState = { eyes: 'closed', mouth: 'sleep', blink: 0, blush: 0.6, sleeping: true };
  }
  update(e, t, camera) {
    const X = e.x * W, Z = e.y * W;
    this.root.position.set(X, 0, Z); this.shadow.position.set(X, 0.03, Z);
    this.root.rotation.y = Math.atan2(camera.position.x - X, camera.position.z - Z);
    const wob = e.wobble || 0;
    this.root.rotation.z = Math.sin(t * 14) * wob * 0.22 + Math.sin(t * 0.8) * 0.04;
    this.root.rotation.x = Math.cos(t * 11) * wob * 0.08;
    const crack = e.crack || 0;
    this.root.scale.set(1 + Math.sin(t * 30) * crack * 0.02, 1 - Math.sin(t * 30) * crack * 0.02, 1);
    this.mat.emissiveIntensity = (e.glow || 0) * 0.35;
    this.halo.material.opacity = (e.glow || 0) * 0.7;
    const f = this.faceState; f.sleeping = !e.awake; f.eyes = e.awake ? 'normal' : 'closed'; f.mouth = e.awake ? 'w' : 'sleep';
    const tex = faceTexture({ eyeColor: '#2b1d33', skin: '#fff' }, f, 'critter');
    if (this.face.material.map !== tex) { this.face.material.map = tex; this.face.material.needsUpdate = true; }
  }
  dispose(scene) { scene.remove(this.root); scene.remove(this.shadow); }
}
