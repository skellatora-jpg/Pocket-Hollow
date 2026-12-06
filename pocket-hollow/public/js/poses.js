// Pocket Hollow — object poses. Every thing a witch uses gets its own body language and its own prop in her
// hands: she lies down under a blanket in bed, holds a book open and turns the pages, lifts a flute to her lips,
// strums a guitar, bows a violin, drums, plays keys, sings into a mic, skips a rope, pumps her legs on a swing,
// rocks, lounges on a chair, stretches when she wakes, pushes a friend's swing, and sits to listen.
//
// Usage: set `c.pose = { kind, ...params }` (null to clear). The model blends in and out (CharacterModel.update
// calls applyPose after its normal walk/sit animation, so poses override only what they need).
import * as THREE from 'three';
import { toon, outline } from './render.js';
import { damp, lerp, clamp } from './util.js';

const PI = Math.PI;
const mesh = (geo, color, ol = 0.012) => { const m = new THREE.Mesh(geo, toon(color)); if (ol) outline(m, ol); return m; };
const ease = (t) => t * t * (3 - 2 * t);

// which prop each pose carries (built in body space: y up, +z = her front; neck top ≈ 1.03, head centre ≈ 1.45)
const PROP_OF = { lie: 'bed', read: 'book', flute: 'flute', trumpet: 'trumpet', recorder: 'recorder', strum: 'guitar', violin: 'violin', sing: 'mic', skip: 'rope' };

