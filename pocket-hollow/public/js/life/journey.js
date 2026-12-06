// The Journey: the hollow opens up a little at a time, so a new player is never staring at ten buttons wondering
// what any of them do. Each chapter has two or three gentle goals (things you'd do anyway); finishing them opens the
// next few menu tabs and features, with a word from the Guide Witch pointing at what's new. Nothing is timed, nothing
// can be failed, and the 🧭 pill always says what to try next. Older saves, which grew up before this, get everything.
import { el } from '../ui.js';

const S = (g) => g.save.data.stats || {};
const isleIds = ['grove', 'pond', 'tower', 'cloud', 'arena'];
const tabOf = (g, id) => g.pocketMenu?.bar?.querySelector(`[data-tab="${id}"]`);

/** What each feature key means: menu tabs (tab:x), HUD buttons (css selectors) and background systems. */
const HUD = { photo: '.hud-photo', mail: '.hud-mail', cozy: '.hud-cozy', map: '.hud-map' };

export const CHAPTERS = [
  { id: 'hello', icon: '🥚', name: 'First hellos', blurb: 'Say hello to your new friend.',
    opens: ['tab:spawn', 'tab:do'],
    goals: [
      { id: 'pat', text: 'Give her a pat', how: 'Tap your friend.', test: (g) => (S(g).pets || 0) >= 1 },
      { id: 'chat', text: 'Say hello', how: 'Type anything in the chat box at the bottom.', test: (g) => (S(g).messages || 0) >= 1 },
      { id: 'spawn', text: 'Make something appear', how: 'Open 🎁 Spawn and pick anything.', tab: 'spawn', test: (g) => (S(g).itemsSpawned || 0) >= 1 },
    ], reward: 5 },
  { id: 'care', icon: '🍪', name: 'Looking after her', blurb: 'Little things that make her day.',
    opens: ['tab:book', 'photo', 'mail'],
    goals: [
      { id: 'feed', text: 'Share a snack', how: 'Tap the little tummy above her head, or drag food to her.', test: (g) => (S(g).fed || 0) >= 1 },
      { id: 'kind', text: 'Give a gift or grant a wish', how: 'Drag something to her, or check her wish in 📖 Book.', tab: 'book', test: (g) => (g.save.data.gifts?.given || 0) + (g.save.data.quests?.done || 0) + (S(g).granted || 0) >= 1 },
      { id: 'shards', text: 'Collect 15 star shards', how: 'Shards come just from playing. Tap falling ones in the sky!', test: (g) => (g.save.data.shards?.total || 0) >= 15 },
    ], reward: 10 },
  { id: 'play', icon: '🎮', name: 'Play time', blurb: 'Games, outfits and silliness.',
    opens: ['tab:games', 'tab:style', 'fourth', 'invites'],
    goals: [
      { id: 'game', text: 'Play a game together', how: 'Open 🎮 Games and pick one.', tab: 'games', test: (g) => (g.save.data.games?.played || 0) >= 1 || (S(g).gamesPlayed || 0) >= 1 },
      { id: 'look', text: 'Try a new look', how: 'Open 🎨 Style and change anything.', tab: 'style', test: (g) => (g.save.data.flags?.restyled || 0) >= 1 },
    ], reward: 15 },
  { id: 'home', icon: '🏡', name: 'Make it home', blurb: 'Mixing, shopping and a bridge to somewhere.',
    opens: ['tab:shop', 'tab:mix', 'cozy'],
    goals: [
      { id: 'mix', text: 'Mix two things together', how: 'Open 🧪 Mix and combine any two things.', tab: 'mix', test: (g) => Object.keys(g.save.data.recipes || {}).length >= 1 },
      { id: 'bridge', text: 'Build the bridge', how: 'Open 🛍️ Shop. The bridge costs 30 ✦.', tab: 'shop', test: (g) => !!g.home?.d?.bridge },
    ], reward: 20 },
  { id: 'company', icon: '👭', name: 'Company', blurb: 'More friends, and visitors from the sky.',
    opens: ['tab:friends', 'visitors'],
    goals: [
      { id: 'friend', text: 'Welcome a second friend', how: 'Open 👭 Friends. Unlock one with shards or by playing.', tab: 'friends', test: (g) => g.world.characters.length >= 2 },
      { id: 'visit', text: 'Visit the home island', how: 'Tap 🏡 on the left to cross the bridge.', test: (g, J) => !!J.d.flags.home },
    ], reward: 25 },
  { id: 'magic', icon: '🪄', name: 'Magic and islands', blurb: 'Spells, potions and the wider sky.',
    opens: ['tab:magic', 'map'],
    goals: [
      { id: 'cast', text: 'Cast three spells', how: 'Open 🪄 Magic and pick a spell.', tab: 'magic', test: (g) => (g.save.data.magic?.casts || 0) >= 3 },
      { id: 'isle', text: 'Open a new island', how: 'Tap 🗺️ on the left and choose one.', test: (g) => isleIds.some((i) => g.isles?.isOpen?.(i)) },
    ], reward: 30 },
  { id: 'meridian', icon: '🌌', name: 'The Meridian', blurb: 'Everything is open. Play however you like!',
    opens: ['tab:portal', 'rift'], goals: [], reward: 0,
    ideas: [
      { text: 'Build a sky dock for airships', how: '👭 Friends → Visitors', done: (g) => !!g.visitors?.d?.built?.dock },
      { text: 'Set up a potion bench', how: '🛍️ Shop → decor. Friends brew by themselves there', done: (g) => (g.home?.d?.placed || []).some((r) => r.id === 'potionbench') },
      { text: 'Open the Sparkle arena', how: '🗺️ Map, past the pond', done: (g) => !!g.isles?.isOpen?.('arena') },
      { text: 'Watch a friendly duel', how: 'Tap the arena once it\'s open', done: (g) => (g.arena?.d?.duels || 0) > 0 },
      { text: 'Fill the collection book', how: '📖 Book', done: () => false },
    ] },
];
const FEATURE_CH = {};
CHAPTERS.forEach((c, i) => { for (const f of c.opens) FEATURE_CH[f] ??= i; });

