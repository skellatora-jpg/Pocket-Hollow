// Pocket Hollow — World phase W4: progression that gives unlockables a reason to exist.
//  🏡 Hollow cosiness: a score from decor, cottage extras, happy friends, open islands, residents and hobbies.
//     It only ever goes up (your best level is kept). Levels give shards, unlock special decor, and open
//     islands for free, so not everything has to be bought.
//  📖 Friend storylines: each witch friend has a small 4-chapter story. The last chapter builds her own room on
//     the home island (Hedgewitch's greenhouse, Alchemist's lab, Star seer's star loft), where she likes to spend time.
//  🍂 Seasonal things: some decor only appears in the shop in its season. Once yours, it stays forever, and the
//     Seasons page in the Cosiness book keeps every seasonal thing you've seen (silhouettes for the rest).
//  ❔ Hidden awards: extra awards that show only as silhouettes with a hint in the Book until you find them.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline, nightness } from '../render.js';
import { walkRegion } from '../world.js';
import { DECOR, DECOR_BUILDERS, HOME, HOUSE } from '../home.js';
import { ACHIEVEMENTS } from '../goals.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { season } from '../menu.js';
import { rand, pick, chance, TAU, clamp } from '../util.js';

const LEVELS = [0, 20, 45, 75, 110, 150, 200, 260, 330, 420];   // score needed for level 1..10
export const COZY_REWARDS = {
  2: { text: 'Fairy lights in the shop', decor: 'fairylights' },
  3: { text: 'The mushroom grove opens for free', isle: 'grove' },
  4: { text: 'The lily pond opens for free · a hammock in the shop', isle: 'pond', decor: 'hammock' },
  5: { text: 'A wishing well in the shop · the starwatch tower opens for free', isle: 'tower', decor: 'wishwell' },
  6: { text: 'A garden gazebo in the shop', decor: 'gazebo' },
  7: { text: 'The cloud island opens for free (it still has to drift in)', isle: 'cloud' },
  8: { text: 'Firefly jars in the shop', decor: 'fireflyjars' },
  9: { text: 'A bigger welcome for visitors: +40 ✦' },
  10: { text: 'The star arch, for the coziest hollow of all', decor: 'stararch' },
};
const SEASON_ICON = { winter: '❄️', spring: '🌸', summer: '☀️', autumn: '🍂' };
const NEW_DECOR = [
  { id: 'fairylights', name: 'Fairy lights', icon: '✨', cost: 10, where: 'out', r: 0.05, cozy: 2, desc: 'A string of tiny warm lights on two posts.' },
  { id: 'hammock', name: 'Hammock', icon: '🌴', cost: 16, where: 'out', r: 0.09, cozy: 4, desc: 'Swaying naps between two posts.', seats: [{ dx: 0, dz: 0, h: 0.55 }], kind: 'bed' },
  { id: 'wishwell', name: 'Wishing well', icon: '🪣', cost: 22, where: 'out', r: 0.07, cozy: 5, desc: 'Friends toss in a pebble and make a wish.' },
  { id: 'gazebo', name: 'Garden gazebo', icon: '⛲', cost: 30, where: 'out', r: 0.11, cozy: 6, desc: 'A round little roof with a bench inside.', seats: [{ dx: -0.35, dz: 0, h: 0.42 }, { dx: 0.35, dz: 0, h: 0.42 }], kind: 'sit' },
  { id: 'fireflyjars', name: 'Firefly jars', icon: '🫙', cost: 14, where: 'both', r: 0.035, cozy: 8, desc: 'Glow softly all night.' },
  { id: 'stararch', name: 'Star arch', icon: '🌠', cost: 40, where: 'out', r: 0.1, cozy: 10, desc: 'An arch of glowing stars. The coziest hollow deserves it.' },
  { id: 'snowpal', name: 'Snow pal', icon: '⛄', cost: 8, where: 'out', r: 0.05, season: 'winter', desc: 'A snowman that never melts (it\'s magic).' },
  { id: 'icelantern', name: 'Ice lantern', icon: '🧊', cost: 10, where: 'out', r: 0.035, season: 'winter', desc: 'A lantern carved from blue ice.' },
  { id: 'blossomarch', name: 'Blossom arch', icon: '🌸', cost: 14, where: 'out', r: 0.09, season: 'spring', desc: 'Pink petals drift down from it.' },
  { id: 'tulipbed', name: 'Tulip bed', icon: '🌷', cost: 8, where: 'out', r: 0.06, season: 'spring', flat: true, desc: 'A row of bright tulips.' },
  { id: 'sunflowers', name: 'Sunflowers', icon: '🌻', cost: 9, where: 'out', r: 0.05, season: 'summer', desc: 'Tall and smiling, they follow the sun.' },
  { id: 'paddlepool', name: 'Paddling pool', icon: '🏊', cost: 12, where: 'out', r: 0.08, season: 'summer', flat: true, desc: 'For splashy summer afternoons.' },
  { id: 'pumpkins', name: 'Pumpkin patch', icon: '🎃', cost: 9, where: 'out', r: 0.06, season: 'autumn', desc: 'Round, orange and very friendly.' },
  { id: 'leafpile', name: 'Leaf pile', icon: '🍁', cost: 6, where: 'out', r: 0.06, season: 'autumn', flat: true, desc: 'Perfect for jumping in.' },
];
for (const d of NEW_DECOR) if (!DECOR.some((x) => x.id === d.id)) DECOR.push(d);

