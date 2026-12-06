// The home island: a big floating garden beside the hollow, reached by a bridge you build with star shards.
// On it stands a cottage your friends can really walk into: through the door, around the rooms, onto the sofa,
// into bed at night. Furniture goes inside, garden things go outside, and all of it is bought with shards
// earned by playing. "Peek inside" lifts the roof off so you can watch them potter about.
import * as THREE from 'three';
import { buildRimDecor } from './rim-decor.js';
import { el } from './ui.js';
import { W, toon, outline, canvasTex, nightness } from './render.js';
import { WALK, walkRegion, inHouse, ARENA_LIMIT } from './world.js';
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { rand, pick, chance, TAU, clamp } from './util.js';
import { resolveItem } from './catalogue.js';

export const HOME = { x: -1.25, y: -2.3, r: 1.18 };
const OLD_HOME = { x: -0.95, y: -1.75 };                  // where the island sat in the first version (save migration)
const LEN = Math.hypot(HOME.x, HOME.y), DIR = { x: HOME.x / LEN, y: HOME.y / LEN };
const BRIDGE = { a: { x: DIR.x * (ARENA_LIMIT - 0.06), y: DIR.y * (ARENA_LIMIT - 0.06) }, b: { x: HOME.x - DIR.x * (HOME.r - 0.07), y: HOME.y - DIR.y * (HOME.r - 0.07) }, w: 0.065 };
// the cottage: an axis-aligned room, door in the middle of the front wall (the side facing the hollow's camera)
export const HOUSE = { cx: HOME.x, cy: HOME.y - 0.34, hx: 0.52, hy: 0.38, H: 4.3, doorW: 0.16, doorH: 3.4, t: 0.18 };
const OLD_HOUSE = { cx: HOME.x, cy: HOME.y - 0.3, hx: 0.44, hy: 0.32 };   // the cottage before it grew (save v2 → v3)
const RECT = { x0: HOUSE.cx - HOUSE.hx, x1: HOUSE.cx + HOUSE.hx, y0: HOUSE.cy - HOUSE.hy, y1: HOUSE.cy + HOUSE.hy };
export const BRIDGE_COST = 30;
const GROW_MS = 4 * 60 * 1000;                            // a garden stage every 4 minutes
const SEEDS = ['carrot', 'strawberry', 'sunflower', 'pumpkin', 'tulip', 'tomato', 'lettuce', 'blueberry'];
const GARDEN_FINDS = ['dewdrop berry', 'moon moss', 'starlight fern', 'silver acorn', 'nightbloom petal', 'mint leaf', 'honey', 'acorn'];
const SEED_COL = { carrot: '#ff9a4a', strawberry: '#ff5f7a', sunflower: '#ffd84a', pumpkin: '#ff9f3a', tulip: '#ff8fb5', tomato: '#ff6a5a', lettuce: '#9fdc7a', blueberry: '#6a7ad8' };
const PAINTS = ['#fff1dc', '#ffe39b', '#ffc3a0', '#ffb3c7', '#c9b0f0', '#9fe3c8', '#b8e0f0', '#7a3f62', '#5b3a7a', '#3f3a6e', '#4f7c86', '#8a5f4e', '#e8946c', '#5fae90'];
const FREE_PAINTS = ['#fff1dc', '#7a3f62', '#9fe3c8', '#ffe39b', '#8a5f4e'];
const plural = (w) => (/[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /o$/.test(w) ? w + 'es' : w + 's');
const SCALE_OUT = 0.95, SCALE_IN = 1.15;

const M = (geo, col, ol = 0.03, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const box = (w, h, d, col, ol) => M(new THREE.BoxGeometry(w, h, d), col, ol);
const cyl = (r1, r2, h, col, seg = 14, ol) => M(new THREE.CylinderGeometry(r1, r2, h, seg), col, ol);
const ball = (r, col, ol) => M(new THREE.SphereGeometry(r, 12, 9), col, ol);
const glowM = (geo, col, em) => { const m = new THREE.Mesh(geo, toon(col, { emissive: em || col, emissiveIntensity: 0.3 })); outline(m, 0.015); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// ---------- the catalogue ----------
// where: 'out' garden, 'in' inside the cottage, 'both'. r = footprint radius (world units, after scaling).
// seats: spots friends can use, in model units {dx, dz, h}; kind 'sit' or 'bed'. wall: snaps against a wall.
export const DECOR = [
  { id: 'plot', name: 'Garden plot', icon: '🥕', cost: 12, where: 'out', r: 0.14, desc: 'Plant a seed; it grows while you play. Friends water and weed it now and then (and sometimes find a star shard or something for 🧪 Mix in the soil). Tap when ripe to harvest.' },
  { id: 'flowerbed', name: 'Flower bed', icon: '🌷', cost: 8, where: 'out', r: 0.06, desc: 'A ring of stones full of flowers.' },
  { id: 'fountain', name: 'Fountain', icon: '⛲', cost: 30, where: 'out', r: 0.09, desc: 'A sparkling little fountain.' },
  { id: 'bench', name: 'Garden bench', icon: '🪑', cost: 10, where: 'out', r: 0.07, desc: 'For sitting and watching clouds.', seats: [{ dx: -0.28, dz: 0.02, h: 0.42 }, { dx: 0.28, dz: 0.02, h: 0.42 }], kind: 'sit' },
  { id: 'lamp', name: 'Lamp post', icon: '🏮', cost: 8, where: 'out', r: 0.035, desc: 'Glows warm after dark.' },
  { id: 'fence', name: 'Picket fence', icon: '🚧', cost: 4, where: 'out', r: 0.05, desc: 'A short run of cream fence.' },
  { id: 'mailbox', name: 'Mailbox', icon: '📮', cost: 6, where: 'out', r: 0.035, desc: 'For letters from far away.' },
  { id: 'picnic', name: 'Picnic table', icon: '🧺', cost: 14, where: 'out', r: 0.07, desc: 'With a checked cloth.' },
  { id: 'swing', name: 'Swing', icon: '🎠', cost: 18, where: 'out', r: 0.07, desc: 'It sways in the breeze.' },
  { id: 'birdbath', name: 'Bird bath', icon: '🐦', cost: 12, where: 'out', r: 0.04, desc: 'Birds love a splash.' },
  { id: 'well', name: 'Wishing well', icon: '🪣', cost: 25, where: 'out', r: 0.06, desc: 'Make a wish.' },
  { id: 'arch', name: 'Flower arch', icon: '💐', cost: 16, where: 'out', r: 0.06, desc: 'Walk under the flowers.' },
  { id: 'pond', name: 'Lily pond', icon: '🪷', cost: 22, where: 'out', r: 0.09, desc: 'Lily pads and a tiny frog-sized hush.' },
  { id: 'tree', name: 'Round tree', icon: '🌳', cost: 10, where: 'out', r: 0.06, desc: 'A puffy little tree.' },
  { id: 'blossom', name: 'Blossom tree', icon: '🌸', cost: 14, where: 'out', r: 0.06, desc: 'Pink and soft.' },
  { id: 'hammock', name: 'Hammock', icon: '🌙', cost: 20, where: 'out', r: 0.08, desc: 'For the laziest afternoons (and naps).', seats: [{ dx: 0, dz: 0, h: 0.62 }], kind: 'bed' },
  { id: 'telescope', name: 'Telescope', icon: '🔭', cost: 20, where: 'out', r: 0.04, desc: 'For counting stars.' },
  { id: 'birdhouse', name: 'Birdhouse', icon: '🐤', cost: 8, where: 'out', r: 0.03, desc: 'A tiny house for tiny friends.' },
  { id: 'mushlamp', name: 'Mushroom lamp', icon: '🍄', cost: 9, where: 'both', r: 0.04, desc: 'A glowing toadstool. Indoors or out.' },
  { id: 'windmill', name: 'Windmill', icon: '🌬️', cost: 28, where: 'out', r: 0.06, desc: 'Its sails turn slowly.' },
  { id: 'campfire', name: 'Campfire', icon: '🔥', cost: 15, where: 'out', r: 0.05, desc: 'Cozy crackles and marshmallows.' },
  { id: 'rug', name: 'Round rug', icon: '🟪', cost: 5, where: 'both', r: 0.05, flat: true, desc: 'A soft rug, for the grass or the floor.' },
  { id: 'stars', name: 'Star lantern', icon: '⭐', cost: 15, where: 'both', r: 0.03, desc: 'A paper star that glows at night.' },
  { id: 'snowglobe', name: 'Giant snow globe', icon: '🔮', cost: 35, where: 'out', r: 0.07, desc: 'A little winter inside glass.' },
  // ---- furniture for inside the cottage ----
  { id: 'bed', name: 'Cozy bed', icon: '🛏️', cost: 20, where: 'in', r: 0.085, desc: 'Friends sleep here at night. Fits one sleepy witch.', seats: [{ dx: 0, dz: 0.1, h: 0.62 }], kind: 'bed', wall: true },
  { id: 'bunk', name: 'Bunk beds', icon: '🪜', cost: 32, where: 'in', r: 0.085, desc: 'Two beds, one on top. Sleepovers!', seats: [{ dx: 0, dz: 0.15, h: 0.55 }, { dx: 0, dz: 0.15, h: 1.75 }], kind: 'bed', wall: true },
  { id: 'sofa', name: 'Squishy sofa', icon: '🛋️', cost: 22, where: 'in', r: 0.08, desc: 'Room for two, plus cushions.', seats: [{ dx: -0.42, dz: 0.08, h: 0.58 }, { dx: 0.42, dz: 0.08, h: 0.58 }], kind: 'sit' },
  { id: 'armchair', name: 'Armchair', icon: '💺', cost: 14, where: 'in', r: 0.055, desc: 'The comfiest seat in the house.', seats: [{ dx: 0, dz: 0.08, h: 0.58 }], kind: 'sit' },
  { id: 'table', name: 'Tea table', icon: '🫖', cost: 12, where: 'both', r: 0.06, desc: 'A round table with a teapot.' },
  { id: 'chair', name: 'Little chair', icon: '🪑', cost: 6, where: 'both', r: 0.04, desc: 'Pull it up to the tea table.', seats: [{ dx: 0, dz: 0.04, h: 0.5 }], kind: 'sit' },
  { id: 'beanbag', name: 'Beanbag', icon: '🫘', cost: 10, where: 'in', r: 0.05, desc: 'Flump!', seats: [{ dx: 0, dz: 0.05, h: 0.4 }], kind: 'sit' },
  { id: 'bookshelf', name: 'Bookshelf', icon: '📚', cost: 16, where: 'in', r: 0.065, desc: 'Spellbooks, storybooks, a book about moss.', wall: true },
  { id: 'fireplace', name: 'Fireplace', icon: '🔥', cost: 28, where: 'in', r: 0.075, desc: 'Crackly and warm. Everyone gathers round.', wall: true },
  { id: 'cauldron', name: 'Cauldron', icon: '🧪', cost: 18, where: 'both', r: 0.05, desc: 'It bubbles. Nobody knows what with.' },
  { id: 'potions', name: 'Potion shelf', icon: '⚗️', cost: 15, where: 'in', r: 0.055, desc: 'Glowing bottles in every colour.', wall: true },
  { id: 'piano', name: 'Little piano', icon: '🎹', cost: 30, where: 'in', r: 0.075, desc: 'Plinky and sweet.', wall: true },
  { id: 'dresser', name: 'Dresser & mirror', icon: '🪞', cost: 14, where: 'in', r: 0.06, desc: 'For checking your hat is on straight.', wall: true },
  { id: 'toychest', name: 'Toy chest', icon: '🧸', cost: 10, where: 'in', r: 0.05, desc: 'Full of very important toys.' },
  { id: 'desk', name: 'Writing desk', icon: '✒️', cost: 14, where: 'in', r: 0.065, desc: 'For diaries and letters.', wall: true },
  { id: 'floorlamp', name: 'Floor lamp', icon: '💡', cost: 9, where: 'in', r: 0.035, desc: 'A warm glow for reading.' },
  { id: 'plantpot', name: 'Potted plant', icon: '🪴', cost: 6, where: 'both', r: 0.035, desc: 'A leafy friend that never complains.' },
  { id: 'clock', name: 'Grandfather clock', icon: '🕰️', cost: 20, where: 'in', r: 0.045, desc: 'Tick… tock… (it never rushes anyone).', wall: true },
  { id: 'aquarium', name: 'Fish tank', icon: '🐠', cost: 24, where: 'in', r: 0.065, desc: 'Two tiny fish called Bloop and Blip.', wall: true },
  { id: 'cushions', name: 'Floor cushions', icon: '🟣', cost: 8, where: 'both', r: 0.05, desc: 'A little heap of pillows.', seats: [{ dx: -0.2, dz: 0.05, h: 0.22 }, { dx: 0.22, dz: 0, h: 0.22 }], kind: 'sit' },
];
for (const d of DECOR) d.r *= d.where === 'in' ? 1.3 : 1.2;   // everything is built a size up on the big island
export const HOUSE_EXTRAS = [
  { id: 'windowbox', name: 'Window boxes', icon: '🌼', cost: 8 },
  { id: 'lantern', name: 'Porch lanterns', icon: '🏮', cost: 10 },
  { id: 'awning', name: 'Striped awning', icon: '⛱️', cost: 10 },
  { id: 'mat', name: 'Welcome mat', icon: '🟫', cost: 4 },
  { id: 'vane', name: 'Star weathervane', icon: '🌟', cost: 12 },
  { id: 'ivy', name: 'Climbing ivy', icon: '🌿', cost: 10 },
  { id: 'fairy', name: 'Fairy lights', icon: '✨', cost: 15 },
  { id: 'path', name: 'Stepping stones', icon: '🪨', cost: 6 },
  { id: 'chandelier', name: 'Star chandelier', icon: '💫', cost: 18 },
  { id: 'wallpaper', name: 'Starry wallpaper', icon: '🌌', cost: 12 },
];
const PARTS = [['wall', 'Outside walls'], ['roof', 'Roof'], ['door', 'Door & trim'], ['inner', 'Inside walls'], ['floor', 'Floor']];
const HOUSE_DEFAULT = { wall: '#fff1dc', roof: '#7a3f62', door: '#9fe3c8', inner: '#ffe39b', floor: '#8a5f4e' };

/** Builders for decor added by other modules (hobby objects…): (group, u, rec) => void. */
export const DECOR_BUILDERS = {};
export function buildDecor(id, rec = {}) {
  const g = new THREE.Group(); const u = { glow: [], spin: [], sway: [] };
  switch (id) {
    case 'plot': {
      const outer = g; const inner = new THREE.Group(); inner.scale.setScalar(1.45); outer.add(inner);
      // a raised bed: plank frame, dark soil, three furrows, a little seed-packet marker
      inner.add(at(box(2.0, 0.2, 1.5, '#a87a58'), 0, 0.1, 0));
      inner.add(at(box(1.84, 0.06, 1.34, '#5e3f33', 0), 0, 0.2, 0));
      for (let i = -1; i <= 1; i++) inner.add(at(box(1.7, 0.07, 0.2, '#6f4b3c', 0), 0, 0.24, i * 0.42));
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) inner.add(at(box(0.16, 0.3, 0.16, '#8a5f4e', 0.015), cx * 0.96, 0.15, cz * 0.71));
      const stake = at(box(0.05, 0.5, 0.05, '#c9a27a', 0.01), 0.92, 0.35, 0.78); inner.add(stake);
      const tag = at(box(0.26, 0.18, 0.03, '#fff1dc', 0.012), 0.92, 0.62, 0.8); inner.add(tag); u.tag = tag;
      const plants = new THREE.Group(); inner.add(plants); u.plants = plants; break;
    }
    case 'flowerbed': {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.add(at(M(new THREE.IcosahedronGeometry(0.14, 0), '#d8cfe6', 0.02), Math.cos(a) * 0.6, 0.08, Math.sin(a) * 0.45)); }
      g.add(at(cyl(0.58, 0.6, 0.1, '#7a5a4e', 16, 0), 0, 0.05, 0)).children.at(-1).scale.z = 0.78;
      const cols = ['#ffb3c7', '#ffe39b', '#c9b0f0', '#ffc3a0', '#fff1dc'];
      for (let i = 0; i < 11; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 0.45; g.add(at(cyl(0.015, 0.015, 0.3, '#5f9a83', 5, 0), Math.cos(a) * r, 0.2, Math.sin(a) * r * 0.78)); g.add(at(ball(0.08, cols[i % 5], 0.015), Math.cos(a) * r, 0.36, Math.sin(a) * r * 0.78)); }
      break;
    }
    case 'fountain': {
      g.add(at(cyl(0.85, 0.9, 0.32, '#d8cfe6'), 0, 0.16, 0));
      const water = at(new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.04, 24), toon('#8fd3ff', { emissive: '#2a6a8a', emissiveIntensity: 0.25 })), 0, 0.31, 0); g.add(water);
      g.add(at(cyl(0.14, 0.18, 0.7, '#d8cfe6'), 0, 0.6, 0));
      g.add(at(cyl(0.4, 0.16, 0.14, '#d8cfe6'), 0, 0.95, 0));
      g.add(at(cyl(0.34, 0.34, 0.03, '#8fd3ff', 24, 0), 0, 1.02, 0));
      g.add(at(ball(0.12, '#ffe39b'), 0, 1.15, 0));
      const ripple = at(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 30), new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.6 })), 0, 0.34, 0); ripple.rotation.x = Math.PI / 2; g.add(ripple); u.ripple = ripple;
      u.spout = { y: 1.2 }; break;
    }
    case 'bench': {
      g.add(at(box(1.2, 0.08, 0.36, '#b57a5a'), 0, 0.38, 0)); g.add(at(box(1.2, 0.3, 0.06, '#b57a5a'), 0, 0.58, -0.17));
      for (const s of [-1, 1]) { g.add(at(box(0.08, 0.38, 0.3, '#5b3a4a'), s * 0.5, 0.19, 0)); }
      break;
    }
    case 'lamp': {
      g.add(at(cyl(0.05, 0.07, 1.5, '#3f3a6e', 8), 0, 0.75, 0)); g.add(at(cyl(0.16, 0.12, 0.08, '#3f3a6e', 8), 0, 1.52, 0));
      const bulb = at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), toon('#fff1b8', { emissive: '#ffcf6b', emissiveIntensity: 0.3 })), 0, 1.68, 0); outline(bulb, 0.02); g.add(bulb); u.glow.push(bulb);
      g.add(at(M(new THREE.ConeGeometry(0.2, 0.18, 8), '#3f3a6e'), 0, 1.86, 0)); u.light = { y: 1.68 }; break;
    }
    case 'fence': {
      for (let i = -2; i <= 2; i++) { const p = at(box(0.1, 0.55, 0.06, '#fff6ea', 0.02), i * 0.28, 0.27, 0); g.add(p); g.add(at(M(new THREE.ConeGeometry(0.07, 0.12, 4), '#fff6ea', 0.02), i * 0.28, 0.6, 0)); }
      for (const y of [0.18, 0.4]) g.add(at(box(1.3, 0.06, 0.04, '#fff6ea', 0.02), 0, y, -0.04));
      break;
    }
    case 'mailbox': {
      g.add(at(box(0.08, 0.8, 0.08, '#8a5f4e'), 0, 0.4, 0));
      const b = at(M(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 14, 1, false, 0, Math.PI), '#ff9fb5'), 0, 0.88, 0); b.rotation.z = Math.PI / 2; g.add(b);
      g.add(at(box(0.42, 0.12, 0.34, '#ff9fb5'), 0, 0.82, 0)); g.add(at(box(0.03, 0.16, 0.08, '#ffe39b', 0.01), 0.18, 1.02, 0)); break;
    }
    case 'picnic': {
      g.add(at(box(1.1, 0.07, 0.7, '#fff1dc'), 0, 0.5, 0));
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) if ((i + k) % 2 === 0) g.add(at(box(0.27, 0.075, 0.23, '#ff9fb5', 0), -0.41 + i * 0.275, 0.505, -0.23 + k * 0.23));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(box(0.06, 0.48, 0.06, '#b57a5a'), sx * 0.45, 0.24, sz * 0.27));
      for (const sz of [-1, 1]) g.add(at(box(1.1, 0.06, 0.2, '#b57a5a'), 0, 0.27, sz * 0.55));
      g.add(at(ball(0.09, '#ff6a5a'), 0.2, 0.6, 0)); g.add(at(cyl(0.1, 0.08, 0.14, '#ffe39b', 10), -0.2, 0.61, 0.05)); break;
    }
    case 'swing': {
      for (const s of [-1, 1]) { const l1 = at(cyl(0.04, 0.05, 1.8, '#b57a5a', 6), s * 0.6, 0.85, 0.25); l1.rotation.x = 0.28; g.add(l1); const l2 = at(cyl(0.04, 0.05, 1.8, '#b57a5a', 6), s * 0.6, 0.85, -0.25); l2.rotation.x = -0.28; g.add(l2); }
      const top = at(cyl(0.05, 0.05, 1.3, '#b57a5a', 6), 0, 1.72, 0); top.rotation.z = Math.PI / 2; g.add(top);
      const seat = new THREE.Group(); seat.position.y = 1.7; g.add(seat); u.sway.push(seat);
      for (const s of [-1, 1]) seat.add(at(cyl(0.012, 0.012, 1.25, '#fff1dc', 4, 0), s * 0.25, -0.62, 0));
      seat.add(at(box(0.6, 0.06, 0.25, '#ffb3c7'), 0, -1.25, 0)); break;
    }
    case 'birdbath': {
      g.add(at(cyl(0.1, 0.16, 0.6, '#d8cfe6', 10), 0, 0.3, 0)); g.add(at(cyl(0.38, 0.15, 0.16, '#d8cfe6', 16), 0, 0.68, 0));
      g.add(at(cyl(0.33, 0.33, 0.02, '#8fd3ff', 16, 0), 0, 0.75, 0)); g.add(at(ball(0.08, '#ffc3a0', 0.015), 0.22, 0.82, 0)); break;
    }
    case 'well': {
      g.add(at(cyl(0.5, 0.52, 0.55, '#c9b8d8', 14), 0, 0.27, 0)); g.add(at(cyl(0.42, 0.42, 0.03, '#3a6a8a', 14, 0), 0, 0.5, 0));
      for (const s of [-1, 1]) g.add(at(box(0.07, 0.9, 0.07, '#8a5f4e'), s * 0.45, 0.95, 0));
      const roof = at(M(new THREE.ConeGeometry(0.75, 0.45, 4), '#7a3f62'), 0, 1.55, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
      const bucket = at(cyl(0.1, 0.08, 0.14, '#b57a5a', 8), 0, 0.95, 0); g.add(bucket); u.sway.push(bucket); break;
    }
    case 'arch': {
      const a = at(M(new THREE.TorusGeometry(0.75, 0.06, 6, 20, Math.PI), '#8a6a7e'), 0, 0.4, 0); g.add(a);
      for (const s of [-1, 1]) g.add(at(cyl(0.06, 0.06, 0.4, '#8a6a7e', 6), s * 0.75, 0.2, 0));
      const cols = ['#ffb3c7', '#ffe39b', '#c9b0f0', '#fff1dc'];
      for (let k = 0; k < 13; k++) { const t = (k / 12) * Math.PI; g.add(at(ball(0.1, cols[k % 4], 0.015), Math.cos(t) * 0.75, 0.4 + Math.sin(t) * 0.75, 0.05)); }
      break;
    }
    case 'pond': {
      const w = at(new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), toon('#7fb8d8', { emissive: '#1a4a6a', emissiveIntensity: 0.2 })), 0, 0.02, 0); w.rotation.x = -Math.PI / 2; w.scale.set(1, 0.75, 1); g.add(w);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.add(at(M(new THREE.IcosahedronGeometry(0.11, 0), '#d8cfe6', 0.015), Math.cos(a) * 0.8, 0.05, Math.sin(a) * 0.6)); }
      for (const [x, z] of [[-0.25, 0.1], [0.2, -0.15], [0.3, 0.2]]) { const p = at(new THREE.Mesh(new THREE.CircleGeometry(0.15, 12, 0.4, TAU - 0.4), toon('#7fbf9a')), x, 0.035, z); p.rotation.x = -Math.PI / 2; g.add(p); }
      g.add(at(ball(0.06, '#ffb3c7', 0.01), 0.2, 0.08, -0.15)); break;
    }
    case 'tree': case 'blossom': {
      const pink = id === 'blossom';
      g.add(at(cyl(0.1, 0.16, 1.0, '#8a5f4e', 8), 0, 0.5, 0));
      for (const [x, y, z, r] of [[0, 1.35, 0, 0.6], [0.35, 1.15, 0.1, 0.4], [-0.35, 1.2, -0.05, 0.42], [0, 1.75, 0, 0.38]]) g.add(at(ball(r, pink ? (r > 0.5 ? '#ffc6d8' : '#ffb3c7') : (r > 0.5 ? '#7cc08a' : '#8fd6a8')), x, y, z));
      if (pink) u.petals = true; break;
    }
    case 'hammock': {
      for (const s of [-1, 1]) g.add(at(cyl(0.06, 0.07, 1.1, '#8a5f4e', 6), s * 0.75, 0.55, 0));
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(-0.72 + t * 1.44, 0.85 - Math.sin(t * Math.PI) * 0.35, 0)); }
      const cloth = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.13, 6), toon('#c9b0f0')); cloth.scale.z = 1.8; outline(cloth, 0.02); g.add(cloth); u.sway.push(cloth); break;
    }
    case 'telescope': {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; const l = at(cyl(0.025, 0.03, 0.8, '#8a5f4e', 5), Math.cos(a) * 0.18, 0.38, Math.sin(a) * 0.18); l.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(l); }
      const tube = at(cyl(0.09, 0.13, 0.8, '#3f3a6e', 12), 0, 0.85, 0); tube.rotation.z = 0.9; g.add(tube); g.add(at(ball(0.06, '#ffe39b', 0.01), -0.32, 1.08, 0)); break;
    }
    case 'birdhouse': {
      g.add(at(box(0.07, 1.0, 0.07, '#8a5f4e'), 0, 0.5, 0)); g.add(at(box(0.32, 0.32, 0.3, '#ffc3a0'), 0, 1.15, 0));
      const r = at(M(new THREE.ConeGeometry(0.3, 0.22, 4), '#7a3f62'), 0, 1.42, 0); r.rotation.y = Math.PI / 4; g.add(r);
      g.add(at(cyl(0.05, 0.05, 0.02, '#2b1d33', 10, 0), 0, 1.18, 0.16)).children.at(-1).rotation.x = Math.PI / 2; break;
    }
    case 'mushlamp': {
      g.add(at(cyl(0.1, 0.13, 0.45, '#fff1dc', 10), 0, 0.22, 0));
      const cap = at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10, 0, TAU, 0, Math.PI / 2), toon('#c9b0f0', { emissive: '#8a5ad8', emissiveIntensity: 0.3 })), 0, 0.42, 0); cap.scale.y = 0.75; outline(cap, 0.025); g.add(cap); u.glow.push(cap);
      for (let i = 0; i < 4; i++) { const a = i * 1.7; g.add(at(ball(0.05, '#fff6ea', 0), Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2)); }
      u.light = { y: 0.5 }; break;
    }
    case 'windmill': {
      g.add(at(cyl(0.3, 0.45, 1.5, '#fff1dc', 8), 0, 0.75, 0));
      g.add(at(M(new THREE.ConeGeometry(0.4, 0.45, 8), '#7a3f62'), 0, 1.72, 0));
      const hub = new THREE.Group(); hub.position.set(0, 1.4, 0.38); g.add(hub); u.spin.push(hub);
      for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = (i / 4) * TAU; hub.add(b); b.add(at(box(0.16, 0.8, 0.03, '#ffe39b', 0.015), 0, 0.45, 0)); }
      g.add(at(box(0.22, 0.34, 0.04, '#8a5f4e', 0.015), 0, 0.17, 0.4)); break;
    }
    case 'campfire': {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.add(at(M(new THREE.IcosahedronGeometry(0.1, 0), '#a89ab8', 0.015), Math.cos(a) * 0.36, 0.06, Math.sin(a) * 0.36)); }
      for (let i = 0; i < 3; i++) { const l = at(cyl(0.05, 0.05, 0.6, '#8a5f4e', 6), 0, 0.08, 0); l.rotation.set(Math.PI / 2, 0, (i / 3) * Math.PI); g.add(l); }
      const fire = at(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 8), new THREE.MeshBasicMaterial({ color: '#ffb05a' })), 0, 0.3, 0); g.add(fire); u.flame = fire;
      g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), new THREE.MeshBasicMaterial({ color: '#ffe39b' })), 0, 0.24, 0.02));
      u.light = { y: 0.3, color: '#ffb05a' }; break;
    }
    case 'rug': {
      const r = at(M(new THREE.CylinderGeometry(0.65, 0.65, 0.03, 24), '#c9b0f0', 0.015), 0, 0.02, 0); r.scale.z = 0.7; g.add(r);
      const r2 = at(M(new THREE.CylinderGeometry(0.45, 0.45, 0.035, 24), '#ffb3c7', 0), 0, 0.025, 0); r2.scale.z = 0.7; g.add(r2); break;
    }
    case 'stars': {
      g.add(at(cyl(0.03, 0.03, 1.4, '#8a5f4e', 5), 0, 0.7, 0));
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.12 : 0.28, a = Math.PI / 2 + (i / 10) * TAU; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      const st = at(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), toon('#ffe39b', { emissive: '#ffcf6b', emissiveIntensity: 0.3 })), 0, 1.55, -0.06); outline(st, 0.02); g.add(st); u.glow.push(st); u.sway.push(st); u.light = { y: 1.55 }; break;
    }
    case 'snowglobe': {
      g.add(at(cyl(0.55, 0.62, 0.3, '#7a3f62', 18), 0, 0.15, 0));
      const glass = at(new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 16), new THREE.MeshToonMaterial({ color: '#dff4ff', transparent: true, opacity: 0.32 })), 0, 0.82, 0); g.add(glass);
      g.add(at(M(new THREE.ConeGeometry(0.2, 0.55, 7), '#6f9e8a', 0.015), 0, 0.6, 0)); g.add(at(ball(0.18, '#ffffff', 0.015), 0.22, 0.45, 0.1));
      u.snow = true; break;
    }
    // ---- furniture ----
    case 'bed': case 'bunk': {
      const bunk = id === 'bunk', blanket = rec.col || (bunk ? '#9fe3c8' : '#c9b0f0');
      const bedAt = (y0, col) => {
        g.add(at(box(1.3, 0.3, 2.0, '#b57a5a'), 0, y0 + 0.15, 0));
        g.add(at(box(1.2, 0.2, 1.9, '#fff6ea', 0.02), 0, y0 + 0.4, 0));
        g.add(at(box(1.26, 0.12, 1.2, col, 0.02), 0, y0 + 0.52, 0.32));
        for (let k = 0; k < 3; k++) g.add(at(box(1.27, 0.125, 0.12, '#fff1dc', 0), 0, y0 + 0.525, -0.1 + k * 0.38));
        const pil = at(box(0.8, 0.18, 0.42, '#fff1dc', 0.02), 0, y0 + 0.58, -0.68); pil.rotation.x = -0.15; g.add(pil);
      };
      bedAt(0, blanket);
      g.add(at(box(1.42, 1.1, 0.14, '#8a5f4e'), 0, 0.55, -1.02)); g.add(at(ball(0.13, '#ffe39b', 0.015), 0, 1.15, -1.02));
      g.add(at(box(1.42, 0.55, 0.14, '#8a5f4e'), 0, 0.28, 1.02));
      if (bunk) {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(box(0.12, 2.3, 0.12, '#8a5f4e'), sx * 0.66, 1.15, sz * 0.98));
        bedAt(1.2, '#ffb3c7');
        for (let k = 0; k < 4; k++) g.add(at(box(0.5, 0.06, 0.06, '#d6a07a', 0.012), 0.78, 0.4 + k * 0.4, 0.75));
        for (const s of [-1, 1]) g.add(at(box(0.06, 1.7, 0.06, '#d6a07a', 0.012), 0.78 + s * 0.22, 0.9, 0.75));
      }
      break;
    }
    case 'sofa': {
      const c = rec.col || '#ffb3c7';
      g.add(at(box(1.9, 0.36, 0.85, '#d98aa5'), 0, 0.22, 0));
      for (const s of [-1, 1]) g.add(at(box(0.86, 0.2, 0.72, c, 0.02), s * 0.44, 0.48, 0.05));
      g.add(at(box(1.9, 0.75, 0.24, c), 0, 0.68, -0.32));
      for (const s of [-1, 1]) { g.add(at(box(0.24, 0.62, 0.85, '#d98aa5'), s * 0.95, 0.42, 0)); g.add(at(cyl(0.06, 0.05, 0.12, '#8a5f4e', 6, 0), s * 0.8, 0.04, 0.3)); }
      const p = at(box(0.42, 0.42, 0.14, '#fff1dc', 0.015), -0.62, 0.78, -0.16); p.rotation.set(-0.2, 0.3, 0.2); g.add(p);
      break;
    }
    case 'armchair': {
      g.add(at(box(1.0, 0.36, 0.85, '#7fb8a5'), 0, 0.22, 0)); g.add(at(box(0.62, 0.2, 0.72, '#9fe3c8', 0.02), 0, 0.48, 0.05));
      g.add(at(box(1.0, 0.85, 0.22, '#9fe3c8'), 0, 0.72, -0.32));
      for (const s of [-1, 1]) g.add(at(box(0.2, 0.6, 0.85, '#7fb8a5'), s * 0.42, 0.42, 0));
      break;
    }
    case 'table': {
      g.add(at(cyl(0.72, 0.72, 0.08, '#d6a07a', 20), 0, 0.72, 0)); g.add(at(cyl(0.74, 0.74, 0.03, '#fff1dc', 20, 0), 0, 0.775, 0));
      g.add(at(cyl(0.08, 0.12, 0.7, '#8a5f4e', 8), 0, 0.35, 0)); g.add(at(cyl(0.35, 0.35, 0.06, '#8a5f4e', 12), 0, 0.03, 0));
      g.add(at(ball(0.17, '#9fe3c8', 0.015), 0.1, 0.94, 0)); g.add(at(cyl(0.03, 0.02, 0.18, '#9fe3c8', 6, 0), 0.32, 0.95, 0)).children.at(-1).rotation.z = -0.9;
      for (const [x, z] of [[-0.35, 0.2], [-0.2, -0.35]]) { g.add(at(cyl(0.08, 0.06, 0.1, '#fff6ea', 10, 0.012), x, 0.84, z)); }
      break;
    }
    case 'chair': {
      g.add(at(box(0.6, 0.08, 0.6, '#d6a07a'), 0, 0.46, 0)); g.add(at(box(0.5, 0.06, 0.5, '#ffb3c7', 0), 0, 0.51, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(box(0.07, 0.46, 0.07, '#8a5f4e', 0.012), sx * 0.24, 0.23, sz * 0.24));
      g.add(at(box(0.6, 0.62, 0.07, '#d6a07a'), 0, 0.8, -0.27));
      break;
    }
    case 'beanbag': {
      const b = at(ball(0.6, rec.col || '#ffc3a0'), 0, 0.3, 0); b.scale.set(1, 0.55, 1); g.add(b);
      const b2 = at(ball(0.42, rec.col || '#ffc3a0', 0.02), 0, 0.55, -0.3); b2.scale.set(1.1, 0.7, 0.7); g.add(b2);
      break;
    }
    case 'bookshelf': {
      g.add(at(box(1.3, 2.1, 0.45, '#8a5f4e'), 0, 1.05, 0));
      const cols = ['#ff9fb5', '#9fe3c8', '#ffe39b', '#c9b0f0', '#ffc3a0', '#7a8ad8', '#fff1dc'];
      for (let s = 0; s < 4; s++) {
        const y = 0.12 + s * 0.5; g.add(at(box(1.2, 0.05, 0.4, '#6a4a3e', 0), 0, y, 0.04));
        let x = -0.55; while (x < 0.5) { const w = rand(0.07, 0.13), h = rand(0.28, 0.4); const b = at(box(w, h, 0.3, pick(cols), 0.008), x + w / 2, y + 0.03 + h / 2, 0.06); if (chance(0.15)) b.rotation.z = 0.25; g.add(b); x += w + 0.01; }
      }
      break;
    }
    case 'fireplace': {
      g.add(at(box(1.7, 1.6, 0.55, '#c9b8d8'), 0, 0.8, 0));
      g.add(at(box(0.9, 0.85, 0.1, '#2b1d33', 0), 0, 0.45, 0.25));
      g.add(at(box(1.95, 0.14, 0.7, '#8a5f4e'), 0, 1.62, 0.05));
      for (let i = 0; i < 6; i++) g.add(at(box(0.32, 0.18, 0.04, '#b8a8c8', 0), -0.65 + (i % 3) * 0.65, 0.2 + Math.floor(i / 3) * 1.15, 0.29));
      for (let i = 0; i < 2; i++) { const l = at(cyl(0.06, 0.06, 0.6, '#8a5f4e', 6, 0.012), 0, 0.1, 0.25); l.rotation.set(0, 0.5 - i, Math.PI / 2); g.add(l); }
      const fire = at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), new THREE.MeshBasicMaterial({ color: '#ffb05a' })), 0, 0.38, 0.27); g.add(fire); u.flame = fire;
      g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), new THREE.MeshBasicMaterial({ color: '#ffe39b' })), 0, 0.3, 0.3));
      g.add(at(ball(0.12, '#9fe3c8', 0.012), -0.6, 1.8, 0.1)); g.add(at(cyl(0.08, 0.1, 0.3, '#ffb3c7', 8, 0.012), 0.6, 1.84, 0.1));
      u.light = { y: 0.4, color: '#ffb05a', z: 0.02 }; break;
    }
    case 'cauldron': {
      const pot = at(new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12, 0, TAU, Math.PI * 0.25, Math.PI * 0.75), toon('#3f3a6e', { side: THREE.DoubleSide })), 0, 0.5, 0); outline(pot, 0.03); g.add(pot);
      const brew = at(new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: '#9fe3a8' })), 0, 0.84, 0); brew.rotation.x = -Math.PI / 2; g.add(brew);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; g.add(at(cyl(0.05, 0.04, 0.2, '#3f3a6e', 6, 0.012), Math.cos(a) * 0.3, 0.08, Math.sin(a) * 0.3)); }
      u.bubble = { y: 0.86, color: '#bff5c8' }; break;
    }
    case 'potions': {
      g.add(at(box(1.1, 1.5, 0.35, '#8a5f4e'), 0, 0.75, 0));
      const cols = ['#ff9fb5', '#9fe3c8', '#ffe39b', '#c9b0f0', '#8fd3ff'];
      for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) {
        const c = cols[(s * 4 + k) % 5], x = -0.38 + k * 0.25, y = 0.2 + s * 0.48;
        const b = at(glowM(new THREE.SphereGeometry(0.09, 10, 8), c), x, y + 0.09, 0.12); g.add(b); u.glow.push(b);
        g.add(at(cyl(0.03, 0.03, 0.08, c, 6, 0), x, y + 0.2, 0.12));
      }
      break;
    }
    case 'piano': {
      g.add(at(box(1.7, 1.25, 0.6, '#3f3a6e'), 0, 0.82, -0.05)); g.add(at(box(1.7, 0.12, 0.42, '#3f3a6e'), 0, 0.72, 0.42));
      g.add(at(box(1.55, 0.05, 0.3, '#fff6ea', 0), 0, 0.8, 0.44));
      for (let k = 0; k < 10; k++) if (k % 7 !== 2 && k % 7 !== 6) g.add(at(box(0.06, 0.04, 0.16, '#2b1d33', 0), -0.68 + k * 0.15 + 0.075, 0.84, 0.38));
      for (const s of [-1, 1]) g.add(at(box(0.1, 0.7, 0.1, '#3f3a6e'), s * 0.78, 0.35, 0.55));
      g.add(at(cyl(0.12, 0.12, 0.05, '#ffe39b', 10, 0.01), 0.5, 1.48, -0.05)); g.add(at(box(0.4, 0.28, 0.04, '#fff1dc', 0.01), -0.2, 1.36, 0.1)).children.at(-1).rotation.x = -0.3;
      break;
    }
    case 'dresser': {
      g.add(at(box(1.2, 0.95, 0.5, '#d6a07a'), 0, 0.48, 0));
      for (let k = 0; k < 3; k++) { g.add(at(box(1.05, 0.24, 0.04, '#e8b88e', 0), 0, 0.2 + k * 0.29, 0.26)); g.add(at(ball(0.04, '#ffe39b', 0), 0, 0.2 + k * 0.29, 0.29)); }
      const fr = at(M(new THREE.TorusGeometry(0.34, 0.05, 6, 24), '#d6a07a', 0.012), 0, 1.38, -0.12); fr.scale.y = 1.25; g.add(fr);
      const gl = at(new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: '#cfe8f5' })), 0, 1.38, -0.11); gl.scale.y = 1.25; g.add(gl);
      break;
    }
    case 'toychest': {
      g.add(at(box(1.0, 0.55, 0.6, '#ffc3a0'), 0, 0.28, 0)); const lid = at(box(1.04, 0.12, 0.64, '#ff9fb5'), 0, 0.6, -0.05); lid.rotation.x = -0.35; g.add(lid);
      g.add(at(ball(0.18, '#c9b0f0', 0.015), -0.2, 0.62, 0.05)); g.add(at(ball(0.13, '#ffe39b', 0.015), 0.25, 0.6, 0.1));
      g.add(at(box(0.2, 0.2, 0.03, '#ffe39b', 0.01), 0, 0.3, 0.31)).children.at(-1).rotation.z = Math.PI / 4;
      break;
    }
    case 'desk': {
      g.add(at(box(1.4, 0.08, 0.7, '#d6a07a'), 0, 0.75, 0));
      for (const sx of [-1, 1]) g.add(at(box(0.36, 0.72, 0.62, '#b57a5a'), sx * 0.5, 0.36, 0));
      g.add(at(box(0.5, 0.05, 0.36, '#fff6ea', 0.01), -0.1, 0.81, 0.1)); g.add(at(cyl(0.015, 0.015, 0.3, '#3f3a6e', 4, 0), 0.25, 0.86, 0.1)).children.at(-1).rotation.z = 1.1;
      const lamp = at(glowM(new THREE.SphereGeometry(0.12, 10, 8), '#fff1b8', '#ffcf6b'), 0.48, 1.15, -0.1); g.add(lamp); u.glow.push(lamp);
      g.add(at(cyl(0.02, 0.03, 0.35, '#3f3a6e', 5, 0), 0.48, 0.96, -0.1));
      break;
    }
    case 'floorlamp': {
      g.add(at(cyl(0.22, 0.26, 0.06, '#3f3a6e', 10), 0, 0.03, 0)); g.add(at(cyl(0.035, 0.035, 1.6, '#3f3a6e', 6), 0, 0.82, 0));
      const sh = at(glowM(new THREE.CylinderGeometry(0.2, 0.36, 0.38, 12, 1, true), '#ffe39b', '#ffcf6b'), 0, 1.72, 0); sh.material.side = THREE.DoubleSide; g.add(sh); u.glow.push(sh); u.light = { y: 1.6 };
      break;
    }
    case 'plantpot': {
      g.add(at(cyl(0.26, 0.2, 0.4, '#e8946c', 12), 0, 0.2, 0)); g.add(at(cyl(0.24, 0.24, 0.03, '#6a4a3e', 12, 0), 0, 0.4, 0));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const lf = at(ball(0.16, i % 2 ? '#7cc08a' : '#8fd6a8', 0.012), Math.cos(a) * 0.15, 0.62 + (i % 3) * 0.12, Math.sin(a) * 0.15); lf.scale.set(0.7, 1.3, 0.5); lf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(lf); }
      break;
    }
    case 'clock': {
      g.add(at(box(0.62, 2.1, 0.4, '#8a5f4e'), 0, 1.05, 0)); g.add(at(cyl(0.24, 0.24, 0.04, '#fff6ea', 18, 0.012), 0, 1.7, 0.21)).children.at(-1).rotation.x = Math.PI / 2;
      g.add(at(box(0.02, 0.16, 0.02, '#2b1d33', 0), 0, 1.75, 0.24)); g.add(at(box(0.12, 0.02, 0.02, '#2b1d33', 0), 0.05, 1.7, 0.24));
      g.add(at(box(0.4, 0.9, 0.03, '#c9a8b8', 0), 0, 0.85, 0.2));
      const pend = new THREE.Group(); pend.position.set(0, 1.25, 0.23); g.add(pend); u.pendulum = pend;
      pend.add(at(cyl(0.012, 0.012, 0.6, '#ffe39b', 4, 0), 0, -0.3, 0)); pend.add(at(cyl(0.1, 0.1, 0.03, '#ffe39b', 12, 0.01), 0, -0.62, 0)).children.at(-1).rotation.x = Math.PI / 2;
      break;
    }
    case 'aquarium': {
      g.add(at(box(1.3, 0.6, 0.6, '#8a5f4e'), 0, 0.3, 0));
      const tank = at(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.52), new THREE.MeshToonMaterial({ color: '#9fd8f0', transparent: true, opacity: 0.45 })), 0, 1.0, 0); g.add(tank);
      g.add(at(box(1.24, 0.06, 0.56, '#3f3a6e', 0.01), 0, 1.42, 0));
      g.add(at(box(1.18, 0.1, 0.5, '#ffe39b', 0), 0, 0.65, 0));
      for (let i = 0; i < 3; i++) g.add(at(cyl(0.02, 0.03, 0.4, '#5fae90', 5, 0), -0.4 + i * 0.15, 0.85, -0.1));
      const fish = []; for (const c of ['#ff9a4a', '#c9b0f0']) { const f = new THREE.Group(); f.add(at(ball(0.08, c, 0.01), 0, 0, 0)); const tail = at(M(new THREE.ConeGeometry(0.06, 0.1, 4), c, 0.01), -0.1, 0, 0); tail.rotation.z = Math.PI / 2; f.add(tail); f.children[0].scale.set(1.3, 1, 0.8); g.add(f); fish.push(f); }
      u.fish = fish; break;
    }
    case 'cushions': {
      for (const [x, z, c, r] of [[-0.2, 0.05, '#c9b0f0', 0], [0.22, 0, '#ffb3c7', 0.4], [0.02, -0.3, '#9fe3c8', -0.3]]) { const p = at(box(0.55, 0.18, 0.55, c, 0.02), x, 0.1, z); p.rotation.y = r; g.add(p); }
      g.add(at(box(0.4, 0.14, 0.4, '#ffe39b', 0.015), 0.05, 0.26, -0.25)).children.at(-1).rotation.y = 0.6;
      break;
    }
    default: { const b = DECOR_BUILDERS[id]; if (!b) return null; b(g, u, rec); }
  }
  g.userData.u = u;
  return g;
}

