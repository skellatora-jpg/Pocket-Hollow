// Launches the Electron desktop app (same code as the .exe), checks the game boots, saves persist, and takes a screenshot.
// Linux CI: run under xvfb-run.
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { _electron: electron } = createRequire(import.meta.url)('playwright');
const run = async (n) => {
  const app = await electron.launch({ executablePath: createRequire(import.meta.url)('electron'), args: [root, '--no-sandbox'], cwd: root, env: { ...process.env, ANTHROPIC_API_KEY: '' } });
  const win = await app.firstWindow();
  const errors = []; win.on('pageerror', (e) => errors.push(e.message)); win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await win.waitForFunction(() => window.__ph && window.__ph.scene, null, { timeout: 60000 });
  const info = await win.evaluate(() => ({ url: location.href, scene: window.__ph.scene, status: 0 }));
  info.status = await win.evaluate(() => fetch('/api/status').then((r) => r.json()));
  if (n === 1) await win.evaluate(() => localStorage.setItem('ph.desktop.test', 'kept'));
  info.kept = await win.evaluate(() => localStorage.getItem('ph.desktop.test'));
  fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
  await win.screenshot({ path: path.join(root, 'shots', `desktop-app-${n}.png`) });
  await app.close();
  return { ...info, errors };
};
const a = await run(1), b = await run(2);
console.log(a, b);
const ok = a.url.startsWith('app://') && b.kept === 'kept' && !a.errors.length && a.status && a.status.ai === false;
console.log(ok ? '✓ desktop app boots, api works, saves persist between launches' : '✗ desktop check failed');
process.exit(ok ? 0 : 1);
