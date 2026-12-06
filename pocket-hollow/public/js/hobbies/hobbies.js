// Pocket Hollow — World phase W2: objects that create behaviour, and the hobbies they grow.
// New things for the Shop (🎨 Hobbies tab), placed like any decor (indoors, in the garden, or on the hollow):
//  🎨 easel — friends paint procedural pictures (wobbly at first, lovely after practice); hang them on cottage walls
//  🪁 kite post — a friend flies the kite, but only when there's wind (leafy / petal weather or a breezy day)
//  📓 journal desk, ⌨️ typewriter — tiny poems and stories, kept in the Writings book and mentioned in the Diary
//  🧵 sewing table — a friend sews an accessory for another friend (unlocks it in 🎨 Style and puts it on her)
//  🥧 baking oven — real recipes with a timer; burnt, perfect or "creative" depending on the baker
//  🎻 music corner (and the piano) — practice over days; once two friends are good, they give you a concert
//  🧺 pet bed, 🐦 bird feeder — a critter moves in for good (a resident with a name)
//  🔮 snow globe, 🎶 music box, 🫧 lava lamp — things to gaze at when there's nothing else to do
// Each friend picks two favourite hobbies from her personality; hobby levels (0–10) grow with practice.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline } from '../render.js';
import { walkRegion } from '../world.js';
import { DECOR, DECOR_BUILDERS, HOME } from '../home.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { resolveItem } from '../catalogue.js';
import { ACCESSORIES } from '../character-art.js';
import { rand, pick, chance, TAU, clamp, mulberry32, hashStr } from '../util.js';
import { todBucket } from '../living.js';

export const HOBBIES = {
  paint: { icon: '🎨', name: 'painting' }, bake: { icon: '🥧', name: 'baking' }, music: { icon: '🎻', name: 'music' }, write: { icon: '📓', name: 'writing' },
  sew: { icon: '🧵', name: 'sewing' }, kite: { icon: '🪁', name: 'kite flying' }, garden: { icon: '🌱', name: 'gardening' }, stars: { icon: '🔭', name: 'stargazing' },
};
const OBJ_HOBBY = { easel: 'paint', kitepost: 'kite', journal: 'write', typewriter: 'write', desk: 'write', sewing: 'sew', oven: 'bake', musiccorner: 'music', piano: 'music', telescope: 'stars', plot: 'garden' };
const GAZE = new Set(['snowglobe', 'musicbox', 'lavalamp']);
const HOMES = { petbed: ['bunny', 'hedgehog', 'fox kit', 'kitten'], birdfeeder: ['robin', 'bluebird', 'sleepy owl', 'finch'] };
const RES_NAMES = ['Pip', 'Bramble', 'Clover', 'Nib', 'Sprout', 'Biscuit', 'Moss', 'Tumble', 'Fennel', 'Dot', 'Puddle', 'Wren', 'Juniper', 'Toffee', 'Button', 'Hazel'];

// ---------- the new shop things ----------
const NEW = [
  { id: 'easel', name: 'Easel and paints', icon: '🎨', cost: 18, where: 'both', r: 0.05, hobby: true, desc: 'Friends paint pictures you can hang on the cottage walls.' },
  { id: 'kitepost', name: 'Kite post', icon: '🪁', cost: 10, where: 'out', r: 0.03, hobby: true, desc: 'A kite on a peg. It flies only when the wind is up.' },
  { id: 'journal', name: 'Journal desk', icon: '📓', cost: 12, where: 'in', r: 0.06, hobby: true, wall: true, desc: 'For tiny poems and stories.' },
  { id: 'typewriter', name: 'Typewriter', icon: '⌨️', cost: 20, where: 'both', r: 0.045, hobby: true, desc: 'Clackety stories, straight into the Writings book.' },
  { id: 'sewing', name: 'Sewing table', icon: '🧵', cost: 22, where: 'in', r: 0.06, hobby: true, desc: 'Friends sew accessories for each other.' },
  { id: 'oven', name: 'Baking oven', icon: '🥧', cost: 26, where: 'in', r: 0.065, hobby: true, wall: true, desc: 'Real recipes with a timer. Burnt, perfect or "creative".' },
  { id: 'musiccorner', name: 'Music corner', icon: '🎻', cost: 28, where: 'both', r: 0.07, hobby: true, desc: 'A drum, a lute and a xylophone. Practice makes concerts.' },
  { id: 'petbed', name: 'Pet bed', icon: '🧺', cost: 10, where: 'both', r: 0.045, hobby: true, desc: 'A cozy basket. Someone small might move in.' },
  { id: 'birdfeeder', name: 'Bird feeder', icon: '🐦', cost: 12, where: 'out', r: 0.035, hobby: true, desc: 'Seeds and a perch. A bird (or an owl) may stay for good.' },
  { id: 'musicbox', name: 'Music box', icon: '🎶', cost: 14, where: 'in', r: 0.035, hobby: true, desc: 'Plays a tinkly tune. Lovely to stare at.' },
  { id: 'lavalamp', name: 'Lava lamp', icon: '🫧', cost: 12, where: 'in', r: 0.03, hobby: true, desc: 'Slow blobs, rising and falling. Very hypnotic.' },
  { id: 'painting', name: 'A painting', icon: '🖼️', cost: 0, where: 'in', r: 0.05, wall: true, hidden: true, desc: 'Painted by a friend.' },
];
for (const d of NEW) if (!DECOR.some((x) => x.id === d.id)) DECOR.push(d);
for (const id of ['snowglobe']) { const d = DECOR.find((x) => x.id === id); if (d) d.gaze = true; }

