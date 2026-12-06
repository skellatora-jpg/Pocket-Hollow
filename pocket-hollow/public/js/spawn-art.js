// Procedural 3D art for spawned items: ~40 small toon base shapes, tinted per item, plus an emoji
// billboard fallback. Every shape is built about 1 unit tall/wide with its base at y = 0, then scaled
// by item size. Shared geometries are cached; materials come from the toon cache in render.js.
import * as THREE from 'three';
import { toon, outline, canvasTex } from './render.js';
import { lighten, darken, TAU } from './util.js';
import { MORE, MORE_ALIAS } from './spawn-art2.js';

const OL = 0.03;
const geoCache = new Map();
const G = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
const M = (geo, color, ol = OL, opts) => { const m = new THREE.Mesh(geo, toon(color, opts)); if (ol) outline(m, ol); return m; };
const sphere = (r = 0.5, w = 16, h = 12) => G(`s${r}${w}`, () => new THREE.SphereGeometry(r, w, h));
const cyl = (rt, rb, h, n = 18) => G(`c${rt},${rb},${h},${n}`, () => new THREE.CylinderGeometry(rt, rb, h, n));
const box = (x, y, z) => G(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
const cone = (r, h, n = 16) => G(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
const hemi = (r) => G(`h${r}`, () => new THREE.SphereGeometry(r, 18, 10, 0, TAU, 0, Math.PI / 2));
const torus = (r, t, arc = TAU) => G(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 24, arc));
const lathe = (key, pts) => G('l' + key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20));
const at = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const INK = '#2b1d33';
const glow = (color) => ({ emissive: color, emissiveIntensity: 0.55 });

function extrude(key, shape, depth = 0.22) {
  return G('x' + key, () => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });
}
function starShape(r1 = 0.5, r2 = 0.24, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU + Math.PI / 2, r = i % 2 ? r2 : r1; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return s;
}
function heartShape() {
  const s = new THREE.Shape(); s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.1, -0.3, -0.5, -0.05, -0.5, 0.16); s.bezierCurveTo(-0.5, 0.42, -0.16, 0.5, 0, 0.3);
  s.bezierCurveTo(0.16, 0.5, 0.5, 0.42, 0.5, 0.16); s.bezierCurveTo(0.5, -0.05, 0.1, -0.3, 0, -0.42);
  return s;
}
function moonShape() {
  const s = new THREE.Shape(); s.absarc(0, 0, 0.5, 0.967, TAU - 0.967, false);
  s.absarc(0.2, 0, 0.42, -1.37, 1.37, true);
  return s;
}

/** Tiny kawaii face on the +z side. */
function face(g, y, z, s = 1, x = 0) {
  const eye = sphere(0.035 * s, 8, 6);
  g.add(at(M(eye, INK, 0), x - 0.09 * s, y, z), at(M(eye, INK, 0), x + 0.09 * s, y, z));
  const bl = sphere(0.04 * s, 8, 6);
  const b1 = at(M(bl, '#ff9ec0', 0), x - 0.16 * s, y - 0.05 * s, z - 0.02); const b2 = at(M(bl, '#ff9ec0', 0), x + 0.16 * s, y - 0.05 * s, z - 0.02);
  b1.scale.set(1, 0.6, 0.4); b2.scale.set(1, 0.6, 0.4); g.add(b1, b2);
}
const leafOn = (g, x, y, z, col = '#7cc77f', rot = 0.6) => { const l = M(sphere(0.12, 10, 8), col, 0.02); l.scale.set(1, 0.35, 0.55); l.rotation.z = rot; g.add(at(l, x, y, z)); };

