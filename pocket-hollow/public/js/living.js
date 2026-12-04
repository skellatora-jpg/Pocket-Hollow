// Phase 9: a living world.
// - Weather drifts with the season and cross-fades (and /weather lets you pick).
// - Characters react to weather: shelter or dance in rain, catch snowflakes, chase petals/leaves, laze in mist.
// - Time-of-day moods: morning stretches, evening wind-down, sleepy nights.
// - Dreams that hint at real memories (favourite items, friends, you).
// - Little critters (butterflies, birds, frogs in the rain, a bunny) that characters notice and chase.
import * as THREE from 'three';
import { W, toon, outline, nightness } from './render.js';
import { lineFor } from './dialogue.js';
import { favouriteItem, remember } from './memory.js';
import { season } from './menu.js';
import { rand, pick, chance, clamp, dist, TAU } from './util.js';

export const WEATHERS = ['clear', 'rain', 'snow', 'petals', 'leaves', 'mist'];
const WX_ICON = { clear: '☀️', rain: '🌧️', snow: '❄️', petals: '🌸', leaves: '🍂', mist: '🌫️' };
// Season weights: what the sky likes to do this time of year.
const SEASON_WX = {
  winter: { clear: 3, snow: 4, mist: 2, rain: 1 },
  spring: { clear: 3, petals: 4, rain: 2, mist: 1 },
  summer: { clear: 5, rain: 2, petals: 1, mist: 1 },
  autumn: { clear: 3, leaves: 4, rain: 2, mist: 2 },
};
const MAX_CRITTERS = 4;

function weighted(w) { const tot = Object.values(w).reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (const [k, v] of Object.entries(w)) { if ((r -= v) <= 0) return k; } return 'clear'; }
export function todBucket(dayT) { if (dayT >= 0.22 && dayT < 0.42) return 'morning'; if (dayT >= 0.42 && dayT < 0.68) return 'day'; if (dayT >= 0.68 && dayT < 0.82) return 'evening'; return 'night'; }

// ---------- critter models ----------
function critterModel(kind) {
  const g = new THREE.Group(), parts = {};
  const add = (geo, color, pos, opts = {}) => { const m = new THREE.Mesh(geo, toon(color, opts)); m.position.set(...pos); g.add(m); return m; };
  if (kind === 'butterfly') {
    const col = pick(['#ffb3d1', '#ffd27a', '#b9a6ff', '#8fe0ff']);
    add(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), '#4a3555', [0, 0, 0]).rotation.x = Math.PI / 2;
    const wing = new THREE.CircleGeometry(0.13, 12);
    for (const s of [-1, 1]) { const piv = new THREE.Group(); const w = new THREE.Mesh(wing, toon(col, { side: THREE.DoubleSide })); w.position.x = s * 0.12; w.rotation.x = -Math.PI / 2; piv.add(w); g.add(piv); parts[s < 0 ? 'wl' : 'wr'] = piv; }
  } else if (kind === 'bird') {
    const col = pick(['#8fb8ff', '#ff9d7a', '#c8a07a']);
    const body = add(new THREE.SphereGeometry(0.14, 14, 10), col, [0, 0.14, 0]); body.scale.set(1, 0.9, 1.25); outline(body, 0.02);
    const head = add(new THREE.SphereGeometry(0.09, 12, 10), col, [0, 0.27, 0.12]); outline(head, 0.02);
    add(new THREE.ConeGeometry(0.03, 0.08, 8), '#ffc04d', [0, 0.26, 0.23]).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.018, 6, 6), '#2b1d33', [s * 0.05, 0.3, 0.19]);
    add(new THREE.ConeGeometry(0.06, 0.12, 6), col, [0, 0.16, -0.2]).rotation.x = -Math.PI / 2.4;
  } else if (kind === 'frog') {
    const body = add(new THREE.SphereGeometry(0.16, 14, 10), '#7dcf7a', [0, 0.1, 0]); body.scale.set(1.15, 0.7, 1); outline(body, 0.02);
    for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.06, 10, 8), '#9be096', [s * 0.08, 0.2, 0.06]); outline(e, 0.015); add(new THREE.SphereGeometry(0.03, 8, 6), '#2b1d33', [s * 0.08, 0.22, 0.11]); }
    add(new THREE.SphereGeometry(0.03, 8, 6), '#ff9db5', [0.1, 0.12, 0.13]).scale.set(1, 0.5, 0.5);
  } else { // bunny
    const body = add(new THREE.SphereGeometry(0.16, 14, 10), '#fff4ea', [0, 0.15, 0]); body.scale.set(1, 0.95, 1.15); outline(body, 0.02);
    const head = add(new THREE.SphereGeometry(0.11, 12, 10), '#fff4ea', [0, 0.3, 0.14]); outline(head, 0.02);
    for (const s of [-1, 1]) { const ear = add(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), '#fff4ea', [s * 0.05, 0.47, 0.11]); ear.rotation.z = s * 0.2; outline(ear, 0.015); add(new THREE.SphereGeometry(0.016, 6, 6), '#2b1d33', [s * 0.05, 0.33, 0.24]); }
    add(new THREE.SphereGeometry(0.05, 8, 8), '#ffffff', [0, 0.17, -0.18]);
    add(new THREE.SphereGeometry(0.018, 6, 6), '#ff9db5', [0, 0.3, 0.25]);
  }
  g.userData.parts = parts;
  return g;
}

