// World: arena entities (characters, items, egg), physics-ish motion, depth-sorted drawing.
import { clamp, lerp, damp, rand, chance, TAU, dist, uid, pick, angleLerp } from './util.js';
import { CharacterModel, EggModel, FAMILIAR_SPECIES, BODY_COLORS, defaultLook, isHumanoid } from './character-art.js';

import { MAIN_S } from './util.js';
export { MAIN_S };
export const ARENA_LIMIT = 0.84 * MAIN_S;
// Walkable ground: the main island, plus (once the bridge is built) a bridge and the home island.
export const WALK = { home: null, house: null, pace: 1, isles: [] };   // isles: [{ id, x, y, r, a, b, w, parent }] — more islands, each joined by a bridge (a on the parent, b on the island)   // house: { x0, x1, y0, y1, door: { x, w } } (door on the front edge y1); pace: calm mode slows walking
export const inHouse = (x, y) => { const h = WALK.house; return !!h && x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1; };
const doorPts = () => { const h = WALK.house; return { out: { x: h.door.x, y: h.y1 + 0.07 }, in: { x: h.door.x, y: h.y1 - 0.08 } }; };   // home: { x, y, r, a: {x,y} bridge start, b: {x,y} bridge end, w: half width }
const segDist = (px, py, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy || 1; const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (py - a.y) * vy) / L)); const qx = a.x + vx * t, qy = a.y + vy * t; return { d: Math.hypot(px - qx, py - qy), qx, qy }; };
export function walkRegion(x, y) {
  const h = WALK.home;
  if (Math.hypot(x, y) <= ARENA_LIMIT + 0.001) return 'main';
  if (h) {
    if (Math.hypot(x - h.x, y - h.y) <= h.r + 0.001) return 'home';
    if (segDist(x, y, h.a, h.b).d <= h.w + 0.001) return 'bridge';
  }
  for (const I of WALK.isles) {
    if (Math.hypot(x - I.x, y - I.y) <= I.r + 0.001) return I.id;
    if (segDist(x, y, I.a, I.b).d <= I.w + 0.001) return 'b:' + I.id;
  }
  return 'out';
}
/** Waypoints that lead from a region back to the main island (over each bridge in turn). */
function exitPts(r) {
  const h = WALK.home;
  if (r === 'main' || r === 'out') return [];
  if (r === 'home') return h ? [h.b, h.a] : [];
  if (r === 'bridge') return h ? [h.a] : [];
  const onBridge = r.startsWith('b:'), I = WALK.isles.find((i) => i.id === (onBridge ? r.slice(2) : r));
  if (!I) return [];
  const own = onBridge ? [I.a] : [I.b, I.a];
  return I.parent && I.parent !== 'main' ? [...own, ...exitPts(I.parent)] : own;
}
/** The way from one region to another: out to where their paths meet, then in. */
export function routeBetween(from, to) {
  const A = exitPts(from), B = exitPts(to);
  while (A.length && B.length && A[A.length - 1] === B[B.length - 1]) { A.pop(); B.pop(); }
  return [...A, ...B.reverse()];
}
export function clampWalk(x, y) {
  if (walkRegion(x, y) !== 'out') return { x, y };
  const r = Math.hypot(x, y) || 1;
  let best = { x: (x / r) * ARENA_LIMIT, y: (y / r) * ARENA_LIMIT }, bd = Math.abs(r - ARENA_LIMIT);
  for (const h of [WALK.home, ...WALK.isles]) {
    if (!h) continue;
    const dh = Math.hypot(x - h.x, y - h.y) || 1;
    if (dh - h.r < bd) { bd = dh - h.r; best = { x: h.x + ((x - h.x) / dh) * h.r, y: h.y + ((y - h.y) / dh) * h.r }; }
    const sd = segDist(x, y, h.a, h.b);
    if (sd.d - h.w < bd) { bd = sd.d - h.w; const k = h.w / (sd.d || 1); best = { x: sd.qx + (x - sd.qx) * k, y: sd.qy + (y - sd.qy) * k }; }
  }
  return best;
}

