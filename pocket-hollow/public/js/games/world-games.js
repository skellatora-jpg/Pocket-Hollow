// Phase 14: games played out in the hollow itself, with the real characters.
//  Tag (they run from your finger; or they chase each other), Fetch & Catch (tap to throw), Tiny Racing
//  (friends ride spawned things across the hollow; tap to cheer), and Hide & Seek with a friend as the seeker.
// Each sets shelf.world = { update(dt), onPointer(e) -> handled?, end(early) } while it runs.
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { rand, pick, chance, clamp, dist, lerp } from '../util.js';
import { personaFor, practise } from './ai.js';

const R = 0.7;   // keep games inside this radius of the main island
const inside = (x, y, r = R) => { const d = Math.hypot(x, y / 0.85); return d > r ? { x: (x / d) * r, y: (y / d) * r } : { x, y }; };
function banner(shelf, html) { const b = el('div', { class: 'place-banner gm-world-banner', role: 'status' }); shelf.g.ui.root.append(b); return b; }
function grab(cs) { for (const c of cs) { c.brain?.set('use', 9999); c.using = null; c.stop?.(); } }
function release(cs) { for (const c of cs) { if (c.brain?.state === 'use') c.brain.set('idle', rand(1.5, 3)); } }
function say(shelf, c, pool, extra = {}) { const g = shelf.g, l = lineFor(c, pool, { ...g.chat.env(c), ...extra }); if (l?.text) g.chat.say(c, l.text, l.emotion); return l; }
function screenHit(g, cs, sx, sy, r = 60) {
  let best = null, bd = r;
  for (const c of cs) { const p = g.renderer.project(c.x, c.y, c.headHeight * 0.5); const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = c; } }
  return best;
}
function recordAll(shelf, def, cs, winners) {
  for (const c of cs) { const r = shelf.rec(c, def.id), w = winners.includes(c); r[w ? 'w' : 'l']++; practise(c, def.id, w); remember(c, { what: 'game:' + def.id, clause: w ? `i won at ${def.name.toLowerCase()}` : `we played ${def.name.toLowerCase()}`, kind: 'activity', valence: 0.7, activity: def.name.toLowerCase() }); }
}

