// Pocket Hollow — World phase W1: more islands.
// Every island starts locked (misty, no bridge). Unlock them from the 🗺️ island map with star shards once
// their condition is met; then a bridge grows and friends wander over by themselves.
//  🍄 Mushroom grove: caps glow as a witch walks past, sleepy friends nap there by day, night foraging for Mix
//     ingredients, and an old tree with a tiny riddle door → 🚪 the secret glade (stepping stones).
//  🪷 Lily pond + dock: catch-and-release fishing (24 fish in the Pond journal), paper boats, skipping stones,
//     frog chorus on some nights, the pond rises when it rains, and a cave behind the waterfall the Star seer finds.
//  🔭 Starwatch tower: on clear nights friends name new constellations (into the Star journal, renameable);
//     the best seat for meteor showers.
//  ☁️ Cloud island: after you set up its rainbow mooring it drifts in only now and then (counted in play
//     time, never a countdown), with bouncy clouds, a rainbow slide and a weather machine; then it drifts off.
// Islands are walkable regions registered in WALK.isles (world.js routes friends over the bridges).
import * as THREE from 'three';
import { buildRimDecor, buildPondShore } from '../rim-decor.js';
import { el } from '../ui.js';
import { W, toon, outline, nightness } from '../render.js';
import { WALK, walkRegion, ARENA_LIMIT } from '../world.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { rand, pick, chance, TAU, clamp, damp } from '../util.js';
import { Brain } from '../brain.js';
import { todBucket } from '../living.js';
import { RIDDLES, checkRiddle } from '../games/riddles.js';
import { resolveItem } from '../catalogue.js';
import { OBJECTS } from '../magic/spells.js';
import { FISH, RARE_NAME, RARE_COL, fishFor, makeConstellation } from './fish.js';

const M = (geo, col, ol = 0.03, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const box = (w, h, d, col, ol) => M(new THREE.BoxGeometry(w, h, d), col, ol);
const cyl = (r1, r2, h, col, seg = 14, ol) => M(new THREE.CylinderGeometry(r1, r2, h, seg), col, ol);
const ball = (r, col, ol) => M(new THREE.SphereGeometry(r, 12, 9), col, ol);
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const glowMat = (col, op = 0.5) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });

// ---------- the islands ----------
export const ISLES = [
  { id: 'grove', name: 'Mushroom grove', icon: '🍄', x: 2.2, y: -1.45, r: 0.78, parent: 'main', cost: 50, tint: '#a99ad6',
    blurb: 'A dim, glowy island. Mushrooms light up as witches pass, sleepy friends nap there in the day, and at night they forage for things to mix.',
    need: (g) => !!g.home?.d.bridge, needText: 'Build the bridge to the home island first' },
  { id: 'pond', name: 'Lily pond', icon: '🪷', x: -2.35, y: 0.15, r: 0.8, parent: 'main', cost: 60, tint: '#bfe8cf',
    blurb: 'A lily pond with a little dock: fishing (always catch and release), paper boats, skipping stones and frog chorus nights. Rain makes the pond rise.',
    need: (g) => !!g.home?.d.bridge, needText: 'Build the bridge to the home island first' },
  { id: 'tower', name: 'Starwatch tower', icon: '🔭', x: 0.8, y: -3.05, r: 0.58, parent: 'main', cost: 80, tint: '#c4bde6',
    blurb: 'A small observatory. On clear nights friends name new constellations for the Star journal. The best seat for meteor showers.',
    need: (g) => !!g.friends?.isUnlocked('starseer') || (g.save.data.depth?.meteors || 0) >= 2, needText: 'Meet the Star seer, or watch two meteor showers' },
  { id: 'cloud', name: 'Cloud island', icon: '☁️', x: 2.5, y: 1.05, r: 0.6, parent: 'main', cost: 100, tint: '#ffffff', h: 0.14, drifts: true,
    blurb: 'It only drifts in now and then. Bouncy clouds, a rainbow slide and a weather machine. Unlocking sets up the rainbow mooring so it can visit.',
    need: (g) => ['grove', 'pond', 'tower'].filter((k) => g.isles?.isOpen(k)).length >= 2, needText: 'Open two other islands first' },
  { id: 'arena', name: 'Sparkle arena', icon: '🏟️', x: -3.75, y: -2.1, r: 1.1, parent: 'pond', cost: 90, tint: '#d6c8ec',
    blurb: 'A big round stone arena with crystal pillars, bunting and stands full of puffball fans. Friends hold friendly spell duels here (whenever they like, or when you ask). Nobody gets hurt: the loser just sees stars for a moment, then everyone hugs.',
    need: (g) => !!g.isles?.isOpen('pond') && (g.save.data.magic?.casts || 0) >= 15, needText: 'Open the lily pond, and let your friends cast 15 spells' },
  { id: 'glade', name: 'Secret glade', icon: '🚪', x: 3.32, y: -2.42, r: 0.42, parent: 'grove', cost: 0, tint: '#b7e6cf', secret: true,
    blurb: 'Somewhere behind the old tree in the grove…', needText: 'Find the tiny door in the grove and answer its riddle' },
];
export const ISLE_BY = Object.fromEntries(ISLES.map((i) => [i.id, i]));
const MAIN = { x: 0, y: 0, r: ARENA_LIMIT };
for (const I of ISLES) {
  const P = I.parent === 'main' ? MAIN : ISLE_BY[I.parent];
  const dx = I.x - P.x, dy = I.y - P.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const pr = P === MAIN ? ARENA_LIMIT - 0.06 : P.r - 0.07;
  I.a = { x: P.x + ux * pr, y: P.y + uy * pr }; I.b = { x: I.x - ux * (I.r - 0.07), y: I.y - uy * (I.r - 0.07) }; I.w = 0.065; I.dir = { x: ux, y: uy };
}
const POND_WATER = 0.46;    // fraction of the pond island that is water (pushed a little to the far side)
const POND_OFF = { x: -0.14, y: -0.16 };
const FORAGE = ['glowcap mushroom', 'moon moss', 'dewdrop berry', 'starlight fern', 'twilight truffle', 'fairy puffball', 'nightbloom petal', 'silver acorn'];

