// Phase 14: tabletop drawings for the board games (2D canvas, same storybook palette as the hollow).
// Each board has render(ctx, state, view) and hit(state, view, x, y) -> { move } | { select } | null.
// view = { W, H, cols: [colour of player 0, colour of player 1], hint, sel, hover, t, dpr }
import { TicTacToe, Connect4, Checkers, DotsBoxes } from './rules.js';
const TAU = Math.PI * 2;

export function boardRect(W, H, aspect = 1, pad = 0.06) {
  const p = Math.min(W, H) * pad, w = Math.min(W - p * 2, (H - p * 2) * aspect), h = w / aspect;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
/** The table under every game: a soft rounded slab with a stitched border. */
// Phase 17: a table cloth bought at the Star Market covers every game table
let CLOTH = null;
export function setCloth(c) { CLOTH = c || null; }
export function table(ctx, b, top = '#f6e2c4', edge = '#d9b48c') {
  if (CLOTH) { top = CLOTH.top; edge = CLOTH.edge; }
  ctx.save();
  ctx.shadowColor = 'rgba(20,6,30,0.45)'; ctx.shadowBlur = b.w * 0.05; ctx.shadowOffsetY = b.w * 0.02;
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h); g.addColorStop(0, top); g.addColorStop(1, edge);
  ctx.fillStyle = g; rr(ctx, b.x, b.y, b.w, b.h, b.w * 0.05); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (CLOTH?.pattern) {
    ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, b.w * 0.05); ctx.clip();
    const u = b.w / 14; ctx.fillStyle = CLOTH.pattern === 'stars' ? 'rgba(255,240,180,0.55)' : 'rgba(255,255,255,0.28)';
    if (CLOTH.pattern === 'check') { for (let i = 0; i * u < b.w; i++) for (let j = 0; j * u < b.h; j++) if ((i + j) % 2) ctx.fillRect(b.x + i * u, b.y + j * u, u, u); }
    else if (CLOTH.pattern === 'stripes') { for (let i = 0; i * u < b.w; i += 2) ctx.fillRect(b.x + i * u, b.y, u, b.h); }
    else { for (let i = 0; i * u < b.w; i++) for (let j = 0; j * u < b.h; j++) { const x = b.x + (i + 0.5 + (j % 2) * 0.5) * u, y = b.y + (j + 0.5) * u; ctx.beginPath(); if (CLOTH.pattern === 'stars') { const r = u * 0.12 * (1 + ((i * 7 + j * 3) % 3) * 0.4); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y); } else ctx.arc(x, y, u * 0.12, 0, TAU); ctx.fill(); } }
    ctx.restore();
  }
  ctx.setLineDash([b.w * 0.012, b.w * 0.012]); ctx.strokeStyle = 'rgba(122,90,142,0.35)'; ctx.lineWidth = Math.max(1, b.w * 0.005);
  rr(ctx, b.x + b.w * 0.02, b.y + b.w * 0.02, b.w - b.w * 0.04, b.h - b.w * 0.04, b.w * 0.035); ctx.stroke();
  ctx.restore();
}
/** A round token with a little shine and a face, in the player's colour. */
export function token(ctx, x, y, r, col, { face = true, king = false, ghost = false, glow = false } = {}) {
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.35;
  if (glow) { ctx.shadowColor = '#ffe39b'; ctx.shadowBlur = r * 0.9; }
  ctx.fillStyle = 'rgba(40,16,50,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.18, r, r * 0.92, 0, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fffaf2'); g.addColorStop(0.25, col); g.addColorStop(1, shade(col, -0.25));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = shade(col, -0.45); ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.stroke();
  if (face && r > 8) {
    ctx.fillStyle = '#3a2547';
    ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.02, r * 0.09, r * 0.13, 0, 0, TAU); ctx.ellipse(x + r * 0.28, y - r * 0.02, r * 0.09, r * 0.13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,140,170,0.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.48, y + r * 0.2, r * 0.13, r * 0.08, 0, 0, TAU); ctx.ellipse(x + r * 0.48, y + r * 0.2, r * 0.13, r * 0.08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2547'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.arc(x, y + r * 0.12, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  if (king) { ctx.fillStyle = '#ffe39b'; ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); const ky = y - r * 0.95; ctx.moveTo(x - r * 0.45, ky + r * 0.3); ctx.lineTo(x - r * 0.45, ky); ctx.lineTo(x - r * 0.22, ky + r * 0.16); ctx.lineTo(x, ky - r * 0.08); ctx.lineTo(x + r * 0.22, ky + r * 0.16); ctx.lineTo(x + r * 0.45, ky); ctx.lineTo(x + r * 0.45, ky + r * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = k < 0 ? 0 : 255, p = Math.abs(k); r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
function hintRing(ctx, x, y, r, t) { ctx.save(); ctx.strokeStyle = '#9fe3c8'; ctx.lineWidth = Math.max(2, r * 0.12); ctx.setLineDash([r * 0.3, r * 0.2]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.restore(); }

// ---------- tic-tac-toe: a quilt with star and moon stitches ----------
export const TTTBoard = {
  rect(s, v) { return boardRect(v.W, v.H, 1); },
  render(ctx, s, v) {
    const b = this.rect(s, v), n = s.size, cs = b.w / n, win = TicTacToe.winLine(s);
    table(ctx, b, '#fbe6ee', '#e9c3d4');
    for (let i = 0; i < n * n; i++) { const r = Math.floor(i / n), c = i % n; if ((r + c) % 2) { ctx.fillStyle = 'rgba(201,176,240,0.18)'; ctx.fillRect(b.x + c * cs + 3, b.y + r * cs + 3, cs - 6, cs - 6); } }
    ctx.strokeStyle = 'rgba(122,90,142,0.5)'; ctx.lineWidth = Math.max(2, b.w * 0.012); ctx.lineCap = 'round';
    for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(b.x + i * cs, b.y + cs * 0.15); ctx.lineTo(b.x + i * cs, b.y + b.h - cs * 0.15); ctx.moveTo(b.x + cs * 0.15, b.y + i * cs); ctx.lineTo(b.x + b.w - cs * 0.15, b.y + i * cs); ctx.stroke(); }
    for (let i = 0; i < n * n; i++) {
      const x = b.x + (i % n + 0.5) * cs, y = b.y + (Math.floor(i / n) + 0.5) * cs, p = s.board[i];
      if (p >= 0) token(ctx, x, y, cs * 0.32, v.cols[p], { glow: win?.includes(i) });
      else if (v.hint === i) hintRing(ctx, x, y, cs * 0.3, v.t);
      else if (v.hover === i) token(ctx, x, y, cs * 0.32, v.cols[s.turn], { ghost: true, face: false });
    }
  },
  hit(s, v, x, y) { const b = this.rect(s, v), n = s.size; if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) return null; const c = Math.floor((x - b.x) / (b.w / n)), r = Math.floor((y - b.y) / (b.h / n)); return { move: r * n + c }; },
};