class Critter {
  constructor(sys, kind) {
    this.sys = sys; this.kind = kind; this.t = 0; this.life = rand(25, 45); this.fade = 0; this.dead = false;
    const a = rand(0, TAU), r = 0.95;
    this.x = Math.cos(a) * r; this.y = Math.sin(a) * r * 0.9; this.z = kind === 'butterfly' ? rand(0.12, 0.25) : 0;
    this.vz = 0; this.heading = a + Math.PI; this.wander();
    this.model = critterModel(kind); this.model.scale.setScalar(0.001);
    sys.scene.add(this.model);
    this.noticed = new Set();
  }
  wander() { const a = rand(0, TAU), r = rand(0, 0.7); this.tx = Math.cos(a) * r; this.ty = Math.sin(a) * r * 0.85; this.pause = rand(0.5, 2.5); }
  leave() { if (this.leaving) return; this.leaving = true; const a = Math.atan2(this.y, this.x) + rand(-0.4, 0.4); this.tx = Math.cos(a) * 1.4; this.ty = Math.sin(a) * 1.4; this.pause = 0; }
  update(dt) {
    this.t += dt; this.life -= dt;
    this.fade = this.leaving ? Math.max(0, this.fade - dt * 0.8) : Math.min(1, this.fade + dt);
    if (this.life < 0) this.leave();
    if (this.leaving && (this.fade <= 0 || Math.hypot(this.x, this.y) > 1.3)) { this.dead = true; return; }
    // shy of anything that runs at them
    let flee = null;
    for (const c of this.sys.g.world.characters) { const d = dist(c.x, c.y, this.x, this.y); if (d < 0.14 && !c.anim.sleeping) flee = c; }
    if (flee && !this.leaving) { const a = Math.atan2(this.y - flee.y, this.x - flee.x); this.tx = clamp(this.x + Math.cos(a) * 0.35, -0.8, 0.8); this.ty = clamp(this.y + Math.sin(a) * 0.35, -0.75, 0.75); this.pause = 0; this.scared = 1; }
    this.scared = Math.max(0, (this.scared || 0) - dt);
    const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy);
    const speed = { butterfly: 0.12, bird: 0.16, frog: 0.2, bunny: 0.24 }[this.kind] * (this.scared ? 1.8 : 1) * (this.leaving ? 1.4 : 1);
    if (this.kind === 'butterfly') {
      if (d < 0.05) this.wander();
      this.x += (dx / (d || 1)) * speed * dt + Math.sin(this.t * 3.1) * 0.03 * dt; this.y += (dy / (d || 1)) * speed * dt + Math.cos(this.t * 2.3) * 0.03 * dt;
      this.z = 0.15 + Math.sin(this.t * 2) * 0.05;
      this.heading = Math.atan2(dy, dx);
    } else {
      // hoppers: pause, then hop toward target
      if (this.z > 0 || this.vz > 0) { this.vz -= 2.2 * dt; this.z = Math.max(0, this.z + this.vz * dt); this.x += Math.cos(this.heading) * speed * dt * 1.6; this.y += Math.sin(this.heading) * speed * dt * 1.6; if (this.z === 0) this.vz = 0; }
      else if (d < 0.05 && !this.leaving) { this.pause -= dt; if (this.pause < 0) this.wander(); }
      else if ((this.hopT = (this.hopT || 0) - dt) <= 0) { this.heading = Math.atan2(dy, dx); this.vz = this.kind === 'frog' ? 0.55 : 0.45; this.hopT = this.scared ? 0.05 : rand(0.15, 0.6); if (this.kind === 'frog' && chance(0.3)) this.sys.g.audio.sfx('squeak', { pitch: 0.6 }); }
    }
    if (!this.leaving) { const r = Math.hypot(this.x, this.y); if (r > 0.84) { this.x *= 0.84 / r; this.y *= 0.84 / r; } }
  }
  sync() {
    const m = this.model;
    m.position.set(this.x * W, this.z * W, this.y * W);
    m.rotation.y = -this.heading + Math.PI / 2;
    const k = (this.kind === 'butterfly' ? 1.2 : 1.1) * this.fade;
    m.scale.setScalar(Math.max(0.001, k)); m.visible = k > 0.01;
    const p = m.userData.parts;
    if (p.wl) { const f = Math.sin(this.t * 16) * 0.9; p.wl.rotation.z = f; p.wr.rotation.z = -f; }
  }
  dispose() {
    this.sys.scene.remove(this.model);
    this.model.traverse((o) => { o.geometry?.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose?.()); });
  }
}

