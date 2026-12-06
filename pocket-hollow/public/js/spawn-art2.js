// More procedural item models (veg, clothes, tools, instruments, odds and ends), so nothing common falls back
// to an emoji card. Same conventions as spawn-art.js: about 1 unit tall/wide, base at y = 0, (colour, spec) -> Group.
import * as THREE from 'three';
import { toon, outline } from './render.js';
import { lighten, darken, TAU } from './util.js';

const OL = 0.03, INK = '#2b1d33', WOOD = '#a1673d', METAL = '#c9ccd8';
const geo = new Map();
const G = (k, make) => { if (!geo.has(k)) geo.set(k, make()); return geo.get(k); };
const M = (g, color, ol = OL) => { const m = new THREE.Mesh(g, toon(color)); if (ol) outline(m, ol); return m; };
const sphere = (r, w = 14, h = 10) => G(`s${r},${w}`, () => new THREE.SphereGeometry(r, w, h));
const cyl = (a, b, h, n = 14) => G(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
const box = (x, y, z) => G(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
const cone = (r, h, n = 12) => G(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
const torus = (r, t, arc = TAU) => G(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 20, arc));
const lathe = (k, pts) => G('l' + k, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 16));
const capsule = (r, l) => G(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 6, 12));
const at = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const scl = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
const grp = (...k) => { const g = new THREE.Group(); g.add(...k); return g; };
function face(g, y, z, s = 1) {
  const e = sphere(0.035 * s, 8, 6);
  g.add(at(M(e, INK, 0), -0.09 * s, y, z), at(M(e, INK, 0), 0.09 * s, y, z));
  const bl = sphere(0.04 * s, 8, 6);
  g.add(scl(at(M(bl, '#ff9ec0', 0), -0.16 * s, y - 0.05 * s, z - 0.02), 1, 0.6, 0.4), scl(at(M(bl, '#ff9ec0', 0), 0.16 * s, y - 0.05 * s, z - 0.02), 1, 0.6, 0.4));
}
const handle = (len, col = WOOD, r = 0.04) => M(cyl(r, r, len, 8), col, 0.012);

