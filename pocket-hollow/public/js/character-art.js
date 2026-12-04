// 3D procedural character models (Three.js primitives + canvas-drawn anime faces).
//  - Witch: the main character — an original chibi witch (bent hat + star charm, rosy-brown bob
//    with side braids, lilac capelet, plum dress, striped stockings).
//  - Familiar: round squishy critters (puff, bun, mochi, drop, moth, bear) for later friends.
//  - Egg: the sleepy mystery egg.
import * as THREE from 'three';
import { toon, outline, canvasTex, W } from './render.js';
import { clamp, damp, angleLerp, TAU, pick, lighten, darken, rgba } from './util.js';

export const SPECIES = ['witch', 'puff', 'bun', 'mochi', 'drop', 'moth', 'bear'];
export const FAMILIAR_SPECIES = ['puff', 'bun', 'mochi', 'drop', 'moth', 'bear'];
export const BODY_COLORS = ['#9fe3c8', '#ffc3a0', '#c9b0f0', '#ffe39b', '#ffb3c7', '#b8e0f0', '#f6d6ff', '#d7f0a8'];
export const WITCH_LOOKS = {
  hair: ['#c97b84', '#8a5a7a', '#f2c4a8', '#5e4a7a', '#e7a5b8', '#a86f5c'],
  hat: ['#5b3a7a', '#3f3a6e', '#7a3f62', '#2f4a5e'],
  cloak: ['#c9b0f0', '#9fe3c8', '#ffc3a0', '#ffb3c7'],
  dress: ['#7b4f9e', '#5d6aa8', '#9a5a7e', '#4f7c86'],
  eyes: ['#e0913a', '#5fae90', '#9b6bd6', '#d4607e', '#4e8fc4'],
};
export function defaultWitchLook() {
  return { species: 'witch', hair: '#c97b84', hat: '#5b3a7a', cloak: '#c9b0f0', dress: '#7b4f9e', eyeColor: '#e0913a', skin: '#ffe4d6', accessory: 'star', voice: 1.12 };
}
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
  const key = `${style}|${look.eyeColor}|${look.skin}|${eyes}|${mouth}|${blinkStep}|${lx}|${ly}|${blushStep}|${munch}`;
  let tex = faceCache.get(key);
  if (tex) { faceCache.delete(key); faceCache.set(key, tex); return tex; }
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  paintFace(g, { eyes, mouth, blink: [0, 0.55, 1][blinkStep], lx: lx / 2, ly, blush: blushStep / 3, munch: munch / 2, eyeColor: look.eyeColor || '#e0913a', skin: look.skin || '#ffe4d6', style });
  tex = canvasTex(c);
  faceCache.set(key, tex);
  if (faceCache.size > 160) { const k = faceCache.keys().next().value; faceCache.get(k).dispose(); faceCache.delete(k); }
  return tex;
}

function paintFace(g, f) {
  const anime = f.style === 'witch';
  const ex = anime ? 74 : 70, ey = anime ? 98 : 104, rx = anime ? 30 : 22, ry = anime ? 38 : 26;
  // blush
  const bA = 0.25 + f.blush * 0.5;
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
    switch (f.eyes) {
      case 'happy': g.lineWidth = 9; g.beginPath(); g.arc(x, y + 14, rx * 0.85, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); break;
      case 'closed': g.lineWidth = 8; g.beginPath(); g.arc(x, y - 6, rx * 0.8, Math.PI * 0.18, Math.PI * 0.82); g.stroke(); if (anime) { g.beginPath(); g.moveTo(x + s * rx * 0.75, y + 8); g.lineTo(x + s * rx * 1.05, y + 2); g.stroke(); } break;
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
  if (anime) {
    // iris with vertical gradient (dark top -> warm bottom), pupil, big sparkles, thick upper lash
    const gr = g.createLinearGradient(x, y - ry, x, y + ry);
    gr.addColorStop(0, '#2b1d33'); gr.addColorStop(0.45, darken(f.eyeColor, 0.35)); gr.addColorStop(1, lighten(f.eyeColor, 0.25));
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(43,29,51,0.85)'; g.beginPath(); g.ellipse(x + f.lx * 4, y - ry * 0.05, rx * (wide ? 0.32 : 0.45), ry * (wide ? 0.35 : 0.5), 0, 0, TAU); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.42, rx * 0.34, ry * 0.28, -0.3, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + rx * 0.4, y + ry * 0.4, rx * 0.15, 0, TAU); g.fill();
    g.globalAlpha = 0.6; g.beginPath(); g.arc(x + rx * 0.1, y + ry * 0.62, rx * 0.08, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = INK; g.lineWidth = 9;
    g.beginPath(); g.ellipse(x, y + 2, rx * 1.08, ry * 1.02, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * rx * 0.95, y - ry * 0.55); g.lineTo(x + s * rx * 1.3, y - ry * 0.78); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rx * 0.95, ry * 0.98, 0, Math.PI * 0.3, Math.PI * 0.7); g.stroke();
  } else {
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.38, ry * 0.36, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + rx * 0.35, y + ry * 0.4, rx * 0.16, 0, TAU); g.fill();
  }
}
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