export class Living {
  constructor(game) {
    this.g = game; this.scene = game.renderer.world3d;
    this.fade = 1;           // weather intensity multiplier (cross-fade)
    this.next = null;        // weather we're fading toward
    this.wxTimer = rand(150, 300);
    this.critters = [];
    this.critterTimer = rand(8, 20);
    this.behaveTimer = rand(6, 12);
    this.tod = null; this.todSaid = {};
    this.pinned = false;     // set by /weather <x> so it stays a while
    this.wrapCommands();
  }

  // ---------- weather ----------
  pickSeasonal() { return weighted(SEASON_WX[season().key] || SEASON_WX.spring); }
  setWeather(w, { instant = false, announce = true } = {}) {
    if (!WEATHERS.includes(w)) return false;
    if (w === this.g.weather && !this.next) return true;
    if (instant || this.g.scene !== 'game') { this.g.weather = w; this.fade = 1; this.next = null; this.g.updateAmbience(); return true; }
    this.next = w; this.announceNext = announce;
    return true;
  }
  wrapCommands() {
    const g = this.g, prev = g.onCommand;
    g.onCommand = (cmd, arg = '') => {
      if (cmd === 'weather' || cmd === 'sky') {
        const a = (arg || '').trim().toLowerCase();
        const map = { sun: 'clear', sunny: 'clear', clear: 'clear', rain: 'rain', rainy: 'rain', snow: 'snow', snowy: 'snow', petals: 'petals', petal: 'petals', blossom: 'petals', leaves: 'leaves', leaf: 'leaves', autumn: 'leaves', mist: 'mist', misty: 'mist', fog: 'mist', foggy: 'mist', auto: 'auto', random: 'random' };
        const w = map[a];
        if (!a) { g.chat.pushLog?.('sys', `The weather is ${g.weather} ${WX_ICON[g.weather] || ''}. Try /weather rain, snow, petals, leaves, mist, clear, or auto.`); return true; }
        if (!w) { g.chat.pushLog?.('sys', `I don't know that weather. Try rain, snow, petals, leaves, mist, clear or auto.`); return true; }
        if (w === 'auto') { this.pinned = false; this.wxTimer = rand(60, 120); g.chat.pushLog?.('sys', 'The sky will do as it likes again.'); return true; }
        const target = w === 'random' ? pick(WEATHERS.filter((x) => x !== g.weather)) : w;
        this.pinned = true; this.wxTimer = 600;
        this.setWeather(target);
        g.chat.pushLog?.('sys', `The sky shifts… ${WX_ICON[target]}`);
        g.save.data.flags.weatherChanged = (g.save.data.flags.weatherChanged || 0) + 1;
        return true;
      }
      return prev ? prev(cmd, arg) : false;
    };
  }
  updateWeather(dt) {
    const g = this.g;
    if (this.next) {
      this.fade -= dt / 2.5;
      if (this.fade <= 0) {
        this.fade = 0; const from = g.weather; g.weather = this.next; this.next = null; g.updateAmbience();
        if (this.announceNext) this.reactWeather(g.weather, from);
      }
    } else this.fade = Math.min(1, this.fade + dt / 3);
    if (g.scene !== 'game') return;
    this.wxTimer -= dt;
    if (this.wxTimer <= 0) {
      this.wxTimer = rand(180, 360); this.pinned = false;
      const w = this.pickSeasonal();
      if (w !== g.weather) this.setWeather(w);
    }
  }
  reactWeather(w, from) {
    const g = this.g;
    const awake = g.world.characters.filter((c) => !c.anim.sleeping && !g.speech.sayingFor(c));
    const c = pick(awake); if (!c) return;
    const pool = w === 'clear' ? (from && from !== 'clear' ? 'wx_clear' : null) : `wx_${w}`;
    if (!pool) return;
    g.after(0.6, () => {
      if (g.speech.sayingFor(c)) return;
      const r = lineFor(c, pool, { ...g.chat.env(c), noExtras: true });
      g.speech.say(c, r.text, r.emotion || 'curious', { hold: 2.4 });
      c.lookAt(c.x, c.y - 0.5, 1.5);
      if (w === 'snow' || w === 'petals') c.jump(0.45);
    });
    g.ui.announce?.(`The weather turned ${w === 'clear' ? 'clear' : w}.`);
  }

