// Attack spells: the classic battle spells (Fireball, Lightning Bolt, Wind Slice, Water Wave, Ice Shards…)
// that friends throw at Gloomlings through the portal and at each other in friendly arena duels.
//
// Every spell plays in three beats, the way good game spell effects read at a glance:
//  1. wind-up: a rune circle at the feet, light gathering at the hand in the element's own way
//     (embers spiral in for fire, droplets rise for water, sparks crackle for lightning…), and a warning marker
//     on the ground for anything that falls from the sky, so you can always see it coming;
//  2. travel: one shape per element (a teardrop of fire with an ember tail, a thin double crescent of wind,
//     a rolling wall of water, glassy ice shards, a slow purple orb, a zigzag bolt from a little storm cloud);
//  3. impact: a white-hot core flash, a shockwave ring, a burst in the element's shape, a gentle screen bump
//     on the big ones, then it all clears quickly so the arena stays readable.
// It stays cosy: pastel-bright colours, round soft shapes, nothing sharp or scary, no screen flashes with
// reduced motion, and fewer particles with lighter effects. Pure decoration: what a spell does lives in battle.js / arena.js.
import * as THREE from 'three';
import { W } from '../render.js';
import { rand, pick, TAU } from '../util.js';
import { canvasTex, glowTex, starTex, ringTex, circleTex, leafTex, bubbleTex, shaftTex, addMat, spriteMat } from './spell-visuals.js';

/**
 * The attack spell list. school = the magic school it counts as (for Gloomling weaknesses and a witch's affinity).
 * form = how it travels: ball / arrow / shards / slice (thrown), wave / tornado (rolls along the ground),
 * sky / spikes / meteor (lands on a marked spot after a short warning), heal / shield (support).
 * k = damage factor, spd = travel speed, wind = wind-up seconds, delay = warning time for spells that land on a spot.
 */
export const ATTACKS = {
  fireball:     { name: 'Fireball', school: 'sparkle', form: 'ball', look: 'fire', icon: '🔥', cols: ['#ff9a5c', '#ffe39b'], k: 1, spd: 1, wind: 0.42, sfx: 'fire', hit: 'fireHit', desc: 'A warm ball of fire with an ember tail. Pops in a puff of sparks.' },
  solar_flare:  { name: 'Solar Flare', school: 'sparkle', form: 'ball', look: 'fire', big: true, icon: '☀️', cols: ['#ffb35c', '#fff1b8'], k: 2.2, spd: 0.7, wind: 0.95, size: 1.9, aoe: 0.16, sfx: 'fire', hit: 'boom', desc: 'A little sun, thrown with both hands. Warms everything nearby when it lands.' },
  wind_slice:   { name: 'Wind Slice', school: 'mischief', form: 'slice', look: 'wind', icon: '🌬️', cols: ['#e3fff4', '#ffc6dc'], k: 0.9, spd: 1.9, wind: 0.3, pierce: 1, sfx: 'slice', hit: 'slice', desc: 'A thin double crescent of wind. So fast it can whisk past one Gloomling into the next.' },
  cyclone:      { name: 'Cyclone', school: 'mischief', form: 'tornado', look: 'wind', big: true, icon: '🌀', cols: ['#e3fff4', '#ffb3c7'], k: 1.9, spd: 0.5, wind: 0.85, path: 0.08, size: 1.4, sfx: 'whoosh', hit: 'slice', desc: 'A giggling little whirlwind that wanders down the line, spinning up everything it touches.' },
  water_wave:   { name: 'Water Wave', school: 'nature', form: 'wave', look: 'water', icon: '🌊', cols: ['#7fd0ff', '#e6f8ff'], k: 0.95, spd: 0.8, wind: 0.45, path: 0.065, sfx: 'splash', hit: 'splash', desc: 'A rolling wave along the ground. Splashes everything in its path.' },
  rock_spikes:  { name: 'Rock Spikes', school: 'nature', form: 'spikes', look: 'rock', icon: '🪨', cols: ['#c9a98a', '#9fe3c8'], k: 1.1, wind: 0.4, delay: 0.6, sfx: 'rumble', hit: 'rumble', desc: 'The ground cracks, then mossy stone spikes pop up underneath.' },
  great_wave:   { name: 'Great Wave', school: 'nature', form: 'wave', look: 'water', big: true, icon: '🌊', cols: ['#6cc4ff', '#f0fbff'], k: 2, spd: 0.62, wind: 0.95, path: 0.11, size: 1.8, sfx: 'splash', hit: 'splash', desc: 'A tall curling wave with foam on top. Washes the whole line clean.' },
  lightning:    { name: 'Lightning Bolt', school: 'tinker', form: 'sky', look: 'zap', icon: '⚡', cols: ['#ffe66b', '#fffbe0'], k: 1.15, wind: 0.35, delay: 0.45, sfx: 'charge2', hit: 'zap', desc: 'A tiny storm cloud gathers, a yellow ring marks the spot, then: zap!' },
  thunderstorm: { name: 'Thunderstorm', school: 'tinker', form: 'sky', look: 'zap', big: true, icon: '⛈️', cols: ['#ffe66b', '#fffbe0'], k: 1.7, wind: 0.9, delay: 0.6, n: 3, aoe: 0.12, size: 1.3, sfx: 'charge2', hit: 'zap', desc: 'Three bolts, one after another. Very loud, very sparkly.' },
  ice_shards:   { name: 'Ice Shards', school: 'dream', form: 'shards', look: 'ice', icon: '❄️', cols: ['#bfe8ff', '#ffffff'], k: 1, spd: 1.35, wind: 0.38, n: 3, sfx: 'freeze', hit: 'freeze', desc: 'Three glassy shards in a little fan. Leaves frost where they land.' },
  arcane_orb:   { name: 'Arcane Orb', school: 'dream', form: 'ball', look: 'arcane', icon: '🔮', cols: ['#c9b0f0', '#f4ecff'], k: 1.05, spd: 0.72, wind: 0.42, sfx: 'orb', hit: 'orb', desc: 'A slow purple orb with runes turning around it. Hums as it goes.' },
  moon_orb:     { name: 'Moon Orb', school: 'dream', form: 'ball', look: 'arcane', big: true, icon: '🌕', cols: ['#b9a2f5', '#fff6e0'], k: 2.1, spd: 0.5, wind: 0.95, size: 2, aoe: 0.15, sfx: 'orb', hit: 'boom', desc: 'A whole little moon, glowing silver. Rings out like a bell when it lands.' },
  star_arrow:   { name: 'Star Arrow', school: 'star', form: 'arrow', look: 'star', icon: '🌠', cols: ['#a9c8ff', '#fff6c8'], k: 1.05, spd: 2.1, wind: 0.35, sfx: 'sparkle', hit: 'crit', desc: 'A streak of starlight, quick as a wish.' },
  meteor:       { name: 'Star Meteor', school: 'star', form: 'meteor', look: 'star', big: true, icon: '☄️', cols: ['#a9c8ff', '#ffe39b'], k: 2.4, wind: 0.95, delay: 1.0, aoe: 0.18, size: 1.6, sfx: 'meteor', hit: 'boom', desc: 'A big circle of runes on the ground, then a meteor drops right on it.' },
  heal:         { name: 'Healing Light', school: 'nature', form: 'heal', look: 'heal', support: true, icon: '💚', cols: ['#9fe3c8', '#f2fff0'], k: 0, wind: 0.5, sfx: 'heal', desc: 'A green ring rises through a friend and little plus signs float up. Feels like a hug.' },
  shield:       { name: 'Bubble Shield', school: 'dream', form: 'shield', look: 'shield', support: true, icon: '🫧', cols: ['#a9d8ff', '#f0f8ff'], k: 0, wind: 0.3, sfx: 'shieldUp', desc: 'A shimmering bubble dome. Blocks the next spell, then pops.' },
};
for (const [id, a] of Object.entries(ATTACKS)) a.id = id;
export const ATTACK_IDS = Object.keys(ATTACKS);
/** Which attack spells each school throws: [everyday spells…, big spell]. */
export const SCHOOL_ATTACKS = {
  sparkle: [['fireball'], 'solar_flare'],
  mischief: [['wind_slice'], 'cyclone'],
  nature: [['water_wave', 'rock_spikes'], 'great_wave'],
  tinker: [['lightning'], 'thunderstorm'],
  dream: [['ice_shards', 'arcane_orb'], 'moon_orb'],
  star: [['star_arrow'], 'meteor'],
};
export function pickAttack(school, big = false) {
  const S = SCHOOL_ATTACKS[school] || SCHOOL_ATTACKS.sparkle;
  return ATTACKS[big ? S[1] : pick(S[0])];
}

