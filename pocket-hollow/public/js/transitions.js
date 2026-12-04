// Screen transitions drawn on an overlay canvas above the DOM UI: iris wipe and petal swirl.
import { clamp, ease, TAU, rand } from './util.js';

export class Transitions {
  constructor() {
    this.c = document.createElement('canvas');
    this.c.id = 'fx-canvas';
    Object.assign(this.c.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '50' });
    document.body.append(this.c);
    this.ctx = this.c.getContext('2d');
    this.active = null;
    this.petals = Array.from({ length: 90 }, () => ({ a: rand(TAU), r: rand(0.1, 1.3), s: rand(10, 26), spin: rand(-4, 4), hue: Math.random() }));
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.c.width = innerWidth * d; this.c.height = innerHeight * d; this.c.style.width = innerWidth + 'px'; this.c.style.height = innerHeight + 'px'; this.ctx.setTransform(d, 0, 0, d, 0, 0); }
  get busy() { return !!this.active; }

  /** type: 'iris' | 'petals'. onMid runs when the screen is fully covered. */
  run(type = 'iris', onMid, { dur = 0.7, center } = {}) {
    return new Promise((resolve) => {
      if (this.active) { try { onMid && onMid(); } catch (e) { console.warn(e); } resolve(); return; }
      this.active = { type, t: 0, dur, onMid, resolve, mid: false, center: center || { x: innerWidth / 2, y: innerHeight * 0.55 } };
    });
  }
  update(dt) {
    const A = this.active;
    const { ctx } = this; const w = innerWidth, h = innerHeight;
    ctx.clearRect(0, 0, w, h);
    if (!A) return;
    A.t += dt;
    const total = A.dur * 2 + 0.15;
    let cover; // 0 = clear, 1 = fully covered
    if (A.t < A.dur) cover = ease.inOutCubic(A.t / A.dur);
    else if (A.t < A.dur + 0.15) { cover = 1; if (!A.mid) { A.mid = true; try { A.onMid && A.onMid(); } catch (e) { console.error(e); } } }
    else cover = 1 - ease.inOutCubic(clamp((A.t - A.dur - 0.15) / A.dur));
    if (A.type === 'iris') this.drawIris(cover, A.center);
    else this.drawPetals(cover, A.t);
    if (A.t >= total) { if (!A.mid) { try { A.onMid && A.onMid(); } catch (e) { console.error(e); } } const r = A.resolve; this.active = null; ctx.clearRect(0, 0, w, h); r(); }
  }
  drawIris(cover, c) {
    const { ctx } = this; const w = innerWidth, h = innerHeight;
    const maxR = Math.hypot(Math.max(c.x, w - c.x), Math.max(c.y, h - c.y)) + 10;
    const r = maxR * (1 - cover);
    ctx.save();
    ctx.fillStyle = '#1b0f26';
    ctx.beginPath(); ctx.rect(0, 0, w, h);
    if (r > 0.5) ctx.arc(c.x, c.y, r, 0, TAU, true);
    ctx.fill('evenodd');
    // soft glowing edge
    if (r > 2 && cover > 0.02) { ctx.strokeStyle = 'rgba(255,227,155,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  drawPetals(cover, t) {
    const { ctx } = this; const w = innerWidth, h = innerHeight;
    ctx.save();
    ctx.globalAlpha = cover * 0.92; ctx.fillStyle = '#2a1838'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    const R = Math.hypot(w, h) * 0.6;
    for (const p of this.petals) {
      const a = p.a + t * 2.2 + (1 - cover) * 3;
      const r = p.r * R * (0.25 + (1 - cover) * 1.1);
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * 0.8;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a * 2 + p.spin * t);
      ctx.globalAlpha = Math.min(1, cover * 1.6);
      ctx.fillStyle = p.hue < 0.4 ? '#ffb3c7' : p.hue < 0.7 ? '#ffc3a0' : p.hue < 0.85 ? '#fff1dc' : '#c9b0f0';
      ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
