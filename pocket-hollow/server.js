// Pocket Hollow — tiny static server + optional AI proxy.
// No dependencies. `npm start` then open http://localhost:5173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');

// --- .env loading (tiny, no dotenv) ---
function loadEnv() {
  try {
    const txt = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* no .env is fine */ }
}
loadEnv();

const PORT = Number(process.env.PORT) || 5173;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.gguf': 'application/octet-stream'
};

let aiModule = null;
async function ai() {
  if (!aiModule) aiModule = await import('./ai-proxy.js').catch(() => null);
  return aiModule;
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > limit) { reject(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      const mod = await ai();
      if (url.pathname === '/api/status') {
        return send(res, 200, { ai: !!(mod && mod.hasKey()) });
      }
      if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
      if (!mod || !mod.hasKey()) return send(res, 503, { error: 'no-key' });
      const body = await readBody(req);
      if (url.pathname === '/api/chat') return send(res, 200, await mod.chat(body));
      if (url.pathname === '/api/tag') return send(res, 200, await mod.tag(body));
      if (url.pathname === '/api/combine') return send(res, 200, await mod.combine(body));
      if (url.pathname === '/api/spell') return send(res, 200, await mod.spell(body));
      return send(res, 404, { error: 'unknown endpoint' });
    }
    let p = decodeURIComponent(url.pathname);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(PUBLIC, p));
    if (!file.startsWith(PUBLIC)) return send(res, 403, 'Forbidden', 'text/plain');
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, 'Not found', 'text/plain');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(buf);
    });
  } catch (e) {
    send(res, 500, { error: String(e && e.message || e) });
  }
});

server.listen(PORT, () => {
  console.log(`\n  🌙 Pocket Hollow is awake at http://localhost:${PORT}\n`);
  ai().then((m) => console.log(m && m.hasKey() ? '  ✨ AI chat enabled (key found in .env)\n' : '  🍃 Offline dialogue engine (no ANTHROPIC_API_KEY set)\n'));
});
