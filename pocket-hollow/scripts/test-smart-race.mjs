// Smart Mode load safety: one load at a time, model switching never leaves extra models in memory, phones can only use the
// CPU (📱) models, a load that never finished (the page froze) isn't retried automatically, and a graphics reset is handled. Run: node scripts/test-smart-race.mjs
import { fileURLToPath } from 'node:url';
const root = process.argv[2] || fileURLToPath(new URL('../public/js', import.meta.url));
const mem = {}; globalThis.window = { localStorage: { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } } };
globalThis.location = { search: '' }; globalThis.document = { hidden: false };
const { SmartMode } = await import(root + '/ai/smart.js');
const settings = { smart: true, smartModel: 'qwen-0.5b' };
const holds = []; const g = { settings, setSetting: (k, v) => { settings[k] = v; }, ui: { toast() {} }, scene: 'game', world: {}, lastFps: 60, holdRender: (on) => holds.push(!!on) };
const live = new Set(); let made = 0;
const sm = new SmartMode(g);
sm.dev = { webgpu: true, f16: true, mobile: false, memoryGB: 8, cores: 8, notes: [] };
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
// 3) phones: only the CPU models can be picked
const { fitFor, recommend } = await import(root + '/ai/device.js'); const { modelById, MODELS } = await import(root + '/ai/models.js');
const phoneDev = { webgpu: true, mobile: true, memoryGB: 8, cores: 8 };
const phoneOk = MODELS.filter((m) => fitFor(m, phoneDev).ok).map((m) => m.engine);
console.log('phone only CPU models:', phoneOk.length >= 2 && phoneOk.every((e) => e === 'wllama') ? 'ok' : 'FAIL ' + phoneOk);
console.log('phone default is CPU:', recommend(phoneDev) === 'smol-360m-cpu' ? 'ok' : 'FAIL');
// 4) a load that never finished (page froze) → next launch doesn't auto-wake
window.localStorage.setItem('ph-smart-waking', 'qwen-0.5b@1');
const sm2 = new SmartMode(g); sm2.dev = sm.dev; sm2.engineFactory = sm.engineFactory; const before = made;
await sm2.init({ auto: true }); await wait(400);
console.log('crash guard:', made === before && !sm2.ready && sm2.state.error ? 'ok' : 'FAIL');
// 5) a phone still set to a computers-only model (older choice) is moved to the phone-safe one
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile', hardwareConcurrency: 8 }, configurable: true });
settings.smartModel = 'qwen-0.5b'; const sm4 = new SmartMode(g); await sm4.detect();
console.log('phone moved off GPU model:', sm4.dev.mobile && settings.smartModel === 'smol-360m-cpu' ? 'ok' : 'FAIL ' + settings.smartModel);
// 6) a graphics reset while a GPU model is loaded → model unloaded, device remembered, CPU model chosen
settings.smartModel = 'smol-360m'; const sm3 = new SmartMode(g); sm3.dev = { ...sm.dev }; sm3.engineFactory = sm.engineFactory;
await sm3.start();
const blamed = sm3.ready && sm3.onGpuLost();
console.log('gpu reset handled:', blamed && !sm3.ready && settings.smartNoGpu && settings.smartModel === 'smol-360m-cpu' && !fitFor(modelById('smol-360m'), { webgpu: true, noGpu: true }).ok ? 'ok' : 'FAIL');
process.exit(0);
