// Smart Mode (phase 20): an optional small language model that runs on the player's own device.
// Provider chain for free-form chat: local model → Claude proxy (only if the server has a key and the player allows it)
// → the scripted engine. Every step falls back instantly on an error, a 6-second timeout, or a failed validation.
// Nothing here ever blocks the game: inference runs in a worker, and every await is raced against a timeout.
import { MODELS, modelById, DEFAULT_MODEL, fmtSize } from './models.js';
import { detectDevice, fitFor, recommend, speedText } from './device.js';
import { makeEngine } from './engines.js';
import { buildMessages, taskMessages } from './prompt.js';
import { parseReply, validateReply, playerTextUnsafe, partialBad, overlap } from './validate.js';

const TIMEOUT_MS = 6000;
// Set while a model is being woken up and cleared once it's ready or has failed. If it's still set on the next launch,
// the page froze or was killed mid-load (usually a phone running out of graphics memory), so we don't try again by ourselves.
const WAKE_KEY = 'ph-smart-waking';
const store = () => { try { return window.localStorage; } catch { return null; } };
const wakeFlag = { get: () => { try { return store()?.getItem(WAKE_KEY) || ''; } catch { return ''; } }, set: (v) => { try { store()?.setItem(WAKE_KEY, v); } catch { /* */ } }, clear: () => { try { store()?.removeItem(WAKE_KEY); } catch { /* */ } } };
const FIRST_TOKEN_FILLER_MS = 1400;
// intents the scripted library answers best (fast, reliable, often trigger actions)
const FAST = new Set(['greeting', 'goodbye', 'goodnight', 'goodmorning', 'thanks', 'joke', 'riddle', 'story', 'dance', 'sing', 'sleep', 'come', 'follow', 'command',
  'yes', 'no', 'maybe', 'oneword', 'insult', 'apology', 'tell_name', 'play', 'game', 'spawn', 'cast']);
// free-form moments the model is best at
const FREE = new Set(['catchall', 'unknown', 'question', 'philosophy', 'share_fact', 'feel_sad', 'feel_happy', 'feel_lonely', 'feel_anxious', 'feel_excited', 'feel_angry',
  'feel_tired', 'feel_bored', 'secret', 'whatdoing', 'opinion', 'dreams', 'memory', 'food', 'weather', 'tell_about', 'howareyou', 'compliment', 'love', 'item_praise',
  'my_day', 'about_self', 'favourites', 'music', 'friends', 'ask_happy', 'ask_sad', 'ask_tired', 'ask_hungry', 'item_complaint', 'share_fact']);
const BLEND_P = { scripted: [0, 0], mostly: [0.45, 0], balanced: [0.9, 0.2], mostlyai: [1, 0.75] };
const FILLERS = ['hmm, let me think…', 'ooh, um…', 'oh! one sec…', 'hmm hmm…', 'let me see…', 'ah, um…'];
const POSITIVE = new Set(['compliment', 'love', 'thanks', 'laugh', 'item_praise']);

export class SmartMode {
  constructor(game) {
    this.g = game;
    this.state = { status: 'off', progress: 0, text: '', error: '' };   // off · checking · unsupported · idle · downloading · paused · loading · ready · error
    this.dev = null; this.engine = null; this.ctrl = null; this.listeners = new Set();
    this.stats = { calls: 0, local: 0, claude: 0, scripted: 0, retries: 0, reasons: {}, ms: [], fpsDuring: [] };
    this.slow = 0; this.degraded = false; this.busy = false; this.lastAi = null; this.bgAt = 0; this.log = [];
    this.gen = 0; this.startP = null;   // one load at a time; a newer choice makes older loads throw their engine away
  }
  get s() { return this.g.settings; }
  get model() { return modelById(this.s.smartModel) || modelById(DEFAULT_MODEL); }
  get ready() { return this.state.status === 'ready' && !!this.engine; }
  get on() { return !!this.s.smart; }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  set(patch) { Object.assign(this.state, patch); for (const fn of this.listeners) { try { fn(this.state); } catch { /* ignore */ } } this.g.menu?.refreshSmartChip?.(); }

