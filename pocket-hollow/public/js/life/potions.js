// Pocket Hollow — the pantry, forage bushes, the potion bench and prank potions.
//
//  🧺 Pantry      a storage chest for things that aren't free to spawn: forage, garden finds, harvests, dug-up
//                 treasures, crafted and bought things. Take them out, feed a friend, or brew with them.
//  🌿 Ingredients grow on forage bushes in the 🍄 mushroom grove (and a few come from gardens and night foraging).
//                 They can't be /spawned: you pick them (tap a ripe bush) or friends forage them.
//  ⚗️ Potion bench a buyable bench (Decor). Pick a witch and two ingredients and she brews there: stirring, bubbles,
//                 a pop… and a bottle goes into HER own potion bag. Witches also brew on their own when the pantry has
//                 a known recipe's ingredients.
//  🧪 Potions      silly ones, mostly pranks: big head, turned into a big frog, lifted up and dropped (bump!), tiny,
//                 giant, giggles, hiccups, squeaky voice, colour swap, boing, duck hat, sneezes, upside-down float,
//                 sleepy, glow. Witches use their own potions on each other when they feel mischievous; you can tell
//                 one to use a potion from the Potions panel.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline } from '../render.js';
import { DECOR, DECOR_BUILDERS } from '../home.js';
import { walkRegion } from '../world.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { resolveItem, CATALOGUE } from '../catalogue.js';
import { buildItemModel } from '../spawn-art.js';
import { rand, pick, chance, dist, clamp, TAU } from '../util.js';

// ---------------------------------------------------------------- data
export const INGREDIENTS = [
  { id: 'frogberry', name: 'frogberry', emoji: '🫐', col: '#7cc77f', where: 'bush', bush: 'Frogberry bush', hint: 'green and spotty, a bit hoppy' },
  { id: 'giggleweed', name: 'giggleweed', emoji: '🌿', col: '#ffd6a0', where: 'bush', bush: 'Giggleweed patch', hint: 'it tickles your nose' },
  { id: 'puffcap', name: 'puffcap spore', emoji: '🍄', col: '#ffb3c7', where: 'bush', bush: 'Puffcap ring', hint: 'puffs up when you squeeze it' },
  { id: 'featherleaf', name: 'featherleaf', emoji: '🪶', col: '#cfe9ff', where: 'bush', bush: 'Feathergrass', hint: 'light as nothing' },
  { id: 'bubblebloom', name: 'bubble bloom', emoji: '🫧', col: '#c9b0f0', where: 'bush', bush: 'Bubble bloom', hint: 'blows bubbles when the wind comes' },
  { id: 'glowcap', name: 'glowcap mushroom', emoji: '🍄', col: '#9fe3c8', where: 'forage' },
  { id: 'moonmoss', name: 'moon moss', emoji: '🌿', col: '#b5e8c8', where: 'forage' },
  { id: 'dewdrop', name: 'dewdrop berry', emoji: '🫐', col: '#8fd0ff', where: 'forage' },
  { id: 'starfern', name: 'starlight fern', emoji: '🌿', col: '#c9e8a8', where: 'forage' },
  { id: 'truffle', name: 'twilight truffle', emoji: '🍄', col: '#5a3e6b', where: 'forage' },
  { id: 'puffball', name: 'fairy puffball', emoji: '🍄', col: '#fff1dc', where: 'forage' },
  { id: 'nightbloom', name: 'nightbloom petal', emoji: '🌸', col: '#c9b0f0', where: 'forage' },
  { id: 'silveracorn', name: 'silver acorn', emoji: '🌰', col: '#d8dde8', where: 'forage' },
  { id: 'mint', name: 'mint leaf', emoji: '🌿', col: '#9fe3a8', where: 'garden' },
  { id: 'honey', name: 'honey', emoji: '🍯', col: '#ffc94a', where: 'garden' },
];
const ING = Object.fromEntries(INGREDIENTS.map((i) => [i.name, i]));
/** Ingredients that only grow in the hollow (garden ones like honey and mint can still be conjured). */
export const isIngredient = (name) => { const n = String(name || '').toLowerCase().trim(); const i = ING[n] || ING[n.replace(/s$/, '')]; return !!i && i.where !== 'garden'; };

export const POTIONS = [
  { id: 'bighead', name: 'Big Head Brew', emoji: '🎈', col: '#ffd6a0', a: 'giggleweed', b: 'puffcap spore', desc: 'Their head puffs up like a balloon for a bit.', prank: true },
  { id: 'frog', name: 'Frogify Fizz', emoji: '🐸', col: '#7cc77f', a: 'frogberry', b: 'dewdrop berry', desc: 'Ribbit! A big frog, just for a little while.', prank: true },
  { id: 'liftdrop', name: 'Up-and-Oops Elixir', emoji: '🪶', col: '#cfe9ff', a: 'featherleaf', b: 'bubble bloom', desc: 'Floats them up, up, up… then lets go. Bump!', prank: true },
  { id: 'tiny', name: 'Shrinking Syrup', emoji: '🤏', col: '#fff1dc', a: 'fairy puffball', b: 'mint leaf', desc: 'Teeny tiny for a minute.', prank: true },
  { id: 'giant', name: 'Giant Gulp', emoji: '🗻', col: '#d8dde8', a: 'silver acorn', b: 'honey', desc: 'Big! Very big! Mind the ceiling.' },
  { id: 'giggle', name: 'Giggle Juice', emoji: '😆', col: '#ffe39b', a: 'giggleweed', b: 'honey', desc: 'Uncontrollable giggles.', prank: true },
  { id: 'hiccup', name: 'Hiccup Tonic', emoji: '🫧', col: '#c9b0f0', a: 'bubble bloom', b: 'dewdrop berry', desc: 'Hic! Bubbly hiccups.', prank: true },
  { id: 'squeak', name: 'Squeaky Voice Potion', emoji: '🐭', col: '#ffb3c7', a: 'puffcap spore', b: 'mint leaf', desc: 'Everything she says comes out squeaky.', prank: true },
  { id: 'swap', name: 'Rainbow Swap', emoji: '🌈', col: '#ffb3c7', a: 'nightbloom petal', b: 'starlight fern', desc: 'Swaps all her colours about.', prank: true },
  { id: 'boing', name: 'Boing Brew', emoji: '🦘', col: '#9fe3c8', a: 'frogberry', b: 'featherleaf', desc: 'Can. Not. Stop. Bouncing.', prank: true },
  { id: 'duck', name: 'Ducky Draught', emoji: '🦆', col: '#ffe066', a: 'frogberry', b: 'bubble bloom', desc: 'Her hat turns into a duck. Quack.', prank: true },
  { id: 'sneeze', name: 'Sneezy Sparkle', emoji: '🤧', col: '#fff6c8', a: 'featherleaf', b: 'moon moss', desc: 'Confetti sneezes!', prank: true },
  { id: 'float', name: 'Topsy-Turvy Tea', emoji: '🙃', col: '#b5e8c8', a: 'moon moss', b: 'glowcap mushroom', desc: 'Floats upside down for a while.', prank: true },
  { id: 'sleepy', name: 'Snooze Syrup', emoji: '😴', col: '#5a3e6b', a: 'twilight truffle', b: 'moon moss', desc: 'An instant little nap.' },
  { id: 'glow', name: 'Glow-in-the-Dark', emoji: '✨', col: '#9fe3c8', a: 'glowcap mushroom', b: 'starlight fern', desc: 'She glows softly. Lovely at night.' },
];
const POT = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
const MYSTERY = { id: 'mystery', name: 'Mystery Muddle', emoji: '❔', col: '#b89ad6', desc: 'Nobody knows. Not even the potion.', prank: true };
POT.mystery = MYSTERY;
const pairKey = (a, b) => [a, b].sort().join('+');
const RECIPE = new Map(POTIONS.map((p) => [pairKey(p.a, p.b), p.id]));

