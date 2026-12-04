// Pooled world-space particles: hearts, sparkles, zzz, notes, crumbs, pops, petals...
import { TAU, rand, clamp, rgba, ease } from './util.js';

const MAX = 380;

export class Particles {
  constructor(renderer) {
    this.r = renderer;
    this.pool = Array.from({ length: MAX }, () => ({ alive: false }));
    this.cap = MAX;
    this.reduced = false;
  }
  setLow(low) { this.cap = low ? 140 : MAX; }

  spawn(type, x, y, z = 0, opts = {}) {
    let p = null, alive = 0;
    for (const q of this.pool) { if (q.alive) alive++; else if (!p) p = q; }
    if (!p || alive >= this.cap) return null;
    p.alive = true; p.type = type; p.x = x; p.y = y; p.z = z;
    p.vx = opts.vx ?? rand(-0.05, 0.05); p.vy = opts.vy ?? rand(-0.02, 0.02); p.vz = opts.vz ?? rand(0.15, 0.3);
    p.life = 0; p.max = opts.life ?? rand(0.9, 1.6); p.size = opts.size ?? rand(0.02, 0.035);
    p.color = opts.color ?? '#ffb3c7'; p.rot = rand(TAU); p.spin = rand(-3, 3); p.g = opts.gravity ?? 0; p.text = opts.text;
    p.screen = !!opts.screen;
    return p;
  }
  burst(type, x, y, z, n, opts = {}) {
    if (this.reduced) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), sp = rand(0.3, 1) * (opts.speed ?? 0.35);
      this.spawn(type, x, y, z, { ...opts, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: rand(0.2, 0.6) * (opts.lift ?? 1) });
    }
  }
  update(dt) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.max) { p.alive = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vz -= p.g * dt;
      if (p.type === 'heart' || p.type === 'zzz' || p.type === 'note') { p.vx *= 0.97; p.x += Math.sin((p.life + p.rot) * 4) * 0.02 * dt; }
      if (p.type === 'bubble') { p.vx *= 0.97; p.x += Math.sin((p.life + p.rot) * 3) * 0.015 * dt; }
      if (p.type === 'sparkle' || p.type === 'pop' || p.type === 'confetti') { p.vx *= 0.94; p.vy *= 0.94; p.vz *= 0.94; }
      if (p.g && p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
      p.rot += p.spin * dt;
    }
  }
  draw() {
    const { ctx } = this.r;
    for (const p of this.pool) {
      if (!p.alive) continue;
      const t = p.life / p.max;
      const pr = p.screen ? { x: p.x, y: p.y, s: 600 } : this.r.project(p.x, p.y, p.z);
      const s = p.size * pr.s;
      const fade = t < 0.15 ? t / 0.15 : 1 - ease.inQuad(clamp((t - 0.6) / 0.4));
      ctx.globalAlpha = clamp(fade);
      switch (p.type) {
        case 'heart': drawHeart(ctx, pr.x, pr.y, s * (0.8 + 0.3 * Math.sin(p.life * 8)), p.color); break;
        case 'sparkle': drawSparkle(ctx, pr.x, pr.y, s * (1 - t * 0.5), p.color, p.rot); break;
        case 'zzz': ctx.fillStyle = rgba('#f4ecff', 0.9); ctx.font = `700 ${Math.max(8, s * 1.6)}px Fredoka, Nunito, system-ui, sans-serif`; ctx.fillText('z', pr.x, pr.y); break;
        case 'note': ctx.fillStyle = p.color; ctx.font = `700 ${Math.max(9, s * 1.8)}px system-ui, sans-serif`; ctx.fillText(p.text || '♪', pr.x, pr.y); break;
        case 'crumb': ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(1, s * 0.3), 0, TAU); ctx.fill(); break;
        case 'dust': ctx.fillStyle = rgba('#efe4f5', 0.6); ctx.beginPath(); ctx.arc(pr.x, pr.y, s * (0.4 + t), 0, TAU); ctx.fill(); break;
        case 'pop': ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, s * 0.25 * (1 - t)); ctx.beginPath(); ctx.ellipse(pr.x, pr.y, s * (1 + t * 5), s * (1 + t * 5) * 0.6, 0, 0, TAU); ctx.stroke(); break;
        case 'sweat': ctx.fillStyle = '#cfe9ff'; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, s * 0.35, s * 0.5, 0, 0, TAU); ctx.fill(); break;
        case 'confetti': ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-s * 0.4, -s * 0.2, s * 0.8, s * 0.4); ctx.restore(); break;
        case 'petal': ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 0.3, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
        case 'ripple': ctx.strokeStyle = rgba(p.color, 1 - t); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, s * (0.5 + t * 3), s * (0.5 + t * 3) * this.r.cam.tilt, 0, 0, TAU); ctx.stroke(); break;
        case 'anger': drawPuff(ctx, pr.x, pr.y, s, '#ff9aa8'); break;
        case 'bubble': { const R = s * 0.7 * (1 + t * 0.3); ctx.strokeStyle = rgba(p.color, 0.85); ctx.lineWidth = Math.max(1, s * 0.08); ctx.beginPath(); ctx.arc(pr.x, pr.y, R, 0, TAU); ctx.stroke(); ctx.fillStyle = rgba(p.color, 0.18); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(pr.x - R * 0.35, pr.y - R * 0.35, R * 0.18, 0, TAU); ctx.fill(); break; }
        case 'star': drawStar(ctx, pr.x, pr.y, s * 0.8, p.color, p.rot); break;
        case 'rune': ctx.fillStyle = p.color; ctx.font = `700 ${Math.max(9, s * 1.7)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.text || '✦', pr.x, pr.y); ctx.textAlign = 'start'; break;
      }
    }
    ctx.globalAlpha = 1;
  }
  clear() { for (const p of this.pool) p.alive = false; }
}

export function drawHeart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(x - s * 0.3, y - s * 0.4, s * 0.14, s * 0.09, -0.6, 0, TAU); ctx.fill();
}
export function drawSparkle(ctx, x, y, s, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.3);
  ctx.fillStyle = color;
  const k = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(k, -k, s, 0);
  ctx.quadraticCurveTo(k, k, 0, s);
  ctx.quadraticCurveTo(-k, k, -s, 0);
  ctx.quadraticCurveTo(-k, -k, 0, -s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawPuff(ctx, x, y, s, c) {
  ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.5, s * 0.2); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2); ctx.lineTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6); ctx.stroke(); }
}
function drawStar(ctx, x, y, r, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.3); ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = (i / 10) * TAU - Math.PI / 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
