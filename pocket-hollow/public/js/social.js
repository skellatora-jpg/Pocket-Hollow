// Phase 7: the residents notice each other. Every so often two awake, unbusy characters wander
// together and have a small scripted moment: a hello, a game of tag, comparing opinions about an
// item, wondering about the sky, comforting a sad friend, or saying goodnight. Each moment nudges
// their friendship, can spread opinions, and close friends slowly pick up each other's quirks.
import { lineFor, CONVOS } from './dialogue.js';
import { remember, noteItemOpinion } from './memory.js';
import { QUIRK_POOL } from './dialogue-data/index.js';
import { nightness } from './render.js';
import { rand, pick, chance, dist, clamp, weightedPick } from './util.js';

export const FRIEND_LABELS = [[-1, 'not sure yet'], [0.15, 'getting to know each other'], [0.35, 'friends'], [0.6, 'good friends'], [0.82, 'best friends']];
export function friendLabel(score) { let l = FRIEND_LABELS[0][1]; for (const [t, n] of FRIEND_LABELS) if (score >= t) l = n; return l; }

export function relation(a, b) {
  const f = (a.data.friends ||= {});
  const r = (f[b.id] ||= { name: b.name, score: 0.1, meets: 0, last: 0, agree: 0, games: 0 });
  r.name = b.name;
  return r;
}

export class Social {
  constructor(game) {
    this.g = game; this.t = rand(6, 10); this.convo = null; this.bumpT = 0;
  }
  free(c) {
    const b = c.brain;
    if (!b || c.anim.sleeping || c.forcedSleep || c.using || c.hiding || c.busyWith) return false;
    if (!['idle', 'wander'].includes(b.state)) return false;
    if (this.g.speech.sayingFor(c)) return false;
    if (b.followT > 0) return false;
    return true;
  }
  update(dt) {
    const g = this.g;
    if (g.scene !== 'game') { if (this.convo) this.end(true); return; }
    const cs = g.world.characters;
    if (cs.length < 2) return;
    this.bumpT -= dt;
    if (this.bumpT <= 0) this.checkBumps(cs);
    if (this.convo) { try { this.step(dt); } catch (e) { console.warn('social', e); this.end(true); } return; }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = rand(9, 18) / Math.min(2, 0.6 + cs.length * 0.25);
    if (g.chatFocusedRecently?.()) return;
    const free = cs.filter((c) => this.free(c));
    if (free.length < 2) return;
    const a = pick(free);
    const others = free.filter((c) => c !== a);
    // friends seek each other out a little more
    const b = weightedPick(others, (o) => 0.4 + relation(a, o).score + 1 / (0.3 + dist(a.x, a.y, o.x, o.y)) * 0.15);
    this.start(a, b);
  }

  /** Choose what kind of moment this will be. */
  pickKind(a, b) {
    const g = this.g, ra = relation(a, b);
    const night = nightness(g.dayT || 0.5);
    const sa = a.brain.s, sb = b.brain.s;
    const options = [
      ['greet', ra.meets < 2 ? 4 : 0.6],
      ['wonder', 1.1],
      ['opinion', this.topicFor(a) ? 1.3 : 0],
      ['play', night < 0.6 && sa.energy > 45 && sb.energy > 40 ? 0.9 + (a.data.traits?.playfulness || 0) + (b.data.traits?.playfulness || 0) * 0.5 : 0],
      ['comfort', sb.mood < 42 ? 5 : 0],
      ['goodnight', night > 0.6 && (sa.energy < 55 || sb.energy < 55) ? 3 : 0],
      // phase 19: a whole little scripted conversation from the dialogue library
      ['script', CONVOS.length && ra.meets >= 1 ? 1.6 : 0],
    ];
    return weightedPick(options.filter((o) => o[1] > 0), (o) => o[1])[0];
  }
  topicFor(a) {
    const live = (this.g.world.items || []).filter((i) => !i.dead);
    if (live.length && chance(0.6)) return pick(live).name;
    const ops = Object.entries(a.data.itemOpinions || {}).filter(([, o]) => Math.abs(o.score) > 0.15);
    return ops.length ? pick(ops)[0] : null;
  }