const BUSHES = ['frogberry', 'giggleweed', 'puffcap', 'featherleaf', 'bubblebloom'];
const REGROW_MS = 4 * 60 * 1000;

// ---------------------------------------------------------------- decor: pantry chest + potion bench
const NEW_DECOR = [
  { id: 'pantry', name: 'Pantry chest', icon: '🧺', cost: 10, where: 'both', r: 0.08, desc: 'Keeps forage, harvests and special finds safe for later. Tap it to look inside.', onTap: (g) => g.potions?.openPantry() },
  { id: 'potionbench', name: 'Potion bench', icon: '⚗️', cost: 90, where: 'both', r: 0.1, desc: 'Witches brew silly potions here from foraged ingredients. Tap it to brew.', onTap: (g) => g.potions?.openBench() },
];
for (const d of NEW_DECOR) if (!DECOR.some((x) => x.id === d.id)) DECOR.push(d);
const mk = (geo, col, ol = 0.02) => { const m = new THREE.Mesh(geo, toon(col)); if (ol) outline(m, ol); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
DECOR_BUILDERS.pantry = (g) => {
  g.add(at(mk(new THREE.BoxGeometry(0.9, 0.5, 0.55), '#c98f6a'), 0, 0.25, 0));
  const lid = at(mk(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 14, 1, false, 0, Math.PI), '#b57a5a'), 0, 0.5, 0); lid.rotation.z = Math.PI / 2; g.add(lid);
  for (const x of [-0.3, 0.3]) g.add(at(mk(new THREE.BoxGeometry(0.06, 0.52, 0.57), '#8a5f4e', 0.01), x, 0.26, 0));
  g.add(at(mk(new THREE.BoxGeometry(0.12, 0.14, 0.04), '#ffe39b', 0.01), 0, 0.46, 0.29));
  for (const [x, c] of [[-0.2, '#ff6b6b'], [0.05, '#9fdc7a'], [0.25, '#ffd54f']]) g.add(at(mk(new THREE.SphereGeometry(0.07, 8, 6), c, 0.01), x, 0.78, -0.05));
};
DECOR_BUILDERS.potionbench = (g, u) => {
  const wood = '#a8775a';
  g.add(at(mk(new THREE.BoxGeometry(1.4, 0.08, 0.6), wood), 0, 0.72, 0));
  for (const x of [-0.6, 0.6]) for (const z of [-0.22, 0.22]) g.add(at(mk(new THREE.BoxGeometry(0.08, 0.72, 0.08), '#8a5f4e', 0.01), x, 0.36, z));
  g.add(at(mk(new THREE.BoxGeometry(1.3, 0.05, 0.5), '#8a5f4e', 0.01), 0, 0.2, 0));
  // cauldron with a bubbling brew
  const caul = at(mk(new THREE.SphereGeometry(0.26, 14, 10, 0, TAU, Math.PI * 0.3, Math.PI * 0.7), '#3d3550'), -0.25, 0.98, 0); g.add(caul);
  const brew = at(new THREE.Mesh(new THREE.CircleGeometry(0.21, 18), new THREE.MeshBasicMaterial({ color: '#9fe3a8' })), -0.25, 1.11, 0); brew.rotation.x = -Math.PI / 2; g.add(brew); u.brew = brew;
  g.add(at(mk(new THREE.TorusGeometry(0.22, 0.03, 6, 18), '#5a5068', 0.01), -0.25, 1.1, 0).rotateX(Math.PI / 2));
  const spoon = at(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), '#c98f6a', 0.01), -0.2, 1.22, 0.05); spoon.rotation.z = 0.4; g.add(spoon); u.spoon = spoon;
  // bottles on a little rack
  const cols = ['#ffb3c7', '#9fe3c8', '#ffe39b', '#c9b0f0', '#9fd4f0'];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(); b.position.set(0.12 + i * 0.12, 0.76, -0.12 + (i % 2) * 0.14);
    b.add(at(mk(new THREE.SphereGeometry(0.06, 10, 8), cols[i], 0.01), 0, 0.06, 0)); b.add(at(mk(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 6), cols[i], 0.008), 0, 0.14, 0)); b.add(at(mk(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 6), '#c98f6a', 0), 0, 0.19, 0));
    g.add(b);
  }
  // a hanging sign with a little potion icon
  const post = at(mk(new THREE.BoxGeometry(0.05, 0.7, 0.05), '#8a5f4e', 0.01), 0.66, 1.1, -0.24); g.add(post);
  const sign = at(mk(new THREE.BoxGeometry(0.34, 0.24, 0.04), '#fff1dc', 0.01), 0.66, 1.3, -0.2); g.add(sign);
  g.add(at(mk(new THREE.SphereGeometry(0.06, 8, 6), '#c9b0f0', 0), 0.66, 1.29, -0.17));
};

