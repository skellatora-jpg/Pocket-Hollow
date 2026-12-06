// Pocket Hollow — the Friend Roster.
// Not every witch is there from the start: each friend has her own little "arrival screen" with a
// turning 3D preview, a bit of lore and a way to unlock her — a milestone you reach just by playing,
// or star shards. Once unlocked she can be welcomed any time (she arrives in her own way).
// Friends who were already in an old save are unlocked automatically, so nothing is ever taken away.
import * as THREE from 'three';
import { el } from './ui.js';
import { CharacterModel, defaultLook, FRIEND_SPECIES, FAMILIAR_SPECIES } from './character-art.js';
import { rand, pick } from './util.js';

const chars = (g) => g.world?.characters || [];
/** How many friends can live in the hollow at once (witches + familiars). */
export const HOLLOW_MAX = 8;
const st = (g) => g.save.data.stats || {};

/** Every friend that can live in the hollow. `goal` is the free route, `cost` the shard route. */
export const ROSTER = [
  { id: 'witch', name: 'Little witch', icon: '🧙‍♀️', kind: 'witch', title: 'the first friend', free: true,
    lore: 'Hatched from the sleepy egg the night you found the hollow. Bent hat, star charm, very curious.',
    arrive: 'hatches from an egg', col: '#c9b0f0' },
  { id: 'hedgewitch', name: 'Hedge witch', icon: '🌿', kind: 'witch', title: 'keeper of small green things', cost: 40,
    lore: 'Smells of mint and rain. Talks to seedlings, knows every flower by its first name, and will braid one into your hair if you sit still.',
    arrive: 'drifts down on a dandelion seed', col: '#9fe3c8',
    goal: { text: 'Become proper friends with someone', need: 35, have: (g) => Math.max(0, ...chars(g).map((c) => c.brain?.s.bond || 0)) } },
  { id: 'alchemist', name: 'Little alchemist', icon: '⚗️', kind: 'witch', title: 'mixer of fizzy things', cost: 80,
    lore: 'Goggles on her head, soot on her nose, and a flask that is never quite the same colour twice. Everything is an experiment, especially breakfast.',
    arrive: 'pops out of a puff of coloured smoke', col: '#ffc3a0',
    goal: { text: 'Discover recipes with 🧪 Mix', need: 3, have: (g) => Object.keys(g.save.data.recipes || {}).length } },
  { id: 'starseer', name: 'Star seer', icon: '🌙', kind: 'witch', title: 'reader of the night sky', cost: 120,
    lore: 'Wears a cloak with the real night sewn inside it. Quiet, a little mysterious, secretly hopeless at waking up before noon.',
    arrive: 'rides down on a falling star', col: '#b8c4f0',
    goal: { text: 'Earn mastery stars from casting spells', need: 8, have: (g) => g.magic?.starsEarned?.() || 0 } },
  { id: 'wizard', name: 'Little wizard', icon: '🧙‍♂️', kind: 'witch', he: true, title: 'apprentice of the lantern light', cost: 100,
    lore: 'Round glasses, a scarf that is always a bit too long, and a satchel stuffed with spell notes he swears are in order. Very brave about Gloomlings, less brave about spiders.',
    arrive: 'steps out of a swirl of lantern light', col: '#8fb0e6',
    goal: { text: 'Shoo Gloomlings home in the 🌀 Portal', need: 25, have: (g) => g.save.data.battle?.poofs || 0 } },
  { id: 'puff', name: 'Puff', icon: '☁️', kind: 'familiar', title: 'a cloud you can hug', cost: 25,
    lore: 'Soft as a sigh, floats a little when happy.', arrive: 'floats in on the breeze', col: '#f6d6ff',
    goal: { text: 'Give your friends pats', need: 30, have: (g) => st(g).pets || 0 } },
  { id: 'bun', name: 'Bun', icon: '🐰', kind: 'familiar', title: 'a hoppy little bun', cost: 25,
    lore: 'Ears that do their own thing. Thinks every spawned thing is a present for her.', arrive: 'hops out of a bush', col: '#ffe0e8',
    goal: { text: 'Spawn things into the hollow', need: 25, have: (g) => st(g).itemsSpawned || 0 } },
  { id: 'mochi', name: 'Mochi', icon: '🍡', kind: 'familiar', title: 'round, sweet and wobbly', cost: 25,
    lore: 'Wobbles when it laughs, which is often.', arrive: 'rolls in from the meadow', col: '#ffc3a0',
    goal: { text: 'Chat with your friends', need: 60, have: (g) => st(g).messages || 0 } },
  { id: 'drop', name: 'Drop', icon: '💧', kind: 'familiar', title: 'a little raindrop sprite', cost: 25,
    lore: 'Loves puddles and drizzly afternoons.', arrive: 'falls in with a raindrop', col: '#b8e0f0',
    goal: { text: 'Visit the hollow on different days', need: 3, have: (g) => (st(g).daysPlayed || []).length } },
  { id: 'moth', name: 'Moth', icon: '🦋', kind: 'familiar', title: 'a fluffy lamp-lover', cost: 25,
    lore: 'Follows anything that glows. Very polite.', arrive: 'flutters toward the light', col: '#ffe39b',
    goal: { text: 'Cast spells', need: 15, have: (g) => g.save.data.magic?.casts || 0 } },
  { id: 'bear', name: 'Bear', icon: '🧸', kind: 'familiar', title: 'a pocket-sized bear', cost: 30,
    lore: 'Gives the best hugs in the hollow, and knows it.', arrive: 'tumbles out of a hollow log', col: '#e6c3a0',
    goal: { text: 'Win games on the Games Shelf', need: 5, have: (g) => g.save.data.games?.wins || 0 } },
];
export const ROSTER_BY = Object.fromEntries(ROSTER.map((r) => [r.id, r]));
const ALIASES = { hedge: 'hedgewitch', herbalist: 'hedgewitch', flower: 'hedgewitch', potion: 'alchemist', alchemy: 'alchemist', star: 'starseer', stars: 'starseer', moon: 'starseer', seer: 'starseer', wizard: 'wizard', boy: 'wizard', mage: 'wizard', lantern: 'wizard', glasses: 'wizard' };