export function makeCharacterData(opts = {}) {
  const species = opts.species || 'witch';
  const look = isHumanoid(species)
    ? { ...defaultLook(species), ...(opts.look || {}) }
    : { species, color: opts.color || pick(BODY_COLORS), accessory: null, voice: 0.85 + Math.random() * 0.4, eyeColor: '#2b1d33', skin: '#ffffff', ...(opts.look || {}) };
  return { id: opts.id || uid(), name: opts.name || pick(species === 'wizard' ? WIZARD_NAMES : isHumanoid(species) ? WITCH_NAMES : NAMES), born: Date.now(), look, ...opts.extra };
}
export const WITCH_NAMES = ['Wren', 'Tansy', 'Juniper', 'Marigold', 'Hazel', 'Posy', 'Willa', 'Bramble', 'Clementine', 'Elowen', 'Fern', 'Isla', 'Luna', 'Nell', 'Pip', 'Sorrel'];

export const WIZARD_NAMES = ['Rowan', 'Basil', 'Alder', 'Finn', 'Ollie', 'Jasper', 'Bram', 'Linden', 'Teo', 'Milo', 'Cosmo', 'Ash', 'Orrin', 'Quill'];

export const NAMES = ['Mochi', 'Pip', 'Bramble', 'Tofu', 'Clover', 'Puddle', 'Biscuit', 'Fennel', 'Nib', 'Dumpling', 'Wisp', 'Pebble', 'Marzi', 'Sprig', 'Toffee', 'Juniper', 'Bun', 'Mallow', 'Sorrel', 'Kip', 'Nutmeg', 'Dewdrop', 'Fig', 'Pudding'];

export class Character {
  constructor(data, world) {
    this.data = data; this.world = world;
    this.id = data.id;
    this.x = data.pos?.x ?? rand(-0.3, 0.3); this.y = data.pos?.y ?? rand(-0.2, 0.3); this.z = 0;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.target = null; this.speed = 0.22;
    this.facing = 1; this.faceSmooth = 1;
    this.anim = { squash: 1, lean: 0, facing: 1, lookX: 0, lookY: 0, blink: 0, eyes: 'normal', mouth: 'smile', blush: 0.3, z: 0, walk: 0, walking: false, arm: 0, armWave: 0, earWiggle: 0, sleeping: false, sitting: false, breath: 0, munch: 0, scale: 1 };
    this.sqVel = 0; this.sqTarget = 1;
    this.blinkT = rand(1, 4);
    this.lookAtPt = null; this.lookTimer = 0;
    this.state = 'idle'; this.stateT = 0; this.stateDur = rand(1.5, 4);
    this.emotion = 'content'; this.emotionT = 0;
    this.speech = null;
    this.hovered = false;
    this.armTarget = 0;
    this.time = rand(0, 10);
    this.brain = null; // attached in phase 3
    this.scaleIn = 1;
    this.action = null;       // short scripted override: dance, yawn, wake...
    this.forcedSleep = false; // wake screen / naps
    this.zzzT = 0;
  }

