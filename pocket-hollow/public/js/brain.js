// Character brain: stats that drift, personality traits, and a utility-driven state machine
// (idle, wander, investigate, play, eat, sleep, flee, follow). Reacts to tags, never per-item code.
import { clamp, rand, chance, pick, dist, TAU, damp } from './util.js';
import { ARENA_LIMIT, WALK, walkRegion } from './world.js';
import { nightness } from './render.js';

export const MOODS = ['happy', 'excited', 'calm', 'sleepy', 'sad', 'grumpy', 'anxious', 'curious'];
export const BOND_STAGES = [
  { key: 'stranger', min: 0, label: 'new friend' },
  { key: 'acquaintance', min: 15, label: 'getting to know you' },
  { key: 'friend', min: 35, label: 'friends' },
  { key: 'best', min: 60, label: 'best friends' },
  { key: 'devoted', min: 85, label: 'devoted' },
];

export function ensureBrainData(d) {
  d.stats = Object.assign({ mood: 65, energy: 85, hunger: 25, curiosity: 60, trust: 20, bond: 5 }, d.stats || {});
  if (!d.traits) d.traits = { boldness: rand(-0.9, 0.9), messiness: rand(-0.9, 0.9), playfulness: rand(-0.9, 0.9) };
  d.likes = d.likes || {};       // tag -> affinity (-1..1), grows from experience
  d.counters = d.counters || { pets: 0, meals: 0, plays: 0, scares: 0, chats: 0 };
  return d;
}

export function traitTags(traits) {
  const t = [];
  t.push(traits.boldness < -0.15 ? 'shy' : traits.boldness > 0.15 ? 'bold' : (traits.boldness < 0 ? 'shy' : 'bold'));
  t.push(traits.messiness < -0.15 ? 'tidy' : traits.messiness > 0.15 ? 'messy' : (traits.messiness < 0 ? 'tidy' : 'messy'));
  t.push(traits.playfulness < -0.15 ? 'serious' : traits.playfulness > 0.15 ? 'playful' : (traits.playfulness < 0 ? 'serious' : 'playful'));
  return t;
}
const TRAIT_WORDS = { boldness: ['shy', 'bold'], messiness: ['tidy', 'messy'], playfulness: ['serious', 'playful'] };
const TRAIT_NOTE = { bold: 'is getting braver', shy: 'is feeling a little shyer', messy: 'is getting comfortably messy', tidy: 'is becoming quite tidy', playful: 'is getting more playful', serious: 'is becoming thoughtful' };
/**
 * Personality drifts slowly with experience (|amt| is tiny: ~100 nudges to cross from one side to the other).
 * Returns the new tag when the character's personality visibly flips.
 */
export function driftTrait(c, trait, amt, game) {
  const d = c.data; if (!d.traits || !(trait in d.traits)) return null;
  const before = d.traits[trait];
  const after = clamp(before + amt * (1 - Math.abs(before) * 0.5), -1, 1);
  d.traits[trait] = after;
  const [neg, pos] = TRAIT_WORDS[trait];
  // hysteresis: a flip only counts once the trait is clearly (±0.15) on the other side of where it last settled
  d.traitSide ||= {};
  if (!d.traitSide[trait]) d.traitSide[trait] = before >= 0 ? pos : neg;
  const tagA = after > 0.15 ? pos : after < -0.15 ? neg : null;
  if (tagA && tagA !== d.traitSide[trait]) {
    const from = d.traitSide[trait]; d.traitSide[trait] = tagA;
    (d.traitLog ||= []).push({ trait, from, to: tagA, when: Date.now() });
    if (d.traitLog.length > 20) d.traitLog.shift();
    try { game?.ui?.toast(`${c.name} ${TRAIT_NOTE[tagA]}`, { icon: '🌱' }); } catch { /* */ }
    return tagA;
  }
  return null;
}

