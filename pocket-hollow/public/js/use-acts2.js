// Pocket Hollow — object behaviour pass 2: every spawnable thing is a real thing. Each kind below has its own
// body language (poses.js), rhythm, sounds, a need it meets, and a social side:
//   pet      animals: scoop up and cuddle the small ones, pat the big ones; they purr/wag/hop, remember who's kind
//   tend     plants: kneel, pat the soil, pick off a dead leaf; the plant perks up and grows; seeds sprout
//   admire   finds (leaves, shells, crystals, feathers…): hold it up to the light and turn it, shells to the ear,
//            feathers tickle a sneeze; the find goes into her scrapbook collection
//   twig     sticks: draw in the dirt, or wave it like a wand (sparks… or a fizzle)
//   snowball pack it, throw it at a friend; the friend shrieks, laughs and might throw one back
//   snowman  pat it into shape, give it a button nose, hug it
//   warm     campfires: sit by it with hands out, friends gather round, crackle, toasty mood
//   gaze     sky things (cloud, moon, rainbow, storm…): head back, shade her eyes, point; storms make her shiver
//   splash   puddles, mud, sand: stomp-splash, make mud pies, dig
//   build    blocks / puzzle / sandcastle: kneel and build; towers topple (giggles), puzzles click done
//   vroom    toy train / boat / rocket / robot: push it along going "choo choo"; rockets count down and launch;
//            robots beep and toddle about on their own while she follows
//   dice     roll dice (shows the number), flick marbles
//   slinky   stretch it hand to hand, boing
//   gamepad  sit and play: thumbs go, leans into the turns, wins or loses
//   type     computer / typewriter: typing, beeps, a little poem in her diary
//   tv       sit and watch: giggles, gasps, the screen flickers on her face
//   phone    phone to her ear, a pretend chat with someone far away
//   tea      cup / plate / spoon: sit, sip, pinky out; friends come for a tea party
//   table    sit at the table, friends join; tea and chat
//   browse   bookshelf: reach up, pull out a book, read it there
//   den      tent / house / igloo / castle: go inside (gone!), giggle, peek out, come back
//   door     knock knock… open it… nobody there (or a surprise)
//   window   lean on the sill and look through
//   clock    check the time and say it; alarm clocks ring and make everyone jump; hourglasses get flipped
//   gather   basket / bucket: go round picking up small things, then tip them out in a neat pile (tidy friends love this)
//   wear_*   mittens, boots, backpacks are worn
//   puppet   socks become sock puppets with something to say
//   bath     climb in the tub, bubbles, splash, rubber duck squeaks if there's one about
//   groom    sponge (scrub), toothbrush (brush teeth), towel (dry her hair), comb
//   potion   drink it: a harmless magical effect (tiny, glowing, floaty, rainbow, hiccups)
//   key      look for something to unlock (a chest, a lock, a door); otherwise hold it up wondering
//   compass  hold it out, turn round slowly, then march off in a direction
//   trophy   hold it up over her head, everyone claps
//   wave     wave a flag / bunting over her head, marching
//   sign     read the signpost, point the way
//   mail     open the mailbox, sometimes there's a letter
//   feeder   birdhouse / feeder: fill it with seeds and a bird comes to live there
//   dance    skeletons: a spooky-silly dance together (rattle rattle)
import { lineFor } from './dialogue.js';
import { KINDS3 } from './use-acts3.js';
import { remember } from './memory.js';
import { resolveItem } from './catalogue.js';
import { walkRegion, clampWalk } from './world.js';
import { cuddly, petVoice } from './pets.js';
import { rand, pick, chance, clamp, dist } from './util.js';

export const KINDS2 = new Set(['pet', 'tend', 'admire', 'twig', 'snowball', 'snowman', 'warm', 'gaze', 'splash', 'build', 'vroom', 'dice', 'slinky', 'gamepad', 'type', 'tv', 'phone', 'tea', 'table', 'browse', 'den', 'door', 'window', 'clock', 'gather', 'wear_hands', 'wear_feet', 'wear_back', 'puppet', 'bath', 'groom', 'potion', 'key', 'compass', 'trophy', 'wave', 'sign', 'mail', 'feeder', 'dance']);

const sayPool = (U, c, pool, it, extra = {}) => {
  try {
    const r = lineFor(c, pool, { ...U.g.chat.env(c), itemName: it?.name || 'thing', noExtras: true, ...extra });
    if (r?.text && !U.g.speech.sayingFor(c)) { U.g.speech.say(c, r.text, r.emotion || 'happy', { hold: 2 }); U.g.chat.pushLog?.(c.name, r.text); return true; }
  } catch (e) { console.warn('say', e); }
  return false;
};
const camA = (g, x, y) => { const p = g.renderer.camera.position; return Math.atan2(p.x - x * 10, p.z - y * 10); };
const free = (g, o) => !o.using && !o.anim.sleeping && !o.hiding && o.brain && ['idle', 'wander'].includes(o.brain.state) && !g.speech.sayingFor(o);
const others = (g, c, r) => g.world.characters.filter((o) => o !== c && free(g, o) && dist(o.x, o.y, c.x, c.y) < r && walkRegion(o.x, o.y) === walkRegion(c.x, c.y));
const pose = (c, p) => { c.pose = p; c.poseBy = 'use'; };
/** Hold the thing a particular way (z as a fraction of her head height, dx in front). */
function hold(st, z, dx = 0.04, dy = 0.02, cap = 0.6) {
  const { c, it } = st;
  it.carry(c, st.dur + 4); it.holdZ = z; it.holdDX = dx; it.holdDY = dy;
  if (st.unit0 == null) st.unit0 = it.unit;
  if (it.unit > cap) it.unit = cap;
}
function letGo(st) { const it = st.it; it.holdZ = null; it.holdDX = null; it.holdDY = null; it.holdSpin = null; }
function gatherRound(U, st, max, R, role = 'join') {
  // friends drift over and sit round (tea parties, campfires, tables)
  const g = U.g; st.watch ||= [];
  for (const o of others(g, st.c, 1.1).slice(0, max)) {
    if (!chance(0.65)) continue;
    const a = camA(g, st.it.x, st.it.y) + (st.watch.length % 2 ? -1 : 1) * rand(0.8, 1.6);
    const spot = clampWalk(st.it.x + Math.sin(a) * R, st.it.y + Math.cos(a) * R);
    o.brain.set('social', st.dur + 6, spot);
    st.watch.push({ c: o, spot, role, at: false, said: false });
  }
}
function tickGathered(U, st, dt, onAt) {
  const g = U.g;
  st.watch = (st.watch || []).filter((w) => {
    const o = w.c;
    if (o.brain?.state !== 'social' || !g.world.characters.includes(o)) { if (o.poseBy === 'join') o.pose = null; o.anim.sitting = false; return false; }
    if (!w.at && (dist(o.x, o.y, w.spot.x, w.spot.y) < 0.04 || o.arrived(0.03))) { w.at = true; o.stop(); onAt?.(o, w); }
    if (w.at) { o.lookAt(st.it.x, st.it.y, 0.5); o.brain.add?.('mood', dt * 0.8); }
    return true;
  });
}
function releaseGathered(U, st) {
  for (const w of st.watch || []) { const o = w.c; if (o.poseBy === 'join') o.pose = null; o.anim.sitting = false; if (o.brain?.state === 'social') o.brain.set('idle', rand(1.5, 3)); }
  st.watch = [];
}
const near = (U, st, re, r = 0.9) => (U.g.items.live() || []).filter((i) => i !== st.it && !i.held && !i.carriedBy && !i.wornBy && !i.hidden && re.test(i.name) && dist(i.x, i.y, st.c.x, st.c.y) < r).sort((a, b) => dist(a.x, a.y, st.c.x, st.c.y) - dist(b.x, b.y, st.c.x, st.c.y))[0];
function spawnAt(g, name, x, y, then) { resolveItem(name).then((r) => { if (r.status !== 'ok') return; const [n] = g.items.spawn(r.spec, 1, { x, y }); if (n) { n.vz = 0.4; then?.(n); } }).catch(() => {}); }
// dance in place without dropping what she's doing (Character.dance resets the brain)
const boogie = (c, dur) => { c.action = { type: 'dance', t: 0, dur, beat: 0 }; c.setEmotion('joy', dur); };
const hide = (c, on) => { if (c.model) { c.model.root.visible = !on; if (c.model.shadow) c.model.shadow.visible = !on; } c.hiding = on; };
const hhmm = () => { const d = new Date(); let h = d.getHours() % 12 || 12; const m = d.getMinutes(); return m < 8 ? `${h} o'clock` : m > 52 ? `nearly ${h % 12 + 1} o'clock` : m >= 23 && m <= 37 ? `half past ${h}` : m < 23 ? `quarter past ${h}`.replace('quarter', m < 15 ? 'a bit' : 'quarter') : `quarter to ${h % 12 + 1}`; };

