// Phase 17: the star-shard economy and the Star Market.
// Nutmeg the squirrel is a travelling merchant: now and then she visits (by cart, or by airship once there's a sky
// dock) and sets up her little striped market stall for a while. Between visits her catalogue still takes orders
// by star-post; her daily pick (20% off) and the stall-only rare finds are there only while she is. Rotating daily stock,
// chatter, a daily pick, rarities (common, sweet, shiny, legendary), lore, previews, a wishlist, a "recently
// unlocked" shelf, buy confirmation with a happy little stamp, and gifts you can hand to your friends (who have
// favourites). Everything is earned by playing: no real money, no timers, no loot boxes, ever.
// Also here: Gloomling shard drops of different sizes and rare colours that hop out and fly to your wallet, the
// star jar that gently catches shards past the wallet's cap, battle star boosts, portal themes, Gloomling lures
// and game-table cloths.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline } from '../render.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { DECOR, DECOR_BUILDERS } from '../home.js';
import { COSMETICS } from '../goals.js';
import { ROSTER } from '../friends.js';
import { SPELLS, SPELL, SCHOOLS, OBJECTS, OBJECT, bonusText } from '../magic/spells.js';
import { FAMILIES } from '../battle/gloomlings.js';
import { setCloth } from '../games/boards.js';
import { SHARD_CAP } from '../shards.js';
import { buildVisitor } from './visitors.js';
import { rand, pick, chance, clamp, hashStr, TAU } from '../util.js';

export const STALL = { x: -0.6, y: 0.24 };
const day = () => new Date().toISOString().slice(0, 10);
export const RARITY = {
  common: { name: 'common', shape: '●', col: '#c9c1d6' },
  sweet: { name: 'sweet', shape: '♥', col: '#ffb3c7' },
  shiny: { name: 'shiny', shape: '◆', col: '#a9c8ff' },
  legendary: { name: 'legendary', shape: '★', col: '#ffe39b' },
};
const RANK = { common: 0, sweet: 1, shiny: 2, legendary: 3 };

// ---------- new things only the market sells ----------
export const PORTAL_THEMES = [
  { id: 'starry', name: 'Starry portal', icon: '🌀', price: 0, rarity: 'common', ring: '#c9b0f0', swirl: '#7a5fb0', inner: '#ffb3c7', gems: ['#ffe39b', '#9fe3c8'], lore: 'The portal as it first opened: lilac and humming.' },
  { id: 'candy', name: 'Candy portal', icon: '🍭', price: 30, rarity: 'sweet', ring: '#ffb3c7', swirl: '#ff8fb8', inner: '#fff1dc', gems: ['#9fe3c8', '#ffe39b'], lore: 'Striped like a lollipop. Gloomlings come out a bit sticky.' },
  { id: 'leafy', name: 'Leafy portal', icon: '🍃', price: 30, rarity: 'sweet', ring: '#9fe3c8', swirl: '#5f9f6f', inner: '#e6ffd0', gems: ['#ffb3c7', '#ffe39b'], lore: 'Grown, not built. Smells of rain on moss.' },
  { id: 'moon', name: 'Moonlit portal', icon: '🌙', price: 45, rarity: 'shiny', ring: '#a9c8ff', swirl: '#2f3a7a', inner: '#e6e8ff', gems: ['#ffffff', '#c9b0f0'], lore: 'Opens on a night sky full of sleepy stars.' },
  { id: 'ember', name: 'Ember portal', icon: '🔥', price: 45, rarity: 'shiny', ring: '#ffc3a0', swirl: '#d0603a', inner: '#ffe39b', gems: ['#ff8f6b', '#fff6c8'], lore: 'Warm as a fireplace. Toasts marshmallows, too.' },
  { id: 'golden', name: 'Golden portal', icon: '👑', price: 300, rarity: 'legendary', ring: '#ffcf4a', swirl: '#c98f2a', inner: '#fff6c8', gems: ['#ffffff', '#ffb3c7'], lore: 'The grandest portal in all the skies. Gloomlings bow on the way out.' },
];
export const THEME = Object.fromEntries(PORTAL_THEMES.map((t) => [t.id, t]));
export const STAR_BOOSTS = [
  { id: 'snack', name: 'Star snack', icon: '🍪', price: 12, rarity: 'common', lore: 'Start a portal fight with the Star Meter a third full.' },
  { id: 'bubble', name: 'Bubble charm', icon: '🫧', price: 15, rarity: 'common', lore: 'Everyone starts the fight inside a shield bubble.' },
  { id: 'bell', name: 'Wake-up bell', icon: '🔔', price: 18, rarity: 'sweet', lore: 'The first witch to get dizzy pops right back up.' },
  { id: 'jam', name: 'Glow jam', icon: '🍯', price: 20, rarity: 'sweet', lore: 'Start with eight seconds of lightning glow.' },
];
export const LURES = [
  { id: 'flappy', price: 20, rarity: 'sweet' }, { id: 'sneaky', price: 20, rarity: 'sweet' },
  { id: 'sturdy', price: 25, rarity: 'sweet' }, { id: 'zappy', price: 25, rarity: 'shiny' },
];
export const FREE_FAMILIES = ['mixed', 'squishy'];
export const CLOTHS = [
  { id: 'gingham', name: 'Picnic gingham cloth', icon: '🧺', price: 20, rarity: 'common', top: '#ffd6e0', edge: '#e8a0b4', pattern: 'check', lore: 'For games on a sunny afternoon.' },
  { id: 'moss', name: 'Mossy felt cloth', icon: '🌿', price: 25, rarity: 'sweet', top: '#cfeedd', edge: '#7fb69a', pattern: 'dots', lore: 'Soft and green, like playing on a lawn.' },
  { id: 'candy', name: 'Candy stripe cloth', icon: '🍬', price: 25, rarity: 'sweet', top: '#fff1dc', edge: '#ffb3c7', pattern: 'stripes', lore: 'Every move feels a little bit sweeter.' },
  { id: 'starry', name: 'Starry night cloth', icon: '✨', price: 40, rarity: 'shiny', top: '#3f3a6e', edge: '#2b2650', pattern: 'stars', lore: 'Play under your very own constellations.' },
];
export const CLOTH = Object.fromEntries(CLOTHS.map((c) => [c.id, c]));
// a big thing to save up for
const WISHSTAR = { id: 'wishstar', name: 'The Wishing Star', icon: '🌠', cost: 750, where: 'out', r: 0.09, market: true, hidden: true, rarity: 'legendary', desc: 'A real fallen star on a little stone stand. Shards fall from the sky a bit more often while it\'s in the garden.' };
const LANTERNTREE = { id: 'lanterntree', name: 'Lantern tree', icon: '🏮', cost: 180, where: 'out', r: 0.08, market: true, hidden: true, rarity: 'shiny', desc: 'A little tree hung with paper lanterns that glow all night.' };
for (const d of [WISHSTAR, LANTERNTREE]) if (!DECOR.some((x) => x.id === d.id)) DECOR.push(d);
const MK = (geo, col, ol = 0.02, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
DECOR_BUILDERS.wishstar = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.35, 0.45, 0.35, 8), '#c4bde6'), 0, 0.17, 0));
  const st = new THREE.Group(); st.position.y = 1.0; g.add(st); u.spin.push(st);
  const shape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.22 : 0.5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) shape.lineTo(x, y); else shape.moveTo(x, y); }
  const star = MK(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), '#ffe39b', 0.02, { emissive: '#ffcf4a', emissiveIntensity: 0.6 });
  star.position.z = -0.08; st.add(star); u.glow.push(star);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff1a0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.y = 1.0; g.add(halo);
};
DECOR_BUILDERS.lanterntree = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.08, 0.13, 1.1, 7), '#8a5f4e'), 0, 0.55, 0));
  for (const [x, y, z, s] of [[0, 1.3, 0, 0.55], [-0.3, 1.1, 0.1, 0.38], [0.32, 1.12, -0.05, 0.4]]) g.add(at(MK(new THREE.SphereGeometry(s, 12, 9), '#7fb069'), x, y, z));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const l = at(MK(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 8), ['#ff8f6b', '#ffcf4a', '#ffb3c7'][i % 3], 0.008, { emissive: '#ff9a5a', emissiveIntensity: 0.6 }), Math.cos(a) * 0.5, 0.95 + (i % 2) * 0.15, Math.sin(a) * 0.5); g.add(l); u.glow.push(l); }
};