  // ---- scripted actions ----
  yawn() { if (this.action || this.anim.sleeping) return; this.action = { type: 'yawn', t: 0, dur: 1.8 }; this.setEmotion('yawn', 1.8); this.stop(); this.world.audio?.sfx('yawn', { pitch: this.look.voice }); }
  dance(dur = 5) { this.forcedSleep = false; this.anim.sleeping = false; this.brain?.set('idle', 2); this.action = { type: 'dance', t: 0, dur, beat: 0 }; this.setEmotion('joy', dur); this.stop(); }
  cheer() { this.forcedSleep = false; this.anim.sleeping = false; this.brain?.set('idle', 2); this.action = { type: 'cheer', t: 0, dur: 1.4 }; this.setEmotion('joy', 1.6); this.jump(0.6); }
  /** A taught trick. q = 0..1 how well it's learned: low quality wobbles and fizzles. */
  trick(name, q = 1, dur = 1.8) { if (this.anim.sleeping) return; this.brain?.set('idle', dur + 1); this.stop(); this.action = { type: 'trick', name, q, t: 0, dur, beat: 0 }; this.setEmotion(q >= 1 ? 'joy' : 'thinking', dur); }
  emote(sym, color = '#fff1dc') { this.world.particles?.spawn('note', this.x + 0.03, this.y, this.headHeight + 0.02, { text: sym, vz: 0.12, vx: 0, vy: 0, life: 1.3, color, size: 0.05 }); }
  updateAction(dt) {
    const A = this.action; A.t += dt;
    if (A.type === 'dance') {
      A.beat -= dt;
      if (A.beat <= 0) { A.beat = 0.48; this.jump(0.34); this.facing *= -1; if (Math.random() < 0.6) this.emote(Math.random() < 0.5 ? '♪' : '♫', ['#ffe39b', '#ffb3c7', '#9fe3c8'][Math.floor(Math.random() * 3)]); }
      this.armTarget = 1; this.anim.leanExtra = Math.sin(A.t * 6.5) * 0.25;
    } else if (A.type === 'cheer') { this.armTarget = 1; }
    else if (A.type === 'trick') {
      const ok = A.q >= 1 || A.t < A.dur * (0.35 + A.q * 0.5);   // unlearned tricks fizzle partway
      A.beat -= dt;
      if (!ok) { this.anim.leanExtra = Math.sin(A.t * 14) * 0.18; if (!A.fizzled) { A.fizzled = 1; this.kick(0.8); this.emote('?', '#cfe4ff'); } }
      else if (A.name === 'spin' || A.name === 'twirl') { if (A.beat <= 0) { A.beat = 0.11; this.facing *= -1; } if (A.name === 'twirl' && Math.random() < dt * 8) this.world.particles?.spawn('sparkle', this.x, this.y, this.headHeight * 0.6, { color: '#ffe39b', life: 0.7, size: 0.025 }); this.anim.leanExtra = Math.sin(A.t * 20) * 0.1; }
      else if (A.name === 'bow') { this.anim.leanExtra = Math.min(0.5, A.t * 2) * (A.t < A.dur - 0.5 ? 1 : 0); if (!A.k) { A.k = 1; this.kick(0.85); } }
      else if (A.name === 'jump' || A.name === 'flip' || A.name === 'hop') { if (A.beat <= 0) { A.beat = A.name === 'hop' ? 0.4 : 0.9; this.jump(A.name === 'flip' ? 0.75 : 0.55); } if (A.name === 'flip' && this.z > 0.01) { if (A.beat > 0.7) this.facing *= -1; this.anim.leanExtra = Math.sin(A.t * 16) * 0.4; } }
      else if (A.name === 'wave') { this.armTarget = 1; this.anim.leanExtra = Math.sin(A.t * 8) * 0.08; }
      else if (A.name === 'sit') { this.anim.sitting = A.t < A.dur - 0.3; }
      else if (A.name === 'sparkle') { if (Math.random() < dt * 14) this.world.particles?.spawn('sparkle', this.x + (Math.random() - 0.5) * 0.12, this.y, this.headHeight * Math.random(), { color: ['#ffe39b', '#ffb3c7', '#9fe3c8'][Math.floor(Math.random() * 3)], life: 0.8, size: 0.025 }); this.armTarget = 1; }
      else if (A.name === 'wiggle') { this.anim.leanExtra = Math.sin(A.t * 18) * 0.3; }
    }
    if (A.t >= A.dur) { this.action = null; this.anim.leanExtra = 0; this.armTarget = 0; if (A.type === 'trick') this.anim.sitting = false; if (A.type !== 'yawn') this.setEmotion(A.type === 'trick' && A.q < 1 ? 'shy' : 'happy', 1.5); }
  }
  get name() { return this.data.name; }
  get look() { return this.data.look; }

  moveTo(x, y, speed = 0.22) {
    ({ x, y } = clampWalk(x, y));
    this.speed = speed; this.route = null;
    const h = WALK.home, pts = [];
    let cx = this.x, cy = this.y;
    // leave the house by the door
    if (WALK.house && inHouse(cx, cy) && !inHouse(x, y)) { const d = doorPts(); pts.push(d.in, d.out); cx = d.out.x; cy = d.out.y; }
    const from = walkRegion(cx, cy), to = walkRegion(x, y);
    // cross the bridges instead of cutting through the air
    if (from !== to && from !== 'out') pts.push(...routeBetween(from, to));
    // come in by the door
    if (WALK.house && inHouse(x, y) && !inHouse(this.x, this.y)) { const d = doorPts(); pts.push(d.out, d.in); }
    if (pts.length) { this.route = [...pts.map((p) => ({ x: p.x, y: p.y })), { x, y }]; this.target = this.route.shift(); return; }
    this.target = { x, y };
  }
  stop() { this.target = null; this.route = null; }
  lookAt(x, y, dur = 1.5) { this.lookAtPt = { x, y }; this.lookTimer = dur; }
  jump(power = 0.55) { if (this.z <= (this.ground || 0) + 0.001) { this.vz = power; this.kick(1.22); this.world.audio?.sfx('boing', { pitch: this.look.voice }); } }
  kick(sq) { this.anim.squash = sq; this.sqVel = 0; }
  arrived(eps = 0.03) { if (this.route?.length) return false; return !this.target || dist(this.x, this.y, this.target.x, this.target.y) < eps; }

