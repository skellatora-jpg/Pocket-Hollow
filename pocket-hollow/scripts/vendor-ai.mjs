// npm run vendor-ai — optional: copy the Smart Mode libraries into public/vendor/ai/ so the game serves them itself
// (fully offline after the first model download, and no CDN). Without this, they come from jsDelivr at pinned versions.
// Uses `npm pack`, so nothing is added to package.json. The files are git-ignored (they're ~18 MB).
import { execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIBS } from '../public/js/ai/models.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'vendor', 'ai');
const tmp = mkdtempSync(join(tmpdir(), 'ph-vendor-'));
const pack = (spec) => { const f = execSync(`npm pack ${spec} --silent`, { cwd: tmp }).toString().trim().split('\n').pop(); execSync(`tar xzf ${f} && mv package ${f.replace(/\.tgz$/, '')}`, { cwd: tmp }); return join(tmp, f.replace(/\.tgz$/, '')); };
try {
  const web = pack(`@mlc-ai/web-llm@${LIBS.webllm.version}`);
  mkdirSync(join(out, 'web-llm'), { recursive: true });
  copyFileSync(join(web, 'lib', 'index.js'), join(out, 'web-llm', 'index.js'));
  const wl = pack(`@wllama/wllama@${LIBS.wllama.version}`);
  mkdirSync(join(out, 'wllama', 'wasm'), { recursive: true });
  copyFileSync(join(wl, 'esm', 'index.js'), join(out, 'wllama', 'index.js'));
  copyFileSync(join(wl, 'esm', 'wasm', 'wllama.wasm'), join(out, 'wllama', 'wasm', 'wllama.wasm'));
  console.log(`✓ vendored WebLLM ${LIBS.webllm.version} and wllama ${LIBS.wllama.version} into public/vendor/ai/`);
  console.log('  (model weights still download from Hugging Face the first time, then live in the browser cache)');
} finally { rmSync(tmp, { recursive: true, force: true }); }
void existsSync;