// ---------- Nutmeg, the shopkeeper ----------
const NUTMEG = { id: 'nutmeg', name: 'Nutmeg', icon: '🐿️', body: '#c98f6a', belly: '#fff1dc', ear: 'tufts', hat: 'straw', prop: 'satchel' };
const NUT_LINES = {
  away: ['(a note pinned to the catalogue) off travelling! order anything by star-post. — N.', '(a note) gone to sell shinies on far islands. back soon! — Nutmeg', '(a note in curly writing) the stall\'s packed, but the catalogue never sleeps.'],
  hello: ['welcome, welcome! mind the acorns.', 'ooh, a customer! my favourite kind of person.', 'hello again! i polished everything just for you.', 'come in, come in! well, come up. it\'s a stall.', 'fresh stock today! well. fresh-ish.'],
  idle: ['everything here was earned fair and square. that\'s the only kind of shiny i sell.', 'i keep my savings in a very small hollow log.', 'no rush, dear. browsing is free and so is chatting.', 'my tail is my best feature. second best is my prices.', 'i once traded a button for a moonbeam. good deal, that.', 'the stock changes every morning. like the weather, but tidier.', 'i\'ve put a little something aside for you. see the daily pick!', 'did you know acorns make terrible money? they keep growing into trees.'],
  buy: ['a fine choice! wrapped with a bow.', 'ooh, that one\'s been waiting for you.', 'thank you kindly! come again!', 'enjoy it! it was my favourite, don\'t tell the others.', 'sold! to the star keeper with excellent taste!', 'pop goes the purse. worth it, though.'],
  poor: ['not quite enough shards yet, love. it\'ll keep.', 'save up a smidge more. i\'ll hold it for you on the wishlist.', 'no hurry at all. it\'ll still be shiny tomorrow.'],
  wish: ['ooh, on the wishlist it goes.', 'i\'ll tell you when you can afford it. no pressure!', 'a wish is just a plan with sparkles.'],
  bye: ['bye now! mind the step!', 'come back soon!', 'tata! spend wisely!'],
};

// ---------- gifts: everyone has favourites ----------
const KINDS = ['hat', 'wand', 'charm', 'familiar', 'tome', 'potion', 'treasure'];
export function favOf(c) { const h = hashStr(c.id || c.name || 'x'); return { kind: KINDS[h % KINDS.length], rarity: ['sweet', 'shiny', 'legendary', 'sweet'][(h >> 4) % 4], school: Object.keys(SCHOOLS)[(h >> 7) % 6] }; }

