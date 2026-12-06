// Pocket Hollow — how witches really use things (object behaviour philosophy). Each kind gets its own body
// language (poses.js), its own rhythm and sounds, needs it satisfies, and a social side that other friends join:
//   bed      walk over, climb in, lie down under the blanket, sleep and dream, wake with a big stretch;
//            tired friends head for a bed on their own
//   book     sit, hold it open, turn the pages (rustle), react, learn something (spellbooks teach magic)
//   music    each instrument has its own hold (flute to the lips, guitar across the tummy, drums, keys…),
//            notes follow a little phrase, beginners hit wrong notes, practice makes them better,
//            friends wander over, sit and sway, and clap at the end
//   skip     turn the rope, hop on the beat, count out loud, trip and laugh, chase a personal best;
//            friends cheer and sometimes take the next turn
//   swing    sit on the seat, pump to go higher, bold friends go higher, a friend may come and push
//   rock     rock gently, get drowsy
//   chair    walk up, turn round, hop onto the seat, then swing feet / lean back / look about / doze,
//            and chat with a friend sitting nearby
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { W } from './render.js';
import { walkRegion } from './world.js';
import { rand, pick, chance, clamp, dist } from './util.js';
import { KINDS2, beginAct2, tickAct2, stopAct2 } from './use-acts2.js';
import { KINDS3, beginAct3, tickAct3 } from './use-acts3.js';

const TAU = Math.PI * 2;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const HELD = new Set(['flute', 'recorder', 'trumpet', 'violin', 'strum', 'sing']);

export function musicStyle(name) {
  const n = String(name || '').toLowerCase();
  if (/flute|piccolo|whistle|pipe/.test(n)) return 'flute';
  if (/recorder|clarinet|oboe/.test(n)) return 'recorder';
  if (/trumpet|horn|trombone|tuba|saxophone|bugle/.test(n)) return 'trumpet';
  if (/violin|fiddle|cello/.test(n)) return 'violin';
  if (/guitar|ukulele|uke|banjo|lute|mandolin/.test(n)) return 'strum';
  if (/drum|bongo/.test(n)) return 'drum';
  if (/piano|keyboard|xylophone|keys|glockenspiel|harp/.test(n)) return 'keys';
  if (/tambourine|maracas|bell|triangle|shaker/.test(n)) return 'shake';
  if (/microphone|\bmic\b/.test(n)) return 'sing';
  return 'listen';    // music box, radio: she sits and listens to it
}
const camA = (g, x, y) => { const p = g.renderer.camera.position; return Math.atan2(p.x - x * W, p.z - y * W); };
const sayPool = (U, c, pool, it, extra = {}) => { try { const r = lineFor(c, pool, { ...U.g.chat.env(c), itemName: it?.name || 'thing', noExtras: true, ...extra }); if (r?.text && !U.g.speech.sayingFor(c)) { U.g.speech.say(c, r.text, r.emotion || 'happy', { hold: 2 }); U.g.chat.pushLog?.(c.name, r.text); } } catch (e) { console.warn(e); } };
const free = (g, o) => { try { return g.social ? g.social.free(o) : ['idle', 'wander'].includes(o.brain?.state); } catch { return false; } };
const near = (g, c, r) => g.world.characters.filter((o) => o !== c && !o.using && !o.anim.sleeping && o.brain && free(g, o) && dist(o.x, o.y, c.x, c.y) < r && walkRegion(o.x, o.y) === walkRegion(c.x, c.y));

/** A short pose that clears itself (waking stretch, clapping…). */
export function briefPose(g, c, pose, secs) {
  c.pose = pose; const tok = pose;
  g.after(secs, () => { if (c.pose === tok) c.pose = null; });
}

