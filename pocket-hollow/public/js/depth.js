// Phase 13: depth.
//  - Relationships grow beyond friendship: friendly rivals (playful challenges, the odd squabble that
//    always ends in making up) and innocent crushes (blushing, shy compliments, little flower gifts).
//  - Rare events: a travelling witch who visits with stories and a gift, meteor showers at night,
//    and a mystery egg that hatches after a few real days.
//  - Calm mode refinements: no squabbles, fewer challenges, gentler events, slower walking.
import { Character, makeCharacterData, ARENA_LIMIT } from './world.js';
import { CharacterModel, EggModel, FRIEND_SPECIES, ACCESSORIES } from './character-art.js';
import { relation, friendLabel } from './social.js';
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { nightness } from './render.js';
import { el } from './ui.js';
import { rand, pick, chance, clamp, dist, weightedPick, TAU } from './util.js';

const MY_KINDS = new Set(['challenge', 'squabble', 'makeup', 'crush']);
const EGG_MS = 3 * 24 * 3600 * 1000;           // a mystery egg hatches after three real days
const MIN = 60 * 1000;

const TRAVELLER_NAMES = ['Odessa', 'Briar', 'Thistle', 'Rosamund', 'Saffi', 'Wynn', 'Calla', 'Ember', 'Linnet', 'Mira'];
const TRAV = {
  hello: ['hello, little hollow! may a tired traveller rest her boots?', 'oh, what a cozy place. i saw your fireflies from three hills away.', 'good day! i follow the wind, and today it blew me here.', 'hello hello! is this the famous moss? it is softer than they said.'],
  tale: [
    'once, i met a cloud who was afraid of heights. we walked together until it felt brave.',
    'far to the north there is a town where the lamps hum lullabies at night.',
    'i once traded a song for a pocketful of starlight. best trade i ever made.',
    'there is a lake that reflects tomorrow\'s sky. it was sunny. it usually is.',
    'a little fox taught me that every path is a good path if you take snacks.',
    'in the mountains, the snow tells stories if you are quiet enough to listen.',
    'i have a map with no roads on it. you draw them as you go.',
    'the oldest tree i ever met was the kindest. i think those things go together.',
    'i keep one pebble from every place i visit. my bag is very heavy and very happy.',
    'the desert at night is just a beach that forgot the sea. it still remembers the waves.',
    'once i got lost in a library for three days. i was not sad about it at all.',
    'somewhere there is a bridge made of rainbows. it is very slippery. bring good boots.',
  ],
  gift: ['i always bring a little something. this is for your collection.', 'here. it wanted to come with me, but i think it wants to stay with you.', 'a gift from the road, for being such kind hosts.'],
  egg: ['and this… i found it in a warm nest with no one home. i think it wants a family. will you keep it cozy?'],
  bye: ['thank you for the rest. the wind is calling again. goodbye, little hollow!', 'i will tell everyone about you. well, the nice ones. goodbye!', 'time to go. keep your lamps lit and your moss soft!', 'farewell, friends! maybe the wind will bring me back someday.'],
};
const GIFTS = ['crystal', 'music box', 'snow globe', 'lantern', 'compass', 'seashell', 'teapot', 'feather', 'star', 'map', 'kaleidoscope', 'acorn'];

