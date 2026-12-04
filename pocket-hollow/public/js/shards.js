// Star shards: a gentle currency earned only by playing. No real money, no timers that pressure, no loot boxes.
// Earned by: a daily visit, time spent playing, feeding friends, wishes, awards, minigames (later phases),
// and tapping the shards that sometimes fall from the sky.
import * as THREE from 'three';
import { el } from './ui.js';
import { W, canvasTex } from './render.js';
import { clampWalk, WALK, inHouse } from './world.js';
import { lineFor } from './dialogue.js';
import { rand, pick, chance } from './util.js';
import { dayKey } from './goals.js';

export const SHARD_CAP = 9999;
const KINDS = [
  { id: 'star', value: 1, color: '#ffe39b', weight: 0.8 },
  { id: 'rose', value: 3, color: '#ffb3c7', weight: 0.16 },
  { id: 'gold', value: 5, color: '#ffd36b', weight: 0.04 },
];
function starGeo(r1 = 0.5, r2 = 0.22) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + (i / 10) * Math.PI * 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.center(); return g;
}

export class Shards {
  constructor(game) {
    this.g = game; game.shards = this;
    const d = game.save.data;
    d.shards ||= { n: 0, total: 0, day: '', today: 0, fed: 0 };
    this.falling = []; this.fallT = rand(25, 45); this.playT = 0; this.lastInput = performance.now();
    for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { this.lastInput = performance.now(); }, { passive: true, capture: true });
    // HUD counter
    this.pill = el('button', { class: 'shard-pill', 'aria-label': 'Star shards', onclick: () => game.pocketMenu?.show('shop') }, el('span', { class: 'shard-ico', 'aria-hidden': 'true' }, '✦'), this.num = el('span', { class: 'shard-num' }, String(d.shards.n)));
    game.hud.append(this.pill);
    // feeding a friend earns a little (soft daily cap so it never becomes a chore)
    const ate = game.onAte;
    game.onAte = (c, it, ...a) => { const r = ate?.(c, it, ...a); try { this.newDay(); const s = this.d; if (s.fed < 20) { s.fed++; this.add(1, 'fed', { x: c.x, y: c.y, z: c.headHeight }); } } catch (e) { console.warn(e); } return r; };
    this.geo = starGeo();
    // tap a fallen shard (runs before the game's own pointer handling)
    document.addEventListener('pointerdown', (e) => { if (e.target !== game.canvas || game.scene !== 'game') return; if (this.tryTap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
  }
  get d() { return this.g.save.data.shards; }
  get n() { return this.d.n; }
  newDay() { const k = dayKey(); if (this.d.day !== k) { this.d.day = k; this.d.today = 0; this.d.fed = 0; return true; } return false; }

  /** Add shards. at = world point {x,y,z} the little "+n" flies from. */
  add(n, why = 'play', at = null) {
    n = Math.max(0, Math.round(n)); if (!n) return;
    const s = this.d;
    s.n = Math.min(SHARD_CAP, s.n + n); s.total += n; s.today += n;
    this.g.save.markDirty?.();
    this.render(true);
    this.fly(n, at);
    this.g.audio.sfx('note', { note: 79 + Math.min(n, 5) });
    this.g.onShards?.(n, why);
  }
  spend(n) { if (this.d.n < n) return false; this.d.n -= n; this.g.save.markDirty?.(); this.render(true); this.g.audio.sfx('chime', { pitch: 0.9 }); return true; }
  render(bump) {
    this.num.textContent = String(this.d.n);
    if (bump) { this.pill.classList.remove('bump'); void this.pill.offsetWidth; this.pill.classList.add('bump'); }
  }
  fly(n, at) {
    let sx = innerWidth / 2, sy = innerHeight / 2;
    if (at) { const p = this.g.renderer.project(at.x, at.y, at.z || 0); if (p) { sx = p.x; sy = p.y; } }
    const r = this.pill.getBoundingClientRect();
    const f = el('div', { class: 'shard-fly', 'aria-hidden': 'true' }, `+${n} ✦`);
    f.style.left = sx + 'px'; f.style.top = sy + 'px';
    document.body.append(f);
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${r.left + r.width / 2 - sx}px, ${r.top + r.height / 2 - sy}px) scale(0.6)`; f.style.opacity = '0.2'; }));
    setTimeout(() => f.remove(), 900);
  }

  // ---------- falling shards ----------
  spawnFalling(opts = {}) {
    const g = this.g;
    if (this.falling.length >= 2 && !opts.force) return null;
    const kind = opts.kind ? KINDS.find((k) => k.id === opts.kind) : (() => { let r = Math.random(); for (const k of KINDS) { if ((r -= k.weight) <= 0) return k; } return KINDS[0]; })();
    let tx, ty;
    if (opts.at) ({ x: tx, y: ty } = opts.at);
    else if (WALK.home && chance(0.25)) { const h = WALK.home, a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * h.r * 0.7; tx = h.x + Math.cos(a) * r; ty = h.y + Math.sin(a) * r; if (inHouse(tx, ty)) ty = WALK.house.y1 + 0.1; }
    else { const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 0.75; tx = Math.cos(a) * r; ty = Math.sin(a) * r; if (g.renderer.w / g.renderer.h < 0.9) tx *= 0.5; }   // portrait screens crop the sides
    ({ x: tx, y: ty } = clampWalk(tx, ty));
    const mat = new THREE.MeshBasicMaterial({ color: kind.color });
    const mesh = new THREE.Mesh(this.geo, mat);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(g.renderer.glowSprite(kind.color)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(2.2);
    const grp = new THREE.Group(); grp.add(mesh, halo); grp.scale.setScalar(kind.id === 'star' ? 0.5 : 0.62);
    g.renderer.world3d.add(grp);
    const sh = { kind, x: tx + (opts.instant ? 0 : rand(-0.5, 0.5)), y: ty - (opts.instant ? 0 : 0.4), z: opts.instant ? 0.05 : 2.6, tx, ty, state: opts.instant ? 'rest' : 'fall', t: 0, life: 32, grp, mesh, halo };
    this.falling.push(sh);
    if (!opts.instant) g.audio.sfx('note', { note: 91 });
    return sh;
  }
  land(sh) {
    const g = this.g;
    sh.state = 'rest'; sh.t = 0; sh.x = sh.tx; sh.y = sh.ty; sh.z = 0.05;
    g.particles.burst('sparkle', sh.x, sh.y, 0.05, 12, { color: sh.kind.color });
    g.audio.sfx('chime', { pitch: 1.5 });
    g.ui.announce('A star shard fell into the hollow. Tap it to collect!');
    // a friend might spot it and fetch it for you
    const c = pick(g.world.characters.filter((x) => !x.anim.sleeping && !x.using && !g.speech.sayingFor(x)));
    if (c && chance(0.45)) {
      g.after(0.6, () => {
        if (sh.state !== 'rest') return;
        const r = lineFor(c, 'shard_spot', g.chat.env(c)); if (r?.text) g.chat.say(c, r.text, r.emotion || 'surprised');
        c.brain?.set('idle', 12); c.moveTo(sh.x, sh.y, 0.3); sh.fetcher = c;
      });
    }
  }
  collect(sh, by = null) {
    const g = this.g; if (sh.state === 'gone') return;
    sh.state = 'gone';
    g.renderer.world3d.remove(sh.grp); sh.halo.material.map?.dispose(); sh.halo.material.dispose(); sh.mesh.material.dispose();
    this.falling = this.falling.filter((x) => x !== sh);
    g.particles.burst('sparkle', sh.x, sh.y, 0.1, 14, { color: sh.kind.color });
    this.add(sh.kind.value, 'falling', { x: sh.x, y: sh.y, z: 0.1 });
    g.save.data.flags.shardsCaught = (g.save.data.flags.shardsCaught || 0) + 1;
    if (by) { const r = lineFor(by, 'shard_give', g.chat.env(by)); if (r?.text) g.chat.say(by, r.text, r.emotion || 'joy'); by.jump(0.4); by.brain?.add('bond', 1); }
  }
  fade(sh) {
    sh.state = 'gone'; this.g.renderer.world3d.remove(sh.grp);
    this.falling = this.falling.filter((x) => x !== sh);
    this.g.particles.burst('sparkle', sh.x, sh.y, 0.3, 6, { color: sh.kind.color });
  }
  tryTap(x, y) {
    for (const sh of this.falling) {
      if (sh.state === 'gone') continue;
      const p = this.g.renderer.project(sh.x, sh.y, sh.z + 0.03);
      if (p && Math.hypot(x - p.x, y - p.y) < 44) { this.collect(sh); return true; }
    }
    return false;
  }

  update(dt) {
    const g = this.g;
    if (g.scene !== 'game') return;
    // a little gift for coming back each day
    if (this.newDay() || !this.d.visited || this.d.visited !== this.d.day) {
      this.d.visited = this.d.day;
      if (g.world.characters.length) g.after(4, () => { this.add(5, 'daily'); g.ui.toast('A new day in the hollow! +5 ✦', { icon: '🌅' }); });
    }
    // playing (only while you're actually here and doing things)
    if (performance.now() - this.lastInput < 60000) { this.playT += dt; if (this.playT >= 120) { this.playT = 0; this.add(1, 'play'); } }
    // the sky sometimes drops a shard
    this.fallT -= dt;
    if (this.fallT <= 0) { this.fallT = rand(55, 130) * (g.settings.calm ? 1.3 : 1); if (!g.renderer.lowFx || chance(0.6)) this.spawnFalling(); }
    for (const sh of [...this.falling]) {
      sh.t += dt;
      if (sh.state === 'fall') {
        const k = Math.min(1, dt * 2.4);
        sh.x += (sh.tx - sh.x) * k; sh.y += (sh.ty - sh.y) * k; sh.z = Math.max(0.05, sh.z - dt * 2.2);
        if (chance(dt * 30)) g.particles.spawn('sparkle', sh.x, sh.y, sh.z, { color: sh.kind.color, life: 0.6, size: 0.02 });
        if (sh.z <= 0.05 && Math.hypot(sh.tx - sh.x, sh.ty - sh.y) < 0.02) this.land(sh);
      } else if (sh.state === 'rest') {
        if (sh.fetcher && Math.hypot(sh.fetcher.x - sh.x, sh.fetcher.y - sh.y) < 0.06) { this.collect(sh, sh.fetcher); continue; }
        if (sh.t > sh.life) { this.fade(sh); continue; }
      }
      // spin + bob
      sh.grp.position.set(sh.x * W, (sh.z + (sh.state === 'rest' ? 0.04 + Math.sin(sh.t * 3) * 0.015 : 0)) * W, sh.y * W);
      sh.mesh.rotation.y += dt * 2.2;
      const blink = sh.state === 'rest' && sh.t > sh.life - 6 ? 0.5 + 0.5 * Math.sin(sh.t * 10) : 1;
      sh.halo.material.opacity = 0.75 * blink;
    }
  }
}