// ---------------------------------------------------------------- watchers (listeners, cheerers, pushers)
function recruit(U, st, max, r, role) {
  const g = U.g; st.watch ||= [];
  for (const o of near(g, st.c, r).slice(0, Math.max(0, max - st.watch.length))) {
    if (!chance(o.data.traits?.playfulness > 0 ? 0.8 : 0.6)) continue;
    const a = camA(g, st.c.x, st.c.y) + (st.watch.length % 2 ? -1 : 1) * rand(0.55, 1.1), R = role === 'push' ? 0 : rand(0.15, 0.2);
    const spot = role === 'push' ? st.pushSpot : { x: st.c.x + Math.sin(a) * R, y: st.c.y + Math.cos(a) * R };
    if (!spot) continue;
    o.brain.set('social', st.dur + 8, spot);
    st.watch.push({ c: o, spot, role, at: false, said: false });
  }
}
function tickWatchers(U, st, dt) {
  const g = U.g, c = st.c;
  st.watch = (st.watch || []).filter((w) => {
    const o = w.c;
    if (o.brain?.state !== 'social' || !g.world.characters.includes(o)) { if (o.pose && o.poseBy === 'watch') o.pose = null; o.anim.sitting = false; return false; }
    if (!w.at) { if (dist(o.x, o.y, w.spot.x, w.spot.y) < 0.035 || o.arrived(0.03)) { w.at = true; o.stop(); if (w.role === 'listen') { o.anim.sitting = true; o.pose = { kind: 'listen', tempo: st.style === 'drum' ? 4.5 : rand(1.8, 2.8) }; o.poseBy = 'watch'; } } return true; }
    o.lookAt(c.x, c.y, 0.5);
    if (w.role === 'listen') {
      o.brain.add?.('mood', dt * 1.2);
      if (chance(dt * 0.25)) g.particles.spawn('heart', o.x, o.y, o.headHeight * 0.9, { vz: 0.15, life: 1.2, size: 0.022 });
      if (!w.said && st.t > 4 && chance(dt * 0.4)) { w.said = true; sayPool(U, o, 'use_listen', st.it, { otherCharacter: c.name }); }
    } else if (w.role === 'cheer') {
      if (chance(dt * 0.5)) { o.armTarget = 1; g.after(0.5, () => { o.armTarget = 0; }); o.kick(1.08); }
      if (!w.said && st.t > 3 && chance(dt * 0.5)) { w.said = true; sayPool(U, o, 'use_skip_cheer', st.it, { otherCharacter: c.name }); }
    } else if (w.role === 'push') {
      // push as the seat comes back to her, then step back
      const k = Math.max(0, -Math.sin(st.ph || 0)) ** 6;
      o.pose = { kind: 'push', k }; o.poseBy = 'watch';
      if (k > 0.9 && !w.pushing) { w.pushing = true; st.pushed = (st.pushed || 0) + 1; g.audio.sfx('whoosh', { pitch: 1.3, vol: 0.35 }); } else if (k < 0.3) w.pushing = false;
      if (!w.said && st.pushed >= 1) { w.said = true; sayPool(U, o, 'use_push', st.it, { otherCharacter: c.name }); }
    }
    return true;
  });
}
function releaseWatchers(U, st, clap) {
  const g = U.g;
  for (const w of st.watch || []) {
    const o = w.c; if (o.poseBy === 'watch') o.pose = null; o.anim.sitting = false;
    if (o.brain?.state === 'social') o.brain.set('idle', rand(1.5, 3));
    if (clap && w.at) { o.emote('👏'); o.setEmotion('joy', 1.5); o.kick(1.1); }
    if (w.role === 'cheer' && w.at && chance(0.45) && !st.it.dead) g.after(rand(1.2, 2.2), () => { if (!o.using && !st.it.dead && !U.busy(st.it)) U.start(o, st.it, { auto: true }); });   // "my turn!"
  }
  st.watch = [];
}

