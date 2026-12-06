// Versioned save format with migrations, autosave, export/import/delete.
// Everything is wrapped so a corrupt save never breaks the game.

export const SAVE_KEY = 'pockethollow.save';
export const SAVE_VERSION = 4;

function store() {
  try { const k = '__ph_test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; }
}
const LS = store();
const memoryFallback = {};
export const kv = {
  get(k) { try { return LS ? LS.getItem(k) : memoryFallback[k] ?? null; } catch { return memoryFallback[k] ?? null; } },
  set(k, v) { try { if (LS) LS.setItem(k, v); else memoryFallback[k] = v; return true; } catch (e) { console.warn('storage full?', e); memoryFallback[k] = v; return false; } },
  del(k) { try { if (LS) LS.removeItem(k); delete memoryFallback[k]; } catch { /* */ } },
  getJSON(k, d) { try { const s = this.get(k); return s ? JSON.parse(s) : d; } catch { return d; } },
  setJSON(k, v) { return this.set(k, JSON.stringify(v)); },
};

export function freshSave() {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    created: now, lastSeen: now, lastSessionStart: now,
    introSeen: false,
    player: { name: null, facts: [], nameAskedAt: 0 },
    characters: [],
    stats: { itemsSpawned: 0, messages: 0, pets: 0, sessions: 0, daysPlayed: [], adopted: 0 },
    discovered: {},        // collection book: itemKey -> {name, emoji, first, count, reactions: []}
    flags: {},
  };
}

// Each migration upgrades from version N to N+1. Never delete old ones.
const MIGRATIONS = {
  1: (s) => { s.stats = s.stats || { itemsSpawned: 0, messages: 0, pets: 0, sessions: 0 }; s.stats.daysPlayed = s.stats.daysPlayed || []; return s; },
  3: (s) => { for (const c of s.characters || []) { c.memory = c.memory || {}; c.memory.events ||= []; c.memory.summaries ||= []; c.memory.facts ||= []; c.memory.usedCallbacks ||= []; c.itemOpinions ||= {}; c.traitLog ||= []; if (c.look && !c.look.species) c.look.species = c.species || 'witch'; } s.player = s.player || {}; s.player.facts ||= []; return s; },
  2: (s) => { s.discovered = s.discovered || {}; s.flags = s.flags || {}; for (const c of s.characters || []) { c.memory = c.memory || { events: [], summaries: [], facts: [] }; c.recent = c.recent || {}; } return s; },
};

export function migrate(s) {
  if (!s || typeof s !== 'object') return freshSave();
  let v = Number(s.version) || 1;
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    try { if (m) s = m(s) || s; } catch (e) { console.warn('migration failed', v, e); }
    v++; s.version = v;
  }
  const base = freshSave();
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  s.stats = { ...base.stats, ...s.stats };
  s.player = { ...base.player, ...s.player };
  return s;
}

export class SaveManager {
  constructor() {
    this.data = null;
    this.getLiveState = null; // set by the game: () => partial save to merge
    this.dirty = false;
    this.lastWrite = 0;
  }
  hasSave() { const s = kv.getJSON(SAVE_KEY, null); return !!(s && s.characters && s.characters.length); }
  load() {
    const raw = kv.getJSON(SAVE_KEY, null);
    this.data = raw ? migrate(raw) : freshSave();
    return this.data;
  }
  // after reset / delete / import the page reloads; until then the running world must not write itself back in
  reset() { this.noLive = true; this.data = freshSave(); this.data.introSeen = true; this.write(true); return this.data; }
  markDirty() { this.dirty = true; }
  write(force = false) {
    try {
      if (!this.data) return;
      if (this.getLiveState && !this.noLive) Object.assign(this.data, this.getLiveState());
      this.data.lastSeen = Date.now();
      kv.setJSON(SAVE_KEY, this.data);
      this.dirty = false; this.lastWrite = Date.now();
    } catch (e) { console.warn('save failed', e); }
  }
  /** Called every frame; writes at most every 10s, or immediately when forced. */
  tick() { if (Date.now() - this.lastWrite > 10000) this.write(); }

  exportFile() {
    this.write(true);
    const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const d = new Date();
    a.download = `pocket-hollow-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async importFile(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.characters)) throw new Error('That file does not look like a Pocket Hollow save.');
    this.data = migrate(parsed); this.noLive = true;
    kv.setJSON(SAVE_KEY, this.data);
    return this.data;
  }
  deleteAll() { this.noLive = true; kv.del(SAVE_KEY); this.data = freshSave(); this.data.introSeen = true; }
}

// ---------- settings ----------
export const SETTINGS_KEY = 'pockethollow.settings';
export const DEFAULT_SETTINGS = { music: 0.6, sfx: 0.8, muted: false, textSize: 1, reducedMotion: false, cbPalette: false, calm: false, lowFx: false, ai: true, debug: false, hints: true, tutorial: true,
  smart: false, smartModel: '', smartBlend: 'balanced', smartFiller: true, ollamaUrl: '', ollamaModel: '', surprisePortals: true, fourthWall: true, smartNoGpu: false };
export function loadSettings() {
  const s = { ...DEFAULT_SETTINGS, ...kv.getJSON(SETTINGS_KEY, {}) };
  if (!kv.get(SETTINGS_KEY) && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) s.reducedMotion = true;
  return s;
}
export function saveSettings(s) { kv.setJSON(SETTINGS_KEY, s); }