  /** Called once at startup: if Smart Mode was left on and the model is already cached, wake it quietly. */
  async init({ auto = false } = {}) {
    if (!this.on) return;
    if (auto && /[?&]nosmart\b/.test(location.search)) return;   // escape hatch: ?nosmart skips the automatic wake-up
    await this.detect();
    if (this.state.status === 'unsupported') return;
    if (auto && wakeFlag.get()) {
      // last time the model was waking up, the game froze or closed: don't try again unprompted
      const stuck = modelById(wakeFlag.get().split('@')[0]);
      wakeFlag.clear();
      if (stuck?.engine === 'webllm' && this.dev?.mobile) this.markNoGpu();
      this.set({ status: 'idle', error: 'The model didn’t finish waking up last time (the game may have frozen), so it’s resting. Tap Download to try again, or pick a lighter model.' });
      return;
    }
    try {
      const eng = (this.engineFactory || makeEngine)(this.model, this.dev, this.engineOpts());
      if (this.model.engine === 'ollama' || await withTimeout(eng.isCached(), 4000, false)) {
        if (auto && this.dev?.mobile) this.wakeLater(); else this.start({ quiet: true });
      } else this.set({ status: 'idle' });
    } catch { this.set({ status: 'idle' }); }
  }
  /** On a phone, waking a model shares the graphics chip with the game, so wait until the game has settled in. */
  wakeLater() {
    const g = this.g; let calm = 0;
    this.set({ status: 'idle', text: 'Waiting for the game to settle before waking the model…' });
    const tick = () => {
      if (!this.on || this.ready || this.startP) return;
      const settled = g.scene === 'game' && !g.hatch && !g.world?.egg && !g.ui?.modalOpen && !document.hidden && (g.lastFps || 0) >= 24;
      calm = settled ? calm + 2 : 0;
      if (calm >= 20) { this.start({ quiet: true }); return; }
      setTimeout(tick, 2000);
    };
    setTimeout(tick, 2000);
  }
  engineOpts() { return { url: this.s.ollamaUrl || undefined, name: this.s.ollamaModel || undefined }; }

  async detect() {
    if (this.dev) return this.dev;
    this.set({ status: this.state.status === 'off' ? 'checking' : this.state.status });
    this.dev = await detectDevice();
    this.dev.noGpu = !!this.s.smartNoGpu;
    if (!this.s.smartModel) this.g.setSetting('smartModel', recommend(this.dev));
    // a phone left on a computers-only model (an older choice) moves to the phone-safe one
    if (this.dev.mobile && this.model.engine !== 'wllama') this.g.setSetting('smartModel', recommend(this.dev));
    const fit = fitFor(this.model, this.dev);
    if (!fit.ok && this.model.engine !== 'ollama') this.set({ status: 'unsupported', error: fit.why });
    else if (this.state.status === 'checking') this.set({ status: 'idle' });
    return this.dev;
  }
  describe(m = this.model) {
    const fit = this.dev ? fitFor(m, this.dev) : { ok: true, why: '' };
    return { name: m.name, size: m.sizeMB ? fmtSize(m.sizeMB) : 'no download', speed: this.dev ? speedText(m, this.dev) : '', fit, licence: m.licence, blurb: m.blurb };
  }
  models() { return MODELS; }

  setEnabled(on) {
    this.g.setSetting('smart', !!on);
    this.g.menu?.refreshSmartChip?.();
    if (!on) { this.pause(true); this.unload(); this.set({ status: 'off', progress: 0, text: '' }); return; }
    this.detect().then(() => { if (this.state.status !== 'unsupported') this.init(); });
  }
  async chooseModel(id) {
    if (id === this.s.smartModel) return;
    this.pause(true); this.unload();
    this.g.setSetting('smartModel', id);
    this.set({ status: 'idle', progress: 0, text: '', error: '' });
    if (this.dev) { const fit = fitFor(this.model, this.dev); if (!fit.ok && this.model.engine !== 'ollama') this.set({ status: 'unsupported', error: fit.why }); }
    if (this.on && this.state.status !== 'unsupported') this.init();
  }

