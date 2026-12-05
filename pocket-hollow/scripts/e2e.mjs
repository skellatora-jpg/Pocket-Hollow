// End-to-end smoke test: boots the server, loads the game at desktop + phone sizes,
// runs a scripted interaction per "scenario", screenshots, and fails on console errors.
// Usage: node scripts/e2e.mjs [scenario ...]    (default: all)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = await import('playwright').then((m) => m.default || m); }
const { chromium, devices } = playwright;

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const shots = path.join(root, 'shots');
fs.mkdirSync(shots, { recursive: true });
const PORT = Number(process.env.E2E_PORT) || 5199;
const BASE = `http://localhost:${PORT}`;

const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), ANTHROPIC_API_KEY: '' }, stdio: 'pipe' });
await new Promise((res) => { server.stdout.on('data', (d) => { if (String(d).includes('awake')) res(); }); setTimeout(res, 3000); });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const scenarios = (await import('./e2e-scenarios.mjs')).default;
const want = process.argv.slice(2);
const list = want.length ? scenarios.filter((s) => want.includes(s.name)) : scenarios;

let failures = 0;
const browser = await chromium.launch();
for (const sc of list) {
  for (const view of (sc.views || ['desktop', 'phone']).filter((v) => !process.env.E2E_VIEW || v === process.env.E2E_VIEW)) {
    const ctxOpts = view === 'phone' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
    const context = await browser.newContext(ctxOpts);
    const page = await context.newPage();
    await page.addInitScript(() => { window.__phE2E = 1; });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); else if (process.env.E2E_DEBUG && m.type() === 'warning') console.log('    warn: ' + m.text().slice(0, 300)); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' | ').replace(/http:\/\/[^/]+/g, '')));
    try {
      await page.goto(BASE + (sc.url || '/'), { waitUntil: 'load' });
      await wait(400);
      await sc.run({ page, view, wait, shot: (n) => page.screenshot({ path: path.join(shots, `${sc.name}-${view}-${n}.png`) }) });
    } catch (e) {
      errors.push('scenario threw: ' + (e.stack || e));
      if (process.env.E2E_DEBUG) console.log('    state: ' + await page.evaluate(() => { const g = window.__ph; return JSON.stringify(g.world.characters.map((c) => ({ n: c.name, st: c.brain?.state, t: c.brain?.t?.toFixed?.(1), use: c.using && `${c.using.u.kind}/${c.using.phase}/${c.using.t.toFixed(1)}`, pose: c.pose?.kind, sl: c.anim.sleeping, x: +c.x.toFixed(2), y: +c.y.toFixed(2) }))); }).catch((x) => String(x)));
    }
    const errorScreen = await page.locator('#error-screen').isVisible().catch(() => false);
    if (errorScreen) errors.push('error screen visible: ' + (await page.locator('#err-detail').textContent()));
    const real = errors.filter((e) => !/fonts\.(googleapis|gstatic)|ERR_TUNNEL|net::ERR|Failed to load resource/.test(e));
    if (real.length) { failures++; console.log(`✗ ${sc.name} [${view}]`); for (const e of real) console.log('   ', e); }
    else console.log(`✓ ${sc.name} [${view}]`);
    await context.close();
  }
}
await browser.close();
server.kill();
process.exit(failures ? 1 : 0);
