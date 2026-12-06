// Pocket Hollow — the Summoning Arena. Professor Bramblewick, an eccentric old wizard, has been quietly keeping the
// arena's summoning circles polished "for ages". He summons friendly training creatures (magical manifestations,
// never real animals and never hurt) for a witch to practise against, one at a time, each stronger than the last:
//   Training Slime → Greater Slime → Spore Sprite → Crystal Beetle → Storm Wisp → Moonfang → Moss Guardian →
//   Arcane Mimic → Sunroot Behemoth → Ancient Echo → Legendary Summon (✦2, ✦3… forever).
// The summoning is a little show: the runes light, the circle spins, motes swirl in, energy gathers, and the creature
// arrives in its own way (a slime climbs out of the light, a beetle forms from shards, a wisp descends, a golem grows
// from roots, a mimic bursts from a vine). Every creature has a personality in the fight (slimes bounce about,
// beetles guard, wisps dodge, sprites puff spores, Moonfang leaps, mimics copy your last spell…).
// Witches can't lose anything: at zero they are just exhausted, the Professor poofs them home to nap it off.
// Taking part always gives XP; witches level up and train Health, Spell Power, Defence, Speed, Critical and Mastery.
// Friends come and watch from the stands, cheer, and sometimes get inspired to have a go themselves.
// Long stories happen by themselves: records of every try are kept, and finally beating a creature after many tries
// (or a shy witch becoming Arena Champion) is remembered and celebrated.
import * as THREE from 'three';
import { toon, outline, W } from '../render.js';
import { CharacterModel, defaultLook } from '../character-art.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { el } from '../ui.js';
import { SCHOOLS, SCHOOL_IDS } from '../magic/spells.js';
import { ATTACKS, pickAttack } from '../magic/attacks.js';
import { HOME } from '../home.js';
import { resolveItem } from '../catalogue.js';
import { rand, pick, chance, clamp, TAU, markBusy } from '../util.js';

// ---------------------------------------------------------------- creatures
export const TIERS = [
  { id: 'slime', name: 'Training Slime', icon: '🟢', col: '#9fe3c8', hp: 60, atk: 7, cd: 2.3, beh: 'bounce', form: 'slime', rise: 'climb', blurb: 'Bouncy, wobbly and very forgiving. Everyone starts here.', prize: 'Jar of training slime' },
  { id: 'gslime', name: 'Greater Slime', icon: '🟣', col: '#c9b8ff', hp: 85, atk: 9, cd: 2.1, beh: 'bounce', form: 'slime', size: 1.35, rise: 'climb', blurb: 'Twice the wobble. Bounces where you least expect.', prize: 'Wobbly slime crown' },
  { id: 'spore', name: 'Spore Sprite', icon: '🍄', col: '#ffb3c7', hp: 100, atk: 8, cd: 2.4, beh: 'spores', form: 'mushroom', rise: 'grow', blurb: 'Puffs sleepy spores that tickle and sting a little.', prize: 'Glowing spore lantern', cos: 'acc_mushroomcap' },
  { id: 'beetle', name: 'Crystal Beetle', icon: '💎', col: '#a9d8ff', hp: 135, atk: 10, cd: 2.6, beh: 'guard', form: 'beetle', rise: 'shards', blurb: 'Slow and stubborn. Hides in its crystal shell: wait for it to open!', prize: 'Crystal beetle shell', cos: 'acc_starclip' },
  { id: 'wisp', name: 'Storm Wisp', icon: '⚡', col: '#fff6a8', hp: 125, atk: 12, cd: 1.8, beh: 'evade', form: 'wisp', rise: 'descend', blurb: 'Fast, flickery and very hard to hit. Zaps from above.', prize: 'Storm wisp in a bottle' },
  { id: 'moonfang', name: 'Moonfang', icon: '🐺', col: '#c9c3e6', hp: 165, atk: 15, cd: 2.5, beh: 'leap', form: 'wolf', rise: 'shards', blurb: 'A moonlight wolf-shape that crouches… and LEAPS. Watch for the warning ring.', prize: 'Moonfang tooth charm', cos: 'acc_moonpin' },
  { id: 'moss', name: 'Moss Guardian', icon: '🗿', col: '#8fc98f', hp: 230, atk: 15, cd: 3.0, beh: 'slam', form: 'golem', rise: 'grow', blurb: 'An old stone-and-moss guardian. Its stomps make the ground jump.', prize: 'Mossy guardian stone' },
  { id: 'mimic', name: 'Arcane Mimic', icon: '🧰', col: '#ffcf4a', hp: 210, atk: 16, cd: 2.4, beh: 'copy', form: 'mimic', rise: 'vine', blurb: 'A cheeky treasure chest that copies whatever spell you just cast.', prize: "Mimic's golden key", cos: 'acc_bell' },
  { id: 'sunroot', name: 'Sunroot Behemoth', icon: '🌳', col: '#ffd36b', hp: 310, atk: 18, cd: 2.8, beh: 'beam', form: 'tree', rise: 'grow', blurb: 'A huge sleepy tree-creature that stores up sunlight and lets it out all at once.', prize: 'Sunroot seed', cos: 'acc_flowercrown' },
  { id: 'echo', name: 'Ancient Echo', icon: '👻', col: '#d9c8ff', hp: 290, atk: 20, cd: 2.2, beh: 'echo', form: 'echo', rise: 'descend', blurb: 'The memory of a great witch from long ago. Knows a spell from every school.', prize: 'Echoing hourglass' },
  { id: 'legend', name: 'Legendary Summon', icon: '🐉', col: '#ffb35c', hp: 380, atk: 22, cd: 2.4, beh: 'legend', form: 'dragon', rise: 'descend', blurb: 'A star-dragon made of pure magic. Each time it is beaten, it comes back a little stronger.', prize: 'Legendary star scale', cos: 'col_starlight' },
];
export const STATS = [
  ['hp', '❤️', 'Health'], ['pow', '✨', 'Spell Power'], ['def', '🛡️', 'Defence'], ['spd', '💨', 'Speed'], ['crit', '🎯', 'Critical'], ['mast', '📖', 'Mastery'],
];
/** Creature for ladder step k (0-based); past the last one it keeps growing: Legendary ✦2, ✦3… */
export function tierAt(k) {
  if (k < TIERS.length) return { ...TIERS[k], k, scale: 1 };
  const n = k - TIERS.length + 2, L = TIERS[TIERS.length - 1], s = Math.pow(1.13, n - 1);
  return { ...L, k, name: `${L.name} ✦${n}`, hp: Math.round(L.hp * s), atk: Math.round(L.atk * Math.pow(1.08, n - 1)), scale: s, prize: `${L.prize} ✦${n}` };
}
const xpNeed = (lvl) => 40 + lvl * 25;

const PROF = {
  name: 'Professor Bramblewick',
  hello: ['Oh! Visitors!', 'Goodness, I thought this place had been forgotten.', "I've been maintaining these summoning circles for ages. Ages!", 'Dust them every morning. Polish the runes. Talk to the pillars. They like that.'],
  explain: [
    'This arena was built for training, you see. Long, long ago.',
    'Defeat here is perfectly harmless. You just get a bit tired and have a nap.',
    'The creatures? Magical manifestations! Made of spellwork. They come, they wobble, they go back.',
    'Everything here exists to help witches grow. That is the whole point of it.',
    'Tap me whenever you like and I will summon something to practise on.',
  ],
  idle: ['Hmm, this rune is crooked.', 'Seventeen. Or was it eighteen?', 'Ah, a lovely day for a summoning.', 'Nobody tell the pillars I said this, but the left one is my favourite.', 'Where did I put my spectacles. Ah. On my face.', 'Shall I summon something? I could summon something.', 'Polish, polish.', 'Back in my day the slimes were twice as bouncy.'],
  start: ['Stand on the pad, dear. Deep breath.', 'Splendid! Let us see what the circle sends us.', 'Ready? Wonderful. Circle, if you please!', 'Ooh, I do love this part.'],
  win: ['Marvellous! Simply marvellous!', 'Did you SEE that? I saw that.', 'Excellent spellwork! The circle is impressed. I can tell.', 'Ha! Wonderful! I knew you had it in you.'],
  lose: ['Perfectly normal.', 'Everyone gets blasted occasionally.', "I've been exploded at least seventeen times.", 'Off you pop for a nap. You did beautifully.', 'Defeat is just practice wearing a funny hat.'],
  longway: ['Do you know how many tries that took? I do. I counted. And I am SO proud.', 'I knew you would get there. I always know.'],
  champion: ['A new Arena Champion! Oh, I need to sit down. What a day.'],
};