  // ---------- weather behaviour ----------
  behave(dt) {
    const g = this.g;
    if (g.scene !== 'game') return;
    this.behaveTimer -= dt;
    if (this.behaveTimer > 0) return;
    this.behaveTimer = rand(7, 14);
    const w = g.weather;
    const idle = g.world.characters.filter((c) => !c.anim.sleeping && !c.held && ['idle', 'wander'].includes(c.brain?.state) && !c.action);
    const c = pick(idle); if (!c) return;
    const play = c.data.traits?.playfulness ?? 0, bold = c.data.traits?.boldness ?? 0;
    const P = g.particles;
    if (w === 'rain') {
      const shelter = (g.world.items || []).find((i) => !i.dead && (i.size === 'large' || /umbrella|mushroom|tree|tent|house|leaf/i.test(i.name)));
      if (play > 0.2 && chance(0.6)) {
        c.dance(3); for (let i = 0; i < 6; i++) P.spawn('ripple', c.x + rand(-0.06, 0.06), c.y + rand(-0.04, 0.04), 0, { life: 1, size: 0.05, color: '#cfe4ff' });
        g.audio.sfx('giggle', { pitch: c.look.voice });
        if (chance(0.3)) remember(c, { what: 'rain-dance', clause: 'we danced in the rain', kind: 'activity', valence: 0.6, activity: 'dancing in the rain' });
      } else if (shelter) {
        c.brain.set('investigate', 6, shelter); c.setEmotion('content', 3);
      } else {
        c.moveTo(c.x * 0.6, c.y * 0.6, 0.2); c.setEmotion(bold < -0.2 ? 'sad' : 'content', 2.5); c.kick(0.85);
        g.after(1.5, () => P.spawn('ripple', c.x, c.y, 0, { life: 1, size: 0.06, color: '#cfe4ff' }));
      }
    } else if (w === 'snow') {
      const snowmen = (g.world.items || []).filter((i) => /snowman/.test(i.name));
      if (chance(0.18) && !snowmen.length && g.items?.spawnByName) {
        c.setEmotion('playful', 4); c.jump(0.4);
        const at = { x: clamp(c.x + 0.12, -0.7, 0.7), y: clamp(c.y + 0.05, -0.6, 0.6) };
        for (let i = 0; i < 3; i++) g.after(0.4 * i, () => P.burst('sparkle', at.x, at.y, 0.05, 4, { color: '#ffffff' }));
        g.after(1.3, () => { g.items.spawnByName('snowman', at); g.speech.say(c, pick(['ta-da! a snowman!', 'i made a friend. he\'s cold.', 'snowman! he needs a name.']), 'happy', { hold: 2.4 }); remember(c, { what: 'snowman', clause: 'i built a snowman', kind: 'activity', valence: 0.7, activity: 'building a snowman' }); });
      } else {
        c.lookAt(c.x, c.y - 0.4, 2); c.setEmotion('joy', 2);
        for (let i = 0; i < 3; i++) g.after(0.5 * i, () => { c.jump(0.38); P.spawn('sparkle', c.x, c.y, c.headHeight + 0.05, { color: '#ffffff', life: 0.7, size: 0.025 }); });
      }
    } else if (w === 'petals' || w === 'leaves') {
      c.brain.set('chase', rand(4, 7)); c.setEmotion('playful', 3);
      const col = w === 'petals' ? '#ffc2d6' : '#ff9a4d';
      for (let i = 0; i < 4; i++) g.after(0.6 * i, () => P.spawn('petal', c.x + rand(-0.05, 0.05), c.y + rand(-0.03, 0.03), c.headHeight, { color: col, life: 1.4 }));
    } else if (w === 'mist') {
      c.moveTo(c.x + rand(-0.15, 0.15), c.y + rand(-0.1, 0.1), 0.1);
      c.brain.add?.('energy', -3);
      if (chance(0.4)) c.yawn();
    }
  }