export function bondStage(bond) { let s = BOND_STAGES[0]; for (const b of BOND_STAGES) if (bond >= b.min) s = b; return s; }

const MOOD_FACE = { happy: 'content', excited: 'happy', calm: 'content', sleepy: 'sleepy', sad: 'sad', grumpy: 'grumpy', anxious: 'scared', curious: 'curious' };
const MOOD_EMOJI = { happy: '😊', excited: '🤩', calm: '😌', sleepy: '😪', sad: '🥺', grumpy: '😤', anxious: '😰', curious: '🧐' };
export const moodEmoji = (m) => MOOD_EMOJI[m] || '🙂';

export class Brain {
  constructor(char, game) {
    this.c = char; this.game = game;
    ensureBrainData(char.data);
    this.state = 'idle'; this.t = 0; this.dur = rand(1, 3);
    this.target = null;        // {x,y} or item
    this.fear = 0;             // recent scare, decays
    this.petStreak = []; this.lastPet = 0;
    this.baseT = 0; this.fidgetT = rand(2, 5);
    this.followT = 0;
    this.statsTick = 0;
    this.noticed = new Set();
  }
  get s() { return this.c.data.stats; }
  get traits() { return this.c.data.traits; }
  get menuMode() { return this.game.scene !== 'game'; }

  // ---------- derived ----------
  get mood() {
    const s = this.s;
    if (this.c.anim.sleeping || s.energy < 22) return 'sleepy';
    if (this.fear > 0.3) return 'anxious';
    if (s.hunger > 78) return 'grumpy';
    if (s.mood < 30) return 'sad';
    if (s.mood > 78 && s.energy > 55) return 'excited';
    if (s.curiosity > 75) return 'curious';
    if (s.mood > 55) return 'happy';
    return 'calm';
  }
  get energyLevel() { return this.s.energy < 35 ? 'tired' : this.s.energy > 70 ? 'energetic' : 'ok'; }
  get bond() { return bondStage(this.s.bond); }

  add(stat, v) { this.s[stat] = clamp((this.s[stat] ?? 50) + v, 0, 100); }

  // ---------- stats drift ----------
  tickStats(dt) {
    const s = this.s, night = nightness(this.game.dayT || 0.5);
    const m = dt / 60;              // per real minute
    const slow = this.menuMode ? 0.3 : 1;
    if (this.state === 'sleep') { this.add('energy', 14 * m); this.add('hunger', 0.25 * m * slow); }
    else { this.add('energy', -(2.4 + night * 1.6) * m * slow * (this.state === 'play' ? 2 : 1)); this.add('hunger', 0.9 * m * slow); }
    this.add('curiosity', (this.state === 'investigate' ? -3 : 0.8) * m);
    // mood gently drifts toward what needs allow; never punishing, just sleepy/sad
    let target = 62 + this.traits.playfulness * 6;
    if (s.hunger > 70) target -= 18;
    if (s.hunger > 88) target -= 8;     // properly hungry: a bit sad until fed (never more than that)
    if (s.energy < 25) target -= 10;
    target += (s.bond / 100) * 10;
    s.mood += (target - s.mood) * Math.min(1, 0.06 * m * 6);
    this.fear = Math.max(0, this.fear - dt * 0.12);
  }