// ---------------------------------------------------------------- models
const M = (geo, col, ol = 0.02, opts) => { const m = new THREE.Mesh(geo, toon(col, opts ? { unique: true, ...opts } : {})); if (ol) outline(m, ol); return m; };
const glow = (col, op = 0.4) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
function eyes(g, y, z, sep = 0.16, r = 0.07) {
  for (const s of [-1, 1]) { const e = M(new THREE.SphereGeometry(r, 10, 8), '#2b1d33', 0); e.position.set(s * sep, y, z); g.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(r * 0.35, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); h.position.set(s * sep - r * 0.25, y + r * 0.3, z + r * 0.8); g.add(h); }
}
/** Each creature is a little toon model; userData.anim(t, state) wiggles it. Built in "creature space" (1 ≈ 1 m tall). */
function buildCreature(T) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const C = T.col; let parts = {};
  switch (T.form) {
    case 'slime': {
      const b = M(new THREE.SphereGeometry(0.55, 20, 14), C, 0.03, { transparent: true, opacity: 0.88 }); b.scale.set(1, 0.8, 1); b.position.y = 0.42; body.add(b);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glow('#ffffff', 0.35)); core.position.set(0.12, 0.5, 0.1); body.add(core);
      eyes(body, 0.55, 0.46); parts.b = b;
      if (T.id === 'gslime') { const cr = M(new THREE.ConeGeometry(0.18, 0.28, 5), '#ffcf4a', 0.012); cr.position.y = 0.98; body.add(cr); }
      break;
    }
    case 'mushroom': {
      const stem = M(new THREE.CylinderGeometry(0.2, 0.26, 0.55, 12), '#fff1dc'); stem.position.y = 0.3; body.add(stem);
      const cap = M(new THREE.SphereGeometry(0.5, 16, 10, 0, TAU, 0, Math.PI / 2), C); cap.position.y = 0.55; cap.scale.y = 0.75; body.add(cap);
      for (let i = 0; i < 6; i++) { const d = M(new THREE.SphereGeometry(0.07, 8, 6), '#fff6ea', 0); const a = i * 1.1; d.position.set(Math.cos(a) * 0.32, 0.78 - (i % 2) * 0.08, Math.sin(a) * 0.32); body.add(d); }
      eyes(body, 0.38, 0.22, 0.09, 0.05); parts.cap = cap;
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.22), glow('#ffe6f2', 0.5)); w.position.set(s * 0.32, 0.45, -0.1); w.rotation.y = s * 0.6; body.add(w); (parts.wings ||= []).push(w); }
      break;
    }
    case 'beetle': {
      const shell = M(new THREE.SphereGeometry(0.55, 6, 4), C, 0.025); shell.scale.set(1, 0.6, 1.2); shell.position.y = 0.38; body.add(shell);
      for (let i = 0; i < 5; i++) { const c = M(new THREE.OctahedronGeometry(0.16), i % 2 ? '#e6f4ff' : C, 0.01); c.position.set(rand(-0.25, 0.25), 0.68, rand(-0.3, 0.3)); c.scale.y = 1.6; body.add(c); }
      const head = M(new THREE.SphereGeometry(0.22, 10, 8), '#6a7fb0', 0.015); head.position.set(0, 0.3, 0.6); body.add(head);
      eyes(body, 0.36, 0.78, 0.09, 0.045);
      const legs = []; for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, z = -0.3 + (i % 3) * 0.3; const l = M(new THREE.CylinderGeometry(0.04, 0.03, 0.4, 6), '#6a7fb0', 0.008); l.position.set(s * 0.5, 0.12, z); l.rotation.z = s * 0.9; body.add(l); legs.push(l); }
      for (const s of [-1, 1]) { const p = M(new THREE.ConeGeometry(0.08, 0.3, 6), '#e6f4ff', 0.008); p.position.set(s * 0.14, 0.3, 0.85); p.rotation.x = Math.PI / 2; p.rotation.z = s * 0.4; body.add(p); }
      parts.shell = shell; parts.legs = legs;
      break;
    }
    case 'wisp': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshToonMaterial({ color: C, emissive: C, emissiveIntensity: 0.7 })); core.position.y = 0.7; body.add(core);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), glow(C, 0.25)); halo.position.y = 0.7; body.add(halo);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 30), glow('#ffffff', 0.6)); ring.position.y = 0.7; ring.rotation.x = 1.2; body.add(ring);
      eyes(body, 0.75, 0.27, 0.1, 0.05); parts.core = core; parts.ring = ring; parts.halo = halo;
      break;
    }
    case 'wolf': {
      const torso = M(new THREE.SphereGeometry(0.4, 14, 10), C); torso.scale.set(0.8, 0.75, 1.3); torso.position.y = 0.5; body.add(torso);
      const head = new THREE.Group(); head.position.set(0, 0.85, 0.5); body.add(head);
      head.add(M(new THREE.SphereGeometry(0.3, 14, 10), C));
      const snout = M(new THREE.SphereGeometry(0.15, 10, 8), '#f2eeff', 0.012); snout.position.set(0, -0.08, 0.26); snout.scale.z = 1.3; head.add(snout);
      for (const s of [-1, 1]) { const ear = M(new THREE.ConeGeometry(0.1, 0.25, 6), C, 0.012); ear.position.set(s * 0.17, 0.3, -0.02); head.add(ear); }
      eyes(head, 0.06, 0.25, 0.12, 0.05);
      const moon = M(new THREE.TorusGeometry(0.1, 0.03, 6, 12, Math.PI * 1.3), '#fff6c8', 0, { emissive: '#8a7a30', emissiveIntensity: 0.5 }); moon.position.set(0, 0.2, 0.27); head.add(moon);
      const legs = []; for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]]) { const l = M(new THREE.CylinderGeometry(0.08, 0.07, 0.35, 8), C, 0.01); l.position.set(x, 0.18, z); body.add(l); legs.push(l); }
      const tail = M(new THREE.ConeGeometry(0.12, 0.5, 8), '#f2eeff', 0.012); tail.position.set(0, 0.65, -0.6); tail.rotation.x = -0.9; body.add(tail);
      parts.head = head; parts.legs = legs; parts.tail = tail;
      break;
    }
    case 'golem': {
      const tor = M(new THREE.BoxGeometry(0.8, 0.7, 0.55), '#a8a2b8', 0.025); tor.position.y = 0.75; tor.rotation.y = 0.1; body.add(tor);
      const head = M(new THREE.BoxGeometry(0.42, 0.36, 0.38), '#b8b2c8', 0.02); head.position.y = 1.3; body.add(head);
      for (let i = 0; i < 7; i++) { const m = M(new THREE.SphereGeometry(rand(0.1, 0.18), 8, 6), i % 2 ? C : '#6fb07a', 0); m.position.set(rand(-0.4, 0.4), rand(0.95, 1.5), rand(-0.3, 0.3)); m.scale.y = 0.6; body.add(m); }
      const eyeG = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.02), glow('#c9ffb0', 0.9)); eyeG.position.set(0, 1.32, 0.2); body.add(eyeG);
      const arms = []; for (const s of [-1, 1]) { const a = M(new THREE.BoxGeometry(0.26, 0.7, 0.28), '#a8a2b8', 0.02); a.position.set(s * 0.56, 0.7, 0); body.add(a); arms.push(a); }
      for (const s of [-1, 1]) { const l = M(new THREE.BoxGeometry(0.28, 0.4, 0.3), '#9890aa', 0.02); l.position.set(s * 0.22, 0.2, 0); body.add(l); }
      parts.arms = arms; parts.eye = eyeG;
      break;
    }
    case 'mimic': {
      const box = M(new THREE.BoxGeometry(0.85, 0.5, 0.6), '#a1673d', 0.025); box.position.y = 0.3; body.add(box);
      for (const y of [0.12, 0.48]) { const b = M(new THREE.BoxGeometry(0.88, 0.06, 0.63), '#ffcf4a', 0.008); b.position.y = y; body.add(b); }
      const lid = new THREE.Group(); lid.position.set(0, 0.55, -0.3); body.add(lid);
      const top = M(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 12, 1, false, 0, Math.PI), '#b5784a', 0.025); top.rotation.z = Math.PI / 2; top.position.z = 0.3; lid.add(top);
      for (let i = 0; i < 5; i++) { const t = M(new THREE.ConeGeometry(0.05, 0.12, 4), '#fff6ea', 0); t.position.set(-0.3 + i * 0.15, -0.02, 0.58); t.rotation.x = Math.PI; lid.add(t); }
      const tongue = M(new THREE.SphereGeometry(0.16, 10, 8), '#ff8fae', 0.008); tongue.position.set(0, 0.56, 0.18); tongue.scale.set(1.2, 0.4, 1.4); body.add(tongue);
      eyes(lid, 0.18, 0.45, 0.18, 0.07);
      const lock = M(new THREE.BoxGeometry(0.12, 0.14, 0.04), '#ffcf4a', 0.008); lock.position.set(0, 0.42, 0.32); body.add(lock);
      parts.lid = lid;
      break;
    }
    case 'tree': {
      const trunk = M(new THREE.CylinderGeometry(0.38, 0.55, 1.1, 10), '#8a5a3e', 0.025); trunk.position.y = 0.55; body.add(trunk);
      for (let i = 0; i < 5; i++) { const r = M(new THREE.SphereGeometry(rand(0.35, 0.5), 10, 8), i % 2 ? '#8fd47a' : '#6fbf6a', 0.02); const a = i * 1.26; r.position.set(Math.cos(a) * 0.45, 1.35 + (i % 2) * 0.2, Math.sin(a) * 0.35); body.add(r); }
      const top = M(new THREE.SphereGeometry(0.5, 12, 10), '#9fe08a', 0.02); top.position.y = 1.75; body.add(top);
      for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe39b' })); const a = i * 1.05; f.position.set(Math.cos(a) * 0.55, 1.5 + (i % 3) * 0.15, Math.sin(a) * 0.5); body.add(f); }
      eyes(body, 0.75, 0.42, 0.16, 0.07);
      const mouth = M(new THREE.TorusGeometry(0.1, 0.025, 6, 10, Math.PI), '#3a2a2a', 0); mouth.position.set(0, 0.58, 0.45); mouth.rotation.z = Math.PI; body.add(mouth);
      for (let i = 0; i < 4; i++) { const r = M(new THREE.CylinderGeometry(0.06, 0.12, 0.5, 6), '#7a4a32', 0.012); const a = i * 1.57 + 0.6; r.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55); r.rotation.z = Math.cos(a) * 1.2; r.rotation.x = -Math.sin(a) * 1.2; body.add(r); }
      parts.sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), glow('#ffd36b', 0)); parts.sun.position.y = 1.5; body.add(parts.sun);
      break;
    }
    case 'echo': {
      // a tall, translucent witch shape with a pointed hat: the memory of a witch from long ago
      const mat = new THREE.MeshToonMaterial({ color: '#b9a3f0', transparent: true, opacity: 0.85, emissive: '#6a52b0', emissiveIntensity: 0.4 });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 16, 1, true), mat); robe.position.y = 0.6; body.add(robe);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat); head.position.y = 1.35; body.add(head);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 14), mat); hat.position.y = 1.85; hat.rotation.z = 0.2; body.add(hat);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 20), mat); brim.position.y = 1.55; body.add(brim);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); e.position.set(s * 0.1, 1.38, 0.27); body.add(e); }
      const aura = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), glow(C, 0.15)); aura.position.y = 1.0; body.add(aura);
      parts.aura = aura; parts.mat = mat;
      break;
    }
    case 'dragon': {
      const tor = M(new THREE.SphereGeometry(0.5, 16, 12), C, 0.025); tor.scale.set(0.9, 0.8, 1.3); tor.position.y = 0.7; body.add(tor);
      const belly = M(new THREE.SphereGeometry(0.42, 14, 10), '#ffe6b0', 0); belly.scale.set(0.75, 0.7, 1.1); belly.position.set(0, 0.62, 0.15); body.add(belly);
      const neck = new THREE.Group(); neck.position.set(0, 1.0, 0.45); body.add(neck);
      const head = M(new THREE.SphereGeometry(0.32, 14, 10), C, 0.02); head.position.set(0, 0.35, 0.15); head.scale.z = 1.2; neck.add(head);
      eyes(neck, 0.45, 0.45, 0.13, 0.06);
      for (const s of [-1, 1]) { const h = M(new THREE.ConeGeometry(0.06, 0.3, 6), '#fff6c8', 0.008); h.position.set(s * 0.14, 0.68, 0.05); h.rotation.x = -0.4; neck.add(h); }
      const wings = []; for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(s * 0.35, 1.0, -0.05); body.add(wg); const m = M(new THREE.ConeGeometry(0.55, 0.9, 3), '#ffcf8a', 0.015); m.rotation.z = s * -1.2; m.position.x = s * 0.45; m.scale.z = 0.15; wg.add(m); wings.push(wg); }
      const tail = M(new THREE.ConeGeometry(0.18, 0.9, 8), C, 0.015); tail.position.set(0, 0.5, -0.8); tail.rotation.x = -1.2; body.add(tail);
      for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); st.position.set(rand(-0.4, 0.4), rand(0.5, 1.1), rand(-0.5, 0.5)); body.add(st); }
      parts.wings = wings; parts.neck = neck;
      break;
    }
  }
  g.userData.parts = parts; g.userData.body = body;
  return g;
}

