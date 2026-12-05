// Spawned items: little physics (gravity, bounce, friction, arena edge), pop-in, drag & throw,
// carrying, fading out. The ItemSystem owns the list in world.items and talks to the game hooks.
import { W } from './render.js';
import { buildItemModel } from './spawn-art.js';
import { SIZE_UNITS } from './catalogue.js';
import { clamp, rand, uid, dist, TAU, chance } from './util.js';
import { WALK, walkRegion, clampWalk, inHouse } from './world.js';

const ARENA = 0.84;
const GRAV = 3.2;           // world units / s²
export const MAX_ITEMS = 40;

export class Item {
  constructor(spec, sys, x, y) {
    this.kind = 'item'; this.id = uid();
    this.sys = sys; this.spec = spec;
    this.name = spec.name; this.key = spec.key; this.emoji = spec.emoji;
    this.tags = { ...spec.tags }; this.color = spec.hex;
    this.x = x; this.y = y; this.z = rand(0.35, 0.6);
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.spin = rand(TAU); this.vspin = 0;
    this.pop = 0; this.squash = 0; this.shrinkK = 1; this.fade = 1;
    this.dead = false; this.held = false; this.fading = false; this.carriedBy = null; this.treasured = false;
    this.born = sys.game.time || 0; this.restT = 0;
    this.unit = SIZE_UNITS[this.tags.size] || 0.45;
    this.floaty = /balloon|bubble|cloud|fairy|butterfly|firefly|kite|ghost/.test(spec.shape + ' ' + spec.key) && !this.tags.edible;
    this.bounce = this.tags.bouncy ? 0.72 : this.tags.soft ? 0.22 : 0.38;
    this.model = buildItemModel(spec);
    this.h = (this.model.userData.height || 1) * this.unit / W;      // world-unit height
    this.r = Math.max(0.03, this.unit * 0.45 / W);                  // world-unit radius
    sys.scene.add(this.model);
    this.sync(0);
  }
  get height() { return this.h; }
  bump(vx = 0, vy = 0, vz = 0) { if (this.held) return; this.vx += vx; this.vy += vy; this.vz += vz; this.vspin += rand(-6, 6); this.restT = 0; }
  shrink(k) { this.shrinkK = Math.max(0, this.shrinkK - k); }
  remove() { if (this.dead) return; this.dead = true; this.fading = true; this.held = false; this.carriedBy = null; this.wornBy = null; }
  get rolls() { return !!(this.tags?.bouncy || /ball|marble|yarn|orange|apple|pumpkin|wheel|egg/.test(this.name || '')); }
  carry(c, secs = 2.5) { if (this.dead || this.held) return false; this.carriedBy = c; this.carryT = secs; return true; }

