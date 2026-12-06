// Main menu: living title screen, pill buttons, settings / collection / gallery / about dialogs, easter eggs.
import { el, $ } from './ui.js';
import { STORY } from './guide/guide-lines.js';
import { pick, chance, rand } from './util.js';
import { kv } from './save.js';
import { smartPanel, openSmartModal } from './ai/smart-ui.js';

export const VERSION = '0.8.0';
const TITLE = 'Pocket Hollow';
const SECRET = 'moonbeam';

export const TIPS = [
  'Psst… type /spawn and anything you like. A teapot? A cloud?',
  'I love head pats. Just tap me!',
  'Tap the grass and I\'ll come see what you found.',
  'Drag the sky to turn the whole hollow around. Pinch or scroll to zoom!',
  'I have friends, you know. Try /adopt.',
  'You can drag things around. I might have opinions.',
  'Tell me your name and I\'ll remember it. Promise.',
  'Try /spawn 5 strawberries. Just saying.',
  'If you\'re away a while I get sleepy, not sad. Well… a little sad.',
  'I remember things you tell me. Even the silly ones.',
  'Type /help in the garden for all the tricks.',
  'Settings has a calm mode for slow, quiet days.',
  'At night the fireflies come out to play.',
  'Ask me about my dreams sometime.',
  'Press ` (backtick) in the garden to peek at my thoughts.',
  'Try /party. Trust me.',
];

export function season(d = new Date()) {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return { name: 'Winter', icon: '❄️', key: 'winter' };
  if (m <= 4) return { name: 'Spring', icon: '🌸', key: 'spring' };
  if (m <= 7) return { name: 'Summer', icon: '☀️', key: 'summer' };
  return { name: 'Autumn', icon: '🍂', key: 'autumn' };
}

export class Menu {
  constructor(game) {
    this.game = game;
    this.titleClicks = []; this.typed = '';
    this.tipT = 6; this.tipIdx = Math.floor(Math.random() * TIPS.length);
    this.build();
    document.addEventListener('keydown', (e) => this.onKey(e));
  }

  build() {
    const g = this.game;
    this.title = el('h1', { class: 'title', 'aria-label': TITLE, onclick: () => this.onTitleClick() },
      ...[...TITLE].map((ch, i) => ch === ' ' ? el('span', { class: 'gap', 'aria-hidden': 'true' }, ' ') : el('span', { class: 'ltr', style: { '--i': i }, 'aria-hidden': 'true', onpointerenter: (e) => this.letterHover(e.currentTarget) }, ch)));
    this.subtitle = el('p', { class: 'subtitle' }, 'a tiny garden for tiny friends');
    const btn = (label, cls, fn, icon) => el('button', { class: 'pill menu-btn ' + cls, onclick: (e) => { g.audio.sfx('click'); g.ui.sparkles(e.currentTarget, 14); fn(e); }, onpointerenter: (e) => this.hoverBtn(e.currentTarget), onfocus: (e) => this.hoverBtn(e.currentTarget) }, el('span', { class: 'btn-ico', 'aria-hidden': 'true' }, icon), el('span', { class: 'btn-label' }, label));
    this.playBtn = btn('Play', 'pill-mint big', () => g.play(), '🌿');
    this.newBtn = btn('New Game', 'pill-peach', () => g.newGame(), '🥚');
    this.buttons = el('nav', { class: 'menu-buttons', 'aria-label': 'Main menu' },
      this.playBtn, this.newBtn,
      btn('Settings', 'pill-lilac', () => this.openSettings(), '⚙️'),
      btn('Collection Book', 'pill-butter', () => this.openCollection(), '📖'),
      btn('Photo Gallery', 'pill-rose', () => this.openGallery(), '📷'),
      btn('About', 'pill-cream', () => this.openAbout(), '🌙'));
    this.smartChip = el('button', { class: 'smart-chip', onclick: () => { g.audio.sfx('click'); openSmartModal(g); }, 'aria-label': 'Smart Mode settings' });
    this.today = el('p', { class: 'today' });
    this.corner = el('div', { class: 'corner' }, `v${VERSION} · made with moss & moonlight`);
    this.root = el('div', { id: 'menu', class: 'hidden' }, el('header', { class: 'menu-head' }, this.title, this.subtitle), this.buttons, this.smartChip, this.today, this.corner);
    g.ui.root.append(this.root);
  }

