// Pocket Hollow — object behaviour pass 3: tools and clothes.
//   dig      spade / shovel / trowel / rake / hoe: push in, lever, toss; sometimes she digs something up
//            (a shard, a pebble, an acorn, an old key); rakes sweep leaves into a heap
//   tinker   hammer / saw / wrench / screwdriver / toolbox: tap-tap or saw-saw, sparks and sawdust; with practice
//            she makes something (a birdhouse, a stool, a toy boat) which is a real thing with its own use
//   snip     scissors / sewing kit / thread: kneel, snip snip; paper snowflakes and bunting, a bow or a sock puppet
//   mop      mop / duster / vacuum: shuffle about in little loops, bubbles and dust puffs; nudges stray things
//            into a tidy heap (tidy friends glow, messy friends grumble)
//   dressup  dresses, jumpers, coats, aprons…: hold it up against herself, sway, twirl, "how do i look?"
//            and a friend nearby answers
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { resolveItem } from './catalogue.js';
import { rand, pick, chance, dist } from './util.js';

export const KINDS3 = new Set(['dig', 'tinker', 'snip', 'mop', 'dressup']);

const sayPool = (U, c, pool, it, extra = {}) => {
  try {
    const r = lineFor(c, pool, { ...U.g.chat.env(c), itemName: it?.name || 'thing', noExtras: true, ...extra });
    if (r?.text && !U.g.speech.sayingFor(c)) { U.g.speech.say(c, r.text, r.emotion || 'happy', { hold: 2 }); U.g.chat.pushLog?.(c.name, r.text); return true; }
  } catch (e) { console.warn('say', e); }
  return false;
};
const pose = (c, p) => { c.pose = p; c.poseBy = 'use'; };
function hold(st, z, dx = 0.04, dy = 0.02, cap = 0.6) {
  const { c, it } = st;
  it.carry(c, st.dur + 4); it.holdZ = z; it.holdDX = dx; it.holdDY = dy;
  if (it.unit > cap) it.unit = cap;
}
function spawnAt(g, name, x, y, then) { resolveItem(name).then((r) => { if (r.status !== 'ok') return; const [n] = g.items.spawn(r.spec, 1, { x, y }); if (n) { n.vz = 0.45; then?.(n); } }).catch(() => {}); }
const friendNear = (g, c, r = 0.8) => g.world.characters.find((o) => o !== c && !o.anim.sleeping && !o.using && dist(o.x, o.y, c.x, c.y) < r);
const skillOf = (c, k) => ((c.data.craft ||= {})[k] || 0);
const practise = (c, k, n = 1) => { const s = (c.data.craft ||= {}); s[k] = Math.min(20, (s[k] || 0) + n); return s[k]; };

const DIG_FINDS = ['pebble', 'acorn', 'silver acorn', 'seashell', 'old key', 'moon moss', 'potato', 'carrot', 'crystal', 'coin'];
const MAKES = { hammer: ['birdhouse', 'stool', 'toy boat', 'signpost'], saw: ['stool', 'toy boat', 'wooden blocks', 'birdhouse'], wrench: ['toy robot', 'clock', 'toy car'] };

export function beginAct3(U, st) {
  const { c, it, u } = st, nm = it.name;
  switch (u.kind) {
    case 'dig': st.sub = /rake|leaf blower/.test(nm) ? 'rake' : 'dig'; hold(st, 0.35, 0.07, 0.03, 0.75); pose(c, { kind: 'dig' }); return true;
    case 'tinker': {
      st.sub = /saw/.test(nm) ? 'saw' : /wrench|spanner|screwdriver|toolbox|tool box|pliers/.test(nm) ? 'wrench' : 'hammer';
      hold(st, 0.18, 0.08, 0.04, 0.5); pose(c, { kind: st.sub === 'saw' ? 'saw' : 'hammer' });
      return true;
    }
    case 'snip': st.sub = /thread|sewing|knitting|needles|wool|fabric|cloth|button/.test(nm) ? 'sew' : 'cut'; hold(st, 0.2, 0.08, 0.04, 0.4); pose(c, { kind: 'kneel', rate: st.sub === 'cut' ? 11 : 5 }); return true;
    case 'mop': hold(st, 0.3, 0.09, 0.03, 0.8); pose(c, { kind: 'dig' }); st.loop = rand(0, 6); st.ox = c.x; st.oy = c.y; return true;
    case 'dressup': hold(st, 0.48, 0.035, 0.03, 0.6); pose(c, { kind: 'twirl' }); return true;
  }
  return false;
}

