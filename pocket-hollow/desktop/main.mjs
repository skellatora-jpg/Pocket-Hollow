// Pocket Hollow desktop app (Windows .exe / macOS / Linux) via Electron.
// The game is served from a private app:// origin so saves (localStorage) persist between launches.
// Optional AI chat: put a .env file with ANTHROPIC_API_KEY=... next to the .exe (or in the app's data folder).
// The key stays in this main process and is never sent to the game window.
import { app, BrowserWindow, protocol, net, shell, Menu } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUBLIC = path.join(ROOT, 'public');

function loadEnv() {
  const dirs = [path.dirname(process.env.PORTABLE_EXECUTABLE_FILE || process.execPath), app.getPath('userData'), ROOT];
  for (const d of dirs) {
    try {
      const txt = fs.readFileSync(path.join(d, '.env'), 'utf8');
      for (const line of txt.split(/\r?\n/)) { const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
    } catch { /* no .env here */ }
  }
}

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

let ai = null;
async function aiModule() { if (!ai) ai = await import(pathToFileURL(path.join(ROOT, 'ai-proxy.js')).href).catch(() => null); return ai; }
const json = (code, body) => new Response(JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function handle(req) {
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) {
    const mod = await aiModule();
    if (url.pathname === '/api/status') return json(200, { ai: !!(mod && mod.hasKey()) });
    if (req.method !== 'POST') return json(405, { error: 'POST only' });
    if (!mod || !mod.hasKey()) return json(503, { error: 'no-key' });
    let body = {}; try { const t = await req.text(); if (t.length > 65536) return json(413, { error: 'too big' }); body = t ? JSON.parse(t) : {}; } catch { return json(400, { error: 'bad json' }); }
    const fn = { '/api/chat': mod.chat, '/api/tag': mod.tag, '/api/combine': mod.combine, '/api/spell': mod.spell }[url.pathname];
    return fn ? json(200, await fn(body)) : json(404, { error: 'unknown endpoint' });
  }
  let p = decodeURIComponent(url.pathname); if (p === '/' || !p) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) return new Response('Forbidden', { status: 403 });
  return net.fetch(pathToFileURL(file).href);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 360, minHeight: 560, backgroundColor: '#1d1426', title: 'Pocket Hollow', show: false,
    icon: path.join(ROOT, 'build', 'icon.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) e.preventDefault(); });
  win.loadURL('app://pocket-hollow/index.html');
}

app.whenReady().then(() => {
  loadEnv();
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => handle(req).catch((e) => json(500, { error: String(e?.message || e) })));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
