// Pocket Hollow — World phase W3: idle life. The hollow keeps living when you're just watching.
//  🧹 Chores they choose: tidy friends sweep and stack spawned things into a neat pile, messy friends leave
//     socks about, someone waters the garden plots without being asked (they grow faster).
//  ☕ Little routines, once a day each: morning stretches, an afternoon tea break, a story by the fire at night,
//     and a morning trip to the mailbox.
//  📮 Mailbox: friends write you letters (from real memories), notes to each other, and the travelling witch
//     sends postcards. Unread letters show on the 📮 button.
//  💭 Daydream bubbles: a little thought of something a friend wants. Spawn it and her wish comes true.
//  🍂 Collecting habits: each friend collects something (shiny things, pressed leaves, pebbles, feathers,
//     buttons, shells) into a scrapbook you can look at.
//  🧺 Group activities that start by themselves: picnics, a campfire with marshmallows, a conga line, and a
//     nap pile under the big tree when it rains.
import { TREE_SHADE } from './bigtree.js';
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline, nightness } from '../render.js';
import { walkRegion } from '../world.js';
import { lineFor } from '../dialogue.js';
import { remember, ensureMemory } from '../memory.js';
import { resolveItem, CATALOGUE } from '../catalogue.js';
import { rand, pick, chance, TAU, clamp, mulberry32, hashStr } from '../util.js';
import { todBucket } from '../living.js';

const dayKey = () => new Date().toISOString().slice(0, 10);
const COLLECT = {
  shiny: { icon: '✨', name: 'shiny things', finds: ['a bottle cap', 'a silver button', 'a marble', 'a bit of tinsel', 'a tiny key', 'a sequin', 'a glass bead', 'a bent spoon', 'a star sticker', 'a gold wrapper'] },
  leaves: { icon: '🍂', name: 'pressed leaves', finds: ['a red maple leaf', 'a heart-shaped leaf', 'a ginkgo fan', 'a crunchy oak leaf', 'a tiny clover', 'a silver birch leaf', 'a fern frond', 'a pressed daisy', 'a four-leaf clover', 'a purple petal'] },
  pebbles: { icon: '🪨', name: 'pebbles', finds: ['a smooth grey pebble', 'a pebble with a stripe', 'a heart pebble', 'a pebble that looks like a frog', 'a sparkly pebble', 'a flat skipping stone', 'a pink pebble', 'a pebble with a hole'] },
  feathers: { icon: '🪶', name: 'feathers', finds: ['a robin feather', 'a fluffy white feather', 'a blue jay feather', 'an owl feather', 'a tiny downy feather', 'a stripy feather', 'a golden feather'] },
  buttons: { icon: '🔘', name: 'buttons', finds: ['a wooden button', 'a heart button', 'a button with four holes', 'a tiny pearl button', 'a flower button', 'a giant coat button', 'a star button'] },
  shells: { icon: '🐚', name: 'snail shells & seashells', finds: ['an empty snail shell', 'a spiral shell', 'a pink seashell', 'a tiny clam shell', 'a shell that sounds like the sea'] },
};
const DREAMS = ['apple', 'cupcake', 'teddy bear', 'balloon', 'kite', 'star', 'flower', 'cookie', 'book', 'ball', 'umbrella', 'crown', 'teapot', 'rubber duck', 'mushroom', 'strawberry', 'pillow', 'drum', 'lantern', 'cake'];
const POSTCARD_PLACES = ['the Sugar Peaks', 'Lantern Bay', 'the Whispering Dunes', 'Teapot Hill', 'the Moss Caves', 'Snowberry Village', 'the Floating Market', 'Glowworm Gorge', 'Puddle Town', 'the Sleepy Volcano (it was asleep)', 'Cinnamon Harbour', 'the Upside-Down Forest'];
const POSTCARD_LINES = ['The tea here is purple and tastes of plums.', 'I met a goat who could hum.', 'It rained jellybeans for an hour. I am sticky.', 'Everyone here wears two hats. I fit right in.', 'The stars look closer from here. I said hello for you.', 'I found a shell that whispers. It says hi.', 'The bridges here are made of rope and giggles.', 'I traded a song for a pie. Good trade.', 'The moss here is blue! I brought you a tiny bit (it fell out of the envelope, sorry).'];