// ---------------------------------------------------------------- witch
function buildWitch(look) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = look.skin || '#ffe4d6';
  const parts = {};
  // legs + boots
  const stock = new THREE.MeshToonMaterial({ map: stripeTex('#9fe3c8', '#fff1dc'), gradientMap: toon('#fff').gradientMap });
  parts.legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.14, 0, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.34, 10), stock); shin.position.y = 0.2; outline(shin, OL);
    const boot = mesh(new THREE.SphereGeometry(0.12, 12, 8), '#6b4a5e'); boot.scale.set(1, 0.72, 1.35); boot.position.set(0, 0.07, 0.04);
    leg.add(shin, boot); body.add(leg); parts.legs.push(leg);
  }
  // dress (bell)
  const dressProf = [[0.001, 1.12], [0.3, 1.1], [0.37, 0.96], [0.45, 0.66], [0.6, 0.36], [0.7, 0.24], [0.68, 0.2], [0.001, 0.2]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
  const dress = mesh(new THREE.LatheGeometry(dressProf, 28), look.dress || '#7b4f9e'); body.add(dress); parts.dress = dress;
  const hem = mesh(new THREE.TorusGeometry(0.69, 0.045, 8, 36), '#fff1dc', 0.015); hem.rotation.x = Math.PI / 2; hem.position.y = 0.22; body.add(hem);
  // capelet
  const capeProf = [[0.001, 1.3], [0.3, 1.25], [0.5, 1.04], [0.62, 0.84], [0.6, 0.8], [0.001, 0.82]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
  const cape = mesh(new THREE.LatheGeometry(capeProf, 28), look.cloak || '#c9b0f0'); body.add(cape); parts.cape = cape;
  // scalloped collar + bow
  const collar = mesh(new THREE.TorusGeometry(0.29, 0.065, 8, 24), '#fff1dc', 0.015); collar.rotation.x = Math.PI / 2; collar.position.y = 1.25; body.add(collar);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const sc = mesh(new THREE.SphereGeometry(0.075, 8, 6), '#fff1dc', 0.012); sc.position.set(Math.sin(a) * 0.36, 1.18, Math.cos(a) * 0.36); sc.scale.y = 0.7; body.add(sc); }
  const bow = new THREE.Group(); bow.position.set(0, 1.12, 0.42); body.add(bow);
  for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.1, 10, 8), '#ffb08a', 0.015); l.scale.set(1.2, 0.75, 0.5); l.position.x = s * 0.11; l.rotation.z = s * 0.3; bow.add(l); const tail = mesh(new THREE.BoxGeometry(0.06, 0.18, 0.03), '#ffb08a', 0.012); tail.position.set(s * 0.05, -0.12, 0); tail.rotation.z = s * 0.25; bow.add(tail); }
  bow.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), '#ff9a72', 0.012));
  // arms
  parts.arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.4, 1.1, 0.02);
    const sleeve = mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.38, 10), look.cloak || '#c9b0f0'); sleeve.position.y = -0.18; arm.add(sleeve);
    const cuff = mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 14), '#fff1dc', 0.01); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.36; arm.add(cuff);
    const hand = mesh(new THREE.SphereGeometry(0.085, 10, 8), skin); hand.position.y = -0.43; arm.add(hand);
    arm.rotation.z = s * 0.18;
    body.add(arm); parts.arms.push(arm);
  }
  // head
  const head = new THREE.Group(); head.position.y = 1.3; body.add(head); parts.head = head;
  const skull = mesh(new THREE.SphereGeometry(0.6, 32, 24), skin); skull.position.y = 0.52; skull.scale.set(1.04, 0.96, 1); head.add(skull);
  const face = faceDecal(0.6, 'witch'); face.position.copy(skull.position); face.scale.copy(skull.scale); head.add(face); parts.face = face;
  // hair
  const hairCol = look.hair || '#c97b84';
  const hairMat = toon(hairCol, { side: THREE.DoubleSide });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 16, 0, TAU, 0, 1.12), hairMat); cap.position.y = 0.53; outline(cap, OL); head.add(cap);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.665, 32, 16, Math.PI / 2 + 1.0, TAU - 2.0, 0.9, 1.35), hairMat); back.position.y = 0.53; outline(back, OL); head.add(back);
  for (let i = 0; i < 6; i++) {
    const t = i / 5 - 0.5;
    const bang = mesh(new THREE.SphereGeometry(0.15, 12, 8), hairCol); bang.scale.set(1, 1.55, 0.55);
    bang.position.set(t * 0.78, 0.86 - Math.abs(t) * 0.12, 0.5 - Math.abs(t) * 0.16); bang.rotation.set(-0.35, t * 0.6, -t * 0.5);
    head.add(bang);
  }
  parts.braids = [];
  for (const s of [-1, 1]) {
    const lock = mesh(new THREE.SphereGeometry(0.2, 12, 10), hairCol); lock.scale.set(1, 2.0, 1.3); lock.position.set(s * 0.56, 0.42, 0.12); lock.rotation.z = s * 0.12; head.add(lock);
    // braid chain (each link nested so it can sway like a pendulum)
    let parent = new THREE.Group(); parent.position.set(s * 0.58, 0.08, 0.05); head.add(parent); parts.braids.push(parent);
    for (let k = 0; k < 4; k++) {
      const r = 0.1 - k * 0.012;
      const link = mesh(new THREE.SphereGeometry(r, 10, 8), hairCol, 0.015); link.scale.y = 1.25; parent.add(link);
      const next = new THREE.Group(); next.position.y = -r * 2.1; parent.add(next); parent = next;
    }
    const tie = mesh(new THREE.SphereGeometry(0.06, 8, 6), '#9fe3c8', 0.012); parent.add(tie);
    const tuft = mesh(new THREE.ConeGeometry(0.07, 0.16, 8), hairCol, 0.012); tuft.position.y = -0.1; tuft.rotation.x = Math.PI; parent.add(tuft);
  }
  // hat
  const hat = new THREE.Group(); hat.position.set(0, 0.98, -0.02); hat.rotation.set(-0.1, 0, 0.14); head.add(hat); parts.hat = hat;
  const hatCol = look.hat || '#5b3a7a';
  const brimProf = [[0.001, 0.07], [0.8, 0.06], [0.92, 0.1], [0.91, 0.05], [0.78, -0.02], [0.001, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  hat.add(mesh(new THREE.LatheGeometry(brimProf, 40), hatCol, 0.025));
  const seg1 = new THREE.Group(); seg1.position.y = 0.05; hat.add(seg1);
  const c1 = mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.6, 24), hatCol, 0.025); c1.position.y = 0.3; seg1.add(c1);
  const band = mesh(new THREE.CylinderGeometry(0.47, 0.505, 0.13, 24, 1, true), '#9fe3c8', 0.012); band.position.y = 0.08; seg1.add(band);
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
  root.userData.height = 2.55;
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

