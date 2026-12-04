// Send one friend somewhere on her own.
//  - Tap a friend: she gets a pat as always, and a soft glowing ring appears under her feet ("selected").
//  - While she's selected, a tap on the moss (any island she can walk to) sends only her there; everyone else
//    carries on. A little beacon marks the spot until she arrives, then she stays put for a while.
//  - The chip at the top says who is selected; ✕, Escape, tapping her again with the ring already on
//    (a double pat), or about 20 s without sending clears it. Tapping a different friend switches.
//  - With nobody selected a tap on the moss is the old "everyone look over here" ripple.
import * as THREE from 'three';
import { W } from './render.js';
import { walkRegion } from './world.js';
import { el } from './ui.js';
import { TAU, rand } from './util.js';

const IDLE_CLEAR = 20;      // seconds without a send before the selection lets go
const STAY = [18, 28];      // how long she stays at the spot before pottering off again

function ringTexture() {
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const ctx = cv.getContext('2d'), c = s / 2;
  const g = ctx.createRadialGradient(c, c, s * 0.28, c, c, s * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,0.95)'); g.addColorStop(0.72, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  // four little diamond studs around the ring
  ctx.fillStyle = '#fff'; ctx.translate(c, c);
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.translate(0, -s * 0.44); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Selection {
  constructor(g) {
    this.g = g; this.c = null; this.idle = 0; this.t = 0; this.beacon = null;
    const tex = ringTexture();
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = (col, op) => new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ring = new THREE.Mesh(geo, mat(0xffe9a8, 0.85)); this.ring.renderOrder = 4; this.ring.visible = false;
    this.mark = new THREE.Mesh(geo, mat(0xc9b0f0, 0.8)); this.mark.renderOrder = 4; this.mark.visible = false;
    g.renderer.scene.add(this.ring, this.mark);
    this.chip = el('div', { class: 'send-chip hidden', role: 'status', 'aria-live': 'polite' },
      el('span', { class: 'send-chip-dot', 'aria-hidden': 'true' }, '✦'),
      this.label = el('span', { class: 'send-chip-text' }, ''),
      el('button', { class: 'send-chip-x', 'aria-label': 'Stop choosing', onclick: () => this.clear() }, '✕'));
    document.body.appendChild(this.chip);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.c) this.clear(); });
  }
  get active() { return !!(this.c && !this.c.dead && this.g.world.characters.includes(this.c)); }

  /** Called on every pat. Returns true when the tap was used to deselect instead. */
  tapFriend(c) {
    if (this.g.scene !== 'game' || this.g.battle?.active || this.g.games?.busy?.()) return false;
    if (this.c === c && this.t > 0.35 && this.idle < 1.2) { this.clear(); return false; }   // quick second tap = let go
    const fresh = this.c !== c;
    this.c = c; this.idle = 0; if (fresh) this.t = 0;
    this.label.textContent = `${c.name} chosen · tap the grass to send them`;
    this.chip.classList.remove('hidden');
    if (fresh && !this.g.save?.data?.flags?.sendTip) { const f = this.g.save?.data?.flags; if (f) f.sendTip = 1; this.g.ui.toast(`Tap the grass to send ${c.name} there alone`, { icon: '📍', ms: 3600 }); }
    return false;
  }
  clear() {
    this.c = null; this.ring.visible = false; this.chip.classList.add('hidden');
  }
  /** Ground tap while a friend is selected: send her. Returns true if handled. */
  send(p) {
    if (!this.active) { this.clear(); return false; }
    const r = walkRegion(p.x, p.y);
    if (r === 'out') return false;
    const c = this.c, b = c.brain;
    if (c.anim?.sleeping) b?.wake?.();
    // stay a while on the island she was sent to
    if (r === 'home') c.stayHomeUntil = Date.now() + 90000;
    if (b) b.goTo(p.x, p.y, rand(STAY[0], STAY[1]));
    else c.moveTo(p.x, p.y, 0.26);
    c.emote(['♪', '!', '✦'][Math.floor(Math.random() * 3)]);
    this.g.audio.sfx('tap');
    this.g.particles.spawn('ripple', p.x, p.y, 0, { vx: 0, vy: 0, vz: 0, life: 0.9, size: 0.05, color: '#ffe9a8' });
    this.beacon = { x: p.x, y: p.y, c, t: 0 };
    this.idle = 0;
    this.label.textContent = `${c.name} is on the way`;
    this.g.ui.announce?.(`${c.name} is walking over`);
    return true;
  }
  update(dt) {
    this.t += dt;
    if (this.c && !this.active) this.clear();
    if (this.c) {
      this.idle += dt;
      if (this.idle > IDLE_CLEAR || this.g.scene !== 'game' || this.g.battle?.active) this.clear();
    }
    const c = this.c;
    if (c) {
      const pulse = 1 + Math.sin(this.t * 3.2) * 0.06, s = (0.13 + (c.headHeight || 0.2) * 0.12) * W * pulse;
      this.ring.visible = true;
      this.ring.position.set(c.x * W, (c.ground || 0) * W + 0.06, c.y * W);
      this.ring.scale.set(s, 1, s * 0.92);
      this.ring.rotation.y = this.t * 0.6;
      this.ring.material.opacity = 0.55 + Math.sin(this.t * 3.2) * 0.2;
    }
    const B = this.beacon;
    if (B) {
      B.t += dt;
      const arrived = !B.c.target && Math.hypot(B.c.x - B.x, B.c.y - B.y) < 0.08;
      if (arrived && !B.done) { B.done = true; B.fade = 0; if (this.c === B.c) this.label.textContent = `${B.c.name} chosen · tap the grass to send them`; }
      if (B.done) B.fade += dt;
      const a = B.done ? Math.max(0, 1 - B.fade / 0.6) : 1;
      // something else caught her attention on the way (a friend, a spell…): she remembers and carries on
      const st = B.c.brain?.state;
      if (!B.done && B.c.brain && ['idle', 'wander'].includes(st) && !B.c.using && (B.resumes || 0) < 4) { B.resumes = (B.resumes || 0) + 1; B.c.brain.goTo(B.x, B.y, B.c.brain.stay || 20); }
      if (a <= 0 || B.t > 30 || !['goto', 'stay', 'idle', 'wander'].includes(B.c.brain?.state) && !B.done && B.t > 1) { this.mark.visible = false; this.beacon = null; }
      else {
        const s = (0.09 + Math.sin(B.t * 4) * 0.012) * W;
        this.mark.visible = true;
        this.mark.position.set(B.x * W, 0.07, B.y * W);
        this.mark.scale.set(s, 1, s);
        this.mark.rotation.y = -B.t * 1.2;
        this.mark.material.opacity = 0.8 * a;
        if (!B.done && Math.random() < dt * 5 && !this.g.settings.lowFx) this.g.particles.spawn('sparkle', B.x + Math.cos(rand(TAU)) * 0.04, B.y + rand(-0.02, 0.02), 0.01, { vz: 0.12, life: 0.8, size: 0.018, color: '#ffe9a8' });
      }
    }
  }
}