/** Guide-witch lines for each chapter opening. */
const NEWS = {
  care: [{ t: 'Look at you two! Now, friends need looking after. Snacks, presents, little wishes… 📖 Book keeps track of it all.', ex: 'happy', po: 'point', at: 'tab:book', ent: 'pop' },
    { t: 'And that 🧭 up in the corner? It always says what to try next. I wrote it. Mostly.', ex: 'proud', po: 'point', at: '.hud-journey' }],
  play: [{ t: 'Play time! The 🎮 Games shelf is open, and 🎨 Style for dressing up. She has opinions about hats.', ex: 'excited', po: 'point', at: 'tab:games', ent: 'pop' }],
  home: [{ t: 'Ooh, 🛍️ Shop and 🧪 Mix! Mix any two things and see what happens. And in the shop… a bridge. To where? You\'ll see.', ex: 'mischievous', po: 'point', at: 'tab:shop', ent: 'pop' }],
  company: [{ t: 'The hollow feels ready for company. 👭 Friends lists everyone who might like to move in. Visitors will start dropping by too!', ex: 'encouraging', po: 'point', at: 'tab:friends', ent: 'pop' }],
  magic: [{ t: 'Time for magic! 🪄 Magic has a spellbook, and the 🗺️ map shows islands waiting to be woken up.', ex: 'excited', po: 'cast', at: 'tab:magic', ent: 'book' }],
  meridian: [{ t: 'You\'ve seen the whole hollow now! Well. Almost. The sky has been making funny noises lately…', ex: 'thinking', po: 'pointUp', at: 'top', ent: 'pop' },
    { t: 'From here on, play however you like. The 🧭 still has ideas, if you ever want one.', ex: 'happy', po: 'wave', at: '.hud-journey' }],
};

