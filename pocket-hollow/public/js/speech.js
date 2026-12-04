// Speech bubbles drawn on the canvas: pop-in, typewriter reveal with babble blips, emotion icon.
import { clamp, ease, TAU, rgba } from './util.js';
import { drawHeart, drawSparkle } from './particles.js';

const ICONS = {
  happy: '#ffe39b', joy: '#ffe39b', love: '#ff8fae', shy: '#ffb3c7', curious: '#c9b0f0', surprised: '#ffc3a0',
  scared: '#b8e0f0', sad: '#a9c4f0', grumpy: '#ff9aa8', sleepy: '#c9b0f0', yawn: '#c9b0f0', eat: '#ffc3a0', sing: '#9fe3c8',
  proud: '#ffe39b', thinking: '#d7f0a8', playful: '#9fe3c8', content: '#9fe3c8',
};

export class Bubble {
  constructor(char, text, emotion = 'content', opts = {}) {
    this.char = char; this.text = String(text); this.emotion = emotion;
    this.t = 0; this.shown = 0; this.done = false;
    this.speed = opts.speed || 38;               // chars/second
    this.hold = opts.hold ?? (1.8 + this.text.length * 0.055);
    this.out = 0; this.closing = false;
    this.lastBlip = 0;
    this.thought = !!opts.thought;
  }
  update(dt, audio) {
    this.t += dt; this.dt = dt;
    if (this.shown < this.text.length) {
      const prev = Math.floor(this.shown);
      this.shown = Math.min(this.text.length, this.shown + dt * this.speed);
      const now = Math.floor(this.shown);
      if (now !== prev && now % 2 === 0 && !this.thought) {
        const ch = this.text.charAt(now).toLowerCase();
        if (/[a-z]/.test(ch)) audio?.blip(this.char.look.voice || 1, 'aeiou'.indexOf(ch) + 1);
      }
    } else if (!this.closing) {
      this.hold -= dt; if (this.hold <= 0) this.closing = true;
    }
    if (this.closing) { this.out += dt * 4; if (this.out >= 1) this.done = true; }
  }
  skip() { if (this.shown < this.text.length) this.shown = this.text.length; else this.closing = true; }