// ---------- builders ----------
const M = (geo, col, ol = 0.025, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const box = (w, h, d, c, ol) => M(new THREE.BoxGeometry(w, h, d), c, ol);
const cyl = (a, b, h, c, s = 10, ol) => M(new THREE.CylinderGeometry(a, b, h, s), c, ol);
const ball = (r, c, ol = 0, opts) => M(new THREE.SphereGeometry(r, 12, 9), c, ol, opts);
const glowBall = (r, c, u) => { const b = ball(r, c, 0, { emissive: c, emissiveIntensity: 0.4 }); u.glow.push(b); return b; };
DECOR_BUILDERS.fairylights = (g, u) => {
  for (const s of [-1, 1]) g.add(at(cyl(0.04, 0.05, 1.5, '#8a5f4e', 6, 0.015), s * 0.6, 0.75, 0));
  for (let i = 0; i <= 10; i++) { const t = i / 10, x = -0.6 + t * 1.2, y = 1.45 - Math.sin(t * Math.PI) * 0.3; g.add(at(glowBall(0.045, ['#ffe39b', '#ffb3c7', '#9fe3c8', '#c9b0f0'][i % 4], u), x, y, 0)); }
};
DECOR_BUILDERS.hammock = (g) => {
  for (const s of [-1, 1]) g.add(at(cyl(0.05, 0.06, 1.2, '#8a5f4e', 6, 0.015), s * 0.8, 0.6, 0));
  const net = M(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 12, 1, true, Math.PI, Math.PI), '#9fe3c8', 0.015); net.material.side = THREE.DoubleSide; net.rotation.z = Math.PI / 2; at(net, 0, 0.75, 0); g.add(net);
};
DECOR_BUILDERS.wishwell = (g, u) => {
  g.add(at(cyl(0.45, 0.5, 0.5, '#bfb3cf', 12, 0.02), 0, 0.25, 0));
  const w = at(new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), toon('#8fd0e6', { emissive: '#5aa8d8', emissiveIntensity: 0.3 })), 0, 0.45, 0); w.rotation.x = -Math.PI / 2; g.add(w); u.glow.push(w);
  for (const s of [-1, 1]) g.add(at(box(0.07, 0.8, 0.07, '#8a5f4e', 0.012), s * 0.42, 0.85, 0));
  const roof = at(M(new THREE.ConeGeometry(0.62, 0.38, 4), '#d46f8c'), 0, 1.42, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  g.add(at(cyl(0.05, 0.05, 0.12, '#8a5f4e', 6, 0.01), 0, 0.95, 0));
};
DECOR_BUILDERS.gazebo = (g, u) => {
  g.add(at(cyl(0.9, 0.95, 0.1, '#e8d8c0', 16, 0.015), 0, 0.05, 0));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(at(cyl(0.05, 0.05, 1.5, '#fff6ea', 6, 0.012), Math.cos(a) * 0.82, 0.8, Math.sin(a) * 0.82)); }
  g.add(at(M(new THREE.ConeGeometry(1.05, 0.6, 6), '#c9b0f0'), 0, 1.85, 0));
  g.add(at(glowBall(0.08, '#ffe39b', u), 0, 2.2, 0));
  g.add(at(box(1.1, 0.08, 0.3, '#c98f6a', 0.012), 0, 0.42, 0));
};
DECOR_BUILDERS.fireflyjars = (g, u) => {
  for (const [x, z, h] of [[-0.15, 0, 0.34], [0.14, 0.05, 0.28], [0, -0.14, 0.24]]) {
    const jar = at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 10), new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.35 })), x, h / 2, z); g.add(jar);
    g.add(at(cyl(0.105, 0.105, 0.04, '#c98f6a', 10, 0), x, h, z));
    for (let k = 0; k < 3; k++) g.add(at(glowBall(0.022, '#fff1a0', u), x + rand(-0.05, 0.05), rand(0.05, h - 0.05), z + rand(-0.05, 0.05)));
  }
};
DECOR_BUILDERS.stararch = (g, u) => {
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI, star = at(M(new THREE.OctahedronGeometry(0.11), '#ffe39b', 0.01, { emissive: '#ffcf6b', emissiveIntensity: 0.5 }), Math.cos(a) * 0.8, 0.1 + Math.sin(a) * 1.3, 0); u.glow.push(star); g.add(star); }
};
DECOR_BUILDERS.snowpal = (g) => {
  g.add(at(ball(0.36, '#ffffff', 0.02), 0, 0.34, 0)); g.add(at(ball(0.25, '#ffffff', 0.02), 0, 0.85, 0)); g.add(at(ball(0.17, '#ffffff', 0.02), 0, 1.22, 0));
  const nose = at(M(new THREE.ConeGeometry(0.04, 0.18, 6), '#ffa26b', 0), 0, 1.22, 0.2); nose.rotation.x = Math.PI / 2; g.add(nose);
  for (const s of [-1, 1]) g.add(at(ball(0.025, '#3a2547'), s * 0.06, 1.28, 0.15));
  g.add(at(cyl(0.2, 0.2, 0.07, '#ff8fa8', 12, 0.01), 0, 1.06, 0));
};
DECOR_BUILDERS.icelantern = (g, u) => {
  g.add(at(M(new THREE.BoxGeometry(0.34, 0.5, 0.34), '#cdeef5', 0.015, { emissive: '#9fd8f0', emissiveIntensity: 0.2 }), 0, 0.25, 0));
  g.add(at(glowBall(0.08, '#fff1b8', u), 0, 0.25, 0));
};
DECOR_BUILDERS.blossomarch = (g, u) => {
  for (const s of [-1, 1]) g.add(at(cyl(0.05, 0.06, 1.4, '#8a5f4e', 6, 0.015), s * 0.6, 0.7, 0));
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; g.add(at(ball(0.16, i % 2 ? '#ffb3c7' : '#ffd0e0', 0.01), Math.cos(a) * 0.6, 1.35 + Math.sin(a) * 0.35, rand(-0.05, 0.05))); }
  u.petals = true;
};
DECOR_BUILDERS.tulipbed = (g) => {
  g.add(at(box(1.0, 0.08, 0.4, '#8a5f4e', 0.01), 0, 0.04, 0));
  for (let i = 0; i < 7; i++) { const x = -0.42 + i * 0.14; g.add(at(cyl(0.015, 0.015, 0.3, '#6fbf8a', 4, 0), x, 0.22, 0)); g.add(at(M(new THREE.CylinderGeometry(0.06, 0.04, 0.12, 6), ['#ff8fa8', '#ffe39b', '#c9b0f0', '#ff9f6b'][i % 4], 0.008), x, 0.42, 0)); }
};
DECOR_BUILDERS.sunflowers = (g) => {
  for (const [x, z, h] of [[-0.18, 0, 1.3], [0.15, 0.08, 1.1], [0.02, -0.12, 1.5]]) {
    g.add(at(cyl(0.025, 0.03, h, '#6fbf8a', 5, 0.01), x, h / 2, z));
    const head = at(cyl(0.18, 0.18, 0.05, '#ffcf4a', 12, 0.012), x, h, z + 0.04); head.rotation.x = Math.PI / 2.4; g.add(head);
    const mid = at(cyl(0.08, 0.08, 0.06, '#8a5f4e', 10, 0), x, h, z + 0.06); mid.rotation.x = Math.PI / 2.4; g.add(mid);
  }
};
DECOR_BUILDERS.paddlepool = (g, u) => {
  g.add(at(M(new THREE.TorusGeometry(0.62, 0.12, 8, 20), '#9fd8f0', 0.015), 0, 0.12, 0)).children.at(-1).rotation.x = Math.PI / 2;
  const w = at(new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), toon('#b8e6f5', { emissive: '#8fd0e6', emissiveIntensity: 0.15 })), 0, 0.14, 0); w.rotation.x = -Math.PI / 2; g.add(w); u.ripple = null;
  g.add(at(ball(0.1, '#ffe39b', 0.01), 0.2, 0.2, 0.1));
};
DECOR_BUILDERS.pumpkins = (g) => {
  for (const [x, z, s] of [[-0.25, 0, 1], [0.2, 0.1, 0.8], [0.05, -0.2, 0.65]]) {
    const p = at(ball(0.22 * s, '#ff9f4a', 0.015), x, 0.18 * s, z); p.scale.y = 0.75; g.add(p);
    g.add(at(cyl(0.025, 0.03, 0.1, '#6f8f4a', 5, 0), x, 0.36 * s, z));
  }
};
DECOR_BUILDERS.leafpile = (g) => {
  for (let i = 0; i < 26; i++) { const a = rand(TAU), r = rand(0, 0.45); const l = at(box(0.14, 0.02, 0.1, pick(['#ff9f4a', '#e86f4a', '#ffcf4a', '#c98f4a']), 0), Math.cos(a) * r, 0.02 + (0.45 - r) * 0.4 * rand(0.5, 1), Math.sin(a) * r); l.rotation.set(rand(-0.4, 0.4), rand(TAU), rand(-0.4, 0.4)); g.add(l); }
};