export function buildPoseProp(kind, col = '#c9b0f0') {
  const g = new THREE.Group();
  if (kind === 'bed' || kind === 'bed-np') {
    // a blanket over her middle and a pillow under her head (the body is rotated flat when lying)
    const bl = mesh(new THREE.SphereGeometry(0.5, 20, 14), col, 0.014); bl.scale.set(0.78, 1.0, 0.42); bl.position.set(0, 0.62, 0.08); g.add(bl);   // a puffy duvet
    const fold = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.74, 14), '#fff1dc', 0.01); fold.rotation.z = PI / 2; fold.scale.set(1, 1, 0.75); fold.position.set(0, 1.07, 0.14); g.add(fold);
    for (let i = 0; i < 5; i++) { const d = mesh(new THREE.SphereGeometry(0.035, 8, 6), '#fff1dc', 0); d.position.set(-0.22 + (i % 3) * 0.22, 0.38 + Math.floor(i / 3) * 0.3 + (i % 2) * 0.1, 0.29); g.add(d); }
    if (kind === 'bed') { const pil = mesh(new THREE.SphereGeometry(0.5, 16, 10), '#fff6ea', 0.012); pil.scale.set(0.85, 0.5, 0.26); pil.position.set(0, 1.5, -0.55); g.add(pil); }   // 'bed-np': the bed has its own pillow
    g.userData.hideHat = true;
  } else if (kind === 'book') {
    // an open book, pages facing her, with one page that can flip from right to left
    const b = new THREE.Group(); b.position.set(0, 0.86, 0.36); b.rotation.x = -0.75; g.add(b);
    for (const s of [-1, 1]) {
      const half = new THREE.Group(); half.rotation.z = s * 0.22; b.add(half);
      const cover = mesh(new THREE.BoxGeometry(0.24, 0.016, 0.32), col, 0.008); cover.position.x = s * 0.12; half.add(cover);
      const pages = mesh(new THREE.BoxGeometry(0.22, 0.03, 0.3), '#fffaf0', 0); pages.position.set(s * 0.115, 0.022, 0); half.add(pages);
      for (let i = 0; i < 4; i++) { const ln = mesh(new THREE.BoxGeometry(0.15, 0.002, 0.012), '#b9a7d6', 0); ln.position.set(s * 0.115, 0.039, -0.09 + i * 0.06); half.add(ln); }
    }
    const pv = new THREE.Group(); pv.rotation.z = 0.22; b.add(pv);
    const page = mesh(new THREE.BoxGeometry(0.21, 0.004, 0.29), '#fffdf6', 0); page.position.set(0.11, 0.04, 0); pv.add(page);
    g.userData.page = pv;
  } else if (kind === 'flute' || kind === 'recorder') {
    const f = new THREE.Group();
    const tube = mesh(new THREE.CylinderGeometry(0.022, 0.022, kind === 'flute' ? 0.62 : 0.42, 10), col, 0.008);
    for (let i = 0; i < 5; i++) { const h = mesh(new THREE.SphereGeometry(0.011, 6, 4), '#4a3a5e', 0); h.position.set(0, -0.2 + i * 0.07, 0.02); tube.add(h); }
    f.add(tube);
    if (kind === 'flute') { tube.rotation.z = PI / 2 - 0.12; tube.position.x = 0.24; f.position.set(0, 1.2, 0.5); }
    else { tube.rotation.x = 0.55; tube.position.set(0, -0.17, 0.1); f.position.set(0, 1.28, 0.48); }
    g.add(f);
  } else if (kind === 'trumpet') {
    const t = new THREE.Group(); t.position.set(0, 1.27, 0.5); g.add(t);
    const tube = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 10), '#ffd36b', 0.008); tube.rotation.x = PI / 2; tube.position.z = 0.21; t.add(tube);
    const bell = mesh(new THREE.CylinderGeometry(0.03, 0.085, 0.14, 16), '#ffd36b', 0.008); bell.rotation.x = PI / 2; bell.position.z = 0.48; t.add(bell);
    for (let i = 0; i < 3; i++) { const v = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), '#ffe9a8', 0); v.position.set(0, 0.05, 0.16 + i * 0.05); t.add(v); }
  } else if (kind === 'guitar') {
    const gt = new THREE.Group(); gt.position.set(0.02, 0.72, 0.3); gt.rotation.z = 1.05; g.add(gt);
    const b1 = mesh(new THREE.SphereGeometry(0.2, 14, 10), col, 0.01); b1.scale.z = 0.35; gt.add(b1);
    const b2 = mesh(new THREE.SphereGeometry(0.15, 14, 10), col, 0.01); b2.scale.z = 0.35; b2.position.y = 0.2; gt.add(b2);
    const hole = mesh(new THREE.CircleGeometry(0.05, 14), '#3a2a3e', 0); hole.position.set(0, 0.12, 0.075); gt.add(hole);
    const neck = mesh(new THREE.BoxGeometry(0.06, 0.42, 0.04), '#a1673d', 0.008); neck.position.y = 0.52; gt.add(neck);
    const head = mesh(new THREE.BoxGeometry(0.09, 0.1, 0.04), '#7a4a3e', 0.008); head.position.y = 0.76; gt.add(head);
  } else if (kind === 'violin') {
    const v = new THREE.Group(); v.position.set(-0.18, 1.12, 0.32); v.rotation.set(0.2, 0.5, 1.25); g.add(v);
    const b1 = mesh(new THREE.SphereGeometry(0.1, 12, 8), col, 0.008); b1.scale.z = 0.4; v.add(b1);
    const b2 = mesh(new THREE.SphereGeometry(0.08, 12, 8), col, 0.008); b2.scale.z = 0.4; b2.position.y = 0.12; v.add(b2);
    const neck = mesh(new THREE.BoxGeometry(0.035, 0.24, 0.03), '#4a3a3e', 0.006); neck.position.y = 0.3; v.add(neck);
    const bow = new THREE.Group(); g.add(bow); g.userData.bow = bow;
    const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), '#7a4a3e', 0.005); stick.rotation.z = PI / 2 - 0.2; bow.add(stick); bow.position.set(-0.05, 1.05, 0.42);
  } else if (kind === 'mic') {
    const m = new THREE.Group(); m.position.set(0.1, 1.22, 0.5); m.rotation.x = 0.35; g.add(m);
    const st = mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.2, 8), '#4a3a5e', 0.006); st.position.y = -0.1; m.add(st);
    const hd = mesh(new THREE.SphereGeometry(0.045, 10, 8), '#c9c3d6', 0.006); m.add(hd);
  } else if (kind === 'rope') {
    // the loop hangs from both hands and sweeps round her (the group is rotated about X each frame)
    const pts = []; for (let i = 0; i <= 24; i++) { const u = (i / 24) * PI; pts.push(new THREE.Vector3(-Math.cos(u) * 0.52, -Math.sin(u) * 1.32, 0)); }   // big enough to pass over her hat
    const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.03, 6), col, 0);
    g.add(tube);
    for (const s of [-1, 1]) { const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), '#fff1dc', 0.006); h.position.set(s * 0.52, 0.04, 0); h.rotation.z = s * 0.4; g.add(h); }
    g.userData.rootSpace = true;   // rotates in root space (not squashed with the body)
  }
  return g;
}