  // ---------- reactions ----------
  pet(px, py, stroke = false) {
    const c = this.c, now = performance.now() / 1000;
    this.petStreak = this.petStreak.filter((t) => now - t < 8); this.petStreak.push(now);
    const spam = this.petStreak.length;
    const shy = this.traits.boldness < -0.3 && this.s.trust < 25;
    if (c.anim.sleeping) {
      if (this.s.energy < 30 || spam < 3) { c.kick(0.9); this.game.particles.spawn('heart', c.x, c.y, c.headHeight * 0.8, { vz: 0.15, life: 1.4, size: 0.025 }); this.add('bond', 0.3); this.game.audio.sfx('purr'); return 'sleepy-pet'; }
      this.wake(); c.setEmotion('sleepy', 1.5); this.game.audio.sfx('yawn', { pitch: c.look.voice }); return 'woken';
    }
    this.add('mood', spam > 8 ? 0.5 : 3); this.add('trust', shy ? 0.6 : 1.5); this.add('bond', spam > 8 ? 0.1 : 0.7);
    c.data.counters.pets++; this.game.save.data.stats.pets++;
    if (spam < 6) driftTrait(c, 'boldness', 0.004, this.game); // gentle attention builds confidence
    if (this.state === 'flee') this.fear *= 0.5;
    c.kick(stroke ? 0.9 : 0.8);
    const emo = shy && spam < 3 ? 'shy' : spam > 10 ? 'joy' : 'love';
    c.setEmotion(emo, 1.4);
    c.lookAt(c.x, c.y + 1, 1.5);
    this.game.audio.sfx(stroke ? 'purr' : (spam > 6 ? 'giggle' : 'squeak'), { pitch: c.look.voice });
    const n = stroke ? 1 : 2 + Math.min(3, spam);
    for (let i = 0; i < n; i++) this.game.particles.spawn('heart', c.x + rand(-0.05, 0.05), c.y + rand(-0.02, 0.02), c.headHeight * 0.85 + rand(0, 0.04), { vz: rand(0.2, 0.3), life: rand(1.2, 1.7), size: rand(0.022, 0.035), color: pick(['#ffb3c7', '#ff8fae', '#ffc3a0']) });
    if (!stroke && spam >= 6 && chance(0.4)) c.jump(0.4);
    if (this.state === 'idle' || this.state === 'wander') { this.set('idle', rand(1.5, 3)); c.stop(); }
    return emo;
  }
  wake() { this.c.anim.sleeping = false; this.set('idle', 2); this.c.setEmotion('sleepy', 2); }

  /** Something interesting happened at a world point (tap). */
  attention(x, y) {
    const c = this.c;
    if (c.anim.sleeping) { if (chance(0.3)) { c.kick(0.92); } return; }
    c.lookAt(x, y, 2.2);
    if (this.state === 'flee' || this.state === 'eat') return;
    const approach = 0.55 + this.traits.boldness * 0.25 + this.s.trust / 250 + this.s.curiosity / 300;
    if (chance(approach)) { this.set('investigate', 6, { x: x + rand(-0.06, 0.06), y: y - 0.04 }); c.emote('?'); }
    else { c.emote('?'); c.setEmotion('curious', 1.5); }
  }
  /** A new item appeared. Head-turn, maybe walk over. */
  noticeItem(item) {
    const c = this.c;
    if (c.anim.sleeping) { if (item.tags?.noisy) { this.wake(); c.setEmotion('surprised', 1); c.emote('!'); } else return; }
    c.lookAt(item.x, item.y, 2);
    this.game.after(rand(0.2, 0.6), () => this.considerItem(item, true));
  }
  considerItem(item, fresh = false) {
    if (!item || item.dead) return;
    const tags = item.tags || {};
    const c = this.c, d = dist(c.x, c.y, item.x, item.y);
    if (tags.scary && d < 0.9) {
      const brave = this.traits.boldness > 0.55 && chance(0.4);
      if (!brave) { this.scare(item.x, item.y, item); return 'flee'; }
    }
    if (fresh) c.emote(tags.scary ? '!' : '?');
    if (c.using && this.state === 'use') return 'busy';   // busy with something (asked to, or mid-nap/swing/song): just a curious look
    if (tags.edible && this.s.hunger > 35) { this.set('eat', 12, item); return 'eat'; }
    if (tags.toy || tags.bouncy) { this.set('play', rand(6, 10), item); return 'play'; }
    this.set('investigate', 7, item);
    return 'investigate';
  }
  scare(fx, fy, item = null) {
    const c = this.c;
    this.game.onScared?.(c, item);
    this.fear = 1; this.add('mood', -4); c.data.counters.scares++;
    c.setEmotion('scared', 2.2); c.emote('!'); c.jump(0.5);
    this.game.audio.sfx('gasp', { pitch: c.look.voice });
    for (let i = 0; i < 3; i++) this.game.particles.spawn('sweat', c.x + rand(-0.03, 0.03), c.y, c.headHeight * 0.85, { vz: 0.12, vx: rand(-0.1, 0.1), life: 0.9, size: 0.03, gravity: 0.5 });
    let ax = c.x - fx, ay = c.y - fy; const L = Math.hypot(ax, ay) || 1;
    this.set('flee', 3.5, { x: c.x + (ax / L) * 0.7, y: c.y + (ay / L) * 0.7 });
  }
  /** The player sent her somewhere on her own: walk there, then stay put for `stay` seconds. */
  goTo(x, y, stay = 20) {
    this.set('goto', 25, { x, y });
    this.stay = stay;
    this.c.moveTo(x, y, 0.27);
  }
  follow(seconds = 8) { if (this.c.anim.sleeping) this.wake(); this.followT = seconds; this.set('follow', seconds); }