export class Friends {
  constructor(game) {
    this.g = game; game.friends = this;
    const d = game.save.data;
    d.roster ||= { unlocked: { witch: true }, seen: {} };
    this.d = d.roster;
    this.d.away ||= [];   // friends sent home for a while: their whole self (name, memories, bonds) waits here
    // old saves: anyone already living here stays unlocked
    for (const c of chars(game)) this.d.unlocked[c.look?.species] = true;
    this.checkT = 4; this.sel = null; this.wrap = null; this.view = null;
    // gate /adopt behind the roster
    const orig = game.onAdopt?.bind(game);
    this.adoptRaw = orig;
    if (orig) game.onAdopt = (arg = '', opts = {}) => this.adopt(arg, opts);
    // a "Friends" command
    const cmd = game.onCommand;
    game.onCommand = (name, arg, ...rest) => {
      if (/^(friends|roster|invite)$/.test(name)) { this.open(arg ? this.resolve(arg) : null); return true; }
      return cmd ? cmd(name, arg, ...rest) : false;
    };
  }

  testMode() { return typeof window !== 'undefined' && window.__phE2E && !window.__phE2ERoster; }
  isUnlocked(id) { return id === 'witch' || !!this.d.unlocked[id] || this.testMode(); }
  here(id) { return chars(this.g).some((c) => c.look?.species === id); }
  progress(r) { if (!r.goal) return 1; try { return Math.min(1, (r.goal.have(this.g) || 0) / r.goal.need); } catch { return 0; } }

  resolve(arg) {
    const a = String(arg || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!a) return null;
    if (ROSTER_BY[a]) return a;
    if (ALIASES[a]) return ALIASES[a];
    if (/familiar|pet|critter/.test(a)) return 'familiar';
    return ROSTER.find((r) => r.name.toLowerCase().replace(/[^a-z]/g, '').includes(a))?.id || null;
  }