// ================= 🏃 Tag =================
function tag(shelf, def, mode, players) {
  const g = shelf.g, watch = mode === 'watch';
  const cs = shelf.awake().slice(0, 4); if (!cs.length || (watch && cs.length < 2)) { g.ui.toast(watch ? 'Tag needs two awake friends to watch 🏃' : 'Everyone is napping 💤'); return; }
  grab(cs);
  const W = { t: 0, dur: (shelf.calm ? 75 : 55) * (watch ? 0.7 : 1), ptr: null, tagged: new Set(), it: watch ? pick(cs) : null, itCount: new Map(cs.map((c) => [c, 0])), freeze: 2, tagCool: 0, done: false };
  const B = banner(shelf);
  const txt = el('span'); B.append(txt, el('button', { class: 'pm-chip', onclick: () => W.end(true) }, 'Stop'));
  const show = () => { txt.textContent = watch ? `🏃 ${W.it.name} is it!` : `🏃 Tap your friends to tag them! Tagged: ${W.tagged.size} of ${cs.length}`; };
  show();
  if (!watch) for (const c of cs) say(shelf, c, 'game_race_go');
  else say(shelf, W.it, 'game_invite', { itemName: 'tag' });
  W.onPointer = (e) => {
    const p = g.renderer.unproject(e.clientX, e.clientY); W.ptr = { x: p.x, y: p.y, t: g.time };
    if (e.type !== 'pointerdown' || watch) return false;
    const c = screenHit(g, cs.filter((x) => !W.tagged.has(x)), e.clientX, e.clientY, 70);
    if (!c) return false;
    W.tagged.add(c); c.stop(); c.jump(0.6); g.audio.sfx('pop', { pitch: c.look.voice }); g.particles.burst('heart', c.x, c.y, 0.12, 8);
    say(shelf, c, 'game_tagged');
    const k = W.tagged.size; c.moveTo(-0.5 + k * 0.22, 0.62, 0.3);
    show(); if (W.tagged.size >= cs.length) g.after(1.2, () => W.end(false));
    return true;
  };
  W.update = (dt) => {
    if (W.done) return; W.t += dt;
    if (W.t >= W.dur) return W.end(false);
    if (!watch) {
      for (const c of cs) {
        if (W.tagged.has(c)) continue;
        const pr = personaFor(c, 'tag'), sp = 0.26 + pr.skill * 0.1 + (c.brain?.s.energy ?? 60) / 1000;
        const ptr = W.ptr && g.time - W.ptr.t < 2.5 ? W.ptr : null;
        if (ptr && dist(c.x, c.y, ptr.x, ptr.y) < 0.38) {
          let dx = c.x - ptr.x, dy = c.y - ptr.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
          let tgt = { x: c.x + dx * 0.25, y: c.y + dy * 0.25 };
          if (Math.hypot(tgt.x, tgt.y / 0.85) > R) tgt = { x: c.x - dy * 0.25 * (c.id < 'm' ? 1 : -1), y: c.y + dx * 0.25 * (c.id < 'm' ? 1 : -1) };   // at the edge: dodge sideways
          tgt = inside(tgt.x, tgt.y); c.moveTo(tgt.x, tgt.y, sp);
        } else if (c.arrived?.(0.04)) { const p = inside(rand(-0.6, 0.6), rand(-0.45, 0.5)); c.moveTo(p.x, p.y, 0.14); }
      }
      return;
    }
    // watch: whoever is "it" chases the nearest friend; the others run when it gets close
    W.freeze -= dt; W.tagCool -= dt;
    const it = W.it, others = cs.filter((c) => c !== it);
    const prey = others.slice().sort((a, b) => dist(a.x, a.y, it.x, it.y) - dist(b.x, b.y, it.x, it.y))[0];
    if (W.freeze <= 0 && prey) it.moveTo(prey.x, prey.y, 0.27 + personaFor(it, 'tag').skill * 0.08);
    else it.stop();
    for (const c of others) {
      if (dist(c.x, c.y, it.x, it.y) < 0.32) { let dx = c.x - it.x, dy = c.y - it.y; const d = Math.hypot(dx, dy) || 1; let t = inside(c.x + (dx / d) * 0.22, c.y + (dy / d) * 0.22); if (Math.hypot(t.x - c.x, t.y - c.y) < 0.05) t = inside(c.x - dy / d * 0.25, c.y + dx / d * 0.25); c.moveTo(t.x, t.y, 0.25 + personaFor(c, 'tag').skill * 0.07); }
      else if (c.arrived?.(0.04)) { const p = inside(rand(-0.6, 0.6), rand(-0.45, 0.5)); c.moveTo(p.x, p.y, 0.12); }
    }
    if (prey && W.freeze <= 0 && W.tagCool <= 0 && dist(prey.x, prey.y, it.x, it.y) < 0.065) {
      W.itCount.set(prey, W.itCount.get(prey) + 1); W.it = prey; W.freeze = 1.6; W.tagCool = 2; prey.stop(); prey.jump(0.5); it.cheer?.();
      g.audio.sfx('pop'); g.particles.burst('sparkle', prey.x, prey.y, 0.1, 8);
      say(shelf, prey, 'game_tagged'); show();
    }
  };
  W.end = (early) => {
    if (W.done) return; W.done = true; B.remove(); shelf.world = null; release(cs);
    if (early && !W.tagged.size && !watch) return;
    if (watch) {
      const order = cs.slice().sort((a, b) => W.itCount.get(a) - W.itCount.get(b));
      recordAll(shelf, def, cs, [order[0]]);
      const P = [order[0], order[order.length - 1]].map((c) => ({ kind: 'char', c, name: c.name, col: '#fff' }));
      shelf.finish({ def, mode, players: P, winner: 0, quiet: false, scores: P.map((p) => W.itCount.get(p.c)) });
    } else {
      const all = W.tagged.size >= cs.length;
      recordAll(shelf, def, cs, all ? [] : cs.filter((c) => !W.tagged.has(c)));
      shelf.finish({ def, mode, players: [{ kind: 'you', name: 'you' }, { kind: 'char', c: cs[0], name: cs[0].name, shadow: true }], solo: true, score: W.tagged.size * 3 + (all ? 3 : 0), quiet: true, records: false });
      for (const c of cs) g.after(rand(0.5, 2), () => c.jump?.(0.4));
    }
  };
  shelf.world = W;
}

