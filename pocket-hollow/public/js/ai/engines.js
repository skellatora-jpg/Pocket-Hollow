// Engine adapters for Smart Mode. All share one shape:
//   load(onProgress(fraction, text), signal) · generate(messages, {maxTokens, temperature, onText, signal}) → string
//   isCached() · remove() · unload()
// The libraries (WebLLM, wllama) are imported lazily — only when the player turns Smart Mode on.
import { LIBS } from './models.js';

const libCache = {};
/** '/vendor/…' paths are relative to the site root the game is served from (works under a sub-path such as GitHub Pages). */
export const localUrl = (p) => new URL('../..' + p, import.meta.url).href;
/** Import a library: the vendored copy (npm run vendor-ai) first, then the pinned CDN build. */
export async function importLib(name) {
  if (libCache[name]) return libCache[name];
  const L = LIBS[name];
  const tries = [];
  if (await hasLocal(localUrl(L.local))) tries.push(localUrl(L.local));
  tries.push(L.cdn);
  let lastErr;
  for (const u of tries) {
    try { const mod = await import(/* @vite-ignore */ u); libCache[name] = { ...mod, __from: u }; return libCache[name]; }   // (module namespaces are frozen, so copy)
    catch (e) { lastErr = e; }
  }
  throw new Error('could not load ' + name + ' (' + (lastErr?.message || lastErr) + ')');
}
const localChecked = {};
async function hasLocal(url) {
  if (url in localChecked) return localChecked[url];
  try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); localChecked[url] = r.ok; } catch { localChecked[url] = false; }
  return localChecked[url];
}
const abortable = (p, signal) => (signal ? Promise.race([p, new Promise((_, rej) => { if (signal.aborted) rej(new DOMException('aborted', 'AbortError')); signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')), { once: true }); })]) : p);

// ---------------------------------------------------------------- WebLLM (WebGPU)
export class WebLLMEngine {
  constructor(model, dev) { this.model = model; this.dev = dev; this.id = dev?.f16 ? model.mlc : model.mlc32; this.engine = null; this.worker = null; }
  async load(onProgress, signal) {
    const lib = await abortable(importLib('webllm'), signal);
    const libs = lib.__from === LIBS.webllm.cdn ? [LIBS.webllm.cdn] : [lib.__from, LIBS.webllm.cdn];
    this.worker = new Worker(new URL('./webllm-worker.js?libs=' + encodeURIComponent(JSON.stringify(libs)), import.meta.url), { type: 'module' });
    const failed = new Promise((_, rej) => this.worker.addEventListener('message', (e) => { if (e.data?.kind === 'ph-lib-failed') rej(new Error('the model library could not load in the worker')); }));
    try {
      this.engine = await abortable(Promise.race([lib.CreateWebWorkerMLCEngine(this.worker, this.id, { initProgressCallback: (r) => onProgress?.(r.progress ?? 0, r.text || '') }), failed]), signal);
    } catch (e) { this.unload(); throw e; }
  }
  async generate(messages, { maxTokens = 60, temperature = 0.8, onText, signal } = {}) {
    const stream = await this.engine.chat.completions.create({ messages, max_tokens: maxTokens, temperature, top_p: 0.9, frequency_penalty: 0.4, presence_penalty: 0.2, stream: true });
    let out = '';
    for await (const ch of stream) {
      if (signal?.aborted) { try { await this.engine.interruptGenerate(); } catch { /* ignore */ } break; }
      out += ch.choices?.[0]?.delta?.content || '';
      onText?.(out);
    }
    return out;
  }
  async isCached() { try { const lib = await importLib('webllm'); return await lib.hasModelInCache(this.id); } catch { return false; } }
  async remove() { const lib = await importLib('webllm'); for (const id of [this.model.mlc, this.model.mlc32]) { try { await lib.deleteModelAllInfoInCache(id); } catch { /* not there */ } } }
  unload() { try { this.engine?.unload?.(); } catch { /* ignore */ } try { this.worker?.terminate(); } catch { /* ignore */ } this.engine = null; this.worker = null; }
}

// ---------------------------------------------------------------- wllama (llama.cpp → WASM, CPU; runs in its own worker)
export class WllamaEngine {
  constructor(model, dev) { this.model = model; this.dev = dev; this.w = null; }
  async make() {
    const lib = await importLib('wllama');
    const wasm = lib.__from === LIBS.wllama.cdn ? LIBS.wllama.wasmCdn : localUrl(LIBS.wllama.wasmLocal);
    // the game handles every failure itself (falls back to scripted), so the library's own errors are only warnings here
    const logger = { debug: () => {}, log: () => {}, info: () => {}, warn: (...a) => console.warn('[wllama]', ...a), error: (...a) => console.warn('[wllama]', ...a) };
    return new lib.Wllama({ default: wasm }, { suppressNativeLog: true, allowOffline: true, logger });
  }
  async load(onProgress, signal) {
    this.w = await abortable(this.make(), signal);
    try {
      const phone = !!this.dev?.mobile;
      const params = { progressCallback: ({ loaded, total }) => onProgress?.(total ? loaded / total : 0, ''), signal, n_ctx: phone ? 2048 : 4096, n_gpu_layers: 0, ...(phone ? { n_threads: Math.max(1, Math.min(2, (this.dev.cores || 2) - 2)) } : {}) };
      // a model can be a Hugging Face file ({hf: {repo, file}}) or any GGUF URL ({url}) — e.g. one you host yourself
      await abortable(this.model.url ? this.w.loadModelFromUrl(this.model.url, params) : this.w.loadModelFromHF({ repo: this.model.hf.repo, file: this.model.hf.file }, params), signal);
    } catch (e) { this.unload(); throw e; }
  }
  generate(messages, opts = {}) {
    const run = this.genImpl(messages, opts);
    this.running = run.catch(() => {});
    return run;
  }
  async genImpl(messages, { maxTokens = 60, temperature = 0.8, onText, signal } = {}) {
    // callback streaming: one promise for the whole run (an abandoned async iterator could reject later, unheard)
    const ctrl = new AbortController();
    const stop = () => ctrl.abort();
    signal?.addEventListener('abort', stop, { once: true });
    let out = '';
    try {
      await this.w.createChatCompletion({ messages, max_tokens: maxTokens, temperature, top_p: 0.9, stream: true, abortSignal: ctrl.signal,
        onData: (ch) => {
          if (this.stopping) { ctrl.abort(); return; }
          for (const c of Array.isArray(ch) ? ch : [ch]) out += c?.choices?.[0]?.delta?.content || '';
          onText?.(out);
        } });
    } catch (e) { if (!ctrl.signal.aborted) throw e; }
    finally { signal?.removeEventListener('abort', stop); }
    return out;
  }
  async isCached() {
    try { const w = this.w || (await this.make()); const list = await w.cacheManager.list(); const key = this.model.url || this.model.hf.file; return list.some((e) => String(e.metadata?.originalURL || e.name || '').includes(key)); } catch { return false; }
  }
  async remove() { const w = this.w || (await this.make()); await w.cacheManager.clear(); }
  /** Let a running generation stop at its next token before the worker goes away (no stray rejections). */
  unload() {
    const w = this.w; if (!w) return; this.w = null; this.stopping = true;
    const stop = () => { try { Promise.resolve(w.exit?.()).catch(() => {}); } catch { /* ignore */ } };
    Promise.race([this.running || Promise.resolve(), new Promise((r) => setTimeout(r, 4000))]).then(stop);
  }
}

// ---------------------------------------------------------------- Ollama on localhost (no download in the game)
export class OllamaEngine {
  constructor(model, dev, opts = {}) { this.model = model; this.url = (opts.url || model.url).replace(/\/$/, ''); this.name = opts.name || model.model; }
  async load(onProgress, signal) {
    const r = await fetch(this.url + '/api/tags', { signal });
    if (!r.ok) throw new Error('Ollama answered ' + r.status);
    const j = await r.json();
    const names = (j.models || []).map((m) => m.name);
    if (!names.some((n) => n === this.name || n.startsWith(this.name + ':') || this.name.startsWith(n.split(':')[0] + ':' + (n.split(':')[1] || '')))) {
      if (names.length) { this.name = names[0]; } else throw new Error(`Ollama has no models yet. Run: ollama pull ${this.model.model}`);
    }
    onProgress?.(1, 'connected');
  }
  async generate(messages, { maxTokens = 60, temperature = 0.8, onText, signal } = {}) {
    const r = await fetch(this.url + '/api/chat', { method: 'POST', signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: this.name, messages, stream: true, options: { temperature, num_predict: maxTokens, top_p: 0.9, repeat_penalty: 1.15 } }) });
    if (!r.ok || !r.body) throw new Error('Ollama answered ' + r.status);
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = '', out = '';
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        try { const j = JSON.parse(line); out += j.message?.content || ''; onText?.(out); if (j.done) return out; } catch { /* partial */ }
      }
    }
    return out;
  }
  async isCached() { return true; }
  async remove() { /* nothing stored by the game */ }
  unload() {}
}

// ---------------------------------------------------------------- scripted stand-in (tests, demos): calls a function
export class FnEngine {
  constructor(fn, { delayMs = 30 } = {}) { this.fn = fn; this.delayMs = delayMs; }
  async load(onProgress) { onProgress?.(1, 'ready'); }
  async generate(messages, { onText, signal, temperature } = {}) {
    const full = await this.fn(messages, { temperature });
    if (full instanceof Error) throw full;
    let out = '';
    for (const w of String(full).split(/(?<=\s)/)) {
      if (signal?.aborted) break;
      if (this.delayMs) await new Promise((r) => setTimeout(r, this.delayMs));
      out += w; onText?.(out);
    }
    return out;
  }
  async isCached() { return true; }
  async remove() {}
  unload() {}
}

export function makeEngine(model, dev, opts) {
  if (model.engine === 'webllm') return new WebLLMEngine(model, dev);
  if (model.engine === 'wllama') return new WllamaEngine(model, dev);
  if (model.engine === 'ollama') return new OllamaEngine(model, dev, opts);
  throw new Error('unknown engine ' + model.engine);
}