  /** /adopt goes through here: unlocked friends arrive, locked ones open their arrival screen. */
  adopt(arg, { force = false } = {}) {
    const g = this.g;
    let id = this.resolve(arg);
    if (force) { if (id && id !== 'familiar') this.d.unlocked[id] = true; return this.arrive(id === 'familiar' ? pick(FAMILIAR_SPECIES) : id || arg); }
    if (id === 'familiar') id = ROSTER.find((r) => r.kind === 'familiar' && this.isUnlocked(r.id) && !this.here(r.id))?.id || null;
    if (!id && !arg) id = ROSTER.find((r) => r.id !== 'witch' && this.isUnlocked(r.id) && !this.here(r.id))?.id || null;
    if (!id || !this.isUnlocked(id)) {
      this.open(id || null);
      if (id) g.ui.toast(`${ROSTER_BY[id].name} hasn't found the hollow yet ✨`, { icon: ROSTER_BY[id].icon });
      return;
    }
    return this.arrive(id);
  }

  /** The friend appears in her own way, then the normal welcome runs. */
  arrive(id) {
    const g = this.g, r = ROSTER_BY[id];
    if (chars(g).length >= HOLLOW_MAX) { g.ui.toast(`The hollow is cozy and full (${HOLLOW_MAX} friends) — send someone home for a while first 🌿`); return; }
    const back = this.awayOf(id);
    if (back) return this.welcomeBack(back);
    try {
      const p = g.particles, x = rand(-0.3, 0.3), y = rand(-0.2, 0.2);
      if (id === 'hedgewitch') for (let i = 0; i < 14; i++) p.spawn('sparkle', x + rand(-0.3, 0.3), y + rand(-0.2, 0.2), rand(0.8, 1.4), { vz: -0.25, vx: rand(-0.05, 0.05), vy: 0, life: 2.4, size: 0.03, color: pick(['#fff1dc', '#d7f0a8']) });
      else if (id === 'alchemist') p.burst('dust', x, y, 0.2, 14, { color: pick(['#c9b0f0', '#9fe3c8', '#ffb3c7']), speed: 0.4 });
      else if (id === 'wizard') for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.after(i * 0.03, () => p.spawn('sparkle', x + Math.cos(a) * 0.12, y + Math.sin(a) * 0.08, 0.05 + i * 0.012, { vz: 0.35, life: 1.4, size: 0.03, color: pick(['#ffe39b', '#8fb0e6', '#fff1dc']) })); }
      else if (id === 'starseer') for (let i = 0; i < 10; i++) g.after(i * 0.05, () => p.spawn('star', x - 0.6 + i * 0.06, y - 0.3 + i * 0.03, 1.6 - i * 0.15, { vz: -0.5, vx: 0.2, vy: 0, life: 1.2, size: 0.05, color: '#ffe39b' }));
    } catch { /* effects are optional */ }
    if (r) g.ui.toast(`${r.icon} ${r.name} ${r.arrive}…`, { icon: '✨', ms: 2200 });
    return this.adoptRaw?.(r ? id : 'familiar');
  }

  /** A friend who was sent home earlier (keeps her name, memories and bonds). */
  awayOf(id) { return (this.d.away || []).find((d) => d.look?.species === id) || null; }

  /** Is she free to say goodbye right now? (not mid-fishing, mid-game, mid-spell…) */
  canLeave(c) {
    const g = this.g;
    if (!c || !chars(g).includes(c)) return false;
    return !(c.busyWith || c.using || c.action || g.isles?.fishing?.c === c || g.games?.busy?.(c) || g.magic?.casting?.has?.(c.id) || g.home?.sitters?.has?.(c) || g.isles?.sliding?.has?.(c)
      || (g.social?.convo && [g.social.convo.a, g.social.convo.b].includes(c)) || (g.battle?.B && !g.battle.B.ended) || g.arena?.duel);
  }

  /** Send a friend home for a while: she waves, poofs, and waits in the roster with everything she remembers. */
  sendHome(c) {
    const g = this.g;
    if (!c || !chars(g).includes(c)) return false;
    if (chars(g).length <= 1) { g.ui.toast('Someone has to stay and look after the hollow 🌿'); return false; }
    if (!this.canLeave(c)) { g.ui.toast(`${c.name} is in the middle of something — try again in a moment 🌿`, { icon: '👋' }); return false; }
    if (this.leaving?.has(c)) return false;
    (this.leaving ||= new Set()).add(c);
    if (c.anim.sleeping) c.brain?.wake?.();
    c.busyWith = 'leave'; c.stop?.();
    try { g.speech?.say?.(c, pick(['bye for now! i\'ll come back soon.', 'see you later! keep my spot warm.', 'off home for a little rest. bye-bye!', 'i\'ll miss you! call me back any time.']), 'happy', { hold: 2 }); } catch { /* fine */ }
    c.cheer?.();
    if (this.wrap) this.close();
    g.after(1.6, () => {
      this.leaving.delete(c);
      if (!chars(g).includes(c)) return;
      try { g.particles.burst('sparkle', c.x, c.y, 0.2, 18, { color: ROSTER_BY[c.look?.species]?.col || '#ffe39b' }); } catch { /* optional */ }
      g.audio?.sfx?.('pop');
      c.busyWith = null; c.isleStay = null;
      const data = c.data; delete data.pos;
      this.d.away = (this.d.away || []).filter((d) => d.id !== data.id); this.d.away.push(data);
      g.world.removeCharacter(c.id);
      if (g.focusId === c.id) g.focusId = chars(g)[0]?.id ?? null;
      g.ui.toast(`👋 ${c.name} went home for a while. Welcome them back any time in 👭 Friends.`, { icon: '🏡', ms: 3600 });
      g.save.write?.(true);
      if (g.pocketMenu?.open === 'friends') g.pocketMenu.render();
    });
    return true;
  }

  /** She comes back exactly as she was. */
  welcomeBack(data) {
    const g = this.g;
    this.d.away = (this.d.away || []).filter((d) => d !== data);
    data.pos = { x: rand(-0.35, 0.35), y: rand(-0.25, 0.25) };
    const c = g.world.addCharacter(data);
    try { g.particles.burst('sparkle', c.x, c.y, 0.2, 18, { color: ROSTER_BY[data.look?.species]?.col || '#ffe39b' }); } catch { /* optional */ }
    g.audio?.sfx?.('hatch'); c.jump?.(0.6); c.setEmotion?.('happy', 2);
    g.ui.toast(`✨ ${c.name} came back home to the hollow!`, { icon: '🏡' });
    g.after(1, () => { try { g.chat?.say?.(c, pick(['i\'m back! did you miss me?', 'home again ♪', 'hello again! i remembered the way.', 'i brought back so many stories!']), 'happy'); } catch { /* fine */ } });
    g.save.write?.(true);
    return c;
  }

  unlock(id, why = '') {
    const g = this.g, r = ROSTER_BY[id];
    if (!r || this.d.unlocked[id]) return false;
    this.d.unlocked[id] = true;
    g.ui.toast(`${r.icon} ${r.name} can come to the hollow now! Open 👭 Friends to welcome ${r.he ? 'him' : 'her'}${why ? ' · ' + why : ''}`, { icon: '🌟', ms: 4200 });
    g.audio?.sfx?.('hatch');
    g.save.write?.(true);
    if (this.wrap) this.render();
    return true;
  }

  buy(id) {
    const g = this.g, r = ROSTER_BY[id];
    if (!r || this.isUnlocked(id) || !r.cost) return false;
    if (!g.shards?.spend(r.cost)) { g.ui.toast(`You need ${r.cost} ✦ — or reach the milestone for free`, { icon: '✦' }); return false; }
    return this.unlock(id, `${r.cost} ✦`);
  }

  update(dt) {
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 5;
    if (this.g.scene !== 'game') return;
    for (const c of chars(this.g)) if (c.look?.species && !this.d.unlocked[c.look.species]) this.d.unlocked[c.look.species] = true;   // anyone living here stays unlocked
    for (const r of ROSTER) if (r.goal && !this.d.unlocked[r.id] && this.progress(r) >= 1) { this.unlock(r.id, r.goal.text.toLowerCase() + ' ✓'); break; }
  }

  // ---------- the arrival screen ----------
  open(id = null) {
    const g = this.g;
    g.pocketMenu?.close?.();
    if (id === 'familiar') id = 'puff';
    this.sel = id && ROSTER_BY[id] ? id : this.sel || ROSTER.find((r) => r.id !== 'witch' && !this.here(r.id))?.id || 'hedgewitch';
    if (!this.wrap) {
      this.token = { close: () => this.close() };
      g.ui.modals.push(this.token);
      this.wrap = el('div', { class: 'fr-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Friends' });
      this.wrap.addEventListener('pointerdown', (e) => { if (e.target === this.wrap) this.close(); });
      this.onKey = (e) => { if (e.key === 'Escape') this.close(); };
      addEventListener('keydown', this.onKey);
      document.body.appendChild(this.wrap);
      g.audio?.sfx?.('page');
    }
    this.render();
  }

  close() {
    if (!this.wrap) return;
    this.stopView();
    this.wrap.remove(); this.wrap = null;
    removeEventListener('keydown', this.onKey);
    const i = this.g.ui.modals.indexOf(this.token); if (i >= 0) this.g.ui.modals.splice(i, 1);
  }

  render() {
    const g = this.g, r = ROSTER_BY[this.sel], n = g.shards?.n || 0;
    const card = (x) => {
      const un = this.isUnlocked(x.id), here = this.here(x.id);
      return el('button', { class: 'fr-card' + (x.id === this.sel ? ' on' : '') + (un ? '' : ' locked'), style: { '--fc': x.col }, 'aria-label': `${x.name}${un ? '' : ', locked'}${here ? ', living here' : ''}`, onclick: () => { this.sel = x.id; g.audio?.sfx?.('page'); this.render(); } },
        el('span', { class: 'fr-ico', 'aria-hidden': 'true' }, un ? x.icon : '❔'), el('b', {}, un ? x.name : '???'), el('small', {}, here ? '💗 here' : un ? 'can come' : x.kind === 'familiar' ? 'familiar' : 'witch'));
    };
    const un = this.isUnlocked(r.id), here = this.here(r.id), full = chars(g).length >= HOLLOW_MAX, away = this.awayOf(r.id);
    const p = this.progress(r);
    let action;
    const who = r.kind === 'familiar' ? r.name : r.he ? 'him' : 'her';
    if (here) action = el('div', { class: 'fr-here' }, el('p', { class: 'fr-note' }, r.he ? '💗 He lives in your hollow.' : '💗 She lives in your hollow.'),
      chars(g).length > 1 ? el('button', { class: 'pill pill-cream fr-home', onclick: () => { this.sendHome(chars(g).find((c) => c.look?.species === r.id)); } }, `👋 Send ${who} home for a while`) : null);
    else if (un) action = el('div', { class: 'fr-here' },
      away ? el('p', { class: 'fr-note' }, `🏡 ${away.name} is resting at home and will remember everything.`) : null,
      el('button', { class: 'pill pill-mint fr-go', disabled: full, onclick: () => { this.close(); this.arrive(r.id); } }, full ? `The hollow is full (${HOLLOW_MAX}) — send someone home first` : away ? `✨ Welcome ${away.name} back` : `✨ Welcome ${who}`));
    else action = el('div', { class: 'fr-unlock' },
      r.goal ? el('div', { class: 'fr-goal' }, el('span', {}, `🌱 Free: ${r.goal.text}`), el('div', { class: 'fr-bar', role: 'progressbar', 'aria-valuenow': Math.round(p * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('i', { style: { width: (p * 100).toFixed(0) + '%' } })), el('small', {}, `${Math.min(r.goal.need, Math.floor(p * r.goal.need))} / ${r.goal.need}`)) : null,
      r.cost ? el('button', { class: 'pill ' + (n >= r.cost ? 'pill-mint' : 'pill-cream') + ' fr-buy', onclick: () => this.buy(r.id) }, `…or invite now · ${r.cost} ✦ (you have ${n})`) : null);
    const stage = el('div', { class: 'fr-stage' + (un ? '' : ' locked') }, el('canvas', { class: 'fr-cv', width: 260, height: 300, 'aria-hidden': 'true' }), un ? null : el('span', { class: 'fr-q', 'aria-hidden': 'true' }, '?'));
    const book = el('div', { class: 'fr-book' },
      el('div', { class: 'fr-head' }, el('h2', {}, '👭 Friends of the hollow'), el('button', { class: 'pm-chip', 'aria-label': 'Close', onclick: () => this.close() }, '✕')),
      el('div', { class: 'fr-body' },
        el('div', { class: 'fr-list' }, ...ROSTER.filter((x) => x.id !== 'witch').map(card)),
        el('div', { class: 'fr-detail', style: { '--fc': r.col } }, stage,
          el('div', { class: 'fr-text' },
            el('h3', {}, un ? `${r.icon} ${r.name}` : `❔ ${r.kind === 'familiar' ? 'A little familiar' : 'A witch you have not met'}`),
            el('i', { class: 'fr-title' }, un ? r.title : r.kind === 'familiar' ? 'something small is curious about you' : 'someone is curious about your hollow'),
            el('p', {}, un ? r.lore : r.lore.split('.')[0] + '…'),
            el('p', { class: 'fr-arrive' }, `Arrives: ${r.arrive}`), action))));
    this.wrap.replaceChildren(book);
    this.startView(stage.querySelector('canvas'), r, un);
  }

  /** A small separate renderer that turns the friend on a mossy pedestal (silhouette while locked). */
  startView(cv, r, un) {
    this.stopView();
    try {
      const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      rd.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rd.setSize(260, 300, false); rd.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#fff1f0', '#6a4a8a', un ? 1.7 : 0.05));
      const dl = new THREE.DirectionalLight('#fff', un ? 1.5 : 0.05); dl.position.set(2, 5, 4); scene.add(dl);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.3, 28), new THREE.MeshToonMaterial({ color: un ? '#8fc9a4' : '#3b2a4f' })); ped.position.y = -0.15; scene.add(ped);
      const look = FRIEND_SPECIES.includes(r.id) || r.id === 'witch' ? defaultLook(r.id) : { species: r.id, color: r.col, eyeColor: '#2b1d33', skin: '#ffffff', voice: 1 };
      const m = new CharacterModel(look, scene);
      if (!un) m.root.traverse((o) => { if (o.material) { o.material = new THREE.MeshBasicMaterial({ color: '#2a1d3a' }); } });
      const cam = new THREE.PerspectiveCamera(30, 260 / 300, 0.1, 50);
      const human = FRIEND_SPECIES.includes(r.id) || r.id === 'witch';
      cam.position.set(0, human ? 1.6 : 1.0, human ? 6.2 : 4.2); cam.lookAt(0, human ? 1.05 : 0.45, 0);
      const c = { x: 0, y: 0, vx: 0, vy: 0, emotion: 'happy', action: null, lookAtPt: null, anim: { squash: 1, lean: 0, facing: 1, lookX: 0, lookY: 0, blink: 0, eyes: 'normal', mouth: 'smile', blush: 0.4, z: 0, walk: 0, walking: false, arm: 0, armWave: 0, sleeping: false, sitting: false, scale: 1 } };
      let last = performance.now(), t = 0;
      const tick = (now) => {
        if (!this.view) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        c.anim.blink = (t % 3.2) < 0.12 ? 1 : 0;
        c.anim.arm = un && (t % 6) < 1.2 ? 1 : 0;
        try { m.update(c, dt, cam); m.root.rotation.y = Math.sin(t * 0.6) * 0.7; rd.render(scene, cam); } catch (e) { console.warn('roster view', e); this.stopView(); return; }
        this.view.raf = requestAnimationFrame(tick);
      };
      this.view = { rd, raf: requestAnimationFrame(tick) };
    } catch (e) { console.warn('roster view', e); }
  }
  stopView() {
    if (!this.view) return;
    cancelAnimationFrame(this.view.raf);
    try { this.view.rd.dispose(); this.view.rd.forceContextLoss?.(); } catch { /* */ }
    this.view = null;
  }
}