export class Journey {
  constructor(game) {
    this.g = game; game.journey = this;
    const sd = game.save.data, fresh = !sd.journey;
    const d = this.d = (sd.journey ||= { ch: 0, done: {}, seen: {}, flags: {}, news: [] });
    d.done ||= {}; d.seen ||= {}; d.flags ||= {}; d.news ||= [];
    const e2e = !!window.__phE2E && !/[?&]journey\b/.test(location.search);
    if (fresh) {
      // a hollow that grew up before the journey existed keeps everything open
      const st = sd.stats || {};
      const grown = (sd.characters?.length || 0) >= 2 || !!sd.home?.bridge || (sd.shards?.total || 0) > 40 || ((st.sessions || 0) >= 2 && (st.pets || 0) >= 5) || (sd.magic?.casts || 0) >= 3;
      if (grown) { d.ch = CHAPTERS.length - 1; d.old = true; }
    }
    this.all = e2e || d.ch >= CHAPTERS.length - 1;
    this.t = 0; this.pending = d.news.slice();
    this.pill = el('button', { class: 'hud-journey', 'aria-label': 'Your journey: what to try next', onclick: () => this.open() },
      el('span', { class: 'jy-ico', 'aria-hidden': 'true' }, '🧭'), this.pillTxt = el('span', { class: 'jy-txt' }, ''));
    game.ui.root.append(this.pill);
    this.apply(); this.paint();
  }
  get chapter() { return CHAPTERS[Math.min(this.d.ch, CHAPTERS.length - 1)]; }
  /** Is this feature open yet? Unknown keys are always open. */
  has(f) { if (this.all) return true; const c = FEATURE_CH[f]; return c == null || this.d.ch >= c; }
  goalDone(G) { if (this.d.done[G.id]) return true; let ok = false; try { ok = !!G.test(this.g, this); } catch { ok = false; } if (ok) this.d.done[G.id] = 1; return ok; }
  progress() { const C = this.chapter; const n = C.goals.filter((G) => this.goalDone(G)).length; return { n, of: C.goals.length }; }

