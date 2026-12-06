// Phase 16: star portals, Gloomlings and cozy co-op battles.
// You (the Star Keeper) open a swirling portal at the edge of the hollow; little Gloomlings tumble out and get up to
// mischief. Your witches fight in their own styles (bold ones up front with big spells, shy ones heal and shield
// from the back, playful ones lay traps, tinkerers build gadget turrets), call out targets, combo their spells,
// learn which magic each Gloomling dislikes, rescue friends who got dizzy, and chatter the whole time.
// Nobody gets hurt: Gloomlings burst into confetti and star shards; a witch at 0 puff just curls up dizzy until
// a friend (or you) wakes her. If everyone is dizzy, the Gloomlings get sleepy and go home. No penalty, ever.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline } from '../render.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { isHumanoid } from '../character-art.js';
import { walkRegion, inHouse } from '../world.js';
import { MAIN_S, markBusy } from '../util.js';
import { rand, pick, chance, clamp, dist, TAU, uid } from '../util.js';
import { SCHOOLS, SCHOOL_IDS } from '../magic/spells.js';
import { ATTACKS, pickAttack } from '../magic/attacks.js';
import { ACHIEVEMENTS } from '../goals.js';
import { EL_IDS, BEATS, WHY, mult, weakTo, MINIONS, MINI, BOSSES, FOE, FAMILIES, TRIBES, DIFFS, SIZES, TRIALS, TRIAL, endlessWave, waveScale, BOOSTS } from './gloomlings.js';

const R_ARENA = 0.8;
const LAMP_RE = /lamp|lantern|candle|torch|light|glow/;
const MIRROR_RE = /mirror/;
// Portals need a rest between openings (no pressure: just a gentle cooldown). Surprise portals only come in the open
// garden, never in calm mode, and always announce themselves first.
const COOLDOWN_MS = 6 * 60 * 1000, COOLDOWN_CALM_MS = 12 * 60 * 1000;
const SURPRISE_GAP_MS = [4 * 60 * 1000, 9 * 60 * 1000];   // extra wait after the cooldown before a surprise can come
const WARN_S = 9;
const EDGE_NAME = { back: 'far side', left: 'left side', right: 'right side', front: 'near side' };
const EDGES = { back: -Math.PI / 2, left: Math.PI, right: 0, front: Math.PI / 2 };
const MK = (geo, col, ol = 0.04, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const BA = (g) => (g.save.data.battle ||= {});
/** The very first fight, when the portal tears open: a gentle mix of every kind of Tangle creature. */
const RIFT = { id: 0, name: 'The First Rift', goal: 'defeat', waves: [[['wisp', 1], ['burr', 1], ['mouse', 1]], [['puddle', 1], ['owlet', 1], ['candle', 1], ['jack', 1]]], tip: 'Shoo them home! Bop them with magic and they poof back through the portal.' };
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- awards ----------
const AWARDS = [
  { id: 'b_first', icon: '🌀', name: 'Portal opener', desc: 'Open your first star portal', test: (g) => (BA(g).rounds || 0) >= 1 },
  { id: 'b_poof100', icon: '🎊', name: 'Confetti cannon', desc: 'Poof 100 Gloomlings', test: (g) => (BA(g).poofs || 0) >= 100 },
  { id: 'b_boss', icon: '👑', name: 'Gloom-hugger', desc: 'Calm down a boss', test: (g) => Object.keys(BA(g).bosses || {}).length >= 1 },
  { id: 'b_flawless', icon: '🛡️', name: 'Not a scratch', desc: 'Calm down a boss with nobody getting dizzy', test: (g) => !!BA(g).flawless },
  { id: 'b_combo', icon: '🔗', name: 'Combo queens', desc: 'Reach a 25-hit combo', test: (g) => (BA(g).bestCombo || 0) >= 25 },
  { id: 'b_wave10', icon: '🌊', name: 'Tenth wave', desc: 'Reach wave 10 in Portal Mode', test: (g) => (BA(g).best || 0) >= 10 },
  { id: 'b_trials', icon: '📜', name: 'Trial blazers', desc: 'Clear 16 Story Trials', test: (g) => Object.keys(BA(g).trials || {}).length >= 16 },
  { id: 'b_allstar', icon: '🌟', name: 'Every star', desc: 'Three stars on every Story Trial', test: (g) => TRIALS.every((t) => (BA(g).trials?.[t.id] || 0) >= 3) },
  { id: 'b_learn', icon: '📚', name: 'Know your Gloomlings', desc: 'Your friends learned 12 weaknesses', test: (g) => Object.keys(BA(g).learned || {}).length >= 12 },
];
for (const a of AWARDS) if (!ACHIEVEMENTS.some((x) => x.id === a.id)) ACHIEVEMENTS.push(a);

// ---------- Gloomling models ----------
function eyes(g, y, z, sp = 0.32, s = 0.16) {
  for (const sx of [-1, 1]) {
    const e = at(new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), new THREE.MeshBasicMaterial({ color: '#2b1d33' })), sx * sp, y, z); g.add(e);
    e.add(at(new THREE.Mesh(new THREE.SphereGeometry(s * 0.35, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })), -s * 0.3, s * 0.35, s * 0.7));
  }
  const m = at(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#2b1d33' })), 0, y - 0.25, z - 0.02); m.rotation.z = Math.PI; g.add(m);
  for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), new THREE.MeshBasicMaterial({ color: '#ff9aa8', transparent: true, opacity: 0.6 })), sx * 0.5, y - 0.18, z - 0.03));
}
export function buildFoe(def) {
  const g = new THREE.Group(), body = new THREE.Group(), u = { body, wings: [], spin: [] };
  g.add(body);
  const c1 = def.col, c2 = def.col2, sh = def.shape;
  const put = (m) => { body.add(m); return m; };   // add() returns the parent, so chain on the child instead
  const blob = (sy = 0.85) => { const b = MK(new THREE.SphereGeometry(1, 18, 14), c1); b.scale.set(1, sy, 1); b.position.y = sy; body.add(b); return b; };
  switch (sh) {
    case 'rock': { const b = MK(new THREE.DodecahedronGeometry(1, 0), c1, 0.05); b.position.y = 0.85; b.scale.set(1.05, 0.85, 1); body.add(b); for (let i = 0; i < 3; i++) put(at(MK(new THREE.DodecahedronGeometry(0.22, 0), c2, 0.02), rand(-0.6, 0.6), 1.5 + rand(0, 0.15), rand(-0.3, 0.3))); eyes(body, 1.0, 0.82); break; }
    case 'bat': { blob(0.8); eyes(body, 0.95, 0.85); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.9, 3), new THREE.MeshBasicMaterial({ color: c2, side: THREE.DoubleSide })); const p = new THREE.Group(); p.position.set(s * 0.8, 0.9, -0.1); w.rotation.z = s > 0 ? -0.3 : Math.PI + 0.3; w.position.x = s * 0.6; p.add(w); body.add(p); u.wings.push([p, s]); } for (const s of [-1, 1]) put(at(MK(new THREE.ConeGeometry(0.22, 0.5, 4), c1, 0.02), s * 0.45, 1.65, 0)); break; }
    case 'sock': { const b = MK(new THREE.CapsuleGeometry(0.62, 1.0, 6, 14), c1); b.position.y = 1.1; body.add(b); put(at(MK(new THREE.CapsuleGeometry(0.5, 0.5, 6, 12), c1, 0.03), 0.45, 0.45, 0)).rotation.z = Math.PI / 2; for (let i = 0; i < 2; i++) put(at(MK(new THREE.TorusGeometry(0.63, 0.09, 6, 18), c2, 0), 0, 1.5 + i * 0.3, 0)).rotation.x = Math.PI / 2; eyes(body, 1.25, 0.58, 0.25, 0.13); break; }
    case 'wisp': { const b = at(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: c1 })), 0, 0.9, 0); body.add(b); const halo = at(new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 12), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.35, depthWrite: false })), 0, 0.9, 0); body.add(halo); u.glow = halo; eyes(body, 1.0, 0.86); break; }
    case 'mug': { const b = MK(new THREE.CylinderGeometry(0.85, 0.75, 1.5, 16), c1); b.position.y = 0.75; body.add(b); put(at(MK(new THREE.TorusGeometry(0.4, 0.13, 8, 14), c1, 0.03), 0.95, 0.8, 0)); put(at(MK(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 16), '#8a5f4e', 0), 0, 1.47, 0)); eyes(body, 0.95, 0.8); break; }
    case 'slug': { const b = MK(new THREE.CapsuleGeometry(0.6, 1.2, 6, 14), c1); b.rotation.x = Math.PI / 2; b.position.set(0, 0.6, -0.2); body.add(b); const h = MK(new THREE.SphereGeometry(0.7, 14, 10), c1); h.position.set(0, 1.0, 0.45); body.add(h); for (const s of [-1, 1]) { put(at(MK(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), c1, 0.02), s * 0.3, 1.8, 0.5)); put(at(MK(new THREE.SphereGeometry(0.13, 8, 6), c2, 0.02), s * 0.3, 2.1, 0.5)); } eyes(body, 1.05, 1.1, 0.27, 0.13); break; }
    case 'snow': { const b = MK(new THREE.SphereGeometry(1, 16, 12), c1); b.position.y = 0.8; body.add(b); put(at(MK(new THREE.SphereGeometry(0.62, 14, 10), c2), 0, 1.85, 0)); put(at(MK(new THREE.ConeGeometry(0.12, 0.5, 8), '#ff9a3d', 0.02), 0, 1.85, 0.75)).rotation.x = Math.PI / 2; eyes(body, 2.05, 0.52, 0.22, 0.1); break; }
    case 'bun': { blob(0.8); for (const s of [-1, 1]) put(at(MK(new THREE.CapsuleGeometry(0.2, 0.8, 4, 8), c1, 0.03), s * 0.35, 1.9, -0.1)).rotation.z = s * -0.2; put(at(MK(new THREE.SphereGeometry(0.3, 10, 8), c2, 0.02), 0, 0.6, -0.95)); eyes(body, 1.0, 0.86); break; }
    case 'twig': { const b = MK(new THREE.CylinderGeometry(0.55, 0.75, 1.6, 8), c2); b.position.y = 0.8; body.add(b); for (let i = 0; i < 4; i++) { const l = at(MK(new THREE.SphereGeometry(0.4, 8, 6), c1, 0.02), Math.cos(i * 1.6) * 0.5, 1.7 + (i % 2) * 0.2, Math.sin(i * 1.6) * 0.5); l.scale.set(1, 0.5, 1); body.add(l); } eyes(body, 1.0, 0.68, 0.25, 0.13); break; }
    case 'ghost': { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 0.9, 8, 16), new THREE.MeshToonMaterial({ color: c1, transparent: true, opacity: 0.85 })); b.position.y = 1.1; body.add(b); u.fade = b; for (let i = 0; i < 4; i++) put(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 6), b.material), Math.cos(i * 1.57) * 0.55, 0.25, Math.sin(i * 1.57) * 0.55)).rotation.x = Math.PI; eyes(body, 1.3, 0.78); break; }
    case 'crab': { blob(0.6); for (const s of [-1, 1]) { const cl = at(MK(new THREE.SphereGeometry(0.38, 10, 8), c1, 0.03), s * 1.15, 0.8, 0.3); cl.scale.set(1, 0.7, 0.6); body.add(cl); u.spin.push(cl); for (let i = 0; i < 2; i++) put(at(MK(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 5), c1, 0.01), s * (0.6 + i * 0.25), 0.2, -0.2)).rotation.z = s * 0.8; } for (const s of [-1, 1]) put(at(MK(new THREE.SphereGeometry(0.17, 8, 6), '#ffffff', 0.02), s * 0.3, 1.4, 0.4)); eyes(body, 0.8, 0.8); break; }
    case 'cloud': { for (const [x, y, s] of [[0, 0.9, 0.9], [-0.7, 0.7, 0.6], [0.7, 0.7, 0.6], [-0.35, 1.4, 0.55], [0.4, 1.35, 0.6]]) put(at(MK(new THREE.SphereGeometry(s, 14, 10), c1, 0.03), x, y, 0)); eyes(body, 1.0, 0.85); if (def.beh === 'dash') put(at(MK(new THREE.ConeGeometry(0.15, 0.6, 4), c2, 0.02), 0.9, 0.2, 0)).rotation.z = 0.4; break; }
    case 'moth': { blob(0.85); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), new THREE.MeshBasicMaterial({ color: c2, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); const p = new THREE.Group(); p.position.set(s * 0.5, 1.0, -0.4); w.position.x = s * 0.7; p.add(w); body.add(p); u.wings.push([p, s]); } for (const s of [-1, 1]) put(at(MK(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 4), '#6b5aa3', 0.01), s * 0.25, 1.85, 0.2)).rotation.z = s * -0.4; eyes(body, 1.0, 0.86); break; }
    case 'jelly': { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: c1, transparent: true, opacity: 0.85 })); b.scale.set(1, 1.2, 1); body.add(b); put(at(new THREE.Mesh(new THREE.CircleGeometry(1, 18), b.material), 0, 0.01, 0)).rotation.x = -Math.PI / 2; put(at(MK(new THREE.SphereGeometry(0.2, 8, 6), '#ff6b8a', 0.02), 0, 1.3, 0)); u.wobble = b; eyes(body, 0.6, 0.9); break; }
    case 'imp': { blob(0.8); const hat = MK(new THREE.ConeGeometry(0.7, 1.3, 10), c2, 0.03); hat.position.set(0, 2.0, 0); hat.rotation.z = 0.25; body.add(hat); eyes(body, 1.0, 0.86); break; }
    case 'pup': { blob(0.75); for (const s of [-1, 1]) put(at(MK(new THREE.SphereGeometry(0.32, 10, 8), c2, 0.02), s * 0.75, 1.3, 0)).scale.set(0.6, 1.2, 0.6); const t = at(MK(new THREE.CapsuleGeometry(0.12, 0.5, 4, 6), c1, 0.02), 0, 0.9, -1.0); t.rotation.x = -0.6; body.add(t); u.tail = t; eyes(body, 0.95, 0.82); break; }
    case 'sprout': { blob(0.8); put(at(MK(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 5), '#7fb069', 0.01), 0, 1.9, 0)); for (const s of [-1, 1]) { const l = at(MK(new THREE.SphereGeometry(0.3, 8, 6), c2, 0.02), s * 0.3, 2.2, 0); l.scale.set(1, 0.35, 0.6); body.add(l); } eyes(body, 0.95, 0.85); break; }
    case 'kit': { blob(0.8); for (const s of [-1, 1]) put(at(MK(new THREE.ConeGeometry(0.3, 0.7, 4), c1, 0.02), s * 0.5, 1.75, 0)); const t = at(MK(new THREE.ConeGeometry(0.4, 1.3, 8), c2, 0.02), 0, 0.8, -1.1); t.rotation.x = -1.2; body.add(t); u.tail = t; eyes(body, 0.95, 0.85); break; }
    // ---- Bramblings ----
    case 'burr': { blob(0.85); for (let i = 0; i < 22; i++) { const a = i * 2.4, e = Math.acos(1 - 2 * ((i + 0.5) / 22)); const d = new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e) * 0.85, Math.sin(e) * Math.sin(a)); if (d.z > 0.55 && Math.abs(d.y) < 0.4) continue; const sp = MK(new THREE.ConeGeometry(0.13, 0.42, 5), c2, 0.015); sp.position.copy(d).multiplyScalar(1.02).add(new THREE.Vector3(0, 0.85, 0)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); body.add(sp); } eyes(body, 0.95, 0.86); break; }
    case 'flytrap': { put(at(MK(new THREE.CylinderGeometry(0.6, 0.45, 0.6, 12), '#c98d5e'), 0, 0.3, 0)); put(at(MK(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 12), '#a86e44', 0.02), 0, 0.62, 0)); put(at(MK(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 6), '#5f9a4e', 0.015), 0, 0.95, 0)); const head = new THREE.Group(); head.position.set(0, 1.45, 0.1); body.add(head); for (const s of [-1, 1]) { const j = MK(new THREE.SphereGeometry(0.55, 14, 10, 0, TAU, 0, Math.PI / 2), c1, 0.025); j.rotation.x = s > 0 ? 0.25 : Math.PI - 0.25; j.scale.set(1, 0.7, 1); head.add(j); for (let i = 0; i < 5; i++) { const t = at(MK(new THREE.ConeGeometry(0.05, 0.18, 4), '#fff6ea', 0), Math.cos(i / 4 * Math.PI) * 0.45, s * 0.04, Math.sin(i / 4 * Math.PI) * 0.45); t.rotation.x = s > 0 ? Math.PI : 0; head.add(t); } u.spin.push(j); } head.add(at(MK(new THREE.SphereGeometry(0.28, 10, 8), c2, 0), 0, 0, 0.05)); eyes(head, 0.42, 0.42, 0.22, 0.11); for (const s of [-1, 1]) { const l = at(MK(new THREE.SphereGeometry(0.3, 8, 6), '#7fb069', 0.015), s * 0.38, 0.95, 0); l.scale.set(1, 0.25, 0.55); l.rotation.z = s * -0.5; body.add(l); } break; }
    case 'dandelion': { put(at(MK(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), '#7fb069', 0.015), 0, 0.55, 0)); const pf = at(new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshToonMaterial({ color: c1, transparent: true, opacity: 0.75 })), 0, 1.55, 0); body.add(pf); for (let i = 0; i < 26; i++) { const a = i * 2.4, e = Math.acos(1 - 2 * ((i + 0.5) / 26)); put(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })), Math.sin(e) * Math.cos(a) * 0.95, 1.55 + Math.cos(e) * 0.95, Math.sin(e) * Math.sin(a) * 0.95)); } put(at(MK(new THREE.SphereGeometry(0.35, 10, 8), c2, 0.02), 0, 1.55, 0.5)); eyes(body, 1.6, 0.82, 0.16, 0.08); for (const s of [-1, 1]) { const l = at(MK(new THREE.SphereGeometry(0.28, 8, 6), '#8fd47a', 0.015), s * 0.3, 0.2, 0); l.scale.set(1, 0.25, 0.5); body.add(l); } break; }
    case 'hedgehog': { const b = MK(new THREE.SphereGeometry(1, 16, 12), c1); b.scale.set(1, 0.75, 1.15); b.position.y = 0.7; body.add(b); for (let i = 0; i < 30; i++) { const a = rand(-2.6, 2.6) + Math.PI, e = rand(0.2, 1.4); const d = new THREE.Vector3(Math.sin(e) * Math.sin(a), Math.cos(e), Math.sin(e) * Math.cos(a)); if (d.z > 0.3) continue; const sp = MK(new THREE.ConeGeometry(0.1, 0.55, 4), i % 3 ? '#6a4a32' : '#7fb069', 0.012); sp.position.set(d.x * 1.0, 0.7 + d.y * 0.75, d.z * 1.15); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); body.add(sp); } const face = MK(new THREE.SphereGeometry(0.55, 12, 10), c2, 0.02); face.position.set(0, 0.6, 0.85); face.scale.set(1, 0.85, 0.8); body.add(face); put(at(MK(new THREE.SphereGeometry(0.12, 8, 6), '#2b1d33', 0), 0, 0.55, 1.33)); eyes(body, 0.78, 1.15, 0.22, 0.1); for (let i = 0; i < 3; i++) put(at(MK(new THREE.SphereGeometry(0.1, 6, 4), '#ff6b8a', 0.01), rand(-0.5, 0.5), 1.45, rand(-0.6, 0))); break; }
    case 'toadstool': { const st = MK(new THREE.CylinderGeometry(0.45, 0.6, 0.9, 12), c2); st.position.y = 0.45; body.add(st); const cap = MK(new THREE.SphereGeometry(1, 18, 12, 0, TAU, 0, Math.PI / 2), c1, 0.03); cap.scale.set(1.05, 0.7, 1.05); cap.position.y = 0.85; body.add(cap); for (let i = 0; i < 7; i++) { const a = i * 0.9, e = 0.45 + (i % 3) * 0.3; put(at(MK(new THREE.SphereGeometry(0.13, 8, 6), '#fff6ea', 0), Math.sin(e) * Math.cos(a) * 1.02, 0.85 + Math.cos(e) * 0.72, Math.sin(e) * Math.sin(a) * 1.02)); } eyes(body, 0.55, 0.6, 0.2, 0.1); break; }
    // ---- Clockwork Critters ----
    case 'mouse': { const b = MK(new THREE.SphereGeometry(0.8, 14, 10), c1); b.scale.set(0.85, 0.75, 1.25); b.position.y = 0.6; body.add(b); for (const s of [-1, 1]) { const e = MK(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 14), c1, 0.02); e.rotation.x = Math.PI / 2; e.position.set(s * 0.45, 1.25, 0.25); body.add(e); put(at(MK(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 12), '#ffb3c7', 0), s * 0.45, 1.25, 0.3)).rotation.x = Math.PI / 2; } put(at(MK(new THREE.SphereGeometry(0.1, 8, 6), '#ff8fae', 0.01), 0, 0.6, 1.03)); eyes(body, 0.8, 0.85, 0.22, 0.1); const key = new THREE.Group(); key.position.set(0, 1.15, -0.4); body.add(key); key.add(at(MK(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), c2, 0.01), 0, 0, 0)); for (const s of [-1, 1]) key.add(at(MK(new THREE.TorusGeometry(0.18, 0.06, 6, 12), c2, 0.01), s * 0.2, 0.22, 0)); (u.turn ||= []).push(key); const t = at(MK(new THREE.TorusGeometry(0.4, 0.04, 6, 14, Math.PI * 1.2), '#ff8fae', 0), 0, 0.5, -1.05); t.rotation.y = Math.PI / 2; body.add(t); break; }
    case 'cogbug': { const sh = MK(new THREE.SphereGeometry(0.9, 16, 10, 0, TAU, 0, Math.PI / 2), c1, 0.03); sh.scale.set(1, 0.8, 1.15); sh.position.y = 0.4; body.add(sh); const gear = new THREE.Group(); gear.position.set(0, 1.05, -0.1); gear.rotation.x = Math.PI / 2; body.add(gear); gear.add(MK(new THREE.TorusGeometry(0.4, 0.12, 6, 16), c2, 0.015)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; gear.add(at(MK(new THREE.BoxGeometry(0.16, 0.16, 0.16), c2, 0.01), Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0)); } (u.turn2 ||= []).push(gear); const hd = MK(new THREE.SphereGeometry(0.4, 12, 8), '#6b5a4a', 0.02); hd.position.set(0, 0.45, 0.95); body.add(hd); eyes(body, 0.55, 1.28, 0.16, 0.08); for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, z = -0.4 + (i % 3) * 0.45; const l = at(MK(new THREE.CylinderGeometry(0.05, 0.04, 0.5, 5), '#6b5a4a', 0.01), s * 0.9, 0.2, z); l.rotation.z = s * 1.0; body.add(l); u.spin.push(l); } break; }
    case 'jackbox': { put(at(MK(new THREE.BoxGeometry(1.2, 0.9, 1.2), c1, 0.03), 0, 0.45, 0)); for (const [x, z] of [[0, 0.61], [0.61, 0]]) { const d = at(MK(new THREE.BoxGeometry(x ? 0.02 : 0.5, 0.5, x ? 0.5 : 0.02), c2, 0), x, 0.45, z); body.add(d); } const lid = MK(new THREE.BoxGeometry(1.25, 0.1, 1.25), c2, 0.02); lid.position.set(0, 0.95, -0.55); lid.rotation.x = -1.2; body.add(lid); const spring = MK(new THREE.TorusGeometry(0.22, 0.05, 6, 14), '#c9c2d6', 0.01); for (let i = 0; i < 3; i++) put(at(spring.clone(), 0, 1.0 + i * 0.15, 0)).rotation.x = Math.PI / 2; const hd = MK(new THREE.SphereGeometry(0.55, 14, 10), '#fff1dc', 0.025); hd.position.y = 1.85; body.add(hd); u.wobble = hd; const hat = MK(new THREE.ConeGeometry(0.4, 0.6, 8), c2, 0.02); hat.position.y = 2.5; hat.rotation.z = 0.3; body.add(hat); put(at(MK(new THREE.SphereGeometry(0.1, 8, 6), '#ffe39b', 0), 0.18, 2.78, 0)); eyes(body, 1.9, 0.48, 0.2, 0.1); break; }
    case 'kettle': { const b = MK(new THREE.SphereGeometry(0.85, 16, 12), c1); b.scale.set(1, 0.85, 1); b.position.y = 0.72; body.add(b); put(at(MK(new THREE.CylinderGeometry(0.4, 0.5, 0.18, 14), c1, 0.02), 0, 1.4, 0)); put(at(MK(new THREE.SphereGeometry(0.14, 8, 6), c2, 0.01), 0, 1.55, 0)); const sp = MK(new THREE.CylinderGeometry(0.08, 0.16, 0.7, 8), c1, 0.02); sp.position.set(0.85, 0.95, 0); sp.rotation.z = -0.9; body.add(sp); const h = MK(new THREE.TorusGeometry(0.45, 0.07, 6, 14, Math.PI), '#6b5a4a', 0.015); h.position.set(0, 1.45, 0); h.rotation.y = Math.PI / 2; body.add(h); const steam = at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })), 1.3, 1.35, 0); body.add(steam); u.glow = steam; eyes(body, 0.8, 0.82, 0.25, 0.11); break; }
    case 'drummer': { put(at(MK(new THREE.CylinderGeometry(0.45, 0.5, 1.0, 12), c1), 0, 0.85, 0)); for (const s of [-1, 1]) put(at(MK(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 8), '#2b2b4a', 0.015), s * 0.22, 0.2, 0)); const hd = MK(new THREE.SphereGeometry(0.42, 12, 10), '#fff1dc', 0.02); hd.position.y = 1.65; body.add(hd); const hat = MK(new THREE.CylinderGeometry(0.35, 0.38, 0.6, 12), '#2b2b4a', 0.02); hat.position.y = 2.15; body.add(hat); put(at(MK(new THREE.SphereGeometry(0.09, 6, 4), c2, 0), 0, 2.15, 0.36)); const dr = MK(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 14), c2, 0.02); dr.position.set(0, 0.85, 0.6); dr.rotation.x = Math.PI / 2; body.add(dr); for (const s of [-1, 1]) { const st = at(MK(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), '#c98d5e', 0.01), s * 0.3, 1.3, 0.7); st.rotation.x = 0.8; body.add(st); u.spin.push(st); } (u.turn ||= []).push(at(MK(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), '#ffcf4a', 0.01), 0, 0.95, -0.55)); body.add(u.turn[u.turn.length - 1]); eyes(body, 1.7, 0.38, 0.15, 0.08); break; }
    // ---- Mistfolk ----
    case 'owl': { const b = MK(new THREE.SphereGeometry(0.85, 16, 12), c1); b.scale.set(1, 1.1, 0.95); b.position.y = 0.95; body.add(b); const bel = MK(new THREE.SphereGeometry(0.6, 12, 10), c2, 0); bel.position.set(0, 0.8, 0.4); bel.scale.set(1, 1.1, 0.6); body.add(bel); for (const s of [-1, 1]) { put(at(MK(new THREE.ConeGeometry(0.18, 0.4, 4), c1, 0.015), s * 0.5, 1.95, 0)); put(at(MK(new THREE.CircleGeometry(0.28, 14), '#fff6ea', 0), s * 0.28, 1.25, 0.8)); const w = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), toon(c1)); w.scale.set(0.3, 0.9, 0.7); const p = new THREE.Group(); p.position.set(s * 0.8, 1.0, 0); w.position.x = s * 0.15; p.add(w); body.add(p); u.wings.push([p, s]); } put(at(MK(new THREE.ConeGeometry(0.09, 0.22, 4), '#ffcf4a', 0.01), 0, 1.05, 0.88)).rotation.x = Math.PI / 2 + 0.3; eyes(body, 1.25, 0.86, 0.28, 0.12); put(at(MK(new THREE.ConeGeometry(0.4, 0.5, 10), '#6b5aa3', 0.02), 0.1, 2.15, 0)).rotation.z = 0.3; break; }
    case 'fish': { const b = MK(new THREE.SphereGeometry(0.75, 16, 12), c1); b.scale.set(0.8, 0.9, 1.3); b.position.y = 0.9; body.add(b); put(at(MK(new THREE.SphereGeometry(0.55, 12, 8), '#e6f0ff', 0), 0, 0.72, 0.35)).scale.set(0.9, 0.6, 1); const tl = MK(new THREE.ConeGeometry(0.5, 0.7, 4), c1, 0.02); tl.position.set(0, 0.9, -1.15); tl.rotation.x = -Math.PI / 2; tl.scale.z = 0.25; body.add(tl); u.tail = tl; for (const s of [-1, 1]) { const f = MK(new THREE.ConeGeometry(0.2, 0.4, 3), c1, 0.01); f.position.set(s * 0.6, 0.75, 0.1); f.rotation.z = s * 1.6; body.add(f); u.spin.push(f); } const rod = MK(new THREE.TorusGeometry(0.45, 0.035, 5, 12, Math.PI * 0.9), '#2b3a6e', 0.01); rod.position.set(0, 1.55, 0.6); rod.rotation.y = Math.PI / 2; body.add(rod); const lt = at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: c2 })), 0, 1.6, 1.05); body.add(lt); const halo = at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.35, depthWrite: false })), 0, 1.6, 1.05); body.add(halo); u.glow = halo; eyes(body, 1.05, 0.88, 0.3, 0.12); break; }
    case 'cat': { const mat = new THREE.MeshToonMaterial({ color: c1, transparent: true, opacity: 0.85 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), mat); b.scale.set(0.85, 0.8, 1.15); b.position.y = 0.65; body.add(b); u.fade = b; const hd = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), mat); hd.position.set(0, 1.35, 0.45); body.add(hd); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 4), mat); e.position.set(s * 0.32, 1.85, 0.4); body.add(e); for (let i = 0; i < 2; i++) { const wh = at(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 3), new THREE.MeshBasicMaterial({ color: '#ffffff' })), s * 0.45, 1.25 - i * 0.07, 0.9); wh.rotation.z = Math.PI / 2 + s * (0.1 - i * 0.2); body.add(wh); } } const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.9, 4, 8), mat); tl.position.set(0, 1.0, -0.95); tl.rotation.x = -0.5; body.add(tl); u.tail = tl; for (let i = 0; i < 4; i++) put(at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.25, depthWrite: false })), Math.cos(i * 1.6) * 0.7, 0.25, Math.sin(i * 1.6) * 0.7)); eyes(body, 1.4, 0.95, 0.2, 0.1); break; }
    case 'snail': { const b = MK(new THREE.CapsuleGeometry(0.4, 1.3, 6, 12), '#e6dcff'); b.rotation.x = Math.PI / 2; b.position.set(0, 0.35, 0.1); body.add(b); const hd = MK(new THREE.SphereGeometry(0.42, 12, 10), '#e6dcff', 0.02); hd.position.set(0, 0.75, 0.85); body.add(hd); for (const s of [-1, 1]) { put(at(MK(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), '#e6dcff', 0.01), s * 0.18, 1.3, 0.9)); put(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff6a8' })), s * 0.18, 1.58, 0.9)); } const shell = new THREE.Group(); shell.position.set(0, 1.05, -0.25); body.add(shell); for (let i = 0; i < 4; i++) { const r = 0.7 - i * 0.16; shell.add(at(MK(new THREE.TorusGeometry(r, 0.15 - i * 0.02, 8, 20), i % 2 ? c2 : c1, 0.015), 0, 0, i * 0.05)); } shell.add(MK(new THREE.SphereGeometry(0.5, 12, 10), c2, 0)); for (let i = 0; i < 8; i++) shell.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#fff6c8' })), rand(-0.5, 0.5), rand(-0.5, 0.5), 0.35)); (u.turn2 ||= []).push(shell); eyes(body, 0.8, 1.2, 0.17, 0.08); break; }
    // ---- Embers ----
    case 'newt': { const b = MK(new THREE.CapsuleGeometry(0.35, 1.2, 6, 12), c1); b.rotation.x = Math.PI / 2; b.position.y = 0.4; body.add(b); const hd = MK(new THREE.SphereGeometry(0.45, 12, 10), c1, 0.02); hd.scale.set(1.1, 0.75, 1.1); hd.position.set(0, 0.5, 0.9); body.add(hd); const tl = MK(new THREE.ConeGeometry(0.3, 1.2, 8), c1, 0.02); tl.position.set(0, 0.35, -1.3); tl.rotation.x = -Math.PI / 2; body.add(tl); u.tail = tl; for (const [x, z] of [[-1, 0.4], [1, 0.4], [-1, -0.4], [1, -0.4]]) put(at(MK(new THREE.SphereGeometry(0.16, 8, 6), c1, 0.01), x * 0.42, 0.12, z)); for (let i = 0; i < 4; i++) put(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: c2 })), (i % 2 ? 0.15 : -0.15), 0.72, 0.5 - i * 0.35)); eyes(body, 0.7, 1.2, 0.22, 0.1); break; }
    case 'candle': { const b = MK(new THREE.CylinderGeometry(0.5, 0.55, 1.4, 14), c1); b.position.y = 0.7; body.add(b); for (let i = 0; i < 3; i++) { const d = MK(new THREE.CapsuleGeometry(0.08, 0.3, 4, 6), c1, 0.01); d.position.set(Math.cos(i * 2.2) * 0.5, 1.15 - i * 0.12, Math.sin(i * 2.2) * 0.5); body.add(d); } put(at(MK(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 5), '#2b1d33', 0), 0, 1.5, 0)); const fl = at(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 10), new THREE.MeshBasicMaterial({ color: c2 })), 0, 1.85, 0); body.add(fl); u.wobble = fl; const halo = at(new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe39b', transparent: true, opacity: 0.3, depthWrite: false })), 0, 1.8, 0); body.add(halo); u.glow = halo; put(at(MK(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 16), '#ffcf4a', 0.02), 0, 0.05, 0)); eyes(body, 0.95, 0.52, 0.2, 0.1); break; }
    case 'match': { put(at(MK(new THREE.BoxGeometry(0.4, 1.5, 0.4), c1, 0.02), 0, 0.75, 0)); const hd = MK(new THREE.SphereGeometry(0.4, 12, 10), c2, 0.02); hd.scale.set(1, 1.2, 1); hd.position.y = 1.7; body.add(hd); const sp = at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe39b', transparent: true, opacity: 0.4, depthWrite: false })), 0, 2.15, 0); body.add(sp); u.glow = sp; for (const s of [-1, 1]) { const a = at(MK(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 4), '#2b1d33', 0), s * 0.35, 0.95, 0); a.rotation.z = s * 0.9; body.add(a); u.spin.push(a); } eyes(body, 1.7, 0.4, 0.15, 0.08); break; }
    case 'toad': { const b = MK(new THREE.SphereGeometry(1, 16, 12), c1); b.scale.set(1.15, 0.65, 1); b.position.y = 0.6; body.add(b); for (const s of [-1, 1]) { put(at(MK(new THREE.SphereGeometry(0.32, 12, 10), c1, 0.02), s * 0.5, 1.1, 0.45)); put(at(MK(new THREE.SphereGeometry(0.32, 10, 8), c1, 0.02), s * 0.95, 0.2, 0.4)).scale.set(1, 0.4, 1.3); } for (let i = 0; i < 6; i++) put(at(new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), new THREE.MeshBasicMaterial({ color: c2 })), Math.cos(i * 1.1) * 0.75, 0.95, Math.sin(i * 1.1) * 0.5 - 0.2)); const m = MK(new THREE.TorusGeometry(0.4, 0.04, 5, 14, Math.PI), '#2b1d33', 0); m.position.set(0, 0.65, 0.95); m.rotation.z = Math.PI; body.add(m); eyes(body, 1.15, 0.72, 0.5, 0.13); break; }
    case 'bug': { const b = MK(new THREE.SphereGeometry(0.6, 14, 10), '#4a6a5a'); b.scale.set(0.9, 0.85, 1.1); b.position.y = 0.9; body.add(b); const bt = at(new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshBasicMaterial({ color: c2 })), 0, 0.75, -0.6); body.add(bt); const halo = at(new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.3, depthWrite: false })), 0, 0.75, -0.6); body.add(halo); u.glow = halo; for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), new THREE.MeshBasicMaterial({ color: '#e6f4ff', side: THREE.DoubleSide, transparent: true, opacity: 0.7 })); w.scale.set(0.6, 1, 1); const p = new THREE.Group(); p.position.set(s * 0.3, 1.35, -0.1); w.position.x = s * 0.4; w.rotation.x = -0.4; p.add(w); body.add(p); u.wings.push([p, s]); put(at(MK(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 4), '#2b1d33', 0), s * 0.18, 1.55, 0.5)).rotation.z = s * -0.4; } eyes(body, 1.0, 0.82, 0.22, 0.11); break; }
    // ---- big ones ----
    case 'bear': { const b = MK(new THREE.SphereGeometry(1, 16, 12), c1); b.scale.set(1, 0.9, 0.9); b.position.y = 0.95; body.add(b); const hd = MK(new THREE.SphereGeometry(0.62, 14, 10), c1, 0.03); hd.position.set(0, 1.95, 0.25); body.add(hd); for (const s of [-1, 1]) { put(at(MK(new THREE.SphereGeometry(0.22, 10, 8), c1, 0.02), s * 0.5, 2.45, 0.15)); put(at(MK(new THREE.SphereGeometry(0.32, 10, 8), c1, 0.02), s * 0.75, 0.3, 0.35)); } put(at(MK(new THREE.SphereGeometry(0.28, 10, 8), '#d6b48a', 0.015), 0, 1.82, 0.78)); put(at(MK(new THREE.SphereGeometry(0.1, 8, 6), '#2b1d33', 0), 0, 1.9, 1.04)); for (let i = 0; i < 14; i++) { const l = at(MK(new THREE.SphereGeometry(rand(0.18, 0.3), 8, 6), i % 3 ? c2 : '#7fb069', 0.012), rand(-0.9, 0.9), rand(0.7, 1.7), rand(-0.8, 0.2)); l.scale.y = 0.6; body.add(l); } for (let i = 0; i < 4; i++) put(at(MK(new THREE.SphereGeometry(0.1, 6, 4), '#ff8fae', 0), rand(-0.6, 0.6), 1.75, rand(-0.6, 0))); eyes(body, 2.05, 0.75, 0.24, 0.11); break; }
    case 'tortoise': { const sh = MK(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, Math.PI / 2), c1, 0.03); sh.scale.set(1.15, 0.9, 1.25); sh.position.y = 0.35; body.add(sh); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(at(MK(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 6), c2, 0.01), Math.cos(a) * 0.65, 0.95, Math.sin(a) * 0.65)).rotation.x = 0.4 * Math.sin(a); } const gear = new THREE.Group(); gear.position.y = 1.3; body.add(gear); gear.add(MK(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 12), '#b8b0c8', 0.015)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; gear.add(at(MK(new THREE.BoxGeometry(0.14, 0.14, 0.14), '#b8b0c8', 0.01), Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42)); } (u.turn ||= []).push(gear); const hd = MK(new THREE.SphereGeometry(0.42, 12, 10), '#9fb08a', 0.02); hd.position.set(0, 0.6, 1.35); body.add(hd); for (const [x, z] of [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]]) put(at(MK(new THREE.CylinderGeometry(0.22, 0.25, 0.45, 8), '#9fb08a', 0.015), x, 0.22, z)); eyes(body, 0.7, 1.7, 0.18, 0.09); break; }
    default: { const b = blob(0.9); if (sh === 'drop') { put(at(MK(new THREE.ConeGeometry(0.62, 1.0, 14), c1, 0.03), 0, 1.85, 0)); b.scale.set(1, 0.85, 1); } eyes(body, 0.95, 0.88); }
  }
  if (def.mini || def.boss) { const cr = new THREE.Group(); cr.position.y = def.shape === 'snow' ? 2.55 : def.shape === 'slug' ? 1.9 : def.shape === 'bear' ? 2.7 : def.shape === 'tortoise' ? 1.6 : 2.0; for (let i = 0; i < 5; i++) cr.add(at(MK(new THREE.ConeGeometry(0.14, 0.4, 4), '#ffcf4a', 0.02), Math.cos(i / 5 * TAU) * 0.35, 0.15, Math.sin(i / 5 * TAU) * 0.35)); cr.add(at(MK(new THREE.TorusGeometry(0.38, 0.08, 6, 16), '#ffcf4a', 0.02), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2; body.add(cr); }
  // shadow
  const sh2 = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ color: '#2b1d33', transparent: true, opacity: 0.22, depthWrite: false }));
  sh2.rotation.x = -Math.PI / 2; sh2.position.y = 0.02; g.add(sh2); u.shadow = sh2;
  return { g, u };
}
function buildPortalRing(T = {}) {
  const g = new THREE.Group();
  const ring = MK(new THREE.TorusGeometry(1.1, 0.16, 10, 36), T.ring || '#c9b0f0', 0.04); ring.position.y = 1.3; g.add(ring);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ring.add(at(MK(new THREE.OctahedronGeometry(0.14, 0), (T.gems || ['#9fe3c8', '#ffe39b'])[i % 2], 0.02), Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.1)); }
  const sw = at(new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshBasicMaterial({ color: T.swirl || '#7a5fb0', transparent: true, opacity: 0.85, side: THREE.DoubleSide })), 0, 1.3, 0); g.add(sw);
  const inn = at(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.85, 5, 1), new THREE.MeshBasicMaterial({ color: T.inner || '#ffb3c7', transparent: true, opacity: 0.6, side: THREE.DoubleSide })), 0, 1.3, 0.02); g.add(inn);
  for (const s of [-1, 1]) g.add(at(MK(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 8), '#8a7fb0', 0.03), s * 1.05, 0.2, 0));
  g.userData = { sw, inn, ring };
  return g;
}