// ---------------------------------------------------------------- the system
export class Potions {
  constructor(game) {
    this.g = game; game.potions = this; game.pantry = this;
    const D = game.save.data; D.pantry ||= { v: 1, stock: {}, bushes: {}, known: {}, brews: 0, pranks: 0 };
    this.d = D.pantry; this.d.stock ||= {}; this.d.bushes ||= {}; this.d.known ||= {};
    this.t = 0; this.brewing = null; this.prankT = rand(50, 90); this.brewT = rand(80, 140); this.errandT = rand(70, 130); this.errand = null; this.bushObjs = null; this.frogs = new Map();
    // chat words: "/pantry", "/potions", "/brew"
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '') => {
      if (cmd === 'pantry') { this.openPantry(); return true; }
      if (cmd === 'potions' || cmd === 'brew' || cmd === 'bench') { this.openBench(); return true; }
      return prev ? prev(cmd, arg) : false;
    };
  }
  get stock() { return this.d.stock; }
  count(name) { return this.d.stock[name] || 0; }
  total() { return Object.values(this.d.stock).reduce((a, b) => a + b, 0); }
  owns(id) { return (this.g.home?.d?.owned?.[id] || 0) > 0 || (this.g.home?.decorMeshes || []).some((m) => m.rec.id === id); }
  bench() { return (this.g.home?.decorMeshes || []).find((m) => m.rec.id === 'potionbench'); }
  chest() { return (this.g.home?.decorMeshes || []).find((m) => m.rec.id === 'pantry'); }
  reachable(m) { const r = walkRegion(m.rec.x, m.rec.y); return r === 'main' || r === 'home' || this.g.isles?.isWalkable?.(r); }

  /** Put something in the pantry. opts.from = a character (for the little fly-to-pantry moment). */
  add(name, n = 1, { from = null, quiet = false, emoji = null } = {}) {
    const g = this.g; name = String(name).toLowerCase();
    this.d.stock[name] = (this.d.stock[name] || 0) + n;
    if (emoji) (this.d.emoji ||= {})[name] = emoji;
    if (from) g.particles.burst('sparkle', from.x, from.y, from.headHeight * 0.6, 6, { color: ING[name]?.col || '#ffe39b' });
    g.audio.sfx('pop', { pitch: 1.2, vol: 0.6 });
    if (!quiet) g.ui.toast(`${this.emojiOf(name)} ${n > 1 ? n + ' × ' : ''}${name} → 🧺 pantry`, { icon: '🧺', ms: 2200 });
    return true;
  }
  take(name, n = 1) { if ((this.d.stock[name] || 0) < n) return false; this.d.stock[name] -= n; if (this.d.stock[name] <= 0) delete this.d.stock[name]; return true; }
  emojiOf(name) { return ING[name]?.emoji || this.d.emoji?.[name] || CATALOGUE.find((e) => e.name === name)?.emoji || '✨'; }
  /** Store a thing lying in the hollow. */
  store(it) {
    if (!it || it.dead) return;
    this.add(it.name, 1, { emoji: it.emoji, quiet: true });
    this.g.particles.burst('sparkle', it.x, it.y, (it.z || 0) + 0.05, 8, { color: '#ffe39b' });
    this.g.ui.toast(`${it.emoji || '✨'} ${it.name} is safe in the 🧺 pantry`, { icon: '🧺', ms: 2200 });
    it.remove?.();
  }
  /** Take something out of the pantry into the hollow (or straight to a friend to eat). */
  async takeOut(name, { feed = null } = {}) {
    const g = this.g; if (!this.take(name)) return;
    try {
      const r = await resolveItem(name); if (r.status !== 'ok') { this.add(name, 1, { quiet: true }); return; }
      const c = feed || g.world.characters[0], x = c ? c.x + 0.07 : 0, y = c ? c.y + 0.05 : 0.1;
      const [it] = g.items.spawn({ ...r.spec, tags: { ...r.spec.tags, edible: ING[name] ? true : r.spec.tags.edible } }, 1, { x, y });
      if (!it) return;
      it.precious = true; it.vz = 0.4;
      if (feed && it.tags?.edible) g.items.feedWith?.(feed, it);
    } catch (e) { console.warn('pantry', e); this.add(name, 1, { quiet: true }); }
  }

  // ---------------------------------------------------------------- grove bushes
  buildBushes() {
    const g = this.g, I = g.isles; if (!I?.isOpen?.('grove')) return;
    const root = I.roots?.grove?.feat, isle = I.def?.('grove') || (I.ISLES || []).find?.((x) => x.id === 'grove');
    if (!root || this.bushObjs) return;
    const def = isle || { id: 'grove', x: 2.2, y: -1.45, r: 0.78 };
    this.bushObjs = [];
    BUSHES.forEach((id, i) => {
      const ingr = INGREDIENTS.find((x) => x.id === id);
      let x, y; for (let k = 0; k < 14; k++) { const a = (i / BUSHES.length) * TAU + 0.5 + rand(-0.25, 0.25), r = def.r * rand(0.42, 0.62); x = def.x + Math.cos(a) * r; y = def.y + Math.sin(a) * r; if (!I.solidAt?.(def, x, y, 0.08)) break; }
      const grp = new THREE.Group(); grp.position.set((x - def.x) * W, 0, (y - def.y) * W); grp.scale.setScalar(0.9);
      const leaf = id === 'featherleaf' ? '#b9d98a' : id === 'bubblebloom' ? '#8ab8a8' : '#6aa08e';
      if (id === 'puffcap') {
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, s = new THREE.Group(); s.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35); s.add(at(mk(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), '#fff1dc', 0.01), 0, 0.11, 0)); const cap = at(mk(new THREE.SphereGeometry(0.14, 10, 6, 0, TAU, 0, Math.PI / 2), ingr.col, 0.015), 0, 0.2, 0); s.add(cap); grp.add(s); }
      } else if (id === 'featherleaf') {
        for (let k = 0; k < 9; k++) { const b = at(mk(new THREE.ConeGeometry(0.05, 0.9, 5), leaf, 0.01), Math.cos(k) * 0.18, 0.45, Math.sin(k * 1.7) * 0.18); b.rotation.set(Math.sin(k) * 0.3, 0, Math.cos(k) * 0.3); grp.add(b); }
      } else for (let k = 0; k < 5; k++) grp.add(at(mk(new THREE.SphereGeometry(rand(0.26, 0.34), 10, 8), k % 2 ? leaf : '#7fb79e', 0.02), Math.cos(k * 1.3) * 0.22, 0.28 + (k % 3) * 0.08, Math.sin(k * 1.3) * 0.22));
      // the fruit / flowers / fluff that grows back
      const fruit = new THREE.Group(); grp.add(fruit);
      for (let k = 0; k < 9; k++) {
        const a = k * 0.72 + 0.3, r = id === 'puffcap' ? 0.2 : id === 'featherleaf' ? 0.3 : 0.47;
        const f = id === 'bubblebloom' ? new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshToonMaterial({ color: ingr.col, transparent: true, opacity: 0.75 })) : mk(new THREE.SphereGeometry(id === 'featherleaf' ? 0.055 : 0.085, 8, 6), id === 'giggleweed' ? '#ffd6a0' : id === 'frogberry' ? '#b6f06a' : ingr.col, 0.01);
        if (id === 'featherleaf') f.scale.set(0.6, 1.8, 0.6);
        fruit.add(at(f, Math.cos(a) * r, (id === 'puffcap' ? 0.4 : 0.4) + Math.sin(k * 2.1) * 0.16, Math.sin(a) * r));
      }
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshBasicMaterial({ color: ingr.col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.y = 0.4; grp.add(glow);
      root.add(grp);
      const B = { id, ingr, x, y, grp, fruit, glow };
      this.bushObjs.push(B);
      I.addHot?.('grove', x, y, 0.05, () => this.pick(B, null), ingr.bush);
    });
  }
  ripe(B) { return Date.now() - (this.d.bushes[B.id] || 0) > REGROW_MS; }
  pick(B, c) {
    const g = this.g;
    if (!this.ripe(B)) { const left = Math.ceil((REGROW_MS - (Date.now() - (this.d.bushes[B.id] || 0))) / 60000); if (!c) g.ui.toast(`${B.ingr.bush}: growing back (about ${left} min) 🌱`, { icon: B.ingr.emoji }); return false; }
    this.d.bushes[B.id] = Date.now();
    const n = chance(0.35) ? 2 : 1;
    g.particles.burst('sparkle', B.x, B.y, 0.06, 12, { color: B.ingr.col });
    g.audio.sfx('pop', { pitch: 1.4 });
    this.add(B.ingr.name, n, { from: c });
    if (!this.d.firstPick) { this.d.firstPick = true; g.after(1.2, () => g.ui.toast('Ingredients only grow here. Brew them into potions at a ⚗️ Potion bench (🏡 Decor).', { icon: '🌿', ms: 5200 })); }
    return true;
  }

  // ---------------------------------------------------------------- brewing
  recipeFor(a, b) { return RECIPE.get(pairKey(a, b)) || 'mystery'; }
  canBrew(c) { return c && !c.anim.sleeping && !c.using && !this.brewing && this.g.world.characters.includes(c); }
  /** A witch walks to the bench and brews a and b. Returns false (with a reason toast) if she can't. */
  brew(c, a, b, { quiet = false } = {}) {
    const g = this.g, m = this.bench();
    const no = (t) => { if (!quiet) g.ui.toast(t, { icon: '⚗️' }); return false; };
    if (!m) return no('You need a ⚗️ Potion bench first (🏡 Decor).');
    if (!this.reachable(m)) return no('The potion bench is on an island nobody can reach yet.');
    if (this.brewing) return no(`${this.brewing.c.name} is already brewing. One cauldron at a time!`);
    if (!this.canBrew(c)) return no(`${c?.name || 'She'} is busy right now.`);
    if (a === b ? this.count(a) < 2 : (this.count(a) < 1 || this.count(b) < 1)) return no('Not enough of those in the pantry. Forage in the 🍄 grove!');
    this.take(a); this.take(b);
    c.brain?.set?.('idle', 40);
    this.brewing = { c, a, b, m, t: 0, phase: 'walk', id: this.recipeFor(a, b) }; c.busyWith = 'brew';
    c.moveTo(m.rec.x + 0.06, m.rec.y + 0.08, 0.22);
    this.say(c, 'potion_brew_start', { itemName: a });
    return true;
  }
  tickBrew(dt) {
    const B = this.brewing; if (!B) return;
    const g = this.g, c = B.c, m = B.m; B.t += dt;
    if (!g.world.characters.includes(c) || B.t > 45) { this.add(B.a, 1, { quiet: true }); this.add(B.b, 1, { quiet: true }); this.brewing = null; c.pose = null; if (c.busyWith === 'brew') c.busyWith = null; return; }
    if (B.phase === 'walk') { if (c.arrived?.(0.05) || dist(c.x, c.y, m.rec.x + 0.06, m.rec.y + 0.08) < 0.06 || B.t > 20) { B.phase = 'stir'; B.t2 = 0; c.stop?.(); c.lookAt(m.rec.x - 0.02, m.rec.y, 12); c.pose = { kind: 'dig' }; c.poseBy = 'use'; g.audio.sfx('splash', { vol: 0.3 }); } return; }
    B.t2 += dt;
    const u = m.u || m.obj.userData.u || {}; if (u.spoon) u.spoon.rotation.y = B.t2 * 4;
    if (u.brew) u.brew.material.color.set(POT[B.id]?.col || '#9fe3a8');
    const [bx, by] = [m.rec.x - 0.03, m.rec.y];
    if (chance(dt * 6)) g.particles.spawn('bubble', bx + rand(-0.02, 0.02), by, 0.12, { vz: 0.12, life: 1, size: 0.016, color: POT[B.id]?.col || '#9fe3a8' });
    if (chance(dt * 1.5)) g.audio.sfx('pop', { pitch: rand(1.3, 1.8), vol: 0.3 });
    if (B.t2 > 6 && !B.done) {
      B.done = true; c.pose = null; this.brewing = null; if (c.busyWith === 'brew') c.busyWith = null;
      const P = POT[B.id], inv = (c.data.potions ||= {});
      inv[B.id] = (inv[B.id] || 0) + 1;
      const known = !!this.d.known[B.id]; this.d.known[B.id] = (this.d.known[B.id] || 0) + 1; this.d.brews++;
      g.particles.burst('star', bx, by, 0.15, 12, { color: P.col }); g.audio.sfx('sparkle'); c.jump?.(0.3); c.setEmotion('joy', 2);
      g.ui.toast(`${P.emoji} ${c.name} brewed ${B.id === 'mystery' ? 'a Mystery Muddle' : P.name}!${known ? '' : ' (new recipe!)'} It's in her potion bag.`, { icon: '⚗️', ms: 3600 });
      this.say(c, B.id === 'mystery' ? 'potion_brew_mystery' : 'potion_brew_done', { itemName: P.name.toLowerCase() });
      remember(c, { what: 'brew:' + B.id, clause: `i brewed ${P.name.toLowerCase()} at the potion bench`, kind: 'activity', valence: 0.7, activity: 'brewing potions' });
      g.growth?.xp?.(c, 3, 'brew');
    }
  }
  /** Friends brew on their own when the pantry has something they know how to make. */
  autoBrew() {
    const g = this.g, m = this.bench(); if (!m || this.brewing || !this.reachable(m)) return;
    const options = POTIONS.filter((p) => this.d.known[p.id] && (p.a === p.b ? this.count(p.a) >= 2 : this.count(p.a) && this.count(p.b)));
    const c = g.world.characters.filter((x) => x.model?.humanoid && this.canBrew(x) && ['idle', 'wander'].includes(x.brain?.state) && !g.speech.sayingFor(x) && !this.errand).sort(() => Math.random() - 0.5)[0];
    if (!c) return;
    // curious witches experiment with whatever's in the pantry (that's how new recipes get found)
    const have = INGREDIENTS.filter((i) => this.count(i.name) > 0).map((i) => i.name);
    const curious = (c.data.traits?.playfulness ?? 0) + (c.brain?.s?.curiosity ?? 50) / 100;
    if (have.length >= 2 && (!options.length || chance(clamp(0.2 + curious * 0.2, 0.1, 0.5)))) {
      const unknown = [];
      for (let i = 0; i < have.length; i++) for (let j = i + 1; j < have.length; j++) { const id = this.recipeFor(have[i], have[j]); if (id !== 'mystery' && !this.d.known[id]) unknown.push([have[i], have[j]]); }
      const pair = unknown.length && chance(0.6) ? pick(unknown) : (() => { const a = pick(have); return [a, pick(have.filter((x) => x !== a))]; })();
      this.brew(c, pair[0], pair[1], { quiet: true }); return;
    }
    if (options.length) { const p = pick(options); this.brew(c, p.a, p.b, { quiet: true }); }
  }

  // ---------------------------------------------------------------- using potions
  potionsOf(c) { return Object.entries(c?.data?.potions || {}).filter(([, n]) => n > 0); }
  /** c uses potion id on target (or herself). */
  use(c, id, target = null) {
    const g = this.g, inv = c?.data?.potions; if (!inv?.[id]) return false;
    const P = POT[id]; if (!P) return false;
    target ||= c;
    inv[id]--; if (inv[id] <= 0) delete inv[id];
    const self = target === c;
    c.lookAt?.(target.x, target.y, 2);
    if (self) { c.emote('🧪'); g.audio.sfx('pop', { pitch: 0.7 }); this.say(c, 'potion_drink', { itemName: P.name.toLowerCase() }); g.after(0.8, () => this.apply(target, id, c)); }
    else {
      // a little bottle arcs over and splashes
      this.say(c, 'potion_prank', { itemName: P.name.toLowerCase(), otherCharacter: target.name });
      g.audio.sfx('whoosh', { vol: 0.4 });
      const steps = 10; for (let i = 1; i <= steps; i++) g.after(0.06 * i + 0.5, () => { const k = i / steps; g.particles.spawn('sparkle', c.x + (target.x - c.x) * k, c.y + (target.y - c.y) * k, c.headHeight * 0.8 + Math.sin(k * Math.PI) * 0.15, { vz: 0, vx: 0, vy: 0, life: 0.4, size: 0.025, color: P.col }); });
      g.after(1.2, () => { if (!g.world.characters.includes(target)) return; g.particles.burst('bubble', target.x, target.y, target.headHeight, 10, { color: P.col }); g.audio.sfx('splash', { vol: 0.5 }); this.apply(target, id, c); g.after(1.6, () => this.react(target, c, id)); });
      this.d.pranks++;
    }
    return true;
  }
  apply(t, id, by) {
    const g = this.g, fx = g.magic?.fx; if (!fx) return;
    if (t.anim?.sleeping && id !== 'sleepy') t.brain?.wake?.();
    const add = (o) => fx.addChar(t, { t: 0, ...o });
    if (id === 'mystery') id = pick(['bighead', 'hiccup', 'sneeze', 'boing', 'giggle', 'squeak', 'tiny']);
    switch (id) {
      case 'bighead': add({ kind: 'bighead', dur: 14, to: 1.75 }); g.audio.sfx('boing', { pitch: 0.7 }); break;
      case 'frog': this.frogify(t, 14); add({ kind: 'frog', dur: 14 }); break;
      case 'liftdrop': t.stop?.(); t.brain?.set?.('idle', 6); add({ kind: 'liftdrop', dur: 4.2 }); g.audio.sfx('whoosh'); break;
      case 'tiny': add({ kind: 'scale', dur: 20, to: 0.5 }); g.audio.sfx('squeak', { pitch: 1.5 }); break;
      case 'giant': add({ kind: 'scale', dur: 16, to: 1.5 }); g.audio.sfx('boing', { pitch: 0.6 }); break;
      case 'giggle': add({ kind: 'giggle', dur: 10, beat: 0 }); break;
      case 'hiccup': add({ kind: 'hiccups', dur: 10, beat: 0.4, col: '#c9b0f0' }); break;
      case 'squeak': { if (!fx.has(t, 'squeak')) { const v = t.look.voice || 1; (t.data.magicRestore ||= {}).voice ??= v; t.look.voice = v * 1.45; } add({ kind: 'squeak', dur: 25 }); g.audio.sfx('squeak', { pitch: 1.4 }); break; }
      case 'swap': fx.colorSwap(t, 20); g.audio.sfx('sparkle'); break;
      case 'boing': add({ kind: 'bounce', dur: 9, beat: 0, power: 0.5 }); break;
      case 'duck': t.model?.setFx('fx_duck'); add({ kind: 'backfire', dur: 12 }); g.after(0.3, () => g.audio.sfx('quack')); g.after(3, () => g.audio.sfx('quack')); break;
      case 'sneeze': add({ kind: 'sneeze', dur: 8, beat: 0.3, cols: ['#ffb3c7', '#ffe39b', '#9fe3c8', '#c9b0f0'] }); break;
      case 'float': t.stop?.(); t.brain?.set?.('idle', 9); add({ kind: 'float', dur: 8, flip: true }); break;
      case 'sleepy': t.yawn?.(); g.after(1, () => { if (!g.world.characters.includes(t)) return; t.forcedSleep = true; t.brain?.set?.('sleep', 12); }); g.after(13, () => { if (t.forcedSleep) { t.forcedSleep = false; t.brain?.wake?.(); } }); break;
      case 'glow': add({ kind: 'glow', dur: 30, cols: ['#9fe3c8', '#fff6c8', '#c9e8a8'], rate: 9 }); break;
    }
    if (by && by !== t) { t.data.pranked = (t.data.pranked || 0) + 1; g.save.data.flags.potionPranks = (g.save.data.flags.potionPranks || 0) + 1; }
  }
  react(t, by, id) {
    const g = this.g; if (!g.world.characters.includes(t)) return;
    const bold = (t.data.traits?.boldness ?? 0), play = (t.data.traits?.playfulness ?? 0);
    this.say(t, 'potion_victim', { otherCharacter: by.name });
    // payback: playful ones throw one back if they have a potion
    if (play > 0.1 && this.potionsOf(t).length && chance(0.4)) g.after(rand(4, 7), () => { const p = this.potionsOf(t).find(([k]) => POT[k]?.prank); if (p && g.world.characters.includes(by)) this.use(t, p[0], by); });
    else if (bold < -0.3 && chance(0.4)) g.after(2.5, () => { t.emote('💧'); t.setEmotion('sad', 2); });
    // friends nearby laugh
    for (const o of g.world.characters) if (o !== t && o !== by && dist(o.x, o.y, t.x, t.y) < 0.9 && !o.anim.sleeping && chance(0.6)) g.after(rand(0.4, 1.5), () => { o.emote(pick(['😆', 'ha!', '😂'])); g.audio.sfx('giggle', { pitch: o.look.voice }); });
    remember(t, { what: 'potion-prank:' + by.name, clause: `${by.name} splashed me with ${POT[id]?.name.toLowerCase() || 'a potion'}`, kind: 'social', valence: 0.2, other: by.name, activity: 'potion pranks' });
  }
  autoPrank() {
    const g = this.g;
    const cands = g.world.characters.filter((c) => c.model?.humanoid && this.potionsOf(c).some(([k]) => POT[k]?.prank) && !c.anim.sleeping && !c.using && ['idle', 'wander'].includes(c.brain?.state));
    const c = cands.sort((a, b) => (b.data.traits?.playfulness ?? 0) - (a.data.traits?.playfulness ?? 0))[0]; if (!c) return;
    if ((c.data.traits?.playfulness ?? 0) < -0.2 && chance(0.7)) return;
    const t = g.world.characters.filter((o) => o !== c && !o.anim.sleeping && dist(o.x, o.y, c.x, c.y) < 1.2 && walkRegion(o.x, o.y) === walkRegion(c.x, c.y))[0]; if (!t) return;
    const [id] = pick(this.potionsOf(c).filter(([k]) => POT[k]?.prank));
    this.use(c, id, t);
  }
  /** Big frog disguise: hide the witch's model and show a big friendly frog in her place. */
  frogify(c, dur) {
    if (!c.model?.root || this.frogs.has(c.id)) return;
    try {
      const frog = buildItemModel({ shape: 'frog', hex: '#7cc77f', emoji: '🐸', tags: {}, name: 'frog' });
      const k = (c.model.root.userData.height || 2) * 0.6; frog.scale.setScalar(k); frog.rotation.y = 0;
      const hidden = []; for (const ch of c.model.root.children) if (ch.visible) { hidden.push(ch); ch.visible = false; }
      c.model.root.add(frog);
      this.frogs.set(c.id, { frog, hidden, c });
      this.g.particles.burst('pop', c.x, c.y, c.headHeight * 0.5, 6, { color: '#7cc77f' }); this.g.audio.sfx('poof'); this.g.after(0.4, () => this.g.audio.sfx('ribbit'));
    } catch (e) { console.warn('frog', e); }
  }
  unfrog(c) {
    const F = this.frogs.get(c.id); if (!F) return;
    try { c.model?.root.remove(F.frog); for (const ch of F.hidden) ch.visible = true; } catch (e) { console.warn(e); }
    this.frogs.delete(c.id);
    this.g.particles.burst('pop', c.x, c.y, c.headHeight * 0.5, 6, { color: '#ffe39b' }); this.g.audio.sfx('poof');
    this.say(c, 'potion_unfrog');
  }

  say(c, pool, extra = {}) {
    const g = this.g; if (!c || c.anim?.sleeping || g.speech.sayingFor(c)) return;
    try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) { g.speech.say(c, l.text, l.emotion || 'happy', { hold: 2.2 }); g.chat.pushLog?.(c.name, l.text); } } catch (e) { console.warn('potion say', e); }
  }

  // ---------------------------------------------------------------- errands: friends forage, tidy into the chest and grab snacks on their own
  errandFree() {
    const g = this.g;
    return g.world.characters.filter((c) => c.model?.humanoid && !c.busyWith && !c.anim.sleeping && !c.using && !c.action && !c.pose && !g.games?.busy?.(c) && !g.magic?.casting?.has(c.id) && !(g.home?.sitters?.has(c)) && ['idle', 'wander'].includes(c.brain?.state) && this.brewing?.c !== c && !this.frogs.has(c.id) && g.fourthWall?.cur?.c !== c && g.bigTree?.sitter?.c !== c);
  }
  startErrand(kind = null, who = null) {
    const g = this.g; if (this.errand) return false;
    const free = who ? [who] : this.errandFree(); if (!free.length) return false;
    const chest = this.chest(), chestOk = chest && this.reachable(chest);
    const ripe = (this.bushObjs || []).filter((B) => this.ripe(B));
    const groveOk = ripe.length && g.isles?.isWalkable?.('grove');
    const snacks = chestOk ? Object.keys(this.d.stock).filter((n) => !ING[n] && (CATALOGUE.find((e) => e.name === n)?.tags?.edible ?? /apple|berry|cake|bread|cookie|pie|carrot|pear|plum|peach|honey|muffin|bun|lettuce|tomato|pepper|cuke|cucumber|melon|grape|banana|orange|biscuit|sandwich|soup/.test(n))) : [];
    const strays = chestOk ? g.items.live().filter((it) => !it.carriedBy && !it.held && !it.treasured && !it.wornBy && it.tags?.category !== 'animal' && (it.precious || ING[it.name] || it.tags?.edible) && (g.time - (it.born || 0)) > 90 && walkRegion(it.x, it.y) === walkRegion(chest.rec.x, chest.rec.y)) : [];
    const opts = [];
    if (groveOk) opts.push('forage');
    if (strays.length) opts.push('store');
    const hungry = free.filter((c) => (c.brain?.s?.hunger ?? 0) > 55);
    if (snacks.length && hungry.length) opts.push('snack');
    if (kind && !opts.includes(kind)) return false;
    kind ||= pick(opts); if (!kind) return false;
    let c = kind === 'snack' ? (who || pick(hungry)) : pick(free);
    const go = (x, y, sp = 0.22) => { c.busyWith = 'errand'; c.brain?.set?.('social', 60); c.moveTo(x, y, sp); };
    if (kind === 'forage') {
      // tidy, curious and playful friends love a forage walk
      c = who || free.sort((a, b) => ((b.data.traits?.playfulness ?? 0) - (a.data.traits?.playfulness ?? 0)))[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * free.length)];
      const B = ripe.sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0];
      this.errand = { kind, c, t: 0, B, n: 0 }; go(B.x + 0.05, B.y + 0.04);
      this.say(c, 'errand_forage');
    } else if (kind === 'store') {
      const it = strays.sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0];
      this.errand = { kind, c, t: 0, it, chest, phase: 'fetch' }; go(it.x, it.y);
    } else if (kind === 'snack') {
      const n = pick(snacks); this.errand = { kind, c, t: 0, name: n, chest }; go(chest.rec.x + 0.05, chest.rec.y + 0.06);
      this.say(c, 'errand_snack', { itemName: n });
    }
    return true;
  }
  tickErrand(dt) {
    const E = this.errand; if (!E) return;
    const g = this.g, c = E.c; E.t += dt;
    const done = () => { this.errand = null; if (c.busyWith === 'errand') c.busyWith = null; if (c.brain?.state === 'social') c.brain.set('idle', 2); };
    // someone borrowed her (a lesson, a hug, a game…): wait, then pick the errand back up where she left off
    if (c.brain?.state !== 'social' && !c.anim.sleeping && g.world.characters.includes(c)) {
      E.lost = (E.lost || 0) + dt; E.t -= dt;
      const freeAgain = ['idle', 'wander'].includes(c.brain?.state) && !c.using && !c.action && !g.magic?.casting?.has(c.id) && !c.pose;
      if (freeAgain && E.lost > 1.5) { E.lost = 0; c.brain.set('social', 60); c.busyWith = 'errand'; const T = E.kind === 'forage' ? E.B : E.kind === 'store' && E.phase === 'fetch' ? E.it : E.chest?.rec, off = E.kind === 'forage' || !(E.kind === 'store' && E.phase === 'fetch') ? 1 : 0; if (T) c.moveTo(T.x + off * 0.05, T.y + off * (E.kind === 'forage' ? 0.04 : 0.06), 0.22); return; }
      if (E.lost < 40) return;
    }
    if (!g.world.characters.includes(c) || c.anim.sleeping || c.brain?.state !== 'social' || E.t > 120) {
      if (c.busyWith === 'errand') c.busyWith = null;
      this.lastEnd = `${E.kind}: ${c.anim.sleeping ? 'asleep' : c.brain?.state !== 'social' ? 'brain ' + c.brain?.state : 'timeout'}`; if (E.it && E.it.carriedBy === c) { E.it.carriedBy = null; E.it.carryT = 0; } done(); return; }
    // there yet? (by distance; if her walk got interrupted, set off again)
    const at = (x, y, r = 0.07) => { if (dist(c.x, c.y, x, y) < r) return true; if (!c.target && !c.route?.length) c.moveTo(x, y, 0.22); return false; };
    if (E.kind === 'forage') {
      if (!at(E.B.x, E.B.y, 0.1)) return;
      c.stop?.(); c.lookAt(E.B.x, E.B.y, 2); c.kick?.(0.9);
      if (this.pick(E.B, c)) { E.n++; this.say(c, 'potion_forage', { itemName: E.B.ingr.name }); }
      const next = E.n < 3 && (this.bushObjs || []).filter((B) => this.ripe(B)).sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0];
      if (next) { E.B = next; c.brain?.set?.('social', 60); c.moveTo(next.x + 0.05, next.y + 0.04, 0.22); E.t = Math.min(E.t, 30); c.brain?.set?.('social', 60); }
      else done();
    } else if (E.kind === 'store') {
      const it = E.it, m = E.chest;
      if (!it || it.dead || (it.carriedBy && it.carriedBy !== c)) { this.lastEnd = 'store: item gone ' + (it?.dead ? 'dead' : 'carried by ' + it?.carriedBy?.name); done(); return; }
      if (E.phase === 'fetch') {
        // things get nudged as she walks up, so follow it and scoop it up once she's close
        if (dist(c.x, c.y, it.x, it.y) > 0.11) { if ((E.rt = (E.rt || 0) - dt) <= 0 || !c.target) { E.rt = 1; c.moveTo(it.x, it.y, 0.22); } return; }
        it.carry(c, 40); E.phase = 'carry'; c.moveTo(m.rec.x + 0.05, m.rec.y + 0.06, 0.2); return;
      }
      if (!at(m.rec.x + 0.05, m.rec.y + 0.06, 0.09)) return;
      c.stop?.(); c.lookAt(m.rec.x, m.rec.y, 2);
      this.add(it.name, 1, { emoji: it.emoji, quiet: true }); g.particles.burst('sparkle', m.rec.x, m.rec.y, 0.08, 8, { color: '#ffe39b' }); g.audio.sfx('pop', { pitch: 1.1 });
      it.remove?.();
      this.say(c, 'errand_store', { itemName: it.name });
      done();
    } else if (E.kind === 'snack') {
      const m = E.chest; if (!at(m.rec.x + 0.05, m.rec.y + 0.06, 0.09)) return;
      c.stop?.(); c.lookAt(m.rec.x, m.rec.y, 2); done();
      this.takeOut(E.name, { feed: c });
    }
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    const g = this.g; this.t += dt;
    if (!this.bushObjs && g.isles?.isOpen?.('grove') && g.isles.roots?.grove) this.buildBushes();
    if (this.bushObjs) for (const B of this.bushObjs) {
      const r = this.ripe(B), s = B.fruit.scale.x, to = r ? 1 : 0.001;
      if (Math.abs(s - to) > 0.01) B.fruit.scale.setScalar(s + (to - s) * Math.min(1, dt * 2));
      B.fruit.visible = B.fruit.scale.x > 0.02;
      B.glow.material.opacity = r ? 0.06 + Math.sin(this.t * 2 + B.x * 9) * 0.03 : 0;
      // a witch wandering past a ripe bush may pick it
      if (r && chance(dt * 0.05)) { const c = g.world.characters.find((x) => !x.anim.sleeping && !x.using && dist(x.x, x.y, B.x, B.y) < 0.14); if (c) { c.lookAt(B.x, B.y, 2); c.kick?.(0.9); if (this.pick(B, c)) this.say(c, 'potion_forage', { itemName: B.ingr.name }); } }
    }
    this.tickBrew(dt);
    for (const F of this.frogs.values()) { F.frog.position.y = Math.max(0, Math.sin(this.t * 6)) * 0.06 * (F.c.model?.root.userData.height || 2); }
    if (g.scene !== 'game' || g.battle?.active || g.games?.busy?.()) return;
    this.tickErrand(dt);
    if ((this.errandT -= dt) <= 0) { this.errandT = rand(100, 200) * (g.settings?.calm ? 1.5 : 1); try { this.startErrand(); } catch (e) { console.warn('errand', e); } }
    if ((this.brewT -= dt) <= 0) { this.brewT = rand(90, 160); try { this.autoBrew(); } catch (e) { console.warn(e); } }
    if ((this.prankT -= dt) <= 0) { this.prankT = rand(60, 120) * (g.settings?.calm ? 2 : 1); try { this.autoPrank(); } catch (e) { console.warn(e); } }
  }

  // ---------------------------------------------------------------- UI
  openPantry() {
    const g = this.g; g.pocketMenu?.close?.();
    const wrap = el('div', { class: 'pot-wrap' }); let m;
    const render = () => {
      wrap.replaceChildren();
      const items = Object.entries(this.d.stock).filter(([, n]) => n > 0).sort((a, b) => (ING[a[0]] ? 0 : 1) - (ING[b[0]] ? 0 : 1) || a[0].localeCompare(b[0]));
      wrap.append(el('p', { class: 'pm-hint' }, 'Forage, harvests and special finds wait here. Ingredients go into potions at the ⚗️ bench; anything else can come out to play or be eaten. Tap a thing in the hollow and choose 📦 to put it in here.'));
      if (!items.length) wrap.append(el('p', { class: 'pot-empty' }, 'Empty! Pick ripe bushes in the 🍄 grove, harvest the garden, or store things from the hollow.'));
      const sel = g.select?.active ? g.select.c : null;
      for (const [name, n] of items) {
        const ingr = !!ING[name], food = ingr || CATALOGUE.find((e) => e.name === name)?.tags?.edible;
        const hungry = g.world.characters.filter((c) => c.brain).sort((a, b) => b.brain.s.hunger - a.brain.s.hunger)[0];
        const eater = sel || hungry;
        wrap.append(el('div', { class: 'pot-row' }, el('span', { class: 'pot-ico' }, this.emojiOf(name)), el('div', { class: 'pot-name' }, el('b', {}, name), el('small', {}, ingr ? `ingredient · ${n}` : `× ${n}`)),
          el('div', { class: 'pot-btns' },
            !ingr ? el('button', { class: 'pill pill-cream', onclick: () => { this.takeOut(name); render(); } }, 'Take out') : null,
            food && eater ? el('button', { class: 'pill pill-mint', onclick: () => { this.takeOut(name, { feed: eater }); m?.close?.(); } }, `🍎 ${eater.name}`) : null)));
      }
      wrap.append(el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-peach', onclick: () => { m?.close?.(); this.openBench(); } }, '⚗️ Potions')));
    };
    render();
    m = g.ui.modal('Pantry', wrap, { icon: '🧺', wide: true });
  }
  openBench() {
    const g = this.g; g.pocketMenu?.close?.();
    const wrap = el('div', { class: 'pot-wrap' }); let m;
    const witches = () => g.world.characters.filter((c) => c.model?.humanoid);
    this.ui ||= { c: null, a: null, b: null, tab: 'brew' };
    const U = this.ui;
    const render = () => {
      wrap.replaceChildren();
      const tabs = [['brew', '⚗️ Brew'], ['bags', '🎒 Potion bags'], ['book', '📜 Recipes']];
      wrap.append(el('div', { class: 'pm-chips', role: 'tablist' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (U.tab === k ? ' on' : ''), onclick: () => { U.tab = k; render(); } }, t))));
      if (U.tab === 'brew') {
        const bench = this.bench();
        if (!bench) wrap.append(el('p', { class: 'pm-hint' }, 'There\'s no ⚗️ Potion bench yet. Buy one in 🏡 Decor (90 ✦), then come back to brew.'));
        const ws = witches(); if (!U.c || !ws.includes(U.c)) U.c = ws[0] || null;
        wrap.append(el('h3', {}, 'Who brews?'), el('div', { class: 'pm-chips' }, ...ws.map((c) => el('button', { class: 'pm-chip' + (U.c === c ? ' on' : ''), onclick: () => { U.c = c; render(); } }, c.name))));
        const ings = INGREDIENTS.filter((i) => this.count(i.name) > 0);
        wrap.append(el('h3', {}, 'Two ingredients'));
        if (!ings.length) wrap.append(el('p', { class: 'pot-empty' }, 'No ingredients yet. They grow on the bushes in the 🍄 mushroom grove, and friends find some foraging at night.'));
        wrap.append(el('div', { class: 'pm-chips' }, ...ings.map((i) => { const on = U.a === i.name || U.b === i.name; return el('button', { class: 'pm-chip' + (on ? ' on' : ''), onclick: () => { if (U.a === i.name) U.a = null; else if (U.b === i.name) U.b = null; else if (!U.a) U.a = i.name; else U.b = i.name; render(); } }, `${i.emoji} ${i.name} ×${this.count(i.name)}`); })));
        const id = U.a && U.b ? this.recipeFor(U.a, U.b) : null, known = id && this.d.known[id];
        wrap.append(el('div', { class: 'pot-preview' }, U.a && U.b ? (known ? `${POT[id].emoji} This makes ${POT[id].name}` : '❔ Nobody knows what this makes yet…') : 'Pick two.'));
        wrap.append(el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-peach', disabled: !(bench && U.c && U.a && U.b) ? '' : null, onclick: () => { if (this.brew(U.c, U.a, U.b)) { U.a = U.b = null; m?.close?.(); } } }, '⚗️ Brew!'), el('button', { class: 'pill pill-cream', onclick: () => { m?.close?.(); this.openPantry(); } }, '🧺 Pantry')));
      } else if (U.tab === 'bags') {
        for (const c of witches()) {
          const list = this.potionsOf(c);
          wrap.append(el('div', { class: 'pot-bag' }, el('b', {}, `🎒 ${c.name}`), list.length ? el('div', { class: 'pm-chips' }, ...list.map(([id, n]) => el('div', { class: 'pot-chip' }, el('span', {}, `${POT[id].emoji} ${POT[id].name} ×${n}`),
            el('button', { class: 'pm-chip', onclick: () => { this.use(c, id, c); m?.close?.(); } }, 'drink'),
            ...g.world.characters.filter((o) => o !== c).slice(0, 4).map((o) => el('button', { class: 'pm-chip', onclick: () => { this.use(c, id, o); m?.close?.(); } }, `→ ${o.name}`))))) : el('small', {}, 'no potions yet')));
        }
      } else {
        wrap.append(el('p', { class: 'pm-hint' }, `Brewed ${this.d.brews} potion${this.d.brews === 1 ? '' : 's'} so far. Unknown recipes show one ingredient as a hint.`));
        for (const P of POTIONS) {
          const k = this.d.known[P.id];
          wrap.append(el('div', { class: 'pot-row' + (k ? '' : ' locked') }, el('span', { class: 'pot-ico' }, k ? P.emoji : '❔'), el('div', { class: 'pot-name' }, el('b', {}, k ? P.name : '???'), el('small', {}, k ? `${P.a} + ${P.b} · ${P.desc}` : `${P.a} + ???`))));
        }
      }
    };
    render();
    m = g.ui.modal('Potion bench', wrap, { icon: '⚗️', wide: true });
  }
}