// ---------- textures ----------
const teardropTex = () => canvasTex('teardrop', 128, (ctx, s) => {
  const c = s / 2, g = ctx.createRadialGradient(c, c * 1.25, 0, c, c * 1.15, s * 0.42);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(c, s * 0.06); ctx.bezierCurveTo(c + s * 0.32, s * 0.5, c + s * 0.36, s * 0.92, c, s * 0.92); ctx.bezierCurveTo(c - s * 0.36, s * 0.92, c - s * 0.32, s * 0.5, c, s * 0.06); ctx.fill();
});
const plusTex = () => canvasTex('plus', 64, (ctx, s) => {
  ctx.shadowColor = '#fff'; ctx.shadowBlur = 6; ctx.fillStyle = '#fff'; const w = s * 0.2, l = s * 0.62, c = s / 2;
  ctx.beginPath(); ctx.roundRect(c - w / 2, c - l / 2, w, l, w / 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(c - l / 2, c - w / 2, l, w, w / 2); ctx.fill();
});
const flakeTex = () => canvasTex('flake', 256, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8;
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate((i / 6) * TAU); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.44); ctx.stroke();
    ctx.lineWidth = 5; for (const k of [0.2, 0.32]) { ctx.beginPath(); ctx.moveTo(0, -s * k); ctx.lineTo(s * 0.08, -s * (k + 0.07)); ctx.moveTo(0, -s * k); ctx.lineTo(-s * 0.08, -s * (k + 0.07)); ctx.stroke(); }
    ctx.restore();
  }
});
const crackTex = () => canvasTex('crack', 256, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * TAU + 0.3, r = s * 0.05, x = 0, y = 0; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y);
    while (r < s * 0.45) { r += s * 0.07; a += (Math.sin(i * 7.1 + r) * 0.5); x = Math.cos(a) * r; y = Math.sin(a) * r; ctx.lineTo(x, y); ctx.lineWidth *= 0.8; }
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.2); g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-c, -c, s, s);
});
// a wave face: see-through blue at the bottom, bright foam at the top (tinted by the material colour)
const waveTex = () => canvasTex('wave', 128, (ctx, s) => {
  const g = ctx.createLinearGradient(0, s, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.55, 'rgba(255,255,255,0.55)'); g.addColorStop(0.82, 'rgba(255,255,255,0.8)'); g.addColorStop(0.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  ctx.globalCompositeOperation = 'destination-in'; const h = ctx.createLinearGradient(0, 0, s, 0);
  h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(0.18, 'rgba(255,255,255,1)'); h.addColorStop(0.82, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h; ctx.fillRect(0, 0, s, s);
});
const swirlTex = () => canvasTex('swirl', 256, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate((k / 3) * TAU); ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30, r = s * (0.08 + t * 0.36), a = t * 2.6; ctx.globalAlpha = 1; if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); ctx.restore(); }
});

/** A crescent (the wind slice blade), lying in the XY plane with its bulge towards +Y. */
function crescentGeo(R, thick) {
  const sh = new THREE.Shape(), a0 = 0.35, a1 = Math.PI - 0.35;
  sh.absarc(0, 0, R, a0, a1, false);
  sh.absarc(0, -thick, R * 0.92, a1 - 0.04, a0 + 0.04, true);
  return new THREE.ShapeGeometry(sh, 16);
}