export function tickAct3(U, st, dt) {
  const { c, it, u } = st, g = U.g, P = g.particles, nm = it.name;
  st.beat -= dt;
  const every = (s) => { if (st.beat <= 0) { st.beat = s; return true; } return false; };
  const once = (k, at) => { if (!st[k] && st.t > at) { st[k] = true; return true; } return false; };
  const fx = c.x + (c.facing || 1) * 0.07, fy = c.y + 0.04;
  switch (u.kind) {
    case 'dig': {
      if (st.sub === 'rake') {
        if (every(0.7)) { for (let i = 0; i < 3; i++) P.spawn('petal', fx + rand(-0.05, 0.05), fy, 0.01, { vz: 0.08, vx: rand(-0.03, 0.03), vy: 0, life: 1.2, size: 0.02, color: pick(['#e8a24a', '#d9643a', '#c9b04a']) }); g.audio.sfx('whoosh', { vol: 0.25 }); }
        if (once('said', 1.6)) sayPool(U, c, 'use_rake', it);
        if (once('heap', 6)) { P.burst('petal', fx, fy, 0.02, 10, { color: '#e8a24a' }); c.emote('🍂'); c.brain?.add?.('mood', 3); }
        return true;
      }
      if (every(0.77)) { for (let i = 0; i < 4; i++) P.spawn('crumb', fx + rand(-0.02, 0.02), fy, 0.01, { color: '#8a6a4e', vz: rand(0.15, 0.3), vx: -(c.facing || 1) * rand(0.02, 0.06), vy: 0, life: 0.7, size: 0.014 }); g.audio.sfx('dig', { pitch: rand(0.9, 1.1) }); }
      if (once('said', 1.4)) sayPool(U, c, 'use_dig', it);
      if (once('found', 6.5)) {
        const r = Math.random();
        if (r < 0.15 && g.shards) { g.shards.add(1, 'dig', { x: fx, y: fy, z: 0.05 }); c.emote('✨'); sayPool(U, c, 'use_dig_shard', it); }
        else if (r < 0.6) { const f = pick(DIG_FINDS); spawnAt(g, f, fx, fy); c.emote('!'); c.jump?.(0.25); sayPool(U, c, 'use_dig_find', it, { itemName: f }); g.audio.sfx('pop'); remember(c, { what: 'dug:' + f, clause: `i dug up a ${f}`, kind: 'item', valence: 0.6, item: f, activity: 'digging' }); }
        else { c.emote('…'); sayPool(U, c, 'use_dig_nothing', it); }
      }
      return true;
    }
    case 'tinker': {
      const saw = st.sub === 'saw';
      if (every(saw ? 0.22 : 0.45)) {
        g.audio.sfx(saw ? 'saw' : 'clink', { pitch: rand(0.9, 1.15) });
        if (saw) P.spawn('crumb', fx, fy, 0.03, { color: '#e6c48f', vz: 0.1, vx: rand(-0.03, 0.03), vy: 0, life: 0.6, size: 0.01 });
        else if (chance(0.4)) P.burst('sparkle', fx, fy, 0.04, 2, { color: '#ffe39b' });
      }
      if (once('said', 1.5)) sayPool(U, c, 'use_tinker', it);
      if (once('ouch', 3.2) && chance(0.18 - Math.min(0.15, skillOf(c, 'tinker') * 0.01))) { c.emote('💢'); c.kick(1.2); sayPool(U, c, 'use_tinker_ouch', it); }
      if (once('made', 7.5)) {
        const lv = practise(c, 'tinker');
        if (lv >= 3 && chance(0.45)) {
          const thing = pick(MAKES[st.sub] || MAKES.hammer);
          spawnAt(g, thing, fx + 0.03, fy); P.burst('star', fx, fy, 0.08, 8, { color: '#ffe39b' }); g.audio.sfx('sparkle'); c.jump?.(0.3);
          sayPool(U, c, 'use_tinker_made', it, { itemName: thing });
          remember(c, { what: 'made:' + thing, clause: `i made a ${thing} all by myself`, kind: 'item', valence: 0.8, item: thing, activity: 'making things' });
        } else { c.emote(lv < 3 ? '🔧' : '…'); sayPool(U, c, 'use_tinker_practice', it); }
      }
      return true;
    }
    case 'snip': {
      if (st.sub === 'cut') { if (every(0.3)) { g.audio.sfx('snip', { pitch: rand(0.95, 1.2) }); P.spawn('confetti', fx, fy, 0.05, { vz: 0.05, vx: rand(-0.02, 0.02), vy: 0, life: 1, size: 0.012, color: pick(['#fff6f0', '#ffd6e4', '#cfe4ff']) }); } }
      else if (every(0.6)) { P.spawn('sparkle', fx, fy, 0.05, { vz: 0.05, life: 0.6, size: 0.01, color: '#ffb3c7' }); }
      if (once('said', 1.4)) sayPool(U, c, st.sub === 'cut' ? 'use_snip' : 'use_sew', it);
      if (once('made', 6.5)) {
        practise(c, 'craft');
        const thing = st.sub === 'cut' ? pick(['paper snowflake', 'bunting', 'paper crown', 'paper plane']) : pick(['bow', 'sock puppet', 'scarf', 'patchwork cushion']);
        spawnAt(g, thing, fx, fy); P.burst('heart', fx, fy, 0.08, 4); g.audio.sfx('chime');
        sayPool(U, c, 'use_craft_made', it, { itemName: thing });
      }
      return true;
    }
    case 'mop': {
      // little loops round where she started
      st.loop += dt * 1.6;
      const tx = st.ox + Math.cos(st.loop) * 0.12, ty = st.oy + Math.sin(st.loop) * 0.07;
      c.moveTo(tx, ty, 0.08);
      it.holdSpin = Math.sin(st.t * 5) * 0.4;
      if (every(0.35)) P.spawn(/duster/.test(nm) ? 'dust' : 'bubble', c.x + rand(-0.04, 0.04), c.y + 0.03, 0.01, { vz: 0.06, life: 0.9, size: 0.016, color: '#cfeaff' });
      if (every(1.1)) g.audio.sfx('scrub', { vol: 0.3 });
      // nudge stray small things into a heap at her start spot
      if (chance(dt * 0.6)) {
        const stray = (g.items.live() || []).find((i) => i !== it && !i.carriedBy && !i.held && !i.wornBy && i.unit < 0.9 && dist(i.x, i.y, c.x, c.y) < 0.12 && dist(i.x, i.y, st.ox, st.oy) > 0.06);
        if (stray) { stray.vx = (st.ox - stray.x) * 1.4; stray.vy = (st.oy - stray.y) * 1.4; stray.vz = 0.2; st.tidied = (st.tidied || 0) + 1; }
      }
      if (once('said', 1.5)) sayPool(U, c, 'use_mop', it);
      if (once('done', 8)) { const tidy = (c.data.traits?.tidiness ?? 0) > 0; c.brain?.add?.('mood', tidy ? 8 : -2); c.emote(tidy ? '✨' : '😮‍💨'); if (st.tidied) sayPool(U, c, 'use_mop_done', it); }
      return true;
    }
    case 'dressup': {
      if (once('said', 1.2)) sayPool(U, c, 'use_dressup', it);
      if (every(1.6)) P.spawn('sparkle', c.x + rand(-0.05, 0.05), c.y, c.headHeight * rand(0.3, 0.7), { vz: 0.08, life: 0.8, size: 0.016, color: it.hex || '#ffb3c7' });
      if (once('ask', 3.5)) {
        const f = friendNear(g, c);
        if (f) { f.lookAt(c.x, c.y, 3); g.after(1.4, () => { sayPool(U, f, 'use_dressup_friend', it); f.emote(pick(['💖', '✨', '👏'])); }); c.emote('?'); }
        else { c.emote('💖'); }
      }
      if (once('twirl', 5.5)) { c.jump?.(0.2); g.audio.sfx('sparkle', { vol: 0.4 }); c.setEmotion('joy', 2); c.brain?.add?.('mood', 4); }
      return true;
    }
  }
  return false;
}