// ---------------- builders: (color, spec) -> Group ----------------
const B = {
  ball(c, s) {
    const g = new THREE.Group(); g.add(at(M(sphere(), c), 0, 0.5));
    const band = M(torus(0.5, 0.05), lighten(c, 0.6), 0); band.rotation.x = Math.PI / 2.4; g.add(at(band, 0, 0.5));
    if (/football|soccer/.test(s.key)) for (let i = 0; i < 5; i++) { const p = M(sphere(0.1, 6, 4), INK, 0); const a = (i / 5) * TAU; p.position.set(Math.cos(a) * 0.48 * 0.8, 0.5 + Math.sin(a) * 0.3, Math.sin(a) * 0.48 * 0.6 + 0.1); g.add(p); }
    return g;
  },
  cube(c) { const g = new THREE.Group(); const m = M(box(0.8, 0.8, 0.8), c); g.add(at(m, 0, 0.4)); const t = M(box(0.5, 0.08, 0.5), lighten(c, 0.4), 0); g.add(at(t, 0, 0.82)); return g; },
  fruit(c, s) {
    const g = new THREE.Group(); const b = M(sphere(0.46), c); b.scale.y = 0.92; g.add(at(b, 0, 0.44));
    g.add(at(M(cyl(0.03, 0.04, 0.2, 6), '#8d6e63', 0.015), 0, 0.92)); leafOn(g, 0.1, 0.92, 0, '#7cc77f', 0.5);
    if (s.tags.category === 'food') face(g, 0.48, 0.44); return g;
  },
  pear(c) { const g = new THREE.Group(); g.add(at(M(lathe('pear', [[0, 0], [0.32, 0.06], [0.44, 0.3], [0.34, 0.56], [0.2, 0.76], [0.12, 0.9], [0, 0.92]]), c), 0, 0)); g.add(at(M(cyl(0.03, 0.03, 0.14, 6), '#8d6e63', 0.015), 0, 0.98)); leafOn(g, 0.1, 0.98, 0); face(g, 0.34, 0.42); return g; },
  banana(c) { const g = new THREE.Group(); const m = M(torus(0.42, 0.13, Math.PI * 0.9), c); m.rotation.z = Math.PI * 1.05; g.add(at(m, 0, 0.56)); return g; },
  berry(c) { const g = new THREE.Group(); g.add(at(M(lathe('berry', [[0, 0], [0.16, 0.05], [0.36, 0.3], [0.42, 0.55], [0.32, 0.72], [0, 0.76]]), c), 0, 0)); for (let i = 0; i < 4; i++) leafOn(g, Math.cos(i * 1.57) * 0.14, 0.78, Math.sin(i * 1.57) * 0.14, '#6fbf73', 0); face(g, 0.4, 0.38); return g; },
  cherry(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.25), c), -0.2, 0.25), at(M(sphere(0.25), c), 0.2, 0.22)); const st = M(torus(0.32, 0.025, Math.PI * 0.8), '#6f8a4a', 0.01); st.rotation.z = Math.PI * 0.1; g.add(at(st, 0, 0.42)); leafOn(g, 0.05, 0.78, 0); return g; },
  grapes(c) { const g = new THREE.Group(); const rows = [[3, 0.75], [3, 0.55], [2, 0.35], [1, 0.16]]; for (const [n, y] of rows) for (let i = 0; i < n; i++) g.add(at(M(sphere(0.15, 10, 8), c, 0.015), (i - (n - 1) / 2) * 0.26, y, (i % 2) * 0.08)); leafOn(g, 0.1, 0.94, 0); return g; },
  melon(c) { const g = new THREE.Group(); const m = M(sphere(0.5), c); m.scale.set(1.15, 0.85, 1); g.add(at(m, 0, 0.43)); for (let i = 0; i < 6; i++) { const r = M(torus(0.5, 0.025, Math.PI), darken(c, 0.25), 0); r.rotation.y = (i / 6) * Math.PI; r.scale.set(1.15, 0.85, 1); g.add(at(r, 0, 0.43)); } return g; },
  pineapple(c) { const g = new THREE.Group(); const b = M(sphere(0.36), c); b.scale.y = 1.3; g.add(at(b, 0, 0.46)); for (let i = 0; i < 5; i++) { const l = M(cone(0.08, 0.42, 6), '#6fbf73', 0.015); l.rotation.set(Math.cos(i * 1.25) * 0.5, 0, Math.sin(i * 1.25) * 0.5); g.add(at(l, 0, 1.0)); } face(g, 0.5, 0.36); return g; },
  carrot(c) { const g = new THREE.Group(); const b = M(cone(0.22, 0.9, 12), c); b.rotation.z = Math.PI; b.rotation.x = 0; g.add(at(b, 0, 0.5)); for (let i = -1; i <= 1; i++) leafOn(g, i * 0.07, 1.0, 0, '#7cc77f', 1.2 + i * 0.4); g.rotation.z = 1.2; g.position.y = 0; const w = new THREE.Group(); g.position.set(-0.1, 0.25, 0); w.add(g); return w; },
  corn(c) { const g = new THREE.Group(); const b = M(sphere(0.28), c); b.scale.y = 1.7; g.add(at(b, 0, 0.5)); for (const s of [-1, 1]) { const l = M(sphere(0.2), '#9ad66b', 0.015); l.scale.set(0.5, 1.8, 0.3); l.rotation.z = s * 0.35; g.add(at(l, s * 0.2, 0.36)); } return g; },
  pumpkin(c, s) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = M(sphere(0.3), i % 2 ? c : darken(c, 0.08), 0.02); p.scale.set(0.9, 1, 1.3); p.position.set(Math.cos(i * 1.05) * 0.2, 0.36, Math.sin(i * 1.05) * 0.2); p.rotation.y = -i * 1.05; g.add(p); } g.add(at(M(cyl(0.05, 0.07, 0.2, 6), '#6f8a4a', 0.015), 0, 0.74)); if (s.tags.scary || /lantern|jack/.test(s.key)) { const e = M(cone(0.07, 0.1, 3), '#ffe39b', 0, glow('#ffb347')); g.add(at(e, -0.12, 0.42, 0.48), at(e.clone(), 0.12, 0.42, 0.48)); } else face(g, 0.4, 0.5); return g; },
  loaf(c) { const g = new THREE.Group(); const b = M(box(0.9, 0.42, 0.55), c); g.add(at(b, 0, 0.21)); const t = M(cyl(0.28, 0.28, 0.9, 16), c); t.rotation.z = Math.PI / 2; t.scale.set(1, 1, 1); g.add(at(t, 0, 0.42)); face(g, 0.36, 0.3); return g; },
  wedge(c, s) { const g = new THREE.Group(); const m = M(cyl(0.55, 0.55, 0.32, 3), c); m.rotation.y = Math.PI / 6; m.scale.z = 0.7; g.add(at(m, 0, 0.16)); if (/pizza/.test(s.key)) for (let i = 0; i < 3; i++) g.add(at(M(cyl(0.07, 0.07, 0.04, 10), '#e0394f', 0), (i - 1) * 0.16, 0.34, (i % 2) * 0.1)); return g; },
  egg(c) { const g = new THREE.Group(); g.add(at(M(lathe('egg', [[0, 0], [0.3, 0.06], [0.4, 0.32], [0.34, 0.62], [0.18, 0.84], [0, 0.88]]), c), 0, 0)); face(g, 0.36, 0.38); return g; },
  stack(c) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(at(M(cyl(0.45, 0.45, 0.14, 20), c, 0.02), 0, 0.08 + i * 0.15)); g.add(at(M(box(0.22, 0.08, 0.22), '#fff1b0', 0.015), 0, 0.68)); const sy = M(sphere(0.46), '#c98d4e', 0); sy.scale.y = 0.06; g.add(at(sy, 0, 0.62)); return g; },
  disc(c, s) { const g = new THREE.Group(); const big = s.tags.size === 'large' || s.tags.size === 'medium'; g.add(at(M(cyl(0.5, 0.5, big ? 0.08 : 0.16, 24), c), 0, big ? 0.04 : 0.08)); if (s.tags.edible) for (let i = 0; i < 5; i++) g.add(at(M(sphere(0.04, 6, 4), darken(c, 0.4), 0), Math.cos(i * 1.3) * 0.25, 0.17, Math.sin(i * 1.3) * 0.25)); return g; },
  ring(c) { const g = new THREE.Group(); const m = M(torus(0.32, 0.16), c); m.rotation.x = Math.PI / 2; g.add(at(m, 0, 0.17)); const f = M(torus(0.32, 0.12), lighten(c, 0.4), 0); f.rotation.x = Math.PI / 2; g.add(at(f, 0, 0.22)); return g; },
  cake(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.48, 0.48, 0.34, 24), c), 0, 0.17), at(M(cyl(0.36, 0.36, 0.26, 24), lighten(c, 0.3)), 0, 0.47)); const fr = M(torus(0.36, 0.05), '#fff6f0', 0); fr.rotation.x = Math.PI / 2; g.add(at(fr, 0, 0.6)); g.add(at(M(sphere(0.08), '#e0394f', 0.015), 0, 0.7)); face(g, 0.18, 0.49); return g; },
  cupcake(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.34, 0.25, 0.4, 14), '#ffe0b0'), 0, 0.2)); const f = M(sphere(0.38), c); f.scale.y = 0.75; g.add(at(f, 0, 0.5)); g.add(at(M(sphere(0.07), '#e0394f', 0.015), 0, 0.8)); face(g, 0.2, 0.31); return g; },
  pie(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.5, 0.42, 0.26, 22), '#e0b27a'), 0, 0.13)); g.add(at(M(cyl(0.44, 0.44, 0.05, 22), c, 0), 0, 0.27)); for (let i = -1; i <= 1; i++) { const st = M(box(0.86, 0.04, 0.06), '#f2c27a', 0); g.add(at(st, 0, 0.3, i * 0.2)); const st2 = st.clone(); st2.rotation.y = Math.PI / 2; st2.position.set(i * 0.2, 0.31, 0); g.add(st2); } return g; },
  icecream(c) { const g = new THREE.Group(); const k = M(cone(0.24, 0.6, 14), '#e8b45e'); k.rotation.x = Math.PI; g.add(at(k, 0, 0.3)); g.add(at(M(sphere(0.27), c), 0, 0.7)); g.add(at(M(sphere(0.06), '#e0394f', 0.015), 0, 0.98)); face(g, 0.72, 0.26); return g; },
  lollipop(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.03, 0.03, 0.6, 6), '#fff6f0', 0.015), 0, 0.3)); const d = M(cyl(0.3, 0.3, 0.1, 24), c); d.rotation.x = Math.PI / 2; g.add(at(d, 0, 0.78)); const sw = M(torus(0.17, 0.035), '#ffffff', 0); g.add(at(sw, 0, 0.78, 0.06)); return g; },
  candy(c) { const g = new THREE.Group(); const b = M(sphere(0.3), c); b.scale.x = 1.2; g.add(at(b, 0, 0.3)); for (const s of [-1, 1]) { const w = M(cone(0.2, 0.3, 8), lighten(c, 0.3), 0.02); w.rotation.z = s * Math.PI / 2; g.add(at(w, s * 0.46, 0.3)); } return g; },
  candycane(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.07, 0.07, 0.7, 8), c), 0.15, 0.35)); const h = M(torus(0.15, 0.07, Math.PI), c); g.add(at(h, 0, 0.7)); g.add(at(M(cyl(0.07, 0.07, 0.15, 8), c), -0.15, 0.64)); return g; },
  jelly(c) { const g = new THREE.Group(); g.add(at(M(lathe('jelly', [[0, 0], [0.45, 0], [0.42, 0.3], [0.32, 0.56], [0, 0.6]]), c, OL, { transparent: true, opacity: 0.85 }), 0, 0)); g.add(at(M(sphere(0.08), '#e0394f', 0.015), 0, 0.66)); face(g, 0.28, 0.4); return g; },
  macaron(c) { const g = new THREE.Group(); for (const y of [0.12, 0.42]) { const h = M(sphere(0.38), c); h.scale.y = 0.38; g.add(at(h, 0, y)); } g.add(at(M(cyl(0.34, 0.34, 0.14, 20), '#fff6f0', 0.015), 0, 0.27)); return g; },
  blob(c, s) { const g = new THREE.Group(); const b = M(sphere(0.48), c); b.scale.set(1.1, 0.75, 1.05); g.add(at(b, 0, 0.36)); face(g, 0.42, 0.48); if (s.tags.bouncy) { const h = M(sphere(0.1), '#ffffff', 0, { transparent: true, opacity: 0.6 }); g.add(at(h, -0.18, 0.56, 0.3)); } return g; },
  sushi(c) { const g = new THREE.Group(); const r = M(box(0.7, 0.3, 0.38), '#ffffff'); g.add(at(r, 0, 0.15)); const f = M(box(0.78, 0.12, 0.42), c); g.add(at(f, 0, 0.36)); g.add(at(M(box(0.12, 0.44, 0.44), '#2f4a3a', 0), 0, 0.22)); return g; },
  onigiri(c) { const g = new THREE.Group(); const t = M(cyl(0.5, 0.5, 0.36, 3), c); t.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(at(t, 0, 0.42)); g.add(at(M(box(0.34, 0.3, 0.4), '#2f4a3a', 0), 0, 0.15)); face(g, 0.44, 0.19); return g; },
  bowl(c, s) { const g = new THREE.Group(); g.add(at(M(lathe('bowl', [[0, 0], [0.28, 0], [0.46, 0.18], [0.5, 0.42], [0.46, 0.42], [0.42, 0.2], [0.26, 0.06], [0, 0.06]]), s.tags.edible ? '#fff6f0' : c), 0, 0)); if (s.tags.edible) g.add(at(M(cyl(0.44, 0.44, 0.04, 20), c, 0), 0, 0.36)); return g; },
  burger(c) { const g = new THREE.Group(); const top = M(sphere(0.45), '#e0a35e'); top.scale.y = 0.55; g.add(at(top, 0, 0.56)); g.add(at(M(cyl(0.47, 0.47, 0.12, 20), '#7a4a3a', 0.02), 0, 0.36), at(M(cyl(0.5, 0.5, 0.04, 20), '#8bc34a', 0), 0, 0.44), at(M(cyl(0.45, 0.42, 0.18, 20), '#e0a35e'), 0, 0.15)); face(g, 0.64, 0.4); return g; },
  hotdog(c) { const g = new THREE.Group(); const bun = M(cyl(0.2, 0.2, 0.9, 12), '#f2c27a'); bun.rotation.z = Math.PI / 2; bun.scale.z = 1.4; g.add(at(bun, 0, 0.2)); const sa = M(cyl(0.12, 0.12, 1.0, 12), c); sa.rotation.z = Math.PI / 2; g.add(at(sa, 0, 0.36)); return g; },
  taco(c) { const g = new THREE.Group(); const sh = M(cyl(0.45, 0.45, 0.3, 20, 1), c); sh.rotation.x = Math.PI / 2; g.add(at(sh, 0, 0.45)); g.add(at(M(sphere(0.3), '#8bc34a', 0), 0, 0.62)); return g; },
  fries(c) { const g = new THREE.Group(); g.add(at(M(box(0.5, 0.5, 0.3), '#ff6b6b'), 0, 0.25)); for (let i = 0; i < 7; i++) { const f = M(box(0.07, 0.5, 0.07), c, 0.012); f.rotation.z = (i - 3) * 0.08; g.add(at(f, (i - 3) * 0.07, 0.62, (i % 2) * 0.06)); } return g; },
  gingerbread(c) { const g = new THREE.Group(); const b = M(cyl(0.3, 0.3, 0.14, 16), c); b.rotation.x = Math.PI / 2; g.add(at(b, 0, 0.36)); const h = M(cyl(0.2, 0.2, 0.14, 16), c); h.rotation.x = Math.PI / 2; g.add(at(h, 0, 0.74)); for (const s of [-1, 1]) { const a = M(box(0.4, 0.14, 0.14), c); a.rotation.z = s * 0.5; g.add(at(a, s * 0.32, 0.44)); const l = M(box(0.15, 0.32, 0.14), c); l.rotation.z = s * 0.2; g.add(at(l, s * 0.14, 0.1)); } face(g, 0.76, 0.09, 0.8); return g; },
  cup(c, s) { const g = new THREE.Group(); g.add(at(M(cyl(0.32, 0.26, 0.6, 18), s.tags.edible ? '#fff6f0' : c), 0, 0.3)); const h = M(torus(0.14, 0.04), s.tags.edible ? '#fff6f0' : c, 0.015); g.add(at(h, 0.32, 0.32)); if (s.tags.edible) g.add(at(M(cyl(0.29, 0.29, 0.04, 18), c, 0), 0, 0.57)); face(g, 0.32, 0.31); if (s.tags.warm) for (let i = 0; i < 2; i++) { const st = M(torus(0.06, 0.015, Math.PI), '#ffffff', 0, { transparent: true, opacity: 0.6 }); st.rotation.z = Math.PI / 2; g.add(at(st, (i - 0.5) * 0.12, 0.76 + i * 0.06)); } return g; },
  bottle(c) { const g = new THREE.Group(); g.add(at(M(lathe('bottle', [[0, 0], [0.26, 0], [0.28, 0.5], [0.12, 0.68], [0.1, 0.84], [0, 0.84]]), c, OL, { transparent: true, opacity: 0.9 }), 0, 0)); g.add(at(M(cyl(0.11, 0.1, 0.12, 10), '#c98d6b', 0.015), 0, 0.88)); g.add(at(M(cyl(0.29, 0.29, 0.2, 18), '#fff6f0', 0), 0, 0.26)); return g; },
  box(c) { const g = new THREE.Group(); g.add(at(M(box(0.55, 0.8, 0.4), c), 0, 0.4)); g.add(at(M(cyl(0.03, 0.03, 0.25, 6), '#ffffff', 0.012), 0.15, 0.9)); face(g, 0.5, 0.21); return g; },
  jar(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.34, 0.32, 0.6, 18), c, OL, { transparent: true, opacity: 0.92 }), 0, 0.3)); g.add(at(M(cyl(0.36, 0.36, 0.14, 18), '#fff1dc', 0.02), 0, 0.66)); g.add(at(M(box(0.4, 0.22, 0.02), '#fff6f0', 0), 0, 0.32, 0.33)); return g; },
  potion(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.34), c, OL, { transparent: true, opacity: 0.88, ...glow(c) }), 0, 0.34)); g.add(at(M(cyl(0.1, 0.12, 0.26, 10), '#e6e8ff', 0.02, { transparent: true, opacity: 0.7 }), 0, 0.76)); g.add(at(M(cyl(0.11, 0.09, 0.1, 10), '#c98d6b', 0.015), 0, 0.92)); return g; },
  flower(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.03, 0.04, 0.6, 6), '#6fbf73', 0.015), 0, 0.3)); leafOn(g, 0.1, 0.25, 0); const hd = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = M(sphere(0.14, 10, 8), c, 0.015); p.scale.set(1, 0.45, 0.7); p.position.set(Math.cos(i * 1.05) * 0.17, 0, Math.sin(i * 1.05) * 0.17); p.rotation.y = -i * 1.05; hd.add(p); } hd.add(M(sphere(0.11), '#ffe066', 0.015)); hd.rotation.x = 1.1; g.add(at(hd, 0, 0.68, 0.04)); return g; },
  tulip(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.03, 0.04, 0.6, 6), '#6fbf73', 0.015), 0, 0.3)); leafOn(g, -0.1, 0.22, 0, '#6fbf73', -0.9); g.add(at(M(lathe('tulip', [[0, 0], [0.14, 0.02], [0.2, 0.16], [0.18, 0.32], [0.08, 0.3], [0, 0.22]]), c), 0, 0.6)); return g; },
  mushroom(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.16, 0.22, 0.44, 12), '#fff1dc'), 0, 0.22)); const cap = M(sphere(0.46, 18, 10), c); cap.scale.y = 0.62; g.add(at(cap, 0, 0.46)); for (let i = 0; i < 5; i++) { const sp = M(sphere(0.07, 8, 6), '#ffffff', 0); sp.scale.y = 0.5; const a = i * 1.26; g.add(at(sp, Math.cos(a) * 0.3, 0.64, Math.sin(a) * 0.3)); } face(g, 0.22, 0.2, 0.7); return g; },
  tree(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.08, 0.12, 0.5, 8), '#a1673d'), 0, 0.25)); for (const [x, y, z, r] of [[0, 0.68, 0, 0.32], [-0.2, 0.55, 0.05, 0.22], [0.2, 0.56, -0.04, 0.24], [0.02, 0.86, 0.02, 0.2]]) g.add(at(M(sphere(r), c, 0.025), x, y, z)); return g; },
  pine(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.07, 0.09, 0.3, 8), '#a1673d'), 0, 0.15)); for (let i = 0; i < 3; i++) g.add(at(M(cone(0.42 - i * 0.1, 0.4, 10), c, 0.025), 0, 0.42 + i * 0.22)); g.add(at(M(sphere(0.06), '#ffe39b', 0, glow('#ffe39b')), 0, 1.08)); return g; },
  palm(c) { const g = new THREE.Group(); const t = M(cyl(0.06, 0.1, 0.9, 8), '#c98d6b'); t.rotation.z = 0.15; g.add(at(t, -0.06, 0.45)); for (let i = 0; i < 5; i++) { const l = M(sphere(0.3), c, 0.02); l.scale.set(1, 0.12, 0.35); l.rotation.y = i * 1.26; l.rotation.z = -0.4; l.position.set(Math.cos(i * 1.26) * 0.22 - 0.12, 0.92, -Math.sin(i * 1.26) * 0.22); g.add(l); } return g; },
  cactus(c) { const g = new THREE.Group(); const b = M(cyl(0.2, 0.2, 0.7, 12), c); g.add(at(b, 0, 0.35)); g.add(at(M(sphere(0.2), c), 0, 0.7)); for (const s of [-1, 1]) { const a = M(cyl(0.09, 0.09, 0.26, 10), c, 0.02); g.add(at(a, s * 0.3, 0.5 + s * 0.06)); g.add(at(M(box(0.14, 0.12, 0.14), c, 0), s * 0.22, 0.4 + s * 0.06)); } g.add(at(M(sphere(0.07), '#ff9ec7', 0.015), 0, 0.92)); face(g, 0.52, 0.2); return g; },
  plant(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.3, 0.22, 0.36, 14), '#e0a37a'), 0, 0.18)); for (let i = 0; i < 5; i++) { const l = M(sphere(0.16, 10, 8), c, 0.02); l.scale.set(0.5, 1.3, 0.3); l.rotation.set(Math.sin(i * 1.26) * 0.5, i * 1.26, Math.cos(i * 1.26) * 0.5); g.add(at(l, Math.cos(i * 1.26) * 0.08, 0.56, Math.sin(i * 1.26) * 0.08)); } return g; },
  acorn(c) { const g = new THREE.Group(); const b = M(sphere(0.32), c); b.scale.y = 1.15; g.add(at(b, 0, 0.36)); const cap = M(hemi(0.36), darken(c, 0.25)); cap.scale.y = 0.55; g.add(at(cap, 0, 0.56)); g.add(at(M(cyl(0.03, 0.04, 0.14, 6), darken(c, 0.35), 0.01), 0, 0.8)); face(g, 0.36, 0.34, 0.8); return g; },
  leaf(c) { const g = new THREE.Group(); const l = M(sphere(0.45, 14, 10), c); l.scale.set(0.55, 0.08, 1); l.rotation.y = 0.5; g.add(at(l, 0, 0.05)); return g; },
  rock(c, s) { const g = new THREE.Group(); const r = M(G('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), c); r.scale.set(1.1, 0.7, 0.95); r.rotation.y = 0.4; g.add(at(r, 0, 0.3)); if (s.tags.toy || s.tags.edible) face(g, 0.34, 0.42); return g; },
  crystal(c) { const g = new THREE.Group(); const o = G('oct', () => new THREE.OctahedronGeometry(0.3, 0)); const main = M(o, c, OL, { ...glow(c), transparent: true, opacity: 0.92 }); main.scale.y = 1.6; g.add(at(main, 0, 0.48)); for (const [x, s] of [[-0.24, 0.55], [0.22, 0.65]]) { const m = M(o, lighten(c, 0.3), 0.02, glow(c)); m.scale.set(s, s * 1.5, s); m.rotation.z = x > 0 ? -0.4 : 0.4; g.add(at(m, x, 0.24)); } return g; },
  crystalball(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.26, 0.34, 0.18, 14), '#c98d6b'), 0, 0.09)); g.add(at(M(sphere(0.38, 20, 14), c, OL, { transparent: true, opacity: 0.6, ...glow(c) }), 0, 0.52)); g.add(at(M(sphere(0.1), '#ffffff', 0, glow('#ffffff')), 0, 0.52)); return g; },
  shell(c) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const r = M(sphere(0.18, 10, 8), c, 0.02); r.scale.set(0.6, 0.4, 1.6); r.rotation.y = (i - 2) * 0.32; g.add(at(r, (i - 2) * 0.12, 0.14, 0)); } return g; },
  star(c) { const g = new THREE.Group(); const s = M(extrude('star', starShape()), c, OL, glow(c)); g.add(at(s, 0, 0.52)); face(g, 0.52, 0.18, 0.8); return g; },
  heart(c) { const g = new THREE.Group(); g.add(at(M(extrude('heart', heartShape()), c, OL, glow(c)), 0, 0.5)); return g; },
  moon(c) { const g = new THREE.Group(); const m = M(extrude('moon', moonShape()), c, OL, glow(c)); g.add(at(m, 0, 0.52)); return g; },
  sun(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.32), c, OL, glow(c)), 0, 0.5)); for (let i = 0; i < 8; i++) { const r = M(cone(0.07, 0.18, 6), lighten(c, 0.2), 0, glow(c)); const a = (i / 8) * TAU; r.position.set(Math.cos(a) * 0.44, 0.5 + Math.sin(a) * 0.44, 0); r.rotation.z = a - Math.PI / 2; g.add(r); } face(g, 0.52, 0.31); return g; },
  cloud(c) { const g = new THREE.Group(); for (const [x, y, r] of [[0, 0.42, 0.3], [-0.3, 0.3, 0.22], [0.3, 0.32, 0.24], [0.14, 0.56, 0.2]]) g.add(at(M(sphere(r), c, 0.02), x, y, 0)); face(g, 0.38, 0.29); return g; },
  rainbow() { const g = new THREE.Group(); ['#ff8a8a', '#ffc38a', '#ffe98a', '#a8e6a1', '#8ac4ff', '#c9a8ff'].forEach((col, i) => { const r = M(torus(0.5 - i * 0.065, 0.035, Math.PI), col, 0); g.add(at(r, 0, 0.08)); }); g.add(at(M(sphere(0.12), '#ffffff', 0.015), -0.42, 0.08), at(M(sphere(0.12), '#ffffff', 0.015), 0.42, 0.08)); return g; },
  snowflake(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = M(box(0.8, 0.07, 0.07), c, 0.015, glow('#e6f6ff')); a.rotation.z = i * (Math.PI / 3); g.add(at(a, 0, 0.5)); } return g; },
  snowman(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.32), c), 0, 0.3), at(M(sphere(0.22), c), 0, 0.72)); const n = M(cone(0.04, 0.16, 8), '#ff8f3d', 0.01); n.rotation.x = Math.PI / 2; g.add(at(n, 0, 0.72, 0.26)); face(g, 0.78, 0.2, 0.8); const sc = M(torus(0.17, 0.05), '#ff6b6b', 0); sc.rotation.x = Math.PI / 2; g.add(at(sc, 0, 0.56)); return g; },
  drop(c) { const g = new THREE.Group(); g.add(at(M(lathe('drop', [[0, 0], [0.24, 0.04], [0.32, 0.22], [0.22, 0.46], [0.06, 0.68], [0, 0.74]]), c, OL, { transparent: true, opacity: 0.85 }), 0, 0)); face(g, 0.24, 0.29); return g; },
  bolt(c) { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0.1, 0.5); s.lineTo(-0.25, 0); s.lineTo(0, 0); s.lineTo(-0.12, -0.5); s.lineTo(0.25, 0.08); s.lineTo(0, 0.08); s.lineTo(0.1, 0.5); g.add(at(M(extrude('bolt', s, 0.12), c, OL, glow(c)), 0, 0.52)); return g; },
  campfire() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const l = M(cyl(0.07, 0.07, 0.7, 8), '#a1673d'); l.rotation.set(Math.PI / 2, i * 1.05, 0); l.rotation.order = 'YXZ'; l.rotation.y = i * 1.05; g.add(at(l, 0, 0.08)); } for (const [r, h, col, y] of [[0.24, 0.6, '#ff8a3d', 0.36], [0.14, 0.4, '#ffe066', 0.3]]) g.add(at(M(cone(r, h, 10), col, 0, glow(col)), 0, y)); return g; },
  candle(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.18, 0.18, 0.6, 14), c), 0, 0.3)); g.add(at(M(cyl(0.3, 0.3, 0.05, 16), '#ffd54f', 0.015), 0, 0.03)); const f = M(sphere(0.08), '#ffd54f', 0, glow('#ffb347')); f.scale.y = 1.7; g.add(at(f, 0, 0.74)); face(g, 0.36, 0.18, 0.8); return g; },
  lantern(c) { const g = new THREE.Group(); const b = M(sphere(0.36), c, OL, glow(c)); b.scale.y = 1.15; g.add(at(b, 0, 0.46)); g.add(at(M(cyl(0.15, 0.15, 0.08, 12), '#5b3a7a', 0.015), 0, 0.88), at(M(cyl(0.15, 0.15, 0.08, 12), '#5b3a7a', 0.015), 0, 0.04)); const h = M(torus(0.1, 0.02, Math.PI), '#5b3a7a', 0); g.add(at(h, 0, 0.92)); return g; },
  lights(c) { const g = new THREE.Group(); const w = M(torus(0.6, 0.012, Math.PI * 0.8), '#5b3a7a', 0); w.rotation.z = Math.PI * 1.1; g.add(at(w, 0, 0.75)); const cols = ['#ffe39b', '#ffb3c7', '#9fe3c8', '#c9b0f0']; for (let i = 0; i < 7; i++) { const a = Math.PI * 1.15 + (i / 6) * Math.PI * 0.7; g.add(at(M(sphere(0.06), cols[i % 4], 0, glow(cols[i % 4])), Math.cos(a) * 0.6, 0.75 + Math.sin(a) * 0.6 - 0.05, 0)); } for (const s of [-1, 1]) g.add(at(M(cyl(0.03, 0.03, 0.62, 6), '#a1673d', 0.01), s * 0.52, 0.31)); return g; },
  lamp(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.2, 0.24, 0.08, 14), '#a1673d'), 0, 0.04), at(M(cyl(0.03, 0.03, 0.6, 6), '#a1673d', 0.01), 0, 0.36)); g.add(at(M(cyl(0.16, 0.32, 0.3, 14), c, OL, glow(c)), 0, 0.72)); return g; },
  yarn(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.42), c), 0, 0.42)); for (let i = 0; i < 4; i++) { const r = M(torus(0.42, 0.025), darken(c, 0.15), 0); r.rotation.set(i * 0.8, i * 0.5, 0.3); g.add(at(r, 0, 0.42)); } const tail = M(torus(0.2, 0.025, Math.PI), c, 0); g.add(at(tail, 0.4, 0.06)); return g; },
  duck(c) { const g = new THREE.Group(); const b = M(sphere(0.36), c); b.scale.set(1.1, 0.8, 0.9); g.add(at(b, 0, 0.3)); g.add(at(M(sphere(0.24), c), 0.08, 0.68)); const bill = M(sphere(0.12), '#ff8f3d', 0.015); bill.scale.set(1, 0.4, 1.2); g.add(at(bill, 0.08, 0.64, 0.25)); face(g, 0.74, 0.2, 0.7, 0.08); const t = M(cone(0.1, 0.2, 6), c, 0.02); t.rotation.z = 1; g.add(at(t, -0.4, 0.42)); g.rotation.y = 0.5; const w = new THREE.Group(); w.add(g); return w; },
  bird(c, s) { const g = new THREE.Group(); const isPeng = /penguin/.test(s.key), isOwl = /owl/.test(s.key); const b = M(sphere(0.36), c); b.scale.set(0.95, isPeng ? 1.2 : 1, 0.95); g.add(at(b, 0, 0.4)); g.add(at(M(sphere(0.24, 12, 10), isPeng ? '#ffffff' : lighten(c, 0.5), 0), 0, 0.36, 0.17)); const bk = M(cone(0.06, 0.14, 6), '#ffb347', 0.01); bk.rotation.x = Math.PI / 2; g.add(at(bk, 0, 0.54, 0.38)); face(g, 0.62, 0.32, 0.9); if (isOwl) for (const sx of [-1, 1]) { const e = M(cone(0.07, 0.18, 6), c, 0.015); e.rotation.z = -sx * 0.3; g.add(at(e, sx * 0.2, 0.78)); } for (const sx of [-1, 1]) { const w = M(sphere(0.14, 10, 8), darken(c, 0.12), 0.015); w.scale.set(0.4, 1, 0.8); g.add(at(w, sx * 0.34, 0.4)); } return g; },
  fish(c) { const g = new THREE.Group(); const b = M(sphere(0.36), c); b.scale.set(1.3, 0.85, 0.6); g.add(at(b, 0, 0.36)); const t = M(cone(0.22, 0.3, 4), c, 0.02); t.rotation.z = Math.PI / 2; g.add(at(t, -0.56, 0.36)); const e = M(sphere(0.05, 8, 6), INK, 0); g.add(at(e, 0.28, 0.42, 0.2), at(e.clone(), 0.28, 0.42, -0.2)); return g; },
  octopus(c) { const g = new THREE.Group(); const h = M(sphere(0.34), c); h.scale.y = 1.05; g.add(at(h, 0, 0.5)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const l = M(cyl(0.06, 0.08, 0.32, 8), c, 0.015); l.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); g.add(at(l, Math.cos(a) * 0.25, 0.14, Math.sin(a) * 0.25)); } face(g, 0.5, 0.33); return g; },
  jellyfish(c) { const g = new THREE.Group(); const h = M(hemi(0.34), c, OL, { transparent: true, opacity: 0.8, ...glow(c) }); h.scale.y = 0.9; g.add(at(h, 0, 0.5)); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(at(M(cyl(0.02, 0.02, 0.5, 4), lighten(c, 0.3), 0), Math.cos(a) * 0.18, 0.35, Math.sin(a) * 0.18)); } face(g, 0.64, 0.33); return g; },
  crab(c) { const g = new THREE.Group(); const b = M(sphere(0.32), c); b.scale.set(1.3, 0.6, 1); g.add(at(b, 0, 0.24)); for (const s of [-1, 1]) { g.add(at(M(sphere(0.12), c, 0.02), s * 0.5, 0.4, 0.12)); g.add(at(M(cyl(0.02, 0.02, 0.14, 4), c, 0), s * 0.1, 0.4, 0.15)); g.add(at(M(sphere(0.045, 8, 6), INK, 0), s * 0.1, 0.48, 0.15)); } return g; },
  bee(c) { const g = new THREE.Group(); const b = M(sphere(0.32), c); b.scale.set(1.3, 1, 1); g.add(at(b, 0, 0.42)); for (const x of [-0.12, 0.12]) { const s = M(cyl(0.32, 0.32, 0.08, 16), INK, 0); s.rotation.z = Math.PI / 2; s.scale.set(1, 1, 1); g.add(at(s, x, 0.42)); } for (const z of [-1, 1]) { const w = M(sphere(0.16), '#ffffff', 0.015, { transparent: true, opacity: 0.8 }); w.scale.set(1, 0.3, 0.7); w.rotation.x = z * 0.5; g.add(at(w, 0, 0.72, z * 0.12)); } face(g, 0.46, 0.3, 0.8, 0.22); return g; },
  ladybug(c) { const g = new THREE.Group(); const b = M(sphere(0.38, 16, 10), c); b.scale.y = 0.65; g.add(at(b, 0, 0.22)); g.add(at(M(sphere(0.16), INK, 0.015), 0, 0.22, 0.34)); for (let i = 0; i < 4; i++) g.add(at(M(sphere(0.06, 8, 6), INK, 0), (i % 2 ? 1 : -1) * 0.16, 0.42, (i < 2 ? -0.1 : 0.12))); return g; },
  butterfly(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.05, 0.05, 0.4, 6), INK, 0.01), 0, 0.5)); for (const s of [-1, 1]) { const w = M(sphere(0.24), c, 0.015, glow(c)); w.scale.set(1, 1, 0.15); w.rotation.y = s * 0.5; g.add(at(w, s * 0.22, 0.58)); const w2 = M(sphere(0.15), lighten(c, 0.3), 0.015); w2.scale.set(1, 1, 0.15); w2.rotation.y = s * 0.5; g.add(at(w2, s * 0.16, 0.32)); } return g; },
  caterpillar(c) { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(at(M(sphere(0.15), i ? c : lighten(c, 0.2), 0.02), 0.4 - i * 0.2, 0.15 + (i === 0 ? 0.1 : Math.sin(i * 1.4) * 0.04), 0)); face(g, 0.28, 0.13, 0.6, 0.42); return g; },
  firefly(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.3), c, 0.02, { emissive: c, emissiveIntensity: 1 }), 0, 0.5)); face(g, 0.54, 0.29, 0.8); return g; },
  snail(c) { const g = new THREE.Group(); const b = M(sphere(0.2), '#ffe0b0'); b.scale.set(2.2, 0.5, 0.8); g.add(at(b, 0, 0.1)); const sh = M(torus(0.18, 0.12), c); g.add(at(sh, -0.1, 0.36)); g.add(at(M(sphere(0.12), '#ffe0b0', 0.015), 0.34, 0.26)); face(g, 0.28, 0.42, 0.5, 0.34); return g; },
  turtle(c) { const g = new THREE.Group(); const sh = M(sphere(0.4, 16, 10), c); sh.scale.y = 0.6; g.add(at(sh, 0, 0.26)); g.add(at(M(sphere(0.14), '#c5e17a', 0.015), 0, 0.22, 0.44)); for (let i = 0; i < 4; i++) g.add(at(M(sphere(0.09), '#c5e17a', 0.01), (i % 2 ? 1 : -1) * 0.28, 0.08, i < 2 ? 0.22 : -0.22)); face(g, 0.26, 0.56, 0.6); return g; },
  frog(c) { const g = new THREE.Group(); const b = M(sphere(0.38), c); b.scale.set(1.1, 0.75, 1); g.add(at(b, 0, 0.3)); for (const s of [-1, 1]) { g.add(at(M(sphere(0.12), c, 0.02), s * 0.18, 0.56, 0.12)); g.add(at(M(sphere(0.05, 8, 6), INK, 0), s * 0.18, 0.6, 0.23)); } const m = M(torus(0.12, 0.02, Math.PI), INK, 0); m.rotation.z = Math.PI; g.add(at(m, 0, 0.36, 0.38)); return g; },
  /** Generic fluffy critter: cats, dogs, bunnies, foxes, bears, mice... ears decided by species. */
  critter(c, s) {
    const g = new THREE.Group(); const k = s.shape + ' ' + s.key;
    const b = M(sphere(0.34), c); b.scale.set(1, 0.85, 1.05); g.add(at(b, 0, 0.3));
    g.add(at(M(sphere(0.28), c), 0, 0.68, 0.08));
    const ear = /cat|fox|kitty|kitten/.test(k) ? 'point' : /bunny|rabbit/.test(k) ? 'long' : /dog|puppy|sheep|cow|horse|deer|giraffe/.test(k) ? 'flop' : /elephant/.test(k) ? 'big' : /pig/.test(k) ? 'point' : 'round';
    for (const sx of [-1, 1]) {
      let e;
      if (ear === 'point') { e = M(cone(0.1, 0.2, 4), c, 0.02); e.rotation.z = -sx * 0.25; e.position.set(sx * 0.16, 0.92, 0.06); }
      else if (ear === 'long') { e = M(sphere(0.08), c, 0.02); e.scale.set(0.8, 2.8, 0.6); e.rotation.z = -sx * 0.15; e.position.set(sx * 0.11, 1.04, 0.04); }
      else if (ear === 'flop') { e = M(sphere(0.1), darken(c, 0.15), 0.02); e.scale.set(0.6, 1.5, 0.5); e.rotation.z = sx * 0.5; e.position.set(sx * 0.28, 0.66, 0.06); }
      else if (ear === 'big') { e = M(sphere(0.2), c, 0.02); e.scale.set(0.3, 1, 1); e.position.set(sx * 0.3, 0.7, 0); }
      else { e = M(sphere(0.09), c, 0.02); e.position.set(sx * 0.18, 0.9, 0.04); }
      g.add(e);
      const foot = M(sphere(0.09, 8, 6), lighten(c, 0.3), 0.015); foot.scale.y = 0.6; g.add(at(foot, sx * 0.16, 0.04, 0.22));
    }
    if (/panda/.test(k)) for (const sx of [-1, 1]) { const p = M(sphere(0.07, 8, 6), INK, 0); p.scale.set(1, 1.2, 0.4); g.add(at(p, sx * 0.1, 0.71, 0.33)); }
    const muzzle = M(sphere(0.1, 10, 8), lighten(c, 0.5), 0); muzzle.scale.set(1.3, 0.8, 0.6); g.add(at(muzzle, 0, 0.62, 0.33));
    g.add(at(M(sphere(0.03, 6, 4), INK, 0), 0, 0.65, 0.38));
    face(g, 0.72, 0.34, 0.95);
    if (/elephant/.test(k)) { const tr = M(cyl(0.05, 0.07, 0.28, 8), c, 0.015); tr.rotation.x = 0.5; g.add(at(tr, 0, 0.5, 0.38)); }
    if (/unicorn/.test(k)) { const h = M(cone(0.05, 0.24, 8), '#ffe39b', 0.015, glow('#ffe39b')); g.add(at(h, 0, 1.0, 0.16)); }
    if (/dragon/.test(k)) { for (const sx of [-1, 1]) { const w = M(sphere(0.14), lighten(c, 0.2), 0.015); w.scale.set(1.2, 0.8, 0.2); w.rotation.y = sx * 0.6; g.add(at(w, sx * 0.3, 0.46, -0.2)); } }
    if (/giraffe|deer|horse/.test(k)) g.position.y = 0;
    const tail = M(sphere(0.08, 8, 6), lighten(c, /bunny|rabbit|sheep/.test(k) ? 0.6 : 0.1), 0.015); g.add(at(tail, 0, 0.24, -0.34));
    return g;
  },
  ghost(c) { const g = new THREE.Group(); g.add(at(M(lathe('ghost', [[0, 0.04], [0.1, 0.08], [0.2, 0], [0.3, 0.08], [0.42, 0.02], [0.38, 0.22], [0.36, 0.56], [0.24, 0.78], [0, 0.82]]), c, OL, { transparent: true, opacity: 0.92 }), 0, 0)); face(g, 0.52, 0.36); return g; },
  skull(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.36), c), 0, 0.42)); g.add(at(M(box(0.34, 0.2, 0.3), c), 0, 0.16, 0.06)); for (const s of [-1, 1]) g.add(at(M(sphere(0.08, 8, 6), INK, 0), s * 0.13, 0.42, 0.3)); return g; },
  spider(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.28), c), 0, 0.32)); for (let i = 0; i < 8; i++) { const a = ((i % 4) - 1.5) * 0.45 + (i < 4 ? 0 : Math.PI); const l = M(cyl(0.025, 0.025, 0.4, 4), c, 0); l.rotation.set(0, -a, Math.PI / 2.6); l.position.set(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3); g.add(l); } face(g, 0.36, 0.26, 0.8); return g; },
  web(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = M(torus(0.14 + i * 0.15, 0.012), c, 0); g.add(at(r, 0, 0.5)); } for (let i = 0; i < 4; i++) { const s = M(box(0.9, 0.02, 0.02), c, 0); s.rotation.z = (i / 4) * Math.PI; g.add(at(s, 0, 0.5)); } return g; },
  bat(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.22), c), 0, 0.5)); for (const s of [-1, 1]) { const w = M(cone(0.26, 0.4, 3), c, 0.02); w.rotation.z = s * Math.PI / 2; w.scale.z = 0.2; g.add(at(w, s * 0.36, 0.52)); const e = M(cone(0.06, 0.12, 4), c, 0.01); g.add(at(e, s * 0.1, 0.72)); } face(g, 0.52, 0.2, 0.7); return g; },
  snake(c) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = M(torus(0.32 - i * 0.08, 0.08), i % 2 ? lighten(c, 0.2) : c, 0.015); r.rotation.x = Math.PI / 2; g.add(at(r, 0, 0.08 + i * 0.15)); } g.add(at(M(sphere(0.13), c, 0.015), 0.1, 0.52, 0.04)); face(g, 0.56, 0.16, 0.6, 0.1); return g; },
  monster(c) { const g = new THREE.Group(); const b = M(sphere(0.4), c); b.scale.y = 1.05; g.add(at(b, 0, 0.42)); for (const s of [-1, 1]) g.add(at(M(cone(0.06, 0.16, 6), '#fff1dc', 0.015), s * 0.2, 0.84)); g.add(at(M(sphere(0.12), '#ffffff', 0.015), 0, 0.5, 0.36), at(M(sphere(0.06), INK, 0), 0, 0.5, 0.47)); return g; },
  lizard(c) { const g = new THREE.Group(); const b = M(sphere(0.3), c); b.scale.set(1.6, 0.5, 0.7); g.add(at(b, 0, 0.16)); g.add(at(M(sphere(0.16), c, 0.02), 0.5, 0.2)); const t = M(cone(0.12, 0.5, 8), c, 0.02); t.rotation.z = Math.PI / 2; g.add(at(t, -0.66, 0.14)); face(g, 0.26, 0.13, 0.5, 0.52); return g; },
  teddy(c) { const g = new THREE.Group(); const b = M(sphere(0.32), c); b.scale.y = 1.1; g.add(at(b, 0, 0.34)); g.add(at(M(sphere(0.24), c), 0, 0.78)); for (const s of [-1, 1]) { g.add(at(M(sphere(0.09), c, 0.02), s * 0.2, 0.96)); const a = M(sphere(0.1), c, 0.02); a.scale.y = 1.5; g.add(at(a, s * 0.32, 0.4, 0.06)); g.add(at(M(sphere(0.11), c, 0.02), s * 0.16, 0.08, 0.14)); } const mz = M(sphere(0.09), lighten(c, 0.5), 0); mz.scale.z = 0.6; g.add(at(mz, 0, 0.73, 0.22)); g.add(at(M(sphere(0.03), INK, 0), 0, 0.75, 0.27)); face(g, 0.82, 0.22, 0.75); g.add(at(M(sphere(0.12), lighten(c, 0.4), 0), 0, 0.34, 0.24)); return g; },
  doll(c) { const g = new THREE.Group(); g.add(at(M(lathe('doll', [[0, 0], [0.3, 0.02], [0.34, 0.3], [0.24, 0.52], [0.26, 0.7], [0.18, 0.88], [0, 0.92]]), c), 0, 0)); g.add(at(M(sphere(0.17, 12, 10), '#ffe8d6', 0), 0, 0.68, 0.1)); face(g, 0.7, 0.26, 0.7); return g; },
  top(c) { const g = new THREE.Group(); g.add(at(M(lathe('top', [[0, 0], [0.12, 0.1], [0.44, 0.36], [0.4, 0.5], [0.1, 0.56], [0, 0.56]]), c), 0, 0)); g.add(at(M(cyl(0.04, 0.04, 0.24, 6), '#a1673d', 0.01), 0, 0.66)); return g; },
  yoyo(c) { const g = new THREE.Group(); for (const z of [-0.1, 0.1]) { const d = M(cyl(0.34, 0.34, 0.14, 18), c); d.rotation.x = Math.PI / 2; g.add(at(d, 0, 0.36, z)); } g.add(at(M(cyl(0.01, 0.01, 0.5, 4), '#ffffff', 0), 0, 0.8)); return g; },
  kite(c) { const g = new THREE.Group(); const k = M(cyl(0.4, 0.4, 0.04, 4), c); k.rotation.x = Math.PI / 2; k.scale.set(0.8, 1.2, 1); g.add(at(k, 0, 0.6)); for (let i = 0; i < 3; i++) { const b = M(box(0.1, 0.06, 0.02), ['#ffe39b', '#9fe3c8', '#c9b0f0'][i], 0); g.add(at(b, 0.04 * i, 0.16 - i * 0.05)); } return g; },
  balloon(c) { const g = new THREE.Group(); const b = M(sphere(0.34), c, OL, { transparent: true, opacity: 0.95 }); b.scale.y = 1.2; g.add(at(b, 0, 0.66)); g.add(at(M(cone(0.06, 0.08, 6), c, 0), 0, 0.24)); g.add(at(M(cyl(0.008, 0.008, 0.3, 4), '#ffffff', 0), 0, 0.06)); g.add(at(M(sphere(0.07), '#ffffff', 0, { transparent: true, opacity: 0.55 }), -0.12, 0.84, 0.24)); return g; },
  bubble(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.42, 20, 14), c, 0, { transparent: true, opacity: 0.4, ...glow(c) }), 0, 0.46)); g.add(at(M(sphere(0.09), '#ffffff', 0, { transparent: true, opacity: 0.8 }), -0.16, 0.64, 0.3)); return g; },
  plane(c) { const g = new THREE.Group(); const b = M(cone(0.18, 0.8, 3), c, 0.02); b.rotation.z = -Math.PI / 2; b.scale.z = 0.3; g.add(at(b, 0, 0.3)); const w = M(cone(0.4, 0.7, 3), c, 0.02); w.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); w.scale.set(1, 1, 0.08); g.add(at(w, -0.05, 0.32)); return g; },
  car(c) { const g = new THREE.Group(); g.add(at(M(box(0.9, 0.3, 0.5), c), 0, 0.26), at(M(box(0.5, 0.26, 0.44), lighten(c, 0.2)), -0.06, 0.52)); g.add(at(M(box(0.3, 0.16, 0.46), '#b8e0f0', 0), -0.06, 0.54)); for (const x of [-0.28, 0.28]) for (const z of [-0.26, 0.26]) { const w = M(cyl(0.13, 0.13, 0.08, 12), INK, 0.01); w.rotation.x = Math.PI / 2; g.add(at(w, x, 0.13, z)); } face(g, 0.3, 0.26, 0.7, 0.3); return g; },
  train(c) { const g = B.car(c); g.add(at(M(cyl(0.08, 0.1, 0.3, 10), INK, 0.015), 0.3, 0.56)); return g; },
  boat(c) { const g = new THREE.Group(); const h = M(cyl(0.45, 0.3, 0.26, 4), '#ff8a65'); h.rotation.y = Math.PI / 4; h.scale.set(1.4, 1, 0.6); g.add(at(h, 0, 0.13)); g.add(at(M(cyl(0.025, 0.025, 0.7, 6), '#a1673d', 0.01), 0, 0.6)); const s = M(cone(0.3, 0.6, 3), c, 0.02); s.scale.z = 0.08; g.add(at(s, 0.14, 0.62)); return g; },
  rocket(c) { const g = new THREE.Group(); g.add(at(M(lathe('rocket', [[0, 0.1], [0.24, 0.12], [0.26, 0.5], [0.18, 0.8], [0, 1.0]]), c), 0, 0)); g.add(at(M(sphere(0.1), '#9fd4f0', 0.015), 0, 0.55, 0.22)); for (let i = 0; i < 3; i++) { const f = M(box(0.04, 0.26, 0.2), '#ff6b6b', 0.015); f.rotation.y = i * 2.09; f.position.set(Math.sin(i * 2.09) * 0.24, 0.18, Math.cos(i * 2.09) * 0.24); g.add(f); } return g; },
  robot(c) { const g = new THREE.Group(); g.add(at(M(box(0.5, 0.44, 0.38), c), 0, 0.26), at(M(box(0.44, 0.34, 0.36), lighten(c, 0.15)), 0, 0.68)); g.add(at(M(cyl(0.02, 0.02, 0.16, 4), INK, 0), 0, 0.92), at(M(sphere(0.05), '#ff6b6b', 0, glow('#ff6b6b')), 0, 1.0)); for (const s of [-1, 1]) g.add(at(M(sphere(0.06), '#9fe3c8', 0, glow('#9fe3c8')), s * 0.1, 0.7, 0.19)); g.add(at(M(box(0.16, 0.04, 0.02), INK, 0), 0, 0.6, 0.19)); return g; },
  dice() { const g = new THREE.Group(); g.add(at(M(box(0.7, 0.7, 0.7), '#ffffff'), 0, 0.35)); for (const [x, y, z] of [[0, 0.71, 0], [0.18, 0.71, 0.18], [-0.18, 0.71, -0.18], [0, 0.35, 0.36], [0.36, 0.5, 0.15], [0.36, 0.2, -0.15]]) g.add(at(M(sphere(0.06, 8, 6), INK, 0), x, y, z)); return g; },
  stick(c, s) { const g = new THREE.Group(); const st = M(cyl(0.06, 0.07, 0.9, 8), c); st.rotation.z = Math.PI / 2; g.add(at(st, 0, 0.08)); if (s.tags.category === 'nature') leafOn(g, 0.3, 0.16, 0.06); return g; },
  wand(c, s) { const g = new THREE.Group(); const st = M(cyl(0.035, 0.045, 0.8, 8), c, 0.015); st.rotation.z = 1.1; g.add(at(st, 0, 0.22)); const st2 = M(extrude('wstar', starShape(0.16, 0.07)), /bubble/.test(s.key) ? '#9fd4f0' : '#ffe39b', 0.015, glow('#ffe39b')); g.add(at(st2, 0.38, 0.42)); return g; },
  cushion(c) { const g = new THREE.Group(); const b = M(sphere(0.5), c); b.scale.set(1, 0.4, 1); g.add(at(b, 0, 0.2)); g.add(at(M(sphere(0.06), lighten(c, 0.4), 0), 0, 0.4)); for (const [x, z] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) g.add(at(M(sphere(0.06), lighten(c, 0.4), 0.01), x * 0.8, 0.2, z * 0.8)); face(g, 0.26, 0.48); return g; },
  blanket(c) { const g = new THREE.Group(); const b = M(box(1, 0.12, 0.8), c); g.add(at(b, 0, 0.06)); const f = M(box(1, 0.13, 0.2), lighten(c, 0.35), 0); g.add(at(f, 0, 0.07, 0.3)); return g; },
  present(c) { const g = new THREE.Group(); g.add(at(M(box(0.7, 0.6, 0.7), c), 0, 0.3)); const rc = c === '#ffe066' ? '#ff6b6b' : '#ffe39b'; g.add(at(M(box(0.72, 0.62, 0.14), rc, 0), 0, 0.3), at(M(box(0.14, 0.62, 0.72), rc, 0), 0, 0.3)); for (const s of [-1, 1]) { const b = M(torus(0.1, 0.04), rc, 0.012); b.rotation.y = s * 0.6; g.add(at(b, s * 0.1, 0.68)); } return g; },
  chest(c) { const g = new THREE.Group(); g.add(at(M(box(0.8, 0.42, 0.52), c), 0, 0.21)); const lid = M(cyl(0.26, 0.26, 0.8, 14, 1, false, 0, Math.PI), darken(c, 0.08)); lid.rotation.z = Math.PI / 2; g.add(at(lid, 0, 0.42)); g.add(at(M(box(0.84, 0.06, 0.56), '#ffd54f', 0), 0, 0.42), at(M(box(0.12, 0.14, 0.04), '#ffd54f', 0, glow('#ffd54f')), 0, 0.38, 0.28)); return g; },
  book(c) { const g = new THREE.Group(); g.add(at(M(box(0.7, 0.16, 0.54), c), 0, 0.08)); g.add(at(M(box(0.64, 0.12, 0.5), '#fff6f0', 0), 0.03, 0.08)); g.add(at(M(box(0.16, 0.02, 0.16), '#ffe39b', 0), 0, 0.17)); return g; },
  scroll(c) { const g = new THREE.Group(); const r = M(cyl(0.16, 0.16, 0.8, 14), c); r.rotation.z = Math.PI / 2; g.add(at(r, 0, 0.16)); for (const s of [-1, 1]) { const e = M(cyl(0.06, 0.06, 0.12, 8), '#a1673d', 0.01); e.rotation.z = Math.PI / 2; g.add(at(e, s * 0.46, 0.16)); } const rb = M(torus(0.17, 0.02), '#ff6b6b', 0); rb.rotation.y = Math.PI / 2; g.add(at(rb, 0, 0.16)); return g; },
  envelope(c) { const g = new THREE.Group(); g.add(at(M(box(0.8, 0.06, 0.54), c), 0, 0.03)); const f = M(cone(0.38, 0.27, 4), darken(c, 0.06), 0.01); f.rotation.set(-Math.PI / 2, Math.PI / 4, 0); f.scale.set(1.4, 1, 0.1); g.add(at(f, 0, 0.07, -0.13)); const h = M(extrude('heart', heartShape()), '#ff6b6b', 0); h.rotation.x = -Math.PI / 2; h.scale.setScalar(0.3); g.add(at(h, 0, 0.1, 0.05)); return g; },
  bell(c) { const g = new THREE.Group(); g.add(at(M(lathe('bell', [[0, 0.02], [0.42, 0.02], [0.44, 0.06], [0.32, 0.16], [0.26, 0.5], [0.16, 0.76], [0, 0.8]]), c, OL, glow(c)), 0, 0)); g.add(at(M(sphere(0.08), darken(c, 0.2), 0.01), 0, 0.04)); g.add(at(M(torus(0.07, 0.02), c, 0), 0, 0.86)); return g; },
  clock(c) { const g = new THREE.Group(); const b = M(cyl(0.4, 0.4, 0.2, 20), c); b.rotation.x = Math.PI / 2; g.add(at(b, 0, 0.44)); const f = M(cyl(0.32, 0.32, 0.02, 20), '#fff6f0', 0); f.rotation.x = Math.PI / 2; g.add(at(f, 0, 0.44, 0.1)); g.add(at(M(box(0.03, 0.22, 0.02), INK, 0), 0, 0.52, 0.12), at(M(box(0.16, 0.03, 0.02), INK, 0), 0.06, 0.44, 0.12)); for (const s of [-1, 1]) g.add(at(M(sphere(0.1), c, 0.015), s * 0.26, 0.86)); return g; },
  umbrella(c) { const g = new THREE.Group(); const cp = M(hemi(0.5), c); cp.scale.y = 0.6; g.add(at(cp, 0, 0.62)); g.add(at(M(cyl(0.025, 0.025, 0.7, 6), '#a1673d', 0.01), 0, 0.36)); const h = M(torus(0.07, 0.025, Math.PI), '#a1673d', 0); h.rotation.z = Math.PI; g.add(at(h, -0.07, 0.02)); return g; },
  hat(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.5, 0.5, 0.05, 24), c), 0, 0.03), at(M(cyl(0.26, 0.3, 0.34, 18), c), 0, 0.22)); const b = M(cyl(0.305, 0.305, 0.08, 18), '#ff8fae', 0); g.add(at(b, 0, 0.1)); return g; },
  witchhat(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.5, 0.5, 0.05, 24), c), 0, 0.03)); const k = M(cone(0.28, 0.8, 16), c); k.rotation.z = 0.15; g.add(at(k, -0.04, 0.42)); g.add(at(M(cyl(0.29, 0.29, 0.08, 16), '#ffe39b', 0), 0, 0.1)); return g; },
  crown(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.34, 0.34, 0.22, 18, 1, true), c, OL, { side: THREE.DoubleSide, ...glow(c) }), 0, 0.11)); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(at(M(cone(0.08, 0.2, 4), c, 0.012, glow(c)), Math.cos(a) * 0.34, 0.3, Math.sin(a) * 0.34)); g.add(at(M(sphere(0.04, 6, 4), ['#ff6b6b', '#9fe3c8', '#c9b0f0'][i % 3], 0), Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35)); } return g; },
  scarf(c) { const g = new THREE.Group(); const r = M(torus(0.3, 0.1), c); r.rotation.x = Math.PI / 2; g.add(at(r, 0, 0.1)); const t = M(box(0.18, 0.06, 0.5), c, 0.02); g.add(at(t, 0.3, 0.05, 0.3)); return g; },
  sock(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.16, 0.16, 0.6, 12), c), 0, 0.44)); const f = M(sphere(0.18), c); f.scale.set(1.6, 0.8, 1); g.add(at(f, 0.12, 0.14)); g.add(at(M(cyl(0.17, 0.17, 0.12, 12), '#ffffff', 0), 0, 0.72)); return g; },
  boot(c) { const g = B.sock(c); g.children[2].material = toon('#fff1dc'); return g; },
  bow(c) { const g = new THREE.Group(); for (const s of [-1, 1]) { const l = M(sphere(0.22), c); l.scale.set(1.2, 0.8, 0.4); g.add(at(l, s * 0.24, 0.3)); } g.add(at(M(sphere(0.1), darken(c, 0.1), 0.015), 0, 0.3)); return g; },
  glasses(c) { const g = new THREE.Group(); for (const s of [-1, 1]) { const r = M(torus(0.16, 0.03), c, 0); g.add(at(r, s * 0.2, 0.3)); } g.add(at(M(box(0.08, 0.03, 0.03), c, 0), 0, 0.32)); return g; },
  bag(c) { const g = new THREE.Group(); const b = M(box(0.6, 0.6, 0.34), c); g.add(at(b, 0, 0.3)); const fl = M(sphere(0.31), lighten(c, 0.2), 0.015); fl.scale.set(1, 0.6, 0.6); g.add(at(fl, 0, 0.56, 0.06)); g.add(at(M(torus(0.14, 0.03, Math.PI), darken(c, 0.2), 0), 0, 0.62)); face(g, 0.28, 0.18); return g; },
  key(c) { const g = new THREE.Group(); const r = M(torus(0.16, 0.05), c, 0.015, glow(c)); g.add(at(r, -0.24, 0.18)); const sh = M(box(0.5, 0.06, 0.06), c, 0.012); g.add(at(sh, 0.16, 0.18)); g.add(at(M(box(0.06, 0.14, 0.06), c, 0.01), 0.34, 0.1)); g.rotation.x = 0; return g; },
  lock(c) { const g = new THREE.Group(); g.add(at(M(box(0.5, 0.4, 0.2), c), 0, 0.2)); g.add(at(M(torus(0.16, 0.05, Math.PI), '#b0b4c0', 0.012), 0, 0.42)); return g; },
  magnifier(c) { const g = new THREE.Group(); g.add(at(M(torus(0.24, 0.05), '#a1673d', 0.012), -0.1, 0.5)); g.add(at(M(cyl(0.22, 0.22, 0.02, 18), c, 0, { transparent: true, opacity: 0.5 }), -0.1, 0.5).rotateX(Math.PI / 2)); const h = M(cyl(0.05, 0.05, 0.4, 6), '#a1673d', 0.012); h.rotation.z = 0.8; g.add(at(h, 0.2, 0.2)); return g; },
  telescope(c) { const g = new THREE.Group(); const t = M(cyl(0.1, 0.16, 0.8, 12), c); t.rotation.z = 1.1; g.add(at(t, 0, 0.6)); for (const a of [-0.4, 0, 0.4]) { const l = M(cyl(0.025, 0.025, 0.6, 4), '#a1673d', 0.01); l.rotation.set(0, a * 4, 0.3); g.add(at(l, Math.sin(a * 4) * 0.1, 0.28, Math.cos(a * 4) * 0.1)); } return g; },
  hourglass(c) { const g = new THREE.Group(); for (const y of [0.04, 0.86]) g.add(at(M(cyl(0.32, 0.32, 0.08, 14), '#a1673d'), 0, y)); for (const y of [0.26, 0.64]) { const k = M(cone(0.24, 0.36, 14), c, 0.015, { transparent: true, opacity: 0.85 }); if (y > 0.5) k.rotation.x = Math.PI; g.add(at(k, 0, y)); } return g; },
  broom(c) { const g = new THREE.Group(); const st = M(cyl(0.04, 0.04, 1.0, 6), '#a1673d', 0.012); st.rotation.z = Math.PI / 2; g.add(at(st, 0.1, 0.1)); const b = M(cone(0.18, 0.4, 10), '#e0b27a', 0.015); b.rotation.z = Math.PI / 2; g.add(at(b, -0.5, 0.12)); return g; },
  cauldron(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.44, 18, 12), c), 0, 0.42)); g.add(at(M(torus(0.34, 0.06), darken(c, 0.2), 0.015), 0, 0.72).rotateX(Math.PI / 2)); g.add(at(M(cyl(0.32, 0.32, 0.04, 18), '#9fe3c8', 0, glow('#9fe3c8')), 0, 0.74)); for (let i = 0; i < 3; i++) g.add(at(M(sphere(0.06), '#c9f0de', 0, glow('#9fe3c8')), (i - 1) * 0.12, 0.82 + (i % 2) * 0.06, 0)); return g; },
  fairy(c) { const g = new THREE.Group(); g.add(at(M(sphere(0.22), '#ffe8d6'), 0, 0.62)); const d = M(cone(0.22, 0.4, 12), c); g.add(at(d, 0, 0.3)); for (const s of [-1, 1]) { const w = M(sphere(0.2), '#e6f6ff', 0.015, { transparent: true, opacity: 0.7, ...glow('#e6f6ff') }); w.scale.set(1, 1.3, 0.12); w.rotation.y = s * 0.5; g.add(at(w, s * 0.22, 0.56, -0.12)); } face(g, 0.64, 0.21, 0.7); return g; },
  house(c) { const g = new THREE.Group(); g.add(at(M(box(0.7, 0.5, 0.6), c), 0, 0.25)); const r = M(cone(0.56, 0.4, 4), '#c98d6b'); r.rotation.y = Math.PI / 4; g.add(at(r, 0, 0.7)); g.add(at(M(box(0.16, 0.26, 0.02), '#a1673d', 0), 0, 0.13, 0.31), at(M(box(0.14, 0.14, 0.02), '#ffe39b', 0, glow('#ffe39b')), 0.2, 0.3, 0.31)); return g; },
  castle(c) { const g = new THREE.Group(); g.add(at(M(box(0.6, 0.4, 0.5), c), 0, 0.2)); for (const s of [-1, 1]) { g.add(at(M(cyl(0.14, 0.14, 0.7, 10), c), s * 0.34, 0.35)); g.add(at(M(cone(0.18, 0.3, 10), '#ff9ec7'), s * 0.34, 0.85)); } g.add(at(M(cyl(0.12, 0.12, 0.2, 10, 1, false, 0, Math.PI), '#a1673d', 0), 0, 0.1, 0.25)); return g; },
  tent(c) { const g = new THREE.Group(); const t = M(cone(0.55, 0.8, 4), c); t.rotation.y = Math.PI / 4; g.add(at(t, 0, 0.4)); g.add(at(M(cone(0.16, 0.4, 3), '#4a3a5e', 0), 0, 0.2, 0.3)); return g; },
  dome(c) { const g = new THREE.Group(); g.add(at(M(hemi(0.5), c), 0, 0)); g.add(at(M(cyl(0.16, 0.16, 0.3, 10, 1, false, 0, Math.PI), c), 0, 0.15, 0.45).rotateX(Math.PI / 2)); return g; },
  seat(c, s) { const g = new THREE.Group(); const k = s.shape; const w = k === 'bench' || k === 'sofa' || k === 'bed' ? 1 : 0.6; g.add(at(M(box(w, 0.2, 0.5), c), 0, 0.3)); if (k !== 'table') g.add(at(M(box(w, 0.4, 0.12), c), 0, 0.56, -0.2)); if (k === 'sofa' || k === 'bed') for (const sx of [-1, 1]) g.add(at(M(box(0.14, 0.34, 0.5), c), sx * w / 2, 0.38)); if (k === 'bed') g.add(at(M(box(0.3, 0.1, 0.24), '#ffffff', 0.015), -0.24, 0.45, -0.04)); for (const sx of [-1, 1]) for (const z of [-0.2, 0.2]) g.add(at(M(box(0.06, 0.22, 0.06), darken(c, 0.25), 0.01), sx * (w / 2 - 0.06), 0.1, z)); return g; },
  shelf(c) { const g = new THREE.Group(); g.add(at(M(box(0.7, 1, 0.3), c), 0, 0.5)); const cols = ['#ff8fae', '#9fe3c8', '#c9b0f0', '#ffe39b', '#9fd4f0']; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) g.add(at(M(box(0.1, 0.22, 0.22), cols[(r + i) % 5], 0), -0.22 + i * 0.14, 0.2 + r * 0.3, 0.06)); return g; },
  frame(c) { const g = new THREE.Group(); g.add(at(M(box(0.6, 0.8, 0.08), '#c98d6b'), 0, 0.4)); g.add(at(M(box(0.48, 0.66, 0.02), c, 0, glow(c)), 0, 0.42, 0.05)); return g; },
  vase(c) { const g = new THREE.Group(); g.add(at(M(lathe('vase', [[0, 0], [0.2, 0], [0.32, 0.3], [0.18, 0.6], [0.16, 0.72], [0.22, 0.8], [0, 0.8]]), c), 0, 0)); return g; },
  tub(c) { const g = new THREE.Group(); const t = M(cyl(0.5, 0.4, 0.4, 20, 1, true), c, OL, { side: THREE.DoubleSide }); t.scale.z = 0.6; g.add(at(t, 0, 0.26)); const w = M(cyl(0.46, 0.46, 0.04, 20), '#9fd4f0', 0); w.scale.z = 0.6; g.add(at(w, 0, 0.38)); for (let i = 0; i < 4; i++) g.add(at(M(sphere(0.08), '#ffffff', 0), (i - 1.5) * 0.18, 0.44, (i % 2) * 0.08)); return g; },
  basket(c) { const g = B.bowl(c, { tags: {} }); const h = M(torus(0.42, 0.03, Math.PI), darken(c, 0.15), 0.01); g.add(at(h, 0, 0.42)); return g; },
  bucket(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.36, 0.28, 0.6, 18, 1, true), c, OL, { side: THREE.DoubleSide }), 0, 0.3)); g.add(at(M(cyl(0.28, 0.28, 0.02, 18), darken(c, 0.2), 0), 0, 0.01)); g.add(at(M(torus(0.36, 0.02, Math.PI), '#b0b4c0', 0), 0, 0.6)); return g; },
  teapot(c) { const g = new THREE.Group(); const b = M(sphere(0.36), c); b.scale.y = 0.85; g.add(at(b, 0, 0.32)); g.add(at(M(sphere(0.08), c, 0.015), 0, 0.66)); const sp = M(cyl(0.04, 0.07, 0.3, 8), c, 0.015); sp.rotation.z = -0.9; g.add(at(sp, 0.4, 0.38)); g.add(at(M(torus(0.12, 0.03), c, 0.012), -0.36, 0.34)); face(g, 0.36, 0.33); return g; },
  spoon(c) { const g = new THREE.Group(); const h = M(cyl(0.03, 0.03, 0.6, 6), c, 0.012); h.rotation.z = Math.PI / 2; g.add(at(h, 0.12, 0.05)); const b = M(sphere(0.14), c, 0.012); b.scale.set(1.3, 0.3, 0.9); g.add(at(b, -0.3, 0.06)); return g; },
  drum(c) { const g = new THREE.Group(); g.add(at(M(cyl(0.4, 0.4, 0.4, 18), c), 0, 0.2)); g.add(at(M(cyl(0.41, 0.41, 0.03, 18), '#fff6f0', 0), 0, 0.41)); for (let i = 0; i < 6; i++) { const z = M(box(0.03, 0.4, 0.03), '#ffe39b', 0); const a = (i / 6) * TAU; g.add(at(z, Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.4)); } return g; },
  guitar(c) { const g = new THREE.Group(); const b1 = M(sphere(0.28), c); b1.scale.z = 0.35; g.add(at(b1, 0, 0.3)); const b2 = M(sphere(0.2), c); b2.scale.z = 0.35; g.add(at(b2, 0, 0.6)); g.add(at(M(box(0.08, 0.5, 0.06), '#a1673d', 0.01), 0, 0.96)); g.add(at(M(cyl(0.08, 0.08, 0.02, 12), INK, 0), 0, 0.36, 0.11).rotateX(Math.PI / 2)); return g; },
  bed(c) {
    // long enough for a witch to lie in: headboard at −x, footboard at +x, mattress, quilt, pillow
    const g = new THREE.Group(), wood = '#a1673d';
    g.add(at(M(box(2.2, 0.22, 1.0), wood, 0.014), 0, 0.2));
    g.add(at(M(box(2.1, 0.14, 0.94), '#fff6ea', 0.01), 0, 0.37));
    g.add(at(M(box(1.35, 0.06, 0.98), c, 0.012), 0.36, 0.45));
    g.add(at(M(box(0.1, 0.95, 1.06), wood, 0.014), -1.1, 0.48)); g.add(at(M(box(0.1, 0.6, 1.06), wood, 0.014), 1.1, 0.3));
    for (const z of [-0.5, 0.5]) { g.add(at(M(sphere(0.08), wood, 0.01), -1.1, 0.98, z)); g.add(at(M(sphere(0.07), wood, 0.01), 1.1, 0.62, z)); }
    const pil = M(sphere(0.3), '#ffffff', 0.01); pil.scale.set(0.8, 0.35, 1.25); g.add(at(pil, -0.76, 0.5));
    g.userData.seatH = 0.44; g.userData.pillow = true;
    return g;
  },
  swing(c) {
    // A-frame with a top bar; the seat hangs from a pivot group so it can really swing (items.js sets swingA)
    const g = new THREE.Group(), wood = '#a1673d';
    for (const sx of [-1, 1]) for (const d of [-1, 1]) { const leg = M(cyl(0.035, 0.045, 1.8), wood, 0.012); leg.rotation.x = -d * 0.2; g.add(at(leg, sx * 0.58, 0.86, d * 0.18)); }
    const bar = M(cyl(0.05, 0.05, 1.3, 10), wood, 0.012); bar.rotation.z = Math.PI / 2; g.add(at(bar, 0, 1.7));
    const seat = new THREE.Group(); seat.position.y = 1.68; g.add(seat); g.userData.swingSeat = seat;
    for (const sx of [-1, 1]) { seat.add(at(M(cyl(0.012, 0.012, 1.18, 5), '#fff1dc', 0), sx * 0.27, -0.59)); seat.add(at(M(torus(0.03, 0.012), '#fff1dc', 0), sx * 0.27, -0.02)); }
    seat.add(at(M(box(0.66, 0.06, 0.28), c, 0.012), 0, -1.2));
    return g;
  },
  emoji: null, // fallback, see emojiSprite
};
// catalogue shape name -> builder
const ALIAS = {
  cylinder: 'macaron', berry: 'berry', spiral: 'ring', bucket: 'bucket', palette: 'disc', board: 'disc', comet: 'star', planet: 'ball', bolt: 'bolt', cone: 'pine',
  sofa: 'seat', chair: 'seat', table: 'seat', bed: 'bed', bench: 'seat', door: 'frame', mirror: 'frame', piano: 'seat', swing: 'swing', slide: 'cube', hammock: 'blanket',
  owl: 'bird', penguin: 'bird', cat: 'critter', dog: 'critter', bunny: 'critter', mouse: 'critter', fox: 'critter', deer: 'critter', pig: 'critter', cow: 'critter', sheep: 'critter',
  horse: 'critter', elephant: 'critter', giraffe: 'critter', unicorn: 'critter', dragon: 'critter', hedgehog: 'critter', duck: 'duck', bird: 'bird',
  mic: 'lollipop', harp: 'frame', trumpet: 'bell', tv: 'frame', laptop: 'book', camera: 'box', controller: 'cushion', pinwheel: 'flower',
  lighthouse: 'castle', windmill: 'house', mailbox: 'box', sign: 'frame', flag: 'kite', well: 'bucket', fountain: 'bowl', nest: 'basket', log: 'stick',
  trophy: 'cup', mushroom: 'mushroom', icecream: 'icecream', boot: 'sock', gingerbread: 'gingerbread',
};
Object.assign(B, MORE); Object.assign(ALIAS, MORE_ALIAS);
export const BASE_SHAPES = Object.keys(B).filter((k) => B[k]);