  set(state, dur = 3, target = null) {
    // busy with an errand / brew / moment at the glass: little impulses wait their turn (sleep, fleeing and being called still win)
    if (this.c.busyWith && ['investigate', 'play', 'eat', 'wander', 'chase', 'ff'].includes(state)) return;
    const prev = this.state;
    this.state = state; this.t = 0; this.dur = dur; this.target = target;
    this.sniffing = 0; this.playStarted = false; this.eating = 0; this.ff = null;
    const c = this.c;
    if (state !== 'sleep') c.anim.sleeping = false;
    c.anim.leanExtra = 0;
    switch (state) {
      case 'wander': { const p = this.pickSpot(); c.moveTo(p.x, p.y, rand(0.13, 0.22) * (this.mood === 'sleepy' ? 0.6 : 1)); break; }
      case 'investigate': case 'eat': case 'play':
        if (target) c.moveTo(target.x, target.y + 0.06, state === 'play' ? 0.3 : 0.22); break;
      case 'flee': c.moveTo(target.x, target.y, 0.55); break;
      case 'social': if (target) c.moveTo(target.x, target.y, 0.24); else c.stop(); break;
      case 'sleep': c.stop(); c.setEmotion('yawn', 1.2); if (prev !== 'sleep') this.game.audio.sfx('yawn', { pitch: c.look.voice }); break;
      case 'idle': case 'stay': c.stop(); break;
    }
  }
  pickSpot() {
    // visiting the home island: potter about there for a while before wandering back
    const h = WALK.home, c = this.c;
    if (h && walkRegion(c.x, c.y) === 'home' && (c.stayHomeUntil || 0) > Date.now()) {
      const H = WALK.house;
      if (H && Math.random() < 0.4) return { x: H.x0 + 0.05 + Math.random() * (H.x1 - H.x0 - 0.1), y: H.y0 + 0.05 + Math.random() * (H.y1 - H.y0 - 0.12) };   // pop indoors
      for (let i = 0; i < 6; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * h.r * 0.85, p = { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }; if (!H || p.x < H.x0 - 0.04 || p.x > H.x1 + 0.04 || p.y < H.y0 - 0.04 || p.y > H.y1 + 0.04) return p; }
      return { x: h.x, y: h.y + h.r * 0.5 };
    }
    const fav = this.c.data.favSpot;
    if (fav && chance(0.25)) return { x: fav.x + rand(-0.08, 0.08), y: fav.y + rand(-0.05, 0.05) };
    const a = rand(TAU), r = Math.sqrt(Math.random()) * ARENA_LIMIT * 0.92;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }

