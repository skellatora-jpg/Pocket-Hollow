// What can this device run? WebGPU (+ shader-f16), memory, cores. Never throws; always resolves.
import { MODELS } from './models.js';

export async function detectDevice() {
  const info = { webgpu: false, f16: false, adapter: '', maxBufferMB: 0, memoryGB: (typeof navigator !== 'undefined' && navigator.deviceMemory) || null,
    cores: (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2, mobile: false, isolated: typeof crossOriginIsolated !== 'undefined' && !!crossOriginIsolated, notes: [] };
  try { info.mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''); } catch { /* ignore */ }
  try {
    if (typeof navigator !== 'undefined' && navigator.gpu) {
      const adapter = await Promise.race([navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), new Promise((r) => setTimeout(() => r(null), 2500))]);
      if (adapter) {
        info.webgpu = true;
        info.f16 = adapter.features?.has?.('shader-f16') || false;
        info.maxBufferMB = Math.round((adapter.limits?.maxBufferSize || 0) / 1048576);
        try { const ai = adapter.info || (await adapter.requestAdapterInfo?.()); info.adapter = [ai?.vendor, ai?.architecture || ai?.description].filter(Boolean).join(' '); } catch { /* ignore */ }
      } else info.notes.push('WebGPU is switched on but no graphics adapter answered.');
    } else info.notes.push('This browser has no WebGPU.');
  } catch (e) { info.notes.push('WebGPU check failed: ' + (e?.message || e)); }
  return info;
}

/** Can this model run here? { ok, why } — `why` is a kind sentence for the settings panel. */
export function fitFor(model, dev) {
  // phones: only the processor (CPU) models. The others share the graphics chip with the game and can freeze it.
  if (dev.mobile && model.engine !== 'wllama') return { ok: false, why: '💻 Computers only. On a phone this one can freeze the game, so pick a 📱 model.' };
  if (model.engine === 'ollama') return { ok: true, why: 'Needs Ollama running on this computer.' };
  if (model.engine === 'wllama') {
    if (dev.memoryGB && dev.memoryGB < 2) return { ok: false, why: 'This device is a bit short on memory for the CPU model.' };
    return { ok: true, why: dev.cores >= 4 ? '' : 'It will be slow on this device.' };
  }
  if (!dev.webgpu) return { ok: false, why: 'Needs WebGPU, which this browser doesn’t have (the CPU models still work).' };
  if (dev.noGpu) return { ok: false, why: 'A graphics-chip model froze the game on this device before. The CPU models are safe here.' };
  if (dev.memoryGB && dev.memoryGB < 4 && model.vramMB > 1200) return { ok: false, why: 'Probably too big for this device’s memory. Try a lighter one.' };
  // phones share one small pool of memory between the game's graphics and the model: the big one can freeze them
  if (dev.mobile && model.vramMB > 1200) return { ok: false, why: 'Too big for a phone: it can freeze the game. The 0.5B or 360M models fit.' };
  if (dev.maxBufferMB && dev.maxBufferMB < 256 && model.vramMB > 600) return { ok: false, why: 'The graphics chip is too small for this one.' };
  return { ok: true, why: dev.f16 ? 'Fits nicely.' : 'Fits (using the 32-bit build for this graphics chip).' };
}

/** Best default for this device. */
export function recommend(dev) {
  if (dev.mobile) return 'smol-360m-cpu';   // phones: never share the graphics chip with the game by default
  if (dev.webgpu && !dev.noGpu) {
    if (dev.memoryGB && dev.memoryGB < 6) return 'qwen-0.5b';
    return 'qwen-1.5b';
  }
  return 'qwen-0.5b-cpu';
}

export function speedText(model, dev) {
  let [lo, hi] = model.wps || [5, 20];
  if (dev && model.engine === 'webllm' && dev.mobile) { lo = Math.round(lo / 3); hi = Math.round(hi / 3); }
  if (dev && model.engine === 'wllama' && dev.cores < 4) { lo = Math.max(1, Math.round(lo / 2)); hi = Math.round(hi / 2); }
  return `about ${lo}–${hi} words a second`;
}
export { MODELS };