const spriteCache = new Map();
function emojiSprite(emoji, color) {
  const key = emoji + color;
  let mat = spriteCache.get(key);
  if (!mat) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = color; g.globalAlpha = 0.35; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.font = '84px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji || '🎁', 64, 70);
    mat = new THREE.SpriteMaterial({ map: canvasTex(cv), transparent: true, depthWrite: false });
    spriteCache.set(key, mat);
  }
  const s = new THREE.Sprite(mat); s.scale.set(1, 1, 1); s.position.y = 0.52; s.center.set(0.5, 0.5);
  const g = new THREE.Group(); g.add(s); g.userData.sprite = s; return g;
}

/** Build the 3D model for an item spec. Returns a Group with userData.height (local units). */
export function buildItemModel(spec) {
  let g = null;
  const key = B[spec.shape] ? spec.shape : ALIAS[spec.shape];
  try { if (key && B[key]) g = B[key](spec.hex || '#ffb3c7', spec); } catch (e) { console.warn('shape', spec.shape, e); g = null; }
  if (!g) g = emojiSprite(spec.emoji, spec.hex || '#ffb3c7');
  g.traverse((o) => { o.raycast = () => {}; if (o.isMesh) o.castShadow = false; });
  const bb = new THREE.Box3().setFromObject(g);
  g.userData.height = Math.max(0.2, bb.max.y);
  return g;
}
