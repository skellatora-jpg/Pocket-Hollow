import { ROSTER, HOLLOW_MAX } from './friends.js';
// In-game menu: a row of buttons above the chat that opens bottom sheets, so nothing needs typing.
// Every action goes through the same slash commands the chat uses (g.chat.command), so behaviour stays in one place.
import { el } from './ui.js';
import { CATALOGUE } from './catalogue.js';
import { TRICKS, RECIPES } from './interact.js';
import { WEATHERS } from './living.js';
import { ACHIEVEMENTS, COSMETICS } from './goals.js';
import { shuffle } from './util.js';

const CAT_ICON = { food: '🍎', toy: '🧸', animal: '🐰', nature: '🍃', plant: '🌷', magic: '✨', decoration: '🎀', furniture: '🛋️', instrument: '🥁', tool: '🔧', clothing: '👒', mine: '💫' };
const COLOURS = ['', 'red', 'pink', 'orange', 'yellow', 'green', 'mint', 'blue', 'purple', 'lilac', 'white', 'black', 'gold', 'rainbow'];
const WX_ICON = { clear: '☀️', rain: '🌧️', snow: '❄️', petals: '🌸', leaves: '🍂', mist: '🌫️', auto: '🔄' };
const TABS = [
  { id: 'spawn', icon: '🎁', label: 'Spawn' },
  { id: 'do', icon: '✨', label: 'Do' },
  { id: 'friends', icon: '👭', label: 'Friends' },
  { id: 'mix', icon: '🧪', label: 'Mix' },
  { id: 'book', icon: '📖', label: 'Book' },
  { id: 'games', icon: '🎮', label: 'Games', soon: 'The Games Shelf is on its way' },
  { id: 'magic', icon: '🪄', label: 'Magic', soon: 'Magic is stirring' },
  { id: 'portal', icon: '🌀', label: 'Portal', soon: 'There\'s no portal in the sky… yet' },
  { id: 'style', icon: '🎨', label: 'Style', soon: 'Dress-up is waking up' },
  { id: 'shop', icon: '🛍️', label: 'Shop', soon: 'The star-shard market is opening' },
];