  // ---------- main update ----------
  update(dt) {
    const c = this.c;
    this.tickStats(dt);
    this.t += dt;
    // base face from mood when no transient emotion is showing
    this.baseT -= dt;
    if (this.baseT <= 0) { this.baseT = 0.8; if (c.emotionT <= 0 && !c.anim.sleeping) c.setEmotion(MOOD_FACE[this.mood] || 'content'); }
    const st = this.state;
    if (st === 'idle' || st === 'stay') this.updIdle(dt);
    else if (st === 'wander') { if (c.arrived() || this.t > 8) this.next(); }
    else if (st === 'investigate') this.updInvestigate(dt);
    else if (st === 'play') this.updPlay(dt);
    else if (st === 'eat') this.updEat(dt);
    else if (st === 'sleep') this.updSleep(dt);
    else if (st === 'flee') { if (c.arrived() || this.t > this.dur) { this.set('idle', rand(1.5, 3)); c.setEmotion('scared', 1.5); c.lookAt(c.x - (this.target?.x - c.x || 0), c.y, 2); } }
    else if (st === 'goto') {
      if (c.arrived(0.04) || this.t > this.dur) { this.set('stay', this.stay || 20); c.setEmotion('happy', 1.2); c.kick(0.9); this.game.onArrived?.(c); }
    }
    else if (st === 'follow') this.updFollow(dt);
    else if (st === 'chase') this.updChase(dt);
    else if (st === 'social') { if (this.t > this.dur) this.set('idle', 2); }
    else if (st === 'use') { if (this.t > this.dur) this.set('idle', 2); }   // driven by uses.js
  }

  updIdle(dt) {
    const c = this.c;
    this.fidgetT -= dt;
    if (this.fidgetT <= 0) {
      this.fidgetT = rand(1.8, 4.5);
      const r = Math.random();
      if (r < 0.35) c.lookAt(c.x + rand(-1, 1), c.y + rand(-0.5, 0.6), rand(1, 2));
      else if (r < 0.5 && this.s.energy > 40) { c.jump(0.28); }
      else if (r < 0.6) c.kick(0.86);
      else if (r < 0.66 && this.s.energy < 45) c.yawn();
      else if (r < 0.72 && !this.menuMode && this.game.speech && chance(0.5)) this.game.onIdleChatter?.(c);
    }
    if (this.t > this.dur) this.next();
  }
  next() {
    const c = this.c, s = this.s;
    // utility scores
    const items = (this.game.world.items || []).filter((i) => !i.dead && !i.held);
    const night = nightness(this.game.dayT || 0.5);
    const scores = {
      idle: 0.8 + (this.traits.playfulness < 0 ? 0.4 : 0),
      wander: 1.1 + this.traits.boldness * 0.3,
      sleep: s.energy < 25 ? 6 : s.energy < 45 ? 0.8 + night * 1.5 : night > 0.8 && s.energy < 70 ? 0.6 : 0,
      chase: (this.menuMode || night > 0.4) && s.energy > 45 ? 0.6 + this.traits.playfulness * 0.4 : 0.1,
      item: 0,
    };
    let best = null, bestS = 0;
    for (const it of items) {
      const tags = it.tags || {};
      let v = 0.3 + s.curiosity / 120;
      if (tags.edible) v += s.hunger / 35;
      if (tags.toy || tags.bouncy) v += 0.6 + this.traits.playfulness * 0.6;
      if (tags.shiny) v += 0.5;
      if (tags.scary) v -= 2;
      v += (this.likeFor(it) || 0) * 1.2;
      v -= dist(c.x, c.y, it.x, it.y) * 0.4;
      if (v > bestS) { bestS = v; best = it; }
    }
    if (best) scores.item = bestS;
    const pickState = Object.entries(scores).reduce((a, b) => (b[1] * rand(0.7, 1.3) > a[1] ? b : a), ['idle', 0])[0];
    if (pickState === 'item' && best) { this.considerItem(best); return; }
    if (pickState === 'sleep') { this.set('sleep', rand(20, 40)); return; }
    if (pickState === 'chase') { this.set('chase', rand(5, 9)); return; }
    if (pickState === 'wander') { this.set('wander', 8); return; }
    this.set('idle', rand(2, 5));
  }
  likeFor(item) { const L = this.c.data.likes; let v = 0, n = 0; for (const [k, on] of Object.entries(item.tags || {})) if (on === true && L[k] !== undefined) { v += L[k]; n++; } return n ? v / n : 0; }
  learnLike(item, delta) { const L = this.c.data.likes; for (const [k, on] of Object.entries(item.tags || {})) if (on === true) L[k] = clamp((L[k] || 0) + delta, -1, 1); }

