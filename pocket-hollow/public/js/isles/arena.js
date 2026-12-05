// The Sparkle arena: friendly spell duels on their own island.
// Two friends walk out onto the rune floor, bow, and trade school-styled spells (the real 3D spell visuals),
// with shields, dodges, spell-shouts in their own incantation words and cheering friends on the benches.
// Nobody gets hurt: "sparkle" just runs out, the loser sees stars for a moment, and everyone hugs after.
// Duels start on their own now and then, when you ask in chat ("duel!", "have a magic battle"), with /duel,
// or from the trophy's duel board. Wins and duels are kept in save.data.arena; both duellists earn a few
// shards and a little witch XP. Works the same with lighter effects, calm mode (slower, gentler) and reduced motion.
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { SCHOOLS, SCHOOL_IDS, incantation } from '../magic/spells.js';
import { rand, pick, chance, clamp, TAU } from '../util.js';

const MAX = 100;
const DUEL_RE = /\b(duel|duels|dueling|duelling|spar|sparring|magic (battle|fight|contest|duel)|spell (battle|duel|fight)|wizard (battle|duel)|witch (battle|duel)|battle each other|arena)\b/i;

export class Arena {
  constructor(game) {
    this.g = game; game.arena = this;
    const d = game.save.data;
    this.d = d.arena ||= {};
    this.d.duels ||= 0; this.d.wins ||= {}; this.d.played ||= {}; this.d.best ||= 0;
    this.duel = null; this.t = 0; this.autoT = rand(300, 520); this.floats = [];
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'duel' || cmd === 'spar' || cmd === 'arena') { this.command(arg); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn('arena draw', e); } };
  }
  get open() { return !!this.g.isles?.isOpen('arena'); }
  objs() { return this.g.isles?.objs?.arena; }
  /** Friends who could duel right now (awake, not busy, and actually magical). */
  free() {
    const g = this.g;
    return g.world.characters.filter((c) => c.brain && !c.anim.sleeping && !c.using && !c.action && !g.games?.busy?.(c) && !g.magic?.casting?.has(c.id) && !g.home?.sitters?.has(c) && g.isles?.fishing?.c !== c && !c.visitor);
  }
  byName(s) { const n = String(s || '').toLowerCase().trim(); return n ? this.g.world.characters.find((c) => c.name.toLowerCase() === n || c.name.toLowerCase().startsWith(n)) : null; }

  // ---------- asking for a duel ----------
  command(arg = '') {
    const g = this.g;
    if (!this.open) { g.isles?.openMap?.(); g.ui.toast('🏟️ Open the Sparkle arena on the island map first', { icon: '🔒' }); return; }
    const names = String(arg).split(/\s+(?:and|vs\.?|versus|&)\s+|\s*,\s*|\s+/i).map((x) => this.byName(x)).filter(Boolean);
    if (names.length >= 2) return this.start(names[0], names[1], { asked: true });
    if (!arg.trim()) return this.openBoard();
    return this.start(names[0] || null, null, { asked: true });
  }
  /** Chat: "duel!", "have a magic battle", "fight each other with spells"… the friend you're talking to challenges someone. */
  wrapTalk() {
    const ch = this.g.chat; if (!ch?.talk || ch.__duel) return;
    ch.__duel = true;
    const talk = ch.talk.bind(ch);
    ch.talk = (c, text, ...r) => {
      try {
        if (c && DUEL_RE.test(String(text || '')) && !/\b(no|don'?t|stop)\b/i.test(text)) {
          if (!this.open) { this.say(c, 'isle_arrive_arena') || this.g.chat.say(c, 'a duel? we need an arena first. it\'s on the island map!', 'curious'); return; }
          if (this.duel) { this.g.chat.say(c, 'there\'s already a duel on! come and watch!', 'excited'); return; }
          const other = this.g.world.characters.find((x) => x !== c && String(text).toLowerCase().includes(x.name.toLowerCase()));
          this.start(c, other || null, { asked: true });
          return;
        }
      } catch (e) { console.warn('arena talk', e); }
      return talk(c, text, ...r);
    };
  }
  start(a = null, b = null, { asked = false } = {}) {
    const g = this.g, o = this.objs();
    if (!this.open || !o) { if (asked) g.ui.toast('🏟️ The arena isn\'t open yet', { icon: '🔒' }); return false; }
    if (this.duel) { if (asked) g.ui.toast('A duel is already going on! 🏟️', { icon: '✨' }); return false; }
    if (g.battle?.B) { if (asked) g.ui.toast('Not while the portal is open 🌀', { icon: '🏟️' }); return false; }
    const free = this.free();
    a ||= free.sort((x, y) => (y.data.traits?.bold || 0) - (x.data.traits?.bold || 0))[0];
    b ||= free.filter((x) => x !== a).sort(() => Math.random() - 0.5)[0];
    if (!a || !b || a === b) { if (asked) g.ui.toast('A duel needs two friends who are awake and free 🌿', { icon: '🏟️' }); return false; }
    for (const c of [a, b]) { try { g.home?.release?.(c); g.uses?.stop?.(c, true); } catch { /* fine */ } c.forcedSleep = false; c.anim.sleeping = false; c.anim.sitting = false; }
    const C = o.center, side = (k) => ({ x: C.x + k * 0.27, y: C.y + 0.02 });
    const mk = (c, k) => ({ c, k, hp: MAX, spot: side(k), cd: rand(1.2, 2), shield: 0, dodge: 0, hits: 0, casting: null });
    // the camera goes over if you asked (this also invites everyone along), then everyone takes their places
    if (asked || g.isles?.visiting === 'arena') g.isles?.visit?.('arena');
    this.duel = { A: mk(a, -1), B: mk(b, 1), phase: 'gather', t: 0, asked, fans: [], cheerT: 4 };
    // walk there (across the bridges); the camera follows if you asked
    for (const f of [this.duel.A, this.duel.B]) { f.c.isleStay = { id: 'arena', until: Date.now() + 6 * 60 * 1000 }; f.c.brain?.set?.('idle', 90); f.c.moveTo(f.spot.x, f.spot.y, 0.32); }
    // everyone else comes to watch from the benches
    const seats = [...(o.seats || [])];
    for (const c of free.filter((x) => x !== a && x !== b).slice(0, 6)) {
      const s = seats.shift(); if (!s) break;
      c.isleStay = { id: 'arena', until: Date.now() + 6 * 60 * 1000 }; c.brain?.set?.('idle', 90); c.moveTo(s.x, s.y, 0.3);
      this.duel.fans.push({ c, s });
    }
    this.say(a, 'duel_challenge', b, 'excited');
    g.after(2.4, () => { if (this.duel) this.say(b, 'duel_accept', a, 'excited'); });
    if (!(asked || g.isles?.visiting === 'arena')) g.ui.toast(`🏟️ ${a.name} challenged ${b.name} to a friendly duel! Open the 🗺️ map to watch.`, { icon: '✨', ms: 4200 });
    g.audio.sfx('chime', { pitch: 1.2 });
    return true;
  }
  say(c, pool, other = null, emo) {
    const g = this.g; if (!c || c.anim.sleeping) return null;
    try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, otherCharacter: other?.name || '' }); if (l?.text) { g.chat.say(c, l.text, emo || l.emotion); return l; } } catch (e) { console.warn('arena line', e); }
    return null;
  }

  // ---------- the duel ----------
  update(dt) {
    const g = this.g; this.t += dt;
    if (!this._talk && g.chat) { this._talk = 1; this.wrapTalk(); }
    this.animateSet(dt);
    for (const f of this.floats) f.t += dt; this.floats = this.floats.filter((f) => f.t < 1.4);
    const D = this.duel;
    if (!D) {
      // now and then, two friends decide to have a friendly duel on their own
      if (this.open && g.scene === 'game' && !g.ui.modalOpen && !g.battle?.B && (this.autoT -= dt * (g.calm ? 0.5 : 1)) <= 0) {
        this.autoT = rand(420, 780);
        if (this.free().length >= 2 && chance(0.7)) this.start();
      }
      return;
    }
    if (g.scene !== 'game') return;
    D.t += dt;
    const { A, B } = D, speed = g.calm ? 0.75 : 1;
    for (const f of [A, B]) { if (!g.world.characters.includes(f.c)) { this.stop('gone'); return; } }
    // fans keep their bench seats, and nobody else wanders onto the duel floor
    if ((D.keepT = (D.keepT || 0) - dt) <= 0 && D.phase !== 'end') {
      D.keepT = 1;
      const o = this.objs(), Cn = o.center;
      for (const fan of D.fans) if (!fan.sat && !fan.c.target && !fan.c.anim.sleeping) { fan.c.brain?.set?.('idle', 60); fan.c.moveTo(fan.s.x, fan.s.y, 0.3); }
      for (const c of g.world.characters) {
        if (c === A.c || c === B.c || D.fans.some((x) => x.c === c)) continue;
        const dx = c.x - Cn.x, dy = c.y - Cn.y, d = Math.hypot(dx, dy);
        if (d < o.R + 0.04 && !c.target) { const k = (o.R + 0.12) / (d || 1); c.brain?.set?.('idle', 20); c.moveTo(Cn.x + (d ? dx : 0.1) * k, Cn.y + (d ? dy : 0) * k - 0.05, 0.28); }
      }
    }
    if (D.phase === 'gather') {
      for (const f of [A, B]) { if (f.c.brain?.state !== 'idle') f.c.brain?.set?.('idle', 60); if (Math.hypot(f.c.x - f.spot.x, f.c.y - f.spot.y) > 0.04 && !f.c.target) f.c.moveTo(f.spot.x, f.spot.y, 0.3); }
      const there = [A, B].every((f) => Math.hypot(f.c.x - f.spot.x, f.c.y - f.spot.y) < 0.06);
      for (const fan of D.fans) if (!fan.sat && Math.hypot(fan.c.x - fan.s.x, fan.c.y - fan.s.y) < 0.05) { fan.sat = true; fan.c.stop?.(); fan.c.anim.sitting = true; fan.c.lookAt(A.c.x / 2 + B.c.x / 2, A.c.y, 120); }
      if (there || D.t > 60) {
        for (const f of [A, B]) { f.c.x = f.spot.x; f.c.y = f.spot.y; f.c.stop?.(); }
        A.c.lookAt(B.c.x, B.c.y, 200); B.c.lookAt(A.c.x, A.c.y, 200);
        D.phase = 'count'; D.t = 0;
        g.audio.sfx('open');
      }
      return;
    }
    // keep them facing each other and staying put
    for (const f of [A, B]) { const o = f === A ? B : A; f.c.lookAt(o.c.x, o.c.y, 2); if (f.c.brain?.state !== 'idle') f.c.brain?.set?.('idle', 60); }
    if (D.phase === 'count') {
      const n = 3 - Math.floor(D.t / 0.9);
      if (n !== D.lastN && n >= 0) { D.lastN = n; this.float((A.c.x + B.c.x) / 2, A.c.y, 0.3, n > 0 ? String(n) : 'duel!', '#fff6c8', 1.6); g.audio.sfx(n > 0 ? 'tap' : 'chime', { pitch: n > 0 ? 1.2 : 1.5 }); if (n === 0) { for (const f of [A, B]) f.c.kick?.(0.8); } }
      if (D.t > 3.4) { D.phase = 'fight'; D.t = 0; }
      return;
    }
    if (D.phase === 'fight') {
      for (const f of [A, B]) {
        const o = f === A ? B : A;
        f.shield = Math.max(0, f.shield - dt); f.dodge = Math.max(0, f.dodge - dt);
        // a little side-step back to their spot after dodging
        if (f.dodge <= 0 && !f.casting && Math.hypot(f.c.x - f.spot.x, f.c.y - f.spot.y) > 0.03 && !f.c.target) f.c.moveTo(f.spot.x, f.spot.y, 0.25);
        if (f.casting || o.hp <= 0 || f.hp <= 0) continue;
        if ((f.cd -= dt * speed) > 0) continue;
        f.cd = rand(1.5, 2.6);
        const r = Math.random();
        if (r < 0.14 && f.hp < 70) this.shieldUp(f);
        else this.cast(f, o);
      }
      // the crowd cheers now and then
      if ((D.cheerT -= dt) <= 0) { D.cheerT = rand(5, 9); const fan = pick(D.fans); if (fan) { this.say(fan.c, 'duel_cheer', null); fan.c.kick?.(0.85); g.particles.burst('confetti', fan.c.x, fan.c.y, fan.c.headHeight, 4, { color: pick(['#ffb3c7', '#ffe39b', '#9fe3c8']) }); } }
      if (D.t > 150) { const w = A.hp >= B.hp ? A : B; this.finish(w, w === A ? B : A); }
      return;
    }
    if (D.phase === 'end') {
      if (D.t > 9) this.stop('done');
    }
  }
  /** Pick a school the witch is good at (affinity-weighted), charge, shout, and let it fly. */
  cast(f, o) {
    const g = this.g, c = f.c, V = g.magic?.vis;
    const aff = g.magic?.md?.(c)?.aff || {};
    const ws = SCHOOL_IDS.map((k) => (aff[k] || 0.1) + 0.05);
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), school = SCHOOL_IDS[0];
    for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) { school = SCHOOL_IDS[i]; break; } }
    const S = SCHOOLS[school], cols = [S.col, '#fffaf0'];
    const crit = chance(0.08 + (aff[school] || 0) * 0.15), power = crit ? 1.45 : rand(0.9, 1.1);
    f.casting = { school, t: 0 };
    let h = null; try { h = V?.charge?.(c, cols, 0.7); } catch { h = null; }
    c.kick?.(0.9);
    if (chance(0.45)) { try { g.speech.say(c, incantation(c.name + c.id, school + Math.floor(this.t)), 'excited', { hold: 1.3 }); } catch { /* fine */ } }
    g.after(0.7, () => {
      f.casting = null;
      if (!this.duel || this.duel.phase !== 'fight') { h?.release?.(false); return; }
      h?.release?.(true); c.kick?.(1.15);
      g.audio.sfx(crit ? 'crit' : 'cast', { note: SCHOOL_IDS.indexOf(school) * 2 });
      const hand = { x: c.x + (o.c.x > c.x ? 1 : -1) * 0.03, y: c.y + 0.012, z: c.headHeight * 0.62 };
      // the target might hop out of the way: they decide when it's fired, the spell lands where they were
      const dodgeP = clamp(0.16 + (o.c.data?.traits?.playful || 0) * 0.08 - (o.hp < 30 ? 0.05 : 0), 0.08, 0.3);
      const willDodge = !o.shield && chance(dodgeP);
      const dest = { x: o.c.x, y: o.c.y, z: o.c.headHeight * 0.55 };
      if (willDodge) g.after(0.25, () => { if (!this.duel) return; o.dodge = 0.9; const sx = clamp(o.c.x + rand(-0.1, 0.1), o.spot.x - 0.12, o.spot.x + 0.12), sy = o.spot.y + (chance(0.5) ? 0.09 : -0.09); o.c.moveTo(sx, sy, 0.45); o.c.kick?.(1.2); });
      const land = () => this.land(f, o, school, cols, power, crit, willDodge, dest);
      if (V) { try { V.bolt(hand, dest, cols, { power, school, onHit: land }); } catch { land(); } } else land();
    });
  }
  land(f, o, school, cols, power, crit, dodged, dest) {
    const g = this.g, D = this.duel; if (!D || D.phase !== 'fight') return;
    const V = g.magic?.vis;
    if (dodged) {
      try { V?.impact({ x: dest.x, y: dest.y, z: 0.02 }, cols, 0.6, school); } catch { /* fine */ }
      this.float(o.c.x, o.c.y, o.c.headHeight + 0.05, 'missed!', '#e6eeff');
      if (chance(0.5)) this.say(o.c, 'duel_dodge', f.c);
      return;
    }
    if (o.shield > 0) {
      try { V?.impact({ x: o.c.x, y: o.c.y, z: o.c.headHeight * 0.55 }, ['#a9d8ff', '#ffffff'], 0.7, 'dream'); } catch { /* fine */ }
      this.float(o.c.x, o.c.y, o.c.headHeight + 0.05, 'blocked!', '#a9d8ff'); g.audio.sfx('boing', { pitch: 1.3 });
      o.shield = 0;
      return;
    }
    const dmg = Math.round(rand(11, 17) * power * (g.calm ? 0.8 : 1));
    o.hp = Math.max(0, o.hp - dmg); f.hits++;
    try { V?.impact({ x: o.c.x, y: o.c.y, z: o.c.headHeight * 0.55 }, cols, power, school); } catch { /* fine */ }
    this.float(o.c.x, o.c.y, o.c.headHeight + 0.05, (crit ? '✦ ' : '') + dmg, SCHOOLS[school].col, crit ? 1.4 : 1);
    o.c.kick?.(0.7); o.c.setEmotion?.('surprised', 1.2);
    if (crit && !g.settings.reducedMotion) g.renderer.shake = Math.max(g.renderer.shake || 0, 0.6);
    if (o.hp <= 0) { this.finish(f, o); return; }
    if (chance(0.3)) this.say(f.c, 'duel_hit', o.c); else if (chance(0.3)) g.after(0.5, () => this.duel && this.say(o.c, 'duel_ouch', f.c));
  }
  shieldUp(f) {
    const g = this.g; f.shield = 2.6;
    try { g.magic?.vis?.impact({ x: f.c.x, y: f.c.y, z: 0.02 }, ['#a9d8ff', '#e6f2ff'], 0.6, 'dream'); } catch { /* fine */ }
    g.audio.sfx('chime', { pitch: 1.6 }); this.float(f.c.x, f.c.y, f.c.headHeight + 0.06, 'shield!', '#a9d8ff');
  }
  finish(w, l) {
    const g = this.g, D = this.duel; if (!D || D.phase === 'end') return;
    D.phase = 'end'; D.t = 0; D.winner = w; D.loser = l;
    l.hp = 0; l.c.setEmotion?.('surprised', 3); l.c.anim.sitting = true; l.c.stop?.();
    g.particles.burst('star', l.c.x, l.c.y, l.c.headHeight, 10, { color: '#fff6c8', speed: 0.3 });
    g.after(0.8, () => { this.say(l.c, 'duel_lose', w.c); });
    g.after(1.6, () => { if (!g.world.characters.includes(w.c)) return; w.c.dance?.(3.5); this.say(w.c, 'duel_win', l.c, 'proud'); g.particles.burst('confetti', w.c.x, w.c.y, w.c.headHeight + 0.04, 18, {}); g.audio.sfx('hatch'); });
    for (const fan of D.fans) g.after(rand(1.2, 2.4), () => { fan.c.anim.sitting = false; fan.c.kick?.(0.8); fan.c.setEmotion?.('joy', 2); g.particles.burst('heart', fan.c.x, fan.c.y, fan.c.headHeight, 2, {}); });
    // then up again, a hug in the middle, and a few shards for everyone's hard work
    g.after(4.2, () => {
      if (!this.duel) return;
      l.c.anim.sitting = false; l.c.setEmotion?.('happy', 3);
      const mx = (w.c.x + l.c.x) / 2, my = (w.c.y + l.c.y) / 2;
      w.c.moveTo(mx - 0.035, my, 0.2); l.c.moveTo(mx + 0.035, my, 0.2);
      g.after(1.6, () => { if (!this.duel) return; g.particles.burst('heart', mx, my, 0.15, 6, {}); this.say(chance(0.5) ? w.c : l.c, 'duel_goodgame', chance(0.5) ? l.c : w.c, 'love'); });
    });
    const A = this.d; A.duels++; A.wins[w.c.id] = (A.wins[w.c.id] || 0) + 1;
    for (const f of [w, l]) A.played[f.c.id] = (A.played[f.c.id] || 0) + 1;
    A.best = Math.max(A.best || 0, w.hits);
    A.last = { w: w.c.name, l: l.c.name, at: Date.now() };
    try { g.shards?.add?.(5, 'duel'); g.growth?.xp?.(w.c, 12, 'duel'); g.growth?.xp?.(l.c, 8, 'duel'); } catch { /* fine */ }
    g.ui.toast(`🏆 ${w.c.name} won a friendly duel against ${l.c.name}! +5 ✦`, { icon: '🏟️', ms: 3600 });
    remember(w.c, { what: 'duel:' + l.c.id, clause: `i won a friendly duel against ${l.c.name} at the arena`, kind: 'play', valence: 0.8 });
    remember(l.c, { what: 'duel:' + w.c.id, clause: `${w.c.name} beat me in a friendly duel. good duel though`, kind: 'play', valence: 0.5 });
    try { g.social?.bump?.(w.c, l.c, 2); } catch { /* fine */ }
    g.save.markDirty?.();
  }
  stop(why = 'done') {
    const g = this.g, D = this.duel; if (!D) return;
    for (const f of [D.A, D.B, ...D.fans]) { if (!f.c) continue; f.c.anim.sitting = false; if (f.c.isleStay) f.c.isleStay.until = Date.now() + rand(20, 60) * 1000; f.c.brain?.set?.('wander', 4); }
    this.duel = null;
    if (why === 'gone') g.ui.toast('The duel ended early. Everybody is fine! 🌿', { icon: '🏟️' });
  }

  // ---------- the duel board (tap the trophy, /duel) ----------
  openBoard() {
    const g = this.g; g.pocketMenu?.close?.();
    const wrap = el('div', { class: 'pm-col duel-board' });
    let m, pickA = null, pickB = null;
    const render = () => {
      const all = g.world.characters, free = new Set(this.free());
      const chip = (c, on, fn) => el('button', { class: 'pm-chip' + (on ? ' on' : '') + (free.has(c) ? '' : ' dim'), onclick: fn }, `${c.name}`);
      const rows = [...all].sort((a, b) => (this.d.wins[b.id] || 0) - (this.d.wins[a.id] || 0));
      wrap.replaceChildren(
        el('p', { class: 'pm-hint' }, 'Friendly spell duels: sparkles, shields and dodging. Nobody gets hurt, and everyone hugs afterwards. Friends also hold duels by themselves now and then.'),
        el('b', {}, 'Who duels?'),
        el('div', { class: 'pm-row' }, ...all.map((c) => chip(c, c === pickA || c === pickB, () => { if (c === pickA) pickA = null; else if (c === pickB) pickB = null; else if (!pickA) pickA = c; else pickB = c; render(); }))),
        el('div', { class: 'pm-row' },
          el('button', { class: 'pill pill-mint', onclick: () => { m?.close?.(); this.start(pickA, pickB, { asked: true }); } }, pickA && pickB ? `✨ ${pickA.name} vs ${pickB.name}` : '✨ Start a duel'),
          this.duel ? el('button', { class: 'pill pill-cream', onclick: () => { m?.close?.(); g.isles?.visit?.('arena'); } }, '👀 Watch') : null),
        el('b', {}, `🏆 Duel board · ${this.d.duels} duel${this.d.duels === 1 ? '' : 's'}`),
        el('ul', { class: 'duel-list' }, ...rows.map((c) => el('li', {}, `${c.name}: `, el('b', {}, `${this.d.wins[c.id] || 0} win${(this.d.wins[c.id] || 0) === 1 ? '' : 's'}`), el('small', {}, ` of ${this.d.played[c.id] || 0}`)))),
        this.d.last ? el('p', { class: 'pm-hint' }, `Last duel: ${this.d.last.w} beat ${this.d.last.l}.`) : null);
    };
    render();
    m = g.ui.modal('Sparkle arena', wrap, { icon: '🏟️' });
  }

  // ---------- look ----------
  animateSet(dt) {
    const o = this.objs(); if (!o) return;
    const on = this.duel && this.duel.phase !== 'gather' ? 1 : 0;
    (o.stones || []).forEach((s, i) => { s.gem.rotation.y += dt * 1.2; s.gem.position.y = 1.35 + Math.sin(this.t * 2 + i) * 0.06; s.gl.material.opacity = 0.12 + on * 0.18 + Math.sin(this.t * 3 + i) * 0.04; });
    (o.banners || []).forEach((b, i) => { b.rotation.y = Math.sin(this.t * 2.2 + i * 1.3) * 0.35; });
    if (o.edge) o.edge.material.opacity = 0.4 + on * 0.35 + Math.sin(this.t * 4) * 0.08;
    if (o.trophy) o.trophy.rotation.y += dt * 0.4;
  }
  float(x, y, z, text, col, size = 1) { this.floats.push({ x, y, z, text, col, size, t: 0 }); }
  draw(ctx) {
    const g = this.g, R = g.renderer; if (g.scene !== 'game') return;
    const D = this.duel;
    ctx.save(); ctx.textAlign = 'center';
    if (D && D.phase !== 'gather') {
      for (const f of [D.A, D.B]) {
        const p = R.project(f.c.x, f.c.y, f.c.headHeight + 0.045); if (p.behind) continue;
        const w = 46, h = 7, x = p.x - w / 2, y = p.y - 16;
        ctx.fillStyle = 'rgba(43,29,51,0.6)'; ctx.beginPath(); ctx.roundRect?.(x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
        const k = f.hp / MAX; ctx.fillStyle = k > 0.5 ? '#9fe3c8' : k > 0.25 ? '#ffe39b' : '#ffb3c7'; ctx.beginPath(); ctx.roundRect?.(x, y, Math.max(0, w * k), h, 4); ctx.fill();
        ctx.font = '600 11px Fredoka, Nunito, system-ui'; ctx.fillStyle = '#fff6ea'; ctx.fillText(`✨ ${f.c.name}`, p.x, y - 5);
        if (f.shield > 0) { const b = R.project(f.c.x, f.c.y, f.c.headHeight * 0.5), rr = Math.max(18, b.s * 0.11); ctx.strokeStyle = `rgba(169,216,255,${0.55 + Math.sin(this.t * 9) * 0.2})`; ctx.fillStyle = 'rgba(169,216,255,0.13)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, TAU); ctx.fill(); ctx.stroke(); }
        if (D.phase === 'end' && f === D.loser) for (let i = 0; i < 3; i++) { const a = this.t * 3 + i * 2.1, q = R.project(f.c.x, f.c.y, f.c.headHeight + 0.02); ctx.font = '14px system-ui'; ctx.fillText('⭐', q.x + Math.cos(a) * 16, q.y + Math.sin(a) * 5); }
      }
    }
    for (const f of this.floats) {
      const p = R.project(f.x, f.y, f.z + f.t * 0.05); if (p.behind) continue;
      const a = f.t < 1 ? 1 : 1 - (f.t - 1) / 0.4;
      ctx.globalAlpha = clamp(a, 0, 1); ctx.font = `700 ${Math.round(15 * f.size)}px Fredoka, Nunito, system-ui`;
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#2b1d33'; ctx.strokeText(f.text, p.x, p.y); ctx.fillStyle = f.col; ctx.fillText(f.text, p.x, p.y);
    }
    ctx.restore();
  }
}