export class Isles {
  constructor(game) {
    this.g = game; game.isles = this;
    const d = game.save.data;
    d.isles ||= {};
    const D = this.d = d.isles;
    D.open ||= {}; D.fish ||= {}; D.stars ||= []; D.found ||= {}; D.visits ||= {};
    D.cloud ||= { here: false, wait: 240, stay: 0 };
    D.play ||= 0;
    this.visiting = null; this.t = 0; this.hot = []; this.objs = {}; this.roots = {}; this.lifeT = 30; this.autoT = rand(50, 90);
    this.cloudK = D.cloud.here ? 1 : 0;   // 0 = far away, 1 = moored
    WALK.isles ||= [];
    for (const I of ISLES) this.build(I);
    for (const I of ISLES) if (this.isOpen(I.id)) this.openIsle(I.id, true);
    // HUD button + map
    this.mapBtn = el('button', { class: 'icon-btn hud-map' + (game.home?.d.bridge ? '' : ' hidden'), 'aria-label': 'Island map', onclick: () => this.openMap() }, '🗺️');
    game.hud?.append(this.mapBtn);
    // taps on island things (door, dock, telescope, weather machine…)
    document.addEventListener('pointerdown', (e) => { if (e.target !== game.canvas || game.scene !== 'game') return; if (this.onTap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
    // friends staying on an island potter about there
    const pick0 = Brain.prototype.pickSpot;
    const self = this;
    if (!Brain.prototype.__islesHook) {
      Brain.prototype.__islesHook = true;
      Brain.prototype.pickSpot = function () { const s = this.c.isleStay; if (s && s.until > Date.now() && self.isWalkable(s.id)) return self.spotIn(s.id); return pick0.call(this); };
    }
    // home visits and island visits take turns with the camera
    const home = game.home;
    if (home) {
      const tv = home.toggleVisit.bind(home);
      home.toggleVisit = (on = !home.visiting) => { if (on && this.visiting) this.leave(true); const r = tv(on); this.mapBtn.classList.toggle('hidden', !home.d.bridge); return r; };
    }
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'islands' || cmd === 'map') { this.openMap(); return true; }
      if (cmd === 'visit' || cmd === 'goto') { const id = this.resolve(arg); if (id) this.visit(id); else this.openMap(); return true; }
      if (cmd === 'fish' || cmd === 'fishing') { this.goFish(); return true; }
      if (cmd === 'stargaze' || cmd === 'constellation') { if (arg) this.renameLast(arg); else this.stargaze(true); return true; }
      if (cmd === 'boat') { this.paperBoat(); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    // rare-event hook: /event cloud
    const ev = game.depth?.forceEvent?.bind(game.depth);
    if (game.depth && ev) game.depth.forceEvent = (k, ...r) => { if (k === 'cloud') { this.cloudArrive(true); return true; } return ev(k, ...r); };
  }

  // ---------- state ----------
  isOpen(id) { return !!this.d.open[id]; }
  isWalkable(id) { return this.isOpen(id) && (id !== 'cloud' || (this.d.cloud.here && this.cloudK > 0.98)); }
  costOf(I) { return this.g.progress?.freeIsle?.(I.id) ? 0 : I.cost; }
  canUnlock(id) { const I = ISLE_BY[id]; if (!I || this.isOpen(id) || I.secret) return false; try { return !I.need || I.need(this.g); } catch { return false; } }
  resolve(arg) {
    const a = String(arg || '').toLowerCase();
    if (/home|cottage|house/.test(a)) return 'home';
    return ISLES.find((I) => a && (a.includes(I.id) || I.name.toLowerCase().includes(a)))?.id || (/mushroom/.test(a) ? 'grove' : /arena|duel|battle/.test(a) ? 'arena' : /lily|fish|dock/.test(a) ? 'pond' : /star|observ/.test(a) ? 'tower' : /secret/.test(a) ? 'glade' : null);
  }
  unlock(id) {
    const g = this.g, I = ISLE_BY[id];
    if (!this.canUnlock(id)) { g.ui.toast(I?.needText ? `${I.icon} ${I.needText}` : 'Not yet 🌿', { icon: '🔒' }); return false; }
    const cost = this.costOf(I);
    if (cost > 0 && !g.shards?.spend(cost)) { const have = g.shards?.n || 0; g.ui.toast(`You need ${I.cost - have} more ✦ for the ${I.name.toLowerCase()}. Keep playing — it's not going anywhere 🌿`, { icon: '✦', ms: 3400 }); return false; }
    this.d.open[id] = true;
    this.openIsle(id);
    g.ui.toast(`${I.icon} ${I.name} is open! ${I.drifts ? 'The rainbow mooring is ready — the cloud will drift in now and then.' : 'A bridge is growing…'}`, { icon: '🌉', ms: 4000 });
    g.audio.sfx('hatch');
    g.save.write?.(true);
    if (I.drifts) { this.d.cloud.wait = 0; } else this.g.after(1.2, () => this.visit(id));
    return true;
  }
  /** Register the walkable region, build the bridge and the island's things, lift the mist. */
  openIsle(id, silent = false) {
    const I = ISLE_BY[id], R = this.roots[id]; if (!I || !R) return;
    if (!I.drifts) this.register(I);
    R.mist.visible = false; R.root.visible = true;
    if (!R.built) { R.built = true; this.buildFeatures(I); }
    if (!I.drifts) this.buildBridge(I, silent);
  }
  register(I) { if (!WALK.isles.some((x) => x.id === I.id)) WALK.isles.push({ id: I.id, x: I.x, y: I.y, r: I.r - 0.06, a: I.a, b: I.b, w: I.w, parent: I.parent, h: I.h || 0 }); }
  unregister(id) { WALK.isles = WALK.isles.filter((x) => x.id !== id); }
  regionOf(c) { return walkRegion(c.x, c.y); }
  onIsle(c, id) { const r = walkRegion(c.x, c.y); return r === id; }
  /** A spot to stand on the island (avoiding water, the tower and the tree). */
  spotIn(id) {
    const I = ISLE_BY[id];
    for (let k = 0; k < 16; k++) {
      const a = rand(TAU), r = Math.sqrt(Math.random()) * (I.r - 0.14), p = { x: I.x + Math.cos(a) * r, y: I.y + Math.sin(a) * r * 0.9 };
      if (!this.solidAt(I, p.x, p.y, 0.05)) return p;
    }
    return { x: I.b.x - I.dir.x * -0.1, y: I.b.y - I.dir.y * -0.1 };
  }
  solids(I) {
    if (I.id === 'pond') return [{ x: I.x + POND_OFF.x, y: I.y + POND_OFF.y, r: I.r * POND_WATER, water: true }];
    if (I.id === 'tower') return [{ x: I.x - 0.05, y: I.y - 0.1, r: 0.17 }];
    if (I.id === 'grove') return [{ x: I.x + 0.12, y: I.y - 0.22, r: 0.12 }];
    if (I.id === 'cloud') return [{ x: I.x + 0.2, y: I.y - 0.18, r: 0.08 }];
    if (I.id === 'arena') return [{ x: I.x - 0.8, y: I.y + 0.42, r: 0.06 }];
    return [];
  }
  solidAt(I, x, y, pad = 0) { for (const s of this.solids(I)) if (Math.hypot(x - s.x, y - s.y) < s.r + pad) return s; return null; }

  // ---------- 3D ----------
  build(I) {
    const g = this.g, scene = g.renderer.scene;
    const root = new THREE.Group(); root.position.set(I.x * W, (I.h || 0) * W, I.y * W); scene.add(root);
    const R = I.r * W;
    const top = new THREE.Mesh(new THREE.CircleGeometry(R, 64), toon(I.id === 'cloud' ? '#f6f2ff' : '#ffffff', { unique: true }));   // own material: each island has its own tint/texture
    if (I.id !== 'cloud') { const tex = this.groundTex(); if (tex) { top.material.map = tex; top.material.color.set(I.tint); top.material.needsUpdate = true; } }
    top.rotation.x = -Math.PI / 2; top.position.y = 0.01; root.add(top);
    if (I.id === 'cloud') {
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, s = rand(0.9, 1.6); root.add(at(ball(s, i % 3 ? '#ffffff' : '#f3ecff', 0.02), Math.cos(a) * R, rand(-0.5, -0.1), Math.sin(a) * R)); }
      for (let i = 0; i < 10; i++) root.add(at(ball(rand(1.2, 2.2), '#f6f2ff', 0), rand(-R, R) * 0.6, -1.2 - rand(0.5), rand(-R, R) * 0.6));
    } else {
      const prof = [[R + 0.05, 0], [R + 0.1, -0.3], [R * 0.9, -1.1], [R * 0.6, -2.3], [R * 0.3, -3.4], [0.01, -4.1]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
      root.add(M(new THREE.LatheGeometry(prof, 40), '#6f4a6e', 0.04));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 6, 80), new THREE.MeshBasicMaterial({ color: '#8fcbb3', fog: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; root.add(rim);
      const par = I.parent === 'main' ? { x: 0, y: 0 } : ISLE_BY[I.parent] || { x: 0, y: 0 };
      const PAL = {
        grove: { leafA: '#7a6fb0', leafB: '#a99ad6', pine: '#5d5490', bush: ['#6f68a0', '#8a7fc0', '#5d5490'], capA: '#9fe3e0', capB: '#ffb3c7' },
        pond: { leafA: '#6fb592', leafB: '#a8e0b8', bush: ['#5f9a83', '#7fc2a0', '#9fd8a8'], capA: '#fff1dc' },
        tower: { stone: ['#b8b0d6', '#9a90c0', '#7d74a6'], leafA: '#5d6f9e', leafB: '#8a9ad0', pine: '#4a5a86' },
        glade: { leafA: '#8fd6a8', leafB: '#c8f0b0', capA: '#ffe39b' },
        arena: { leafA: '#9a8fd0', leafB: '#c9b0f0', bush: ['#8f84c0', '#a99ad6', '#7d74a6'], capA: '#ffe39b' },
      }[I.id] || {};
      try {
        buildRimDecor(root, R, { seed: 31 + I.id.length * 7 + Math.round(I.x * 10), avoid: [Math.atan2(par.y - I.y, par.x - I.x), ...(I.id === 'grove' ? [Math.atan2(-2.42 + 1.45, 3.32 - 2.2)] : [])], palette: PAL,
          lanterns: I.id === 'glade' ? 1 : 2, trees: I.id === 'tower' || I.id === 'glade' ? 2 : I.id === 'arena' ? 1 : 3, waterfall: I.id === 'pond' || I.id === 'glade', cliffDrop: 3.4, scale: Math.max(0.6, I.r) });
      } catch (e) { console.warn('rim decor', e); }
    }
    // locked: a soft mist sits on the island
    const mist = new THREE.Group();
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(rand(1.4, 2.4), 12, 9), new THREE.MeshBasicMaterial({ color: '#e9defa', transparent: true, opacity: 0.55, depthWrite: false })); const a = rand(TAU), r = rand(0, R * 0.7); m.position.set(Math.cos(a) * r, rand(0.4, 1.4), Math.sin(a) * r); m.scale.y = 0.55; mist.add(m); }
    root.add(mist);
    const feat = new THREE.Group(); root.add(feat);
    // the glade is hidden until the tree door opens; the cloud only shows when it drifts in
    root.visible = !(I.secret && !this.isOpen(I.id)) && !(I.drifts && !this.d.cloud.here);
    this.roots[I.id] = { root, top, mist, feat, built: false, bridge: null };
  }
  groundTex() { try { if (!this._gtex) { this._gtex = new THREE.CanvasTexture(this.g.renderer.arenaCanvas('moss')); this._gtex.colorSpace = THREE.SRGBColorSpace; } return this._gtex; } catch { return null; } }

  buildBridge(I, silent) {
    const R = this.roots[I.id]; if (R.bridge) return;
    const grp = new THREE.Group(); R.bridge = grp; this.g.renderer.scene.add(grp);
    const A = I.a, B = I.b, perp = { x: -I.dir.y, y: I.dir.x };
    const len = Math.hypot(B.x - A.x, B.y - A.y) * W, yaw = Math.atan2(B.x - A.x, B.y - A.y);
    const hA = 0, hB = (I.h || 0) * W;
    const hgt = (t) => hA + (hB - hA) * t + Math.sin(t * Math.PI) * (I.id === 'glade' ? 0.05 : 0.35);
    if (I.id === 'glade') {
      // stepping stones that light up one by one
      const N = Math.max(4, Math.round(len * 1.4));
      for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; const s = at(cyl(0.32, 0.36, 0.12, '#d8cfe6', 10, 0.02), (A.x + (B.x - A.x) * t + perp.x * Math.sin(i * 2.1) * 0.02) * W, 0.06, (A.y + (B.y - A.y) * t) * W); grp.add(s); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), glowMat('#9fe3c8', 0.35)); gl.rotation.x = -Math.PI / 2; gl.position.set(s.position.x, 0.13, s.position.z); grp.add(gl); }
    } else {
      const N = Math.round(len * 2.6);
      const cols = I.drifts ? ['#ffb3c7', '#ffc3a0', '#ffe39b', '#b5e08f', '#9fe3c8', '#b8c4f0', '#c9b0f0'] : ['#c98f6a', '#b57a5a', '#d6a07a'];
      const geo = new THREE.BoxGeometry(I.w * W * 2.3, 0.08, (len / N) * 0.84);
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N; const p = new THREE.Mesh(geo, toon(cols[i % cols.length])); outline(p, 0.02);
        p.position.set((A.x + (B.x - A.x) * t) * W, hgt(t), (A.y + (B.y - A.y) * t) * W); p.rotation.y = yaw;
        const t2 = Math.min(1, t + 0.01); p.rotation.x = -Math.atan2(hgt(t2) - hgt(t), 0.01 * len); grp.add(p);
      }
      for (const s of [-1, 1]) {
        const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3((A.x + (B.x - A.x) * t + perp.x * I.w * 1.25 * s) * W, hgt(t) + 0.6, (A.y + (B.y - A.y) * t + perp.y * I.w * 1.25 * s) * W)); }
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 5), toon(I.drifts ? '#ffffff' : '#fff1dc')));
        for (const t of [0, 0.5, 1]) grp.add(at(cyl(0.06, 0.07, 0.7, I.drifts ? '#f3ecff' : '#8a5f4e', 6), (A.x + (B.x - A.x) * t + perp.x * I.w * 1.25 * s) * W, hgt(t) + 0.28, (A.y + (B.y - A.y) * t + perp.y * I.w * 1.25 * s) * W));
      }
    }
    if (!silent) { grp.scale.setScalar(0.01); let k = 0; const grow = () => { k += 0.035; grp.scale.setScalar(Math.min(1, k * k * (3 - 2 * k))); if (k < 1) requestAnimationFrame(grow); else grp.scale.setScalar(1); }; grow(); }
  }
  removeBridge(id) { const R = this.roots[id]; if (R?.bridge) { this.g.renderer.scene.remove(R.bridge); R.bridge = null; } }

  /** World point (x, y, z) for a spot on an island, in three units relative to the island root. */
  rel(I, x, y) { return [(x - I.x) * W, (y - I.y) * W]; }
  addHot(id, x, y, z, fn, label) { this.hot.push({ id, x, y, z, fn, label }); }

  buildFeatures(I) {
    const f = this.roots[I.id].feat, o = (this.objs[I.id] = {});
    const P = (x, y) => this.rel(I, x, y);
    if (I.id === 'grove') {
      o.caps = [];
      const capCols = ['#c9b0f0', '#9fe3c8', '#ffb3c7', '#b8e0f0', '#ffe39b'];
      for (let i = 0; i < 18; i++) {
        let x, y; for (let k = 0; k < 10; k++) { const a = rand(TAU), r = rand(0.12, I.r - 0.1); x = I.x + Math.cos(a) * r; y = I.y + Math.sin(a) * r; if (!this.solidAt(I, x, y, 0.06)) break; }
        const s = rand(0.6, 1.5), col = pick(capCols), [px, pz] = P(x, y);
        const grp = new THREE.Group(); grp.position.set(px, 0, pz); grp.scale.setScalar(s);
        grp.add(at(cyl(0.09, 0.12, 0.5, '#fff1dc', 8, 0.015), 0, 0.25, 0));
        const cap = M(new THREE.SphereGeometry(0.32, 12, 8, 0, TAU, 0, Math.PI / 2), col, 0.02); cap.position.y = 0.48; grp.add(cap);
        for (let k = 0; k < 3; k++) grp.add(at(ball(0.045, '#fff6ea', 0), Math.cos(k * 2.1) * 0.18, 0.66, Math.sin(k * 2.1) * 0.18));
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), glowMat(col, 0.08)); glow.position.y = 0.55; grp.add(glow);
        f.add(grp); o.caps.push({ x, y, glow, k: 0, col });
      }
      // the old hollow tree, with a tiny door facing the glade
      const T = this.solids(I)[0], [tx, tz] = P(T.x, T.y);
      const tree = new THREE.Group(); tree.position.set(tx, 0, tz); f.add(tree);
      tree.add(at(cyl(0.75, 1.05, 3.2, '#7a5a6e', 10, 0.04), 0, 1.6, 0));
      for (let k = 0; k < 6; k++) tree.add(at(ball(rand(1.0, 1.5), k % 2 ? '#6aa08e' : '#7fb79e', 0.04), Math.cos(k) * 1.0, 3.4 + rand(0.6), Math.sin(k) * 1.0));
      for (let k = 0; k < 5; k++) { const r = at(cyl(0.12, 0.2, 1.1, '#6d4f61', 6, 0.02), Math.cos(k * 1.3) * 0.9, 0.2, Math.sin(k * 1.3) * 0.9); r.rotation.z = Math.cos(k * 1.3) * 0.9; r.rotation.x = -Math.sin(k * 1.3) * 0.9; tree.add(r); }
      const gd = ISLE_BY.glade.dir, yaw = Math.atan2(gd.x, gd.y);
      const doorG = new THREE.Group(); doorG.rotation.y = yaw; tree.add(doorG);
      doorG.add(at(box(0.62, 0.9, 0.1, '#3a2547', 0), 0, 0.45, 0.98));   // doorway shadow
      const hinge = new THREE.Group(); hinge.position.set(-0.28, 0, 1.04); doorG.add(hinge);
      const door = at(box(0.56, 0.84, 0.08, '#ffb3c7', 0.02), 0.28, 0.42, 0); hinge.add(door);
      door.add(at(ball(0.05, '#ffe39b', 0), 0.18, 0, 0.06));
      o.doorHinge = hinge; o.doorGlow = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), glowMat('#ffe39b', 0)); o.doorGlow.position.set(0, 0.5, 1.1); doorG.add(o.doorGlow);
      if (this.d.found.door) hinge.rotation.y = -1.6;
      const dp = { x: T.x + gd.x * (T.r + 0.03), y: T.y + gd.y * (T.r + 0.03) };
      o.doorPt = dp;
      this.addHot('grove', dp.x, dp.y, 0.05, () => this.knock(), 'tiny door');
    } else if (I.id === 'pond') {
      const [wx, wz] = P(I.x + POND_OFF.x, I.y + POND_OFF.y), WR = I.r * POND_WATER * W;
      o.water = new THREE.Mesh(new THREE.CircleGeometry(WR, 48), new THREE.MeshToonMaterial({ color: '#7fc3d8', transparent: true, opacity: 0.9 }));
      o.water.rotation.x = -Math.PI / 2; o.water.position.set(wx, 0.04, wz); f.add(o.water);
      o.waterHi = new THREE.Mesh(new THREE.RingGeometry(WR * 0.98, WR * 1.06, 48), new THREE.MeshBasicMaterial({ color: '#cdeef5', transparent: true, opacity: 0.6 })); o.waterHi.rotation.x = -Math.PI / 2; o.waterHi.position.set(wx, 0.05, wz); f.add(o.waterHi);
      o.pads = [];
      for (let i = 0; i < 9; i++) { const a = rand(TAU), r = rand(0.2, 0.85) * WR; const pad = M(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 12, 1, false, 0.3, TAU - 0.6), '#8fc9a4', 0.01); pad.position.set(wx + Math.cos(a) * r, 0.07, wz + Math.sin(a) * r); pad.rotation.y = rand(TAU); f.add(pad); if (i % 3 === 0) pad.add(at(ball(0.1, '#ffb3c7', 0), 0.05, 0.08, 0)); o.pads.push(pad); }
      // the dock: from the near shore out over the water
      const dir = { x: -I.dir.x, y: -I.dir.y }, wc = { x: I.x + POND_OFF.x, y: I.y + POND_OFF.y };
      const shore = { x: wc.x - (POND_OFF.x) * 0 + (I.b.x - wc.x) * 0.55, y: wc.y + (I.b.y - wc.y) * 0.55 };
      const tip = { x: wc.x + (shore.x - wc.x) * 0.35, y: wc.y + (shore.y - wc.y) * 0.35 };
      o.dockEnd = tip; o.dockStart = shore;
      const [sx, sz] = P(shore.x, shore.y), [ex, ez] = P(tip.x, tip.y);
      const dl = Math.hypot(ex - sx, ez - sz), dyaw = Math.atan2(ex - sx, ez - sz);
      const dock = new THREE.Group(); dock.position.set((sx + ex) / 2, 0, (sz + ez) / 2); dock.rotation.y = dyaw; f.add(dock);
      for (let k = 0; k < 7; k++) dock.add(at(box(0.9, 0.07, dl / 7 * 0.86, k % 2 ? '#c98f6a' : '#b57a5a', 0.015), 0, 0.2, -dl / 2 + (k + 0.5) * dl / 7));
      for (const s of [-1, 1]) for (const t of [-0.45, 0.45]) dock.add(at(cyl(0.06, 0.06, 0.5, '#8a5f4e', 6, 0.01), s * 0.4, 0.05, t * dl));
      o.bobber = at(ball(0.07, '#ff9f8f', 0.01), 0, 0.08, 0); o.bobber.visible = false; f.add(o.bobber);
      this.addHot('pond', tip.x, tip.y, 0.03, () => this.goFish(), 'dock');
      // waterfall cliff on the far side
      const fdir = { x: I.dir.x, y: I.dir.y }, cp = { x: I.x + fdir.x * (I.r - 0.16), y: I.y + fdir.y * (I.r - 0.16) };
      const [cx, cz] = P(cp.x, cp.y), cyaw = Math.atan2(-fdir.x, -fdir.y);
      const cliff = new THREE.Group(); cliff.position.set(cx, 0, cz); cliff.rotation.y = cyaw; f.add(cliff);
      for (let k = 0; k < 7; k++) { const big = k < 3, rs = big ? rand(0.55, 0.8) : rand(0.3, 0.5); const r = M(new THREE.IcosahedronGeometry(rs, 1), pick(['#c4b6d6', '#b0a1c6', '#d2c8e0']), 0.025); r.scale.y = rand(0.75, 1); r.position.set(big ? (k - 1) * 0.7 : rand(-1.5, 1.5), big ? rand(0.5, 1.1) : rand(0.2, 0.4), big ? rand(-0.4, 0) : rand(-0.2, 0.4)); cliff.add(r);
        if (big) { const cap = M(new THREE.SphereGeometry(rs * 0.85, 10, 6), '#86c69e', 0.015); cap.scale.set(1, 0.28, 0.9); cap.position.set(r.position.x, r.position.y + rs * 0.72, r.position.z); cliff.add(cap); } }
      for (let k = 0; k < 6; k++) { const fern = M(new THREE.ConeGeometry(0.09, rand(0.4, 0.7), 5), pick(['#8fcf9e', '#a8dcae']), 0.012); fern.position.set(rand(-1.6, 1.6), 0.22, rand(0.15, 0.5)); fern.rotation.z = rand(-0.4, 0.4); cliff.add(fern); }
      o.cave = at(box(0.9, 1.0, 0.3, '#2a1d3a', 0), 0, 0.5, 0.45); o.cave.visible = !!this.d.found.cave; cliff.add(o.cave);
      for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), glowMat(pick(['#c9b0f0', '#9fe3c8', '#ffe39b']), 0.8)); c.position.set(rand(-0.3, 0.3), rand(0.2, 0.8), 0.62); c.visible = !!this.d.found.cave; cliff.add(c); (o.crystals ||= []).push(c); }
      const fallTex = this.fallTexture();
      o.fall = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.85, depthWrite: false }));
      o.fall.position.set(0, 1.0, 0.65); cliff.add(o.fall); o.fallTex = fallTex;
      this.addHot('pond', cp.x - fdir.x * 0.05, cp.y - fdir.y * 0.05, 0.1, () => this.tapWaterfall(), 'waterfall');
      // a lived-in shoreline: stones, reeds and cattails, grass, flowers, bushes and a mossy log (kept clear of the dock and the falls)
      { const [icx, icz] = P(I.x, I.y);
        buildPondShore(f, wx, wz, WR, { seed: 23, avoid: [Math.atan2(sz - wz, sx - wx), Math.atan2(cz - wz, cx - wx)], island: [icx, icz, I.r * W] }); }
      o.boats = []; o.frogs = [];
      for (let i = 0; i < 4; i++) { const fr = new THREE.Group(); fr.add(at(ball(0.16, '#8fd6a8', 0.015), 0, 0.12, 0)); for (const s of [-1, 1]) fr.add(at(ball(0.06, '#fff6ea', 0.01), s * 0.08, 0.24, 0.06)); fr.position.copy(o.pads[i].position); fr.position.y = 0.08; fr.visible = false; f.add(fr); o.frogs.push(fr); }
    } else if (I.id === 'tower') {
      const T = this.solids(I)[0], [tx, tz] = P(T.x, T.y);
      const tw = new THREE.Group(); tw.position.set(tx, 0, tz); f.add(tw);
      tw.add(at(cyl(1.35, 1.6, 0.4, '#d8cfe6', 16, 0.03), 0, 0.2, 0));
      tw.add(at(cyl(1.15, 1.3, 4.2, '#e8e0f4', 16, 0.04), 0, 2.3, 0));
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; const w = at(new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshBasicMaterial({ color: '#ffe39b' })), Math.sin(a) * 1.2, 1.4 + k * 0.7, Math.cos(a) * 1.2); w.rotation.y = a; tw.add(w); (o.wins ||= []).push(w); }
      tw.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 6, 24), toon('#c9b0f0')), 0, 4.4, 0)).children.at(-1).rotation.x = Math.PI / 2;
      const dome = M(new THREE.SphereGeometry(1.25, 16, 10, 0, TAU, 0, Math.PI / 2), '#6b5a9a', 0.04); dome.position.y = 4.4; tw.add(dome);
      tw.add(at(box(0.36, 0.1, 1.3, '#3a2547', 0), 0, 5.35, 0.45));
      const tel = new THREE.Group(); tel.position.set(0, 5.2, 0.4); tel.rotation.x = -0.7; tw.add(tel); o.tel = tel;
      tel.add(at(cyl(0.17, 0.12, 1.5, '#ffe39b', 10, 0.02), 0, 0.7, 0)); tel.add(at(cyl(0.2, 0.2, 0.1, '#c98f6a', 10, 0), 0, 1.45, 0));
      tw.add(at(box(0.7, 1.1, 0.1, '#8a5f4e', 0.02), 0, 0.75, 1.27)).children.at(-1).rotation.y = 0;
      // a bench to watch the sky from
      const bp = { x: I.x + 0.2, y: I.y + 0.2 }, [bx, bz] = P(bp.x, bp.y);
      f.add(at(box(1.2, 0.1, 0.4, '#c98f6a', 0.02), bx, 0.42, bz)); for (const s of [-1, 1]) f.add(at(box(0.08, 0.4, 0.36, '#8a5f4e', 0.01), bx + s * 0.5, 0.2, bz));
      this.addHot('tower', T.x, T.y + T.r, 0.2, () => this.stargaze(true), 'telescope');
    } else if (I.id === 'cloud') {
      o.pads = [];
      for (let i = 0; i < 3; i++) { const a = -0.6 + i * 1.5, r = I.r * 0.5, x = I.x + Math.cos(a) * r, y = I.y + Math.sin(a) * r * 0.8, [px, pz] = P(x, y); const pad = at(ball(0.7, '#ffffff', 0.02), px, -0.25, pz); pad.scale.y = 0.45; f.add(pad); o.pads.push({ x, y, mesh: pad, k: 0 }); }
      const T = this.solids(I)[0], [mx, mz] = P(T.x, T.y);
      const mach = new THREE.Group(); mach.position.set(mx, 0, mz); f.add(mach); o.machine = mach;
      mach.add(at(box(0.9, 1.0, 0.7, '#b8c4f0', 0.03), 0, 0.5, 0)); mach.add(at(cyl(0.08, 0.08, 0.6, '#8a7fb0', 6, 0.01), 0, 1.3, 0));
      const prop = new THREE.Group(); prop.position.y = 1.6; mach.add(prop); o.prop = prop;
      for (let k = 0; k < 3; k++) { const b = at(box(0.7, 0.04, 0.16, '#ffe39b', 0.01), 0, 0, 0); b.rotation.y = k * TAU / 3; b.position.set(Math.cos(k * TAU / 3) * 0.3, 0, Math.sin(k * TAU / 3) * 0.3); prop.add(b); }
      o.bulbs = []; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ffb3c7', '#ffe39b', '#9fe3c8', '#b8e0f0'][k] })); b.position.set(-0.3 + k * 0.2, 0.75, 0.36); mach.add(b); o.bulbs.push(b); }
      this.addHot('cloud', T.x, T.y + 0.06, 0.15, () => this.weatherMachine(), 'weather machine');
      // the rainbow slide: from the cloud's edge down to the hollow
      const sDir = { x: -I.dir.x, y: -I.dir.y };
      const top = { x: I.x + sDir.x * (I.r - 0.12) + 0.2 * -sDir.y, y: I.y + sDir.y * (I.r - 0.12) + 0.2 * sDir.x };
      const bottom = { x: sDir.x * -0.55 + top.x * 0 + 0.55 * -sDir.y * 0 + (top.x > 0 ? 0.6 : -0.6), y: 0.35 };
      o.slide = { top, bottom };
      const cols = ['#ffb3c7', '#ffc3a0', '#ffe39b', '#b5e08f', '#9fe3c8', '#b8c4f0'];
      const sg = new THREE.Group(); this.g.renderer.scene.add(sg); o.slideMesh = sg;
      cols.forEach((col, k) => {
        const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, p = this.slidePos(t), off = (k - 2.5) * 0.012; pts.push(new THREE.Vector3((p.x + -sDir.y * off) * W, p.z * W + 0.05, (p.y + sDir.x * off) * W)); }
        sg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.07, 5), toon(col)));
      });
      sg.visible = false;
      this.addHot('cloud', top.x, top.y, 0.1, () => this.slide(null, true), 'rainbow slide');
    } else if (I.id === 'arena') {
      // the Sparkle arena: a round rune floor with two duel pads, a stone curb, eight crystal pillars hung with bunting,
      // three tiers of stands full of little puffball spectators at the back, tall banners, an entrance arch by the bridge,
      // a rune halo that wakes up over the floor during a duel, and the trophy podium (tap it for the duel board)
      const C = { x: I.x, y: I.y + 0.08 }, [cx, cz] = P(C.x, C.y), FRw = 0.58, FR = FRw * W;
      const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'), c0 = 512;
      x.fillStyle = '#ece3f6'; x.beginPath(); x.arc(c0, c0, 506, 0, TAU); x.fill();
      for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#e0d4f0' : '#efe7f8'; x.beginPath(); x.moveTo(c0, c0); x.arc(c0, c0, 500, (i / 16) * TAU, ((i + 1) / 16) * TAU); x.fill(); }
      // flagstone joints in the outer band
      x.strokeStyle = '#cdbfe3'; x.lineWidth = 4; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; x.beginPath(); x.moveTo(c0 + Math.cos(a) * 400, c0 + Math.sin(a) * 400); x.lineTo(c0 + Math.cos(a) * 496, c0 + Math.sin(a) * 496); x.stroke(); }
      x.strokeStyle = '#b9a6dc'; x.lineWidth = 10; for (const r of [496, 400, 300]) { x.beginPath(); x.arc(c0, c0, r, 0, TAU); x.stroke(); }
      x.lineWidth = 4; x.strokeStyle = '#c9b0f0'; x.beginPath(); x.arc(c0, c0, 140, 0, TAU); x.stroke();
      // a big six-point star between the rings
      x.strokeStyle = '#c9b0f0'; x.lineWidth = 8; for (const off of [0, Math.PI / 3]) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = off - Math.PI / 2 + (i * TAU) / 3; x.lineTo(c0 + Math.cos(a) * 296, c0 + Math.sin(a) * 296); } x.stroke(); }
      // the two duel pads (pink on the left, blue on the right)
      for (const [k, col] of [[-1, '#ffc6d8'], [1, '#bcd6ff']]) { const px = c0 + k * (0.36 / FRw) * 500; x.fillStyle = col; x.beginPath(); x.arc(px, c0, 70, 0, TAU); x.fill(); x.strokeStyle = '#fff6ea'; x.lineWidth = 6; x.beginPath(); x.arc(px, c0, 56, 0, TAU); x.stroke(); }
      const sun = x.createRadialGradient(c0, c0, 0, c0, c0, 60); sun.addColorStop(0, '#fff6c8'); sun.addColorStop(1, '#ffe39b'); x.fillStyle = sun; x.beginPath(); x.arc(c0, c0, 52, 0, TAU); x.fill();
      x.fillStyle = '#9a86c8'; x.font = '52px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const RN = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; x.save(); x.translate(c0 + Math.cos(a) * 448, c0 + Math.sin(a) * 448); x.rotate(a + Math.PI / 2); x.fillText(RN[i], 0, 0); x.restore(); }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const floor = new THREE.Mesh(new THREE.CircleGeometry(FR, 64), toon('#ffffff', { unique: true })); floor.material.map = tex; floor.material.needsUpdate = true;
      floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0.065, cz); f.add(floor);
      f.add(at(cyl(FR + 0.1, FR + 0.25, 0.1, '#b8b0d6', 64, 0.02), cx, 0.0, cz));
      // a low stone curb with little rune lamps
      const curb = new THREE.Mesh(new THREE.TorusGeometry(FR + 0.32, 0.16, 6, 72), toon('#cfc4e6')); curb.rotation.x = Math.PI / 2; curb.position.set(cx, 0.12, cz); outline(curb, 0.015); f.add(curb);
      o.edge = new THREE.Mesh(new THREE.TorusGeometry(FR + 0.05, 0.06, 6, 72), glowMat('#c9b0f0', 0.55)); o.edge.rotation.x = Math.PI / 2; o.edge.position.set(cx, 0.09, cz); f.add(o.edge);
      o.pads = [[-1, '#ffb3c7'], [1, '#a9c8ff']].map(([k, col]) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 40), glowMat(col, 0.3)); r.rotation.x = Math.PI / 2; r.position.set(cx + k * 0.36 * W, 0.09, cz); f.add(r); return r; });
      // the rune halo that hovers over the floor during a duel
      o.halo = new THREE.Mesh(new THREE.RingGeometry(FR * 0.7, FR * 0.78, 64), glowMat('#e6dcff', 0)); o.halo.rotation.x = -Math.PI / 2; o.halo.position.set(cx, 5.2, cz); f.add(o.halo);
      o.halo2 = new THREE.Mesh(new THREE.RingGeometry(FR * 0.5, FR * 0.53, 6), glowMat('#ffe39b', 0)); o.halo2.rotation.x = -Math.PI / 2; o.halo2.position.set(cx, 5.3, cz); f.add(o.halo2);
      const bridgeA = Math.atan2(I.b.y - C.y, I.b.x - C.x), back = -Math.PI / 2, gap = (a, b2, w) => Math.abs(Math.atan2(Math.sin(a - b2), Math.cos(a - b2))) < w;
      // crystal pillars with bunting strung between them
      const SC = ['#ffe39b', '#ffb3c7', '#9fe3c8', '#ffc3a0', '#c9b0f0', '#a9c8ff', '#ffe39b', '#9fe3c8'];
      o.stones = []; const pil = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU + 0.31; if (gap(a, bridgeA, 0.42) || gap(a, Math.PI / 2, 0.75)) { pil.push(null); continue; }
        const r = FR + 0.95, sx = cx + Math.cos(a) * r, sz = cz + Math.sin(a) * r;
        const pg = new THREE.Group(); pg.position.set(sx, 0, sz); f.add(pg);
        pg.add(at(cyl(0.34, 0.4, 0.22, '#b8b0d6', 8, 0.02), 0, 0.11, 0));
        pg.add(at(cyl(0.2, 0.24, 2.0, '#ddd3ee', 10, 0.02), 0, 1.2, 0));
        for (let j = 0; j < 4; j++) { const fl2 = at(cyl(0.035, 0.035, 1.9, '#c7bade', 4, 0), Math.cos(j * 1.57 + 0.4) * 0.21, 1.2, Math.sin(j * 1.57 + 0.4) * 0.21); pg.add(fl2); }
        pg.add(at(cyl(0.34, 0.24, 0.24, '#b8b0d6', 8, 0.02), 0, 2.3, 0));
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: SC[k % SC.length] })); gem.position.set(sx, 2.85, sz); f.add(gem);
        const gl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), glowMat(SC[k % SC.length], 0.15)); gl.position.copy(gem.position); f.add(gl);
        o.stones.push({ gem, gl, base: 2.85 }); pil.push(new THREE.Vector3(sx, 2.25, sz));
      }
      o.bunting = [];
      const BC = ['#ff8fa8', '#9fe3c8', '#ffe39b', '#a9c8ff', '#c9b0f0'];
      for (let k = 0; k < pil.length; k++) {
        const p0 = pil[k], p1 = pil[(k + 1) % pil.length]; if (!p0 || !p1) continue;
        const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(p0.clone().lerp(p1, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * 0.45, 0))); }
        const curve = new THREE.CatmullRomCurve3(pts); f.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.02, 4), toon('#fff1dc')));
        for (let i = 1; i < 8; i++) { const q = curve.getPoint(i / 8), fl3 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 3), toon(BC[(i + k) % BC.length])); fl3.position.copy(q).add(new THREE.Vector3(0, -0.15, 0)); fl3.rotation.x = Math.PI; fl3.scale.z = 0.25; fl3.lookAt(q.x + (p1.z - p0.z), q.y - 0.15, q.z - (p1.x - p0.x)); fl3.rotateX(Math.PI / 2); f.add(fl3); o.bunting.push(fl3); }
      }
      // three tiers of stands at the back, with cushions and a crowd of puffball spectators
      const sector = (r0, r1, a0, a1) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true); return sh; };
      const SA = 0.95, sa0 = Math.PI / 2 - SA, sa1 = Math.PI / 2 + SA;
      o.crowd = [];
      const puffCols = ['#ffd6e8', '#cfe9ff', '#e6dcff', '#d9f5e6', '#fff1c8', '#ffe0cc'];
      const eyeMat = toon('#3a2547'), puffGeo = new THREE.SphereGeometry(0.24, 12, 9), eyeGeo = new THREE.SphereGeometry(0.035, 6, 5);
      for (let t = 0; t < 3; t++) {
        const r0 = FR + 1.55 + t * 0.85, r1 = r0 + 0.85, h = 0.35 + t * 0.42;
        const geo = new THREE.ExtrudeGeometry(sector(r0, r1, sa0, sa1), { depth: h, bevelEnabled: false, curveSegments: 28 }); geo.rotateX(-Math.PI / 2);
        const tier = new THREE.Mesh(geo, toon(t % 2 ? '#d6cbea' : '#c9bde2')); outline(tier, 0.02); tier.position.set(cx, 0, cz); f.add(tier);
        const cg = new THREE.ExtrudeGeometry(sector(r0 + 0.12, r0 + 0.52, sa0 + 0.02, sa1 - 0.02), { depth: 0.08, bevelEnabled: false, curveSegments: 28 }); cg.rotateX(-Math.PI / 2);
        const cush = new THREE.Mesh(cg, toon(['#ffb3c7', '#a9c8ff', '#ffe39b'][t])); cush.position.set(cx, h, cz); f.add(cush);
        const n = (this.g.settings?.lowFx ? 5 : 9) + t * 2;
        for (let i = 0; i < n; i++) {
          if (chance(0.12)) continue;
          const a = sa0 + 0.08 + ((i + 0.5) / n) * (sa1 - sa0 - 0.16), r = r0 + 0.33;
          const pb = new THREE.Group(); pb.position.set(cx + Math.cos(a) * r, h + 0.3, cz - Math.sin(a) * r); f.add(pb);
          const body = new THREE.Mesh(puffGeo, toon(pick(puffCols))); body.scale.set(1, 0.9, 1); outline(body, 0.012); pb.add(body);
          for (const s2 of [-1, 1]) pb.add(at(new THREE.Mesh(eyeGeo, eyeMat), s2 * 0.08, 0.04, 0.21));
          pb.lookAt(cx, h + 0.3, cz);
          o.crowd.push({ g: pb, y: h + 0.3, ph: rand(TAU), jump: 0 });
        }
      }
      // tall banners on poles behind the stands
      o.banners = [];
      for (let k = 0; k < 5; k++) {
        const a = Math.PI / 2 + (k - 2) * 0.42, r = FR + 4.3, bx = cx + Math.cos(a) * r, bz = cz - Math.sin(a) * r;
        f.add(at(cyl(0.05, 0.06, 3.6, '#8a5f4e', 6, 0.01), bx, 1.8, bz)); f.add(at(ball(0.09, '#ffe39b', 0), bx, 3.65, bz));
        const piv = new THREE.Group(); piv.position.set(bx, 3.4, bz); f.add(piv);
        const flag = at(M(new THREE.ConeGeometry(0.4, 1.4, 3), BC[k], 0.01), 0, -0.55, 0.2); flag.rotation.x = Math.PI; flag.scale.z = 0.12; piv.add(flag); o.banners.push(piv);
      }
      // fans sit on a ring of cushions at the foot of the stands
      o.seats = [];
      for (let i = 0; i < 8; i++) {
        const a = back + (i - 3.5) * 0.24, sw2 = { x: C.x + Math.cos(a) * (FRw + 0.15), y: C.y + Math.sin(a) * (FRw + 0.15) }, [sx, sz] = P(sw2.x, sw2.y);
        const cushion = at(cyl(0.32, 0.36, 0.16, pick(puffCols), 10, 0.012), sx, 0.08, sz); f.add(cushion);
        o.seats.push({ x: sw2.x, y: sw2.y });
      }
      // the entrance arch where the bridge comes in, with two lanterns
      { const ea = bridgeA, er = FRw + 0.33, ex = C.x + Math.cos(ea) * er, ey = C.y + Math.sin(ea) * er, [ax, az] = P(ex, ey);
        const arch = new THREE.Group(); arch.position.set(ax, 0, az); arch.rotation.y = -ea + Math.PI / 2; f.add(arch);
        for (const s2 of [-1, 1]) { arch.add(at(cyl(0.16, 0.2, 2.2, '#ddd3ee', 8, 0.02), s2 * 0.95, 1.1, 0)); arch.add(at(ball(0.2, '#fff6c8', 0), s2 * 0.95, 2.35, 0)); const lg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), glowMat('#ffe39b', 0.22)); lg.position.set(s2 * 0.95, 2.35, 0); arch.add(lg); }
        const top = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 20, Math.PI), toon('#cfc4e6')); outline(top, 0.015); top.position.y = 2.2; arch.add(top);
        const sign = at(box(1.0, 0.36, 0.08, '#ffb3c7', 0.012), 0, 3.0, 0); arch.add(sign); arch.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: '#fff6c8' })), 0, 3.0, 0.08)); }
      // the trophy podium: tap it for the duel board
      const tp = { x: I.x - 0.8, y: I.y + 0.42 }, [tx, tz] = P(tp.x, tp.y);
      const tr = new THREE.Group(); tr.position.set(tx, 0, tz); f.add(tr); o.trophy = tr;
      tr.add(at(cyl(0.42, 0.5, 0.3, '#b8b0d6', 8, 0.02), 0, 0.15, 0)); tr.add(at(cyl(0.32, 0.38, 0.6, '#ddd3ee', 8, 0.02), 0, 0.6, 0));
      tr.add(at(cyl(0.08, 0.14, 0.3, '#ffcf4a', 8, 0.01), 0, 1.05, 0));
      const cup = at(M(new THREE.SphereGeometry(0.28, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), '#ffcf4a', 0.012), 0, 1.45, 0); cup.rotation.x = Math.PI; tr.add(cup);
      for (const s2 of [-1, 1]) { const h = at(M(new THREE.TorusGeometry(0.1, 0.03, 6, 10), '#ffcf4a', 0.006), s2 * 0.3, 1.35, 0); h.rotation.y = Math.PI / 2; tr.add(h); }
      tr.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: '#fff6c8' })), 0, 1.62, 0));
      const tg = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), glowMat('#ffe39b', 0.12)); tg.position.y = 1.4; tr.add(tg);
      o.center = C; o.R = FRw; o.side = 0.36;
      this.addHot('arena', tp.x, tp.y, 0.14, () => this.g.arena?.openBoard(), 'trophy');
    } else if (I.id === 'glade') {
      const [px, pz] = P(I.x, I.y);
      o.pool = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: '#9fe3c8', transparent: true, opacity: 0.75 })); o.pool.rotation.x = -Math.PI / 2; o.pool.position.set(px + 0.6, 0.04, pz - 0.6); f.add(o.pool);
      o.poolGlow = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 8), glowMat('#9fe3c8', 0.12)); o.poolGlow.position.copy(o.pool.position); o.poolGlow.scale.y = 0.35; f.add(o.poolGlow);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; const m = new THREE.Group(); m.position.set(px - 1.0 + Math.cos(a) * 0.9, 0, pz + 0.6 + Math.sin(a) * 0.9); m.add(at(cyl(0.04, 0.05, 0.2, '#fff1dc', 6, 0), 0, 0.1, 0)); m.add(at(ball(0.11, '#ffb3c7', 0.01), 0, 0.22, 0)); f.add(m); }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.14, 8, 18, Math.PI), toon('#d8cfe6')); outline(arch, 0.02); arch.position.set(px + 1.4, 0, pz + 1.0); arch.rotation.y = 0.6; f.add(arch);
      o.flowers = [];
      for (let k = 0; k < 14; k++) { const a = rand(TAU), r = rand(1.2, I.r * W - 0.6); const fl = new THREE.Group(); fl.position.set(px + Math.cos(a) * r, 0, pz + Math.sin(a) * r); fl.add(at(cyl(0.02, 0.02, 0.4, '#5f9a83', 5, 0), 0, 0.2, 0)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#f4f0ff' })); h.position.y = 0.42; fl.add(h); fl.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glowMat('#e8e2ff', 0.25)), 0, 0.42, 0)); f.add(fl); o.flowers.push(fl); }
    }
  }
  fallTexture() {
    const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(${200 + rand(55) | 0},${235 + rand(20) | 0},255,${rand(0.35, 0.8)})`; x.fillRect(rand(0, 30) | 0, 0, rand(2, 6) | 0, 128); }
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); return t;
  }
  /** The rainbow slide path: t=0 at the cloud, t=1 on the hollow. Returns x, y and height z (world units). */
  slidePos(t) {
    const s = this.objs.cloud?.slide, I = ISLE_BY.cloud; if (!s) return { x: 0, y: 0, z: 0 };
    const x = s.top.x + (s.bottom.x - s.top.x) * t, y = s.top.y + (s.bottom.y - s.top.y) * t;
    const z = (I.h + 0.03) * (1 - t) * (1 - t * 0.2) + Math.sin(t * Math.PI) * 0.12;
    return { x, y, z };
  }

  // ---------- visiting ----------
  visit(id) {
    const g = this.g;
    if (id === 'home') { if (g.home?.d.bridge) g.home.toggleVisit(true); else g.pocketMenu?.show('shop'); return; }
    const I = ISLE_BY[id]; if (!I) return;
    if (!this.isOpen(id)) { this.openMap(); return; }
    if (id === 'cloud' && !this.isWalkable('cloud')) { g.ui.toast('The cloud island is drifting somewhere else right now. It comes back now and then ☁️', { icon: '☁️', ms: 3200 }); return; }
    if (g.home?.visiting) g.home.toggleVisit(false);
    this.visiting = id;
    const narrow = g.renderer.w / g.renderer.h < 0.9;
    g.renderer.setView(I.x, I.y + (I.id === 'arena' ? 0.02 : 0.08), true, (0.35 + I.r * (I.id === 'arena' ? 0.72 : 0.9)) * (narrow ? 0.88 : 1));
    this.leaveBtn ||= el('button', { class: 'pill pill-cream isle-back', onclick: () => this.leave() }, '🌿 back to the hollow');
    this.leaveBtn.textContent = `${I.icon} ${I.name} · 🌿 back`;
    g.ui.root.append(this.leaveBtn);
    this.d.visits[id] = (this.d.visits[id] || 0) + 1;
    g.audio.sfx('open');
    // friends come along
    let first = true;
    for (const c of g.world.characters) {
      if (c.anim.sleeping || c.using || g.home?.sitters?.has(c)) continue;
      c.isleStay = { id, until: Date.now() + rand(3, 5) * 60 * 1000 };
      const p = this.spotIn(id); c.brain?.set?.('idle', 40); c.moveTo(p.x, p.y, rand(0.28, 0.34));
      if (first) { first = false; g.after(rand(3, 5), () => this.say(c, `isle_arrive_${id}`)); }
    }
    // nobody free? the nearest awake friend gets up and comes anyway
    if (first) {
      const c = g.world.characters.find((x) => !x.anim.sleeping) || g.world.characters[0];
      if (c) {
        try { g.home?.release?.(c); } catch { /* */ }
        if (c.anim.sleeping) { c.forcedSleep = false; c.anim.sleeping = false; }
        try { g.uses?.stop?.(c, true); } catch { /* */ } c.isleStay = { id, until: Date.now() + rand(3, 5) * 60 * 1000 };
        const p = this.spotIn(id); c.brain?.set?.('idle', 40); c.moveTo(p.x, p.y, 0.3);
        g.after(rand(3, 5), () => this.say(c, `isle_arrive_${id}`));
      }
    }
  }
  leave(quiet = false) {
    const g = this.g; if (!this.visiting) return;
    this.visiting = null; this.leaveBtn?.remove();
    if (!g.home?.visiting) g.renderer.setView(0, 0, false);
    if (!quiet) g.audio.sfx('close');
    for (const c of g.world.characters) if (c.isleStay && chance(0.7)) c.isleStay.until = Date.now() + rand(5, 30) * 1000;
  }
  say(c, pool, extra = {}) {
    const g = this.g; if (!c || c.anim.sleeping || g.speech.sayingFor(c)) return null;
    try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) { g.chat.say(c, l.text, l.emotion); return l; } } catch (e) { console.warn('isle line', e); }
    return null;
  }
  free() { return this.g.world.characters.filter((c) => !c.anim.sleeping && !c.busyWith && !c.using && !c.action && !this.g.games?.busy?.(c) && !this.g.magic?.casting?.has(c.id) && !(this.g.home?.sitters?.has(c))); }

  // ---------- taps ----------
  onTap(sx, sy) {
    const g = this.g;
    for (const h of this.hot) {
      if (h.id !== 'main' && (!this.roots[h.id]?.root.visible || !this.isOpen(h.id) || (h.id === 'cloud' && !this.isWalkable('cloud')))) continue;
      const p = g.renderer.project(h.x, h.y, h.z + (ISLE_BY[h.id]?.h || 0));
      if (Math.hypot(p.x - sx, p.y - sy) < 42) { try { h.fn(); } catch (e) { console.warn('isle tap', e); } return true; }
    }
    // tapping an island you're looking at: the nearest friend trots over
    if (this.visiting) {
      const p = g.renderer.unproject(sx, sy), r = walkRegion(p.x, p.y);
      if (r === this.visiting) { const c = this.free().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (c) { c.isleStay = { id: r, until: Date.now() + 3 * 60 * 1000 }; c.brain?.set?.('idle', 8); c.moveTo(p.x, p.y, 0.28); c.emote?.('!'); } }
    }
    return false;
  }

  // ---------- grove ----------
  forage(c) {
    const g = this.g, I = ISLE_BY.grove, cap = pick(this.objs.grove?.caps || []); if (!cap || !c) return;
    c.isleStay = { id: 'grove', until: Date.now() + 2 * 60 * 1000 };
    c.moveTo(cap.x + 0.05, cap.y + 0.04, 0.2);
    const name = pick(FORAGE);
    const t0 = this.t;
    const check = () => {
      if (!g.world.characters.includes(c) || this.t - t0 > 25) return;
      if (!c.arrived(0.05)) { g.after(0.6, check); return; }
      c.lookAt(cap.x, cap.y, 2); cap.k = 1.5;
      g.particles.burst('sparkle', cap.x, cap.y, 0.1, 10, { color: cap.col });
      if (g.pantry) g.pantry.add(name, 1, { from: c });
      else resolveItem(name).then((r) => { if (r?.status === 'ok' && r.spec && g.world.characters.includes(c)) g.items?.spawn(r.spec, 1, { x: c.x + 0.05, y: c.y + 0.03 }); }).catch(() => {});
      this.d.foraged = (this.d.foraged || 0) + 1;
      this.say(c, 'grove_forage', { itemName: name });
      remember(c, { what: 'forage:' + name, clause: `i found a ${name} in the grove at night`, kind: 'activity', valence: 0.6, activity: 'foraging' });
    };
    g.after(1, check);
  }
  napInGrove(c) {
    const g = this.g; if (!c) return;
    const p = this.spotIn('grove'); c.isleStay = { id: 'grove', until: Date.now() + 4 * 60 * 1000 };
    c.moveTo(p.x, p.y, 0.16);
    const t0 = this.t;
    const check = () => { if (!g.world.characters.includes(c) || this.t - t0 > 30 || c.anim.sleeping) return; if (!c.arrived(0.05)) { g.after(0.8, check); return; } this.say(c, 'grove_nap'); g.after(2.5, () => { try { c.brain?.set?.('sleep', rand(40, 80)); } catch { /* */ } }); };
    g.after(1, check);
  }
  knock() {
    const g = this.g;
    if (this.d.found.door) { this.visit('glade'); return; }
    if (this.visiting !== 'grove') this.visit('grove');
    const c = this.free().filter((x) => this.onIsle(x, 'grove'))[0] || this.free()[0];
    if (c) this.say(c, 'secret_door');
    g.audio.sfx('page');
    const r = this.riddle ||= pick(RIDDLES);
    const input = el('input', { class: 'pm-input', placeholder: 'your answer…', 'aria-label': 'Answer to the door riddle', autocomplete: 'off' });
    const msg = el('p', { class: 'pm-hint' }, 'The tiny door hums, waiting. There is no hurry: take as long as you like.');
    let m;
    const tryIt = () => {
      if (checkRiddle(r, input.value)) { m?.close?.(); this.openDoor(); return; }
      msg.textContent = pick(['The door giggles. Not quite!', 'Hmm, the knocker shakes its head. Try again?', 'So close… or maybe not. Take your time.', 'The door hums a little hint-y hum.']);
      input.select();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryIt(); });
    m = g.ui.modal('A tiny door', el('div', { class: 'pm-col' }, el('p', {}, `🚪 Carved around the doorframe: “${r.q}”`), input, msg,
      el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-mint', onclick: tryIt }, 'Answer'), el('button', { class: 'pill pill-cream', onclick: () => { this.riddle = pick(RIDDLES); m?.close?.(); this.knock(); } }, 'A different riddle'), el('button', { class: 'pill pill-cream', onclick: () => { msg.textContent = `Psst… it starts with “${r.a.slice(0, 1).toUpperCase()}” and has ${r.a.replace(/\s/g, '').length} letters.`; } }, 'A hint'))), { icon: '🚪' });
    setTimeout(() => input.focus(), 50);
  }
  openDoor() {
    const g = this.g;
    this.d.found.door = true; this.d.open.glade = true;
    const R = this.roots.glade; R.root.visible = true;
    this.openIsle('glade');
    const o = this.objs.grove;
    let k = 0; const swing = () => { k += 0.04; if (o?.doorHinge) o.doorHinge.rotation.y = -1.6 * Math.min(1, k); if (k < 1) requestAnimationFrame(swing); }; swing();
    g.audio.sfx('hatch'); g.ui.toast('🚪 The tiny door swung open — stepping stones lead to a secret glade!', { icon: '✨', ms: 4200 });
    if (o?.doorPt) g.particles.burst('sparkle', o.doorPt.x, o.doorPt.y, 0.1, 24, { color: '#ffe39b' });
    const c = this.free()[0]; if (c) { this.say(c, 'secret_open'); remember(c, { what: 'secret glade', clause: 'we found a secret glade behind a tiny door in the grove', kind: 'activity', valence: 0.9, activity: 'exploring' }); }
    g.shards?.add?.(10, 'secret', o?.doorPt ? { x: o.doorPt.x, y: o.doorPt.y, z: 0.1 } : undefined);
    g.save.write?.(true);
    g.after(2.5, () => this.visit('glade'));
  }

  // ---------- pond ----------
  goFish(c = null) {
    const g = this.g, o = this.objs.pond; if (!o || !this.isOpen('pond')) { this.openMap(); return; }
    if (this.fishing) { g.ui.toast('Someone is already fishing 🎣', { icon: '🪷' }); return; }
    c ||= this.free().sort((a, b) => Math.hypot(a.x - o.dockEnd.x, a.y - o.dockEnd.y) - Math.hypot(b.x - o.dockEnd.x, b.y - o.dockEnd.y))[0];
    if (!c) { g.ui.toast('Everyone is busy right now 🌿', { icon: '🎣' }); return; }
    if (this.visiting !== 'pond' && this.g.home && !this.g.home.visiting) this.visit('pond');
    const spot = this.fishSpot(c);
    try { this.g.home?.heading?.delete?.(c); if (this.g.home?.sitters?.has?.(c)) this.g.home.release(c); } catch { /* fine */ }
    c.isleStay = { id: 'pond', until: Date.now() + 3 * 60 * 1000 };
    c.busyWith = 'fish';                    // nothing else pulls her away while she heads to the water
    c.brain?.set?.('idle', 30);
    c.moveTo(spot.x, spot.y, 0.26);
    this.fishing = { c, t: 0, phase: 'walk', bite: rand(5, 11), spot, bob: spot.bob, dock: spot.dock, retry: 4 };
  }
  /** Where to fish: the dock end (most of the time) or a spot on the pond's own shore, always looking into the water. */
  fishSpot(c) {
    const o = this.objs.pond, I = ISLE_BY.pond, wc = { x: I.x + POND_OFF.x, y: I.y + POND_OFF.y }, WRw = I.r * POND_WATER;
    const dockSpot = { x: o.dockStart.x + (o.dockEnd.x - o.dockStart.x) * 0.8, y: o.dockStart.y + (o.dockEnd.y - o.dockStart.y) * 0.8, dock: true,
      bob: { x: o.dockEnd.x + (o.dockEnd.x - o.dockStart.x) * 0.9, y: o.dockEnd.y + (o.dockEnd.y - o.dockStart.y) * 0.9 } };
    if (Math.random() < 0.5) return dockSpot;
    const dockA = Math.atan2(o.dockStart.y - wc.y, o.dockStart.x - wc.x), cliffA = Math.atan2(I.dir.y, I.dir.x);
    const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const spots = [];
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU; if (angGap(a, dockA) < 0.6 || angGap(a, cliffA) < 0.7) continue;
      const x = wc.x + Math.cos(a) * (WRw + 0.07), y = wc.y + Math.sin(a) * (WRw + 0.07);
      if (walkRegion(x, y) !== 'pond' || Math.hypot(x - I.x, y - I.y) > I.r - 0.08) continue;   // solid ground, not the rim
      spots.push({ x, y, dock: false, bob: { x: wc.x + Math.cos(a) * WRw * 0.55, y: wc.y + Math.sin(a) * WRw * 0.55 } });
    }
    if (!spots.length) return dockSpot;
    spots.sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y));
    return spots[Math.floor(Math.random() * Math.min(3, spots.length))];
  }
  /** Stop a fishing trip without fuss (she couldn't reach the water, fell asleep, left…). */
  endFishing(c, quiet = true) {
    const o = this.objs.pond; this.fishing = null; if (o?.bobber) o.bobber.visible = false; this.rodOff(c);
    if (c) { c.ground = 0; if (c.busyWith === 'fish') c.busyWith = null; if (c.isleStay?.id === 'pond' && quiet) c.isleStay = null; c.brain?.set?.('idle', 2); }
  }
  /** Sit on the dock edge with a rod; a thin line runs from the rod tip to the bobber. */
  rodOn(c) {
    try {
      c.anim.sitting = true; c.stop?.();
      const rod = c.model?.setProp?.('rod'); this.rodTip = rod?.userData?.tip || null;
      if (!this.fishLine) {
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 9), 3));
        this.fishLine = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#fff6ea', transparent: true, opacity: 0.75 }));
        this.fishLine.frustumCulled = false; this.g.renderer.scene.add(this.fishLine);
      }
      this.fishLine.visible = !!this.rodTip;
    } catch (e) { console.warn('rod', e); }
  }
  rodOff(c) {
    try { if (c) { c.anim.sitting = false; c.armTarget = 0; c.model?.setProp?.(null); } } catch { /* fine */ }
    this.rodTip = null; if (this.fishLine) this.fishLine.visible = false;
  }
  updateLine(c, bobber) {
    const L = this.fishLine, tip = this.rodTip; if (!L || !tip || !bobber?.visible) { if (L) L.visible = false; return; }
    const a = tip.getWorldPosition(this._va ||= new THREE.Vector3()), b = bobber.getWorldPosition(this._vb ||= new THREE.Vector3());
    const pos = L.geometry.attributes.position;
    for (let i = 0; i < 9; i++) { const t = i / 8, sag = Math.sin(t * Math.PI) * 0.18; pos.setXYZ(i, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag, a.z + (b.z - a.z) * t); }
    pos.needsUpdate = true; L.visible = true;
  }
  /** "go fishing", "let's fish", "can you catch a fish?" in plain chat. */
  wrapFishTalk() {
    const chat = this.g.chat; if (!chat || chat._fishWrapped) return; chat._fishWrapped = true;
    const orig = chat.talk.bind(chat);
    chat.talk = async (text) => {
      const n = String(text).toLowerCase();
      if (/\b(go|going|let'?s|lets|can you|could you|wanna|want to|please|time to|how about)\b[^.?!]*\bfish(ing)?\b|^\s*fish(ing)?\s*[?!.]*\s*$|\bcatch (a|some|me a) fish\b/.test(n) && !/\b(don'?t|do not|stop)\b/.test(n)) {
        const c = chat.target?.();
        if (c) {
          chat.pushLog('you', text);
          if (!this.isOpen('pond')) { this.g.speech.say(c, pick(['i\'d love to! but we need the lily pond first.', 'fishing? we don\'t have a pond yet…', 'ooh, if only we had a pond!']), 'thinking', { hold: 2.4 }); return; }
          if (this.fishing?.c === c) { this.g.speech.say(c, pick(['shh, i\'m already fishing!', 'i\'m waiting for a nibble…']), 'happy', { hold: 2 }); return; }
          if (this.fishing) { this.g.speech.say(c, pick([`${this.fishing.c.name} is on the dock right now. next turn is mine!`, 'someone\'s already fishing. i\'ll cheer!']), 'happy', { hold: 2.2 }); return; }
          this.g.speech.say(c, pick(['ooh, fishing! grabbing my rod.', 'yes! to the dock!', 'i bet i catch a big one.', 'fishing time ♪']), 'joy', { hold: 2 });
          if (c.anim.sleeping) c.brain?.wake?.();
          this.goFish(c); return;
        }
      }
      return orig(text);
    };
  }
  updateFishing(dt) {
    const g = this.g, F = this.fishing, o = this.objs.pond; if (!F || !o) return;
    const c = F.c;
    if (!g.world.characters.includes(c) || c.anim.sleeping) { this.endFishing(c); return; }
    F.t += dt;
    if (F.phase === 'walk') {
      const S = F.spot, d = Math.hypot(c.x - S.x, c.y - S.y);
      c.ground = S.dock && d < 0.2 ? 0.02 : 0;
      c.busyWith = 'fish';
      // Only cast once she is really standing at the water: on the dock, or on the pond's shore. Never from another island.
      if (d < 0.06 && !c.route?.length && walkRegion(c.x, c.y) === 'pond') {
        F.phase = 'wait'; F.t = 0; o.bobber.visible = true; this.rodOn(c);
        const [bx, bz] = this.rel(ISLE_BY.pond, F.bob.x, F.bob.y); o.bobber.position.set(bx, 0.08, bz); c.lookAt(F.bob.x, F.bob.y, 30); g.audio.sfx('pop', { pitch: 1.4 });
        return;
      }
      if ((F.retry -= dt) <= 0) { F.retry = 4; if (!c.route?.length && (!c.target || Math.hypot(c.target.x - S.x, c.target.y - S.y) > 0.02 || c.arrived(0.04))) c.moveTo(S.x, S.y, 0.26); }
      if (F.t > 75) { this.endFishing(c); }   // couldn't get there — give up gently, no fuss
      return;
    }
    if (F.phase !== 'walk') { c.anim.sitting = true; c.stop?.(); this.updateLine(c, o.bobber); }
    if (F.phase === 'wait') {
      c.lookAt(F.bob.x, F.bob.y, 1);
      if (F.t > F.bite - 1.2) c.armTarget = 0.9;
      o.bobber.position.y = 0.08 + Math.sin(F.t * 3) * 0.02 + (F.t > F.bite - 1.2 ? Math.sin(F.t * 30) * 0.03 : 0);
      if (F.t > F.bite) {
        F.phase = 'catch'; F.t = 0;
        const tod = todBucket(g.dayT), wx = g.weather || 'clear';
        const luck = (g.magic?.bonus?.(c)?.aff || 0) * 0.5 + ((c.data.traits?.patience || 0) > 0 ? 0.2 : 0);
        F.fish = fishFor(tod, wx, luck);
        const fresh = !this.d.fish[F.fish.id];
        this.d.fish[F.fish.id] = (this.d.fish[F.fish.id] || 0) + 1;
        g.particles.burst('ripple', F.bob.x, F.bob.y, 0.05, 10, { color: '#cdeef5' });
        g.particles.spawn('heart', F.bob.x, F.bob.y, 0.25, { vz: 0.3, vx: 0, vy: 0, life: 1.4, size: 0.04, color: F.fish.col });
        g.audio.sfx('sparkle', { pitch: 1 + F.fish.rare * 0.1 });
        this.say(c, 'pond_fish_catch', { itemName: F.fish.name.toLowerCase() });
        g.ui.toast(`${F.fish.icon} ${c.name} caught a ${F.fish.name}${fresh ? ' — new in the Pond journal!' : ''} (${RARE_NAME[F.fish.rare]})`, { icon: '🎣', ms: 3200 });
        if (fresh) g.shards?.add?.(F.fish.rare, 'fish', { x: F.bob.x, y: F.bob.y, z: 0.1 });
        remember(c, { what: 'fish:' + F.fish.id, clause: `i caught a ${F.fish.name.toLowerCase()} at the pond and let it go`, kind: 'activity', valence: 0.7, activity: 'fishing' });
        c.cheer?.();
      }
      return;
    }
    if (F.phase === 'catch' && F.t > 3.2) {
      this.say(c, 'pond_fish_release');
      g.particles.burst('ripple', F.bob.x, F.bob.y, 0.05, 6, { color: '#cdeef5' });
      this.endFishing(c, false);
    }
  }
  paperBoat(c = null) {
    const g = this.g, o = this.objs.pond; if (!o) { this.openMap(); return; }
    c ||= this.free().filter((x) => this.onIsle(x, 'pond'))[0] || this.free()[0];
    const I = ISLE_BY.pond, wc = { x: I.x + POND_OFF.x, y: I.y + POND_OFF.y };
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), toon('#fff6ea')); hull.rotation.z = Math.PI / 2; hull.scale.set(0.5, 1, 1.6); boat.add(hull);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 3), toon(pick(['#ffb3c7', '#ffe39b', '#9fe3c8', '#c9b0f0']))); sail.position.y = 0.2; boat.add(sail);
    const [bx, bz] = this.rel(I, wc.x + rand(-0.1, 0.1), wc.y + rand(-0.1, 0.1)); boat.position.set(bx, 0.1, bz);
    this.roots.pond.feat.add(boat);
    o.boats.push({ m: boat, a: rand(TAU), sp: rand(0.15, 0.3), life: rand(60, 120) });
    if (o.boats.length > 5) { const b = o.boats.shift(); this.roots.pond.feat.remove(b.m); }
    if (c) this.say(c, 'pond_boat');
    g.audio.sfx('page', { pitch: 1.3 });
  }
  skipStone(c) {
    const g = this.g, I = ISLE_BY.pond; if (!c) return;
    const wc = { x: I.x + POND_OFF.x, y: I.y + POND_OFF.y }, dx = wc.x - c.x, dy = wc.y - c.y, L = Math.hypot(dx, dy) || 1;
    c.lookAt(wc.x, wc.y, 3);
    const n = 2 + Math.floor(Math.random() * 6);
    for (let i = 0; i < n; i++) g.after(0.4 + i * 0.28, () => { const x = c.x + (dx / L) * (0.1 + i * 0.09), y = c.y + (dy / L) * (0.1 + i * 0.09); g.particles.burst('ripple', x, y, 0.04, 4, { color: '#cdeef5' }); g.audio.sfx('pop', { pitch: 1.6 + i * 0.1, vol: 0.4 }); });
    g.after(0.5, () => this.say(c, 'pond_skip'));
  }
  tapWaterfall() {
    const g = this.g;
    if (this.d.found.cave) { g.ui.toast('✨ The crystal cave glitters behind the waterfall.', { icon: '💎' }); return; }
    const seer = g.world.characters.find((c) => c.look.species === 'starseer');
    if (seer) { this.findCave(seer); return; }
    const c = this.free()[0]; if (c) { c.emote?.('?'); g.chat.say(c, 'something sparkles behind the water… maybe a star seer could see what it is.', 'curious'); }
  }
  findCave(seer) {
    const g = this.g, o = this.objs.pond; if (!o || this.d.found.cave) return;
    this.d.found.cave = true; o.cave.visible = true; for (const c of o.crystals || []) c.visible = true;
    g.audio.sfx('hatch');
    this.say(seer, 'cave_found');
    g.ui.toast('💎 The Star seer found a crystal cave behind the waterfall! There was a treasure inside.', { icon: '✨', ms: 4500 });
    remember(seer, { what: 'crystal cave', clause: 'i found a crystal cave hiding behind the waterfall', kind: 'activity', valence: 0.95, activity: 'exploring' });
    try { const ob = OBJECTS.filter((x) => x.kind === 'crystal').sort((a, b) => (b.price || 0) - (a.price || 0))[0]; if (g.magic && ob) { const M = g.magic.M; M.objects[ob.id] = (M.objects[ob.id] || 0) + 1; g.ui.toast(`${ob.icon} ${ob.name} added to your treasures (📖 spellbook)`, { icon: '💎', ms: 3600 }); } } catch { /* */ }
    g.shards?.add?.(15, 'secret', { x: o.dockEnd.x, y: o.dockEnd.y, z: 0.1 });
    g.save.write?.(true);
  }

  // ---------- tower ----------
  stargaze(asked = false) {
    const g = this.g; if (!this.isOpen('tower')) { this.openMap(); return; }
    const night = nightness(g.dayT) > 0.5, clear = !['rain', 'snow', 'mist'].includes(g.weather);
    const I = ISLE_BY.tower;
    const c = this.free().find((x) => x.look.species === 'starseer') || this.free()[0];
    if (asked && this.visiting !== 'tower') this.visit('tower');
    if (!night || !clear) { if (c && asked) g.chat.say(c, night ? 'too cloudy for stars tonight. the telescope can wait.' : 'the stars are hiding until it gets dark. come back tonight!', 'calm'); return; }
    if (!c) return;
    c.isleStay = { id: 'tower', until: Date.now() + 3 * 60 * 1000 };
    const p = { x: I.x + 0.2, y: I.y + 0.26 }; c.moveTo(p.x, p.y, 0.26);
    const t0 = this.t;
    const check = () => {
      if (!g.world.characters.includes(c) || this.t - t0 > 150) return;
      const there = c.arrived(0.06) || Math.hypot(c.x - p.x, c.y - p.y) < 0.1 || (this.t - t0 > 25 && walkRegion(c.x, c.y) === 'tower');
      if (!there) { if (c.arrived(0.06) || (!c.target && !c.route?.length)) c.moveTo(p.x, p.y, 0.26); g.after(0.6, check); return; }
      c.lookAt(c.x, c.y - 1, 6);
      if (g.depth?.meteor) { this.say(c, 'tower_meteor'); return; }
      const con = makeConstellation(Date.now() + c.id);
      con.by = c.name; con.at = Date.now(); con.id = 'c' + Date.now().toString(36);
      this.d.stars.push(con); if (this.d.stars.length > 60) this.d.stars.shift();
      this.showStars = { con, t: 0 };
      this.say(c, 'tower_stars', { itemName: con.name });
      g.ui.toast(`✨ ${c.name} named a constellation: ${con.name}. It's in the Star journal (🗺️).`, { icon: '🔭', ms: 3800 });
      remember(c, { what: 'stars:' + con.name, clause: `i named a constellation "${con.name.toLowerCase()}" from the starwatch tower`, kind: 'activity', valence: 0.8, activity: 'stargazing' });
      g.audio.sfx('sparkle', { pitch: 1.3 });
    };
    g.after(1, check);
  }
  renameLast(name) {
    const g = this.g, con = this.d.stars[this.d.stars.length - 1];
    if (!con) { g.ui.toast('No constellations yet. Visit the starwatch tower on a clear night 🔭', { icon: '✨' }); return; }
    const clean = String(name).replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 32);
    if (!clean) return;
    con.name = clean; con.byYou = true;
    g.ui.toast(`✨ Renamed it “${clean}”`, { icon: '🔭' });
  }

  // ---------- cloud ----------
  cloudArrive(force = false) {
    const g = this.g, D = this.d.cloud;
    if (!this.isOpen('cloud')) { if (force) g.ui.toast('Set up the rainbow mooring first (🗺️ island map) ☁️', { icon: '☁️' }); return; }
    if (D.here) return;
    D.here = true; D.stay = rand(300, 480);
    this.roots.cloud.root.visible = true;
    g.ui.toast('☁️ The cloud island is drifting in!', { icon: '🌈', ms: 3200 });
    g.audio.sfx('hatch', { pitch: 1.2 });
    const c = this.free()[0]; if (c) g.after(2, () => this.say(c, 'cloud_arrive'));
  }
  cloudLeave() {
    const g = this.g, D = this.d.cloud, I = ISLE_BY.cloud; if (!D.here) return;
    // everyone slides home first
    const on = g.world.characters.filter((c) => { const r = walkRegion(c.x, c.y); return r === 'cloud' || r === 'b:cloud'; });
    for (const c of on) { c.isleStay = null; this.slide(c); }
    if (this.visiting === 'cloud') this.leave(true);
    D.here = false; D.wait = rand(600, 1300);
    this.unregister('cloud'); this.removeBridge('cloud');
    if (this.objs.cloud?.slideMesh) this.objs.cloud.slideMesh.visible = false;
    const c = this.free()[0]; if (c) this.say(c, 'cloud_leave');
    g.ui.toast('☁️ The cloud island drifted off. It will come back another time.', { icon: '👋', ms: 3200 });
  }
  slide(c = null, asked = false) {
    const g = this.g; if (!this.isWalkable('cloud') && !c) return;
    c ||= this.free().find((x) => { const r = walkRegion(x.x, x.y); return r === 'cloud'; }) || (asked ? this.free()[0] : null);
    if (!c || this.sliding?.has(c)) return;
    (this.sliding ||= new Map()).set(c, { t: 0, start: { x: c.x, y: c.y, z: c.z } });
    c.stop?.(); c.brain?.set?.('idle', 6);
    this.say(c, 'cloud_slide');
  }
  updateSliding(dt) {
    if (!this.sliding?.size) return;
    const g = this.g;
    for (const [c, s] of [...this.sliding]) {
      if (!g.world.characters.includes(c)) { this.sliding.delete(c); continue; }
      s.t += dt;
      const k = clamp(s.t / 2.6), e = k * k;   // speeds up
      if (s.t < 0.5) { const p = this.slidePos(0); c.x += (p.x - c.x) * 0.25; c.y += (p.y - c.y) * 0.25; c.ground = p.z; c.z = Math.max(c.z, p.z); continue; }
      const p = this.slidePos(e);
      c.x = p.x; c.y = p.y; c.ground = p.z; c.z = p.z; c.vx = 0; c.vy = 0; c.vz = 0;
      if (chance(0.3)) g.particles.spawn('sparkle', c.x, c.y, p.z + 0.05, { vz: 0.1, vx: 0, vy: 0, life: 0.6, size: 0.025, color: pick(['#ffb3c7', '#ffe39b', '#9fe3c8', '#b8c4f0']) });
      if (k >= 1) { c.ground = 0; this.sliding.delete(c); c.jump?.(0.4); c.cheer?.(); remember(c, { what: 'rainbow slide', clause: 'i slid down the rainbow from the cloud island', kind: 'activity', valence: 0.9, activity: 'sliding' }); }
    }
  }
  weatherMachine() {
    const g = this.g; if (!this.isWalkable('cloud')) return;
    const order = ['clear', 'rain', 'snow', 'petals', 'leaves', 'mist'];
    const next = order[(order.indexOf(g.weather) + 1) % order.length];
    try { g.living?.setWeather(next); } catch (e) { console.warn(e); }
    this.machineK = 2.5;
    const c = this.free().find((x) => walkRegion(x.x, x.y) === 'cloud') || this.free()[0];
    if (c) this.say(c, 'cloud_weather', { itemName: next });
    g.audio.sfx('sparkle', { pitch: 0.8 });
  }

  // ---------- per frame ----------
  update(dt) {
    if (!this._fishTalk && this.g.chat) { this._fishTalk = 1; this.wrapFishTalk(); }
    const g = this.g; if (g.scene !== 'game') return;
    this.t += dt; this.d.play += dt;
    const night = nightness(g.dayT);
    this.mapBtn?.classList.toggle('hidden', !g.home?.d.bridge);
    // keep friends out of the water / tower / tree, and lift them onto the cloud
    for (const c of g.world.characters) {
      const r = walkRegion(c.x, c.y);
      const I = ISLE_BY[r];
      if (I) { const s = this.solidAt(I, c.x, c.y, 0.015); if (s && !(s.water && this.fishing?.c === c)) { const dx = c.x - s.x, dy = c.y - s.y, L = Math.hypot(dx, dy) || 1; c.x = s.x + (dx / L) * (s.r + 0.016); c.y = s.y + (dy / L) * (s.r + 0.016); } }
      if (this.sliding?.has(c)) continue;
      if (r === 'cloud') { c.ground = Math.max(c.ground || 0, ISLE_BY.cloud.h); c.onCloud = true; }
      else if (r === 'b:cloud') { const I2 = ISLE_BY.cloud, t = clamp(((c.x - I2.a.x) * (I2.b.x - I2.a.x) + (c.y - I2.a.y) * (I2.b.y - I2.a.y)) / ((I2.b.x - I2.a.x) ** 2 + (I2.b.y - I2.a.y) ** 2)); c.ground = I2.h * t + Math.sin(t * Math.PI) * 0.035; c.onCloud = true; }
      else if (c.onCloud) { c.onCloud = false; if ((c.ground || 0) > 0 && !c.using) c.ground = 0; }
    }
    this.updateSliding(dt);
    this.updateFishing(dt);
    // cloud drifting (play time only, never a countdown you see)
    const D = this.d.cloud;
    if (this.isOpen('cloud')) {
      if (!D.here) { D.wait -= dt * (g.weather === 'rain' ? 1.4 : 1); if (D.wait <= 0) this.cloudArrive(); }
      else { D.stay -= dt; if (D.stay <= 0) this.cloudLeave(); }
    }
    const want = D.here ? 1 : 0;
    if (Math.abs(this.cloudK - want) > 0.001 || (D.here && !WALK.isles.some((x) => x.id === 'cloud'))) {
      this.cloudK = damp(this.cloudK, want, 0.45, dt); if (Math.abs(this.cloudK - want) < 0.004) this.cloudK = want;
      const I = ISLE_BY.cloud, R = this.roots.cloud, k = this.cloudK;
      R.root.position.set((I.x + (1 - k) * 6) * W, (I.h + (1 - k) * 0.6) * W, (I.y - (1 - k) * 2) * W);
      R.root.visible = k > 0.01 && this.isOpen('cloud');
      if (D.here && k > 0.98 && !WALK.isles.some((x) => x.id === 'cloud')) { this.register(I); this.buildBridge(I); if (this.objs.cloud?.slideMesh) this.objs.cloud.slideMesh.visible = true; }
    }
    // friends who are meant to be on an island but got distracted on the way keep going
    if ((this.steerT = (this.steerT || 0) - dt) <= 0) {
      this.steerT = 2;
      for (const c of g.world.characters) {
        const s = c.isleStay; if (!s || s.until < Date.now() || !this.isWalkable(s.id)) continue;
        if (c.anim.sleeping || c.using || c.action || this.sliding?.has(c) || this.fishing?.c === c || g.home?.sitters?.has(c)) continue;
        const r = walkRegion(c.x, c.y); if (r === s.id) continue;
        if (c.target || c.route?.length) continue;
        const p = this.spotIn(s.id); c.moveTo(p.x, p.y, 0.3);
      }
    }
    // island visuals
    const o = this.objs;
    if (o.grove) for (const cap of o.grove.caps) {
      let near = 0; for (const c of g.world.characters) { const d = Math.hypot(c.x - cap.x, c.y - cap.y); if (d < 0.18) near = Math.max(near, 1 - d / 0.18); }
      if (near > 0.6 && cap.k < 0.5 && chance(0.02)) { const c = g.world.characters.find((x) => Math.hypot(x.x - cap.x, x.y - cap.y) < 0.12); if (c && chance(0.25) && !g.speech.sayingFor(c)) this.say(c, 'grove_glow'); g.particles.spawn('sparkle', cap.x, cap.y, 0.08, { vz: 0.12, vx: 0, vy: 0, life: 1, size: 0.025, color: cap.col }); }
      cap.k = Math.max(cap.k - dt * 0.35, near * 1.1);
      cap.glow.material.opacity = 0.06 + night * 0.08 + cap.k * 0.32;
    }
    if (o.pond) {
      const q = o.pond;
      q.fallTex.offset.y -= dt * 0.9;
      const rain = g.weather === 'rain' ? 1 : 0;
      this.pondLevel = damp(this.pondLevel ?? rain, rain, 0.2, dt);
      q.water.position.y = 0.04 + this.pondLevel * 0.1; q.waterHi.position.y = 0.05 + this.pondLevel * 0.1;
      const sc = 1 + this.pondLevel * 0.08; q.water.scale.set(sc, sc, 1); q.waterHi.scale.set(sc, sc, 1);
      for (const p of q.pads) p.position.y = 0.07 + this.pondLevel * 0.1 + Math.sin(this.t * 1.3 + p.position.x) * 0.01;
      for (const b of q.boats) { b.a += dt * 0.25; const I = ISLE_BY.pond, WR = I.r * POND_WATER * W * 0.7, cx = (POND_OFF.x) * W, cz = (POND_OFF.y) * W; b.m.position.x = cx + Math.cos(b.a) * WR * 0.8; b.m.position.z = cz + Math.sin(b.a * 0.8) * WR * 0.7; b.m.position.y = 0.1 + this.pondLevel * 0.1 + Math.sin(this.t * 2 + b.a) * 0.02; b.m.rotation.y = -b.a; }
      const frogNight = night > 0.6 && (this.frogNight ??= chance(0.6));
      if (night < 0.4) this.frogNight = undefined;
      q.frogs.forEach((fr, i) => { fr.visible = !!frogNight; if (fr.visible) { fr.position.y = 0.09 + this.pondLevel * 0.1 + Math.max(0, Math.sin(this.t * 4 + i * 1.7)) * 0.03; fr.scale.setScalar(1 + Math.max(0, Math.sin(this.t * 6 + i)) * 0.15); } });
      if (frogNight && this.isWalkable('pond') && chance(dt * 0.4)) g.audio.sfx('boing', { pitch: 0.4 + rand(0.2), vol: 0.25 });
      if (rain && !this.saidRise && this.pondLevel > 0.5) { this.saidRise = true; const c = g.world.characters.find((x) => walkRegion(x.x, x.y) === 'pond' || this.visiting === 'pond'); if (c) this.say(c, 'pond_rise'); }
      if (!rain) this.saidRise = false;
    }
    if (o.tower) { for (const w of o.tower.wins) w.material.color.set(night > 0.5 ? '#ffe39b' : '#fff6ea'); o.tower.tel.rotation.y = Math.sin(this.t * 0.1) * 0.6; }
    if (o.cloud) {
      this.machineK = Math.max(0, (this.machineK || 0) - dt);
      o.cloud.prop.rotation.y += dt * (1 + this.machineK * 6);
      o.cloud.bulbs.forEach((b, i) => { b.visible = this.machineK > 0 ? Math.sin(this.t * 10 + i) > 0 : (i === Math.floor(this.t) % 4); });
      for (const p of o.cloud.pads) { p.k = Math.max(0, p.k - dt * 2); p.mesh.scale.y = 0.45 - p.k * 0.12; }
    }
    if (o.glade) { o.glade.poolGlow.material.opacity = 0.1 + Math.sin(this.t * 1.2) * 0.04 + night * 0.1; o.glade.flowers.forEach((fl, i) => { fl.rotation.z = Math.sin(this.t * 0.8 + i) * 0.08; }); }
    if (o.grove?.doorGlow && !this.d.found.door) o.grove.doorGlow.material.opacity = this.visiting === 'grove' ? 0.12 + Math.sin(this.t * 2) * 0.08 : 0;
    if (this.showStars) { this.showStars.t += dt; if (this.showStars.t > 14) this.showStars = null; }
    // friends go about island life on their own
    if ((this.autoT -= dt) <= 0) { this.autoT = rand(45, 90) * (g.calm ? 1.4 : 1); try { this.autoLife(night); } catch (e) { console.warn('isle life', e); } }
    // the Star seer notices the cave
    if (!this.d.found.cave && this.isOpen('pond') && night > 0.5) { const s = g.world.characters.find((c) => c.look.species === 'starseer' && walkRegion(c.x, c.y) === 'pond'); if (s && chance(dt * 0.05)) this.findCave(s); }
  }
  autoLife(night) {
    const g = this.g, open = ISLES.filter((I) => this.isWalkable(I.id));
    if (!open.length) return;
    const free = this.free(); if (!free.length) return;
    const c = pick(free);
    const day = night < 0.3;
    // sleepy friends nap in the grove by day; at night someone forages there
    if (this.isOpen('grove') && day && (c.brain?.s.energy ?? 100) < 45 && chance(0.6)) return this.napInGrove(c);
    if (this.isOpen('grove') && night > 0.6 && chance(0.35)) { this.say(c, 'isle_wander'); return this.forage(c); }
    if (this.isOpen('tower') && night > 0.6 && !['rain', 'snow', 'mist'].includes(g.weather) && chance(0.35)) return this.stargaze(false);
    if (this.isOpen('pond') && chance(0.35)) {
      const k = Math.random();
      if (k < 0.45) return this.goFish(c);
      c.isleStay = { id: 'pond', until: Date.now() + 2 * 60 * 1000 };
      const p = this.spotIn('pond'); c.moveTo(p.x, p.y, 0.22);
      g.after(rand(6, 10), () => { if (walkRegion(c.x, c.y) === 'pond') { if (k < 0.75) this.skipStone(c); else this.paperBoat(c); } });
      return;
    }
    if (this.isWalkable('cloud') && chance(0.6)) {
      c.isleStay = { id: 'cloud', until: Date.now() + 2 * 60 * 1000 };
      const pad = pick(this.objs.cloud.pads); c.moveTo(pad.x, pad.y, 0.26);
      g.after(rand(7, 11), () => { if (walkRegion(c.x, c.y) !== 'cloud') return; this.say(c, 'cloud_bounce'); for (let i = 0; i < 4; i++) g.after(i * 0.9, () => { c.jump?.(0.75); pad.k = 1; }); g.after(5, () => { if (chance(0.5)) this.slide(c); }); });
      return;
    }
    // otherwise just a little island wander
    const I = pick(open);
    c.isleStay = { id: I.id, until: Date.now() + rand(1.5, 3) * 60 * 1000 };
    this.say(c, 'isle_wander');
    const p = this.spotIn(I.id); c.moveTo(p.x, p.y, 0.2);
    g.after(rand(8, 14), () => { if (walkRegion(c.x, c.y) === I.id) this.say(c, `isle_arrive_${I.id}`); });
  }
  /** The newest constellation glows in the sky for a little while after it's named. */
  draw(ctx) {
    const s = this.showStars; if (!s) return;
    const g = this.g, w = g.renderer.w, h = g.renderer.h, a = Math.min(1, s.t / 1.5) * Math.min(1, (14 - s.t) / 2);
    const x0 = w * 0.3, y0 = h * 0.06, sw = w * 0.4, sh = h * 0.22;
    ctx.save(); ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = 'rgba(255,241,220,0.5)'; ctx.lineWidth = 1.5;
    for (const [i, j] of s.con.lines) { const p = s.con.pts[i], q = s.con.pts[j]; const k = Math.min(1, s.t / 3); ctx.beginPath(); ctx.moveTo(x0 + p[0] * sw, y0 + p[1] * sh); ctx.lineTo(x0 + (p[0] + (q[0] - p[0]) * k) * sw, y0 + (p[1] + (q[1] - p[1]) * k) * sh); ctx.stroke(); }
    for (const p of s.con.pts) { const r = 2 + p[2] * 2 + Math.sin(s.t * 3 + p[0] * 9) * 0.8; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(x0 + p[0] * sw, y0 + p[1] * sh, r, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff1dc'; ctx.font = '600 15px Quicksand, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.con.name, x0 + sw / 2, y0 + sh + 18); ctx.textAlign = 'start';
    ctx.restore();
  }

  // ---------- the island map ----------
  openMap() {
    const g = this.g; g.pocketMenu?.close?.();
    const body = el('div', { class: 'isle-map' });
    let m;
    const render = () => {
      const n = g.shards?.n || 0;
      const card = (I) => {
        const open = this.isOpen(I.id), secret = I.secret && !open;
        let action;
        if (I.id === 'cloud' && open) action = this.isWalkable('cloud') ? el('button', { class: 'pill pill-mint', onclick: () => { m?.close?.(); this.visit('cloud'); } }, '☁️ It\'s here! Visit') : el('small', { class: 'pm-hint' }, D.here ? 'drifting in…' : 'Drifting somewhere else. It comes back now and then.');
        else if (open) action = el('button', { class: 'pill pill-mint', onclick: () => { m?.close?.(); this.visit(I.id); } }, `${I.icon} Visit`);
        else if (secret) action = el('small', { class: 'pm-hint' }, '🔍 ' + I.needText);
        else if (this.canUnlock(I.id)) action = el('button', { class: 'pill ' + (n >= this.costOf(I) ? 'pill-mint' : 'pill-cream'), onclick: () => { if (this.unlock(I.id)) m?.close?.(); else render(); } }, this.costOf(I) ? `Open it · ${I.cost} ✦` : 'Open it · free (cosiness) 🏡');
        else action = el('small', { class: 'pm-hint' }, `🔒 ${I.needText} · then ${I.cost} ✦`);
        return el('div', { class: 'isle-card' + (open ? ' open' : '') }, el('span', { class: 'isle-ico', 'aria-hidden': 'true' }, secret ? '❔' : I.icon),
          el('div', {}, el('b', {}, secret ? '??? somewhere secret' : I.name), el('p', {}, secret ? 'People say there is a door that only opens for a good answer.' : I.blurb), action));
      };
      const D = this.d.cloud;
      const caught = FISH.filter((f) => this.d.fish[f.id]);
      const fishGrid = el('div', { class: 'isle-fish' }, ...FISH.map((f) => { const n2 = this.d.fish[f.id]; return el('span', { class: 'isle-fishc' + (n2 ? '' : ' unk'), style: { '--fc': RARE_COL[f.rare] }, title: n2 ? `${f.name} (${RARE_NAME[f.rare]}) — ${f.lore} Caught ${n2}×` : `??? (${RARE_NAME[f.rare]})` }, el('i', { 'aria-hidden': 'true' }, n2 ? f.icon : '❔'), el('small', {}, n2 ? f.name : '???')); }));
      const stars = this.d.stars.slice(-12).reverse();
      body.replaceChildren(
        el('div', { class: 'isle-cards' },
          el('div', { class: 'isle-card open' }, el('span', { class: 'isle-ico' }, '🏡'), el('div', {}, el('b', {}, 'Home island'), el('p', {}, 'Your cottage and garden.'), el('button', { class: 'pill pill-mint', onclick: () => { m?.close?.(); this.visit('home'); } }, '🏡 Visit'))),
          ...ISLES.map(card)),
        el('p', { class: 'pm-hint' }, `✦ ${n} star shards · islands open slowly, there's no rush.`),
        this.isOpen('pond') ? el('details', { class: 'isle-journal', open: caught.length > 0 }, el('summary', {}, `🐟 Pond journal · ${caught.length} / ${FISH.length} fish met`), fishGrid, el('div', { class: 'pm-row' }, el('button', { class: 'pm-chip mint', onclick: () => { m?.close?.(); this.goFish(); } }, '🎣 go fishing'), el('button', { class: 'pm-chip', onclick: () => { m?.close?.(); this.paperBoat(); } }, '⛵ fold a paper boat'))) : null,
        this.isOpen('tower') ? el('details', { class: 'isle-journal' }, el('summary', {}, `✨ Star journal · ${this.d.stars.length} constellations`),
          stars.length ? el('ul', {}, ...stars.map((s) => el('li', {}, `${s.name} `, el('small', {}, s.byYou ? '(named by you)' : `(named by ${s.by})`)))) : el('p', { class: 'pm-hint' }, 'Visit the starwatch tower on a clear night.'),
          this.renameRow(render)) : null,
        Object.keys(this.d.found).length ? el('p', { class: 'pm-hint' }, `Secrets found: ${[this.d.found.door ? '🚪 the tree door' : '', this.d.found.cave ? '💎 the waterfall cave' : ''].filter(Boolean).join(' · ')}`) : null);
    };
    render();
    m = g.ui.modal('Islands', body, { wide: true, icon: '🗺️' });
  }
  renameRow(render) {
    if (!this.d.stars.length) return null;
    const inp = el('input', { class: 'pm-input', placeholder: 'rename the newest one…', 'aria-label': 'New name for the newest constellation', maxlength: 32 });
    return el('div', { class: 'pm-row' }, inp, el('button', { class: 'pm-chip mint', onclick: () => { if (inp.value.trim()) { this.renameLast(inp.value); render(); } } }, '✏️ name it'));
  }
}