export class PocketMenu {
  constructor(game) {
    this.g = game; game.pocketMenu = this;
    this.open = null; this.spawnCat = 'all'; this.spawnQ = ''; this.bookTab = 'quest';
    this.bar = el('div', { class: 'pm-bar', role: 'toolbar', 'aria-label': 'Things to do' },
      ...TABS.map((t) => el('button', { class: 'pm-btn' + (t.soon ? ' soon' : ''), 'data-tab': t.id, 'aria-label': t.label + (t.soon ? ' (coming soon)' : ''), onclick: () => this.toggle(t.id) },
        el('span', { class: 'pm-ico', 'aria-hidden': 'true' }, t.icon), el('span', { class: 'pm-lbl' }, t.label), t.soon ? el('span', { class: 'pm-lock', 'aria-hidden': 'true' }, '🔒') : null)));
    this.sheet = el('div', { class: 'pm-sheet hidden', role: 'dialog', 'aria-label': 'Menu' });
    // keys typed into the sheet must not trigger the chat shortcuts or camera keys
    this.sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.close(); e.preventDefault(); } e.stopPropagation(); });
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) this.sheet.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    const wrap = game.chat.wrap;
    wrap.insertBefore(this.bar, game.chat.form);
    game.ui.root.append(this.sheet);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open && !game.ui.modalOpen) this.close(); });
    this.badgeT = 0;
  }

  // ---------- open / close ----------
  toggle(id) {
    const t = TABS.find((x) => x.id === id);
    if (t?.soon && !this.unlocked(id)) { this.g.ui.toast(`${t.soon} ✨`, { icon: t.icon }); this.g.audio.sfx('tap'); return; }
    if (this.open === id) { this.close(); return; }
    this.show(id);
  }
  unlocked(id) { return !!this.g.panels?.[id]; }   // later phases register live panels here
  show(id, opts = {}) {
    this.open = id; Object.assign(this, opts);
    try { this.g.journey?.opened(id); } catch { /* */ }
    for (const b of this.bar.children) b.classList.toggle('on', b.dataset.tab === id);
    this.sheet.classList.remove('hidden'); this.g.chat.wrap.classList.add('pm-open');
    this.render();
    this.g.audio.sfx('open');
    setTimeout(() => this.sheet.querySelector('input, button.pm-first, select, button')?.focus({ preventScroll: true }), 40);
  }
  close() {
    if (!this.open) return;
    this.open = null;
    for (const b of this.bar.children) b.classList.remove('on');
    this.sheet.classList.add('hidden'); this.g.chat.wrap.classList.remove('pm-open');
    this.g.audio.sfx('close');
  }
  render() {
    const id = this.open; if (!id) return;
    const body = { spawn: () => this.spawnPanel(), do: () => this.doPanel(), friends: () => this.friendsPanel(), mix: () => this.mixPanel(), book: () => this.bookPanel() }[id] || (() => { try { return this.g.panels?.[id]?.(this) || el('p', {}, 'Coming soon!'); } catch (e) { console.warn(e); return el('p', {}, 'That page is a bit crumpled. Try again?'); } });
    const t = TABS.find((x) => x.id === id);
    this.sheet.replaceChildren(
      el('div', { class: 'pm-head' }, el('span', { class: 'pm-title' }, `${t.icon} ${t.label}`), el('button', { class: 'icon-btn pm-x', 'aria-label': 'Close', onclick: () => this.close() }, '✕')),
      el('div', { class: 'pm-body' }, body()));
  }
  cmd(text, { keep = false } = {}) {
    try { this.g.chat.command(text); } catch (e) { console.warn(e); }
    if (!keep) this.close();
  }
  chars() { return this.g.world.characters; }
  target() { return this.g.chat.target(); }

  // ---------- helpers ----------
  select(opts, value, onchange, label) {
    const s = el('select', { class: 'pm-select', 'aria-label': label, onchange: (e) => onchange(e.target.value) }, ...opts.map(([v, t]) => el('option', { value: v }, t)));
    s.value = value; return s;
  }
  whoPicker() {
    const cs = this.chars(); if (cs.length < 2) return null;
    const cur = this.target();
    return el('label', { class: 'pm-field' }, el('span', {}, 'Who'), this.select(cs.map((c) => [c.id, c.name]), cur?.id, (v) => { this.g.focusId = v; this.render(); }, 'Choose a friend'));
  }
  btn(label, onclick, cls = '') { return el('button', { class: 'pm-chip ' + cls, onclick }, label); }

  // ---------- 🎁 spawn ----------
  spawnPanel() {
    const found = this.g.save.data.discovered || {};
    const mine = Object.entries(found).filter(([k]) => !CATALOGUE.some((e) => e.name === k)).map(([k, v]) => ({ name: v.name || k, emoji: v.emoji || '✨', tags: { category: 'mine' } }));
    const cats = ['all', ...Object.keys(CAT_ICON).filter((k) => k === 'mine' ? mine.length : CATALOGUE.some((e) => e.tags.category === k))];
    const count = el('select', { class: 'pm-select', 'aria-label': 'How many' }, ...[1, 2, 3, 5].map((n) => el('option', { value: n }, `×${n}`)));
    count.value = this.spawnCount || 1; count.onchange = () => { this.spawnCount = +count.value; };
    const colour = el('select', { class: 'pm-select', 'aria-label': 'Colour' }, ...COLOURS.map((c) => el('option', { value: c }, c ? c : 'any colour')));
    colour.value = this.spawnColour || ''; colour.onchange = () => { this.spawnColour = colour.value; };
    const grid = el('div', { class: 'pm-grid' });
    const fill = () => {
      const q = this.spawnQ.trim().toLowerCase();
      let list = [...CATALOGUE, ...mine].filter((e) => (this.spawnCat === 'all' || e.tags.category === this.spawnCat) && (!q || e.name.includes(q)));
      list = list.slice(0, 120);
      grid.replaceChildren(...(list.length ? list.map((e) => el('button', { class: 'pm-item', title: e.name, onclick: () => this.spawn(e.name) },
        el('span', { class: 'pm-emo', 'aria-hidden': 'true' }, e.emoji || '✨'), el('span', { class: 'pm-name' }, e.name), found[e.name] ? null : el('span', { class: 'pm-new', 'aria-label': 'new' }, 'new')))
        : [el('p', { class: 'pm-empty' }, q ? `No "${q}" in the book yet. Tap "Make it" and the hollow will invent one!` : 'Nothing here yet.')]));
    };
    const search = el('input', { class: 'pm-input', type: 'search', placeholder: 'Search, or type anything…', value: this.spawnQ, 'aria-label': 'Search or type anything to spawn',
      oninput: (e) => { this.spawnQ = e.target.value; fill(); }, onkeydown: (e) => { if (e.key === 'Enter' && this.spawnQ.trim()) this.spawn(this.spawnQ.trim()); } });
    const chips = el('div', { class: 'pm-chips', role: 'tablist' }, ...cats.map((k) => el('button', { class: 'pm-chip' + (k === this.spawnCat ? ' on' : ''), role: 'tab', 'aria-selected': String(k === this.spawnCat), onclick: () => { this.spawnCat = k; this.render(); } },
      k === 'all' ? '🌈 all' : `${CAT_ICON[k]} ${k === 'mine' ? 'inventions' : k}`)));
    fill();
    return el('div', { class: 'pm-col' },
      el('div', { class: 'pm-row' }, search, el('button', { class: 'pill pill-mint pm-go', onclick: () => this.spawnQ.trim() ? this.spawn(this.spawnQ.trim()) : search.focus() }, '✨ Make it')),
      el('div', { class: 'pm-row' }, count, colour,
        el('span', { class: 'pm-spacer' }),
        this.btn('↩️ tidy newest', () => this.cmd('/remove', { keep: true })), this.btn('🧹 tidy all', () => this.cmd('/clear', { keep: true }))),
      chips, grid);
  }
  spawn(name) {
    const n = this.spawnCount || 1, col = this.spawnColour || '';
    this.cmd(`/spawn ${n > 1 ? n + ' ' : ''}${col ? col + ' ' : ''}${name}`, { keep: true });
    this.g.ui.sparkles(this.sheet.querySelector('.pm-grid') || this.sheet, 6);
    // on small screens get out of the way so you can watch it pop in
    if (innerHeight < 700) this.close();
  }

  // ---------- ✨ do ----------
  doPanel() {
    const c = this.target();
    if (!c) return el('p', { class: 'pm-empty' }, 'Your egg is still sleepy… tap it! 🥚');
    const known = Object.entries(c.data.tricks || {}).filter(([, t]) => t.learned).map(([k]) => k);
    const items = (this.g.items?.live() || []).filter((i) => !i.removing);
    const itemNames = [...new Set(items.map((i) => i.name))];
    const sec = (title, ...kids) => el('div', { class: 'pm-sec' }, el('h3', {}, title), el('div', { class: 'pm-chips' }, ...kids));
    let teach = TRICKS.find((t) => !known.includes(t)) || TRICKS[0];
    let thing = itemNames[0] || '';
    const word = el('input', { class: 'pm-input small', placeholder: 'a word…', maxlength: '20', 'aria-label': 'A word to teach' });
    return el('div', { class: 'pm-col' },
      this.whoPicker(),
      sec(`With ${c.name}`,
        this.btn('🤗 hug', () => this.cmd('/hug')), this.btn('💃 dance', () => this.cmd('/dance')), this.btn('🎵 sing', () => this.cmd('/sing')),
        this.btn('😴 nap', () => this.cmd('/sleep')), this.btn('🎉 party', () => this.cmd('/party')), this.btn('💭 how are you?', () => this.cmd('/mood')),
        this.btn('📔 memories', () => this.cmd('/memories'))),
      sec('Tricks',
        ...(known.length ? known.map((k) => this.btn(`🌀 ${k}`, () => this.cmd(`/trick ${k}`))) : [el('span', { class: 'pm-hint' }, 'no tricks yet')]),
        el('span', { class: 'pm-spacer' }),
        this.select(TRICKS.map((t) => [t, (known.includes(t) ? '⭐ ' : '') + t]), teach, (v) => { teach = v; }, 'Trick to teach'),
        this.btn('🎓 teach', () => this.cmd(`/teach ${teach}`), 'mint')),
      sec('Words', word, this.btn('🗣️ teach word', () => { const w = word.value.trim(); if (w) this.cmd(`/teach word ${w}`); else word.focus(); }, 'mint')),
      itemNames.length ? sec('With a thing',
        this.select(itemNames.map((n) => [n, n]), thing, (v) => { thing = v; }, 'Pick a thing'),
        this.btn('🙌 use it', () => thing && this.cmd(`/use ${thing}`)), this.btn('🎁 give it', () => thing && this.cmd(`/give ${thing}`)),
        this.btn('↩️ tidy it', () => thing && this.cmd(`/remove ${thing}`, { keep: true })))
        : sec('With a thing', el('span', { class: 'pm-hint' }, 'spawn something first, then they can wear it, sit on it, play it…'), this.btn('🎁 spawn', () => this.show('spawn'), 'mint')),
      sec('Sky', ...[...WEATHERS, 'auto'].map((w) => this.btn(`${WX_ICON[w]} ${w}`, () => this.cmd(`/weather ${w}`), this.g.weather === w ? 'on' : ''))),
      sec('Islands', this.btn('🗺️ island map', () => this.g.isles ? this.g.isles.openMap() : this.cmd('/islands'), 'mint'), this.btn('🏡 cosiness & stories', () => this.cmd('/cozy')), this.btn('🎈 visitors', () => this.cmd('/visitors')), this.btn('📮 mailbox', () => this.cmd('/mail')), this.btn('📒 scrapbook', () => this.cmd('/scrapbook'))),
    );
  }

  // ---------- 👭 friends (witches + familiars who can come and live here) ----------
  friendsPanel() {
    const g = this.g, F = g.friends, n = g.shards?.n || 0, full = this.chars().length >= HOLLOW_MAX;
    if (!F) return el('div', { class: 'pm-col' }, this.btn('👭 who might come?', () => this.cmd('/adopt'), 'mint'));
    const card = (r) => {
      const un = F.isUnlocked(r.id), here = F.here(r.id), p = F.progress(r);
      const back = F.awayOf?.(r.id), status = here ? '💗 lives here' : un ? (back ? (full ? `🏡 ${back.name} · hollow is full` : `🏡 ${back.name} · welcome back`) : full ? 'ready · hollow is full' : '✨ ready to welcome') : r.goal ? `🌱 ${Math.round(p * 100)}% · or ${r.cost} ✦` : `${r.cost} ✦`;
      return el('button', { class: 'pm-friend' + (un ? '' : ' locked') + (here ? ' here' : '') + (un && !here && !full ? ' ready' : ''), style: { '--fc': r.col }, 'aria-label': `${un ? r.name : 'Locked friend'}: ${status}`, onclick: () => F.open(r.id) },
        el('span', { class: 'pm-friend-ico', 'aria-hidden': 'true' }, un ? r.icon : '❔'),
        el('b', {}, un ? r.name : '???'),
        el('small', {}, status),
        !un && r.goal ? el('i', { class: 'pm-friend-bar', 'aria-hidden': 'true' }, el('i', { style: { width: (p * 100).toFixed(0) + '%' } })) : null);
    };
    const list = ROSTER.filter((r) => r.id !== 'witch');
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, `Friends unlock just by playing, or sooner with star shards (you have ${n} ✦). Up to ${HOLLOW_MAX} can live in the hollow at once — send someone home for a while to make room, and welcome them back any time.`),
      el('h4', {}, `🏡 Living here now (${this.chars().length}/${HOLLOW_MAX})`),
      el('div', { class: 'pm-friends' }, ...this.chars().map((c) => { const r = ROSTER.find((x) => x.id === c.look?.species); return el('div', { class: 'pm-friend here pm-resident', style: { '--fc': r?.col || '#c9b0f0' } },
        el('span', { class: 'pm-friend-ico', 'aria-hidden': 'true' }, r?.icon || '🐾'), el('b', {}, c.name), this.chars().length > 1 ? el('button', { class: 'pm-chip pm-sendhome', 'aria-label': `Send ${c.name} home for a while`, onclick: () => F.sendHome(c) }, '👋 send home') : el('small', {}, '💗 looking after the hollow')); })),
      el('h4', {}, '🧙‍♀️ Witches & wizards'), el('div', { class: 'pm-friends' }, ...list.filter((r) => r.kind === 'witch').map(card)),
      el('h4', {}, '🐾 Familiars'), el('div', { class: 'pm-friends' }, ...list.filter((r) => r.kind === 'familiar').map(card)),
      g.visitors ? el('h4', {}, '🛩️ Visitors') : null,
      g.visitors ? el('p', { class: 'pm-hint' }, g.visitors.d.built.dock ? `Guests drop by now and then. You've welcomed ${g.visitors.d.visits || 0} so far.` : g.home?.d.bridge ? 'Build a sky dock and airships will start mooring here, with guests and special wares.' : 'Guests drop by now and then. Build the bridge to the cottage first, then a sky dock for airships.') : null,
      g.visitors ? el('div', { class: 'pm-row' }, this.btn(g.visitors.d.built.dock ? '🛩️ visitor book' : '🛩️ visitor book & sky dock', () => { this.close(); g.visitors.openBook(); }, 'mint gw-vis-btn')) : null,
      el('div', { class: 'pm-row' }, this.btn('👭 open the friend book', () => F.open(), 'mint'), this.btn('💞 friendships', () => { this.bookTab = 'friends'; this.show('book'); })));
  }

  // ---------- 🧪 mix ----------
  mixPanel() {
    const live = [...new Set((this.g.items?.live() || []).map((i) => i.name))];
    const names = [...new Set([...live, ...Object.keys(this.g.save.data.discovered || {}), ...CATALOGUE.map((e) => e.name)])];
    const dl = el('datalist', { id: 'pm-things' }, ...names.slice(0, 400).map((n) => el('option', { value: n })));
    this.mixA ??= live[0] || ''; this.mixB ??= live[1] || '';
    const a = el('input', { class: 'pm-input', list: 'pm-things', placeholder: 'first thing', value: this.mixA, 'aria-label': 'First thing', oninput: (e) => { this.mixA = e.target.value; } });
    const b = el('input', { class: 'pm-input', list: 'pm-things', placeholder: 'second thing', value: this.mixB, 'aria-label': 'Second thing', oninput: (e) => { this.mixB = e.target.value; } });
    const mix = () => { if (!this.mixA.trim()) return a.focus(); if (!this.mixB.trim()) return b.focus(); this.cmd(`/combine ${this.mixA.trim()} + ${this.mixB.trim()}`); this.mixA = this.mixB = ''; };
    const done = new Set(Object.keys(this.g.save.data.recipes || {}));
    const ideas = shuffle([...RECIPES.keys()].filter((k) => !done.has(k))).slice(0, 6);
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, 'Pick two things and see what they become. Things already in the hollow get pulled together.'),
      el('div', { class: 'pm-row mix' }, a, el('span', { class: 'pm-plus', 'aria-hidden': 'true' }, '+'), b, el('button', { class: 'pill pill-peach pm-go', onclick: mix }, '🧪 Mix!'), dl),
      live.length ? el('div', { class: 'pm-sec' }, el('h3', {}, 'In the hollow now'), el('div', { class: 'pm-chips' }, ...live.slice(0, 16).map((n) => this.btn(n, () => { if (!this.mixA || (this.mixA && this.mixB)) { this.mixA = n; this.mixB = ''; } else this.mixB = n; this.render(); })))) : null,
      ideas.length ? el('div', { class: 'pm-sec' }, el('h3', {}, 'Ideas to try'), el('div', { class: 'pm-chips' }, ...ideas.map((k) => { const [x, y] = k.split('+'); return this.btn(`${x} + ${y} = ?`, () => { this.mixA = x; this.mixB = y; this.render(); }); }))) : null,
      el('div', { class: 'pm-row' }, this.btn(`📜 recipe book (${done.size})`, () => this.cmd('/recipes')), this.btn('🪺 the nest', () => this.cmd('/nest'))),
      this.g.potions ? el('div', { class: 'pm-sec' }, el('h3', {}, 'Potions'), el('p', { class: 'pm-hint' }, 'Forage ingredients in the 🍄 grove; friends brew them into silly potions at a ⚗️ Potion bench.'), el('div', { class: 'pm-row' }, this.btn(`🧺 Pantry (${this.g.potions.total()})`, () => this.g.potions.openPantry(), 'mint'), this.btn('⚗️ Potion bench', () => this.g.potions.openBench(), 'peach'))) : null);
  }

  // ---------- 📖 book ----------
  bookPanel() {
    const tabs = [['quest', '📜 Wishes'], ['diary', '📔 Diary'], ['collection', '🧺 Collection'], ['awards', '🏆 Awards'], ['friends', '💞 Friends']];
    const head = el('div', { class: 'pm-chips', role: 'tablist' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (k === this.bookTab ? ' on' : ''), role: 'tab', 'aria-selected': String(k === this.bookTab), onclick: () => { this.bookTab = k; this.render(); } }, t)));
    const goals = this.g.goals;
    let body;
    if (!goals) body = el('p', {}, 'The book is still being bound…');
    else if (this.bookTab === 'quest') body = this.questView(goals);
    else if (this.bookTab === 'diary') body = this.diaryView(goals);
    else if (this.bookTab === 'collection') body = this.collectionView(goals);
    else if (this.bookTab === 'friends') body = this.g.depth?.friendsView() || el('p', {}, 'Friendships are still growing…');
    else body = this.awardsView();
    return el('div', { class: 'pm-col' }, head, body);
  }
  questView(goals) {
    const q = goals.questInfo(), done = this.g.save.data.quests?.done || 0;
    return el('div', { class: 'pm-col' },
      q ? el('div', { class: 'pm-card quest' },
        el('div', { class: 'pm-card-who' }, `${q.who} wishes…`), el('p', { class: 'pm-quote' }, `“${q.text}”`),
        el('p', { class: 'pm-hint' }, `💡 ${q.how}`),
        q.act ? el('button', { class: 'pill pill-mint', onclick: () => this.show(q.act.panel, q.act.cat ? { spawnCat: q.act.cat, spawnQ: '' } : q.act.q ? { spawnQ: q.act.q, spawnCat: 'all' } : {}) }, 'Help ›') : null)
        : el('div', { class: 'pm-card' }, el('p', {}, 'No wishes right now. Your friends will ask when something comes to mind 🌙'),
          el('button', { class: 'pill pill-cream', onclick: () => { if (!goals.offerQuest()) this.g.ui.toast('Everyone is content right now 💤'); this.render(); } }, 'Ask if anyone wants anything')),
      el('p', { class: 'pm-hint' }, `Wishes granted: ${done}. There's never a rush: if a wish fades, they just smile and say never mind.`));
  }
  diaryView(goals) {
    const entries = goals.diaryEntries();
    if (!entries.length) return el('p', { class: 'pm-empty' }, 'Nothing written yet. Spend a little time together!');
    const byDay = new Map(); for (const e of entries) { if (!byDay.has(e.day)) byDay.set(e.day, []); byDay.get(e.day).push(e); }
    return el('div', { class: 'pm-col diary' }, ...[...byDay].slice(0, 14).map(([d, es]) => el('div', { class: 'pm-sec' }, el('h3', {}, goals.prettyDay(d)),
      ...es.map((e) => el('div', { class: 'pm-card diary-entry ' + e.tone }, el('div', { class: 'pm-card-who' }, `${e.name} writes:`), el('p', { class: 'pm-diary' }, e.text))))));
  }
  collectionView(goals) {
    const col = goals.collection();
    const pct = Math.round((Math.min(col.found, col.total) / col.total) * 100);
    return el('div', { class: 'pm-col' },
      el('div', { class: 'pm-progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, el('span', { style: { width: pct + '%' } }), el('b', {}, `${col.found} found · ${pct}% of the book`)),
      ...Object.entries(col.cats).map(([cat, list]) => el('div', { class: 'pm-sec' }, el('h3', {}, `${CAT_ICON[cat] || '✨'} ${cat} · ${list.filter((x) => x.found).length}/${list.length}`),
        el('div', { class: 'pm-dex' }, ...list.map((x) => x.found
          ? el('button', { class: 'pm-dex-i', title: `${x.name} ×${x.found.count}${x.found.reactions?.length ? ' · ' + x.found.reactions.join(', ') : ''}`, 'aria-label': `${x.name}, spawned ${x.found.count} times`, onclick: () => this.g.ui.toast(`${x.emoji} ${x.name} · spawned ${x.found.count}×${x.found.reactions?.length ? ' · they felt: ' + x.found.reactions.slice(-3).join(', ') : ''}`, { icon: '🧺' }) }, x.emoji)
          : el('span', { class: 'pm-dex-i unknown', 'aria-hidden': 'true' }, '?'))))));
  }
  awardsView() {
    const got = this.g.save.data.achievements || {}, unlocks = this.g.save.data.unlocks || [];
    const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, `${n} of ${ACHIEVEMENTS.length} little milestones`),
      el('div', { class: 'pm-awards' }, ...ACHIEVEMENTS.map((a) => el('div', { class: 'pm-award' + (got[a.id] ? ' got' : '') },
        el('span', { class: 'pm-award-ico', 'aria-hidden': 'true' }, got[a.id] ? a.icon : a.hidden ? '❔' : '🔒'), el('b', {}, a.hidden && !got[a.id] ? '???' : a.name), el('small', {}, a.hidden && !got[a.id] ? '💡 ' + a.hint : a.desc),
        a.unlock && COSMETICS[a.unlock] ? el('small', { class: 'pm-unlock' }, `${got[a.id] ? '🎁' : '→'} ${COSMETICS[a.unlock].icon} ${COSMETICS[a.unlock].name}`) : null))),
      unlocks.length ? el('div', { class: 'pm-sec' }, el('h3', {}, '🎀 Unlocked goodies'), el('div', { class: 'pm-chips' }, ...unlocks.map((u) => COSMETICS[u] ? el('span', { class: 'pm-chip static' }, `${COSMETICS[u].icon} ${COSMETICS[u].name}`) : null)),
        el('p', { class: 'pm-hint' }, 'Try them on in 🎨 Style.')) : null);
  }

  update(dt) {
    // a little dot on the Book button when someone has a wish
    this.badgeT -= dt; if (this.badgeT > 0) return; this.badgeT = 1;
    const b = this.bar.querySelector('[data-tab="book"]');
    b?.classList.toggle('badge', !!this.g.save.data.quests?.active);
    for (const t of TABS) if (t.soon) this.bar.querySelector(`[data-tab="${t.id}"]`)?.classList.toggle('soon', !this.unlocked(t.id));
  }
}