// ---------- connect 4: a mint frame with round windows ----------
export const C4Board = {
  rect(s, v) { return boardRect(v.W, v.H, 7 / 6.4); },
  render(ctx, s, v) {
    const b = this.rect(s, v), cs = b.w / 7, top = b.y + cs * 0.4, win = Connect4.winLine(s);
    table(ctx, b, '#bfeedd', '#82c9ad');
    if (v.hover != null && v.hover >= 0) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(b.x + v.hover * cs + 2, b.y + 4, cs - 4, b.h - 8); token(ctx, b.x + (v.hover + 0.5) * cs, b.y + cs * 0.22, cs * 0.18, v.cols[s.turn], { face: false }); }
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const i = r * 7 + c, x = b.x + (c + 0.5) * cs, y = top + (5 - r + 0.5) * cs * 0.98;
      ctx.fillStyle = 'rgba(42,24,56,0.55)'; ctx.beginPath(); ctx.arc(x, y, cs * 0.38, 0, TAU); ctx.fill();
      const p = s.board[i];
      if (p >= 0) { const drop = v.anim && v.anim.i === i ? (1 - v.anim.k) * (y - b.y) : 0; token(ctx, x, y - drop, cs * 0.36, v.cols[p], { glow: win?.includes(i) }); }
    }
    if (v.hint != null && v.hint >= 0) { const r = Connect4.dropRow(s, v.hint); if (r >= 0) hintRing(ctx, b.x + (v.hint + 0.5) * cs, top + (5 - r + 0.5) * cs * 0.98, cs * 0.36, v.t); }
  },
  hit(s, v, x, y) { const b = this.rect(s, v); if (x < b.x || x > b.x + b.w || y < b.y - 20 || y > b.y + b.h) return null; return { move: Math.min(6, Math.floor((x - b.x) / (b.w / 7))) }; },
  hoverAt(s, v, x, y) { const h = this.hit(s, v, x, y); return h ? h.move : null; },
};

