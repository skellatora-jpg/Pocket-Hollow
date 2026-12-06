// 3D renderer (Three.js): floating moss island, toon lighting, sky dome, hills, grass, fireflies.
// A transparent 2D overlay canvas sits on top for bubbles, particles, weather and vignette.
// The rest of the game talks in "world units" (arena radius = 1, x/y on the ground, z = height);
// this module maps them to 3D (W units per world unit) and back.
import * as THREE from 'three';
import { clamp, lerp, damp, ease, TAU, mulberry32, gradientAt, rgba, mixHex, noise1 } from './util.js';
import { buildRimDecor, updateRimDecor } from './rim-decor.js';
import { MAIN_S } from './util.js';

export const W = 10; // three.js units per world unit
export const PALETTE = {
  plum: '#2a1838', plumDeep: '#1b0f26', lilac: '#a58fc4', dusk: '#8e7aa8',
  mint: '#9fe3c8', peach: '#ffc3a0', cream: '#fff1dc', rose: '#ffb3c7', butter: '#ffe39b',
  ink: '#2b1d33', moss: '#86c2a0', mossDark: '#5f9a83',
};

const SKY_TOP = [[0, '#170b24'], [0.2, '#25143c'], [0.28, '#5d3c78'], [0.4, '#7b68b0'], [0.6, '#7664aa'], [0.72, '#5e3c72'], [0.8, '#2d1944'], [1, '#170b24']];
const SKY_BOT = [[0, '#4b3468'], [0.2, '#5c4076'], [0.28, '#f0a99b'], [0.4, '#dcc8ee'], [0.6, '#d6c2ea'], [0.72, '#f2a2a8'], [0.8, '#6b4782'], [1, '#4b3468']];
const NIGHT = [[0, 1], [0.22, 0.92], [0.3, 0.3], [0.4, 0], [0.62, 0], [0.72, 0.35], [0.8, 0.86], [1, 1]];
function curveAt(keys, t) {
  t = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerp(a, b, ease.inOutSine((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
export const nightness = (dayT) => clamp(curveAt(NIGHT, dayT));

export const CAMERAS = {
  game: { pitch: 33, yaw: 0, dist: 22, fov: 36, ty: 0.9, tz: 0.8, fit: 1.08 },
  gamePortrait: { pitch: 44, yaw: 0, dist: 20, fov: 40, ty: 0.2, tz: 0.8, fit: 0.9 },
  closeup: { pitch: 10, yaw: 20, dist: 7, fov: 35, ty: 1.6, tz: 0, fit: 0 },
  menu: { pitch: 12, yaw: -12, dist: 25, fov: 40, ty: 5.4, tz: 0, fit: 0.78 },
  wake: { pitch: 15, yaw: 8, dist: 10.5, fov: 40, ty: 1.7, tz: 0.6, fit: 0 },
};

// ---------- shared material helpers (used by models) ----------
let toonGrad = null;
export function toonGradient() {
  if (toonGrad) return toonGrad;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  toonGrad = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
  return toonGrad;
}
const matCache = new Map();
export function toon(color, opts = {}) {
  const { unique, ...rest } = opts;
  const key = color + JSON.stringify(rest);
  if (!unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...rest });
  if (!unique) matCache.set(key, m);
  return m;
}
const outlineCache = new Map();
export function outlineMat(thick = 0.035, color = '#3a2547') {
  const key = thick + color;
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${thick.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'outline' + key;
  outlineCache.set(key, m);
  return m;
}
/** Adds an inverted-hull outline child to a mesh (thick soft storybook outline). */
export function outline(mesh, thick = 0.035, color = '#3a2547') {
  const o = new THREE.Mesh(mesh.geometry, outlineMat(thick, color));
  o.raycast = () => {};
  mesh.add(o);
  return mesh;
}
export function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export class Renderer {
  constructor(canvas2d) {
    this.canvas = canvas2d;
    this.ctx = canvas2d.getContext('2d');
    this.canvas3d = document.getElementById('scene3d');
    this.dpr = 1; this.w = 1; this.h = 1;
    this.lowFx = false; this.time = 0; this.shake = 0;
    this.caches = {};
    this.cam = { ...CAMERAS.game };
    this.camFrom = null; this.camTo = null; this.camT = 0; this.camDur = 1;
    this.focus = { x: 0, y: 0, k: 0, target: 0 };
    this.view = { x: 0, y: 0, k: 0, target: 0 };   // camera visiting another spot (the home island)
    // player-controlled orbit (game scene only): yaw/pitch in degrees, zoom multiplies distance
    this.orbit = { yaw: 0, pitch: 0, zoom: 1, ty: 0, tp: 0, tz: 1, on: false, px: 0, py: 0, tpx: 0, tpy: 0 };
    this.skin = 'moss';
    try {
      this.gl = new THREE.WebGLRenderer({ canvas: this.canvas3d, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      throw new Error('WebGL is not available in this browser, so the 3D hollow cannot grow. (' + (e.message || e) + ')');
    }
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    // the browser can reset the graphics (e.g. when a phone's GPU is overwhelmed): pause drawing and tell the game
    this.canvas3d.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; window.dispatchEvent(new CustomEvent('ph-gpu', { detail: 'lost' })); });
    this.canvas3d.addEventListener('webglcontextrestored', () => { this.lost = false; window.dispatchEvent(new CustomEvent('ph-gpu', { detail: 'restored' })); });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 900);
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.tmpV = new THREE.Vector3();
    this.build();
    this.resize();
  }

  // ---------------- scene construction ----------------
  build() {
    const S = this.scene;
    this.fog = new THREE.Fog('#4b3468', 45, 260); S.fog = this.fog;
    this.hemi = new THREE.HemisphereLight('#fff1e6', '#6f5a8f', 1.1); S.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#ffe6cc', 1.3); this.sun.position.set(9, 16, 7); S.add(this.sun);
    this.ambient = new THREE.AmbientLight('#b9a3d9', 0.35); S.add(this.ambient);
    this.buildSky();
    this.buildHills();
    this.buildIsland();
    this.buildGrass();
    this.buildFireflies();
    this.world3d = new THREE.Group(); S.add(this.world3d); // characters & items live here
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(500, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color('#2a1838') }, bot: { value: new THREE.Color('#8e7aa8') }, glow: { value: new THREE.Color('#f0a99b') }, glowAmt: { value: 0.2 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform float glowAmt; varying vec3 vDir; void main(){ float h = vDir.y; vec3 c = mix(bot, top, smoothstep(-0.08, 0.55, h)); c += glow * glowAmt * exp(-abs(h - 0.02) * 9.0); gl_FragColor = vec4(c, 1.0); }',
    });
    this.sky = new THREE.Mesh(geo, this.skyMat); this.sky.renderOrder = -10; this.scene.add(this.sky);
    const rng = mulberry32(3), pos = [];
    for (let i = 0; i < 420; i++) {
      const a = rng() * TAU, y = 0.08 + rng() * 0.9, r = Math.sqrt(1 - y * y);
      pos.push(Math.cos(a) * r * 450, y * 450, Math.sin(a) * r * 450);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: '#fff6ea', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false });
    this.stars = new THREE.Points(sg, this.starMat); this.scene.add(this.stars);
    this.orbMat = new THREE.SpriteMaterial({ map: canvasTex(this.orbCanvas(false)), fog: false, depthWrite: false, transparent: true });
    this.orb = new THREE.Sprite(this.orbMat); this.orb.scale.set(28, 28, 1); this.scene.add(this.orb);
    this.orbGlowMat = new THREE.SpriteMaterial({ map: canvasTex(this.glowCanvas('#fff0dc')), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.5 });
    this.orbGlow = new THREE.Sprite(this.orbGlowMat); this.orbGlow.scale.set(120, 120, 1); this.scene.add(this.orbGlow);
    this.orbIsSun = null;
  }
  orbCanvas(sun) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const m = 64, rr = 56;
    g.fillStyle = sun ? '#fff0d6' : '#fbf5ff'; g.beginPath(); g.arc(m, m, rr, 0, TAU); g.fill();
    if (!sun) {
      g.fillStyle = 'rgba(214,198,236,0.6)';
      for (const [dx, dy, r] of [[-0.35, 0.2, 0.18], [-0.1, -0.4, 0.12], [-0.5, -0.25, 0.1]]) { g.beginPath(); g.arc(m + dx * rr, m + dy * rr, r * rr, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(m + rr * 0.55, m - rr * 0.25, rr * 0.86, 0, TAU); g.fill();
    }
    return c;
  }
  glowCanvas(color) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, rgba(color, 1)); gr.addColorStop(0.2, rgba(color, 0.6)); gr.addColorStop(0.5, rgba(color, 0.15)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
  }

  buildHills() {
    const rng = mulberry32(11);
    const g = new THREE.Group();
    const hillGeo = new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2);
    const treeGeo = new THREE.SphereGeometry(1, 10, 8);
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 2, 6);
    const hillMats = ['#6b4f8a', '#5a4079', '#4f3770', '#7a5e98'].map((c) => toon(c));
    const treeMats = ['#5f8f86', '#6f9e8a', '#557d7c', '#7a9f86'].map((c) => toon(c));
    const trunkMat = toon('#5a3d5c');
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU + rng() * 0.12, r = 85 + rng() * 70;
      const m = new THREE.Mesh(hillGeo, hillMats[i % 4]);
      const sx = 22 + rng() * 26, sy = 8 + rng() * 14;
      m.scale.set(sx, sy, sx * (0.7 + rng() * 0.4));
      m.position.set(Math.cos(a) * r, -18 + rng() * 4, Math.sin(a) * r);
      g.add(m);
      const nt = Math.floor(rng() * 4);
      for (let k = 0; k < nt; k++) {
        const ta = rng() * TAU, tr = rng() * sx * 0.5;
        const tx = m.position.x + Math.cos(ta) * tr, tz = m.position.z + Math.sin(ta) * tr;
        const ty = m.position.y + sy * Math.sqrt(Math.max(0, 1 - (tr / sx) ** 2)) - 0.5;
        const s = 2.5 + rng() * 3;
        const t = new THREE.Mesh(treeGeo, treeMats[(i + k) % 4]); t.scale.set(s, s * 1.15, s); t.position.set(tx, ty + s * 1.4, tz); g.add(t);
        const tk = new THREE.Mesh(trunkGeo, trunkMat); tk.scale.setScalar(s * 0.5); tk.position.set(tx, ty + s * 0.3, tz); g.add(tk);
      }
    }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 32), toon('#3a2654'));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -20; g.add(floor);
    this.scene.add(g); this.hills = g;
  }

  arenaCanvas(skin) {
    const R = 512, size = R * 2;
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); const m = R;
    const rng = mulberry32(42);
    const sk = ARENA_SKINS[skin] || ARENA_SKINS.moss;
    const grad = g.createRadialGradient(m - R * 0.2, m - R * 0.3, R * 0.1, m, m, R);
    grad.addColorStop(0, sk.center); grad.addColorStop(0.7, sk.mid); grad.addColorStop(1, sk.edge);
    g.fillStyle = grad; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 30; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * R, s = R * (0.06 + rng() * 0.13);
      const px = m + Math.cos(a) * r, py = m + Math.sin(a) * r;
      const pg = g.createRadialGradient(px, py, 0, px, py, s);
      const col = rng() < 0.5 ? sk.patchA : sk.patchB;
      pg.addColorStop(0, rgba(col, 0.55)); pg.addColorStop(1, rgba(col, 0));
      g.fillStyle = pg; g.beginPath(); g.arc(px, py, s, 0, TAU); g.fill();
    }
    for (let i = 0; i < 900; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * R * 0.98;
      g.fillStyle = rgba(rng() < 0.5 ? sk.dotA : sk.dotB, 0.45);
      g.beginPath(); g.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, R * (0.003 + rng() * 0.005), 0, TAU); g.fill();
    }
    g.fillStyle = rgba(sk.patchB, 0.5);
    for (let i = 0; i < 9; i++) { const t = i / 8, px = m + (t - 0.5) * R * 1.1, py = m + Math.sin(t * 3) * R * 0.18 + R * 0.35; g.beginPath(); g.ellipse(px, py, R * 0.05, R * 0.035, t, 0, TAU); g.fill(); }
    const sh = g.createRadialGradient(m, m, R * 0.62, m, m, R);
    sh.addColorStop(0, 'rgba(40,20,60,0)'); sh.addColorStop(1, 'rgba(40,20,60,0.3)');
    g.fillStyle = sh; g.fillRect(0, 0, size, size);
    return c;
  }

  buildIsland() {
    const g = new THREE.Group(); this.island = g;
    this.topMat = new THREE.MeshToonMaterial({ map: canvasTex(this.arenaCanvas('moss')), gradientMap: toonGradient() });
    const top = new THREE.Mesh(new THREE.CircleGeometry(W, 96), this.topMat);
    top.rotation.x = -Math.PI / 2; g.add(top);
    const prof = [[10.02, 0], [10.1, -0.35], [9.7, -1.1], [8.9, -1.9], [7.6, -2.9], [6.0, -3.9], [4.2, -5.0], [2.6, -6.1], [1.2, -7.0], [0.01, -7.6]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
    const lg = new THREE.LatheGeometry(prof, 72);
    const pos = lg.attributes.position, cols = [];
    const strata = ['#8a5f7e', '#7a5470', '#5f4064', '#4a3052', '#3b2342'].map((c) => new THREE.Color(c));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      if (y < -0.4) { const n = 1 + (noise1(a * 6 + y * 0.7) - 0.5) * 0.18; pos.setX(i, x * n); pos.setZ(i, z * n); }
      const band = clamp(Math.floor((-y + noise1(a * 4) * 0.8) / 1.6), 0, strata.length - 1);
      const c = strata[band]; cols.push(c.r, c.g, c.b);
    }
    lg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    lg.computeVertexNormals();
    g.add(new THREE.Mesh(lg, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() })));
    // glowing rim
    this.rimMat = new THREE.MeshBasicMaterial({ color: '#8fcbb3', fog: false });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(W, 0.09, 8, 160), this.rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; g.add(rim);
    this.rimGlowMat = new THREE.MeshBasicMaterial({ color: '#9fe3c8', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const glow = new THREE.Mesh(new THREE.TorusGeometry(W, 0.55, 10, 160), this.rimGlowMat); glow.rotation.x = Math.PI / 2; glow.position.y = 0.1; g.add(glow);
    this.rimGlow2 = new THREE.Mesh(new THREE.TorusGeometry(W, 1.3, 10, 160), this.rimGlowMat.clone()); this.rimGlow2.material.opacity = 0.08; this.rimGlow2.rotation.x = Math.PI / 2; this.rimGlow2.position.y = 0.1; g.add(this.rimGlow2);
    // rim: stone clusters, little trees, bushes, a fence, signpost, lanterns and a spring that spills off as a waterfall.
    // Kept clear where bridges leave (toward each island) and around the market stall and the dock.
    const rng = mulberry32(5);
    const avoidAt = [[-1.25, -2.3], [2.2, -1.45], [-2.35, 0.15], [0.8, -3.05], [2.5, 1.05], [-0.6, 0.24], [0.455, 0.856], [0.56, 0.79], [0.34, 0.9], [0.8, -0.08], [Math.cos(-2.62), Math.sin(-2.62)], [Math.cos(-2.4), Math.sin(-2.4)], [Math.cos(-2.84), Math.sin(-2.84)]].map(([x, y]) => Math.atan2(y, x));   // last three: the old tree
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color();
    try { buildRimDecor(g, W + 0.2, { seed: 5, avoid: avoidAt, waterfall: true, waterfallAt: 0.55, lanterns: 3, trees: 7, cliffDrop: 9, scale: 1.25 }); } catch (e) { console.warn('rim decor', e); }
    // flowers + mushrooms
    const flowers = [];
    for (let i = 0; i < 34; i++) { const a = rng() * TAU, r = W - 0.3 - rng() * 0.5; flowers.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let i = 0; i < 22; i++) { const a = rng() * TAU, r = 1.5 + Math.sqrt(rng()) * 7.5; flowers.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const petal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), toon('#ffffff'), flowers.length * 5);
    const centre = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 8, 6), toon('#ffe39b'), flowers.length);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.03, 1, 5), toon('#5f9a83'), flowers.length);
    const fcols = ['#ffc3a0', '#ffb3c7', '#fff1dc', '#ffe39b', '#e6c9ff'];
    flowers.forEach(([x, z], i) => {
      const h = 0.35 + rng() * 0.3;
      M.compose(P.set(x, h / 2, z), Q.identity(), Sc.set(1, h, 1)); stem.setMatrixAt(i, M);
      M.compose(P.set(x, h + 0.02, z), Q.identity(), Sc.set(1, 0.8, 1)); centre.setMatrixAt(i, M);
      const col = fcols[Math.floor(rng() * fcols.length)];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        M.compose(P.set(x + Math.cos(a) * 0.13, h, z + Math.sin(a) * 0.13), Q.identity(), Sc.set(1, 0.5, 1));
        petal.setMatrixAt(i * 5 + k, M); petal.setColorAt(i * 5 + k, C.set(col));
      }
    });
    g.add(petal, centre, stem);
    const capGeo = new THREE.SphereGeometry(0.4, 14, 8, 0, TAU, 0, Math.PI / 2), stalkGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.4, 8), dotGeo = new THREE.SphereGeometry(0.06, 6, 4);
    for (let i = 0; i < 7; i++) {
      let a = rng() * TAU; const r = W - 0.8 - rng() * 1.2, s = 0.6 + rng() * 0.7;
      if (Math.abs(Math.atan2(Math.sin(a - 1.08), Math.cos(a - 1.08))) < 0.3) a += 0.6;   // not on the sky dock's landing
      const mg = new THREE.Group(); mg.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); mg.scale.setScalar(s);
      const stalk = new THREE.Mesh(stalkGeo, toon('#fff1dc')); stalk.position.y = 0.2; outline(stalk, 0.03);
      const cap = new THREE.Mesh(capGeo, toon(i % 2 ? '#ff9fb5' : '#c9b0f0')); cap.position.y = 0.36; cap.scale.y = 0.75; outline(cap, 0.03);
      mg.add(stalk, cap);
      for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(dotGeo, toon('#fff6ea')); const da = rng() * TAU; d.position.set(Math.cos(da) * 0.25, 0.55, Math.sin(da) * 0.25); mg.add(d); }
      g.add(mg);
    }
    const drip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1, 6), toon('#7fbf9f'), 40);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU + rng() * 0.1, len = 0.6 + rng() * 1.4;
      M.compose(P.set(Math.cos(a) * (W + 0.05), -0.35 - len / 2, Math.sin(a) * (W + 0.05)), Q.setFromEuler(E.set(Math.PI, 0, 0)), Sc.set(1, len, 1));
      drip.setMatrixAt(i, M);
    }
    g.add(drip);
    g.scale.setScalar(MAIN_S);
    this.scene.add(g);
  }

  buildGrass() {
    const verts = [], cols = [], idx = [], norms = [];
    const seg = 3;
    for (let plane = 0; plane < 2; plane++) {
      const base = verts.length / 3;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg, w = 0.07 * (1 - t * 0.95);
        const dx = plane ? 0 : w, dz = plane ? w : 0;
        verts.push(-dx, t, -dz, dx, t, dz);
        const c = lerp(0.62, 1.12, t); cols.push(c, c, c, c, c, c);
        norms.push(0, 1, 0, 0, 1, 0);
      }
      for (let i = 0; i < seg; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.grassUniforms = { uTime: { value: 0 }, uWind: { value: 0.2 }, uChars: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.grassUniforms);
      sh.vertexShader = 'uniform float uTime; uniform float uWind; uniform vec4 uChars[4];\n' + sh.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        vec4 ip = instanceMatrix[3];
        float hh = position.y * position.y;
        float sway = sin(uTime * 1.7 + ip.x * 0.6 + ip.z * 0.45) * (0.1 + uWind * 0.25) + sin(uTime * 3.1 + ip.z) * 0.03;
        vec2 push = vec2(0.0);
        for (int i = 0; i < 4; i++) { vec2 d = ip.xz - uChars[i].xy; float dl = length(d); float r = uChars[i].z; if (r > 0.0 && dl < r) push += (d / max(dl, 0.001)) * (r - dl) * 1.8; }
        transformed.x += (sway + push.x) * hh;
        transformed.z += (sway * 0.4 + push.y) * hh;
        transformed.y -= length(push) * hh * 0.3;
      `);
    };
    mat.customProgramCacheKey = () => 'grass-sway';
    const rng = mulberry32(9);
    const tufts = 190, per = 6, n = tufts * per;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), C = new THREE.Color();
    let k = 0;
    for (let t = 0; t < tufts; t++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * (W * MAIN_S - 0.4);
      let cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      if (Math.hypot(cx - 4.55 * MAIN_S, cz - 8.56 * MAIN_S) < 1.8) { cx *= 0.6; cz *= 0.6; }   // keep the sky dock's landing clear
      for (let b = 0; b < per; b++) {
        P.set(cx + (rng() - 0.5) * 0.35, 0, cz + (rng() - 0.5) * 0.35);
        Sc.set(1, 0.35 + rng() * 0.45, 1);
        M.compose(P, Q, Sc); mesh.setMatrixAt(k, M);
        mesh.setColorAt(k, C.set(mixHex('#5f9a83', '#8fcfa8', rng())));
        k++;
      }
    }
    mesh.frustumCulled = false;
    this.grass = mesh; this.grassFull = n;
    this.scene.add(mesh);
  }

  buildFireflies() {
    const tex = canvasTex(this.glowCanvas('#f4ffb0'));
    this.fireflies = [];
    for (let i = 0; i < 40; i++) {
      const m = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
      const s = new THREE.Sprite(m); s.scale.setScalar(0.9);
      this.scene.add(s);
      this.fireflies.push({ seed: i * 13.37 + 7, x: 0, y: 0, z: 0, glow: 0, sprite: s });
    }
  }

  // ---------------- per-frame ----------------
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowFx ? 1 : 2);
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    this.dpr = dpr; this.w = w; this.h = h;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    if ((this.camName === 'game' || this.camName === 'gamePortrait') && !this.camTo) this.setCamera('game');
    this.applyCamera();
    this.caches = {};
  }
  setLowFx(on) {
    if (this.lowFx === on) return;
    this.lowFx = on;
    this.grass.count = on ? Math.floor(this.grassFull * 0.45) : this.grassFull;
    for (let i = 0; i < this.fireflies.length; i++) this.fireflies[i].sprite.visible = !on || i < 14;
    this.resize();
  }
  setSkin(skin) {
    if (skin === this.skin) return;
    this.skin = skin;
    this.topMat.map.dispose(); this.topMat.map = canvasTex(this.arenaCanvas(skin)); this.topMat.needsUpdate = true;
    const sk = ARENA_SKINS[skin] || ARENA_SKINS.moss;
    try {
      // grass tint
      const rng = mulberry32(9), C = new THREE.Color();
      for (let i = 0; i < this.grassFull; i++) this.grass.setColorAt(i, C.set(mixHex(sk.grass[0], sk.grass[1], rng())));
      this.grass.instanceColor.needsUpdate = true;
      this.rimGlowMat.color.set(sk.rim); this.rimGlow2.material.color.set(sk.rim);
      // little set-dressing per style
      if (this.skinExtras) { this.island.remove(this.skinExtras); this.skinExtras.traverse((o) => o.geometry?.dispose?.()); this.skinExtras = null; }
      const ex = this.buildSkinExtras(skin); if (ex) { this.skinExtras = ex; this.island.add(ex); }
    } catch (e) { console.warn('skin', e); }
  }
  buildSkinExtras(skin) {
    const g = new THREE.Group(), rng = mulberry32(77);
    const ring = (n, rMin, rMax, fn) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, r = rMin + rng() * (rMax - rMin); fn(Math.cos(a) * r, Math.sin(a) * r, i); } };
    const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    if (skin === 'snow') {
      const pile = new THREE.SphereGeometry(0.5, 12, 8, 0, TAU, 0, Math.PI / 2);
      ring(14, W - 1.4, W - 0.5, (x, z) => { const m = add(new THREE.Mesh(pile, toon('#ffffff')), x, 0, z); m.scale.set(1 + rng(), 0.45 + rng() * 0.3, 1 + rng()); });
      const tree = new THREE.ConeGeometry(0.5, 1.6, 7);
      ring(5, W - 1.2, W - 0.6, (x, z) => { const t = add(new THREE.Mesh(tree, toon('#6f9e8a')), x, 0.8, z); outline(t, 0.03); const cap = add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 7), toon('#ffffff')), x, 1.35, z); cap.scale.setScalar(1); });
    } else if (skin === 'candy') {
      const stick = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), disc = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20), drop = new THREE.SphereGeometry(0.3, 12, 8, 0, TAU, 0, Math.PI / 2);
      const cols = ['#ff9fb5', '#9fe3c8', '#ffe39b', '#c9b0f0', '#ffc3a0'];
      ring(7, W - 1.3, W - 0.6, (x, z, i) => { add(new THREE.Mesh(stick, toon('#fff6ea')), x, 0.6, z); const d = add(new THREE.Mesh(disc, toon(cols[i % cols.length])), x, 1.3, z); d.rotation.x = Math.PI / 2; d.rotation.z = rng() * TAU; outline(d, 0.03); const sw = add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 20), toon('#fff6ea')), x, 1.3, z); sw.position.z += 0.06 * Math.sign(z || 1); });
      ring(12, W - 2.2, W - 0.4, (x, z, i) => { const m = add(new THREE.Mesh(drop, toon(cols[(i + 2) % cols.length])), x, 0, z); m.scale.set(1, 1.3, 1); outline(m, 0.03); });
    } else if (skin === 'pond') {
      const water = add(new THREE.Mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshToonMaterial({ color: '#6fa8c8', transparent: true, opacity: 0.85, gradientMap: toonGradient() })), -5.2, 0.025, 4.2);
      water.rotation.x = -Math.PI / 2; water.scale.set(1.3, 0.85, 1);
      const pad = new THREE.CircleGeometry(0.32, 14, 0.4, TAU - 0.4);
      ring(5, 0, 1.4, (x, z) => { const p = add(new THREE.Mesh(pad, toon('#7fbf9a')), -5.2 + x, 0.04, 4.2 + z * 0.6); p.rotation.x = -Math.PI / 2; });
      const reed = new THREE.CylinderGeometry(0.03, 0.04, 1.1, 5), tip = new THREE.CapsuleGeometry(0.07, 0.25, 3, 6);
      for (let i = 0; i < 6; i++) { const a = 2.2 + i * 0.32; const x = -5.2 + Math.cos(a) * 2.5, z = 4.2 + Math.sin(a) * 1.7; add(new THREE.Mesh(reed, toon('#5f9a83')), x, 0.55, z); add(new THREE.Mesh(tip, toon('#8a5f4e')), x, 1.1, z); }
    } else if (skin === 'garden') {
      const cols = ['#ffb3c7', '#ffe39b', '#c9b0f0', '#ffc3a0', '#fff1dc'];
      const bush = new THREE.SphereGeometry(0.55, 12, 9);
      ring(8, W - 1.3, W - 0.6, (x, z, i) => { const b = add(new THREE.Mesh(bush, toon(i % 2 ? '#7cc08a' : '#6aa878')), x, 0.35, z); b.scale.set(1, 0.75, 1); outline(b, 0.03); for (let k = 0; k < 4; k++) { const f = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), toon(cols[(i + k) % cols.length])), x + (rng() - 0.5) * 0.7, 0.62 + rng() * 0.12, z + (rng() - 0.5) * 0.7); f.scale.y = 0.7; } });
      const arch = add(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 24, Math.PI), toon('#8a6a7e')), 0, 0, -(W - 0.7)); outline(arch, 0.03);
      for (let k = 0; k < 9; k++) { const a = (k / 8) * Math.PI; add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), toon(cols[k % cols.length])), Math.cos(a) * 1.1, Math.sin(a) * 1.1, -(W - 0.7)); }
    } else return null;
    return g;
  }

  setCamera(name, dur = 0) {
    if (name === 'game' && this.h > this.w * 1.1) name = 'gamePortrait';
    this.camName = name;
    const target = typeof name === 'string' ? CAMERAS[name] : name;
    if (!dur) { this.cam = { ...target }; this.camTo = null; this.applyCamera(); return; }
    this.camFrom = { ...this.cam }; this.camTo = { ...target }; this.camT = 0; this.camDur = dur;
  }
  /** Orbit controls: rotate around the island, tilt, zoom. Targets are smoothed in updateCamera. */
  orbitBy(dYaw, dPitch = 0) { const o = this.orbit; o.ty += dYaw; o.tp = clamp(o.tp + dPitch, -22, 30); }
  zoomBy(f) { const o = this.orbit; o.tz = clamp(o.tz * f, 0.55, 1.45); }
  resetOrbit() { const o = this.orbit; o.ty = Math.round(o.yaw / 360) * 360; o.tp = 0; o.tz = 1; o.tpx = 0; o.tpy = 0; }
  /** WASD: slide the camera across the hollow (forward/right relative to where it looks), kept near the islands. */
  panBy(fwd, right) {
    const o = this.orbit, yw = ((this.cam.yaw + o.yaw) * Math.PI) / 180;
    const fx = -Math.sin(yw), fz = -Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw);
    o.tpx += fx * fwd + rx * right; o.tpy += fz * fwd + rz * right;
    const d = Math.hypot(o.tpx, o.tpy), max = 2.2; if (d > max) { o.tpx *= max / d; o.tpy *= max / d; }
  }
  /** Touch drag: keep the ground under the finger (screen from → to), like moving a map. */
  dragPan(x0, y0, x1, y1) {
    const a = this.unproject(x0, y0), b = this.unproject(x1, y1); if (!a || !b || a.x === 99 || b.x === 99) return;
    let dx = a.x - b.x, dy = a.y - b.y; const m = Math.hypot(dx, dy); if (!isFinite(m)) return;
    if (m > 0.35) { dx *= 0.35 / m; dy *= 0.35 / m; }   // far toward the horizon a pixel is a lot of ground
    const o = this.orbit; o.tpx += dx; o.tpy += dy;
    const d = Math.hypot(o.tpx, o.tpy), max = 2.2; if (d > max) { o.tpx *= max / d; o.tpy *= max / d; }
  }
  setOrbitEnabled(on) { this.orbit.on = on; if (!on) this.resetOrbit(); }
  /** Gently push the camera in on a speaking character. */
  setView(x, y, on, zoom = 0.9) { if (on) { this.view.x = x; this.view.y = y; this.view.zoom = zoom; } this.view.target = on ? 1 : 0; }
  setFocus(x, y, on) { if (on) { this.focus.x = x; this.focus.y = y; } this.focus.target = on ? 1 : 0; }
  updateCamera(dt) {
    if (this.camTo) {
      this.camT += dt / this.camDur;
      const t = ease.inOutCubic(clamp(this.camT));
      for (const k of Object.keys(this.camTo)) this.cam[k] = lerp(this.camFrom[k], this.camTo[k], t);
      if (this.camT >= 1) this.camTo = null;
    }
    this.focus.k = damp(this.focus.k, this.focus.target, 2.2, dt);
    this.view.k = damp(this.view.k, this.view.target, 1.6, dt);
    { const o = this.orbit; o.yaw = damp(o.yaw, o.ty, 9, dt); o.pitch = damp(o.pitch, o.tp, 9, dt); o.zoom = damp(o.zoom, o.tz, 8, dt); o.px = damp(o.px, o.tpx, 7, dt); o.py = damp(o.py, o.tpy, 7, dt); }
    this.shake = damp(this.shake, 0, 6, dt);
    this.applyCamera();
  }
  applyCamera() {
    const c = this.cam, cam = this.camera;
    cam.fov = c.fov;
    const vf = (c.fov * Math.PI) / 180, aspect = this.w / this.h;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    let dist = c.dist;
    if (c.fit) dist = Math.max(dist, (c.fit * (W + 1)) / Math.tan(hf / 2));
    const o = this.orbit;
    dist *= o.zoom;
    const vk = ease.inOutCubic(clamp(this.view.k));
    const fk = ease.inOutCubic(clamp(this.focus.k)) * (1 - vk * 0.85);   // while viewing another spot, barely push in on whoever talks
    dist *= 1 - fk * 0.42;
    dist *= 1 - vk * (1 - (this.view.zoom ?? 0.9));
    const bx = lerp(0, this.view.x * W, vk), bz = lerp(c.tz || 0, this.view.y * W + (c.tz || 0) * 0.5, vk);
    const tx = lerp(bx, this.focus.x * W, fk * 0.75) + (o.px || 0) * W, tz = lerp(bz, this.focus.y * W, fk * 0.75) + (o.py || 0) * W, ty = lerp(c.ty, 1.5, fk);
    const basePitch = clamp(c.pitch + o.pitch, 6, 72);
    const pitchDeg = lerp(basePitch, Math.max(14, basePitch - 14), fk);
    const p = (pitchDeg * Math.PI) / 180, yw = ((c.yaw + o.yaw) * Math.PI) / 180;
    const sh = this.shake ? Math.sin(this.time * 70) * this.shake * 0.02 : 0;
    cam.position.set(tx + Math.sin(yw) * Math.cos(p) * dist + sh, ty + Math.sin(p) * dist, tz + Math.cos(yw) * Math.cos(p) * dist);
    cam.lookAt(tx, ty, tz);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
  }

  /** World (x,y on ground, z up) -> screen px; s = pixels per world unit at that depth. */
  project(x, y, z = 0) {
    const v = this.tmpV.set(x * W, z * W, y * W);
    const d = v.distanceTo(this.camera.position);
    v.project(this.camera);
    const s = (this.h / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * Math.max(0.1, d))) * W;
    return { x: (v.x + 1) * 0.5 * this.w, y: (1 - v.y) * 0.5 * this.h, s, behind: v.z > 1 };
  }
  unproject(sx, sy) {
    const ndc = new THREE.Vector2((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return { x: 99, y: 99 };
    return { x: hit.x / W, y: hit.z / W };
  }
  get R() { return this.project(0, 0, 0).s; }
  get charScale() { return 1; }

  begin() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.w, this.h);
  }

  /** Sky colours, lights, fog, stars, sun/moon for a time of day (0 midnight .. .5 noon). */
  drawSky(dayT, weather) {
    const night = nightness(dayT);
    const cloudy = weather === 'rain' || weather === 'mist' ? 0.35 : weather === 'snow' ? 0.2 : 0;
    const top = mixHex(gradientAt(SKY_TOP, dayT), '#3a2c4c', cloudy), bot = mixHex(gradientAt(SKY_BOT, dayT), '#8a7a9c', cloudy);
    this.skyMat.uniforms.top.value.set(top); this.skyMat.uniforms.bot.value.set(bot);
    const dawnDusk = Math.max(0, 1 - Math.abs(dayT - 0.27) * 14) + Math.max(0, 1 - Math.abs(dayT - 0.74) * 14);
    this.skyMat.uniforms.glow.value.set('#ffb49a'); this.skyMat.uniforms.glowAmt.value = 0.15 + dawnDusk * 0.35;
    this.fog.color.set(mixHex(bot, top, 0.35));
    this.hemi.color.set(mixHex('#fff3e8', '#9d8ce0', night)); this.hemi.groundColor.set(mixHex('#8a74a8', '#2a1838', night));
    this.hemi.intensity = lerp(1.25, 0.75, night) * (1 - cloudy * 0.3);
    this.sun.color.set(mixHex(dawnDusk > 0.2 ? '#ffc9a8' : '#ffeedd', '#b9a8ff', night));
    this.sun.intensity = lerp(1.35, 0.55, night) * (1 - cloudy * 0.5);
    this.ambient.intensity = lerp(0.35, 0.45, night);
    this.starMat.opacity = Math.max(0, night * (1 - cloudy * 2.2) * (0.75 + 0.25 * Math.sin(this.time * 0.9)));
    const sunUp = dayT > 0.25 && dayT < 0.75;
    const arcT = sunUp ? (dayT - 0.25) / 0.5 : ((dayT + 0.25) % 1) / 0.5;
    const ang = lerp(-1.1, 1.1, arcT), elev = 0.12 + Math.sin(arcT * Math.PI) * 0.5;
    const dir = this.tmpDir || (this.tmpDir = new THREE.Vector3());
    dir.set(Math.sin(ang), elev, -Math.cos(ang)).normalize();
    this.orb.position.copy(this.camera.position).addScaledVector(dir, 420); this.orbGlow.position.copy(this.orb.position);
    if (this.orbIsSun !== sunUp) { this.orbIsSun = sunUp; this.orbMat.map.dispose(); this.orbMat.map = canvasTex(this.orbCanvas(sunUp)); this.orbMat.needsUpdate = true; }
    this.orbMat.opacity = 1 - cloudy * 1.5; this.orbGlowMat.opacity = (sunUp ? 0.45 : 0.3) * (1 - cloudy);
    this.sun.position.copy(dir).multiplyScalar(30); this.sun.position.y = Math.max(8, this.sun.position.y);
    updateRimDecor(1 / 60, night, this.time || 0);
    this.rimGlowMat.opacity = 0.06 + night * 0.08; this.rimGlow2.material.opacity = 0.015 + night * 0.025;
    this.rimMat.color.set(mixHex('#7fbfa6', '#a8d8c4', night));
  }
  drawArena(dayT, skin = 'moss') { this.setSkin(skin); }

  setPushers(list) {
    const u = this.grassUniforms.uChars.value;
    for (let i = 0; i < 4; i++) { const c = list[i]; if (c) u[i].set(c.x * W, c.y * W, 0.9, 0); else u[i].set(0, 0, 0, 0); }
  }
  render3D() {
    if (this.hold || this.lost) return;
    this.grassUniforms.uTime.value = this.time;
    this.gl.render(this.scene, this.camera);
  }

  updateFireflies() {
    const t = this.time;
    for (const f of this.fireflies) {
      const s = f.seed;
      f.x = (noise1(t * 0.05 + s) - 0.5) * 2.6;
      f.y = (noise1(t * 0.045 + s * 1.7) - 0.5) * 2.2;
      f.z = 0.06 + noise1(t * 0.1 + s * 2.3) * 0.4;
      f.glow = 0.5 + 0.5 * Math.sin(t * (1.2 + (s % 1)) + s);
    }
  }
  drawFireflies(dayT) {
    const night = nightness(dayT);
    for (const f of this.fireflies) {
      f.sprite.position.set(f.x * W, f.z * W, f.y * W);
      f.sprite.material.opacity = (0.2 + night * 0.8) * f.glow;
      f.sprite.scale.setScalar(0.5 + f.glow * 0.6);
    }
  }
  drawTint() { /* lighting handles day/night in 3D */ }

  // ---------------- 2D overlay helpers ----------------
  glowSprite(color) {
    const key = 'glow' + color;
    if (this.caches[key]) return this.caches[key];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba('#ffffff', 1)); gr.addColorStop(0.15, rgba(color, 0.9)); gr.addColorStop(0.45, rgba(color, 0.25)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.caches[key] = c; return c;
  }
  drawWeather(dt, weather, intensity = 1) {
    if (!weather || weather === 'clear') return;
    if (!this.weatherParts) { const rng = mulberry32(17); this.weatherParts = Array.from({ length: 160 }, () => ({ x: rng(), y: rng(), v: 0.6 + rng() * 0.8, s: rng(), r: rng() * TAU })); this.mist = Array.from({ length: 6 }, () => ({ x: rng(), y: 0.45 + rng() * 0.4, s: 0.25 + rng() * 0.3, v: 0.004 + rng() * 0.01 })); }
    const { ctx, w, h } = this;
    const n = Math.floor((this.lowFx ? 50 : 160) * intensity);
    ctx.save();
    if (weather === 'rain') {
      ctx.strokeStyle = 'rgba(225,215,245,0.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const p = this.weatherParts[i]; p.y += dt * (1.4 + p.v); p.x += dt * 0.15;
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); } if (p.x > 1) p.x -= 1;
        const x = p.x * w, y = p.y * h, L = 10 + p.s * 14; ctx.moveTo(x, y); ctx.lineTo(x + L * 0.12, y + L);
      }
      ctx.stroke();
    } else if (weather === 'snow') {
      ctx.fillStyle = 'rgba(255,250,255,0.85)';
      for (let i = 0; i < n; i++) {
        const p = this.weatherParts[i]; p.y += dt * (0.05 + p.v * 0.06); p.x += Math.sin(this.time * 0.8 + p.r) * dt * 0.02;
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); }
        ctx.globalAlpha = 0.5 + p.s * 0.5; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 1.2 + p.s * 2.4, 0, TAU); ctx.fill();
      }
    } else if (weather === 'petals' || weather === 'leaves') {
      const leaves = weather === 'leaves';
      for (let i = 0; i < Math.floor(n * (leaves ? 0.25 : 0.35)); i++) {
        const p = this.weatherParts[i]; p.y += dt * (0.04 + p.v * 0.05); p.x += (0.03 + Math.sin(this.time + p.r) * 0.03) * dt; p.r += dt * (1 + p.s);
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); } if (p.x > 1) p.x -= 1;
        ctx.fillStyle = leaves ? (p.s > 0.66 ? 'rgba(255,140,70,0.9)' : p.s > 0.33 ? 'rgba(240,190,80,0.9)' : 'rgba(205,90,70,0.9)') : p.s > 0.5 ? 'rgba(255,190,210,0.85)' : 'rgba(255,214,196,0.85)';
        ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.sin(p.r * 0.7)) * 0.7 + 0.3);
        ctx.beginPath(); if (leaves) ctx.ellipse(0, 0, 7, 3.5, 0, 0, TAU); else ctx.ellipse(0, 0, 5, 3, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
    } else if (weather === 'mist') {
      for (const m of this.mist) {
        m.x += m.v * dt; if (m.x > 1.4) m.x = -0.4;
        const r = m.s * w; const g = ctx.createRadialGradient(m.x * w, m.y * h, 0, m.x * w, m.y * h, r);
        g.addColorStop(0, 'rgba(235,222,245,0.16)'); g.addColorStop(1, 'rgba(235,222,245,0)');
        ctx.fillStyle = g; ctx.fillRect(m.x * w - r, m.y * h - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }
  drawVignette() {
    const { ctx, w, h } = this;
    if (!this.caches.vig) {
      const c = document.createElement('canvas'); c.width = Math.ceil(w / 2); c.height = Math.ceil(h / 2);
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(c.width / 2, c.height * 0.55, Math.min(c.width, c.height) * 0.38, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.62);
      gr.addColorStop(0, 'rgba(20,6,30,0)'); gr.addColorStop(1, 'rgba(20,6,30,0.5)');
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); this.caches.vig = c;
    }
    ctx.drawImage(this.caches.vig, 0, 0, w, h);
  }
}

export const ARENA_SKINS = {
  moss: { center: '#a7dcb8', mid: '#86c2a0', edge: '#6aa58c', patchA: '#6fae8e', patchB: '#b9e6c4', dotA: '#5f9a83', dotB: '#d7f3dc', grass: ['#5f9a83', '#8fcfa8'], rim: '#9fe3c8' },
  snow: { center: '#f4f0fb', mid: '#e2dcf2', edge: '#c9c0e4', patchA: '#d9d2ee', patchB: '#ffffff', dotA: '#bfb3dc', dotB: '#ffffff', grass: ['#b9c6d8', '#f4f0fb'], rim: '#cfe8ff' },
  candy: { center: '#ffd6e4', mid: '#f9b9cf', edge: '#ea9fbd', patchA: '#ffc3a0', patchB: '#fff1dc', dotA: '#c9b0f0', dotB: '#9fe3c8', grass: ['#e98fb4', '#ffd6e4'], rim: '#ffd6e4' },
  garden: { center: '#b4e6a8', mid: '#93d090', edge: '#73b07e', patchA: '#7cc08a', patchB: '#d8f5c0', dotA: '#ffb3c7', dotB: '#fff1dc', grass: ['#5fa070', '#a8e08a'], rim: '#b8f0a0' },
  pond: { center: '#8fbfb4', mid: '#6f9fa6', edge: '#5a7f96', patchA: '#4f7491', patchB: '#a8d8c8', dotA: '#3f6280', dotB: '#cfeee2', grass: ['#4f8a86', '#86c4b0'], rim: '#b8e0f0' },
};