  update(dt) {
    const g = this.g;
    this.t += dt; if (this.t < 1) return; this.t = 0;
    if (g.scene !== 'game') { this.pill.classList.add('hidden'); return; }
    if (g.home?.visiting) this.d.flags.home = 1;
    if (!this.all && g.world.characters.length && !g.hatch) {
      const C = this.chapter, before = C.goals.filter((G) => this.d.done[G.id]).length;
      const { n, of } = this.progress();
      if (n > before && n < of) { try { g.audio.sfx('tap'); } catch { /* */ } this.pill.classList.remove('jy-ping'); void this.pill.offsetWidth; this.pill.classList.add('jy-ping'); }
      if (of && n >= of) this.advance();
    }
    this.apply(); this.paint(); this.announce();
  }
  advance() {
    const g = this.g, C = this.chapter;
    if (C.reward) { try { g.shards?.add?.(C.reward, 'journey'); } catch { /* */ } }
    this.d.ch++; const N = this.chapter;
    if (this.d.ch >= CHAPTERS.length - 1) this.all = true;
    for (const f of N.opens) if (f.startsWith('tab:')) this.d.seen[f] = 0;   // 0 = new, not yet opened
    this.d.news.push(N.id); this.pending.push(N.id);
    try { g.audio.sfx('chime'); } catch { /* */ }
    try { g.ui.toast(`${C.icon} “${C.name}” complete!${C.reward ? ` +${C.reward} ✦` : ''}`, { icon: '🧭', ms: 3400 }); } catch { /* */ }
    try { g.ui.sparkles(this.pill, 16); } catch { /* */ }
    g.save.markDirty?.();
  }
  /** Tell the player what just opened: the Guide Witch if she's around, otherwise a toast. */
  announce() {
    const g = this.g; if (!this.pending.length) return;
    if (g.ui.modalOpen || g.games?.busy?.() || g.battle?.active || g.arena?.duel || g.summon?.S) return;
    const id = this.pending[0], C = CHAPTERS.find((x) => x.id === id);
    const G = g.guide, lines = NEWS[id];
    const done = () => { this.pending.shift(); this.d.news = this.d.news.filter((x) => x !== id); g.save.markDirty?.(); };
    if (G?.enabled && lines) {
      if (G.cur || G.on || !G.done || G.silent?.()) { if ((this.waitT = (this.waitT || 0) + 1) < 40) return; }
      else { this.waitT = 0; done(); G.startBeat({ id: 'journey-' + id, kind: 'story', lines: lines.map((l) => ({ ...l })) }); return; }
    }
    this.waitT = 0; done();
    const tabs = C.opens.filter((f) => f.startsWith('tab:')).map((f) => { const b = tabOf(g, f.slice(4)); return b && !b.classList.contains('soon') ? b.querySelector('.pm-lbl')?.textContent : null; }).filter(Boolean);
    g.ui.toast(`${C.icon} New: ${C.name}${tabs.length ? ` — ${tabs.join(', ')} opened` : ''}`, { icon: '🧭', ms: 4200 });
  }
  /** Show or hide the bits of UI that belong to later chapters. */
  apply() {
    const g = this.g;
    for (const [f, sel] of Object.entries(HUD)) document.querySelectorAll(sel).forEach((n) => n.classList.toggle('jy-hide', !this.has(f)));
    const bar = g.pocketMenu?.bar; if (!bar) return;
    for (const b of bar.children) {
      const f = 'tab:' + b.dataset.tab, open = this.has(f);
      b.classList.toggle('jy-hide', !open);
      b.classList.toggle('jy-new', open && this.d.seen[f] === 0);
    }
  }
  /** A tab was opened: it's not "new" any more. */
  opened(id) { if (this.d.seen['tab:' + id] === 0) { this.d.seen['tab:' + id] = 1; this.g.save.markDirty?.(); this.apply(); } }
  paint() {
    const g = this.g, C = this.chapter, P = this.pill;
    P.classList.toggle('hidden', g.scene !== 'game' || !g.world.characters.length || !!g.hatch || this.d.hide === true);
    if (this.all) { P.classList.add('jy-free'); this.pillTxt.textContent = ''; P.title = 'Ideas for things to try'; return; }
    P.classList.remove('jy-free');
    const { n, of } = this.progress();
    this.pillTxt.textContent = `${n}/${of}`; P.title = `${C.name}: ${n} of ${of}`;
  }
  /** The journal: this chapter's goals with how-to hints, what's coming, and chapters already done. */
  open() {
    const g = this.g, C = this.chapter, here = this.d.ch;
    try { g.audio.sfx('open'); } catch { /* */ }
    const goTab = (id) => { g.ui.closeTopModal?.(); g.after(0.15, () => g.pocketMenu?.show(id)); };
    const goals = C.goals.map((G) => { const ok = this.goalDone(G);
      return el('li', { class: 'jy-goal' + (ok ? ' ok' : '') }, el('span', { class: 'jy-tick', 'aria-hidden': 'true' }, ok ? '✓' : '○'),
        el('div', {}, el('b', {}, G.text), ok ? null : el('small', {}, G.how)),
        !ok && G.tab && this.has('tab:' + G.tab) ? el('button', { class: 'pm-chip mint jy-go', onclick: () => goTab(G.tab) }, 'Show me') : null); });
    const next = CHAPTERS[here + 1];
    const ideas = (C.ideas || []).map((I) => { let ok = false; try { ok = !!I.done(g); } catch { /* */ }
      return el('li', { class: 'jy-goal' + (ok ? ' ok' : '') }, el('span', { class: 'jy-tick', 'aria-hidden': 'true' }, ok ? '✓' : '✧'), el('div', {}, el('b', {}, I.text), el('small', {}, I.how))); });
    const past = CHAPTERS.slice(0, this.all ? CHAPTERS.length - 1 : here);
    const body = el('div', { class: 'jy' },
      el('p', { class: 'jy-ch' }, el('span', { class: 'jy-big', 'aria-hidden': 'true' }, C.icon), el('span', {}, el('small', {}, this.all ? 'Free play' : `Chapter ${here + 1}`), el('b', {}, C.name))),
      el('p', { class: 'jy-blurb' }, C.blurb),
      goals.length ? el('ul', { class: 'jy-goals' }, ...goals) : null,
      ideas.length ? el('ul', { class: 'jy-goals' }, ...ideas) : null,
      !this.all && C.reward ? el('p', { class: 'jy-reward' }, `Finish this chapter for ${C.reward} ✦${next ? ` and to open: ${this.opensText(next)}` : ''}`) : null,
      next && !this.all ? el('p', { class: 'jy-next' }, `Next: ${next.icon} ${next.name}`) : null,
      past.length ? el('div', { class: 'jy-past' }, el('small', {}, 'Done'), ...past.map((x) => el('span', { class: 'jy-chip' }, `${x.icon} ${x.name}`))) : null,
      el('p', { class: 'pm-hint' }, 'No rush and no timers. Everything here happens at your own pace. ✨'));
    g.ui.modal('Your journey', body, { icon: '🧭' });
  }
  opensText(C) {
    const names = { 'tab:spawn': '🎁 Spawn', 'tab:do': '✨ Do', 'tab:book': '📖 Book', 'tab:games': '🎮 Games', 'tab:style': '🎨 Style', 'tab:shop': '🛍️ Shop', 'tab:mix': '🧪 Mix', 'tab:friends': '👭 Friends', 'tab:magic': '🪄 Magic', 'tab:portal': '🌀 Portal', photo: '📷 photos', mail: '📮 mail', cozy: 'cosiness', map: '🗺️ map', visitors: 'visitors', fourth: 'surprises' };
    return C.opens.map((f) => names[f]).filter(Boolean).join(', ');
  }
}
