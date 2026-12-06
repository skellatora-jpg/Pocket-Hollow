// Phase 19: loads the big dialogue library (public/dialogue-packs/*.json) lazily, one pack per idle moment, after the
// game is up. Until a pack arrives the engine simply uses what it already has, so nothing ever waits on this.
import { addPack, PACKS } from './dialogue.js';

const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1500 }) : setTimeout(r, 60)));
export async function loadPacks(base = 'dialogue-packs/') {
  // the single-file web build (game websites that sandbox their games) ships the packs inside packs.js instead of as files
  const inl = typeof window !== 'undefined' && window.__PH_PACKS;
  const getJSON = async (f, opt) => { if (inl && inl[f]) return inl[f]; const r = await fetch(base + f, opt); if (!r.ok) throw new Error(r.status); return r.json(); };
  let manifest;
  try { manifest = await getJSON('manifest.json', { cache: 'no-cache' }); } catch { return 0; }
  let n = 0;
  for (const p of manifest.packs || []) {
    if (PACKS[p.id]) continue;
    await idle();
    try { n += addPack(await getJSON(p.file)); } catch (e) { console.warn('dialogue pack', p.id, e); }
  }
  return n;
}