// ================= 🎾 Fetch & Catch =================
async function fetch(shelf, def, mode, players) {
  const g = shelf.g, watch = mode === 'watch';
  const fetcher = watch ? players[1].c : players[1].c, thrower = watch && !players[1].shadow ? players[0].c : null;
  if (!fetcher || fetcher === thrower) { if (watch) g.ui.toast('Fetch needs two friends to watch 🎾'); if (watch) return; }
  const ball = await g.items?.spawnByName?.('ball', { x: 0, y: 0.35 }); if (!ball) { g.ui.toast('Couldn\'t find a ball 🎾'); return; }
  grab([fetcher, thrower].filter(Boolean));
  const W = { throws: 0, max: 6, pts: 0, catches: 0, phase: 'ready', fly: null, done: false };
  const home = { x: 0, y: 0.42 };
  fetcher.moveTo(home.x + 0.08, home.y, 0.3); if (thrower) thrower.moveTo(home.x - 0.08, home.y + 0.04, 0.3);
  const B = banner(shelf);
  const show = () => B.replaceChildren(el('span', {}, watch ? `🎾 ${thrower?.name || 'Someone'} throws, ${fetcher.name} fetches · ${W.throws}/${W.max}` : W.phase === 'ready' ? `🎾 Tap a spot to throw! (${W.throws}/${W.max}) · ${W.pts} pts` : `🎾 ${fetcher.name} is fetching… · ${W.pts} pts`), el('button', { class: 'pm-chip', onclick: () => W.end(true) }, 'Stop'));
  show();
  const throwTo = (x, y) => {
    if (W.phase !== 'ready' || W.done) return;
    const t = inside(x, y, 0.72), from = { x: ball.x, y: ball.y };
    ball.carriedBy = null; ball.held = true; W.throws++;
    W.fly = { from, to: t, k: 0, dur: 0.8 + dist(from.x, from.y, t.x, t.y) * 0.6 };
    W.phase = 'fly'; g.audio.sfx('boing', { pitch: 1.2 });
    const pr = personaFor(fetcher, 'fetch');
    fetcher.moveTo(t.x, t.y, 0.3 + pr.skill * 0.12); show();
  };
  W.onPointer = (e) => { if (watch || e.type !== 'pointerdown') return false; if (W.phase !== 'ready') return true; const p = g.renderer.unproject(e.clientX, e.clientY); throwTo(p.x, p.y); return true; };
  W.aiT = 1.5;
  W.update = (dt) => {
    if (W.done) return;
    if (ball.dead) return W.end(true);
    if (watch && W.phase === 'ready') { W.aiT -= dt; if (W.aiT <= 0) { W.aiT = rand(1.2, 2); const p = inside(rand(-0.6, 0.6), rand(-0.4, 0.3)); thrower?.jump(0.3); throwTo(p.x, p.y); } }
    if (W.phase === 'fly') {
      const F = W.fly; F.k = Math.min(1, F.k + dt / F.dur);
      ball.x = lerp(F.from.x, F.to.x, F.k); ball.y = lerp(F.from.y, F.to.y, F.k); ball.z = Math.sin(F.k * Math.PI) * 0.32 + 0.02; ball.vx = ball.vy = ball.vz = 0;
      if (F.k > 0.55 && dist(fetcher.x, fetcher.y, ball.x, ball.y) < 0.07) { // caught in the air!
        ball.held = false; ball.carry(fetcher, 99); fetcher.jump(0.7); W.catches++; W.pts += 2; g.audio.sfx('chime', { pitch: 1.3 }); g.particles.burst('sparkle', ball.x, ball.y, 0.2, 10);
        say(shelf, fetcher, 'game_fetch'); W.phase = 'return'; fetcher.moveTo(home.x + 0.08, home.y, 0.28); show(); return;
      }
      if (F.k >= 1) { ball.held = false; ball.vz = 0.25; W.phase = 'chase'; g.audio.sfx('tap'); }
    } else if (W.phase === 'chase') {
      if (dist(fetcher.x, fetcher.y, ball.x, ball.y) > 0.05) { if (fetcher.arrived?.(0.03)) fetcher.moveTo(ball.x, ball.y, 0.3); }
      else { ball.carry(fetcher, 99); W.pts += 1; W.phase = 'return'; fetcher.moveTo(home.x + 0.08, home.y, 0.28); show(); }
    } else if (W.phase === 'return') {
      if (fetcher.arrived?.(0.03)) {
        ball.carriedBy = null; ball.x = home.x; ball.y = home.y - 0.04; ball.z = 0.02; ball.vx = ball.vy = ball.vz = 0;
        fetcher.lookAt(...g.chat.cameraSpot(fetcher), 2); if (chance(0.5)) say(shelf, fetcher, 'game_fetch');
        W.phase = 'ready'; show();
        if (W.throws >= W.max) g.after(1, () => W.end(false));
      }
    }
  };
  W.end = (early) => {
    if (W.done) return; W.done = true; B.remove(); shelf.world = null; release([fetcher, thrower].filter(Boolean));
    g.after(4, () => { if (!ball.dead && !ball.treasured) ball.remove(); });
    if (early && !W.throws) return;
    recordAll(shelf, def, [fetcher], W.catches >= 2 ? [fetcher] : []);
    const P = watch ? [{ kind: 'char', c: fetcher, name: fetcher.name }, { kind: 'char', c: thrower || fetcher, name: (thrower || fetcher).name, shadow: true }] : [{ kind: 'you', name: 'you' }, { kind: 'char', c: fetcher, name: fetcher.name, shadow: true }];
    shelf.finish({ def, mode, players: P, solo: true, score: W.pts, coop: true, quiet: true, records: false });
    g.after(0.5, () => { fetcher.cheer?.(); say(shelf, fetcher, W.catches ? 'game_victory' : 'game_fetch'); });
  };
  shelf.world = W;
}