  refreshSmartChip() {
    const g = this.game, st = g.smart?.state.status;
    if (!this.smartChip) return;
    const label = !g.settings.smart ? 'off' : st === 'ready' ? 'on' : st === 'downloading' ? Math.round((g.smart.state.progress || 0) * 100) + '%' : st === 'paused' ? 'paused' : st === 'unsupported' ? 'not on this device' : 'on (not downloaded)';
    this.smartChip.textContent = `🧠 Smart Mode: ${label}`;
    this.smartChip.classList.toggle('on', !!g.settings.smart);
  }
  refresh() {
    const g = this.game;
    this.refreshSmartChip();
    const has = g.save.hasSave();
    this.playBtn.querySelector('.btn-label').textContent = has ? 'Continue' : 'Play';
    const s = season();
    const d = g.save.data;
    if (has) {
      const days = Math.max(1, Math.floor((Date.now() - d.created) / 86400000) + 1);
      this.today.textContent = `Today in Hollow · day ${days} together · ${d.stats.itemsSpawned} thing${d.stats.itemsSpawned === 1 ? '' : 's'} spawned · ${s.name} ${s.icon}`;
    } else this.today.textContent = `Today in Hollow · a sleepy egg is waiting · ${s.name} ${s.icon}`;
  }

  show(instant = false) {
    this.refresh();
    this.root.classList.remove('hidden', 'float-away');
    if (!instant) { this.root.classList.add('enter'); setTimeout(() => this.root.classList.remove('enter'), 900); }
    this.idleT = 0;
    setTimeout(() => { if (this.game.scene === 'menu' && !this.game.ui.modalOpen) this.playBtn.focus({ preventScroll: true }); }, 400);
  }
  floatAway() { this.root.classList.add('float-away'); }
  hide() { this.root.classList.add('hidden'); this.root.classList.remove('float-away'); }

  hoverBtn(b) {
    const g = this.game;
    if (this.lastHover !== b) { g.audio.sfx('hover'); this.lastHover = b; }
    const r = b.getBoundingClientRect();
    const pt = g.renderer.unproject(r.left + r.width / 2, r.top + r.height / 2);
    for (const c of g.world.characters) c.lookAt(pt.x, pt.y, 2.5);
    this.idleT = 0;
  }
  letterHover(span) {
    span.classList.remove('hop'); void span.offsetWidth; span.classList.add('hop');
    this.game.ui.sparkles(span, 5);
    this.game.audio.sfx('chime');
  }
  onTitleClick() {
    const now = performance.now();
    this.titleClicks = this.titleClicks.filter((t) => now - t < 3000); this.titleClicks.push(now);
    this.game.audio.sfx('squeak', { pitch: 1 + this.titleClicks.length * 0.1 });
    if (this.titleClicks.length >= 5) {
      this.titleClicks = [];
      this.game.ui.toast('Dance party! 💃', { icon: '🎶' });
      this.game.danceParty(6);
    }
  }
  onKey(e) {
    if (this.game.scene !== 'menu' || this.game.ui.modalOpen) return;
    if (e.key && e.key.length === 1) {
      this.typed = (this.typed + e.key.toLowerCase()).slice(-SECRET.length);
      if (this.typed === SECRET) { this.typed = ''; this.game.secretSurprise(); }
    }
    this.idleT = 0;
  }

  update(dt) {
    const g = this.game;
    if (g.scene !== 'menu') return;
    this.idleT = (this.idleT || 0) + dt;
    if (this.idleT > 20) { this.idleT = 0; const c = pick(g.world.characters); if (c) c.yawn(); }
    this.tipT -= dt;
    if (this.tipT <= 0) {
      this.tipT = rand(9, 13);
      const c = g.world.characters.find((ch) => !ch.anim.sleeping);
      if (c && !g.ui.modalOpen) { this.tipIdx = (this.tipIdx + 1) % TIPS.length; g.speech.say(c, TIPS[this.tipIdx], 'happy', { hold: 4.5, speed: 30 }); }
    }
  }