  start(a, b, kind = null) {
    if (a.busyWith || b.busyWith) return;   // never pull someone off a job (fishing, an errand…)
    kind = kind || this.pickKind(a, b);
    const side = a.x < b.x ? -1 : 1;
    const spot = { x: clamp(b.x + side * 0.14, -0.8, 0.8), y: b.y + rand(-0.02, 0.02) };
    a.brain.set('social', 20, spot);
    b.brain.set('social', 20, null); b.stop?.();
    b.lookAt(a.x, a.y, 3);
    this.convo = { a, b, kind, phase: 'approach', t: 0, topic: kind === 'opinion' ? this.topicFor(a) : null };
    return this.convo;
  }
  /** Tests/dev: force a moment between the first two characters. */
  force(kind) { const cs = this.g.world.characters; if (cs.length < 2) return null; if (this.convo) this.end(true); return this.start(cs[0], cs[1], kind); }

  say(c, pool, other, extra = {}) {
    const g = this.g;
    const env = { ...g.chat.env(c), otherCharacter: other.name, noExtras: true, ...extra };
    const r = lineFor(c, pool, env);
    g.speech.say(c, r.text, r.emotion || 'content', { hold: 2 });
    g.chat.pushLog?.(c.name, r.text);
    if (r.emotion) c.setEmotion(r.emotion, 2);
    c.lookAt(other.x, other.y, 3);
    return r;
  }

  step(dt) {
    const C = this.convo, { a, b } = C, g = this.g;
    C.t += dt;
    if (!g.world.characters.includes(a) || !g.world.characters.includes(b) || a.anim.sleeping && C.kind !== 'goodnight') return this.end(true);
    // one of them started using something (a bed, a book, a flute…): let them get on with it
    if ([a, b].some((c) => c.using && c.brain?.state === 'use')) return this.end(true);
    // the player interrupted (picked one up to pet, or asked them to do something)
    if (a.brain.state !== 'social' || b.brain.state !== 'social') { if (C.phase !== 'after') return this.end(true); }
    if (C.phase === 'approach') {
      b.lookAt(a.x, a.y, 1);
      if (a.arrived?.(0.05) || C.t > 4.5 || dist(a.x, a.y, b.x, b.y) < 0.17) {
        a.stop?.(); a.lookAt(b.x, b.y, 4); b.lookAt(a.x, a.y, 4);
        C.phase = 'talk'; C.t = 0; C.line = 0;
      }
      return;
    }
    if (C.phase === 'talk') { if (C.kind === 'script') this.scriptTalk(C); else this.talk(C); return; }
    if (C.phase === 'play') { this.playStep(C, dt); return; }
    if (C.phase === 'after' && C.t > 0.6) this.end(false);
  }

