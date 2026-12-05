// Storybook illustrations for the Guide Witch's bedtime story: five painted, gently animated scenes drawn on a
// canvas (no image files, so it works offline). Each scene paints its still layers once into an offscreen
// canvas, then animates the living bits on top: twinkling stars, drifting motes, a falling wish, a glowing egg.
// A slow "storybook camera" drifts across every page (switched off with reduced motion).
//
//   const p = new StoryPainter(canvas, { reducedMotion }); p.show('sky'); p.update(dt); p.dispose();

const VW = 600, VH = 300;   // virtual page size; the canvas is scaled to fit at device resolution

// ---------- tiny seeded random, so a scene looks the same every time ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- painting helpers ----------
function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.35, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function star4(c, x, y, s, col, a = 1) {
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.fillStyle = col; c.beginPath();
  c.moveTo(0, -s); c.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0); c.quadraticCurveTo(s * 0.16, s * 0.16, 0, s);
  c.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0); c.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s); c.fill(); c.restore();
}
function skyGrad(c, stops) { const g = c.createLinearGradient(0, 0, 0, VH); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
function starField(c, r, n, { maxY = VH, big = 0.08 } = {}) {
  for (let i = 0; i < n; i++) {
    const x = r() * VW, y = r() * maxY, s = r();
    c.globalAlpha = 0.25 + r() * 0.6; c.fillStyle = s > 0.9 ? '#ffe9b8' : s > 0.75 ? '#cfe0ff' : '#fff';
    c.beginPath(); c.arc(x, y, 0.4 + s * 1.1, 0, Math.PI * 2); c.fill();
    if (r() < big) { c.globalAlpha = 0.9; glow(c, x, y, 7, '#fff3d0', 0.5); star4(c, x, y, 4.5, '#fffbe8'); }
  }
  c.globalAlpha = 1;
}
function haze(c, r, x0, y0, x1, y1, col, n = 40, rad = 40) {   // a soft band, like the Milky Way
  for (let i = 0; i < n; i++) { const t = r(); glow(c, x0 + (x1 - x0) * t + (r() - 0.5) * 50, y0 + (y1 - y0) * t + (r() - 0.5) * 30, rad * (0.5 + r()), col, 0.06 + r() * 0.05); }
}
function cloud(c, x, y, w, col, a) {
  c.save(); c.globalAlpha = a; c.fillStyle = col;
  for (let i = 0; i < 7; i++) { const t = i / 6; c.beginPath(); c.ellipse(x + (t - 0.5) * w, y - Math.sin(t * Math.PI) * w * 0.12, w * 0.2, w * 0.09, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function hill(c, y, amp, col, r, freq = 3) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, VH);
  const ph = r() * 10; for (let x = 0; x <= VW; x += 10) c.lineTo(x, y - Math.sin(x / VW * Math.PI * freq + ph) * amp - Math.sin(x / 37 + ph) * amp * 0.25);
  c.lineTo(VW, VH); c.closePath(); c.fill();
}
/** A floating island: grassy top, layered earth underneath, crystals and hanging roots. */
function island(c, r, x, y, w, { top = '#86c2a0', top2 = '#b5e3c2', earth = '#7a5470', earth2 = '#5a3a58', depth = 0.9, detail = 1 } = {}) {
  const h = w * 0.13, d = w * depth * 0.55;
  // underside
  const ug = c.createLinearGradient(0, y, 0, y + d); ug.addColorStop(0, earth); ug.addColorStop(1, earth2);
  c.fillStyle = ug; c.beginPath(); c.moveTo(x - w / 2, y);
  const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, px = x - w / 2 + t * w, k = Math.sin(t * Math.PI); c.lineTo(px + (r() - 0.5) * w * 0.04, y + k * d * (0.7 + r() * 0.35) + (i % 2) * d * 0.06); }
  c.closePath(); c.fill();
  // strata lines
  c.strokeStyle = rgba('#000000', 0.12); c.lineWidth = 1.2;
  for (let k = 1; k < 3; k++) { c.beginPath(); c.ellipse(x, y + d * 0.18 * k, w * (0.46 - k * 0.1), h * 0.5, 0, 0.15, Math.PI - 0.15); c.stroke(); }
  // hanging roots
  c.strokeStyle = rgba('#3b2a3a', 0.6); c.lineWidth = 1;
  for (let i = 0; i < 4 * detail; i++) { const px = x + (r() - 0.5) * w * 0.6, py = y + d * (0.3 + r() * 0.3); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 4, py + 10, px - 2, py + 14 + r() * 14); c.stroke(); }
  // little crystals underneath
  for (let i = 0; i < 2 * detail; i++) { const px = x + (r() - 0.5) * w * 0.4, py = y + d * (0.45 + r() * 0.3); glow(c, px, py, 10, '#c9b0f0', 0.5); c.fillStyle = '#d9c6ff'; c.beginPath(); c.moveTo(px, py - 6); c.lineTo(px + 3, py); c.lineTo(px, py + 5); c.lineTo(px - 3, py); c.fill(); }
  // grass top with a lit rim
  const tg = c.createLinearGradient(0, y - h, 0, y + h * 0.6); tg.addColorStop(0, top2); tg.addColorStop(1, top);
  c.fillStyle = tg; c.beginPath(); c.ellipse(x, y, w / 2, h, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = rgba('#ffffff', 0.25); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, w / 2 - 1, h - 1, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  // drooping grass edge
  c.fillStyle = top; for (let i = 0; i < 14 * detail; i++) { const a = Math.PI * (0.05 + r() * 0.9), px = x + Math.cos(a) * w / 2 * 0.98, py = y + Math.sin(a) * h; c.beginPath(); c.ellipse(px, py + 2, 3 + r() * 3, 3 + r() * 4, 0, 0, Math.PI * 2); c.fill(); }
}
function tree(c, x, y, s, col = '#5e9e7e', col2 = '#8fd1a8') {
  c.fillStyle = '#5a3d4a'; c.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
  c.fillStyle = col; c.beginPath(); c.arc(x, y - s * 0.75, s * 0.42, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x - s * 0.28, y - s * 0.55, s * 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(x + s * 0.28, y - s * 0.58, s * 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = col2; c.globalAlpha = 0.7; c.beginPath(); c.arc(x - s * 0.12, y - s * 0.9, s * 0.2, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
}
function pine(c, x, y, s, col = '#4f8a72') {
  c.fillStyle = col; for (let k = 0; k < 3; k++) { const yy = y - s * (0.3 + k * 0.28), ww = s * (0.42 - k * 0.1); c.beginPath(); c.moveTo(x, yy - s * 0.38); c.lineTo(x + ww, yy); c.lineTo(x - ww, yy); c.fill(); }
}
function mushroom(c, x, y, s, cap = '#ff9fb4') {
  c.fillStyle = '#fff1dc'; c.fillRect(x - s * 0.15, y - s * 0.55, s * 0.3, s * 0.55);
  c.fillStyle = cap; c.beginPath(); c.ellipse(x, y - s * 0.55, s * 0.5, s * 0.36, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#fff'; c.globalAlpha = 0.85; for (const [dx, dy, rr] of [[-0.2, -0.7, 0.07], [0.15, -0.75, 0.09], [0.02, -0.62, 0.05]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1;
}
function cottage(c, x, y, s) {
  c.fillStyle = '#f3dcc4'; c.fillRect(x - s * 0.45, y - s * 0.6, s * 0.9, s * 0.6);
  c.fillStyle = '#b07ab8'; c.beginPath(); c.moveTo(x - s * 0.6, y - s * 0.58); c.lineTo(x, y - s * 1.12); c.lineTo(x + s * 0.6, y - s * 0.58); c.fill();
  c.fillStyle = '#8b5a95'; c.fillRect(x + s * 0.18, y - s * 1.0, s * 0.14, s * 0.26);   // chimney
  glow(c, x - s * 0.2, y - s * 0.32, s * 0.5, '#ffd27a', 0.55);
  c.fillStyle = '#ffd98a'; c.fillRect(x - s * 0.3, y - s * 0.42, s * 0.2, s * 0.18);   // lit window
  c.strokeStyle = '#7a5470'; c.lineWidth = 1.2; c.strokeRect(x - s * 0.3, y - s * 0.42, s * 0.2, s * 0.18); c.beginPath(); c.moveTo(x - s * 0.2, y - s * 0.42); c.lineTo(x - s * 0.2, y - s * 0.24); c.stroke();
  c.fillStyle = '#7a5470'; c.beginPath(); c.roundRect?.(x + s * 0.08, y - s * 0.34, s * 0.2, s * 0.34, [s * 0.1, s * 0.1, 0, 0]); c.fill();
}
/** A little witch seen from behind-ish: pointed hat, cloak, a lantern. */
function littleWitch(c, x, y, s) {
  c.fillStyle = '#3b2754'; c.beginPath(); c.moveTo(x - s * 0.32, y); c.quadraticCurveTo(x - s * 0.26, y - s * 0.5, x - s * 0.1, y - s * 0.7); c.lineTo(x + s * 0.1, y - s * 0.7); c.quadraticCurveTo(x + s * 0.26, y - s * 0.5, x + s * 0.32, y); c.quadraticCurveTo(x, y + s * 0.06, x - s * 0.32, y); c.fill();   // cloak
  c.fillStyle = '#5b3f86'; c.beginPath(); c.moveTo(x - s * 0.12, y - s * 0.68); c.quadraticCurveTo(x, y - s * 0.5, x + s * 0.12, y - s * 0.68); c.fill();   // collar
  c.fillStyle = '#ffe3d2'; c.beginPath(); c.arc(x + s * 0.27, y - s * 0.4, s * 0.06, 0, Math.PI * 2); c.fill();   // the hand holding the lantern
  c.fillStyle = '#ffe3d2'; c.beginPath(); c.arc(x, y - s * 0.82, s * 0.17, 0, Math.PI * 2); c.fill();                                          // face
  c.fillStyle = '#b06a8a'; c.beginPath(); c.ellipse(x - s * 0.15, y - s * 0.7, s * 0.07, s * 0.16, 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x + s * 0.15, y - s * 0.7, s * 0.07, s * 0.16, -0.3, 0, Math.PI * 2); c.fill(); // hair
  c.fillStyle = '#4a2f6e'; c.beginPath(); c.ellipse(x, y - s * 0.92, s * 0.34, s * 0.07, 0, 0, Math.PI * 2); c.fill();                        // brim
  c.beginPath(); c.moveTo(x - s * 0.18, y - s * 0.94); c.quadraticCurveTo(x - s * 0.02, y - s * 1.3, x + s * 0.2, y - s * 1.45); c.quadraticCurveTo(x + s * 0.04, y - s * 1.2, x + s * 0.18, y - s * 0.94); c.fill();
  c.fillStyle = '#9fe3c8'; c.fillRect(x - s * 0.17, y - s * 0.99, s * 0.34, s * 0.05);                                                             // hat band
  c.fillStyle = '#2b1d33'; c.beginPath(); c.arc(x - s * 0.06, y - s * 0.82, s * 0.025, 0, Math.PI * 2); c.arc(x + s * 0.06, y - s * 0.82, s * 0.025, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffb3c7'; c.globalAlpha = 0.6; c.beginPath(); c.arc(x - s * 0.1, y - s * 0.77, s * 0.03, 0, Math.PI * 2); c.arc(x + s * 0.1, y - s * 0.77, s * 0.03, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
}

// ---------- the five scenes ----------
// paint(c, r): the still layer.   live(c, t, S): the animated layer, drawn every frame on top.
const SCENES = {
  // "Once upon a time, the night sky had a little pocket in it."
  sky: {
    paint(c, r) {
      skyGrad(c, [[0, '#0d0820'], [0.55, '#24163f'], [1, '#3d2758']]);
      haze(c, r, -40, 260, 640, 20, '#8a6fd0', 70, 50);
      haze(c, r, 0, 230, 600, 60, '#e6a8d8', 25, 30);
      starField(c, r, 260, { big: 0.05 });
      // the moon
      glow(c, 500, 62, 70, '#fff2c8', 0.35); c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(500, 62, 22, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e9dcc0'; for (const [dx, dy, rr] of [[-7, -5, 4], [6, 6, 3], [-3, 9, 2]]) { c.beginPath(); c.arc(500 + dx, 62 + dy, rr, 0, Math.PI * 2); c.fill(); }
      cloud(c, 120, 265, 260, '#5b3f7e', 0.5); cloud(c, 470, 280, 300, '#4a3270', 0.6);
    },
    live(c, t, S) {
      S.tw(c, t);
      // the pocket: a soft fold in the sky, stitched at the edge, with a warm little world glowing inside
      const x = 300, y = 135, br = Math.sin(t * 1.3) * 2;
      glow(c, x, y + 8, 110 + br * 3, '#ffd98a', 0.28);
      c.save(); c.beginPath(); c.moveTo(x - 78, y - 26); c.quadraticCurveTo(x, y - 52 + br, x + 78, y - 26); c.quadraticCurveTo(x + 72, y + 52, x, y + 64); c.quadraticCurveTo(x - 72, y + 52, x - 78, y - 26); c.closePath();
      const pg = c.createRadialGradient(x, y + 20, 5, x, y + 10, 90); pg.addColorStop(0, '#4a3270'); pg.addColorStop(1, '#1d1236'); c.fillStyle = pg; c.fill();
      c.clip();
      for (let i = 0; i < 18; i++) { const a = i * 2.4 + t * 0.15, rr = 14 + (i * 7) % 60; star4(c, x + Math.cos(a) * rr, y + 12 + Math.sin(a) * rr * 0.6, 1.5 + (i % 3), '#fff3c8', 0.4 + 0.4 * Math.sin(t * 2 + i)); }
      // tiny islands asleep inside
      c.save(); c.translate(0, Math.sin(t * 0.9) * 2); S.isle(c, x - 8, y + 22, 64); S.isle(c, x + 40, y - 2, 28, 1); S.isle(c, x - 46, y + 2, 22, 2); c.restore();
      c.restore();
      // stitched rim
      c.save(); c.strokeStyle = '#ffe39b'; c.lineWidth = 2.2; c.setLineDash([6, 5]); c.lineDashOffset = -t * 6; c.shadowColor = '#ffe39b'; c.shadowBlur = 10;
      c.beginPath(); c.moveTo(x - 78, y - 26); c.quadraticCurveTo(x, y - 52 + br, x + 78, y - 26); c.stroke();
      c.setLineDash([]); c.strokeStyle = rgba('#ffe39b', 0.5); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 78, y - 26); c.quadraticCurveTo(x + 72, y + 52, x, y + 64); c.quadraticCurveTo(x - 72, y + 52, x - 78, y - 26); c.stroke(); c.restore();
      S.motes(c, t, '#ffe9b8');
    },
  },
  // "Whenever somebody made a wish and nobody caught it, the wish fell… and landed there, very softly."
  wish: {
    paint(c, r) {
      skyGrad(c, [[0, '#120b28'], [0.6, '#2e1d4e'], [1, '#5a3a6e']]);
      haze(c, r, 0, 60, 600, 140, '#7d64c8', 40, 45);
      starField(c, r, 200, { maxY: 220, big: 0.04 });
      // a sleeping town far below, where somebody made the wish
      hill(c, 262, 10, '#2a1b40', r, 2);
      const town = rng(7);
      for (let i = 0; i < 22; i++) {
        const x = 20 + i * 27 + town() * 8, w = 14 + town() * 12, h = 18 + town() * 26, base = 270 - town() * 4;
        c.fillStyle = '#1e1332'; c.fillRect(x, base - h, w, h + 30);
        c.beginPath(); c.moveTo(x - 3, base - h); c.lineTo(x + w / 2, base - h - 10 - town() * 8); c.lineTo(x + w + 3, base - h); c.fill();
        if (town() < 0.7) { glow(c, x + w / 2, base - h * 0.5, 9, '#ffcf7a', 0.4); c.fillStyle = '#ffd98a'; c.fillRect(x + w / 2 - 2.5, base - h * 0.55, 5, 6); }
      }
      hill(c, 290, 6, '#150d24', r, 4);
      cloud(c, 140, 200, 220, '#6c4c8e', 0.35); cloud(c, 470, 175, 240, '#6c4c8e', 0.3);
    },
    live(c, t, S) {
      S.tw(c, t);
      // the pocket glows faintly at the top right, waiting
      glow(c, 520, 40, 70, '#ffd98a', 0.25 + Math.sin(t * 1.4) * 0.05);
      // a wish floats up from a window, gets lost, and falls toward the pocket (a slow loop)
      const p = (t % 7) / 7, sx = 140 + p * 380, sy = 250 - Math.sin(p * Math.PI * 0.92) * 170 - p * 40;
      for (let k = 1; k < 28; k++) { const q = Math.max(0, p - k * 0.008), tx = 140 + q * 380, ty = 250 - Math.sin(q * Math.PI * 0.92) * 170 - q * 40; c.globalAlpha = (1 - k / 28) * 0.8; c.fillStyle = k % 3 ? '#ffe9a8' : '#ffffff'; c.beginPath(); c.arc(tx, ty, 2.6 * (1 - k / 28) + 0.4, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
      glow(c, sx, sy, 26, '#ffe39b', 0.7); star4(c, sx, sy, 9 + Math.sin(t * 8) * 1.2, '#fffbe6');
      S.motes(c, t, '#ffd9f0');
    },
  },
  // "The wishes grew into moss and mushrooms and floating islands. Somebody folded it all up very carefully."
  isles: {
    paint(c, r) {
      skyGrad(c, [[0, '#1a1036'], [0.5, '#3b2860'], [1, '#6e4a80']]);
      haze(c, r, 0, 200, 600, 120, '#ffb3d0', 30, 50);
      starField(c, r, 140, { maxY: 160, big: 0.05 });
      cloud(c, 300, 270, 520, '#8a64a0', 0.35); cloud(c, 80, 240, 200, '#9a74b0', 0.25);
      // a back island, small and hazy
      c.globalAlpha = 0.7; island(c, r, 90, 92, 90, { top: '#a99ad6', top2: '#c9bdf0', earth: '#5f4064', earth2: '#3b2a4a', detail: 0.6 }); pine(c, 78, 86, 22, '#7d6bb8'); pine(c, 98, 88, 16, '#7d6bb8'); c.globalAlpha = 1;
      island(c, r, 512, 78, 100, { top: '#bfe8cf', top2: '#e1f7e7', earth: '#6a4a6e', earth2: '#3e2a48', detail: 0.8 });
      tree(c, 500, 74, 30, '#7ec4a0', '#b6ecc8'); mushroom(c, 532, 76, 14, '#ffd27a');
      // the big island in front
      island(c, r, 300, 165, 250, { detail: 1.4 });
      tree(c, 236, 160, 52); tree(c, 268, 150, 38, '#6fae8c'); pine(c, 372, 158, 44, '#4f8a72'); pine(c, 392, 162, 30, '#5d9c82');
      mushroom(c, 318, 168, 22); mushroom(c, 338, 170, 15, '#c9a6f0'); mushroom(c, 210, 170, 13, '#ffd27a');
      // a little waterfall over the edge
      const wf = c.createLinearGradient(0, 170, 0, 260); wf.addColorStop(0, 'rgba(184,224,240,0.9)'); wf.addColorStop(1, 'rgba(184,224,240,0)');
      c.fillStyle = wf; c.fillRect(402, 176, 9, 86);
      // flowers
      const fl = rng(3); for (let i = 0; i < 26; i++) { const a = fl() * Math.PI * 2, rr = fl(); const x = 300 + Math.cos(a) * 110 * rr, y = 165 + Math.sin(a) * 26 * rr; c.fillStyle = ['#ffb3c7', '#ffe39b', '#fff', '#c9b0f0'][i % 4]; c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill(); }
    },
    live(c, t, S) {
      S.tw(c, t);
      // the folding: golden threads drawn between the islands, like a careful stitch
      c.save(); c.strokeStyle = '#ffe39b'; c.lineWidth = 1.6; c.setLineDash([5, 6]); c.lineDashOffset = -t * 10; c.globalAlpha = 0.75; c.shadowColor = '#ffe39b'; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(120, 100); c.quadraticCurveTo(170, 60 + Math.sin(t) * 4, 205, 150); c.stroke();
      c.beginPath(); c.moveTo(420, 150); c.quadraticCurveTo(460, 70 + Math.sin(t + 1) * 4, 480, 84); c.stroke(); c.restore();
      // waterfall shimmer + fireflies
      for (let i = 0; i < 5; i++) { const y = 180 + ((t * 40 + i * 18) % 80); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(404, y, 5, 3); }
      for (let i = 0; i < 14; i++) { const x = 180 + ((i * 53) % 250) + Math.sin(t * 0.7 + i) * 10, y = 120 + ((i * 29) % 50) + Math.cos(t * 0.9 + i * 1.7) * 8, a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 + i)); glow(c, x, y, 8, '#d7f0a8', a * 0.6); c.fillStyle = rgba('#f4ffd0', a); c.beginPath(); c.arc(x, y, 1.4, 0, Math.PI * 2); c.fill(); }
      S.motes(c, t, '#ffe9b8');
    },
  },
  // "And sometimes, a wish grows into a friend."
  egg: {
    paint(c, r) {
      skyGrad(c, [[0, '#160d30'], [0.6, '#2f1f52'], [1, '#4a3168']]);
      haze(c, r, 0, 40, 600, 80, '#a088e0', 30, 45);
      starField(c, r, 180, { big: 0.06 });
      island(c, r, 300, 222, 380, { detail: 1.6, depth: 0.5 });
      tree(c, 150, 216, 56); pine(c, 450, 214, 50); mushroom(c, 410, 224, 20); mushroom(c, 186, 226, 14, '#c9a6f0');
      // a mossy nest
      c.fillStyle = '#6b8f5e'; c.beginPath(); c.ellipse(300, 222, 66, 16, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#8a6a50'; c.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI; c.beginPath(); c.ellipse(300, 220, 58 - (i % 3) * 4, 13, 0, a, a + 0.7); c.stroke(); }
      c.fillStyle = '#86c2a0'; for (let i = 0; i < 18; i++) { const a = Math.PI * (0.05 + (i / 18) * 0.9); c.beginPath(); c.arc(300 + Math.cos(a) * 62, 222 + Math.sin(a) * 12, 4.5, 0, Math.PI * 2); c.fill(); }
    },
    live(c, t, S) {
      S.tw(c, t);
      const x = 300, y = 170, wob = Math.sin(t * 2.2) * (Math.sin(t * 0.7) > 0.6 ? 0.08 : 0.015);
      // light rays from behind the egg
      c.save(); c.translate(x, y); c.rotate(t * 0.08); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); const rg = c.createLinearGradient(0, 0, 0, -150); rg.addColorStop(0, rgba(i % 2 ? '#ffe9b8' : '#ffd0ec', 0.16)); rg.addColorStop(1, rgba('#ffe9b8', 0)); c.fillStyle = rg; c.beginPath(); c.moveTo(-3, 0); c.lineTo(-11, -150); c.lineTo(11, -150); c.lineTo(3, 0); c.fill(); }
      c.restore();
      glow(c, x, y, 110 + Math.sin(t * 1.6) * 8, '#fff1c8', 0.4);
      // the egg
      c.save(); c.translate(x, y + 44); c.rotate(wob); c.translate(0, -44);
      const eg = c.createRadialGradient(-12, -18, 4, 0, 0, 52); eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.6, '#fff1dc'); eg.addColorStop(1, '#f0d2c8');
      c.fillStyle = eg; c.beginPath(); c.ellipse(0, 0, 34, 44, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#2b1d33'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = '#c9a6f0'; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i <= 8; i++) { const px = -30 + i * 7.5; c[i ? 'lineTo' : 'moveTo'](px, 6 + (i % 2 ? -7 : 0)); } c.stroke();
      c.fillStyle = '#ffb3c7'; for (const [dx, dy] of [[-14, -20], [12, -26], [16, 24], [-12, 26], [0, -34]]) { c.beginPath(); c.arc(dx, dy, 3.5, 0, Math.PI * 2); c.fill(); }
      // a tiny crack, getting ready
      if (Math.sin(t * 0.7) > 0.3) { c.strokeStyle = '#2b1d33'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(10, -30); c.lineTo(5, -22); c.lineTo(12, -16); c.lineTo(7, -9); c.stroke(); glow(c, 9, -20, 10, '#fff6c8', 0.6); }
      c.restore();
      // sparkles circling
      for (let i = 0; i < 9; i++) { const a = t * 0.6 + i * (Math.PI * 2 / 9), rx = 72, ry = 26; star4(c, x + Math.cos(a) * rx, y + Math.sin(a) * ry - 4, 3 + (i % 3), i % 2 ? '#ffe39b' : '#ffd0ec', Math.sin(a) > -0.2 ? 1 : 0.35); }
      S.motes(c, t, '#ffe9b8');
    },
  },
  // "Every pocket needs someone to keep it cozy. Oh! That's you, I think."
  you: {
    paint(c, r) {
      skyGrad(c, [[0, '#2a1a4c'], [0.45, '#6b4a86'], [0.8, '#d98aa8'], [1, '#ffc9a8']]);
      glow(c, 300, 300, 260, '#ffd6a0', 0.35);
      starField(c, r, 110, { maxY: 130, big: 0.05 });
      cloud(c, 110, 150, 240, '#f0a8c0', 0.4); cloud(c, 480, 130, 260, '#e098b8', 0.35); cloud(c, 300, 200, 380, '#ffc0b8', 0.3);
      c.globalAlpha = 0.6; island(c, r, 80, 120, 70, { top: '#c9bdf0', top2: '#e2d9ff', detail: 0.5 }); island(c, r, 530, 110, 80, { top: '#bfe8cf', top2: '#e1f7e7', detail: 0.5 }); c.globalAlpha = 1;
      island(c, r, 300, 236, 420, { detail: 1.6, depth: 0.45, top: '#8fcaa6', top2: '#c4ecd0' });
      // a path to the cottage
      c.fillStyle = '#f0dcc0'; c.beginPath(); c.moveTo(286, 250); c.quadraticCurveTo(300, 236, 352, 222); c.lineTo(362, 224); c.quadraticCurveTo(316, 240, 312, 252); c.fill();
      cottage(c, 380, 222, 62);
      tree(c, 170, 230, 60); tree(c, 460, 230, 44, '#6fae8c'); pine(c, 210, 226, 40); mushroom(c, 250, 240, 16); mushroom(c, 438, 240, 12, '#c9a6f0');
      const fl = rng(9); for (let i = 0; i < 40; i++) { const x = 110 + fl() * 380, y = 228 + fl() * 22; c.fillStyle = ['#ffb3c7', '#ffe39b', '#fff', '#c9b0f0'][i % 4]; c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill(); }
    },
    live(c, t, S) {
      S.tw(c, t);
      // chimney smoke
      for (let i = 0; i < 6; i++) { const k = ((t * 0.25 + i / 6) % 1); c.fillStyle = rgba('#ffffff', 0.35 * (1 - k)); c.beginPath(); c.arc(395 + Math.sin(k * 6 + i) * 6 + k * 10, 160 - k * 70, 4 + k * 9, 0, Math.PI * 2); c.fill(); }
      // you: a little keeper with a lantern, a heart bobbing above
      const bob = Math.sin(t * 2) * 1.5;
      glow(c, 309, 240, 40, '#ffd27a', 0.45 + Math.sin(t * 3) * 0.05);
      c.save(); c.translate(0, bob); littleWitch(c, 296, 252, 44); c.restore();
      c.fillStyle = '#5a3d4a'; c.fillRect(308, 234 + bob, 1.5, 5); glow(c, 309, 242 + bob, 13, '#ffd27a', 0.85); c.fillStyle = '#ffe9a8'; c.fillRect(305.5, 238 + bob, 7, 8); c.fillStyle = '#7a5470'; c.fillRect(305, 237 + bob, 8, 1.5);
      const hy = 178 + Math.sin(t * 1.5) * 4; c.save(); c.translate(296, hy); c.scale(1 + Math.sin(t * 3) * 0.06, 1 + Math.sin(t * 3) * 0.06); c.fillStyle = '#ff8fb0';
      c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -8, -14, 0, -6); c.bezierCurveTo(8, -14, 14, -2, 0, 8); c.fill(); c.restore();
      glow(c, 296, hy, 22, '#ff8fb0', 0.35);
      S.motes(c, t, '#ffe9b8');
    },
  },
};

export const STORY_SCENES = Object.keys(SCENES);

export class StoryPainter {
  constructor(canvas, { reducedMotion = false } = {}) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.rm = reducedMotion; this.t = 0; this.cache = {};
    this.resize();
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, Math.round((r.width || VW) * dpr)), h = Math.round(w / 2);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.cache = {}; }
  }
  /** Paint a scene's still layer once (at the canvas' resolution) and keep it. */
  layer(k) {
    if (this.cache[k]) return this.cache[k];
    const o = document.createElement('canvas'); o.width = Math.round(this.cv.width * 1.08); o.height = Math.round(this.cv.height * 1.08);
    const c = o.getContext('2d'); c.scale(o.width / VW, o.height / VH);
    try { (SCENES[k] || SCENES.sky).paint(c, rng(k.length * 977 + 13)); } catch (e) { console.warn('story art', e); }
    return (this.cache[k] = o);
  }
  show(k) { this.k = SCENES[k] ? k : 'sky'; this.t = 0; this.fade = 0; this.draw(); }
  update(dt) { if (!this.k) return; this.t += dt; this.fade = Math.min(1, (this.fade || 0) + dt * 2.5); this.draw(); }
  draw() {
    const c = this.c, W = this.cv.width, H = this.cv.height, k = this.k, S = SCENES[k], t = this.rm ? 2 : this.t;
    // the storybook camera: a slow drift and a gentle zoom
    const p = this.rm ? 0.5 : Math.min(1, this.t / 14), zoom = 1.0 + 0.06 * p, ox = -W * 0.04 * p * (k.length % 2 ? 1 : -1) - W * 0.02, oy = -H * 0.03 * p;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    c.save(); c.translate(ox, oy); c.scale(zoom, zoom);
    c.drawImage(this.layer(k), 0, 0, W * 1.08 / zoom * zoom, H * 1.08);
    c.scale(W * 1.08 / VW, H * 1.08 / VH);
    try { S.live(c, t, this.helpers()); } catch (e) { console.warn('story art', e); }
    c.restore();
    // a soft vignette, like an old picture book
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(20,10,30,0)'); v.addColorStop(1, 'rgba(20,10,30,0.45)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (this.fade < 1) { c.fillStyle = `rgba(36,21,54,${1 - this.fade})`; c.fillRect(0, 0, W, H); }
  }
  helpers() {
    if (this._h) return this._h;
    const tw = rng(42), twinkles = Array.from({ length: 22 }, () => ({ x: tw() * VW, y: tw() * VH * 0.7, s: 2 + tw() * 3.5, ph: tw() * 6, sp: 0.8 + tw() * 1.6 }));
    const mo = rng(5), motes = Array.from({ length: 16 }, () => ({ x: mo() * VW, y: mo() * VH, sp: 4 + mo() * 8, ph: mo() * 6 }));
    const isleR = rng(99);
    return (this._h = {
      tw: (c, t) => { for (const s of twinkles) { const a = Math.max(0, Math.sin(t * s.sp + s.ph)); if (a > 0.05) { glow(c, s.x, s.y, s.s * 2.5, '#fff3d0', a * 0.4); star4(c, s.x, s.y, s.s * a, '#fffbe8', a); } } },
      motes: (c, t, col) => { if (this.rm) return; for (const m of motes) { const y = (m.y - t * m.sp) % VH, yy = y < 0 ? y + VH : y; c.fillStyle = rgba(col, 0.35 + 0.3 * Math.sin(t + m.ph)); c.beginPath(); c.arc(m.x + Math.sin(t * 0.5 + m.ph) * 8, yy, 1.2, 0, Math.PI * 2); c.fill(); } },
      isle: (c, x, y, w, v = 0) => { const r = rng(5 + v * 31); island(c, r, x, y, w, { detail: w > 40 ? 0.9 : 0.4 }); if (w > 40) { tree(c, x - w * 0.18, y - 2, w * 0.28); mushroom(c, x + w * 0.16, y, w * 0.14); } else if (v === 1) pine(c, x, y - 1, w * 0.5); },
      _r: isleR,
    });
  }
  dispose() { this.k = null; this.cache = {}; }
}
