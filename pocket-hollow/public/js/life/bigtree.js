// The old tree on the main island: a big soft-canopied tree near the back-left rim.
// Tap it to give it a shake (leaves and blossoms flutter down, now and then an apple drops).
// Friends sit in its shade to daydream, and a rainy-day nap pile gathers under it.
import * as THREE from 'three';
import { W, toon, outline, nightness } from '../render.js';
import { lineFor } from '../dialogue.js';
import { resolveItem } from '../catalogue.js';
import { rand, pick, chance, TAU, MAIN_S } from '../util.js';

const ANG = -2.62;
export const BIG_TREE = { x: Math.cos(ANG) * 0.86 * MAIN_S, y: Math.sin(ANG) * 0.86 * MAIN_S };      // trunk, just outside the walkable ring
const shade = (k = 0) => { const r = 0.7 * MAIN_S - 0.02 * k, a = ANG + (k - 1) * 0.12; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };
export const TREE_SHADE = shade(1);

function buildTree() {
  const g = new THREE.Group();
  const bark = '#7a5a6e', leafs = ['#6fae8f', '#7fbf9a', '#8fcfa8', '#5f9a83'];
  // trunk: a few stacked, slightly leaning segments with a soft twist
  let y = 0, x = 0;
  for (let i = 0; i < 4; i++) {
    const h = 1.15, r0 = 0.62 - i * 0.1, r1 = 0.52 - i * 0.1;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 10), toon(bark)); s.position.set(x, y + h / 2, 0); s.rotation.z = 0.06 * (i % 2 ? -1 : 1); outline(s, 0.03); g.add(s);
    y += h * 0.96; x += 0.05 * (i % 2 ? -1 : 1);
  }
  // roots
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, rt = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 6), toon(bark)); rt.position.set(Math.cos(a) * 0.55, 0.15, Math.sin(a) * 0.55); rt.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); outline(rt, 0.025); g.add(rt); }
  // two branches
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.6, 7), toon(bark)); b.position.set(s * 0.6, y - 0.6, s * 0.2); b.rotation.z = -s * 0.9; outline(b, 0.025); g.add(b); }
  // canopy: clustered soft blobs
  const canopy = new THREE.Group(); canopy.position.y = y + 0.3; g.add(canopy);
  const blobs = [[0, 0.7, 0, 1.9], [-1.5, 0.1, 0.3, 1.45], [1.5, 0.15, -0.2, 1.5], [0.3, 0.1, 1.3, 1.35], [-0.2, 0.25, -1.35, 1.4], [0.9, 1.4, 0.4, 1.2], [-0.9, 1.35, -0.3, 1.15], [0, -0.45, 0, 1.4]];
  blobs.forEach(([bx, by, bz, r], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), toon(leafs[i % leafs.length])); m.position.set(bx, by, bz); m.scale.y = 0.82; outline(m, 0.035); canopy.add(m); });
  // blossoms + a couple of apples peeking out
  const bl = ['#ffb3c7', '#fff1dc', '#ffd0e0'];
  for (let i = 0; i < 26; i++) { const a = rand(TAU), e = rand(-0.4, 1.1), R = 1.9; const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), toon(pick(bl))); p.position.set(Math.cos(a) * R * Math.cos(e) * 1.05, 0.4 + Math.sin(e) * R * 0.85, Math.sin(a) * R * Math.cos(e) * 1.05); canopy.add(p); }
  const apples = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; const ap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), toon('#ff7a8a')); ap.position.set(Math.cos(a) * 1.75, -0.5 + (i % 2) * 0.3, Math.sin(a) * 1.75); outline(ap, 0.02); canopy.add(ap); apples.push(ap); }
  // a little hanging lantern on the branch
  const lantern = new THREE.Group(); lantern.position.set(1.35, y - 1.25, 0.35); g.add(lantern);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 4), toon('#3a2547')); cord.position.y = 0.25; lantern.add(cord);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe39b' })); lantern.add(lamp);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })); lantern.add(halo);
  // fallen petals ring on the grass
  for (let i = 0; i < 18; i++) { const a = rand(TAU), r = rand(0.9, 2.4); const p = new THREE.Mesh(new THREE.CircleGeometry(0.1, 6), toon(pick(bl))); p.rotation.x = -Math.PI / 2; p.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r); g.add(p); }
  g.scale.setScalar(0.95);
  return { g, canopy, apples, lantern, halo };
}