// ---------- procedural art ----------
const PALS = [['#ffb3c7', '#ffe39b', '#9fe3c8', '#c9b0f0', '#fff1dc'], ['#7fc3d8', '#b8e0f0', '#fff6ea', '#9fe3c8', '#3b4a7a'], ['#ffc3a0', '#ff9f8f', '#ffe39b', '#8fc9a4', '#5b4580'], ['#2b1d40', '#5b4580', '#c9b0f0', '#ffe39b', '#fff6c8'], ['#8fc9a4', '#d7f0a8', '#fff1dc', '#ffb3c7', '#6aa08e']];
const ART_STYLES = ['hills', 'flowers', 'night', 'friend', 'swirls', 'sea', 'mushrooms'];
const T_A = ['Sleepy', 'Quiet', 'Golden', 'Little', 'Windy', 'Soft', 'Dreaming', 'Lonely', 'Happy', 'Pink', 'Rainy', 'Bright', 'Wobbly', 'Secret'];
const T_B = { hills: ['Hills', 'Meadow', 'Morning'], flowers: ['Flowers', 'Garden', 'Bouquet'], night: ['Night', 'Moon', 'Stars'], friend: ['Friend', 'Portrait', 'Self-portrait'], swirls: ['Feelings', 'Thoughts', 'Tea Dream'], sea: ['Sea', 'Pond', 'Waves'], mushrooms: ['Grove', 'Mushrooms', 'Toadstools'] };
export function paintCanvas(p, w = 160, h = 120) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const rng = mulberry32(hashStr(String(p.seed))), q = clamp(p.q ?? 0.5), wob = (1 - q) * 9;
  const pal = q > 0.35 ? PALS[Math.floor(rng() * PALS.length)] : PALS.flat().sort(() => rng() - 0.5).slice(0, 5);
  const W2 = (v) => v + (rng() - 0.5) * wob;
  const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, p.style === 'night' ? '#2b1d40' : pal[1]); sky.addColorStop(1, p.style === 'night' ? '#5b4580' : pal[4]);
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU, rr = r * (1 + (rng() - 0.5) * (0.15 + wob * 0.04)); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
  const s = p.style;
  if (s === 'night') { for (let i = 0; i < 30; i++) { x.fillStyle = '#fff6c8'; x.fillRect(rng() * w, rng() * h * 0.7, 1.5 + q, 1.5 + q); } blob(w * 0.75, h * 0.25, 12 + q * 4, '#fff6c8'); }
  if (s === 'hills' || s === 'night' || s === 'mushrooms' || s === 'flowers') for (let k = 0; k < 3; k++) { x.fillStyle = pal[(k + 2) % 5]; x.beginPath(); x.moveTo(0, h); const base = h * (0.55 + k * 0.13); for (let i = 0; i <= 10; i++) x.lineTo((i / 10) * w, W2(base - Math.sin(i * 0.7 + k * 2 + rng()) * 10)); x.lineTo(w, h); x.fill(); }
  if (s === 'sea') { for (let k = 0; k < 5; k++) { x.strokeStyle = pal[k % 5]; x.lineWidth = 3 + q * 2; x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo((i / 20) * w, W2(h * (0.5 + k * 0.1) + Math.sin(i * 0.9 + k) * 4)); x.stroke(); } blob(w * 0.3, h * 0.25, 10, pal[2]); }
  if (s === 'flowers') for (let i = 0; i < 5 + q * 6; i++) { const fx = rng() * w, fy = h * (0.6 + rng() * 0.3); x.strokeStyle = '#6aa08e'; x.lineWidth = 2; x.beginPath(); x.moveTo(fx, h); x.lineTo(W2(fx), fy); x.stroke(); for (let k = 0; k < 5; k++) blob(fx + Math.cos(k * 1.26) * 4, fy + Math.sin(k * 1.26) * 4, 3.4, pal[i % 3]); blob(fx, fy, 2.4, '#ffe39b'); }
  if (s === 'mushrooms') for (let i = 0; i < 3 + q * 3; i++) { const mx = (0.15 + rng() * 0.7) * w, my = h * (0.7 + rng() * 0.15), r = 8 + rng() * 8; x.fillStyle = '#fff1dc'; x.fillRect(mx - 2, my - r * 0.2, 4, r); x.fillStyle = pal[i % 5]; x.beginPath(); x.arc(W2(mx), my - r * 0.2, r, Math.PI, 0); x.fill(); }
  if (s === 'friend') { blob(w / 2, h * 0.62, 26, pal[0]); blob(w / 2, h * 0.4, 20, '#ffe0d0'); x.fillStyle = '#3a2547'; x.beginPath(); x.arc(W2(w / 2 - 7), W2(h * 0.4), 2.5, 0, TAU); x.arc(W2(w / 2 + 7), W2(h * 0.4), 2.5, 0, TAU); x.fill(); x.fillStyle = pal[3]; x.beginPath(); x.moveTo(w / 2 - 22, h * 0.3); x.lineTo(W2(w / 2), h * 0.02); x.lineTo(w / 2 + 22, h * 0.3); x.fill(); }
  if (s === 'swirls') for (let k = 0; k < 6; k++) { x.strokeStyle = pal[k % 5]; x.lineWidth = 3 + rng() * 4; x.beginPath(); const cx = rng() * w, cy = rng() * h; for (let i = 0; i < 40; i++) { const a = i * 0.35, r = i * 0.9; x.lineTo(W2(cx + Math.cos(a) * r), W2(cy + Math.sin(a) * r)); } x.stroke(); }
  // little signature dot in the corner + a frame
  x.fillStyle = '#3a2547'; x.font = '700 9px sans-serif'; x.fillText((p.by || '?').slice(0, 1), w - 12, h - 6);
  return c;
}
function newPainting(c, q) {
  const seed = Date.now() + c.id, rng = mulberry32(hashStr(String(seed)));
  const style = pick(ART_STYLES, rng);
  return { id: 'p' + seed.toString(36).slice(-8), by: c.name, cid: c.data.id, seed, q: +q.toFixed(2), style, title: `${pick(T_A, rng)} ${pick(T_B[style], rng)}`, day: new Date().toISOString().slice(0, 10) };
}

// ---------- tiny writing ----------
const RHYMES = [['moon', 'soon', 'tune', 'spoon', 'june'], ['light', 'night', 'bright', 'kite', 'flight'], ['tea', 'me', 'sea', 'tree', 'bee'], ['rain', 'lane', 'again', 'window pane'], ['star', 'far', 'jar', 'are'], ['home', 'roam', 'gnome', 'foam'], ['day', 'play', 'stay', 'away', 'grey'], ['hat', 'cat', 'that', 'flat']];
const P_OPEN = ['a little', 'the sleepy', 'my favourite', 'one soft', 'the shy', 'a silver', 'the warm', 'a dancing', 'the quiet', 'a tiny'];
const P_THING = ['mushroom', 'cloud', 'teacup', 'frog', 'lantern', 'cat', 'leaf', 'pebble', 'firefly', 'boot', 'bridge', 'biscuit'];
const P_VERB = ['hums a song about the', 'is waiting for the', 'dreams all night of the', 'went to look for the', 'keeps a secret from the', 'is sharing crumbs with the', 'tiptoes underneath the', 'writes a letter to the'];
const S_WHO = ['a shy little snail', 'a mushroom who wanted to fly', 'a cloud that was afraid of heights', 'a teapot with a big heart', 'a frog who collected buttons', 'a very small witch', 'a lantern that forgot how to glow', 'a moth who loved the moon'];
const S_EVENT = ['found a map drawn in jam', 'got lost on the way to a picnic', 'heard music coming from under a leaf', 'met a star that had fallen into the pond', 'tried to bake a cake for the whole forest', 'decided to visit the cloud island', 'lost one sock and went looking for it'];
const S_END = ['and everybody had tea together', 'and it turned out home had been the best place all along', 'and the moon said thank you', 'and they became best friends forever', 'and the sock was in their pocket the whole time', 'and nobody ever felt small again', 'and it rained cinnamon for a week'];
function newWriting(c, q, kind) {
  const rng = mulberry32(hashStr(String(Date.now()) + c.id));
  if (kind === 'poem') {
    const R = pick(RHYMES, rng), lines = [];
    const n = q > 0.6 ? 4 : q > 0.3 ? 3 : 2;
    for (let i = 0; i < n; i++) { const thing = pick(P_THING, rng); lines.push(`${pick(P_OPEN, rng)} ${thing} ${pick(P_VERB, rng)} ${i % 2 || q > 0.5 ? R[i % R.length] : pick(P_THING, rng)}`); }
    lines[0] = lines[0][0].toUpperCase() + lines[0].slice(1);
    return { kind, by: c.name, cid: c.data.id, title: `${pick(T_A, rng)} ${pick(['Song', 'Rhyme', 'Little Poem', 'Verse', 'Lullaby'], rng)}`, text: lines.join(' /\n'), q: +q.toFixed(2), day: new Date().toISOString().slice(0, 10) };
  }
  const who = pick(S_WHO, rng);
  const text = `Once there was ${who}. One day they ${pick(S_EVENT, rng)}${q > 0.4 ? `, and then ${pick(S_EVENT, rng)}` : ''}. In the end it all worked out, ${pick(S_END, rng)}.`;
  return { kind: 'story', by: c.name, cid: c.data.id, title: `The Tale of ${who.replace(/^a (very )?/, '').replace(/^\w/, (m) => m.toUpperCase())}`, text, q: +q.toFixed(2), day: new Date().toISOString().slice(0, 10) };
}

// ---------- baking ----------
const RECIPES = [
  { name: 'berry tart', look: 'pie' }, { name: 'cinnamon bun', look: 'bun' }, { name: 'moon cake', look: 'cake' }, { name: 'honey cookies', look: 'cookie' },
  { name: 'pumpkin pie', look: 'pie' }, { name: 'star bread', look: 'bread' }, { name: 'lemon drizzle cake', look: 'cake' }, { name: 'apple turnover', look: 'pie' },
  { name: 'mushroom pasty', look: 'pie' }, { name: 'strawberry shortcake', look: 'cake' }, { name: 'ginger biscuits', look: 'cookie' }, { name: 'blueberry muffins', look: 'muffin' },
];