  update(dt) {
    if (this.fading) { this.fade -= dt * 2.4; if (this.fade <= 0) this.sys.dispose(this); return; }
    this.pop = Math.min(1, this.pop + dt * 2.6);
    this.squash *= Math.exp(-dt * 9);
    if (this.held) return;
    if (this.wornBy) {
      const c = this.wornBy;
      if (c.anim?.sleeping && !this.wornSleep || !this.sys.game.world.characters.includes(c)) { this.wornBy = null; this.vz = 0.3; }
      else { this.x = c.x + (this.wornDX || 0) * (c.facing || 1); this.y = c.y + 0.004; this.z = (c.anim?.z || c.z || 0) + c.headHeight * (this.wornAt ?? 0.92); this.vx = this.vy = this.vz = 0; if (this.wornSpin) this.spin += dt * this.wornSpin; return; }
    }
    if (this.carriedBy) {
      const c = this.carriedBy;
      this.carryT -= dt;
      if (this.carryT <= 0 || c.anim?.sleeping || !this.sys.game.world.characters.includes(c)) { this.carriedBy = null; this.vz = 0.4; this.vx = (c.facing || 1) * 0.15; }
      else if (this.holdZ != null) { this.x = c.x + (c.facing || 1) * (this.holdDX ?? 0.05); this.y = c.y + (this.holdDY ?? 0.02); this.z = (c.anim?.z || c.z || 0) + c.headHeight * this.holdZ; if (this.holdSpin != null) this.spin = this.holdSpin; return; }   // held a particular way (phone at her ear, trophy overhead…)
      else { this.x = c.x + (c.facing || 1) * 0.05; this.y = c.y + 0.02; this.z = (c.anim?.z || 0) + c.headHeight * 0.38; this.spin += dt * 2; return; }
    }
    // gravity (balloons drift up a little and bob)
    if (this.floaty) { const tz = 0.18 + Math.sin(this.sys.game.time * 1.6 + this.born) * 0.04; this.vz += (tz - this.z) * dt * 6 - this.vz * dt * 2; }
    else if (this.glideT > 0 && this.z > 0.005) {
      // a thrown paper plane / frisbee: floats, drifts and noses into the wind
      this.glideT -= dt; this.vz -= GRAV * dt * 0.16; this.vz = Math.max(this.vz, -0.12);
      const sp = Math.hypot(this.vx, this.vy); if (sp > 0.05) this.spin = Math.atan2(this.vx, this.vy) - Math.PI / 2;
      this.vx += Math.sin(this.sys.game.time * 3 + this.born) * dt * 0.08;
    } else { this.glideT = 0; this.vz -= GRAV * dt; }
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    this.spin += this.vspin * dt; this.vspin *= Math.exp(-dt * 2.5);
    if (this.z <= 0) {
      this.z = 0;
      if (this.vz < -0.35) { this.vz = -this.vz * this.bounce; this.squash = clamp(-this.vz * 0.6, 0, 0.5); if (this.sys.game.scene === 'game' && this.vz > 0.25) this.sys.game.audio.sfx(this.tags.bouncy ? 'boing' : 'tap', { pitch: rand(0.9, 1.3), vol: 0.5 }); }
      else this.vz = 0;
      const f = Math.exp(-dt * (this.tags.bouncy ? 1.5 : 5));
      this.vx *= f; this.vy *= f;
    }
    // arena edge: a soft bounce back in
    // edges: the main island, the bridge and the home island (once it's built) all hold things
    if (walkRegion(this.x, this.y) === 'out') {
      const q = clampWalk(this.x, this.y), nx0 = this.x - q.x, ny0 = this.y - q.y, nd = Math.hypot(nx0, ny0) || 1, nx = nx0 / nd, ny = ny0 / nd;
      this.x = q.x - nx * 0.004; this.y = q.y - ny * 0.004;
      const vn = this.vx * nx + this.vy * ny; if (vn > 0) { this.vx -= 1.6 * vn * nx; this.vy -= 1.6 * vn * ny; }
    }
    // characters gently nudge small things they walk into
    if (this.z < 0.05 && this.unit <= 0.75) for (const c of this.sys.game.world.characters) {
      if (c === this.carriedBy || c.using?.it === this || c.using?.goal === this || c.brain?.target === this) continue;   // never shove away the thing you're walking over to
      const dx = this.x - c.x, dy = this.y - c.y, dd = Math.hypot(dx, dy), min = 0.06 + this.r;
      if (dd < min && dd > 1e-4) {
        const p = (min - dd) / dd; this.x += dx * p * 0.6; this.y += dy * p * 0.6;
        // only balls and bouncy things roll off; everything else is just stepped round
        if (this.rolls) { this.vx += dx / dd * 0.12; this.vy += dy / dd * 0.12; }
      }
    }
    if (Math.hypot(this.vx, this.vy) < 0.01 && this.z === 0) this.restT += dt; else this.restT = 0;
  }