  update(dt) {
    this.time += dt;
    const a = this.anim;
    // --- movement with eased steering ---
    let moving = false;
    if (this.target) {
      const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy);
      // a waypoint someone keeps hovering near (two friends aiming at the same bridge end nudge each other) counts as reached after a moment
      if (this.route?.length && d < 0.1) this.wpT = (this.wpT || 0) + dt; else this.wpT = 0;
      if (d < 0.02 || this.wpT > 1.2) { this.wpT = 0; this.target = this.route?.length ? this.route.shift() : null; }
      else {
        const sp = this.speed * (WALK.pace || 1) * clamp(d / 0.08, 0.35, 1);
        this.vx = damp(this.vx, (dx / d) * sp, 6, dt); this.vy = damp(this.vy, (dy / d) * sp, 6, dt);
        moving = true;
      }
    }
    if (!moving) { this.vx = damp(this.vx, 0, 8, dt); this.vy = damp(this.vy, 0, 8, dt); }
    const px = this.x, py = this.y;
    this.x += this.vx * dt; this.y += this.vy * dt;
    // house walls: you can only go in or out through the door
    if (WALK.house) { const H = WALK.house, a = inHouse(px, py), b = inHouse(this.x, this.y); if (a !== b && !(Math.abs(this.x - H.door.x) < H.door.w && Math.abs(this.y - H.y1) < 0.06)) { this.x = px; this.y = py; this.vx *= 0.2; this.vy *= 0.2; } }
    if (walkRegion(this.x, this.y) === 'out') { const q = clampWalk(this.x, this.y); this.x = q.x; this.y = q.y; }
    const spd = Math.hypot(this.vx, this.vy);
    if (Math.abs(this.vx) > 0.02) this.facing = Math.sign(this.vx);
    a.walking = spd > 0.03;
    if (a.walking) {
      const prev = a.walk;
      a.walk += dt * (10 + spd * 30);
      // tiny hop per step
      if (this.z <= (this.ground || 0) + 0.001 && this.vz === 0) a.hopZ = Math.abs(Math.sin(a.walk)) * 0.018 * clamp(spd / 0.2, 0.4, 1.4);
      if (Math.floor(prev / Math.PI) !== Math.floor(a.walk / Math.PI)) { this.world.onStep?.(this); }
    } else a.hopZ = damp(a.hopZ || 0, 0, 10, dt);
    // --- jumping (vertical) ---
    const gz = this.ground || 0;   // > 0 while perched on a chair, bed, trampoline…
    if (this.z > gz || this.vz !== 0 || this.z < gz) {
      this.vz -= 2.6 * dt; this.z += this.vz * dt;
      if (this.z < gz && this.vz <= 0 && gz > 0 && this.z > gz - 0.2) { this.z = gz; this.vz = 0; }
      if (this.z <= 0) { this.z = 0; if (this.vz < -0.3) { this.kick(0.78); this.world.particles?.burst('dust', this.x, this.y, 0.01, 5, { speed: 0.12, lift: 0.2, life: 0.5 }); } this.vz = 0; }
    }
    a.z = this.z + (a.hopZ || 0);
    // --- squash & stretch spring ---
    const breath = Math.sin(this.time * (a.sleeping ? 1.6 : 2.4)) * (a.sleeping ? 0.045 : 0.025);
    a.breath = this.time * 2;
    let tgt = 1 + breath;
    if (a.walking) tgt += Math.cos(a.walk * 2) * 0.03;
    if (a.sleeping) tgt -= 0.12;
    if (this.vz > 0.1) tgt += 0.12; else if (this.vz < -0.1) tgt += 0.06;
    const k = 180, damping = 12;
    this.sqVel += ((tgt - a.squash) * k - this.sqVel * damping) * dt;
    a.squash += this.sqVel * dt;
    a.squash = clamp(a.squash, 0.6, 1.4);
    a.lean = damp(a.lean, clamp(this.vx * 1.5, -0.35, 0.35) + (a.leanExtra || 0), 8, dt);
    // --- facing ---
    this.faceSmooth = damp(this.faceSmooth, this.facing, 10, dt);
    a.facing = this.faceSmooth;
    // --- looking ---
    let lx = 0, ly = 0;
    if (this.lookAtPt) {
      const dx = this.lookAtPt.x - this.x, dy = this.lookAtPt.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      lx = clamp(dx / d * 1.2, -1, 1); ly = clamp(dy / d, -1, 1);
      if (Math.abs(dx) > 0.03 && !a.walking) this.facing = Math.sign(dx);
      this.lookTimer -= dt; if (this.lookTimer <= 0) this.lookAtPt = null;
    } else if (a.walking) { lx = clamp(this.vx * 4, -1, 1); ly = clamp(this.vy * 4, -1, 1); }
    a.lookX = damp(a.lookX, lx, 6, dt); a.lookY = damp(a.lookY, ly, 6, dt);
    // --- blinking ---
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blinking = 0.16; this.blinkT = chance(0.2) ? 0.25 : rand(2, 5); }
    if (this.blinking > 0) { this.blinking -= dt; a.blink = Math.sin(clamp(1 - this.blinking / 0.16) * Math.PI); } else a.blink = 0;
    // --- arms / ears ---
    a.arm = damp(a.arm, this.armTarget, 8, dt);
    a.armWave += dt * 10;
    a.earWiggle += dt * (a.walking ? 7 : 1.8);
    if (a.munch !== undefined && this.state === 'eat') a.munch += dt;
    // --- emotion timeout ---
    if (this.emotionT > 0) { this.emotionT -= dt; if (this.emotionT <= 0) this.setEmotion('content'); }
    this.scaleIn = damp(this.scaleIn, 1, 6, dt);
    a.scale = this.scaleIn;
    // --- behaviour ---
    if (this.forcedSleep) {
      a.sleeping = true; this.stop();
      this.zzzT -= dt; if (this.zzzT <= 0) { this.zzzT = 1.1; this.world.particles?.spawn('zzz', this.x + 0.04, this.y, this.headHeight * 0.8, { vz: 0.1, vx: 0.03, vy: 0, life: 2.2, size: 0.035 }); }
      return;
    }
    if (this.action) { this.updateAction(dt); return; }
    if (this.brain) this.brain.update(dt); else this.simpleWander(dt);
  }

  simpleWander(dt) {
    this.stateT += dt;
    if (this.stateT > this.stateDur) {
      this.stateT = 0;
      if (this.state === 'idle') {
        const a = rand(TAU), r = Math.sqrt(Math.random()) * ARENA_LIMIT * 0.9;
        this.moveTo(Math.cos(a) * r, Math.sin(a) * r, rand(0.14, 0.24));
        this.state = 'wander'; this.stateDur = rand(3, 6);
      } else { this.state = 'idle'; this.stateDur = rand(2, 5); if (chance(0.3)) this.jump(0.45); }
    }
    if (this.state === 'wander' && this.arrived()) { this.state = 'idle'; this.stateT = 0; }
  }

  /** Set visible emotion: maps to eyes/mouth/blush. */
  setEmotion(e, dur = 0) {
    this.emotion = e; this.emotionT = dur;
    const a = this.anim;
    const map = EMOTION_FACE[e] || EMOTION_FACE.content;
    a.eyes = map.eyes; a.mouth = map.mouth; a.blush = map.blush; this.armTarget = map.arm || 0;
  }

  /** Where speech bubbles sit: just above the top of the model (hat tip, crown or hood). */
  get bubbleHeight() { return this.headHeight + 0.03; }
  get headHeight() { return this.anim.z + (this.model ? this.model.height : 0.2) * (this.anim.scale || 1); }
  containsScreen(px, py, renderer) {
    const H = this.model ? this.model.height : 0.2;
    const p = renderer.project(this.x, this.y, this.anim.z + H * 0.45);
    const r = p.s * H * 0.42;
    return Math.abs(px - p.x) < r * 0.85 && Math.abs(py - p.y) < r * 1.15;
  }
}