  updInvestigate(dt) {
    const c = this.c, T = this.target;
    if (T && T.dead) { c.emote('?'); this.game.onItemVanished?.(c, T); this.set('idle', 2); return; }
    if (T && T.x !== undefined && T.kind === 'item') c.moveTo(T.x, T.y + 0.07, 0.22);
    if (c.arrived(0.05) || this.t > this.dur) {
      if (!this.sniffing) { this.sniffing = 1.6; c.lookAt(T ? T.x : c.x, T ? T.y : c.y + 0.1, 2); this.game.audio.sfx('step'); }
      this.sniffing -= dt;
      c.anim.leanExtra = Math.sin(this.t * 14) * 0.08 + 0.12 * Math.sign((T?.x ?? c.x) - c.x || 1);
      if (Math.random() < dt * 3) this.game.particles.spawn('dust', c.x + c.facing * 0.06, c.y + 0.02, 0.06, { vz: 0.05, life: 0.6, size: 0.012 });
      if (this.sniffing <= 0) {
        this.sniffing = 0; c.anim.leanExtra = 0;
        this.add('curiosity', -12);
        if (T && T.kind === 'item') this.game.onInspected?.(c, T);
        this.set('idle', rand(1.5, 3));
      }
    }
  }
  updPlay(dt) {
    const c = this.c, T = this.target;
    if (!T || T.dead) { this.set('idle', 2); return; }
    if (T.carriedBy !== c && dist(c.x, c.y, T.x, T.y) > 0.13) { c.moveTo(T.x + rand(-0.03, 0.03), T.y + 0.06, 0.32); return; }
    if (!this.playStarted) {
      this.playStarted = true; this.add('mood', 6); this.add('bond', 0.5); this.c.data.counters.plays++; this.game.onPlay?.(c, T);
      // a toy with a proper way to play (throw the plane, spin the top, squeak the duck…) gets played with properly
      const U = this.game.uses;
      if (U && !T.rolls && !T.held) { const k = U.kindFor?.(T); if (k && k !== 'carry' && U.start(c, T, { auto: true })) return; }
      if (!T.rolls && T.tags?.size !== 'large') T.carry?.(c, this.dur + 1);   // otherwise pick it up and play with it in her hands
    }
    c.setEmotion('playful', 0.5);
    if (c.z <= 0 && chance(dt * 2.2)) {
      c.jump(rand(0.3, 0.5)); this.game.audio.sfx('giggle', { pitch: c.look.voice });
      if (T.rolls) T.bump?.(rand(-0.3, 0.3), rand(-0.2, 0.2), 0.4);                       // balls get a little kick
      else if (T.carriedBy === c && chance(0.35)) { T.carriedBy = null; T.vz = 0.7; T.vx = rand(-0.05, 0.05); T.vy = 0; this.game.after(0.55, () => { if (!T.dead && this.state === 'play' && this.target === T) T.carry?.(c, this.dur - this.t + 1); }); }   // toss it up and catch it
    }
    if (T.carriedBy === c) { if (c.arrived(0.04) || chance(dt * 0.5)) c.moveTo(rand(-0.55, 0.55), rand(-0.45, 0.45), 0.3); }
    else if (chance(dt * 0.8)) { const a = rand(TAU); c.moveTo(T.x + Math.cos(a) * 0.12, T.y + Math.sin(a) * 0.08, 0.3); }
    if (this.t > this.dur) { this.playStarted = false; if (T.carriedBy === c) T.carriedBy = null; this.learnLike(T, 0.1); this.set('idle', 2); }
  }
  updEat(dt) {
    const c = this.c, T = this.target;
    if (!T || T.dead) { this.eating = 0; this.set('idle', 2); return; }
    if (!this.eating) {
      if (dist(c.x, c.y, T.x, T.y) > 0.11) { c.moveTo(T.x, T.y + 0.07, 0.24); if (this.t > this.dur) this.set('idle', 1); return; }
      this.eating = 2.6; c.stop(); c.setEmotion('eat', 2.8); this.game.audio.sfx('munch'); c.facing = Math.sign(T.x - c.x) || 1; c.anim.munch = 0;
    }
    this.eating -= dt;
    c.state = 'eat';
    if (chance(dt * 6)) this.game.particles.spawn('crumb', T.x + rand(-0.03, 0.03), T.y, 0.05, { vz: 0.2, life: 0.8, gravity: 1, size: 0.02, color: T.color || '#ffc3a0' });
    if (chance(dt * 1.2)) this.game.audio.sfx('munch');
    T.shrink?.(dt / 2.6);
    if (this.eating <= 0) {
      this.eating = 0; c.state = 'idle';
      this.add('hunger', -(T.tags?.size === 'large' ? 45 : 28)); this.add('mood', 6); this.add('energy', 4);
      this.c.data.counters.meals++;
      this.learnLike(T, 0.15);
      this.game.onAte?.(c, T);
      T.remove?.();
      c.setEmotion('happy', 1.5); c.jump(0.3);
      this.set('idle', 2.5);
    }
  }
  updSleep(dt) {
    const c = this.c;
    if (this.t < 1.2) return;   // yawn first
    c.anim.sleeping = true; c.stop();
    this.zzz = (this.zzz || 0) - dt;
    if (this.zzz <= 0) { this.zzz = 1.3; this.game.particles.spawn('zzz', c.x + 0.05, c.y, c.headHeight * 0.8, { vz: 0.09, vx: 0.03, vy: 0, life: 2.4, size: 0.034 }); }
    if (Math.random() < dt * 0.02) this.game.onDream?.(c);
    const night = nightness(this.game.dayT || 0.5);
    if ((this.s.energy > 95 && night < 0.7) || (this.s.energy > 99) || (this.t > this.dur && this.s.energy > 60 && night < 0.5)) {
      c.anim.sleeping = false; c.setEmotion('sleepy', 2); c.yawn(); this.set('idle', 3);
    }
  }
  updFollow(dt) {
    const c = this.c, P = this.game.pointerWorld;
    this.followT -= dt;
    if (P) { const d = dist(c.x, c.y, P.x, P.y); if (d > 0.12) c.moveTo(P.x, P.y + 0.05, 0.34); else c.stop(); c.lookAt(P.x, P.y, 0.5); }
    if (this.followT <= 0) this.set('idle', 2);
  }
  updChase(dt) {
    const c = this.c, ffs = this.game.renderer.fireflies;
    if (!this.ff) this.ff = pick(ffs.slice(0, 12));
    const f = this.ff;
    const fx = clamp(f.x, -0.8, 0.8), fy = clamp(f.y, -0.75, 0.75);
    c.moveTo(fx, fy, 0.3); c.lookAt(fx, fy, 0.5);
    c.setEmotion('playful', 0.5);
    if (dist(c.x, c.y, fx, fy) < 0.12 && c.z <= 0 && chance(dt * 3)) { c.jump(0.55); this.game.audio.sfx('giggle', { pitch: c.look.voice }); }
    if (this.t > this.dur) { this.ff = null; this.set('idle', rand(1.5, 3)); this.add('mood', 3); }
  }
}