// ---------- friend storylines ----------
const bondOf = (g, sp) => { const c = g.world.characters.find((x) => x.look?.species === sp); return c ? (c.brain?.s.bond || 0) : 0; };
const fl = (g) => g.save.data.flags || {};
export const STORIES = {
  hedgewitch: { room: 'greenhouse', roomName: 'Greenhouse', icon: '🌿', chapters: [
    { title: 'A seed from home', how: 'Become friends with the Hedgewitch (bond 15)', test: (g) => bondOf(g, 'hedgewitch') >= 15,
      lines: ['i brought something with me when i came. look. a seed, from the garden i grew up in.', 'i don\'t know what it grows into. nobody ever planted one.', 'maybe one day i\'ll find the right spot for it.'] },
    { title: 'Getting ready', how: 'Plant a garden plot (🛍️ Shop → 🪴 Garden)', test: (g) => g.home?.d.placed.some((r) => r.id === 'plot'),
      lines: ['you planted a garden! can i watch how things grow here first?', 'the soil here is soft and kind. i think my seed would like it.'] },
    { title: 'Rain for the seed', how: 'Harvest twice, or let it rain while she\'s here', test: (g) => (fl(g).harvests || 0) >= 2 || g.weather === 'rain',
      lines: ['the rain! i planted my seed in a little pot this morning. listen to it drink.', 'there\'s a tiny sprout. it\'s green and silver. i\'ve never seen a leaf like it.', 'it\'s going to need somewhere warm to grow big.'] },
    { title: 'A home for it', how: 'Reach cosiness level 3', test: (g) => (g.progress?.level || 0) >= 3,
      lines: ['i built a little glass house for it. a greenhouse! next to the cottage.', 'everything i grow, i\'ll grow there. it\'s my place now. thank you for making a home where i could have one.'] },
  ] },
  alchemist: { room: 'lab', roomName: 'Little lab', icon: '⚗️', chapters: [
    { title: 'The notebook', how: 'Become friends with the Alchemist (bond 15)', test: (g) => bondOf(g, 'alchemist') >= 15,
      lines: ['see this notebook? half my experiments are in here. the other half exploded. gently!', 'i want to make something nobody\'s ever made. i just don\'t know what yet.'] },
    { title: 'Ingredients', how: 'Discover 5 recipes with 🧪 Mix', test: (g) => Object.keys(g.save.data.recipes || {}).length >= 5,
      lines: ['you\'ve been mixing things! i wrote all your recipes down. look how many!', 'i think the secret is mixing things that love each other.'] },
    { title: 'A spark', how: 'Cast 20 spells', test: (g) => (g.save.data.magic?.casts || 0) >= 20,
      lines: ['i\'ve been watching the spells. magic plus mixing... that\'s alchemy, isn\'t it?', 'i need a proper bench. bubbling things. glass tubes. a place that smells like cinnamon and lightning.'] },
    { title: 'The lab', how: 'Reach cosiness level 4', test: (g) => (g.progress?.level || 0) >= 4,
      lines: ['ta-da! my very own lab, right by the cottage. don\'t touch the green bottle. or do. it\'s just lemonade.', 'thank you. i\'ve never had a place that was just for my experiments before.'] },
  ] },
  starseer: { room: 'starloft', roomName: 'Star loft', icon: '🔭', chapters: [
    { title: 'A missing star', how: 'Become friends with the Star seer (bond 15)', test: (g) => bondOf(g, 'starseer') >= 15,
      lines: ['there\'s a star i used to watch every night where i lived before. i can\'t find it from here.', 'maybe the sky is just a bit different. or maybe it\'s hiding.'] },
    { title: 'Looking up', how: 'Spend a night in the hollow with her', test: (g) => nightness(g.dayT) > 0.6 && bondOf(g, 'starseer') > 0,
      lines: ['the night here is so clear. come and look with me.', 'that one\'s new. and that one. so many stars i never knew.'] },
    { title: 'Naming the sky', how: 'Name a constellation at the starwatch tower, or see a meteor shower', test: (g) => (g.isles?.d.stars?.length || 0) >= 1 || (g.save.data.depth?.meteors || 0) >= 1,
      lines: ['i found it! my old star. it was there all along, it just had different neighbours now.', 'like me, i suppose. different neighbours. better ones.'] },
    { title: 'The star loft', how: 'Reach cosiness level 5', test: (g) => (g.progress?.level || 0) >= 5,
      lines: ['i made a little loft with a round window in the roof, beside the cottage. so i can see my star every night.', 'you can come and look any time. it\'s our star now.'] },
  ] },
};
const ROOM_SPOT = { greenhouse: { x: HOUSE.cx - HOUSE.hx - 0.29, y: HOUSE.cy + 0.02, r: 0.17 }, lab: { x: HOUSE.cx + HOUSE.hx + 0.29, y: HOUSE.cy + 0.02, r: 0.16 }, starloft: { x: HOME.x - 0.45, y: HOME.y + 0.55, r: 0.15 } };