  /** The scripted exchange, one line every ~2.2s. */
  talk(C) {
    const { a, b, kind } = C, g = this.g;
    const beats = [0, 2.3, 4.6];
    if (C.line >= beats.length || C.t < beats[C.line]) return;
    const n = C.line++;
    const ra = relation(a, b), rb = relation(b, a);
    switch (kind) {
      case 'greet':
        if (n === 0) { this.say(a, 'chat_greet', b); g.chat.act(a, 'wave'); a.kick?.(0.9); }
        else if (n === 1) { this.say(b, 'chat_greet_reply', a); b.jump(0.3); }
        else this.finish(C, 0.05);
        break;
      case 'wonder':
        if (n === 0) { this.say(a, 'chat_wonder', b); a.setEmotion('thinking', 2); }
        else if (n === 1) this.say(b, 'chat_wonder_reply', a);
        else this.finish(C, 0.04);
        break;
      case 'opinion': {
        const item = C.topic || 'moss';
        const said = item === 'moss' ? item : 'the ' + item;
        if (n === 0) this.say(a, 'chat_opinion_ask', b, { itemName: said });
        else if (n === 1) {
          const ob = b.data.itemOpinions?.[item]?.score ?? (rand(-0.3, 0.6) + rb.score * 0.3);
          C.bLikes = ob > 0;
          this.say(b, C.bLikes ? 'chat_opinion_yes' : 'chat_opinion_no', a, { itemName: said });
        } else {
          const oa = a.data.itemOpinions?.[item]?.score ?? 0.3;
          const agree = (oa > 0) === C.bLikes;
          this.say(a, agree ? 'chat_agree' : 'chat_disagree', b, { itemName: said });
          // opinions are a little contagious between friends
          noteItemOpinion(b, item, oa > 0 ? 0.25 + ra.score * 0.3 : -0.2);
          noteItemOpinion(a, item, C.bLikes ? 0.1 : -0.05);
          if (agree) { ra.agree++; rb.agree++; a.emote('♥', '#ffb3c7'); }
          if (agree && C.bLikes) for (const [x, y] of [[a, b], [b, a]]) remember(x, { what: `${y.name} and i both like the ${item}`, clause: `${y.name} and i both like the ${item}`, kind: 'social', valence: 0.5, item });
          this.finish(C, agree ? 0.07 : 0.015);
        }
        break;
      }
      case 'play':
        if (n === 0) this.say(a, 'chat_play', b);
        else if (n === 1) { this.say(b, 'chat_play_reply', a); C.phase = 'play'; C.t = 0; C.dur = rand(5, 8); a.brain.s.energy -= 4; b.brain.s.energy -= 4; }
        break;
      case 'comfort':
        if (n === 0) { this.say(a, 'chat_comfort', b); g.chat.act(a, 'comfort'); }
        else if (n === 1) { this.say(b, 'chat_comforted', a); b.brain.add('mood', 14); b.brain.add('bond', 0); g.chat.act(b, 'blush'); }
        else { remember(b, { what: `${a.name} cheered me up`, clause: `${a.name} cheered me up when i was sad`, kind: 'social', valence: 0.8 }); this.finish(C, 0.1); }
        break;
      case 'goodnight':
        if (n === 0) this.say(a, 'chat_goodnight', b);
        else if (n === 1) this.say(b, 'chat_goodnight', a);
        else { this.finish(C, 0.04); for (const c of [a, b]) if (c.brain.s.energy < 70) c.brain.set('sleep', rand(20, 40)); }
        break;
      default: this.finish(C, 0.02);
    }
  }
  /** Which relationship states fit this pair, for picking a scripted exchange. */
  relsFor(a, b) {
    const ra = relation(a, b), rb = relation(b, a), out = ['any'];
    if (ra.score > 0.3) out.push('friends', 'friends');
    if ((ra.rival || 0) > 0.2 || (rb.rival || 0) > 0.2 || (ra.games || 0) > 3) out.push('rivals');
    if ((ra.crush || 0) > 0) out.push('crush', 'crush');
    const playful = (a.data.traits?.playfulness || 0) > 0.15 || ['mischievous', 'goofy', 'chaotic'].includes(a.data.speech?.arch);
    if (ra.score > 0.2 && playful) out.push('tease');
    const lv = (c) => c.data.growth?.lv || 1;
    if (lv(a) >= lv(b) + 2 || ['scholarly', 'noble'].includes(a.data.speech?.arch) || (ra.meets > 6 && chance(0.25))) out.push('mentor');
    return out;
  }
  pickScript(a, b) {
    const rels = this.relsFor(a, b);
    const recent = (this.g.save.data.recentConvos ||= []);
    const recentSet = new Set(recent);
    let cands = CONVOS.filter((cv) => rels.includes(cv.rel) && !recentSet.has(cv.id) && this.scriptSlotsOk(cv));
    if (!cands.length) cands = CONVOS.filter((cv) => rels.includes(cv.rel) && this.scriptSlotsOk(cv));
    if (!cands.length) return null;
    const pref = cands.filter((cv) => cv.rel !== 'any');
    const cv = pick(pref.length && chance(0.7) ? pref : cands);
    recent.push(cv.id); while (recent.length > 300) recent.shift();
    return cv;
  }
  scriptSlotsOk(cv) {
    const need = new Set(cv.lines.flatMap((l) => [...l.text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    if (need.has('itemName') && !(this.g.world.items || []).some((i) => !i.dead)) return false;
    if (need.has('playerName') && !this.g.save.data.player?.name) return false;
    return true;
  }
  fillScript(text, a, b) {
    const g = this.g, env = g.chat.env(a);
    const items = (g.world.items || []).filter((i) => !i.dead);
    const map = { A: a.name, B: b.name, playerName: g.save.data.player?.name || 'you', itemName: items.length ? items[items.length - 1].name : 'thing',
      weather: { clear: 'sunshine', rain: 'rain', snow: 'snow', mist: 'mist', petals: 'petals', leaves: 'leaves' }[env.weather] || 'weather',
      timeOfDay: { morning: 'morning', day: 'afternoon', evening: 'evening', night: 'night' }[env.time] || 'day', season: env.season || 'spring' };
    return text.replace(/\{(\w+)\}/g, (m, k) => map[k] ?? m);
  }
  /** Play a library exchange: A and B take turns, one line every ~2.4s. */
  scriptTalk(C) {
    const g = this.g;
    if (!C.script) { C.script = this.pickScript(C.a, C.b); if (!C.script) { C.kind = 'wonder'; return this.talk(C); } C.beat = 0; }
    const lines = C.script.lines;
    if (C.line >= lines.length) { if (C.t > C.beat + 1.2) { this.lastScript = C.script.id; this.finish(C, C.script.rel === 'rivals' ? 0.02 : 0.05); } return; }
    if (C.t < C.beat) return;
    const L = lines[C.line++];
    const who = L.who === 'B' ? C.b : C.a, other = who === C.a ? C.b : C.a;
    const text = this.fillScript(L.text, C.a, C.b);
    g.speech.say(who, text, L.emotion || 'content', { hold: 2 });
    g.chat.pushLog?.(who.name, text);
    if (L.emotion) who.setEmotion(L.emotion, 2);
    who.lookAt(other.x, other.y, 3);
    C.beat = C.t + Math.min(3.6, 1.6 + text.length * 0.03);
  }
  playStep(C, dt) {
    const { a, b } = C, g = this.g;
    // a runs off, b gives chase; when caught they swap
    C.runT = (C.runT || 0) - dt;
    if (C.runT <= 0 || a.arrived?.(0.05)) { C.runT = rand(1, 1.8); const ang = rand(Math.PI * 2), r = rand(0.25, 0.65); a.moveTo(Math.cos(ang) * r, Math.sin(ang) * r * 0.85, 0.42); }
    b.moveTo(a.x, a.y, 0.4);
    for (const c of [a, b]) { c.setEmotion('playful', 0.5); if (c.z <= 0 && chance(dt * 1.2)) c.jump(rand(0.25, 0.4)); }
    if (dist(a.x, a.y, b.x, b.y) < 0.07 && C.t > 1.2) {     // tag!
      g.audio.sfx('giggle', { pitch: b.look.voice }); b.emote('!', '#ffe39b');
      C.a = b; C.b = a; C.runT = 0; C.t = Math.min(C.t, C.dur - 2.5);
      C.tags = (C.tags || 0) + 1;
    }
    if (C.t > C.dur) {
      a.stop(); b.stop(); a.lookAt(b.x, b.y, 2); b.lookAt(a.x, a.y, 2);
      g.audio.sfx('giggle', { pitch: a.look.voice });
      relation(a, b).games++; relation(b, a).games++;
      for (const [x, y] of [[a, b], [b, a]]) remember(x, { what: `${y.name} and i played tag`, clause: `${y.name} and i played tag`, kind: 'social', valence: 0.6, activity: 'tag' });
      this.finish(C, 0.07);
    }
  }

  /** Wrap up: friendship, memories, maybe quirk sharing. */
  finish(C, gain) {
    const { a, b } = C;
    const ra = relation(a, b), rb = relation(b, a);
    const first = ra.meets === 0;
    for (const r of [ra, rb]) { r.score = clamp(r.score + gain * (1 - r.score * 0.5), -1, 1); r.meets++; r.last = Date.now(); }
    if (first) for (const [x, y] of [[a, b], [b, a]]) remember(x, { what: `i met ${y.name}`, clause: `i met ${y.name}`, kind: 'social', valence: 0.5 });
    a.brain.add('mood', 3); b.brain.add('mood', 3);
    this.maybeShareQuirk(a, b, ra); this.maybeShareQuirk(b, a, rb);
    this.maybeAnnounce(a, b, ra);
    C.phase = 'after'; C.t = 0;
  }
  maybeShareQuirk(a, b, r) {
    if (r.score < 0.4 || r.meets < 3 || !chance(0.12 + r.score * 0.15)) return;
    const sa = a.data.speech, sb = b.data.speech; if (!sa?.quirks || !sb?.quirks) return;
    const theirs = sb.quirks.slice(0, 10).filter((q) => !sa.quirks.slice(0, 15).includes(q));
    if (!theirs.length) return;
    const q = pick(theirs);
    sa.quirks = [q, ...sa.quirks.filter((x) => x !== q)].slice(0, 45);
    const qt = QUIRK_POOL[q]?.text || '';
    (a.data.caughtFrom ||= []).push({ from: b.name, text: qt, when: Date.now() });
    if (a.data.caughtFrom.length > 12) a.data.caughtFrom.shift();
    remember(a, { what: `picked up a habit from ${b.name}`, clause: `i started saying "${qt}" because of ${b.name}`, kind: 'social', valence: 0.3 });
    if (qt) this.g.ui.toast(`${a.name} picked up “${qt}” from ${b.name} 💬`);
  }
  maybeAnnounce(a, b, r) {
    const label = friendLabel(r.score);
    if (r.label && r.label !== label && r.score > (r.lastScore ?? 0)) this.g.ui.toast(`${a.name} & ${b.name} are ${label} now 💞`);
    r.label = label; r.lastScore = r.score;
    const rb = relation(b, a); rb.label = friendLabel(rb.score); rb.lastScore = rb.score;
  }
  end(interrupted) {
    const C = this.convo; this.convo = null; if (!C) return;
    this.log = [...(this.log || []).slice(-9), `${C.kind}:${C.phase}:${interrupted ? 'cut' : 'ok'}:${C.a.brain?.state}/${C.b.brain?.state}:${C.t.toFixed(1)}`];
    for (const c of [C.a, C.b]) if (c.brain?.state === 'social') c.brain.set('idle', rand(1.5, 3));
    this.t = rand(8, 14);
    void interrupted;
  }

  /** Two walkers bump into each other: a little "oof". */
  checkBumps(cs) {
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j];
      if (a.anim.sleeping || b.anim.sleeping || this.convo?.a === a || this.convo?.b === a) continue;
      const moving = Math.hypot(a.vx, a.vy) > 0.08 || Math.hypot(b.vx, b.vy) > 0.08;
      if (moving && dist(a.x, a.y, b.x, b.y) < 0.13 && !this.g.speech.sayingFor(a) && chance(0.35)) {
        this.bumpT = rand(25, 45);
        this.say(a, 'chat_bump', b); a.kick?.(0.85); b.kick?.(0.85); b.lookAt(a.x, a.y, 2);
        return;
      }
    }
    this.bumpT = 1;
  }
}