export class Battle {
  constructor(game) {
    this.g = game; game.battle = this;
    const d = BA(game);
    d.v ||= 1; d.trials ||= {}; d.bosses ||= {}; d.seen ||= {}; d.learned ||= {};
    d.poofs ||= 0; d.rounds ||= 0; d.best ||= 0; d.bestCombo ||= 0; d.wins ||= 0;
    d.pref ||= { family: 'mixed', size: 'small', diff: 'gentle', edge: 'right' };
    d.pref.helpMode ||= 'play';
    // the portal is a story unlock now (the Guide Witch's spell goes wrong); older saves that already used it keep it
    if (d.unlocked == null) d.unlocked = (d.rounds || 0) > 0 || Object.keys(d.trials).length > 0 || (!!window.__phE2E && !/[?&]rift\b/.test(location.search));   // older tests expect an open portal
    d.playS ||= 0;
    this.d = d;
    this.B = null;      // the running battle
    this.t = 0;
    // anything that checks "is a game going on?" also sees the battle
    const gs = game.games;
    if (gs?.busy) { const busy = gs.busy.bind(gs); gs.busy = () => busy() || !!this.B; }
    game.portalBattle = false;
    // commands
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'portal' || cmd === 'battle') { this.command(arg); return true; }
      if (cmd === 'boost' && this.B) { this.boost(arg.trim().split(/\s+/)[0]); return true; }
      if (cmd === 'gloomlings' || cmd === 'bestiary') { this.openSetup('guide'); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    if (d.unlocked) (game.panels ||= {}).portal = (menu) => this.panel(menu);
    // plain-language orders while a battle is on: "heal Mochi", "everyone attack the rock", "shield!"
    const chat = game.chat, orig = chat.talk.bind(chat);
    chat.talk = async (text) => { try { if (this.B && this.order(text)) return; } catch (e) { console.warn('battle order', e); } return orig(text); };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { if (this.B) this.draw(ctx); } catch (e) { console.warn('battle draw', e); } };
    // taps: point at a Gloomling, wake a dizzy friend, pop a bubble
    document.addEventListener('pointerdown', (e) => {
      if (!this.B || e.target !== game.canvas || game.scene !== 'game') return;
      if (this.tap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, { capture: true });
    addEventListener('keydown', (e) => {
      if (!this.B || e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
      const k = { 1: 'shield', 2: 'rain', 3: 'glow', 4: 'freeze' }[e.key];
      if (k) { this.boost(k); e.preventDefault(); }
      if (e.key === 'Tab' && this.B.foes.length) { this.cycleFocus(); e.preventDefault(); }
    });
  }
  get calm() { return !!this.g.settings.calm; }
  get reduced() { return !!this.g.settings.reducedMotion; }
  get active() { return !!this.B; }

  // ================================================================= setup
  command(arg) {
    const a = String(arg || '').trim().toLowerCase();
    if (this.locked) { this.toast('There\'s no portal here… yet. The night sky is all stitched up tight 🌌', '🌙'); return; }
    if (!a) { if (this.B) this.toast('A portal is already open! 🌀'); else this.openSetup(); return; }
    if (/^(close|stop|end|shut)/.test(a)) { if (this.B) this.end('closed'); else this.toast('No portal is open'); return; }
    if (/^next/.test(a)) { if (this.B?.between) this.nextWave(); return; }
    const m = a.match(/^(?:story|trial)\s*(\d+)?/);
    if (m) { if (m[1]) this.start({ mode: 'trial', trial: +m[1] }); else this.openSetup('trials'); return; }
    if (/^(endless|portal|open|go)/.test(a)) { this.start({ mode: 'endless' }); return; }
    if (/^(guide|gloom|bestiary|chart)/.test(a)) { this.openSetup('guide'); return; }
    this.openSetup();
  }
  // ================================================================= the first rift (how the portal arrives)
  // The night sky over the hollow is wrapped in the Hush: a soft blanket of starlight that keeps the Tangle out
  // (the knotty, noisy place where lost things and left-over wishes go). Early on, the Guide Witch tries a spell to
  // make the stars twinkle brighter for everyone, catches a thread of the Hush on her wand, and pulls it loose. A star
  // portal tears open and Tangle creatures tumble through. After that the portal can be opened on purpose, and
  // it still wobbles open by itself now and then. See RIFT_LINES in guide/guide-lines.js for her explanation.
  get locked() { return !this.d.unlocked; }
  /** Early-ish in the game: about ten minutes in, once the hollow has a little life to it. */
  riftReady() {
    const g = this.g, d = this.d, S = g.save.data;
    if (!this.fighters().length || g.world.egg || g.hatch) return false;
    const busy = (S.magic?.casts || 0) >= 3 || !!g.home?.d?.bridge || (g.progress?.level || 0) >= 2 || g.world.characters.length >= 2;
    return (d.playS >= 8 * 60 && busy) || d.playS >= 25 * 60;
  }
  riftTick(dt) {
    const g = this.g, d = this.d;
    if (g.scene === 'game' && !document.hidden) d.playS += dt;
    if (this.preview) { this.previewTick(dt); return; }
    if ((this.rT = (this.rT || 0) + dt) < 2) return; this.rT = 0;
    if (d.riftAt || !this.riftReady() || g.journey?.has('rift') === false) return;
    if (g.ui.modalOpen || g.games?.busy?.() || g.home?.visiting || g.isles?.visiting || g.arena?.duel || g.summon?.S || g.minigames?.active) return;
    const G = g.guide;
    if (G?.enabled && !G.cur && !G.on && G.done && !G.silent()) { G.riftBeat?.(); return; }   // she tells it herself
    if (!G?.enabled && d.playS >= 9 * 60) this.riftWithoutGuide();
  }
  /** The tear itself: a crack of light, the ring spins open, and little faces peek through. */
  riftOpen(edge = 'back') {
    const g = this.g; if (this.preview || this.B) return;
    this.d.riftAt = Date.now(); this.d.riftEdge = edge; g.save.markDirty?.();
    const ang = EDGES[edge], at = { x: Math.cos(ang) * 0.72 * MAIN_S, y: Math.sin(ang) * 0.72 * MAIN_S };
    const pm = buildPortalRing(g.market?.theme?.() || {}); pm.position.set(at.x * W, 0, at.y * W); pm.rotation.y = Math.atan2(-at.x, -at.y); pm.scale.setScalar(0.01);
    g.renderer.scene.add(pm);
    const peek = ['wisp', 'burr', 'mouse', 'owlet'].map((id, i) => { const { g: m, u } = buildFoe(FOE[id]); const a = ang + Math.PI + (i - 1.5) * 0.35; m.position.set((at.x + Math.cos(a) * 0.05) * W, 0, (at.y + Math.sin(a) * 0.05) * W); m.scale.setScalar(0.001); m.rotation.y = Math.atan2(-at.x, -at.y); g.renderer.scene.add(m); return { m, u, r: FOE[id].r, d: 1.2 + i * 0.5, ph: i }; });
    this.preview = { pm, at, t: 0, peek, edge };
    g.audio.sfx('crit'); g.audio.sfx('charge', { dur: 1.6, pitch: 0.55 });
    if (!g.settings.reducedMotion) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.7);
    g.particles.burst('star', at.x, at.y, 0.15, 24, { color: '#fff6c8' });
    for (const c of this.fighters()) g.after(rand(0.3, 1.2), () => { try { c.stop?.(); c.lookAt?.(at.x, at.y, 12); c.emote?.('!'); c.setEmotion?.('surprised', 3); c.jump?.(0.4); } catch { /* fine */ } });
    const c = this.fighters()[0]; if (c) g.after(1.6, () => { try { g.speech.say(c, pick(['w-what was THAT?', 'the sky just went *rip*!', 'is that… a hole in the stars?', 'something\'s peeking out!']), 'surprised'); } catch { /* fine */ } });
  }
  previewTick(dt) {
    const g = this.g, P = this.preview; P.t += dt;
    const ud = P.pm.userData; P.pm.scale.setScalar(Math.min(1.1, P.pm.scale.x + dt * 0.7)); ud.inn.rotation.z -= dt * 2.4; ud.ring.rotation.z += dt * 0.4; ud.sw.material.opacity = 0.7 + Math.sin(P.t * 3) * 0.15;
    if (Math.random() < dt * 6) g.particles.spawn?.('sparkle', P.at.x + rand(-0.06, 0.06), P.at.y + rand(-0.03, 0.03), rand(0.05, 0.25), { color: pick(['#c9b0f0', '#ffe9a8', '#a8e6cf']), life: 0.9, vz: 0.05 });
    for (const k of P.peek) {   // they peek out, look around, giggle, duck back in
      const ph = (P.t - k.d) % 4.5, s = P.t < k.d ? 0 : ph < 0.4 ? ph / 0.4 : ph < 2.6 ? 1 : ph < 3 ? 1 - (ph - 2.6) / 0.4 : 0;
      k.m.scale.setScalar(Math.max(0.001, (k.r || 0.03) * W * 1.35 * s)); k.m.rotation.z = Math.sin(P.t * 4 + k.ph) * 0.2;
      if (ph > 0.4 && ph < 0.45 && P.t > k.d) g.audio.sfx('giggle', { pitch: 1.4 + k.ph * 0.15, vol: 0.4 });
    }
    // if nothing starts the fight (guide closed, scene left), it starts by itself after a while
    if (P.t > 70 && !g.guide?.cur) this.riftGo();
  }
  clearPreview() {
    const P = this.preview; if (!P) return; this.preview = null;
    for (const k of P.peek) k.m.parent?.remove(k.m);
    if (!P.keep) P.pm.parent?.remove(P.pm);
  }
  /** Shoo them home: the very first fight (a gentle one, with a bit of every kind of Tangle creature). */
  riftGo() {
    const P = this.preview; if (!P || this.B) return;
    for (const k of P.peek) k.m.parent?.remove(k.m);
    P.peek = [];
    if (!this.start({ mode: 'trial', rift: true, edge: P.edge, diff: 'cozy', size: 'small' })) { this.clearPreview(); this.d.riftAt = 0; }
  }
  riftWithoutGuide() {
    const g = this.g; this.riftOpen(pick(['back', 'left', 'right']));
    g.after(2.5, () => g.ui.toast('🌀 A star portal tore open in the night sky! Tangle creatures are peeking through. Shoo them home with magic!', { icon: '🌀', ms: 6000 }));
    g.after(8, () => this.riftGo());
  }
  /** After the first fight the portal belongs to the hollow: the Portal tab opens and surprise portals can come. */
  unlock(won) {
    const g = this.g, d = this.d; if (d.unlocked) return;
    d.unlocked = true; d.lastAt = 0; this.nextSurpriseAt = Date.now() + 15 * 60 * 1000;   // open it yourself right away; no surprise visit for a good while
    (g.panels ||= {}).portal = (menu) => this.panel(menu);
    g.pocketMenu?.refreshLocks?.();
    g.save.markDirty?.();
    g.after(1.5, () => {
      g.ui.toast(won ? '🌀 You shooed them all home! The star portal now lives in the 🌀 Portal tab.' : '🌀 They got sleepy and went home. The star portal now lives in the 🌀 Portal tab.', { icon: '🌀', ms: 6000 });
      g.audio.sfx('hatch');
    });
    g.after(4, () => g.guide?.riftAfter?.(won));
  }

  // ================================================================= cooldown + surprise portals
  cooldownLeft() {
    const last = this.d.lastAt || 0; if (!last) return 0;
    return Math.max(0, last + (this.calm ? COOLDOWN_CALM_MS : COOLDOWN_MS) - Date.now());
  }
  surpriseTick(dt) {
    const g = this.g;
    if (this.locked) { this.riftTick(dt); return; }
    if (this.warning) { this.warnTick(dt); return; }
    if (g.settings.surprisePortals === false || this.calm || g.scene !== 'game') return;
    if ((this.sT = (this.sT || 0) + dt) < 2) return; this.sT = 0;
    if (g.ui.modalOpen || g.games?.busy?.() || g.home?.visiting || g.isles?.at || g.hatch || g.world.egg || document.hidden) return;
    if (this.fighters().length < 1 || Date.now() - (g.sessionStart || 0) < 3 * 60 * 1000) return;
    if (this.cooldownLeft() > 0) return;
    if (!this.nextSurpriseAt) { this.nextSurpriseAt = Date.now() + rand(...SURPRISE_GAP_MS); return; }
    if (Date.now() < this.nextSurpriseAt) return;
    this.warn();
  }
  /** A portal has been chosen to appear: a gentle, themed heads-up first, with a choice. */
  warn(edge = pick(Object.keys(EDGES))) {
    const g = this.g; if (this.warning || this.B) return;
    const ang = EDGES[edge]; const at = { x: Math.cos(ang) * 0.72 * MAIN_S, y: Math.sin(ang) * 0.72 * MAIN_S };
    const t = el('div', { class: 'portal-warn-time', 'aria-hidden': 'true' });
    const box = el('div', { class: 'portal-warn', role: 'alertdialog', 'aria-label': 'A star portal is stirring' },
      el('div', { class: 'portal-warn-sigil', 'aria-hidden': 'true' }, el('span', {}, '✦')),
      el('div', { class: 'portal-warn-text' },
        el('b', {}, 'The stars are stirring…'),
        el('span', {}, `A portal is shimmering open on the ${EDGE_NAME[edge]} of the hollow. Tangle creatures are peeking through!`)),
      el('div', { class: 'portal-warn-btns' },
        el('button', { class: 'pill pill-mint small', onclick: () => this.acceptWarning() }, '✨ Shoo them home'),
        el('button', { class: 'pill pill-cream small', onclick: () => this.cancelWarning() }, 'Not now')),
      t);
    g.ui.root.append(box);
    requestAnimationFrame(() => box.classList.add('in'));
    this.warning = { edge, at, left: WARN_S, box, t, spark: 0 };
    g.audio.sfx('charge', { dur: 1.2, pitch: 0.8 });
    const c = this.someone(); if (c) g.after(0.8, () => { try { c.lookAt(at.x, at.y, 3); c.emote('!'); g.speech.say(c, pick(['ooh, the stars are fizzing over there…', 'do you hear that? a portal!', 'gloomlings! i can see their little eyes.', 'the air feels all sparkly. something\'s coming.', 'a portal… should we shoo them home?']), 'surprised'); } catch { /* */ } });
  }
  warnTick(dt) {
    const W8 = this.warning, g = this.g;
    if (!W8.box.isConnected) { this.warning = null; return; }
    W8.left -= dt; W8.spark -= dt;
    W8.t.style.setProperty('--p', String(Math.max(0, W8.left / WARN_S)));
    // a shimmer where the portal will open
    if (W8.spark <= 0) { W8.spark = 0.12; g.particles.spawn?.('sparkle', W8.at.x + rand(-0.04, 0.04), W8.at.y + rand(-0.04, 0.04), rand(0.02, 0.16), { color: pick(['#c9b0f0', '#ffe9a8', '#a8e6cf']), life: 1.1, vz: 0.05 }); }
    if (W8.left <= 0) this.acceptWarning();
  }
  acceptWarning() {
    const W8 = this.warning; if (!W8) return;
    this.cancelWarning(true);
    if (!this.start({ mode: 'endless', edge: W8.edge, surprise: true })) this.d.lastAt = Date.now();
  }
  cancelWarning(quiet = false) {
    const W8 = this.warning; if (!W8) return;
    this.warning = null; W8.box.classList.remove('in'); W8.box.classList.add('out'); setTimeout(() => W8.box.remove(), 450);
    if (!quiet) { this.d.lastAt = Date.now(); this.nextSurpriseAt = 0; this.toast('The portal fizzles shut. The Gloomlings will try another day 🌙', '🌙'); }
  }
  toast(t, icon = '🌀') { this.g.ui.toast(t, { icon }); }
  panel(menu) {
    const g = this.g, d = this.d, done = Object.keys(d.trials).length;
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, 'Open a star portal and Tangle creatures tumble out: Gloomlings, Bramblings, Clockwork Critters, Mistfolk and Embers. Your witches shoo them home with magic; you help with the Star Meter. Nobody gets hurt.'),
      el('div', { class: 'pm-row' },
        el('button', { class: 'pill pill-mint pm-first', onclick: () => { menu.close(); this.openSetup('endless'); } }, this.cooldownLeft() > 0 ? `🌙 Portal resting · ${fmtWait(this.cooldownLeft())}` : '🌀 Portal Mode'),
        el('button', { class: 'pill pill-peach', onclick: () => { menu.close(); this.openSetup('trials'); } }, `📜 Story Trials (${done}/${TRIALS.length})`),
        el('button', { class: 'pill pill-cream', onclick: () => { menu.close(); this.openSetup('guide'); } }, '📚 Creature guide')),
      el('p', { class: 'pm-hint' }, `Best wave: ${d.best || '—'} · Gloomlings poofed: ${d.poofs} · Bosses calmed: ${Object.keys(d.bosses).length}/${BOSSES.length}`));
  }
  unlockedTrial() { let n = 1; for (const t of TRIALS) if (this.d.trials[t.id]) n = Math.max(n, t.id + 1); return Math.min(n, TRIALS.length); }
  openSetup(tab = 'endless') {
    const g = this.g, d = this.d, P = d.pref;
    if (this.locked) { this.command(''); return; }
    if (this.B) { this.toast('A portal is already open! 🌀'); return; }
    let m = null;
    const chips = (list, key, label) => el('div', { class: 'bt-chips', role: 'group', 'aria-label': label },
      ...list.map((o) => el('button', { class: 'pm-chip' + (P[key] === o.id ? ' on' : ''), 'aria-pressed': String(P[key] === o.id), title: o.desc || '', onclick: () => { P[key] = o.id; g.save.markDirty?.(); render(); } }, `${o.icon ? o.icon + ' ' : ''}${o.name}`)));
    const body = el('div', { class: 'bt-setup' });
    const render = () => {
      const tabs = el('div', { class: 'bt-tabs' }, ...[['endless', '🌀 Portal Mode'], ['trials', '📜 Story Trials'], ['guide', '📚 Creatures']].map(([id, n]) => el('button', { class: 'pm-chip' + (tab === id ? ' on' : ''), onclick: () => { tab = id; render(); } }, n)));
      let inner;
      if (tab === 'endless') {
        inner = el('div', { class: 'pm-col' },
          el('p', { class: 'pm-hint' }, 'Endless waves, a little bigger each time. Every 5th wave brings a mini-boss, every 10th a boss. Stop whenever you like.'),
          el('h4', {}, 'Who comes through'), chips(Object.entries(FAMILIES).filter(([id]) => g.market?.familyOpen?.(id) ?? true).map(([id, f]) => ({ id, ...f })), 'family', 'Creature tribe'),
          g.market?.lockedFamilies?.().length ? el('p', { class: 'pm-hint' }, `🔒 ${g.market.lockedFamilies().map((f) => f.icon + ' ' + f.name).join(', ')}: lures at Nutmeg's Star Market`) : null,
          el('h4', {}, 'Wave size'), chips(SIZES, 'size', 'Wave size'),
          el('h4', {}, 'How tricky'), chips(DIFFS, 'diff', 'Difficulty'),
          el('h4', {}, 'Where the portal opens'), chips([{ id: 'back', name: 'Far side', icon: '⬆️' }, { id: 'left', name: 'Left', icon: '⬅️' }, { id: 'right', name: 'Right', icon: '➡️' }, { id: 'front', name: 'Near side', icon: '⬇️' }], 'edge', 'Portal position'),
          g.market?.boostPicker?.() || null,
          el('h4', {}, 'How you help'), chips([{ id: 'play', name: 'Star Keeper', icon: '⭐', desc: 'You tap, point and use boosts' }, { id: 'one', name: 'One button', icon: '✨', desc: 'A single Help! button (or space) uses the best boost' }, { id: 'watch', name: 'Just watch', icon: '🍿', desc: 'Friends use the boosts themselves and Nutmeg commentates' }], 'helpMode', 'How you help'),
          el('p', { class: 'pm-hint' }, `Best wave so far: ${d.best || '—'}`),
          this.cooldownLeft() > 0
            ? el('button', { class: 'pill pill-cream bt-go', disabled: true }, `🌙 The portal is resting · ${fmtWait(this.cooldownLeft())}`)
            : el('button', { class: 'pill pill-mint bt-go', onclick: () => { m.close(); this.start({ mode: 'endless' }); } }, '🌀 Open the portal'));
      } else if (tab === 'trials') {
        const top = this.unlockedTrial();
        inner = el('div', { class: 'pm-col' },
          el('p', { class: 'pm-hint' }, 'Hand-made challenges with goals. Earn up to three stars: one for clearing it, one if nobody gets dizzy, one for being quick.'),
          el('h4', {}, 'How tricky'), chips(DIFFS, 'diff', 'Difficulty'),
          el('div', { class: 'bt-trials' }, ...TRIALS.map((t) => {
            const s = d.trials[t.id] || 0, open = t.id <= top;
            const goal = { defeat: '🎯 Shoo them all', protect: '🌸 Protect the flower', survive: '⏳ Hold on', boss: '👑 Calm the boss', rescue: '🧦 Get it back' }[t.goal];
            return el('button', { class: 'bt-trial' + (open ? '' : ' locked'), disabled: !open, 'aria-label': `Trial ${t.id}: ${t.name}${open ? '' : ' (locked)'}`, onclick: () => { m.close(); this.start({ mode: 'trial', trial: t.id }); } },
              el('b', {}, `${t.id}. ${open ? t.name : '???'}`), el('span', {}, open ? goal : '🔒 clear the one before'), el('span', { class: 'bt-stars', 'aria-label': `${s} stars` }, '★'.repeat(s) + '☆'.repeat(3 - s)));
          })));
      } else {
        const seen = (id) => d.seen[id];
        const card = (f) => el('div', { class: 'bt-foe' + (seen(f.id) ? '' : ' unseen') },
          el('b', {}, seen(f.id) ? `${f.name}${f.boss ? ' 👑' : f.mini ? ' ⭐' : ''}` : '???'),
          el('span', { class: 'bt-el', style: `--c:${SCHOOLS[f.el].col}` }, `${SCHOOLS[f.el].shape} ${seen(f.id) ? SCHOOLS[f.el].name : '?'}`),
          el('span', {}, seen(f.id) ? f.desc : 'Not met yet.'),
          seen(f.id) ? el('span', { class: 'bt-weak' }, d.learned[f.id] ? `Weak to ${SCHOOLS[weakTo(f.el)].shape} ${SCHOOLS[weakTo(f.el)].name}` : 'Weakness: your friends are still working it out') : null);
        inner = el('div', { class: 'pm-col' },
          el('h4', {}, 'The element circle'),
          el('div', { class: 'bt-chart' }, ...EL_IDS.map((e) => el('div', { class: 'bt-chart-row' }, el('span', { class: 'bt-el', style: `--c:${SCHOOLS[e].col}` }, `${SCHOOLS[e].shape} ${SCHOOLS[e].name}`), ' beats ', el('span', { class: 'bt-el', style: `--c:${SCHOOLS[BEATS[e]].col}` }, `${SCHOOLS[BEATS[e]].shape} ${SCHOOLS[BEATS[e]].name}`), el('small', {}, ` (${WHY[e]})`)))),
          el('h4', {}, `Creatures met: ${Object.keys(d.seen).length}/${MINIONS.length + MINI.length + BOSSES.length}`),
          ...Object.entries(TRIBES).flatMap(([id, T]) => { const fs = MINIONS.filter((f) => f.tribe === id), n = fs.filter((f) => seen(f.id)).length;
            return [el('h4', { class: 'bt-tribe' }, `${T.icon} ${T.name} `, el('small', {}, `${n}/${fs.length}`)), n ? el('p', { class: 'pm-hint' }, T.blurb) : null, el('div', { class: 'bt-foes' }, ...fs.map(card))]; }),
          el('h4', { class: 'bt-tribe' }, '⭐ Big ones'), el('div', { class: 'bt-foes' }, ...[...MINI, ...BOSSES].map(card)));
      }
      body.replaceChildren(tabs, inner);
    };
    render();
    m = g.ui.modal('Star portal', body, { icon: '🌀', wide: true });
  }

  // ================================================================= start / waves / end
  fighters() { return this.g.world.characters.filter((c) => isHumanoid(c.look.species)); }
  start(opts = {}) {
    const g = this.g;
    if (this.B) return false;
    if (g.games?.busy?.()) { this.toast('Finish the game first! 🎲'); return false; }
    if (g.home?.visiting) { this.toast('Come back out to the hollow first 🏡'); return false; }
    if (g.isles?.at) { this.toast('Head back to the hollow first 🌿'); return false; }
    const cs = this.fighters();
    if (!cs.length) { this.toast('You need a witch friend to open a portal'); return false; }
    if (this.locked && !opts.rift) { this.command(''); return false; }
    const rest = this.cooldownLeft();
    if (rest > 0 && !opts.surprise && !opts.rift) { this.toast(`The portal is resting ✨ It can open again in ${fmtWait(rest)}`, '🌙'); return false; }
    this.cancelWarning(true);
    const P = this.d.pref, mode = opts.mode || 'endless';
    P.spectate = P.helpMode === 'watch'; P.oneButton = P.helpMode === 'one';
    const trial = opts.rift ? RIFT : mode === 'trial' ? TRIAL[clamp(opts.trial || 1, 1, TRIALS.length)] : null;
    if (trial && trial.id > this.unlockedTrial()) { this.toast('Clear the trial before that one first 📜'); return false; }
    const diff = DIFFS.find((x) => x.id === (opts.diff || P.diff)) || DIFFS[1];
    const effDiff = this.calm ? { ...diff, spd: diff.spd * 0.85, dmg: diff.dmg * 0.8 } : diff;
    g.pocketMenu?.close?.(); while (g.ui.closeTopModal()) { /* close all */ }
    const ang = EDGES[opts.edge || P.edge] ?? EDGES.back;
    const portal = { x: Math.cos(ang) * 0.72 * MAIN_S, y: Math.sin(ang) * 0.72 * MAIN_S, ang };
    const B = this.B = {
      mode, trial, diff: effDiff, family: (g.market?.familyOpen?.(opts.family || P.family) ?? true) ? (opts.family || P.family) : 'mixed', sizeN: (SIZES.find((s) => s.id === (opts.size || P.size)) || SIZES[0]).n,
      portal, wave: 0, foes: [], proj: [], floats: [], zones: [], traps: [], turrets: [], tele: [], queue: [], spawnT: 0,
      ws: new Map(), t: 0, waveT: 0, phase: 'intro', introT: 2.6, between: false, meter: 20, glowT: 0, freezeT: 0,
      focus: null, focusT: 0, call: null, callT: 0, combo: 0, comboT: 0, bestCombo: 0, poofs: 0, shards: 0, kos: 0, chatT: rand(6, 10),
      hitStop: 0, flower: null, treasure: null, items: new Map(), musicT: 0, bossDown: false, ended: false,
    };
    // the portal
    let pm = this.preview?.pm;
    if (pm && opts.rift) { this.preview.keep = true; this.preview = null; }
    else { this.clearPreview(); pm = buildPortalRing(g.market?.theme?.() || {}); pm.position.set(portal.x * W, 0, portal.y * W); pm.rotation.y = Math.atan2(-portal.x, -portal.y); pm.scale.setScalar(0.01); g.renderer.scene.add(pm); }
    B.portalMesh = pm; B.rift = !!opts.rift;
    // witches: stop what they're doing and gather on the main island
    const back = { x: -portal.x * 0.4, y: -portal.y * 0.4 };
    cs.forEach((c, i) => {
      try { g.uses?.stop?.(c, true); } catch { /* */ } try { g.home?.release?.(c); } catch { /* */ }
      c.using = null; c.action = null; c.isleStay = null; c.stayHomeUntil = 0; c.forcedSleep = false; c.anim.sleeping = false;
      if (walkRegion(c.x, c.y) !== 'main' || inHouse(c.x, c.y)) { g.particles.burst('sparkle', c.x, c.y, 0.08, 8); const a = rand(TAU); c.x = back.x + Math.cos(a) * 0.12; c.y = back.y + Math.sin(a) * 0.12; c.vx = c.vy = 0; g.particles.burst('sparkle', c.x, c.y, 0.08, 10, { color: '#c9b0f0' }); }
      c.brain?.set('use', 9999); c.stop();
      const role = this.roleOf(c);
      const s = this.slot(role, i, cs.length);
      B.ws.set(c.id, { c, hp: 100, max: 100, role, ko: false, koT: 0, shield: 0, rootT: 0, bubbleT: 0, muddleT: 0, slowT: 0, cd: rand(0.5, 1.5), bigCd: rand(4, 7), supCd: 2, tgt: null, retreat: false, home: s, reviving: null, revT: 0, tapCd: 0, tries: {}, hits: 0, poofs: 0 });
      c.moveTo(s.x, s.y, 0.3);
    });
    if (trial?.goal === 'protect') B.flower = { x: back.x * 1.1, y: back.y * 1.1, hp: 100, max: 100 };
    if (trial?.goal === 'rescue') B.treasure = { icon: pick(['💍', '🧸', '📿', '🔑', '🎀']), state: 'with-foe', foe: null };
    this.d.rounds++;
    g.renderer.setView?.(0, -0.04, true, 1.0);   // a steady wide view: no pushing in on whoever is talking
    try { g.growth?.onBattleStart(B); } catch (e) { console.warn('growth', e); }
    this.buildHud();
    try { g.market?.useBoosts?.(B); } catch (e) { console.warn('star boosts', e); }
    this.say(pick(cs), 'battle_start', {}, 'proud');
    g.audio.sfx('whoosh'); g.audio.sfx('charge', { dur: 2 });
    if (trial) this.toast(`${trial.id ? trial.id + '. ' : ''}${trial.name} — ${trial.tip}`, trial.id ? '📜' : '🌀');
    g.save.markDirty?.();
    return true;
  }
  roleOf(c) {
    const t = c.data.traits || {}, sp = c.look.species;
    if (sp === 'alchemist') return 'tinker';
    if (sp === 'hedgewitch') return 'support';
    if ((t.boldness || 0) > 0.25) return 'front';
    if ((t.boldness || 0) < -0.2) return 'support';
    if ((t.playfulness || 0) > 0.25) return 'trick';
    if ((t.messiness || 0) > 0.4) return 'tinker';
    return 'front';
  }
  /** A home spot for each witch: front-liners closer to the portal, helpers further back. */
  slot(role, i, n) {
    const P = this.B.portal, dist0 = { front: 0.05, trick: -0.12, tinker: -0.2, support: -0.32 }[role] ?? -0.1;
    const fx = -P.x / (0.72 * MAIN_S), fy = -P.y / (0.72 * MAIN_S);              // unit vector from portal towards the middle
    const side = (i - (n - 1) / 2) * 0.17;
    const x = -fx * dist0 * 1 + -fy * side, y = -fy * dist0 + fx * side;
    const k = Math.hypot(x, y) > 0.6 ? 0.6 / Math.hypot(x, y) : 1;
    return { x: x * k, y: y * k };
  }
  waveList(n) {
    const B = this.B;
    if (B.trial) {
      const w = B.trial.waves[n - 1]; if (!w) return null;
      const out = []; for (const [id, k] of w) for (let i = 0; i < Math.max(1, Math.round(k * (B.diff.count > 1 ? 1.15 : B.diff.count < 1 ? 0.85 : 1))); i++) out.push(id);
      if (n === 1 && B.trial.boss) out.push(B.trial.boss);
      return out;
    }
    return endlessWave(n, B.family, B.sizeN, B.diff);
  }
  nextWave() {
    const B = this.B; if (!B) return;
    B.wave++; B.waveT = 0; B.between = false; B.phase = 'fight'; B.cleared = false;
    const list = this.waveList(B.wave);
    if (!list) { this.win(); return; }
    // bosses come last, after a beat
    B.queue = list.sort((a, b) => (FOE[a].boss || FOE[a].mini ? 1 : 0) - (FOE[b].boss || FOE[b].mini ? 1 : 0));
    B.spawnT = 0.4;
    this.hudWave();
    this.g.audio.sfx('whoosh');
    if (B.wave > 1) { const c = this.someone(); if (c) this.say(c, 'battle_wave', {}, 'proud'); }
    this.renderHud();
  }
  spawnFoe(id) {
    const g = this.g, B = this.B, def = FOE[id]; if (!def) return null;
    if (B.foes.length >= 25 && !def.boss && !def.mini) return null;   // keep it light
    const { g: mesh, u } = buildFoe(def);
    const scale = B.mode === 'endless' ? waveScale(B.wave) : 1 + (B.trial.id - 1) * 0.02;
    const hp = Math.round(def.hp * B.diff.hp * scale * (def.boss || def.mini ? 0.6 + this.fighters().length * 0.1 : 1));
    const a = B.portal.ang + Math.PI + rand(-0.4, 0.4);
    const f = { id: uid(), def, el: def.el, x: B.portal.x + Math.cos(a) * 0.04, y: B.portal.y + Math.sin(a) * 0.04, z: 0, vx: 0, vy: 0, hp, max: hp, r: def.r, mesh, u, t: rand(10), cd: 0, wind: 0, frozen: 0, distract: 0, hitBy: null, hitT: 0, blink: 0, ghost: false, atkT: rand(2.5, 3.5), atkN: 0, stagger: 0, phaseI: 0, dash: null, hopT: rand(1), frostT: rand(2, 4), shootT: rand(2, 3), mendT: 4, resist: null, carry: null, hat: null, small: false, spawnK: 0 };
    mesh.scale.setScalar(0.01); g.renderer.scene.add(mesh);
    B.foes.push(f);
    if (!this.d.seen[id]) { this.d.seen[id] = Date.now(); if (def.boss || def.mini) this.toast(`${def.boss ? '👑' : '⭐'} ${def.name} is coming through!`, '🌀'); }
    if (def.boss || def.mini) { const c = this.someone(); if (c) this.g.after(1.2, () => this.say(c, 'battle_boss_warn', { itemName: def.name }, 'surprised')); B.bossFoe = f; this.g.audio.sfx('charge', { dur: 1.4, pitch: 0.6 }); }
    if (B.treasure && !B.treasure.foe && (def.beh === 'steal' || def.beh === 'hat')) { B.treasure.foe = f; f.carry = { treasure: true }; }
    return f;
  }
  someone(exclude) { const L = [...(this.B?.ws.values() || [])].filter((w) => !w.ko && w.c !== exclude && this.g.world.characters.includes(w.c)); return L.length ? pick(L).c : null; }

  win() {
    const B = this.B; if (!B || B.ended) return;
    this.finish(true);
  }
  /** Everyone got dizzy, or you closed the portal. */
  end(why = 'closed') {
    const B = this.B; if (!B || B.ended) return;
    if (why === 'sleepy') { this.toast('The Gloomlings got sleepy and went home 💤', '🌙'); }
    this.finish(false, why);
  }
  finish(won, why = '') {
    const g = this.g, B = this.B, d = this.d; B.ended = true;
    d.lastAt = Date.now(); this.nextSurpriseAt = 0;
    // tidy up the field: every Gloomling still around poofs gently (no shards for those)
    for (const f of [...B.foes]) this.removeFoe(f, true);
    this.returnStolen();
    for (const w of B.ws.values()) {
      const c = w.c; if (!g.world.characters.includes(c)) continue;
      if (w.ko) this.revive(w, null, true);
      w.bubbleT = 0; c.z = Math.max(0, c.z || 0);
      const D = g.magic?.md?.(c); if (D) D.mana = Math.max(D.mana, 40);
      c.brain?.set('idle', rand(2, 4));
      const bd = (c.data.battle ||= { known: {}, poofs: 0, ko: 0, revives: 0, wins: 0 }); bd.poofs += w.poofs; if (won) bd.wins = (bd.wins || 0) + 1;
    }
    // rewards
    const T = B.trial;
    let stars = 0, bonus = 0;
    if (won) {
      d.wins++;
      if (T) {
        const par = T.time || (T.goal === 'boss' ? 170 : 75 * T.waves.length);
        stars = 1 + (B.kos === 0 ? 1 : 0) + (B.t <= par * 1.1 || T.goal === 'survive' ? 1 : 0);
        const prev = T.id ? d.trials[T.id] || 0 : 1; if (T.id) d.trials[T.id] = Math.max(prev, stars);
        bonus = Math.round((8 + T.id * 0.8) * B.diff.shards) + (prev ? 0 : 10) + (stars > prev ? (stars - prev) * 3 : 0);
      } else bonus = Math.round(B.wave * 3 * B.diff.shards);
      if (B.bossFoe?.def.boss && B.kos === 0) d.flawless = true;
    } else if (B.mode === 'endless' && why === 'closed' && B.wave > 1) { bonus = Math.round((B.wave - 1) * 3 * B.diff.shards); }
    else bonus = Math.round(B.shards * 0.5);            // partial: the Gloomlings got sleepy
    if (B.mode === 'endless') d.best = Math.max(d.best, B.wave - (B.cleared || B.between ? 0 : 1));
    d.bestCombo = Math.max(d.bestCombo, B.bestCombo);
    if (bonus > 0) g.shards?.add(bonus, 'battle');
    const total = B.shards + bonus;
    // the witches remember it
    for (const w of B.ws.values()) remember(w.c, { what: 'battle', clause: won ? (B.bossFoe?.def.boss ? `we calmed down ${B.bossFoe.def.name}` : 'we shooed the gloomlings back through the portal') : 'the gloomlings got sleepy and went home', kind: 'activity', valence: won ? 0.8 : 0.4, activity: 'portal battle' });
    const c = this.someone() || this.fighters()[0];
    if (c) this.g.after(0.6, () => this.say(c, won ? 'battle_win' : 'battle_sleepy_end', {}, won ? 'joy' : 'content'));
    if (won) for (const w of B.ws.values()) if (g.world.characters.includes(w.c)) this.g.after(rand(0.2, 1), () => w.c.cheer?.());
    g.particles.burst('confetti', 0, 0, 0.1, won ? 40 : 14);
    g.audio.sfx(won ? 'hatch' : 'chime');
    // close the portal
    const pm = B.portalMesh, tEnd = g.time;
    const shrink = () => { const k = 1 - (g.time - tEnd) / 1.2; if (k <= 0) { g.renderer.scene.remove(pm); return; } pm.scale.setScalar(1.1 * k); requestAnimationFrame(shrink); };
    shrink();
    this.hud?.remove(); this.hud = null;
    g.renderer.setView?.(0, 0, false);
    const summary = { won, why, stars, total, poofs: B.poofs, combo: B.bestCombo, kos: B.kos, wave: B.wave, trial: T, time: B.t, mode: B.mode };
    try { g.growth?.onBattleEnd(summary, B); } catch (e) { console.warn('growth', e); }
    this.B = null;
    g.save.markDirty?.();
    if (B.rift) { this.unlock(won); return; }
    this.g.after(1.4, () => this.showEnd(summary));
  }
  showEnd(S) {
    const g = this.g; if (g.scene !== 'game' || this.B) return;
    let m = null;
    const title = S.won ? (S.trial ? `${S.trial.name} cleared!` : 'The Gloomlings went home!') : S.why === 'closed' ? 'Portal closed' : 'Everyone got sleepy';
    const next = S.trial && S.won && TRIAL[S.trial.id + 1];
    const body = el('div', { class: 'bt-end' },
      S.trial ? el('div', { class: 'bt-bigstars', 'aria-label': `${S.stars} of 3 stars` }, ...[0, 1, 2].map((i) => el('span', { class: i < S.stars ? 'on' : '' }, '★'))) : null,
      el('p', {}, S.won ? 'Every last Gloomling burst into confetti and hopped back home. Nobody got hurt, and everyone feels very proud.' : S.why === 'closed' ? 'The portal is shut and the hollow is quiet again.' : 'The Gloomlings got sleepy and went home. Your friends had a lovely nap. No harm done!'),
      el('div', { class: 'bt-stats' },
        el('span', {}, `✦ ${S.total} shards`), el('span', {}, `🎊 ${S.poofs} poofed`), el('span', {}, `🔗 best combo ${S.combo}`), el('span', {}, `💫 ${S.kos} dizzy spells`), el('span', {}, `⏱️ ${fmt(S.time)}`), S.mode === 'endless' ? el('span', {}, `🌊 wave ${S.wave}`) : null),
      g.growth?.endExtras?.(S) || null,
      S.trial && S.won ? el('p', { class: 'pm-hint' }, ['★ cleared', S.kos === 0 ? '★ nobody got dizzy' : '☆ nobody gets dizzy', S.stars === 3 || (S.stars === 2 && S.kos > 0) ? '★ quick' : '☆ be a bit quicker'].join(' · ')) : null);
    const actions = el('div', { class: 'pm-row' },
      next ? el('button', { class: 'pill pill-mint', onclick: () => { m.close(); this.start({ mode: 'trial', trial: next.id }); } }, `▶ Trial ${next.id}`) : null,
      el('button', { class: 'pill pill-peach', onclick: () => { m.close(); this.start(S.trial ? { mode: 'trial', trial: S.trial.id } : { mode: 'endless' }); } }, '🔁 Again'),
      el('button', { class: 'pill pill-cream', onclick: () => m.close() }, 'Done'));
    m = g.ui.modal(title, body, { icon: S.won ? '🎉' : '🌙', actions });
  }

  // ================================================================= HUD
  buildHud() {
    const g = this.g, B = this.B;
    this.hud?.remove();
    const top = el('div', { class: 'bt-top' }, this.hudTitle = el('b', {}), this.hudGoal = el('span', { class: 'bt-goal' }),
      el('button', { class: 'pm-chip bt-close', 'aria-label': 'Close the portal', onclick: () => this.end('closed') }, '✋ Close portal'));
    this.hudTeam = el('div', { class: 'bt-team', 'aria-label': 'Your witches' });
    this.meterFill = el('div', { class: 'bt-meter-fill' });
    this.boostBtns = BOOSTS.map((b, i) => el('button', { class: 'bt-boost', title: `${b.name}: ${b.desc} (${i + 1})`, 'aria-label': `${b.name}, costs ${b.cost} star meter. ${b.desc}`, onclick: () => this.boost(b.id) }, el('span', {}, b.icon), el('small', {}, String(b.cost))));
    const side = el('div', { class: 'bt-side' }, el('div', { class: 'bt-meter', title: 'Star Meter', 'aria-label': 'Star Meter' }, this.meterFill, el('span', {}, '⭐')), ...this.boostBtns);
    this.hudBetween = el('div', { class: 'bt-between hidden' },
      el('button', { class: 'pill pill-mint', onclick: () => this.nextWave() }, '▶ Next wave'),
      el('button', { class: 'pill pill-cream', onclick: () => this.end('closed') }, '✋ Close portal'));
    this.hud = el('div', { class: 'bt-hud' }, top, this.hudTeam, side, this.hudBetween);
    g.ui.root.append(this.hud);
    try { g.growth?.decorateHud(this.hud, this); } catch (e) { console.warn('growth hud', e); }
    this.hudWave(); this.renderHud();
  }
  hudWave() {
    const B = this.B; if (!B || !this.hudTitle) return;
    this.hudTitle.textContent = B.trial ? (B.trial.id ? `📜 ${B.trial.id}. ${B.trial.name}` : `🌀 ${B.trial.name}`) : `🌀 Wave ${Math.max(1, B.wave)}`;
  }
  renderHud() {
    const B = this.B; if (!B || !this.hud) return;
    const T = B.trial;
    let goal = '';
    if (T) {
      if (T.goal === 'survive') goal = `⏳ hold on ${fmt(Math.max(0, T.time - B.t))}`;
      else if (T.goal === 'protect') goal = `🌸 flower ${Math.ceil(B.flower?.hp || 0)}%`;
      else if (T.goal === 'rescue') goal = B.treasure?.state === 'back' ? `${B.treasure.icon} got it back!` : `${B.treasure?.icon || '🧦'} catch the sneaky one`;
      else if (T.goal === 'boss') goal = B.bossFoe ? `👑 ${Math.ceil((B.bossFoe.hp / B.bossFoe.max) * 100)}%` : '👑 here it comes…';
      else goal = `🎯 wave ${Math.max(1, B.wave)}/${T.waves.length}`;
      if (T.waves.length > 1 && T.goal !== 'defeat') goal += ` · wave ${Math.max(1, B.wave)}/${T.waves.length}`;
    } else goal = `${B.foes.length} Gloomling${B.foes.length === 1 ? '' : 's'} · ${fmt(B.t)}`;
    this.hudGoal.textContent = goal;
    this.meterFill.style.height = `${B.meter}%`;
    BOOSTS.forEach((b, i) => { const ok = B.meter >= b.cost && B.phase === 'fight'; this.boostBtns[i].disabled = !ok; this.boostBtns[i].classList.toggle('ready', ok); });
    this.hudBetween.classList.toggle('hidden', !B.between);
    const rows = [...B.ws.values()].map((w) => {
      const D = this.g.magic?.md?.(w.c), mana = D ? clamp(D.mana / (this.g.magic.maxMana(w.c) || 100)) : 1;
      return el('div', { class: 'bt-card' + (w.ko ? ' ko' : ''), title: `${w.c.name} (${w.role})` },
        el('span', { class: 'bt-name' }, `${{ front: '⚔️', support: '💚', trick: '🎭', tinker: '⚙️' }[w.role]} ${w.c.name}${w.ko ? ' 💫' : ''}`),
        el('span', { class: 'bt-bar hp' }, el('i', { style: `width:${(w.hp / w.max) * 100}%` })),
        el('span', { class: 'bt-bar mp' }, el('i', { style: `width:${mana * 100}%` })));
    });
    this.hudTeam.replaceChildren(...rows);
  }

  // ================================================================= Star Keeper
  boost(id) {
    const B = this.B, g = this.g; if (!B) return false;
    const b = BOOSTS.find((x) => x.id === id || x.name.toLowerCase().includes(String(id || '').toLowerCase())); if (!b) return false;
    if (B.phase !== 'fight') return false;
    if (B.meter < b.cost) { this.toast(`The Star Meter needs ${b.cost} for ${b.name.toLowerCase()} ⭐`, b.icon); g.audio.sfx('error'); return false; }
    B.meter -= b.cost;
    const ws = [...B.ws.values()];
    if (b.id === 'shield') for (const w of ws) { w.shield = 6; g.particles.burst('bubble', w.c.x, w.c.y, 0.08, 3, { color: '#a9d8ff' }); }
    if (b.id === 'rain') { for (const w of ws) { if (w.ko) this.revive(w, null); w.hp = Math.min(w.max, w.hp + 45); w.bubbleT = 0; w.rootT = 0; } for (let i = 0; i < 24; i++) g.particles.spawn('sparkle', rand(-0.6, 0.6), rand(-0.5, 0.5), rand(0.2, 0.4), { vz: -0.3, vx: 0, vy: 0, life: 1.2, size: 0.025, color: '#9fe3c8' }); }
    if (b.id === 'glow') { B.glowT = 8; for (const w of ws) g.particles.burst('star', w.c.x, w.c.y, w.c.headHeight, 6, { color: '#ffe39b' }); }
    if (b.id === 'freeze') { B.freezeT = 5; for (const f of B.foes) { f.frozen = 5; f.wind = 0; } B.tele = []; }
    g.audio.sfx('crit'); this.shake(1.5);
    const c = this.someone(); if (c) this.say(c, 'battle_boost', {}, 'joy');
    this.renderHud();
    return true;
  }
  tap(sx, sy) {
    const g = this.g, B = this.B, r = g.renderer;
    // a dizzy, bubbled or tangled friend?
    for (const w of B.ws.values()) {
      if (!(w.ko || w.bubbleT > 0 || w.rootT > 0)) continue;
      const p = r.project(w.c.x, w.c.y, 0.05);
      if (Math.hypot(p.x - sx, p.y - sy) < 48) {
        if (w.ko) { if (w.tapCd > 0) return true; w.tapCd = 2; this.revive(w, 'you'); }
        else { w.bubbleT = 0; w.rootT = 0; g.particles.burst('pop', w.c.x, w.c.y, 0.1, 1, { color: '#a9d8ff' }); g.audio.sfx('pop'); }
        return true;
      }
    }
    // point at a Gloomling
    let best = null, bd = 1e9;
    for (const f of B.foes) { if (f.dead) continue; const p = r.project(f.x, f.y, f.z + f.r); const d = Math.hypot(p.x - sx, p.y - sy); const lim = Math.max(34, f.r * p.s * 1.4); if (d < lim && d < bd) { bd = d; best = f; } }
    if (best) { this.setFocus(best); return true; }
    return false;
  }
  setFocus(f) {
    const B = this.B; B.focus = f; B.focusT = 12;
    this.g.audio.sfx('tap'); this.g.particles.burst('star', f.x, f.y, f.z + f.r * 2, 5, { color: '#ffe39b' });
    const c = this.someone(); if (c && chance(0.7)) this.say(c, 'battle_focus', { itemName: f.def.name }, 'proud');
  }
  cycleFocus() { const B = this.B; const L = B.foes.filter((f) => !f.dead); if (!L.length) return; const i = L.indexOf(B.focus); this.setFocus(L[(i + 1) % L.length]); }
  /** Orders in plain words. Returns true if it was an order. */
  order(text) {
    const B = this.B, g = this.g, t = text.toLowerCase();
    const named = [...B.ws.values()].find((w) => t.includes(w.c.name.toLowerCase()));
    const say = (c, pool, extra, emo) => { if (c) this.say(c, pool, extra, emo); };
    if (/\b(heal|help|save|wake|revive)\b/.test(t)) {
      const w = named || [...B.ws.values()].sort((a, b) => (a.ko ? -1 : a.hp) - (b.ko ? -1 : b.hp))[0];
      const helper = [...B.ws.values()].filter((x) => !x.ko && x !== w).sort((a, b) => (a.role === 'support' ? -1 : 0) - (b.role === 'support' ? -1 : 0))[0];
      if (w && helper) { helper.order = { kind: 'heal', w, t: 8 }; say(helper.c, 'battle_order_ok', { otherCharacter: w.c.name }, 'proud'); }
      else if (w) { this.revive(w, 'you'); }
      return true;
    }
    const sh = BOOSTS.find((b) => t.includes(b.id) || (b.id === 'rain' && /healing rain/.test(t)) || (b.id === 'glow' && /lightning/.test(t)));
    if (sh && /\b(shield|bubble|rain|glow|lightning|freeze)\b/.test(t)) { this.boost(sh.id); return true; }
    if (/\b(retreat|fall back|run|back off|get back)\b/.test(t)) { for (const w of B.ws.values()) if (!w.ko && (!named || w === named)) { w.retreatOrder = 4; } say(named?.c || this.someone(), 'battle_order_ok', {}, 'shy'); return true; }
    const foeWord = MINIONS.concat(MINI, BOSSES).find((d) => t.includes(d.name.toLowerCase()) || d.name.toLowerCase().split(' ').some((p) => p.length > 3 && t.includes(p)) || t.includes(d.id));
    if (/\b(attack|get|bop|hit|zap|go for|focus|target|shoo)\b/.test(t) || foeWord) {
      let f = null;
      if (foeWord) f = B.foes.filter((x) => !x.dead && x.def.id === foeWord.id).sort((a, b) => a.hp - b.hp)[0];
      if (!f && /\b(big|boss|biggest)\b/.test(t)) f = B.foes.filter((x) => !x.dead).sort((a, b) => b.max - a.max)[0];
      if (!f) f = B.foes.filter((x) => !x.dead).sort((a, b) => dist(a.x, a.y, 0, 0) - dist(b.x, b.y, 0, 0))[0];
      if (f) { if (named && !/\b(everyone|all|team)\b/.test(t)) { named.order = { kind: 'attack', f, t: 10 }; say(named.c, 'battle_order_ok', { itemName: f.def.name }, 'proud'); } else this.setFocus(f); }
      return true;
    }
    if (/\b(go|charge|come on|you can do it|good job|well done|yay)\b/.test(t)) { const c = named?.c || this.someone(); B.meter = Math.min(100, B.meter + 3); say(c, 'battle_cheer', {}, 'joy'); return true; }
    return false;
  }

  // ================================================================= update
  update(dt) {
    try { const B = this.B; markBusy(this.g.world.characters, new Set(B && !B.ended ? this.g.world.characters.filter((c) => B.ws.has(c.id) || B.ws.has(c)) : []), 'battle'); } catch { /* */ }
    this.t += dt;
    const B = this.B, g = this.g; if (!B) { this.surpriseTick(dt); return; }
    if (g.scene !== 'game') { this.end('closed'); return; }
    // the portal grows open and swirls
    const pm = B.portalMesh, ud = pm.userData;
    const ps = Math.min(1.1, pm.scale.x + dt * 0.8); pm.scale.setScalar(ps);
    ud.inn.rotation.z -= dt * 2.4; ud.sw.material.opacity = 0.7 + Math.sin(this.t * 3) * 0.15; ud.ring.rotation.z += dt * 0.4;
    // hit-stop: a tiny pause on big moments (not with reduced motion)
    let sdt = dt * (this.speed || 1);
    if (B.hitStop > 0) { B.hitStop -= dt; sdt *= 0.12; }
    B.t += sdt; B.waveT += sdt;
    if (B.glowT > 0) B.glowT -= sdt;
    if (B.freezeT > 0) B.freezeT -= sdt;
    if (B.focusT > 0 && (B.focusT -= sdt) <= 0) B.focus = null;
    if (B.focus?.dead) B.focus = null;
    if (B.callT > 0 && (B.callT -= sdt) <= 0) B.call = null;
    if (B.call?.dead) B.call = null;
    if (B.comboT > 0 && (B.comboT -= sdt) <= 0) B.combo = 0;
    // witches who left (removed from the hollow) leave the battle too
    for (const [id, w] of B.ws) if (!g.world.characters.includes(w.c)) B.ws.delete(id);
    if (!B.ws.size) { this.end('closed'); return; }
    if (B.phase === 'intro') { B.introT -= dt; if (B.introT <= 0) this.nextWave(); }
    // spawn queue
    if (B.queue.length && (B.spawnT -= sdt) <= 0) {
      const id = B.queue.shift(); const big = FOE[id].boss || FOE[id].mini;
      this.spawnFoe(id);
      B.spawnT = big ? 0.4 : rand(0.45, 0.9) / (B.diff.spd || 1);
      if (B.queue.length && (FOE[B.queue[0]].boss || FOE[B.queue[0]].mini)) B.spawnT = 2.4;
      g.particles.burst('sparkle', B.portal.x, B.portal.y, 0.13, 6, { color: '#c9b0f0' });
      g.audio.sfx('pop', { pitch: big ? 0.5 : rand(0.9, 1.3) });
    }
    this.updateWitches(sdt);
    this.updateFoes(sdt);
    this.updateProj(sdt);
    this.updateZones(sdt);
    for (const fl of B.floats) fl.t += dt;
    B.floats = B.floats.filter((f) => f.t < 1.1);
    // goals
    const T = B.trial;
    if (B.phase === 'fight' && !B.ended) {
      const clear = !B.queue.length && !B.foes.some((f) => !f.dead);
      if (T?.goal === 'survive' && B.t >= T.time) { this.win(); return; }
      if (T?.goal === 'protect' && B.flower.hp <= 0) { this.toast('The flower wilted a bit… it\'ll perk up with some water 🌸', '🌸'); this.end('sleepy'); return; }
      if (clear && !B.between) {
        B.cleared = true;
        if (T) {
          if (T.goal === 'survive') { if (B.wave < T.waves.length) this.nextWave(); else { B.queue = this.waveList(T.waves.length) || []; B.spawnT = 3; } }
          else if (B.wave < T.waves.length && !(T.goal === 'boss' && B.bossDown)) { this.g.after(2.2, () => { if (this.B === B && !B.ended) this.nextWave(); }); B.phase = 'pause'; }
          else this.win();
        } else {
          B.between = true; B.phase = 'between';
          this.d.best = Math.max(this.d.best, B.wave);
          for (const w of B.ws.values()) { if (w.ko) this.revive(w, null, true); w.hp = Math.min(w.max, w.hp + 30); }
          const c = this.someone(); if (c) this.say(c, 'battle_wave_clear', {}, 'joy');
          g.audio.sfx('play'); this.renderHud();
        }
      }
      if (T?.goal === 'boss' && B.bossDown && !B.foes.some((f) => !f.dead) && !B.queue.length) { this.win(); return; }
      if (T?.goal === 'rescue' && B.treasure?.state === 'back' && clear) { this.win(); return; }
      if ([...B.ws.values()].every((w) => w.ko)) { this.end('sleepy'); return; }
      if (B.t > 300 && !T?.time) { this.toast('The Gloomlings are getting sleepy… time to go home 💤', '🌙'); if (T) this.win(); else this.end('closed'); return; }
    }
    if (B.phase === 'pause' && B.ended) return;
    // chatter
    if ((B.chatT -= dt) <= 0) { B.chatT = rand(9, 15); const c = this.someone(); if (c && B.phase === 'fight') this.say(c, chance(0.5) ? 'battle_cheer' : 'battle_banter', {}, 'playful'); }
    // music builds up as the wave goes on
    if ((B.musicT -= dt) <= 0) {
      B.musicT = 0.8;
      const k = clamp(B.foes.length / 12) * 0.6 + clamp(B.waveT / 60) * 0.4;
      g.audio.setAdaptive?.({ tempo: 1.1 + k * 0.3 + (B.bossFoe && !B.bossFoe.dead ? 0.1 : 0), density: 1.2 + k * 0.6, bright: 0.8, soft: 0.85, sparkle: B.glowT > 0 ? 1 : 0.3, drops: 0 });
    }
    if ((this.hudT = (this.hudT || 0) - dt) <= 0) { this.hudT = 0.25; this.renderHud(); }
  }

  // ---------- witches ----------
  inFrost(x, y) { return this.B.zones.some((z) => z.kind === 'frost' && dist(x, y, z.x, z.y) < z.r); }
  updateWitches(dt) {
    const g = this.g, B = this.B, M = g.magic;
    const foes = B.foes.filter((f) => !f.dead && f.spawnK >= 1);
    for (const w of B.ws.values()) {
      const c = w.c, D = M?.md?.(c);
      w.tapCd -= dt; w.cd -= dt; w.bigCd -= dt; w.supCd -= dt;
      if (w.order && (w.order.t -= dt) <= 0) w.order = null;
      if (w.retreatOrder > 0) w.retreatOrder -= dt;
      if (w.shield > 0) w.shield -= dt;
      // a real bubble dome while the shield lasts
      if (w.shield > 0 && M?.atk && (!w.dome || w.dome.done)) { try { w.dome = M.atk.shield(c, () => this.B && w.shield > 0 && !w.ko); } catch { w.dome = { done: false }; } }
      c.brain?.set && c.brain.state !== 'use' && c.brain.set('use', 9999);
      // mana trickles back
      if (D) { const max = M.maxMana(c); D.mana = Math.min(max, D.mana + dt * (w.retreat ? 10 : 2.5 + (M.bonus(c).regen || 0) * 0.5)); }
      if (w.ko) {
        c.anim.sleeping = true; c.stop();
        w.koT += dt;
        // a soft thing nearby makes for a soft landing: she's up again soon
        const soft = this.nearItem(c.x, c.y, 0.15, (it) => it.tags.soft);
        if (soft && w.koT > 5) this.revive(w, null);
        continue;
      }
      if (w.bubbleT > 0) { w.bubbleT -= dt; c.stop(); c.z = 0.04 + Math.sin(this.t * 3) * 0.01; if (w.bubbleT <= 0) { c.z = 0; g.particles.burst('pop', c.x, c.y, 0.1, 1, { color: '#a9d8ff' }); g.audio.sfx('pop'); } continue; }
      if (w.rootT > 0) { w.rootT -= dt; c.stop(); }
      if (w.muddleT > 0) w.muddleT -= dt;
      if (w.slowT > 0) w.slowT -= dt;
      const sp = (this.inFrost(c.x, c.y) ? 0.5 : 1) * (w.slowT > 0 ? 0.75 : 1);
      // reviving a friend (support witches do this best)
      if (w.reviving) {
        const k = w.reviving;
        if (!k.ko) { w.reviving = null; }
        else if (dist(c.x, c.y, k.c.x, k.c.y) < 0.09) { c.stop(); w.revT += dt; c.armTarget = 1; if (chance(dt * 8)) g.particles.spawn('sparkle', k.c.x + rand(-0.03, 0.03), k.c.y, 0.05, { vz: 0.15, vx: 0, vy: 0, life: 0.8, size: 0.02, color: '#9fe3c8' }); if (w.revT > (w.role === 'support' ? 1.6 : 2.6)) { c.armTarget = 0; this.revive(k, c); w.reviving = null; } continue; }
        else { w.revT = 0; if (w.rootT <= 0) c.moveTo(k.c.x + 0.05, k.c.y + 0.03, 0.32 * sp); continue; }
      }
      // low on mana? step back for a breather
      const mana = D ? D.mana : 100;
      if (!w.retreat && mana < 12) { w.retreat = true; this.say(c, 'battle_low_mana', {}, 'sleepy'); }
      if (w.retreat && mana > 55) w.retreat = false;
      const danger = foes.filter((f) => dist(f.x, f.y, c.x, c.y) < 0.14 && !f.frozen);
      if (w.retreat || w.retreatOrder > 0) {
        const s = this.backSpot(c);
        if (w.rootT <= 0) c.moveTo(s.x, s.y, 0.3 * sp);
        if (!w.retreatOrder && danger.length && mana >= 4 && w.cd <= 0) this.attack(w, danger[0]);
        continue;
      }
      // dodge glowing telegraphs (most of the time: some witches are slower to notice)
      const tl = B.tele.find((tt) => tt.hits && this.inTele(tt, c.x, c.y));
      if (tl && w.rootT <= 0 && !w.dodging && chance(0.65 + (c.brain?.s.energy ?? 60) / 400)) {
        w.dodging = true; const d = this.escape(tl, c.x, c.y); c.moveTo(d.x, d.y, 0.42 * sp);
        if (tl.kind === 'wave' && chance(0.5)) g.after(0.5, () => c.jump(0.6));
        g.after(0.9, () => { w.dodging = false; });
      }
      if (w.dodging) continue;
      // support: wake dizzy friends, heal, shield
      const hurt = [...B.ws.values()].filter((o) => o !== w && !o.ko && o.hp < o.max * 0.55).sort((a, b) => a.hp - b.hp)[0];
      const kod = [...B.ws.values()].find((o) => o.ko && ![...B.ws.values()].some((x) => x.reviving === o));
      const ord = w.order;
      if (ord?.kind === 'heal' && ord.w) { if (ord.w.ko) { w.reviving = ord.w; w.order = null; continue; } if (mana >= 10) { this.heal(w, ord.w); w.order = null; } }
      if (w.role === 'support' || (kod && chance(dt * 0.4))) {
        if (kod && (w.role === 'support' || ![...B.ws.values()].some((x) => x.role === 'support' && !x.ko))) { w.reviving = kod; w.revT = 0; this.say(c, 'battle_rescue', { otherCharacter: kod.c.name }, 'surprised'); continue; }
        if (w.supCd <= 0 && hurt && mana >= 10) { this.heal(w, hurt); w.supCd = 3; }
        else if (w.supCd <= 0 && mana >= 14) {
          const pressed = [...B.ws.values()].find((o) => !o.ko && o.shield <= 0 && foes.some((f) => dist(f.x, f.y, o.c.x, o.c.y) < 0.12));
          if (pressed) { this.shieldFriend(w, pressed); w.supCd = 5; }
        }
      }
      // pick a target
      let f = (ord?.kind === 'attack' && !ord.f.dead) ? ord.f : null;
      f ||= B.focus && !B.focus.dead ? B.focus : null;
      if (!f && B.call && !B.call.dead && chance(0.8)) f = B.call;
      if (!f || (w.tgt && !w.tgt.dead && w.tgtT > 0)) f = f || w.tgt;
      if (!f || f.dead) f = this.pickTarget(w, foes);
      if (f !== w.tgt) { w.tgt = f; w.tgtT = rand(2, 4); }
      w.tgtT -= dt;
      if (w.muddleT > 0 && foes.length && chance(dt * 2)) w.tgt = pick(foes);
      if (!w.tgt || w.tgt.dead) {
        // nothing to do: go back to her spot
        if (w.rootT <= 0 && dist(c.x, c.y, w.home.x, w.home.y) > 0.05) c.moveTo(w.home.x, w.home.y, 0.2);
        continue;
      }
      const T = w.tgt;
      // call it out if it's a big one
      if (!B.call && (T.def.boss || T.def.mini || T.max > 60) && chance(dt * 0.8)) { B.call = T; B.callT = 7; this.say(c, 'battle_callout', { itemName: T.def.name }, 'proud'); }
      // positioning: front-liners close, others keep their distance
      const want = { front: 0.17, trick: 0.27, tinker: 0.32, support: 0.38 }[w.role] || 0.28;
      const d = dist(c.x, c.y, T.x, T.y);
      if (w.rootT <= 0 && w.cd > 0.25) {
        if (d > want + 0.08) c.moveTo(c.x + (T.x - c.x) * (1 - want / d), c.y + (T.y - c.y) * (1 - want / d), 0.26 * sp);
        else if (d < want - 0.07 || danger.length) { const a = Math.atan2(c.y - T.y, c.x - T.x) + rand(-0.6, 0.6); let x = c.x + Math.cos(a) * 0.12, y = c.y + Math.sin(a) * 0.12; const r = Math.hypot(x, y); if (r > R_ARENA) { x *= R_ARENA / r; y *= R_ARENA / r; } c.moveTo(x, y, 0.28 * sp); }
        else if (chance(dt * 0.6)) { const a = rand(TAU); c.moveTo(clamp(c.x + Math.cos(a) * 0.06, -0.7, 0.7), clamp(c.y + Math.sin(a) * 0.06, -0.6, 0.6), 0.16 * sp); }
      }
      c.lookAt(T.x, T.y, 0.6);
      // specials by style
      if (w.bigCd <= 0) {
        if (w.role === 'front' && mana >= 25) { const n = foes.filter((o) => dist(o.x, o.y, T.x, T.y) < 0.16).length; if (n >= 2 || T.def.boss || T.def.mini) { this.bigSpell(w, T); w.bigCd = rand(7, 10) * (this.g.growth?.bigCd(w) ?? 1); continue; } }
        if (w.role === 'trick' && mana >= 10) { this.placeTrap(w, foes); w.bigCd = rand(6, 9) * (this.g.growth?.bigCd(w) ?? 1); continue; }
        if (w.role === 'tinker' && mana >= 18 && B.turrets.filter((t) => t.owner === w).length < 1) { this.placeTurret(w, T); w.bigCd = rand(11, 14) * (this.g.growth?.bigCd(w) ?? 1); continue; }
      }
      if (w.cd <= 0 && mana >= 4 && d < 0.55) this.attack(w, T);
    }
  }
  backSpot(c) { const P = this.B.portal; return { x: clamp(-P.x * 0.6 + (c.x - -P.x * 0.6) * 0.2, -0.7, 0.7), y: clamp(-P.y * 0.6 + (c.y - -P.y * 0.6) * 0.2, -0.65, 0.65) }; }
  pickTarget(w, foes) {
    if (!foes.length) return null;
    const c = w.c, B = this.B;
    let best = null, bs = -1e9;
    for (const f of foes) {
      if (f.ghost) continue;
      let s = -dist(c.x, c.y, f.x, f.y) * 3;
      // whatever is bothering a friend, the flower, or carrying something
      for (const o of B.ws.values()) if (!o.ko && dist(o.c.x, o.c.y, f.x, f.y) < 0.12) s += 0.8;
      if (B.flower && dist(B.flower.x, B.flower.y, f.x, f.y) < 0.2) s += 1.4;
      if (f.carry) s += 1.2;
      if (f.def.beh === 'mend' || f.def.beh === 'sleepy') s += 0.5;
      if (f.wind > 0) s += 0.4;
      if (f.stagger > 0) s += 1.5;
      if (this.knows(c, f.def.id) && this.elementsOf(c).includes(weakTo(f.el))) s += 0.6;
      s -= f.hp / 400;
      if (s > bs) { bs = s; best = f; }
    }
    return best;
  }
  knows(c, id) { return !!(c.data.battle?.known?.[id]); }
  learn(c, f) {
    const bd = (c.data.battle ||= { known: {}, poofs: 0, ko: 0, revives: 0, wins: 0 }); bd.known ||= {};
    if (bd.known[f.def.id]) return false;
    bd.known[f.def.id] = 1; this.d.learned[f.def.id] = 1;
    return true;
  }
  /** Her best two schools, plus the one she'd need, if she has learned it. */
  elementsOf(c) {
    const aff = this.g.magic?.md?.(c)?.aff || {};
    return [...SCHOOL_IDS].sort((a, b) => (aff[b] || 0) - (aff[a] || 0)).slice(0, 2);
  }
  chooseEl(w, f) {
    const c = w.c, aff = this.g.magic?.md?.(c)?.aff || {}, weak = weakTo(f.el);
    if (this.knows(c, f.def.id) || (f.def.boss && this.d.learned[f.def.id]) || this.g.growth?.knows(c)) return weak;
    const mine = this.elementsOf(c);
    const tries = (w.tries[f.def.id] ||= { n: 0 });
    // still working it out: start with what she's good at, then experiment if it isn't working
    if (tries.n >= 2 && chance(0.5)) return pick(SCHOOL_IDS.filter((e) => e !== f.resist));
    const e = mine.find((x) => mult(x, f.el) >= 1 && x !== f.resist) || mine[0];
    return e || 'sparkle';
  }
  dmgFor(w, el) {
    const aff = this.g.magic?.md?.(w.c)?.aff || {}, lvl = (w.c.data.growth?.lv || 1) - 1;
    return 11 * (0.75 + (aff[el] || 0.2)) * (1 + lvl * 0.02) * (this.g.growth?.dmg(w) ?? 1) * (this.B.glowT > 0 ? 1.6 : 1);
  }
  attack(w, f) {
    const g = this.g, B = this.B, c = w.c, D = g.magic?.md?.(c);
    const el = this.chooseEl(w, f), A = pickAttack(el, false);
    if (D) D.mana = Math.max(0, D.mana - 4);
    w.cd = ({ front: 1.25, trick: 1.5, tinker: 1.6, support: 2.0 }[w.role] || 1.5) * (w.slowT > 0 ? 1.6 : 1) * rand(0.9, 1.15);
    c.kick?.(1.08);
    const crit = chance(0.08 + (g.magic?.bonus?.(c)?.crit || 0) * 0.5);
    // a short wind-up (rune circle, light gathering at the hand), then the spell flies
    let h = null; try { h = g.magic?.atk?.windup(c, A, 0.24); } catch { h = null; }
    if (!h) { c.armTarget = 1; g.after(0.25, () => { c.armTarget = 0; }); }
    if (chance(0.18)) this.float(c.x, c.y, c.headHeight + 0.05, A.name, SCHOOLS[el].col, A.icon, 0.8);
    g.after(0.24, () => {
      h?.release?.(true);
      if (this.B !== B || w.ko) return;
      let T = f; if (!T || T.dead) T = B.foes.filter((x) => !x.dead).sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0];
      if (!T) return;
      this.fire(w, T, A, el, this.dmgFor(w, el) * (crit ? 1.5 : 1) * A.k, crit, false);
    });
  }
  /** Sends an attack spell on its way, in the shape its form needs (thrown, rolling along the ground, or landing on a marked spot). */
  fire(w, f, A, el, dmg, crit, big) {
    const B = this.B, c = w.c, F = A.form;
    const base = { w, f, el, atk: A.id, dmg, crit, t: 0, big };
    if (F === 'sky' || F === 'spikes' || F === 'meteor') {
      const tg = A.n ? [f, ...B.foes.filter((x) => !x.dead && x !== f).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))].slice(0, A.n) : [f];
      while (A.n && tg.length < A.n) tg.push(f);
      tg.forEach((t2, i) => B.proj.push({ ...base, kind: 'strike', f: t2, x: t2.x, y: t2.y, z: 0, delay: (A.delay || 0.5) + i * 0.3, aoe: A.aoe || 0.07, dmg: A.n ? dmg / A.n * 1.4 : dmg }));
    } else if (F === 'wave' || F === 'tornado') {
      const dx = f.x - c.x, dy = f.y - c.y, L = Math.hypot(dx, dy) || 1;
      B.proj.push({ ...base, kind: 'sweep', x: c.x + (dx / L) * 0.03, y: c.y + (dy / L) * 0.03, z: 0, ux: dx / L, uy: dy / L, range: Math.min(1.2, L + 0.3), went: 0, spd: A.spd || 0.7, path: A.path || 0.06, hitSet: new Set() });
    } else {
      const n = A.n || 1;
      for (let i = 0; i < n; i++) B.proj.push({ ...base, kind: big ? 'big' : 'bolt', x: c.x + (c.facing || 1) * 0.03 + (i - (n - 1) / 2) * 0.02, y: c.y + (i - (n - 1) / 2) * 0.012, z: c.headHeight * 0.7 + (i % 2) * 0.012, spd: 0.95 * (A.spd || 1), dmg: n > 1 ? dmg / n * 1.25 : dmg, pierce: A.pierce || 0, aoe: A.aoe || 0.15, wob: w.muddleT > 0 ? 1 : 0, delayT: i * 0.07 });
    }
  }
  bigSpell(w, f) {
    const g = this.g, B = this.B, c = w.c, D = g.magic?.md?.(c);
    if (D) D.mana -= 25;
    const el = this.chooseEl(w, f), A = pickAttack(el, true);
    let h = null; try { h = g.magic?.atk?.windup(c, A, 0.8); } catch { h = null; }
    if (!h) { c.armTarget = 1; g.after(0.8, () => { c.armTarget = 0; }); g.audio.sfx('charge', { dur: 0.5 }); }
    this.float(c.x, c.y, c.headHeight + 0.06, A.name + '!', SCHOOLS[el].col, A.icon, 1.15);
    try { g.speech?.say?.(c, A.name + '!', 'excited', { hold: 1.1 }); } catch { /* fine */ }
    g.after(0.8, () => {
      h?.release?.(true);
      if (this.B !== B || w.ko) return;
      let T = f; if (!T || T.dead) T = B.foes.filter((x) => !x.dead)[0]; if (!T) return;
      this.fire(w, T, A, el, this.dmgFor(w, el) * A.k, false, true);
      if (chance(0.6)) g.after(0.5, () => this.B === B && this.say(c, 'battle_big', {}, 'proud'));
    });
  }
  heal(w, o) {
    const g = this.g, B = this.B, D = g.magic?.md?.(w.c); if (D) D.mana -= 10;
    B.proj.push({ kind: 'heal', w, to: o, x: w.c.x, y: w.c.y, z: w.c.headHeight * 0.7, spd: 0.9, t: 0, el: 'nature' });
    w.c.armTarget = 1; g.after(0.3, () => { w.c.armTarget = 0; });
    if (chance(0.4)) this.say(w.c, 'battle_heal', { otherCharacter: o.c.name }, 'happy');
  }
  shieldFriend(w, o) {
    const g = this.g, D = g.magic?.md?.(w.c); if (D) D.mana -= 14;
    o.shield = 4; g.particles.burst('bubble', o.c.x, o.c.y, 0.08, 2, { color: '#a9d8ff' }); if (!g.magic?.atk) g.audio.sfx('chime');
    try { g.magic?.atk?.windup(w.c, ATTACKS.shield, 0.3)?.release?.(true); } catch { /* fine */ }
    if (chance(0.5)) this.say(w.c, 'battle_shield', { otherCharacter: o.c.name }, 'proud');
  }
  placeTrap(w, foes) {
    const g = this.g, B = this.B, D = g.magic?.md?.(w.c); if (D) D.mana -= 10;
    // on the way from the portal to the nearest friend
    const f = foes.sort((a, b) => dist(a.x, a.y, w.c.x, w.c.y) - dist(b.x, b.y, w.c.x, w.c.y))[0];
    const x = f ? f.x + (w.c.x - f.x) * 0.45 : w.c.x * 0.7 + B.portal.x * 0.3, y = f ? f.y + (w.c.y - f.y) * 0.45 : w.c.y * 0.7 + B.portal.y * 0.3;
    const el = f ? this.chooseEl(w, f) : 'mischief';
    B.traps.push({ x, y, r: 0.06, el, owner: w, t: 0, life: 14, dmg: this.dmgFor(w, el) * 1.8 });
    g.particles.burst('sparkle', x, y, 0.01, 8, { color: SCHOOLS[el].col }); g.audio.sfx('giggle', { pitch: w.c.look.voice });
    if (chance(0.5)) this.say(w.c, 'battle_trap', {}, 'playful');
  }
  placeTurret(w, f) {
    const g = this.g, B = this.B, D = g.magic?.md?.(w.c); if (D) D.mana -= 18;
    const x = w.c.x + (f.x - w.c.x) * 0.25 + rand(-0.04, 0.04), y = w.c.y + (f.y - w.c.y) * 0.25;
    B.turrets.push({ x, y, owner: w, t: 0, life: 13, cd: 0.6, el: this.chooseEl(w, f) });
    g.particles.burst('sparkle', x, y, 0.02, 8, { color: '#ffc3a0' }); g.audio.sfx('click');
    if (chance(0.5)) this.say(w.c, 'battle_gadget', {}, 'proud');
  }
  revive(w, by, quiet = false) {
    const g = this.g, c = w.c;
    w.ko = false; w.koT = 0; w.hp = Math.round(w.max * 0.45); w.shield = 1.5; c.anim.sleeping = false; c.z = 0;
    if (quiet) return;
    g.particles.burst('star', c.x, c.y, c.headHeight, 8, { color: '#ffe39b' }); g.audio.sfx('wake');
    c.jump?.(0.5);
    this.say(c, 'battle_revived', by && by !== 'you' ? { otherCharacter: by.name } : {}, 'joy');
    if (by && by !== 'you') { const bd = (by.data.battle ||= { known: {} }); bd.revives = (bd.revives || 0) + 1; }
  }
  knockOut(w) {
    const g = this.g, c = w.c, B = this.B;
    w.ko = true; w.koT = 0; w.hp = 0; w.reviving = null; c.stop(); c.anim.sleeping = true;
    try { g.growth?.onKO(w); } catch (e) { console.warn('growth', e); }
    if (B.bell) { B.bell = 0; this.toast(`🔔 The wake-up bell rings for ${c.name}!`, '🔔'); this.g.after(1.2, () => { if (this.B === B && w.ko) this.revive(w, null); }); }
    B.kos++;
    const bd = (c.data.battle ||= { known: {} }); bd.ko = (bd.ko || 0) + 1;
    g.particles.burst('confetti', c.x, c.y, c.headHeight, 12, { color: '#c9b0f0' });
    g.particles.burst('star', c.x, c.y, c.headHeight, 5, { color: '#ffe39b' });
    g.audio.sfx('poof');
    this.say(c, 'battle_ko', {}, 'sleepy');
    const friend = this.someone(c); if (friend) g.after(1.2, () => this.say(friend, 'battle_friend_ko', { otherCharacter: c.name }, 'surprised'));
    this.renderHud();
  }
  hurt(w, dmg, from) {
    if (!w || w.ko || this.B.ended) return;
    const g = this.g, c = w.c;
    if (w.shield > 0) { g.particles.burst('bubble', c.x, c.y, 0.08, 1, { color: '#a9d8ff' }); g.audio.sfx('boing', { pitch: 1.4 }); return; }
    const soft = this.nearItem(c.x, c.y, 0.12, (it) => it.tags.soft);
    dmg = dmg * this.B.diff.dmg * (soft ? 0.7 : 1) * (g.growth?.guard(w) ?? 1);
    w.hp -= dmg;
    c.kick?.(0.8); c.setEmotion?.('surprised', 0.8);
    this.float(c.x, c.y, c.headHeight + 0.02, `-${Math.round(dmg)}`, '#ffb3c7', '♥');
    if (from && !from.def.boss) { const a = Math.atan2(c.y - from.y, c.x - from.x); c.vx += Math.cos(a) * 0.25; c.vy += Math.sin(a) * 0.25; }
    if (w.hp <= 0) this.knockOut(w);
    else if (chance(0.18)) this.say(c, 'battle_ouch', {}, 'surprised');
  }

  // ---------- Gloomlings ----------
  nearItem(x, y, r, fn) { for (const it of this.g.items?.live?.() || []) if (!it.held && dist(it.x, it.y, x, y) < r && fn(it)) return it; return null; }
  foeTarget(f) {
    const B = this.B, alive = [...B.ws.values()].filter((w) => !w.ko);
    const items = this.g.items?.live?.() || [];
    const beh = f.def.beh;
    if (beh === 'fizz') { const lamp = items.find((it) => !it.held && LAMP_RE.test(it.key + ' ' + it.name) && dist(it.x, it.y, f.x, f.y) < 0.7); if (lamp) return { x: lamp.x, y: lamp.y, item: lamp, lamp: true }; }
    if (beh === 'snack' && f.distract <= 0) { const sn = items.find((it) => !it.held && (f.def.id === 'lint' ? it.tags.soft : it.tags.edible) && dist(it.x, it.y, f.x, f.y) < 0.6); if (sn) return { x: sn.x, y: sn.y, item: sn, snack: true }; }
    if ((beh === 'steal') && !f.carry && !f.carryItem) { const sm = items.find((it) => !it.held && !it.treasured && (it.tags.size === 'tiny' || it.tags.size === 'small') && dist(it.x, it.y, f.x, f.y) < 0.6); if (sm) return { x: sm.x, y: sm.y, item: sm, steal: true }; }
    if (f.carry || f.carryItem) return { x: B.portal.x, y: B.portal.y, home: true };
    if (B.flower && (chance(0.5) || !alive.length) && !f.prefWitch) return { x: B.flower.x, y: B.flower.y, flower: true };
    let best = null, bd = 1e9;
    for (const w of alive) { const d = dist(w.c.x, w.c.y, f.x, f.y) - (w.role === 'front' ? 0.08 : 0); if (d < bd) { bd = d; best = w; } }
    return best ? { x: best.c.x, y: best.c.y, w: best } : { x: 0, y: 0 };
  }
  updateFoes(dt) {
    const g = this.g, B = this.B;
    for (const f of B.foes) {
      if (f.dead) continue;
      f.t += dt;
      f.spawnK = Math.min(1, f.spawnK + dt * 1.6);
      const def = f.def, sz = f.r * W * 1.35 * (f.small ? 0.6 : 1);
      f.mesh.scale.setScalar(sz * (0.3 + 0.7 * f.spawnK));
      if (f.spawnK < 1) { f.mesh.position.set(f.x * W, 0, f.y * W); continue; }
      if (f.hitT > 0) f.hitT -= dt;
      if (f.frozen > 0) { f.frozen -= dt; f.u.body.rotation.z = Math.sin(f.t * 30) * 0.02; this.place(f); continue; }
      if (f.stagger > 0) { f.stagger -= dt; f.u.body.rotation.z = Math.sin(f.t * 8) * 0.15; this.place(f); continue; }
      const sp = def.spd * B.diff.spd * (f.small ? 1.3 : 1);
      // bosses and mini-bosses: telegraphed pattern attacks
      if (def.boss || def.mini) this.bossThink(f, dt);
      // ghosts blink in and out (see-through = spells pass through)
      if (def.beh === 'blink') { f.blink += dt; const cyc = f.blink % 4; f.ghost = cyc > 2.5; if (f.u.fade) f.u.fade.material.opacity = f.ghost ? 0.25 : 0.85; }
      if (def.beh === 'mend' && (f.mendT -= dt) <= 0) { f.mendT = 4; for (const o of B.foes) if (!o.dead && o !== f && dist(o.x, o.y, f.x, f.y) < 0.2 && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + 8); g.particles.spawn('note', o.x, o.y, o.r * 2 + 0.03, { text: '+', vz: 0.1, vx: 0, vy: 0, life: 0.9, color: '#9fe3c8', size: 0.04 }); } }
      if (def.beh === 'frost' && (f.frostT -= dt) <= 0) { f.frostT = rand(2.5, 3.5); B.zones.push({ kind: 'frost', x: f.x, y: f.y, r: 0.07, t: 0, life: 8 }); }
      if (def.beh === 'sleepy') for (const w of B.ws.values()) if (!w.ko && dist(w.c.x, w.c.y, f.x, f.y) < 0.18) { w.slowT = Math.max(w.slowT, 0.5); if (chance(dt * 0.8)) g.particles.spawn('zzz', w.c.x, w.c.y, w.c.headHeight, { vz: 0.08, vx: 0.02, vy: 0, life: 1.2, size: 0.03 }); }
      if (def.beh === 'knock') { const it = this.nearItem(f.x, f.y, 0.06, () => true); if (it && chance(dt * 3)) { it.bump(rand(-0.4, 0.4), rand(-0.4, 0.4), 0.5); g.audio.sfx('tap'); } }
      // dashing: a telegraphed arrow, then a zoom
      if (f.dash) {
        const D = f.dash; D.t += dt;
        if (D.t < D.wind) { f.u.body.scale.setScalar(1 + Math.sin(D.t * 20) * 0.06); this.place(f); continue; }
        if (D.t < D.wind + 0.55) {
          f.x += D.dx * 0.85 * dt; f.y += D.dy * 0.85 * dt; this.keepIn(f);
          for (const w of B.ws.values()) if (!w.ko && !D.hit.has(w) && dist(w.c.x, w.c.y, f.x, f.y) < f.r + 0.04) { D.hit.add(w); this.hurt(w, def.dmg * 1.2, f); }
          if (chance(dt * 30)) g.particles.spawn('sparkle', f.x, f.y, f.r, { vz: 0, vx: 0, vy: 0, life: 0.5, size: 0.02, color: def.col2 });
          this.place(f); continue;
        }
        B.tele = B.tele.filter((t) => t !== D.tele);
        f.dash = null; f.cd = 1.8; f.rest = 1.4;   // a little puffed out: a good moment to bop it
      }
      if (f.rest > 0) { f.rest -= dt; this.place(f); continue; }
      // stealing: carry the thing home (but it can't go through: it waits at the portal, teasing)
      if (f.carryItem) { const it = f.carryItem; if (it.dead) f.carryItem = null; else { it.held = true; it.x = f.x; it.y = f.y + 0.005; it.z = f.r * 2.2; it.vx = it.vy = it.vz = 0; } }
      const tg = this.foeTarget(f);
      let dx = tg.x - f.x, dy = tg.y - f.y, d = Math.hypot(dx, dy) || 1;
      // shooters keep their distance
      if (def.beh === 'shoot' && tg.w) {
        if ((f.shootT -= dt) <= 0 && d < 0.5) { f.shootT = rand(2.2, 3) / B.diff.spd; f.wind = 0.6; f.windKind = 'shoot'; f.windTo = tg.w; }
        if (d < 0.28) { dx = -dx; dy = -dy; }
      }
      if (f.wind > 0) {
        // wind-up: a clear little "!" before a bump, so it's always fair
        f.wind -= dt; f.u.body.scale.set(1.12, 0.85, 1.12);
        if (f.wind <= 0) {
          f.u.body.scale.setScalar(1);
          if (f.windKind === 'shoot') { const o = f.windTo; if (o && !o.ko) B.proj.push({ kind: 'enemy', f, to: o, x: f.x, y: f.y, z: f.r * 1.4, spd: 0.4, dmg: def.dmg, t: 0, el: def.el }); g.audio.sfx('tap', { pitch: 1.4 }); }
          else if (f.windKind === 'fizz') this.fizz(f);
          else { const o = f.windTo; if (o && !o.ko && dist(o.c.x, o.c.y, f.x, f.y) < f.r + 0.075) this.contact(f, o); f.cd = 1.3; }
        }
        this.place(f); continue;
      }
      f.cd -= dt;
      // reached its target?
      if (tg.flower && d < f.r + 0.04) { if (f.cd <= 0) { B.flower.hp -= def.dmg * 0.6 * B.diff.dmg; f.cd = 1.4; g.particles.burst('petal', B.flower.x, B.flower.y, 0.05, 3, { color: '#ffb3c7' }); } this.place(f); continue; }
      if (tg.lamp && d < 0.05) { this.fizz(f, true); continue; }
      if (tg.snack && d < 0.05) { f.distract = 5; f.cd = 1; g.audio.sfx('munch'); g.particles.burst('crumb', f.x, f.y, 0.03, 4, { color: '#ffe39b' }); tg.item.bump(0, 0, 0.2); }
      if (tg.steal && d < 0.045) { f.carryItem = tg.item; g.audio.sfx('giggle', { pitch: 1.5 }); this.toast(`${def.name} pinched the ${tg.item.name}! Bop it to get it back`, '🧦'); }
      if (tg.home && d < 0.05) { this.place(f); continue; }
      if (f.distract > 0) { f.distract -= dt; if (f.distract > 0) { this.place(f); continue; } }
      if (tg.w && f.cd <= 0 && d < f.r + 0.06) {
        if (def.beh === 'fizz') { f.wind = 0.8; f.windKind = 'fizz'; B.tele.push({ kind: 'circle', x: f.x, y: f.y, r: 0.1, t: 0, dur: 0.8, hits: true, owner: f }); }
        else { f.wind = 0.45 / Math.max(0.7, B.diff.spd); f.windKind = 'bump'; f.windTo = tg.w; }
        g.particles.spawn('note', f.x, f.y, f.r * 2.4, { text: '!', vz: 0.05, vx: 0, vy: 0, life: f.wind, color: '#ffe39b', size: 0.05 });
        this.place(f); continue;
      }
      if (def.beh === 'dash' && tg.w && d < 0.45 && d > 0.12 && f.cd <= 0) {
        const tele = { kind: 'line', x: f.x, y: f.y, dx: dx / d, dy: dy / d, len: 0.47, w: f.r + 0.03, t: 0, dur: 1.0 / Math.max(0.7, B.diff.spd), hits: true, owner: f };
        B.tele.push(tele); f.dash = { t: 0, wind: tele.dur, dx: dx / d, dy: dy / d, hit: new Set(), tele };
        this.place(f); continue;
      }
      // move (with personality)
      let vx = (dx / d) * sp, vy = (dy / d) * sp;
      if (def.beh === 'erratic' || def.beh === 'swarm') { const a = Math.sin(f.t * 3.1 + f.x * 9) * 1.6; const ca = Math.cos(a), sa = Math.sin(a); [vx, vy] = [vx * ca - vy * sa, vx * sa + vy * ca]; }
      if (def.beh === 'snack' && def.shape === 'crab') { [vx, vy] = [vx * 0.6 - vy * 0.8, vy * 0.6 + vx * 0.8]; }
      if (def.beh === 'hop') { f.hopT += dt * 1.6; const ph = f.hopT % 1; if (ph > 0.55) { vx = 0; vy = 0; } else { vx *= 1.8; vy *= 1.8; } f.z = Math.sin(Math.min(ph / 0.55, 1) * Math.PI) * 0.03; }
      if (d < f.r + 0.03) { vx = 0; vy = 0; }
      f.vx += (vx - f.vx) * Math.min(1, dt * 5); f.vy += (vy - f.vy) * Math.min(1, dt * 5);
      f.x += f.vx * dt; f.y += f.vy * dt;
      // things in the way: bouncy things bounce them back, big things block them
      for (const it of this.g.items?.live?.() || []) {
        if (it.held) continue;
        const ir = it.tags.size === 'L' || it.tags.size === 'large' ? 0.06 : it.tags.size === 'M' || it.tags.size === 'medium' ? 0.035 : 0;
        if (!ir && !it.tags.bouncy) continue;
        const dd = dist(it.x, it.y, f.x, f.y), rr = Math.max(ir, 0.04) + f.r * 0.6;
        if (dd < rr) {
          const a = Math.atan2(f.y - it.y, f.x - it.x);
          if (it.tags.bouncy && !def.boss) { f.vx = Math.cos(a) * 0.5; f.vy = Math.sin(a) * 0.5; f.z = 0.05; g.audio.sfx('boing'); it.squash = 0.4; }
          f.x = it.x + Math.cos(a) * rr; f.y = it.y + Math.sin(a) * rr;
          if (!def.boss && chance(dt * 2)) it.bump(-Math.cos(a) * 0.2, -Math.sin(a) * 0.2, 0.2);
        }
      }
      // a little personal space between Gloomlings
      for (const o of B.foes) { if (o === f || o.dead) continue; const dd = dist(o.x, o.y, f.x, f.y), rr = (o.r + f.r) * 0.8; if (dd < rr && dd > 0) { const k = (rr - dd) * 0.5; f.x += ((f.x - o.x) / dd) * k; f.y += ((f.y - o.y) / dd) * k; } }
      // traps
      for (const tr of B.traps) if (!tr.done && dist(tr.x, tr.y, f.x, f.y) < tr.r + f.r * 0.5) { tr.done = true; g.particles.burst('confetti', tr.x, tr.y, 0.03, 12, { color: SCHOOLS[tr.el].col }); g.audio.sfx('pop'); for (const o of B.foes) if (!o.dead && dist(o.x, o.y, tr.x, tr.y) < 0.1) this.damage(o, tr.dmg, tr.el, tr.owner, { trap: true }); }
      this.keepIn(f);
      if (Math.hypot(f.vx, f.vy) > 0.01) f.mesh.rotation.y = Math.atan2(f.vx, f.vy);
      this.place(f);
    }
    B.foes = B.foes.filter((f) => !f.gone);
  }
  keepIn(f) { const r = Math.hypot(f.x, f.y); if (r > R_ARENA) { f.x *= R_ARENA / r; f.y *= R_ARENA / r; } }
  place(f) {
    const fly = f.def.fly ? 0.05 + Math.sin(f.t * 3) * 0.015 : 0;
    const bob = Math.abs(Math.sin(f.t * 7)) * 0.006;
    f.mesh.position.set(f.x * W, (f.z + fly + bob) * W, f.y * W);
    f.u.body.rotation.z = f.stagger > 0 || f.frozen > 0 ? f.u.body.rotation.z : Math.sin(f.t * 4) * 0.08;
    if (f.u.shadow) { f.u.shadow.position.y = -(f.z + fly) / (f.r * 1.35 * (f.small ? 0.6 : 1)) + 0.02; }
    for (const [p, s] of f.u.wings) p.rotation.y = s * Math.sin(f.t * 18) * 0.6;
    for (const sp of f.u.spin) sp.rotation.z = Math.sin(f.t * 10) * 0.4;
    for (const sp of f.u.turn || []) sp.rotation.y = f.t * 4;
    for (const sp of f.u.turn2 || []) sp.rotation.z = f.t * 2;
    if (f.u.tail) f.u.tail.rotation.y = Math.sin(f.t * 12) * 0.5;
    if (f.u.wobble) { const k = 1 + Math.sin(f.t * 9) * 0.06; f.u.wobble.scale.set(k, 1.2 / k, k); }
    if (f.u.glow) f.u.glow.material.opacity = 0.25 + Math.sin(f.t * 8) * 0.12 + (f.wind > 0 ? 0.3 : 0);
    // frozen ones go pale blue; a hit flashes white
    const hit = f.hitT > 0, fr = f.frozen > 0 || this.B.freezeT > 0;
    if (hit !== f._hit || fr !== f._fr) { f._hit = hit; f._fr = fr; f.mesh.traverse((m) => { if (m.material?.emissive) { m.material.emissive.set(hit ? '#ffffff' : fr ? '#5b8fd6' : '#000000'); m.material.emissiveIntensity = hit ? 0.6 : fr ? 0.35 : 0; } }); }
  }
  contact(f, w) {
    const g = this.g, def = f.def, c = w.c;
    switch (def.beh) {
      case 'root': w.rootT = 2.5; g.particles.burst('petal', c.x, c.y, 0.02, 6, { color: '#7fb069' }); g.audio.sfx('squeak'); this.hurt(w, def.dmg * 0.5, f); break;
      case 'bubble': if (w.shield <= 0) { w.bubbleT = 4; g.audio.sfx('pop', { pitch: 0.7 }); this.say(c, 'battle_bubbled', {}, 'surprised'); } break;
      case 'muddle': w.muddleT = 3; g.particles.burst('dust', c.x, c.y, c.headHeight, 6, { speed: 0.1 }); this.hurt(w, def.dmg * 0.6, f); break;
      case 'hat': if (!f.hat && w.shield <= 0) { f.hat = c; g.audio.sfx('giggle', { pitch: 1.6 }); this.say(c, 'battle_hat', {}, 'surprised'); f.prefWitch = true; } this.hurt(w, def.dmg, f); break;
      case 'hop': this.hurt(w, def.dmg, f); { const a = Math.atan2(c.y - f.y, c.x - f.x); c.vx += Math.cos(a) * 0.5; c.vy += Math.sin(a) * 0.5; c.jump?.(0.35); } break;
      default: this.hurt(w, def.dmg, f);
    }
    f.u.body.scale.setScalar(1.15); this.g.after(0.12, () => f.u.body.scale.setScalar(1));
  }
  fizz(f, harmless = false) {
    const g = this.g, B = this.B;
    g.particles.burst('sparkle', f.x, f.y, f.r * 2, 18, { color: '#ffe39b', speed: 0.4 }); g.audio.sfx('sparkle'); g.audio.sfx('pop');
    if (!harmless) for (const w of B.ws.values()) if (!w.ko && dist(w.c.x, w.c.y, f.x, f.y) < 0.1) this.hurt(w, f.def.dmg, f);
    B.tele = B.tele.filter((t) => t.owner !== f);
    this.defeat(f, null, 'fizz');
  }
  bossThink(f, dt) {
    const g = this.g, B = this.B, def = f.def;
    if (f.casting) return;
    const pct = f.hp / f.max;
    if (def.boss) {
      const ph = pct > 0.66 ? 0 : pct > 0.33 ? 1 : 2;
      if (ph !== f.phaseI) { f.phaseI = ph; this.toast(`${def.name} is getting ${ph === 1 ? 'grumpier' : 'very wobbly'}!`, '👑'); g.audio.sfx('charge', { dur: 0.8, pitch: 0.5 }); this.shake(2); f.atkT = 1.5; }
    }
    if ((f.atkT -= dt) > 0) return;
    const pattern = def.boss ? def.phases[f.phaseI] : def.attacks;
    const kind = pattern[f.atkN % pattern.length];
    f.atkN++;
    const slow = (this.calm ? 1.25 : 1) * (B.diff.id === 'cozy' ? 1.3 : 1);
    const wind = 1.25 * slow;
    const alive = [...B.ws.values()].filter((w) => !w.ko);
    const tgt = alive.length ? pick(alive) : null;
    const tele = [];
    if (kind === 'slam' && tgt) tele.push({ kind: 'circle', x: tgt.c.x, y: tgt.c.y, r: def.boss ? 0.15 : 0.12, dmg: def.dmg * 1.5 });
    if (kind === 'rain') for (const w of alive.slice(0, 4)) tele.push({ kind: 'circle', x: w.c.x + rand(-0.05, 0.05), y: w.c.y + rand(-0.05, 0.05), r: 0.07, dmg: def.dmg });
    if (kind === 'wave') tele.push({ kind: 'wave', x: f.x, y: f.y, r: 0.5, dmg: def.dmg });
    if (kind === 'line' && tgt) { const dx = tgt.c.x - f.x, dy = tgt.c.y - f.y, d = Math.hypot(dx, dy) || 1; tele.push({ kind: 'line', x: f.x, y: f.y, dx: dx / d, dy: dy / d, len: Math.min(0.7, d + 0.15), w: f.r + 0.03, dmg: def.dmg * 1.3, dash: true }); }
    if (kind === 'summon') { f.casting = true; g.audio.sfx('whoosh'); g.particles.burst('sparkle', f.x, f.y, f.r * 2, 12, { color: '#c9b0f0' }); g.after(0.8 * slow, () => { f.casting = false; if (f.dead || !this.B) return; const n = def.boss ? 3 : 2; for (let i = 0; i < n; i++) { const m = this.spawnFoe(def.adds || pick(MINIONS).id); if (m) { m.x = f.x + rand(-0.08, 0.08); m.y = f.y + rand(-0.08, 0.08); } } }); }
    for (const t of tele) { t.t = 0; t.dur = wind; t.hits = true; t.owner = f; B.tele.push(t); }
    if (tele.length) {
      f.casting = true; g.audio.sfx('charge', { dur: wind, pitch: 0.7 });
      g.after(wind, () => {
        f.casting = false;
        if (!this.B || f.dead || f.frozen > 0) { if (this.B) this.B.tele = this.B.tele.filter((t) => !tele.includes(t)); return; }
        for (const t of tele) this.resolveTele(f, t);
        this.B.tele = this.B.tele.filter((t) => !tele.includes(t));
        f.atkDone = (f.atkDone || 0) + 1;
        // after three attacks it gets dizzy: a window to bop it extra hard
        if (f.atkDone % 3 === 0) { f.stagger = 4; this.say(this.someone() || alive[0]?.c, 'battle_stagger', { itemName: def.name }, 'joy'); g.particles.burst('star', f.x, f.y, f.r * 2.5, 8, { color: '#ffe39b' }); this.B.meter = Math.min(100, this.B.meter + 8); }
      });
    }
    f.atkT = (def.boss ? rand(2.4, 3.2) : rand(3, 3.8)) * slow * (def.boss && f.phaseI === 2 ? 0.85 : 1);
  }
  resolveTele(f, t) {
    const g = this.g, B = this.B;
    if (t.kind === 'circle') {
      g.particles.burst('dust', t.x, t.y, 0.01, 10, { speed: 0.3 }); g.particles.spawn('pop', t.x, t.y, 0.01, { life: 0.5, size: t.r * 0.8, color: '#ffe39b' });
      for (const w of B.ws.values()) if (!w.ko && dist(w.c.x, w.c.y, t.x, t.y) < t.r) this.hurt(w, t.dmg, f);
      g.audio.sfx('drum'); this.shake(1.2);
    } else if (t.kind === 'wave') {
      B.zones.push({ kind: 'ring', x: t.x, y: t.y, r: 0, max: t.r, t: 0, life: 1.0, dmg: t.dmg, hit: new Set(), owner: f });
      g.audio.sfx('whoosh'); this.shake(1);
    } else if (t.kind === 'line') {
      f.x = clamp(f.x + t.dx * t.len, -R_ARENA, R_ARENA); f.y = clamp(f.y + t.dy * t.len, -R_ARENA, R_ARENA); this.keepIn(f);
      for (const w of B.ws.values()) {
        if (w.ko) continue;
        const px = w.c.x - t.x, py = w.c.y - t.y, along = px * t.dx + py * t.dy, side = Math.abs(px * t.dy - py * t.dx);
        if (along > -0.03 && along < t.len + 0.03 && side < t.w) this.hurt(w, t.dmg, f);
      }
      g.particles.burst('sparkle', f.x, f.y, f.r, 10, { color: f.def.col2 }); g.audio.sfx('whoosh'); this.shake(1.5);
    }
  }
  inTele(t, x, y) {
    if (t.kind === 'circle') return dist(x, y, t.x, t.y) < t.r + 0.02;
    if (t.kind === 'wave') return dist(x, y, t.x, t.y) < t.r;
    if (t.kind === 'line') { const px = x - t.x, py = y - t.y, along = px * t.dx + py * t.dy, side = Math.abs(px * t.dy - py * t.dx); return along > -0.03 && along < t.len && side < t.w + 0.02; }
    return false;
  }
  escape(t, x, y) {
    let ex, ey;
    if (t.kind === 'line') { const s = Math.sign((x - t.x) * t.dy - (y - t.y) * t.dx) || 1; ex = x + t.dy * s * (t.w + 0.06); ey = y - t.dx * s * (t.w + 0.06); }
    else { const a = Math.atan2(y - t.y, x - t.x) || rand(TAU), r = (t.kind === 'wave' ? 0.12 : t.r + 0.05); ex = x + Math.cos(a) * r; ey = y + Math.sin(a) * r; }
    const rr = Math.hypot(ex, ey); if (rr > R_ARENA) { ex *= R_ARENA / rr; ey *= R_ARENA / rr; }
    return { x: ex, y: ey };
  }

  // ---------- spells in flight ----------
  updateProj(dt) {
    const g = this.g, B = this.B;
    const mirrors = (g.items?.live?.() || []).filter((it) => !it.held && MIRROR_RE.test(it.key + ' ' + it.name));
    const V = g.magic?.vis, AF = g.magic?.atk;
    for (const p of B.proj) {
      if (p.delayT > 0) { p.delayT -= dt; continue; }
      const A = p.atk ? ATTACKS[p.atk] : null;
      // attack spells get their own element-shaped visuals (fireball, wind slice, wave, lightning…)
      if (A && AF && !p.vis) {
        try {
          if (p.kind === 'strike') p.vis = AF.strike(A, () => (p.done ? null : p), { delay: p.delay, power: p.big ? 1 : 0.85, onHit: () => { p.fired = true; } });
          else p.vis = AF.shot(A, () => (p.done ? null : p), { power: p.big ? 1 : 0.75 });
        } catch (e) { console.warn('attack fx', e); p.vis = 1; }
      }
      // each spell in flight gets a real 3D head + ribbon trail in its school's own style
      if (V && !p.vis) {
        try {
          const el = p.kind === 'heal' ? 'nature' : p.el || 'sparkle', col = p.kind === 'enemy' ? '#8fc7ff' : p.kind === 'heal' ? '#9fe3c8' : p.kind === 'reflect' ? '#e6e8ff' : SCHOOLS[el]?.col || '#fff6c8';
          const cols = [col, p.kind === 'enemy' ? '#5f7fd0' : '#fffaf0'];
          p.vis = V.follow(() => (p.done ? null : p), cols, { school: p.kind === 'enemy' ? 'dream' : el, power: p.kind === 'big' ? 1.5 : p.kind === 'enemy' ? 0.6 : 0.85 });
        } catch { p.vis = 1; }
      }
      p.t += dt;
      if (p.kind === 'strike') {
        // follows its target until just before it lands, so the warning ring stays honest
        if (p.f && !p.f.dead && p.t < p.delay - 0.2) { p.x = p.f.x; p.y = p.f.y; }
        const go = p.vis && p.vis !== 1 ? p.fired || p.t > p.delay + 1.5 : p.t >= p.delay;
        if (!go) continue;
        p.done = true;
        try { AF?.impact(A, { x: p.x, y: p.y, z: 0.05 }, p.big ? 1 : 0.8); } catch { /* decoration */ }
        let any = false;
        for (const f of B.foes) if (!f.dead && dist(f.x, f.y, p.x, p.y) < p.aoe + f.r * 0.5) { this.damage(f, p.dmg * (f === p.f ? 1 : 0.7), p.el, p.w, { crit: p.crit, big: p.big }); any = true; }
        if (!any) this.float(p.x, p.y, 0.05, 'missed!', '#e6eeff', '·', 0.8);
        if (p.big) { this.shake(1); if (!this.reduced) B.hitStop = Math.max(B.hitStop, 0.07); }
        continue;
      }
      if (p.kind === 'sweep') {
        // rolls along the ground in a straight line, splashing every Gloomling it passes once
        const st = p.spd * dt; p.x += p.ux * st; p.y += p.uy * st; p.went += st;
        for (const f of B.foes) if (!f.dead && !p.hitSet.has(f) && dist(f.x, f.y, p.x, p.y) < p.path + f.r * 0.5) {
          p.hitSet.add(f); this.damage(f, p.dmg * (p.hitSet.size === 1 ? 1 : 0.8), p.el, p.w, { crit: p.crit, big: p.big });
          try { AF?.impact(A, { x: f.x, y: f.y, z: f.r }, 0.55); } catch { /* decoration */ }
        }
        if (p.went >= p.range || p.t > 4) p.done = true;
        continue;
      }
      let tx, ty, tz;
      if (p.kind === 'heal') { if (!p.to || p.to.ko && false) { p.done = true; continue; } tx = p.to.c.x; ty = p.to.c.y; tz = p.to.c.headHeight * 0.6; }
      else if (p.kind === 'enemy' || p.kind === 'reflect') { const o = p.kind === 'enemy' ? p.to : null; if (p.kind === 'enemy') { if (!o || o.ko) { p.done = true; continue; } tx = o.c.x; ty = o.c.y; tz = o.c.headHeight * 0.5; } else { if (!p.f || p.f.dead) { p.done = true; continue; } tx = p.f.x; ty = p.f.y; tz = p.f.r; } }
      else { if (!p.f || p.f.dead) { const L = B.foes.filter((f) => !f.dead); p.f = L.sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0]; if (!p.f) { p.done = true; continue; } } tx = p.f.x; ty = p.f.y; tz = p.f.r * 1.2 + (p.f.def.fly ? 0.05 : 0); }
      let dx = tx - p.x, dy = ty - p.y, dz = tz - p.z; const d = Math.hypot(dx, dy, dz) || 1;
      const s = Math.min(p.spd * dt, d);
      p.x += (dx / d) * s + (p.wob ? Math.sin(p.t * 14) * 0.004 : 0); p.y += (dy / d) * s; p.z += (dz / d) * s + Math.sin(p.t * 6) * 0.002;
      if (p.t > 4) { p.done = true; continue; }
      // a mirror sends Gloomling shots right back
      if (p.kind === 'enemy') { const mr = mirrors.find((m) => dist(m.x, m.y, p.x, p.y) < 0.06); if (mr) { p.kind = 'reflect'; p.spd = 0.8; g.audio.sfx('chime'); g.particles.burst('sparkle', p.x, p.y, p.z, 5, { color: '#e6e8ff' }); continue; } }
      if (d > 0.025) continue;
      p.done = true;
      if (A && AF && p.vis && p.vis !== 1) { try { AF.impact(A, { x: p.x, y: p.y, z: p.z }, p.kind === 'big' ? 1 : 0.7); } catch { /* decoration */ } }
      else if (V && p.vis && p.vis !== 1 && p.kind !== 'heal') { try { const el = p.el || 'sparkle'; V.impact({ x: p.x, y: p.y, z: p.z }, [p.kind === 'enemy' ? '#8fc7ff' : SCHOOLS[el]?.col || '#fff6c8', '#fffaf0'], p.kind === 'big' ? 0.9 : 0.45, p.kind === 'enemy' ? 'dream' : el); } catch { /* decoration only */ } }
      if (p.kind === 'heal') { try { AF?.heal(p.to.c); } catch { /* decoration */ } }
      if (p.kind === 'heal') { const o = p.to; const hv = Math.round(28 * (g.growth?.heal(p.w) ?? 1)); if (o.ko) this.revive(o, p.w.c); else o.hp = Math.min(o.max, o.hp + hv); o.bubbleT = 0; o.rootT = 0; g.particles.burst('heart', o.c.x, o.c.y, o.c.headHeight, 4, { color: '#9fe3c8' }); this.float(o.c.x, o.c.y, o.c.headHeight + 0.03, '+' + hv, '#9fe3c8', '●'); g.audio.sfx('heart'); continue; }
      if (p.kind === 'enemy') { this.hurt(p.to, p.dmg, p.f); g.particles.burst('ripple', p.x, p.y, 0.01, 1, { color: '#a9d8ff' }); continue; }
      if (p.kind === 'reflect') { this.damage(p.f, 14, p.f.el === 'nature' ? 'sparkle' : weakTo(p.f.el), null, {}); continue; }
      if (p.kind === 'big') { if (!A) g.particles.burst('star', p.x, p.y, p.z, 12, { color: SCHOOLS[p.el].col, speed: 0.4 }); this.shake(1); if (!this.reduced) B.hitStop = Math.max(B.hitStop, 0.07); for (const f of B.foes) if (!f.dead && dist(f.x, f.y, p.x, p.y) < p.aoe) this.damage(f, p.dmg * (f === p.f ? 1 : 0.7), p.el, p.w, { big: true }); continue; }
      const hitF = p.f;
      this.damage(hitF, p.dmg, p.el, p.w, { crit: p.crit });
      // a wind slice can whisk on into the next Gloomling
      if (p.pierce > 0) { const nx = B.foes.filter((x) => !x.dead && x !== hitF && dist(x.x, x.y, p.x, p.y) < 0.35).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0]; if (nx) { p.pierce--; p.f = nx; p.dmg *= 0.7; p.done = false; } }
    }
    B.proj = B.proj.filter((p) => !p.done);
  }
  damage(f, dmg, el, w, o = {}) {
    const g = this.g, B = this.B;
    if (!f || f.dead) return;
    if (f.ghost) { this.float(f.x, f.y, f.r * 2.5, 'whoosh', '#f4ecff', '◐'); return; }
    if (f.def.beh === 'reflect' && !o.trap && chance(0.22)) { g.audio.sfx('boing', { pitch: 1.3 }); this.float(f.x, f.y, f.r * 2.5, 'boing!', '#ffb3c7', '▲'); return; }
    let m = mult(el, f.el);
    if (f.resist && f.resist === el) m *= 0.5;
    const stag = f.stagger > 0 ? 2 : 1;
    // two different friends, two different elements, close together: combo!
    let combo = false;
    if (w && f.hitBy && f.hitBy.w !== w && f.hitBy.el !== el && this.t - f.hitBy.t < 0.9) { combo = true; m *= 1.5; }
    const total = Math.max(1, Math.round(dmg * m * stag));
    f.hp -= total; f.hitT = 0.12;
    if (w) f.hitBy = { w, el, t: this.t };
    B.combo++; B.comboT = 2.2; B.bestCombo = Math.max(B.bestCombo, B.combo);
    B.meter = Math.min(100, B.meter + (m > 1.2 ? 2.2 : 1.3));
    const E = SCHOOLS[el] || SCHOOLS.sparkle;
    this.float(f.x, f.y, f.r * 2.6 + (f.def.fly ? 0.05 : 0), String(total) + (m > 1.2 ? '!' : m < 0.9 ? '…' : ''), E.col, E.shape, m > 1.2 || o.crit || combo ? 1.35 : 1);
    g.particles.burst(m > 1.2 ? 'star' : 'sparkle', f.x, f.y, f.r * 1.6, m > 1.2 ? 6 : 3, { color: E.col, speed: 0.25 });
    if (combo) { this.float(f.x, f.y, f.r * 3.6, 'combo!', '#fff6c8', '✦', 1.2); g.audio.sfx('sparkle'); if (chance(0.3)) this.say(w.c, 'battle_combo', { otherCharacter: f.hitBy?.w?.c?.name || '' }, 'joy'); }
    if ((m > 1.2 || combo) && !this.reduced) B.hitStop = Math.max(B.hitStop, 0.05);
    // learning what works
    if (w) {
      const tr = (w.tries[f.def.id] ||= { n: 0 });
      if (m > 1.2) { if (this.learn(w.c, f)) { this.say(w.c, 'battle_learn', { itemName: f.def.name, spellName: E.name.toLowerCase() }, 'surprised'); for (const o2 of B.ws.values()) if (o2 !== w && !o2.ko && chance(0.6)) this.learn(o2.c, f); } }
      else if (m < 0.9) { tr.n++; if (tr.n === 2 && chance(0.6)) this.say(w.c, 'battle_resisted', { itemName: f.def.name }, 'thinking'); }
      w.hits++;
    }
    // mimic mugs copy the spell that hit them
    if (f.def.beh === 'mimic') { f.resist = el; }
    // puddles split
    if (f.def.beh === 'split' && !f.small && !f.split && f.hp < f.max * 0.5 && f.hp > 0 && !f.def.mini) {
      f.split = true;
      for (let i = 0; i < 2; i++) { const s = this.spawnFoe('puddle'); if (s) { s.small = true; s.hp = s.max = Math.round(f.max * 0.22); s.x = f.x + rand(-0.04, 0.04); s.y = f.y + rand(-0.04, 0.04); s.spawnK = 0.6; } }
      g.audio.sfx('pop', { pitch: 1.5 });
    }
    if (f.def.mini && f.def.beh === 'split' && chance(0.25) && B.foes.length < 20) { const s = this.spawnFoe('puddle'); if (s) { s.small = true; s.hp = s.max = 12; s.x = f.x; s.y = f.y; } }
    if (f.def.boss || f.def.mini) g.audio.sfx('tap', { pitch: 0.7 });
    if (f.hp <= 0) this.defeat(f, w);
  }
  defeat(f, w, how = '') {
    const g = this.g, B = this.B;
    if (f.dead) return;
    f.dead = true;
    B.poofs++; this.d.poofs++;
    if (w) w.poofs++;
    B.meter = Math.min(100, B.meter + (f.def.boss ? 20 : f.def.mini ? 10 : 3));
    const big = f.def.boss || f.def.mini;
    // confetti, sparkles, and star shards
    g.particles.burst('confetti', f.x, f.y, f.r * 1.5, big ? 60 : 14);
    g.particles.burst('sparkle', f.x, f.y, f.r * 1.5, big ? 20 : 6, { color: f.def.col });
    g.audio.sfx(big ? 'hatch' : 'poof', { pitch: rand(0.9, 1.2) });
    let lucky = 0; try { lucky = g.growth?.onPoof(f, w) || 0; } catch (e) { console.warn('growth', e); }
    const n = lucky + Math.round((f.def.boss ? 22 : f.def.mini ? 10 : f.small ? 0.5 : f.def.id === 'gnat' ? 0.4 : 1.3) * B.diff.shards * (chance(0.5) ? 1 : 0.7));
    if (n > 0) { B.shards += n; if (g.market?.drop) g.market.drop(f.x, f.y, f.r * 2, n, { boss: !!f.def.boss }); else g.shards?.add(n, 'battle', { x: f.x, y: f.y, z: f.r * 2 }); }
    if (big) {
      if (!this.reduced) { B.hitStop = 0.45; this.shake(3); }
      if (f.def.boss) { this.d.bosses[f.def.id] = (this.d.bosses[f.def.id] || 0) + 1; B.bossDown = true; }
      if (B.trial?.boss === f.def.id) B.bossDown = true;
      const c = this.someone(); if (c) g.after(0.8, () => this.say(c, 'battle_boss_down', { itemName: f.def.name }, 'joy'));
      for (const o of B.foes) if (!o.dead && (f.def.boss || chance(0.5)) && o !== f && dist(o.x, o.y, f.x, f.y) < 0.25 && !o.def.boss) o.frozen = 1.5;
    }
    // give back whatever it pinched
    if (f.carryItem) { const it = f.carryItem; f.carryItem = null; it.held = false; it.z = f.r * 2; it.bump(rand(-0.2, 0.2), rand(-0.2, 0.2), 0.6); }
    if (f.hat) { const c = f.hat; f.hat = null; g.particles.burst('heart', c.x, c.y, c.headHeight, 3); if (chance(0.6)) this.say(c, 'battle_hat_back', {}, 'joy'); }
    if (f.carry?.treasure && B.treasure) { B.treasure.state = 'back'; this.toast(`${B.treasure.icon} Got it back!`, '🎉'); g.particles.burst('star', f.x, f.y, 0.1, 10, { color: '#ffe39b' }); }
    if (w && chance(0.2) && !big) this.say(w.c, 'battle_poof', { itemName: f.def.name }, 'joy');
    B.tele = B.tele.filter((t) => t.owner !== f);
    if (B.focus === f) B.focus = null;
    // pop away
    const m = f.mesh, t0 = g.time;
    const go = () => { const k = (g.time - t0) / 0.25; if (k >= 1 || !m.parent) { g.renderer.scene.remove(m); f.gone = true; return; } m.scale.multiplyScalar(k < 0.4 ? 1.08 : 0.8); requestAnimationFrame(go); };
    go();
    if (f.def.beh === 'split' && !f.small && !f.split && !big) { for (let i = 0; i < 2; i++) { const s = this.spawnFoe('puddle'); if (s) { s.small = true; s.hp = s.max = 8; s.x = f.x + rand(-0.04, 0.04); s.y = f.y + rand(-0.04, 0.04); s.spawnK = 0.6; } } }
    this.renderHud();
  }
  removeFoe(f, gentle) {
    const g = this.g;
    if (f.carryItem) { f.carryItem.held = false; f.carryItem = null; }
    if (gentle) g.particles.burst('sparkle', f.x, f.y, f.r, 5, { color: '#c9b0f0' });
    g.renderer.scene.remove(f.mesh); f.dead = true; f.gone = true;
  }
  returnStolen() {
    // nothing is ever lost: any item still held by a Gloomling drops back near the middle
    for (const it of this.g.items?.live?.() || []) if (it.held && this.g.items.drag?.it !== it && !it.carriedBy) { it.held = false; it.x = rand(-0.2, 0.2); it.y = rand(0, 0.3); it.z = 0.3; }
  }
  updateZones(dt) {
    const g = this.g, B = this.B;
    for (const z of B.zones) {
      z.t += dt;
      if (z.kind === 'ring') { z.r = z.max * (z.t / z.life); for (const w of B.ws.values()) { if (w.ko || z.hit.has(w)) continue; const d = dist(w.c.x, w.c.y, z.x, z.y); if (Math.abs(d - z.r) < 0.025) { z.hit.add(w); if ((w.c.z || 0) > 0.02) { this.float(w.c.x, w.c.y, w.c.headHeight + 0.03, 'hop!', '#9fe3c8', '●'); continue; } this.hurt(w, z.dmg, z.owner); } } }
    }
    B.zones = B.zones.filter((z) => z.t < z.life);
    for (const t of B.tele) t.t += dt;
    B.tele = B.tele.filter((t) => t.t < t.dur + 0.2);
    for (const tr of B.traps) tr.t += dt;
    B.traps = B.traps.filter((tr) => !tr.done && tr.t < tr.life);
    for (const tu of B.turrets) {
      tu.t += dt; tu.cd -= dt;
      if (tu.cd <= 0) {
        const f = B.foes.filter((o) => !o.dead && !o.ghost && dist(o.x, o.y, tu.x, tu.y) < 0.4).sort((a, b) => dist(a.x, a.y, tu.x, tu.y) - dist(b.x, b.y, tu.x, tu.y))[0];
        if (f) { tu.cd = 1.1; tu.el = this.knows(tu.owner.c, f.def.id) ? weakTo(f.el) : tu.el; B.proj.push({ kind: 'bolt', w: tu.owner, f, el: tu.el, x: tu.x, y: tu.y, z: 0.05, spd: 1.1, dmg: 6, t: 0 }); g.audio.sfx('tap', { pitch: 1.6 }); }
        else tu.cd = 0.4;
      }
    }
    B.turrets = B.turrets.filter((tu) => tu.t < tu.life);
  }
  shake(k) { if (!this.reduced) this.g.renderer.shake = Math.max(this.g.renderer.shake || 0, k); }
  float(x, y, z, text, col, shape, size = 1) { this.B.floats.push({ x, y, z, text, col, shape, size, t: 0, dx: rand(-0.01, 0.01) }); if (this.B.floats.length > 40) this.B.floats.shift(); }
  say(c, pool, extra = {}, emotion) {
    if (!c) return;
    try {
      const r = lineFor(c, pool, { ...this.g.chat.env(c), noExtras: true, ...extra });
      if (!r?.text) return;
      // one bubble at a time in a battle, so they never cover the Gloomlings (everything still goes in the chat log)
      if (!this.B || this.t - (this.bubbleT || -9) > 2.2 || /boss|win|sleepy_end|ko$/.test(pool)) { this.bubbleT = this.t; this.g.speech.say(c, r.text, emotion || r.emotion || 'happy', { hold: 1.4 }); }
      this.g.chat.pushLog?.(c.name, r.text);
    } catch (e) { console.warn(e); }
  }

  // ================================================================= drawing (2D overlay)
  ring(ctx, x, y, r, z = 0.004) {
    const R = this.g.renderer; ctx.beginPath();
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU, p = R.project(x + Math.cos(a) * r, y + Math.sin(a) * r, z); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.closePath();
  }
  draw(ctx) {
    const B = this.B, R = this.g.renderer, t = this.t;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // frost patches and traps on the ground
    for (const z of B.zones) {
      if (z.kind === 'frost') { const k = clamp(Math.min(z.t / 0.4, (z.life - z.t) / 1)); this.ring(ctx, z.x, z.y, z.r); ctx.fillStyle = `rgba(207,233,255,${0.45 * k})`; ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (z.kind === 'ring') { this.ring(ctx, z.x, z.y, Math.max(0.01, z.r)); ctx.strokeStyle = 'rgba(201,176,240,0.9)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    for (const tr of B.traps) { this.ring(ctx, tr.x, tr.y, tr.r * (0.9 + Math.sin(t * 5) * 0.08)); ctx.strokeStyle = SCHOOLS[tr.el].col; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]); const p = R.project(tr.x, tr.y, 0.01); ctx.fillStyle = SCHOOLS[tr.el].col; ctx.font = `700 ${Math.max(12, p.s * 0.05)}px system-ui`; ctx.fillText(SCHOOLS[tr.el].shape, p.x, p.y); }
    for (const tu of B.turrets) { const p = R.project(tu.x, tu.y, 0.03); ctx.font = `${Math.max(16, p.s * 0.07)}px system-ui`; ctx.fillText('⚙️', p.x, p.y + Math.sin(t * 6) * 2); }
    // telegraphs: always shown clearly, so nothing is ever a surprise
    for (const tl of B.tele) {
      const k = clamp(tl.t / tl.dur), pulse = 0.55 + Math.sin(t * 16) * 0.2;
      if (tl.kind === 'circle' || tl.kind === 'wave') {
        this.ring(ctx, tl.x, tl.y, tl.r); ctx.fillStyle = `rgba(255,154,168,${0.18 + 0.2 * k})`; ctx.fill(); ctx.strokeStyle = `rgba(255,227,155,${pulse})`; ctx.lineWidth = 2.5; ctx.stroke();
        this.ring(ctx, tl.x, tl.y, tl.r * k); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      } else if (tl.kind === 'line') {
        const ax = tl.x, ay = tl.y, bx = tl.x + tl.dx * tl.len, by = tl.y + tl.dy * tl.len, nx = -tl.dy * tl.w, ny = tl.dx * tl.w;
        const pts = [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]].map(([x, y]) => R.project(x, y, 0.004));
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
        ctx.fillStyle = `rgba(255,154,168,${0.18 + 0.22 * k})`; ctx.fill(); ctx.strokeStyle = `rgba(255,227,155,${pulse})`; ctx.lineWidth = 2.5; ctx.stroke();
        const tip = R.project(bx, by, 0.01); ctx.fillStyle = '#ffe39b'; ctx.font = '700 20px system-ui'; ctx.fillText('➤', tip.x, tip.y);
      }
    }
    // the flower you're protecting
    if (B.flower) { const p = R.project(B.flower.x, B.flower.y, 0.03), sz = Math.max(26, p.s * 0.1); ctx.font = `${sz}px system-ui`; ctx.globalAlpha = 0.5 + 0.5 * (B.flower.hp / B.flower.max); ctx.fillText(B.flower.hp > 40 ? '🌸' : '🥀', p.x, p.y - sz * 0.3 + Math.sin(t * 2) * 2); ctx.globalAlpha = 1; this.bar(ctx, p.x, p.y + sz * 0.3, 40, B.flower.hp / B.flower.max, '#9fe3c8'); }
    // Gloomlings: health, element badge, focus, wind-ups, things they carry
    for (const f of B.foes) {
      if (f.dead || f.spawnK < 1) continue;
      const top = R.project(f.x, f.y, f.z + f.r * (f.small ? 1.7 : 2.8) + (f.def.fly ? 0.06 : 0));
      const big = f.def.boss || f.def.mini;
      if (f.hp < f.max || big) this.bar(ctx, top.x, top.y - 8, big ? 70 : 30, f.hp / f.max, f.stagger > 0 ? '#ffe39b' : '#ff9aa8');
      const E = SCHOOLS[f.resist || f.el];
      ctx.font = `700 ${big ? 15 : 12}px system-ui`; ctx.fillStyle = E.col; ctx.strokeStyle = '#2b1d33'; ctx.lineWidth = 3;
      const bx = top.x - (big ? 44 : 24); ctx.strokeText(E.shape, bx, top.y - 8); ctx.fillText(E.shape, bx, top.y - 8);
      if (big) { ctx.font = '700 12px Fredoka, Nunito, system-ui'; ctx.fillStyle = '#fff1dc'; ctx.strokeText(f.def.name, top.x, top.y - 22); ctx.fillText(f.def.name, top.x, top.y - 22); }
      if (f.stagger > 0) { for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.font = '14px system-ui'; ctx.fillText('💫', top.x + Math.cos(a) * 18, top.y - 4 + Math.sin(a) * 5); } }
      if (f.carryItem || f.carry?.treasure) { ctx.font = '16px system-ui'; ctx.fillText(f.carry?.treasure ? B.treasure.icon : f.carryItem.emoji || '🎁', top.x + 14, top.y + 4); }
      if (f.hat) { ctx.font = '16px system-ui'; ctx.fillText('🎩', top.x, top.y + 2); }
      if (f.frozen > 0 || B.freezeT > 0) { ctx.font = '13px system-ui'; ctx.fillText('❄️', top.x + 14, top.y - 8); }
      if (B.focus === f || B.call === f) {
        const g0 = R.project(f.x, f.y, 0.004), rr = Math.max(14, f.r * g0.s * 1.6);
        ctx.strokeStyle = B.focus === f ? '#ffe39b' : 'rgba(255,241,220,0.6)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 20;
        ctx.beginPath(); ctx.ellipse(g0.x, g0.y, rr, rr * 0.45, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        if (B.focus === f) { ctx.font = '16px system-ui'; ctx.fillText('⭐', top.x, top.y - (big ? 36 : 22)); }
      }
    }
    // spells in flight
    for (const p of B.proj) {
      if (p.vis && p.vis !== 1) continue;
      const q = R.project(p.x, p.y, p.z), col = p.kind === 'heal' ? '#9fe3c8' : p.kind === 'enemy' ? '#8fc7ff' : p.kind === 'reflect' ? '#e6e8ff' : SCHOOLS[p.el]?.col || '#fff6c8';
      const r = p.kind === 'big' ? 10 : p.kind === 'enemy' ? 4.5 : 6;
      const gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2.4); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.4, 0, TAU); ctx.fill();
      if (p.kind === 'bolt' || p.kind === 'big') { ctx.fillStyle = '#2b1d33'; ctx.font = `700 ${r * 1.4}px system-ui`; ctx.fillText(SCHOOLS[p.el].shape, q.x, q.y + 0.5); }
    }
    // witches: shields, bubbles, roots, dizzy stars, muddles
    for (const w of B.ws.values()) {
      const c = w.c, h = R.project(c.x, c.y, c.headHeight + 0.015), base = R.project(c.x, c.y, 0.01), s = base.s;
      if (w.shield > 0 && !(w.dome && !w.dome.done && w.dome.dome)) { ctx.strokeStyle = `rgba(169,216,255,${0.6 + Math.sin(t * 8) * 0.2})`; ctx.fillStyle = 'rgba(169,216,255,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(base.x, (base.y + h.y) / 2, Math.max(18, s * 0.1), 0, TAU); ctx.fill(); ctx.stroke(); }
      if (w.bubbleT > 0) { ctx.strokeStyle = 'rgba(159,227,224,0.9)'; ctx.fillStyle = 'rgba(159,227,224,0.2)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(base.x, (base.y + h.y) / 2, Math.max(20, s * 0.11), 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '700 11px Fredoka, system-ui'; ctx.fillText('tap!', base.x, h.y - 12); }
      if (w.rootT > 0) { ctx.font = '15px system-ui'; ctx.fillText('🌿', base.x - 9, base.y); ctx.fillText('🌿', base.x + 9, base.y); }
      if (w.muddleT > 0) { ctx.font = '13px system-ui'; ctx.fillText('❓', h.x + 12, h.y - 4); }
      if (w.ko) {
        for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; ctx.font = '14px system-ui'; ctx.fillText('⭐', base.x + Math.cos(a) * 16, base.y - 18 + Math.sin(a) * 5); }
        ctx.fillStyle = '#fff1dc'; ctx.font = '700 11px Fredoka, system-ui'; ctx.strokeStyle = '#2b1d33'; ctx.lineWidth = 3; ctx.strokeText('tap to wake', base.x, base.y + 12); ctx.fillText('tap to wake', base.x, base.y + 12);
      } else if (w.hp < w.max) this.bar(ctx, base.x, base.y + 10, 28, w.hp / w.max, '#9fe3c8');
      if (w.reviving && w.revT > 0) { const k = w.reviving.c, p = R.project(k.c?.x ?? k.x, k.c?.y ?? k.y, 0.01); this.bar(ctx, p.x, p.y - 24, 30, clamp(w.revT / (w.role === 'support' ? 1.6 : 2.6)), '#ffe39b'); }
    }
    // floating numbers, each inside its element's shape (colour-blind friendly)
    for (const fl of B.floats) {
      const k = fl.t / 1.1, p = R.project(fl.x + fl.dx * fl.t, fl.y, fl.z + fl.t * 0.06);
      ctx.globalAlpha = 1 - k * k; const sz = 13 * fl.size * (1 + (k < 0.15 ? (0.15 - k) * 3 : 0));
      ctx.font = `700 ${sz * 1.5}px system-ui`; ctx.fillStyle = fl.col; ctx.strokeStyle = '#2b1d33'; ctx.lineWidth = 3;
      ctx.strokeText(fl.shape, p.x - sz * 1.3, p.y); ctx.fillText(fl.shape, p.x - sz * 1.3, p.y);
      ctx.font = `700 ${sz}px Fredoka, Nunito, system-ui`; ctx.fillStyle = '#fff6ea';
      ctx.strokeText(fl.text, p.x + 2, p.y); ctx.fillText(fl.text, p.x + 2, p.y);
    }
    ctx.globalAlpha = 1;
    // combo counter
    if (B.combo >= 4) {
      const x = R.w / 2, y = Math.max(R.h * 0.3, 205), pop = 1 + clamp(B.comboT - 1.9) * 0.6;
      ctx.font = `700 ${Math.round(24 * pop)}px Fredoka, Nunito, system-ui`; ctx.lineWidth = 5; ctx.strokeStyle = '#2b1d33'; ctx.fillStyle = B.combo >= 20 ? '#ffe39b' : '#fff1dc';
      const s = `${B.combo} combo!`; ctx.strokeText(s, x, y); ctx.fillText(s, x, y);
    }
    if (B.glowT > 0) { ctx.fillStyle = `rgba(255,227,155,${0.06 + Math.sin(t * 10) * 0.03})`; ctx.fillRect(0, 0, R.w, R.h); }
    if (B.phase === 'intro') { ctx.font = '700 28px Fredoka, Nunito, system-ui'; ctx.lineWidth = 6; ctx.strokeStyle = '#2b1d33'; ctx.fillStyle = '#fff1dc'; const s = B.trial ? B.trial.name : 'The portal is opening…'; ctx.strokeText(s, R.w / 2, R.h * 0.32); ctx.fillText(s, R.w / 2, R.h * 0.32); }
    ctx.restore();
  }
  bar(ctx, x, y, w, k, col) {
    ctx.fillStyle = 'rgba(43,29,51,0.75)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 1.5, y - 3.5, w + 3, 7, 3.5); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 2, Math.max(0, w * clamp(k)), 4, 2); ctx.fill();
  }
}

function fmtWait(ms) { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`; }