// ---------- hidden awards ----------
const L = (g) => g.save.data.life || {};
const HIDDEN = [
  { id: 'h_nightowl', icon: '🦉', name: 'Night owl', hint: 'Some friends are only awake very, very late…', desc: 'Visit the hollow after midnight', test: (g) => g.scene === 'game' && new Date().getHours() < 4 },
  { id: 'h_tidy', icon: '🧹', name: 'Spick and span', hint: 'Someone likes things neat…', desc: 'Friends did 10 chores', test: (g) => ((L(g).stats?.sweeps || 0) + (L(g).stats?.waters || 0)) >= 10 },
  { id: 'h_socks', icon: '🧦', name: 'Sock mountain', hint: 'Where do they all come from?', desc: 'Have 3 stray socks lying about at once', test: (g) => (g.items?.live() || []).filter((i) => /sock/.test(i.name)).length >= 3 },
  { id: 'h_wishes', icon: '💭', name: 'Mind reader', hint: 'Watch the little bubbles over their heads…', desc: 'Grant 5 daydreams', test: (g) => (L(g).stats?.granted || 0) >= 5 },
  { id: 'h_letters', icon: '💌', name: 'Pen pal', hint: 'Check the 📮 now and then', desc: 'Receive 10 letters', test: (g) => (L(g).mail?.length || 0) >= 10 },
  { id: 'h_conga', icon: '💃', name: 'Conga champions', hint: 'Da-da-da-da-da-da-da…', desc: 'Three conga lines', test: (g) => (L(g).stats?.congas || 0) >= 3 },
  { id: 'h_napile', icon: '😴', name: 'Rainy day pile', hint: 'What do sleepy friends do when it rains?', desc: 'A nap pile in the rain', test: (g) => (L(g).stats?.naps || 0) >= 1 },
  { id: 'h_glade', icon: '🚪', name: 'Riddle solver', hint: 'A very small door, somewhere in the grove…', desc: 'Open the secret glade', test: (g) => !!g.isles?.isOpen?.('glade') },
  { id: 'h_cave', icon: '💎', name: 'Behind the waterfall', hint: 'Water hides things…', desc: 'Find the hidden cave', test: (g) => !!g.isles?.d.found?.cave },
  { id: 'h_story', icon: '📖', name: 'Her own room', hint: 'Every witch has a story, if you listen', desc: 'Finish a friend\'s storyline', test: (g) => Object.values(g.save.data.progress?.stories || {}).some((n) => n >= 4) },
  { id: 'h_seasons', icon: '🍂', name: 'Through the year', hint: 'Some things only come in their season', desc: 'Own a seasonal thing', test: (g) => NEW_DECOR.some((d) => d.season && (g.home?.d.owned[d.id] || 0) > 0) },
  { id: 'h_cozy10', icon: '🌠', name: 'Coziest hollow', hint: 'Keep making it cozier…', desc: 'Reach cosiness level 10', test: (g) => (g.progress?.best || 0) >= 10 },
];
for (const a of HIDDEN) if (!ACHIEVEMENTS.some((x) => x.id === a.id)) ACHIEVEMENTS.push({ ...a, hidden: true });