export class Market {
  constructor(game) {
    this.g = game; game.market = this;
    const d = game.save.data;
    const M = (d.market ||= {});
    // versioned save data, migrated forward and never backwards
    M.v ||= 1;
    M.wish ||= []; M.recent ||= []; M.bought ||= {}; M.boosts ||= {}; M.themes ||= ['starry']; M.theme ||= 'starry';
    M.cloths ||= []; M.cloth ??= null; M.lures ||= []; M.carry ||= []; M.jar ||= 0; M.gifts ||= 0; M.spent ||= 0;
    if (M.v < 2) { M.v = 2; }   // v2: star boosts carried into portal fights (M.carry)
    this.M = M;
    this.tab = 'today';
    this.t = 0; this.chatT = 0; this.jarT = 0;
    this.drops = [];
    this.here = false; this.hereK = 0;
    this.buildStall();
    setCloth(CLOTH[M.cloth]);
    // the Shop tab gets a big market sign on top of the home-island shop
    const P = (game.panels ||= {}); const homeShop = P.shop;
    P.shop = (menu) => el('div', { class: 'pm-col' }, this.signCard(menu), homeShop ? homeShop(menu) : null);
    // commands
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'market' || cmd === 'stall' || cmd === 'nutmeg') { this.open(arg.trim() || 'today'); return true; }
      if (cmd === 'wishlist') { this.open('wish'); return true; }
      if (cmd === 'gift' || cmd === 'present') { this.giftCommand(arg); return true; }
      if (cmd === 'jar') { this.toast(`🫙 The star jar holds ${M.jar} ✦`); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    // shards past the wallet's cap go into the star jar instead of vanishing
    const sh = game.shards;
    if (sh?.add) {
      const add = sh.add.bind(sh);
      sh.add = (n, why, ...r) => {
        try { const room = SHARD_CAP - (sh.d?.n ?? 0); if (n > 0 && n > room) { const over = Math.round(n - Math.max(0, room)); M.jar += over; if (over > 0 && !this.jarToast) { this.jarToast = true; this.toast(`🫙 Your wallet is full! Extra shards go in the star jar (${M.jar}).`); } } } catch (e) { console.warn(e); }
        return add(n, why, ...r);
      };
    }
    // tapping the stall or Nutmeg opens the market
    document.addEventListener('pointerdown', (e) => {
      if (e.target !== game.canvas || !this.here || game.scene !== 'game' || game.battle?.B || game.home?.placing || game.home?.visiting || game.isles?.at) return;
      const p = game.renderer.project(STALL.x, STALL.y, 0.08);
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < Math.max(44, p.s * 0.09)) { this.open(); e.stopImmediatePropagation(); e.preventDefault(); }
    }, { capture: true });
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn('market draw', e); } };
  }
  toast(t, icon = '🐿️') { this.g.ui.toast(t, { icon }); }
  /** Where Nutmeg stands to run the stall (just behind the counter). */
  stallSpot() { return { x: STALL.x - 0.03, y: STALL.y - 0.04 }; }
  /** Nutmeg arrives and the stall pops up (or she packs it away and it folds up). */
  setHere(on) {
    const g = this.g; on = !!on; if (this.here === on) return;
    this.here = on;
    g.particles.burst(on ? 'confetti' : 'sparkle', STALL.x, STALL.y, 0.12, on ? 18 : 10, { color: on ? '#ff8fa8' : '#fff1dc' });
    g.audio.sfx(on ? 'pop' : 'poof');
    if (on) { this.toast('🏪 Nutmeg has set up her stall! Her pick of the day is 20% off while she\'s here.'); this.M.visits = (this.M.visits || 0) + 1; }
    else if (this.modal) this.render();
    g.save.markDirty?.();
  }

  // ================================================================= the stall in the hollow
  buildStall() {
    const g = new THREE.Group();
    const wood = '#c98f6a', dark = '#8a5f4e';
    g.add(at(MK(new THREE.BoxGeometry(1.5, 0.6, 0.6), wood, 0.03), 0, 0.3, 0.1));                    // counter
    g.add(at(MK(new THREE.BoxGeometry(1.6, 0.06, 0.7), '#fff1dc', 0.015), 0, 0.62, 0.1));
    for (const x of [-0.72, 0.72]) g.add(at(MK(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), dark, 0.015), x, 0.85, -0.15));
    // striped awning
    for (let i = 0; i < 8; i++) { const s = at(MK(new THREE.BoxGeometry(0.2, 0.05, 0.9), i % 2 ? '#fff1dc' : '#ff8fa8', 0.01), -0.7 + i * 0.2, 1.72, 0.05); s.rotation.x = -0.32; g.add(s); }
    for (let i = 0; i < 8; i++) g.add(at(MK(new THREE.ConeGeometry(0.1, 0.14, 3), i % 2 ? '#fff1dc' : '#ff8fa8', 0.006), -0.7 + i * 0.2, 1.5, 0.48)).children.at(-1).rotation.x = Math.PI;
    // wares on the counter
    const wares = [['#ffe39b', 'sphere'], ['#9fe3c8', 'box'], ['#c9b0f0', 'cone'], ['#ffb3c7', 'sphere'], ['#a9c8ff', 'box']];
    wares.forEach(([col, k], i) => { const geo = k === 'sphere' ? new THREE.SphereGeometry(0.09, 10, 8) : k === 'box' ? new THREE.BoxGeometry(0.15, 0.15, 0.15) : new THREE.ConeGeometry(0.09, 0.2, 8); g.add(at(MK(geo, col, 0.008, { emissive: col, emissiveIntensity: 0.15 }), -0.55 + i * 0.27, 0.74, 0.22)); });
    // crates and a sign
    g.add(at(MK(new THREE.BoxGeometry(0.35, 0.3, 0.35), dark, 0.015), 0.95, 0.15, 0.25));
    g.add(at(MK(new THREE.BoxGeometry(0.3, 0.25, 0.3), wood, 0.015), -0.95, 0.12, 0.3));
    const sign = at(MK(new THREE.BoxGeometry(0.9, 0.28, 0.04), '#fff6ea', 0.012), 0, 1.98, 0.25); sign.rotation.x = -0.1; g.add(sign);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 80; const x = sc.getContext('2d');
    x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#7a3f62'; x.font = '700 40px Fredoka, Nunito, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✦ Market ✦', 128, 42);
    const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace;
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.26), new THREE.MeshBasicMaterial({ map: tex })), 0, 1.98, 0.275)).children.at(-1).rotation.x = -0.1;
    // Nutmeg behind the counter
    const { g: nut, u } = buildVisitor(NUTMEG); nut.position.set(0, 0.15, -0.35); nut.scale.setScalar(0.85); g.add(nut);
    // fluffy tail
    const tail = at(MK(new THREE.SphereGeometry(0.3, 10, 8), '#d9a07a', 0.02), 0, 0.9, -0.8); tail.scale.set(0.8, 1.5, 0.8); nut.add(tail);
    this.nut = { g: nut, u, tail };
    g.position.set(STALL.x * W, 0, STALL.y * W); g.rotation.y = Math.atan2(-STALL.x, -STALL.y) * 0.6 + 0.5; g.scale.setScalar(0.85);
    this.g.renderer.scene.add(g); this.stall = g;
  }

  // ================================================================= shard drops from Gloomlings
  /** Shards hop out where something poofed, then zip to your wallet. n = how many shards' worth. */
  drop(x, y, z, n, opts = {}) {
    const g = this.g; n = Math.max(0, Math.round(n)); if (!n) return;
    // split into a few pieces: big ones are worth more, rare coloured ones are worth extra
    const pieces = [];
    let left = n;
    while (left > 0 && pieces.length < 8) {
      const size = left >= 10 ? 'big' : left >= 3 && chance(0.5) ? 'mid' : 'small';
      const v = { big: 5, mid: 3, small: 1 }[size];
      pieces.push({ size, v: Math.min(v, left) }); left -= v;
    }
    if (left > 0) pieces[pieces.length - 1].v += left;
    if (opts.rare !== false && chance(opts.boss ? 0.6 : 0.06)) pieces.push({ size: 'rare', v: chance(0.25) ? 10 : 5, col: pick(['#ffb3c7', '#9fe3c8', '#a9c8ff', '#c9b0f0']), rainbow: chance(0.25) });
    for (const p of pieces) {
      const a = rand(TAU), sp = rand(0.15, 0.35);
      this.drops.push({ ...p, x, y, z: Math.max(0.03, z), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, vz: rand(0.5, 0.8), t: 0, state: 'hop', delay: rand(0.5, 0.9) });
    }
    if (this.drops.length > 60) this.drops.splice(0, this.drops.length - 60);
  }
  updateDrops(dt) {
    const g = this.g;
    const pill = g.shards?.pill?.getBoundingClientRect?.();
    for (const d of this.drops) {
      d.t += dt;
      if (d.state === 'hop') {
        d.vz -= dt * 2.4; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
        if (d.z < 0.01) { d.z = 0.01; d.vz = Math.abs(d.vz) * 0.45; d.vx *= 0.6; d.vy *= 0.6; }
        if (d.t > d.delay) { const p = g.renderer.project(d.x, d.y, d.z); d.state = 'fly'; d.sx = p.x; d.sy = p.y; d.k = 0; }
      } else if (d.state === 'fly') {
        // magnetise to the wallet
        const tx = pill ? pill.left + pill.width / 2 : innerWidth - 80, ty = pill ? pill.top + pill.height / 2 : 30;
        d.k = Math.min(1, d.k + dt * 1.8);
        const e = d.k * d.k;
        d.cx = d.sx + (tx - d.sx) * e; d.cy = d.sy + (ty - d.sy) * e - Math.sin(d.k * Math.PI) * 60;
        if (d.k >= 1) {
          d.state = 'done';
          const sh = g.shards; if (sh) { const fly = sh.fly; sh.fly = () => {}; try { sh.add(d.v, 'battle'); } finally { sh.fly = fly; } }
          g.audio.sfx('note', { note: 79 + Math.min(d.v, 7), vol: 0.05, dur: 0.4 });
          if (d.size === 'rare') g.audio.sfx('sparkle');
        }
      }
    }
    this.drops = this.drops.filter((d) => d.state !== 'done');
  }
  drawDrops(ctx) {
    const R = this.g.renderer;
    for (const d of this.drops) {
      let x, y, s;
      if (d.state === 'hop') { const p = R.project(d.x, d.y, d.z); x = p.x; y = p.y; s = Math.max(5, p.s * 0.012); }
      else { x = d.cx; y = d.cy; s = 7 * (1 - d.k * 0.4); }
      const size = { small: 1, mid: 1.35, big: 1.8, rare: 1.6 }[d.size] * s;
      const col = d.rainbow ? `hsl(${(this.t * 300 + d.v * 40) % 360},90%,75%)` : d.col || '#ffe39b';
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.t * 3);
      ctx.shadowColor = col; ctx.shadowBlur = size * 1.6;
      ctx.fillStyle = col; ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // ================================================================= portal things (used by battle.js)
  theme() { return THEME[this.M.theme] || THEME.starry; }
  familyOpen(id) {
    const f = FAMILIES[id]; if (FREE_FAMILIES.includes(id) || this.M.lures.includes(id) || !f) return true;
    // a whole tribe opens up once you've met one of them through the portal (no lure needed)
    if (f.tribe) { const seen = this.g.save.data.battle?.seen || {}; return f.ids.some((x) => seen[x]); }
    return false;
  }
  lockedFamilies() { return Object.entries(FAMILIES).filter(([id]) => !this.familyOpen(id)).map(([, f]) => f); }
  /** Chips in the portal setup: which star boosts to take along this time. */
  boostPicker() {
    const M = this.M, have = STAR_BOOSTS.filter((b) => M.boosts[b.id] > 0);
    if (!have.length) return null;
    const wrap = el('div', { class: 'pm-col' });
    const draw = () => wrap.replaceChildren(el('h4', {}, 'Take star boosts along'), el('div', { class: 'bt-chips' }, ...have.map((b) => { const on = M.carry.includes(b.id);
      return el('button', { class: 'pm-chip' + (on ? ' on' : ''), 'aria-pressed': String(on), title: b.lore, onclick: () => { M.carry = on ? M.carry.filter((x) => x !== b.id) : [...M.carry, b.id]; this.g.save.markDirty?.(); draw(); } }, `${b.icon} ${b.name} × ${M.boosts[b.id]}`); })),
      el('small', { class: 'pm-hint' }, 'Chosen boosts are used up when the portal opens.'));
    draw(); return wrap;
  }
  useBoosts(B) {
    const g = this.g, M = this.M, used = [];
    for (const id of M.carry) {
      if (!(M.boosts[id] > 0)) continue;
      M.boosts[id]--; used.push(STAR_BOOSTS.find((b) => b.id === id));
      if (id === 'snack') B.meter = Math.min(100, B.meter + 33);
      if (id === 'bubble') for (const w of B.ws.values()) w.shield = 8;
      if (id === 'jam') B.glowT = 8;
      if (id === 'bell') B.bell = 1;
    }
    M.carry = M.carry.filter((id) => M.boosts[id] > 0);
    if (used.length) { this.toast(`Star boosts: ${used.map((b) => b.icon + ' ' + b.name).join(', ')}`, '✨'); g.save.markDirty?.(); }
  }

  // ================================================================= the catalogue
  /** Every buyable thing as one list: {key, kind, tab, name, icon, rarity, price, lore, have, buy}. */
  catalogue() {
    const g = this.g, M = this.M, mg = g.magic, out = [];
    const add = (o) => out.push(o);
    // spells
    if (mg) for (const s of SPELLS) {
      if (s.unlock.by !== 'shards' || mg.unlocked(s.id)) continue;
      const r = s.school === 'star' ? (s.cost > 14 ? 'legendary' : 'shiny') : s.cost > 14 ? 'shiny' : s.cost > 8 ? 'sweet' : 'common';
      add({ key: 'spell:' + s.id, kind: 'spell', tab: 'magic', name: s.name, icon: SCHOOLS[s.school].icon, rarity: r, price: s.unlock.price, lore: s.lore, what: `A ${SCHOOLS[s.school].name} spell page for the spellbook.`, have: () => mg.unlocked(s.id), buy: () => mg.buySpell(s.id) });
    }
    // magical objects
    if (mg) for (const o of OBJECTS) {
      add({ key: 'obj:' + o.id, kind: 'object', sub: o.kind, tab: 'magic', name: o.name, icon: o.icon, rarity: o.rarity, price: o.price, lore: o.lore, what: `${o.kind[0].toUpperCase() + o.kind.slice(1)}${o.slot ? ' (wear it: ' + o.slot + ' slot)' : ''}. ${bonusText(o)}`, consumable: o.consumable, have: () => o.consumable ? false : mg.owned(o.id), count: () => mg.M.objects[o.id] || 0, buy: () => mg.buyObject(o.id), gift: !o.consumable || true, obj: o });
    }
    // cosmetics (accessories, colours, hollow styles)
    for (const [k, c] of Object.entries(COSMETICS)) {
      const price = c.kind === 'arena' ? 60 : c.kind === 'accessory' ? 25 : 18;
      add({ key: 'cos:' + k, kind: 'cosmetic', tab: 'wardrobe', name: c.name, icon: c.icon, rarity: c.kind === 'arena' ? 'shiny' : 'sweet', price, lore: c.kind === 'arena' ? 'A whole new look for the hollow.' : `A ${c.kind} for the Style panel.`, what: c.kind === 'arena' ? 'Unlocks a hollow style in 🎨 Style.' : 'Unlocks it in 🎨 Style.', have: () => (g.save.data.unlocks || []).includes(k), buy: () => this.pay(price) && ((g.save.data.unlocks ||= []).push(k), true) });
    }
    // portal themes, lures, star boosts
    for (const t of PORTAL_THEMES) if (t.price) add({ key: 'theme:' + t.id, kind: 'theme', tab: 'portal', name: t.name, icon: t.icon, rarity: t.rarity, price: t.price, lore: t.lore, what: 'A new look for the star portal. Pick it in the portal setup.', have: () => M.themes.includes(t.id), buy: () => this.pay(t.price) && (M.themes.push(t.id), M.theme = t.id, true) });
    for (const l of LURES) { const f = FAMILIES[l.id]; add({ key: 'lure:' + l.id, kind: 'lure', tab: 'portal', name: `${f.name.replace(' ones', '')} lure`, icon: f.icon, rarity: l.rarity, price: l.price, lore: `A little bell that calls only the ${f.name.toLowerCase()} through the portal.`, what: `Lets you choose "${f.name}" in Portal Mode.`, have: () => M.lures.includes(l.id), buy: () => this.pay(l.price) && (M.lures.push(l.id), true) }); }
    for (const b of STAR_BOOSTS) add({ key: 'boost:' + b.id, kind: 'boost', tab: 'portal', name: b.name, icon: b.icon, rarity: b.rarity, price: b.price, lore: b.lore, what: 'A star boost. Take it along in the portal setup; used up when the fight starts.', consumable: true, have: () => false, count: () => M.boosts[b.id] || 0, buy: () => this.pay(b.price) && ((M.boosts[b.id] = (M.boosts[b.id] || 0) + 1), true) });
    // friends you can welcome
    const fr = g.friends;
    if (fr) for (const r of ROSTER) if (r.cost) add({ key: 'friend:' + r.id, kind: 'friend', tab: 'friends', name: r.name, icon: r.icon, rarity: r.kind === 'familiar' ? 'sweet' : r.cost >= 120 ? 'legendary' : r.cost >= 80 ? 'shiny' : 'sweet', price: r.cost, lore: r.title, what: r.kind === 'familiar' ? 'A little critter friend for the hollow.' : 'A new witch friend, with her own spawn screen.', have: () => fr.isUnlocked(r.id), buy: () => fr.buy(r.id) });
    // game table cloths
    for (const c of CLOTHS) add({ key: 'cloth:' + c.id, kind: 'cloth', tab: 'games', name: c.name, icon: c.icon, rarity: c.rarity, price: c.price, lore: c.lore, what: 'Covers the table in the 🎮 Games Shelf. Pick one in the market\'s Games tab.', have: () => M.cloths.includes(c.id), buy: () => this.pay(c.price) && (M.cloths.push(c.id), M.cloth = c.id, setCloth(c), true) });
    // home decor (some only Nutmeg sells)
    const H = g.home;
    if (H) for (const dd of DECOR) {
      if (dd.hobby || dd.visitor || (dd.hidden && !dd.market) || (dd.market && !this.here && !H.d.owned?.[dd.id]) || g.progress?.shows?.(dd) === false) continue;
      add({ key: 'decor:' + dd.id, kind: 'decor', tab: 'home', name: dd.name, icon: dd.icon, rarity: dd.rarity || (dd.cost >= 60 ? 'shiny' : dd.cost >= 25 ? 'sweet' : 'common'), price: dd.cost, lore: dd.desc, what: dd.where === 'in' ? 'Furniture for the cottage.' : dd.where === 'out' ? 'For the garden on the home island.' : 'For the cottage or the garden.', have: () => false, count: () => H.owned?.(dd.id)?.total || 0, buy: () => { if (!H.d.bridge) { this.toast('Build the bridge to the home island first 🌉'); return false; } return H.buy(dd.id); }, decor: true });
    }
    return out;
  }
  pay(n) { if (!this.g.shards?.spend(n)) { this.say('poor'); this.g.audio.sfx('error'); return false; } return true; }
  /** Today's stall: a few things from every corner, chosen fresh each morning, plus Nutmeg's pick at a discount. */
  today() {
    const all = this.catalogue().filter((o) => !o.have());
    const seed = day();
    const byTab = {};
    for (const o of all) (byTab[o.tab] ||= []).push(o);
    const out = [];
    for (const tab of ['magic', 'magic', 'wardrobe', 'portal', 'portal', 'home', 'games', 'friends']) {
      const L = (byTab[tab] || []).filter((o) => !out.includes(o)).sort((a, b) => hashStr(a.key + seed) - hashStr(b.key + seed));
      if (L[0]) out.push(L[0]);
    }
    const pickIdx = out.length ? hashStr('pick' + seed) % out.length : -1;
    return { list: out, pick: out[pickIdx] || null };
  }
  priceOf(o) { const T = this.todayCache; return this.here && T?.pick && T.pick.key === o.key ? Math.max(1, Math.round(o.price * 0.8)) : o.price; }

  // ================================================================= the market window
  signCard(menu) {
    const T = this.today();
    return el('div', { class: 'pm-card mk-sign' },
      el('span', { class: 'mk-nut', 'aria-hidden': 'true' }, '🐿️'),
      el('div', {}, el('b', {}, this.here ? 'Nutmeg\'s Star Market (here now!)' : 'Nutmeg\'s catalogue'),
        el('small', { class: 'pm-hint' }, this.here ? (T.pick ? `Her stall is up! Today's pick: ${T.pick.icon} ${T.pick.name} (20% off)` : 'Her stall is up in the hollow!') : 'Nutmeg is off travelling. Order by star-post any time; her pick of the day and rare stall finds come with her visits.')),
      el('button', { class: 'pill pill-mint pm-first', onclick: () => { menu.close(); this.open(); } }, this.here ? '🏪 Visit' : '📖 Browse'));
  }
  say(kind) { const t = pick(NUT_LINES[kind] || NUT_LINES.idle); if (this.bubble) { this.bubble.textContent = t; this.bubble.classList.remove('pop'); void this.bubble.offsetWidth; this.bubble.classList.add('pop'); } return t; }
  open(tab = 'today') {
    const g = this.g;
    if (g.battle?.B) { this.toast('Nutmeg waits until the portal is closed 🌀'); return; }
    this.tab = ['today', 'magic', 'wardrobe', 'portal', 'friends', 'games', 'home', 'wish', 'recent', 'things'].includes(tab) ? tab : 'today';
    this.detail = null;
    const body = el('div', { class: 'mk' });
    this.bubble = el('div', { class: 'mk-bubble' });
    this.body = body;
    this.modal = g.ui.modal(this.here ? 'Star Market' : 'Nutmeg\'s Catalogue', body, { icon: '🐿️', wide: true, onClose: () => { this.modal = null; } });
    this.say(this.here ? 'hello' : 'away'); this.render();
    g.audio.sfx('chime');
    this.nut.u.head && (this.nutWave = 1.5);
  }
  render() {
    if (!this.body?.isConnected) return;
    const g = this.g, M = this.M, n = g.shards?.n || 0;
    this.todayCache = this.today();
    const head = el('div', { class: 'mk-head' },
      el('span', { class: 'mk-nut big', 'aria-hidden': 'true' }, '🐿️'), this.bubble,
      el('div', { class: 'mk-bal' }, el('b', {}, `✦ ${n}`), M.jar ? el('small', { title: 'Shards past the wallet\'s cap wait here' }, `🫙 ${M.jar} in the jar`) : el('small', {}, 'earned by playing')));
    const tabs = [['today', '🧺 Today'], ['magic', '✨ Magic'], ['wardrobe', '🎀 Wardrobe'], ['portal', '🌀 Portal'], ['friends', '👭 Friends'], ['games', '🎲 Games'], ['home', '🏡 Home'], ['wish', `💖 Wishlist${M.wish.length ? ' ' + M.wish.length : ''}`], ['recent', '🆕 Recent'], ['things', '🎒 Your things']];
    const tabBar = el('div', { class: 'mk-tabs', role: 'tablist' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (this.tab === k ? ' on' : ''), role: 'tab', 'aria-selected': String(this.tab === k), onclick: () => { this.tab = k; this.detail = null; if (chance(0.4)) this.say('idle'); this.render(); } }, t)));
    let main;
    if (this.detail) main = this.detailView(this.detail);
    else if (this.tab === 'things') main = this.thingsView();
    else if (this.tab === 'recent') main = this.recentView();
    else {
      const all = this.catalogue();
      let list;
      if (this.tab === 'today') list = this.todayCache.list;
      else if (this.tab === 'wish') list = M.wish.map((k) => all.find((o) => o.key === k)).filter(Boolean);
      else list = all.filter((o) => o.tab === this.tab);
      // owned things sink to the bottom; cheaper first within a rarity
      list = [...list].sort((a, b) => (a.have() ? 1 : 0) - (b.have() ? 1 : 0) || RANK[a.rarity] - RANK[b.rarity] || a.price - b.price);
      const intro = { today: this.here ? 'Fresh this morning! A little of everything, and my pick of the day is 20% off.' : 'Today\'s catalogue page. My pick of the day is 20% off at the stall, next time I visit!', wish: M.wish.length ? 'Things you\'re saving up for. I\'ll let you know when you can afford one. No rush!' : 'Tap 🤍 on anything to put it on your wishlist.', magic: 'Spell pages, wands, hats, charms, familiars, tomes and potions.', wardrobe: 'Accessories, colours and whole new looks for the hollow.', portal: 'Portal looks, Gloomling lures and star boosts for fights.', friends: 'Friends who\'d love to move in. (They can also come for free when you reach their milestone.)', games: 'Table cloths for the Games Shelf.', home: 'Things for the cottage and garden, including a few only I sell.' }[this.tab];
      const extra = this.tab === 'games' ? this.clothPicker() : this.tab === 'portal' ? this.themePicker() : null;
      main = el('div', { class: 'pm-col' }, el('p', { class: 'pm-hint' }, intro), extra, list.length ? el('div', { class: 'mk-grid' }, ...list.map((o) => this.card(o))) : el('p', { class: 'pm-hint' }, this.tab === 'today' ? 'You\'ve bought everything I have! Come back tomorrow.' : 'Nothing here right now.'));
    }
    const sx = this.body.querySelector('.mk-tabs')?.scrollLeft || 0;
    this.body.replaceChildren(head, tabBar, main);
    tabBar.scrollLeft = sx;
    const on = tabBar.querySelector('.on');
    if (on && (on.offsetLeft < tabBar.scrollLeft || on.offsetLeft + on.offsetWidth > tabBar.scrollLeft + tabBar.clientWidth)) tabBar.scrollLeft = on.offsetLeft - 12;
  }
  rarityTag(r) { const R = RARITY[r] || RARITY.common; return el('span', { class: 'mk-rar', style: `--c:${R.col}` }, `${R.shape} ${R.name}`); }
  card(o) {
    const n = this.g.shards?.n || 0, price = this.priceOf(o), have = o.have(), wish = this.M.wish.includes(o.key);
    const isPick = this.here && this.todayCache?.pick?.key === o.key;
    return el('div', { class: `mk-card r-${o.rarity}` + (have ? ' owned' : ''), 'data-key': o.key },
      isPick ? el('span', { class: 'mk-pick' }, '🐿️ pick · 20% off') : null,
      el('button', { class: 'mk-open', 'aria-label': `${o.name}, ${o.rarity}, ${price} shards. Details`, onclick: () => { this.detail = o; this.render(); } },
        el('span', { class: 'mk-ico', 'aria-hidden': 'true' }, o.icon), el('b', {}, o.name), this.rarityTag(o.rarity)),
      el('div', { class: 'mk-row' },
        have ? el('span', { class: 'mk-own' }, '✓ yours') : el('button', { class: 'pm-chip ' + (n >= price ? 'mint' : 'dim'), 'aria-label': `Buy ${o.name} for ${price} shards`, onclick: () => this.confirmBuy(o) }, `${price} ✦`),
        o.count && o.count() ? el('small', { class: 'mk-own' }, `× ${o.count()}`) : null,
        have ? null : el('button', { class: 'mk-heart' + (wish ? ' on' : ''), 'aria-label': wish ? 'Remove from wishlist' : 'Add to wishlist', 'aria-pressed': String(wish), onclick: () => this.toggleWish(o) }, wish ? '💖' : '🤍')));
  }
  detailView(o) {
    const n = this.g.shards?.n || 0, price = this.priceOf(o), have = o.have(), R = RARITY[o.rarity];
    return el('div', { class: `mk-detail r-${o.rarity}` },
      el('button', { class: 'pm-chip', onclick: () => { this.detail = null; this.render(); } }, '← back'),
      el('div', { class: 'mk-preview', style: `--c:${R.col}` }, el('span', { class: 'mk-ico huge', 'aria-hidden': 'true' }, o.icon), el('span', { class: 'mk-shine', 'aria-hidden': 'true' })),
      el('h3', {}, o.name), this.rarityTag(o.rarity),
      el('p', { class: 'mk-lore' }, `“${o.lore}”`),
      el('p', { class: 'pm-hint' }, o.what || ''),
      o.count && o.count() ? el('p', { class: 'pm-hint' }, `You have ${o.count()}.`) : null,
      el('div', { class: 'pm-row' },
        have ? el('span', { class: 'mk-own' }, '✓ already yours') : el('button', { class: 'pill ' + (n >= price ? 'pill-mint' : 'pill-cream'), onclick: () => this.confirmBuy(o) }, `Buy · ${price} ✦`),
        have ? null : el('button', { class: 'pill pill-cream', onclick: () => this.toggleWish(o) }, this.M.wish.includes(o.key) ? '💖 on your wishlist' : '🤍 wishlist'),
        o.kind === 'object' && this.g.magic?.owned(o.obj.id) && !o.consumable ? el('button', { class: 'pill pill-peach', onclick: () => { this.giftPicker(o.obj); } }, '🎁 Give to a friend') : null));
  }
  toggleWish(o) {
    const W2 = this.M.wish, i = W2.indexOf(o.key);
    if (i >= 0) W2.splice(i, 1); else { W2.push(o.key); this.say('wish'); }
    this.g.audio.sfx('heart'); this.g.save.markDirty?.(); this.render();
  }
  async confirmBuy(o) {
    const g = this.g, price = this.priceOf(o), n = g.shards?.n || 0;
    if (o.have()) return;
    if (n < price) { this.say('poor'); g.audio.sfx('error'); g.ui.toast(`You need ${price - n} more ✦ for ${o.name}. It'll keep!`, { icon: '✦' }); return; }
    const ok = await g.ui.confirm(`Buy ${o.name}?`, `${o.icon} ${o.name} for ${price} ✦. You'll have ${n - price} ✦ left.`, [{ label: `Yes please · ${price} ✦`, value: true, cls: 'pill-mint' }, { label: 'Not yet', value: false }], o.icon);
    if (!ok) return;
    // the discount is a little refund after the normal price is paid by the item's own buy()
    const before = g.shards.n;
    let done = false;
    try { done = !!o.buy(); } catch (e) { console.warn('market buy', e); }
    if (!done) { this.render(); return; }
    const paid = before - g.shards.n;
    if (price < o.price && paid >= o.price) g.shards.d.n += o.price - price, g.shards.render?.(true);
    this.M.spent += price; this.M.bought[o.key] = (this.M.bought[o.key] || 0) + 1;
    this.M.recent = [{ key: o.key, name: o.name, icon: o.icon, rarity: o.rarity, t: Date.now() }, ...this.M.recent.filter((r) => r.key !== o.key)].slice(0, 12);
    this.M.wish = this.M.wish.filter((k) => k !== o.key || o.consumable);
    g.save.markDirty?.();
    this.say('buy');
    g.audio.sfx(RANK[o.rarity] >= 2 ? 'hatch' : 'play');
    this.stamp(o);
    // a friend notices
    const c = pick(g.world.characters.filter((x) => !x.anim.sleeping));
    if (c) g.after(1.2, () => { const l = lineFor(c, 'market_buy', { ...g.chat.env(c), noExtras: true, itemName: o.name.toLowerCase() }); if (l?.text) g.chat.say(c, l.text, l.emotion); });
    // the decor goes straight into placing mode: close the market so you can see where it goes
    if (o.decor) { this.modal?.close(); return; }
    setTimeout(() => this.render(), 650);
  }
  /** A happy stamp and a puff of confetti on the card you just bought. */
  stamp(o) {
    const card = this.body?.querySelector(`.mk-card[data-key="${CSS.escape(o.key)}"], .mk-detail`);
    const r = card?.getBoundingClientRect?.() || { left: innerWidth / 2 - 60, top: innerHeight / 2 - 60, width: 120, height: 120 };
    const s = el('div', { class: 'mk-stamp', 'aria-hidden': 'true' }, '✓ yours!');
    s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
    document.body.append(s);
    for (let i = 0; i < 16; i++) { const c = el('span', { class: 'mk-confetti', 'aria-hidden': 'true' }); c.style.left = s.style.left; c.style.top = s.style.top; c.style.setProperty('--dx', `${rand(-90, 90)}px`); c.style.setProperty('--dy', `${rand(-110, -20)}px`); c.style.background = pick(['#ffe39b', '#ffb3c7', '#9fe3c8', '#a9c8ff', '#c9b0f0']); document.body.append(c); setTimeout(() => c.remove(), 1000); }
    setTimeout(() => s.remove(), 1100);
    this.g.ui.announce?.(`${o.name} bought`);
  }
  recentView() {
    const R = this.M.recent;
    if (!R.length) return el('p', { class: 'pm-hint' }, 'Things you unlock here show up on this shelf.');
    return el('div', { class: 'mk-shelf' }, ...R.map((r) => el('div', { class: `mk-shelfitem r-${r.rarity}` }, el('span', { class: 'mk-ico' }, r.icon), el('small', {}, r.name))));
  }
  themePicker() {
    const M = this.M;
    return el('div', { class: 'pm-sec' }, el('h4', {}, 'Your portal look'), el('div', { class: 'pm-chips' }, ...PORTAL_THEMES.filter((t) => M.themes.includes(t.id)).map((t) => el('button', { class: 'pm-chip' + (M.theme === t.id ? ' on' : ''), onclick: () => { M.theme = t.id; this.g.save.markDirty?.(); this.render(); } }, `${t.icon} ${t.name}`))));
  }
  clothPicker() {
    const M = this.M;
    return el('div', { class: 'pm-sec' }, el('h4', {}, 'On the games table'), el('div', { class: 'pm-chips' },
      el('button', { class: 'pm-chip' + (!M.cloth ? ' on' : ''), onclick: () => { M.cloth = null; setCloth(null); this.g.save.markDirty?.(); this.render(); } }, '🪵 Plain table'),
      ...CLOTHS.filter((c) => M.cloths.includes(c.id)).map((c) => el('button', { class: 'pm-chip' + (M.cloth === c.id ? ' on' : ''), onclick: () => { M.cloth = c.id; setCloth(c); this.g.save.markDirty?.(); this.render(); } }, `${c.icon} ${c.name}`))));
  }

  // ================================================================= gifts
  thingsView() {
    const g = this.g, mg = g.magic, M = this.M;
    const objs = mg ? OBJECTS.filter((o) => (mg.M.objects[o.id] || 0) > 0) : [];
    const boosts = STAR_BOOSTS.filter((b) => M.boosts[b.id] > 0);
    const wearer = (o) => o.slot ? g.world.characters.find((c) => mg.md(c).equip[o.slot] === o.id) : null;
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, 'Give things to your friends. Everyone has favourites: a favourite kind of thing, and a favourite rarity.'),
      objs.length ? el('div', { class: 'mk-grid' }, ...objs.map((o) => { const w = wearer(o);
        return el('div', { class: `mk-card r-${o.rarity}` }, el('span', { class: 'mk-ico', 'aria-hidden': 'true' }, o.icon), el('b', {}, o.name), this.rarityTag(o.rarity),
          el('small', { class: 'pm-hint' }, o.consumable ? `× ${mg.M.objects[o.id]}` : w ? `${w.name} has it` : 'not given yet'),
          el('button', { class: 'pm-chip mint', onclick: () => this.giftPicker(o) }, o.consumable ? '🧪 share it' : '🎁 give')); })) : el('p', { class: 'pm-hint' }, 'Nothing magical yet: visit ✨ Magic.'),
      boosts.length ? el('div', { class: 'pm-sec' }, el('h4', {}, 'Star boosts for portal fights'), el('div', { class: 'pm-chips' }, ...boosts.map((b) => el('span', { class: 'pm-chip' }, `${b.icon} ${b.name} × ${M.boosts[b.id]}`)))) : null,
      el('p', { class: 'pm-hint' }, `You've given ${M.gifts} presents. Shards spent here: ${M.spent} ✦.`));
  }
  giftPicker(o) {
    const g = this.g, cs = g.world.characters.filter((c) => c.data.look);
    if (!cs.length) return;
    const m = g.ui.modal(`Give the ${o.name}`, el('div', { class: 'pm-chips' }, ...cs.map((c) => el('button', { class: 'pm-chip', onclick: () => { m.close(); this.gift(c, o); } }, `${c.name}${favOf(c).kind === o.kind ? ' 💗' : ''}`))), { icon: o.icon });
  }
  giftCommand(arg) {
    const g = this.g, mg = g.magic, a = String(arg || '').toLowerCase();
    const c = g.world.characters.find((x) => a.includes(x.name.toLowerCase())) || g.chat.target();
    const o = OBJECTS.filter((x) => (mg?.M.objects[x.id] || 0) > 0).find((x) => a.includes(x.name.toLowerCase()) || x.name.toLowerCase().split(' ').some((w) => w.length > 3 && a.includes(w)));
    if (!o) { this.open('things'); return; }
    if (c) this.gift(c, o);
  }
  gift(c, o) {
    const g = this.g, mg = g.magic; if (!mg || !c) return;
    const fav = favOf(c), love = fav.kind === o.kind || fav.rarity === o.rarity || (o.bonus?.aff && o.bonus.aff === fav.school);
    if (o.consumable) { mg.drink(o.id, c); }
    else if (o.slot) { const E = mg.md(c).equip; if (E[o.slot] !== o.id) mg.equip(c, o.id); }
    else { (c.data.treasures ||= []); if (!c.data.treasures.includes(o.id)) c.data.treasures.push(o.id); }
    this.M.gifts++;
    const l = lineFor(c, love ? 'market_gift_love' : 'market_gift_like', { ...g.chat.env(c), noExtras: true, itemName: o.name.toLowerCase() });
    g.after(0.8, () => { if (l?.text) g.chat.say(c, l.text, l.emotion || (love ? 'joy' : 'happy')); });
    if (love) { g.particles.burst('heart', c.x, c.y, c.headHeight, 10); c.cheer?.(); c.brain?.add?.('bond', 3); } else { g.particles.burst('sparkle', c.x, c.y, c.headHeight, 8, { color: o.col }); c.brain?.add?.('bond', 1); }
    remember(c, { what: 'gift:' + o.id, clause: `you gave me the ${o.name.toLowerCase()}${love ? ' and it was exactly my favourite kind of thing' : ''}`, kind: 'gift', valence: love ? 0.9 : 0.6 });
    g.save.markDirty?.();
    if (this.body?.isConnected) this.render();
  }

  // ================================================================= every frame
  update(dt) {
    const g = this.g; this.t += dt;
    this.updateDrops(dt);
    // Nutmeg potters about behind the counter
    if (this.nut) {
      const n = this.nut;
      n.g.rotation.y = Math.sin(this.t * 0.4) * 0.3;
      n.g.position.y = 0.15 + Math.abs(Math.sin(this.t * 2)) * 0.03;
      if (n.tail) n.tail.rotation.x = Math.sin(this.t * 2.6) * 0.2;
      if (n.u.head) n.u.head.rotation.z = Math.sin(this.t * 1.1) * 0.1;
      if (this.nutWave > 0) { this.nutWave -= dt; if (n.u.prop) n.u.prop.rotation.z = Math.sin(this.t * 14) * 0.6; } else if (n.u.prop) n.u.prop.rotation.z = 0;
      this.hereK += ((this.here ? 1 : 0) - this.hereK) * Math.min(1, dt * 4);
      const k = this.hereK, q = k - 1, back = 1 + 2.2 * q * q * q + 1.2 * q * q;   // a little overshoot as it pops up
      this.stall.scale.setScalar(0.85 * Math.max(0.001, back));
      this.stall.visible = g.scene === 'game' && k > 0.01;
    }
    // the star jar pours back into the wallet whenever there's room
    if ((this.jarT -= dt) <= 0) {
      this.jarT = 5;
      const sh = g.shards, M = this.M;
      if (sh && M.jar > 0) { const room = SHARD_CAP - sh.d.n; if (room > 0) { const k = Math.min(room, M.jar); M.jar -= k; sh.d.n += k; sh.render?.(true); g.save.markDirty?.(); if (M.jar === 0) this.jarToast = false; } }
    }
    // the Wishing Star: falling shards come a bit more often
    if (g.home?.d?.placed?.some?.((r) => r.id === 'wishstar') && g.shards && g.shards.fallT > 20) g.shards.fallT -= dt * 0.25;
    // wishlist: a gentle note when something you wished for is now affordable (once per item)
    if ((this.wishT = (this.wishT || 0) - dt) <= 0) {
      this.wishT = 20;
      const n = g.shards?.n || 0, told = (this.told ||= new Set());
      const all = this.M.wish.length ? this.catalogue() : [];
      for (const k of this.M.wish) { const o = all.find((x) => x.key === k); if (o && !o.have() && n >= o.price && !told.has(k)) { told.add(k); this.toast(`💖 You can afford ${o.icon} ${o.name} from your wishlist now`); break; } }
    }
  }
  draw(ctx) {
    this.drawDrops(ctx);
    // a little "shop" tag above the stall
    const g = this.g; if (!this.here || g.scene !== 'game' || g.battle?.B || g.home?.visiting || g.isles?.at || g.styleSys?.photo) return;
    const p = g.renderer.project(STALL.x, STALL.y, 0.16);
    if (p.behind) return;
    ctx.save(); ctx.font = `${Math.max(14, p.s * 0.035)}px system-ui`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.85 + Math.sin(this.t * 2) * 0.15; ctx.fillText('🛍️', p.x, p.y - 4 + Math.sin(this.t * 2) * 3); ctx.restore();
  }
}