// ================= 🏁 Tiny Racing =================
const RIDES = [['skateboard', 1.08], ['broom', 1.12], ['turtle', 0.9], ['snail', 0.82], ['rubber duck', 1], ['sled', 1.04], ['leaf', 0.96], ['cloud', 1.06], ['scooter', 1.1], ['teacup', 0.94]];
async function race(shelf, def, mode, players) {
  const g = shelf.g, watch = mode === 'watch';
  const cs = shelf.awake().slice(0, 4); if (cs.length < (watch ? 2 : 1)) { g.ui.toast('Racing needs friends who are awake 🏁'); return; }
  grab(cs);
  const lanes = cs.map((c, i) => -0.22 + (i - (cs.length - 1) / 2) * -0.16 + 0.2);
  const rides = [];
  for (let i = 0; i < cs.length; i++) { const [name, sp] = pick(RIDES); let it = null; try { it = await g.items?.spawnByName?.(name, { x: -0.62, y: lanes[i] }); } catch { /* */ } rides.push({ it, sp: it ? sp : 1, name }); }
  const W = { phase: 'pick', mine: watch ? null : players[1]?.c || cs[0], t: 0, count: 3, boost: new Map(cs.map((c) => [c, 0])), order: [], done: false, surge: cs.map(() => rand(10)) };
  cs.forEach((c, i) => { c.x = -0.62; c.y = lanes[i]; c.stop(); c.lookAt(0.6, lanes[i], 99); g.particles.burst('sparkle', c.x, c.y, 0.05, 6); });
  const B = banner(shelf);
  const show = () => {
    if (W.phase === 'pick' && !watch) B.replaceChildren(el('span', {}, '🏁 Who will you cheer for?'), ...cs.map((c) => el('button', { class: 'pm-chip' + (c === W.mine ? ' on' : ''), onclick: () => { W.mine = c; go(); } }, c.name)), el('button', { class: 'pm-chip', onclick: () => W.end(true) }, 'Stop'));
    else if (W.phase === 'count') B.replaceChildren(el('span', {}, `🏁 ${W.count > 0 ? W.count + '…' : 'GO!'}`));
    else if (W.phase === 'race') B.replaceChildren(el('span', {}, watch ? '🏁 Go go go!' : `🏁 Tap anywhere to cheer for ${W.mine.name}!`), ...(watch ? [] : [el('button', { class: 'pm-chip mint', onclick: () => cheer() }, '📣 Cheer')]), el('button', { class: 'pm-chip', onclick: () => W.end(true) }, 'Stop'));
  };
  const cheer = () => { if (W.phase !== 'race' || !W.mine || W.order.includes(W.mine)) return; W.boost.set(W.mine, Math.min(0.12, W.boost.get(W.mine) + 0.03)); g.particles.burst('sparkle', W.mine.x, W.mine.y, 0.15, 3, { color: '#ffe39b' }); g.audio.sfx('tap', { pitch: 1.3 }); };
  const go = async () => {
    W.phase = 'count'; show();
    for (W.count = 3; W.count >= 0; W.count--) { show(); g.audio.sfx(W.count ? 'tap' : 'chime', { pitch: W.count ? 1 : 1.3 }); await new Promise((r) => setTimeout(r, 700)); if (W.done) return; }
    say(shelf, pick(cs), 'game_race_go');
    W.phase = 'race'; show();
  };
  W.onPointer = (e) => { if (watch || e.type !== 'pointerdown' || W.phase !== 'race') return false; cheer(); return true; };
  W.update = (dt) => {
    if (W.done || W.phase !== 'race') { cs.forEach((c, i) => { const r = rides[i].it; if (r && !r.dead) { r.held = true; r.x = c.x; r.y = c.y - 0.006; r.z = 0; } }); return; }
    W.t += dt;
    cs.forEach((c, i) => {
      const r = rides[i];
      if (W.order.includes(c)) { if (r.it && !r.it.dead) { r.it.x = c.x; r.it.y = c.y - 0.006; } return; }
      const pr = personaFor(c, 'race');
      W.surge[i] += dt * rand(0.6, 1.4);
      const sp = (0.15 + pr.skill * 0.04 + Math.sin(W.surge[i] * 1.7) * 0.03) * r.sp * (0.9 + (c.brain?.s.energy ?? 60) / 600) + W.boost.get(c);
      W.boost.set(c, Math.max(0, W.boost.get(c) - dt * 0.05));
      c.moveTo(0.85, lanes[i], sp); c.y = lanes[i];
      if (r.it && !r.it.dead) { r.it.held = true; r.it.x = c.x; r.it.y = c.y - 0.006; r.it.z = 0; r.it.spin = 0; }
      if (c.x >= 0.62) { W.order.push(c); c.jump(0.5); if (W.order.length === 1) { c.cheer?.(); g.particles.burst('confetti', c.x, c.y, 0.3, 20); g.audio.sfx('chime', { pitch: 1.3 }); say(shelf, c, 'game_victory'); } }
    });
    if (W.order.length === cs.length || W.t > 25) W.end(false);
  };
  W.end = (early) => {
    if (W.done) return; W.done = true; B.remove(); shelf.world = null; release(cs);
    for (const r of rides) if (r.it && !r.it.dead) { r.it.held = false; const it = r.it; g.after(5, () => { if (!it.dead && !it.treasured) it.remove(); }); }
    if (early && !W.order.length) return;
    const first = W.order[0] || cs[0];
    recordAll(shelf, def, cs, [first]);
    if (watch) { const P = [first, cs.find((c) => c !== first) || first].map((c) => ({ kind: 'char', c, name: c.name })); shelf.finish({ def, mode, players: P, winner: 0, quiet: true, records: false }); }
    else { const place = W.order.indexOf(W.mine); shelf.finish({ def, mode, players: [{ kind: 'you', name: 'you' }, { kind: 'char', c: W.mine, name: W.mine.name, shadow: true }], solo: true, score: place === 0 ? 8 : place === 1 ? 4 : 2, coop: place === 0, quiet: true, records: false }); }
    g.ui.toast(`🏁 ${W.order.map((c, i) => `${['🥇', '🥈', '🥉', '🎀'][i]} ${c.name}`).join('  ')}`, { icon: '🏁', ms: 4200 });
  };
  shelf.world = W;
  if (watch) go(); else { show(); if (cs.length === 1) { W.mine = cs[0]; go(); } }
}