const V3 = (p) => new THREE.Vector3(p.x * W, (p.z || 0) * W, p.y * W);
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export class AttackFX {
  constructor(g) {
    this.g = g; this.live = []; this.puffs = []; this.flashA = 0; this.flashCol = '#fff6e0';
    this.root = new THREE.Group(); this.root.name = 'attack-fx'; this.root.renderOrder = 6;
    g.renderer.scene.add(this.root);
    this.flat = new THREE.PlaneGeometry(1, 1); this.flat.rotateX(-Math.PI / 2);
    this.geo = {
      shard: new THREE.OctahedronGeometry(1, 0), spike: new THREE.ConeGeometry(1, 1, 6), ring: new THREE.TorusGeometry(1, 0.08, 6, 32),
      seg: new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), dome: new THREE.SphereGeometry(1, 24, 16), hex: new THREE.IcosahedronGeometry(1, 1),
      crescent: crescentGeo(1, 0.22),
    };
    this.geo.shard.scale(0.35, 0.35, 1.2); this.geo.spike.translate(0, 0.5, 0); this.geo.seg.translate(0, 0.5, 0); this.geo.seg.rotateX(Math.PI / 2);
    const prev = g.onDrawOverlay;
    g.onDrawOverlay = (ctx) => { prev?.(ctx); if (this.flashA > 0.004) { ctx.save(); ctx.globalAlpha = this.flashA; ctx.fillStyle = this.flashCol; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); } };
  }
  get light() { return !!(this.g.settings.lowFx || this.g.fpsLow); }
  get reduced() { return !!this.g.settings.reducedMotion; }
  n(k) { return Math.max(1, Math.round(k * (this.light ? 0.4 : 1))); }
  add(o) { o.t = 0; o.done = false; o.objs ||= []; this.live.push(o); return o; }
  /** Bright white cores glow (additive); coloured layers are painted normally so they still read on the pale arena floor. */
  bl(col) { const c = new THREE.Color(col), hsl = {}; c.getHSL(hsl); return hsl.l > 0.93 ? THREE.AdditiveBlending : THREE.NormalBlending; }
  sprite(tex, col, op = 1, s = 1, normal = false) {
    const m = spriteMat(tex, new THREE.Color(col), op); m.blending = normal ? THREE.NormalBlending : this.bl(col);
    const sp = new THREE.Sprite(m); sp.scale.setScalar(s); this.root.add(sp); return sp;
  }
  decal(tex, col, op, s, at) { const mat = addMat(tex, new THREE.Color(col), op); mat.blending = this.bl(col); const m = new THREE.Mesh(this.flat, mat); m.scale.setScalar(s); m.position.set(at.x, 0.07, at.z); this.root.add(m); return m; }
  drop(m) { if (!m) return; this.root.remove(m); if (m.material) m.material.dispose?.(); }

  /** One short-lived soft sprite: embers, smoke, droplets, dust, plus signs… */
  puff(pos, o = {}) {
    if (this.puffs.length > (this.light ? 90 : 260)) return null;
    const sp = this.sprite(o.tex ? o.tex() : glowTex(), o.col || '#ffffff', o.op ?? 0.9, o.s ?? 0.3, o.normal);
    sp.position.copy(pos);
    const p = { sp, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life || 0.8, t: 0, s0: o.s ?? 0.3, s1: o.s1 ?? (o.s ?? 0.3) * 0.3, op: o.op ?? 0.9, grav: o.grav || 0, drag: o.drag ?? 0.97, spin: o.spin || 0 };
    this.puffs.push(p); return p;
  }
  juice(power = 1, col = '#fff6e0') {
    if (this.reduced) return;
    const r = this.g.renderer; r.shake = Math.max(r.shake || 0, 0.35 * power);
    if (power > 1.5) { this.flashA = Math.max(this.flashA, Math.min(0.18, 0.07 * power)); this.flashCol = col; }
  }
  sfx(name, o) { try { this.g.audio.sfx(name, o); } catch { /* fine */ } }

  // ---------- beat 1: wind-up ----------
  /** Rune circle + element-flavoured gathering at the caster's hand. Returns a handle with .release(ok). */
  windup(c, A, dur) {
    const g = this.g; let ch = null;
    try { const M = g.magic?.M; if (M) { M.atk ||= {}; M.atk[A.id] = (M.atk[A.id] || 0) + 1; } } catch { /* fine */ }
    try { ch = g.magic?.vis?.charge?.(c, A.cols, dur); } catch { ch = null; }
    c.armTarget = 1;
    let big = null;
    if (A.big) { big = new THREE.Mesh(this.flat, addMat(circleTex(), new THREE.Color(A.cols[1]), 0)); this.root.add(big); }
    this.sfx(A.big ? 'charge' : (A.sfx === 'charge2' ? 'charge2' : 'charge'), { dur: Math.max(0.3, dur), pitch: A.big ? 0.8 : 1.3 });
    const h = this.add({ kind: 'windup', c, A, dur, ch, big, emit: 0, objs: [big] });
    h.release = (ok) => { ch?.release?.(ok); h.out = 0.0001; g.after?.(0.25, () => { if (c.armTarget === 1) c.armTarget = 0; }); };
    return h;
  }
  hand(c) { return { x: c.x + (c.facing || 1) * 0.032, y: c.y + 0.012, z: (c.anim?.z || 0) + (c.headHeight || 0.2) * 0.62 }; }
  upWindup(o, dt) {
    const c = o.c, A = o.A, k = Math.min(1, o.t / Math.max(0.2, o.dur));
    if (!o.out && o.t > o.dur + 3) o.release(false);
    let fade = 1; if (o.out) { o.out += dt; fade = Math.max(0, 1 - o.out / 0.3); if (fade <= 0) { o.done = true; return; } }
    if (o.big) { o.big.position.set(c.x * W, 0.055, c.y * W); o.big.rotation.y -= dt * 1.2; o.big.scale.setScalar(3.6 * (0.4 + 0.6 * ease(k * 1.5))); o.big.material.opacity = 0.75 * fade * Math.min(1, k * 3); }
    if (o.out || (o.emit -= dt) > 0) return;
    o.emit = this.light ? 0.08 : 0.035;
    const H = V3(this.hand(c)), L = A.look;
    const from = H.clone().add(new THREE.Vector3(rand(-1, 1), rand(-0.6, 0.9), rand(-1, 1)).normalize().multiplyScalar(rand(0.7, 1.2) * (A.big ? 1.5 : 1)));
    const to = H.clone().sub(from).multiplyScalar(2.2);
    if (L === 'fire') this.puff(from, { col: pick(['#ff9a5c', '#ffcf6b', '#ff7f6b']), s: 0.22, s1: 0.06, vx: to.x, vy: to.y, vz: to.z, life: 0.45, drag: 1 });
    else if (L === 'water') { const a = rand(TAU), r = rand(0.5, 0.9); this.puff(new THREE.Vector3(c.x * W + Math.cos(a) * r, 0.1, c.y * W + Math.sin(a) * r), { tex: bubbleTex, col: '#bfe8ff', s: 0.2, s1: 0.12, vx: -Math.cos(a) * 0.4, vy: 2.2, vz: -Math.sin(a) * 0.4, life: 0.6, drag: 0.98 }); }
    else if (L === 'wind') { const a = o.t * 9 + rand(0.4); this.puff(new THREE.Vector3(H.x + Math.cos(a) * 0.8, H.y - 0.5 + rand(0.6), H.z + Math.sin(a) * 0.8), { tex: leafTex, col: pick(A.cols), s: 0.22, vx: -Math.sin(a) * 2.6, vy: 0.6, vz: Math.cos(a) * 2.6, life: 0.4, spin: 6 }); }
    else if (L === 'zap') { if (Math.random() < 0.6) this.puff(H.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.3, 0.4), rand(-0.4, 0.4))), { tex: starTex, col: '#fff3a0', s: rand(0.25, 0.45), s1: 0.05, life: 0.14, spin: 3 }); }
    else if (L === 'rock') { const a = rand(TAU), r = rand(0.4, 0.8); this.puff(new THREE.Vector3(c.x * W + Math.cos(a) * r, 0.1, c.y * W + Math.sin(a) * r), { col: '#d8c3a8', normal: true, op: 0.7, s: 0.12, s1: 0.1, vy: 1.6, life: 0.5, grav: -3 }); }
    else if (L === 'ice') this.puff(from, { tex: starTex, col: '#dff3ff', s: 0.25, s1: 0.06, vx: to.x, vy: to.y, vz: to.z, life: 0.45, drag: 1, spin: 4 });
    else if (L === 'arcane') this.puff(from, { tex: starTex, col: pick(A.cols), s: 0.2, s1: 0.08, vx: to.x, vy: to.y, vz: to.z, life: 0.45, drag: 1, spin: 2 });
    else if (L === 'star') this.puff(H.clone().add(new THREE.Vector3(rand(-0.9, 0.9), rand(0.3, 1.4), rand(-0.9, 0.9))), { tex: starTex, col: pick(['#fff6c8', '#a9c8ff', '#ffe39b']), s: 0.35, s1: 0.05, life: 0.5, spin: 2 });
    else if (L === 'heal') this.puff(from, { tex: plusTex, col: '#bff5d8', s: 0.22, s1: 0.1, vx: to.x, vy: to.y, vz: to.z, life: 0.45, drag: 1 });
    else this.puff(from, { col: A.cols[0], s: 0.2, vx: to.x, vy: to.y, vz: to.z, life: 0.45, drag: 1 });
  }

  // ---------- beat 2: travel ----------
  /** A spell in flight whose position get() supplies (world {x,y,z}); fades when get() returns null. */
  shot(A, get, { power = 1, lean = 0 } = {}) {
    const P = power * (A.size || 1), o = this.add({ kind: 'shot', A, get, P, hist: [], prev: null, dir: new THREE.Vector3(1, 0, 0), emit: 0, lean, objs: [] });
    const L = A.look, F = A.form, add = (m) => { o.objs.push(m); return m; };
    if (F === 'ball' || F === 'arrow') {
      o.halo = add(this.sprite(glowTex(), A.cols[0], 0.95, (F === 'arrow' ? 1.1 : 1.7) * P));
      o.core = add(this.sprite(F === 'arrow' ? starTex() : glowTex(), '#ffffff', 1, (F === 'arrow' ? 1.1 : 0.75) * P));
      if (L === 'fire') o.tongues = [0, 1, 2].map((i) => add(this.sprite(teardropTex(), ['#ffd05c', '#ff8a4c', '#ff6f7f'][i], 0.9, 0.8 * P)));
      if (L === 'arcane') { o.orbit = [0, 1, 2].map(() => add(this.sprite(starTex(), A.cols[1], 0.9, 0.3 * P))); o.rune = add(this.sprite(circleTex(), A.cols[0], 0.7, 1.4 * P)); }
      const N = this.light ? 6 : F === 'arrow' ? 14 : 10;
      o.trail = Array.from({ length: N }, (_, i) => add(this.sprite(glowTex(), '#' + new THREE.Color(L === 'fire' ? '#ffb347' : A.cols[0]).lerp(new THREE.Color(L === 'fire' ? '#ff7f8f' : A.cols[0]), i / N).getHexString(), 0.75, P * (F === 'arrow' ? 0.6 : 1.1) * (1 - i / N))));
    } else if (F === 'shards') {
      o.mesh = add(new THREE.Mesh(this.geo.shard, new THREE.MeshBasicMaterial({ color: '#c9ecff', transparent: true, opacity: 0.95 })));
      o.mesh.scale.setScalar(0.42 * P); this.root.add(o.mesh);
      o.halo = add(this.sprite(glowTex(), A.cols[0], 0.7, 0.8 * P));
      o.trail = Array.from({ length: this.light ? 4 : 8 }, (_, i) => add(this.sprite(starTex(), '#dff3ff', 0.6, 0.35 * P * (1 - i / 8))));
    } else if (F === 'slice') {
      o.blade = new THREE.Group(); this.root.add(o.blade); add(o.blade);
      o.blades = [0, 1].map((i) => { const m = new THREE.Mesh(this.geo.crescent, new THREE.MeshBasicMaterial({ color: i ? '#ffb3d0' : '#ffffff', transparent: true, opacity: 0.9, blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.position.z = -i * 0.5; m.scale.setScalar((1.7 - i * 0.4) * P); o.blade.add(m); return m; });
      o.blade.rotation.z = 0;
      o.ghosts = [];
    } else if (F === 'wave') {
      o.wall = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 1, 24, 1, true, -0.75, 1.5), new THREE.MeshBasicMaterial({ map: waveTex(), color: A.cols[0], transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
      o.crest = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 6, 24, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
      o.crest.rotation.x = Math.PI / 2; o.crest.rotation.z = Math.PI / 2 - 0.75;
      // the rolling body of water behind the crest (so it reads from the side as well as head-on)
      o.body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fd4ff', transparent: true, opacity: 0.75, depthWrite: false }));
      o.foam = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }));
      o.grp = new THREE.Group(); o.grp.add(o.body, o.foam, o.wall, o.crest); this.root.add(o.grp); add(o.grp);
      o.glow = add(this.decal(glowTex(), A.cols[0], 0.5, 3.2 * P, new THREE.Vector3()));
    } else if (F === 'tornado') {
      o.grp = new THREE.Group(); this.root.add(o.grp); add(o.grp);
      o.rings = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.22, 0.06, 6, 28, 5.4), new THREE.MeshBasicMaterial({ color: i % 2 ? A.cols[1] : '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.y = 0.15 + i * 0.45; o.grp.add(m); return m; });
      o.swirl = add(this.decal(swirlTex(), A.cols[0], 0.6, 2.6 * P, new THREE.Vector3()));
      o.grp.scale.setScalar(P);
    }
    this.sfx(A.sfx === 'charge2' ? 'zap' : A.sfx, { pitch: A.big ? 0.8 : 1 });
    return o;
  }
  upShot(o, dt, cam) {
    let q = null; try { q = o.get(); } catch { q = null; }
    if (!q && !o.out) o.out = 0.0001;
    const A = o.A, F = A.form, P = o.P;
    let fade = 1;
    if (o.out) { o.out += dt; fade = Math.max(0, 1 - o.out / 0.18); if (fade <= 0) { o.done = true; return; } }
    const p = q ? V3(q) : (o.prev?.clone() || new THREE.Vector3());
    if (F === 'wave' || F === 'tornado') p.y = 0;
    if (o.prev) { const d = p.clone().sub(o.prev); if (d.lengthSq() > 1e-6) o.dir.lerp(d.normalize(), 0.5).normalize(); }
    o.prev = p.clone();
    if (!o.out) { o.hist.unshift(p.clone()); if (o.hist.length > 40) o.hist.pop(); }
    const t = o.t, trail = (step) => (o.trail || []).forEach((s, i) => { const h = o.hist[Math.min(o.hist.length - 1, (i + 1) * step)] || p; s.position.copy(h); s.material.opacity = (0.7 - i * 0.05) * fade; });
    if (F === 'ball' || F === 'arrow') {
      o.halo.position.copy(p); o.core.position.copy(p);
      o.halo.scale.setScalar((F === 'arrow' ? 1.1 : 1.7) * P * (1 + Math.sin(t * 18) * 0.08)); o.halo.material.opacity = 0.95 * fade; o.core.material.opacity = fade;
      if (F === 'arrow') o.core.material.rotation = t * 8;
      (o.tongues || []).forEach((s, i) => { const back = o.dir.clone().multiplyScalar(-(0.18 + i * 0.16) * P); s.position.copy(p).add(back).add(new THREE.Vector3(rand(-0.05, 0.05), rand(-0.05, 0.05) + 0.06, rand(-0.05, 0.05))); s.scale.setScalar(0.95 * P * (1 - i * 0.2) * (0.9 + Math.random() * 0.25)); s.material.opacity = 0.9 * fade; });
      if (o.orbit) { o.orbit.forEach((s, i) => { const a = t * 6 + (i * TAU) / 3; s.position.set(p.x + Math.cos(a) * 0.5 * P, p.y + Math.sin(a * 1.3) * 0.25 * P, p.z + Math.sin(a) * 0.5 * P); s.material.rotation = t * 3; s.material.opacity = 0.9 * fade; }); o.rune.position.copy(p); o.rune.material.rotation = -t * 2; o.rune.material.opacity = 0.6 * fade; }
      trail(F === 'arrow' ? 1 : 2);
      if (!o.out && (o.emit -= dt) <= 0) {
        o.emit = this.light ? 0.07 : 0.025;
        if (A.look === 'fire') { this.puff(p.clone(), { col: pick(['#ffcf6b', '#ff9a5c', '#fff1b8']), s: 0.16 * P, s1: 0.03, vx: rand(-0.6, 0.6), vy: rand(0.6, 1.6), vz: rand(-0.6, 0.6), life: rand(0.35, 0.7) }); if (Math.random() < 0.3) this.puff(p.clone(), { col: '#d9cde6', normal: true, op: 0.25, s: 0.3 * P, s1: 0.8 * P, vy: 0.6, life: 0.7 }); }
        else if (A.look === 'star') this.puff(p.clone(), { tex: starTex, col: pick(['#fff6c8', '#a9c8ff']), s: 0.3, s1: 0.04, vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), vz: rand(-0.3, 0.3), life: 0.45, spin: 3 });
        else this.puff(p.clone(), { tex: starTex, col: A.cols[1], s: 0.22 * P, s1: 0.04, vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), vz: rand(-0.4, 0.4), life: 0.5, spin: 2 });
      }
    } else if (F === 'shards') {
      o.mesh.position.copy(p); o.mesh.lookAt(p.clone().add(o.dir)); o.mesh.rotateZ(t * 10); o.mesh.material.opacity = 0.95 * fade;
      o.halo.position.copy(p); o.halo.material.opacity = 0.7 * fade; trail(1);
    } else if (F === 'slice') {
      o.blade.position.copy(p); o.blade.lookAt(p.clone().add(o.dir)); o.blade.rotateZ(0.45 + o.lean);
      const pulse = 1 + Math.sin(t * 30) * 0.06; o.blades.forEach((m, i) => { m.scale.setScalar((1.7 - i * 0.4) * P * pulse); m.material.opacity = (0.9 - i * 0.25) * fade; });
      if (!o.out && (o.emit -= dt) <= 0 && !this.light) {
        o.emit = 0.03;
        const gh = new THREE.Mesh(this.geo.crescent, new THREE.MeshBasicMaterial({ color: '#d8fff0', transparent: true, opacity: 0.4, blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide }));
        gh.quaternion.copy(o.blade.quaternion); gh.position.copy(p); gh.rotateX(Math.PI / 2); gh.scale.setScalar(1.5 * P); this.root.add(gh);
        this.add({ kind: 'ghost', m: gh, life: 0.18, objs: [gh] });
      }
    } else if (F === 'wave') {
      const grow = Math.min(1, t / 0.25), hgt = (1.1 + Math.sin(t * 9) * 0.08) * P * grow;
      o.grp.position.copy(p).addScaledVector(o.dir, -1.4 * P); o.grp.rotation.y = Math.atan2(o.dir.x, o.dir.z);
      o.wall.scale.set(P, hgt, P); o.wall.position.y = hgt / 2; o.wall.material.opacity = 0.9 * fade;
      o.crest.scale.set(P, P, P); o.crest.position.y = hgt; o.crest.material.opacity = 0.9 * fade;
      const roll = 1 + Math.sin(t * 7) * 0.06;
      o.body.position.set(0, 0, 0.2 * P); o.body.scale.set(1.35 * P, hgt * 0.95 * roll, 1.5 * P); o.body.material.opacity = 0.72 * fade;
      o.foam.position.set(0, hgt * 0.55, 1.05 * P); o.foam.scale.set(1.05 * P, hgt * 0.45, 0.45 * P); o.foam.material.opacity = 0.8 * fade;
      o.glow.position.set(p.x, 0.06, p.z); o.glow.material.opacity = 0.45 * fade;
      if (!o.out && (o.emit -= dt) <= 0) {
        o.emit = this.light ? 0.06 : 0.02;
        const side = new THREE.Vector3(-o.dir.z, 0, o.dir.x).multiplyScalar(rand(-1.3, 1.3) * P);
        this.puff(p.clone().add(side).add(new THREE.Vector3(0, hgt, 0)), { tex: bubbleTex, col: '#f0fbff', s: 0.22, s1: 0.1, vx: o.dir.x * 2 + rand(-0.5, 0.5), vy: rand(1, 2.5), vz: o.dir.z * 2 + rand(-0.5, 0.5), grav: 7, life: 0.6 });
        if (Math.random() < 0.5) this.puff(p.clone().add(side).setY(0.1), { tex: ringTex, col: '#bfe8ff', s: 0.3, s1: 1.1, life: 0.5 });
      }
    } else if (F === 'tornado') {
      o.grp.position.copy(p); o.rings.forEach((m, i) => { m.rotation.z = t * (8 + i * 1.5); m.position.x = Math.sin(t * 5 + i * 0.8) * 0.12 * i; m.material.opacity = 0.75 * fade; });
      o.swirl.position.set(p.x, 0.06, p.z); o.swirl.rotation.y = -t * 6; o.swirl.material.opacity = 0.55 * fade;
      if (!o.out && (o.emit -= dt) <= 0) { o.emit = this.light ? 0.08 : 0.03; const a = rand(TAU), r = rand(0.4, 1) * P; this.puff(new THREE.Vector3(p.x + Math.cos(a) * r, rand(0.1, 2) * P, p.z + Math.sin(a) * r), { tex: pick([leafTex, starTex]), col: pick(['#bff0c8', '#ffc6dc', '#ffffff']), s: 0.25, s1: 0.1, vx: -Math.sin(a) * 4, vy: 1.2, vz: Math.cos(a) * 4, drag: 0.9, life: 0.5, spin: 8 }); }
    }
  }

  /** Throw a spell from a point to a point (duels): calls onHit when it lands, then plays the impact. */
  fly(A, from, to, { onHit, power = 1, impact = true, lean = 0 } = {}) {
    const F = A.form, hit = () => { try { onHit?.(); } catch (e) { console.warn('attack hit', e); } if (impact) this.impact(A, to, power); };
    if (F === 'sky' || F === 'spikes' || F === 'meteor') return this.strike(A, () => to, { power, onHit: hit });
    const ground = F === 'wave' || F === 'tornado';
    const a = { ...from, z: ground ? 0 : from.z }, b = { ...to, z: ground ? 0 : to.z };
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), dur = Math.max(0.22, d / (A.spd || 1));
    const arc = F === 'ball' ? 0.04 : F === 'slice' ? 0 : 0.01;
    const st = { t: 0, done: false };
    const get = () => {
      if (st.done) return null;
      const k = Math.min(1, st.t / dur), e = F === 'ball' ? k : k;
      return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e + (F === 'slice' ? Math.sin(k * Math.PI) * 0.03 * Math.sign(lean || 1) : 0), z: a.z + (b.z - a.z) * e + Math.sin(k * Math.PI) * arc };
    };
    const sh = this.shot(A, get, { power, lean });
    this.add({ kind: 'timer', tick: (dt) => { st.t += dt; if (st.t >= dur) { st.done = true; hit(); return true; } return false; } });
    return sh;
  }

  /** A spell that lands on a marked spot after a warning (lightning, rock spikes, meteor). get() gives the spot until it locks. */
  strike(A, get, { power = 1, onHit, delay } = {}) {
    const F = A.form, D = delay ?? A.delay ?? 0.5, P = power * (A.size || 1);
    const o = this.add({ kind: 'strike', A, get, D, P, onHit, at: null, hit: false, emit: 0, objs: [] });
    const add = (m) => { o.objs.push(m); return m; };
    const p0 = V3({ ...(get() || { x: 0, y: 0 }), z: 0 });
    o.warn = add(this.decal(ringTex(), A.cols[0], 0, 3 * P, p0));
    o.fill = add(this.decal(F === 'spikes' ? crackTex() : F === 'meteor' ? circleTex() : glowTex(), F === 'spikes' ? '#e9d2b4' : A.cols[0], 0, (F === 'meteor' ? 2.6 : 1.6) * P, p0));
    if (F === 'sky') o.cloud = [0, 1, 2].map((i) => add(this.sprite(glowTex(), i === 1 ? '#8d84a8' : '#a49bbd', 0, 1.6 * P, true)));
    if (F === 'meteor') { o.rock = add(this.sprite(glowTex(), A.cols[1], 0, 1.4 * P)); o.rcore = add(this.sprite(starTex(), '#ffffff', 0, 1.1 * P)); o.trail = Array.from({ length: this.light ? 6 : 12 }, (_, i) => add(this.sprite(glowTex(), new THREE.Color(A.cols[1]).lerp(new THREE.Color(A.cols[0]), i / 12), 0, 1.2 * P * (1 - i / 12)))); o.hist = []; this.sfx('meteor'); }
    return o;
  }
  upStrike(o, dt) {
    const A = o.A, F = A.form, P = o.P, D = o.D;
    if (!o.at || o.t < D - 0.18) { let q = null; try { q = o.get(); } catch { q = null; } if (q) o.at = V3({ x: q.x, y: q.y, z: 0 }); }
    const at = o.at || o.warn.position, k = Math.min(1, o.t / D);
    if (!o.hit) {
      // the warning: a ring closing in on the spot and a glow filling it
      o.warn.position.set(at.x, 0.07, at.z); o.fill.position.set(at.x, 0.065, at.z);
      o.warn.scale.setScalar((3.4 - 2.2 * ease(k)) * P); o.warn.material.opacity = 0.85 * Math.min(1, o.t * 6);
      o.fill.material.opacity = (F === 'spikes' ? 0.75 : 0.45) * ease(k); o.fill.scale.setScalar((F === 'meteor' ? 2.6 : 1.6) * P * (0.5 + 0.5 * ease(k)));
      if (F === 'meteor') o.fill.rotation.y += dt * 1.5;
      if (o.cloud) o.cloud.forEach((s, i) => { s.position.set(at.x + (i - 1) * 0.75 * P, 7.5 + Math.sin(o.t * 3 + i) * 0.1, at.z + (i === 1 ? -0.2 : 0)); s.scale.set(1.9 * P, 1.2 * P, 1); s.material.opacity = 0.85 * ease(k * 1.8); });
      if (F === 'sky' && (o.emit -= dt) <= 0) { o.emit = 0.08; this.puff(new THREE.Vector3(at.x + rand(-0.8, 0.8), 7.2, at.z), { tex: starTex, col: '#fff3a0', s: 0.35, s1: 0.05, life: 0.12 }); }
      if (F === 'spikes' && (o.emit -= dt) <= 0) { o.emit = 0.06; this.puff(new THREE.Vector3(at.x + rand(-0.6, 0.6), 0.1, at.z + rand(-0.6, 0.6)), { col: '#d8c3a8', normal: true, op: 0.55, s: 0.2, s1: 0.4, vy: rand(0.4, 1), life: 0.5 }); }
      if (F === 'meteor') {
        const from = new THREE.Vector3(at.x + 6, 13, at.z - 4), mp = from.clone().lerp(at, Math.pow(k, 1.6));
        o.hist.unshift(mp.clone()); if (o.hist.length > 30) o.hist.pop();
        const vis = Math.min(1, o.t * 4); o.rock.position.copy(mp); o.rcore.position.copy(mp); o.rock.material.opacity = vis; o.rcore.material.opacity = vis; o.rcore.material.rotation = o.t * 4;
        o.trail.forEach((s, i) => { s.position.copy(o.hist[Math.min(o.hist.length - 1, i * 2)] || mp); s.material.opacity = 0.7 * vis * (1 - i / o.trail.length); });
        if ((o.emit -= dt) <= 0) { o.emit = 0.03; this.puff(mp.clone(), { tex: starTex, col: pick(['#fff6c8', '#a9c8ff', '#ffe39b']), s: 0.4, s1: 0.05, vx: rand(-1, 1), vy: rand(-0.5, 1), vz: rand(-1, 1), life: 0.5, spin: 3 }); }
      }
      if (o.t < D) return;
      // the strike itself
      o.hit = true; o.ht = 0;
      try { o.onHit?.(); } catch (e) { console.warn('attack strike', e); }
      if (F === 'sky') { o.bolt = this.makeBolt(at, P); this.sfx('zap'); }
      if (F === 'spikes') { o.spikes = this.makeSpikes(at, P); }
      for (const m of [o.rock, o.rcore, ...(o.trail || [])]) if (m) m.visible = false;
      return;
    }
    o.ht += dt;
    const f = Math.max(0, 1 - o.ht / 0.6);
    o.warn.material.opacity *= 0.8; o.fill.material.opacity = Math.max(0, o.fill.material.opacity - dt * 2);
    if (o.cloud) o.cloud.forEach((s) => { s.material.opacity = 0.85 * f; s.position.y += dt * 0.5; });
    if (o.bolt) {
      if (!o.reb && o.ht > 0.07 && !this.reduced) { o.reb = 1; this.dropBolt(o.bolt); o.bolt = this.makeBolt(at, P); }
      const bf = Math.max(0, 1 - o.ht / 0.32); o.bolt.forEach((m) => { m.material.opacity = m.userData.op * bf * (0.7 + Math.random() * 0.3); });
      if (bf <= 0) { this.dropBolt(o.bolt); o.bolt = null; }
    }
    if (o.spikes) {
      o.spikes.forEach((m) => { const u = m.userData, e = o.ht < 0.14 ? Math.sin((o.ht / 0.14) * Math.PI * 0.6) / Math.sin(Math.PI * 0.6) * 1.15 : o.ht < 0.8 ? 1 : Math.max(0, 1 - (o.ht - 0.8) / 0.35); m.scale.set(u.r, Math.max(0.001, u.h * Math.min(1.15, e)), u.r); });
      if (o.ht > 1.2) { o.spikes.forEach((m) => this.dropDeep(m)); o.spikes = null; }
    }
    if (o.ht > 1.25) o.done = true;
  }
  makeBolt(at, P) {
    const top = new THREE.Vector3(at.x + rand(-0.3, 0.3), 7.4, at.z), pts = [top];
    for (let i = 1; i <= 7; i++) { const k = i / 7; pts.push(new THREE.Vector3(at.x + (i < 7 ? rand(-0.45, 0.45) : 0), top.y * (1 - k), at.z + (i < 7 ? rand(-0.3, 0.3) : 0))); }
    const segs = [], seg = (a, b, r, col, op) => { const m = new THREE.Mesh(this.geo.seg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: this.bl(col), depthWrite: false })); m.position.copy(a); m.lookAt(b); m.scale.set(r, r, a.distanceTo(b)); m.userData.op = op; this.root.add(m); segs.push(m); };
    for (let i = 0; i < pts.length - 1; i++) { seg(pts[i], pts[i + 1], 0.24 * P, '#ffd84a', 0.6); seg(pts[i], pts[i + 1], 0.09 * P, '#ffffff', 1); }
    // a couple of little side forks
    for (const i of [2, 4]) { const a = pts[i], b = a.clone().add(new THREE.Vector3(rand(-1, 1), -rand(0.8, 1.4), rand(-0.6, 0.6))); seg(a, b, 0.12 * P, '#ffd84a', 0.55); seg(a, b, 0.05 * P, '#ffffff', 0.9); }
    return segs;
  }
  dropBolt(b) { for (const m of b || []) this.drop(m); }
  makeSpikes(at, P) {
    const out = [], n = this.light ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(0.3), r = i === 0 ? 0 : rand(0.35, 0.8) * P;
      const m = new THREE.Mesh(this.geo.spike, new THREE.MeshToonMaterial({ color: pick(['#c9a98a', '#b8967a', '#d6bb9c']) }));
      m.position.set(at.x + Math.cos(a) * r, 0, at.z + Math.sin(a) * r); m.rotation.set(rand(-0.25, 0.25), rand(TAU), rand(-0.25, 0.25));
      m.userData = { r: (i === 0 ? 0.4 : rand(0.2, 0.32)) * P, h: (i === 0 ? 1.9 : rand(0.8, 1.4)) * P }; m.scale.set(0.001, 0.001, 0.001);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshToonMaterial({ color: '#9fe3c8' })); tip.position.y = 0.72; tip.scale.set(1.2, 0.5, 1.2); m.add(tip);
      this.root.add(m); out.push(m);
    }
    return out;
  }

  // ---------- beat 3: impact ----------
  impact(A, at, power = 1) {
    const p = V3(at), P = power * (A.size || 1), L = A.look, big = !!A.big;
    this.sfx(A.hit || 'pop', { pitch: big ? 0.8 : 1 });
    // white-hot core flash, then the element's colour, then a shockwave ring that races out and clears
    const fl = this.sprite(glowTex(), '#ffffff', 1, 0.6 * P), fc = this.sprite(glowTex(), A.cols[0], 0.9, 1 * P);
    fl.position.copy(p); fc.position.copy(p);
    const sw = this.decal(ringTex(), L === 'fire' ? '#ffd9a8' : A.cols[1], 0.9, 0.4 * P, p);
    const mark = this.decal(glowTex(), A.cols[0], 0.7, 2.6 * P, p.clone().setY(0));
    const o = this.add({ kind: 'impact', P, fl, fc, sw, mark, objs: [fl, fc, sw, mark], extra: [] });
    const n = (k) => this.n(k * (big ? 1.6 : 1));
    if (L === 'fire') {
      for (let i = 0; i < n(12); i++) { const a = rand(TAU), sp = rand(1.5, 4) * P; this.puff(p.clone(), { col: pick(['#ffcf6b', '#ff9a5c', '#ffb347', '#ff8fa8']), s: rand(0.3, 0.5), s1: 0.06, vx: Math.cos(a) * sp, vy: rand(1, 4), vz: Math.sin(a) * sp, grav: 6, drag: 0.94, life: rand(0.4, 0.8) }); }
      for (let i = 0; i < n(5); i++) this.puff(p.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(0, 0.3), rand(-0.4, 0.4))), { col: pick(['#b9a8cc', '#a898bd']), normal: true, op: 0.45, s: 0.4 * P, s1: 1.3 * P, vy: rand(0.5, 1.2), drag: 0.96, life: rand(0.8, 1.2) });
    } else if (L === 'water') {
      for (let i = 0; i < n(14); i++) { const a = rand(TAU), sp = rand(1, 3) * P; this.puff(p.clone(), { tex: bubbleTex, col: pick(['#bfe8ff', '#e6f8ff', '#9fe3e0']), s: rand(0.15, 0.28), s1: 0.1, vx: Math.cos(a) * sp, vy: rand(2.5, 5), vz: Math.sin(a) * sp, grav: 11, life: rand(0.5, 0.8) }); }
      o.extra.push(this.decal(ringTex(), '#bfe8ff', 0.8, 0.5 * P, p.clone().setY(0)));
    } else if (L === 'wind') {
      for (let i = 0; i < n(10); i++) { const a = rand(TAU), sp = rand(2, 4) * P; this.puff(p.clone(), { tex: pick([leafTex, starTex]), col: pick(['#bff0c8', '#ffc6dc', '#ffffff']), s: 0.28, s1: 0.08, vx: Math.cos(a) * sp, vy: rand(-0.5, 1.5), vz: Math.sin(a) * sp, drag: 0.9, life: 0.5, spin: 9 }); }
    } else if (L === 'zap') {
      for (let i = 0; i < n(12); i++) { const a = rand(TAU), sp = rand(2, 5); this.puff(p.clone().setY(Math.max(0.2, p.y * 0.5)), { tex: starTex, col: pick(['#fff3a0', '#ffffff', '#ffe66b']), s: 0.3, s1: 0.04, vx: Math.cos(a) * sp, vy: rand(1, 4), vz: Math.sin(a) * sp, grav: 8, drag: 0.92, life: 0.35, spin: 6 }); }
      o.extra.push(this.decal(starTex(), '#ffe66b', 0.9, 2.4 * P, p.clone().setY(0)));
    } else if (L === 'ice') {
      for (let i = 0; i < n(10); i++) { const a = rand(TAU), sp = rand(1.5, 3); this.puff(p.clone(), { tex: starTex, col: pick(['#dff3ff', '#ffffff', '#bfe8ff']), s: 0.3, s1: 0.05, vx: Math.cos(a) * sp, vy: rand(0.5, 2.5), vz: Math.sin(a) * sp, grav: 5, drag: 0.93, life: 0.6, spin: 4 }); }
      o.extra.push(this.decal(flakeTex(), '#dff3ff', 0.85, 1.8 * P, p.clone().setY(0)));
    } else if (L === 'rock') {
      for (let i = 0; i < n(8); i++) { const a = rand(TAU), sp = rand(0.6, 1.6); this.puff(p.clone().setY(0.2), { col: pick(['#e9d9c4', '#d8c3a8']), normal: true, op: 0.6, s: 0.4, s1: 1.2, vx: Math.cos(a) * sp, vy: rand(0.3, 1), vz: Math.sin(a) * sp, drag: 0.95, life: rand(0.7, 1.1) }); }
    } else if (L === 'arcane') {
      for (let i = 0; i < n(10); i++) { const a = rand(TAU), sp = rand(1.5, 3); this.puff(p.clone(), { tex: starTex, col: pick(A.cols), s: 0.3, s1: 0.05, vx: Math.cos(a) * sp, vy: rand(-1, 2), vz: Math.sin(a) * sp, drag: 0.92, life: 0.6, spin: 3 }); }
      o.extra.push(this.decal(circleTex(), A.cols[0], 0.8, 1.2 * P, p.clone().setY(0)));
    } else if (L === 'star') {
      for (let i = 0; i < n(14); i++) { const a = rand(TAU), sp = rand(2, 4.5) * P; this.puff(p.clone(), { tex: starTex, col: pick(['#fff6c8', '#a9c8ff', '#ffe39b', '#ffc6dc']), s: 0.4, s1: 0.06, vx: Math.cos(a) * sp, vy: rand(1, 4), vz: Math.sin(a) * sp, grav: 5, drag: 0.94, life: 0.7, spin: 4 }); }
      if (big) o.extra.push(this.decal(circleTex(), '#ffe39b', 0.9, 2 * P, p.clone().setY(0)));
    }
    if (big && !this.reduced) this.stopT = Math.max(this.stopT || 0, 0.06);
    if (big) { o.shaft = this.sprite(shaftTex(), A.cols[1], 0.8, 1); o.shaft.center.set(0.5, 0); o.shaft.position.set(p.x, 0, p.z); o.objs.push(o.shaft); }
    o.objs.push(...o.extra);
    this.juice(big ? 2.4 : 0.55 * power, L === 'zap' ? '#fffbe0' : L === 'fire' ? '#fff0dc' : '#f4f0ff');
    return o;
  }
  upImpact(o, dt) {
    const t = o.t, P = o.P;
    if (t > 1.3) { o.done = true; return; }
    const k = Math.max(0, 1 - t / 0.2), k2 = Math.max(0, 1 - t / 0.6);
    o.mark.material.opacity = 0.7 * Math.max(0, 1 - t / 1.1); o.mark.scale.setScalar((2.2 + ease(t / 0.3) * 0.8) * P);
    o.fl.scale.setScalar((0.6 + (1 - k) * 1.6) * P); o.fl.material.opacity = k;
    o.fc.scale.setScalar((1.4 + (1 - k2) * 1.8) * P); o.fc.material.opacity = 0.9 * Math.sqrt(k2);
    const r = ease(t / 0.35); o.sw.scale.setScalar((0.4 + r * 5) * P); o.sw.material.opacity = 0.9 * Math.max(0, 1 - t / 0.4);
    o.extra.forEach((m, i) => { m.scale.setScalar(m.scale.x + dt * (i ? 1 : 2.5) * P); m.material.opacity = Math.max(0, m.material.opacity - dt * 0.9); m.rotation.y += dt * 0.6; });
    if (o.shaft) { const a = Math.min(1, t / 0.1), f = Math.max(0, 1 - t / 0.9); o.shaft.scale.set(1.6 * P * (1 - t * 0.5), 9 * P * (0.6 + a * 0.4), 1); o.shaft.material.opacity = 0.75 * a * f; }
  }

  // ---------- support ----------
  /** A green ring rising through a friend, a soft column of light and plus signs drifting up. */
  heal(c) {
    const p = V3({ x: c.x, y: c.y, z: 0 }), A = ATTACKS.heal;
    const ring = new THREE.Mesh(this.geo.ring, new THREE.MeshBasicMaterial({ color: '#7fdcae', transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.scale.setScalar(0.9); this.root.add(ring);
    const disc = this.decal(circleTex(), A.cols[0], 0.8, 2.4, p), shaft = this.sprite(shaftTex(), A.cols[0], 0.6, 1); shaft.center.set(0.5, 0);
    for (let i = 0; i < this.n(8); i++) this.puff(p.clone().add(new THREE.Vector3(rand(-0.7, 0.7), rand(0.2, 1.4), rand(-0.5, 0.5))), { tex: plusTex, col: pick(['#bff5d8', '#9fe3c8', '#ffffff']), s: rand(0.3, 0.45), s1: 0.2, vy: rand(0.8, 1.5), drag: 1, life: rand(0.9, 1.4) });
    this.sfx('heal');
    return this.add({ kind: 'heal', c, ring, disc, shaft, objs: [ring, disc, shaft] });
  }
  upHeal(o) {
    const c = o.c, X = c.x * W, Z = c.y * W, t = o.t, H = (c.headHeight || 0.2) * W;
    if (t > 1.3) { o.done = true; return; }
    o.ring.position.set(X, 0.1 + ease(t / 1) * H * 1.1, Z); o.ring.material.opacity = 0.9 * Math.max(0, 1 - t / 1.2); o.ring.scale.setScalar(0.9 + Math.sin(t * 8) * 0.05);
    o.disc.position.set(X, 0.06, Z); o.disc.rotation.y += 0.03; o.disc.material.opacity = 0.8 * Math.max(0, 1 - t / 1.2);
    o.shaft.position.set(X, 0, Z); o.shaft.scale.set(1.4, H * 1.6, 1); o.shaft.material.opacity = 0.5 * Math.min(1, t * 6) * Math.max(0, 1 - t / 1.1);
  }
  /** A bubble dome around a friend that lasts while alive() is true, then pops. */
  shield(c, alive) {
    const A = ATTACKS.shield;
    const dome = new THREE.Mesh(this.geo.dome, new THREE.MeshBasicMaterial({ color: '#8fc8ff', transparent: true, opacity: 0.2, depthWrite: false }));
    const hex = new THREE.Mesh(this.geo.hex, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const rim = new THREE.Mesh(this.geo.ring, new THREE.MeshBasicMaterial({ color: '#8fc8ff', transparent: true, opacity: 0.7, depthWrite: false })); rim.rotation.x = Math.PI / 2;
    this.root.add(dome, hex, rim);
    this.sfx('shieldUp');
    return this.add({ kind: 'shield', c, alive, dome, hex, rim, objs: [dome, hex, rim] });
  }
  upShield(o, dt) {
    const c = o.c, X = c.x * W, Z = c.y * W, H = (c.headHeight || 0.2) * W, R = H * 0.75;
    let on = false; try { on = !!o.alive() && this.g.world.characters.includes(c); } catch { on = false; }
    if (!on && !o.pop) { o.pop = 0.0001; this.sfx('shieldPop'); for (let i = 0; i < this.n(8); i++) { const a = rand(TAU); this.puff(new THREE.Vector3(X + Math.cos(a) * R, rand(0.2, H), Z + Math.sin(a) * R), { tex: bubbleTex, col: '#dff0ff', s: 0.3, s1: 0.1, vx: Math.cos(a) * 1.5, vy: rand(0.5, 1.5), vz: Math.sin(a) * 1.5, life: 0.6 }); } }
    const grow = ease(o.t / 0.25);
    let f = 1, s = 1; if (o.pop) { o.pop += dt; f = Math.max(0, 1 - o.pop / 0.2); s = 1 + o.pop * 2; if (f <= 0) { o.done = true; return; } }
    for (const m of [o.dome, o.hex]) { m.position.set(X, H * 0.42, Z); m.scale.set(R * grow * s, R * 0.95 * grow * s, R * grow * s); }
    o.hex.rotation.y += dt * 0.6; o.dome.material.opacity = (0.2 + Math.sin(o.t * 5) * 0.05) * f; o.hex.material.opacity = (0.3 + Math.sin(o.t * 7) * 0.08) * f;
    o.rim.position.set(X, 0.08, Z); o.rim.scale.setScalar(R * grow * s); o.rim.material.opacity = 0.6 * f;
  }

  // ---------- frame ----------
  update(dt) {
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 1.4);
    // hit-stop: everything in flight holds still for a blink when a big spell lands
    if (this.stopT > 0) { this.stopT -= dt; dt *= 0.1; }
    const cam = this.g.renderer.camera;
    for (const o of this.live) {
      if (o.done) continue;
      o.t += dt;
      try {
        if (o.kind === 'windup') this.upWindup(o, dt);
        else if (o.kind === 'shot') this.upShot(o, dt, cam);
        else if (o.kind === 'strike') this.upStrike(o, dt);
        else if (o.kind === 'impact') this.upImpact(o, dt);
        else if (o.kind === 'heal') this.upHeal(o, dt);
        else if (o.kind === 'shield') this.upShield(o, dt);
        else if (o.kind === 'timer') { if (o.tick(dt)) o.done = true; }
        else if (o.kind === 'ghost') { o.m.material.opacity = 0.4 * Math.max(0, 1 - o.t / o.life); if (o.t > o.life) o.done = true; }
      } catch (e) { console.warn('attack fx', e); o.done = true; }
    }
    const dead = this.live.filter((o) => o.done);
    if (dead.length) {
      for (const o of dead) { for (const m of o.objs || []) this.dropDeep(m); if (o.bolt) this.dropBolt(o.bolt); if (o.spikes) o.spikes.forEach((m) => this.dropDeep(m)); }
      this.live = this.live.filter((o) => !o.done);
    }
    for (const p of this.puffs) {
      p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.dead = true; continue; }
      p.vy -= p.grav * dt; p.vx *= p.drag; p.vz *= p.drag; if (!p.grav) p.vy *= p.drag;
      p.sp.position.x += p.vx * dt; p.sp.position.y = Math.max(0.03, p.sp.position.y + p.vy * dt); p.sp.position.z += p.vz * dt;
      p.sp.scale.setScalar(p.s0 + (p.s1 - p.s0) * k); p.sp.material.opacity = p.op * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      if (p.spin) p.sp.material.rotation += p.spin * dt;
    }
    if (this.puffs.some((p) => p.dead)) { for (const p of this.puffs) if (p.dead) this.drop(p.sp); this.puffs = this.puffs.filter((p) => !p.dead); }
  }
  dropDeep(m) {
    if (!m) return; this.root.remove(m);
    const shared = this.shared ||= new Set([this.flat, ...Object.values(this.geo)]);
    m.traverse?.((x) => { if (x.material) x.material.dispose?.(); if (x.geometry && !x.isSprite && !shared.has(x.geometry)) x.geometry.dispose?.(); });
  }
  clear() { for (const o of this.live) o.done = true; for (const p of this.puffs) p.t = p.life; this.update(0); }
}
