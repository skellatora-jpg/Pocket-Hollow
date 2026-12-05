// Dev: screenshot public/poses.html (every object pose). node scripts/pose-sheet.mjs [?yaw=0.6&t=1.3] [out.png] [page.html]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { spawn } from 'child_process';
const port = 5420; const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errs = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
const q = process.argv[2] || '';
await p.goto(`http://localhost:${port}/${process.argv[4] || "poses.html"}${q}`); await p.waitForFunction(() => window.done, null, { timeout: 60000 });
await p.screenshot({ path: process.argv[3] || 'shots/poses.png' }); console.log(errs.join('\n') || 'no errors');
await b.close(); srv.kill();
