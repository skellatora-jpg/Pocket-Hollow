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

// a leaf, a gear, a bubble and a soft vertical light shaft (all white; tinted by material colour)
const leafTex = () => canvasTex('leaf', 128, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.rotate(-0.6); ctx.shadowColor = '#fff'; ctx.shadowBlur = 12; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.quadraticCurveTo(s * 0.3, -s * 0.05, 0, s * 0.4); ctx.quadraticCurveTo(-s * 0.3, -s * 0.05, 0, -s * 0.4); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -s * 0.32); ctx.lineTo(0, s * 0.34); ctx.stroke();
});
const gearTex = () => canvasTex('gear', 128, (ctx, s) => {
  const c = s / 2; ctx.translate(c, c); ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
  ctx.beginPath(); const T = 8;
  for (let i = 0; i < T * 2; i++) { const a = (i / (T * 2)) * TAU, r = i % 2 ? s * 0.3 : s * 0.4; for (const da of [-0.12, 0.12]) ctx.lineTo(Math.cos(a + da) * r, Math.sin(a + da) * r); }
  ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, TAU); ctx.fill();
});
const bubbleTex = () => canvasTex('bubble', 128, (ctx, s) => {
  const c = s / 2; const g = ctx.createRadialGradient(c, c, s * 0.28, c, c, s * 0.42);
  g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.75, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, s * 0.42, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(c - s * 0.13, c - s * 0.14, s * 0.07, s * 0.045, -0.7, 0, TAU); ctx.fill();
});
const shaftTex = () => canvasTex('shaft', 128, (ctx, s) => {
  const gx = ctx.createLinearGradient(0, 0, s, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gx; ctx.fillRect(0, 0, s, s);
  ctx.globalCompositeOperation = 'destination-in'; const gy = ctx.createLinearGradient(0, 0, 0, s); gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.75, 'rgba(255,255,255,1)'); gy.addColorStop(1, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = gy; ctx.fillRect(0, 0, s, s);
});
/** How each school's spells look in flight and where they land. */
const STYLE = {
  sparkle: { core: starTex, sat: starTex, nSat: 3, shed: 'sparkle', wob: 0, wobF: 0, size: 1, trail: 1, land: 'sparkle' },
  mischief: { core: starTex, sat: glowTex, nSat: 4, shed: 'confetti', wob: 0.22, wobF: 16, size: 0.95, trail: 0.9, land: 'confetti', rainbow: true },
  nature: { core: leafTex, sat: leafTex, nSat: 3, shed: 'petal', wob: 0.08, wobF: 7, size: 1, trail: 1, land: 'petal' },
  tinker: { core: gearTex, sat: gearTex, nSat: 2, shed: 'sparkle', wob: 0, wobF: 0, size: 1.05, trail: 0.85, land: 'sparks', spin: 9 },
  dream: { core: bubbleTex, sat: bubbleTex, nSat: 3, shed: 'bubble', wob: 0.16, wobF: 4, size: 1.1, trail: 1.15, land: 'bubble', slow: 1.25 },
  star: { core: starTex, sat: starTex, nSat: 4, shed: 'star', wob: 0, wobF: 0, size: 1.35, trail: 1.6, land: 'star' },
};
const RAINBOW = ['#ffb3c7', '#ffe39b', '#9fe3c8', '#a9c8ff', '#c9b0f0'];
const SHED_COL = { sparkle: '#fff6d8', confetti: null, petal: '#bff0c8', bubble: '#dcd0ff', star: '#e6eeff' };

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

  /** Head of a spell in flight: halo, school-shaped core, little orbiting motes and a glowing ribbon trail. */
  makeHead(cols, school, power) {
    const st = STYLE[school] || STYLE.sparkle, col = new THREE.Color(cols[0]), col2 = new THREE.Color(cols[1] || cols[0]);
    const sz = power * st.size;
    const halo = new THREE.Sprite(spriteMat(glowTex(), col, 0.75)); halo.scale.setScalar(1.25 * sz);
    const head = new THREE.Sprite(spriteMat(glowTex(), col2, 1)); head.scale.setScalar(0.7 * sz);
    const core = new THREE.Sprite(spriteMat(st.core(), new THREE.Color('#fffaf0'), 1)); core.scale.setScalar(0.6 * sz);
    const sats = [];
    const nSat = this.light ? Math.min(2, st.nSat) : st.nSat;
    for (let i = 0; i < nSat; i++) { const m = new THREE.Sprite(spriteMat(st.sat(), new THREE.Color(st.rainbow ? RAINBOW[i % RAINBOW.length] : i % 2 ? cols[0] : '#fffaf0'), 0.95)); m.scale.setScalar(0.24 * sz); sats.push(m); }
    const N = Math.round((this.light ? 10 : 22) * st.trail);
    const pos = new Float32Array(N * 2 * 3), alpha = new Float32Array(N * 2), edge = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { edge[i * 2] = -1; edge[i * 2 + 1] = 1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
    // a glowing ribbon: coloured edges, a near-white hot core down the middle
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uCol: { value: col }, uFade: { value: 1 } },
      vertexShader: 'attribute float alpha; attribute float edge; varying float vA; varying float vE; void main(){ vA = alpha; vE = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uCol; uniform float uFade; varying float vA; varying float vE; void main(){ float e = abs(vE); float soft = 1.0 - smoothstep(0.35, 1.0, e); float hot = 1.0 - smoothstep(0.0, 0.35, e); vec3 c = mix(uCol, vec3(1.0), hot * 0.8); float a = vA * (soft * 0.85 + hot * 0.6) * uFade; gl_FragColor = vec4(c * a, a); }' });
    const trail = new THREE.Mesh(geo, mat); trail.frustumCulled = false;
    this.root.add(trail, halo, head, core, ...sats);
    return { st, school, halo, head, core, sats, trail, geo, pos, alpha, N, hist: [], col, col2, power, width: 0.16 * sz };
  }
  /** Move a head to p (scene units), update its trail, orbiting motes and shed particles. */
  stepHead(o, p, dt, cam, fade = 1) {
    const st = o.st;
    o.halo.position.copy(p); o.head.position.copy(p); o.core.position.copy(p);
    o.core.material.rotation += dt * (st.spin || 4);
    o.head.scale.setScalar((0.7 + Math.sin(o.t * 30) * 0.07) * o.power * st.size);
    o.halo.scale.setScalar((1.25 + Math.sin(o.t * 11) * 0.12) * o.power * st.size);
    for (const m of [o.halo, o.head, o.core]) m.material.opacity = (m === o.halo ? 0.75 : 1) * fade;
    o.sats.forEach((m, i) => {
      const a = o.t * (st.school === 'dream' ? 3 : 7) + (i / o.sats.length) * TAU, r = 0.3 * o.power * st.size;
      m.position.set(p.x + Math.cos(a) * r, p.y + Math.sin(a * 1.3) * r * 0.6, p.z + Math.sin(a) * r);
      m.material.rotation += dt * 5; m.material.opacity = 0.95 * fade;
    });
    o.hist.unshift(p.clone()); if (o.hist.length > o.N) o.hist.length = o.N;
    const toCam = new THREE.Vector3();
    for (let i = 0; i < o.N; i++) {
      const q = o.hist[Math.min(i, o.hist.length - 1)], q2 = o.hist[Math.min(i + 1, o.hist.length - 1)];
      const dir = new THREE.Vector3().subVectors(q, q2); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
      toCam.subVectors(cam.position, q);
      const k = 1 - i / o.N, n = new THREE.Vector3().crossVectors(dir, toCam).normalize().multiplyScalar(o.width * (0.25 + 0.75 * k));
      o.pos.set([q.x + n.x, q.y + n.y, q.z + n.z, q.x - n.x, q.y - n.y, q.z - n.z], i * 6);
      const a = k * k * 0.95; o.alpha[i * 2] = a; o.alpha[i * 2 + 1] = a;
    }
    o.geo.attributes.position.needsUpdate = true; o.geo.attributes.alpha.needsUpdate = true;
    o.trail.material.uniforms.uFade.value = fade;
    if (!this.light && fade > 0.5 && Math.random() < (this.reduced ? 0.25 : 0.7)) {
      const kind = st.shed === 'confetti' ? 'confetti' : st.shed;
      this.g.particles.spawn?.(kind, p.x / W + rand(-0.01, 0.01), p.z / W + rand(-0.01, 0.01), p.y / W, { vx: rand(-0.06, 0.06), vy: rand(-0.06, 0.06), vz: st.shed === 'bubble' ? 0.08 : -0.05, life: rand(0.5, 0.9), color: SHED_COL[st.shed] || RAINBOW[Math.floor(Math.random() * 5)], size: st.shed === 'bubble' ? 0.016 : 0.011 });
    }
  }
  dropHead(o) { for (const k of ['halo', 'head', 'core', 'trail']) if (o[k]) { this.root.remove(o[k]); o[k].material?.dispose?.(); } for (const m of o.sats || []) { this.root.remove(m); m.material.dispose(); } o.geo?.dispose(); }

  /** The spell flies from the caster to where it lands. Calls onHit when it arrives. */
  bolt(from, to, cols, { onHit, power = 1, school = 'sparkle' } = {}) {
    const H = this.makeHead(cols, school, power), st = H.st;
    const a = new THREE.Vector3(from.x * W, from.z * W, from.y * W), b = new THREE.Vector3(to.x * W, to.z * W, to.y * W);
    const d = a.distanceTo(b);
    const side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize();
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, d * (school === 'star' ? 0.45 : 0.32) + 0.6, 0)).add(side.clone().multiplyScalar(d * rand(-0.18, 0.18)));
    const dur = Math.min(1.1, (0.35 + d * 0.06) * (st.slow || 1));
    return this.add({ kind: 'bolt', ...H, a, b, mid, side, t: 0, dur, onHit, done: false });
  }
  /** A spell in flight whose position someone else moves (battle shots): follows get() until it returns null. */
  follow(get, cols, { school = 'sparkle', power = 1 } = {}) {
    const H = this.makeHead(cols, school, power * 0.8);
    return this.add({ kind: 'follow', ...H, get, t: 0, done: false });
  }

  /** Where a spell lands: a flat shimmer ring, a flash, and a few motes that drift up. */
  impact(at, cols, power = 1, school = 'sparkle') {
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
    // a soft shaft of light, a fast shockwave and a burst in the school's own style
    const shaft = new THREE.Sprite(spriteMat(shaftTex(), col2, 0.0)); shaft.center.set(0.5, 0); shaft.position.set(at.x * W, 0.02, at.y * W); this.root.add(shaft);
    const shock = new THREE.Mesh(this.flat, addMat(ringTex(), new THREE.Color('#fffaf0'), 0.8)); shock.position.set(at.x * W, 0.08, at.y * W); shock.scale.setScalar(0.1); this.root.add(shock);
    const P = this.g.particles, st = STYLE[school] || STYLE.sparkle, nb = Math.max(2, Math.round((this.light ? 4 : 10) * Math.min(1, power)));
    try {
      if (st.land === 'confetti') for (const c of RAINBOW) P.burst('confetti', at.x, at.y, at.z, Math.ceil((nb + 4) / 5), { speed: 0.5, color: c });
      else if (st.land === 'petal') { P.burst('petal', at.x, at.y, at.z, nb, { color: '#bff0c8', speed: 0.35 }); P.burst('petal', at.x, at.y, at.z, Math.ceil(nb / 2), { color: '#ffc6d8', speed: 0.3 }); }
      else if (st.land === 'sparks') P.burst('sparkle', at.x, at.y, at.z, nb + 4, { color: '#ffc37a', speed: 0.7 });
      else if (st.land === 'bubble') for (let i = 0; i < nb; i++) P.spawn('bubble', at.x + rand(-0.05, 0.05), at.y + rand(-0.03, 0.03), at.z * 0.6, { vz: rand(0.1, 0.25), vx: rand(-0.04, 0.04), vy: 0, life: rand(1, 1.6), size: rand(0.012, 0.022), color: '#dcd0ff' });
      else if (st.land === 'star') { P.burst('star', at.x, at.y, at.z, nb + 2, { color: '#e6eeff', speed: 0.55 }); P.burst('sparkle', at.x, at.y, at.z, nb, { color: '#a9c8ff', speed: 0.4 }); }
      else P.burst('sparkle', at.x, at.y, at.z, nb, { color: '#fff6d8', speed: 0.45 });
    } catch { /* decoration only */ }
    return this.add({ kind: 'impact', ring, ring2, flash, star, motes, shaft, shock, t: 0, dur: 1.4, power, done: false });
  }

  update(dt) {
    const cam = this.g.renderer.camera;
    for (const o of this.live) {
      o.t += dt;
      if (o.kind === 'charge') this.upCharge(o, dt);
      else if (o.kind === 'bolt') this.upBolt(o, dt, cam);
      else if (o.kind === 'follow') this.upFollow(o, dt, cam);
      else if (o.kind === 'impact') this.upImpact(o, dt);
    }
    const dead = this.live.filter((o) => o.done);
    if (dead.length) {
      for (const o of dead) { if (o.kind === 'bolt' || o.kind === 'follow') { this.dropHead(o); continue; } for (const k of ['circle', 'inner', 'orb', 'twinkle', 'ring', 'ring2', 'flash', 'star', 'shaft', 'shock']) if (o[k]) { this.root.remove(o[k]); o[k].material?.dispose?.(); } }
      for (const o of dead) { if (o.kind === 'bolt' || o.kind === 'follow') continue; for (const m of o.motes || []) { this.root.remove(m); m.material.dispose(); } }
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
    const p = new THREE.Vector3().copy(o.a).multiplyScalar((1 - e) * (1 - e)).add(o.mid.clone().multiplyScalar(2 * (1 - e) * e)).add(o.b.clone().multiplyScalar(e * e));
    if (o.st.wob && !this.reduced) { const w = Math.sin(o.t * o.st.wobF) * o.st.wob * W * 0.1 * Math.sin(t * Math.PI); p.addScaledVector(o.side, w); p.y += Math.cos(o.t * o.st.wobF * 0.7) * w * 0.5; }
    let fade = 1;
    if (t >= 1 && !o.hit) { o.hit = true; o.fadeT = 0; try { o.onHit?.(); } catch (err) { console.warn('spell hit', err); } }
    if (o.hit) { o.fadeT += dt; fade = Math.max(0, 1 - o.fadeT / 0.25); if (fade <= 0) { o.done = true; return; } }
    this.stepHead(o, p, dt, cam, fade);
  }
  upFollow(o, dt, cam) {
    let q = null; try { q = o.get(); } catch { q = null; }
    if (!q && !o.out) { o.out = 0.0001; o.last ||= o.hist[0]; }
    if (o.out) { o.out += dt; const f = Math.max(0, 1 - o.out / 0.2); if (f <= 0 || !o.last) { o.done = true; return; } this.stepHead(o, o.last, dt, cam, f); return; }
    const p = new THREE.Vector3(q.x * W, q.z * W, q.y * W); o.last = p;
    if (o.st.wob && !this.reduced) p.y += Math.sin(o.t * o.st.wobF) * o.st.wob * 0.4;
    this.stepHead(o, p, dt, cam, Math.min(1, o.t / 0.08));
  }
  upImpact(o, dt) {
    const t = o.t / o.dur;
    if (t >= 1) { o.done = true; return; }
    if (o.shaft) { const k = Math.min(1, o.t / 0.12), f = Math.max(0, 1 - o.t / 0.7); o.shaft.material.opacity = 0.75 * k * f; o.shaft.scale.set(0.9 * o.power * (1 - o.t * 0.5), 3.2 * o.power * (0.6 + k * 0.4), 1); }
    if (o.shock) { const r = 1 - Math.pow(1 - Math.min(1, o.t / 0.35), 2); o.shock.scale.setScalar((0.2 + r * 4.2) * o.power); o.shock.material.opacity = 0.85 * (1 - Math.min(1, o.t / 0.4)); }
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

export { canvasTex, glowTex, starTex, ringTex, circleTex, leafTex, bubbleTex, shaftTex, addMat, spriteMat };