/** Called every frame from CharacterModel.update. `sk` is the eased sit blend already applied. */
export function applyPose(M, c, dt) {
  const po = c.pose, P = M.parts;
  M.poseK = damp(M.poseK || 0, po ? 1 : 0, po?.blend || 7, dt);
  if (po) M.lastPose = po;
  const p = po || M.lastPose, K = ease(clamp(M.poseK));
  // props follow the live pose (gone as soon as the pose ends)
  const propKind = po ? (po.prop ?? PROP_OF[po.kind] ?? null) : null, propKey = propKind ? propKind + (po.col || '') : null;
  if (propKey !== M.posePropKey) {
    if (M.poseProp) { M.poseProp.parent?.remove(M.poseProp); M.poseProp = null; }
    if (P.hat && M.hatHiddenByPose) { P.hat.visible = true; M.hatHiddenByPose = false; }
    M.posePropKey = propKey;
    if (propKind && M.humanoid) {
      const g = buildPoseProp(propKind, po.col);
      (g.userData.rootSpace ? M.root : M.body).add(g); g.traverse((o) => { o.userData.charModel = M; });
      M.poseProp = g;
      if (g.userData.hideHat && P.hat) { P.hat.visible = false; M.hatHiddenByPose = true; }
    }
  }
  M.body.position.z = 0; M.body.rotation.y = 0;
  if (!p || K < 0.002 || !M.humanoid) { if (!po) M.lastPose = null; return; }
  const t = M.t, s = M.scale, L = (o, k, v) => { o[k] = lerp(o[k], v, K); };
  const arm = (i, z, x, el) => { const side = i ? 1 : -1; L(P.arms[i].rotation, 'z', side * z); L(P.arms[i].rotation, 'x', x); if (P.elbows) L(P.elbows[i].rotation, 'x', el); };
  const legs = (hip, knee, i = null) => { for (const j of i === null ? [0, 1] : [i]) { L(P.legs[j].rotation, 'x', hip); L(P.knees[j].rotation, 'x', knee); } };
  const head = (x, y, z) => { if (!P.head) return; if (x !== null) L(P.head.rotation, 'x', x); if (y !== null) L(P.head.rotation, 'y', y); if (z !== null) L(P.head.rotation, 'z', z); };
  const prop = M.poseProp;
  switch (p.kind) {
    case 'lie': {
      // flat on her back, head on the pillow, blanket up to her chest, breathing slow
      const H = (M.root.userData.height || 1.9) * s;
      L(M.body.rotation, 'x', -PI / 2);
      M.body.position.z = H * 0.46 * K;
      M.body.position.y = lerp(M.body.position.y, 0.2 * s + Math.sin(t * 1.3) * 0.006, K);
      legs(0, 0.05); for (const j of [0, 1]) L(P.legs[j].rotation, 'z', (j ? 1 : -1) * 0.04);
      arm(0, 0.12, -0.25, -0.5); arm(1, 0.12, -0.25, -0.5);
      head(-0.05 + Math.sin(t * 1.3) * 0.02, null, p.side ? 0.35 : 0.18);
      break;
    }
    case 'stretch': {
      // waking up: arms high, up on her toes, a big yawn
      const k = clamp((p.t ?? 1) * 1.6);
      arm(0, 2.65 + Math.sin(t * 3) * 0.08, 0.1, -0.15); arm(1, 2.65 - Math.sin(t * 3) * 0.08, 0.1, -0.15);   // a big Y over her head
      L(M.body.rotation, 'x', -0.12 * k); head(-0.3 * k, null, 0.12 * Math.sin(t * 2));
      break;
    }
    case 'read': {
      // book held open in front of her, chin down; a page flips across when p.flip runs 0 → 1
      arm(0, -0.05, -0.95, -1.05); arm(1, -0.05, -0.95, -1.05);
      head(0.3 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.5) * 0.06, null);
      if (prop?.userData.page) { const f = clamp(p.flip ?? 0); prop.userData.page.rotation.z = lerp(0.22, PI - 0.22, ease(f)); if (f > 0 && f < 1) arm(1, 0.25 + Math.sin(f * PI) * 0.3, -1.0, -1.15); }
      break;
    }
    case 'flute': case 'recorder': case 'trumpet': {
      // instrument to her lips, both hands on it, little finger taps; leans into the long notes
      const tap = Math.sin(t * 11) * 0.05;
      if (p.kind === 'flute') { arm(0, 0.2, -2.05, -1.1 + tap); arm(1, -0.45, -1.85, -0.55 - tap); }
      else { arm(0, -0.15, -1.95 + tap, -1.0); arm(1, -0.15, -1.75 - tap, -0.9); }
      head(-0.08 + (p.swell || 0) * -0.1, null, p.kind === 'flute' ? 0.12 + Math.sin(t * 1.4) * 0.05 : Math.sin(t * 1.4) * 0.04);
      L(M.body.rotation, 'x', -(p.swell || 0) * 0.08);
      break;
    }
    case 'strum': {
      // guitar across her tummy: left hand on the neck, right hand strums
      const st = Math.sin(t * (p.fast ? 16 : 10));
      arm(0, 0.75, -0.75, -0.95); arm(1, 0.15, -0.55 + st * 0.12, -0.95 + st * 0.35);
      head(0.18, Math.sin(t * 2) * 0.12, Math.sin(t * 2.2) * 0.08);
      break;
    }
    case 'violin': {
      // fiddle tucked under her chin; the bow arm saws back and forth
      const bw = Math.sin(t * 4.2);
      arm(0, 0.6, -1.35, -1.25); arm(1, 0.55 + bw * 0.35, -1.0, -1.1 + bw * 0.25);
      head(0.12, -0.25, -0.35);
      if (prop?.userData.bow) { prop.userData.bow.position.x = -0.05 + bw * 0.12; prop.userData.bow.rotation.z = bw * 0.1; }
      break;
    }
    case 'drum': {
      // both hands drum, alternating, bouncing on the beat
      const a = Math.max(0, Math.sin(t * 9)), b = Math.max(0, Math.sin(t * 9 + PI));
      arm(0, 0.2, -0.55 - a * 0.65, -0.7 - a * 0.4); arm(1, 0.2, -0.55 - b * 0.65, -0.7 - b * 0.4);
      L(M.body.rotation, 'x', 0.12); head(0.15 + Math.abs(Math.sin(t * 4.5)) * 0.08, null, null);
      break;
    }
    case 'keys': {
      // hands out over the keys, fingers hopping
      const a = Math.sin(t * 13), b = Math.sin(t * 11 + 1);
      arm(0, 0.05 + a * 0.08, -1.0 + a * 0.06, -0.45); arm(1, 0.05 + b * 0.08, -1.0 + b * 0.06, -0.45);
      L(M.body.rotation, 'x', 0.1); head(0.25, Math.sin(t * 0.9) * 0.15, null);
      break;
    }
    case 'shake': {
      // maracas / tambourine / bells: arms up, wrists shaking
      const a = Math.sin(t * 15);
      arm(0, 1.3 + a * 0.12, -0.4, -0.6); arm(1, 1.3 - a * 0.12, -0.4, -0.6);
      head(null, null, Math.sin(t * 3) * 0.12);
      break;
    }
    case 'sing': {
      // mic near her mouth, free arm out wide on the big notes
      arm(1, 0.05, -1.2, -1.6); arm(0, 0.6 + (p.swell || 0) * 1.4, -0.3, -0.4);
      head(-0.12 - (p.swell || 0) * 0.15, null, Math.sin(t * 1.7) * 0.08);
      break;
    }
    case 'listen': {
      // sitting nearby, swaying to the music, hands clasped
      arm(0, -0.25, -0.7, -0.9); arm(1, -0.25, -0.7, -0.9);
      head(0.05, null, Math.sin(t * (p.tempo || 2.4)) * 0.16);
      L(M.body.rotation, 'z', Math.sin(t * (p.tempo || 2.4)) * 0.05);
      break;
    }
    case 'skip': {
      // hands low at her sides turning the rope; knees tuck while she's in the air
      const ph = p.ph || 0, air = clamp((c.z - (c.ground || 0)) * 30);
      arm(0, 0.62 + Math.cos(ph) * 0.08, -0.35 + Math.sin(ph) * 0.18, -0.45); arm(1, 0.62 + Math.cos(ph) * 0.08, -0.35 + Math.sin(ph) * 0.18, -0.45);
      legs(-0.25 * air, 0.7 * air);
      if (prop) { prop.position.set(0, 0.9 * s, 0.02); prop.rotation.x = ph; prop.visible = !p.tangled; }
      head(p.tangled ? 0.35 : 0.05, null, null);
      break;
    }
    case 'swing': {
      // holding the ropes, leaning with the swing, legs out on the way forward and tucked on the way back
      const a = p.a || 0, v = p.v || 0;
      arm(0, 2.35, -0.25 + a * 0.4, -0.35); arm(1, 2.35, -0.25 + a * 0.4, -0.35);
      L(M.body.rotation, 'x', -a * 0.75 - clamp(v) * 0.15);
      legs(-1.5 - clamp(v * 2, -1, 1) * 0.35, clamp(1.5 - v * 2.2, 0.2, 2.2));
      head(-a * 0.4, null, null);
      break;
    }
    case 'rock': {
      const a = p.a || 0;
      L(M.body.rotation, 'x', -a * 0.8 - 0.1);
      arm(0, 0.3, -0.5, -0.9); arm(1, 0.3, -0.5, -0.9);
      head(-a * 0.3, null, Math.sin(t * 0.8) * 0.05);
      break;
    }
    case 'chair': {
      // sitting variants: swing her feet, lean back with hands behind her head, look about, doze
      const v = p.var || 'feet';
      if (v === 'feet') { for (const j of [0, 1]) L(P.knees[j].rotation, 'x', 1.2 + Math.sin(t * 4 + j * PI) * 0.45); arm(0, 0.2, -0.45, -0.75); arm(1, 0.2, -0.45, -0.75); }
      else if (v === 'lean') { L(M.body.rotation, 'x', -0.18); arm(0, 2.7, 0.4, -2.3); arm(1, 2.7, 0.4, -2.3); head(-0.12, null, 0.05); }
      else if (v === 'look') { head(null, Math.sin(t * 0.8) * 0.5, null); arm(0, 0.1, -0.55, -0.7); arm(1, 0.1, -0.55, -0.7); }
      else if (v === 'doze') { head(0.35 + Math.max(0, Math.sin(t * 0.9)) * 0.15, null, 0.15); arm(0, -0.1, -0.5, -0.8); arm(1, -0.1, -0.5, -0.8); }
      else if (v === 'chat') { head(null, (p.toward || 0) * 0.45, null); arm(1, 0.3 + Math.max(0, Math.sin(t * 5)) * 0.35, -0.7, -0.9); arm(0, 0.15, -0.5, -0.8); }
      break;
    }
    case 'push': {
      // pushing a friend's swing: both arms forward, a little lunge
      const k = clamp(p.k || 0);
      arm(0, 0.15, -1.25 * k - 0.3, -0.4 + k * 0.3); arm(1, 0.15, -1.25 * k - 0.3, -0.4 + k * 0.3);
      L(M.body.rotation, 'x', 0.2 * k);
      break;
    }
    // ---- object pass 2 ----
    case 'kneel': {
      // down on her knees: patting soil, building blocks, making mud pies; p.busy = hands working
      const w = p.busy === false ? 0 : Math.sin(t * (p.rate || 6));
      legs(-0.35, 2.1); L(M.body.rotation, 'x', 0.12); M.body.position.y -= 0.3 * s * K;
      arm(0, 0.15, -0.95 + w * 0.18, -0.45); arm(1, 0.15, -0.95 - w * 0.18, -0.45);
      head(0.16, Math.sin(t * 0.7) * 0.12, null);
      break;
    }
    case 'pat': {
      // leaning down to pat an animal on the head
      const w = Math.max(0, Math.sin(t * 7));
      L(M.body.rotation, 'x', 0.14); legs(-0.2, 0.45); M.body.position.y -= 0.08 * s * K;
      arm(1, 0.12, -1.05 + w * 0.22, -0.2); arm(0, 0.35, -0.3, -0.6);
      head(0.2, null, 0.15 + Math.sin(t * 1.5) * 0.06);
      break;
    }
    case 'hug': {
      // cradling something small against her chest, swaying
      arm(0, -0.25, -1.05, -1.55); arm(1, -0.25, -1.05, -1.55);
      head(0.22, null, 0.22 + Math.sin(t * 1.8) * 0.08);
      L(M.body.rotation, 'z', Math.sin(t * 1.8) * 0.06);
      break;
    }
    case 'admire': {
      // holding a find up to the light and turning it
      arm(1, 0.35, -2.35, -0.55 + Math.sin(t * 2) * 0.1); arm(0, 0.55, 0.05, -1.4);
      head(-0.4, 0.15 + Math.sin(t * 0.9) * 0.15, 0.1);
      break;
    }
    case 'ear': {
      // a shell held to her ear: listening for the sea
      arm(1, 0.35, -1.15, -2.45); arm(0, 0.3, -0.3, -0.6);
      head(0.05, -0.15, 0.3 + Math.sin(t * 0.8) * 0.05);
      break;
    }
    case 'gaze': {
      // head back looking up at the sky thing, one hand shading her eyes, the other points
      head(-0.55 + Math.sin(t * 0.6) * 0.05, Math.sin(t * 0.4) * 0.2, null);
      arm(1, 0.25, -2.15, -2.05);
      if (p.point) arm(0, 0.5, -2.65, -0.05); else arm(0, 0.45, -0.2, -0.5);
      L(M.body.rotation, 'x', -0.08);
      break;
    }
    case 'shiver': {
      const w = Math.sin(t * 40) * 0.04;
      arm(0, -0.25, -0.9, -1.8); arm(1, -0.25, -0.9, -1.8);
      L(M.body.rotation, 'z', w); head(0.2, null, w * 2);
      break;
    }
    case 'warm': {
      // hands held out to the fire, rubbing now and then
      const r = Math.sin(t * 9) * (Math.sin(t * 0.7) > 0.4 ? 0.12 : 0);
      arm(0, 0.05 - r, -1.3, -0.35); arm(1, 0.05 + r, -1.3, -0.35);
      head(0.1, null, Math.sin(t * 0.9) * 0.06);
      break;
    }
    case 'sip': {
      // cup to her lips (p.tip 0..1), the other hand under it like a saucer
      const k = clamp(p.tip ?? 0.5);
      arm(1, -0.1, -1.25 - k * 0.45, -1.4 - k * 0.6); arm(0, -0.15, -0.95, -1.2);
      head(0.1 - k * 0.25, null, 0.05);
      break;
    }
    case 'phone': {
      // phone at her ear, the other hand talking
      arm(1, 0.4, -1.15, -2.45); arm(0, 0.35 + Math.max(0, Math.sin(t * 3)) * 0.4, -0.55, -0.9);
      head(0.05, Math.sin(t * 0.7) * 0.2, 0.25);
      break;
    }
    case 'gamepad': {
      // hands together on a controller, thumbs going, leaning into the turns
      const tap = Math.sin(t * 14) * 0.05, ln = p.lean || 0;
      arm(0, -0.35, -1.05, -1.05 + tap); arm(1, -0.35, -1.05, -1.05 - tap);
      head(0.28, null, ln * 0.3); L(M.body.rotation, 'z', ln * 0.18);
      break;
    }
    case 'raise': {
      // holding something up high with both hands, proud
      arm(0, 2.5 + Math.sin(t * 3) * 0.05, -0.25, -0.15); arm(1, 2.5 - Math.sin(t * 3) * 0.05, -0.25, -0.15);
      head(-0.3, null, Math.sin(t * 2) * 0.08);
      break;
    }
    case 'wave': {
      // waving a flag over her head
      arm(1, 2.35 + Math.sin(t * 6) * 0.35, -0.1, -0.15); arm(0, 0.55, 0.05, -1.4);
      head(-0.15, null, Math.sin(t * 6) * 0.08);
      break;
    }
    case 'knock': {
      const k = Math.max(0, Math.sin(t * 12));
      arm(1, 0.12, -1.45 + k * 0.4, -1.25); arm(0, 0.3, -0.25, -0.5);
      head(0.05, null, 0.12);
      break;
    }
    case 'reach': {
      // reaching up to a high shelf
      arm(1, 0.35, -2.7, -0.3 + Math.sin(t * 3) * 0.1); arm(0, 0.4, -1.2, -0.5);
      head(-0.45, 0.1, null);
      break;
    }
    case 'dig': {
      // spade / shovel: push in with a lean, lever back, toss over the shoulder
      const ph = (t * 1.3) % 1, push = ph < 0.45 ? ph / 0.45 : 1 - (ph - 0.45) / 0.55;
      L(M.body.rotation, 'x', 0.12 + push * 0.22); legs(-0.15 - push * 0.2, 0.3 + push * 0.4); M.body.position.y -= push * 0.05 * s * K;
      arm(1, 0.12, -0.7 - push * 0.35, -0.6); arm(0, 0.18, -0.5 - push * 0.3, -0.9);
      head(0.25, null, null);
      break;
    }
    case 'hammer': {
      // kneeling, tap-tap with the right hand, the left steadies the work
      const w = Math.pow(Math.max(0, Math.sin(t * 7)), 0.6);
      legs(-0.35, 2.1); L(M.body.rotation, 'x', 0.15); M.body.position.y -= 0.3 * s * K;
      arm(1, 0.15, -0.4 - w * 1.1, -0.6 - w * 0.5); arm(0, 0.2, -0.9, -0.4);
      head(0.28, null, null);
      break;
    }
    case 'saw': {
      // one hand pushes the saw back and forth, the other holds the log
      const w = Math.sin(t * 9);
      legs(-0.35, 2.1); L(M.body.rotation, 'x', 0.15 + w * 0.04); M.body.position.y -= 0.3 * s * K;
      arm(1, 0.1, -1.0 + w * 0.3, -0.5 - w * 0.4); arm(0, 0.35, -0.7, -0.5);
      head(0.3, null, w * 0.03);
      break;
    }
    case 'twirl': {
      // holding an outfit against herself, swaying side to side, then a little twirl
      const w = Math.sin(t * 3);
      arm(0, 0.35, -0.9, -1.4); arm(1, 0.35, -0.9, -1.4);
      L(M.body.rotation, 'z', w * 0.08); head(0.1, w * 0.2, -w * 0.12);
      L(M.body.rotation, 'y', Math.max(0, Math.sin(t * 0.9) - 0.8) * 9);
      break;
    }
    case 'scrub': {
      const at = p.at || 'body', w = Math.sin(t * 11);
      if (at === 'head') { arm(0, 2.3 + w * 0.15, -0.6, -1.6); arm(1, 2.3 - w * 0.15, -0.6, -1.6); head(0.2, null, w * 0.08); }
      else if (at === 'mouth') { arm(1, -0.05 + w * 0.12, -1.5, -1.95); arm(0, 0.3, -0.3, -0.6); head(0.02, null, null); }
      else { arm(1, 0.3 + w * 0.25, -1.0 + Math.cos(t * 11) * 0.25, -1.3); arm(0, 0.25, -0.6, -0.9); head(0.25, null, null); }
      break;
    }
    case 'puppet': {
      // sock puppet on her hand: it talks, she listens to it
      arm(1, 0.55, -1.75, -1.1 + Math.max(0, Math.sin(t * 9)) * 0.3); arm(0, 0.5, 0.05, -1.4);
      head(-0.05, -0.45, -0.1);
      break;
    }
    case 'stomp': {
      // jumping in puddles: arms out, knees up in the air
      const air = clamp((c.z - (c.ground || 0)) * 25);
      arm(0, 1.0 + air * 0.5, -0.2, -0.3); arm(1, 1.0 + air * 0.5, -0.2, -0.3);
      legs(-0.4 * air, 1.0 * air); head(0.1 - air * 0.2, null, null);
      break;
    }
    case 'throw': {
      // wind up behind her head, then fling (p.k 0 → 1)
      const k = clamp(p.k || 0);
      arm(1, 0.35, 0.9 - k * 2.9, -1.4 + k * 1.2); arm(0, 0.5, -1.0 + k * 0.6, -0.4);
      L(M.body.rotation, 'x', -0.12 + k * 0.28); head(0, null, null);
      break;
    }
    case 'bath': {
      // sitting in the tub, arms on the rim, splashing now and then
      const sp = Math.max(0, Math.sin(t * 5)) * (p.splash ? 1 : 0);
      arm(0, 1.1 + sp * 0.6, -0.3, -0.8); arm(1, 1.1 + sp * 0.6, -0.3, -0.8);
      head(-0.15, Math.sin(t * 0.6) * 0.2, 0.12);
      break;
    }
  }
}

/** Absolute yaw a pose wants (or undefined). `camA` = angle from her toward the camera. */
export function poseYaw(c, camA) {
  const p = c.pose; if (!p) return undefined;
  if (p.yaw != null) return p.yaw;
  if (p.faceCam === true) return camA;
  if (p.kind === 'lie') return camA + (p.side ? -1 : 1) * PI / 2;
  if (['chair', 'swing', 'rock', 'bath', 'gamepad', 'phone', 'puppet', 'raise', 'sip', 'wave', 'hug', 'admire', 'ear', 'shiver'].includes(p.kind) && p.faceCam !== false) return camA;
  return undefined;
}