// ---------- checkers: a lilac and cream board ----------
export const CheckersBoard = {
  rect(s, v) { return boardRect(v.W, v.H, 1, 0.04); },
  render(ctx, s, v) {
    const b = this.rect(s, v), cs = b.w / 8;
    table(ctx, b, '#fff1dc', '#e6cfae');
    const moves = Checkers.legalMoves(s), mine = v.sel != null ? moves.filter((m) => m.path[0] === v.sel) : [];
    for (let i = 0; i < 64; i++) {
      const r = Math.floor(i / 8), c = i % 8, x = b.x + c * cs, y = b.y + r * cs;
      if ((r + c) % 2) { ctx.fillStyle = '#b79ad8'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
      if (v.last && v.last.path.includes(i)) { ctx.fillStyle = 'rgba(255,227,155,0.35)'; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
    }
    for (const m of mine) { const to = m.path[m.path.length - 1]; hintRing(ctx, b.x + (to % 8 + 0.5) * cs, b.y + (Math.floor(to / 8) + 0.5) * cs, cs * 0.3, v.t); }
    if (v.hint) { for (const i of [v.hint.path[0], v.hint.path[v.hint.path.length - 1]]) hintRing(ctx, b.x + (i % 8 + 0.5) * cs, b.y + (Math.floor(i / 8) + 0.5) * cs, cs * 0.42, v.t); }
    const movable = new Set(v.mine ? moves.map((m) => m.path[0]) : []);
    for (let i = 0; i < 64; i++) {
      const p = s.board[i]; if (p < 0) continue;
      const x = b.x + (i % 8 + 0.5) * cs, y = b.y + (Math.floor(i / 8) + 0.5) * cs;
      token(ctx, x, y, cs * 0.36, v.cols[p % 2], { king: p >= 2, glow: v.sel === i || (movable.has(i) && v.sel == null) });
    }
  },
  hit(s, v, x, y) {
    const b = this.rect(s, v), cs = b.w / 8; if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) return null;
    const i = Math.floor((y - b.y) / cs) * 8 + Math.floor((x - b.x) / cs), moves = Checkers.legalMoves(s);
    if (v.sel != null) { const m = moves.find((mm) => mm.path[0] === v.sel && mm.path[mm.path.length - 1] === i); if (m) return { move: m }; }
    if (moves.some((m) => m.path[0] === i)) return { select: i };
    return { select: null };
  },
};

// ---------- dots and boxes: butter dots, boxes fill with the owner's colour ----------
export const DotsBoard = {
  rect(s, v) { return boardRect(v.W, v.H, s.C / s.R); },
  geo(s, v) { const b = this.rect(s, v), m = Math.min(b.w / s.C, b.h / s.R) * 0.18, cw = (b.w - m * 2) / s.C, ch = (b.h - m * 2) / s.R; return { b, m, cw, ch }; },
  edgeLine(s, g, e) {
    const { b, m, cw, ch } = g, nh = (s.R + 1) * s.C;
    if (e < nh) { const r = Math.floor(e / s.C), c = e % s.C; return [b.x + m + c * cw, b.y + m + r * ch, b.x + m + (c + 1) * cw, b.y + m + r * ch]; }
    const k = e - nh, r = Math.floor(k / (s.C + 1)), c = k % (s.C + 1); return [b.x + m + c * cw, b.y + m + r * ch, b.x + m + c * cw, b.y + m + (r + 1) * ch];
  },
  render(ctx, s, v) {
    const g = this.geo(s, v), { b, m, cw, ch } = g;
    table(ctx, b, '#fff1dc', '#ecd3b3');
    for (let i = 0; i < s.boxes.length; i++) { const o = s.boxes[i]; if (o < 0) continue; const r = Math.floor(i / s.C), c = i % s.C; ctx.fillStyle = v.cols[o] + '88'; ctx.fillRect(b.x + m + c * cw + 4, b.y + m + r * ch + 4, cw - 8, ch - 8); token(ctx, b.x + m + (c + 0.5) * cw, b.y + m + (r + 0.5) * ch, Math.min(cw, ch) * 0.2, v.cols[o]); }
    ctx.lineCap = 'round';
    for (let e = 0; e < s.edges.length; e++) {
      const [x1, y1, x2, y2] = this.edgeLine(s, g, e), o = s.edges[e];
      if (o >= 0) { ctx.strokeStyle = shade(v.cols[o], -0.2); ctx.lineWidth = Math.max(4, cw * 0.07); }
      else if (v.hint === e) { ctx.strokeStyle = '#9fe3c8'; ctx.lineWidth = Math.max(4, cw * 0.07); ctx.setLineDash([8, 6]); }
      else if (v.hover === e) { ctx.strokeStyle = v.cols[s.turn] + 'aa'; ctx.lineWidth = Math.max(4, cw * 0.07); }
      else { ctx.strokeStyle = 'rgba(122,90,142,0.13)'; ctx.lineWidth = Math.max(3, cw * 0.05); }
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      if (s.last === e && o >= 0) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    for (let r = 0; r <= s.R; r++) for (let c = 0; c <= s.C; c++) { ctx.fillStyle = '#7a5a8e'; ctx.beginPath(); ctx.arc(b.x + m + c * cw, b.y + m + r * ch, Math.max(4, cw * 0.06), 0, TAU); ctx.fill(); }
  },
  hit(s, v, x, y) {
    const g = this.geo(s, v); let best = null, bd = Math.min(g.cw, g.ch) * 0.3;
    for (let e = 0; e < s.edges.length; e++) { if (s.edges[e] >= 0) continue; const [x1, y1, x2, y2] = this.edgeLine(s, g, e); const d = Math.hypot(x - (x1 + x2) / 2, y - (y1 + y2) / 2); if (d < bd) { bd = d; best = e; } }
    return best == null ? null : { move: best };
  },
  hoverAt(s, v, x, y) { const h = this.hit(s, v, x, y); return h ? h.move : null; },
};

// ---------- memory: cards face down / up ----------
export const MemoryBoard = {
  grid(s, v) { const n = s.deck.length, cols = v.W < v.H ? 4 : Math.ceil(Math.sqrt(n * 1.3)), rows = Math.ceil(n / cols); return { cols, rows, b: boardRect(v.W, v.H, (cols * 0.78) / rows, 0.03) }; },
  render(ctx, s, v) {
    const { cols, rows, b } = this.grid(s, v), cw = b.w / cols, ch = b.h / rows;
    for (let i = 0; i < s.deck.length; i++) {
      const x = b.x + (i % cols) * cw, y = b.y + Math.floor(i / cols) * ch, up = s.done[i] >= 0 || s.open.includes(i) || (v.peek || []).includes(i);
      ctx.save(); rr(ctx, x + cw * 0.06, y + ch * 0.06, cw * 0.88, ch * 0.88, cw * 0.12);
      if (up) { ctx.fillStyle = s.done[i] >= 0 ? v.cols[s.done[i]] : '#fff1dc'; ctx.fill(); ctx.font = `${Math.min(cw, ch) * 0.5}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.deck[i], x + cw / 2, y + ch / 2 + 2); }
      else { const g = ctx.createLinearGradient(x, y, x + cw, y + ch); g.addColorStop(0, '#5b3f78'); g.addColorStop(1, '#3d2652'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = v.hover === i ? '#ffe39b' : 'rgba(201,176,240,0.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(201,176,240,0.6)'; ctx.font = `${Math.min(cw, ch) * 0.3}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', x + cw / 2, y + ch / 2); }
      if (v.hint === i) hintRing(ctx, x + cw / 2, y + ch / 2, Math.min(cw, ch) * 0.42, v.t);
      ctx.restore();
    }
  },
  hit(s, v, x, y) { const { cols, rows, b } = this.grid(s, v); if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) return null; const i = Math.floor((y - b.y) / (b.h / rows)) * cols + Math.floor((x - b.x) / (b.w / cols)); return i < s.deck.length ? { move: i } : null; },
  hoverAt(s, v, x, y) { const h = this.hit(s, v, x, y); return h ? h.move : null; },
};
TTTBoard.hoverAt = (s, v, x, y) => { const h = TTTBoard.hit(s, v, x, y); return h && s.board[h.move] < 0 ? h.move : null; };

export const BOARDS = { tictactoe: TTTBoard, tictactoe4: TTTBoard, connect4: C4Board, checkers: CheckersBoard, dots: DotsBoard, memory: MemoryBoard };
export { DotsBoxes };