export class Progress {
  constructor(game) {
    this.g = game; game.progress = this;
    const d = game.save.data;
    this.d = d.progress ||= {};
    this.d.best ||= 1; this.d.stories ||= {}; this.d.seasonSeen ||= {}; this.d.rewarded ||= {};
    this.level = this.d.best; this.best = this.d.best; this.score = 0; this.parts = [];
    this.t = 0; this.checkT = 1.5; this.storyT = rand(20, 40); this.roomT = rand(60, 120);
    this.rooms = {};
    // HUD chip: 🏡 cozy level with a little bar
    this.chip = el('button', { class: 'hud-cozy', 'aria-label': 'Hollow cosiness', onclick: () => this.open() }, el('span', { class: 'cz-ico' }, '🏡'), this.chipLv = el('b', {}, '1'), el('span', { class: 'cz-bar' }, this.chipBar = el('i', {})));
    game.hud?.append(this.chip);
    // shop filter: cozy-level decor and seasonal decor
    this.shows = (d) => {
      if (d.cozy && this.best < d.cozy) return false;
      if (d.season && d.season !== season().key && !(game.home?.d.owned[d.id] > 0)) return false;
      return true;
    };
    // islands open for free at cosiness levels
    this.freeIsle = (id) => Object.entries(COZY_REWARDS).some(([lv, r]) => r.isle === id && this.best >= +lv);
    // rooms are solid and keep decor out
    const H = game.home;
    if (H) {
      const cp = H.canPlace.bind(H);
      H.canPlace = (x, y, def, ignore) => { for (const k in this.rooms) { const s = ROOM_SPOT[k]; if (Math.hypot(x - s.x, y - s.y) < s.r + (def?.r || 0.05) * 0.8) return 'crowded'; } return cp(x, y, def, ignore); };
    }
    for (const [sp, S] of Object.entries(STORIES)) if ((this.d.stories[sp] || 0) >= 4) this.buildRoom(S.room);
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'cozy' || cmd === 'cosy' || cmd === 'cosiness' || cmd === 'coziness') { this.open(); return true; }
      if (cmd === 'stories' || cmd === 'storyline') { this.open('stories'); return true; }
      if (cmd === 'seasons' || cmd === 'seasonal') { this.open('seasons'); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    this.recalc(true);
  }

