// Smart Mode load safety: one load at a time, model switching never leaves extra models in memory, the big model is refused on phones,
// and a load that never finished (the page froze) isn't retried automatically. Run: node scripts/test-smart-race.mjs
import { fileURLToPath } from 'node:url';
const root = process.argv[2] || fileURLToPath(new URL('../public/js', import.meta.url));
const mem = {}; globalThis.window = { localStorage: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } } };
globalThis.location = { search: '' }; globalThis.document = { hidden: false };
const { SmartMode } = await import(root + '/ai/smart.js');
const settings = { smart: true, smartModel: 'qwen-0.5b' };
const g = { settings, setSetting: (k, v) => { settings[k] = v; }, ui: { toast() {} }, scene: 'game', world: {}, lastFps: 60 };
const live = new Set(); let made = 0;
const sm = new SmartMode(g);
sm.dev = { webgpu: true, f16: true, mobile: true, memoryGB: 8, cores: 8, notes: [] };
sm.engineFactory = (m) => { const id = m.id + '#' + (++made); return {
  async load(_p, signal) { live.add(id); await new Promise((res, rej) => { const t = setTimeout(res, 300); signal.addEventListener('abort', () => { clearTimeout(t); rej(Object.assign(new Error('a'), { name: 'AbortError' })); }); }); },
  unload() { live.delete(id); }, async isCached() { return true; }, id }; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 1) two starts at once → one load
await Promise.all([sm.start(), sm.start()]);
console.log('single flight:', made === 1 && live.size === 1 && sm.ready ? 'ok' : 'FAIL ' + made + ' ' + live.size);
// 2) rapid model switching while loading → only the last one stays loaded
sm.unload(); live.clear();
sm.start(); await wait(50); await sm.chooseModel('smol-360m'); await wait(30); await sm.chooseModel('qwen-0.5b-cpu'); await wait(30); await sm.chooseModel('qwen-0.5b');
await wait(900);
console.log('switching:', live.size === 1 && sm.ready && sm.engine && [...live][0].startsWith('qwen-0.5b#') ? 'ok' : 'FAIL ' + [...live] + ' ready=' + sm.ready);
// 3) phone fit: big model refused
const { fitFor } = await import(root + '/ai/device.js'); const { modelById } = await import(root + '/ai/models.js');
console.log('phone 1.5B refused:', !fitFor(modelById('qwen-1.5b'), { webgpu: true, mobile: true, memoryGB: 8 }).ok ? 'ok' : 'FAIL');
// 4) a load that never finished (page froze) → next launch doesn't auto-wake
window.localStorage.setItem('ph-smart-waking', 'qwen-0.5b@1');
const sm2 = new SmartMode(g); sm2.dev = sm.dev; sm2.engineFactory = sm.engineFactory; const before = made;
await sm2.init({ auto: true }); await wait(400);
console.log('crash guard:', made === before && !sm2.ready && sm2.state.error ? 'ok' : 'FAIL');
process.exit(0);
