// Procedural character drawing: round squishy critters with thick soft outlines,
// big glossy eyes and blush. Everything is Canvas paths — no images.
import { TAU, clamp, darken, lighten, rgba, mixHex } from './util.js';
import { drawHeart } from './particles.js';

export const SPECIES = ['puff', 'bun', 'mochi', 'drop', 'moth', 'bear'];
export const BODY_COLORS = ['#9fe3c8', '#ffc3a0', '#c9b0f0', '#ffe39b', '#ffb3c7', '#b8e0f0', '#f6d6ff', '#d7f0a8'];
export const INK = '#2b1d33';

/**
 * Draw a character. `p` is the projected ground point {x,y,s}; `a` the animation pose.
 * a: { squash, lean, facing, lookX, lookY, blink, eyes, mouth, blush, z, walk, arm, sleeping, scale }
 */
export function drawCharacter(ctx, look, a, p, opts = {}) {
  const S = (a.scale ?? 1) * p.s * (opts.charScale || 1);
  const rb = 0.1 * S;                       // base body radius in px
  const sq = a.squash ?? 1;                    // vertical squash (1 = round)
  const W = rb * (1 / Math.sqrt(sq)) * (look.species === 'drop' ? 0.94 : 1);
  const H = rb * sq;
  const zpx = (a.z || 0) * p.s * 0.95;
  const cx = p.x, cy = p.y - H * 0.92 - zpx;   // body centre
  const body = look.color, line = darken(body, 0.55), belly = lighten(body, 0.45);
  const lw = Math.max(2, rb * 0.12);
  const f = a.facing >= 0 ? 1 : -1;
  const faceShift = 0.1 * W * f + (a.lookX || 0) * 0.08 * W;

  ctx.save();
  ctx.translate(cx, cy + H);
  ctx.rotate((a.lean || 0) * 0.35);
  ctx.translate(-cx, -(cy + H));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // ---- behind-body parts ----
  drawBackParts(ctx, look, cx, cy, W, H, lw, line, body, a, f);

  // ---- feet ----
  const walk = a.walk || 0;
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(walk + (side > 0 ? 0 : Math.PI))) * H * 0.18 * (a.walking ? 1 : 0);
    const fx = cx + side * W * 0.42, fy = cy + H * 0.86 - lift;
    ctx.fillStyle = mixHex(body, line, 0.15); ctx.strokeStyle = line; ctx.lineWidth = lw * 0.85;
    ctx.beginPath(); ctx.ellipse(fx, fy, W * 0.24, H * 0.15, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }

  // ---- arms (little nubs) ----
  const arm = a.arm ?? 0; // 0 rest, 1 raised
  for (const side of [-1, 1]) {
    const ang = side * (0.5 + arm * 1.4 + (a.armWave ? Math.sin(a.armWave) * 0.4 * arm : 0));
    const ax = cx + side * W * 0.92, ay = cy + H * 0.25 - arm * H * 0.25;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = body; ctx.strokeStyle = line; ctx.lineWidth = lw * 0.85;
    ctx.beginPath(); ctx.ellipse(0, H * 0.12, W * 0.16, H * 0.24, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ---- body ----
  ctx.beginPath(); bodyPath(ctx, look.species, cx, cy, W, H);
  ctx.fillStyle = body; ctx.fill();
  ctx.save(); ctx.clip();
  // belly + soft shading
  ctx.fillStyle = rgba(belly, 0.75);
  ctx.beginPath(); ctx.ellipse(cx + faceShift * 0.5, cy + H * 0.45, W * 0.62, H * 0.5, 0, 0, TAU); ctx.fill();
  const sh = ctx.createLinearGradient(cx, cy - H, cx, cy + H);
  sh.addColorStop(0, 'rgba(255,250,240,0.25)'); sh.addColorStop(0.55, 'rgba(255,250,240,0)'); sh.addColorStop(1, rgba(line, 0.22));
  ctx.fillStyle = sh; ctx.fillRect(cx - W * 1.2, cy - H * 1.3, W * 2.4, H * 2.6);
  if (look.pattern === 'spots') {
    ctx.fillStyle = rgba(darken(body, 0.15), 0.5);
    ctx.beginPath(); ctx.ellipse(cx - W * 0.55 * f, cy - H * 0.5, W * 0.2, H * 0.14, 0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + W * 0.7 * f, cy + H * 0.1, W * 0.13, H * 0.1, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // gloss highlight
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(cx - W * 0.45, cy - H * 0.55, W * 0.16, H * 0.09, -0.6, 0, TAU); ctx.fill();
  // outline
  ctx.beginPath(); bodyPath(ctx, look.species, cx, cy, W, H);
  ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke();

  // ---- face ----
  drawFace(ctx, look, a, cx + faceShift, cy, W, H, lw, line);

  // ---- top decorations ----
  drawTopParts(ctx, look, cx, cy, W, H, lw, line, body, a, f);

  ctx.restore();
  return { cx, cy, W, H };
}

function bodyPath(ctx, species, cx, cy, W, H) {
  const k = 0.56;
  if (species === 'drop') {
    ctx.moveTo(cx, cy - H * 1.18);
    ctx.bezierCurveTo(cx + W * 0.35, cy - H * 0.8, cx + W, cy - H * 0.3, cx + W, cy + H * 0.2);
    ctx.bezierCurveTo(cx + W, cy + H * 0.75, cx + W * 0.55, cy + H * 0.94, cx, cy + H * 0.94);
    ctx.bezierCurveTo(cx - W * 0.55, cy + H * 0.94, cx - W, cy + H * 0.75, cx - W, cy + H * 0.2);
    ctx.bezierCurveTo(cx - W, cy - H * 0.3, cx - W * 0.35, cy - H * 0.8, cx, cy - H * 1.18);
    return;
  }
  ctx.moveTo(cx, cy - H);
  ctx.bezierCurveTo(cx + W * k, cy - H, cx + W, cy - H * 0.55, cx + W, cy + H * 0.12);
  ctx.bezierCurveTo(cx + W, cy + H * 0.7, cx + W * 0.62, cy + H * 0.94, cx, cy + H * 0.94);
  ctx.bezierCurveTo(cx - W * 0.62, cy + H * 0.94, cx - W, cy + H * 0.7, cx - W, cy + H * 0.12);
  ctx.bezierCurveTo(cx - W, cy - H * 0.55, cx - W * k, cy - H, cx, cy - H);
}

function drawBackParts(ctx, look, cx, cy, W, H, lw, line, body, a, f) {
  ctx.fillStyle = body; ctx.strokeStyle = line; ctx.lineWidth = lw;
  const wig = Math.sin(a.earWiggle || 0) * 0.12;
  if (look.species === 'bun') {
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(cx + side * W * 0.38, cy - H * 0.7); ctx.rotate(side * (0.22 + wig) + (a.sleeping ? side * 0.9 : 0));
      ctx.beginPath(); ctx.ellipse(0, -H * 0.62, W * 0.22, H * 0.68, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgba('#ffb3c7', 0.7); ctx.beginPath(); ctx.ellipse(0, -H * 0.58, W * 0.1, H * 0.45, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = body; ctx.restore();
    }
  } else if (look.species === 'mochi') {
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(cx + side * W * 0.55, cy - H * 0.72); ctx.rotate(side * (0.35 + wig));
      ctx.beginPath(); ctx.moveTo(-W * 0.24, H * 0.15); ctx.quadraticCurveTo(-W * 0.05, -H * 0.55, W * 0.02, -H * 0.5); ctx.quadraticCurveTo(W * 0.2, -H * 0.2, W * 0.26, H * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgba('#ffb3c7', 0.7); ctx.beginPath(); ctx.moveTo(-W * 0.1, H * 0.05); ctx.quadraticCurveTo(0, -H * 0.3, W * 0.12, H * 0.05); ctx.fill();
      ctx.fillStyle = body; ctx.restore();
    }
    // curly tail
    ctx.lineWidth = lw * 2.2; ctx.strokeStyle = line;
    const tx = cx - f * W * 0.9, ty = cy + H * 0.45;
    ctx.beginPath(); ctx.moveTo(tx + f * W * 0.2, ty); ctx.quadraticCurveTo(tx - f * W * 0.4, ty - H * 0.1, tx - f * W * 0.3, ty - H * 0.6 + Math.sin(a.earWiggle || 0) * H * 0.1); ctx.stroke();
    ctx.lineWidth = lw * 1.1; ctx.strokeStyle = body; ctx.stroke();
  } else if (look.species === 'bear') {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(cx + side * W * 0.62, cy - H * 0.72, W * 0.27, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgba('#ffb3c7', 0.6); ctx.beginPath(); ctx.arc(cx + side * W * 0.62, cy - H * 0.72, W * 0.13, 0, TAU); ctx.fill(); ctx.fillStyle = body;
    }
  } else if (look.species === 'moth') {
    const flap = Math.sin((a.earWiggle || 0) * 2) * 0.15;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(cx + side * W * 0.6, cy - H * 0.05); ctx.rotate(side * (0.5 + flap));
      ctx.fillStyle = rgba(lighten(body, 0.6), 0.95);
      ctx.beginPath(); ctx.ellipse(side * W * 0.45, -H * 0.25, W * 0.5, H * 0.38, side * 0.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgba('#ffc3a0', 0.6); ctx.beginPath(); ctx.arc(side * W * 0.5, -H * 0.25, W * 0.13, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}

function drawTopParts(ctx, look, cx, cy, W, H, lw, line, body, a, f) {
  const sway = Math.sin(a.earWiggle || 0) * 0.15;
  if (look.species === 'puff') {
    // leaf sprout
    const bx = cx + f * W * 0.05, by = cy - H * 0.98;
    ctx.strokeStyle = '#4f8a72'; ctx.lineWidth = lw * 0.9;
    ctx.beginPath(); ctx.moveTo(bx, by + H * 0.05); ctx.quadraticCurveTo(bx + sway * W, by - H * 0.2, bx + sway * W * 1.5, by - H * 0.32); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(bx + sway * W * 1.5, by - H * 0.32); ctx.rotate(side * 0.9 + sway);
      ctx.fillStyle = '#8fd6a8'; ctx.strokeStyle = '#4f8a72'; ctx.lineWidth = lw * 0.8;
      ctx.beginPath(); ctx.ellipse(side * W * 0.18, 0, W * 0.2, H * 0.1, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  } else if (look.species === 'moth') {
    ctx.strokeStyle = line; ctx.lineWidth = lw * 0.8;
    for (const side of [-1, 1]) {
      const ex = cx + side * W * 0.45 + sway * W * side, ey = cy - H * 1.45;
      ctx.beginPath(); ctx.moveTo(cx + side * W * 0.2, cy - H * 0.9); ctx.quadraticCurveTo(cx + side * W * 0.25, cy - H * 1.3, ex, ey); ctx.stroke();
      ctx.fillStyle = '#ffe39b'; ctx.beginPath(); ctx.arc(ex, ey, W * 0.09, 0, TAU); ctx.fill(); ctx.stroke();
    }
  } else if (look.species === 'drop') {
    ctx.strokeStyle = line; ctx.lineWidth = lw * 0.8;
    ctx.beginPath(); ctx.moveTo(cx, cy - H * 1.15); ctx.quadraticCurveTo(cx + W * 0.25 + sway * W, cy - H * 1.45, cx + W * 0.05, cy - H * 1.5); ctx.stroke();
  }
  // accessories
  const acc = look.accessory;
  if (acc === 'bow') {
    const bx = cx + W * 0.5 * f, by = cy - H * 0.82;
    ctx.fillStyle = '#ff9fbf'; ctx.strokeStyle = darken('#ff9fbf', 0.5); ctx.lineWidth = lw * 0.6;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(bx + side * W * 0.16, by, W * 0.16, H * 0.11, side * 0.4, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(bx, by, W * 0.07, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (acc === 'flower') {
    const bx = cx - W * 0.5 * f, by = cy - H * 0.8;
    ctx.fillStyle = '#fff1dc';
    for (let k = 0; k < 5; k++) { const an = (k / 5) * TAU; ctx.beginPath(); ctx.arc(bx + Math.cos(an) * W * 0.11, by + Math.sin(an) * W * 0.11, W * 0.09, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffe39b'; ctx.beginPath(); ctx.arc(bx, by, W * 0.07, 0, TAU); ctx.fill();
  } else if (acc === 'scarf') {
    ctx.fillStyle = '#ff9f9f'; ctx.strokeStyle = darken('#ff9f9f', 0.5); ctx.lineWidth = lw * 0.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + H * 0.42, W * 0.86, H * 0.14, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect?.(cx + W * 0.3 * f - W * 0.1, cy + H * 0.45, W * 0.2, H * 0.4, W * 0.06); ctx.fill(); ctx.stroke();
  } else if (acc === 'hat') {
    ctx.fillStyle = '#c9b0f0'; ctx.strokeStyle = darken('#c9b0f0', 0.5); ctx.lineWidth = lw * 0.7;
    ctx.beginPath(); ctx.ellipse(cx, cy - H * 0.88, W * 0.55, H * 0.12, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - W * 0.32, cy - H * 0.9); ctx.quadraticCurveTo(cx, cy - H * 1.8, cx + W * 0.32, cy - H * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe39b'; ctx.beginPath(); ctx.arc(cx + W * 0.05, cy - H * 1.5, W * 0.07, 0, TAU); ctx.fill();
  }
}

function drawFace(ctx, look, a, fx, cy, W, H, lw, line) {
  const eyesY = cy - H * 0.08 + (a.lookY || 0) * H * 0.05;
  const ex = W * 0.36;
  const style = a.sleeping ? 'closed' : (a.eyes || 'normal');
  const blink = clamp(a.blink || 0);
  const eR = W * (look.eyeSize || 0.17);
  // blush
  const blush = 0.35 + 0.5 * clamp(a.blush ?? 0.3);
  ctx.fillStyle = rgba('#ff8fae', blush * 0.6);
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + side * W * 0.56, eyesY + H * 0.28, W * 0.15, H * 0.085, 0, 0, TAU); ctx.fill(); }

  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = Math.max(1.8, lw * 0.9);
  for (const side of [-1, 1]) {
    const x = fx + side * ex + (a.lookX || 0) * W * 0.04, y = eyesY;
    if (style === 'happy') {
      ctx.beginPath(); ctx.arc(x, y + eR * 0.4, eR * 0.8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (style === 'closed') {
      ctx.beginPath(); ctx.arc(x, y - eR * 0.2, eR * 0.75, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else if (style === 'heart') {
      drawHeart(ctx, x, y + eR * 0.3, eR * 1.4, '#ff6f96');
    } else if (style === 'sleepy') {
      ctx.beginPath(); ctx.ellipse(x, y + eR * 0.25, eR * 0.8, eR * 0.45, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = look.color; ctx.fillRect(x - eR, y - eR * 0.6, eR * 2, eR * 0.8); ctx.fillStyle = INK;
      ctx.beginPath(); ctx.moveTo(x - eR * 0.85, y + eR * 0.2); ctx.lineTo(x + eR * 0.85, y + eR * 0.2); ctx.stroke();
    } else {
      const big = style === 'wide' ? 1.18 : 1;
      const ry = eR * 1.3 * big * (1 - blink * 0.92);
      ctx.beginPath(); ctx.ellipse(x, y, eR * big, Math.max(ry, eR * 0.08), 0, 0, TAU); ctx.fill();
      if (blink < 0.6) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(x - eR * 0.3 + (a.lookX || 0) * eR * 0.2, y - eR * 0.45 * (1 - blink), eR * 0.36, eR * 0.42 * (1 - blink), 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(x + eR * 0.35, y + eR * 0.45 * (1 - blink), eR * 0.16, 0, TAU); ctx.fill();
        if (look.eyeColor) { ctx.fillStyle = rgba(look.eyeColor, 0.55); ctx.beginPath(); ctx.ellipse(x, y + eR * 0.6, eR * 0.6, eR * 0.3 * (1 - blink), 0, 0, Math.PI); ctx.fill(); }
        ctx.fillStyle = INK;
      }
      if (style === 'sad') {
        ctx.beginPath(); ctx.moveTo(x - side * eR * 1.0, y - eR * 1.55); ctx.lineTo(x + side * eR * 0.6, y - eR * 1.9); ctx.stroke();
      } else if (style === 'grumpy') {
        ctx.beginPath(); ctx.moveTo(x - side * eR * 1.0, y - eR * 1.9); ctx.lineTo(x + side * eR * 0.7, y - eR * 1.45); ctx.stroke();
      }
    }
  }
  // mouth
  const my = eyesY + H * 0.36, mx = fx;
  const m = a.sleeping ? 'sleep' : (a.mouth || 'smile');
  ctx.lineWidth = Math.max(1.6, lw * 0.8); ctx.strokeStyle = INK;
  switch (m) {
    case 'open': case 'laugh': {
      ctx.fillStyle = '#6e2b48';
      ctx.beginPath(); ctx.moveTo(mx - W * 0.14, my - H * 0.03); ctx.quadraticCurveTo(mx, my + H * 0.28, mx + W * 0.14, my - H * 0.03); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8fae'; ctx.beginPath(); ctx.ellipse(mx, my + H * 0.08, W * 0.07, H * 0.04, 0, 0, TAU); ctx.fill();
      break; }
    case 'o': ctx.fillStyle = '#6e2b48'; ctx.beginPath(); ctx.ellipse(mx, my + H * 0.04, W * 0.065, H * 0.08, 0, 0, TAU); ctx.fill(); ctx.stroke(); break;
    case 'yawn': ctx.fillStyle = '#6e2b48'; ctx.beginPath(); ctx.ellipse(mx, my + H * 0.06, W * 0.11, H * 0.16, 0, 0, TAU); ctx.fill(); ctx.stroke(); break;
    case 'w': ctx.beginPath(); ctx.moveTo(mx - W * 0.13, my); ctx.quadraticCurveTo(mx - W * 0.065, my + H * 0.1, mx, my); ctx.quadraticCurveTo(mx + W * 0.065, my + H * 0.1, mx + W * 0.13, my); ctx.stroke(); break;
    case 'flat': ctx.beginPath(); ctx.moveTo(mx - W * 0.08, my + H * 0.03); ctx.lineTo(mx + W * 0.08, my + H * 0.03); ctx.stroke(); break;
    case 'frown': ctx.beginPath(); ctx.arc(mx, my + H * 0.12, W * 0.09, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
    case 'wobble': ctx.beginPath(); ctx.moveTo(mx - W * 0.12, my + H * 0.04); for (let i = 1; i <= 4; i++) ctx.lineTo(mx - W * 0.12 + i * W * 0.06, my + H * 0.04 + (i % 2 ? -1 : 1) * H * 0.025); ctx.stroke(); break;
    case 'munch': { const open = Math.abs(Math.sin((a.munch || 0) * 12)); ctx.fillStyle = '#6e2b48'; ctx.beginPath(); ctx.ellipse(mx, my + H * 0.04, W * 0.09, H * (0.02 + 0.07 * open), 0, 0, TAU); ctx.fill(); ctx.stroke(); break; }
    case 'sleep': ctx.beginPath(); ctx.ellipse(mx, my + H * 0.04, W * 0.035, H * 0.04 * (0.7 + 0.3 * Math.sin(a.breath || 0)), 0, 0, TAU); ctx.stroke(); break;
    default: ctx.beginPath(); ctx.arc(mx, my - H * 0.02, W * 0.1, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  }
}

/** A sleepy mystery egg (menu for new players, hatching). */
export function drawEgg(ctx, p, t, opts = {}) {
  const S = p.s * (opts.scale || 1) * (opts.charScale || 1);
  const w = S * 0.065, h = S * 0.085;
  const wob = opts.wobble || 0;
  const cx = p.x, by = p.y;
  ctx.save();
  ctx.translate(cx, by); ctx.rotate(Math.sin(t * 14) * wob * 0.25 + Math.sin(t * 0.8) * 0.03); ctx.translate(-cx, -by);
  const cy = by - h;
  if (opts.glow) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 2.4);
    g.addColorStop(0, `rgba(255,236,200,${0.5 * opts.glow})`); g.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - h * 2.4, cy - h * 2.4, h * 4.8, h * 4.8); ctx.restore();
  }
  const eggPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.bezierCurveTo(cx + w * 0.75, cy - h, cx + w, cy - h * 0.1, cx + w, cy + h * 0.25);
    ctx.bezierCurveTo(cx + w, cy + h * 0.8, cx + w * 0.5, cy + h, cx, cy + h);
    ctx.bezierCurveTo(cx - w * 0.5, cy + h, cx - w, cy + h * 0.8, cx - w, cy + h * 0.25);
    ctx.bezierCurveTo(cx - w, cy - h * 0.1, cx - w * 0.75, cy - h, cx, cy - h);
    ctx.closePath();
  };
  eggPath();
  const eg = ctx.createLinearGradient(cx - w, cy - h, cx + w, cy + h);
  eg.addColorStop(0, '#fff6ea'); eg.addColorStop(1, '#f3d9f0');
  ctx.fillStyle = eg; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(201,176,240,0.65)';
  for (const [dx, dy, r] of [[-0.45, -0.3, 0.22], [0.4, 0.1, 0.28], [-0.2, 0.55, 0.18], [0.25, -0.65, 0.14]]) { ctx.beginPath(); ctx.arc(cx + dx * w, cy + dy * h, r * w, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(159,227,200,0.6)';
  ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.25, w * 1.2, h * 0.12, 0, 0, TAU); ctx.fill();
  ctx.restore();
  eggPath(); ctx.lineWidth = Math.max(2, w * 0.14); ctx.strokeStyle = '#7a5a8e'; ctx.stroke();
  // sleepy face
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, w * 0.09); ctx.lineCap = 'round';
  if (opts.awake) {
    ctx.fillStyle = INK;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * w * 0.35, cy - h * 0.02, w * 0.1, w * 0.13, 0, 0, TAU); ctx.fill(); }
  } else {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * w * 0.35, cy - h * 0.05, w * 0.13, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(255,143,174,0.55)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * w * 0.58, cy + h * 0.12, w * 0.15, w * 0.08, 0, 0, TAU); ctx.fill(); }
  if (opts.crack) {
    ctx.strokeStyle = '#7a5a8e'; ctx.lineWidth = Math.max(1.5, w * 0.08);
    ctx.beginPath(); ctx.moveTo(cx - w * 0.9, cy - h * 0.25);
    const n = Math.floor(2 + opts.crack * 5);
    for (let i = 1; i <= n; i++) ctx.lineTo(cx - w * 0.9 + (i / 5) * w * 1.8, cy - h * 0.25 + (i % 2 ? -1 : 1) * h * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}