  sync() {
    const m = this.model; if (!m) return;
    m.position.set(this.x * W, this.z * W, this.y * W);
    m.rotation.y = this.spin * (m.userData.sprite ? 0 : 1);
    const rm = this.sys.game.settings?.reducedMotion;
    if (rm) this.squash = 0;
    const k = this.unit * (rm ? Math.min(1, Math.max(0, this.pop)) : easeBack(this.pop)) * Math.max(0.02, this.shrinkK) * (this.magicK ?? 1) * Math.max(0, this.fade) * (this.held ? 1.08 : 1);
    m.scale.set(k * (1 + this.squash * 0.5), k * (1 - this.squash), k * (1 + this.squash * 0.5));
    if (m.userData.sprite) { m.userData.sprite.material.opacity = Math.max(0, this.fade); }
    m.visible = k > 0.001 && !this.hidden;               // hidden while a friend holds it as a posed prop
    if (m.userData.swingSeat) m.userData.swingSeat.rotation.x = this.swingA || 0;   // the swing seat swings
    if (this.tilt !== undefined) m.rotation.x = this.tilt;                           // rocking chairs and horses rock
  }
  /** Rough screen-space hit test. */
  containsScreen(px, py, r) {
    if (this.dead) return false;
    const p = r.project(this.x, this.y, this.z + this.h * 0.5);
    const rad = Math.max(22, p.s * Math.max(this.h * 0.7, this.r * 1.3));
    return Math.hypot(px - p.x, py - p.y) < rad;
  }
}
function easeBack(t) { const c = 2.2; t = clamp(t); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

export class ItemSystem {
  constructor(game) {
    this.game = game; this.world = game.world; this.scene = game.renderer.world3d;
    this.drag = null;
  }
  get items() { return this.world.items; }
  live() { return this.items.filter((i) => !i.dead); }

  /** Spawn n of spec around the arena centre (or at a point). Returns the new items. */
  spawn(spec, n = 1, at = null) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const p = at ? { x: at.x + rand(-0.06, 0.06) * (n > 1 ? 1 : 0), y: at.y + rand(-0.05, 0.05) * (n > 1 ? 1 : 0) } : this.freeSpot(spec);
      const it = new Item(spec, this, p.x, p.y);
      it.pop = -i * 0.18;                       // stagger the pops
      it.vz = rand(-0.2, 0.2);
      this.items.push(it); out.push(it);
      this.game.after(Math.max(0, i * 0.07), () => {
        if (!this.game.settings?.reducedMotion) this.game.particles.burst('sparkle', it.x, it.y, it.z + 0.05, 7, { color: spec.hex });
        this.game.audio.sfx('pop', { pitch: rand(0.9, 1.25) });
      });
    }
    this.enforceCap();
    return out;
  }
  /** Where new things appear: the island you're looking at (the home island, or inside the cottage when you peek in). */
  spawnArea() {
    const h = this.game.home, H = WALK.home;
    if (h?.visiting && H && !h.lookMain) {
      if (h.inside && WALK.house) { const r = WALK.house; return () => ({ x: rand(r.x0 + 0.08, r.x1 - 0.08), y: rand(r.y0 + 0.08, r.y1 - 0.1) }); }
      return () => { for (let i = 0; i < 20; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * H.r * 0.7; const p = { x: H.x + Math.cos(a) * r, y: H.y + Math.sin(a) * r * 0.85 }; if (!inHouse(p.x, p.y) && !(WALK.house && p.x > WALK.house.x0 - 0.06 && p.x < WALK.house.x1 + 0.06 && p.y > WALK.house.y0 - 0.06 && p.y < WALK.house.y1 + 0.06)) return p; } return { x: H.x, y: H.y + H.r * 0.55 }; };
    }
    return () => { const a = rand(TAU), r = Math.sqrt(Math.random()) * 0.5; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 }; };
  }
  freeSpot(spec) {
    const chars = this.world.characters, area = this.spawnArea();
    let best = null, bestS = -1;
    for (let k = 0; k < 12; k++) {
      const p = area();
      let s = 1;
      for (const c of chars) s = Math.min(s, dist(p.x, p.y, c.x, c.y));
      for (const it of this.live()) s = Math.min(s, dist(p.x, p.y, it.x, it.y) * 1.5);
      if (s > bestS) { bestS = s; best = p; }
    }
    return best || { x: 0, y: 0 };
  }
  enforceCap() {
    const live = this.live();
    let extra = live.length - (this.cap || MAX_ITEMS);
    for (const it of live) { if (extra <= 0) break; if (it.treasured || it.held || it.carriedBy) continue; it.remove(); extra--; this.game.onItemVanished?.(null, it, 'cap'); }
  }
  dispose(it) {
    this.scene.remove(it.model);
    it.model?.traverse?.((o) => { if (o.isSprite) { /* shared material */ } });
    it.model = null;
    const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1);
  }
  /** Remove items matching fn; returns count. */
  removeWhere(fn) { let n = 0; for (const it of this.live()) if (fn(it)) { it.remove(); this.game.particles.burst('sparkle', it.x, it.y, it.z + 0.04, 5, { color: it.color }); n++; } return n; }

  itemAt(px, py) {
    let best = null, bd = 1e9;
    for (const it of this.live()) {
      if (!it.containsScreen(px, py, this.game.renderer)) continue;
      const p = this.game.renderer.project(it.x, it.y, it.z + it.h * 0.5);
      const d = Math.hypot(px - p.x, py - p.y) - it.y * 5;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // ---------- drag & throw ----------
  startDrag(it, px, py) {
    it.carriedBy = null; if (it.wornBy) { this.game.uses?.release(it); } it.wornBy = null; it.held = true; it.vx = it.vy = it.vz = 0;
    this.drag = { it, hist: [{ x: it.x, y: it.y, t: performance.now() }], moved: 0, sx: px, sy: py };
    this.game.audio.sfx('squeak', { pitch: 1.3, vol: 0.5 });
  }
  moveDrag(px, py) {
    const d = this.drag; if (!d) return;
    const p = this.game.renderer.unproject(px, py);
    if (Math.abs(p.x) > 50) return;
    const it = d.it;
    if (walkRegion(p.x, p.y) === 'out') { const q = clampWalk(p.x, p.y); p.x = q.x; p.y = q.y; }
    it.x = p.x; it.y = p.y; it.z = 0.1 + Math.sin(performance.now() / 160) * 0.01;
    d.moved += Math.hypot(px - d.sx, py - d.sy); d.sx = px; d.sy = py;
    d.hist.push({ x: it.x, y: it.y, t: performance.now() }); if (d.hist.length > 6) d.hist.shift();
  }
  endDrag() {
    const d = this.drag; if (!d) return null;
    this.drag = null;
    const it = d.it; it.held = false;
    const a = d.hist[0], b = d.hist[d.hist.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000);
    const vx = clamp((b.x - a.x) / dt, -2.4, 2.4), vy = clamp((b.y - a.y) / dt, -2.4, 2.4);
    it.vx = vx; it.vy = vy; it.vz = 0.3 + Math.hypot(vx, vy) * 0.25; it.vspin = (vx - vy) * 6;
    return { it, moved: d.moved, speed: Math.hypot(vx, vy) };
  }
  clear(keepTreasured = true) { return this.removeWhere((it) => !(keepTreasured && it.treasured)); }
  maybeCarry(c, it) { if (it && !it.dead && (it.tags.size === 'tiny' || it.tags.size === 'small') && !it.carriedBy && chance(0.5)) return it.carry(c, rand(1.6, 3)); return false; }
}
