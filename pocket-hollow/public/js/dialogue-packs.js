// Phase 19: loads the big dialogue library (public/dialogue-packs/*.json) lazily, one pack per idle moment, after the
// game is up. Until a pack arrives the engine simply uses what it already has, so nothing ever waits on this.
import { addPack, PACKS } from './dialogue.js';

const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1500 }) : setTimeout(r, 60)));
export async function loadPacks(base = 'dialogue-packs/') {
  let manifest;
  try { const r = await fetch(base + 'manifest.json', { cache: 'no-cache' }); if (!r.ok) return 0; manifest = await r.json(); } catch { return 0; }
  let n = 0;
  for (const p of manifest.packs || []) {
    if (PACKS[p.id]) continue;
    await idle();
    try { const r = await fetch(base + p.file); if (r.ok) n += addPack(await r.json()); } catch (e) { console.warn('dialogue pack', p.id, e); }
  }
  return n;
}