  // ---------- cosiness ----------
  recalc(silent = false) {
    const g = this.g, H = g.home, parts = [];
    const add = (label, n) => { if (n > 0) parts.push([label, Math.round(n)]); };
    if (H?.d.bridge) {
      const placed = H.d.placed.filter((r) => r.id !== 'painting');
      add('🪴 decor & furniture', placed.reduce((s, r) => { const d = DECOR.find((x) => x.id === r.id); return s + (d?.hobby ? 5 : r.id === 'plot' ? 2 : d?.cozy || d?.season ? 5 : 3); }, 0));
      add('🏡 cottage extras', H.d.extras.length * 4 + Math.max(0, H.d.paints.length - 3));
      add('🌉 the bridge', 5);
    }
    const ch = g.world.characters;
    add('👭 friends', ch.length * 6);
    if (ch.length) add('😊 happy friends', ch.reduce((s, c) => s + (c.brain?.s.mood ?? 50), 0) / ch.length / 5);
    add('🗺️ islands', (g.isles ? ['grove', 'pond', 'tower', 'cloud', 'glade'].filter((k) => g.isles.isOpen(k)).length : 0) * 10);
    add('🐦 residents', (g.save.data.art?.residents?.length || 0) * 6);
    add('🖼️ paintings hung', (H?.d.placed.filter((r) => r.id === 'painting').length || 0) * 3);
    add('📖 friend rooms', Object.keys(this.rooms).length * 8);
    this.parts = parts;
    this.score = parts.reduce((s, [, n]) => s + n, 0);
    let lv = 1; for (let i = 0; i < LEVELS.length; i++) if (this.score >= LEVELS[i]) lv = i + 1;
    this.level = Math.max(lv, 1);
    if (this.level > this.best) { const from = this.best; this.best = this.d.best = this.level; if (!silent) for (let l = from + 1; l <= this.level; l++) this.levelUp(l); else for (let l = from + 1; l <= this.level; l++) this.d.rewarded[l] = 1; }
    this.level = Math.max(this.level, this.best);
    const lo = LEVELS[this.best - 1] || 0, hi = LEVELS[this.best] ?? null;
    this.chipLv.textContent = String(this.best);
    this.chipBar.style.width = hi == null ? '100%' : `${clamp((this.score - lo) / (hi - lo)) * 100}%`;
    this.chip.title = hi == null ? `Cosiness ${this.score} · top level!` : `Cosiness ${this.score} / ${hi} for level ${this.best + 1}`;
  }
  levelUp(l) {
    const g = this.g; if (this.d.rewarded[l]) return; this.d.rewarded[l] = 1;
    const r = COZY_REWARDS[l];
    g.ui.toast(`🏡 The hollow feels cozier! Level ${l}${r ? ' · ' + r.text : ''}`, { icon: '✨', ms: 4200 });
    g.after(0.4, () => g.shards?.add?.(l === 9 ? 40 : 5 + l * 2, 'cozy'));
    g.audio.sfx('chime', { pitch: 1.1 }); g.after(0.25, () => g.audio.sfx('chime', { pitch: 1.4 }));
    g.particles.burst('confetti', 0, 0.1, 0.3, 22);
    const c = pick(g.world.characters.filter((x) => !x.anim.sleeping));
    if (c) g.after(1.2, () => { const l2 = lineFor(c, 'cozy_level', { ...g.chat.env(c), noExtras: true }); if (l2?.text) g.chat.say(c, l2.text, l2.emotion || 'joy'); });
    g.save.markDirty?.();
  }

