// Smart Mode settings panel (used in Settings and from the main menu's Smart Mode button).
import { el } from '../ui.js';
import { BLENDS, fmtSize } from './models.js';

const STATUS_TEXT = {
  off: 'Off. Your friends use the big scripted library (it’s lovely too).',
  checking: 'Checking what this device can do…',
  unsupported: '',
  idle: 'Ready to download when you are.',
  downloading: 'Downloading…', loading: 'Waking the model up…', paused: 'Paused. Pick up where you left off any time.',
  ready: 'Smart Mode is on. Your friends think with a little brain on this device.',
  error: '',
};

export function smartPanel(g) {
  const sm = g.smart, s = g.settings;
  const root = el('div', { class: 'smart-panel' });
  const sw = el('button', { class: 'toggle' + (s.smart ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.smart), 'aria-label': 'Smart Mode',
    onclick: () => { sm.setEnabled(!g.settings.smart); g.audio?.sfx('tap'); render(); } }, el('span', { class: 'knob' }));
  const head = el('div', { class: 'row' }, el('span', {}, '🧠 Smart Mode', el('small', {}, 'A small AI that runs right here on your device. Off by default, and optional.')), sw);
  const devLine = el('p', { class: 'smart-dev muted' });
  const models = el('div', { class: 'smart-models', role: 'radiogroup', 'aria-label': 'Model' });
  const bar = el('div', { class: 'smart-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, el('div', { class: 'smart-fill' }, el('span', { class: 'smart-head', 'aria-hidden': 'true' }, '🌱')));
  const status = el('p', { class: 'smart-status', 'aria-live': 'polite' });
  const btns = el('div', { class: 'btn-row' });
  const blend = el('div', { class: 'row' }, el('span', {}, 'How often it’s used', el('small', {}, 'Quick moments (greetings, jokes, games) stay scripted, so they’re instant.')),
    el('div', { class: 'seg smart-blend', role: 'radiogroup', 'aria-label': 'How often Smart Mode is used' }, ...BLENDS.map((b) => el('button', { class: 'seg-btn', 'data-k': b.key, role: 'radio',
      onclick: () => { g.setSetting('smartBlend', b.key); render(); } }, b.label))));
  const filler = el('div', { class: 'row' }, el('span', {}, 'Thinking out loud', el('small', {}, 'Say a little "hmm…" while a reply is on its way')),
    el('button', { class: 'toggle' + (s.smartFiller !== false ? ' on' : ''), role: 'switch', 'aria-checked': String(s.smartFiller !== false), 'aria-label': 'Thinking out loud',
      onclick: (e) => { g.setSetting('smartFiller', g.settings.smartFiller === false); e.currentTarget.classList.toggle('on', g.settings.smartFiller !== false); e.currentTarget.setAttribute('aria-checked', String(g.settings.smartFiller !== false)); } }, el('span', { class: 'knob' })));
  const ollama = el('div', { class: 'smart-ollama' },
    el('label', { class: 'row' }, el('span', {}, 'Ollama address'), el('input', { class: 'smart-input', type: 'text', value: s.ollamaUrl || 'http://localhost:11434', 'aria-label': 'Ollama address', onchange: (e) => g.setSetting('ollamaUrl', e.target.value.trim()) })),
    el('label', { class: 'row' }, el('span', {}, 'Ollama model'), el('input', { class: 'smart-input', type: 'text', value: s.ollamaModel || 'qwen2.5:1.5b', 'aria-label': 'Ollama model', onchange: (e) => g.setSetting('ollamaModel', e.target.value.trim()) })),
    el('p', { class: 'muted small' }, 'Run ', el('code', {}, 'ollama pull qwen2.5:1.5b'), ' once, then ', el('code', {}, 'ollama serve'), '.'));
  const privacy = el('p', { class: 'smart-privacy' }, '🔒 Smart Mode runs on this device. What you type is not sent anywhere. (Only the optional Claude server key, if you set one up, talks to the internet.)');
  const details = el('div', { class: 'smart-details' }, devLine, models, bar, status, btns, blend, filler, ollama);
  root.append(head, details, privacy);

  const button = (label, cls, fn) => el('button', { class: 'pill small ' + cls, onclick: async (e) => { e.currentTarget.disabled = true; try { await fn(); } finally { render(); } } }, label);
  function render() {
    if (!root.isConnected && rendered) { off(); return; }
    rendered = true;
    const st = sm.state, on = !!g.settings.smart;
    sw.classList.toggle('on', on); sw.setAttribute('aria-checked', String(on));
    details.classList.toggle('hidden', !on);
    const d = sm.dev;
    devLine.textContent = !d ? 'Checking your device…' : [d.webgpu ? `WebGPU: yes${d.adapter ? ' (' + d.adapter + ')' : ''}${d.f16 ? '' : ', 32-bit'}` : 'WebGPU: not available', d.memoryGB ? `memory: about ${d.memoryGB} GB` : null, `${d.cores} cores`].filter(Boolean).join(' · ');
    // model cards
    models.replaceChildren(...sm.models().map((m) => {
      const info = sm.describe(m), sel = m.id === sm.model.id;
      return el('button', { class: 'smart-model' + (sel ? ' on' : '') + (info.fit.ok ? '' : ' nope'), role: 'radio', 'aria-checked': String(sel), disabled: !info.fit.ok && !sel ? '' : null,
        onclick: () => { sm.chooseModel(m.id); render(); } },
        el('b', {}, m.name), el('span', { class: 'smart-meta' }, `${info.size} · ${info.speed || ''} · ${m.licence}`), el('small', {}, info.fit.ok ? `${m.blurb} ${info.fit.why}` : info.fit.why));
    }));
    // progress + status
    const pct = Math.round((st.progress || 0) * 100);
    bar.classList.toggle('hidden', !['downloading', 'loading', 'paused'].includes(st.status));
    bar.querySelector('.smart-fill').style.width = Math.max(4, pct) + '%'; bar.setAttribute('aria-valuenow', String(pct));
    bar.querySelector('.smart-head').textContent = pct < 35 ? '🌱' : pct < 75 ? '🌿' : '🌸';
    const m = sm.model;
    let txt = STATUS_TEXT[st.status] ?? '';
    if (st.status === 'unsupported' || st.status === 'error') txt = st.error + ' Your friends will keep using the scripted library.';
    if (st.status === 'idle' && st.error) txt = st.error;
    if (st.status === 'downloading' || st.status === 'loading') txt = `${st.status === 'loading' ? 'Waking up' : 'Downloading'} ${m.name}… ${pct}%${m.sizeMB ? ` of ${fmtSize(m.sizeMB)}` : ''}${st.text ? ' · ' + st.text : ''}`;
    status.textContent = txt;
    status.classList.toggle('warn', st.status === 'unsupported' || st.status === 'error');
    // buttons
    const b = [];
    if (['idle', 'error', 'checking'].includes(st.status)) b.push(button(m.engine === 'ollama' ? (st.status === 'error' ? '🔌 Try again' : '🔌 Connect') : st.status === 'error' ? '🔁 Try again' : `⬇️ Download (${fmtSize(m.sizeMB)})`, 'pill-mint', () => sm.start()));
    if (st.status === 'paused') b.push(button('▶️ Resume', 'pill-mint', () => sm.start()));
    if (st.status === 'downloading' || st.status === 'loading') b.push(button('⏸️ Pause', 'pill-butter', () => sm.pause()));
    if (m.engine !== 'ollama' && ['idle', 'paused', 'ready', 'error'].includes(st.status)) b.push(button('🗑️ Delete model', 'pill-rose', async () => {
      const ok = await g.ui.confirm('Delete the model?', `This frees about ${fmtSize(m.sizeMB)} on this device. You can download it again any time.`, [{ label: 'Delete', value: 'yes', cls: 'pill-rose' }, { label: 'Keep it', value: null, cls: 'pill-cream' }]);
      if (ok === 'yes') { await sm.deleteModel(); g.ui.toast('Model deleted. Scripted friends are still here 💛', { icon: '🧠' }); }
    }));
    btns.replaceChildren(...b);
    blend.querySelectorAll('.seg-btn').forEach((x) => { const on2 = x.dataset.k === (g.settings.smartBlend || 'balanced'); x.classList.toggle('on', on2); x.setAttribute('aria-checked', String(on2)); });
    ollama.classList.toggle('hidden', m.engine !== 'ollama');
  }
  let rendered = false;
  const off = sm.onChange(() => render());
  render();
  if (g.settings.smart) sm.detect().then(render);
  return root;
}

export function openSmartModal(g) {
  g.ui.modal('Smart Mode', el('div', { class: 'settings' }, smartPanel(g)), { icon: '🧠', wide: true });
}