export class BigTree {
  constructor(game) {
    this.g = game; game.bigTree = this;
    this.t = 0; this.shake = 0; this.appleT = 0; this.sitT = rand(60, 120); this.sitter = null;
    try {
      const o = buildTree(); this.o = o;
      o.g.position.set(BIG_TREE.x * W, 0, BIG_TREE.y * W); o.g.rotation.y = rand(TAU);
      game.renderer.scene.add(o.g);
    } catch (e) { console.warn('big tree', e); }
    try { game.isles?.addHot?.('main', BIG_TREE.x, BIG_TREE.y, 0.35, () => this.tap(), 'the old tree'); } catch { /* */ }
  }
  say(c, pool) { const g = this.g; if (!c || c.anim.sleeping || g.speech.sayingFor(c)) return; try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true }); if (l?.text) g.chat.say(c, l.text, l.emotion); } catch { /* */ } }
  near(r = 0.4) { return this.g.world.characters.filter((c) => Math.hypot(c.x - BIG_TREE.x, c.y - BIG_TREE.y) < r && !c.anim.sleeping); }
  /** Give it a shake: leaves + petals flutter down, and sometimes an apple. */
  tap(by = null) {
    const g = this.g; this.shake = 1;
    try { g.audio.sfx('rustle'); } catch { /* */ }
    const P = g.particles;
    for (let i = 0; i < 26; i++) {
      const a = rand(TAU), r = rand(0.03, 0.22), x = BIG_TREE.x + Math.cos(a) * r, y = BIG_TREE.y + Math.sin(a) * r * 0.7 + 0.05;
      g.after(i * 0.05, () => { try { P.spawn('petal', x, y, rand(0.45, 0.7), { vz: -rand(0.08, 0.2), vx: rand(-0.06, 0.06), vy: rand(-0.02, 0.04), life: rand(2.2, 3.4), size: rand(0.012, 0.02), color: pick(['#ffb3c7', '#fff1dc', '#8fcfa8', '#7fbf9a']) }); } catch { /* */ } });
    }
    const now = Date.now();
    if (now - this.appleT > 90000 && chance(by ? 0.5 : 0.7)) {
      this.appleT = now;
      const ap = this.o?.apples?.find((m) => m.visible); if (ap) { ap.visible = false; g.after(240, () => { ap.visible = true; }); }
      resolveItem('apple').then((r) => { if (r?.status !== 'ok') return; const p = TREE_SHADE; const [it] = g.items.spawn(r.spec, 1, { x: p.x + rand(-0.05, 0.05), y: p.y + rand(-0.03, 0.03) }); if (it) { it.z = 0.4; it.vz = 0; } }).catch(() => {});
    }
    const c = this.near(0.45)[0] || g.world.characters.find((x) => !x.anim.sleeping && !x.using);
    if (c) g.after(0.6, () => { c.lookAt?.(BIG_TREE.x, BIG_TREE.y, 3); this.say(c, 'tree_shake'); });
    return true;
  }
  free() { const g = this.g; return g.world.characters.filter((c) => c.model?.humanoid && !c.busyWith && !c.anim.sleeping && !c.using && !c.action && !c.pose && !g.games?.busy?.(c) && !g.magic?.casting?.has(c.id) && !(g.home?.sitters?.has(c)) && c.brain?.state !== 'social' && Math.hypot(c.x, c.y) < 1.2); }
  /** A friend wanders over and sits in the shade a while: daydreaming, or reading if she has a book. */
  sitUnder(c) {
    const g = this.g, sp = shade(Math.floor(rand(0, 3)));
    this.sitter = { c, t: 0, dur: rand(18, 32), at: false, sp }; c.busyWith = 'tree';
    c.brain?.set?.('social', 60); c.moveTo(sp.x, sp.y, 0.14);
  }
  update(dt) {
    const g = this.g; this.t += dt;
    const o = this.o; if (!o) return;
    // gentle sway, a shiver when shaken
    this.shake = Math.max(0, this.shake - dt * 1.4);
    o.canopy.rotation.z = Math.sin(this.t * 0.6) * 0.015 + Math.sin(this.t * 22) * 0.05 * this.shake;
    o.canopy.rotation.x = Math.sin(this.t * 0.45 + 1) * 0.012 + Math.cos(this.t * 19) * 0.04 * this.shake;
    o.lantern.rotation.z = Math.sin(this.t * 1.3) * 0.12 + Math.sin(this.t * 14) * 0.2 * this.shake;
    let night = 0; try { night = nightness(g.dayT); } catch { /* */ }
    o.halo.material.opacity = 0.12 + night * 0.35 + Math.sin(this.t * 2) * 0.03;
    // a now-and-then visit to the shade
    const S = this.sitter;
    if (S) {
      const c = S.c;
      if (!g.world.characters.includes(c) || c.brain?.state !== 'social' || c.using) { this.endSit(); return; }
      S.t += dt;
      if (!S.at) { if (c.arrived?.(0.03) || Math.hypot(c.x - S.sp.x, c.y - S.sp.y) < 0.035) { S.at = true; c.stop?.(); c.lookAt?.(0, 0, 60); c.anim.sitting = true; c.pose = { kind: chance(0.5) ? 'gaze' : 'listen' }; c.poseBy = 'tree'; g.after(1.2, () => this.say(c, 'tree_sit')); } else if (S.t > 25) this.endSit(); return; }
      if (S.t > S.dur) this.endSit();
      return;
    }
    this.sitT -= dt;
    if (this.sitT <= 0) {
      this.sitT = rand(90, 180);
      const busyGroup = g.life?.group; if (busyGroup) return;
      const c = pick(this.free()); if (c && chance(0.6)) this.sitUnder(c);
    }
  }
  endSit() {
    const S = this.sitter; this.sitter = null; if (!S) return;
    const c = S.c; if (c.busyWith === 'tree') c.busyWith = null; if (c.poseBy === 'tree') { c.pose = null; c.poseBy = null; } c.anim.sitting = false;
    if (c.brain?.state === 'social') c.brain.set('idle', 2);
  }
}