// ================= 🙈 Hide & Seek with a friend seeking (watch mode) =================
async function hideWatch(shelf, def, mode, players) {
  const g = shelf.g, seeker = players[0].c;
  const hiders = shelf.awake().filter((c) => c !== seeker).slice(0, 3);
  if (!hiders.length) { g.ui.toast('Hide & seek needs two awake friends to watch 🙈'); return; }
  grab([seeker, ...hiders]);
  const spots = (g.items?.live?.() || []).filter((it) => Math.hypot(it.x, it.y) < 0.75 && !it.held).map((it) => ({ x: it.x, y: it.y }));
  const props = [];
  while (spots.length < hiders.length + 3) { const a = rand(Math.PI * 2), r = rand(0.35, 0.62), p = { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 }; spots.push(p); g.items?.spawnByName?.(pick(['bush', 'tree', 'box', 'mushroom', 'pumpkin']), p).then((it) => it && props.push(it)); }
  const free = spots.slice().sort(() => Math.random() - 0.5);
  const W = { phase: 'count', t: 0, found: 0, hid: hiders.map((c, i) => ({ c, spot: free[i], found: false })), visit: [], done: false };
  const B = banner(shelf);
  const show = () => B.replaceChildren(el('span', {}, W.phase === 'count' ? `🙈 ${seeker.name} is counting… everyone hide!` : `🔎 ${seeker.name} is seeking · found ${W.found} of ${hiders.length}`), el('button', { class: 'pm-chip', onclick: () => W.end(true) }, 'Stop'));
  show();
  seeker.moveTo(0, 0.45, 0.3); seeker.lookAt(...g.chat.cameraSpot(seeker), 6);
  for (const h of W.hid) h.c.moveTo(h.spot.x, h.spot.y - 0.055, 0.42);
  const pr = personaFor(seeker, 'hide');
  W.visit = free.slice().sort((a, b) => { const ha = W.hid.some((h) => h.spot === a) ? -pr.skill * 0.4 : 0, hb = W.hid.some((h) => h.spot === b) ? -pr.skill * 0.4 : 0; return ha - hb + rand(-0.3, 0.3); });
  W.update = (dt) => {
    if (W.done) return; W.t += dt;
    if (W.phase === 'count') {
      if (W.t > 4.5) { for (const h of W.hid) { h.c.x = h.spot.x; h.c.y = h.spot.y - 0.055; h.c.stop(); g.minigames?.setHidden(h.c, true); } W.phase = 'seek'; g.audio.sfx('giggle'); say(shelf, seeker, 'game_race_go'); show(); }
      return;
    }
    for (const h of W.hid) if (!h.found) { h.c.x = h.spot.x; h.c.y = h.spot.y - 0.055; h.c.stop(); }
    if (seeker.arrived?.(0.04)) {
      const at = W.cur;
      if (at) { const h = W.hid.find((x) => x.spot === at && !x.found); if (h) { h.found = true; W.found++; g.minigames?.setHidden(h.c, false); h.c.y = at.y + 0.06; h.c.jump(0.6); seeker.cheer?.(); g.particles.burst('sparkle', at.x, at.y, 0.1, 12); g.audio.sfx('giggle', { pitch: h.c.look.voice }); say(shelf, h.c, 'hide_found'); show(); } else { seeker.emote('?', '#fff1dc'); } }
      if (W.hid.every((x) => x.found)) return W.end(false);
      W.cur = W.visit.shift() || pick(W.hid.filter((x) => !x.found)).spot;
      seeker.moveTo(W.cur.x, W.cur.y + 0.07, 0.24);
    }
    if (W.t > 70) W.end(false);
  };
  W.end = (early) => {
    if (W.done) return; W.done = true; B.remove(); shelf.world = null;
    for (const h of W.hid) { g.minigames?.setHidden(h.c, false); if (!h.found) { h.c.y = h.spot.y + 0.06; h.c.jump(0.5); } }
    release([seeker, ...hiders]);
    g.after(6, () => { for (const it of props) if (!it.dead) it.remove(); });
    if (early && !W.found) return;
    const all = W.found === hiders.length;
    recordAll(shelf, def, [seeker, ...hiders], all ? [seeker] : W.hid.filter((h) => !h.found).map((h) => h.c));
    shelf.finish({ def, mode, players: [{ kind: 'char', c: seeker, name: seeker.name }, { kind: 'char', c: hiders[0], name: hiders[0].name }], winner: all ? 0 : 1, quiet: true, records: false });
  };
  shelf.world = W;
}

export const WORLD_GAMES = { tag, fetch, race, hide: (shelf, def, mode, players) => (mode === 'watch' ? hideWatch(shelf, def, mode, players) : shelf.g.minigames?.start('hide')) };
