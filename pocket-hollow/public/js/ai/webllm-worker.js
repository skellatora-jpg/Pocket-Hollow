// Web Worker that owns WebLLM completely: the 6.8 MB library is only ever parsed here, never on the game's main thread
// (on a phone that parse alone used to stall the page for seconds). The page talks to it with a tiny message protocol:
//   → { op: 'load', id }                       ← { op: 'progress', p, text } … { op: 'loaded' } | { op: 'error', msg }
//   → { op: 'gen', rid, messages, opts }        ← { op: 'chunk', rid, text } … { op: 'done', rid, text } | { op: 'error', rid, msg }
//   → { op: 'stop' }                            (interrupts the running generation)
//   → { op: 'cached', rid, id }                 ← { op: 'result', rid, value }
//   → { op: 'remove', rid, ids }                ← { op: 'result', rid, value }
//   → { op: 'unload' }
// The library URL list comes in the query string (?libs=[...]); the first one that loads wins (vendored copy, then CDN).
let lib = null, engine = null;
const libP = (async () => {
  let urls = [];
  try { urls = JSON.parse(new URL(self.location.href).searchParams.get('libs') || '[]'); } catch { /* ignore */ }
  for (const u of urls) { try { lib = await import(u); return lib; } catch { /* try the next one */ } }
  throw new Error('the model library could not load');
})();
const post = (m) => { try { self.postMessage(m); } catch { /* page gone */ } };
const errMsg = (e) => String(e?.message || e || 'error').slice(0, 300);

self.onmessage = async ({ data: m }) => {
  try {
    if (m.op === 'load') {
      const L = await libP;
      let last = 0;
      engine = await L.CreateMLCEngine(m.id, { initProgressCallback: (r) => {
        const now = Date.now(); if (now - last < 200 && (r.progress ?? 0) < 1) return; last = now;   // a few updates a second is plenty
        post({ op: 'progress', p: r.progress ?? 0, text: r.text || '' });
      } });
      post({ op: 'loaded' });
    } else if (m.op === 'gen') {
      if (!engine) throw new Error('no model loaded');
      const o = m.opts || {};
      const stream = await engine.chat.completions.create({ messages: m.messages, max_tokens: o.maxTokens ?? 60, temperature: o.temperature ?? 0.8, top_p: 0.9, frequency_penalty: 0.4, presence_penalty: 0.2, stream: true });
      let out = '';
      for await (const ch of stream) { out += ch.choices?.[0]?.delta?.content || ''; post({ op: 'chunk', rid: m.rid, text: out }); }
      post({ op: 'done', rid: m.rid, text: out });
    } else if (m.op === 'stop') {
      try { await engine?.interruptGenerate(); } catch { /* ignore */ }
    } else if (m.op === 'cached') {
      const L = await libP; post({ op: 'result', rid: m.rid, value: !!(await L.hasModelInCache(m.id)) });
    } else if (m.op === 'remove') {
      const L = await libP; for (const id of m.ids || []) { try { await L.deleteModelAllInfoInCache(id); } catch { /* not there */ } }
      post({ op: 'result', rid: m.rid, value: true });
    } else if (m.op === 'unload') {
      try { await engine?.unload(); } catch { /* ignore */ } engine = null;
    }
  } catch (e) { post({ op: 'error', rid: m.rid, msg: errMsg(e) }); }
};