// ---------- 3D for the new things ----------
const glow = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
function kit() {
  const M = (geo, col, ol = 0.03) => { const m = new THREE.Mesh(geo, toon(col)); if (ol) outline(m, ol); return m; };
  return { M, box: (w, h, d, col, ol) => M(new THREE.BoxGeometry(w, h, d), col, ol), cyl: (a, b, h, col, s = 12, ol) => M(new THREE.CylinderGeometry(a, b, h, s), col, ol), ball: (r, col, ol) => M(new THREE.SphereGeometry(r, 12, 9), col, ol), at: (m, x, y, z) => { m.position.set(x, y, z); return m; } };
}
const K = kit();
DECOR_BUILDERS.easel = (g, u) => {
  const { box, at } = K;
  for (const s of [-1, 1]) { const leg = at(box(0.08, 1.8, 0.08, '#c98f6a', 0.015), s * 0.35, 0.9, 0); leg.rotation.z = s * 0.15; g.add(leg); }
  const back = at(box(0.08, 1.7, 0.08, '#b57a5a', 0.015), 0, 0.85, -0.35); back.rotation.x = -0.25; g.add(back);
  g.add(at(box(0.9, 0.06, 0.12, '#b57a5a', 0.01), 0, 0.75, 0.05));
  const canvas = at(box(0.8, 0.62, 0.04, '#fff6ea', 0.015), 0, 1.15, 0.04); canvas.rotation.x = -0.12; g.add(canvas); u.canvas = canvas;
  g.add(at(box(0.3, 0.05, 0.2, '#fff1dc', 0.01), 0.55, 0.5, 0.2));
  for (const [x, c] of [[0.48, '#ffb3c7'], [0.56, '#9fe3c8'], [0.63, '#ffe39b']]) g.add(at(K.ball(0.035, c, 0), x, 0.55, 0.2));
};
DECOR_BUILDERS.kitepost = (g, u) => {
  const { box, cyl, at } = K;
  g.add(at(cyl(0.05, 0.06, 1.0, '#8a5f4e', 6, 0.015), 0, 0.5, 0));
  const kiteG = new THREE.Group(); kiteG.position.set(0, 1.05, 0.05); g.add(kiteG); u.kite = kiteG;
  const kite = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 4), toon('#ffb3c7')); kite.scale.z = 0.15; kite.rotation.z = Math.PI; outline(kite, 0.015); kiteG.add(kite);
  kiteG.add(at(box(0.04, 0.4, 0.02, '#ffe39b', 0), 0, -0.45, 0));
};
DECOR_BUILDERS.journal = (g) => {
  const { box, at } = K;
  g.add(at(box(1.1, 0.08, 0.55, '#c98f6a', 0.02), 0, 0.72, 0)); for (const [x, z] of [[-0.48, -0.2], [0.48, -0.2], [-0.48, 0.2], [0.48, 0.2]]) g.add(at(box(0.07, 0.7, 0.07, '#8a5f4e', 0.01), x, 0.36, z));
  g.add(at(box(0.36, 0.04, 0.26, '#fff6ea', 0.01), -0.1, 0.78, 0.04)); g.add(at(box(0.18, 0.05, 0.24, '#c9b0f0', 0.01), 0.28, 0.78, 0)); g.add(at(K.cyl(0.03, 0.03, 0.12, '#3a2547', 6, 0), 0.4, 0.84, -0.12));
};
DECOR_BUILDERS.typewriter = (g, u) => {
  const { box, at } = K;
  g.add(at(box(0.7, 0.62, 0.5, '#d8cfe6', 0.02), 0, 0.31, 0));
  g.add(at(box(0.62, 0.22, 0.42, '#7fc3d8', 0.02), 0, 0.72, 0)); g.add(at(box(0.5, 0.1, 0.12, '#fff1dc', 0.01), 0, 0.88, -0.14));
  const paper = at(box(0.36, 0.34, 0.02, '#fff6ea', 0.01), 0, 1.0, -0.17); g.add(paper); u.paper = paper;
  for (let i = 0; i < 12; i++) g.add(at(K.ball(0.025, '#3a2547', 0), -0.2 + (i % 6) * 0.08, 0.84, 0.08 + Math.floor(i / 6) * 0.07));
};
DECOR_BUILDERS.sewing = (g) => {
  const { box, cyl, at } = K;
  g.add(at(box(1.0, 0.08, 0.6, '#ffc3a0', 0.02), 0, 0.7, 0)); for (const [x, z] of [[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]]) g.add(at(box(0.07, 0.68, 0.07, '#b57a5a', 0.01), x, 0.34, z));
  g.add(at(box(0.36, 0.22, 0.18, '#9fe3c8', 0.015), -0.15, 0.85, 0)); g.add(at(cyl(0.02, 0.02, 0.2, '#d8cfe6', 6, 0), -0.25, 0.85, 0.12));
  for (const [x, c] of [[0.2, '#ffb3c7'], [0.32, '#c9b0f0'], [0.26, '#ffe39b']]) g.add(at(cyl(0.05, 0.05, 0.08, c, 8, 0.01), x, 0.78, -0.1 + x * 0.3));
};
DECOR_BUILDERS.oven = (g, u) => {
  const { box, at } = K;
  g.add(at(box(0.95, 1.0, 0.6, '#ff9f8f', 0.03), 0, 0.5, 0));
  g.add(at(box(0.6, 0.38, 0.04, '#3a2547', 0.01), 0, 0.42, 0.31));
  const win = at(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.28), glow('#ffb36b', 0.1)), 0, 0.42, 0.335); g.add(win); u.ovenGlow = win;
  g.add(at(box(0.5, 0.05, 0.05, '#fff1dc', 0.01), 0, 0.68, 0.33)); g.add(at(K.cyl(0.05, 0.05, 0.3, '#d8cfe6', 8, 0.01), 0.32, 1.15, -0.12));
  for (let k = 0; k < 3; k++) g.add(at(K.ball(0.045, '#fff1dc', 0), -0.3 + k * 0.15, 0.88, 0.31));
};
DECOR_BUILDERS.musiccorner = (g, u) => {
  const { box, cyl, ball, at } = K;
  g.add(at(cyl(0.26, 0.28, 0.4, '#ffb3c7', 14, 0.02), -0.4, 0.2, 0)); g.add(at(cyl(0.27, 0.27, 0.03, '#fff1dc', 14, 0), -0.4, 0.41, 0));
  const lute = at(ball(0.2, '#c98f6a', 0.02), 0.15, 0.32, 0.1); lute.scale.set(1, 1.2, 0.5); g.add(lute); g.add(at(box(0.06, 0.5, 0.04, '#8a5f4e', 0.01), 0.15, 0.72, 0.1));
  for (let k = 0; k < 6; k++) g.add(at(box(0.1, 0.04, 0.32 - k * 0.03, ['#ffb3c7', '#ffc3a0', '#ffe39b', '#b5e08f', '#9fe3c8', '#b8c4f0'][k], 0.01), 0.45 + k * 0.1, 0.32, -0.25));
  g.add(at(box(0.7, 0.04, 0.4, '#8a5f4e', 0.01), 0.7, 0.28, -0.25));
};
DECOR_BUILDERS.petbed = (g, u) => {
  const { cyl, at } = K;
  g.add(at(cyl(0.42, 0.36, 0.26, '#d6a07a', 14, 0.02), 0, 0.13, 0)); g.add(at(cyl(0.34, 0.34, 0.1, '#ffe0e8', 14, 0.01), 0, 0.22, 0));
};
DECOR_BUILDERS.birdfeeder = (g, u) => {
  const { box, cyl, at } = K;
  g.add(at(cyl(0.04, 0.05, 1.4, '#8a5f4e', 6, 0.015), 0, 0.7, 0));
  g.add(at(box(0.6, 0.06, 0.4, '#c98f6a', 0.015), 0, 1.4, 0)); g.add(at(box(0.66, 0.06, 0.46, '#7a3f62', 0.015), 0, 1.75, 0)).children.at(-1).rotation.z = 0.08;
  for (const s of [-1, 1]) g.add(at(box(0.04, 0.35, 0.04, '#8a5f4e', 0), s * 0.26, 1.57, 0));
  for (let k = 0; k < 6; k++) g.add(at(K.ball(0.03, '#ffe39b', 0), rand(-0.2, 0.2), 1.45, rand(-0.12, 0.12)));
};
DECOR_BUILDERS.musicbox = (g, u) => {
  const { box, cyl, at } = K;
  g.add(at(box(0.5, 0.3, 0.36, '#c9b0f0', 0.02), 0, 0.15, 0)); g.add(at(box(0.52, 0.05, 0.38, '#ffe39b', 0.01), 0, 0.32, 0));
  const dancer = new THREE.Group(); dancer.position.set(0, 0.35, 0); g.add(dancer); u.spin.push(dancer);
  dancer.add(at(cyl(0.02, 0.02, 0.18, '#fff1dc', 6, 0), 0, 0.09, 0)); dancer.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 10), toon('#ffb3c7')), 0, 0.14, 0)); dancer.add(at(K.ball(0.04, '#ffe0d0', 0), 0, 0.25, 0));
};
DECOR_BUILDERS.lavalamp = (g, u) => {
  const { cyl, at } = K;
  g.add(at(cyl(0.16, 0.2, 0.2, '#5b4580', 10, 0.015), 0, 0.1, 0)); g.add(at(cyl(0.09, 0.16, 0.12, '#5b4580', 10, 0.015), 0, 0.85, 0));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.6, 12), new THREE.MeshBasicMaterial({ color: '#ffb3c7', transparent: true, opacity: 0.35 })), 0, 0.5, 0));
  u.blobs = []; for (let k = 0; k < 3; k++) { const b = at(new THREE.Mesh(new THREE.SphereGeometry(0.05 + k * 0.01, 10, 8), new THREE.MeshBasicMaterial({ color: ['#ff9f8f', '#ffe39b', '#c9b0f0'][k] })), 0, 0.3 + k * 0.15, 0); g.add(b); u.blobs.push(b); }
  u.glow.push(at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), glow('#ffb3c7', 0.15)), 0, 0.5, 0));
  g.add(u.glow[0]);
};
DECOR_BUILDERS.painting = (g, u, rec) => {
  const { box, at } = K;
  g.add(at(box(0.95, 0.78, 0.06, '#c98f6a', 0.02), 0, 1.6, 0));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), new THREE.MeshBasicMaterial({ color: '#fff6ea' }));
  pic.position.set(0, 1.6, 0.035); g.add(pic); u.pic = pic; u.pid = rec.pid;
};

