// Web Worker that hosts the WebLLM engine, so inference never touches the game's main thread.
// The library URL list comes in the query string (?libs=[...]); the first one that loads wins (vendored copy, then CDN).
let handler = null;
const queue = [];
self.onmessage = (m) => { if (handler) handler.onmessage(m); else queue.push(m); };
(async () => {
  let urls = [];
  try { urls = JSON.parse(new URL(self.location.href).searchParams.get('libs') || '[]'); } catch { /* ignore */ }
  for (const u of urls) {
    try { const lib = await import(u); handler = new lib.WebWorkerMLCEngineHandler(); break; } catch { /* try the next one */ }
  }
  if (!handler) { self.postMessage({ kind: 'ph-lib-failed' }); return; }
  for (const m of queue.splice(0)) handler.onmessage(m);
})();
