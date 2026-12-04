// Renders build/icon.png (512×512) from the game's own egg art. Used for the desktop app icon.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 5299;
const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), ANTHROPIC_API_KEY: '' } });
await new Promise((r) => setTimeout(r, 1500));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 } });
await p.goto(`http://localhost:${PORT}/items.html`);
const png = await p.evaluate(async () => {
  const { drawEgg } = await import('/js/art2d.js');
  const c = document.createElement('canvas'); c.width = c.height = 512; const ctx = c.getContext('2d');
  const r = 112; ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(512, 0, 512, 512, r); ctx.arcTo(512, 512, 0, 512, r); ctx.arcTo(0, 512, 0, 0, r); ctx.arcTo(0, 0, 512, 0, r); ctx.closePath(); ctx.save(); ctx.clip();
  const gr = ctx.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3b2a5c'); gr.addColorStop(1, '#7a5a9c'); ctx.fillStyle = gr; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#ffe9b0'; for (const [x, y, s] of [[90, 90, 5], [420, 70, 4], [440, 160, 3], [70, 200, 3], [380, 120, 2]]) { ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#8fd6a8'; ctx.beginPath(); ctx.ellipse(256, 430, 210, 60, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6fb592'; ctx.beginPath(); ctx.ellipse(256, 440, 200, 48, 0, 0, 3.2); ctx.fill();
  drawEgg(ctx, { x: 256, y: 440, s: 1250 }, 1, { glow: 0.9, wobble: 0, awake: true });
  ctx.restore();
  return c.toDataURL('image/png');
});
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'icon.png'), Buffer.from(png.split(',')[1], 'base64'));
await b.close(); server.kill();
console.log('✓ build/icon.png');
