// Renderer: camera, sky, floating moss island arena, grass, fireflies, weather, tint, vignette.
import { clamp, lerp, damp, ease, TAU, rand, mulberry32, gradientAt, rgba, mixHex, noise1 } from './util.js';

export const PALETTE = {
  plum: '#2a1838', plumDeep: '#1b0f26', lilac: '#a58fc4', dusk: '#8e7aa8',
  mint: '#9fe3c8', peach: '#ffc3a0', cream: '#fff1dc', rose: '#ffb3c7', butter: '#ffe39b',
  ink: '#2b1d33', moss: '#86c2a0', mossDark: '#5f9a83',
};

// Sky keyframes over the day (0 = midnight, .25 dawn, .5 noon, .75 dusk)
const SKY_TOP = [[0, '#160b22'], [0.2, '#24143a'], [0.28, '#5a3a72'], [0.4, '#7a68ac'], [0.6, '#7563a6'], [0.72, '#5d3b70'], [0.8, '#2c1842'], [1, '#160b22']];
const SKY_BOT = [[0, '#4a3366'], [0.2, '#5b3f74'], [0.28, '#f0a99b'], [0.4, '#d2bfea'], [0.6, '#cdb8e6'], [0.72, '#f2a2a8'], [0.8, '#6a4680'], [1, '#4a3366']];
const TINT = [[0, '#5a4a92'], [0.22, '#6f5aa0'], [0.3, '#f6c9b7'], [0.4, '#ffffff'], [0.62, '#ffffff'], [0.72, '#f3b6a8'], [0.8, '#7a5ca4'], [1, '#5a4a92']];
const TINT_A = [[0, 0.42], [0.22, 0.38], [0.3, 0.12], [0.4, 0], [0.62, 0], [0.72, 0.14], [0.8, 0.36], [1, 0.42]];