// ---------------------------------------------------------------- the professor's model (an old wizard: silver hair, beard, plum robe)
function buildProf(scene) {
  const look = { ...defaultLook('wizard'), hair: '#e6e2f0', hat: '#4a2f6e', cloak: '#6a3f8e', dress: '#fff1dc', scarf: '#ffcf4a', eyeColor: '#7a6aa8', skin: '#f6dccb', voice: 0.72 };
  const model = new CharacterModel(look, scene);
  try {
    const head = model.parts.head;
    if (head) {
      const beard = M(new THREE.SphereGeometry(0.42, 14, 10), '#f6f2ff', 0.02); beard.scale.set(1, 1.25, 0.55); beard.position.set(0, -0.42, 0.42); head.add(beard);
      const tip = M(new THREE.ConeGeometry(0.22, 0.45, 10), '#f6f2ff', 0.015); tip.rotation.x = Math.PI; tip.position.set(0, -0.88, 0.42); head.add(tip);
      for (const s of [-1, 1]) { const mo = M(new THREE.SphereGeometry(0.13, 10, 8), '#ffffff', 0.012); mo.scale.set(1.4, 0.6, 0.7); mo.position.set(s * 0.13, -0.12, 0.6); mo.rotation.z = s * 0.3; head.add(mo); }
    }
  } catch (e) { console.warn('prof beard', e); }
  return { model, look };
}