// ---------------------------------------------------------------- public model API
export class CharacterModel {
  constructor(look, scene) {
    this.look = look;
    this.isWitch = look.species === 'witch';
    const built = this.isWitch ? buildWitch(look) : buildFamiliar(look);
    Object.assign(this, built);
    this.shadow = shadowMesh();
    this.scale = this.isWitch ? 1.2 : 1.0;
    this.shadow.scale.setScalar(this.isWitch ? 1.9 : 1.4);
    scene.add(this.root); scene.add(this.shadow);
    this.yaw = 0; this.t = Math.random() * 10;
    this.root.traverse((o) => { o.userData.charModel = this; });
  }
  get height() { return (this.root.userData.height || 2) * this.scale / W; } // in world units

  update(c, dt, camera) {
    const a = c.anim; this.t += dt;
    const X = c.x * W, Z = c.y * W, Y = a.z * W;
    this.root.position.set(X, Y, Z);
    this.shadow.position.set(X, 0.03, Z);
    const sh = (this.isWitch ? 1.9 : 1.4) * (1 - clamp(a.z * 3) * 0.4);
    this.shadow.scale.set(sh, sh, 1); this.shadow.material.opacity = 1 - clamp(a.z * 3) * 0.5;
    // yaw: walk direction, else look target, else toward the camera
    let want;
    const spd = Math.hypot(c.vx, c.vy);
    if (spd > 0.03) want = Math.atan2(c.vx, c.vy);
    else if (c.lookAtPt) want = Math.atan2(c.lookAtPt.x - c.x, c.lookAtPt.y - c.y);
    else want = Math.atan2(camera.position.x - X, camera.position.z - Z) + Math.sin(this.t * 0.4) * 0.2;
    if (c.action && c.action.type === 'dance') want = this.yaw + (a.facing > 0 ? 0.08 : -0.08) * 60 * dt;
    this.yaw = angleLerp(this.yaw, want, 1 - Math.exp(-7 * dt));
    this.root.rotation.y = this.yaw;
    // squash & stretch + lean
    const sq = a.squash, inv = 1 / Math.sqrt(sq), s = this.scale * (a.scale || 1);
    this.body.scale.set(inv * s, sq * s * (a.sleeping ? 0.9 : 1), inv * s);
    this.body.rotation.z = -(a.lean || 0) * 0.35;
    this.body.rotation.x = (a.walking ? 0.1 : 0) + (a.sleeping ? 0.08 : 0);
    const P = this.parts;
    // head
    if (P.head) {
      P.head.rotation.y = damp(P.head.rotation.y, clamp((a.lookX || 0) * 0.35, -0.5, 0.5) * (spd > 0.03 ? 0.3 : 1), 6, dt);
      P.head.rotation.x = a.sleeping ? 0.32 + Math.sin(this.t * 1.6) * 0.03 : -(a.lookY || 0) * 0.12 + Math.sin(this.t * 2.4) * 0.02;
      P.head.rotation.z = a.sleeping ? 0.18 : Math.sin(this.t * 0.9) * 0.03 + (c.emotion === 'curious' ? 0.15 : 0);
    }
    // arms
    const walkSwing = a.walking ? Math.sin(a.walk) * 0.55 : 0;
    P.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      const raise = a.arm || 0;
      const wave = raise > 0.5 ? Math.sin(a.armWave + i) * 0.35 : 0;
      arm.rotation.z = side * (0.18 + raise * 2.1 + wave);
      arm.rotation.x = walkSwing * side;
    });
    // legs
    P.legs.forEach((leg, i) => { const ph = a.walk + (i ? Math.PI : 0); leg.position.y = a.walking ? Math.max(0, Math.sin(ph)) * (this.isWitch ? 0.09 : 0.05) : 0; });
    // secondary motion: braids, hat tip, star charm
    const vxl = c.vx * Math.cos(this.yaw) - c.vy * Math.sin(this.yaw);
    if (P.braids) P.braids.forEach((b, i) => { let n = b, k = 0; while (n) { n.rotation.z = Math.sin(this.t * 2 + i + k) * 0.06 - vxl * 0.8 + (i ? -0.05 : 0.05); n.rotation.x = -spd * 1.2 * (a.walking ? 1 : 0) + Math.sin(this.t * 1.5 + k) * 0.03; n = n.children.find((ch) => ch.isGroup); k++; } });
    if (P.seg2) {
      P.seg2.rotation.z = -0.32 + Math.sin(this.t * 1.3) * 0.05 - vxl * 0.3;
      P.seg3.rotation.z = -0.5 + Math.sin(this.t * 1.3 - 0.6) * 0.08 - vxl * 0.4;
      P.charm.rotation.z = 0.8 + Math.sin(this.t * 2.2) * 0.25 + vxl * 1.2;
      P.star.rotation.y = this.t * 1.2;
    }
    // face
    const tex = faceTexture(this.look, a, this.isWitch ? 'witch' : 'critter');
    if (P.face.material.map !== tex) { P.face.material.map = tex; P.face.material.needsUpdate = !P.face.material._hadMap; P.face.material._hadMap = true; }
  }
  dispose(scene) { scene.remove(this.root); scene.remove(this.shadow); }
}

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