  // ---------- time of day ----------
  updateTod() {
    const g = this.g;
    if (g.scene !== 'game') { this.tod = null; return; }
    const b = todBucket(g.dayT);
    if (b === this.tod) return;
    const first = this.tod === null; this.tod = b;
    if (b === 'day') return;
    const key = `${b}-${new Date().toDateString()}`;
    if (this.todSaid[key]) return; this.todSaid[key] = 1;
    g.after(first ? 9 : 1.5, () => {
      const cs = g.world.characters.filter((c) => !c.anim.sleeping && !g.speech.sayingFor(c));
      const c = pick(cs); if (!c || g.chatFocusedRecently()) return;
      const r = lineFor(c, `tod_${b}`, { ...g.chat.env(c), noExtras: true });
      g.speech.say(c, r.text, r.emotion || 'content', { hold: 2.4 });
      if (b === 'morning') { c.kick(1.25); g.after(0.4, () => c.yawn()); }
      if (b === 'night') { c.brain?.add?.('energy', -6); }
      if (b === 'evening') { c.setEmotion('content', 3); }
    });
  }

  // ---------- dreams ----------
  dream(c) {
    const g = this.g, env = { ...g.chat.env(c), noExtras: true };
    const fav = favouriteItem(c);
    const evs = c.data.memory?.events || [];
    const itemEv = [...evs].reverse().find((e) => e.item);
    const friends = Object.values(c.data.friends || {}).filter((f) => (f.score || 0) > 10).sort((a, b) => b.score - a.score);
    const opts = [];
    if (fav || itemEv) opts.push(() => ({ pool: 'dream_item', env: { ...env, itemName: String(fav || itemEv.item).replace(/^the /, '') } }));
    if (friends.length) opts.push(() => ({ pool: 'dream_friend', env: { ...env, otherCharacter: friends[0].name } }));
    if (env.playerName && (c.brain?.bond?.key || '') !== 'stranger') opts.push(() => ({ pool: 'dream_player', env }));
    if (!opts.length || chance(0.35)) return null;
    const o = pick(opts)();
    const r = lineFor(c, o.pool, o.env);
    return r && r.text ? r.text : null;
  }

