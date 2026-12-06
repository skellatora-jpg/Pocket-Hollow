// Smart Mode model catalogue (phase 20). Every model here is a small, quantised, instruction-tuned model with a
// permissive licence. The libraries are only fetched once the player turns Smart Mode on.
//
// Research summary (December 2026), see README "Smart Mode":
//  - WebLLM (@mlc-ai/web-llm, WebGPU): the fastest in-browser decoding, ships prebuilt, cached, sharded model builds
//    (Cache API) and an off-thread worker engine. → default engine when the device has WebGPU.
//  - wllama (@wllama/wllama, llama.cpp → WASM): runs on the CPU anywhere, loads plain GGUF files and runs in its own
//    worker. → fallback when there's no WebGPU.
//  - Transformers.js v4 (ONNX Runtime Web): great for embeddings/classifiers, but its chat generation is slower than
//    WebLLM on the same GPU and its runtime is heavier, so it isn't used for chat here.
//  - Ollama (or a llama.cpp server) on localhost: optional for players who already run one; zero download in the game.
// Models: Qwen2.5 Instruct 1.5B / 0.5B (Apache-2.0) and SmolLM2 360M Instruct (Apache-2.0). Llama 3.2 was left out
// because its licence isn't permissive; Qwen3 was left out because its "thinking" output is slow for chat.

// Paths are resolved from this file, so the game also works from a sub-folder (itch.io, GitHub Pages project sites).
const here = (p) => new URL(p, import.meta.url).href;
export const LIBS = {
  webllm: { version: '0.2.89', local: here('../../vendor/ai/web-llm/index.js'), cdn: 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js' },
  wllama: { version: '4.0.0', local: here('../../vendor/ai/wllama/index.js'), cdn: 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/index.js',
    wasmLocal: here('../../vendor/ai/wllama/wasm/wllama.wasm'), wasmCdn: 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/wasm/wllama.wasm' },
};

export const MODELS = [
  { id: 'qwen-1.5b', engine: 'webllm', name: 'Qwen2.5 1.5B Instruct', mlc: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', mlc32: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC',
    licence: 'Apache-2.0', sizeMB: 880, vramMB: 1630, wps: [12, 30], blurb: 'The best talker. Needs a recent laptop or desktop.' },
  { id: 'qwen-0.5b', engine: 'webllm', name: 'Qwen2.5 0.5B Instruct', mlc: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', mlc32: 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC',
    licence: 'Apache-2.0', sizeMB: 290, vramMB: 945, wps: [25, 60], blurb: 'Light and quick. Good on tablets and older laptops.' },
  { id: 'smol-360m', engine: 'webllm', name: 'SmolLM2 360M Instruct', mlc: 'SmolLM2-360M-Instruct-q4f16_1-MLC', mlc32: 'SmolLM2-360M-Instruct-q4f32_1-MLC',
    licence: 'Apache-2.0', sizeMB: 210, vramMB: 380, wps: [35, 80], blurb: 'Tiny and very fast, a little simpler in what it says.' },
  { id: 'smol-360m-cpu', engine: 'wllama', name: 'SmolLM2 360M Instruct (CPU)', hf: { repo: 'HuggingFaceTB/SmolLM2-360M-Instruct-GGUF', file: 'smollm2-360m-instruct-q8_0.gguf' },
    licence: 'Apache-2.0', sizeMB: 390, ramMB: 600, wps: [5, 14], blurb: 'The safest pick for phones: runs on the processor, so it never touches the game\'s graphics.' },
  { id: 'qwen-0.5b-cpu', engine: 'wllama', name: 'Qwen2.5 0.5B Instruct (CPU)', hf: { repo: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF', file: 'qwen2.5-0.5b-instruct-q4_k_m.gguf' },
    licence: 'Apache-2.0', sizeMB: 400, ramMB: 900, wps: [3, 10], blurb: 'Works without WebGPU, on the processor. Slower, but anywhere.' },
  { id: 'ollama', engine: 'ollama', name: 'Ollama on this computer', model: 'qwen2.5:1.5b', url: 'http://localhost:11434',
    licence: 'depends on the model', sizeMB: 0, wps: [15, 60], blurb: 'Uses an Ollama you already run. Nothing to download in the game.' },
];
/** Which devices a model suits, shown as a tag on its card. Phone-safe = runs on the processor, never on the graphics
 *  chip the game is drawing with, so it can't freeze a phone. */
export function deviceTag(m) {
  if (m.id === 'smol-360m-cpu') return { kind: 'phone', text: '📱 Best for phones · works on computers too' };
  if (m.engine === 'wllama') return { kind: 'phone', text: '📱 Phone-safe · works on computers too' };
  if (m.engine === 'ollama') return { kind: 'pc', text: '💻 Computers only · needs Ollama installed' };
  return { kind: 'pc', text: '💻 Computers only' };
}
export const modelById = (id) => MODELS.find((m) => m.id === id) || null;
export const DEFAULT_MODEL = 'qwen-1.5b';

/** How often the model is used instead of scripted lines. */
export const BLENDS = [
  { key: 'scripted', label: 'Scripted only' },
  { key: 'mostly', label: 'Mostly scripted' },
  { key: 'balanced', label: 'Balanced' },
  { key: 'mostlyai', label: 'Mostly AI' },
];

export const fmtSize = (mb) => (mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : mb + ' MB');