function curveAt(keys, t) {
  t = ((t % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerp(a, b, ease.inOutSine((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
export const nightness = (dayT) => clamp(curveAt(TINT_A, dayT) / 0.42);

export const CAMERAS = {
  game: { cx: 0.5, cy: 0.58, zoom: 1, tilt: 0.5 },
  menu: { cx: 0.5, cy: 0.79, zoom: 1.22, tilt: 0.3 },
  wake: { cx: 0.5, cy: 0.72, zoom: 1.5, tilt: 0.34 },
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = 1; this.w = 1; this.h = 1;
    this.lowFx = false;
    this.cam = { ...CAMERAS.game };
    this.camFrom = null; this.camTo = null; this.camT = 0; this.camDur = 1;
    this.shake = 0;
    this.time = 0;
    this.caches = {};
    this.palette = 'default';
    this.initStatic();
    this.resize();
  }

  initStatic() {
    const rng = mulberry32(7);
    // Grass tufts in world space (unit circle)
    this.tufts = [];
    for (let i = 0; i < 70; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * 0.95;
      const blades = 3 + Math.floor(rng() * 4);
      this.tufts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, blades, h: 0.035 + rng() * 0.04, phase: rng() * TAU, hue: rng(), flower: rng() < 0.22 ? Math.floor(rng() * 4) : -1, kind: 'tuft' });
    }
    // rim pebbles / flowers around the edge
    this.rim = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU + rng() * 0.05;
      this.rim.push({ a, r: 0.985 + rng() * 0.03, s: 0.02 + rng() * 0.025, kind: rng() < 0.35 ? 'flower' : 'stone', hue: rng() });
    }
    this.stars = Array.from({ length: 120 }, () => ({ x: rng(), y: rng() * 0.6, s: 0.4 + rng() * 1.4, p: rng() * TAU }));
    // Fireflies in world space
    this.fireflies = Array.from({ length: 42 }, (_, i) => ({ seed: i * 13.37 + rng() * 100, x: 0, y: 0, z: 0, glow: 0 }));
    // weather particles (screen space, normalised)
    this.weatherParts = Array.from({ length: 160 }, () => ({ x: rng(), y: rng(), v: 0.6 + rng() * 0.8, s: rng(), r: rng() * TAU }));
    this.mist = Array.from({ length: 6 }, (_, i) => ({ x: rng(), y: 0.45 + rng() * 0.4, s: 0.25 + rng() * 0.3, v: 0.004 + rng() * 0.01 }));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowFx ? 1 : 2);
    const w = Math.max(1, window.innerWidth), h = Math.max(1, (window.visualViewport ? window.visualViewport.height : window.innerHeight));
    const hFull = Math.max(h, window.innerHeight);
    this.dpr = dpr; this.w = w; this.h = hFull;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(hFull * dpr);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = hFull + 'px';
    this.caches = {};
  }

  setLowFx(on) { if (this.lowFx !== on) { this.lowFx = on; this.resize(); } }

  // ---------- camera ----------
  setCamera(name, dur = 0) {
    const target = typeof name === 'string' ? CAMERAS[name] : name;
    if (!dur) { this.cam = { ...target }; this.camTo = null; return; }
    this.camFrom = { ...this.cam }; this.camTo = { ...target }; this.camT = 0; this.camDur = dur;
  }
  updateCamera(dt) {
    if (this.camTo) {
      this.camT += dt / this.camDur;
      const t = ease.inOutCubic(clamp(this.camT));
      for (const k of ['cx', 'cy', 'zoom', 'tilt']) this.cam[k] = lerp(this.camFrom[k], this.camTo[k], t);
      if (this.camT >= 1) this.camTo = null;
    }
    this.shake = damp(this.shake, 0, 6, dt);
  }
  /** Arena radius in px. Adapts to portrait screens. */
  get R() {
    const portrait = this.h > this.w * 1.1;
    const base = portrait ? Math.min(this.w * 0.46, this.h * 0.4) : Math.min(this.w * 0.36, this.h * 0.62);
    return base * this.cam.zoom;
  }
  /** Characters read a bit bigger on tall phone screens. */
  get charScale() { return this.h > this.w * 1.1 ? 1.35 : 1; }
  project(x, y, z = 0) {
    const R = this.R;
    const sx = this.w * this.cam.cx + x * R + (this.shake ? Math.sin(this.time * 70) * this.shake : 0);
    const sy = this.h * this.cam.cy + y * R * this.cam.tilt - z * R * 0.95;
    return { x: sx, y: sy, s: R };
  }
  unproject(sx, sy) {
    const R = this.R;
    return { x: (sx - this.w * this.cam.cx) / R, y: (sy - this.h * this.cam.cy) / (R * this.cam.tilt) };
  }

  // ---------- frame ----------
  begin() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  drawSky(dayT, weather) {
    const { ctx, w, h } = this;
    const top = gradientAt(SKY_TOP, dayT), bot = gradientAt(SKY_BOT, dayT);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    const cloudy = weather === 'rain' || weather === 'mist' ? 0.35 : weather === 'snow' ? 0.2 : 0;
    g.addColorStop(0, mixHex(top, '#3a2c4c', cloudy));
    g.addColorStop(0.72, mixHex(bot, '#8a7a9c', cloudy));
    g.addColorStop(1, mixHex(bot, '#2a1838', 0.35));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    const night = nightness(dayT);
    // stars
    if (night > 0.05 && cloudy < 0.3) {
      ctx.fillStyle = PALETTE.cream;
      const n = this.lowFx ? 50 : this.stars.length;
      for (let i = 0; i < n; i++) {
        const s = this.stars[i];
        const tw = 0.5 + 0.5 * Math.sin(this.time * 1.3 + s.p);
        ctx.globalAlpha = night * (0.25 + 0.6 * tw) * (1 - cloudy * 2);
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h * 0.75, s.s, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // moon / sun: a soft disc arcing across the sky
    const sunUp = dayT > 0.25 && dayT < 0.75;
    const arcT = sunUp ? (dayT - 0.25) / 0.5 : ((dayT + 0.25) % 1) / 0.5;
    const bx = lerp(0.12, 0.88, arcT) * w, by = h * (0.32 - Math.sin(arcT * Math.PI) * 0.22);
    const rr = Math.min(w, h) * 0.05;
    const glowC = sunUp ? '#ffe4c2' : '#f4ecff';
    const gg = ctx.createRadialGradient(bx, by, rr * 0.3, bx, by, rr * 4);
    gg.addColorStop(0, rgba(glowC, 0.45 * (1 - cloudy))); gg.addColorStop(1, rgba(glowC, 0));
    ctx.fillStyle = gg; ctx.fillRect(bx - rr * 4, by - rr * 4, rr * 8, rr * 8);
    ctx.globalAlpha = 1 - cloudy;
    const orb = this.orbSprite(sunUp, rr);
    ctx.drawImage(orb, bx - orb.width / 2, by - orb.height / 2);
    ctx.globalAlpha = 1;
    this.drawHills(dayT);
  }

  orbSprite(sun, rr) {
    const key = 'orb' + (sun ? 's' : 'm') + Math.round(rr);
    if (this.caches[key]) return this.caches[key];
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(rr * 2 + 4);
    const g = c.getContext('2d'); const m = c.width / 2;
    g.fillStyle = sun ? '#fff0d6' : '#fbf5ff'; g.beginPath(); g.arc(m, m, rr, 0, TAU); g.fill();
    if (!sun) {
      g.fillStyle = 'rgba(214,198,236,0.5)';
      for (const [dx, dy, r] of [[-0.35, 0.2, 0.18], [-0.1, -0.4, 0.12], [-0.5, -0.25, 0.1]]) { g.beginPath(); g.arc(m + dx * rr, m + dy * rr, r * rr, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(m + rr * 0.55, m - rr * 0.25, rr * 0.88, 0, TAU); g.fill();
    }
    this.caches[key] = c; return c;
  }

  drawHills(dayT) {
    const { ctx, w, h } = this;
    const horizon = h * this.cam.cy - this.R * this.cam.tilt * 0.55;
    const night = nightness(dayT);
    const layers = [
      { amp: 0.11, f: 1.6, off: 0.3, col: '#6b4f8a', y: -0.07, trees: 9 },
      { amp: 0.08, f: 2.7, off: 2.1, col: '#4f3770', y: -0.02, trees: 14 },
      { amp: 0.05, f: 3.9, off: 4.4, col: '#3a2654', y: 0.03, trees: 0 },
    ];
    for (const L of layers) {
      const col = mixHex(L.col, '#b49ad0', (1 - night) * 0.3);
      const yb = horizon + L.y * h;
      const hy = (t) => yb - (Math.sin(t * L.f * TAU * 0.5 + L.off) * 0.5 + 0.5) * L.amp * h - noise1(t * 5 + L.off * 10) * 0.02 * h;
      const g = ctx.createLinearGradient(0, yb - L.amp * h, 0, h);
      g.addColorStop(0, col); g.addColorStop(1, mixHex(col, '#1b0f26', 0.6));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 16; x += 16) ctx.lineTo(x, hy(x / w));
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      // round storybook trees along the ridge
      for (let i = 0; i < L.trees; i++) {
        const t = (i + 0.5 + Math.sin(i * 12.9 + L.off) * 0.3) / L.trees;
        const m = Math.min(w, h), x = t * w, y = hy(t) + 2, r = m * (0.024 + 0.014 * ((i * 7) % 3));
        ctx.beginPath(); ctx.arc(x, y - r * 0.9, r, 0, TAU); ctx.arc(x + r * 0.7, y - r * 0.5, r * 0.75, 0, TAU); ctx.arc(x - r * 0.7, y - r * 0.45, r * 0.7, 0, TAU); ctx.fill();
      }
      // a soft haze between layers
      const mg = ctx.createLinearGradient(0, yb - L.amp * h * 0.5, 0, yb + h * 0.06);
      mg.addColorStop(0, 'rgba(232,216,244,0)'); mg.addColorStop(1, rgba('#e8d8f4', 0.06 + 0.06 * (1 - night)));
      ctx.fillStyle = mg; ctx.fillRect(0, yb - L.amp * h * 0.5, w, h * 0.12 + L.amp * h * 0.5);
    }
  }

  // Arena top surface cached unsquashed, then squashed by tilt on draw.
  arenaSurface(R, skin) {
    const key = 'arena' + Math.round(R) + skin;
    if (this.caches[key]) return this.caches[key];
    const size = Math.ceil(R * 2 + 8);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d');
    const m = size / 2;
    const rng = mulberry32(42);
    const sk = ARENA_SKINS[skin] || ARENA_SKINS.moss;
    const grad = g.createRadialGradient(m - R * 0.2, m - R * 0.3, R * 0.1, m, m, R);
    grad.addColorStop(0, sk.center); grad.addColorStop(0.7, sk.mid); grad.addColorStop(1, sk.edge);
    g.fillStyle = grad; g.beginPath(); g.arc(m, m, R, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(m, m, R, 0, TAU); g.clip();
    // moss patches
    for (let i = 0; i < 26; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * R, s = R * (0.06 + rng() * 0.12);
      const px = m + Math.cos(a) * r, py = m + Math.sin(a) * r;
      const pg = g.createRadialGradient(px, py, 0, px, py, s);
      const col = rng() < 0.5 ? sk.patchA : sk.patchB;
      pg.addColorStop(0, rgba(col, 0.55)); pg.addColorStop(1, rgba(col, 0));
      g.fillStyle = pg; g.beginPath(); g.arc(px, py, s, 0, TAU); g.fill();
    }
    // little clover dots + tiny flowers
    for (let i = 0; i < 220; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * R * 0.97;
      const px = m + Math.cos(a) * r, py = m + Math.sin(a) * r;
      g.fillStyle = rgba(rng() < 0.5 ? sk.dotA : sk.dotB, 0.5);
      g.beginPath(); g.arc(px, py, R * (0.004 + rng() * 0.006), 0, TAU); g.fill();
    }
    for (let i = 0; i < 34; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * R * 0.92;
      const px = m + Math.cos(a) * r, py = m + Math.sin(a) * r, s = R * 0.012;
      const col = [PALETTE.cream, PALETTE.peach, PALETTE.rose, PALETTE.butter][Math.floor(rng() * 4)];
      g.fillStyle = col;
      for (let k = 0; k < 5; k++) { const aa = (k / 5) * TAU; g.beginPath(); g.arc(px + Math.cos(aa) * s, py + Math.sin(aa) * s, s * 0.75, 0, TAU); g.fill(); }
      g.fillStyle = PALETTE.butter; g.beginPath(); g.arc(px, py, s * 0.6, 0, TAU); g.fill();
    }
    // inner shading towards the rim
    const sh = g.createRadialGradient(m, m, R * 0.6, m, m, R);
    sh.addColorStop(0, 'rgba(40,20,60,0)'); sh.addColorStop(1, 'rgba(40,20,60,0.28)');
    g.fillStyle = sh; g.fillRect(0, 0, size, size);
    g.restore();
    this.caches[key] = c;
    return c;
  }

  drawArena(dayT, skin = 'moss') {
    const { ctx } = this;
    const R = this.R, tilt = this.cam.tilt;
    const c = this.project(0, 0);
    const ry = R * tilt;
    const thick = R * (0.16 + (0.5 - tilt) * 0.2);
    const sk = ARENA_SKINS[skin] || ARENA_SKINS.moss;
    // ground shadow beneath the floating island
    const shg = ctx.createRadialGradient(c.x, c.y + thick + ry * 0.9, 0, c.x, c.y + thick + ry * 0.9, R * 1.1);
    shg.addColorStop(0, 'rgba(20,8,30,0.35)'); shg.addColorStop(1, 'rgba(20,8,30,0)');
    ctx.fillStyle = shg; ctx.beginPath(); ctx.ellipse(c.x, c.y + thick + ry * 0.9, R * 1.1, ry * 0.7, 0, 0, TAU); ctx.fill();
    // island side (earthy strata)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, R, ry, 0, 0, Math.PI);
    ctx.ellipse(c.x, c.y + thick, R * 0.97, ry * 0.97, 0, Math.PI, 0, true);
    ctx.closePath();
    const sg = ctx.createLinearGradient(0, c.y, 0, c.y + ry + thick);
    sg.addColorStop(0, sk.soilTop); sg.addColorStop(1, sk.soilBot);
    ctx.fillStyle = sg; ctx.fill();
    ctx.clip();
    ctx.strokeStyle = rgba(sk.strata, 0.5); ctx.lineWidth = Math.max(1, R * 0.008);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.ellipse(c.x, c.y + thick * (i / 4), R * 0.99, ry * 0.99, 0, 0.05, Math.PI - 0.05); ctx.stroke();
    }
    // hanging moss drips
    ctx.fillStyle = sk.drip;
    for (let i = 0; i < 18; i++) {
      const a = 0.12 + (i / 18) * (Math.PI - 0.24);
      const dx = c.x + Math.cos(a) * R * 0.99, dy = c.y + Math.sin(a) * ry * 0.99;
      const len = thick * (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(i * 7.3)));
      ctx.beginPath(); ctx.ellipse(dx, dy + len * 0.3, R * 0.018, len * 0.6, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // top surface
    const surf = this.arenaSurface(R, skin);
    ctx.drawImage(surf, c.x - surf.width / 2, c.y - (surf.height / 2) * tilt, surf.width, surf.height * tilt);
    // glowing rim
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowA = 0.18 + 0.25 * nightness(dayT);
    const passes = this.lowFx ? 2 : 4;
    for (let i = passes; i >= 1; i--) {
      ctx.strokeStyle = rgba(sk.glow, glowA / i);
      ctx.lineWidth = R * 0.012 * i * 1.6;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, R * 1.002, ry * 1.002, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = rgba(PALETTE.cream, 0.55); ctx.lineWidth = Math.max(1.5, R * 0.006);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, R, ry, 0, 0, TAU); ctx.stroke();
    // back rim decorations (front ones are drawn in the depth pass)
    this.drawRimDecor(true);
  }

  drawRimDecor(back) {
    const { ctx } = this;
    for (const r of this.rim) {
      const sy = Math.sin(r.a);
      if (back ? sy > 0 : sy <= 0) continue;
      const p = this.project(Math.cos(r.a) * r.r, sy * r.r);
      const s = r.s * p.s;
      if (r.kind === 'stone') {
        ctx.fillStyle = mixHex('#b7a3c9', '#8d7aa3', r.hue);
        ctx.beginPath(); ctx.ellipse(p.x, p.y - s * 0.25, s, s * 0.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,246,234,0.35)'; ctx.beginPath(); ctx.ellipse(p.x - s * 0.3, p.y - s * 0.45, s * 0.4, s * 0.2, 0, 0, TAU); ctx.fill();
      } else {
        const col = [PALETTE.peach, PALETTE.rose, PALETTE.cream, PALETTE.butter][Math.floor(r.hue * 4)];
        const sway = Math.sin(this.time * 1.4 + r.a * 3) * s * 0.15;
        ctx.strokeStyle = '#5f9a83'; ctx.lineWidth = Math.max(1, s * 0.15);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x, p.y - s * 0.8, p.x + sway, p.y - s * 1.3); ctx.stroke();
        ctx.fillStyle = col;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(p.x + sway + Math.cos(a) * s * 0.35, p.y - s * 1.3 + Math.sin(a) * s * 0.35, s * 0.3, 0, TAU); ctx.fill(); }
        ctx.fillStyle = PALETTE.butter; ctx.beginPath(); ctx.arc(p.x + sway, p.y - s * 1.3, s * 0.2, 0, TAU); ctx.fill();
      }
    }
  }

  /** Grass tuft (drawn during the depth-sorted pass). wind: 0..1 */
  drawTuft(t, wind, pushers) {
    const { ctx } = this;
    const p = this.project(t.x, t.y);
    const H = t.h * p.s;
    let bend = Math.sin(this.time * (1.3 + wind) + t.phase + t.x * 2) * (0.12 + wind * 0.25);
    // characters brushing through grass push it aside
    if (pushers) for (const q of pushers) {
      const dx = t.x - q.x, dy = (t.y - q.y) * 1.6, d = Math.hypot(dx, dy);
      if (d < 0.09) bend += Math.sign(dx || 1) * (0.09 - d) * 6;
    }
    const base = mixHex('#5f9a83', '#86c2a0', t.hue);
    ctx.strokeStyle = base; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, p.s * 0.0065);
    for (let i = 0; i < t.blades; i++) {
      const off = (i - (t.blades - 1) / 2) * p.s * 0.008;
      const hh = H * (0.65 + ((i * 37) % 10) / 25);
      const lean = bend + (i - (t.blades - 1) / 2) * 0.18;
      ctx.beginPath(); ctx.moveTo(p.x + off, p.y);
      ctx.quadraticCurveTo(p.x + off + lean * hh * 0.3, p.y - hh * 0.6, p.x + off + lean * hh * 0.8, p.y - hh);
      ctx.stroke();
    }
    if (t.flower >= 0) {
      const col = [PALETTE.peach, PALETTE.rose, PALETTE.cream, PALETTE.butter][t.flower];
      const fx = p.x + bend * H * 0.8, fy = p.y - H * 1.05, s = p.s * 0.009;
      ctx.fillStyle = col;
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * s, fy + Math.sin(a) * s, s * 0.8, 0, TAU); ctx.fill(); }
      ctx.fillStyle = PALETTE.butter; ctx.beginPath(); ctx.arc(fx, fy, s * 0.55, 0, TAU); ctx.fill();
    }
  }

  /** Soft ground shadow under an object. */
  drawShadow(x, y, radius, alpha = 0.3, z = 0) {
    const { ctx } = this;
    const p = this.project(x, y);
    const r = radius * p.s * (1 - clamp(z) * 0.4);
    const key = 'shadow';
    if (!this.caches[key]) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(30,12,44,1)'); gr.addColorStop(0.6, 'rgba(30,12,44,0.6)'); gr.addColorStop(1, 'rgba(30,12,44,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.caches[key] = c;
    }
    ctx.globalAlpha = alpha * (1 - clamp(z) * 0.5);
    ctx.drawImage(this.caches[key], p.x - r, p.y - r * this.cam.tilt * 1.1, r * 2, r * 2 * this.cam.tilt * 1.1);
    ctx.globalAlpha = 1;
  }

  glowSprite(color) {
    const key = 'glow' + color;
    if (this.caches[key]) return this.caches[key];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba('#ffffff', 1)); gr.addColorStop(0.15, rgba(color, 0.9)); gr.addColorStop(0.45, rgba(color, 0.25)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.caches[key] = c; return c;
  }

  updateFireflies(dt, chasers) {
    const t = this.time;
    for (const f of this.fireflies) {
      const s = f.seed;
      f.x = (noise1(t * 0.05 + s) - 0.5) * 3.0;
      f.y = (noise1(t * 0.045 + s * 1.7) - 0.5) * 2.4;
      f.z = 0.08 + noise1(t * 0.1 + s * 2.3) * 0.45;
      f.glow = 0.5 + 0.5 * Math.sin(t * (1.2 + (s % 1)) + s);
    }
  }

  drawFireflies(dayT, count) {
    const { ctx } = this;
    const night = nightness(dayT);
    const n = Math.min(this.fireflies.length, this.lowFx ? 14 : count ?? 42);
    const spr = this.glowSprite('#f4ffb0');
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const f = this.fireflies[i];
      const p = this.project(f.x, f.y, f.z);
      if (p.x < -40 || p.x > this.w + 40 || p.y < -40 || p.y > this.h + 40) continue;
      const a = (0.25 + night * 0.75) * f.glow;
      if (a < 0.04) continue;
      const r = p.s * (0.03 + 0.015 * f.glow);
      ctx.globalAlpha = a;
      ctx.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  drawWeather(dt, weather, intensity = 1) {
    if (!weather || weather === 'clear') return;
    const { ctx, w, h } = this;
    const n = Math.floor((this.lowFx ? 50 : 160) * intensity);
    ctx.save();
    if (weather === 'rain') {
      ctx.strokeStyle = 'rgba(225,215,245,0.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const p = this.weatherParts[i];
        p.y += dt * (1.4 + p.v); p.x += dt * 0.15;
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); }
        if (p.x > 1) p.x -= 1;
        const x = p.x * w, y = p.y * h, L = 10 + p.s * 14;
        ctx.moveTo(x, y); ctx.lineTo(x + L * 0.12, y + L);
      }
      ctx.stroke();
    } else if (weather === 'snow') {
      ctx.fillStyle = 'rgba(255,250,255,0.85)';
      for (let i = 0; i < n; i++) {
        const p = this.weatherParts[i];
        p.y += dt * (0.05 + p.v * 0.06); p.x += Math.sin(this.time * 0.8 + p.r) * dt * 0.02;
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); }
        ctx.globalAlpha = 0.5 + p.s * 0.5;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 1.2 + p.s * 2.4, 0, TAU); ctx.fill();
      }
    } else if (weather === 'petals') {
      for (let i = 0; i < Math.floor(n * 0.35); i++) {
        const p = this.weatherParts[i];
        p.y += dt * (0.04 + p.v * 0.05); p.x += (0.03 + Math.sin(this.time + p.r) * 0.03) * dt; p.r += dt * (1 + p.s);
        if (p.y > 1) { p.y -= 1.05; p.x = Math.random(); }
        if (p.x > 1) p.x -= 1;
        ctx.fillStyle = p.s > 0.5 ? 'rgba(255,190,210,0.85)' : 'rgba(255,214,196,0.85)';
        ctx.save(); ctx.translate(p.x * w, p.y * h); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.sin(p.r * 0.7)) * 0.7 + 0.3);
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 3, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
    } else if (weather === 'mist') {
      for (const m of this.mist) {
        m.x += m.v * dt; if (m.x > 1.4) m.x = -0.4;
        const r = m.s * w;
        const g = ctx.createRadialGradient(m.x * w, m.y * h, 0, m.x * w, m.y * h, r);
        g.addColorStop(0, 'rgba(235,222,245,0.16)'); g.addColorStop(1, 'rgba(235,222,245,0)');
        ctx.fillStyle = g; ctx.fillRect(m.x * w - r, m.y * h - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }

  drawTint(dayT) {
    const { ctx, w, h } = this;
    const a = curveAt(TINT_A, dayT);
    if (a < 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = a;
    ctx.fillStyle = gradientAt(TINT, dayT);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  drawVignette() {
    const { ctx, w, h } = this;
    const key = 'vig';
    if (!this.caches[key]) {
      const c = document.createElement('canvas'); c.width = Math.ceil(w / 2); c.height = Math.ceil(h / 2);
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(c.width / 2, c.height * 0.55, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.6);
      gr.addColorStop(0, 'rgba(20,6,30,0)'); gr.addColorStop(1, 'rgba(20,6,30,0.55)');
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      this.caches[key] = c;
    }
    ctx.drawImage(this.caches[key], 0, 0, w, h);
  }
}

export const ARENA_SKINS = {
  moss: { center: '#a7dcb8', mid: '#86c2a0', edge: '#6aa58c', patchA: '#6fae8e', patchB: '#b9e6c4', dotA: '#5f9a83', dotB: '#d7f3dc', soilTop: '#7a5470', soilBot: '#3b2342', strata: '#a07a92', drip: '#6aa58c', glow: '#bff5dc' },
  snow: { center: '#f4f0fb', mid: '#e2dcf2', edge: '#c9c0e4', patchA: '#d9d2ee', patchB: '#ffffff', dotA: '#bfb3dc', dotB: '#ffffff', soilTop: '#8a7aa8', soilBot: '#3d2e58', strata: '#b8a8d8', drip: '#e8e2f6', glow: '#e9e4ff' },
  candy: { center: '#ffd6e4', mid: '#f9b9cf', edge: '#ea9fbd', patchA: '#ffc3a0', patchB: '#fff1dc', dotA: '#c9b0f0', dotB: '#9fe3c8', soilTop: '#b06a8e', soilBot: '#5a2c4c', strata: '#ffd0e2', drip: '#ffb3c7', glow: '#ffd9ea' },
  pond: { center: '#8fbfb4', mid: '#6f9fa6', edge: '#5a7f96', patchA: '#4f7491', patchB: '#a8d8c8', dotA: '#3f6280', dotB: '#cfeee2', soilTop: '#5a4a78', soilBot: '#241a3a', strata: '#8a7ab0', drip: '#6f9fa6', glow: '#cde8ff' },
};