  // ---------- critters ----------
  spawnCritter() {
    const g = this.g, w = g.weather, night = nightness(g.dayT);
    if (this.critters.length >= (g.settings.lowFx ? 2 : MAX_CRITTERS)) return;
    let kinds;
    if (w === 'rain') kinds = ['frog', 'frog', 'bunny'];
    else if (w === 'snow') kinds = ['bunny', 'bird'];
    else if (night > 0.6) kinds = ['frog', 'bunny'];
    else if (w === 'mist') kinds = ['bunny', 'frog'];
    else kinds = ['butterfly', 'butterfly', 'bird', 'bunny'];
    const kind = pick(kinds);
    this.critters.push(new Critter(this, kind));
  }
  updateCritters(dt) {
    const g = this.g;
    if (g.scene === 'game' || g.scene === 'menu') {
      this.critterTimer -= dt;
      if (this.critterTimer <= 0) { this.critterTimer = rand(18, 40); this.spawnCritter(); }
    }
    for (const k of this.critters) {
      k.update(dt);
      if (g.scene !== 'game' || k.fade < 0.9) continue;
      for (const c of g.world.characters) {
        if (k.noticed.has(c.id) || c.anim.sleeping || c.held) continue;
        if (dist(c.x, c.y, k.x, k.y) > 0.4) continue;
        k.noticed.add(c.id);
        const d = g.save.data; d.flags.critters ||= {}; d.flags.critters[k.kind] = (d.flags.critters[k.kind] || 0) + 1;
        if (!chance(0.55) || g.speech.sayingFor(c)) continue;
        c.lookAt(k.x, k.y, 2);
        const r = lineFor(c, 'critter_notice', { ...g.chat.env(c), itemName: k.kind, noExtras: true });
        g.speech.say(c, r.text, r.emotion || 'curious', { hold: 2 });
        const play = c.data.traits?.playfulness ?? 0;
        if (play > -0.2 && chance(0.6) && ['idle', 'wander'].includes(c.brain?.state)) { c.brain.set('idle', 3); c.moveTo(k.x, k.y, 0.3); g.after(1.2, () => c.jump(0.45)); }
        if (chance(0.25)) remember(c, { what: 'critter', clause: `we saw a ${k.kind}`, kind: 'activity', valence: 0.5, activity: `watching a ${k.kind}` });
      }
    }
    const dead = this.critters.filter((k) => k.dead);
    if (dead.length) { dead.forEach((k) => k.dispose()); this.critters = this.critters.filter((k) => !k.dead); }
  }
  sync() { for (const k of this.critters) k.sync(); }
  forceCritter(kind) { const k = new Critter(this, kind); k.x = 0.3; k.y = 0.2; k.fade = 1; this.critters.push(k); return k; }

  update(dt) {
    this.updateWeather(dt);
    this.updateTod();
    this.behave(dt);
    this.updateCritters(dt);
  }
  get intensity() { return this.fade; }
}