  /** Measure + place the bubble above the head (before overlap resolution). */
  layout(ctx, r, textScale = 1) {
    const c = this.char;
    const p = r.project(c.x, c.y, c.bubbleHeight ?? c.headHeight);
    const fs = Math.round(clamp(r.R * 0.04, 14, 19) * textScale);
    ctx.font = `600 ${fs}px Fredoka, Nunito, ui-rounded, system-ui, sans-serif`;
    const maxW = Math.min(r.w * 0.7, fs * 15);
    const lines = wrap(ctx, this.text, maxW);
    const lh = fs * 1.25;
    const tw = Math.max(fs * 2.4, ...lines.map((l) => ctx.measureText(l).width));
    const pad = fs * 0.7;
    const bw = tw + pad * 2 + fs * 0.6, bh = lines.length * lh + pad * 1.6;
    let bx = p.x - bw / 2, by = p.y - bh - fs * 0.9;
    bx = clamp(bx, 8, r.w - bw - 8); by = Math.max(8, by);
    return { p, fs, lines, lh, pad, bw, bh, bx, by };
  }
  draw(ctx, r, textScale = 1, L = null) {
    L = L || this.layout(ctx, r, textScale);
    const { p, fs, lines, lh, pad, bw, bh } = L;
    // ease towards the resolved spot so bubbles slide apart instead of jumping
    if (this.sx === undefined || this.t < 0.05) { this.sx = L.bx; this.sy = L.by; }
    const k = 1 - Math.exp(-(this.dt || 0.016) * 12);
    this.sx += (L.bx - this.sx) * k; this.sy += (L.by - this.sy) * k;
    const bx = this.sx, by = this.sy;
    ctx.font = `600 ${fs}px Fredoka, Nunito, ui-rounded, system-ui, sans-serif`;
    const pop = this.t < 0.35 ? ease.outBack(clamp(this.t / 0.35)) : 1;
    const outS = 1 - ease.inCubic(clamp(this.out));
    const s = pop * outS;
    if (s <= 0.01) return;
    ctx.save();
    const ox = clamp(p.x, bx + 20, bx + bw - 20), oy = by + bh;
    ctx.translate(ox, oy); ctx.scale(s, s); ctx.translate(-ox, -oy);
    ctx.globalAlpha = clamp(s * 1.2);
    // shadow
    ctx.fillStyle = 'rgba(20,6,30,0.25)';
    roundRect(ctx, bx + 2, by + 5, bw, bh, fs * 0.9); ctx.fill();
    // bubble
    ctx.fillStyle = '#fff6ea'; ctx.strokeStyle = '#7a5a8e'; ctx.lineWidth = 2.5;
    roundRect(ctx, bx, by, bw, bh, fs * 0.9);
    ctx.fill(); ctx.stroke();
    // tail (or thought dots)
    if (this.thought) {
      ctx.beginPath(); ctx.arc(ox - 4, oy + 9, 5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(ox - 8, oy + 19, 3, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(ox - 9, oy - 2); ctx.quadraticCurveTo(ox - 2, oy + 6, ox + 1, oy + fs * 0.75); ctx.quadraticCurveTo(ox + 5, oy + 4, ox + 10, oy - 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(ox - 9, oy); ctx.quadraticCurveTo(ox - 2, oy + 6, ox + 1, oy + fs * 0.75); ctx.quadraticCurveTo(ox + 5, oy + 4, ox + 10, oy); ctx.stroke();
    }
    // emotion icon
    const ix = bx + fs * 0.25, iy = by + fs * 0.25, ir = fs * 0.62;
    ctx.fillStyle = ICONS[this.emotion] || ICONS.content; ctx.strokeStyle = '#7a5a8e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill(); ctx.stroke();
    drawEmotionGlyph(ctx, this.emotion, ix, iy, ir);
    // text
    ctx.fillStyle = '#3a2547'; ctx.textBaseline = 'top';
    let left = Math.floor(this.shown);
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i]; if (left <= 0) break;
      ctx.fillText(L.slice(0, left), bx + pad + fs * 0.45, by + pad * 0.8 + i * lh);
      left -= L.length + 1;
    }
    ctx.restore();
  }
}

export function drawEmotionGlyph(ctx, e, x, y, r) {
  ctx.save();
  ctx.strokeStyle = '#3a2547'; ctx.fillStyle = '#3a2547'; ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.lineCap = 'round';
  switch (e) {
    case 'love': case 'shy': drawHeart(ctx, x, y + r * 0.15, r * 0.85, '#ff5f8a'); break;
    case 'sad': ctx.fillStyle = '#5f86c9'; ctx.beginPath(); ctx.moveTo(x, y - r * 0.6); ctx.quadraticCurveTo(x + r * 0.5, y + r * 0.1, x, y + r * 0.5); ctx.quadraticCurveTo(x - r * 0.5, y + r * 0.1, x, y - r * 0.6); ctx.fill(); break;
    case 'surprised': case 'scared': ctx.beginPath(); ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x, y + r * 0.1); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y + r * 0.45, r * 0.1, 0, TAU); ctx.fill(); break;
    case 'curious': case 'thinking': ctx.font = `700 ${r * 1.4}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y + r * 0.08); break;
    case 'sleepy': case 'yawn': ctx.font = `700 ${r * 1.2}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('z', x, y + r * 0.05); break;
    case 'sing': ctx.font = `700 ${r * 1.3}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', x, y + r * 0.05); break;
    case 'grumpy': for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15); ctx.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55); ctx.stroke(); } break;
    case 'eat': ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0.4, TAU - 0.4); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); break;
    case 'happy': case 'joy': case 'proud': case 'playful': drawSparkle(ctx, x, y, r * 0.75, '#3a2547'); break;
    default: ctx.beginPath(); ctx.arc(x, y - r * 0.05, r * 0.42, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 6);
}
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, h / 2, w / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export class SpeechSystem {
  constructor(game) { this.game = game; this.bubbles = []; }
  say(char, text, emotion = 'content', opts = {}) {
    if (!char || !text) return null;
    this.bubbles = this.bubbles.filter((b) => b.char !== char);
    const b = new Bubble(char, text, emotion, opts);
    this.bubbles.push(b);
    if (!opts.thought && !opts.quiet) this.game.ui?.announce(`${char.name}: ${text}`);
    return b;
  }
  sayingFor(char) { return this.bubbles.find((b) => b.char === char && !b.done); }
  clear() { this.bubbles = []; }
  update(dt) { for (const b of this.bubbles) b.update(dt, this.game.audio); this.bubbles = this.bubbles.filter((b) => !b.done && (b.char.visitor || this.game.world.characters.includes(b.char))); }
  /** Several characters talking at once: older bubbles keep their spot, newer ones slide aside or up. */
  draw(ctx, r) {
    const ts = this.game.settings?.textSize || 1;
    const placed = [];
    for (const b of this.bubbles) {
      const L = b.layout(ctx, r, ts);
      const gap = 6;
      const hits = (x, y) => placed.find((q) => x < q.bx + q.bw + gap && x + L.bw + gap > q.bx && y < q.by + q.bh + gap && y + L.bh + gap > q.by);
      for (let tries = 0; tries < 6; tries++) {
        const q = hits(L.bx, L.by); if (!q) break;
        // try beside it (whichever side the speaker is on), else stack above
        const side = L.p.x >= q.bx + q.bw / 2 ? q.bx + q.bw + gap : q.bx - L.bw - gap;
        if (side >= 8 && side + L.bw <= r.w - 8 && !hits(side, L.by) && Math.abs(side + L.bw / 2 - L.p.x) < L.bw * 1.1) { L.bx = side; break; }
        L.by = q.by - L.bh - gap;
        if (L.by < 8) { L.by = q.by + q.bh + gap; }
      }
      placed.push(L);
      b._L = L;
    }
    for (const b of [...this.bubbles].sort((a, b2) => a.char.y - b2.char.y)) b.draw(ctx, r, ts, b._L);
  }
}