export class Hobbies {
  constructor(game) {
    this.g = game; game.hobbies = this;
    const d = game.save.data;
    d.art ||= {}; const A = this.d = d.art;
    A.paintings ||= []; A.writings ||= []; A.bakes ||= 0; A.sewn ||= 0; A.concerts ||= 0; A.lastConcert ||= ''; A.residents ||= []; A.placedAt ||= {};
    this.t = 0; this.nextT = rand(20, 35); this.busy = new Map(); this.kites = new Map(); this.texCache = new Map();
    this.resMeshes = new Map();
    const home = game.home;
    if (home) {
      // paintings get their picture; things you place note when they were put down (for residents)
      const rebuild = home.addDecorMesh.bind(home);
      home.addDecorMesh = (rec) => { const m = rebuild(rec); try { if (m?.u?.pic) this.applyPicture(m); } catch (e) { console.warn('painting', e); } return m; };
      for (const m of home.decorMeshes) if (m.u?.pic) this.applyPicture(m);
    }
    const P = DECOR.find((x) => x.id === 'painting'); if (P) P.onPlace = (rec) => { rec.pid = this.pendingArt || this.d.paintings.at(-1)?.id; this.pendingArt = null; };
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'hobbies' || cmd === 'gallery' || cmd === 'writings') { this.openBook(cmd === 'writings' ? 'write' : 'paint'); return true; }
      if (cmd === 'paint' || cmd === 'bake' || cmd === 'sew' || cmd === 'write' || cmd === 'practise' || cmd === 'practice' || cmd === 'kite') { this.request({ paint: 'paint', bake: 'bake', sew: 'sew', write: 'write', practise: 'music', practice: 'music', kite: 'kite' }[cmd], arg); return true; }
      if (cmd === 'concert') { this.concert(true); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn(e); } };
    for (const r of A.residents) this.spawnResident(r);
  }

  // ---------- friend hobbies ----------
  hob(c) {
    const h = (c.data.hobby ||= { xp: {} });
    if (!h.picks) {
      const t = c.data.traits || {}, w = { paint: 1, bake: 1, music: 1, write: 1, sew: 1, kite: 1, garden: 1, stars: 1 };
      if ((t.playfulness || 0) > 0) { w.music += 2; w.paint += 1.5; w.kite += 1.5; } else { w.write += 2; w.stars += 1.5; }
      if ((-(t.messiness || 0)) > 0) { w.bake += 2; w.sew += 2; } else { w.paint += 1.5; w.garden += 2; }
      if ((t.boldness || 0) > 0) { w.kite += 1.5; w.music += 1; } else { w.write += 1.5; w.sew += 1; }
      if (c.look.species === 'hedgewitch') w.garden += 3; if (c.look.species === 'alchemist') w.bake += 3; if (c.look.species === 'starseer') w.stars += 3; if (c.look.species === 'wizard') { w.write += 2; w.kite += 2; }
      const rng = mulberry32(hashStr(c.data.id));
      const keys = Object.keys(w), picks = [];
      while (picks.length < 2) { let tot = 0; for (const k of keys) if (!picks.includes(k)) tot += w[k]; let r = rng() * tot; for (const k of keys) { if (picks.includes(k)) continue; if ((r -= w[k]) <= 0) { picks.push(k); break; } } }
      h.picks = picks;
    }
    return h;
  }
  level(c, k) { const x = this.hob(c).xp[k] || 0; return Math.min(10, Math.floor(Math.sqrt(x / 6))); }
  addXp(c, k, n = 1) {
    const h = this.hob(c), before = this.level(c, k);
    h.xp[k] = (h.xp[k] || 0) + n * (h.picks.includes(k) ? 1.5 : 1);
    const after = this.level(c, k);
    if (after > before) { this.g.ui.toast(`${HOBBIES[k].icon} ${c.name} got better at ${HOBBIES[k].name} (level ${after})`, { icon: '🌱' }); remember(c, { what: 'hobby:' + k, clause: `i got better at ${HOBBIES[k].name}`, kind: 'activity', valence: 0.7, activity: HOBBIES[k].name }); }
  }
  quality(c, k) { const t = c.data.traits || {}; return clamp(0.12 + this.level(c, k) * 0.08 + (k === 'paint' || k === 'music' ? (t.playfulness || 0) * 0.1 : (-(t.messiness || 0)) * 0.1) + rand(-0.12, 0.12)); }

  // ---------- objects ----------
  placed(ids) { return (this.g.home?.decorMeshes || []).filter((m) => ids.includes(m.rec.id)); }
  reachable(m) { const r = walkRegion(m.rec.x, m.rec.y); return r === 'main' || r === 'home' || this.g.isles?.isWalkable?.(r); }
  free() { const g = this.g; return g.world.characters.filter((c) => !c.anim.sleeping && !c.busyWith && !c.using && !c.action && !this.busy.has(c) && !g.home?.sitters?.has(c) && !g.magic?.casting?.has(c.id) && !(g.games?.busy?.(c)) && !g.isles?.sliding?.has(c) && g.isles?.fishing?.c !== c); }
  windy() { const w = this.g.weather; if (w === 'leaves' || w === 'petals') return true; if (w === 'rain' || w === 'snow') return false; const day = new Date().toISOString().slice(0, 10); return hashStr(day) % 10 < 4; }
  say(c, pool, extra = {}) { const g = this.g; if (!c || c.anim.sleeping || g.speech.sayingFor(c)) return; try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) g.chat.say(c, l.text, l.emotion); } catch (e) { console.warn('hobby line', e); } }

  /** Walk to an object and then run fn when there (or give up quietly). */
  goTo(c, m, dur, fn, kind) {
    const g = this.g, front = { x: m.rec.x + Math.sin(m.rec.rot || 0) * 0.07, y: m.rec.y + Math.cos(m.rec.rot || 0) * 0.07 };
    if (walkRegion(m.rec.x, m.rec.y) === 'home') c.stayHomeUntil = Math.max(c.stayHomeUntil || 0, Date.now() + 3 * 60 * 1000);
    const isle = walkRegion(m.rec.x, m.rec.y); if (g.isles && ISLE_IDS.has(isle)) c.isleStay = { id: isle, until: Date.now() + 3 * 60 * 1000 };
    c.brain?.set?.('idle', dur + 20); c.moveTo(front.x, front.y, 0.24);
    const job = { c, m, kind, t: 0, dur, fn, phase: 'walk' };
    this.busy.set(c, job);
    return job;
  }
  pickJob(c, only = null) {
    const h = this.hob(c);
    const opts = [];
    for (const m of this.placed(Object.keys(OBJ_HOBBY))) {
      const k = OBJ_HOBBY[m.rec.id]; if (only && k !== only) continue; if (!this.reachable(m)) continue;
      if (m.rec.id === 'plot' || m.rec.id === 'telescope') continue;   // gardening + stars are handled by their own systems
      if (k === 'kite' && !this.windy()) continue;
      if ([...this.busy.values()].some((j) => j.m === m)) continue;
      opts.push([m, k, h.picks.includes(k) ? 3 : 1]);
    }
    if (!opts.length) return null;
    let tot = opts.reduce((s, o) => s + o[2], 0), r = Math.random() * tot;
    for (const o of opts) if ((r -= o[2]) <= 0) return o;
    return opts[0];
  }
  request(kind, who = '') {
    const g = this.g, name = String(who).toLowerCase().trim();
    const c = (name && g.world.characters.find((x) => x.name.toLowerCase() === name)) || this.free()[0] || g.world.characters[0];
    if (!c) return;
    if (this.busy.has(c)) { g.ui.toast(`${c.name} is busy with something already`, { icon: '🌿' }); return; }
    const o = this.pickJob(c, kind);
    if (!o) {
      const need = { paint: 'an 🎨 easel', bake: 'a 🥧 baking oven', sew: 'a 🧵 sewing table', write: 'a 📓 journal desk or ⌨️ typewriter', music: 'the 🎻 music corner (or a piano)', kite: 'a 🪁 kite post' }[kind];
      g.ui.toast(kind === 'kite' && this.placed(['kitepost']).length ? 'There is no wind right now. Kites need a breezy day 🍃' : `You'll need ${need} first — 🛍️ Shop → 🎨 Hobbies`, { icon: HOBBIES[kind]?.icon || '✨', ms: 3200 });
      return;
    }
    this.start(c, o[0], o[1]);
  }
  start(c, m, k) {
    const g = this.g;
    const job = this.goTo(c, m, { paint: 18, bake: 30, music: 16, write: 14, sew: 18, kite: 22 }[k] || 15, null, k);
    job.onArrive = () => {
      c.lookAt(m.rec.x, m.rec.y, job.dur);
      if (k === 'paint') { this.say(c, 'hobby_paint_start'); job.paint = newPainting(c, this.quality(c, 'paint')); }
      if (k === 'bake') { job.recipe = pick(RECIPES); this.say(c, 'hobby_bake_start', { itemName: job.recipe.name }); g.audio.sfx('open', { pitch: 0.8 }); }
      if (k === 'music') { this.say(c, 'hobby_music_start'); }
      if (k === 'write') { job.kindW = m.rec.id === 'typewriter' || chance(0.4) ? 'story' : 'poem'; this.say(c, 'hobby_write_start'); }
      if (k === 'sew') { job.target = pick(g.world.characters.filter((x) => x !== c)) || c; this.say(c, 'hobby_sew_start', { otherCharacter: job.target.name }); }
      if (k === 'kite') { this.say(c, 'hobby_kite'); this.launchKite(c, m); }
    };
    job.onTick = (dt) => {
      if (k === 'paint' && chance(dt * 2)) g.particles.spawn('sparkle', m.rec.x, m.rec.y, 0.13, { vz: 0.05, vx: 0, vy: 0, life: 0.6, size: 0.02, color: pick(PALS[0]) });
      if (k === 'music') { job.nt = (job.nt || 0) - dt; if (job.nt <= 0) { this.playNote(c, job); } }
      if (k === 'write' && chance(dt * 4)) g.audio.sfx('tap', { pitch: rand(1.4, 1.8), vol: 0.25 });
      if (k === 'sew' && chance(dt * 1.5)) g.particles.spawn('sparkle', c.x, c.y, 0.1, { vz: 0.05, vx: 0, vy: 0, life: 0.5, size: 0.02, color: '#ffb3c7' });
      if (k === 'bake' && m.u?.ovenGlow) m.u.ovenGlow.material.opacity = 0.25 + Math.sin(this.t * 3) * 0.08;
    };
    job.onDone = () => this.finish(c, m, k, job);
  }
  finish(c, m, k, job) {
    const g = this.g;
    if (k === 'paint') {
      const p = job.paint; this.d.paintings.push(p); if (this.d.paintings.length > 40) this.d.paintings.shift();
      this.say(c, p.q > 0.6 ? 'hobby_paint_good' : 'hobby_paint_wobbly', { itemName: p.title.toLowerCase() });
      g.ui.toast(`🎨 ${c.name} painted “${p.title}”. Hang it from 🛍️ Shop → 🎨 Hobbies`, { icon: '🖼️', ms: 3600 });
      remember(c, { what: 'painting:' + p.title, clause: `i painted a picture called "${p.title.toLowerCase()}"`, kind: 'activity', valence: 0.7, activity: 'painting' });
      if (m.u?.canvas) { m.u.canvas.material = new THREE.MeshBasicMaterial({ map: this.tex(p) }); }
    }
    if (k === 'bake') {
      const t = c.data.traits || {}, lvl = this.level(c, 'bake'), sleepy = (c.brain?.s.energy ?? 80) < 35;
      let out = 'perfect'; const r = Math.random();
      if (sleepy && r < 0.5) out = 'burnt';
      else if ((-(t.messiness || 0)) < 0 || (t.playfulness || 0) > 0.3) out = r < 0.55 ? 'creative' : r < 0.85 - lvl * 0.04 ? 'perfect' : 'burnt';
      else out = r < 0.75 + lvl * 0.02 ? 'perfect' : r < 0.9 ? 'creative' : 'burnt';
      if (lvl === 0 && chance(0.4)) out = 'burnt';
      const label = { perfect: `perfect ${job.recipe.name}`, creative: `creative ${job.recipe.name} (with sprinkles)`, burnt: `slightly burnt ${job.recipe.name}` }[out];
      this.d.bakes++;
      resolveItem(job.recipe.name).then((res) => { if (res?.status !== 'ok' || !g.world.characters.includes(c)) return; const spec = { ...res.spec, name: label, tags: { ...res.spec.tags, edible: true }, hex: out === 'burnt' ? '#7a5a4e' : res.spec.hex }; g.items?.spawn(spec, 1, { x: c.x + 0.05, y: c.y + 0.03 }); }).catch(() => {});
      this.say(c, `hobby_bake_${out}`, { itemName: job.recipe.name });
      g.ui.toast(`🥧 ${c.name} baked a ${label}!`, { icon: out === 'burnt' ? '💨' : out === 'creative' ? '🌈' : '✨' });
      if (out === 'burnt') g.particles.burst('dust', m.rec.x, m.rec.y, 0.12, 10, { color: '#6d5a6e', speed: 0.15 });
      remember(c, { what: 'bake:' + job.recipe.name, clause: `i baked a ${label}`, kind: 'activity', valence: out === 'burnt' ? 0.1 : 0.7, activity: 'baking' });
      if (m.u?.ovenGlow) m.u.ovenGlow.material.opacity = 0.1;
    }
    if (k === 'music') { this.say(c, 'hobby_music_end'); if (this.level(c, 'music') >= 3) g.after(2, () => this.concert(false)); }
    if (k === 'write') {
      const w = newWriting(c, this.quality(c, 'write'), job.kindW);
      this.d.writings.push(w); if (this.d.writings.length > 60) this.d.writings.shift();
      this.say(c, 'hobby_write_done', { itemName: w.title.toLowerCase() });
      g.ui.toast(`📓 ${c.name} wrote a ${w.kind}: “${w.title}” (📖 /writings)`, { icon: '✒️', ms: 3400 });
      remember(c, { what: 'wrote:' + w.title, clause: `i wrote a ${w.kind} called "${w.title.toLowerCase()}": ${w.text.split(/\n| \//)[0].toLowerCase()}`, kind: 'activity', valence: 0.7, activity: 'writing' });
    }
    if (k === 'sew') {
      const target = job.target, have = g.save.data.unlocks || (g.save.data.unlocks = []);
      const fresh = ACCESSORIES.filter((a) => !have.includes(a)), acc = pick(fresh.length ? fresh : ACCESSORIES);
      if (!have.includes(acc)) have.push(acc);
      this.d.sewn++;
      const nice = acc.replace('acc_', '').replace(/([a-z])(crown|clip|cape|pin|glasses|cap)/, '$1 $2');
      if (target && g.world.characters.includes(target)) {
        try { g.styleSys?.setLook?.(target, { acc }, { quiet: true }); } catch (e) { console.warn('sew', e); }
        this.say(c, 'hobby_sew_done', { otherCharacter: target === c ? 'me' : target.name, itemName: nice });
        if (target !== c) g.after(2.4, () => { target.setEmotion?.('love', 2); g.chat.say(target, pick(['for me?! i love it!', `oh! a ${nice}! thank you!`, "i'm never taking it off.", 'you made this? it fits perfectly!']), 'love'); });
        remember(c, { what: 'sewed:' + acc, clause: `i sewed a ${nice} for ${target === c ? 'myself' : target.name}`, kind: 'social', valence: 0.8, activity: 'sewing' });
      }
      g.ui.toast(`🧵 ${c.name} sewed a ${nice}${fresh.length ? ' — new in 🎨 Style!' : ''}`, { icon: '🎀' });
    }
    if (k === 'kite') { this.landKite(c); this.say(c, 'hobby_kite_end'); }
    this.addXp(c, k, k === 'bake' ? 3 : 2);
    g.shards?.add?.(1, 'hobby', { x: c.x, y: c.y, z: c.headHeight });
  }
  tex(p) { let t = this.texCache.get(p.id); if (!t) { t = new THREE.CanvasTexture(paintCanvas(p)); t.colorSpace = THREE.SRGBColorSpace; this.texCache.set(p.id, t); } return t; }
  applyPicture(m) { const p = this.d.paintings.find((x) => x.id === m.rec.pid) || this.d.paintings.at(-1); if (!p) return; m.u.pic.material = new THREE.MeshBasicMaterial({ map: this.tex(p) }); }
  hang(pid) {
    const g = this.g, home = g.home; if (!home) return;
    if (!home.d.bridge) { g.ui.toast('Paintings hang in the cottage — build the bridge to the home island first 🌉', { icon: '🖼️' }); return; }
    home.d.owned.painting = (home.d.owned.painting || 0) + 1;
    this.pendingArt = pid;
    this.close?.();
    home.startPlacing('painting');
  }
  playNote(c, job) {
    const g = this.g, lvl = this.level(c, 'music');
    const scale = [0, 2, 4, 7, 9, 12, 14], base = 392 * (c.look.voice || 1);
    const wrong = chance(0.35 - lvl * 0.03);
    const step = pick(scale) + (wrong ? 1 : 0);
    job.inst ||= pick(job.m.rec.id === 'piano' ? ['piano'] : ['guitar', 'xylophone', 'drums', 'violin', 'flute']);
    job.beat = (job.beat || 0) + 1;
    try { g.audio.instrument(job.inst, 67 + step + Math.round(12 * Math.log2(c.look.voice || 1)), { vol: 0.8 + lvl * 0.04, miss: wrong, step: job.beat }); } catch { /* */ }
    g.particles.spawn('note', job.m.rec.x + rand(-0.03, 0.03), job.m.rec.y, 0.15, { vz: 0.2, vx: rand(-0.02, 0.02), vy: 0, life: 1.2, size: 0.04, color: wrong ? '#d8cfe6' : pick(['#ffb3c7', '#ffe39b', '#9fe3c8']) });
    job.nt = wrong ? rand(0.5, 0.9) : 0.55 - lvl * 0.025 + (chance(0.3) ? 0.28 : 0);
    if (wrong && chance(0.3)) c.emote?.('!');
  }
  /** Two or more friends who play well give a little concert (at most once a day). */
  concert(asked = false) {
    const g = this.g, today = new Date().toISOString().slice(0, 10);
    const stage = this.placed(['musiccorner', 'piano']).filter((m) => this.reachable(m))[0];
    const players = g.world.characters.filter((c) => this.level(c, 'music') >= (asked ? 1 : 3));
    if (!stage || players.length < (asked ? 1 : 2)) { if (asked) g.ui.toast(stage ? 'Nobody has practised enough yet — let them play the music corner a few times 🎻' : 'A concert needs the 🎻 music corner or a piano', { icon: '🎶' }); return false; }
    if (!asked && this.d.lastConcert === today) return false;
    if (this.concertOn) return false;
    this.d.lastConcert = today; this.d.concerts++;
    this.concertOn = { t: 0, stage, players: players.slice(0, 3) };
    g.ui.toast('🎶 A little concert is starting! Everybody gather round.', { icon: '🎻', ms: 3600 });
    this.concertOn.players.forEach((c, i) => { this.busy.delete(c); c.brain?.set?.('idle', 30); c.moveTo(stage.rec.x + (i - 1) * 0.08, stage.rec.y + 0.07, 0.26); });
    for (const c of g.world.characters) if (!this.concertOn.players.includes(c) && !c.anim.sleeping) { c.brain?.set?.('idle', 30); c.moveTo(stage.rec.x + rand(-0.15, 0.15), stage.rec.y + 0.22 + rand(0, 0.06), 0.22); }
    g.after(4, () => this.say(this.concertOn?.players[0], 'hobby_concert'));
    return true;
  }
  updateConcert(dt) {
    const C = this.concertOn; if (!C) return;
    const g = this.g; C.t += dt;
    if (C.t > 5 && C.t < 25) {
      C.nt = (C.nt || 0) - dt;
      if (C.nt <= 0) {
        const melody = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 12, 9, 7, 4];
        const i = Math.floor((C.t - 5) / 0.45) % melody.length;
        C.players.forEach((c, k) => { try { const inst = ['violin', 'guitar', 'drums'][k] || 'flute'; g.audio.instrument(inst, 64 + melody[(i + k * 2) % melody.length] + (k === 1 ? -12 : 0), { vol: 0.9, step: i }); } catch { /* */ } g.particles.spawn('note', c.x, c.y, c.headHeight + 0.05, { vz: 0.18, vx: rand(-0.02, 0.02), vy: 0, life: 1.1, size: 0.04, color: pick(['#ffb3c7', '#ffe39b', '#9fe3c8']) }); });
        C.nt = 0.45;
      }
      for (const c of g.world.characters) if (!C.players.includes(c) && chance(dt * 0.4)) c.jump?.(0.25);
    }
    if (C.t > 26) {
      this.concertOn = null;
      for (const c of C.players) { c.cheer?.(); remember(c, { what: 'concert', clause: 'we gave a little concert for you', kind: 'social', valence: 0.9, activity: 'music' }); this.addXp(c, 'music', 3); }
      g.particles.burst('confetti', C.stage.rec.x, C.stage.rec.y, 0.2, 24, {});
      g.shards?.add?.(5, 'concert', { x: C.stage.rec.x, y: C.stage.rec.y, z: 0.2 });
      g.ui.toast('👏 What a concert! +5 ✦', { icon: '🎶' });
    }
  }

  // ---------- kites ----------
  launchKite(c, m) {
    const g = this.g, grp = new THREE.Group();
    const kite = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), toon(pick(['#ffb3c7', '#9fe3c8', '#ffe39b', '#c9b0f0']))); kite.scale.z = 0.15; kite.rotation.z = Math.PI; outline(kite, 0.015); grp.add(kite);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), toon(pick(['#ffb3c7', '#ffe39b', '#9fe3c8']))); b.position.y = -0.45 - k * 0.18; b.scale.set(1.5, 0.6, 0.6); grp.add(b); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff1dc' }));
    g.renderer.scene.add(grp, line);
    if (m.u?.kite) m.u.kite.visible = false;
    this.kites.set(c, { grp, line, m, t: 0 });
    c.moveTo(c.x + rand(-0.1, 0.1), c.y + rand(-0.06, 0.06), 0.12);
  }
  landKite(c) { const k = this.kites.get(c); if (!k) return; this.g.renderer.scene.remove(k.grp, k.line); if (k.m.u?.kite) k.m.u.kite.visible = true; this.kites.delete(c); }

  // ---------- residents ----------
  residentFor(m) { return this.d.residents.find((r) => r.home === key(m.rec)); }
  checkResidents(dt) {
    const g = this.g;
    for (const m of this.placed(Object.keys(HOMES))) {
      const k = key(m.rec);
      this.d.placedAt[k] = (this.d.placedAt[k] || 0) + dt;
      if (this.residentFor(m) || this.d.placedAt[k] < 240) continue;
      if (!chance(dt / 60)) continue;
      let kind = pick(HOMES[m.rec.id]);
      if (kind === 'sleepy owl' && chance(0.5)) kind = 'robin';
      const name = pick(RES_NAMES.filter((n) => !this.d.residents.some((r) => r.name === n))) || pick(RES_NAMES);
      const r = { kind, name, home: k, since: Date.now() };
      this.d.residents.push(r); this.spawnResident(r);
      g.ui.toast(`🏡 A ${kind} called ${name} moved into the ${m.def.name.toLowerCase()} — for good!`, { icon: '💕', ms: 4000 });
      const c = this.free()[0]; if (c) this.say(c, 'hobby_resident', { itemName: `${kind} called ${name}` });
      g.save.write?.(true);
    }
  }
  spawnResident(r) {
    const g = this.g, grp = new THREE.Group(), col = { bunny: '#fff1dc', hedgehog: '#b57a5a', 'fox kit': '#ffa36b', kitten: '#d8cfe6', robin: '#c98f6a', bluebird: '#7fc3d8', 'sleepy owl': '#a89070', finch: '#ffe39b' }[r.kind] || '#fff1dc';
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 9), toon(col)); outline(body, 0.02); body.position.y = 0.2; grp.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), toon(col)); outline(head, 0.02); head.position.set(0, 0.42, 0.1); grp.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: '#2b1d33' })); e.position.set(s * 0.06, 0.45, 0.23); grp.add(e); }
    if (/bunny/.test(r.kind)) for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 6), toon(col)); ear.position.set(s * 0.06, 0.62, 0.06); grp.add(ear); }
    if (/fox|kitten/.test(r.kind)) for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), toon(col)); ear.position.set(s * 0.08, 0.57, 0.08); grp.add(ear); }
    if (/robin|bluebird|finch|owl/.test(r.kind)) { const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 5), toon('#ffb36b')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.42, 0.26); grp.add(beak); grp.scale.setScalar(0.8); }
    if (/hedgehog/.test(r.kind)) for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), toon('#6d4f61')); sp.position.set(Math.cos(k) * 0.14, 0.3 + Math.sin(k * 2) * 0.05, -0.05 + Math.sin(k) * 0.1); sp.rotation.x = -0.8; grp.add(sp); }
    g.renderer.scene.add(grp);
    this.resMeshes.set(r, { grp, t: rand(10) });
  }
  updateResidents(dt) {
    const home = this.g.home; if (!home) return;
    const night = this.g.dayT > 0.8 || this.g.dayT < 0.2;
    for (const [r, R] of this.resMeshes) {
      const m = home.decorMeshes.find((x) => key(x.rec) === r.home);
      if (!m) { R.grp.visible = false; continue; }
      R.grp.visible = true; R.t += dt;
      const bird = /robin|bluebird|finch|owl/.test(r.kind), feeder = m.rec.id === 'birdfeeder';
      const sleeping = /owl/.test(r.kind) ? !night : night;
      const ox = (feeder ? 0 : Math.sin(R.t * 0.3) * 0.03) + (sleeping ? 0 : 0), oy = feeder ? 0 : Math.cos(R.t * 0.27) * 0.02;
      const h = feeder ? 1.5 * m.sc : (sleeping ? 0.2 * m.sc : 0);
      R.grp.position.set((m.rec.x + ox) * W, h + (bird && !sleeping ? Math.abs(Math.sin(R.t * 3)) * 0.05 : 0) + (m.indoor ? 0.13 : 0), (m.rec.y + oy + (feeder || sleeping ? 0 : 0.05)) * W);
      R.grp.rotation.y = sleeping ? 0 : Math.sin(R.t * 0.4) * 0.8;
      R.grp.scale.y = (bird ? 0.8 : 1) * (sleeping ? 0.85 + Math.sin(R.t * 1.5) * 0.03 : 1);
      if (sleeping && chance(dt * 0.15)) this.g.particles.spawn('zzz', m.rec.x, m.rec.y, 0.12, { vz: 0.06, vx: 0.01, vy: 0, life: 1.6, size: 0.03 });
    }
  }

  // ---------- per frame ----------
  update(dt) {
    const g = this.g; if (g.scene !== 'game') return;
    this.t += dt;
    for (const [c, job] of [...this.busy]) {
      if (!g.world.characters.includes(c) || c.anim.sleeping || !g.home?.decorMeshes.includes(job.m)) { this.busy.delete(c); this.landKite(c); continue; }
      job.t += dt;
      if (job.phase === 'walk') { if (c.arrived(0.05) || job.t > 30) { job.phase = 'do'; job.t = 0; try { job.onArrive?.(); } catch (e) { console.warn('hobby', e); } } continue; }
      if (job.kind !== 'kite') c.lookAt(job.m.rec.x, job.m.rec.y, 0.5);
      try { job.onTick?.(dt); } catch (e) { console.warn('hobby', e); }
      if (job.t >= job.dur) { this.busy.delete(c); try { job.onDone?.(); } catch (e) { console.warn('hobby', e); } }
    }
    for (const [c, k] of this.kites) {
      k.t += dt;
      const hx = c.x + 0.25 + Math.sin(k.t * 0.7) * 0.08, hy = c.y - 0.35, hz = 0.75 + Math.sin(k.t * 1.3) * 0.06;
      k.grp.position.set(hx * W, hz * W, hy * W); k.grp.rotation.z = Math.sin(k.t * 2) * 0.3; k.grp.rotation.y = 0.3;
      const pos = k.line.geometry.attributes.position; pos.setXYZ(0, c.x * W, (c.headHeight * 0.6) * W, c.y * W); pos.setXYZ(1, hx * W, hz * W - 0.3, hy * W); pos.needsUpdate = true;
      if (chance(dt * 0.25)) c.moveTo(c.x + rand(-0.08, 0.08), c.y + rand(-0.05, 0.05), 0.1);
    }
    this.updateConcert(dt);
    // lava lamps + music boxes
    for (const m of this.placed(['lavalamp'])) m.u.blobs?.forEach((b, i) => { b.position.y = 0.3 + (Math.sin(this.t * (0.3 + i * 0.13) + i * 2) * 0.5 + 0.5) * 0.4; b.scale.setScalar(1 + Math.sin(this.t + i) * 0.2); });
    for (const m of this.placed(['musicbox'])) for (const s of m.u.spin || []) s.rotation.y += dt * 1.5;
    this.checkResidents(dt); this.updateResidents(dt);
    if ((this.nextT -= dt) > 0) return;
    this.nextT = rand(25, 50) * (g.calm ? 1.3 : 1);
    try { this.idle(); } catch (e) { console.warn('hobbies', e); }
  }
  /** Bored friends pick up a hobby, or gaze at something pretty. */
  idle() {
    const g = this.g, free = this.free().filter((c) => !c.brain || ['idle', 'wander'].includes(c.brain.state));
    if (!free.length) return;
    const c = pick(free);
    if (chance(0.7)) { const o = this.pickJob(c); if (o) { this.start(c, o[0], o[1]); return; } }
    const gaze = this.placed(['snowglobe', 'musicbox', 'lavalamp']).filter((m) => this.reachable(m));
    if (gaze.length) {
      const m = pick(gaze);
      const job = this.goTo(c, m, rand(10, 16), null, 'gaze');
      job.onArrive = () => { this.say(c, 'hobby_gaze', { itemName: m.def.name.toLowerCase() }); c.setEmotion?.('love', 3); if (m.rec.id === 'musicbox') job.music = true; };
      job.onTick = (dt) => { if (job.music && chance(dt * 1.6)) { try { g.audio.bell(523 * Math.pow(2, pick([0, 4, 7, 12, 9]) / 12), 0, 0.04, 1.2); } catch { /* */ } } if (chance(dt * 0.4)) g.particles.spawn('heart', c.x, c.y, c.headHeight + 0.04, { vz: 0.12, vx: 0, vy: 0, life: 1, size: 0.025 }); };
      job.onDone = () => remember(c, { what: 'gaze:' + m.rec.id, clause: `i spent a while staring at the ${m.def.name.toLowerCase()}`, kind: 'activity', valence: 0.4, activity: 'daydreaming' });
    }
  }
  /** The baking timer: a little ring over the oven. */
  draw(ctx) {
    const g = this.g;
    for (const job of this.busy.values()) {
      if (job.kind !== 'bake' || job.phase !== 'do') continue;
      const p = g.renderer.project(job.m.rec.x, job.m.rec.y, 0.17), k = clamp(job.t / job.dur);
      ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(36,20,50,0.6)'; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, TAU); ctx.stroke();
      ctx.strokeStyle = k > 0.85 ? '#ff9f8f' : '#ffe39b'; ctx.beginPath(); ctx.arc(p.x, p.y, 13, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🥧', p.x, p.y + 5); ctx.restore();
    }
  }

  // ---------- the hobby book (Shop tab + /hobbies) ----------
  panel(menu) {
    const g = this.g, home = g.home, n = g.shards?.n || 0;
    const card = (d) => { const o = home.owned(d.id);
      return el('div', { class: 'shop-card' }, el('span', { class: 'shop-ico', 'aria-hidden': 'true' }, d.icon), el('b', {}, d.name), el('small', {}, d.desc),
        el('div', { class: 'shop-row' }, el('button', { class: 'pm-chip ' + (n >= d.cost ? 'mint' : 'dim'), 'aria-label': `Buy ${d.name} for ${d.cost} shards`, onclick: () => { home.buy(d.id); } }, `${d.cost} ✦`),
          o.free > 0 ? el('button', { class: 'pm-chip', onclick: () => home.startPlacing(d.id) }, `place (${o.free})`) : o.total ? el('small', { class: 'shop-own' }, `✓ ${o.total}`) : null)); };
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, 'Things that give friends something to do. Each friend has two favourite hobbies and gets better with practice.'),
      el('div', { class: 'shop-grid' }, ...DECOR.filter((d) => d.hobby && !d.hidden).map(card)),
      el('div', { class: 'pm-row' }, menu.btn('🖼️ paintings', () => this.openBook('paint')), menu.btn('📓 writings', () => this.openBook('write')), menu.btn('🌱 hobby levels', () => this.openBook('levels'))));
  }
  openBook(tab = 'paint') {
    const g = this.g; g.pocketMenu?.close?.();
    const body = el('div', { class: 'hb-book' });
    let m;
    const render = () => {
      const tabs = el('div', { class: 'pm-chips' }, ...[['paint', '🖼️ Paintings'], ['write', '📓 Writings'], ['levels', '🌱 Hobbies'], ['res', '🏡 Residents']].map(([k, t]) => el('button', { class: 'pm-chip' + (k === tab ? ' on' : ''), onclick: () => { tab = k; render(); } }, t)));
      let content;
      if (tab === 'paint') {
        const ps = [...this.d.paintings].reverse();
        content = ps.length ? el('div', { class: 'hb-gallery' }, ...ps.map((p) => { const cv = paintCanvas(p); cv.className = 'hb-art'; return el('figure', {}, cv, el('figcaption', {}, el('b', {}, p.title), el('small', {}, ` by ${p.by}`)), el('button', { class: 'pm-chip mint', onclick: () => { m?.close?.(); this.hang(p.id); } }, '🖼️ hang it')); }))
          : el('p', { class: 'pm-hint' }, 'No paintings yet. Put an 🎨 easel somewhere and a friend will start.');
      } else if (tab === 'write') {
        const ws = [...this.d.writings].reverse();
        content = ws.length ? el('div', { class: 'pm-col' }, ...ws.map((w) => el('div', { class: 'hb-writing' }, el('b', {}, `${w.kind === 'poem' ? '📜' : '📖'} ${w.title}`), el('small', {}, ` by ${w.by} · ${w.day}`), el('p', {}, w.text))))
          : el('p', { class: 'pm-hint' }, 'Nothing written yet. A 📓 journal desk or ⌨️ typewriter gives them somewhere to write.');
      } else if (tab === 'levels') {
        content = el('div', { class: 'pm-col' }, ...g.world.characters.map((c) => { const h = this.hob(c); return el('div', { class: 'hb-row' }, el('b', {}, c.name), el('div', { class: 'hb-levels' }, ...Object.keys(HOBBIES).map((k) => el('span', { class: 'hb-lv' + (h.picks.includes(k) ? ' fav' : ''), title: HOBBIES[k].name }, `${HOBBIES[k].icon} ${this.level(c, k)}`)))); }),
          el('p', { class: 'pm-hint' }, '💗 = a favourite hobby (learned faster). Levels go up to 10 with practice.'));
      } else {
        content = this.d.residents.length ? el('ul', {}, ...this.d.residents.map((r) => el('li', {}, `${r.name}, a ${r.kind}`))) : el('p', { class: 'pm-hint' }, 'Put down a 🧺 pet bed or a 🐦 bird feeder and wait a while: someone small may move in.');
      }
      body.replaceChildren(tabs, content);
    };
    render();
    m = g.ui.modal('Hobbies', body, { wide: true, icon: '🎨' });
    this.close = () => m?.close?.();
  }
}
const key = (rec) => `${rec.id}@${rec.x},${rec.y}`;
const ISLE_IDS = new Set(['grove', 'pond', 'tower', 'cloud', 'glade']);
try { window.__phDECOR = DECOR; } catch { /* no window */ }