export class IdleLife {
  constructor(game) {
    this.g = game; game.life = this;
    const d = game.save.data;
    d.life ||= {};
    const L = this.d = d.life;
    L.mail ||= []; L.routines ||= {}; L.collections ||= {}; L.stats ||= { sweeps: 0, socks: 0, waters: 0, teas: 0, stories: 0, picnics: 0, campfires: 0, congas: 0, naps: 0, dreams: 0, granted: 0 };
    L.lastLetter ||= ''; L.lastPostcard ||= 0;
    this.t = 0; this.choreT = rand(30, 50); this.groupT = rand(80, 140); this.dreamT = rand(40, 70); this.collectT = rand(60, 100); this.checkT = 3;
    this.dreams = new Map(); this.group = null;
    // 📮 HUD button with an unread badge
    this.mailBtn = el('button', { class: 'icon-btn hud-mail', 'aria-label': 'Mailbox', onclick: () => this.openMail() }, '📮', this.badge = el('span', { class: 'mail-badge hidden' }, '0'));
    game.hud?.append(this.mailBtn);
    this.syncBadge();
    const prevSpawned = game.onSpawned;
    game.onSpawned = (items, spec) => { prevSpawned?.(items, spec); try { this.checkDream(items); } catch (e) { console.warn('dream', e); } };
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'mail' || cmd === 'mailbox' || cmd === 'letters') { this.openMail(); return true; }
      if (cmd === 'collections' || cmd === 'scrapbook') { this.openCollections(); return true; }
      if (cmd === 'picnic' || cmd === 'campfire' || cmd === 'conga' || cmd === 'napile' || cmd === 'nappile') { this.startGroup(cmd === 'nappile' ? 'napile' : cmd, true); return true; }
      if (cmd === 'tea' || cmd === 'teatime') { this.routine('tea', true); return true; }
      if (cmd === 'story' && !arg) { this.routine('story', true); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn(e); } };
    // the travelling witch sends a postcard a little while after visiting
    const st = game.depth?.startTraveller?.bind(game.depth);
    if (st) game.depth.startTraveller = (...a) => { const r = st(...a); game.after(90, () => this.postcard()); return r; };
  }

  free() { const g = this.g; return g.world.characters.filter((c) => !c.anim.sleeping && !c.using && !c.action && !c.busyWith && !g.hobbies?.busy?.has(c) && !g.home?.sitters?.has(c) && !g.magic?.casting?.has(c.id) && !g.games?.busy?.() && !g.isles?.sliding?.has(c) && g.isles?.fishing?.c !== c && !this.inGroup(c)); }
  inGroup(c) { return !!this.group?.who?.includes(c); }
  say(c, pool, extra = {}) { const g = this.g; if (!c || c.anim.sleeping || g.speech.sayingFor(c)) return; try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) g.chat.say(c, l.text, l.emotion); } catch (e) { console.warn('life line', e); } }
  traits(c) { return c.data.traits || {}; }
  placed(ids) { return (this.g.home?.decorMeshes || []).filter((m) => ids.includes(m.rec.id) && this.reach(m.rec.x, m.rec.y)); }
  reach(x, y) { const r = walkRegion(x, y); return r === 'main' || r === 'home' || !!this.g.isles?.isWalkable?.(r); }
  stayFor(c, x, y, ms = 3 * 60 * 1000) { const r = walkRegion(x, y); if (r === 'home') c.stayHomeUntil = Math.max(c.stayHomeUntil || 0, Date.now() + ms); else if (r !== 'main' && this.g.isles?.isWalkable?.(r)) c.isleStay = { id: r, until: Date.now() + ms }; }
  /** Walk somewhere, then call fn (gives up quietly after a while). */
  walkThen(c, x, y, fn, speed = 0.22, giveUp = 30) {
    const g = this.g; this.stayFor(c, x, y); c.brain?.set?.('idle', giveUp + 10); c.moveTo(x, y, speed);
    const t0 = this.t;
    const tick = () => { if (!g.world.characters.includes(c) || c.anim.sleeping) return; if (c.arrived(0.05) || this.t - t0 > giveUp) { try { fn(); } catch (e) { console.warn('life', e); } return; } g.after(0.5, tick); };
    g.after(0.5, tick);
  }

  // ---------- chores ----------
  chore() {
    const g = this.g, free = this.free(); if (!free.length) return;
    const tidy = free.filter((c) => (this.traits(c).messiness || 0) < -0.1), messy = free.filter((c) => (this.traits(c).messiness || 0) > 0.1);
    const plots = this.placed(['plot']).filter((m) => (g.home?.stage(m.rec) ?? 3) < 3);
    const loose = (g.items?.live() || []).filter((it) => !it.treasured && !it.held && !it.carriedBy && !it.wornBy && walkRegion(it.x, it.y) === 'main' && Math.hypot(it.x - PILE.x, it.y - PILE.y) > 0.12);
    const r = Math.random();
    if (plots.length && r < 0.35) return this.water(pick(free), pick(plots));
    if (tidy.length && loose.length >= 3 && r < 0.7) return this.tidyUp(pick(tidy), loose);
    if (tidy.length && r < 0.8) return this.sweep(pick(tidy));
    if (messy.length) return this.sock(pick(messy));
  }
  water(c, m) {
    const g = this.g;
    this.walkThen(c, m.rec.x, m.rec.y + 0.06, () => {
      c.lookAt(m.rec.x, m.rec.y, 4);
      for (let i = 0; i < 12; i++) g.after(i * 0.15, () => g.particles.spawn('sparkle', m.rec.x + rand(-0.03, 0.03), m.rec.y + rand(-0.02, 0.02), 0.12, { vz: -0.3, vx: 0, vy: 0, life: 0.5, size: 0.02, color: '#b8e0f0' }));
      if (m.rec.plant) m.rec.plant.t0 -= 90 * 1000;          // a good watering helps it along
      this.d.stats.waters++;
      this.say(c, 'chore_water');
      remember(c, { what: 'watered the garden', clause: 'i watered the garden without anybody asking', kind: 'activity', valence: 0.5, activity: 'gardening' });
      g.hobbies?.addXp?.(c, 'garden', 1);
      g.home?.updatePlot?.(m);
    });
  }
  sweep(c) {
    const g = this.g, a = rand(TAU), r = rand(0.1, 0.5), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8;
    this.walkThen(c, x, y, () => {
      this.say(c, 'chore_sweep');
      for (let i = 0; i < 8; i++) g.after(i * 0.4, () => { c.moveTo(c.x + rand(-0.05, 0.05), c.y + rand(-0.03, 0.03), 0.1); g.particles.burst('dust', c.x, c.y, 0.01, 3, { speed: 0.12, lift: 0.1, life: 0.5 }); g.audio.sfx('step', { pitch: 1.6, vol: 0.2 }); });
      this.d.stats.sweeps++;
      remember(c, { what: 'swept', clause: 'i swept the moss nice and tidy', kind: 'activity', valence: 0.4, activity: 'tidying' });
    });
  }
  tidyUp(c, loose) {
    const g = this.g, list = loose.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 3);
    this.say(c, 'chore_tidy');
    let i = 0;
    const next = () => {
      const it = list[i++]; if (!it || it.dead || !g.world.characters.includes(c)) { this.d.stats.sweeps++; return; }
      this.walkThen(c, it.x, it.y, () => {
        if (it.dead || it.held) return next();
        it.carry?.(c, 25);
        this.walkThen(c, PILE.x + rand(-0.03, 0.03), PILE.y + rand(-0.02, 0.02), () => { it.carriedBy = null; it.x = PILE.x + rand(-0.04, 0.04); it.y = PILE.y + rand(-0.03, 0.03); it.z = 0.12; it.vx = it.vy = 0; next(); }, 0.3, 25);
      }, 0.3, 25);
    };
    next();
    remember(c, { what: 'tidied', clause: 'i tidied everything into a neat pile', kind: 'activity', valence: 0.5, activity: 'tidying' });
  }
  sock(c) {
    const g = this.g;
    if ((g.items?.live() || []).filter((i) => /sock/.test(i.name)).length >= 3) return;
    resolveItem(pick(['sock', 'stripy sock', 'odd sock'])).then((r) => { if (r?.status !== 'ok' || !g.world.characters.includes(c)) return; g.items.spawn(r.spec, 1, { x: c.x + rand(-0.04, 0.04), y: c.y + 0.02 }); this.say(c, 'chore_sock'); this.d.stats.socks++; }).catch(() => {});
  }

  // ---------- routines ----------
  routineDue(kind) { const k = dayKey(); return this.d.routines[kind] !== k; }
  routine(kind, asked = false) {
    const g = this.g, free = this.free();
    if (!free.length) return false;
    if (!asked && !this.routineDue(kind)) return false;
    this.d.routines[kind] = dayKey();
    if (kind === 'stretch') {
      const who = free.slice(0, 4); who.forEach((c, i) => { c.brain?.set?.('idle', 8); g.after(i * 0.3, () => { this.say(c, 'routine_stretch'); for (let k = 0; k < 3; k++) g.after(k * 1.1, () => { c.jump?.(0.3); c.armTarget = 1; }); g.after(3.6, () => { c.armTarget = 0; }); }); });
      return true;
    }
    if (kind === 'tea') {
      const table = this.placed(['table', 'picnic'])[0], spot = table ? { x: table.rec.x, y: table.rec.y } : { x: 0, y: 0.15 };
      const who = free.slice(0, 4); this.d.stats.teas++;
      this.group = { kind: 'tea', who, t: 0, dur: 30, spot };
      who.forEach((c, i) => { const a = (i / who.length) * TAU; this.walkThen(c, spot.x + Math.cos(a) * 0.09, spot.y + Math.sin(a) * 0.06, () => { c.lookAt(spot.x, spot.y, 20); c.ground = 0; if (i === 0) this.say(c, 'routine_tea'); }); });
      return true;
    }
    if (kind === 'story') {
      const fire = this.placed(['fireplace', 'campfire'])[0], spot = fire ? { x: fire.rec.x, y: fire.rec.y + 0.1 } : { x: 0, y: 0.05 };
      const who = free.slice(0, 4); if (!who.length) return false;
      this.d.stats.stories++;
      const teller = who.find((c) => (this.traits(c).boldness || 0) > 0) || who[0];
      this.group = { kind: 'story', who, t: 0, dur: 32, spot, teller, lines: this.storyLines() };
      who.forEach((c, i) => { const a = Math.PI * (0.15 + 0.7 * (i / Math.max(1, who.length - 1))); this.walkThen(c, spot.x + Math.cos(a) * 0.12, spot.y + Math.sin(a) * 0.07, () => { c.lookAt(spot.x, spot.y, 30); }); });
      g.after(5, () => this.say(teller, 'routine_story_start'));
      return true;
    }
    if (kind === 'mail') {
      const box = this.placed(['mailbox'])[0], c = pick(free);
      const go = () => { const n = this.deliver(); if (n) this.say(c, 'mail_check', { itemName: n > 1 ? `${n} letters` : 'a letter' }); };
      if (box) this.walkThen(c, box.rec.x, box.rec.y + 0.05, go); else go();
      return true;
    }
    return false;
  }
  storyLines() {
    const rng = mulberry32(hashStr(dayKey()));
    const who = pick(['a little mushroom', 'a lost star', 'a shy teapot', 'a frog with big dreams', 'a cloud who wanted to be a sheep', 'a witch who forgot her hat', 'a moth who loved a lamp'], rng);
    const where = pick(['at the bottom of the pond', 'on top of the tallest tower', 'in a cozy hollow', 'inside a snow globe', 'on the cloud island'], rng);
    const want = pick(['to see the sea', 'to make a friend', 'to taste a rainbow', 'to learn to whistle', 'to find the end of the moon'], rng);
    const help = pick(['a sleepy owl', 'a kind snail', 'a very small dragon', 'the wind', 'a talking teacup'], rng);
    return [`once upon a time, there was ${who} who lived ${where}.`, `more than anything, they wanted ${want}.`, `so one night they set off, all alone… or so they thought.`, `along the way they met ${help}, who said "i'll come too."`, `it was a long way, and they got a little lost, and a little scared.`, `but they held on to each other, and they kept going.`, `and in the end, they found what they were looking for…`, `…and it was each other. the end.`];
  }

  // ---------- mail ----------
  letterFrom(c) {
    const g = this.g, m = ensureMemory(c.data), ev = [...m.events].filter((e) => e.clause && e.valence > 0.2).slice(-12);
    const you = g.save.data.player?.name || 'friend';
    const mem = pick(ev)?.clause;
    const rng = mulberry32(hashStr(c.data.id + dayKey()));
    const open = pick([`dear ${you},`, `hi ${you}!`, `${you}!!`, `to my favourite ${you},`, `dearest ${you},`], rng);
    const mid = mem ? pick([`do you remember? ${mem}. i keep thinking about it.`, `today ${mem}. i wanted you to know.`, `i was thinking about how ${mem}. it made me smile.`], rng) : pick(['i don\'t have any news. i just wanted to write to you.', 'the moss is soft today. i hope your day is soft too.', 'i saw a cloud shaped like you. well, like a rabbit. but i thought of you.', 'i found a pebble that looks like a heart. i\'m keeping it for you.', 'the fireflies were extra bright last night. i counted eleven.', 'i practised my best wave today. it\'s for when you come back.', 'i tried to write a poem but it was mostly about snacks.', 'everyone was a bit sleepy today. it was nice.', 'i learned a new word today. it\'s "snug". i like it a lot.', 'i saved you the best spot on the moss.'], rng);
    const close = pick(['love,', 'your friend,', 'with a hug,', 'from', 'see you soon,', 'xx'], rng);
    return { kind: 'letter', from: c.name, to: 'you', text: `${open}\n${mid}\n${pick(['thank you for looking after us.', 'please come back soon.', 'i made you a drawing but it got rained on.', 'the others say hi.', 'p.s. i\'m not hungry. a snack would be nice though.'], rng)}\n${close} ${c.name}`, day: dayKey(), read: false };
  }
  deliver() {
    const g = this.g, today = dayKey(); let n = 0;
    if (this.d.lastLetter !== today && g.world.characters.length) {
      this.d.lastLetter = today;
      for (const c of g.world.characters) if (chance(c === g.world.characters[0] ? 1 : 0.5)) { this.d.mail.push(this.letterFrom(c)); n++; }
      if (g.world.characters.length > 1 && chance(0.6)) {
        const [a, b] = [...g.world.characters].sort(() => Math.random() - 0.5);
        this.d.mail.push({ kind: 'note', from: a.name, to: b.name, text: pick([`${b.name}, you can borrow my good blanket any time.`, `${b.name}! meet me by the pond after lunch? bring crumbs for the frogs.`, `dear ${b.name}, sorry i ate the last biscuit. i'll bake you ten.`, `${b.name}, you were really brave today. that's all.`, `to ${b.name}: you're my favourite person to nap next to.`]), day: today, read: false });
        n++;
      }
    }
    if (n) { this.trim(); this.syncBadge(); g.audio.sfx('chime', { pitch: 1.2 }); g.ui.toast(`📮 ${n} new letter${n > 1 ? 's' : ''} in the mailbox`, { icon: '💌' }); }
    return n;
  }
  postcard(force = false) {
    const g = this.g; if (!force && Date.now() - this.d.lastPostcard < 6 * 3600 * 1000) return;
    this.d.lastPostcard = Date.now();
    const place = pick(POSTCARD_PLACES);
    this.d.mail.push({ kind: 'postcard', from: 'the travelling witch', to: 'you', text: `Greetings from ${place}!\n${pick(POSTCARD_LINES)} ${pick(POSTCARD_LINES)}\nGive the little ones a pat from me.\n— the travelling witch 🧳`, place, day: dayKey(), read: false });
    this.trim(); this.syncBadge();
    g.ui.toast(`📮 A postcard from ${place}!`, { icon: '🖼️' });
  }
  trim() { if (this.d.mail.length > 80) this.d.mail.splice(0, this.d.mail.length - 80); }
  syncBadge() { const n = this.d.mail.filter((m) => !m.read).length; this.badge.textContent = n > 9 ? '9+' : String(n); this.badge.classList.toggle('hidden', !n); }
  openMail() {
    const g = this.g; g.pocketMenu?.close?.();
    const list = [...this.d.mail].reverse();
    const body = el('div', { class: 'mail-list' }, ...(list.length ? list.map((m) => el('div', { class: 'mail-card ' + m.kind + (m.read ? '' : ' unread') },
      el('div', { class: 'mail-head' }, el('b', {}, m.kind === 'postcard' ? `🖼️ Postcard · ${m.place}` : m.kind === 'note' ? `📝 ${m.from} → ${m.to}` : `💌 From ${m.from}`), el('small', {}, m.day)),
      el('p', {}, m.text))) : [el('p', { class: 'pm-hint' }, 'No letters yet. Friends check the mailbox in the mornings.')]));
    g.ui.modal('Mailbox', body, { wide: true, icon: '📮' });
    let warm = 0; for (const m of this.d.mail) if (!m.read) { m.read = true; warm++; }
    if (warm) for (const c of g.world.characters) { try { c.brain.s.mood = Math.min(100, (c.brain.s.mood || 50) + 2); } catch { /* */ } }
    this.syncBadge();
  }

  // ---------- daydreams ----------
  daydream() {
    const g = this.g, c = pick(this.free().filter((x) => !this.dreams.has(x))); if (!c) return;
    const name = pick(DREAMS), entry = CATALOGUE.find((e) => e.name === name) || CATALOGUE.find((e) => e.name.includes(name));
    const emoji = entry?.emoji || '💭';
    this.dreams.set(c, { name, emoji, t: 0, dur: 16 });
    this.d.stats.dreams++;
    c.setEmotion?.('thinking', 4);
  }
  checkDream(items) {
    const g = this.g;
    for (const [c, d] of [...this.dreams]) {
      if (!items.some((it) => it.name?.toLowerCase().includes(d.name))) continue;
      this.dreams.delete(c); this.d.stats.granted++;
      c.setEmotion?.('love', 3); c.jump?.(0.5);
      g.particles.burst('heart', c.x, c.y, c.headHeight + 0.05, 8, {});
      this.say(c, 'daydream_granted', { itemName: d.name });
      try { c.brain.s.bond = Math.min(100, (c.brain.s.bond || 0) + 2); c.brain.s.mood = Math.min(100, (c.brain.s.mood || 50) + 8); } catch { /* */ }
      g.shards?.add?.(2, 'wish', { x: c.x, y: c.y, z: c.headHeight });
      remember(c, { what: 'daydream:' + d.name, clause: `i was daydreaming about a ${d.name} and you made one appear`, kind: 'care', valence: 0.9 });
    }
  }

  // ---------- collecting ----------
  habit(c) {
    const col = (c.data.collect ||= {});
    if (!col.kind) {
      const t = this.traits(c), opts = ['shiny', 'leaves', 'pebbles', 'feathers', 'buttons', 'shells'];
      const rng = mulberry32(hashStr(c.data.id + 'collect'));
      col.kind = (t.boldness || 0) > 0.3 ? 'shiny' : (t.messiness || 0) < -0.3 ? 'leaves' : pick(opts, rng);
      col.items ||= [];
    }
    col.items ||= [];
    return col;
  }
  collect() {
    const g = this.g, c = pick(this.free()); if (!c) return;
    const col = this.habit(c), C = COLLECT[col.kind];
    let find = pick(C.finds);
    if (col.kind === 'shiny') { const shiny = (g.items?.live() || []).find((i) => i.spec?.tags?.shiny && !i.treasured && !col.items.includes(i.name)); if (shiny && chance(0.5)) find = `a ${shiny.name}`; }
    if (col.kind === 'leaves' && g.weather === 'leaves') find = pick(C.finds.slice(0, 6));
    if (col.items.includes(find) && chance(0.6)) return;
    const a = rand(TAU), r = rand(0.1, 0.6);
    this.walkThen(c, Math.cos(a) * r, Math.sin(a) * r * 0.8, () => {
      c.armTarget = 1; g.after(1, () => { c.armTarget = 0; });
      g.particles.burst('sparkle', c.x, c.y, 0.05, 6, { color: '#ffe39b' });
      if (!col.items.includes(find)) col.items.push(find); if (col.items.length > 40) col.items.shift();
      this.say(c, 'collect_find', { itemName: find.replace(/^an? /, '') });
      remember(c, { what: 'collect:' + find, clause: `i found ${find} for my ${C.name} collection`, kind: 'activity', valence: 0.6, activity: 'collecting' });
    });
  }
  openCollections() {
    const g = this.g; g.pocketMenu?.close?.();
    const body = el('div', { class: 'pm-col' }, ...g.world.characters.map((c) => { const col = this.habit(c), C = COLLECT[col.kind];
      return el('div', { class: 'scrap' }, el('b', {}, `${C.icon} ${c.name}'s ${C.name}`), col.items.length ? el('div', { class: 'scrap-items' }, ...col.items.map((x) => el('span', { class: 'scrap-item' }, x.replace(/^an? /, '')))) : el('p', { class: 'pm-hint' }, 'Nothing yet — she keeps an eye out while she wanders.')); }));
    g.ui.modal('Scrapbook', body, { wide: true, icon: '📒' });
  }

  // ---------- group activities ----------
  startGroup(kind, asked = false) {
    const g = this.g; if (this.group) { if (asked) g.ui.toast('They are already doing something together 💞', { icon: '🧺' }); return false; }
    const free = this.free(); const min = kind === 'conga' ? 3 : 2;
    if (free.length < Math.min(min, g.world.characters.length) || free.length < 1) { if (asked) g.ui.toast(free.length ? `That needs ${min} friends who aren't busy` : 'Everyone is busy right now', { icon: '🧺' }); return false; }
    const who = free.slice(0, 4);
    if (kind === 'picnic') {
      const spot = { x: rand(-0.3, 0.3), y: rand(-0.2, 0.25) };
      this.group = { kind, who, t: 0, dur: 40, spot }; this.d.stats.picnics++;
      this.prop = this.blanket(spot);
      for (const n of ['sandwich', 'teapot', 'strawberry']) resolveItem(n).then((r) => { if (r?.status === 'ok' && this.group?.kind === 'picnic') { const [it] = g.items.spawn(r.spec, 1, { x: spot.x + rand(-0.05, 0.05), y: spot.y + rand(-0.03, 0.03) }); (this.group.items ||= []).push(it); } }).catch(() => {});
      who.forEach((c, i) => { const a = (i / who.length) * TAU; this.walkThen(c, spot.x + Math.cos(a) * 0.1, spot.y + Math.sin(a) * 0.07, () => { c.lookAt(spot.x, spot.y, 30); if (i === 0) this.say(c, 'group_picnic'); }); });
    } else if (kind === 'campfire') {
      const fire = this.placed(['campfire'])[0], spot = fire ? { x: fire.rec.x, y: fire.rec.y } : { x: rand(-0.2, 0.2), y: rand(-0.1, 0.2) };
      this.group = { kind, who, t: 0, dur: 45, spot }; this.d.stats.campfires++;
      if (!fire) this.prop = this.fire(spot);
      who.forEach((c, i) => { const a = (i / who.length) * TAU; this.walkThen(c, spot.x + Math.cos(a) * 0.12, spot.y + Math.sin(a) * 0.08, () => { c.lookAt(spot.x, spot.y, 40); if (i === 0) this.say(c, 'group_campfire'); }); });
    } else if (kind === 'conga') {
      this.group = { kind, who, t: 0, dur: 24, spot: { x: 0, y: 0 } }; this.d.stats.congas++;
      this.say(who[0], 'group_conga');
      try { g.audio.sfx('giggle'); } catch { /* */ }
    } else if (kind === 'napile') {
      const spot = g.isles?.isWalkable?.('grove') && chance(0.4) ? { x: 2.32, y: -1.6 } : g.bigTree ? { ...TREE_SHADE } : { x: rand(-0.2, 0.2), y: rand(-0.35, -0.15) };
      this.group = { kind, who, t: 0, dur: 50, spot }; this.d.stats.naps++;
      who.forEach((c, i) => this.walkThen(c, spot.x + (i - 1.5) * 0.05, spot.y + (i % 2) * 0.04, () => { if (i === 0) this.say(c, 'group_napile'); g.after(2, () => { try { c.brain?.set?.('sleep', 50); } catch { /* */ } }); }, 0.16));
    }
    for (const c of who) remember(c, { what: 'group:' + kind, clause: { picnic: 'we all had a picnic together', campfire: 'we sat round a campfire and toasted marshmallows', conga: 'we did a conga line all round the hollow', napile: 'we had a nap pile while it rained' }[kind], kind: 'social', valence: 0.85, activity: kind });
    return true;
  }
  blanket(spot) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.9, 6), toon('#ffb3c7')); m.rotation.x = -Math.PI / 2; m.position.set(spot.x * W, 0.03, spot.y * W); const st = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 6), toon('#fff1dc')); st.rotation.x = -Math.PI / 2; st.position.set(spot.x * W, 0.035, spot.y * W); const g = new THREE.Group(); g.add(m, st); this.g.renderer.scene.add(g); return g; }
  fire(spot) {
    const g = new THREE.Group(); g.position.set(spot.x * W, 0, spot.y * W);
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), toon('#8a5f4e')); outline(l, 0.015); l.rotation.z = Math.PI / 2; l.rotation.y = k * 1.25; l.position.y = 0.08; g.add(l); }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0.9 })); flame.position.y = 0.38; g.add(flame); g.userData.flame = flame;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = 0.3; g.add(glow);
    this.g.renderer.scene.add(g); return g;
  }
  updateGroup(dt) {
    const G = this.group; if (!G) return;
    const g = this.g; G.t += dt;
    G.who = G.who.filter((c) => g.world.characters.includes(c));
    if (G.kind === 'conga') {
      const lead = G.who[0]; if (lead) { const a = G.t * 0.45, r = 0.42; lead.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.2); for (let i = 1; i < G.who.length; i++) { const f = G.who[i - 1], c = G.who[i]; const dx = c.x - f.x, dy = c.y - f.y, L = Math.hypot(dx, dy) || 1; if (L > 0.075) c.moveTo(f.x + (dx / L) * 0.07, f.y + (dy / L) * 0.07, 0.22); } }
      if (chance(dt * 1.5)) { const c = pick(G.who); if (c) { c.jump?.(0.28); g.particles.spawn('note', c.x, c.y, c.headHeight + 0.05, { vz: 0.15, vx: 0, vy: 0, life: 1, size: 0.035, color: pick(['#ffb3c7', '#ffe39b', '#9fe3c8']) }); } }
      if (G.t % 0.6 < dt) { try { g.audio.sfx('drum', { pitch: 1 + (Math.floor(G.t / 0.6) % 4 === 3 ? 0.3 : 0), vol: 0.3 }); } catch { /* */ } }
    }
    if (G.kind === 'campfire') {
      const fl = this.prop?.userData.flame; if (fl) { fl.scale.set(1 + Math.sin(G.t * 9) * 0.1, 1 + Math.sin(G.t * 13) * 0.15, 1); }
      if (chance(dt * 3)) g.particles.spawn('sparkle', G.spot.x + rand(-0.02, 0.02), G.spot.y, 0.06, { vz: 0.25, vx: rand(-0.02, 0.02), vy: 0, life: 1, size: 0.02, color: '#ffb36b' });
      if (G.t > 10 && !G.mallow) { G.mallow = true; const c = pick(G.who); if (c) this.say(c, 'group_marshmallow'); }
    }
    if (G.kind === 'tea' && chance(dt * 0.8)) { const c = pick(G.who); if (c && c.arrived(0.06)) g.particles.spawn('heart', c.x, c.y, c.headHeight + 0.02, { vz: 0.1, vx: 0, vy: 0, life: 1, size: 0.022, color: '#ffe39b' }); }
    if (G.kind === 'story' && G.t > 7) {
      const i = Math.floor((G.t - 7) / 3.1);
      if (i !== G.li && i < G.lines.length && G.teller && g.world.characters.includes(G.teller)) { G.li = i; g.speech.say(G.teller, G.lines[i], i === G.lines.length - 1 ? 'love' : 'content', { hold: 2.4 }); }
      if (i === G.lines.length && !G.end) { G.end = true; const c = G.who.find((x) => x !== G.teller); if (c) this.say(c, 'routine_story_end'); }
    }
    if (G.t >= G.dur) {
      if (this.prop) { g.renderer.scene.remove(this.prop); this.prop = null; }
      for (const it of G.items || []) if (!it.dead && chance(0.7)) it.remove();
      for (const c of G.who) { c.brain?.set?.('idle', 2); }
      this.group = null;
    }
  }

  // ---------- per frame ----------
  update(dt) {
    const g = this.g; if (g.scene !== 'game') return;
    this.t += dt;
    this.updateGroup(dt);
    for (const [c, d] of [...this.dreams]) { d.t += dt; if (d.t > d.dur || !g.world.characters.includes(c)) this.dreams.delete(c); }
    if ((this.checkT -= dt) <= 0) {
      this.checkT = 4;
      const tod = todBucket(g.dayT), night = nightness(g.dayT);
      try {
        if (tod === 'morning' && this.routineDue('stretch')) this.routine('stretch');
        else if (tod === 'morning' && this.routineDue('mail')) this.routine('mail');
        else if (g.dayT > 0.56 && g.dayT < 0.66 && this.routineDue('tea') && !this.group) this.routine('tea');
        else if (night > 0.6 && this.routineDue('story') && !this.group && g.world.characters.length > 1) this.routine('story');
      } catch (e) { console.warn('routine', e); }
    }
    if ((this.choreT -= dt) <= 0) { this.choreT = rand(40, 75) * (g.calm ? 1.3 : 1); try { this.chore(); } catch (e) { console.warn('chore', e); } }
    if ((this.dreamT -= dt) <= 0) { this.dreamT = rand(70, 130); try { this.daydream(); } catch (e) { console.warn('dream', e); } }
    if ((this.collectT -= dt) <= 0) { this.collectT = rand(90, 150); try { this.collect(); } catch (e) { console.warn('collect', e); } }
    if ((this.groupT -= dt) <= 0) {
      this.groupT = rand(150, 260) * (g.calm ? 1.4 : 1);
      if (!this.group && g.world.characters.length > 1) {
        const night = nightness(g.dayT), w = g.weather;
        try {
          if (w === 'rain' && chance(0.6)) this.startGroup('napile');
          else if (night > 0.6 && chance(0.6)) this.startGroup('campfire');
          else if (night < 0.3 && w === 'clear' && chance(0.5)) this.startGroup('picnic');
          else if (g.world.characters.length >= 3 && chance(0.4)) this.startGroup('conga');
        } catch (e) { console.warn('group', e); }
      }
    }
  }
  /** Daydream thought bubbles over heads. */
  draw(ctx) {
    const g = this.g;
    for (const [c, d] of this.dreams) {
      const k = Math.min(1, d.t / 0.8) * Math.min(1, (d.dur - d.t) / 0.8);
      const p = g.renderer.project(c.x, c.y, c.headHeight + 0.17 + Math.sin(d.t * 2) * 0.01);
      ctx.save(); ctx.globalAlpha = k * 0.95;
      ctx.fillStyle = 'rgba(255,246,234,0.95)'; ctx.strokeStyle = 'rgba(58,37,71,0.35)'; ctx.lineWidth = 2;
      for (const [dx, dy, r] of [[-12, 24, 4], [-6, 15, 6]]) { ctx.beginPath(); ctx.arc(p.x + dx, p.y + dy, r, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(p.x + 8, p.y - 6, 24, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.emoji, p.x + 8, p.y - 5);
      ctx.restore();
    }
  }
}
const PILE = { x: 0.52, y: 0.38 };