export class Depth {
  constructor(game) {
    this.g = game; game.depth = this;
    const d = game.save.data;
    d.depth ||= { egg: null, last: { traveller: 0, meteor: 0, egg: 0 }, travellers: 0, meteors: 0, hatched: 0 };
    this.d = d.depth;
    this.evT = rand(40, 70); this.glanceT = 3; this.sulkT = 5;
    this.trav = null; this.meteor = null; this.eggModel = null; this.eggT = 0; this.eggWob = 0; this.eggVisitT = rand(30, 60);
    this.hookSocial();
    // tap the traveller (story) or the mystery egg (how long to go)
    document.addEventListener('pointerdown', (e) => { if (e.target !== game.canvas || game.scene !== 'game') return; if (this.onTap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
    // meteor streaks are drawn on the 2D overlay
    const prevDraw = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { prevDraw?.(ctx); try { this.drawMeteors(ctx); } catch (e) { console.warn(e); } };
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'friends') { game.pocketMenu?.show('book'); if (game.pocketMenu) { game.pocketMenu.bookTab = 'friends'; game.pocketMenu.render(); } return true; }
      if (cmd === 'event') { this.forceEvent(String(arg).trim().toLowerCase()); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
  }
  get calm() { return !!this.g.settings.calm; }

  // ================= relationships =================
  rel(a, b) { const r = relation(a, b); r.rival ??= 0; r.crush ??= 0; r.wins ??= 0; return r; }
  hookSocial() {
    const S = this.g.social; if (!S) return;
    const pickKind = S.pickKind.bind(S), talk = S.talk.bind(S), finish = S.finish.bind(S);
    S.pickKind = (a, b) => {
      try {
        const ra = this.rel(a, b), rb = this.rel(b, a), sa = a.brain.s, sb = b.brain.s;
        const play = (a.data.traits?.playfulness || 0) + (b.data.traits?.playfulness || 0);
        const opts = [['__base', 3.2]];
        if (ra.sulk || rb.sulk) opts.push(['makeup', 8]);
        if (ra.crush > 0 && sa.energy > 25) opts.push(['crush', 1.1 + ra.crush]);
        if (sa.energy > 40 && sb.energy > 40) opts.push(['challenge', (this.calm ? 0.15 : 0.45) + ra.rival * 1.6 + Math.max(0, play) * 0.3]);
        if (!this.calm && sa.mood > 30 && Date.now() - (ra.lastSquabble || 0) > 10 * MIN) opts.push(['squabble', 0.12 + ra.rival * 0.5 + (sa.mood < 50 ? 0.3 : 0)]);
        const k = weightedPick(opts, (o) => o[1])[0];
        if (k !== '__base') return k;
      } catch (e) { console.warn(e); }
      return pickKind(a, b);
    };
    S.talk = (C) => (MY_KINDS.has(C.kind) ? this.talk(C) : talk(C));
    S.finish = (C, gain) => { const r = finish(C, gain); try { this.maybeCrush(C.a, C.b); this.maybeCrush(C.b, C.a); } catch (e) { console.warn(e); } return r; };
  }
  say(c, pool, other, extra) { return this.g.social.say(c, pool, other, extra); }
  talk(C) {
    const { a, b, kind } = C, g = this.g, S = g.social;
    const beats = [0, 2.3, 4.6, 6.9];
    if (C.line >= beats.length || C.t < beats[C.line]) return;
    const n = C.line++;
    const ra = this.rel(a, b), rb = this.rel(b, a);
    switch (kind) {
      case 'challenge': {
        if (n === 0) { this.say(a, 'chat_challenge', b); a.setEmotion('playful', 2); }
        else if (n === 1) {
          this.say(b, 'chat_challenge_accept', a);
          g.after(1.0, () => { for (const c of [a, b]) { c.jump(rand(0.55, 0.8)); g.particles.burst('sparkle', c.x, c.y, 0.05, 6, { color: '#ffe39b' }); } g.audio.sfx('boing'); });
        } else if (n === 2) {
          const skill = (c, r) => rand(0, 1) + (c.data.traits?.boldness || 0) * 0.15 + (c.data.traits?.playfulness || 0) * 0.1 + r.wins * 0.02 + c.brain.s.energy / 400;
          const aw = skill(a, ra) >= skill(b, rb);
          C.winner = aw ? a : b; C.loser = aw ? b : a;
          const W = C.winner, L = C.loser;
          this.say(W, 'chat_win_gloat', L); W.cheer(); L.kick?.(0.85);
          this.rel(W, L).wins++;
        } else {
          this.say(C.loser, 'chat_lose_grace', C.winner);
          for (const r of [ra, rb]) r.rival = clamp(r.rival + 0.08 * (this.calm ? 0.5 : 1), 0, 1);
          remember(C.winner, { what: `beat ${C.loser.name} at jumping`, clause: `i beat ${C.loser.name} in a jumping contest`, kind: 'social', valence: 0.6, activity: 'a jumping contest' });
          remember(C.loser, { what: `${C.winner.name} won the jump`, clause: `${C.winner.name} beat me at jumping. next time`, kind: 'social', valence: 0.2, activity: 'a jumping contest' });
          this.announceRivals(a, b);
          S.finish(C, 0.05);
        }
        break;
      }
      case 'squabble':
        if (n === 0) { this.say(a, 'chat_squabble', b); a.setEmotion('grumpy', 2.5); }
        else if (n === 1) { this.say(b, 'chat_squabble_reply', a); b.setEmotion('grumpy', 2.5); }
        else {
          // a little huff: they turn away from each other for a bit
          for (const [x, y] of [[a, b], [b, a]]) { x.lookAt(x.x * 2 - y.x, x.y * 2 - y.y, 3); x.brain.add('mood', -3); }
          ra.sulk = rb.sulk = Date.now(); ra.lastSquabble = rb.lastSquabble = Date.now();
          for (const r of [ra, rb]) r.rival = clamp(r.rival + 0.06, 0, 1);
          remember(a, { what: `squabbled with ${b.name}`, clause: `${b.name} and i had a little squabble`, kind: 'social', valence: -0.2 });
          this.sulkT = rand(35, 70);
          S.finish(C, -0.02);
          C.line = 99;
        }
        break;
      case 'makeup':
        if (n === 0) { this.say(a, 'chat_makeup', b); g.chat.act(a, 'blush'); }
        else if (n === 1) { this.say(b, 'chat_makeup_reply', a); g.chat.act(b, 'hearts'); a.emote('♥', '#ffb3c7'); }
        else {
          delete ra.sulk; delete rb.sulk;
          for (const r of [ra, rb]) r.rival = clamp(r.rival - 0.04, 0, 1);
          for (const [x, y] of [[a, b], [b, a]]) remember(x, { what: `made up with ${y.name}`, clause: `${y.name} and i made up after a squabble`, kind: 'social', valence: 0.7 });
          g.ui.toast(`${a.name} & ${b.name} made up 🤝`, { icon: '💞' });
          S.finish(C, 0.09);
          C.line = 99;
        }
        break;
      case 'crush':
        if (n === 0) { this.say(a, 'chat_crush_compliment', b); g.chat.act(a, 'blush'); }
        else if (n === 1) { this.say(b, 'chat_crush_reply', a); if (rb.crush > 0) g.chat.act(b, 'blush'); else b.setEmotion('happy', 2); }
        else {
          if (chance(0.5)) g.items?.spawnByName?.(pick(['flower', 'tulip', 'daisy', 'rose', 'sunflower']), { x: clamp(b.x + 0.06, -0.8, 0.8), y: b.y + 0.03 });
          ra.crush = clamp(ra.crush + 0.1, 0, 1);
          remember(a, { what: `told ${b.name} something nice`, clause: `i told ${b.name} something nice and went all pink`, kind: 'social', valence: 0.7 });
          if (!rb.crush && rb.score > 0.5 && chance(0.3)) { rb.crush = 0.3; g.ui.toast(`${a.name} & ${b.name} are sweet on each other 💞`, { icon: '💗' }); g.save.data.flags.crushes = (g.save.data.flags.crushes || 0) + 1; }
          S.finish(C, 0.06);
          C.line = 99;
        }
        break;
    }
  }
  /** A gentle crush can bloom between good friends (never more than one at a time per friend). */
  maybeCrush(a, b) {
    const r = this.rel(a, b);
    if (r.crush || r.score < 0.45 || !chance(0.05)) return;
    const others = Object.values(a.data.friends || {}).some((x) => x.crush > 0);
    if (others) return;
    r.crush = 0.25;
    this.g.ui.toast(`${a.name} has a little crush on ${b.name} 💗`, { icon: '🌷' });
    remember(a, { what: `crush on ${b.name}`, clause: `my tummy goes fluttery around ${b.name}`, kind: 'social', valence: 0.6 });
    this.g.save.data.flags.crushes = (this.g.save.data.flags.crushes || 0) + 1;
  }
  announceRivals(a, b) {
    const r = this.rel(a, b);
    if (r.rival >= 0.45 && !r.rivalNoted) { r.rivalNoted = true; this.rel(b, a).rivalNoted = true; this.g.ui.toast(`${a.name} & ${b.name} are friendly rivals now ⚔️`, { icon: '🏅' }); this.g.save.data.flags.rivals = (this.g.save.data.flags.rivals || 0) + 1; }
  }
  relLabel(r) {
    const tags = [friendLabel(r.score)];
    if (r.rival >= 0.45) tags.push('friendly rivals ⚔️');
    if (r.crush > 0) tags.push('a little crush 💗');
    if (r.sulk) tags.push('in a small huff 😤');
    return tags.join(' · ');
  }
  /** The 💞 Friends page in the book. */
  friendsView() {
    const cs = this.g.world.characters;
    if (cs.length < 2) return el('p', { class: 'pm-hint' }, 'Friendships appear here once there are two friends in the hollow. Try 🪄 Do → adopt.');
    const rows = [];
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], ra = this.rel(a, b), rb = this.rel(b, a);
      const pct = Math.round(clamp((ra.score + rb.score) / 2, 0, 1) * 100);
      const lines = [];
      if (ra.crush > 0) lines.push(`${a.name} goes pink around ${b.name}`);
      if (rb.crush > 0) lines.push(`${b.name} goes pink around ${a.name}`);
      if (ra.wins || rb.wins) lines.push(`contests: ${a.name} ${ra.wins} · ${b.name} ${rb.wins}`);
      if (ra.games) lines.push(`${ra.games} games of tag`);
      rows.push(el('div', { class: 'pm-card fr-card' },
        el('b', {}, `${a.name} & ${b.name}`),
        el('div', { class: 'fr-bar', role: 'img', 'aria-label': `friendship ${pct}%` }, el('span', { style: { width: pct + '%' } })),
        el('small', {}, this.relLabel(ra.score >= rb.score ? ra : rb)),
        ...lines.map((t) => el('small', { class: 'fr-note' }, t))));
    }
    const d = this.d;
    return el('div', { class: 'pm-col' }, ...rows,
      el('p', { class: 'pm-hint' }, `Travellers met: ${d.travellers} · meteor showers: ${d.meteors} · eggs hatched: ${d.hatched}${d.egg ? ' · 🥚 an egg is keeping warm' : ''}`));
  }

  // ================= rare events =================
  forceEvent(kind) {
    const g = this.g;
    if (kind === 'traveller' || kind === 'visitor') return this.startTraveller({ egg: false });
    if (kind === 'meteor' || kind === 'meteors' || kind === 'stars') return this.startMeteors();
    if (kind === 'egg') return this.placeEgg();
    if (kind === 'hatch') { if (!this.d.egg) this.placeEgg(true); this.d.egg.t0 = Date.now() - EGG_MS; return; }
    g.ui.toast('Try /event traveller, /event meteor, /event egg or /event hatch', { icon: '✨' });
  }
  update(dt) {
    const g = this.g;
    if (g.scene !== 'game') return;
    const cs = g.world.characters;
    try { this.updateTraveller(dt); } catch (e) { console.warn('traveller', e); this.endTraveller(true); }
    try { this.updateMeteors(dt); } catch (e) { console.warn('meteor', e); this.meteor = null; }
    try { this.updateEgg(dt); } catch (e) { console.warn('egg', e); }
    // crushes: a shy glance now and then
    this.glanceT -= dt;
    if (this.glanceT <= 0) {
      this.glanceT = rand(4, 8);
      for (const a of cs) for (const b of cs) {
        if (a === b || a.anim.sleeping || g.social.convo?.a === a) continue;
        const r = a.data.friends?.[b.id];
        if (r?.crush > 0 && dist(a.x, a.y, b.x, b.y) < 0.45 && chance(0.35)) { a.lookAt(b.x, b.y, 2); if (chance(0.4)) a.emote('♥', '#ffb3c7'); }
      }
    }
    // sulking friends make up after a while
    this.sulkT -= dt;
    if (this.sulkT <= 0 && !g.social.convo) {
      this.sulkT = rand(8, 15);
      for (const a of cs) for (const b of cs) {
        if (a === b) continue; const r = a.data.friends?.[b.id];
        if (r?.sulk && Date.now() - r.sulk > 35000 && g.social.free(a) && g.social.free(b)) { g.social.start(a, b, 'makeup'); return; }
      }
    }
    // the rare-event dice, rolled about once a minute
    this.evT -= dt; if (this.evT > 0 || !cs.length) return;
    this.evT = rand(50, 80) * (this.calm ? 1.5 : 1);
    if (g.home?.visiting || this.trav || this.meteor) return;
    const now = Date.now(), L = this.d.last, night = nightness(g.dayT || 0);
    if (night > 0.6 && now - L.meteor > 20 * MIN && chance(0.3)) return this.startMeteors();
    if (now - L.traveller > (this.calm ? 40 : 25) * MIN && chance(0.22)) return this.startTraveller({});
    if (!this.d.egg && cs.length < 4 && now - L.egg > 2 * 24 * 60 * MIN && (g.save.data.stats.playMinutes || 30) >= 20 && chance(0.05)) this.placeEgg();
  }
  onTap(sx, sy) {
    const g = this.g, r = g.renderer;
    if (this.trav?.c) { const c = this.trav.c, p = r.project(c.x, c.y, c.headHeight * 0.6); if (Math.hypot(p.x - sx, p.y - sy) < 50) { this.travSay(pick(TRAV.tale), 'happy'); c.jump(0.3); return true; } }
    if (this.d.egg && this.eggModel) { const e = this.d.egg, p = r.project(e.x, e.y, 0.06); if (Math.hypot(p.x - sx, p.y - sy) < 46) { this.tapEgg(); return true; } }
    return false;
  }

  // ---------- the travelling witch ----------
  startTraveller({ egg }) {
    const g = this.g; if (this.trav) return;
    const species = pick(FRIEND_SPECIES);
    const data = makeCharacterData({ species, name: pick(TRAVELLER_NAMES) });
    Object.assign(data.look, { hat: pick(['#4f7c86', '#8a5f4e', '#3f3a6e', '#5fae90']), cloak: pick(['#e8946c', '#c9b0f0', '#9fe3c8', '#ffc3a0']), acc: pick(ACCESSORIES) });
    const a = rand(0.35, 0.65) * Math.PI, R = ARENA_LIMIT;
    data.pos = { x: Math.cos(a) * R * (Math.random() < 0.5 ? 1 : -1), y: Math.sin(a) * R };
    const c = new Character(data, g.world);
    c.model = new CharacterModel(data.look, g.renderer.world3d);
    c.speed = 0.18;
    this.trav = { c, t: 0, phase: 'arrive', talkT: 8, giftDone: false, egg: egg ?? (!this.d.egg && g.world.characters.length < 4 && chance(0.3)), stay: rand(70, 95) };
    c.moveTo(clamp(c.x * 0.35, -0.3, 0.3), clamp(c.y * 0.5, 0.05, 0.35), 0.18);
    c.alpha = 0; g.particles.burst('sparkle', c.x, c.y, 0.1, 16, { color: '#fff1dc' });
    g.audio.sfx('chime', { pitch: 0.8 });
    g.ui.toast(`A travelling witch, ${data.name}, is visiting the hollow! Tap her to hear a story`, { icon: '🧳', ms: 4200 });
    this.d.last.traveller = Date.now(); this.d.travellers++; g.save.markDirty?.();
    // friends notice
    let k = 0;
    for (const f of g.world.characters) {
      if (f.anim.sleeping) continue;
      const i = k++;
      g.after(1.2 + i * 1.4, () => { if (!this.trav) return; f.lookAt(c.x, c.y, 3); const l = lineFor(f, 'traveller_hello', g.chat.env(f)); if (l?.text) g.chat.say(f, l.text, l.emotion); });
      g.after(3 + i, () => { if (!this.trav || f.anim.sleeping) return; f.brain?.set('idle', 12); f.moveTo(clamp(c.x + rand(-0.15, 0.15), -0.75, 0.75), clamp(c.y + rand(0.06, 0.14), -0.7, 0.75), 0.24); });
      remember(f, { what: 'traveller:' + data.name, clause: `a travelling witch called ${data.name} visited and told us stories`, kind: 'social', valence: 0.7, activity: 'meeting a traveller' });
    }
  }
  travSay(text, emo = 'happy') { const c = this.trav?.c; if (!c) return; this.g.speech.say(c, text, emo, { hold: 3 }); this.g.chat.pushLog?.(c.name, text); c.setEmotion(emo, 2.5); }
  updateTraveller(dt) {
    const T = this.trav; if (!T) return;
    const g = this.g, c = T.c; T.t += dt;
    c.update(dt); c.model.update(c, dt, g.renderer.camera);
    const sc = T.phase === 'leave' && T.fade != null ? T.fade : Math.min(1, T.t * 1.5);
    c.model.root.scale.setScalar(Math.max(0.01, sc)); c.model.shadow.visible = sc > 0.3;
    if (T.phase === 'arrive' && (c.arrived?.(0.04) || T.t > 9)) { T.phase = 'stay'; c.stop(); this.travSay(pick(TRAV.hello)); }
    else if (T.phase === 'stay') {
      T.talkT -= dt;
      if (T.talkT <= 0) {
        T.talkT = rand(10, 15);
        const near = g.world.characters.filter((f) => !f.anim.sleeping);
        if (!T.giftDone && T.t > 22) { this.travGift(); }
        else if (chance(0.7)) { this.travSay(pick(TRAV.tale)); const f = pick(near); if (f) g.after(3.2, () => { f.lookAt(c.x, c.y, 2); f.emote(pick(['!', '♥', '✨']), '#ffe39b'); }); }
        else { c.moveTo(clamp(c.x + rand(-0.2, 0.2), -0.6, 0.6), clamp(c.y + rand(-0.12, 0.12), -0.4, 0.5), 0.15); }
      }
      if (T.t > T.stay) { T.phase = 'leave'; this.travSay(pick(TRAV.bye), 'happy'); const a = Math.atan2(c.y, c.x); T.out = { x: Math.cos(a) * 0.82, y: Math.sin(a) * 0.82 }; g.after(2.5, () => { if (this.trav === T) c.moveTo(T.out.x, T.out.y, 0.2); }); for (const f of g.world.characters) if (!f.anim.sleeping) g.after(rand(0.5, 2), () => f.emote('👋', '#fff1dc')); }
    } else if (T.phase === 'leave' && T.t > T.stay + 3 && (c.arrived?.(0.05) || T.t > T.stay + 14)) {
      T.fade = (T.fade ?? 1) - dt * 1.5;
      if (T.fade <= 0) this.endTraveller(false);
    }
  }
  travGift() {
    const g = this.g, T = this.trav, c = T.c; T.giftDone = true;
    if (T.egg && !this.d.egg) {
      this.travSay(TRAV.egg[0], 'love');
      g.after(2.5, () => this.placeEgg(false, { x: clamp(c.x + 0.1, -0.7, 0.7), y: clamp(c.y + 0.05, -0.6, 0.7) }));
    } else {
      this.travSay(pick(TRAV.gift), 'happy');
      g.after(2, () => { g.items?.spawnByName?.(pick(GIFTS), { x: clamp(c.x + 0.08, -0.75, 0.75), y: clamp(c.y + 0.05, -0.6, 0.75) }); g.shards?.add(5, 'traveller', { x: c.x, y: c.y, z: 0.1 }); });
    }
  }
  endTraveller() {
    const T = this.trav; if (!T) return; this.trav = null;
    try { T.c.model.dispose(this.g.renderer.world3d); } catch (e) { console.warn(e); }
    this.g.speech.bubbles = this.g.speech.bubbles.filter((b) => b.char !== T.c);
    this.g.particles.burst('sparkle', T.c.x, T.c.y, 0.15, 14, { color: '#fff1dc' });
  }

  // ---------- meteor shower ----------
  startMeteors() {
    const g = this.g; if (this.meteor) return;
    this.meteor = { t: 0, dur: this.calm ? 22 : 28, streaks: [], spawnT: 0, shards: this.calm ? 2 : 3 };
    this.d.last.meteor = Date.now(); this.d.meteors++; g.save.markDirty?.();
    g.ui.toast('A meteor shower! Make a wish ✨', { icon: '🌠', ms: 3600 });
    g.audio.sfx('chime', { pitch: 1.4 });
    let k = 0;
    for (const c of g.world.characters) {
      if (c.anim.sleeping) continue;
      const i = k++;
      c.brain?.set('idle', 18); c.stop();
      g.after(0.8 + i * 1.6, () => { if (!this.meteor) return; const l = lineFor(c, 'meteor_wonder', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, l.emotion); c.setEmotion('surprised', 2); });
      if (chance(0.5)) g.after(4 + i, () => { if (this.meteor && !c.anim.sleeping) { c.anim.sitting = true; g.after(10, () => { c.anim.sitting = false; }); } });
      remember(c, { what: 'meteor shower', clause: 'we watched a meteor shower and made wishes', kind: 'activity', valence: 0.8, activity: 'watching shooting stars' });
    }
  }
  updateMeteors(dt) {
    const M = this.meteor; if (!M) return;
    M.t += dt; M.spawnT -= dt;
    if (M.t < M.dur - 3 && M.spawnT <= 0) {
      M.spawnT = rand(0.15, 0.45) * (this.calm ? 1.6 : 1) * (this.g.renderer.lowFx ? 2 : 1);
      if (M.streaks.length < 14) M.streaks.push({ x: rand(0.1, 1.15), y: rand(-0.05, 0.3), len: rand(0.08, 0.2), v: rand(0.5, 0.9), t: 0, col: pick(['#fff6d8', '#ffe39b', '#ffc6d8', '#c9f0ff']) });
      if (chance(0.12)) this.g.audio.sfx('note', { note: 84 + Math.floor(rand(0, 12)) });
    }
    if (M.shards > 0 && M.t > 6 && chance(dt * 0.18)) { M.shards--; this.g.shards?.spawnFalling({ force: true }); }
    for (const s of M.streaks) s.t += dt;
    M.streaks = M.streaks.filter((s) => s.t < 1.4);
    if (M.t > M.dur) this.meteor = null;
  }
  drawMeteors(ctx) {
    const M = this.meteor; if (!M) return;
    const w = this.g.renderer.w, h = this.g.renderer.h;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const s of M.streaks) {
      const k = s.t * s.v, x = (s.x - k * 0.55) * w, y = (s.y + k * 0.35) * h;
      const tx = x + s.len * 0.55 * w, ty = y - s.len * 0.35 * w;
      const a = Math.sin(Math.min(1, s.t / 1.4) * Math.PI);
      const gr = ctx.createLinearGradient(x, y, tx, ty); gr.addColorStop(0, s.col); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = a; ctx.strokeStyle = gr; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = '#fffdf0'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- the mystery egg ----------
  placeEgg(silent = false, at = null) {
    const g = this.g; if (this.d.egg) return;
    const p = at || (() => { const a = rand(TAU), r = rand(0.25, 0.55); return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 }; })();
    this.d.egg = { x: +p.x.toFixed(3), y: +p.y.toFixed(3), t0: Date.now(), species: chance(0.6) ? pick(FRIEND_SPECIES) : 'familiar' };
    this.d.last.egg = Date.now(); g.save.markDirty?.();
    if (silent) return;
    g.particles.burst('sparkle', p.x, p.y, 0.1, 18, { color: '#ffe39b' });
    g.audio.sfx('squeak');
    g.ui.toast('A mystery egg! It will hatch in a few days if it is kept cozy 🥚', { icon: '✨', ms: 4200 });
    const c = pick(g.world.characters.filter((x) => !x.anim.sleeping));
    if (c) g.after(1.4, () => { c.brain?.set('idle', 10); c.moveTo(p.x + 0.1, p.y + 0.05, 0.25); const l = lineFor(c, 'egg_found', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, l.emotion); });
    for (const f of g.world.characters) remember(f, { what: 'mystery egg', clause: 'a mystery egg arrived and we are keeping it warm', kind: 'care', valence: 0.8 });
  }
  eggLeft() { const e = this.d.egg; return e ? Math.max(0, e.t0 + EGG_MS - Date.now()) : 0; }
  tapEgg() {
    const g = this.g, e = this.d.egg; this.eggWob = 1.2;
    g.audio.sfx('squeak', { pitch: rand(0.9, 1.3) }); g.particles.burst('sparkle', e.x, e.y, 0.12, 6, { color: '#fff1dc' });
    const left = this.eggLeft(), days = left / (24 * 3600 * 1000);
    const msg = left <= 0 ? 'It\'s hatching!' : days >= 1.5 ? `Warm and wiggly. About ${Math.round(days)} days to go.` : days >= 0.75 ? 'Warm and wiggly. About a day to go!' : 'Any moment now… it\'s tapping back!';
    g.ui.toast(`🥚 ${msg}`, { icon: '💛' });
  }
  updateEgg(dt) {
    const g = this.g, e = this.d.egg;
    if (!e) { if (this.eggModel) { this.eggModel.dispose(g.renderer.world3d); this.eggModel = null; } return; }
    if (!this.eggModel) this.eggModel = new EggModel(g.renderer.world3d);
    this.eggT += dt; this.eggWob = Math.max(0, this.eggWob - dt * 1.2);
    const left = this.eggLeft(), near = left < 6 * 3600 * 1000;
    const st = { x: e.x, y: e.y, wobble: this.eggWob + (near ? 0.25 + 0.2 * Math.sin(this.eggT * 0.7) : 0.04), glow: 0.25 + (near ? 0.5 : 0) + 0.15 * Math.sin(this.eggT * 2), crack: this.hatching ? 1 : 0 };
    this.eggModel.update(st, this.eggT, g.renderer.camera);
    this.eggModel.root.scale.multiplyScalar(0.7); this.eggModel.shadow.scale.setScalar(1.1);
    // friends visit the egg now and then
    this.eggVisitT -= dt;
    if (this.eggVisitT <= 0) {
      this.eggVisitT = rand(50, 110);
      const c = pick(g.world.characters.filter((x) => g.social.free(x)));
      if (c) { c.brain?.set('idle', 10); c.moveTo(e.x + rand(-0.1, 0.1), e.y + 0.07, 0.2); g.after(4, () => { if (dist(c.x, c.y, e.x, e.y) < 0.2) { c.lookAt(e.x, e.y, 3); const l = lineFor(c, 'egg_visit', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, l.emotion); this.eggWob = 0.8; } }); }
    }
    if (left <= 0 && !this.hatching) {
      if (g.world.characters.length >= 4) { if (!this.waitNoted) { this.waitNoted = true; g.ui.toast('The mystery egg is ready, but it is waiting until there is room in the hollow 🥚', { icon: '💛' }); } return; }
      this.hatching = true; this.eggWob = 2;
      g.ui.toast('The mystery egg is hatching! 🐣', { icon: '✨' });
      g.audio.sfx('squeak');
      g.after(2.8, () => {
        try {
          const before = g.world.characters.length;
          g.onAdopt?.(e.species, { force: true });
          const c = g.world.characters[g.world.characters.length - 1];
          if (g.world.characters.length > before && c) { c.x = e.x; c.y = e.y + 0.02; remember(c, { what: 'hatched from the mystery egg', clause: 'i hatched from the mystery egg everyone kept warm', kind: 'care', valence: 0.9 }); }
        } catch (err) { console.warn(err); }
        g.particles.burst('confetti', e.x, e.y, 0.15, 30);
        this.d.egg = null; this.d.hatched++; this.hatching = false; this.waitNoted = false; g.save.markDirty?.();
      });
    }
  }
}