  /** Download (or resume) and load the chosen model. Pieces already downloaded are kept, so a paused download resumes. */
  start(opts = {}) {
    if (this.ready) return Promise.resolve();
    if (!this.startP) this.startP = this.load(opts).finally(() => { this.startP = null; });   // never two loads at once
    return this.startP;
  }
  async load({ quiet = false } = {}) {
    const my = ++this.gen;
    await this.detect();
    if (my !== this.gen) return;
    const m = this.model, fit = fitFor(m, this.dev);
    if (!fit.ok && m.engine !== 'ollama') { this.set({ status: 'unsupported', error: fit.why }); return; }
    const ctrl = this.ctrl = new AbortController();
    const eng = (this.engineFactory || makeEngine)(m, this.dev, this.engineOpts());
    this.set({ status: quiet ? 'loading' : 'downloading', progress: 0, text: '', error: '' });
    if (m.engine !== 'ollama') wakeFlag.set(m.id + '@' + Date.now());
    const hold = m.engine === 'webllm' && this.dev?.mobile;   // a phone's graphics chip can't comfortably do both at once
    const holdText = (p) => this.g.holdRender?.(true, `The hollow is holding still while ${m.name} wakes up… ${Math.round((p || 0) * 100)}%`, { cancel: () => this.pause() });
    if (hold) holdText(0);
    try {
      await eng.load((p, text) => { if (my !== this.gen) return; this.set({ progress: Math.max(this.state.progress, p || 0), text: cleanProgress(text) }); if (hold) holdText(this.state.progress); }, ctrl.signal);
      if (my !== this.gen || ctrl.signal.aborted) { try { eng.unload(); } catch { /* */ } return; }   // the player moved on meanwhile
      this.engine = eng;
      this.set({ status: 'ready', progress: 1, text: '' });
      if (!quiet) this.g.ui?.toast(`${m.name} is ready. Your friends feel extra chatty 🧠`, { icon: '✨', ms: 3800 });
    } catch (e) {
      try { eng.unload(); } catch { /* */ }
      if (my !== this.gen) return;
      if (e?.name === 'AbortError' || ctrl.signal.aborted) { this.set({ status: this.on ? 'paused' : 'off' }); return; }
      console.info('Smart Mode could not start; using the scripted library', e?.message || e);
      this.set({ status: 'error', error: friendlyError(e, m) });
    } finally { wakeFlag.clear(); if (hold) this.g.holdRender?.(false); if (this.ctrl === ctrl) this.ctrl = null; }
  }
  /** Remember that graphics-chip models aren't safe on this device, and move to the CPU version. */
  markNoGpu() {
    this.g.setSetting('smartNoGpu', true);
    if (this.dev) this.dev.noGpu = true;
    if (this.model.engine === 'webllm') this.g.setSetting('smartModel', 'smol-360m-cpu');
  }
  /** The browser reset the graphics (WebGL context lost). If a graphics-chip model is involved, it's the likely cause. */
  onGpuLost() {
    const gpuModel = this.model.engine === 'webllm' && (this.engine || this.startP);
    if (!gpuModel) return false;
    this.pause(true); this.unload(); wakeFlag.clear();
    this.markNoGpu();
    this.set({ status: 'idle', progress: 0, text: '', error: 'The graphics chip got overwhelmed, so Smart Mode switched to the CPU version of SmolLM2, which leaves the graphics alone. Tap Download to use it.' });
    return true;
  }
  pause(silent = false) { if (this.ctrl) { this.ctrl.abort(); if (!silent) this.set({ status: 'paused' }); } }
  unload() { this.gen++; this.startP = null; try { this.engine?.unload(); } catch { /* ignore */ } this.engine = null; if (this.state.status === 'ready') this.set({ status: 'idle' }); }
  async deleteModel() {
    this.pause(true); const m = this.model;
    try { await makeEngine(m, this.dev || {}, this.engineOpts()).remove(); } catch (e) { console.info('delete model:', e?.message || e); }
    this.unload(); this.set({ status: this.on ? 'idle' : 'off', progress: 0, text: '' });
  }
  /** Tests / demos: plug in any engine with the same shape (see engines.js FnEngine). */
  useEngine(engine) { this.unload(); this.engine = engine; this.dev ||= { webgpu: false, notes: ['test engine'] }; this.set({ status: 'ready', progress: 1, error: '' }); }