const defOf = (id) => DECOR.find((d) => d.id === id);
const fitsIn = (def) => def.where === 'in' || def.where === 'both';
const fitsOut = (def) => def.where === 'out' || def.where === 'both';
const insideRect = (x, y, m = 0) => x > RECT.x0 + m && x < RECT.x1 - m && y > RECT.y0 + m && y < RECT.y1 - m;
const nearRect = (x, y, m) => x > RECT.x0 - m && x < RECT.x1 + m && y > RECT.y0 - m && y < RECT.y1 + m;

export class Home {
  constructor(game) {
    this.g = game; game.home = this;
    const d = game.save.data;
    d.home ||= { bridge: false, house: { ...HOUSE_DEFAULT }, extras: [], owned: {}, placed: [], paints: [...FREE_PAINTS] };
    this.d = d.home;
    this.d.house = { ...HOUSE_DEFAULT, ...this.d.house };
    for (const c of FREE_PAINTS) if (!this.d.paints.includes(c)) this.d.paints.push(c);
    this.migrate();
    this.tab = 'decor'; this.placing = null; this.moving = false; this.visiting = false; this.inside = false; this.t = 0; this.fxT = 0; this.useT = 2;
    this.sitters = new Map();       // character -> { m, seat, until, kind }
    this.heading = new Map();       // character -> { m, seat, t }
    this.root = new THREE.Group(); this.root.position.set(HOME.x * W, 0, HOME.y * W);
    game.renderer.scene.add(this.root);
    this.buildIsland();
    this.decorGroup = new THREE.Group(); this.root.add(this.decorGroup);
    this.decorMeshes = [];
    if (this.d.bridge) this.open(true);
    this.rebuildDecor();
    (game.panels ||= {}).shop = (menu) => this.panel(menu);
    // HUD: go home / come back, and peek inside
    this.homeBtn = el('button', { class: 'icon-btn hud-home' + (this.d.bridge ? '' : ' hidden'), 'aria-label': 'Visit the home island', onclick: () => this.toggleVisit() }, '🏡');
    this.insideBtn = el('button', { class: 'icon-btn hud-inside hidden', 'aria-label': 'Peek inside the cottage', onclick: () => this.setInside(!this.inside) }, '🛋️');
    game.hud.append(this.homeBtn, this.insideBtn);
    this.banner = el('div', { class: 'place-banner hidden', role: 'status' });
    game.ui.root.append(this.banner);
    document.addEventListener('pointerdown', (e) => { if (e.target !== game.canvas || game.scene !== 'game') return; if (this.onTap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'home') { this.d.bridge ? this.toggleVisit(true) : game.pocketMenu?.show('shop'); return true; }
      if (cmd === 'inside' || cmd === 'house') { if (this.d.bridge) { if (!this.visiting) this.toggleVisit(true); this.setInside(true); } else game.pocketMenu?.show('shop'); return true; }
      if (cmd === 'shop') { game.pocketMenu?.show('shop'); return true; }
      if (cmd === 'sendhome' || cmd === 'tohome') { this.carryItems('home', arg); return true; }
      if (cmd === 'bringback' || cmd === 'tohollow') { this.carryItems('main', arg); return true; }
      if (cmd === 'movedecor' || cmd === 'rearrange') { this.startMoving(); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
  }

  /** Saves from the first (small) island: spread things out onto the big one, and keep them out of the new cottage. */
  migrate() {
    if ((this.d.v || 1) === 2) { this.migrateBigger(); return; }
    if ((this.d.v || 1) >= 2) return;
    for (const r of this.d.placed) {
      let x = HOME.x + (r.x - OLD_HOME.x) * 1.5, y = HOME.y + (r.y - OLD_HOME.y) * 1.5 + 0.12;
      for (let k = 0; k < 24 && (nearRect(x, y, 0.08) || Math.hypot(x - HOME.x, y - HOME.y) > HOME.r - 0.12); k++) {
        const a = (k / 24) * TAU + 1.2, rr = 0.55 + (k % 3) * 0.08; x = HOME.x + Math.cos(a) * rr; y = HOME.y + Math.sin(a) * rr;
      }
      r.x = +x.toFixed(3); r.y = +y.toFixed(3);
    }
    this.d.v = 3;
  }
  /** v2 → v3: the island and the cottage grew. Furniture stretches with the walls; garden things step out of the new walls. */
  migrateBigger() {
    const sx = HOUSE.hx / OLD_HOUSE.hx, sy = HOUSE.hy / OLD_HOUSE.hy;
    for (const r of this.d.placed) {
      if (Math.hypot(r.x - HOME.x, r.y - HOME.y) > HOME.r + 0.05) continue;   // things in the hollow or on other islands
      const dx = r.x - OLD_HOUSE.cx, dy = r.y - OLD_HOUSE.cy;
      if (Math.abs(dx) <= OLD_HOUSE.hx + 0.001 && Math.abs(dy) <= OLD_HOUSE.hy + 0.001) { r.x = HOUSE.cx + dx * sx; r.y = HOUSE.cy + dy * sy; }
      else {
        const def = defOf(r.id), pad = (def?.r || 0.08) * 0.85 + 0.04;
        if (nearRect(r.x, r.y, pad)) {
          const ex = Math.abs(r.x - HOUSE.cx) / HOUSE.hx, ey = Math.abs(r.y - HOUSE.cy) / HOUSE.hy;
          if (ex > ey) r.x = HOUSE.cx + Math.sign(r.x - HOUSE.cx || 1) * (HOUSE.hx + pad + 0.01);
          else r.y = HOUSE.cy + Math.sign(r.y - HOUSE.cy || 1) * (HOUSE.hy + pad + 0.01);
        }
      }
      r.x = +r.x.toFixed(3); r.y = +r.y.toFixed(3);
    }
    this.d.v = 3;
  }

  // ---------- island, bridge, house ----------
  buildIsland() {
    const R = HOME.r * W, g = this.root;
    this.topMat = new THREE.MeshToonMaterial({ map: canvasTex(this.g.renderer.arenaCanvas(this.g.arenaSkin || 'moss')), gradientMap: this.g.renderer.topMat.gradientMap });
    this.skin = this.g.arenaSkin || 'moss';
    const top = new THREE.Mesh(new THREE.CircleGeometry(R, 72), this.topMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.01; g.add(top);
    const prof = [[R + 0.05, 0], [R + 0.1, -0.3], [R * 0.9, -1.2], [R * 0.65, -2.6], [R * 0.35, -4.0], [0.01, -4.8]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
    g.add(M(new THREE.LatheGeometry(prof, 48), '#6f4a6e', 0.04));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 6, 96), new THREE.MeshBasicMaterial({ color: '#8fcbb3', fog: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; g.add(rim);
    this.rimGlow = new THREE.Mesh(new THREE.TorusGeometry(R, 0.4, 8, 96), new THREE.MeshBasicMaterial({ color: '#9fe3c8', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.rimGlow.rotation.x = Math.PI / 2; this.rimGlow.position.y = 0.08; g.add(this.rimGlow);
    // a lived-in border (kept clear where the bridge lands and in front of the cottage door)
    try { buildRimDecor(g, R, { seed: 21, avoid: [Math.atan2(-HOME.y, -HOME.x), Math.PI / 2], sign: false, lanterns: 2, trees: 4, waterfall: true, waterfallAt: Math.atan2(-HOME.y, -HOME.x) + 2.2, cliffDrop: 4.2, scale: 0.85 }); } catch (e) { console.warn('rim decor', e); }
    // wild flowers around the edge (kept clear of where the cottage stands)
    for (let i = 0; i < 26; i++) { const a = rand(TAU), r = R * (0.7 + rand(0.22)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (nearRect(HOME.x + x / W, HOME.y + z / W, 0.08)) continue; g.add(at(cyl(0.02, 0.02, 0.35, '#5f9a83', 5, 0), x, 0.17, z)); g.add(at(ball(0.1, pick(['#ffc3a0', '#ffb3c7', '#fff1dc', '#ffe39b', '#e6c9ff']), 0.012), x, 0.36, z)); }
    // before the bridge: a little signpost on the near edge so you wonder what's there
    this.sign = new THREE.Group(); this.sign.position.set(-DIR.x * R * 0.8, 0, -DIR.y * R * 0.8); g.add(this.sign);
    this.sign.add(at(box(0.1, 1.0, 0.1, '#8a5f4e'), 0, 0.5, 0)); this.sign.add(at(box(0.9, 0.5, 0.06, '#ffe39b'), 0, 0.95, 0));
    this.sign.rotation.y = Math.atan2(-DIR.x, -DIR.y);
    // bridge stubs on the main island
    this.stubs = new THREE.Group(); this.g.renderer.scene.add(this.stubs);
    const A = BRIDGE.a, perp = { x: -DIR.y, y: DIR.x };
    for (const s of [-1, 1]) this.stubs.add(at(cyl(0.09, 0.11, 0.9, '#8a5f4e', 8), (A.x + perp.x * BRIDGE.w * 1.4 * s) * W, 0.45, (A.y + perp.y * BRIDGE.w * 1.4 * s) * W));
  }
  bridgeHeight(t) { return 0.04 + Math.sin(t * Math.PI) * 0.4; }     // three units
  buildBridge() {
    const grp = new THREE.Group(); this.bridge = grp; this.g.renderer.scene.add(grp);
    const A = BRIDGE.a, B = BRIDGE.b, perp = { x: -DIR.y, y: DIR.x };
    const len = Math.hypot(B.x - A.x, B.y - A.y) * W, N = Math.round(len * 2.6), yaw = Math.atan2(B.x - A.x, B.y - A.y);
    const plankGeo = new THREE.BoxGeometry(BRIDGE.w * W * 2.3, 0.08, (len / N) * 0.82);
    const cols = ['#c98f6a', '#b57a5a', '#d6a07a'];
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, x = (A.x + (B.x - A.x) * t) * W, z = (A.y + (B.y - A.y) * t) * W;
      const p = new THREE.Mesh(plankGeo, toon(cols[i % 3])); outline(p, 0.02);
      p.position.set(x, this.bridgeHeight(t), z); p.rotation.y = yaw; p.rotation.x = -Math.cos(t * Math.PI) * 0.4 * Math.PI / len * 2.2;
      grp.add(p);
    }
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector3((A.x + (B.x - A.x) * t + perp.x * BRIDGE.w * 1.25 * s) * W, this.bridgeHeight(t) + 0.62 - Math.sin(t * Math.PI * 5) * 0.04, (A.y + (B.y - A.y) * t + perp.y * BRIDGE.w * 1.25 * s) * W)); }
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.035, 5), toon('#fff1dc')));
      for (const t of [0, 0.25, 0.5, 0.75, 1]) grp.add(at(cyl(0.06, 0.07, 0.72, '#8a5f4e', 6), (A.x + (B.x - A.x) * t + perp.x * BRIDGE.w * 1.25 * s) * W, this.bridgeHeight(t) + 0.3, (A.y + (B.y - A.y) * t + perp.y * BRIDGE.w * 1.25 * s) * W));
      for (const t of [0.25, 0.5, 0.75]) grp.add(at(ball(0.08, s > 0 ? '#ffb3c7' : '#ffe39b', 0.01), (A.x + (B.x - A.x) * t + perp.x * BRIDGE.w * 1.25 * s) * W, this.bridgeHeight(t) + 0.68, (A.y + (B.y - A.y) * t + perp.y * BRIDGE.w * 1.25 * s) * W));
    }
  }

  /** The cottage: floor, four walls (a doorway in the front), windows, gable roof, chimney. Units: three.js, origin = room centre. */
  buildHouse() {
    if (this.house) this.root.remove(this.house);
    const h = this.d.house, ex = new Set(this.d.extras);
    const g = new THREE.Group(); this.house = g; this.houseU = { glow: [], spin: [] };
    g.position.set((HOUSE.cx - HOME.x) * W, 0, (HOUSE.cy - HOME.y) * W);
    const Wd = HOUSE.hx * 2 * W, D = HOUSE.hy * 2 * W, H = HOUSE.H, t = HOUSE.t, dw = HOUSE.doorW * W, dh = HOUSE.doorH;
    const inner = ex.has('wallpaper') ? '#3f3a6e' : h.inner;
    // floor + foundation
    g.add(at(box(Wd + 0.5, 0.14, D + 0.5, '#d8cfe6', 0.03), 0, 0.03, 0));
    g.add(at(box(Wd - t, 0.04, D - t, h.floor, 0), 0, 0.11, 0));
    for (let k = 1; k < 9; k++) g.add(at(box(0.03, 0.045, D - t, shade(h.floor, -0.12), 0), -Wd / 2 + (k / 9) * Wd, 0.115, 0));
    const walls = new THREE.Group(), front = new THREE.Group(), skirt = new THREE.Group(), roofG = new THREE.Group();
    g.add(walls, front, skirt, roofG); this.front = front; this.skirt = skirt; this.roofG = roofG;
    // a wall slab: outside colour + a thin inside lining
    const slab = (grp, w, hh, d, x, y, z, inset) => { grp.add(at(box(w, hh, d, h.wall, 0.03), x, y, z)); if (inset) grp.add(at(box(inset.w, hh - 0.02, inset.d, inner, 0), x + inset.x, y, z + inset.z)); };
    slab(walls, Wd, H, t, 0, H / 2, -D / 2, { w: Wd - t * 2, d: 0.02, x: 0, z: t / 2 + 0.01 });
    for (const s of [-1, 1]) slab(walls, t, H, D, s * Wd / 2, H / 2, 0, { w: 0.02, d: D - t * 2, x: -s * (t / 2 + 0.01), z: 0 });
    // front wall with a doorway (full height normally; a low skirting when peeking inside)
    const side = (Wd - dw) / 2;
    for (const s of [-1, 1]) {
      slab(front, side, H, t, s * (dw / 2 + side / 2), H / 2, D / 2, { w: side - 0.02, d: 0.02, x: 0, z: -(t / 2 + 0.01) });
      skirt.add(at(box(side, 0.45, t, h.wall, 0.03), s * (dw / 2 + side / 2), 0.225, D / 2));
    }
    slab(front, dw, H - dh, t, 0, dh + (H - dh) / 2, D / 2);
    // door frame + an open door swung inward
    for (const s of [-1, 1]) front.add(at(box(0.12, dh, t + 0.08, h.door, 0.02), s * (dw / 2 + 0.04), dh / 2, D / 2));
    front.add(at(box(dw + 0.3, 0.14, t + 0.1, h.door, 0.02), 0, dh + 0.05, D / 2));
    const door = at(box(dw * 0.95, dh - 0.1, 0.08, h.door, 0.02), 0, 0, 0); const hinge = new THREE.Group(); hinge.position.set(-dw / 2, dh / 2, D / 2 - t / 2); hinge.rotation.y = 1.25; door.position.set(dw * 0.47, 0, 0); hinge.add(door); front.add(hinge);
    door.add(at(ball(0.06, '#ffe39b', 0.01), dw * 0.36, -0.05, 0.06));
    // windows: front pair, one each side, two at the back (glowing panes, cross frames)
    const win = (grp, x, y, z, ry) => {
      const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.y = ry; grp.add(w);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, t + 0.04), toon('#fff1b8', { emissive: '#ffcf6b', emissiveIntensity: 0.2 })); w.add(pane); this.houseU.glow.push(pane);
      for (const zz of [-(t / 2 + 0.03), t / 2 + 0.03]) { w.add(at(box(1.04, 0.1, 0.05, '#fff6ea', 0.012), 0, 0.5, zz)); w.add(at(box(1.04, 0.1, 0.05, '#fff6ea', 0.012), 0, -0.5, zz)); w.add(at(box(0.1, 1.0, 0.05, '#fff6ea', 0.012), -0.5, 0, zz)); w.add(at(box(0.1, 1.0, 0.05, '#fff6ea', 0.012), 0.5, 0, zz)); w.add(at(box(0.05, 0.9, 0.04, '#fff6ea', 0), 0, 0, zz)); w.add(at(box(0.9, 0.05, 0.04, '#fff6ea', 0), 0, 0, zz)); }
      return w;
    };
    const fx = dw / 2 + side / 2;
    for (const s of [-1, 1]) {
      win(front, s * fx, 2.0, D / 2, 0);
      win(walls, s * Wd / 2, 2.0, 0, Math.PI / 2);
      win(walls, s * Wd * 0.25, 2.2, -D / 2, 0);
      if (ex.has('windowbox')) { front.add(at(box(1.1, 0.2, 0.26, '#b57a5a'), s * fx, 1.42, D / 2 + 0.2)); for (let k = 0; k < 5; k++) front.add(at(ball(0.08, ['#ffb3c7', '#ffe39b', '#c9b0f0', '#ffc3a0', '#fff1dc'][k], 0.01), s * fx - 0.4 + k * 0.2, 1.56, D / 2 + 0.24)); }
    }
    // gable roof (ridge runs left-right), with eaves
    const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.45, 0); sh.lineTo(D / 2 + 0.45, 0); sh.lineTo(0, 2.6); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: Wd + 0.7, bevelEnabled: false }); rg.translate(0, 0, -(Wd + 0.7) / 2);
    const roof = new THREE.Mesh(rg, toon(h.roof)); outline(roof, 0.04); roof.rotation.y = Math.PI / 2; roof.position.y = H; roofG.add(roof);
    // shingle rows
    for (let k = 1; k < 5; k++) for (const s of [-1, 1]) { const y = H + (k / 5) * 2.6, z = s * (D / 2 + 0.45) * (1 - k / 5); const r = at(box(Wd + 0.72, 0.05, 0.08, shade(h.roof, -0.15), 0), 0, y + 0.03, z + s * 0.02); roofG.add(r); }
    roofG.add(at(box(0.55, 1.8, 0.55, '#c9a8b8'), Wd * 0.28, H + 1.6, -D * 0.18)); roofG.add(at(box(0.66, 0.12, 0.66, '#b8a8c8'), Wd * 0.28, H + 2.52, -D * 0.18));
    this.chimney = { x: HOUSE.cx + (Wd * 0.28) / W, y: HOUSE.cy - (D * 0.18) / W, z: (H + 2.6) / W };
    // a round attic window in the gable
    const att = at(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 18), toon('#fff1b8', { emissive: '#ffcf6b', emissiveIntensity: 0.2 })), 0, H + 0.9, D / 2 + 0.47); att.rotation.x = Math.PI / 2; roofG.add(att); this.houseU.glow.push(att);
    roofG.add(at(M(new THREE.TorusGeometry(0.37, 0.06, 6, 20), '#fff6ea', 0.012), 0, H + 0.9, D / 2 + 0.5));
    // inside: a ceiling lamp (or the star chandelier), wallpaper stars
    const lampY = H - 0.55;
    if (ex.has('chandelier')) { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const b = at(glowM(new THREE.OctahedronGeometry(0.14), '#ffe39b', '#ffcf6b'), Math.cos(a) * 0.5, lampY, Math.sin(a) * 0.5); walls.add(b); this.houseU.glow.push(b); } walls.add(at(cyl(0.55, 0.55, 0.04, '#ffe39b', 18, 0.01), 0, lampY + 0.1, 0)); }
    else { const b = at(glowM(new THREE.SphereGeometry(0.22, 12, 9), '#fff1b8', '#ffcf6b'), 0, lampY, 0); walls.add(b); this.houseU.glow.push(b); walls.add(at(cyl(0.01, 0.01, 0.5, '#3f3a6e', 4, 0), 0, lampY + 0.35, 0)); }
    if (ex.has('wallpaper')) for (let k = 0; k < 26; k++) { const onBack = k < 14; const s = at(new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#ffe39b' })), onBack ? rand(-Wd / 2 + 0.3, Wd / 2 - 0.3) : (k % 2 ? 1 : -1) * (Wd / 2 - t / 2 - 0.04), rand(0.6, H - 0.2), onBack ? -D / 2 + t / 2 + 0.04 : rand(-D / 2 + 0.3, D / 2 - 0.3)); walls.add(s); }
    // outside extras
    if (ex.has('lantern')) for (const s of [-1, 1]) { const l = at(glowM(new THREE.SphereGeometry(0.13, 10, 8), '#fff1b8', '#ffcf6b'), s * (dw / 2 + 0.35), dh - 0.2, D / 2 + 0.2); front.add(l); this.houseU.glow.push(l); front.add(at(box(0.04, 0.2, 0.04, '#3f3a6e', 0), s * (dw / 2 + 0.35), dh, D / 2 + 0.16)); }
    if (ex.has('awning')) for (let k = 0; k < 8; k++) { const s = at(box(0.2, 0.05, 0.7, k % 2 ? '#fff1dc' : '#ff9fb5', 0.012), -0.7 + k * 0.2, dh + 0.35, D / 2 + 0.35); s.rotation.x = 0.4; front.add(s); }
    if (ex.has('mat')) g.add(at(box(1.1, 0.03, 0.55, '#b57a5a', 0.01), 0, 0.12, D / 2 + 0.5));
    if (ex.has('vane')) { roofG.add(at(cyl(0.02, 0.02, 0.6, '#3f3a6e', 5), -Wd * 0.3, H + 2.85, 0)); const v = new THREE.Group(); v.position.set(-Wd * 0.3, H + 3.15, 0); roofG.add(v); v.add(at(ball(0.15, '#ffe39b', 0.015), 0, 0, 0)); v.add(at(box(0.6, 0.04, 0.04, '#3f3a6e', 0), 0, -0.05, 0)); this.houseU.spin.push(v); }
    if (ex.has('ivy')) for (let k = 0; k < 30; k++) walls.add(at(ball(rand(0.09, 0.14), k % 3 ? '#6aa878' : '#8fd6a8', 0.01), -Wd / 2 - 0.1, rand(0.2, H - 0.1) * (k % 4 === 0 ? 1 : rand(0.3, 1)), rand(-D / 2, D / 2)));
    if (ex.has('fairy')) for (let k = 0; k <= 18; k++) { const tt = k / 18, x = -Wd / 2 + tt * Wd, y = H - 0.05 - Math.sin(tt * Math.PI * 3) * 0.12; const b = at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: ['#ffe39b', '#ffb3c7', '#9fe3c8', '#c9b0f0'][k % 4] })), x, y, D / 2 + 0.14); front.add(b); this.houseU.glow.push(b); }
    if (ex.has('path')) for (let k = 0; k < 5; k++) g.add(at(cyl(0.26, 0.28, 0.05, '#d8cfe6', 8, 0.012), rand(-0.12, 0.12), 0.03, D / 2 + 0.9 + k * 0.6));
    this.root.add(g);
    this.applyInside();
  }
  applyInside() {
    if (!this.house) return;
    const k = this.inside;
    this.roofG.visible = !k; this.front.visible = !k; this.skirt.visible = k;
  }
  /** Peek inside: lift the roof and front wall off, and move the camera in close. */
  setInside(on) {
    const g = this.g; if (!this.d.bridge) return;
    if (on && !this.visiting) this.toggleVisit(true);
    this.inside = !!on; this.applyInside();
    this.insideBtn.textContent = on ? '🏡' : '🛋️';
    this.insideBtn.setAttribute('aria-label', on ? 'Back outside' : 'Peek inside the cottage');
    this.frame();
    g.audio.sfx(on ? 'open' : 'close', { pitch: 1.2 });
    if (on) {
      // a friend or two pops indoors to say hello
      const here = g.world.characters.filter((c) => !c.anim.sleeping && !c.using && !this.sitters.has(c) && walkRegion(c.x, c.y) === 'home' && !inHouse(c.x, c.y));
      const c = pick(here);
      if (c) { c.stayHomeUntil = Math.max(c.stayHomeUntil || 0, Date.now() + 3 * 60 * 1000); c.brain?.set('idle', 12); c.moveTo(HOUSE.cx + rand(-0.15, 0.15), HOUSE.cy + rand(-0.06, 0.08), 0.26); g.after(2.5, () => { const l = lineFor(c, 'house_inside', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, l.emotion); }); }
    }
  }
  frame() {
    const g = this.g, narrow = g.renderer.w / g.renderer.h < 0.9;
    if (!this.visiting) return g.renderer.setView(0, 0, false);
    if (this.lookMain && (this.placing || this.moving)) return g.renderer.setView(0, 0.05, true, narrow ? 1.2 : 1.35);
    if (this.inside) g.renderer.setView(HOUSE.cx, HOUSE.cy + 0.06, true, narrow ? 0.62 : 0.68);
    else g.renderer.setView(HOME.x, HOME.y + 0.12, true, narrow ? 1.0 : 1.18);
  }
  open(silent = false) {
    WALK.home = { x: HOME.x, y: HOME.y, r: HOME.r - 0.06, a: BRIDGE.a, b: BRIDGE.b, w: BRIDGE.w };
    WALK.house = { ...RECT, door: { x: HOUSE.cx, w: HOUSE.doorW * 0.8 } };
    if (!this.bridge) this.buildBridge();
    this.buildHouse();
    this.sign.visible = false;
    if (!silent) {
      const hb = this.house; hb.scale.setScalar(0.01); let k = 0;
      const grow = () => { k += 0.04; hb.scale.setScalar(Math.min(1, k * k * (3 - 2 * k) * 1.05)); if (k < 1) requestAnimationFrame(grow); else hb.scale.setScalar(1); };
      grow();
    }
  }

  // ---------- decor ----------
  rebuildDecor() {
    for (const m of this.decorMeshes) this.decorGroup.remove(m.obj);
    this.decorMeshes = [];
    for (const rec of this.d.placed) this.addDecorMesh(rec);
  }
  addDecorMesh(rec) {
    const def = defOf(rec.id); const obj = buildDecor(rec.id, rec); if (!obj || !def) return;
    const indoor = insideRect(rec.x, rec.y);
    obj.position.set((rec.x - HOME.x) * W, indoor ? 0.13 : 0, (rec.y - HOME.y) * W); obj.rotation.y = rec.rot || 0;
    const sc = indoor ? SCALE_IN : SCALE_OUT; obj.scale.setScalar(sc);
    this.decorGroup.add(obj); const m = { rec, obj, u: obj.userData.u, def, sc, indoor }; this.decorMeshes.push(m);
    if (rec.id === 'plot') this.updatePlot(m, true);
    return m;
  }
  /** Where would this go? Wall pieces snap flat against the nearest wall. Returns {x, y, rot} or null. */
  snap(def, x, y) {
    if (!def.wall || !insideRect(x, y)) return { x, y, rot: insideRect(x, y) ? 0 : rand(-0.3, 0.3) };
    const d = def.r * 0.9 + 0.018;
    const opts = [{ w: 'back', dist: y - RECT.y0, x, y: RECT.y0 + d, rot: 0 }, { w: 'left', dist: x - RECT.x0, x: RECT.x0 + d, y, rot: Math.PI / 2 }, { w: 'right', dist: RECT.x1 - x, x: RECT.x1 - d, y, rot: -Math.PI / 2 }];
    const o = opts.sort((a, b) => a.dist - b.dist)[0];
    return { x: o.x, y: o.y, rot: o.rot };
  }
  canPlace(x, y, def, ignore = null) {
    if (walkRegion(x, y) === 'main' && Math.hypot(x, y / 0.9) < ARENA_LIMIT - 0.04) {
      // garden things can live in the hollow too
      if (!fitsOut(def)) return 'indoor';
      if (!def.flat) for (const m of this.decorMeshes) if (m.rec !== ignore && !m.def.flat && !m.indoor && Math.hypot(m.rec.x - x, m.rec.y - y) < (m.def.r + def.r) * 0.85) return 'crowded';
      return null;
    }
    if (Math.hypot(x - HOME.x, y - HOME.y) > HOME.r - 0.08) return 'edge';
    const inR = insideRect(x, y);
    if (inR) {
      if (!fitsIn(def)) return 'outdoor';
      if (def.wall) ({ x, y } = this.snap(def, x, y));            // wall pieces sit flat against the nearest wall
      else if (!insideRect(x, y, Math.min(def.r * 0.85, 0.07))) return 'wall';
      if (Math.abs(x - HOUSE.cx) < HOUSE.doorW + def.r * 0.7 && y > RECT.y1 - 0.08 - def.r) return 'door';
    } else {
      if (nearRect(x, y, def.r * 0.85 + 0.02)) return fitsIn(def) ? 'wall' : 'house';
      if (!fitsOut(def)) return 'indoor';
      if (Math.abs(x - HOUSE.cx) < HOUSE.doorW * 0.9 + def.r * 0.8 && y > RECT.y1 && y < RECT.y1 + 0.12 + def.r) return 'door';
      if (Math.hypot(x - BRIDGE.b.x, y - BRIDGE.b.y) < 0.08 + def.r) return 'bridge';
    }
    if (!def.flat) for (const m of this.decorMeshes) if (m.rec !== ignore && !m.def.flat && insideRect(m.rec.x, m.rec.y) === inR && Math.hypot(m.rec.x - x, m.rec.y - y) < (m.def.r + def.r) * 0.85) return 'crowded';
    return null;
  }
  place(id, x, y) {
    const def = defOf(id), s = this.snap(def, x, y);
    const rec = { id, x: +s.x.toFixed(3), y: +s.y.toFixed(3), rot: +s.rot.toFixed(3) };
    if (id === 'plot') rec.plant = { seed: pick(SEEDS), t0: Date.now() };
    try { def.onPlace?.(rec, this); } catch (e) { console.warn('decor', e); }
    this.d.placed.push(rec);
    const m = this.addDecorMesh(rec);
    const g = this.g;
    g.particles.burst('sparkle', rec.x, rec.y, 0.05, 14, { color: '#ffe39b' }); g.audio.sfx('pop');
    g.save.data.flags.decorPlaced = (g.save.data.flags.decorPlaced || 0) + 1; g.save.markDirty?.();
    const c = pick(g.world.characters.filter((ch) => !ch.anim.sleeping && !g.speech.sayingFor(ch)));
    if (c && chance(0.8)) g.after(0.8, () => { const r = lineFor(c, m.indoor ? 'furniture_new' : 'decor_new', { ...g.chat.env(c), itemName: def.name.toLowerCase() }); if (r?.text) g.chat.say(c, r.text, r.emotion); });
    if (c) remember(c, { what: 'decor:' + id, clause: m.indoor ? `we put a ${def.name.toLowerCase()} in the cottage` : `we put a ${def.name.toLowerCase()} in the garden`, kind: 'activity', valence: 0.6, activity: 'decorating the house' });
    // a friend tries out new seats straight away
    if (def.seats && c && !c.anim.sleeping) g.after(1.6, () => this.goUse(c, m));
    return m;
  }
  owned(id) { const placed = this.d.placed.filter((r) => r.id === id).length; return { total: this.d.owned[id] || 0, free: (this.d.owned[id] || 0) - placed }; }
  buy(id) {
    const def = defOf(id); if (!def) return false;
    if (!this.g.shards?.spend(def.cost)) { this.needMore(def.cost); return false; }
    this.d.owned[id] = (this.d.owned[id] || 0) + 1; this.g.save.markDirty?.();
    this.g.ui.toast(`${def.icon} ${def.name} is yours! ${def.where === 'in' ? 'Tap a spot inside the cottage' : def.where === 'out' ? 'Tap a spot in the garden' : 'Tap a spot indoors or out'}`, { icon: '🛍️' });
    this.startPlacing(id);
    return true;
  }
  needMore(cost) { const have = this.g.shards?.n || 0; this.g.ui.toast(`You need ${cost - have} more ✦. Play, feed your friends, grant wishes, or catch a falling star!`, { icon: '✦', ms: 3600 }); }
  startPlacing(id) {
    const def = defOf(id);
    this.placing = id; this.moving = false;
    this.g.pocketMenu?.close();
    if (!this.visiting) this.toggleVisit(true);
    if (def.where === 'in') this.lookMain = false;
    this.setInside(!this.lookMain && (def.where === 'in' || (def.where === 'both' && this.inside)));
    this.placeBanner();
  }
  /** The placing banner: what you're placing, plus buttons to look at either island (or inside). */
  placeBanner() {
    const def = defOf(this.placing); if (!def) return;
    const where = def.where === 'in' ? 'inside the cottage' : def.where === 'out' ? 'in a garden, on either island' : 'indoors, or outside on either island';
    const views = [];
    if (fitsOut(def)) views.push(el('button', { class: 'pm-chip', onclick: () => this.viewFor(!this.lookMain ? 'main' : 'home') }, this.lookMain ? '🏡 home island' : '🌿 the hollow'));
    if (fitsIn(def) && fitsOut(def) && !this.lookMain) views.push(el('button', { class: 'pm-chip', onclick: () => this.viewFor(this.inside ? 'home' : 'inside') }, this.inside ? '🌳 garden view' : '🛋️ inside view'));
    this.banner.replaceChildren(el('span', {}, `${def.icon} ${this.carrying ? 'Carrying' : 'Tap a spot'} ${where} for the ${def.name.toLowerCase()}`), ...views,
      el('button', { class: 'pm-chip', onclick: () => this.stopPlacing() }, this.carrying ? '🎒 into the bag' : 'Done'));
    this.banner.classList.remove('hidden');
  }
  viewFor(which) {
    this.lookMain = which === 'main';
    if (which === 'inside') this.setInside(true);
    else { if (this.inside) { this.inside = false; this.applyInside(); this.insideBtn.textContent = '🛋️'; } this.frame(); }
    if (this.placing) this.placeBanner(); else if (this.moving) this.moveBanner();
  }
  /** Move mode: tap a placed thing to pick it up, then tap anywhere (either island, or indoors) to put it down. */
  startMoving() {
    this.moving = true; this.placing = null; this.carrying = false; this.g.pocketMenu?.close(); if (!this.visiting) this.toggleVisit(true);
    this.moveBanner();
  }
  moveBanner() {
    this.banner.replaceChildren(el('span', {}, '✋ Tap a piece of furniture or decor to pick it up'),
      el('button', { class: 'pm-chip', onclick: () => this.viewFor(this.lookMain ? 'home' : 'main') }, this.lookMain ? '🏡 home island' : '🌿 the hollow'),
      this.lookMain ? null : el('button', { class: 'pm-chip', onclick: () => this.viewFor(this.inside ? 'home' : 'inside') }, this.inside ? '🌳 garden view' : '🛋️ inside view'),
      el('button', { class: 'pm-chip', onclick: () => this.stopPlacing() }, 'Done'));
    this.banner.classList.remove('hidden');
  }
  stopPlacing() {
    const was = this.lookMain;
    this.placing = null; this.moving = false; this.carrying = false; this.lookMain = false; this.banner.classList.add('hidden');
    if (was) this.frame();
  }
  /** Send spawned things to the other island (or bring them back) with a little poof. */
  carryItems(to, what = '') {
    const g = this.g;
    if (!this.d.bridge || !WALK.home) { g.ui.toast('Build the bridge to the home island first 🌉', { icon: '🏡' }); return 0; }
    const q = String(what || '').toLowerCase().trim();
    const list = (g.items?.live() || []).filter((it) => !it.held && !it.carriedBy && !it.wornBy && (to === 'home' ? walkRegion(it.x, it.y) !== 'home' : walkRegion(it.x, it.y) === 'home') && (!q || q === 'all' || it.name.toLowerCase().includes(q)));
    if (!list.length) { g.ui.toast(to === 'home' ? 'Nothing here to send over 🌿' : 'Nothing on the home island to bring back 🏡', { icon: '🧺' }); return 0; }
    const H = WALK.home;
    list.forEach((it, i) => g.after(i * 0.08, () => {
      if (it.dead) return;
      g.particles.burst('sparkle', it.x, it.y, 0.1, 8, { color: '#ffe39b' });
      let p;
      if (to === 'home') { for (let k = 0; k < 20; k++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * H.r * 0.7; p = { x: H.x + Math.cos(a) * r, y: H.y + Math.sin(a) * r * 0.85 }; if (!inHouse(p.x, p.y) && !nearRect(p.x, p.y, 0.06)) break; } }
      else { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 0.5; p = { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 }; }
      it.x = p.x; it.y = p.y; it.z = 0.45; it.vx = it.vy = 0; it.vz = 0; it.pop = 0.2;
      g.particles.burst('sparkle', it.x, it.y, 0.2, 6, { color: '#fff1dc' });
    }));
    g.audio.sfx('poof');
    g.ui.toast(to === 'home' ? `🧺 Sent ${list.length} thing${list.length > 1 ? 's' : ''} to the home island` : `🧺 Brought ${list.length} thing${list.length > 1 ? 's' : ''} back to the hollow`, { icon: '✨' });
    if (to === 'home' && !this.visiting) this.toggleVisit(true);
    else if (to === 'main' && this.visiting) this.toggleVisit(false);
    return list.length;
  }
  decorAt(x, y) {
    let best = null, bd = 50;
    for (const m of this.decorMeshes) {
      if (m.indoor && !this.inside) continue;           // can't tap through the walls
      const p = this.g.renderer.project(m.rec.x, m.rec.y, 0.04); const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  onTap(sx, sy) {
    const g = this.g;
    if (this.placing) {
      const p = g.renderer.unproject(sx, sy), def = defOf(this.placing);
      const why = this.canPlace(p.x, p.y, def);
      if (why) {
        g.ui.toast({ edge: 'Tap on an island, a little away from the edge 🌿', house: 'That spot is the cottage! Try the garden around it.', outdoor: 'That one belongs in the garden 🌳', indoor: 'That one goes inside the cottage 🛋️', wall: 'A little further from the wall?', door: 'Keep the doorway clear so friends can get in 🚪', bridge: 'Keep the bridge path clear 🌉', crowded: 'A bit crowded there. Try a different spot?' }[why], { icon: '📍' });
        if (why === 'indoor' && !this.inside) this.setInside(true);
        return true;
      }
      const id = this.placing;
      this.place(id, p.x, p.y);
      if (this.carrying) { this.carrying = false; this.placing = null; this.moving = true; this.moveBanner(); }
      else if (this.owned(id).free <= 0) this.stopPlacing();
      return true;
    }
    if (this.moving) {
      const m = this.decorAt(sx, sy);
      if (m) { const id = m.rec.id; this.removeDecor(m); this.placing = id; this.moving = false; this.carrying = true; this.placeBanner(); g.audio.sfx('pop', { pitch: 1.3 }); }
      return true;
    }
    const m = this.decorAt(sx, sy);
    if (m?.def.onTap) { try { m.def.onTap(g, m); } catch (e) { console.warn(e); } return true; }   // benches, chests…
    if (!this.visiting) {
      // decor living in the hollow still works: seats and harvests
      if (m && walkRegion(m.rec.x, m.rec.y) === 'main' && m.rec.id === 'plot' && this.stage(m.rec) >= 3) { this.harvest(m); return true; }
      if (m && walkRegion(m.rec.x, m.rec.y) === 'main' && m.def.seats) { const c = this.nearestFree(m.rec.x, m.rec.y); if (c) { this.goUse(c, m, true); return true; } }
      return false;
    }
    // harvest a ripe plot
    if (m && m.rec.id === 'plot' && this.stage(m.rec) >= 3) { this.harvest(m); return true; }
    // tap a seat or a bed: the nearest free friend goes and uses it
    if (m && m.def.seats) {
      const c = this.nearestFree(m.rec.x, m.rec.y);
      if (c) { this.goUse(c, m, true); return true; }
    }
    // tap the home island: the nearest friend trots over
    const p = g.renderer.unproject(sx, sy);
    if (walkRegion(p.x, p.y) === 'home') {
      if (inHouse(p.x, p.y) && !this.inside) return false;
      const c = this.nearestFree(p.x, p.y);
      if (c) { this.release(c); c.stayHomeUntil = Date.now() + 3 * 60 * 1000; c.brain?.set('idle', 10); c.moveTo(p.x, p.y, 0.28); c.emote?.('!'); }
    }
    return false;
  }
  removeDecor(m) {
    const g = this.g;
    for (const [c, s] of [...this.sitters]) if (s.m === m) this.release(c);
    for (const [c, s] of [...this.heading]) if (s.m === m) this.heading.delete(c);
    this.d.placed = this.d.placed.filter((r) => r !== m.rec); this.decorGroup.remove(m.obj); this.decorMeshes = this.decorMeshes.filter((x) => x !== m);
    g.audio.sfx('pop', { pitch: 0.8 }); g.particles.burst('sparkle', m.rec.x, m.rec.y, 0.05, 8, {}); g.save.markDirty?.();
  }

  // ---------- friends using furniture ----------
  nearestFree(x, y) { return this.g.world.characters.filter((c) => !c.anim.sleeping && !c.using).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; }
  seatPos(m, i) {
    const s = m.def.seats[i], k = m.sc / W, r = m.rec.rot || 0;
    const dx = s.dx * k, dz = s.dz * k;
    return { x: m.rec.x + dx * Math.cos(r) + dz * Math.sin(r), y: m.rec.y - dx * Math.sin(r) + dz * Math.cos(r), h: s.h * k + (m.indoor ? 0.013 : 0) };
  }
  taken(m, i) { for (const s of this.sitters.values()) if (s.m === m && s.seat === i) return true; for (const s of this.heading.values()) if (s.m === m && s.seat === i) return true; return false; }
  freeSeat(m) { for (let i = 0; i < (m.def.seats?.length || 0); i++) if (!this.taken(m, i)) return i; return -1; }
  goUse(c, m, asked = false) {
    if (!m.def.seats || c.anim.sleeping || c.using) return false;
    const i = this.freeSeat(m); if (i < 0) { if (asked) c.emote?.('?'); return false; }
    this.release(c);
    const p = this.seatPos(m, i);
    c.stayHomeUntil = Math.max(c.stayHomeUntil || 0, Date.now() + 4 * 60 * 1000);
    c.brain?.set('idle', 30); c.moveTo(p.x, p.y + 0.012, asked ? 0.3 : 0.22);
    this.heading.set(c, { m, seat: i, t: 0 });
    if (asked) c.emote?.('!');
    return true;
  }
  sitDown(c, m, i) {
    const g = this.g, p = this.seatPos(m, i), bed = m.def.kind === 'bed';
    this.heading.delete(c);
    c.stop(); c.x = p.x; c.y = p.y; c.ground = p.h; c.z = Math.max(c.z, 0.005); c.vz = 0.55;
    c.anim.sitting = true; c.facing = 1;
    const night = nightness(g.dayT || 0);
    const sleepy = bed && (night > 0.5 || (c.brain?.s?.energy ?? 60) < 40);
    const dur = bed ? (sleepy ? rand(40, 80) : rand(14, 24)) : rand(14, 30);
    this.sitters.set(c, { m, seat: i, until: this.t + dur, kind: bed ? 'bed' : 'sit', x: p.x, y: p.y });
    if (sleepy) c.brain?.set('sleep', dur); else c.brain?.set('idle', dur);
    g.audio.sfx('pop', { pitch: 0.7 });
    if (!g.speech.sayingFor(c) && chance(0.55)) g.after(0.7, () => { const l = lineFor(c, sleepy ? 'bed_sleep' : 'furniture_sit', { ...g.chat.env(c), itemName: m.def.name.toLowerCase() }); if (l?.text) g.chat.say(c, l.text, l.emotion); });
    if (chance(0.3)) remember(c, { what: 'furniture:' + m.rec.id, clause: sleepy ? `i slept in the ${m.def.name.toLowerCase()} at home` : `i sat on the ${m.def.name.toLowerCase()} at home`, kind: 'activity', valence: 0.5, activity: 'relaxing at home' });
  }
  release(c) {
    this.heading.delete(c);
    const s = this.sitters.get(c); if (!s) return;
    this.sitters.delete(c);
    c.anim.sitting = false; if (!c.onBridge) c.ground = 0; c.vz = Math.max(c.vz || 0, 0.35);
    // hop off forward a touch so they don't stand inside the furniture
    const r = s.m.rec.rot || 0; c.x = s.x + Math.sin(r) * 0.03; c.y = s.y + Math.cos(r) * 0.03;
    if (c.brain?.state === 'sleep' && s.kind === 'bed') c.brain.set('idle', 2);
  }
  updateUse(dt) {
    const g = this.g;
    for (const [c, s] of [...this.heading]) {
      s.t += dt;
      const p = this.seatPos(s.m, s.seat);
      if (!g.world.characters.includes(c) || s.t > 25 || c.using || c.busyWith || (c.brain && !['idle', 'wander'].includes(c.brain.state))) { this.heading.delete(c); continue; }
      if (!c.route?.length && Math.hypot(c.x - p.x, c.y - (p.y + 0.012)) < 0.03) this.sitDown(c, s.m, s.seat);
      else if (!c.target && !c.route?.length) c.moveTo(p.x, p.y + 0.012, 0.22);
    }
    for (const [c, s] of [...this.sitters]) {
      const moved = Math.hypot(c.x - s.x, c.y - s.y) > 0.05;
      const gone = !g.world.characters.includes(c) || c.using || moved || !this.decorMeshes.includes(s.m);
      const stateOk = c.brain ? (s.kind === 'bed' ? ['sleep', 'idle'].includes(c.brain.state) : c.brain.state === 'idle') : true;
      if (gone || !stateOk || this.t > s.until) { this.release(c); continue; }
      c.ground = this.seatPos(s.m, s.seat).h; c.anim.sitting = true;
    }
    // now and then, a friend at home wanders over to a seat (or to bed when it's late)
    this.useT -= dt; if (this.useT > 0) return; this.useT = rand(3, 6);
    const seats = this.decorMeshes.filter((m) => m.def.seats && this.freeSeat(m) >= 0); if (!seats.length) return;
    const night = nightness(g.dayT || 0);
    for (const c of g.world.characters) {
      if (this.sitters.has(c) || this.heading.has(c) || c.using || c.action || c.busyWith) continue;
      if (walkRegion(c.x, c.y) !== 'home' || (c.stayHomeUntil || 0) < Date.now()) continue;
      const st = c.brain?.state;
      const wantsBed = night > 0.55 || st === 'sleep' || (c.brain?.s?.energy ?? 60) < 30;
      if (st === 'sleep' && !wantsBed) continue;
      if (!['idle', 'wander', 'sleep'].includes(st) && c.brain) continue;
      if (!chance(wantsBed ? 0.6 : 0.22)) continue;
      const pool = seats.filter((m) => (m.def.kind === 'bed') === wantsBed);
      const m = pick(pool.length ? pool : wantsBed ? [] : seats); if (!m) continue;
      if (st === 'sleep') { c.anim.sleeping = false; c.brain.set('idle', 30); }
      this.goUse(c, m);
      break;
    }
  }

  // ---------- garden ----------
  stage(rec) { return rec.plant ? clamp(Math.floor((Date.now() - rec.plant.t0) / GROW_MS), 0, 3) : 0; }
  updatePlot(m, force = false) {
    const st = this.stage(m.rec);
    if (!force && m.lastStage === st) return;
    m.lastStage = st;
    const P = m.u.plants; P.clear();
    const seed = m.rec.plant?.seed || 'carrot', col = SEED_COL[seed] || '#ffb3c7';
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
      const x = k * 0.55, z = i * 0.42, y0 = 0.27;
      if (st === 0) P.add(at(ball(0.06, '#4a3029', 0), x, y0, z));
      else {
        const h = st === 1 ? 0.16 : st === 2 ? 0.32 : 0.42;
        for (const s of [-1, 1]) { const lf = at(ball(0.09 + st * 0.025, '#7cc08a', 0.012), x + s * 0.07, y0 + h * 0.6, z); lf.scale.set(0.6, 1.4, 0.5); lf.rotation.z = s * 0.5; P.add(lf); }
        if (st >= 2) { const lf = at(ball(0.08 + st * 0.02, '#9fd8a8', 0.012), x, y0 + h * 0.8, z + 0.03); lf.scale.set(0.5, 1.5, 0.5); P.add(lf); }
        if (st === 3) P.add(at(ball(seed === 'pumpkin' ? 0.17 : seed === 'sunflower' ? 0.14 : 0.12, col, 0.015), x, y0 + h, z));
      }
    }
    if (m.u.tag) m.u.tag.material.color.set(col);
    if (m.rec.wet && Date.now() - m.rec.wet < 90000) P.add(at(cyl(0.9, 0.9, 0.01, '#3e2924', 20, 0), 0, 0.235, 0)).children.at(-1).scale.z = 0.72;   // freshly watered soil
    if (st === 3) { const sp = at(new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: '#ffe39b' })), 0, 1.1, 0); P.add(sp); m.ripeSpark = sp; } else m.ripeSpark = null;
  }
  harvest(m, by = null) {
    const g = this.g, seed = m.rec.plant.seed;
    g.particles.burst('sparkle', m.rec.x, m.rec.y, 0.08, 16, { color: SEED_COL[seed] });
    g.audio.sfx('chime', { pitch: 1.2 });
    g.shards?.add(2, 'garden', { x: m.rec.x, y: m.rec.y, z: 0.1 });
    for (let i = 0; i < 3; i++) g.after(0.3 + i * 0.35, () => { try { g.items?.spawnByName?.(seed, { x: rand(-0.4, 0.4), y: rand(-0.1, 0.4) }); } catch (e) { console.warn(e); } });
    g.ui.toast(by ? `${by.name} picked the ${plural(seed)}! They're in the hollow 🧺` : `You harvested ${plural(seed)}! They're in the hollow 🧺`, { icon: '🌱' });
    g.save.data.flags.harvests = (g.save.data.flags.harvests || 0) + 1;
    m.rec.plant = { seed: pick(SEEDS), t0: Date.now() };
    this.updatePlot(m, true); g.save.markDirty?.();
    const c = by || pick(g.world.characters.filter((ch) => !ch.anim.sleeping));
    if (c) g.after(1, () => { const r = lineFor(c, 'garden_harvest', { ...g.chat.env(c), itemName: plural(seed) }); if (r?.text) g.chat.say(c, r.text, r.emotion); });
  }

  // ---------- friends tend the garden ----------
  // Every so often a free friend wanders over to a plot, waters and weeds it (it grows a bit faster), and now and
  // then finds something in the soil: a star shard or two, or an ingredient for 🧪 Mix. A ripe plot gets picked.
  tendTick(dt) {
    const g = this.g;
    if (g.scene !== 'game' || g.battle?.active || g.games?.busy?.()) return;
    const T = this.tend;
    if (T) {
      T.t += dt;
      const c = T.c, m = T.m;
      if (!g.world.characters.includes(c) || !this.decorMeshes.includes(m) || T.t > 40 || (T.t > 1.5 && !['goto', 'stay'].includes(c.brain?.state) && !T.at)) { this.tend = null; return; }
      if (!T.at && Math.hypot(c.x - T.x, c.y - T.y) < 0.06) {
        T.at = true; T.work = 0;
        c.brain?.set?.('stay', 9); c.stop?.(); c.lookAt(m.rec.x, m.rec.y, 6);
      }
      if (T.at) {
        T.work += dt;
        if (chance(dt * 6)) g.particles.spawn('sparkle', m.rec.x + rand(-0.07, 0.07), m.rec.y + rand(-0.05, 0.05), 0.05, { color: '#9fd8ff', life: 0.6, size: 0.014, vz: -0.05 });
        if (chance(dt * 1.2)) c.kick?.(0.4);
        if (T.work > 4) { this.tend = null; this.tendDone(c, m); }
      }
      return;
    }
    this.tendT = (this.tendT ?? rand(25, 45)) - dt;
    if (this.tendT > 0) return;
    this.tendT = rand(45, 90) * (g.settings.calm ? 1.4 : 1);
    const plots = this.decorMeshes.filter((m) => m.rec.id === 'plot' && !m.indoor);
    if (!plots.length) return;
    const free = g.world.characters.filter((c) => c.brain && !c.using && !c.anim?.sleeping && ['idle', 'wander'].includes(c.brain.state) && !(g.select?.c === c));
    if (!free.length) return;
    // tidy, playful and green-fingered friends are keenest
    const tidy = (x) => -(x.brain.traits?.messiness || 0);
    const c = free.sort((a, b) => tidy(b) - tidy(a) + rand(-0.6, 0.6))[0];
    const m = plots.sort((a, b) => (b.rec.wet ? 0 : 1) - (a.rec.wet ? 0 : 1) + rand(-0.5, 0.5))[0];
    const side = chance(0.5) ? 1 : -1, x = m.rec.x + side * 0.16, y = m.rec.y + 0.09;
    if (walkRegion(x, y) === 'out') return;
    this.tend = { c, m, x, y, t: 0 };
    if (walkRegion(x, y) === 'home') c.stayHomeUntil = Date.now() + 60000;
    c.brain.goTo(x, y, 10);
    if (chance(0.5)) g.after(0.6, () => g.speech?.say?.(c, pick(['the garden looks thirsty!', 'time to check on the sprouts.', 'i\'ll go water the plants.', 'weeding time ♪', 'i want to see how big they got!']), 'happy', { hold: 2 }));
  }
  tendDone(c, m) {
    const g = this.g, rec = m.rec;
    if (!rec.plant) rec.plant = { seed: pick(SEEDS), t0: Date.now() };
    if (this.stage(rec) >= 3) { this.harvest(m, c); return; }
    rec.plant.t0 -= GROW_MS * 0.35;                          // watered: grows a little faster
    rec.wet = Date.now(); this.updatePlot(m, true);
    c.setEmotion?.('happy', 1.5);
    g.audio.sfx('chime', { pitch: 1.5, vol: 0.4 });
    g.particles.burst('sparkle', rec.x, rec.y, 0.06, 8, { color: '#9fe3c8' });
    const roll = Math.random();
    if (roll < 0.28) {
      const n = chance(0.25) ? 3 : chance(0.5) ? 2 : 1;
      g.shards?.add(n, 'garden', { x: rec.x, y: rec.y, z: 0.08 });
      g.speech?.say?.(c, pick(['ooh, something shiny in the soil!', 'a star shard was hiding under a leaf!', 'look what the garden grew!']), 'joy', { hold: 2.2 });
    } else if (roll < 0.5) {
      const name = pick(GARDEN_FINDS);
      if (g.pantry) g.pantry.add(name, 1, { from: c, quiet: true });
      else resolveItem(name).then((r) => { if (r?.status === 'ok' && r.spec && g.world.characters.includes(c)) g.items?.spawn(r.spec, 1, { x: c.x + 0.05, y: c.y + 0.04 }); }).catch(() => {});
      g.speech?.say?.(c, pick([`i found a ${name} between the rows!`, `a ${name}! that could go in a potion.`, `ooh, a ${name}. for mixing!`]), 'happy', { hold: 2.2 });
      g.ui.toast(`${c.name} found a ${name} in the garden (it's in the 🧺 pantry)`, { icon: '🌱', ms: 3200 });
    } else g.speech?.say?.(c, pick(['there. drink up, little sprouts.', 'all weeded!', 'grow grow grow ♪', 'they\'re getting so big.', 'i think they said thank you.']), 'happy', { hold: 2 });
    g.save.data.flags.tended = (g.save.data.flags.tended || 0) + 1;
    try { remember(c, { what: 'garden', clause: 'i watered the garden on the home island', kind: 'activity', valence: 0.5, activity: 'gardening' }); } catch { /* fine */ }
    g.save.markDirty?.();
  }

  // ---------- visiting ----------
  toggleVisit(on = !this.visiting) {
    const g = this.g; if (!this.d.bridge) return;
    if (on === this.visiting && !on) return;
    this.visiting = on;
    if (!on) { this.inside = false; this.applyInside(); }
    this.frame();
    this.homeBtn.textContent = on ? '🌿' : '🏡';
    this.homeBtn.setAttribute('aria-label', on ? 'Back to the hollow' : 'Visit the home island');
    this.insideBtn.classList.toggle('hidden', !on);
    this.insideBtn.textContent = '🛋️';
    g.audio.sfx(on ? 'open' : 'close');
    if (on) {
      let first = true;
      for (const c of g.world.characters) {
        if (c.anim.sleeping || c.using || c.busyWith || this.sitters.has(c)) continue;
        c.stayHomeUntil = Date.now() + 4 * 60 * 1000;
        let x, y;
        if (chance(0.35)) { x = HOUSE.cx + rand(-0.22, 0.22); y = HOUSE.cy + rand(-0.12, 0.1); }
        else { const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), r = rand(0.3, 0.62); x = HOME.x + Math.cos(a) * r; y = HOME.y - Math.sin(a) * r * 0.9; if (nearRect(x, y, 0.05)) y = RECT.y1 + 0.1; }
        c.brain?.set('idle', 14); c.moveTo(x, y, 0.27);
        if (first) { first = false; const cc = c; g.after(1.2, () => { const l = lineFor(cc, 'home_visit', g.chat.env(cc)); if (l?.text) g.chat.say(cc, l.text, l.emotion); }); }
      }
    } else {
      this.stopPlacing();
      for (const c of g.world.characters) { c.stayHomeUntil = 0; this.release(c); if (walkRegion(c.x, c.y) !== 'main' && !c.anim.sleeping && !c.busyWith) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 0.5; c.brain?.set('idle', 10); c.moveTo(Math.cos(a) * r, Math.sin(a) * r, 0.27); } }
    }
  }
  buildBridgeNow() {
    const g = this.g;
    if (this.d.bridge) return true;
    if (!g.shards?.spend(BRIDGE_COST)) { this.needMore(BRIDGE_COST); return false; }
    this.d.bridge = true; this.d.v = 3; g.save.markDirty?.();
    this.open();
    this.homeBtn.classList.remove('hidden');
    g.particles.burst('confetti', BRIDGE.a.x, BRIDGE.a.y, 0.2, 30);
    g.audio.sfx('chime', { pitch: 1.3 });
    g.ui.toast('The bridge is built, and a cottage is waiting! Your friends can walk right in 🏡', { icon: '🌉', ms: 3600 });
    for (const c of g.world.characters) remember(c, { what: 'bridge', clause: 'you built us a bridge to a little house', kind: 'care', valence: 0.9 });
    const c = g.world.characters[0];
    if (c) g.after(1, () => { const l = lineFor(c, 'bridge_open', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, 'joy'); });
    g.after(1.6, () => this.toggleVisit(true));
    return true;
  }
  paint(part, col) {
    const owned = this.d.paints.includes(col);
    if (!owned) { if (!this.g.shards?.spend(3)) { this.needMore(3); return; } this.d.paints.push(col); }
    this.d.house[part] = col; this.buildHouse(); this.g.save.markDirty?.();
    this.g.particles.burst('sparkle', HOUSE.cx, HOUSE.cy + HOUSE.hy, 0.15, 12, { color: col });
    if (!this.visiting) this.toggleVisit(true);
    if ((part === 'inner' || part === 'floor') !== this.inside) this.setInside(part === 'inner' || part === 'floor');
  }
  buyExtra(id) {
    const def = HOUSE_EXTRAS.find((e) => e.id === id); if (!def || this.d.extras.includes(id)) return;
    if (!this.g.shards?.spend(def.cost)) { this.needMore(def.cost); return; }
    this.d.extras.push(id); this.buildHouse(); this.g.save.markDirty?.();
    this.g.ui.toast(`${def.icon} ${def.name} added to the cottage!`, { icon: '🏡' });
    if (!this.visiting) this.toggleVisit(true);
    if (['chandelier', 'wallpaper'].includes(id) !== this.inside) this.setInside(!this.inside);
  }

  // ---------- panel (🛍️ Shop) ----------
  panel(menu) {
    const g = this.g, n = g.shards?.n || 0;
    const head = el('div', { class: 'shop-head' }, el('span', { class: 'shop-bal' }, `✦ ${n}`), el('span', { class: 'pm-hint' }, 'star shards · earned only by playing'));
    const earn = el('details', { class: 'shop-earn' }, el('summary', {}, 'How do I get star shards?'),
      el('ul', {}, ...['🌅 Visit each day (+5)', '🎮 Just play and chat (+1 every couple of minutes)', '🍎 Feed your friends (+1 each, up to 20 a day)', '📜 Grant a wish (+3) · 🏆 earn an award (+5)', '🌠 Tap the shards that fall from the sky (+1, pink +3, gold +5)', '🥕 Harvest your garden (+2)', '🎮 Play minigames in the Games tab (winning earns a bit more)'].map((t) => el('li', {}, t))));
    if (!this.d.bridge) {
      return el('div', { class: 'pm-col' }, head,
        el('div', { class: 'pm-card shop-bridge' }, el('div', { class: 'shop-big' }, '🌉 🏡'),
          el('b', {}, 'Build a bridge to the home island'), el('p', { class: 'pm-hint' }, 'A big garden island with a cottage your friends can walk right into. Fill it with furniture, and the garden with things to love.'),
          el('button', { class: 'pill ' + (n >= BRIDGE_COST ? 'pill-mint' : 'pill-cream'), onclick: () => { if (this.buildBridgeNow()) menu.close(); } }, `Build it · ${BRIDGE_COST} ✦`)),
        earn);
    }
    const tabs = [['decor', '🪴 Garden'], ['indoor', '🛋️ Furniture'], ['hobby', '🎨 Hobbies'], ['house', '🏡 Cottage'], ['bag', '🎒 Your things']];
    const chips = el('div', { class: 'pm-chips', role: 'tablist' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (k === this.tab ? ' on' : ''), role: 'tab', onclick: () => { this.tab = k; menu.render(); } }, t)));
    const card = (d) => { const o = this.owned(d.id);
      return el('div', { class: 'shop-card' }, el('span', { class: 'shop-ico', 'aria-hidden': 'true' }, d.icon), el('b', {}, d.name), el('small', {}, d.desc + (d.where === 'both' ? ' (indoors or out)' : '')),
        el('div', { class: 'shop-row' }, el('button', { class: 'pm-chip ' + (n >= d.cost ? 'mint' : 'dim'), 'aria-label': `Buy ${d.name} for ${d.cost} shards`, onclick: () => { this.buy(d.id); } }, `${d.cost} ✦`),
          o.free > 0 ? el('button', { class: 'pm-chip', onclick: () => this.startPlacing(d.id) }, `place (${o.free})`) : o.total ? el('small', { class: 'shop-own' }, `✓ ${o.total}`) : null)); };
    let body;
    if (this.tab === 'decor') body = el('div', { class: 'shop-grid' }, ...DECOR.filter((d) => !d.hobby && !d.hidden && this.g.progress?.shows?.(d) !== false && (d.where === 'out' || (d.where === 'both' && !d.seats && d.id !== 'cauldron' && d.id !== 'table'))).map(card));
    else if (this.tab === 'hobby') body = this.g.hobbies ? this.g.hobbies.panel(menu) : el('p', { class: 'pm-hint' }, 'Coming soon.');
    else if (this.tab === 'indoor') body = el('div', { class: 'pm-col' }, el('p', { class: 'pm-hint' }, '🛏️ Friends nap in beds and sit on sofas and chairs. Tap a seat to send someone to it. Use 🛋️ (top left) to peek inside.'), el('div', { class: 'shop-grid' }, ...DECOR.filter((d) => d.where !== 'out' && !d.hobby && !d.hidden && this.g.progress?.shows?.(d) !== false).map(card)));
    else if (this.tab === 'house') {
      const h = this.d.house;
      const sw = (part, label) => el('div', { class: 'pm-sec' }, el('h3', {}, label), el('div', { class: 'st-swatches' }, ...PAINTS.map((col) => { const own = this.d.paints.includes(col);
        return el('button', { class: 'st-sw' + (h[part] === col ? ' on' : ''), style: { background: col }, 'aria-label': `${label} ${col}${own ? '' : ', 3 shards'}`, onclick: () => { this.paint(part, col); menu.render(); } }, own ? '' : '3✦'); })));
      body = el('div', { class: 'pm-col' }, ...PARTS.map(([k, l]) => sw(k, l)),
        el('p', { class: 'pm-hint' }, 'A new paint colour costs 3 ✦ once, then it is yours to use anywhere.'),
        el('div', { class: 'pm-sec' }, el('h3', {}, 'Cottage extras'), el('div', { class: 'pm-chips' }, ...HOUSE_EXTRAS.map((e) => { const has = this.d.extras.includes(e.id);
          return el('button', { class: 'pm-chip' + (has ? ' on' : n >= e.cost ? ' mint' : ' dim'), disabled: has, onclick: () => { this.buyExtra(e.id); menu.render(); } }, has ? `${e.icon} ${e.name} ✓` : `${e.icon} ${e.name} · ${e.cost} ✦`); }))));
    } else {
      const bag = DECOR.filter((d) => this.owned(d.id).free > 0);
      const indoor = this.d.placed.filter((r) => insideRect(r.x, r.y)).length;
      body = el('div', { class: 'pm-col' },
        bag.length ? el('div', { class: 'pm-chips' }, ...bag.map((d) => el('button', { class: 'pm-chip mint', onclick: () => this.startPlacing(d.id) }, `${d.icon} place ${d.name.toLowerCase()} (${this.owned(d.id).free})`))) : el('p', { class: 'pm-hint' }, 'Everything you own is out on the island.'),
        el('div', { class: 'pm-row' }, menu.btn('✋ move furniture & decor', () => this.startMoving()), menu.btn('🧺 send things home', () => { this.carryItems('home'); menu.close(); }), menu.btn('🧺 bring things back', () => { this.carryItems('main'); menu.close(); }), menu.btn(this.visiting ? '🌿 back to the hollow' : '🏡 visit home', () => { this.toggleVisit(); menu.render(); }), menu.btn(this.inside ? '🌳 look outside' : '🛋️ peek inside', () => { this.setInside(!this.inside); menu.close(); })),
        el('p', { class: 'pm-hint' }, `${indoor} things in the cottage · ${this.d.placed.length - indoor} in the garden · ${this.d.placed.filter((r) => r.id === 'plot').length} garden plots growing`));
    }
    return el('div', { class: 'pm-col' }, head, chips, body, earn);
  }

  // ---------- per frame ----------
  update(dt) {
    const g = this.g; this.t += dt;
    if (g.scene !== 'game' && this.visiting) this.toggleVisit(false);
    if ((g.arenaSkin || 'moss') !== this.skin) { this.skin = g.arenaSkin || 'moss'; this.topMat.map.dispose(); this.topMat.map = canvasTex(g.renderer.arenaCanvas(this.skin)); this.topMat.needsUpdate = true; }
    if (WALK.home) {
      // walking on the arched bridge
      for (const c of g.world.characters) {
        if (c.using || this.sitters.has(c)) continue;
        if (walkRegion(c.x, c.y) === 'bridge') { const A = BRIDGE.a, B = BRIDGE.b; const vx = B.x - A.x, vy = B.y - A.y; const t = clamp(((c.x - A.x) * vx + (c.y - A.y) * vy) / (vx * vx + vy * vy)); c.ground = this.bridgeHeight(t) / W + 0.004; if (c.z < c.ground) c.z = c.ground; c.onBridge = true; }
        else if (c.onBridge) { c.onBridge = false; c.ground = 0; }
      }
      try { this.updateUse(dt); } catch (e) { console.warn(e); }
    }
    try { this.tendTick(dt); } catch (e) { console.warn('garden', e); }
    const night = nightness(g.dayT || 0);
    const glowK = 0.15 + night * 0.9;
    for (const m of this.houseU?.glow || []) if (m.material.emissiveIntensity !== undefined) m.material.emissiveIntensity = glowK;
    for (const v of this.houseU?.spin || []) v.rotation.y += dt * 0.6;
    this.rimGlow.material.opacity = 0.05 + night * 0.07;
    // decor life
    this.fxT -= dt; const fx = this.fxT <= 0 && !g.renderer.lowFx; if (fx) this.fxT = 0.12;
    for (const m of this.decorMeshes) {
      const u = m.u; if (!u) continue;
      for (const s of u.spin) s.rotation.z += dt * 0.7;
      for (const s of u.sway) s.rotation.x = Math.sin(this.t * 1.3 + m.rec.x * 9) * 0.12;
      for (const gl of u.glow) gl.material.emissiveIntensity = glowK;
      if (u.ripple) { const k = (this.t * 0.6) % 1; u.ripple.scale.setScalar(0.3 + k * 1.6); u.ripple.material.opacity = 0.6 * (1 - k); }
      if (u.flame) u.flame.scale.set(1 + Math.sin(this.t * 13) * 0.08, 1 + Math.sin(this.t * 9.7) * 0.15, 1);
      if (u.pendulum) u.pendulum.rotation.z = Math.sin(this.t * 2.2) * 0.22;
      if (u.fish) u.fish.forEach((f, i) => { const a = this.t * (0.6 + i * 0.25) + i * 2; f.position.set(Math.sin(a) * 0.4, 0.95 + i * 0.18 + Math.sin(a * 2.3) * 0.05, Math.cos(a) * 0.1); f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; });
      if (m.rec.id === 'plot' && Math.floor(this.t) !== Math.floor(this.t - dt)) this.updatePlot(m);
      if (m.ripeSpark) { m.ripeSpark.rotation.y += dt * 2; m.ripeSpark.position.y = 1.1 + Math.sin(this.t * 3) * 0.08; }
      if (fx && this.visiting && (!m.indoor || this.inside)) {
        const z0 = m.indoor ? 0.013 : 0, k = m.sc / W;
        if (u.spout && chance(0.6)) g.particles.spawn('sparkle', m.rec.x + rand(-0.02, 0.02), m.rec.y, 0.075, { color: '#cfeeff', life: 0.7, size: 0.018, vz: 0.25, vx: rand(-0.06, 0.06), vy: rand(-0.06, 0.06) });
        if (u.light && (night > 0.4 || m.indoor) && chance(0.15)) g.particles.spawn('sparkle', m.rec.x + rand(-0.02, 0.02), m.rec.y + (u.light.z || 0), z0 + u.light.y * k, { color: u.light.color || '#ffe39b', life: 0.9, size: 0.014 });
        if (u.flame && chance(0.4)) g.particles.spawn('sparkle', m.rec.x + Math.sin(m.rec.rot || 0) * 0.02, m.rec.y + Math.cos(m.rec.rot || 0) * 0.02, z0 + 0.03, { color: '#ffb05a', life: 0.6, size: 0.016, vz: 0.15 });
        if (u.bubble && chance(0.35)) g.particles.spawn('sparkle', m.rec.x + rand(-0.02, 0.02), m.rec.y, z0 + u.bubble.y * k, { color: u.bubble.color, life: 0.8, size: 0.016, vz: 0.12 });
        if (u.petals && chance(0.12)) g.particles.spawn('heart', m.rec.x + rand(-0.04, 0.04), m.rec.y, 0.1, { color: '#ffc6d8', life: 1.4, size: 0.012 });
        if (u.snow && chance(0.3)) g.particles.spawn('sparkle', m.rec.x + rand(-0.03, 0.03), m.rec.y, 0.07, { color: '#ffffff', life: 1.0, size: 0.01 });
      }
    }
    // chimney smoke when it's chilly, dark, or the fire is lit
    const fire = this.decorMeshes.some((m) => m.rec.id === 'fireplace');
    if (fx && this.house && this.visiting && !this.inside && (fire || night > 0.3 || g.weather === 'snow') && chance(0.15)) g.particles.spawn('sparkle', this.chimney.x, this.chimney.y, this.chimney.z, { color: '#e6e0f0', life: 1.6, size: 0.03, vz: 0.08 });
  }
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (v) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return '#' + [f(r), f(gg), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