// ---------------------------------------------------------------- begin
export function beginAct2(U, st) {
  const { c, it, u } = st, g = U.g, P = g.particles;
  const nm = it.name;
  switch (u.kind) {
    case 'pet': {
      it.vx = it.vy = 0; c.lookAt(it.x, it.y, 2);
      if (it.P) it.P.st = 'look';
      st.small = cuddly(it) && it.unit <= 1.05 && !/ghost|fairy|jellyfish|fish|whale|dolphin|shark|octopus/.test(nm);
      if (st.small && chance(0.65)) { st.sub = 'hug'; hold(st, 0.42, 0.03, 0.035, 0.55); it.holdSpin = camA(g, c.x, c.y); pose(c, { kind: 'hug' }); }
      else { st.sub = 'pat'; pose(c, { kind: 'pat' }); c.lookAt(it.x, it.y, st.dur); if (it.P) { it.P.face = Math.atan2(c.x - it.x, c.y - it.y); it.spin = it.P.face; } }
      if (it.tags?.scary && (c.data.traits?.boldness ?? 0) < -0.2) { st.nervous = true; c.setEmotion('scared', 1.5); }
      g.pets?.voice(it, 0.6);
      return true;
    }
    case 'tend': pose(c, { kind: 'kneel', rate: 5 }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'admire': {
      if (/shell|conch/.test(nm)) { st.sub = 'ear'; hold(st, 0.82, 0.07, 0.02, 0.4); pose(c, { kind: 'ear' }); }
      else { st.sub = 'up'; hold(st, 0.95, 0.06, 0.03, 0.45); pose(c, { kind: 'admire' }); }
      return true;
    }
    case 'twig': st.sub = chance(0.5) ? 'draw' : 'wand'; if (st.sub === 'draw') { hold(st, 0.12, 0.08, 0.04, 0.5); pose(c, { kind: 'kneel', rate: 4 }); } else { hold(st, 0.7, 0.07, 0.03, 0.5); pose(c, { kind: 'wave' }); } return true;
    case 'snowball': st.sub = 'pack'; hold(st, 0.35, 0.03, 0.04, 0.35); pose(c, { kind: 'hug' }); return true;
    case 'snowman': pose(c, { kind: 'pat' }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'warm': c.anim.sitting = true; pose(c, { kind: 'warm' }); c.lookAt(it.x, it.y, st.dur); gatherRound(U, st, 3, 0.16); g.audio.sfx('crackle'); return true;
    case 'gaze': {
      st.storm = /storm|lightning|thunder|tornado/.test(nm);
      pose(c, st.storm ? { kind: 'shiver' } : { kind: 'gaze', point: chance(0.6) });
      c.lookAt(it.x, it.y, st.dur);
      return true;
    }
    case 'splash': st.sub = /puddle|pond/.test(nm) ? 'stomp' : 'pie'; pose(c, st.sub === 'stomp' ? { kind: 'stomp' } : { kind: 'kneel', rate: 7 }); return true;
    case 'build': pose(c, { kind: 'kneel', rate: /puzzle|jigsaw/.test(nm) ? 2 : 4 }); c.lookAt(it.x, it.y, st.dur); st.level = 0; return true;
    case 'vroom': {
      st.sub = /rocket/.test(nm) ? 'rocket' : /robot/.test(nm) ? 'robot' : 'push';
      if (st.sub === 'push') pose(c, { kind: 'kneel', rate: 3 });
      if (st.sub === 'rocket') { st.count = 3; pose(c, { kind: 'kneel', busy: false }); }
      st.ang = rand(Math.PI * 2);
      return true;
    }
    case 'dice': pose(c, { kind: 'kneel', busy: false }); return true;
    case 'slinky': hold(st, 0.45, 0.03, 0.05, 0.45); pose(c, { kind: 'hug' }); return true;
    case 'gamepad': hold(st, 0.36, 0.02, 0.06, 0.4); c.anim.sitting = true; pose(c, { kind: 'gamepad', lean: 0 }); g.audio.sfx('beep'); return true;
    case 'type': c.anim.sitting = true; pose(c, { kind: 'keys' }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'tv': c.anim.sitting = true; pose(c, { kind: 'chair', var: 'feet', faceCam: false }); c.lookAt(it.x, it.y, st.dur); g.audio.sfx('tv'); gatherRound(U, st, 2, 0.17); return true;
    case 'phone': hold(st, 0.8, 0.07, 0.02, 0.35); pose(c, { kind: 'phone' }); g.audio.sfx('ring'); return true;
    case 'tea': hold(st, 0.55, 0.05, 0.05, 0.35); c.anim.sitting = true; pose(c, { kind: 'sip', tip: 0 }); if (chance(0.6)) gatherRound(U, st, 2, 0.16); return true;
    case 'table': c.anim.sitting = true; pose(c, { kind: 'chair', var: 'chat', toward: 0 }); gatherRound(U, st, 3, 0.2); return true;
    case 'browse': st.sub = 'reach'; pose(c, { kind: 'reach' }); c.lookAt(it.x, it.y, 3); g.audio.sfx('page', { pitch: 0.8 }); return true;
    case 'den': st.sub = 'in'; hide(c, true); g.audio.sfx('pop', { pitch: 0.8 }); P.burst('dust', it.x, it.y, 0.02, 5, {}); return true;
    case 'door': st.sub = 'knock'; pose(c, { kind: 'knock' }); g.audio.sfx('knock'); return true;
    case 'window': pose(c, { kind: 'chair', var: 'look', faceCam: false }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'clock': {
      st.sub = /alarm/.test(nm) ? 'alarm' : /hourglass/.test(nm) ? 'hourglass' : 'clock';
      if (st.sub === 'hourglass') { hold(st, 0.6, 0.06, 0.03, 0.4); pose(c, { kind: 'admire' }); }
      else { pose(c, { kind: 'gaze', point: false }); c.lookAt(it.x, it.y, st.dur); }
      if (st.sub === 'alarm') { g.audio.sfx('ring'); it.squash = 0.4; }
      return true;
    }
    case 'gather': hold(st, 0.3, 0.06, 0.03, 0.5); st.got = []; return true;
    case 'wear_hands': case 'wear_feet': case 'wear_back': return false;   // the generic wear handles these
    case 'puppet': hold(st, 0.72, 0.09, 0.03, 0.35); pose(c, { kind: 'puppet' }); return true;
    case 'bath': c.anim.sitting = true; pose(c, { kind: 'bath', splash: false }); g.audio.sfx('splash', { vol: 0.5 }); return true;
    case 'groom': {
      st.sub = /tooth/.test(nm) ? 'mouth' : /towel/.test(nm) ? 'head' : /comb|hairbrush|brush/.test(nm) ? 'hair' : 'body';
      hold(st, st.sub === 'mouth' ? 0.68 : st.sub === 'head' || st.sub === 'hair' ? 1.0 : 0.45, st.sub === 'mouth' ? 0.05 : 0.03, 0.04, 0.35);
      pose(c, { kind: 'scrub', at: st.sub === 'hair' ? 'head' : st.sub });
      return true;
    }
    case 'potion': hold(st, 0.55, 0.05, 0.05, 0.35); pose(c, { kind: 'sip', tip: 0 }); return true;
    case 'key': {
      hold(st, 0.6, 0.06, 0.03, 0.35); pose(c, { kind: 'admire' });
      st.goal = near(U, st, /chest|lock|door|box|gate|treasure|mailbox/, 1.5);
      return true;
    }
    case 'compass': hold(st, 0.42, 0.06, 0.05, 0.35); pose(c, { kind: 'hug' }); st.turn = 0; return true;
    case 'trophy': hold(st, 1.0, 0.0, 0.03, 0.5); pose(c, { kind: 'raise' }); g.audio.sfx('crit'); for (const o of others(g, c, 1)) { o.lookAt(c.x, c.y, 2); g.after(rand(0.3, 0.9), () => { o.emote('👏'); o.kick(1.1); o.setEmotion('joy', 1.5); }); } return true;
    case 'wave': hold(st, 1.05, 0.06, 0.02, 0.6); pose(c, { kind: 'wave' }); return true;
    case 'sign': pose(c, { kind: 'gaze', point: true }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'mail': pose(c, { kind: 'reach' }); c.lookAt(it.x, it.y, st.dur); g.audio.sfx('open', { pitch: 0.8 }); return true;
    case 'feeder': pose(c, { kind: 'reach' }); c.lookAt(it.x, it.y, st.dur); return true;
    case 'dance': c.lookAt(it.x, it.y, 1); boogie(c, st.dur - 0.5); return true;
  }
  return false;
}

// ---------------------------------------------------------------- tick
export function tickAct2(U, st, dt) {
  const { c, it, u } = st, g = U.g, P = g.particles, nm = it.name;
  st.beat -= dt;
  const every = (s) => { if (st.beat <= 0) { st.beat = s; return true; } return false; };
  const once = (k, at) => { if (!st[k] && st.t > at) { st[k] = true; return true; } return false; };
  switch (u.kind) {
    case 'pet': {
      if (st.sub === 'pat') { c.lookAt(it.x, it.y, 0.5); it.squash = Math.max(it.squash, Math.max(0, Math.sin(st.t * 7)) * 0.18); }
      else it.holdSpin = camA(g, c.x, c.y) + Math.sin(st.t * 1.8) * 0.3;
      if (every(st.small ? 1.1 : 1.3)) {
        P.spawn('heart', (st.sub === 'hug' ? c.x : it.x) + rand(-0.03, 0.03), it.y, (st.sub === 'hug' ? c.headHeight * 0.7 : it.z + it.h + 0.02), { vz: 0.16, life: 1.2, size: 0.026 });
        if (chance(0.55)) { const v = petVoice(nm); g.audio.sfx(v === 'meow' && chance(0.6) ? 'purr' : 'critter', { v, pitch: 1.05, vol: 0.5 }); }
        if (/dog|puppy/.test(nm) && it.P) { it.tilt = Math.sin(st.t * 20) * 0.1; }
      }
      c.setEmotion(st.nervous && st.t < 2 ? 'shy' : 'love', 0.5);
      c.brain?.add?.('mood', dt * 1.6);
      if (once('said', 1.2)) sayPool(U, c, st.small && st.sub === 'hug' ? 'pet_cuddle' : 'pet_pat', it);
      if (once('aww', 2.5)) { const o = others(g, c, 0.8)[0]; if (o) { o.lookAt(c.x, c.y, 2); o.emote('🥰'); if (chance(0.5)) sayPool(U, o, 'pet_aww', it, { otherCharacter: c.name }); } }
      return true;
    }
    case 'tend': {
      c.lookAt(it.x, it.y, 0.5);
      if (every(0.45)) P.spawn('crumb', it.x + rand(-0.04, 0.04), it.y + 0.01, 0.01, { color: '#7a5a3e', vz: 0.15, life: 0.5, size: 0.012 });
      if (once('grew', 4)) {
        const t0 = it.unit0g ||= it.unit; it.unit = Math.min(t0 * 1.7, it.unit * 1.12); it.squash = 0.35;
        P.burst('sparkle', it.x, it.y, it.h * 0.8, 10, { color: '#b5f2c2' }); g.audio.sfx('sparkle');
        c.brain?.add?.('mood', 5); c.data.tended = (c.data.tended || 0) + 1;
        if (/seed/.test(nm)) { st.dur = Math.min(st.dur, st.t + 1.2); g.after(0.8, () => { if (it.dead) return; const x = it.x, y = it.y; it.remove?.(); P.burst('sparkle', x, y, 0.05, 14, { color: '#9fe3a8' }); spawnAt(g, pick(['flower', 'tulip', 'sunflower', 'daisy', 'clover']), x, y, () => { if (!g.speech.sayingFor(c)) g.speech.say(c, pick(['it sprouted!', 'look! a little flower!', 'it grew! it actually grew!']), 'joy'); }); }); }
        else sayPool(U, c, 'use_tend', it);
      }
      return true;
    }
    case 'admire': {
      it.holdSpin = (it.holdSpin || 0) + dt * 1.2;
      if (chance(dt * 5)) P.spawn('sparkle', it.x + rand(-0.02, 0.02), it.y, it.z + it.h * 0.5, { color: pick(['#fff1dc', '#ffe39b', '#c9f2ff']), life: 0.5, size: 0.018 });
      if (once('said', 1.4)) sayPool(U, c, st.sub === 'ear' ? 'use_shell' : 'use_admire', it);
      if (/feather/.test(nm) && once('sneeze', 3)) { g.audio.sfx('sneeze', { pitch: c.look.voice }); c.kick(1.15); c.setEmotion('surprised', 1); P.burst('sparkle', c.x, c.y, c.headHeight * 0.8, 6, { color: '#fff1dc' }); g.after(0.6, () => g.audio.sfx('giggle', { pitch: c.look.voice })); }
      if (once('kept', 4.5)) {
        // into the scrapbook
        const col = (c.data.collect ||= {}); col.items ||= []; const find = `a ${nm}`;
        if (!col.items.includes(find)) { col.items.push(find); if (col.items.length > 40) col.items.shift(); P.burst('star', c.x, c.y, c.headHeight, 6, { color: '#ffe39b' }); g.audio.sfx('chime'); remember(c, { what: 'collect:' + find, clause: `i found ${find} and kept it in my scrapbook`, kind: 'activity', valence: 0.6, activity: 'collecting' }); }
      }
      return true;
    }
    case 'twig': {
      if (st.sub === 'draw') { if (every(0.4)) P.spawn('dust', c.x + (c.facing || 1) * 0.06, c.y + 0.04, 0.005, { life: 1.5, size: 0.02 }); if (once('art', 4)) { c.emote(pick(['⭐', '❤', '🐱', '🌙', '🏠'])); sayPool(U, c, 'use_twig_draw', it); } }
      else {
        it.holdSpin = Math.sin(st.t * 6) * 0.8;
        if (every(0.9)) { const ok = chance(0.35 + (c.data.magicSkill || 0)); P.burst(ok ? 'sparkle' : 'dust', it.x, it.y, it.z + 0.05, ok ? 6 : 3, { color: '#ffe39b' }); g.audio.sfx(ok ? 'chime' : 'fizzle', { vol: 0.4 }); if (!ok && chance(0.4)) c.emote('💨'); }
        if (once('said', 2)) sayPool(U, c, 'use_twig_wand', it);
      }
      return true;
    }
    case 'snowball': {
      if (st.sub === 'pack') {
        if (st.t > 1.4) {
          st.target = others(g, c, 1.1)[0] || g.world.characters.find((o) => o !== c && !o.anim.sleeping && dist(o.x, o.y, c.x, c.y) < 1.2);
          st.sub = 'wind'; st.k = 0; pose(c, { kind: 'throw', k: 0 }); hold(st, 1.05, -0.04, 0.02, 0.35);
          if (st.target) c.lookAt(st.target.x, st.target.y, 3);
        }
      } else if (st.sub === 'wind') {
        st.k += dt * 1.6; if (c.pose) c.pose.k = Math.max(0, st.k - 0.6) * 2.5;
        if (st.k > 1) {
          st.sub = 'fly'; letGo(st); it.carriedBy = null;
          const T = st.target, tx = T ? T.x : c.x + (c.facing || 1) * 0.5, ty = T ? T.y : c.y;
          const d = Math.max(0.1, dist(c.x, c.y, tx, ty)), tt = clamp(d / 0.9, 0.35, 1.2);
          it.x = c.x; it.y = c.y; it.z = c.headHeight * 0.9; it.vx = (tx - c.x) / tt; it.vy = (ty - c.y) / tt; it.vz = 0.45 * tt + 0.2; it.vspin = 10;
          g.audio.sfx('whoosh', { pitch: 1.4 }); st.flyT = 0; st.flyTT = tt;
        }
      } else if (st.sub === 'fly') {
        st.flyT += dt;
        const T = st.target;
        if (T && !st.hit && st.flyT > st.flyTT * 0.85) {
          st.hit = true; P.burst('sparkle', T.x, T.y, T.headHeight * 0.6, 14, { color: '#ffffff' }); g.audio.sfx('poof', { pitch: 1.4 });
          it.remove?.();
          T.kick?.(1.2); T.setEmotion(chance(0.7) ? 'joy' : 'surprised', 2); g.audio.sfx('gasp', { pitch: T.look?.voice || 1 });
          g.after(0.5, () => { sayPool(U, T, 'use_snowball_hit', null, { otherCharacter: c.name }); g.audio.sfx('giggle', { pitch: T.look?.voice || 1 }); });
          c.setEmotion('playful', 2); g.audio.sfx('giggle', { pitch: c.look.voice });
          // a snowball fight! she might throw one back
          if (chance(0.55)) g.after(2.2, () => { if (T.using || T.anim.sleeping) return; spawnAt(g, 'snowball', T.x + 0.05, T.y + 0.02, (n) => g.after(0.3, () => { if (!T.using && !n.dead) U.start(T, n, { auto: true }); })); });
          remember(c, { what: 'snowball:' + T.name, clause: `i got ${T.name} with a snowball`, kind: 'social', valence: 0.6 });
          st.dur = Math.min(st.dur, st.t + 1.5);
        }
        if (st.flyT > 2) st.dur = Math.min(st.dur, st.t + 0.2);
      }
      return true;
    }
    case 'snowman': {
      c.lookAt(it.x, it.y, 0.5);
      if (every(0.5)) { it.squash = 0.12; P.spawn('sparkle', it.x + rand(-0.04, 0.04), it.y, it.h * rand(0.3, 0.9), { color: '#ffffff', life: 0.6, size: 0.02 }); }
      if (once('nose', 3)) { P.burst('confetti', it.x, it.y, it.h * 0.8, 6); g.audio.sfx('pop'); c.emote('⛄'); sayPool(U, c, 'use_snowman', it); }
      if (once('hug', 5.5)) { pose(c, { kind: 'hug' }); P.spawn('heart', c.x, c.y, c.headHeight * 0.8, { vz: 0.15, life: 1.2, size: 0.026 }); g.audio.sfx('heart'); }
      return true;
    }
    case 'warm': {
      c.lookAt(it.x, it.y, 0.5); c.brain?.add?.('mood', dt * 0.9); c.brain?.add?.('energy', dt * 0.3);
      if (every(1.6)) g.audio.sfx('crackle');
      if (chance(dt * 3)) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.h + rand(0, 0.1), { color: pick(['#ffb35c', '#ffd36b', '#ff8a4c']), vz: 0.2, life: 0.9, size: 0.018 });
      tickGathered(U, st, dt, (o) => { o.anim.sitting = true; o.pose = { kind: 'warm' }; o.poseBy = 'join'; });
      if (once('said', 3)) sayPool(U, c, 'use_campfire', it);
      if (once('mallow', 7) && st.watch?.length) { c.emote('🍡'); const o = st.watch[0].c; g.after(1, () => o.emote?.('🍡')); }
      return true;
    }
    case 'gaze': {
      if (st.storm) {
        if (every(rand(1.5, 2.6))) { P.burst('sparkle', it.x, it.y, it.z + it.h, 10, { color: '#fff7a8' }); g.audio.sfx('zap', { vol: 0.4 }); c.kick(1.15); c.setEmotion('surprised', 1); }
        if (chance(dt * 8)) P.spawn('sweat', c.x + rand(-0.05, 0.05), c.y, c.headHeight * 1.2, { vz: -0.4, life: 0.6, size: 0.015 });
        if (once('said', 1.5)) sayPool(U, c, 'use_storm', it);
      } else {
        if (once('said', 1.6)) sayPool(U, c, 'use_gaze', it);
        if (chance(dt * 0.6)) c.emote(pick(['✨', '!', '⭐', '♡']), '#ffe39b');
        c.brain?.add?.('curiosity', -dt * 2); c.brain?.add?.('mood', dt * 0.5);
        if (/rainbow/.test(nm) && once('wish', 4)) { P.burst('confetti', c.x, c.y, c.headHeight, 10); g.audio.sfx('chime'); }
      }
      return true;
    }
    case 'splash': {
      if (st.sub === 'stomp') {
        if (c.z <= (c.ground || 0) + 0.002 && every(0.55)) {
          c.vz = 0.55; c.kick(1.2);
          g.after(0.42, () => { P.burst('bubble', it.x + rand(-0.04, 0.04), it.y, 0.01, 6, { color: /mud/.test(nm) ? '#8a6a4e' : '#9fd8ff' }); g.audio.sfx('splash', { vol: 0.45, pitch: rand(1, 1.3) }); it.squash = 0.4; });
        }
        c.setEmotion('joy', 0.4);
      } else {
        c.lookAt(it.x, it.y, 0.5);
        if (every(0.5)) P.spawn('crumb', it.x + rand(-0.03, 0.03), it.y, 0.02, { color: /sand/.test(nm) ? '#f0d9a0' : '#8a6a4e', vz: 0.18, life: 0.6, size: 0.014 });
        if (once('made', 4)) { c.emote(/sand/.test(nm) ? '🏰' : '🥧'); sayPool(U, c, 'use_mudpie', it); g.audio.sfx('pop'); }
      }
      if (once('said', 1.2) && st.sub === 'stomp') sayPool(U, c, 'use_puddle', it);
      return true;
    }
    case 'build': {
      c.lookAt(it.x, it.y, 0.5);
      if (/puzzle|jigsaw/.test(nm)) {
        if (every(rand(0.9, 1.6))) { g.audio.sfx('click2', { pitch: rand(0.9, 1.2) }); st.level++; c.setEmotion(chance(0.3) ? 'thinking' : 'content', 1); }
        if (st.level >= 5 && !st.done) { st.done = true; P.burst('star', it.x, it.y, it.h + 0.05, 10, { color: '#ffe39b' }); g.audio.sfx('sparkle'); c.jump?.(0.3); sayPool(U, c, 'use_puzzle', it); c.data.puzzles = (c.data.puzzles || 0) + 1; }
      } else {
        if (every(0.9)) { st.level++; it.squash = -0.15; it.unit0b ||= it.unit; it.unit = Math.min(it.unit0b * 1.6, it.unit * 1.08); g.audio.sfx('tap', { pitch: 1 + st.level * 0.08 }); }
        if (st.level >= 6 && !st.done) {
          st.done = true;
          if (chance(0.45 + (c.data.traits?.messiness || 0) * 0.2)) { P.burst('confetti', it.x, it.y, it.h, 14); g.audio.sfx('boing'); it.unit = it.unit0b; it.vspin = 6; c.setEmotion('surprised', 1); g.after(0.7, () => g.audio.sfx('giggle', { pitch: c.look.voice })); sayPool(U, c, 'use_blocks_fall', it); }
          else { c.jump?.(0.3); P.burst('star', it.x, it.y, it.h + 0.05, 8, { color: '#ffe39b' }); sayPool(U, c, 'use_blocks_tall', it); }
        }
      }
      return true;
    }
    case 'vroom': {
      if (st.sub === 'push') {
        // push it round in a little loop, she shuffles along behind it
        st.ang += dt * 0.9; const R = 0.16, cx0 = st.cx ??= it.x, cy0 = st.cy ??= it.y;
        const tx = cx0 + Math.cos(st.ang) * R, ty = cy0 + Math.sin(st.ang) * R * 0.8, q = clampWalk(tx, ty);
        it.x = q.x; it.y = q.y; it.spin = Math.atan2(-Math.sin(st.ang), Math.cos(st.ang) * 0.8); it.vx = it.vy = 0;
        c.moveTo(it.x - Math.cos(st.ang + 0.4) * 0.07, it.y - Math.sin(st.ang + 0.4) * 0.06, 0.25);
        if (every(2.2)) { g.audio.sfx(/train/.test(nm) ? 'choo' : /boat/.test(nm) ? 'splash' : 'whoosh', { vol: 0.4 }); if (/train/.test(nm)) c.emote('🚂'); }
        if (chance(dt * 3)) P.spawn('dust', it.x, it.y, 0.01, { life: 0.8, size: 0.015 });
        if (once('said', 1.5)) sayPool(U, c, 'use_vroom', it);
      } else if (st.sub === 'rocket') {
        if (st.count > 0 && every(1)) { c.emote(String(st.count), '#ffe39b'); g.audio.sfx('tick'); st.count--; }
        else if (st.count === 0 && !st.lift && st.beat <= 0) { st.lift = true; it.vz = 1.5; it.glideT = 0; g.audio.sfx('launch'); pose(c, { kind: 'gaze', point: true }); P.burst('dust', it.x, it.y, 0.01, 10, {}); c.setEmotion('joy', 3); sayPool(U, c, 'use_rocket', it); }
        if (st.lift && it.z > 0.02 && chance(dt * 20)) P.spawn('sparkle', it.x, it.y, it.z, { color: pick(['#ffb35c', '#ffd36b']), vz: -0.2, life: 0.5, size: 0.02 });
      } else {
        // the robot toddles about on its own, beeping; she follows it, delighted
        if (every(1.4)) { const a = rand(Math.PI * 2), q = clampWalk(it.x + Math.cos(a) * 0.12, it.y + Math.sin(a) * 0.1); st.rt = q; g.audio.sfx('beep', { pitch: rand(0.9, 1.2) }); if (chance(0.3)) P.spawn('note', it.x, it.y, it.z + it.h + 0.02, { text: pick(['!', '?', '♪', '…']), color: '#9fe3c8', vz: 0.12, life: 1, size: 0.035 }); }
        if (st.rt) { const dx = st.rt.x - it.x, dy = st.rt.y - it.y, d = Math.hypot(dx, dy); if (d > 0.01) { it.x += dx / d * Math.min(d, dt * 0.06); it.y += dy / d * Math.min(d, dt * 0.06); it.spin = Math.atan2(dx, dy); it.tilt = Math.sin(st.t * 16) * 0.08; } }
        if (dist(c.x, c.y, it.x, it.y) > 0.12) c.moveTo(it.x + 0.07, it.y + 0.03, 0.18); else c.lookAt(it.x, it.y, 0.4);
        if (once('said', 1.5)) sayPool(U, c, 'use_robot', it);
        if (once('dance', 5)) { boogie(c, 2.5); it.vspin = 8; g.audio.sfx('beep', { pitch: 1.5 }); }
      }
      return true;
    }
    case 'dice': {
      if (every(2.2)) {
        if (/marble/.test(nm)) { const a = rand(Math.PI * 2); it.vx = Math.cos(a) * 0.35; it.vy = Math.sin(a) * 0.3; g.audio.sfx('click2'); g.after(0.8, () => { c.moveTo(it.x + 0.05, it.y + 0.02, 0.3); }); }
        else {
          it.vz = 0.5; it.vspin = 14; it.vx = rand(-0.1, 0.1); g.audio.sfx('dice');
          const n = 1 + Math.floor(Math.random() * 6);
          g.after(0.9, () => { if (c.using !== st) return; c.emote(['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][n - 1], '#fff1dc'); if (n === 6) { c.jump?.(0.3); c.setEmotion('joy', 1.5); g.audio.sfx('chime'); if (!st.six) { st.six = true; sayPool(U, c, 'use_dice_six', it); } } else if (n === 1) c.setEmotion('sad', 1); });
        }
      }
      return true;
    }
    case 'slinky': {
      it.holdZ = 0.45 + Math.abs(Math.sin(st.t * 2.4)) * 0.2; it.squash = Math.sin(st.t * 4.8) * 0.35;
      if (every(0.9)) g.audio.sfx('boing', { pitch: rand(0.7, 0.9), vol: 0.35 });
      if (once('said', 2)) sayPool(U, c, 'use_slinky', it);
      return true;
    }
    case 'gamepad': {
      if (c.pose) c.pose.lean = Math.sin(st.t * 0.9) * (Math.sin(st.t * 0.37) > 0 ? 1 : 0.3);
      if (every(rand(0.4, 0.9))) g.audio.sfx('beep', { pitch: rand(0.8, 1.6), vol: 0.3 });
      if (once('end', st.dur - 1.5)) { const win = chance(0.45 + (c.data.gameSkill || 0) * 0.05); c.data.gameSkill = Math.min(6, (c.data.gameSkill || 0) + 0.3); if (win) { c.emote('🏆'); c.jump?.(0.25); g.audio.sfx('crit'); } else { c.emote('💥'); c.setEmotion('sad', 1); } sayPool(U, c, win ? 'use_game_win' : 'use_game_lose', it); }
      return true;
    }
    case 'type': {
      if (every(rand(0.12, 0.3))) g.audio.sfx('click2', { pitch: rand(0.8, 1.3) });
      if (chance(dt * 1.5)) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.z + it.h * 0.8, { color: '#c9f2ff', life: 0.5, size: 0.015 });
      if (once('poem', st.dur * 0.6)) { g.audio.sfx('beep'); c.emote('📝'); sayPool(U, c, 'use_typing', it); try { remember(c, { what: 'typed:' + Date.now(), clause: `i wrote a tiny poem on the ${nm}`, kind: 'activity', valence: 0.6, activity: 'writing' }); } catch { /* fine */ } }
      return true;
    }
    case 'tv': {
      if (chance(dt * 4)) P.spawn('sparkle', it.x + rand(-0.04, 0.04), it.y, it.z + it.h * 0.6, { color: pick(['#9fd8ff', '#ffb3c7', '#ffe39b']), life: 0.3, size: 0.03 });
      if (every(rand(2.5, 4))) { const r = pick(['joy', 'surprised', 'joy', 'sad', 'playful']); c.setEmotion(r, 1.5); if (r === 'joy') g.audio.sfx('giggle', { pitch: c.look.voice }); if (r === 'surprised') g.audio.sfx('gasp', { pitch: c.look.voice }); }
      tickGathered(U, st, dt, (o) => { o.anim.sitting = true; o.pose = { kind: 'listen', tempo: 1 }; o.poseBy = 'join'; });
      if (once('said', 3)) sayPool(U, c, 'use_tv', it);
      return true;
    }
    case 'phone': {
      if (once('said', 1.2)) sayPool(U, c, 'use_phone', it);
      if (every(2.2)) { c.setEmotion(pick(['joy', 'surprised', 'content', 'playful']), 1.4); if (chance(0.4)) g.audio.sfx('giggle', { pitch: c.look.voice }); }
      if (once('bye', st.dur - 1)) { c.emote('👋'); g.audio.sfx('click'); }
      return true;
    }
    case 'tea': case 'potion': {
      const k = (st.t % 4) < 1.4 ? Math.sin(((st.t % 4) / 1.4) * Math.PI) : 0;
      if (c.pose) c.pose.tip = k; it.holdZ = 0.55 + k * 0.2;
      if (k > 0.9 && !st.sip) { st.sip = true; g.audio.sfx('sip'); st.sips = (st.sips || 0) + 1; } else if (k < 0.3) st.sip = false;
      if (u.kind === 'tea') {
        c.brain?.add?.('mood', dt * 0.6);
        tickGathered(U, st, dt, (o) => { o.anim.sitting = true; o.pose = { kind: 'chair', var: 'chat', toward: 0 }; o.poseBy = 'join'; });
        if (once('said', 2.5)) sayPool(U, c, st.watch?.length ? 'use_teaparty' : 'use_tea', it);
      } else if (st.sips >= 2 && !st.fx) {
        st.fx = true; const fx = pick(['tiny', 'glow', 'float', 'rainbow', 'hic']);
        P.burst('sparkle', c.x, c.y, c.headHeight * 0.7, 16, { color: pick(['#c9b8ff', '#9fe3c8', '#ffb3c7']) }); g.audio.sfx('cast');
        if (fx === 'tiny') { const s0 = c.anim.scale || 1; c.anim.scale = s0 * 0.7; g.after(8, () => { c.anim.scale = s0; g.audio.sfx('pop'); }); }
        else if (fx === 'float') { c.ground = 0.12; c.vz = 0.3; g.after(4, () => { if (c.using !== st) { c.ground = 0; c.vz = 0.2; } }); }
        else if (fx === 'hic') { for (let i = 0; i < 4; i++) g.after(0.8 + i * 0.9, () => { g.audio.sfx('hic', { pitch: c.look.voice }); c.kick(1.1); }); }
        else for (let i = 0; i < 12; i++) g.after(i * 0.25, () => P.spawn('sparkle', c.x + rand(-0.05, 0.05), c.y, c.headHeight * rand(0.2, 1), { color: fx === 'rainbow' ? pick(['#ff8a8a', '#ffd36b', '#9fe3a8', '#9fd8ff', '#c9b8ff']) : '#fff7a8', life: 1, size: 0.025 }));
        st.fxName = fx; g.after(0.6, () => sayPool(U, c, 'use_potion', it));
        g.after(1.2, () => { if (!it.dead && c.using !== st) it.remove?.(); });
        st.dur = Math.min(st.dur, st.t + 1);
      }
      return true;
    }
    case 'table': {
      tickGathered(U, st, dt, (o, w) => { o.anim.sitting = true; o.pose = { kind: 'chair', var: 'chat', toward: c.x < o.x ? -1 : 1 }; o.poseBy = 'join'; });
      if (c.pose) c.pose.toward = Math.sin(st.t * 0.5);
      if (once('said', 2.5)) sayPool(U, c, st.watch?.length ? 'use_teaparty' : 'use_table', it);
      if (every(4) && st.watch?.length) { const o = pick(st.watch).c; o.setEmotion(pick(['joy', 'playful', 'content']), 1.5); if (chance(0.4)) g.audio.sfx('giggle', { pitch: o.look?.voice || 1 }); }
      return true;
    }
    case 'browse': {
      if (st.sub === 'reach' && st.t > 1.6) { st.sub = 'read'; c.anim.sitting = true; pose(c, { kind: 'read', col: pick(['#5b6fd6', '#d65b8f', '#5bd6a0', '#d6a05b']), flip: 0 }); g.audio.sfx('page'); st.pageT = 2; }
      if (st.sub === 'read') {
        if ((st.pageT -= dt) <= 0) { st.pageT = rand(2.2, 3.8); g.audio.sfx('page', { pitch: rand(0.85, 1.2), vol: 0.5 }); if (c.pose) c.pose.flip = 0.01; }
        if (c.pose && c.pose.flip > 0) { c.pose.flip = Math.min(1, c.pose.flip + dt * 2.2); if (c.pose.flip >= 1) c.pose.flip = 0; }
        if (once('learn', 6)) { c.data.booksRead = (c.data.booksRead || 0) + 1; c.brain?.add?.('curiosity', -15); try { g.growth?.xp?.(c, 2, 'read'); } catch { /* fine */ } sayPool(U, c, 'use_read_learn', it); }
      }
      return true;
    }
    case 'den': {
      if (st.sub === 'in') {
        c.x = it.x; c.y = it.y + 0.01; c.stop();
        if (every(1.6)) { P.spawn('note', it.x + rand(-0.03, 0.03), it.y, it.h * 0.9, { text: pick(['hehe', '♪', '…', 'zz', '!']), color: '#fff1dc', vz: 0.1, life: 1.2, size: 0.03 }); if (chance(0.5)) g.audio.sfx('giggle', { pitch: c.look.voice, vol: 0.4 }); it.squash = 0.15; }
        c.brain?.add?.('energy', dt * 0.6); c.brain?.add?.('mood', dt * 0.4);
        if (st.t > st.dur - 1.2) { st.sub = 'out'; hide(c, false); const a = camA(g, it.x, it.y); c.x = it.x + Math.sin(a) * (0.05 + it.r); c.y = it.y + Math.cos(a) * (0.05 + it.r); c.jump?.(0.3); g.audio.sfx('pop'); sayPool(U, c, 'use_den', it); }
        // friends wonder where she went
        if (once('peek', 3)) { const o = others(g, c, 0.9)[0]; if (o) { o.lookAt(it.x, it.y, 2); o.emote('?'); } }
      }
      return true;
    }
    case 'door': {
      if (st.sub === 'knock' && st.t > 1.4) { st.sub = 'open'; pose(c, { kind: 'reach' }); g.audio.sfx('open', { pitch: 0.7 }); it.spin += 0.8; it.vspin = 0; }
      if (st.sub === 'open' && once('peek', 2.4)) {
        if (chance(0.35)) { P.burst('confetti', it.x, it.y, it.h * 0.6, 12); g.audio.sfx('chime'); c.setEmotion('joy', 2); spawnAt(g, pick(['cookie', 'flower', 'balloon', 'feather', 'letter', 'star']), it.x + 0.05, it.y + 0.03); sayPool(U, c, 'use_door_surprise', it); }
        else { c.setEmotion('surprised', 1.5); sayPool(U, c, 'use_door', it); }
      }
      return true;
    }
    case 'window': if (once('said', 1.5)) sayPool(U, c, 'use_window', it); if (every(2.5)) c.emote(pick(['👀', '✨', '?', '🌙', '🐦'])); return true;
    case 'clock': {
      if (st.sub === 'alarm') {
        if (st.t < 2.5) { it.tilt = Math.sin(st.t * 40) * 0.12; if (every(0.7)) g.audio.sfx('ring'); }
        if (once('jump', 0.3)) for (const o of g.world.characters) if (dist(o.x, o.y, it.x, it.y) < 1.2) { if (o.anim.sleeping && !o.using) o.brain?.wake?.(); o.kick?.(1.2); o.setEmotion('surprised', 1.5); o.lookAt(it.x, it.y, 1.5); }
        if (once('said', 2.8)) { it.tilt = 0; pose(c, { kind: 'pat' }); sayPool(U, c, 'use_alarm', it); }
      } else if (st.sub === 'hourglass') {
        if (once('flip', 0.8)) { it.holdSpin = 0; it.tilt = Math.PI; g.audio.sfx('whoosh', { pitch: 1.6, vol: 0.3 }); }
        if (chance(dt * 6)) P.spawn('sparkle', it.x, it.y, it.z + it.h * 0.5, { color: '#f0d9a0', vz: -0.05, life: 0.4, size: 0.012 });
        if (once('said', 2.5)) sayPool(U, c, 'use_hourglass', it);
      } else {
        if (every(1)) g.audio.sfx('tick');
        if (once('said', 1.6)) { const r = lineFor(c, 'use_clock', { ...g.chat.env(c), itemName: nm, noExtras: true, timeNow: hhmm() }); const txt = (r?.text || "it's {timeNow}!").replace('{timeNow}', hhmm()); g.speech.say(c, txt, r?.emotion || 'curious', { hold: 2 }); }
      }
      return true;
    }
    case 'gather': {
      // pick up little things one by one into the basket, then tip them out in a tidy pile
      if (!st.dumped) {
        st.skip ||= new Set();
        if (st.goal && (st.goalT = (st.goalT || 0) + dt) > 5) { st.skip.add(st.goal); st.goal = null; }   // can't reach that one: never mind
        if (!st.goal || st.goal.dead || st.goal.held || st.goal.carriedBy || st.goal.hidden) {
          st.goalT = 0;
          st.goal = (g.items.live() || []).filter((i) => i !== it && !st.skip.has(i) && !i.held && !i.carriedBy && !i.wornBy && !i.hidden && !i.treasured && (i.tags?.size === 'tiny' || i.tags?.size === 'small') && !g.uses.busy(i) && !/\b(bed|chair|swing|basket|bucket)\b/.test(i.name) && !g.pets?.list?.().includes(i) && dist(i.x, i.y, c.x, c.y) < 1 && walkRegion(i.x, i.y) === walkRegion(c.x, c.y)).sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0] || null;
          if (!st.goal || st.got.length >= 4 || st.t > 30) { st.dumped = true; st.dumpAt = clampWalk(c.x + 0.08, c.y + 0.04); }
        }
        if (st.goal) {
          c.moveTo(st.goal.x, st.goal.y + 0.02, 0.26);
          if (dist(c.x, c.y, st.goal.x, st.goal.y) < 0.085) { st.goal.hidden = true; st.goal.vx = st.goal.vy = 0; st.got.push(st.goal); g.audio.sfx('pop', { pitch: 1.3 + st.got.length * 0.1 }); it.squash = 0.3; P.burst('sparkle', c.x, c.y, c.headHeight * 0.4, 4, { color: '#ffe39b' }); st.goal = null; c.kick?.(1.05); }
        }
        st.dur = Math.max(st.dur, st.t + 2);
      } else if (!st.tipped) {
        st.tipped = true; c.stop(); pose(c, { kind: 'kneel', busy: false });
        st.got.forEach((o, i) => { const a = (i / Math.max(1, st.got.length)) * Math.PI * 2; o.hidden = false; o.x = st.dumpAt.x + Math.cos(a) * 0.035; o.y = st.dumpAt.y + Math.sin(a) * 0.03; o.z = 0.1; o.vz = 0.3; o.vx = o.vy = 0; });
        if (st.got.length) { g.audio.sfx('sparkle'); sayPool(U, c, 'use_gather', it, { count: String(st.got.length) }); const S = g.save.data.life; if (S?.stats) S.stats.sweeps = (S.stats.sweeps || 0) + 1; }
        st.dur = st.t + 1.5;
      }
      return true;
    }
    case 'puppet': {
      // the sock talks (in a squeaky voice), she answers it
      if (every(1.5)) { if (st.turn ^= 1) { g.audio.sfx('squeak', { pitch: rand(1.4, 1.8), vol: 0.35 }); it.squash = 0.4; P.spawn('note', it.x, it.y, it.z + 0.05, { text: pick(['blah', 'hi!', '!', '♪']), color: '#ffe39b', vz: 0.12, life: 1, size: 0.03 }); } else c.setEmotion(pick(['playful', 'joy', 'surprised']), 1); }
      if (once('said', 1.8)) sayPool(U, c, 'use_puppet', it);
      return true;
    }
    case 'bath': {
      if (c.pose) c.pose.splash = Math.sin(st.t * 0.6) > 0.5;
      if (chance(dt * 4)) P.spawn('bubble', it.x + rand(-0.06, 0.06), it.y, it.h * 0.7, { color: pick(['#cfe4ff', '#ffd6f2', '#e6fff4']), vz: 0.1, life: 1.6, size: 0.03 });
      if (c.pose?.splash && every(0.45)) { g.audio.sfx('splash', { vol: 0.25, pitch: 1.3 }); P.burst('bubble', c.x, c.y, it.h, 3, { color: '#9fd8ff' }); }
      const duck = near(U, st, /rubber duck|duck/, 0.5);
      if (duck && once('duck', 3)) { duck.x = it.x + 0.04; duck.y = it.y + 0.02; duck.z = it.h * 0.5; g.audio.sfx('squeak', { pitch: 1.5 }); c.emote('🦆'); }
      c.brain?.add?.('mood', dt * 1); c.brain?.add?.('energy', dt * 0.5);
      if (once('said', 2)) sayPool(U, c, 'use_bath', it);
      return true;
    }
    case 'groom': {
      if (every(0.35)) { g.audio.sfx(st.sub === 'mouth' ? 'scrub' : 'scrub', { vol: 0.3 }); if (st.sub !== 'head' && st.sub !== 'hair') P.spawn('bubble', it.x + rand(-0.02, 0.02), it.y, it.z, { color: '#ffffff', vz: 0.08, life: 0.9, size: 0.018 }); }
      if (once('said', 1.6)) sayPool(U, c, 'use_groom', it);
      if (once('fresh', st.dur - 1.2)) { P.burst('sparkle', c.x, c.y, c.headHeight * 0.8, 8, { color: '#ffffff' }); g.audio.sfx('sparkle'); c.setEmotion('proud', 1.5); c.brain?.add?.('mood', 4); }
      return true;
    }
    case 'key': {
      const T = st.goal;
      if (T && !T.dead) {
        if (dist(c.x, c.y, T.x, T.y) > 0.1) c.moveTo(T.x + 0.06, T.y + 0.03, 0.24);
        else if (!st.unlocked) {
          st.unlocked = true; c.lookAt(T.x, T.y, 2); g.audio.sfx('click2', { pitch: 0.7 }); g.after(0.4, () => g.audio.sfx('chime'));
          P.burst('star', T.x, T.y, T.h, 10, { color: '#ffe39b' }); T.squash = 0.4;
          sayPool(U, c, 'use_key_open', T);
          if (/chest|treasure|box/.test(T.name)) g.after(0.8, () => { if (!T.dead && !U.busy(T)) U.openSurprise(c, T); });
          st.dur = Math.min(st.dur, st.t + 2);
        }
      } else { it.holdSpin = Math.sin(st.t) * 0.6; if (once('said', 1.5)) sayPool(U, c, 'use_key', it); if (every(1.8)) c.lookAt(c.x + rand(-1, 1), c.y + rand(-1, 1), 1); }
      return true;
    }
    case 'compass': {
      if (st.sub !== 'march') { st.turn += dt * 1.6; c.facing = Math.sin(st.turn) > 0 ? 1 : -1; it.holdSpin = st.turn * 2; if (st.turn > 4) { st.sub = 'march'; const a = rand(Math.PI * 2), q = clampWalk(c.x + Math.cos(a) * 0.5, c.y + Math.sin(a) * 0.4); c.moveTo(q.x, q.y, 0.3); c.emote(pick(['🧭', '!', '⬆️'])); sayPool(U, c, 'use_compass', it); } }
      else if (c.arrived(0.04)) { st.dur = Math.min(st.dur, st.t + 0.8); c.emote('✨'); }
      return true;
    }
    case 'trophy': {
      if (chance(dt * 6)) P.spawn('sparkle', it.x + rand(-0.04, 0.04), it.y, it.z + it.h, { color: '#ffe39b', life: 0.7, size: 0.022 });
      if (once('said', 1.2)) sayPool(U, c, 'use_trophy', it);
      c.setEmotion('proud', 0.5);
      return true;
    }
    case 'wave': {
      it.holdSpin = Math.sin(st.t * 6) * 0.5;
      if (c.arrived(0.04) || every(2.4)) { const q = clampWalk(c.x + rand(-0.3, 0.3), c.y + rand(-0.2, 0.2)); c.moveTo(q.x, q.y, 0.16); }
      if (once('said', 1.4)) sayPool(U, c, 'use_flag', it);
      // marching friends join in
      if (once('join', 3)) for (const o of others(g, c, 0.8).slice(0, 2)) { o.brain.set('social', st.dur - st.t, { x: c.x - 0.1, y: c.y + 0.05 }); g.after(0.5, () => o.emote?.('🎉')); }
      return true;
    }
    case 'sign': if (once('said', 1.5)) sayPool(U, c, 'use_sign', it); return true;
    case 'mail': {
      if (once('look', 1.4)) {
        if (chance(0.4)) { spawnAt(g, 'letter', it.x + 0.05, it.y + 0.03, (n) => g.after(0.5, () => { if (!n.dead && !c.using) U.start(c, n, { auto: true }); })); c.setEmotion('joy', 2); sayPool(U, c, 'use_mail_yes', it); }
        else { c.setEmotion('content', 1); sayPool(U, c, 'use_mail_no', it); }
        st.dur = Math.min(st.dur, st.t + 1.5);
      }
      return true;
    }
    case 'feeder': {
      if (every(0.3)) P.spawn('crumb', it.x + rand(-0.02, 0.02), it.y, it.h * 0.8, { color: '#e8c9a0', vz: 0.05, life: 0.6, size: 0.012 });
      if (once('fill', 2)) {
        sayPool(U, c, 'use_feeder', it); pose(c, { kind: 'gaze', point: true });
        if (!it.birdCame && (g.pets?.n || 0) < 6) { it.birdCame = true; g.after(rand(2, 4), () => { const a = rand(Math.PI * 2); spawnAt(g, pick(['bird', 'bird', 'owl', 'butterfly']), it.x + Math.cos(a) * 0.3, it.y + Math.sin(a) * 0.2, (b) => { g.audio.sfx('critter', { v: 'chirp' }); b.fav = c.name; for (const o of g.world.characters) if (dist(o.x, o.y, it.x, it.y) < 1) { o.lookAt(b.x, b.y, 2); o.emote('🐦'); } }); }); }
      }
      return true;
    }
    case 'dance': {
      if (every(0.48)) { it.vz = 0.25; it.vspin = 6; g.audio.sfx('dice', { vol: 0.5 }); it.squash = 0.2; }
      if (once('said', 1.5)) sayPool(U, c, 'use_skeleton', it);
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- stop
export function stopAct2(U, st) {
  const { c, it, u } = st, g = U.g;
  if (!KINDS2.has(u.kind) && !KINDS3.has(u.kind)) return;
  letGo(st);
  if (KINDS3.has(u.kind)) { st.c.pose = null; return; }
  releaseGathered(U, st);
  if (it.tilt && !['pet'].includes(u.kind)) it.tilt = 0;
  if (u.kind === 'pet') {
    g.pets?.petted(it, c);
    const n = (c.data.pets ||= {}); n[it.name] = (n[it.name] || 0) + 1;
    if (n[it.name] === 3) remember(c, { what: `pet-friend:${it.name}`, clause: `the ${it.name} and i are friends now`, kind: 'item', valence: 0.8, item: it.name, activity: `petting the ${it.name}` });
    if (st.sub === 'hug') { it.carriedBy = null; it.z = 0.05; it.vz = 0.2; it.x = c.x + (c.facing || 1) * 0.07; it.y = c.y + 0.03; }
  }
  if (u.kind === 'den' && c.hiding) { hide(c, false); const a = camA(g, it.x, it.y); c.x = it.x + Math.sin(a) * (0.05 + it.r); c.y = it.y + Math.cos(a) * (0.05 + it.r); }
  if (u.kind === 'gather' && st.got && !st.tipped) for (const o of st.got) { o.hidden = false; o.x = c.x + rand(-0.04, 0.04); o.y = c.y + 0.03; o.z = 0.08; }
  if (u.kind === 'vroom' && st.sub === 'robot') it.tilt = 0;
  if (u.kind === 'clock' && st.sub === 'hourglass') it.tilt = 0;
}