export const EMOTION_FACE = {
  content: { eyes: 'normal', mouth: 'smile', blush: 0.3 },
  happy: { eyes: 'happy', mouth: 'open', blush: 0.7, arm: 0.6 },
  joy: { eyes: 'happy', mouth: 'laugh', blush: 0.9, arm: 1 },
  love: { eyes: 'heart', mouth: 'w', blush: 1 },
  shy: { eyes: 'happy', mouth: 'w', blush: 1 },
  curious: { eyes: 'wide', mouth: 'o', blush: 0.3 },
  surprised: { eyes: 'wide', mouth: 'o', blush: 0.4, arm: 0.8 },
  scared: { eyes: 'wide', mouth: 'wobble', blush: 0.1, arm: 0.9 },
  sad: { eyes: 'sad', mouth: 'frown', blush: 0.2 },
  grumpy: { eyes: 'grumpy', mouth: 'flat', blush: 0.2 },
  sleepy: { eyes: 'sleepy', mouth: 'flat', blush: 0.3 },
  yawn: { eyes: 'closed', mouth: 'yawn', blush: 0.3 },
  eat: { eyes: 'happy', mouth: 'munch', blush: 0.6 },
  sing: { eyes: 'closed', mouth: 'open', blush: 0.6, arm: 0.5 },
  proud: { eyes: 'happy', mouth: 'smile', blush: 0.6, arm: 1 },
  thinking: { eyes: 'normal', mouth: 'flat', blush: 0.2 },
  playful: { eyes: 'happy', mouth: 'w', blush: 0.6, arm: 0.7 },
};