  // ---------- storylines ----------
  storyFor(c) { return STORIES[c.look?.species]; }
  checkStories() {
    const g = this.g; if (g.ui.modalOpen || g.home?.placing || g.games?.busy?.()) return;
    for (const c of g.world.characters) {
      const S = this.storyFor(c); if (!S) continue;
      const done = this.d.stories[c.look.species] || 0; if (done >= S.chapters.length) continue;
      const ch = S.chapters[done]; let ok = false; try { ok = ch.test(g); } catch { ok = false; }
      if (!ok || c.anim.sleeping || g.speech.sayingFor(c)) continue;
      this.playChapter(c, S, done);
      return;
    }
  }
  playChapter(c, S, i) {
    const g = this.g, ch = S.chapters[i], sp = c.look.species;
    this.d.stories[sp] = i + 1; g.save.markDirty?.();
    g.ui.toast(`📖 ${c.name}'s story · chapter ${i + 1}: ${ch.title}`, { icon: S.icon, ms: 4000 });
    c.brain?.set?.('idle', ch.lines.length * 4 + 3); c.stop?.();
    ch.lines.forEach((t, k) => g.after(1.2 + k * 4.2, () => { if (g.world.characters.includes(c)) g.speech.say(c, t, k === ch.lines.length - 1 ? 'love' : 'content', { hold: 3.4 }); }));
    remember(c, { what: 'story:' + i, clause: ch.lines[0].replace(/[.!?].*$/, ''), kind: 'story', valence: 0.8 });
    if (i === S.chapters.length - 1) g.after(1.2 + ch.lines.length * 4.2, () => { this.buildRoom(S.room, true); this.recalc(); });
  }
  buildRoom(id, fanfare = false) {
    if (this.rooms[id]) return;
    const g = this.g, s = ROOM_SPOT[id], grp = new THREE.Group(), u = { glow: [], spin: [] };
    grp.position.set(s.x * W, 0, s.y * W);
    if (id === 'greenhouse') {
      grp.add(at(box(2.6, 0.12, 2.2, '#e8d8c0', 0.02), 0, 0.06, 0));
      const glass = at(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2.0), new THREE.MeshBasicMaterial({ color: '#d8f5e6', transparent: true, opacity: 0.32, depthWrite: false })), 0, 0.92, 0); grp.add(glass);
      const roof = at(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.0, 12, 1, true, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#e6fff0', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })), 0, 1.72, 0); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.y = 1; grp.add(roof);
      for (const x of [-1.2, 0, 1.2]) for (const z of [-1, 1]) grp.add(at(box(0.07, 1.7, 0.07, '#ffffff', 0.01), x, 0.92, z));
      for (let i = 0; i < 7; i++) { const x = rand(-0.9, 0.9), z = rand(-0.7, 0.7); grp.add(at(cyl(0.12, 0.09, 0.2, '#d48f6a', 8, 0.01), x, 0.22, z)); grp.add(at(ball(rand(0.15, 0.24), pick(['#6fbf8a', '#8fd0a4', '#a8e0b8']), 0.012), x, 0.45, z)); if (chance(0.5)) grp.add(at(ball(0.06, pick(['#ffb3c7', '#ffe39b', '#c9b0f0']), 0), x, 0.6, z)); }
      grp.add(at(glowBall(0.12, '#d8f0ff', u), 0, 0.5, 0));  // the silver-leaf plant
    } else if (id === 'lab') {
      grp.add(at(box(2.2, 1.6, 1.9, '#b7a0d0', 0.025), 0, 0.8, 0));
      const roof = at(M(new THREE.ConeGeometry(1.75, 0.9, 4), '#7a3f62'), 0, 2.05, 0); roof.rotation.y = Math.PI / 4; grp.add(roof);
      grp.add(at(box(0.6, 1.0, 0.06, '#7a5f8e', 0.015), 0, 0.5, 0.96));
      const win = at(new THREE.Mesh(new THREE.CircleGeometry(0.25, 14), toon('#9fe3c8', { emissive: '#6fd0a4', emissiveIntensity: 0.4 })), 0.65, 1.1, 0.96); u.glow.push(win); grp.add(win);
      grp.add(at(cyl(0.12, 0.12, 0.9, '#8a8a9a', 8, 0.012), -0.7, 2.0, -0.3));
      for (const [x, c] of [[-0.5, '#ffb3c7'], [-0.2, '#9fe3c8'], [0.6, '#ffe39b']]) { const f = at(glowBall(0.1, c, u), x, 1.75, 0.97); grp.add(f); }
      this.labPuffT = 0;
    } else if (id === 'starloft') {
      grp.add(at(cyl(1.0, 1.1, 1.3, '#9a8fc4', 14, 0.025), 0, 0.65, 0));
      const dome = at(M(new THREE.SphereGeometry(1.05, 16, 10, 0, TAU, 0, Math.PI / 2), '#3f3a6e'), 0, 1.3, 0); grp.add(dome);
      const win = at(new THREE.Mesh(new THREE.CircleGeometry(0.35, 14), toon('#c9b0f0', { emissive: '#8a5ad8', emissiveIntensity: 0.5 })), 0, 2.0, 0.55); win.rotation.x = -0.9; u.glow.push(win); grp.add(win);
      grp.add(at(box(0.55, 0.95, 0.06, '#5a4f8e', 0.015), 0, 0.48, 1.07));
      for (let i = 0; i < 6; i++) { const a = rand(TAU); grp.add(at(glowBall(0.04, '#ffe39b', u), Math.cos(a) * 0.9, 1.4 + rand(0, 0.5), Math.sin(a) * 0.9)); }
    }
    g.renderer.scene.add(grp);
    this.rooms[id] = { grp, u, s };
    // move any decor that was standing there
    const H = g.home;
    if (H) {
      let moved = false;
      for (const r of H.d.placed) if (Math.hypot(r.x - s.x, r.y - s.y) < s.r + 0.06) { for (let k = 0; k < 60; k++) { const a = rand(TAU), rr = rand(0.25, HOME.r - 0.15); const x = HOME.x + Math.cos(a) * rr, y = HOME.y + Math.sin(a) * rr; const d = DECOR.find((q) => q.id === r.id); if (d && !H.canPlace(x, y, d, r)) { r.x = x; r.y = y; moved = true; break; } } }
      if (moved) H.rebuildDecor();
    }
    if (fanfare) {
      g.particles.burst('confetti', s.x, s.y, 0.2, 24); g.particles.burst('sparkle', s.x, s.y, 0.25, 16, { color: '#ffe39b' });
      g.audio.sfx('chime', { pitch: 1.2 });
      const sp = Object.keys(STORIES).find((k) => STORIES[k].room === id);
      g.ui.toast(`${STORIES[sp].icon} ${STORIES[sp].roomName} built on the home island!`, { icon: '🏡', ms: 4000 });
      if (g.home && !g.home.visiting) g.home.toggleVisit(true);
    }
  }
  visitRoom() {
    const g = this.g;
    for (const c of g.world.characters) {
      const S = this.storyFor(c); if (!S || !this.rooms[S.room] || c.anim.sleeping || c.using || c.action || !chance(0.5)) continue;
      if (g.life?.inGroup?.(c) || g.hobbies?.busy?.has(c)) continue;
      const s = ROOM_SPOT[S.room], x = s.x, y = s.y + s.r + 0.05;
      c.stayHomeUntil = Math.max(c.stayHomeUntil || 0, Date.now() + 90 * 1000);
      c.brain?.set?.('idle', 30); c.moveTo(x, y, 0.2);
      g.after(14, () => { if (!g.world.characters.includes(c) || c.anim.sleeping) return; if (Math.hypot(c.x - x, c.y - y) < 0.12) { c.lookAt(s.x, s.y, 6); const l = lineFor(c, 'room_' + S.room, { ...g.chat.env(c), noExtras: true }); if (l?.text) g.chat.say(c, l.text, l.emotion); } });
      return;
    }
  }

  // ---------- book ----------
  open(tab = 'cozy') {
    const g = this.g; g.pocketMenu?.close?.(); this.recalc(true);
    let m; const wrap = el('div', { class: 'cz-book' });
    const render = () => {
      wrap.replaceChildren();
      const tabs = [['cozy', '🏡 Cosiness'], ['stories', '📖 Stories'], ['seasons', '🍂 Seasons']];
      wrap.append(el('div', { class: 'pm-chips' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (k === tab ? ' on' : ''), onclick: () => { tab = k; render(); } }, t))));
      if (tab === 'cozy') {
        const hi = LEVELS[this.best] ?? null;
        wrap.append(el('div', { class: 'cz-top' }, el('b', { class: 'cz-big' }, `Level ${this.best}`), el('span', {}, hi == null ? `cosiness ${this.score} · the coziest it gets!` : `cosiness ${this.score} · ${hi - this.score} more for level ${this.best + 1}`),
          el('span', { class: 'cz-bar wide' }, el('i', { style: { width: hi == null ? '100%' : `${clamp((this.score - (LEVELS[this.best - 1] || 0)) / (hi - (LEVELS[this.best - 1] || 0))) * 100}%` } }))));
        wrap.append(el('div', { class: 'cz-parts' }, ...this.parts.map(([l, n]) => el('div', { class: 'cz-part' }, el('span', {}, l), el('b', {}, '+' + n)))));
        wrap.append(el('p', { class: 'pm-hint' }, 'Cosiness grows as you place things, open islands, and keep everyone happy. Your best level is kept, always.'));
        wrap.append(el('div', { class: 'cz-levels' }, ...Object.entries(COZY_REWARDS).map(([lv, r]) => el('div', { class: 'cz-lv' + (this.best >= +lv ? ' got' : '') }, el('b', {}, `Lv ${lv}`), el('span', {}, r.text), el('span', {}, this.best >= +lv ? '✓' : '🔒')))));
      } else if (tab === 'stories') {
        const cards = Object.entries(STORIES).map(([sp, S]) => {
          const here = g.world.characters.find((c) => c.look?.species === sp), done = this.d.stories[sp] || 0;
          const nm = here?.name || { hedgewitch: 'The Hedgewitch', alchemist: 'The Alchemist', starseer: 'The Star seer' }[sp];
          return el('div', { class: 'cz-story' + (here ? '' : ' away') }, el('b', {}, `${S.icon} ${nm} · ${S.roomName}`),
            here ? el('ol', {}, ...S.chapters.map((ch, i) => el('li', { class: i < done ? 'got' : i === done ? 'next' : '' }, i < done ? `✓ ${ch.title}` : i === done ? `${ch.title} — ${ch.how}` : '…'))) : el('p', { class: 'pm-hint' }, 'Her story starts once she lives in the hollow (👭 who might come?).'));
        });
        wrap.append(el('div', { class: 'pm-col' }, ...cards));
      } else {
        const now = season().key; this.d.seasonSeen[now] = 1;
        wrap.append(el('p', { class: 'pm-hint' }, `It's ${season().name.toLowerCase()} ${SEASON_ICON[now]}. Seasonal things are in the 🛍️ Shop only in their season. Once they're yours, they stay forever.`));
        for (const k of ['spring', 'summer', 'autumn', 'winter']) {
          const items = NEW_DECOR.filter((d) => d.season === k);
          wrap.append(el('div', { class: 'cz-season' + (k === now ? ' now' : '') }, el('b', {}, `${SEASON_ICON[k]} ${k[0].toUpperCase() + k.slice(1)}${k === now ? ' · now' : ''}`),
            el('div', { class: 'pm-chips' }, ...items.map((d) => { const own = (g.home?.d.owned[d.id] || 0) > 0, seen = own || this.d.seasonSeen[k];
              return el('span', { class: 'pm-chip' + (own ? ' on' : seen ? '' : ' dim') }, seen ? `${d.icon} ${d.name}${own ? ' ✓' : ''}` : '❔ ???'); }))));
        }
      }
    };
    render();
    m = g.ui.modal('Hollow cosiness', wrap, { wide: true, icon: '🏡' });
  }

  // ---------- per frame ----------
  update(dt) {
    const g = this.g; if (g.scene !== 'game') return;
    this.t += dt;
    if ((this.checkT -= dt) <= 0) { this.checkT = 5; try { this.recalc(this.t < 12); this.d.seasonSeen[season().key] = 1; } catch (e) { console.warn('cozy', e); } }
    if ((this.storyT -= dt) <= 0) { this.storyT = rand(25, 45); try { this.checkStories(); } catch (e) { console.warn('story', e); } }
    if ((this.roomT -= dt) <= 0) { this.roomT = rand(120, 200); try { this.visitRoom(); } catch (e) { console.warn('room', e); } }
    // rooms are solid
    for (const k in this.rooms) {
      const s = this.rooms[k].s;
      for (const c of g.world.characters) { const dx = c.x - s.x, dy = c.y - s.y, d = Math.hypot(dx, dy); if (d < s.r && d > 1e-4) { c.x = s.x + (dx / d) * s.r; c.y = s.y + (dy / d) * s.r; } }
    }
    const lab = this.rooms.lab;
    if (lab && (this.labPuffT -= dt) <= 0) { this.labPuffT = rand(1.5, 3); g.particles.spawn('bubble', lab.s.x - 0.07, lab.s.y - 0.03, 0.22, { vz: 0.12, vx: rand(-0.01, 0.01), vy: 0, life: 2, size: 0.025, color: pick(['#9fe3c8', '#ffb3c7', '#c9b0f0']) }); }
  }
}