export const MORE = {
  // ---------- vegetables ----------
  lettuce(c) {   // a round head of overlapping cupped leaves (cabbage, kale, spinach tint it)
    const g = new THREE.Group();
    g.add(at(M(sphere(0.3), lighten(c, 0.25)), 0, 0.32));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, tier = i % 3, r = 0.3 - tier * 0.05;
      const l = M(sphere(0.26, 12, 8), i % 2 ? c : darken(c, 0.08), 0.02);
      l.scale.set(1, 1.05, 0.38); l.rotation.set(-0.5 + tier * 0.15, -a, 0);
      g.add(at(l, Math.sin(a) * r, 0.28 + tier * 0.06, Math.cos(a) * r));
    }
    face(g, 0.36, 0.38, 0.8); return g;
  },
  bulb(c) {   // onion / garlic: a teardrop bulb with a papery tip and roots
    const g = new THREE.Group();
    g.add(at(M(lathe('bulb', [[0, 0.02], [0.2, 0.06], [0.36, 0.22], [0.38, 0.38], [0.28, 0.58], [0.1, 0.74], [0.04, 0.86], [0, 0.88]]), c), 0, 0));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; g.add(at(M(sphere(0.012, 6, 4), darken(c, 0.2), 0), 0, 0.4, 0).translateX(0)); const l = M(cyl(0.008, 0.008, 0.5, 4), darken(c, 0.12), 0); l.rotation.z = 0.15; g.add(at(l, Math.sin(a) * 0.25, 0.4, Math.cos(a) * 0.25)); }
    for (let i = 0; i < 5; i++) { const r = M(cyl(0.008, 0.004, 0.12, 4), '#e8dcc0', 0); r.rotation.z = (i - 2) * 0.35; g.add(at(r, (i - 2) * 0.03, 0.0)); }
    g.add(at(M(cone(0.04, 0.18, 6), lighten(c, 0.2), 0.01), 0, 0.95));
    face(g, 0.3, 0.36, 0.75); return g;
  },
  cuke(c, s) {   // cucumber / courgette / aubergine: a long rounded body lying down with a cap
    const g = new THREE.Group(), egg = /aubergine|eggplant/.test(s?.name || '');
    const b = M(capsule(egg ? 0.22 : 0.16, egg ? 0.35 : 0.6), c); b.rotation.z = Math.PI / 2; if (egg) b.scale.set(1.15, 1, 1.15);
    g.add(at(b, 0, egg ? 0.24 : 0.17));
    const cap = M(cone(egg ? 0.16 : 0.1, 0.14, 6), '#6fae4a', 0.015); cap.rotation.z = -Math.PI / 2; g.add(at(cap, egg ? 0.36 : 0.45, egg ? 0.26 : 0.17));
    g.add(at(rot(M(cyl(0.025, 0.025, 0.1, 6), '#5d8f3a', 0.01), 0, 0, Math.PI / 2), egg ? 0.46 : 0.55, egg ? 0.26 : 0.17));
    if (!egg) for (let i = 0; i < 6; i++) g.add(at(M(sphere(0.018, 6, 4), lighten(c, 0.25), 0), -0.3 + i * 0.12, 0.32, (i % 2 ? 0.05 : -0.05)));
    face(g, egg ? 0.28 : 0.2, egg ? 0.24 : 0.16, 0.7); return g;
  },
  pepper(c) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; const l = M(sphere(0.24, 12, 10), c); l.scale.set(0.85, 1.3, 0.85); g.add(at(l, Math.sin(a) * 0.1, 0.36, Math.cos(a) * 0.1)); }
    g.add(at(M(cyl(0.12, 0.14, 0.06, 8), '#5d8f3a', 0.012), 0, 0.68), at(rot(M(cyl(0.03, 0.035, 0.18, 6), '#5d8f3a', 0.01), 0, 0, 0.3), 0.02, 0.78));
    face(g, 0.38, 0.3, 0.8); return g;
  },
  root(c) {   // radish / beetroot / turnip / parsnip: round root, tapered tail, leafy top
    const g = new THREE.Group();
    g.add(at(M(lathe('root', [[0, 0], [0.03, 0.05], [0.12, 0.18], [0.3, 0.38], [0.33, 0.5], [0.26, 0.64], [0.08, 0.7], [0, 0.7]]), c), 0, 0));
    for (let i = 0; i < 4; i++) { const l = M(sphere(0.12, 10, 8), '#6fbf73', 0.02); l.scale.set(0.5, 1.4, 0.25); l.rotation.set(0, i * 0.8, (i - 1.5) * 0.4); g.add(at(l, (i - 1.5) * 0.05, 0.88)); }
    face(g, 0.46, 0.3, 0.75); return g;
  },
  stalks(c, s) {   // leek / celery / spring onion: a bundle of tall stems
    const g = new THREE.Group(), leek = /leek|spring onion|scallion/.test(s?.name || '');
    for (let i = 0; i < (leek ? 1 : 4); i++) {
      const a = (i / 4) * TAU, x = leek ? 0 : Math.sin(a) * 0.08, z = leek ? 0 : Math.cos(a) * 0.08;
      g.add(at(M(cyl(leek ? 0.13 : 0.06, leek ? 0.14 : 0.07, 0.7, 10), leek ? '#f4f1dc' : c, 0.015), x, 0.35, z));
      const top = M(cyl(leek ? 0.12 : 0.05, leek ? 0.13 : 0.06, 0.4, 10), leek ? c : lighten(c, 0.1), 0.015); top.rotation.z = (i - 1.5) * 0.12; g.add(at(top, x, 0.86, z));
      if (!leek) { const l = M(sphere(0.09, 8, 6), '#7cc77f', 0.015); l.scale.set(1, 0.6, 0.8); g.add(at(l, x, 1.1, z)); }
    }
    if (leek) for (let i = 0; i < 4; i++) { const r = M(cyl(0.006, 0.003, 0.1, 4), '#e8dcc0', 0); r.rotation.z = (i - 1.5) * 0.4; g.add(at(r, (i - 1.5) * 0.03, 0.0)); }
    return g;
  },
  herbs(c) {   // a tied bunch of sprigs
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const tilt = (i - 2) * 0.18, st = M(cyl(0.012, 0.012, 0.6, 4), '#6e8f4a', 0); st.rotation.z = tilt; g.add(at(st, Math.sin(tilt) * -0.3, 0.3));
      for (let j = 0; j < 4; j++) { const l = M(sphere(0.06, 8, 6), j % 2 ? c : darken(c, 0.1), 0.012); l.scale.set(1, 0.4, 0.6); l.rotation.z = j % 2 ? 0.8 : -0.8; g.add(at(l, Math.sin(tilt) * -(0.32 + j * 0.1) + (j % 2 ? 0.05 : -0.05), 0.32 + j * 0.1)); }
    }
    g.add(at(M(cyl(0.06, 0.06, 0.05, 10), '#ff9ec0', 0.01), 0, 0.2));
    return g;
  },
  truffle(c) { const g = new THREE.Group(); const b = M(sphere(0.32, 10, 8), c); b.scale.set(1, 0.8, 0.9); g.add(at(b, 0, 0.26)); for (let i = 0; i < 9; i++) { const a = i * 2.4; g.add(at(M(sphere(0.06, 6, 4), darken(c, 0.15), 0), Math.cos(a) * 0.25, 0.26 + Math.sin(i) * 0.15, Math.sin(a) * 0.25)); } face(g, 0.28, 0.28, 0.8); return g; },
  petal(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const p = M(sphere(0.24, 12, 8), i ? lighten(c, 0.15 * i) : c, 0.015); p.scale.set(0.7, 0.12, 1); p.rotation.set(0.15, i * 0.5, 0.1 * i); g.add(at(p, i * 0.06, 0.05 + i * 0.03)); } return g; },
  // ---------- food ----------
  butter(c) { const g = grp(at(M(box(0.7, 0.06, 0.45), '#fff6f0', 0.015), 0, 0.03)); g.add(at(M(box(0.5, 0.26, 0.3), c), 0, 0.19)); const p = M(box(0.16, 0.05, 0.14), lighten(c, 0.2), 0.01); g.add(at(p, 0.08, 0.34)); face(g, 0.2, 0.16, 0.7); return g; },
  sausage(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = M(capsule(0.09, 0.4), c); s.rotation.z = Math.PI / 2 + (i - 1) * 0.1; g.add(at(s, 0, 0.09 + i * 0.13, (i - 1) * 0.05)); } return g; },
  bacon(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Group(); for (let j = 0; j < 5; j++) { const b = M(box(0.16, 0.03, 0.18), j % 2 ? '#fff1dc' : c, 0.01); b.rotation.z = Math.sin(j * 1.6) * 0.3; s.add(at(b, -0.32 + j * 0.16, Math.sin(j * 1.6) * 0.03)); } s.rotation.y = i * 0.4; g.add(at(s, 0, 0.04 + i * 0.04)); } return g; },
  noodles(c, s) {   // pasta / spaghetti / ramen / curry / porridge / cereal / yogurt: a bowl with what's in it
    const g = new THREE.Group(), n = s?.name || '';
    g.add(at(M(lathe('nbowl', [[0, 0], [0.26, 0], [0.44, 0.16], [0.5, 0.4], [0.46, 0.4], [0.42, 0.2], [0.24, 0.06], [0, 0.06]]), '#fff6f0'), 0, 0));
    const top = M(sphere(0.43, 16, 8), c, 0.015); top.scale.y = 0.28; g.add(at(top, 0, 0.38));
    if (/pasta|spaghetti|noodle|ramen/.test(n)) for (let i = 0; i < 6; i++) { const t = M(torus(0.08 + i * 0.03, 0.018), lighten(c, 0.1), 0); t.rotation.x = Math.PI / 2 + Math.sin(i) * 0.3; g.add(at(t, Math.sin(i) * 0.08, 0.44 + i * 0.01, Math.cos(i) * 0.06)); }
    else if (/cereal|muesli|granola/.test(n)) for (let i = 0; i < 10; i++) g.add(at(M(torus(0.04, 0.016), pick3(i), 0), Math.cos(i * 2.3) * 0.26, 0.47, Math.sin(i * 2.3) * 0.26));
    else if (/porridge|oat|yogurt|yoghurt/.test(n)) for (let i = 0; i < 4; i++) g.add(at(M(sphere(0.05, 8, 6), ['#ff6b8a', '#5b6fd6', '#ffd54f'][i % 3], 0.01), Math.cos(i * 1.6) * 0.16, 0.48, Math.sin(i * 1.6) * 0.16));
    else for (let i = 0; i < 5; i++) g.add(at(M(sphere(0.06, 8, 6), darken(c, 0.2), 0.01), Math.cos(i * 1.3) * 0.2, 0.47, Math.sin(i * 1.3) * 0.2));
    if (/ramen|curry|soup|stew/.test(n)) for (const x of [-0.05, 0.05]) { const ch = M(cyl(0.012, 0.012, 0.8, 4), WOOD, 0); ch.rotation.z = 0.6; g.add(at(ch, 0.25 + x, 0.65, 0.05)); }
    return g;
  },
  bar(c, s) {   // brownie / fudge / crackers / gum / chocolate-ish squares on a little stack
    const g = new THREE.Group(), n = s?.name || '', crack = /cracker|crispbread/.test(n);
    for (let i = 0; i < 3; i++) { const b = M(box(crack ? 0.5 : 0.4, crack ? 0.05 : 0.2, crack ? 0.5 : 0.4), c, 0.015); b.rotation.y = i * 0.35; g.add(at(b, 0, (crack ? 0.03 : 0.1) + i * (crack ? 0.06 : 0.21))); if (crack) for (let j = 0; j < 4; j++) g.add(at(M(sphere(0.015, 4, 4), darken(c, 0.25), 0), (j % 2 - 0.5) * 0.2, 0.06 + i * 0.06, (j > 1 ? 0.1 : -0.1))); }
    if (!crack) g.add(at(M(box(0.3, 0.03, 0.3), lighten(c, 0.25), 0), 0, 0.64));
    return g;
  },
  // ---------- clothes ----------
  dress(c, s) {   // dress / skirt / tutu on a little hanger
    const g = new THREE.Group(), n = s?.name || '';
    g.add(at(M(torus(0.13, 0.015, Math.PI), METAL, 0), 0, 1.02), at(rot(M(cyl(0.012, 0.012, 0.6, 4), WOOD, 0), 0, 0, Math.PI / 2), 0, 0.9));
    g.add(at(M(cyl(0.18, 0.22, 0.3, 12), c), 0, 0.72));
    g.add(at(M(cone(0.5, 0.62, 16), /tutu/.test(n) ? lighten(c, 0.3) : c), 0, 0.28));
    g.add(at(M(torus(0.2, 0.03), lighten(c, 0.3), 0.01), 0, 0.58).rotateX(Math.PI / 2));
    for (let i = 0; i < 3; i++) g.add(at(M(sphere(0.03, 6, 4), '#fff6f0', 0), 0, 0.82 - i * 0.08, 0.2));
    return g;
  },
  shirt(c, s) {   // shirt / jumper / hoodie / coat / apron, laid out flat and a bit puffy
    const g = new THREE.Group(), n = s?.name || '', apron = /apron/.test(n), long = /coat|raincoat|robe|gown/.test(n);
    if (apron) {
      g.add(at(M(box(0.62, 0.7, 0.06), c), 0, 0.42), at(M(box(0.36, 0.26, 0.07), c), 0, 0.88));
      g.add(at(M(box(0.3, 0.16, 0.08), lighten(c, 0.2), 0.01), 0, 0.36), at(M(torus(0.2, 0.015, Math.PI), '#fff6f0', 0), 0, 1.01));
      for (const sx of [-1, 1]) g.add(at(rot(M(cyl(0.015, 0.015, 0.4, 4), '#fff6f0', 0), 0, 0, sx * 1.2), sx * 0.45, 0.6));
      return g;
    }
    const H = long ? 0.95 : 0.65;
    g.add(at(M(box(0.6, H, 0.18), c), 0, H / 2 + 0.05));
    for (const sx of [-1, 1]) { const sl = M(capsule(0.1, 0.38), c); sl.rotation.z = sx * 0.5; g.add(at(sl, sx * 0.42, H - 0.12)); g.add(at(M(cyl(0.1, 0.1, 0.06, 10), darken(c, 0.12), 0.01), sx * 0.55, H - 0.35).rotateZ(sx * 0.5)); }
    if (/hood/.test(n)) { const h = M(sphere(0.2, 12, 8), darken(c, 0.06)); h.scale.set(1.1, 0.8, 0.6); g.add(at(h, 0, H + 0.08, -0.05)); }
    else g.add(at(M(torus(0.11, 0.035), lighten(c, 0.25), 0.01), 0, H + 0.05).rotateX(Math.PI / 2));
    if (/jumper|sweater|cardigan|knit/.test(n)) for (let i = 0; i < 3; i++) g.add(at(M(box(0.6, 0.04, 0.19), lighten(c, 0.3), 0), 0, 0.2 + i * 0.16));
    else for (let i = 0; i < (long ? 4 : 3); i++) g.add(at(M(sphere(0.028, 6, 4), '#fff6f0', 0), 0, H - 0.1 - i * 0.16, 0.1));
    return g;
  },
  shoe(c) {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) {
      const s = new THREE.Group();
      s.add(at(M(box(0.2, 0.06, 0.46), '#fff6f0', 0.012), 0, 0.03));
      const b = M(sphere(0.18, 12, 8), c); b.scale.set(0.95, 0.65, 1.35); s.add(at(b, 0, 0.13, 0.03));
      s.add(at(M(cyl(0.08, 0.08, 0.05, 10), darken(c, 0.25), 0), 0, 0.23, -0.05));
      s.add(at(rot(M(torus(0.04, 0.01), '#fff6f0', 0), Math.PI / 2, 0, 0), 0, 0.24, 0.06));
      s.rotation.y = sx * 0.12; g.add(at(s, sx * 0.14, 0, 0));
    }
    return g;
  },
  wardrobe(c) {
    const g = new THREE.Group();
    g.add(at(M(box(0.8, 1.3, 0.45), c), 0, 0.7), at(M(box(0.9, 0.08, 0.5), darken(c, 0.15), 0.015), 0, 1.38));
    g.add(at(M(box(0.02, 1.1, 0.02), darken(c, 0.3), 0), 0, 0.72, 0.23));
    for (const sx of [-1, 1]) { g.add(at(M(box(0.33, 1.05, 0.02), lighten(c, 0.12), 0.01), sx * 0.19, 0.72, 0.235)); g.add(at(M(sphere(0.03, 6, 4), '#ffe39b', 0.01), sx * 0.05, 0.75, 0.26)); }
    for (const sx of [-1, 1]) g.add(at(M(cyl(0.04, 0.04, 0.1, 6), darken(c, 0.2), 0.01), sx * 0.33, 0.04, 0));
    const moon = M(torus(0.07, 0.015, Math.PI * 1.3), '#ffe39b', 0); g.add(at(moon, 0, 1.2, 0.24));
    return g;
  },
  // ---------- tools ----------
  spade(c, s) {
    const g = new THREE.Group(), rake = /rake/.test(s?.name || ''), trowel = /trowel/.test(s?.name || '');
    const L = trowel ? 0.4 : 1.0;
    g.add(at(handle(L), 0, L / 2 + (trowel ? 0.3 : 0.35)));
    if (!trowel) g.add(at(rot(M(torus(0.07, 0.02, Math.PI), c, 0.01), 0, 0, Math.PI), 0, L + 0.4));
    if (rake) { g.add(at(M(box(0.6, 0.05, 0.05), METAL, 0.01), 0, 0.33)); for (let i = 0; i < 7; i++) g.add(at(M(cyl(0.012, 0.012, 0.16, 4), METAL, 0), -0.27 + i * 0.09, 0.24)); }
    else { const bl = M(box(trowel ? 0.18 : 0.32, trowel ? 0.28 : 0.38, 0.03), METAL, 0.012); g.add(at(bl, 0, trowel ? 0.16 : 0.19)); g.add(at(M(cyl(0.05, 0.05, 0.08, 8), c, 0.01), 0, trowel ? 0.32 : 0.4)); }
    g.rotation.z = 0.25; return g;
  },
  hammer(c) { const g = new THREE.Group(); g.add(at(handle(0.7, c, 0.045), 0, 0.35)); const h = M(box(0.42, 0.16, 0.16), METAL); g.add(at(h, 0, 0.74)); const claw = M(cone(0.07, 0.16, 4), METAL, 0.01); claw.rotation.z = -Math.PI / 2; g.add(at(claw, 0.29, 0.75)); g.rotation.z = 1.25; g.position.y = 0.06; return grp(g); },
  saw(c) { const g = new THREE.Group(); const b = M(box(0.85, 0.24, 0.02), METAL, 0.01); g.add(at(b, 0.1, 0.12)); for (let i = 0; i < 12; i++) g.add(at(rot(M(cone(0.025, 0.05, 3), METAL, 0), 0, 0, Math.PI), -0.28 + i * 0.07, -0.01)); g.add(at(M(box(0.24, 0.3, 0.08), c, 0.015), -0.42, 0.2)); g.add(at(M(box(0.1, 0.14, 0.1), lighten(c, 0.6), 0), -0.42, 0.2)); g.position.y = 0.05; return grp(g); },
  wrench(c) { const g = new THREE.Group(); g.add(at(rot(M(cyl(0.05, 0.05, 0.7, 8), c), 0, 0, Math.PI / 2), 0, 0.06)); const h = M(torus(0.1, 0.04, Math.PI * 1.5), c); g.add(at(h, 0.4, 0.06).rotateX(Math.PI / 2)); return g; },
  scissors(c) {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) { const bl = M(box(0.55, 0.06, 0.02), METAL, 0.01); bl.rotation.y = sx * 0.2; g.add(at(bl, 0.22, 0.05 + (sx > 0 ? 0.02 : 0))); g.add(at(rot(M(torus(0.09, 0.03), c, 0.01), Math.PI / 2, 0, 0), -0.12, 0.04 + (sx > 0 ? 0.03 : 0), sx * 0.1)); }
    g.add(at(M(sphere(0.03, 6, 4), '#ffe39b', 0), 0, 0.09)); return g;
  },
  spool(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.26, 0.26, 0.06, 14), WOOD, 0.01), 0, 0.03), at(M(cyl(0.2, 0.2, 0.42, 14), c), 0, 0.27), at(M(cyl(0.26, 0.26, 0.06, 14), WOOD, 0.01), 0, 0.51)); for (let i = 0; i < 5; i++) g.add(at(M(torus(0.205, 0.008), lighten(c, 0.2), 0), 0, 0.12 + i * 0.07).rotateX(Math.PI / 2)); const tail = M(cyl(0.008, 0.008, 0.4, 4), c, 0); tail.rotation.z = 1.2; g.add(at(tail, 0.34, 0.12)); return g; },
  mop(c, s) {
    const g = new THREE.Group(), duster = /duster/.test(s?.name || '');
    g.add(at(handle(duster ? 0.5 : 1.0, c, 0.03), 0, duster ? 0.25 : 0.62));
    if (duster) { for (let i = 0; i < 10; i++) { const f = M(sphere(0.08, 6, 4), ['#ffb3c7', '#c9b0f0', '#ffe39b'][i % 3], 0); f.scale.set(0.5, 1.6, 0.5); f.rotation.z = (i - 5) * 0.25; g.add(at(f, Math.sin(i) * 0.06, 0.6 + Math.cos(i) * 0.05, Math.cos(i * 2) * 0.06)); } }
    else { g.add(at(M(cyl(0.08, 0.08, 0.08, 8), '#9e9aa8', 0.01), 0, 0.14)); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, st = M(capsule(0.03, 0.14), '#fff1dc', 0); st.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); g.add(at(st, Math.sin(a) * 0.07, 0.06, Math.cos(a) * 0.07)); } }
    return g;
  },
  easel(c) {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) { const l = M(cyl(0.025, 0.03, 1.3, 6), WOOD, 0.01); l.rotation.z = sx * 0.18; g.add(at(l, sx * 0.2, 0.64, 0.05)); }
    const back = M(cyl(0.025, 0.03, 1.2, 6), WOOD, 0.01); back.rotation.x = -0.4; g.add(at(back, 0, 0.6, -0.22));
    g.add(at(M(box(0.6, 0.04, 0.08), WOOD, 0.01), 0, 0.5, 0.08));
    const canvas = M(box(0.56, 0.46, 0.03), '#fff6f0', 0.015); canvas.rotation.x = -0.12; g.add(at(canvas, 0, 0.78, 0.1));
    for (let i = 0; i < 3; i++) { const d = M(sphere(0.06, 8, 6), [c, '#9fe3c8', '#ffe39b'][i], 0); d.scale.z = 0.2; g.add(at(d, -0.12 + i * 0.12, 0.76 + (i % 2) * 0.08, 0.12)); }
    return g;
  },
  scooter(c) {
    const g = new THREE.Group();
    g.add(at(M(box(0.75, 0.05, 0.18), c), 0, 0.1));
    for (const x of [-0.34, 0.34]) g.add(at(rot(M(cyl(0.08, 0.08, 0.06, 12), INK, 0.01), Math.PI / 2, 0, 0), x, 0.08));
    const st = M(cyl(0.025, 0.025, 0.8, 6), METAL, 0.01); st.rotation.z = -0.15; g.add(at(st, 0.4, 0.48));
    g.add(at(rot(M(cyl(0.025, 0.025, 0.36, 6), METAL, 0.01), Math.PI / 2, 0, 0), 0.46, 0.88));
    for (const z of [-0.18, 0.18]) g.add(at(rot(M(cyl(0.04, 0.04, 0.1, 6), lighten(c, 0.3), 0), Math.PI / 2, 0, 0), 0.46, 0.88, z));
    return g;
  },
  pan(c) { const g = new THREE.Group(); g.add(at(M(lathe('fpan', [[0, 0], [0.34, 0], [0.4, 0.12], [0.37, 0.12], [0.32, 0.03], [0, 0.03]]), c), 0, 0)); g.add(at(M(cyl(0.33, 0.33, 0.01, 18), '#fff6f0', 0), 0, 0.04)); g.add(at(M(sphere(0.09, 10, 6), '#ffd54f', 0), 0, 0.05)); g.add(at(rot(M(cyl(0.035, 0.04, 0.45, 8), WOOD, 0.012), 0, 0, Math.PI / 2 - 0.15), 0.6, 0.1)); return g; },
  // ---------- instruments ----------
  xylophone(c) {
    const g = new THREE.Group(); const cols = ['#ff6b8a', '#ffa53d', '#ffe066', '#9ad66b', '#5bc8d6', '#7a8cff', '#c9b0f0'];
    for (const z of [-0.18, 0.18]) g.add(at(M(box(0.9, 0.08, 0.06), WOOD, 0.012), 0, 0.12, z));
    for (let i = 0; i < 7; i++) g.add(at(M(box(0.1, 0.05, 0.5 - i * 0.03), cols[i], 0.01), -0.36 + i * 0.12, 0.18));
    for (let i = 0; i < 2; i++) { const m = M(cyl(0.012, 0.012, 0.5, 4), WOOD, 0); m.rotation.set(0.3, 0, 1.3 + i * 0.2); g.add(at(m, 0.1 + i * 0.1, 0.3, 0.35)); g.add(at(M(sphere(0.04, 8, 6), '#fff6f0', 0.01), -0.12 + i * 0.1, 0.36, 0.4)); }
    return g;
  },
  maracas(c) { const g = new THREE.Group(); for (const sx of [-1, 1]) { const m = new THREE.Group(); const h = M(sphere(0.18, 12, 10), sx > 0 ? c : lighten(c, 0.2)); h.scale.y = 1.15; m.add(at(h, 0, 0.5)); m.add(at(M(torus(0.18, 0.02), '#ffe39b', 0), 0, 0.5).rotateX(Math.PI / 2)); m.add(at(handle(0.36, WOOD, 0.035), 0, 0.2)); m.rotation.z = sx * 0.3; g.add(at(m, sx * 0.16, 0)); } return g; },
  triangle(c) {
    const g = new THREE.Group(), r = 0.36;
    for (let i = 0; i < 3; i++) { if (i === 2) continue; const a1 = (i / 3) * TAU + Math.PI / 2, a2 = ((i + 1) / 3) * TAU + Math.PI / 2; const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r, x2 = Math.cos(a2) * r, y2 = Math.sin(a2) * r; const L = Math.hypot(x2 - x1, y2 - y1); const bar = M(cyl(0.02, 0.02, L, 6), METAL, 0.008); bar.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; g.add(at(bar, (x1 + x2) / 2, 0.5 + (y1 + y2) / 2)); }
    const a1 = (2 / 3) * TAU + Math.PI / 2, a0 = Math.PI / 2; const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r; const bar = M(cyl(0.02, 0.02, Math.hypot(x1, y1 - r) * 0.85, 6), METAL, 0.008); bar.rotation.z = Math.atan2(r - y1, -x1) - Math.PI / 2; g.add(at(bar, x1 * 0.55, 0.5 + (y1 + r) / 2 - 0.02));
    g.add(at(M(cyl(0.006, 0.006, 0.2, 4), c, 0), 0, 0.96)); const st = M(cyl(0.012, 0.012, 0.5, 4), METAL, 0.006); st.rotation.z = 0.7; g.add(at(st, 0.3, 0.3)); void a0; return g;
  },
  accordion(c) {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) { g.add(at(M(box(0.16, 0.5, 0.34), sx > 0 ? c : lighten(c, 0.15)), sx * 0.34, 0.3)); for (let i = 0; i < 6; i++) g.add(at(M(sphere(0.02, 6, 4), '#fff6f0', 0), sx * 0.34, 0.15 + (i % 3) * 0.12, 0.18 + (i > 2 ? 0.0 : 0))); }
    for (let i = 0; i < 7; i++) g.add(at(M(box(0.06, 0.46, 0.32), i % 2 ? '#fff1dc' : darken(c, 0.15), 0.008), -0.21 + i * 0.07, 0.3));
    for (let i = 0; i < 6; i++) g.add(at(M(box(0.12, 0.03, 0.06), i % 2 ? INK : '#fff6f0', 0), -0.34, 0.12 + i * 0.07, 0.19));
    return g;
  },
};
function pick3(i) { return ['#ffd54f', '#ff8a65', '#c98d4e'][i % 3]; }

/** Catalogue shape names that should use these builders (and a few names that map to existing ones). */
export const MORE_ALIAS = { cabbage: 'lettuce', onion: 'bulb', garlic: 'bulb', cucumber: 'cuke', eggplant: 'cuke', radish: 'root', leek: 'stalks', bowlfood: 'noodles', garment: 'shirt', apron: 'shirt', shovel: 'spade', rake: 'spade', duster: 'mop', thread: 'spool', squirrel: 'critter', banjo: 'guitar', sax: 'bell', bracelet: 'ring', purse: 'bag', magnify: 'magnifier' };