export class World {
  constructor({ renderer, particles, audio }) {
    this.r = renderer; this.particles = particles; this.audio = audio;
    this.characters = []; this.items = [];
    this.egg = null;
    this.time = 0;
    this.wind = 0.2;
    this.drawList = [];
  }
  addCharacter(data) {
    const c = new Character(data, this);
    c.model = new CharacterModel(data.look, this.r.world3d);
    this.characters.push(c); this.game?.attachBrain?.(c); return c;
  }
  removeCharacter(id) { for (const c of this.characters) if (c.id === id) c.model?.dispose(this.r.world3d); this.characters = this.characters.filter((c) => c.id !== id); }
  clearCharacters() { for (const c of this.characters) c.model?.dispose(this.r.world3d); this.characters = []; }
  onStep(c) { if (chance(0.5)) this.audio?.sfx('step'); }

  update(dt) {
    this.time += dt;
    for (const c of this.characters) { try { c.update(dt); } catch (e) { console.warn('char update', e); } }
    for (const it of this.items) { try { it.update?.(dt); } catch (e) { console.warn(e); } }
    if (this.egg) this.egg.t += dt;
    this.separate();
  }

  separate() {
    const cs = this.characters;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j];
      const dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy);
      if (d < 0.17 && d > 0.0001) { const push = (0.17 - d) * 0.5; a.x -= (dx / d) * push; a.y -= (dy / d) * push / 1.4; b.x += (dx / d) * push; b.y += (dy / d) * push / 1.4; }
    }
  }

  /** Push simulation state into the 3D scene. */
  sync(dt) {
    const r = this.r, cam = r.camera;
    for (const c of this.characters) { try { c.model?.update(c, dt, cam); } catch (e) { console.warn('model', e); } }
    for (const it of this.items) { try { it.sync?.(dt, cam); } catch (e) { console.warn(e); } }
    if (this.egg) { if (!this.eggModel) this.eggModel = new EggModel(r.world3d); this.eggModel.update(this.egg, this.egg.t, cam); }
    else if (this.eggModel) { this.eggModel.dispose(r.world3d); this.eggModel = null; }
    r.setPushers(this.characters);
    r.grassUniforms.uWind.value = this.wind;
  }

  characterAt(px, py) {
    let best = null;
    for (const c of this.characters) if (c.containsScreen(px, py, this.r) && (!best || c.y > best.y)) best = c;
    return best;
  }
}
