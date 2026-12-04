// Island borders with some character: instead of an even ring of stones, each island gets a seeded mix of
// stone clusters (some mossy), little round and pointy trees, bushes, mushroom pairs, a bit of picket fence,
// a signpost, lantern posts that glow at night, and sometimes a spring that spills off the edge as a waterfall.
// Everything solid is merged into ONE vertex-coloured toon mesh per island (+1 outline), so it stays cheap;
// glows and the waterfall are a couple of extra meshes. Bridges and edge buildings are kept clear via `avoid`.
import * as THREE from 'three';
import { toon, outline } from './render.js';
import { mulberry32, TAU, mixHex } from './util.js';

const live = [];   // waterfalls + lanterns to animate

function piece(geo, color, m) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

let waterTex = null;
function waterTexture() {
  if (waterTex) return waterTex;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(190,235,255,0.95)'); g.addColorStop(0.75, 'rgba(160,215,245,0.75)'); g.addColorStop(1, 'rgba(220,245,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 256);
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) { const x = Math.random() * 64, y = Math.random() * 256, h = 18 + Math.random() * 40; c.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.4})`; c.fillRect(x, y, 2 + Math.random() * 3, h); }
  waterTex = new THREE.CanvasTexture(cv); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.colorSpace = THREE.SRGBColorSpace;
  return waterTex;
}

/**
 * @param {THREE.Object3D} root   island group (rim circle centred on its origin, ground at y≈0)
 * @param {number} R              rim radius in scene units
 * @param {object} o              { seed, avoid: [angles], palette: 'moss'|'grove'|'snow'|…, waterfall, lanterns, sign, trees, scale, cliffDrop }
 */
let softTex = null;
function soft() {
  if (softTex) return softTex;
  const n = 64, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  softTex = new THREE.CanvasTexture(cv); softTex.colorSpace = THREE.SRGBColorSpace; return softTex;
}

export function buildRimDecor(root, R, o = {}) {
  const rng = mulberry32(o.seed || 7), r = () => rng(), sc = o.scale || 1;
  const avoid = o.avoid || [];
  const near = (a, w) => avoid.some((b) => { let d = Math.abs(((a - b) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); return d < w; });
  const pal = {
    stone: ['#c9b8da', '#a996bf', '#8d7aa3'], moss: '#7fbf9a', trunk: '#8a6446', leafA: '#6fb592', leafB: '#9fd8a8', pine: '#4f8f78',
    bush: ['#6fae8e', '#86c2a0', '#5f9a83'], wood: '#b08a64', capA: '#ff9fb2', capB: '#c9b0f0', ...(o.palette || {}),
  };
  const parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const put = (geo, col, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { E.set(rx, ry, rz); Q.setFromEuler(E); P.set(x, y, z); S.set(sx, sy, sz); M.compose(P, Q, S); parts.push(piece(geo, col, M)); };
  const ICO = new THREE.IcosahedronGeometry(1, 0), SPH = new THREE.SphereGeometry(1, 10, 7), CONE = new THREE.ConeGeometry(1, 1, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 7), BOX = new THREE.BoxGeometry(1, 1, 1);
  const pol = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];

  // what goes where: walk round the rim in uneven steps and pick a feature for each slot
  const used = [];
  const free = (a, w) => !near(a, w + 0.12) && !used.some((b) => { let d = Math.abs(a - b) % TAU; d = Math.min(d, TAU - d); return d < w; });
  const claim = (a) => used.push(a);

  // ---- a spring + waterfall (one per island that wants it)
  if (o.waterfall) {
    let a = o.waterfallAt ?? r() * TAU; for (let k = 0; k < 12 && !free(a, 0.35); k++) a += 0.5;
    if (free(a, 0.35)) {
      claim(a);
      const [x, z] = pol(a, R - 0.35 * sc);
      // a little pool with stones round it, the stream running out over the edge
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.55 * sc, 20), new THREE.MeshToonMaterial({ color: '#8fd0e6', gradientMap: toon('#fff').gradientMap, transparent: true, opacity: 0.92 }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.03, z); root.add(pool);
      for (let i = 0; i < 7; i++) { const b = a + Math.PI / 2 + (i / 6) * Math.PI; const s = (0.13 + r() * 0.1) * sc; put(ICO, pal.stone[i % 3], x + Math.cos(b) * 0.58 * sc, s * 0.35, z + Math.sin(b) * 0.58 * sc, s * 1.3, s * 0.8, s, r(), r() * TAU, r()); }
      const [sx2, sz2] = pol(a, R - 0.05);
      const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * sc, 0.5 * sc), new THREE.MeshBasicMaterial({ color: '#bfe8f5', transparent: true, opacity: 0.85 }));
      stream.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2); stream.position.set((x + sx2) / 2, 0.035, (z + sz2) / 2); root.add(stream);
      const drop = (o.cliffDrop || 4.5) * sc;
      const tex = waterTexture().clone(); tex.needsUpdate = true; tex.repeat.set(1, 1.6);
      const fallMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * sc, drop, 1, 6), fallMat);
      // bow the sheet outward a touch so it clears the cliff
      const pa = fall.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); const t = (drop / 2 - y) / drop; pa.setZ(i, t * t * 0.9 * sc); } pa.needsUpdate = true; fall.geometry.computeVertexNormals();
      const [fx, fz] = pol(a, R + 0.12);
      fall.position.set(fx, -drop / 2 + 0.03, fz); fall.rotation.y = -a + Math.PI / 2; root.add(fall);
      // mist where it fades
      const mistMat = new THREE.SpriteMaterial({ map: soft(), color: '#e8f6ff', transparent: true, opacity: 0.35, depthWrite: false, fog: false });
      const mists = [];
      for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(mistMat); const [mx, mz] = pol(a, R + 0.5 + i * 0.15); sp.position.set(mx, -drop * (0.62 + i * 0.1), mz); sp.scale.setScalar((0.9 + i * 0.4) * sc); root.add(sp); mists.push(sp); }
      live.push({ kind: 'fall', tex, mists, base: mists.map((m) => m.position.y) });
    }
  }

  // ---- signpost (pointing at nothing in particular — or at the nearest bridge)
  if (o.sign !== false) {
    let a = (o.signAt ?? (avoid.length ? avoid[0] + 0.32 : r() * TAU)); for (let k = 0; k < 10 && !free(a, 0.18); k++) a += 0.21;
    if (free(a, 0.18)) {
      claim(a); const [x, z] = pol(a, R - 0.3 * sc), h = 1.15 * sc, face = -a + Math.PI / 2;
      put(CYL, pal.trunk, x, h / 2, z, 0.06 * sc, h, 0.06 * sc);
      for (const [y, tilt, col] of [[h * 0.86, 0.25, pal.wood], [h * 0.64, -0.3, '#c9a27a']]) {
        const bx = x + Math.cos(a + Math.PI / 2) * 0.12 * sc, bz = z + Math.sin(a + Math.PI / 2) * 0.12 * sc;
        put(BOX, col, bx, y, bz, 0.52 * sc, 0.16 * sc, 0.05 * sc, 0, face + tilt, 0);
      }
      put(SPH, pal.moss, x, 0.06, z, 0.16 * sc, 0.07 * sc, 0.16 * sc);
    }
  }

  // ---- lantern posts (glow at night)
  const lanterns = [];
  for (let k = 0; k < (o.lanterns ?? 2); k++) {
    let a = r() * TAU; for (let t = 0; t < 10 && !free(a, 0.16); t++) a += 0.37;
    if (!free(a, 0.16)) continue; claim(a);
    const [x, z] = pol(a, R - 0.22 * sc), h = 1.0 * sc;
    put(CYL, '#5d4a6e', x, h / 2, z, 0.045 * sc, h, 0.045 * sc);
    put(BOX, '#5d4a6e', x, h + 0.02 * sc, z, 0.2 * sc, 0.04 * sc, 0.2 * sc);
    put(CONE, '#5d4a6e', x, h + 0.26 * sc, z, 0.15 * sc, 0.12 * sc, 0.15 * sc);
    lanterns.push([x, h + 0.13 * sc, z]);
  }
  if (lanterns.length) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ffe39b', transparent: true, opacity: 0.85, fog: false });
    const halo = new THREE.SpriteMaterial({ map: soft(), color: '#ffd77a', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const L = { kind: 'lamp', mat, halo, sprites: [] };
    for (const [x, y, z] of lanterns) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1 * sc, 10, 8), mat); b.position.set(x, y, z); root.add(b); const s = new THREE.Sprite(halo); s.position.set(x, y, z); s.scale.setScalar(0.9 * sc); root.add(s); L.sprites.push(s); }
    live.push(L);
  }

  // ---- a stretch of little fence
  if (o.fence !== false) {
    let a = r() * TAU; for (let t = 0; t < 10 && !free(a, 0.3); t++) a += 0.43;
    if (free(a, 0.3)) {
      claim(a); claim(a + 0.18); claim(a - 0.18);
      const n = 5, span = 0.42 * Math.min(1.4, 10 / R);
      let prev = null;
      for (let i = 0; i < n; i++) {
        const b = a - span / 2 + (i / (n - 1)) * span, [x, z] = pol(b, R - 0.12 * sc), h = (0.45 + (i % 2) * 0.06) * sc;
        put(BOX, pal.wood, x, h / 2, z, 0.08 * sc, h, 0.08 * sc, 0, -b, 0);
        put(CONE, pal.wood, x, h + 0.05 * sc, z, 0.06 * sc, 0.1 * sc, 0.06 * sc, 0, -b + Math.PI / 4, 0);
        if (prev) for (const y of [0.18, 0.34]) { const mx = (prev[0] + x) / 2, mz = (prev[1] + z) / 2, len = Math.hypot(x - prev[0], z - prev[1]); put(BOX, '#c9a27a', mx, y * sc, mz, len, 0.05 * sc, 0.04 * sc, 0, -Math.atan2(z - prev[1], x - prev[0]), 0); }
        prev = [x, z];
      }
    }
  }

  // ---- trees (round and pointy), a few, never right in front of a bridge
  const nTrees = o.trees ?? Math.max(2, Math.round(R / 2.6));
  for (let k = 0; k < nTrees; k++) {
    let a = r() * TAU; for (let t = 0; t < 12 && !free(a, 0.22); t++) a += 0.53;
    if (!free(a, 0.22)) continue; claim(a);
    const [x, z] = pol(a, R + (0.05 + r() * 0.25) * sc), s = (0.75 + r() * 0.45) * sc;
    put(CYL, pal.trunk, x, 0.45 * s, z, 0.09 * s, 0.9 * s, 0.09 * s);
    if (r() < 0.5) {   // round tree: three puffs
      const c1 = mixHex(pal.leafA, pal.leafB, r());
      put(SPH, c1, x, 1.15 * s, z, 0.5 * s, 0.44 * s, 0.5 * s);
      put(SPH, mixHex(pal.leafA, pal.leafB, r()), x + 0.28 * s, 0.98 * s, z + 0.1 * s, 0.34 * s);
      put(SPH, mixHex(pal.leafA, pal.leafB, r()), x - 0.24 * s, 1.02 * s, z - 0.12 * s, 0.32 * s);
      if (r() < 0.5) for (let i = 0; i < 3; i++) put(SPH, pal.capA, x + (r() - 0.5) * 0.7 * s, 1.1 * s + r() * 0.3 * s, z + 0.4 * s, 0.05 * s);   // little blossoms
    } else {           // pointy tree: stacked cones
      for (let i = 0; i < 3; i++) put(CONE, mixHex(pal.pine, pal.leafA, i * 0.25), x, (0.85 + i * 0.36) * s, z, (0.5 - i * 0.12) * s, 0.6 * s, (0.5 - i * 0.12) * s, 0, r() * TAU, 0);
    }
  }

  // ---- fill the rest of the rim: stone clusters (some mossy), bushes, mushrooms, and gaps
  const steps = Math.round(R * 4.2);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU + (r() - 0.5) * 0.12;
    if (near(a, 0.14) || used.some((b) => { let d = Math.abs(a - b) % TAU; d = Math.min(d, TAU - d); return d < 0.1; })) continue;
    const roll = r();
    if (roll < 0.14) continue;                                   // a gap of plain grass now and then
    if (roll < 0.62) {                                           // 1–3 stones, varied sizes
      const n = 1 + Math.floor(r() * 3);
      for (let j = 0; j < n; j++) {
        const b = a + (j - (n - 1) / 2) * 0.05 * Math.min(1.6, 10 / R), [x, z] = pol(b, R + (r() - 0.3) * 0.25 * sc), s = (j === 0 ? 0.3 + r() * 0.28 : 0.14 + r() * 0.14) * sc;
        put(ICO, pal.stone[Math.floor(r() * 3)], x, s * 0.3, z, s * 1.3, s * 0.78, s, r(), r() * TAU, r());
        if (j === 0 && r() < 0.35) put(SPH, pal.moss, x, s * 0.72, z, s * 0.9, s * 0.25, s * 0.75);   // a moss cap
      }
    } else if (roll < 0.84) {                                    // a bush
      const [x, z] = pol(a, R + (r() - 0.2) * 0.2 * sc), s = (0.28 + r() * 0.2) * sc;
      for (let j = 0; j < 3; j++) put(SPH, pal.bush[j % 3], x + (j - 1) * s * 0.7, s * (0.55 + (j === 1 ? 0.2 : 0)), z + (r() - 0.5) * s * 0.4, s * (j === 1 ? 0.9 : 0.7));
      if (r() < 0.4) put(SPH, pal.capA, x, s * 1.2, z + s * 0.3, 0.05 * sc);
    } else {                                                     // mushroom pair
      const [x, z] = pol(a, R - 0.1 * sc);
      for (let j = 0; j < 2; j++) { const s = (j ? 0.16 : 0.24) * sc, dx = j * 0.22 * sc; put(CYL, '#fff1dc', x + dx, s * 0.6, z, s * 0.28, s * 1.2, s * 0.28); put(SPH, j ? pal.capB : pal.capA, x + dx, s * 1.25, z, s * 0.7, s * 0.42, s * 0.7); }
    }
  }

  if (parts.length) {
    const mesh = new THREE.Mesh(merge(parts), toon('#ffffff', { vertexColors: true }));
    outline(mesh, 0.025);
    mesh.name = 'rim-decor';
    root.add(mesh);
  }
  for (const gg of [ICO, SPH, CONE, CYL, BOX]) gg.dispose();
}

/** Called every frame by the renderer: waterfalls flow, lanterns glow at night. */
export function updateRimDecor(dt, night = 0, t = 0) {
  for (const L of live) {
    if (L.kind === 'fall') { L.tex.offset.y += dt * 0.9; L.mists.forEach((m, i) => { m.material.opacity = 0.25 + Math.sin(t * 1.3 + i) * 0.08; }); }
    else { L.mat.opacity = 0.55 + night * 0.45; L.halo.opacity = 0.05 + night * 0.4 + Math.sin(t * 2.1) * 0.03 * night; }
  }
}