// ---------------------------------------------------------------- the arena keeper
export class Summoning {
  constructor(game) {
    this.g = game; game.summon = this;
    const d = game.save.data;
    this.d = d.summon ||= {};
    this.d.w ||= {}; this.d.met ||= false; this.d.top ||= 0; this.d.shelf ||= []; this.d.champs ||= []; this.d.fights ||= 0;
    this.S = null; this.prof = null; this.t = 0; this.floats = []; this.autoT = rand(240, 420); this.hot = false;
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'summon' || cmd === 'summoning' || cmd === 'professor') { this.command(arg); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn('summon draw', e); } };
  }
  get open() { return !!this.g.isles?.isOpen('arena'); }
  objs() { return this.g.isles?.objs?.arena; }
  ws(c) {
    const w = (this.d.w[c.id] ||= { lvl: 1, xp: 0, pts: 0, st: { hp: 0, pow: 0, def: 0, spd: 0, crit: 0, mast: 0 }, top: 0, tries: {}, wins: {}, losses: {}, fights: 0 });
    w.st ||= { hp: 0, pow: 0, def: 0, spd: 0, crit: 0, mast: 0 }; w.tries ||= {}; w.wins ||= {}; w.losses ||= {};
    return w;
  }
  maxHp(c) { const w = this.ws(c); return 100 + w.st.hp * 14 + (w.lvl - 1) * 4; }
  say(c, pool, extra = {}) { const g = this.g; if (!c || c.anim?.sleeping) return; try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) g.chat.say(c, l.text, l.emotion); } catch (e) { console.warn('summon line', e); } }
  profSay(text, emo = 'happy', hold = 3.4) { const p = this.prof; if (!p) return; try { this.g.speech.say(p.c, text, emo, { hold }); this.g.chat.pushLog?.(PROF.name, text); } catch (e) { console.warn(e); } }

  // ---------- the professor ----------
  spawnProf() {
    const o = this.objs(); if (!o || this.prof) return;
    const C = o.center, home = { x: C.x + 0.5, y: C.y - 0.36 };
    const { model, look } = buildProf(this.g.renderer.scene);
    const c = { visitor: true, npc: 'prof', name: PROF.name, x: home.x, y: home.y, z: 0, vx: 0, vy: 0, ground: 0, emotion: 'happy', action: null, lookAtPt: null, pose: null, headHeight: 0.15, look,
      anim: { squash: 1, lean: 0, facing: 1, lookX: 0, lookY: 0, blink: 0, eyes: 'normal', mouth: 'smile', blush: 0.3, z: 0, walk: 0, walking: false, arm: 0, armWave: 0, sleeping: false, sitting: false, scale: 1.08 } };
    try { c.headHeight = model.height * 0.78 || 0.15; } catch { /* fine */ }
    this.prof = { c, model, home, tx: home.x, ty: home.y, idleT: rand(6, 12), wpT: rand(4, 8) };
    this.g.isles?.addHot?.('arena', home.x, home.y, 0.13, () => this.tapProf(), 'professor');
  }
  tapProf() {
    const g = this.g;
    if (!this.d.met) return this.meet();
    if (this.S) { this.profSay(pick(['Shh! Concentrating!', 'Ooh, watch this bit!', 'Go on, go on!']), 'excited', 2); return; }
    this.profSay(pick(['Ah, hello again! Fancy a summoning?', 'The circle is ready when you are.', 'Who shall we train today?']), 'happy', 2.4);
    g.after(0.4, () => this.openPanel());
  }
  meet() {
    const g = this.g; if (this.d.met || !this.prof) return;
    this.d.met = true; g.save.markDirty?.();
    const lines = [...PROF.hello, ...PROF.explain];
    this.prof.c.anim.squash = 1.25; g.audio.sfx('gasp', { pitch: 0.75 });
    lines.forEach((t, i) => g.after(0.3 + i * 3.4, () => this.profSay(t, i === 0 ? 'surprised' : i < 4 ? 'happy' : 'content', 3.2)));
    g.after(0.3 + lines.length * 3.4, () => { g.ui.toast('🔮 Tap Professor Bramblewick, or type /summon, to train at the summoning circle', { icon: '🏟️', ms: 5200 }); });
    // the friends who are here say hello
    for (const c of g.world.characters) if (Math.hypot(c.x - this.prof.c.x, c.y - this.prof.c.y) < 1.4 && !c.anim.sleeping) g.after(rand(2, 5), () => { c.lookAt?.(this.prof.c.x, this.prof.c.y, 3); this.say(c, 'summon_meet'); });
  }
  updProf(dt) {
    const p = this.prof; if (!p) return;
    const c = p.c, g = this.g;
    // potter about: polish a pillar, peer at the runes, come back to his spot
    if (!this.S && (p.wpT -= dt) <= 0) {
      p.wpT = rand(6, 12); const o = this.objs(), Cn = o.center;
      const a = rand(TAU), r = (o.R || 0.58) + rand(0.08, 0.2);
      [p.tx, p.ty] = chance(0.45) ? [p.home.x, p.home.y] : [Cn.x + Math.cos(a) * r, Cn.y + Math.sin(a) * r * 0.9];
    }
    if (this.S && !this.S.profAt) { p.tx = p.home.x; p.ty = p.home.y; }
    const dx = p.tx - c.x, dy = p.ty - c.y, d = Math.hypot(dx, dy), sp = 0.16;
    if (d > 0.01) { c.vx = dx / d * sp; c.vy = dy / d * sp; c.x += c.vx * dt; c.y += c.vy * dt; c.anim.walking = true; c.anim.walk = (c.anim.walk || 0) + dt * 6; }
    else { c.vx = c.vy = 0; c.anim.walking = false; }
    if (this.S?.cr) c.lookAtPt = { x: this.S.cr.x, y: this.S.cr.y }; else if (d < 0.01) c.lookAtPt = null;
    c.anim.blink = (Math.sin(this.t * 0.7) > 0.98) ? 1 : 0;
    try { p.model.update(c, dt, g.renderer.camera); } catch (e) { console.warn('prof model', e); }
    // he mumbles to himself when you're visiting
    if (!this.S && g.isles?.visiting === 'arena' && this.d.met && (p.idleT -= dt) <= 0) { p.idleT = rand(14, 26); if (!g.speech.sayingFor?.(c)) this.profSay(pick(PROF.idle), 'content', 2.6); }
  }

  // ---------- asking ----------
  command(arg = '') {
    const g = this.g;
    if (!this.open) { g.isles?.openMap?.(); g.ui.toast('🏟️ Open the Sparkle arena on the island map first', { icon: '🔒' }); return; }
    const n = String(arg).toLowerCase().trim();
    const c = n ? g.world.characters.find((x) => x.name.toLowerCase().startsWith(n)) : null;
    if (c) return this.start(c, { asked: true });
    g.isles?.visit?.('arena');
    if (!this.d.met) { g.after(1.2, () => this.meet()); return; }
    this.openPanel();
  }
  free() { const g = this.g; return (g.arena?.free?.() || g.world.characters).filter((c) => !c.exhaustedT || c.exhaustedT < Date.now()); }

  // ---------- the panel ----------
  openPanel(sel = null) {
    const g = this.g; g.pocketMenu?.close?.();
    const wrap = el('div', { class: 'pm-col summon-panel' });
    let m, who = sel || this.free()[0] || g.world.characters[0];
    const render = () => {
      if (!who) { wrap.replaceChildren(el('p', {}, 'Nobody is here yet!')); return; }
      const w = this.ws(who), next = tierAt(w.top), free = new Set(this.free());
      const bar = (k) => el('div', { class: 'sm-bar' }, el('i', { style: `width:${Math.round(clamp(k) * 100)}%` }));
      const statRow = ([id, ic, label]) => el('div', { class: 'sm-stat' }, el('span', {}, `${ic} ${label}`), el('b', {}, String(w.st[id] || 0)),
        w.pts > 0 ? el('button', { class: 'pm-chip', onclick: () => { w.pts--; w.st[id] = (w.st[id] || 0) + 1; g.audio.sfx('chime', { pitch: 1.3 }); g.save.markDirty?.(); render(); } }, '+') : null);
      const ladder = Array.from({ length: Math.max(TIERS.length, w.top + 2) }, (_, k) => tierAt(k)).map((T) => {
        const beat = (w.wins[T.k] || 0) > 0, locked = T.k > w.top;
        return el('span', { class: 'sm-step' + (beat ? ' won' : '') + (locked ? ' locked' : '') + (T.k === w.top ? ' next' : ''), title: T.name }, locked ? '❔' : T.icon);
      });
      wrap.replaceChildren(...[
        el('p', { class: 'pm-hint' }, '“Pick a friend, and I shall summon them a training partner. Nobody gets hurt. Promise.” · Professor Bramblewick'),
        el('div', { class: 'pm-row' }, ...g.world.characters.map((c) => el('button', { class: 'pm-chip' + (c === who ? ' on' : '') + (free.has(c) ? '' : ' dim'), onclick: () => { who = c; render(); } }, c.name))),
        el('div', { class: 'sm-card' },
          el('b', {}, `${who.name} · arena level ${w.lvl}`), bar(w.xp / xpNeed(w.lvl)), el('small', {}, `${w.xp}/${xpNeed(w.lvl)} XP · ${w.fights} training fights${w.pts ? ` · ${w.pts} point${w.pts > 1 ? 's' : ''} to train ✨` : ''}`),
          el('div', { class: 'sm-stats' }, ...STATS.map(statRow))),
        el('div', { class: 'sm-card sm-next' },
          el('div', { class: 'sm-big' }, next.icon), el('b', {}, `Next: ${next.name}`), el('small', {}, next.blurb),
          el('small', {}, `Tries ${w.tries[next.k] || 0} · wins ${w.wins[next.k] || 0}`)),
        el('div', { class: 'sm-ladder' }, ...ladder),
        el('div', { class: 'pm-row' },
          el('button', { class: 'pill pill-mint', onclick: () => { m?.close?.(); this.start(who, { asked: true }); } }, `🔮 Summon ${next.name}`),
          w.top > 0 ? el('button', { class: 'pill pill-cream', onclick: () => { m?.close?.(); this.start(who, { asked: true, k: Math.max(0, w.top - 1) }); } }, '↺ Rematch the last one') : null),
        this.d.shelf.length ? el('div', {}, el('b', {}, '🏆 Arena memorabilia'), el('div', { class: 'sm-shelf' }, ...this.d.shelf.slice(-24).map((x) => el('span', { class: 'sm-prize' }, x)))) : null,
        this.d.champs.length ? el('p', { class: 'pm-hint' }, `👑 Arena Champions: ${this.d.champs.join(', ')}`) : null].filter(Boolean));
    };
    render();
    m = g.ui.modal('Summoning circle', wrap, { icon: '🔮', wide: true });
  }

  // ---------- a training fight ----------
  start(c, { asked = false, k = null } = {}) {
    const g = this.g, o = this.objs();
    if (!this.open || !o) { if (asked) g.ui.toast('🏟️ The arena isn\'t open yet', { icon: '🔒' }); return false; }
    if (this.S || g.arena?.duel) { if (asked) g.ui.toast('The arena is busy right now ✨', { icon: '🏟️' }); return false; }
    if (g.battle?.B) { if (asked) g.ui.toast('Not while the portal is open 🌀', { icon: '🏟️' }); return false; }
    if (!c || !g.world.characters.includes(c)) return false;
    if (c.exhaustedT > Date.now()) { if (asked) g.ui.toast(`${c.name} is still having a recovery nap 💤`, { icon: '🏟️' }); return false; }
    if (!this.prof) this.spawnProf();
    if (!this.d.met) this.meet();
    const w = this.ws(c);
    // spare training points get spent by personality if nobody picked
    while (w.pts > 0) { const t = c.data.traits || {}; const pref = (t.boldness || 0) > 0.2 ? 'pow' : (t.boldness || 0) < -0.2 ? 'def' : (t.playfulness || 0) > 0.2 ? 'spd' : pick(['hp', 'crit', 'mast']); w.st[pref]++; w.pts--; }
    try { g.home?.release?.(c); g.uses?.stop?.(c, true); } catch { /* fine */ }
    c.forcedSleep = false; c.anim.sleeping = false; c.anim.sitting = false;
    const T = tierAt(k ?? w.top), C = o.center, side = o.side || 0.36;
    const spot = { x: C.x - side, y: C.y + 0.02 }, cspot = { x: C.x + side, y: C.y + 0.02 };
    const max = this.maxHp(c);
    this.S = { c, w, T, phase: 'gather', t: 0, asked, spot, cspot, wit: { hp: max, max, cd: 1.2, meter: 0, heals: 0, shield: 0, casting: false, lastA: null }, cr: null, fans: [], cheerT: 5 };
    if (asked || g.isles?.visiting === 'arena') g.isles?.visit?.('arena');
    c.isleStay = { id: 'arena', until: Date.now() + 8 * 60 * 1000 }; c.brain?.set?.('idle', 120); c.moveTo(spot.x, spot.y, 0.32);
    // friends come and watch
    const seats = [...(o.seats || [])];
    for (const f of this.free().filter((x) => x !== c).slice(0, 5)) {
      const s = seats.shift(); if (!s) break;
      f.isleStay = { id: 'arena', until: Date.now() + 8 * 60 * 1000 }; f.brain?.set?.('idle', 120); f.moveTo(s.x, s.y, 0.3);
      this.S.fans.push({ c: f, s });
    }
    this.say(c, 'summon_ready', { spellName: T.name });
    g.after(1.5, () => this.S && this.profSay(pick(PROF.start), 'excited', 2.6));
    if (!(asked || g.isles?.visiting === 'arena')) g.ui.toast(`🔮 ${c.name} went to the arena to train against the ${T.name}! Open the 🗺️ map to watch.`, { icon: '🏟️', ms: 4200 });
    w.tries[T.k] = (w.tries[T.k] || 0) + 1;
    return true;
  }

  update(dt) {
    try { const S = this.S; markBusy(this.g.world.characters, new Set(S ? [S.c, ...S.fans.map((f) => f.c)] : []), 'summon'); } catch { /* */ }
    const g = this.g; this.t += dt;
    if (this.open && !this.prof && this.objs()) this.spawnProf();
    if (this.prof) this.updProf(dt);
    // first visit: he notices you
    if (this.prof && !this.d.met && g.isles?.visiting === 'arena' && g.scene === 'game' && !g.ui.modalOpen) { this.metT = (this.metT || 0) + dt; if (this.metT > 1.5) this.meet(); }
    for (const f of this.floats) f.t += dt; this.floats = this.floats.filter((f) => f.t < 1.5);
    const S = this.S;
    if (!S) {
      // inspired friends come and train on their own now and then
      if (this.open && this.d.met && g.scene === 'game' && !g.ui.modalOpen && !g.battle?.B && !g.arena?.duel && (this.autoT -= dt * (g.calm ? 0.5 : 1)) <= 0) {
        this.autoT = rand(300, 600);
        const keen = this.free().filter((c) => c.data.inspired || this.ws(c).fights > 0);
        if (keen.length && chance(0.6)) { const c = pick(keen); c.data.inspired = false; this.start(c); }
      }
      return;
    }
    if (g.scene !== 'game') return;
    S.t += dt;
    if (!g.world.characters.includes(S.c)) { this.stop(); return; }
    if (S.stopT > 0) { S.stopT -= dt; dt *= 0.15; }
    this.keepFans(S, dt);
    if (S.cr) this.animCreature(S, dt);
    switch (S.phase) {
      case 'gather': {
        const c = S.c; if (c.brain?.state !== 'idle') c.brain?.set?.('idle', 120);
        if (Math.hypot(c.x - S.spot.x, c.y - S.spot.y) > 0.04 && !c.target) c.moveTo(S.spot.x, S.spot.y, 0.3);
        if (Math.hypot(c.x - S.spot.x, c.y - S.spot.y) < 0.06 || S.t > 60) { c.x = S.spot.x; c.y = S.spot.y; c.stop?.(); c.lookAt?.(S.cspot.x, S.cspot.y, 300); S.phase = 'summon'; S.t = 0; this.beginSummon(S); }
        break;
      }
      case 'summon': this.tickSummon(S, dt); break;
      case 'fight': this.tickFight(S, dt); break;
      case 'end': if (S.t > 7) this.stop(); break;
    }
  }
  keepFans(S, dt) {
    const o = this.objs();
    if ((S.keepT = (S.keepT || 0) - dt) > 0) return; S.keepT = 1;
    for (const f of S.fans) {
      if (!f.sat && Math.hypot(f.c.x - f.s.x, f.c.y - f.s.y) < 0.05) { f.sat = true; f.c.stop?.(); f.c.anim.sitting = true; f.c.lookAt?.(o.center.x, o.center.y, 200); }
      else if (!f.sat && !f.c.target) { f.c.brain?.set?.('idle', 60); f.c.moveTo(f.s.x, f.s.y, 0.3); }
    }
  }

  // ---------- the summoning ----------
  beginSummon(S) {
    const g = this.g, o = this.objs();
    S.cr = { x: S.cspot.x, y: S.cspot.y, z: 0, hp: S.T.hp, max: S.T.hp, cd: 2, state: 'idle', st: 0, guard: 0, rise: 0, hopZ: 0, home: { ...S.cspot } };
    const grp = buildCreature(S.T); const sc = 0.1 * (S.T.size || 1) * (S.T.form === 'tree' || S.T.form === 'dragon' || S.T.form === 'golem' ? 1.25 : 1) * Math.min(1.5, Math.sqrt(S.T.scale || 1)) * W;
    grp.scale.setScalar(sc); grp.userData.sc = sc; grp.visible = false;
    grp.position.set(S.cr.x * W, 0.06, S.cr.y * W);
    g.renderer.scene.add(grp); S.cr.grp = grp;
    S.cr.h = sc / W * (S.T.form === 'tree' ? 2 : S.T.form === 'echo' ? 2 : S.T.form === 'golem' ? 1.5 : 1);
    g.audio.sfx('charge', { pitch: 0.7 }); g.audio.sfx('open', { pitch: 0.6 });
    S.sumT = 0;
  }
  tickSummon(S, dt) {
    const g = this.g, o = this.objs(), P = g.particles, C = o.center, T = S.T, cr = S.cr, grp = cr.grp;
    S.sumT += dt; const t = S.sumT;
    // 1) the runes light and the circle spins
    if (o.halo) { o.halo.material.opacity = clamp(t * 0.4) * 0.6; o.halo.rotation.z += dt * (0.5 + t * 1.5); o.halo2.material.opacity = clamp(t * 0.4) * 0.5; o.halo2.rotation.z -= dt * (1 + t * 2); o.halo.position.y = 5.2 - clamp(t / 3) * 4.6; o.halo2.position.y = o.halo.position.y + 0.1; }
    if (o.edge) o.edge.material.opacity = 0.5 + Math.sin(t * 12) * 0.3;
    (o.stones || []).forEach((s) => { s.gem.rotation.y += dt * (3 + t * 4); });
    // 2) motes swirl in from the edge, 3) energy gathers in the middle
    if (t < 3) for (let i = 0; i < 3; i++) if (chance(dt * 12)) { const a = rand(TAU), r = (o.R || 0.58) * rand(0.7, 1); P.spawn('rune', cr.x + Math.cos(a) * r * 0.6, cr.y + Math.sin(a) * r * 0.4, rand(0.02, 0.12), { text: pick(['ᚠ', 'ᚢ', 'ᚦ', 'ᛉ', '✦', 'ᛟ']), color: pick([T.col, '#fff6c8', '#c9b8ff']), vx: -Math.cos(a) * 0.25, vy: -Math.sin(a) * 0.18, vz: 0.05, life: 1.2, size: 0.04 }); }
    if (t > 1.2 && t < 3.2 && chance(dt * 30)) P.spawn('sparkle', cr.x + rand(-0.04, 0.04), cr.y, 0.05 + (t - 1.2) * 0.05, { color: pick([T.col, '#ffffff']), vz: 0.05, life: 0.5, size: 0.02 + (t - 1.2) * 0.01 });
    if (t > 1.2 && !S.hum) { S.hum = true; g.audio.sfx('charge2', { pitch: 0.6 }); }
    // 4) a flash, and it arrives its own way
    if (t > 3.2 && !S.flash) {
      S.flash = true; grp.visible = true; g.audio.sfx('crit'); g.audio.sfx('poof', { pitch: 0.7 });
      try { g.magic?.atk?.impact(ATTACKS.arcane_orb, { x: cr.x, y: cr.y, z: 0.05 }, 1.2); } catch { /* fine */ }
      if (!g.settings.reducedMotion) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.5);
      g.arena?.crowd?.(0.8, 0.6);
      if (T.rise === 'shards') for (let i = 0; i < 12; i++) { const a = rand(TAU); P.spawn('star', cr.x + Math.cos(a) * 0.25, cr.y + Math.sin(a) * 0.15, rand(0.05, 0.2), { color: '#e6f4ff', vx: -Math.cos(a) * 0.4, vy: -Math.sin(a) * 0.25, life: 0.6, size: 0.03 }); }
      if (T.rise === 'grow' || T.rise === 'vine') P.burst('petal', cr.x, cr.y, 0.05, 14, { color: '#9fe08a' });
    }
    if (S.flash) {
      const k = clamp((t - 3.2) / 1.3), e = 1 - Math.pow(1 - k, 3), sc = grp.userData.sc;
      if (T.rise === 'climb') { grp.position.y = 0.06 - (1 - e) * sc * 0.9; grp.scale.set(sc * (1 + Math.sin(k * 14) * 0.15 * (1 - k)), sc * (0.6 + e * 0.4), sc); }
      else if (T.rise === 'descend') { grp.position.y = 0.06 + (1 - e) * 6; grp.rotation.y = (1 - e) * 6; }
      else if (T.rise === 'grow') { grp.scale.set(sc * (0.4 + e * 0.6), sc * e, sc * (0.4 + e * 0.6)); }
      else if (T.rise === 'shards') { grp.scale.setScalar(sc * e); grp.rotation.y = (1 - e) * 4; }
      else if (T.rise === 'vine') { grp.scale.setScalar(sc * (k < 0.6 ? 0.05 + k * 0.4 : 0.3 + (k - 0.6) / 0.4 * 0.7)); if (k > 0.6 && !S.burst) { S.burst = true; g.audio.sfx('pop', { pitch: 0.7 }); P.burst('confetti', cr.x, cr.y, 0.15, 16); } }
      if (k >= 1) {
        grp.position.y = 0.06; grp.scale.setScalar(sc); grp.rotation.y = 0;
        this.float(cr.x, cr.y, cr.h + 0.06, `${T.icon} ${T.name}!`, T.col, 1.2);
        g.critterVoice = null; try { g.audio.sfx('critter', { v: { slime: 'blub', gslime: 'blub', spore: 'twinkle', beetle: 'squeak', wisp: 'twinkle', moonfang: 'woof', moss: 'moo', mimic: 'rawr', sunroot: 'moo', echo: 'boo', legend: 'rawr' }[T.id] || 'rawr', pitch: 0.8, vol: 0.7 }); } catch { /* fine */ }
        S.phase = 'fight'; S.t = 0; S.c.kick?.(1.1);
        this.say(S.c, 'summon_appear', { spellName: T.name });
        for (const f of S.fans) if (chance(0.4)) g.after(rand(0.5, 2), () => this.say(f.c, 'summon_gasp', { otherCharacter: S.c.name }));
      }
    }
  }
  animCreature(S, dt) {
    const cr = S.cr, grp = cr.grp, T = S.T, P = grp.userData.parts, t = this.t;
    if (!grp.visible || S.phase === 'summon' && !S.flash) return;
    const camP = this.g.renderer.camera.position;
    const face = cr.face ?? Math.atan2(S.c.x - cr.x, S.c.y - cr.y);
    grp.rotation.y += ((face - grp.rotation.y + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * 6);
    void camP;
    const body = grp.userData.body;
    grp.position.x = cr.x * W; grp.position.z = cr.y * W; if (S.phase !== 'summon') grp.position.y = 0.06 + cr.z * W;
    switch (T.form) {
      case 'slime': body.scale.set(1 + Math.sin(t * 6) * 0.06, 1 - Math.sin(t * 6) * 0.08, 1 + Math.sin(t * 6) * 0.06); break;
      case 'mushroom': (P.wings || []).forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.6 + Math.sin(t * 20) * 0.4); }); body.position.y = Math.sin(t * 3) * 0.05; break;
      case 'beetle': P.shell.position.y = 0.38 - cr.guard * 0.12; (P.legs || []).forEach((l, i) => { l.rotation.x = Math.sin(t * 8 + i) * 0.3 * (1 - cr.guard); }); body.position.y = -cr.guard * 0.15; break;
      case 'wisp': P.ring.rotation.z += dt * 4; P.core.rotation.y += dt * 3; P.halo.scale.setScalar(1 + Math.sin(t * 8) * 0.1); body.position.y = 0.5 + Math.sin(t * 3) * 0.15; break;
      case 'wolf': P.tail.rotation.z = Math.sin(t * 8) * 0.4; P.head.rotation.x = cr.state === 'crouch' ? 0.3 : Math.sin(t * 1.5) * 0.08; body.position.y = cr.state === 'crouch' ? -0.15 : 0; break;
      case 'golem': (P.arms || []).forEach((a, i) => { a.rotation.x = cr.state === 'wind' ? -2.2 : Math.sin(t * 1.2 + i * 3) * 0.15; }); P.eye.material.opacity = 0.6 + Math.sin(t * 3) * 0.3; break;
      case 'mimic': P.lid.rotation.x = -(cr.state === 'wind' ? 1.1 : 0.25 + Math.max(0, Math.sin(t * 2.5)) * 0.3); body.position.y = Math.abs(Math.sin(t * 4)) * 0.06; break;
      case 'tree': body.rotation.z = Math.sin(t * 0.8) * 0.04; P.sun.material.opacity = cr.state === 'wind' ? 0.25 + Math.sin(t * 20) * 0.1 : 0; break;
      case 'echo': body.position.y = 0.15 + Math.sin(t * 1.4) * 0.1; P.aura.scale.setScalar(1 + Math.sin(t * 2) * 0.08); P.mat.opacity = 0.72 + Math.sin(t * 2.3) * 0.12; break;
      case 'dragon': (P.wings || []).forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * 5) * 0.4); }); body.position.y = 0.2 + Math.sin(t * 2.5) * 0.12; P.neck.rotation.x = cr.state === 'wind' ? -0.5 : Math.sin(t) * 0.1; break;
    }
    if (cr.hit > 0) { cr.hit -= dt; body.scale.multiplyScalar(1); grp.scale.setScalar(grp.userData.sc * (1 + Math.sin(cr.hit * 40) * 0.05)); }
  }

  // ---------- the fight ----------
  dmgOut(S, power) { const w = S.w; return Math.round(rand(10, 14) * (1 + w.st.pow * 0.09 + (w.lvl - 1) * 0.025) * power * (this.g.calm ? 1.15 : 1)); }
  dmgIn(S, mult = 1) { const w = S.w; return Math.max(1, Math.round(S.T.atk * mult * rand(0.85, 1.15) * Math.max(0.35, 1 - w.st.def * 0.06) * (this.g.calm ? 0.75 : 1))); }
  tickFight(S, dt) {
    const g = this.g, c = S.c, F = S.wit, cr = S.cr, w = S.w;
    c.lookAt?.(cr.x, cr.y, 2); if (c.brain?.state !== 'idle') c.brain?.set?.('idle', 120);
    F.shield = Math.max(0, F.shield - dt); cr.guard = Math.max(0, cr.guard - dt * (cr.guardOn ? 0 : 1.5));
    if (!F.casting && !c.target && Math.hypot(c.x - S.spot.x, c.y - S.spot.y) > 0.03) c.moveTo(S.spot.x, S.spot.y, 0.25);
    // the witch
    if (!F.casting && F.hp > 0 && cr.hp > 0 && (F.cd -= dt) <= 0) {
      F.cd = Math.max(0.8, rand(1.5, 2.3) * (1 - w.st.spd * 0.05));
      if (F.hp < F.max * 0.4 && F.heals < 2 + Math.floor(w.st.mast / 3) && chance(0.4)) this.witchHeal(S);
      else if (cr.state === 'crouch' || cr.state === 'wind') { if (!F.shield && chance(0.3 + w.st.spd * 0.05)) this.witchShield(S); else this.witchCast(S); }
      else this.witchCast(S);
    }
    // the creature
    this.tickCreature(S, dt);
    // the crowd
    if ((S.cheerT -= dt) <= 0) { S.cheerT = rand(5, 9); const f = pick(S.fans); if (f) { this.say(f.c, 'summon_cheer', { otherCharacter: c.name }); f.c.kick?.(0.85); g.particles.burst('confetti', f.c.x, f.c.y, f.c.headHeight, 4, {}); } g.arena?.crowd?.(0.3, 0.4); }
    if (S.t > 200) this.finish(S, F.hp / F.max >= cr.hp / cr.max);
  }
  witchCast(S) {
    const g = this.g, c = S.c, F = S.wit, cr = S.cr, w = S.w, AF = g.magic?.atk;
    const aff = g.magic?.md?.(c)?.aff || {};
    const ws = SCHOOL_IDS.map((k) => (aff[k] || 0.1) + 0.05);
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), school = SCHOOL_IDS[0];
    for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) { school = SCHOOL_IDS[i]; break; } }
    const big = F.meter >= 100, A = pickAttack(school, big); if (big) F.meter = 0;
    const crit = !big && chance(0.06 + w.st.crit * 0.035), power = big ? 1.8 : crit ? 1.5 : rand(0.9, 1.1);
    F.casting = true; F.lastA = A;
    let h = null; try { h = AF?.windup(c, A, A.wind); } catch { h = null; }
    this.float(c.x, c.y, c.headHeight + 0.075, `${A.icon} ${A.name}${big ? '!' : ''}`, SCHOOLS[school].col, big ? 1.2 : 0.85);
    if (big) { try { g.speech.say(c, A.name + '!', 'excited', { hold: 1.4 }); } catch { /* fine */ } g.arena?.crowd?.(1, 0.6); }
    g.after(A.wind, () => {
      F.casting = false; if (!this.S || this.S !== S || S.phase !== 'fight') { h?.release?.(false); return; }
      h?.release?.(true); c.kick?.(1.15);
      const hand = { x: c.x + 0.03, y: c.y + 0.012, z: c.headHeight * 0.62 }, dest = { x: cr.x, y: cr.y, z: cr.z + cr.h * 0.5 };
      const land = () => this.hitCreature(S, A, school, power, crit, big);
      try { if (AF) AF.fly(A, hand, dest, { power, onHit: land, impact: false, lean: 0.3 }); else land(); } catch (e) { console.warn('summon spell', e); land(); }
    });
  }
  hitCreature(S, A, school, power, crit, big) {
    const g = this.g, cr = S.cr, F = S.wit, w = S.w, AF = g.magic?.atk; if (this.S !== S || S.phase !== 'fight') return;
    const at = { x: cr.x, y: cr.y, z: cr.z + cr.h * 0.5 };
    // personalities: wisps flit away, beetles hide in their shell, slimes sometimes bounce clear
    const evade = S.T.beh === 'evade' ? 0.32 : S.T.beh === 'bounce' ? 0.1 : S.T.beh === 'echo' ? 0.12 : 0.04;
    if (!big && chance(evade)) { try { AF?.impact(A, { ...at, z: 0.02 }, 0.5); } catch { /* fine */ } this.float(cr.x, cr.y, cr.h + 0.05, S.T.beh === 'evade' ? 'zip!' : 'missed!', '#e6eeff'); this.dart(S); return; }
    let dmg = this.dmgOut(S, power) * (A.big ? 1.5 : 1);
    let tag = '';
    if (cr.guard > 0.3) { dmg *= 0.3; tag = 'clink! '; g.audio.sfx('freeze', { pitch: 1.4 }); }
    dmg = Math.max(1, Math.round(dmg));
    cr.hp = Math.max(0, cr.hp - dmg); cr.hit = 0.25;
    F.meter = Math.min(100, F.meter + (A.big ? 0 : 22 * (1 + w.st.mast * 0.08)));
    try { AF?.impact(A, at, power); } catch { /* fine */ }
    this.float(cr.x, cr.y, cr.h + 0.05, tag + (crit ? '✦ ' : '') + dmg, SCHOOLS[school].col, crit || big ? 1.4 : 1);
    if ((big || crit) && !g.settings.reducedMotion) S.stopT = 0.08;
    g.arena?.crowd?.(big ? 1 : 0.3, big ? 0.8 : 0.35);
    if (cr.hp <= 0) this.finish(S, true);
  }
  witchShield(S) {
    const g = this.g, c = S.c, F = S.wit, AF = g.magic?.atk; F.shield = 3;
    try { AF?.windup(c, ATTACKS.shield, 0.3)?.release?.(true); AF?.shield(c, () => this.S === S && F.shield > 0); } catch { /* fine */ }
    this.float(c.x, c.y, c.headHeight + 0.06, '🫧 Bubble Shield', '#a9d8ff', 0.85);
  }
  witchHeal(S) {
    const g = this.g, c = S.c, F = S.wit, w = S.w, AF = g.magic?.atk; F.heals++; F.casting = true;
    let h = null; try { h = AF?.windup(c, ATTACKS.heal, 0.5); } catch { h = null; }
    this.float(c.x, c.y, c.headHeight + 0.075, '💚 Healing Light', '#9fe3c8', 0.85);
    g.after(0.5, () => { F.casting = false; h?.release?.(true); if (this.S !== S) return; const hv = Math.round(rand(18, 26) * (1 + w.st.mast * 0.08)); F.hp = Math.min(F.max, F.hp + hv); try { AF?.heal(c); } catch { /* fine */ } this.float(c.x, c.y, c.headHeight + 0.05, '+' + hv, '#9fe3c8', 1.1); });
  }
  dart(S) { const cr = S.cr; const a = rand(TAU); cr.tx = clamp(cr.home.x + Math.cos(a) * 0.12, cr.home.x - 0.15, cr.home.x + 0.15); cr.ty = cr.home.y + Math.sin(a) * 0.1; }
  /** The creature's turn: each behaviour has its own rhythm and its own telegraphs. */
  tickCreature(S, dt) {
    const g = this.g, cr = S.cr, T = S.T, c = S.c, AF = g.magic?.atk, P = g.particles;
    cr.st += dt;
    // drift toward its target spot (wisps flit, slimes hop about, everyone else stays near home)
    const tx = cr.tx ?? cr.home.x, ty = cr.ty ?? cr.home.y, dx = tx - cr.x, dy = ty - cr.y, d = Math.hypot(dx, dy);
    if (cr.state !== 'leap' && cr.state !== 'jump' && d > 0.005) { const sp = T.beh === 'evade' ? 0.5 : T.beh === 'bounce' ? 0.25 : 0.12; cr.x += dx / d * Math.min(d, sp * dt); cr.y += dy / d * Math.min(d, sp * dt); }
    if (T.beh === 'evade' && chance(dt * 1.2)) this.dart(S);
    if (T.beh === 'bounce') { cr.z = Math.abs(Math.sin(this.t * 4.5)) * 0.04; if (chance(dt * 0.6)) this.dart(S); }
    if (cr.state === 'idle') {
      if (T.beh === 'guard' && !cr.guardOn && chance(dt * 0.35)) { cr.guardOn = true; cr.guard = 1; this.float(cr.x, cr.y, cr.h + 0.04, '🛡️ shell!', '#a9d8ff', 0.8); g.after(rand(2.2, 3.2), () => { cr.guardOn = false; }); }
      if ((cr.cd -= dt) > 0) return;
      cr.cd = T.cd * rand(0.85, 1.2) * (g.calm ? 1.25 : 1);
      this.creatureAttack(S);
    }
    if (cr.state === 'jump' || cr.state === 'leap') {
      cr.jt += dt; const k = clamp(cr.jt / cr.jd), e = k;
      cr.x = cr.jx0 + (cr.jx1 - cr.jx0) * e; cr.y = cr.jy0 + (cr.jy1 - cr.jy0) * e; cr.z = Math.sin(k * Math.PI) * (cr.state === 'leap' ? 0.18 : 0.1);
      if (k >= 1) { cr.z = 0; const was = cr.state; cr.state = cr.back ? 'idle' : 'land'; if (!cr.back) { cr.onLand?.(); cr.back = true; g.after(0.4, () => { if (this.S !== S) return; cr.state = 'jump'; cr.jt = 0; cr.jd = 0.5; cr.jx0 = cr.x; cr.jy0 = cr.y; cr.jx1 = cr.home.x; cr.jy1 = cr.home.y; }); } else { cr.back = false; cr.state = 'idle'; } void was; }
    }
    void P; void AF; void c;
  }
  creatureAttack(S) {
    const g = this.g, cr = S.cr, T = S.T, c = S.c, AF = g.magic?.atk, P = g.particles, F = S.wit;
    const at = () => ({ x: c.x, y: c.y, z: c.headHeight * 0.5 });
    const fromC = { x: cr.x, y: cr.y, z: cr.z + cr.h * 0.6 };
    const telegraph = (secs, then, label) => { cr.state = 'wind'; this.float(cr.x, cr.y, cr.h + 0.06, label || '❗', '#ffb3c7', 1); for (let i = 0; i < 10; i++) g.after(i * secs / 10, () => P.spawn('sparkle', c.x + Math.cos(i * 0.63) * 0.08, c.y + Math.sin(i * 0.63) * 0.05, 0.01, { color: '#ffb3c7', life: 0.4, size: 0.02 })); g.after(secs, () => { if (this.S !== S || S.phase !== 'fight') return; cr.state = 'idle'; then(); }); };
    const fly = (A, mult = 1, label) => { if (label) this.float(cr.x, cr.y, cr.h + 0.06, label, T.col, 0.9); try { if (AF) AF.fly(A, fromC, at(), { power: 1, onHit: () => this.hitWitch(S, mult, A), impact: false, lean: -0.3 }); else this.hitWitch(S, mult, A); } catch { this.hitWitch(S, mult, A); } };
    const jumpAt = (kind, dur, mult) => { cr.state = kind; cr.jt = 0; cr.jd = dur; cr.back = false; cr.jx0 = cr.x; cr.jy0 = cr.y; cr.jx1 = c.x + 0.07; cr.jy1 = c.y; cr.onLand = () => { P.burst(kind === 'leap' ? 'star' : 'bubble', c.x, c.y, 0.05, 8, { color: T.col }); g.audio.sfx(kind === 'leap' ? 'boom' : 'boing', { pitch: kind === 'leap' ? 1 : 0.8, vol: 0.6 }); this.hitWitch(S, mult, null, kind === 'leap'); }; };
    switch (T.beh) {
      case 'bounce': g.audio.sfx('boing', { pitch: 0.7 }); jumpAt('jump', 0.55, 1); break;
      case 'spores': {
        this.float(cr.x, cr.y, cr.h + 0.06, '🍄 puff!', T.col, 0.9); g.audio.sfx('poof', { pitch: 1.3 });
        for (let i = 0; i < 14; i++) g.after(i * 0.05, () => P.spawn('bubble', cr.x + (c.x - cr.x) * (i / 14), cr.y + rand(-0.04, 0.04), 0.06 + Math.sin(i / 14 * Math.PI) * 0.08, { color: '#ffd6f2', vz: 0.02, life: 1.6, size: 0.022 }));
        for (let i = 0; i < 3; i++) g.after(0.8 + i * 0.7, () => { if (this.S === S && S.phase === 'fight') this.hitWitch(S, 0.45, null, false, true); });
        break;
      }
      case 'guard': if (cr.guard > 0.3) { cr.cd = 0.6; return; } fly(ATTACKS.ice_shards, 1, '💎 shard toss'); break;
      case 'evade': { cr.tx = cr.home.x; cr.ty = cr.home.y; this.float(cr.x, cr.y, cr.h + 0.06, '⚡ zap!', T.col, 0.9); try { if (AF) AF.strike(ATTACKS.lightning, () => ({ x: c.x, y: c.y, z: 0.02 }), { power: 0.9, onHit: () => { AF.impact(ATTACKS.lightning, { x: c.x, y: c.y, z: 0.02 }, 0.8); this.hitWitch(S, 1, ATTACKS.lightning); } }); else this.hitWitch(S, 1); } catch { this.hitWitch(S, 1); } break; }
      case 'leap': cr.state = 'crouch'; this.float(cr.x, cr.y, cr.h + 0.06, '🌙 crouches…', '#ffb3c7', 0.9); telegraph(0.9, () => { g.audio.sfx('critter', { v: 'woof', pitch: 0.7, vol: 0.8 }); jumpAt('leap', 0.45, 1.6); }, '❗'); break;
      case 'slam': telegraph(1.1, () => { if (!g.settings.reducedMotion) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.6); g.audio.sfx('rumble'); try { AF?.impact(ATTACKS.rock_spikes, { x: c.x, y: c.y, z: 0.02 }, 1.1); } catch { /* fine */ } this.hitWitch(S, 1.4, ATTACKS.rock_spikes, true); }, '🪨 stomp!'); break;
      case 'copy': { const A = F.lastA || ATTACKS.arcane_orb; telegraph(0.5, () => fly(A, A.big ? 1.6 : 1.1, `🪞 copied ${A.name}!`)); break; }
      case 'beam': if (chance(0.45)) telegraph(1.3, () => fly(ATTACKS.solar_flare, 1.7, '☀️ Sunbeam!'), '☀️ soaking up sun…'); else telegraph(0.7, () => { try { AF?.impact(ATTACKS.rock_spikes, { x: c.x, y: c.y, z: 0.02 }, 1); } catch { /* fine */ } this.hitWitch(S, 1, ATTACKS.rock_spikes, true); }, '🌱 roots!'); break;
      case 'echo': { const A = pick([ATTACKS.arcane_orb, ATTACKS.moon_orb, ATTACKS.star_arrow, ATTACKS.fireball, ATTACKS.wind_slice, ATTACKS.water_wave]); if (chance(0.2)) telegraph(1, () => fly(ATTACKS.meteor, 1.8, '☄️ Star Meteor!'), '☄️'); else telegraph(0.4, () => fly(A, 1, A.name)); break; }
      case 'legend': { const opts = [[ATTACKS.meteor, 1.7, '☄️ Star Meteor!'], [ATTACKS.great_wave, 1.5, '🌊 Great Wave!'], [ATTACKS.fireball, 1.1, '🔥 dragon flame'], [ATTACKS.thunderstorm, 1.4, '⛈️ Thunderstorm!']]; const [A, m, l] = pick(opts); telegraph(m > 1.3 ? 1.1 : 0.5, () => fly(A, m, l), m > 1.3 ? '❗' : null); break; }
    }
  }
  hitWitch(S, mult, A = null, tele = false, dot = false) {
    const g = this.g, c = S.c, F = S.wit, w = S.w, AF = g.magic?.atk; if (this.S !== S || S.phase !== 'fight') return;
    const at = { x: c.x, y: c.y, z: c.headHeight * 0.55 };
    if (!dot && F.shield > 0) { F.shield = 0; this.float(c.x, c.y, c.headHeight + 0.05, 'blocked!', '#a9d8ff'); F.meter = Math.min(100, F.meter + 15); try { if (A) AF?.impact(A, at, 0.5); } catch { /* fine */ } return; }
    const dodge = dot ? 0 : clamp(0.05 + w.st.spd * 0.025 + (tele ? 0.15 : 0), 0, 0.45);
    if (chance(dodge)) { this.float(c.x, c.y, c.headHeight + 0.05, 'dodged!', '#e6eeff'); c.moveTo(S.spot.x + rand(-0.08, 0.08), S.spot.y + (chance(0.5) ? 0.08 : -0.08), 0.5); g.arena?.crowd?.(0.4, 0.3); return; }
    const dmg = this.dmgIn(S, mult); F.hp = Math.max(0, F.hp - dmg); F.meter = Math.min(100, F.meter + 10);
    try { if (A) AF?.impact(A, at, mult); else g.particles.burst('sparkle', c.x, c.y, c.headHeight * 0.5, 6, { color: S.T.col }); } catch { /* fine */ }
    this.float(c.x, c.y, c.headHeight + 0.05, String(dmg), '#ffb3c7', dot ? 0.75 : 1);
    c.kick?.(0.75); c.setEmotion?.('surprised', 1);
    if (F.hp <= 0) this.finish(S, false);
  }

  // ---------- endings ----------
  finish(S, won) {
    const g = this.g; if (this.S !== S || S.phase === 'end') return;
    S.phase = 'end'; S.t = 0; S.won = won;
    const c = S.c, w = S.w, T = S.T, cr = S.cr;
    w.fights++; this.d.fights++;
    const gain = won ? 30 + T.k * 6 : 14 + T.k * 3;
    this.addXp(c, gain);
    try { g.growth?.xp?.(c, won ? 10 : 6, 'arena'); } catch { /* fine */ }
    for (const f of S.fans) { f.c.data.watched = (f.c.data.watched || 0) + 1; if (chance(0.45)) f.c.data.inspired = true; }
    g.arena?.crowd?.(1, 1); g.after(1.4, () => g.arena?.crowd?.(1, 0.8));
    if (won) {
      // the creature bows, sparkles and goes back into the circle
      const losses = w.losses[T.k] || 0, first = !(w.wins[T.k] > 0);
      w.wins[T.k] = (w.wins[T.k] || 0) + 1;
      if (T.k === w.top) w.top++;
      this.d.top = Math.max(this.d.top, w.top);
      cr.state = 'bow'; g.after(0.6, () => { g.particles.burst('star', cr.x, cr.y, cr.h * 0.6, 16, { color: T.col }); g.audio.sfx('poof'); this.fadeCreature(S); });
      g.after(0.9, () => { c.dance?.(3); g.particles.burst('confetti', c.x, c.y, c.headHeight + 0.04, 20, {}); g.audio.sfx('hatch'); this.say(c, 'summon_win', { spellName: T.name }); });
      const sh = 5 + T.k * 3; try { g.shards?.add?.(sh, 'arena'); } catch { /* fine */ }
      let extra = '';
      if (first) {
        const prize = T.prize; this.d.shelf.push(`${T.icon} ${prize}`);
        extra = ` · ${prize}`;
        if (T.cos && !(g.save.data.unlocks ||= []).includes(T.cos)) { g.save.data.unlocks.push(T.cos); extra += ' · new style unlocked'; }
        this.reward(S);
      } else if (chance(0.5)) this.reward(S, true);
      g.ui.toast(`🏆 ${c.name} beat the ${T.name}! +${sh} ✦ · +${gain} XP${extra}`, { icon: '🔮', ms: 4400 });
      remember(c, { what: 'summon:' + T.id + ':' + (w.wins[T.k]), clause: `i beat the ${T.name.toLowerCase()} at the summoning arena`, kind: 'play', valence: 0.85, activity: 'training at the arena' });
      // long-term stories: a hard-won victory, and a new champion
      if (first && losses >= 3) {
        g.after(3, () => { this.profSay(pick(PROF.longway), 'joy', 4); g.ui.toast(`🌟 After ${losses + 1} tries, ${c.name} finally beat the ${T.name}!`, { icon: '📖', ms: 5200 }); });
        remember(c, { what: 'summon-story:' + T.id, clause: `i lost to the ${T.name.toLowerCase()} ${losses} times, and then i finally beat it`, kind: 'play', valence: 1 });
        for (const f of S.fans) remember(f.c, { what: 'summon-saw:' + c.id + T.id, clause: `i watched ${c.name} finally beat the ${T.name.toLowerCase()} after so many tries`, kind: 'social', valence: 0.8 });
      } else g.after(2.2, () => this.profSay(pick(PROF.win), 'joy', 3));
      if (T.id === 'legend' && first && !this.d.champs.includes(c.name)) {
        this.d.champs.push(c.name);
        const shy = (c.data.traits?.boldness ?? 0) < -0.2;
        g.after(4.5, () => { this.profSay(PROF.champion[0], 'joy', 4); g.ui.toast(`👑 ${c.name} is an Arena Champion!${shy ? ' Not bad for the shyest witch in the hollow.' : ''}`, { icon: '🏟️', ms: 6000 }); });
        remember(c, { what: 'summon-champion', clause: shy ? 'i was always the shy one, and now i\'m an arena champion' : 'i became an arena champion', kind: 'play', valence: 1 });
      }
    } else {
      // exhausted, never hurt: she sits down dizzy, the Professor pops over and poofs her home for a nap
      w.losses[T.k] = (w.losses[T.k] || 0) + 1;
      c.setEmotion?.('sleepy', 5); c.anim.sitting = true; c.stop?.();
      g.particles.burst('star', c.x, c.y, c.headHeight, 10, { color: '#fff6c8' });
      g.after(0.8, () => this.say(c, 'summon_lose', { spellName: T.name }));
      g.after(1.6, () => { this.profSay(pick(PROF.lose), 'content', 3.2); if (this.prof) { this.prof.tx = c.x + 0.08; this.prof.ty = c.y + 0.02; S.profAt = true; } });
      g.after(4.6, () => this.sendHome(c));
      g.after(5.2, () => { if (this.S === S) this.fadeCreature(S); });
      g.ui.toast(`💤 ${c.name} got blasted by the ${T.name}. Perfectly normal! +${gain} XP for trying`, { icon: '🔮', ms: 4200 });
      remember(c, { what: 'summon-lose:' + T.id + ':' + w.losses[T.k], clause: `the ${T.name.toLowerCase()} beat me at the arena. next time`, kind: 'play', valence: 0.3, activity: 'training at the arena' });
    }
    for (const f of S.fans) g.after(rand(1.2, 2.4), () => { f.c.anim.sitting = false; f.c.kick?.(0.8); f.c.setEmotion?.(won ? 'joy' : 'content', 2); if (chance(0.5)) this.say(f.c, won ? 'summon_fan_win' : 'summon_fan_lose', { otherCharacter: c.name }); });
    g.save.markDirty?.();
  }
  reward(S, small = false) {
    const g = this.g, c = S.c, T = S.T;
    const pool = small ? ['crystal', 'feather', 'mushroom', 'acorn', 'pearl', 'star'] : ['crystal', 'pearl', 'potion', 'trophy', 'star', 'treasure chest', 'mushroom', 'feather', 'key', 'hourglass'];
    const name = T.k >= 4 && !small && chance(0.5) ? 'trophy' : pick(pool);
    resolveItem(name).then((r) => { if (r.status !== 'ok') return; const [it] = g.items.spawn(r.spec, 1, { x: c.x + 0.08, y: c.y + 0.05 }); if (it) { it.vz = 0.6; g.particles.burst('sparkle', it.x, it.y, 0.1, 10, { color: '#ffe39b' }); } }).catch(() => {});
  }
  fadeCreature(S) {
    const cr = S.cr; if (!cr?.grp || cr.fading) return; cr.fading = true;
    const grp = cr.grp, sc = grp.scale.x; let k = 1;
    const step = () => { k -= 0.05; if (k <= 0 || !grp.parent) { grp.parent?.remove(grp); this.dispose(grp); return; } grp.scale.setScalar(sc * k); grp.position.y += 0.05; this.g.after(0.03, step); };
    step();
  }
  dispose(grp) { grp.traverse((o) => { if (o.geometry) o.geometry.dispose?.(); if (o.material && o.material.transparent && o.material.blending === THREE.AdditiveBlending) o.material.dispose?.(); }); }
  sendHome(c) {
    const g = this.g; if (!g.world.characters.includes(c)) return;
    g.particles.burst('star', c.x, c.y, c.headHeight * 0.6, 14, { color: '#c9b8ff' }); g.audio.sfx('poof');
    const homeOk = !!g.home?.d?.bridge, to = homeOk ? { x: HOME.x + rand(-0.15, 0.15), y: HOME.y + 0.25 } : { x: rand(-0.2, 0.2), y: rand(0.05, 0.25) };
    c.anim.sitting = false; c.isleStay = null;
    c.x = to.x; c.y = to.y; c.stop?.();
    g.particles.burst('star', c.x, c.y, c.headHeight * 0.6, 14, { color: '#c9b8ff' });
    c.exhaustedT = Date.now() + 60 * 1000;
    try { c.brain?.set?.('sleep', 40); } catch { /* fine */ }
    c.brain?.add?.('mood', 4);
    g.after(1.5, () => g.ui.toast(`💤 ${c.name} is napping ${homeOk ? 'at home' : 'in the hollow'} to recover`, { icon: '🌙' }));
  }
  addXp(c, n) {
    const w = this.ws(c); w.xp += n;
    while (w.xp >= xpNeed(w.lvl)) { w.xp -= xpNeed(w.lvl); w.lvl++; w.pts++; this.g.after(2.5, () => { this.g.ui.toast(`⬆️ ${c.name} reached arena level ${w.lvl}! A training point to spend at the summoning circle ✨`, { icon: '🔮', ms: 4400 }); this.g.audio.sfx('crit'); }); }
  }
  stop() {
    const S = this.S; if (!S) return;
    for (const f of [{ c: S.c }, ...S.fans]) { if (!f.c) continue; f.c.busyWith = null; f.c.anim.sitting = false; if (f.c.isleStay) f.c.isleStay.until = Date.now() + rand(20, 60) * 1000; if (!f.c.anim.sleeping) f.c.brain?.set?.('wander', 4); }
    if (S.cr?.grp && !S.cr.fading) { S.cr.grp.parent?.remove(S.cr.grp); this.dispose(S.cr.grp); }
    const o = this.objs(); if (o?.halo) { o.halo.position.y = 5.2; o.halo2.position.y = 5.3; }
    this.S = null;
  }

  // ---------- overlay ----------
  float(x, y, z, text, col, size = 1) { this.floats.push({ x, y, z, text, col, size, t: 0 }); }
  draw(ctx) {
    const g = this.g, R = g.renderer; if (g.scene !== 'game') return;
    const S = this.S;
    ctx.save(); ctx.textAlign = 'center';
    const barAt = (x, y, z, k, label, meter) => {
      const p = R.project(x, y, z); if (p.behind) return;
      const w = 52, h = 7, bx = p.x - w / 2, by = p.y - 16;
      ctx.fillStyle = 'rgba(43,29,51,0.6)'; ctx.beginPath(); ctx.roundRect?.(bx - 2, by - 2, w + 4, h + 4, 5); ctx.fill();
      ctx.fillStyle = k > 0.5 ? '#9fe3c8' : k > 0.25 ? '#ffe39b' : '#ffb3c7'; ctx.beginPath(); ctx.roundRect?.(bx, by, Math.max(0, w * k), h, 4); ctx.fill();
      ctx.font = '600 11px Fredoka, Nunito, system-ui'; ctx.fillStyle = '#fff6ea'; ctx.fillText(label, p.x, by - 5);
      if (meter != null) { ctx.fillStyle = 'rgba(43,29,51,0.55)'; ctx.beginPath(); ctx.roundRect?.(bx, by + h + 3, w, 3.5, 2); ctx.fill(); ctx.fillStyle = meter >= 1 ? `hsl(${(this.t * 200) % 360},90%,80%)` : '#ffe39b'; ctx.beginPath(); ctx.roundRect?.(bx, by + h + 3, w * clamp(meter), 3.5, 2); ctx.fill(); }
    };
    if (S && (S.phase === 'fight' || S.phase === 'end')) {
      barAt(S.c.x, S.c.y, S.c.headHeight + 0.045, S.wit.hp / S.wit.max, `✨ ${S.c.name} · lv ${S.w.lvl}`, S.wit.meter / 100);
      if (S.cr && !S.cr.fading) barAt(S.cr.x, S.cr.y, S.cr.z + S.cr.h + 0.03, S.cr.hp / S.cr.max, `${S.T.icon} ${S.T.name}`);
      if (S.phase === 'end' && !S.won) for (let i = 0; i < 3; i++) { const a = this.t * 3 + i * 2.1, q = R.project(S.c.x, S.c.y, S.c.headHeight + 0.02); ctx.font = '14px system-ui'; ctx.fillText('⭐', q.x + Math.cos(a) * 16, q.y + Math.sin(a) * 5); }
    }
    for (const f of this.floats) {
      const p = R.project(f.x, f.y, f.z + f.t * 0.05); if (p.behind) continue;
      ctx.globalAlpha = clamp(f.t < 1.1 ? 1 : 1 - (f.t - 1.1) / 0.4, 0, 1); ctx.font = `700 ${Math.round(15 * f.size)}px Fredoka, Nunito, system-ui`;
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#2b1d33'; ctx.strokeText(f.text, p.x, p.y); ctx.fillStyle = f.col; ctx.fillText(f.text, p.x, p.y);
    }
    ctx.restore();
  }
}
