// Spell visuals: the "this is real magic" layer on top of the particle effects.
//  - a slowly turning rune circle glows on the ground under the caster while they charge,
//  - a soft light gathers at their hand,
//  - the spell flies to its target as a glowing mote with a ribbon trail (a gentle arc, not a laser),
//  - and lands with a flat shimmer ring, a flash of light and a few drifting motes.
// Colours come from the spell's element. Everything is additive, soft-edged and short-lived, and it scales down
// for reduced motion / lighter effects. Pure decoration: nothing here changes what a spell does.
import * as THREE from 'three';
import { W } from '../render.js';
import { rand, TAU } from '../util.js';

const texCache = {};
function canvasTex(key, size, draw) {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'); draw(ctx, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[key] = t);
}
// a soft round glow
const glowTex = () => canvasTex('glow', 128, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.85)'); g.addColorStop(0.45, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});
// a four-point twinkle
const starTex = () => canvasTex('star', 128, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c);
  for (const [w, l, a] of [[0.05, 0.5, 1], [0.035, 0.32, 0.9]]) {
    ctx.globalAlpha = a;
    for (let i = 0; i < (l > 0.4 ? 2 : 2); i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2 + (l > 0.4 ? 0 : Math.PI / 4));
      const g = ctx.createLinearGradient(0, -l * s, 0, l * s); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, w * s, l * s, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  ctx.globalAlpha = 1; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.18); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-c, -c, s, s);
});
// the rune circle: double ring, a little star, and tick-runes around the rim (white; tinted by material colour)
const RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ'];
const circleTex = () => canvasTex('circle', 512, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineCap = 'round';
  ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, s * 0.40, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, TAU); ctx.stroke();
  // seven-point star linking the inner ring
  ctx.lineWidth = 2.5; ctx.beginPath();
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + (i * 3 * TAU) / 7; const x = Math.cos(a) * s * 0.24, y = Math.sin(a) * s * 0.24; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke();
  // runes between the two outer rings
  ctx.font = `600 ${Math.round(s * 0.045)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowBlur = 6;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; ctx.save(); ctx.rotate(a); ctx.translate(0, -s * 0.43); ctx.fillText(RUNES[i % RUNES.length], 0, 0); ctx.restore(); }
  // little dots on the inner ring
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i * TAU) / 7; ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32, 4, 0, TAU); ctx.fill(); }
});
// a thin soft ring for impacts
const ringTex = () => canvasTex('ring', 256, (ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.30, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,0.9)'); g.addColorStop(0.8, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});

const addMat = (tex, color, opacity = 1) => new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const spriteMat = (tex, color, opacity = 1) => new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

export class SpellVisuals {
  constructor(g) {
    this.g = g; this.live = [];
    this.root = new THREE.Group(); this.root.name = 'spell-visuals';
    this.root.renderOrder = 5;
    g.renderer.scene.add(this.root);
    this.flat = new THREE.PlaneGeometry(1, 1); this.flat.rotateX(-Math.PI / 2);
  }
  get light() { return !!(this.g.settings.lowFx || this.g.fpsLow); }
  get reduced() { return !!this.g.settings.reducedMotion; }
  add(o) { this.live.push(o); return o; }

  /** The rune circle + gathering light while a friend charges a spell. Returns a handle; call .release(ok). */
  charge(c, cols, dur) {
    const col = new THREE.Color(cols[0]), col2 = new THREE.Color(cols[1] || cols[0]);
    const size = 0.34 * W * (c.look?.scale || 1);
    const circle = new THREE.Mesh(this.flat, addMat(circleTex(), col, 0)); circle.scale.setScalar(size * 0.6);
    const inner = new THREE.Mesh(this.flat, addMat(glowTex(), col2, 0)); inner.scale.setScalar(size * 0.9);
    const orb = new THREE.Sprite(spriteMat(glowTex(), col2, 0)); orb.scale.setScalar(0.5);
    const twinkle = new THREE.Sprite(spriteMat(starTex(), new THREE.Color('#fff8e0'), 0)); twinkle.scale.setScalar(0.6);
    this.root.add(circle, inner, orb, twinkle);
    const h = this.add({ kind: 'charge', c, circle, inner, orb, twinkle, t: 0, dur, size, out: 0, done: false, motes: 0 });
    h.release = (ok) => { h.out = 0.0001; h.ok = ok; };
    return h;
  }

  /** The spell flies from the caster to where it lands. Calls onHit when it arrives. */
  bolt(from, to, cols, { onHit, power = 1 } = {}) {
    const col = new THREE.Color(cols[0]), col2 = new THREE.Color(cols[1] || cols[0]);
    const head = new THREE.Sprite(spriteMat(glowTex(), col2, 1)); head.scale.setScalar(0.7 * power);
    const core = new THREE.Sprite(spriteMat(starTex(), new THREE.Color('#fffaf0'), 1)); core.scale.setScalar(0.55 * power);
    // ribbon trail: a strip of N points that follows the head
    const N = this.light ? 10 : 18;
    const pos = new Float32Array(N * 2 * 3), alpha = new Float32Array(N * 2);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uCol: { value: col } }, vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol * vA, vA); }' });
    const trail = new THREE.Mesh(geo, mat); trail.frustumCulled = false;
    this.root.add(trail, head, core);
    const a = new THREE.Vector3(from.x * W, from.z * W, from.y * W), b = new THREE.Vector3(to.x * W, to.z * W, to.y * W);
    const d = a.distanceTo(b);
    const side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize().multiplyScalar(d * rand(-0.18, 0.18));
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, d * 0.32 + 0.6, 0)).add(side);
    const dur = Math.min(0.95, 0.35 + d * 0.06);
    return this.add({ kind: 'bolt', head, core, trail, geo, pos, alpha, N, hist: [], a, b, mid, t: 0, dur, onHit, col, col2, power, done: false });
  }

  /** Where a spell lands: a flat shimmer ring, a flash, and a few motes that drift up. */
  impact(at, cols, power = 1) {
    const col = new THREE.Color(cols[0]), col2 = new THREE.Color(cols[1] || cols[0]);
    const ring = new THREE.Mesh(this.flat, addMat(ringTex(), col, 0.9)); ring.position.set(at.x * W, 0.06, at.y * W); ring.scale.setScalar(0.2);
    const flash = new THREE.Sprite(spriteMat(glowTex(), col2, 0.95)); flash.position.set(at.x * W, at.z * W, at.y * W); flash.scale.setScalar(0.4);
    const star = new THREE.Sprite(spriteMat(starTex(), new THREE.Color('#fffaf0'), 1)); star.position.copy(flash.position); star.scale.setScalar(0.3);
    this.root.add(ring, flash, star);
    let ring2 = null;
    if (power > 1.2) { ring2 = new THREE.Mesh(this.flat, addMat(circleTex(), col2, 0.8)); ring2.position.set(at.x * W, 0.05, at.y * W); ring2.scale.setScalar(0.4); this.root.add(ring2); }
    const motes = [];
    const n = this.light ? 4 : this.reduced ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(spriteMat(glowTex(), i % 2 ? col : col2, 0.9)); const s = rand(0.12, 0.22) * power; m.scale.setScalar(s);
      const ang = rand(TAU), r = rand(0.05, 0.35);
      m.position.set(at.x * W + Math.cos(ang) * r, at.z * W * 0.6 + rand(0, 0.3), at.y * W + Math.sin(ang) * r);
      m.userData = { vx: Math.cos(ang) * rand(0.2, 0.6), vy: rand(0.5, 1.2), vz: Math.sin(ang) * rand(0.2, 0.6), s, life: rand(0.8, 1.4) };
      motes.push(m); this.root.add(m);
    }
    return this.add({ kind: 'impact', ring, ring2, flash, star, motes, t: 0, dur: 1.4, power, done: false });
  }

  update(dt) {
    const cam = this.g.renderer.camera;
    for (const o of this.live) {
      o.t += dt;
      if (o.kind === 'charge') this.upCharge(o, dt);
      else if (o.kind === 'bolt') this.upBolt(o, dt, cam);
      else if (o.kind === 'impact') this.upImpact(o, dt);
    }
    const dead = this.live.filter((o) => o.done);
    if (dead.length) {
      for (const o of dead) for (const k of ['circle', 'inner', 'orb', 'twinkle', 'head', 'core', 'trail', 'ring', 'ring2', 'flash', 'star']) if (o[k]) { this.root.remove(o[k]); o[k].material?.dispose?.(); }
      for (const o of dead) { o.geo?.dispose(); for (const m of o.motes || []) { this.root.remove(m); m.material.dispose(); } }
      this.live = this.live.filter((o) => !o.done);
    }
  }
  upCharge(o, dt) {
    const c = o.c, gone = !this.g.world.characters.includes(c);
    const X = c.x * W, Z = c.y * W;
    const k = Math.min(1, o.t / Math.max(0.2, o.dur * 0.4));                  // fade/grow in
    let fade = 1;
    if (o.out || gone) { o.out = (o.out || 0) + dt; fade = Math.max(0, 1 - o.out / 0.45); if (fade <= 0) { o.done = true; return; } }
    const e = k * k * (3 - 2 * k);
    o.circle.position.set(X, 0.05, Z); o.inner.position.set(X, 0.045, Z);
    o.circle.rotation.y += dt * (this.reduced ? 0.15 : 0.55);
    const pulse = 1 + Math.sin(o.t * 6) * 0.03;
    o.circle.scale.setScalar(o.size * (0.55 + 0.45 * e) * pulse * (o.out ? 1 + (1 - fade) * 0.25 : 1));
    o.circle.material.opacity = 0.85 * e * fade;
    o.inner.material.opacity = 0.22 * e * fade; o.inner.scale.setScalar(o.size * 1.1);
    // light gathering at the hand (in front of the chest, on the side they face)
    const hx = X + (c.facing || 1) * 0.32, hy = (c.anim?.z || 0) * W + (c.headHeight || 0.2) * W * 0.62;
    const grow = Math.min(1, o.t / Math.max(0.2, o.dur));
    o.orb.position.set(hx, hy, Z + 0.15); o.twinkle.position.copy(o.orb.position);
    o.orb.scale.setScalar((0.25 + 0.55 * grow) * (1 + Math.sin(o.t * 9) * 0.08)); o.orb.material.opacity = 0.9 * fade;
    o.twinkle.scale.setScalar(0.25 + 0.45 * grow); o.twinkle.material.rotation = o.t * 1.5; o.twinkle.material.opacity = (0.5 + 0.5 * Math.sin(o.t * 7)) * fade;
    // motes spiralling in towards the hand
    if (!o.out && !this.light && (o.motes -= dt) <= 0) {
      o.motes = this.reduced ? 0.25 : 0.09;
      const a = rand(TAU), r = 0.06;
      this.g.particles.spawn?.('sparkle', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, (c.headHeight || 0.2) * 0.2, { vx: -Math.cos(a) * 0.08, vy: -Math.sin(a) * 0.08, vz: 0.12, life: 0.7, color: '#fff6d8', size: 0.012 });
    }
  }
  upBolt(o, dt, cam) {
    const t = Math.min(1, o.t / o.dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    // quadratic bezier a → mid → b
    const p = new THREE.Vector3().copy(o.a).multiplyScalar((1 - e) * (1 - e)).add(o.mid.clone().multiplyScalar(2 * (1 - e) * e)).add(o.b.clone().multiplyScalar(e * e));
    o.head.position.copy(p); o.core.position.copy(p); o.core.material.rotation += dt * 4;
    o.head.scale.setScalar((0.6 + Math.sin(o.t * 30) * 0.06) * o.power);
    o.hist.unshift(p.clone()); if (o.hist.length > o.N) o.hist.length = o.N;
    // rebuild the ribbon facing the camera
    const toCam = new THREE.Vector3();
    for (let i = 0; i < o.N; i++) {
      const q = o.hist[Math.min(i, o.hist.length - 1)], q2 = o.hist[Math.min(i + 1, o.hist.length - 1)];
      const dir = new THREE.Vector3().subVectors(q, q2); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
      toCam.subVectors(cam.position, q);
      const n = new THREE.Vector3().crossVectors(dir, toCam).normalize().multiplyScalar(0.13 * o.power * (1 - i / o.N));
      o.pos.set([q.x + n.x, q.y + n.y, q.z + n.z, q.x - n.x, q.y - n.y, q.z - n.z], i * 6);
      const a = (1 - i / o.N) * 0.85; o.alpha[i * 2] = a; o.alpha[i * 2 + 1] = a;
    }
    o.geo.attributes.position.needsUpdate = true; o.geo.attributes.alpha.needsUpdate = true;
    if (!this.light && Math.random() < 0.5) {
      this.g.particles.spawn?.('sparkle', p.x / W, p.z / W, p.y / W, { vx: rand(-0.05, 0.05), vy: rand(-0.05, 0.05), vz: -0.04, life: 0.6, color: '#fff6d8', size: 0.01 });
    }
    if (t >= 1 && !o.hit) { o.hit = true; o.fadeT = 0; try { o.onHit?.(); } catch (err) { console.warn('spell hit', err); } }
    if (o.hit) {
      o.fadeT += dt; const f = Math.max(0, 1 - o.fadeT / 0.25);
      o.head.material.opacity = f; o.core.material.opacity = f; o.trail.material.uniforms.uCol.value = o.col.clone().multiplyScalar(f);
      if (f <= 0) o.done = true;
    }
  }
  upImpact(o, dt) {
    const t = o.t / o.dur;
    if (t >= 1) { o.done = true; return; }
    const r = 1 - Math.pow(1 - Math.min(1, o.t / 0.6), 3);
    o.ring.scale.setScalar((0.3 + r * 2.6) * o.power); o.ring.material.opacity = 0.9 * (1 - Math.min(1, o.t / 0.7));
    if (o.ring2) { o.ring2.scale.setScalar((0.6 + r * 2.2) * o.power); o.ring2.rotation.y += dt * 0.8; o.ring2.material.opacity = 0.7 * (1 - Math.min(1, o.t / 1.1)); }
    const fl = Math.max(0, 1 - o.t / 0.35);
    o.flash.scale.setScalar((0.6 + (1 - fl) * 1.2) * o.power); o.flash.material.opacity = 0.9 * fl;
    o.star.scale.setScalar((0.4 + (1 - fl) * 1.4) * o.power); o.star.material.opacity = fl; o.star.material.rotation += dt * 2;
    for (const m of o.motes) {
      const u = m.userData; m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt; u.vx *= 0.96; u.vz *= 0.96; u.vy *= 0.985;
      const lf = Math.max(0, 1 - o.t / u.life); m.material.opacity = 0.9 * lf; m.scale.setScalar(u.s * (0.6 + 0.4 * lf));
    }
  }
  clear() { for (const o of this.live) o.done = true; this.update(0); }
}