  // ------------------------------------------------------------ the decision
  /** Should the model answer this message? Honours the blend setting and the frame-rate guard. */
  wants(intent, playerText) {
    if (!this.ready || this.busy || playerTextUnsafe(playerText || '')) return false;
    let blend = this.s.smartBlend || 'balanced';
    if (this.degraded) blend = { mostlyai: 'balanced', balanced: 'mostly', mostly: 'mostly', scripted: 'scripted' }[blend];
    const [pFree, pOther] = BLEND_P[blend] || BLEND_P.balanced;
    if (FAST.has(intent) && blend !== 'mostlyai') return false;
    const p = FREE.has(intent) || !intent ? pFree : pOther;
    return Math.random() < p;
  }

  /**
   * One reply from the local model, validated. Returns null on any failure (the caller falls back).
   * opts: { c, playerText, env, intent, log, memories, recent, onFirst(text), onText(text) }
   */
  async localReply(opts) {
    if (!this.ready) return null;
    const t0 = performance.now(); this.busy = true; this.stats.calls++;
    const fps0 = this.g.lastFps || 60;
    const maxTokens = this.slow >= 2 ? 36 : 60;
    const messages = buildMessages({ c: opts.c, playerText: opts.playerText, env: opts.env, intent: opts.intent, log: opts.log || [], memories: opts.memories || [] });
    const vctx = { recent: opts.recent || [], memories: opts.memoryClauses || opts.memories || [], playerName: opts.env?.playerName, names: opts.names || [] };
    let result = null, attempt = 0, reason = '';
    try {
      for (attempt = 0; attempt < 2 && !result; attempt++) {
        const ctrl = new AbortController();
        let first = true, bad = '';
        const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS - (attempt ? 1500 : 0));
        try {
          const raw = await withTimeout(this.engine.generate(messages, {
            maxTokens, temperature: attempt ? 0.45 : 0.85, signal: ctrl.signal,
            onText: (txt) => {
              if (bad) return;
              const why = partialBad(txt);
              if (why) { bad = why; ctrl.abort(); return; }
              const shown = parseReply(txt).text;
              if (!shown || attempt) return;            // the retry isn't streamed (the first try may already be on screen)
              if (first) { first = false; opts.onFirst?.(shown); } else opts.onText?.(shown);
            },
          }), TIMEOUT_MS + 400, null);
          if (bad) reason = bad;
          else if (raw == null || ctrl.signal.aborted) reason = 'no answer';
          else {
            const v = validateReply(raw, vctx);
            if (v.ok) result = { text: v.text, emotion: v.emotion, action: v.action, repaired: v.repaired, attempt };
            else reason = v.reason;
          }
        } catch (e) { reason = 'error'; this.lastError = e?.message || String(e); }
        finally { clearTimeout(timer); }
        if (!result) { this.stats.reasons[reason] = (this.stats.reasons[reason] || 0) + 1; if (attempt === 0) this.stats.retries++; }
        // a stall or a crash won't get better with a second try: fall back straight away
        if (!result && (reason === 'no answer' || reason === 'error')) break;
      }
    } finally {
      this.busy = false;
      const ms = performance.now() - t0; this.stats.ms.push(ms); if (this.stats.ms.length > 50) this.stats.ms.shift();
      const fps1 = this.g.lastFps || 60; this.stats.fpsDuring.push(Math.round(Math.min(fps0, fps1)));
      if (this.stats.fpsDuring.length > 50) this.stats.fpsDuring.shift();
      this.frameGuard(fps0, fps1);
    }
    this.lastReason = result ? null : reason;
    return result ? { ...result, ms: Math.round(performance.now() - t0) } : null;
  }
  /** If inference makes the game stutter, shorten replies, then lean on scripted lines more. */
  frameGuard(before, during) {
    // only count it when inference itself made things noticeably choppier (a slow device that's always slow isn't the model's fault)
    if (during < 30 && during < before * 0.75) { this.slow++; if (this.slow >= 3 && !this.degraded) { this.degraded = true; this.g.ui?.toast('Smart Mode is resting a little so the garden stays smooth', { icon: '🍃', ms: 3500 }); } }
    else this.slow = Math.max(0, this.slow - 1);
  }

  /** The full chat path used by chat.js. Always resolves to a reply. */
  async reply({ c, playerText, env, det, offline, claude, log, memories, memoryClauses, onStream }) {
    const intent = det?.primary || 'catchall';
    let bubble = null, filler = null, fillerTimer = null;
    if (this.wants(intent, playerText)) {
      const g = this.g;
      fillerTimer = setTimeout(() => { if (!bubble && this.s.smartFiller !== false) filler = g.speech.say(c, FILLERS[Math.floor(Math.random() * FILLERS.length)], 'thinking', { thought: true, hold: 8, speed: 30 }); }, FIRST_TOKEN_FILLER_MS);
      const recent = (c.data.speech?.recentTexts || []).slice(-24).map((x) => (typeof x === 'string' ? x : x.text || ''));
      const names = g.world.characters.map((o) => o.name);
      const r = await this.localReply({ c, playerText, env, intent, log, memories, memoryClauses, recent, names,
        onFirst: (t) => { clearTimeout(fillerTimer); if (filler) filler.closing = true; bubble = onStream?.(t, null); },
        onText: (t) => { if (bubble) onStream?.(t, bubble); } });
      clearTimeout(fillerTimer); if (filler) filler.closing = true;
      if (r) {
        const off = offline();     // keeps emotion/action/anti-repetition state coherent, and gives a fallback emotion
        this.stats.local++;
        this.lastAi = { c, text: r.text, intent, at: Date.now() };
        this.note({ c: c.name, playerText, text: r.text, source: 'local', ms: r.ms, attempt: r.attempt, repaired: r.repaired });
        return { text: r.text, emotion: r.emotion || off.emotion, action: r.action ?? off.action, intent, source: 'local', bubble,
          debug: { ...off.debug, ai: 'local', chosen: { id: 'smart:' + this.model.id, pack: 'smart' }, smart: { ms: r.ms, attempt: r.attempt, repaired: r.repaired } } };
      }
      if (bubble) bubble.closing = true;
      this.note({ c: c.name, playerText, text: null, source: 'fallback', reason: this.lastReason });
    }
    if (claude) { const r = await claude(); if (r) { this.stats.claude++; return { ...r, source: 'claude' }; } }
    this.stats.scripted++;
    const r = this.personalLine(c, intent) || offline();
    return { ...r, source: r.source || 'scripted' };
  }
  note(row) { this.log.push({ at: Date.now(), ...row }); if (this.log.length > 40) this.log.shift(); }

  // ------------------------------------------------------------ personality development
  /** The player reacted warmly right after a model line: keep it in this friend's personal collection. */
  feedback(c, kind) {
    const L = this.lastAi;
    if (!L || L.c !== c || Date.now() - L.at > 45000) return;
    if (kind !== 'pet' && !POSITIVE.has(kind)) return;
    const list = (c.data.aiLines ||= []);
    if (list.some((x) => overlap(x.text, L.text) > 0.8)) return;
    list.push({ text: L.text, intent: L.intent, at: Date.now(), likes: 1 });
    // curate: keep the 40 most-liked/newest so the collection can't drift far from the scripted voice
    if (list.length > 40) { list.sort((a, b) => b.likes - a.likes || b.at - a.at); list.length = 40; }
    this.lastAi = null; this.g.save.dirty = true;
  }
  /** Now and then, offline, reuse a line the player loved. */
  personalLine(c, intent) {
    const list = c.data.aiLines || [];
    if (!list.length || Math.random() > 0.12) return null;
    const recent = new Set((c.data.speech?.recentTexts || []).slice(-40).map((x) => (typeof x === 'string' ? x : x.text)));
    const cands = list.filter((x) => (x.intent === intent || (intent === 'catchall' && FREE.has(x.intent))) && !recent.has(x.text));
    if (!cands.length) return null;
    const x = cands[Math.floor(Math.random() * cands.length)];
    (c.data.speech.recentTexts ||= []).push(x.text);
    return { text: x.text, emotion: 'happy', action: null, intent, source: 'personal', debug: { chosen: { id: 'personal', pack: 'personal' }, pool: 'personal' } };
  }

  // ------------------------------------------------------------ cheap background jobs (never block gameplay)
  /** Called every few seconds from the game loop. Runs at most one small job when the model is idle. */
  tick() {
    const g = this.g;
    if (!this.ready || this.busy || this.degraded || g.scene !== 'game' || document.hidden) return;
    const now = Date.now();
    if (now - this.bgAt < 45000 || now - (g.chat?.lastMsgAt || 0) < 15000 || (g.lastFps || 60) < 45) return;
    const day = new Date().toDateString();
    for (const c of g.world.characters) {
      const d = c.data;
      if ((d.aiDiary || []).at?.(-1)?.day !== day && (d.memory?.events || []).length) { this.bgAt = now; this.bg('diary', c, { day }); return; }
      if ((d.speech?.aiCatchDay || '') !== day && Math.random() < 0.3) { this.bgAt = now; this.bg('catchphrase', c, { day }); return; }
      if (!d.aiNick && g.save.data.player?.name && (c.brain?.bond?.key === 'close' || c.brain?.bond?.key === 'best')) { this.bgAt = now; this.bg('nickname', c, { name: g.save.data.player.name }); return; }
      const sm = (d.memory?.summaries || []).find((s) => !s.vivid && s.sample && !s.aiClause && !s.aiTried);
      if (sm) { sm.aiTried = true; this.bgAt = now; this.bg('summary', c, { summary: sm }); return; }
    }
    this.bgAt = now;
  }
  async bg(kind, c, extra) {
    const d = c.data;
    const events = (d.memory?.events || []).slice(-6).map((e) => e.clause).filter(Boolean);
    const msgs = taskMessages(kind, c, { ...extra, events: kind === 'summary' ? [extra.summary.sample] : events });
    if (!msgs) return;
    this.busy = true;
    let out = null;
    try {
      const ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 8000);
      const raw = await withTimeout(this.engine.generate(msgs, { maxTokens: 40, temperature: 0.8, signal: ctrl.signal }), 8500, null);
      const v = raw && validateReply(parseReply(raw), { maxChars: kind === 'catchphrase' || kind === 'nickname' ? 40 : 150 });
      if (v?.ok) out = v.text;
    } catch { /* ignore: background only */ } finally { this.busy = false; }
    if (!out) return;
    if (kind === 'diary') { (d.aiDiary ||= []).push({ day: extra.day, text: out }); if (d.aiDiary.length > 14) d.aiDiary.shift(); }
    if (kind === 'catchphrase') { const s = (d.speech ||= {}); s.aiCatchDay = extra.day; const t = out.replace(/[.]$/, ''); if (t.split(' ').length <= 7) { (s.aiCatch ||= []).push(t); if (s.aiCatch.length > 6) s.aiCatch.shift(); } }
    if (kind === 'nickname') { const t = out.replace(/[.!]$/, '').toLowerCase(); if (t.split(' ').length <= 3) d.aiNick = t; }
    if (kind === 'summary') { if (/^we\b/i.test(out)) extra.summary.aiClause = out.replace(/[.]$/, ''); }
    this.g.save.dirty = true;
  }

  debugRow() {
    const st = this.stats, ms = st.ms.length ? Math.round(st.ms.reduce((a, b) => a + b, 0) / st.ms.length) : 0;
    const fps = st.fpsDuring.length ? Math.min(...st.fpsDuring) : '–';
    return `${this.state.status}${this.ready ? ' · ' + this.model.id : ''} · local ${st.local} / claude ${st.claude} / scripted ${st.scripted} · retries ${st.retries} · avg ${ms}ms · min fps ${fps}${this.degraded ? ' · resting' : ''}` +
      (Object.keys(st.reasons).length ? ' · rejects ' + Object.entries(st.reasons).map(([k, v]) => `${k}×${v}`).join(', ') : '');
  }
}

function withTimeout(p, ms, fallback) { return Promise.race([Promise.resolve(p).catch(() => fallback), new Promise((r) => setTimeout(() => r(fallback), ms))]); }
function cleanProgress(t) { return String(t || '').replace(/\[[^\]]*\]\s*/g, '').replace(/https?:\/\/\S+/g, '').slice(0, 90); }
function friendlyError(e, m) {
  const msg = String(e?.message || e || '');
  if (m.engine === 'ollama') return 'Couldn’t reach Ollama on this computer. Is it running? (' + msg.slice(0, 80) + ')';
  if (/quota|storage|space/i.test(msg)) return 'There isn’t enough storage space for this model. A lighter one might fit.';
  if (/memory|OOM|allocation/i.test(msg)) return 'This device ran out of memory loading the model. A lighter one might fit.';
  if (/fetch|network|load|import/i.test(msg)) return 'Couldn’t download the model right now (are you online?).';
  return 'Smart Mode couldn’t start (' + msg.slice(0, 80) + ').';
}