  // ---------- dialogs ----------
  openSettings() {
    const g = this.game, s = g.settings;
    const slider = (label, key, min = 0, max = 1, step = 0.05) => {
      const input = el('input', { type: 'range', min, max, step, value: s[key], 'aria-label': label, oninput: (e) => { g.setSetting(key, Number(e.target.value)); } });
      return el('label', { class: 'row' }, el('span', {}, label), input);
    };
    const toggle = (label, key, hint) => {
      const b = el('button', { class: 'toggle' + (s[key] ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s[key]), 'aria-label': label, onclick: () => { g.setSetting(key, !g.settings[key]); b.classList.toggle('on', !!g.settings[key]); b.setAttribute('aria-checked', String(!!g.settings[key])); g.audio.sfx('tap'); } }, el('span', { class: 'knob' }));
      return el('div', { class: 'row' }, el('span', {}, label, hint ? el('small', {}, hint) : null), b);
    };
    const sizes = [['S', 0.88], ['M', 1], ['L', 1.18], ['XL', 1.36]];
    const sizeRow = el('div', { class: 'row' }, el('span', {}, 'Text size'), el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Text size' },
      ...sizes.map(([l, v]) => el('button', { class: 'seg-btn' + (Math.abs(s.textSize - v) < 0.01 ? ' on' : ''), role: 'radio', 'aria-checked': String(Math.abs(s.textSize - v) < 0.01), onclick: (e) => { g.setSetting('textSize', v); e.currentTarget.parentElement.querySelectorAll('.seg-btn').forEach((x) => { x.classList.toggle('on', x === e.currentTarget); x.setAttribute('aria-checked', String(x === e.currentTarget)); }); } }, l))));
    const fileIn = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', 'aria-hidden': 'true', tabindex: '-1', onchange: async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { await g.importSave(f); g.ui.toast('Save imported — welcome back!', { icon: '📦' }); } catch (err) { g.ui.toast(String(err.message || err), { icon: '⚠️' }); }
    } });
    const aiRow = el('div', { class: 'row' }, el('span', {}, 'Chat brain', el('small', { class: 'ai-status' }, g.aiAvailable ? 'Claude is connected (via your server key).' : 'Offline dialogue engine (no API key on the server).')), g.aiAvailable ? (() => { const b = el('button', { class: 'toggle' + (s.ai ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.ai), 'aria-label': 'Use AI chat', onclick: () => { g.setSetting('ai', !g.settings.ai); b.classList.toggle('on', g.settings.ai); b.setAttribute('aria-checked', String(g.settings.ai)); } }, el('span', { class: 'knob' })); return b; })() : el('span', { class: 'badge' }, 'offline'));
    const body = el('div', { class: 'settings' },
      el('h3', {}, 'Sound'), slider('Music', 'music'), slider('Sound effects', 'sfx'), toggle('Mute everything', 'muted'),
      el('h3', {}, 'Comfort'), sizeRow, toggle('Reduced motion', 'reducedMotion', 'Fewer bounces and particles'), toggle('Colourblind-friendly palette', 'cbPalette'), toggle('Calm mode', 'calm', 'Softer music, slower walking, gentler events, no squabbles, team-up minigames'), toggle('Lighter effects', 'lowFx', 'For older devices'), toggle('Guide witch', 'tutorial', 'The little witch only you can see: a bedtime story on a new hollow, and now and then a visit'), toggle('Her little nudges', 'hints', 'Let her pop in with a tip when you seem stuck or something new opens up'), toggle('Friends notice you', 'fourthWall', 'Now and then a friend comes right up to the glass: a wave, a tap, a note… or a slice of cake'), toggle('Surprise portals', 'surprisePortals', 'Now and then a star portal stirs open by itself (always with a warning, never in calm mode)'),
      el('h3', {}, 'Chat'), aiRow, smartPanel(g),
      el('h3', {}, 'Your save'),
      el('div', { class: 'btn-row' },
        el('button', { class: 'pill pill-cream small', onclick: () => { g.replayIntro(); } }, '🎬 Replay intro'),
        el('button', { class: 'pill pill-lilac small', onclick: () => { g.ui.closeTopModal(); g.guide?.openNotebook(); } }, '🔮 Her notebook'),
        el('button', { class: 'pill pill-mint small', onclick: () => { g.save.exportFile(); g.ui.toast('Save downloaded', { icon: '💾' }); } }, '💾 Export save'),
        el('button', { class: 'pill pill-butter small', onclick: () => fileIn.click() }, '📦 Import save'),
        el('button', { class: 'pill pill-rose small', onclick: async () => {
          const ok = await g.ui.confirm('Delete everything?', 'This lets every friend, memory and treasure drift away. It cannot be undone.', [{ label: 'Export first', value: 'export', cls: 'pill-mint' }, { label: 'Delete forever', value: 'yes', cls: 'pill-rose' }, { label: 'Keep it', value: null, cls: 'pill-cream' }]);
          if (ok === 'export') g.save.exportFile();
          if (ok === 'yes') { g.deleteSave(); g.ui.toast('The hollow is fresh and new', { icon: '🌱' }); }
        } }, '🗑️ Delete save')),
      fileIn);
    g.ui.modal('Settings', body, { icon: '⚙️', wide: true });
  }

  openCollection() {
    const g = this.game, d = g.save.data.discovered || {};
    const keys = Object.keys(d).sort((a, b) => (d[b].count || 0) - (d[a].count || 0));
    const body = keys.length
      ? el('div', {}, el('p', { class: 'muted' }, `${keys.length} discovered · tap one to see how your friends felt about it`),
        el('div', { class: 'collection' }, ...keys.map((k) => {
          const it = d[k];
          const card = el('button', { class: 'coll-card', title: it.name, onclick: () => g.ui.toast(it.reactions && it.reactions.length ? `"${it.reactions[it.reactions.length - 1]}"` : `Spawned ${it.count}×`, { icon: it.emoji || '✨', ms: 3500 }) },
            el('span', { class: 'coll-emoji', 'aria-hidden': 'true' }, it.emoji || '✨'), el('span', { class: 'coll-name' }, it.name), el('small', {}, `×${it.count || 1}`));
          return card;
        })))
      : el('div', { class: 'empty' }, el('div', { class: 'empty-ico', 'aria-hidden': 'true' }, '📖'), el('p', {}, 'Nothing collected yet!'), el('p', { class: 'muted' }, 'In the garden, type /spawn and anything at all — a teacup, a cloud, a rubber duck. Everything you make is kept here.'));
    g.ui.modal('Collection Book', body, { icon: '📖', wide: true });
  }

  openGallery() {
    const g = this.game;
    const photos = kv.getJSON('pockethollow.photos', []);
    const body = photos.length
      ? el('div', { class: 'gallery' }, ...photos.slice().reverse().map((p, i) => el('figure', {}, el('img', { src: p.src, alt: `Photo from ${new Date(p.when).toLocaleDateString()}` }), el('figcaption', {}, new Date(p.when).toLocaleString(), ' ', el('a', { href: p.src, download: `pocket-hollow-photo-${p.when}.png` }, 'save')))))
      : el('div', { class: 'empty' }, el('div', { class: 'empty-ico', 'aria-hidden': 'true' }, '📷'), el('p', {}, 'No photos yet.'), el('p', { class: 'muted' }, 'In the garden, tap the camera button to snap a framed picture of your friends.'));
    g.ui.modal('Photo Gallery', body, { icon: '📷', wide: true });
  }

  openAbout() {
    const body = el('div', { class: 'about' },
      el('p', {}, STORY.slice(0, 3).map((x) => x.t).join(' ')),
      el('p', {}, 'Pocket Hollow is a tiny floating garden where little witches and their friends live, remember, and grow.'),
      el('ul', {},
        el('li', {}, 'Tap a friend to pet them. Tap the grass to call them over.'),
        el('li', {}, 'Type to talk. They remember your name and the things you share.'),
        el('li', {}, 'Type /spawn anything to make it appear. /help lists every trick.'),
        el('li', {}, 'Nothing can go wrong here. If you are away, they just get sleepy.')),
      el('p', { class: 'muted' }, `Version ${VERSION}. All art, music and sound are generated live in your browser — no images, no recordings. Made with moss & moonlight.`),
      el('p', { class: 'muted' }, 'Secrets: the title is ticklish. And the moon has a favourite word.'));
    this.game.ui.modal('About', body, { icon: '🌙' });
  }
}