// ---------------------------------------------------------------- begin
export function beginAct(U, st) {
  const { c, it, u } = st, g = U.g;
  if (KINDS2.has(u.kind)) return beginAct2(U, st);
  if (KINDS3.has(u.kind)) return beginAct3(U, st);
  switch (u.kind) {
    case 'sleep': {
      // climb in, lie down, tuck in
      st.sub = 'climb'; c.anim.sitting = true;
      const ud = it.model?.userData || {}, side = chance(0.5);
      c.ground = Math.max(0.01, ud.seatH ? ud.seatH * it.unit / W + 0.004 : it.h * (/hammock|sleeping bag|nest/.test(it.name) ? 0.42 : 0.62));
      if (ud.pillow) { it.spin = camA(g, it.x, it.y) + (side ? -1 : 1) * Math.PI / 2 - Math.PI / 2; it.vspin = 0; c.x = it.x; c.y = it.y; }   // line the bed up with how she'll lie
      g.after(0.7, () => { if (c.using !== st) return; c.x = it.x; c.y = it.y; c.pose = { kind: 'lie', col: it.color || '#c9b0f0', side, prop: ud.pillow ? 'bed-np' : 'bed' }; c.poseBy = 'use'; c.forcedSleep = true; c.anim.sleeping = true; st.sub = 'sleep'; g.audio.sfx('pop', { pitch: 0.7, vol: 0.4 }); });
      if (st.tired && chance(0.7)) sayPool(U, c, 'use_bed_tired', it);
      return true;
    }
    case 'read':
      it.hidden = true; c.anim.sitting = true;
      c.pose = { kind: 'read', col: it.color || '#5b6fd6', flip: 0 }; c.poseBy = 'use';
      st.pageT = rand(2.2, 3.5); st.flipT = -1;
      g.audio.sfx('page', { pitch: rand(0.9, 1.1) });
      return true;
    case 'music': {
      const style = st.style = musicStyle(it.name);
      const k = (c.data.music ||= {}); st.skill = k[style] ?? (c.data.hobby === 'music' ? 0.35 : 0.12);
      if (HELD.has(style)) { it.carry(c, st.dur + 3); it.hidden = true; }
      else if (style === 'shake') it.carry(c, st.dur + 3);
      if (style === 'listen') c.anim.sitting = true;
      if (style === 'strum' && chance(0.5)) c.anim.sitting = true;
      c.pose = { kind: style, col: it.color, swell: 0 }; c.poseBy = 'use';
      st.phrase = Array.from({ length: 8 }, (_, i) => clamp(3 + Math.round(Math.sin(i * 1.3 + rand(6)) * 3), 0, 7)); st.n = 0;
      return true;
    }
    case 'skip': {
      it.carry(c, st.dur + 3); it.hidden = true; c.stop();
      st.skill = c.data.skipSkill ?? 0.2; st.count = 0; st.best = c.data.skipBest || 0;
      st.period = 0.66 - st.skill * 0.12;
      c.pose = { kind: 'skip', col: it.color || '#ff8fae', ph: Math.PI }; c.poseBy = 'use';
      return true;
    }
    case 'swing': {
      // turn the swing side-on to the camera so the arc reads, then sit on the seat
      it.spin = camA(g, it.x, it.y) + (chance(0.5) ? 1 : -1) * Math.PI / 2; it.vspin = 0;
      const f = it.unit / W; st.sw = { piv: 1.68 * f, L: 1.2 * f, seat: 0.51 * f, dx: Math.sin(it.spin), dy: Math.cos(it.spin) };
      const t = c.data.traits || {};
      st.A = 0.05; st.Awant = clamp(0.32 + (t.boldness || 0) * 0.18 + (t.playfulness || 0) * 0.12 + rand(-0.05, 0.08), 0.18, 0.62); st.ph = 0;
      c.anim.sitting = true; c.pose = { kind: 'swing', yaw: it.spin, a: 0, v: 0 }; c.poseBy = 'use';
      st.pushSpot = { x: it.x - st.sw.dx * (st.sw.L * 0.75 + 0.07), y: it.y - st.sw.dy * (st.sw.L * 0.75 + 0.07) };
      return true;
    }
    case 'rock':
      c.pose = { kind: 'rock', a: 0 }; c.poseBy = 'use'; st.rate = /horse/.test(it.name) ? 2.8 : 1.8;
      return true;
    case 'sit': {
      // she arrived in front of the seat: turn round, then hop up onto it
      st.sub = 'turn'; st.subT = 0; c.stop();
      const a = camA(g, it.x, it.y); c.lookAt(c.x + Math.sin(a), c.y + Math.cos(a), 1);
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- tick
export function tickAct(U, st, dt) {
  const { c, it, u } = st, g = U.g, P = g.particles;
  if (KINDS2.has(u.kind)) return tickAct2(U, st, dt);
  if (KINDS3.has(u.kind)) return tickAct3(U, st, dt);
  st.beat -= dt;
  const every = (s) => { if (st.beat <= 0) { st.beat = s; return true; } return false; };
  switch (u.kind) {
    case 'sleep': {
      if (st.sub !== 'sleep') return true;
      c.brain?.add?.('energy', dt * 1.4); c.brain?.add?.('mood', dt * 0.2);
      st.zzz = (st.zzz || 0) - dt;
      if (st.zzz <= 0) { st.zzz = 1.4; P.spawn('zzz', c.x + 0.05, c.y, c.z + 0.06, { vz: 0.09, vx: 0.03, vy: 0, life: 2.4, size: 0.034 }); }
      if (chance(dt * 0.035)) g.onDream?.(c);
      if (st.t > 10 && (c.brain?.s?.energy ?? 100) > 96) st.dur = Math.min(st.dur, st.t + 0.5);   // slept enough
      return true;
    }
    case 'read': {
      const po = c.pose;
      if (st.flipT >= 0) { st.flipT += dt; if (po) po.flip = Math.min(1, st.flipT / 0.45); if (st.flipT > 0.5) { st.flipT = -1; if (po) po.flip = 0; } }
      else if ((st.pageT -= dt) <= 0) { st.pageT = rand(2.4, 4.2); st.flipT = 0; g.audio.sfx('page', { pitch: rand(0.85, 1.2), vol: 0.5 }); st.pages = (st.pages || 0) + 1; }
      c.setEmotion(st.t % 7 < 5 ? 'thinking' : pick(['surprised', 'happy', 'content']), 0.4);
      if (every(5.5) && chance(0.5)) c.emote(pick(['!', '…', '✨', '?']), '#fff1dc');
      c.brain?.add?.('energy', dt * 0.25);
      if (!st.learned && st.t > 7) {
        st.learned = true;
        c.data.booksRead = (c.data.booksRead || 0) + 1;
        c.brain?.add?.('curiosity', -18); c.brain?.add?.('mood', 5);
        if (/spell|magic|grimoire|tome|wizard|witch/.test(it.name) && g.magic) {
          try { const D = g.magic.md(c), ks = Object.keys(D.aff), k = pick(ks); D.aff[k] = clamp(D.aff[k] + 0.03, 0, 1); D.mana = Math.min(g.magic.maxMana(c), (D.mana || 0) + 20); g.growth?.xp?.(c, 4, 'read'); P.burst('sparkle', c.x, c.y, c.headHeight, 10, { color: '#c9b8ff' }); } catch (e) { console.warn(e); }
        } else { try { g.growth?.xp?.(c, 2, 'read'); } catch { /* fine */ } }
        if (chance(0.6)) sayPool(U, c, 'use_read_learn', it);
        if (c.data.booksRead === 1 || chance(0.3)) remember(c, { what: `read:${it.name}`, clause: `i read the ${it.name} and learned something`, kind: 'item', valence: 0.6, item: it.name, activity: `reading the ${it.name}` });
      }
      return true;
    }
    case 'music': return tickMusic(U, st, dt, every);
    case 'skip': return tickSkip(U, st, dt);
    case 'swing': return tickSwing(U, st, dt);
    case 'rock': {
      const drowsy = st.t > 8 && (c.brain?.s?.energy ?? 70) < 50;
      const a = Math.sin(st.t * st.rate * (drowsy ? 0.6 : 1)) * (/horse/.test(it.name) ? 0.22 : 0.16);
      it.tilt = a; if (c.pose) c.pose.a = a;
      if (Math.sign(a) !== Math.sign(st.lastA || 0)) g.audio.sfx('squeak', { pitch: rand(0.45, 0.55), vol: 0.12 });
      st.lastA = a;
      c.brain?.add?.('energy', dt * 0.5); c.brain?.add?.('mood', dt * 0.3);
      if (drowsy && !st.dozed) { st.dozed = true; c.setEmotion('sleepy', 4); c.emote('💤'); }
      if (chance(dt * 0.08)) c.setEmotion(drowsy ? 'sleepy' : 'content', 2);
      return true;
    }
    case 'sit': return tickSit(U, st, dt);
  }
  return false;
}

function tickMusic(U, st, dt, every) {
  const { c, it } = st, g = U.g, P = g.particles, style = st.style, po = c.pose;
  if (!HELD.has(style) && style !== 'shake') {
    if (dist(c.x, c.y, it.x, it.y) > 0.13) c.moveTo(it.x + 0.07, it.y + 0.04, 0.2);
    else { c.stop(); c.lookAt(it.x, it.y, 0.5); }
  }
  if (po) po.swell = 0.5 + Math.sin(st.t * 1.3) * 0.5;
  const drum = style === 'drum' || style === 'shake';
  if (style !== 'listen' && every(drum ? 0.3 : style === 'strum' ? 0.36 : 0.44)) {
    const k = (c.data.music ||= {});
    const miss = chance((1 - st.skill) * 0.22);
    const i = st.phrase[st.n++ % 8], nt = 64 + PENTA[i] + (/flute|recorder|keys|violin/.test(style) ? 12 : 0) + (miss ? 1 : 0);
    if (st.n % 8 === 0 && chance(0.5)) st.phrase[Math.floor(rand(8))] = clamp(st.phrase[Math.floor(rand(8))] + pick([-1, 1]), 0, 7);   // vary the tune
    g.audio.instrument(it.name || style, nt, { vol: miss ? 0.8 : 1, miss, step: st.n });
    const mouth = ['flute', 'recorder', 'trumpet', 'sing'].includes(style);
    const ox = mouth ? c.x + Math.sin(st.t) * 0.02 : it.x + rand(-0.04, 0.04), oz = mouth ? c.z + c.headHeight * 0.72 : it.z + it.h;
    P.spawn('note', ox, mouth ? c.y + 0.02 : it.y, oz, { text: miss ? '?' : pick(['♪', '♫', '♬']), vz: 0.15, color: miss ? '#cfe4ff' : pick(['#ffe39b', '#ffb3c7', '#9fe3c8', '#c9b8ff']), life: 1.3, size: 0.05 });
    if (!HELD.has(style)) it.squash = 0.2;
    if (miss) { c.setEmotion('shy', 1); c.kick(0.92); if (!st.missSaid && chance(0.4)) { st.missSaid = true; sayPool(U, c, 'use_music_miss', it); } }
    else c.setEmotion(pick(['happy', 'content', 'joy']), 0.6);
    k[style] = Math.min(1, st.skill + 0.0006); st.skill = k[style];   // practice makes better
  }
  if (style === 'listen') { c.setEmotion('content', 0.5); if (every(1.1)) P.spawn('note', it.x, it.y, it.z + it.h, { text: pick(['♪', '♫']), vz: 0.12, color: '#ffe39b', life: 1.3, size: 0.045 }); }
  c.brain?.add?.('mood', dt * 0.6);
  // friends drift over to listen (drums get them dancing instead)
  if (st.t > 1.5 && st.t >= (st.callT || 0) && st.t < st.dur - 3) {
    st.callT = st.t + 5;   // friends nearby wander over every so often while the music lasts
    if (style === 'drum') { for (const o of near(g, c, 0.8)) if (chance(0.6)) o.dance(Math.min(6, st.dur - st.t)); }
    else if ((st.watch?.length || 0) < 2) recruit(U, st, 2, 1.4, 'listen');
  }
  tickWatchers(U, st, dt);
  return true;
}

function tickSkip(U, st, dt) {
  const { c, it } = st, g = U.g, P = g.particles, po = c.pose; if (!po) return true;
  c.stop();
  if (st.tangle > 0) {
    st.tangle -= dt;
    if (st.tangle <= 0) { po.tangled = false; po.ph = Math.PI; st.count = 0; st.period = 0.66 - st.skill * 0.12; }
    return true;
  }
  const prev = po.ph % TAU;
  po.ph += dt * TAU / st.period;
  const cur = po.ph % TAU, jumpAt = TAU - 0.75;
  if (prev < jumpAt && cur >= jumpAt) {
    const tired = (c.brain?.s?.energy ?? 70) < 30, speedy = (0.66 - st.period) * 2;
    if (chance(0.03 + (1 - st.skill) * 0.1 + (tired ? 0.08 : 0) + speedy)) {
      // caught a foot
      po.tangled = true; st.tangle = 1.4; c.kick(0.8); c.setEmotion(pick(['surprised', 'shy']), 1.4); c.emote('!');
      g.audio.sfx('giggle', { pitch: c.look.voice }); if (chance(0.65)) sayPool(U, c, 'use_skip_trip', it);
      if (st.count > st.best && st.count >= 6) { st.best = c.data.skipBest = st.count; g.after(1.5, () => { if (!g.speech.sayingFor(c)) g.speech.say(c, pick([`${st.count}! that's my best ever!`, `new record! ${st.count}!`, `${st.count} skips! write it down!`]), 'joy'); }); P.burst('sparkle', c.x, c.y, c.headHeight, 14, { color: '#ffe39b' }); }
      return true;
    }
    if (c.z <= (c.ground || 0) + 0.002) { c.vz = 0.36; c.kick(1.1); }
    g.audio.sfx('whoosh', { pitch: 1.7, vol: 0.18 });
    st.count++;
    if (st.count % 5 === 0) { P.spawn('note', c.x + 0.03, c.y, c.headHeight + 0.03, { text: String(st.count), vz: 0.14, color: '#ffe39b', life: 1.1, size: 0.05 }); c.setEmotion('joy', 1); }
    if (st.count === 3 && chance(0.4)) sayPool(U, c, 'use_skip', it);
    if (st.count % 10 === 0) st.period = Math.max(0.42, st.period - 0.03);   // speeding up as she gets going
    c.data.skipSkill = st.skill = Math.min(1, st.skill + 0.002);
    c.brain?.add?.('energy', -0.15); c.brain?.add?.('mood', 0.2);
  }
  if (st.t > 2 && st.t >= (st.callT || 0) && (st.watch?.length || 0) < 2) { st.callT = st.t + 5; recruit(U, st, 2, 1.2, 'cheer'); }
  tickWatchers(U, st, dt);
  return true;
}

function tickSwing(U, st, dt) {
  const { c, it } = st, g = U.g, S = st.sw, po = c.pose; if (!po) return true;
  const ending = st.t > st.dur - 3;
  const want = ending ? 0 : st.Awant + Math.min(0.25, (st.pushed || 0) * 0.07);
  st.A += (want - st.A) * dt * (ending ? 0.7 : 0.45);   // pumping builds it up over a few swings
  const prev = st.ph; st.ph += dt * TAU / 2.3;
  const s = Math.sin(st.ph), a = st.A * s;                  // forward angle
  it.swingA = -a;                                             // seat rotation (+x swings toward −z)
  c.x = it.x + S.dx * S.L * Math.sin(a); c.y = it.y + S.dy * S.L * Math.sin(a);
  c.ground = S.seat + S.L * (1 - Math.cos(a)); c.z = c.ground; c.vz = 0; c.stop();
  po.a = a; po.v = st.A * Math.cos(st.ph) * 2; po.yaw = it.spin;
  if (Math.sin(prev) < 0 && s >= 0 && st.A > 0.15) g.audio.sfx('whoosh', { pitch: 1.1 + st.A, vol: 0.12 + st.A * 0.3 });
  c.brain?.add?.('mood', dt * 0.8);
  if (st.A > 0.45 && !st.wheee) { st.wheee = true; sayPool(U, c, 'use_swing', it); c.setEmotion('joy', 3); }
  if (!st.called && st.t > 3 && !ending) { st.called = true; if (chance(0.7)) recruit(U, st, 1, 1.2, 'push'); }
  tickWatchers(U, st, dt);
  return true;
}

function tickSit(U, st, dt) {
  const { c, it } = st, g = U.g;
  if (st.sub === 'turn') { if ((st.subT += dt) > 0.35) { st.sub = 'hop'; st.subT = 0; st.from = { x: c.x, y: c.y }; c.vz = 0.32; c.kick(0.9); c.anim.sitting = true; } return true; }
  if (st.sub === 'hop') {
    const k = Math.min(1, (st.subT += dt) / 0.32);
    c.x = st.from.x + (it.x - st.from.x) * k; c.y = st.from.y + (it.y + 0.004 - st.from.y) * k; c.stop();
    c.ground = Math.max(0.01, it.h * (st.u.perch || 0.5)) * k;
    if (k >= 1) { st.sub = 'sit'; c.pose = { kind: 'chair', var: 'feet' }; c.poseBy = 'use'; st.varT = rand(3, 5); g.audio.sfx('squeak', { pitch: rand(0.7, 0.9), vol: 0.2 }); }
    return true;
  }
  const po = c.pose; if (!po) return true;
  c.brain?.add?.('energy', dt * 0.4);
  // a friend sitting close by? have a little chat
  if (!st.chatted && st.t > 2.5) {
    const other = [...U.active.values()].find((o) => o !== st && ['sit', 'rock'].includes(o.u.kind) && o.phase === 'use' && o.t > 1.5 && dist(o.c.x, o.c.y, c.x, c.y) < 0.5);
    if (other) {
      st.chatted = true; other.chatted = true;
      const lines = [['chat_greet', c], ['chat_greet_reply', other.c], ['chat_wonder', c], ['chat_wonder_reply', other.c]];
      lines.forEach(([pool, who], i) => g.after(i * 2.4, () => {
        if (who.using?.u?.kind !== 'sit' && who.using?.u?.kind !== 'rock') return;
        const to = who === c ? other.c : c;
        if (who.pose) { who.pose.var = 'chat'; who.pose.toward = Math.sign(to.x - who.x) || 1; }
        sayPool(U, who, pool, it, { otherCharacter: to.name });
      }));
      st.varT = 11; if (other.varT !== undefined) other.varT = 11;
      return true;
    }
  }
  if ((st.varT -= dt) <= 0) {
    st.varT = rand(4, 7);
    const tired = (c.brain?.s?.energy ?? 70) < 45;
    po.var = tired && chance(0.6) ? 'doze' : pick(['feet', 'lean', 'look', 'feet']);
    if (po.var === 'doze') c.setEmotion('sleepy', 4); else if (po.var === 'lean') c.setEmotion('content', 3);
  }
  return true;
}

// ---------------------------------------------------------------- stop
export function stopAct(U, st) {
  const { c, it, u } = st, g = U.g;
  try { stopAct2(U, st); } catch (e) { console.warn('use stop 2', e); }
  if (c.poseBy === 'use') c.pose = null;
  if (it.hidden) it.hidden = false;
  releaseWatchers(U, st, u.kind === 'music' && st.t > 4);
  if (u.kind === 'sleep' && st.sub === 'sleep') {
    // wake up with a big stretch
    c.anim.sleeping = false; c.forcedSleep = false;
    briefPose(g, c, { kind: 'stretch', t: 1 }, 1.6);
    c.setEmotion('sleepy', 1.6); g.audio.sfx('yawn', { pitch: c.look.voice });
    if (chance(0.6)) g.after(1.4, () => sayPool(U, c, 'use_wake', it));
    const fav = (c.data.beds ||= {}); fav[it.name] = (fav[it.name] || 0) + 1;
    if (fav[it.name] === 3) remember(c, { what: `fav-bed:${it.name}`, clause: `the ${it.name} is my favourite place to nap`, kind: 'item', valence: 0.8, item: it.name, activity: `napping in the ${it.name}` });
  }
  if (u.kind === 'swing') { it.swingA = 0; c.ground = 0; c.vz = 0.35; c.kick(0.9); }
  if (u.kind === 'rock') it.tilt = 0;
  if (u.kind === 'sit' && st.sub === 'sit') { const a = camA(g, it.x, it.y); c.ground = 0; c.vz = 0.3; c.x += Math.sin(a) * 0.05; c.y += Math.cos(a) * 0.05; }
  if (u.kind === 'music' && st.t > 4) { c.kick(0.85); if (st.watch?.length !== 0) c.setEmotion('joy', 1.5); }
}

/** Tired friends look for a bed instead of curling up on the moss. Called from Uses.update. */
export function seekBed(U) {
  const g = U.g;
  for (const c of g.world.characters) {
    const b = c.brain; if (!b || b.state !== 'sleep' || b.t > 1 || c.using || c.anim.sleeping || (g.time || 0) - (c.bedTryT ?? -99) < 20) continue;
    c.bedTryT = g.time || 0;   // once per sleep decision
    let best = null, bd = 1.6;
    for (const it of g.items?.live() || []) { if (it.held || it.carriedBy || U.busy(it)) continue; if (U.kindFor(it) !== 'sleep') continue; const d = dist(c.x, c.y, it.x, it.y); if (d < bd && walkRegion(it.x, it.y) === walkRegion(c.x, c.y)) { bd = d; best = it; } }
    if (best) U.start(c, best, { tired: true });
  }
}
