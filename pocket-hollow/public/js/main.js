// Pocket Hollow — game orchestrator: scenes (wake → intro → menu → game), loop, input, settings.
import { Renderer, nightness } from './render.js';
import { Particles } from './particles.js';
import { AudioEngine } from './audio.js';
import { World, makeCharacterData, WALK, walkRegion } from './world.js';
import { FRIEND_SPECIES, FAMILIAR_SPECIES } from './character-art.js';
import { SpeechSystem } from './speech.js';
import { UI, el } from './ui.js';
import { SaveManager, loadSettings, saveSettings } from './save.js';
import { Transitions } from './transitions.js';
import { Menu, season } from './menu.js';
import { rand, pick, clamp, chance, ease } from './util.js';
import { drawEgg } from './art2d.js';
import { Brain, ensureBrainData, moodEmoji, traitTags } from './brain.js';
import { ChatSystem } from './chat.js';
import { lineFor, ensureDialogueData } from './dialogue.js';
import { loadPacks } from './dialogue-packs.js';
import { SmartMode } from './ai/smart.js';
import { ensureMemory, remember, applyTimeAway, pickCallback, markCallbackUsed } from './memory.js';
import { timeAgoText } from './util.js';
import { installItems } from './item-play.js';
import { Social, relation, friendLabel } from './social.js';
import { Selection } from './select.js';
import { Guide } from './guide/guide.js';
import { Living } from './living.js';
import { Interact } from './interact.js';
import { Uses } from './uses.js';
import { Pets } from './pets.js';
import { Goals } from './goals.js';
import { PocketMenu } from './pocket-menu.js';
import { Style } from './style.js';
import { Shards } from './shards.js';
import { Home } from './home.js';
import { Depth } from './depth.js';
import { Minigames } from './minigames.js';
import { GameShelf } from './games/shelf.js';
import { Friends, HOLLOW_MAX } from './friends.js';
import { Isles } from './isles/isles.js';
import { Hobbies } from './hobbies/hobbies.js';
import { IdleLife } from './life/idle.js';
import { Progress } from './life/progress.js';
import { Visitors } from './life/visitors.js';
import { Potions } from './life/potions.js';
import { BigTree } from './life/bigtree.js';
import { FourthWall } from './life/fourthwall.js';
import { Journey } from './life/journey.js';
import { Arena } from './isles/arena.js';
import { Summoning } from './isles/summon.js';
import { Battle } from './battle/battle.js';
import { Market } from './life/market.js';
import { Growth } from './life/growth.js';
import { Magic } from './magic/magic.js';

const params = new URLSearchParams(location.search);

class Game {
  constructor() {
    this.sessionStart = Date.now();
    this.canvas = document.getElementById('game');
    this.settings = loadSettings();
    this.renderer = new Renderer(this.canvas);
    this.particles = new Particles(this.renderer);
    this.audio = new AudioEngine();
    this.world = new World({ renderer: this.renderer, particles: this.particles, audio: this.audio });
    this.world.game = this;
    this.ui = new UI(this);
    this.speech = new SpeechSystem(this);
    this.save = new SaveManager();
    this.transitions = new Transitions();
    this.timers = [];
    this.scene = 'boot';
    this.time = 0;
    this.aiAvailable = false;
    this.busy = false;
    // Each launch the menu picks a random time of day and weather.
    this.menuDayT = params.has('t') ? Number(params.get('t')) : rand(0, 1);
    const wx = { winter: ['clear', 'snow', 'snow', 'mist'], spring: ['clear', 'petals', 'petals', 'rain'], summer: ['clear', 'clear', 'petals', 'rain'], autumn: ['clear', 'leaves', 'leaves', 'rain', 'mist'] }[season().key] || ['clear'];
    this.weather = params.get('weather') || pick(wx);
    this.dayT = this.menuDayT;

    this.save.load();
    this.awaySince = this.save.data.lastSeen || 0;   // captured before this session writes anything
    this.save.getLiveState = () => this.liveState();
    this.populateWorld();
    this.menu = new Menu(this);
    this.buildChrome();
    this.chat = new ChatSystem(this);
    this.smart = new SmartMode(this);
    window.addEventListener('ph-gpu', (e) => { try { this.onGpu(e.detail); } catch (err) { console.warn('gpu', err); } });
    try { installItems(this); } catch (e) { console.error('items', e); }
    this.social = new Social(this);
    this.friendLabel = friendLabel; this.relation = relation;
    this.hints = { update() {}, hide() {} };   // the Guide Witch (guide/guide.js) took over hints
    try { this.living = new Living(this); } catch (e) { console.error('living', e); }
    try { this.interact = new Interact(this); } catch (e) { console.error('interact', e); }
    try { new Uses(this); } catch (e) { console.error('uses', e); }
    try { new Pets(this); } catch (e) { console.error('pets', e); }
    try { this.goals = new Goals(this); } catch (e) { console.error('goals', e); }
    try { new Style(this); } catch (e) { console.error('style', e); }
    try { new Shards(this); } catch (e) { console.error('shards', e); }
    try { new Home(this); } catch (e) { console.error('home', e); }
    try { new Depth(this); } catch (e) { console.error('depth', e); }
    try { new Minigames(this); } catch (e) { console.error('minigames', e); }
    try { new GameShelf(this); } catch (e) { console.error('games', e); }
    try { this.select = new Selection(this); } catch (e) { console.error('select', e); }
    try { new Guide(this); } catch (e) { console.error('guide', e); }
    try { new Magic(this); } catch (e) { console.error('magic', e); }
    try { new Friends(this); } catch (e) { console.error('friends', e); }
    try { new Isles(this); const pd = this.onDrawOverlay; this.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.isles?.draw(ctx); } catch (e) { console.warn(e); } }; } catch (e) { console.error('isles', e); }
    try { new Arena(this); } catch (e) { console.error('arena', e); }
    try { new Summoning(this); } catch (e) { console.error('summon', e); }
    try { new Hobbies(this); } catch (e) { console.error('hobbies', e); }
    try { new IdleLife(this); } catch (e) { console.error('life', e); }
    try { new Progress(this); } catch (e) { console.error('progress', e); }
    try { new Visitors(this); } catch (e) { console.error('visitors', e); }
    try { new Potions(this); } catch (e) { console.error('potions', e); }
    try { new BigTree(this); } catch (e) { console.error('big tree', e); }
    try { new FourthWall(this); } catch (e) { console.error('fourth wall', e); }
    try { new Battle(this); } catch (e) { console.error('battle', e); }
    try { new Market(this); } catch (e) { console.error('market', e); }
    try { new Growth(this); } catch (e) { console.error('growth', e); }
    try { new PocketMenu(this); } catch (e) { console.error('pocket menu', e); }
    try { new Journey(this); } catch (e) { console.error('journey', e); }
    this.applySettings();
    this.bindInput();
    this.fps = { acc: 0, frames: 0, low: 0 };
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
    // the big dialogue library arrives a pack at a time once the hollow is up (never blocks anything)
    setTimeout(() => loadPacks().then((n) => { this.packLines = n; }).catch((e) => console.warn('packs', e)), 1200);
    // Smart Mode (opt-in): if it was left on and the model is cached, wake it once the game has settled
    setTimeout(() => { this.smart.init({ auto: true }).catch((e) => console.info('smart mode', e?.message || e)); }, 2500);
    // the hosted web version is static (no AI proxy): skip the check so nothing 404s; saves stay in this browser
    this.staticHost = !!document.querySelector('meta[name="ph-static"]');
    if (!this.staticHost) fetch('/api/status').then((r) => r.json()).then((j) => { this.aiAvailable = !!j.ai; }).catch(() => {});
    try { navigator.storage?.persist?.().catch(() => {}); } catch { /* ask the browser not to clear saves when space is low */ }
    this.enterWake();
    if (params.get('scene') === 'game') this.debugEnterGame();
    window.__phBooted = true;
    window.__phOnRuntimeError = (e) => {
      console.warn('[runtime]', e);
      // one gentle note per minute, never a crash
      if (this.scene === 'game' && (!this.lastErrToast || Date.now() - this.lastErrToast > 60000)) { this.lastErrToast = Date.now(); try { this.ui.toast('Something wobbled, but everyone is fine 🌿', { icon: '🍃' }); } catch { /* */ } }
    };
  }

  /** Test/dev shortcut: ?scene=game[&cam=closeup] jumps straight into the garden. */
  debugEnterGame() {
    this.wakeEl.classList.add('hidden');
    if (!this.world.characters.length) { this.world.egg = null; this.world.addCharacter(makeCharacterData()); }
    for (const c of this.world.characters) { c.forcedSleep = false; c.anim.sleeping = false; c.x = 0; c.y = 0.1; }
    this.scene = 'game'; this.dayT = this.clockDayT();
    this.renderer.setCamera(params.get('cam') || 'game');
    this.hud.classList.remove('hidden');
    this.chat.show(true);
  }

  // ---------- world population ----------
  populateWorld() {
    this.world.clearCharacters();
    const chars = this.save.data.characters || [];
    for (const d of chars) this.world.addCharacter(d);
    // time passed while the hollow was closed (only once per page load)
    if (!this.awayApplied) {
      this.awayApplied = true;
      const away = this.awaySince ? Date.now() - this.awaySince : 0;
      for (const c of this.world.characters) { try { applyTimeAway(c, away); } catch (e) { console.warn(e); } }
    }
    this.world.egg = chars.length ? null : this.makeEgg();
  }
  attachBrain(c) { ensureBrainData(c.data); ensureDialogueData(c); ensureMemory(c.data); c.brain = new Brain(c, this); }
  makeEgg() { return { kind: 'egg', x: 0, y: 0.05, t: 0, wobble: 0, glow: 0, crack: 0, awake: false }; }
  liveState() {
    return { characters: this.world.characters.map((c) => { c.data.pos = { x: +c.x.toFixed(3), y: +c.y.toFixed(3) }; return c.data; }) };
  }

  // ---------- chrome (persistent bits) ----------
  buildChrome() {
    // the corner speaker opens a little volume popover (music, sounds, mute); it stays in sync with Settings
    const vol = (label, key) => {
      const out = el('span', { class: 'vol-val' });
      const inp = el('input', { type: 'range', min: '0', max: '1', step: '0.05', 'aria-label': label, oninput: () => { this.setSetting(key, Number(inp.value)); if (this.settings.muted && Number(inp.value) > 0) this.setSetting('muted', false); out.textContent = Math.round(inp.value * 100) + '%'; }, onchange: () => this.audio.sfx('tap') });
      return { row: el('label', { class: 'vol-row' }, el('span', {}, label), inp, out), sync: () => { inp.value = this.settings[key]; out.textContent = Math.round(this.settings[key] * 100) + '%'; } };
    };
    const vm = vol('🎵 Music', 'music'), vs = vol('🔔 Sounds', 'sfx');
    this.volMute = el('button', { class: 'pm-chip', onclick: () => { this.setSetting('muted', !this.settings.muted); this.audio.sfx('tap'); } });
    this.volPop = el('div', { class: 'vol-pop hidden', role: 'dialog', 'aria-label': 'Volume' }, vm.row, vs.row, this.volMute);
    this.volSync = () => { vm.sync(); vs.sync(); this.volMute.textContent = this.settings.muted ? '🔇 Unmute' : '🔊 Mute everything'; };
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) this.volPop.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.muteBtn = el('button', { class: 'icon-btn corner-mute', 'aria-label': 'Volume', 'aria-haspopup': 'dialog', onclick: () => { const open = this.volPop.classList.toggle('hidden') === false; this.muteBtn.setAttribute('aria-expanded', String(open)); if (open) this.volSync(); this.audio.sfx('tap'); } }, '🔊');
    document.addEventListener('pointerdown', (e) => { if (!this.volPop.classList.contains('hidden') && !this.volPop.contains(e.target) && e.target !== this.muteBtn) this.volPop.classList.add('hidden'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.volPop.classList.add('hidden'); });
    this.hud = el('div', { id: 'hud', class: 'hidden' },
      el('button', { class: 'icon-btn hud-menu', 'aria-label': 'Back to the menu', onclick: () => this.backToMenu() }, '☰'),
      el('button', { class: 'icon-btn hud-photo', 'aria-label': 'Photo mode', onclick: () => this.styleSys?.openPhoto() }, '📷'),
      this.statusEl = el('button', { class: 'status-pill', 'aria-expanded': 'false', onclick: () => this.toggleStatus() }),
      this.tummyEl = el('div', { class: 'tummy-row', role: 'group', 'aria-label': 'Tummies' }),
      this.statusCard = el('div', { class: 'status-card hidden', role: 'region', 'aria-label': 'How your friend is doing' }));
    this.wakeEl = el('button', { id: 'wake', class: 'wake-screen hidden', 'aria-label': 'Tap to wake up the hollow', onclick: () => this.wake() },
      el('span', { class: 'wake-text' }, 'Tap to wake up the hollow'), el('span', { class: 'wake-sub' }, '🎧 cozier with sound on'));
    this.introEl = el('div', { id: 'intro', class: 'hidden' },
      el('div', { class: 'intro-title', 'aria-hidden': 'true' }, ...[...'Pocket Hollow'].map((c, i) => el('span', { style: { '--i': i } }, c === ' ' ? ' ' : c))),
      el('button', { class: 'pill pill-ghost skip', onclick: () => this.finishIntro() }, 'Skip ›'));
    this.ui.root.append(this.hud, this.wakeEl, this.introEl, this.muteBtn, this.volPop);
  }

  // ---------- status HUD ----------
  focusChar() { return this.world.characters.find((c) => c.id === this.focusId) || this.world.characters[0]; }
  toggleStatus() { const open = this.statusCard.classList.toggle('hidden') === false; this.statusEl.setAttribute('aria-expanded', String(open)); this.audio.sfx(open ? 'open' : 'close'); this.renderStatus(true); }
  renderStatus(force) {
    const c = this.focusChar();
    if (!c || !c.brain) { this.statusEl.classList.add('hidden'); return; }
    this.statusEl.classList.remove('hidden');
    const b = c.brain, m = b.mood;
    const txt = `${c.name} · ${moodEmoji(m)} ${m}`;
    if (this.statusEl.textContent !== txt) this.statusEl.textContent = txt;
    this.renderTummies();
    if (this.statusCard.classList.contains('hidden') && !force) return;
    const s = c.data.stats;
    const bar = (label, v, cls) => el('div', { class: 'bar-row' }, el('span', {}, label), el('div', { class: 'bar ' + cls, role: 'meter', 'aria-valuenow': Math.round(v), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }, el('i', { style: { width: Math.round(v) + '%' } })));
    this.statusCard.replaceChildren(
      el('div', { class: 'sc-head' }, el('b', {}, c.name), el('span', { class: 'chip' }, b.bond.label)),
      bar('Mood', s.mood, 'mint'), bar('Energy', s.energy, 'butter'), bar('Tummy', 100 - s.hunger, 'peach'), bar('Bond', s.bond, 'rose'),
      el('div', { class: 'chips' }, ...traitTags(c.data.traits).map((t) => el('span', { class: 'chip' }, t)), el('span', { class: 'chip' }, 'doing: ' + (c.anim.sleeping ? 'sleeping' : b.state))));
  }

  /** One little tummy meter per friend (top of the screen). Hungry friends never get hurt, just a bit sad,
   *  so the meter glows and a 🍎 button appears to feed them. */
  renderTummies() {
    const cs = this.world.characters.filter((c) => c.brain);
    const key = cs.map((c) => `${c.id}:${Math.round((100 - c.brain.s.hunger) / 10)}:${c.anim.sleeping ? 1 : 0}`).join('|') + '|' + this.focusId;
    if (key === this.tummyKey) return; this.tummyKey = key;
    const hungry = (c) => c.brain.s.hunger > 62;
    this.tummyEl.replaceChildren(...cs.map((c) => {
      const full = 100 - c.brain.s.hunger, lvl = full > 66 ? 'full' : full > 38 ? 'ok' : 'low';
      return el('button', { class: `tummy ${lvl}` + (c.id === this.focusId ? ' focus' : ''), title: `${c.name}'s tummy`, 'aria-label': `${c.name}'s tummy: ${lvl === 'full' ? 'full' : lvl === 'ok' ? 'a little peckish' : 'hungry'}${hungry(c) ? '. Tap to feed' : ''}`,
        onclick: () => { this.focusId = c.id; if (hungry(c)) this.feed(c); else { this.audio.sfx('tap'); c.emote(full > 66 ? '♥' : '…'); } this.tummyKey = ''; this.renderStatus(true); } },
        el('span', { class: 'tummy-ico', 'aria-hidden': 'true' }, hungry(c) ? '🍎' : full > 66 ? '😋' : '🍽️'),
        el('span', { class: 'tummy-name' }, c.name),
        el('span', { class: 'tummy-bar', 'aria-hidden': 'true' }, el('i', { style: { width: Math.round(full) + '%' } })));
    }));
  }
  /** Tapping a hungry friend's tummy: a snack pops up right beside her and she tucks in. */
  async feed(c) {
    if (this.feedBusy) return; this.feedBusy = true; setTimeout(() => { this.feedBusy = false; }, 1500);
    const fav = c.data.likes && Object.entries(c.data.likes).filter(([n, v]) => v > 0.3).map(([n]) => n);
    const name = (fav?.length && Math.random() < 0.5 ? pick(fav) : null) || pick(['cookie', 'apple', 'cupcake', 'strawberry', 'muffin', 'pear', 'honey toast', 'blueberry pie', 'rice ball', 'pancake']);
    try {
      const { resolveItem } = await import('./catalogue.js');
      let r = await resolveItem(name); if (!r || r.status !== 'ok' || !r.spec?.tags?.edible) r = await resolveItem('cookie');
      if (r?.status !== 'ok' || !this.world.characters.includes(c)) return;
      const [it] = this.items.spawn(r.spec, 1, { x: c.x + (c.facing || 1) * 0.09, y: c.y + 0.05 });
      if (!it) return;
      it.vz = 0.5;
      if (c.anim.sleeping) c.brain.wake();
      c.using && this.uses?.stop(c);
      this.after(0.5, () => { if (!it.dead) c.brain.set('eat', 12, it); });
      c.emote('!'); this.audio.sfx('pop', { pitch: 1.2 });
      this.save.data.stats.fed = (this.save.data.stats.fed || 0) + 1;
    } catch (e) { console.warn('feed', e); }
  }

  // ---------- settings ----------
  setSetting(k, v) { this.settings[k] = v; saveSettings(this.settings); this.applySettings(); }
  applySettings() {
    const s = this.settings, root = document.documentElement;
    this.audio.calm = !!s.calm; WALK.pace = s.calm ? 0.85 : 1;
    this.audio.setVolumes({ music: s.music, sfx: s.sfx });
    this.audio.setMuted(s.muted);
    root.style.setProperty('--text-scale', s.textSize);
    root.dataset.reducedMotion = String(!!s.reducedMotion);
    root.dataset.palette = s.cbPalette ? 'cb' : 'default';
    this.renderer.setLowFx(!!s.lowFx || this.fpsLow);
    this.particles.setLow(!!s.lowFx || this.fpsLow);
    if (this.items) this.items.cap = s.lowFx || this.fpsLow ? 24 : 40;
    this.particles.reduced = !!s.reducedMotion;
    this.muteBtn.textContent = s.muted ? '🔇' : '🔊';
    this.muteBtn.setAttribute('aria-label', s.muted ? 'Volume (muted)' : 'Volume');
    if (this.volPop && !this.volPop.classList.contains('hidden')) this.volSync?.();
    this.muteBtn.setAttribute('aria-pressed', String(!!s.muted));
  }

  // ---------- timers ----------
  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  runTimers(dt) {
    if (!this.timers.length) return;
    const due = [];
    for (const t of this.timers) { t.t -= dt; if (t.t <= 0) due.push(t); }
    if (due.length) { this.timers = this.timers.filter((t) => t.t > 0); for (const t of due) { try { t.fn(); } catch (e) { console.error(e); } } }
  }

  // ---------- scenes ----------
  enterWake() {
    this.scene = 'wake';
    this.renderer.setCamera('wake');
    const c = this.world.characters[0];
    if (c) { c.x = 0; c.y = 0.05; c.forcedSleep = true; }
    for (const o of this.world.characters.slice(1)) o.forcedSleep = true;
    if (this.world.egg) { this.world.egg.awake = false; this.world.egg.x = 0; this.world.egg.y = 0.05; }
    this.wakeEl.classList.remove('hidden');
    setTimeout(() => this.wakeEl.focus({ preventScroll: true }), 100);
  }
  wake() {
    if (this.scene !== 'wake') return;
    this.scene = 'waking';
    this.audio.unlock();
    this.applySettings();
    this.audio.sfx('wake');
    this.audio.playMusic('menu', 3);
    this.updateAmbience();
    this.wakeEl.classList.add('fade');
    setTimeout(() => this.wakeEl.classList.add('hidden'), 700);
    const cs = this.world.characters;
    cs.forEach((c, i) => this.after(0.15 + i * 0.25, () => { c.forcedSleep = false; c.anim.sleeping = false; c.setEmotion('surprised', 0.9); c.jump(0.5); c.emote('!'); this.particles.burst('sparkle', c.x, c.y, 0.15, 8, { color: '#ffe39b' }); }));
    if (this.world.egg) { const e = this.world.egg; e.awake = true; e.wobble = 1; e.glow = 1; this.particles.burst('sparkle', e.x, e.y, 0.1, 10, { color: '#ffe39b' }); this.audio.sfx('squeak'); }
    this.after(1.4, () => {
      if (!this.save.data.introSeen && !params.has('nointro')) this.transitions.run('iris', () => this.startIntro());
      else {
        let after = ''; try { after = sessionStorage.getItem('ph.after') || ''; sessionStorage.removeItem('ph.after'); } catch { /* fine */ }
        this.transitions.run('iris', () => { this.enterMenu(); if (after === 'play') this.after(0.5, () => this.play()); });
      }
    });
  }
  startIntro() {
    this.scene = 'intro'; this.introT = 0; this.introCues = {};
    this.menu.hide(); this.hud.classList.add('hidden');
    this.introEl.classList.remove('hidden', 'show-title');
    setTimeout(() => this.introEl.querySelector('.skip').focus({ preventScroll: true }), 100);
  }
  finishIntro() {
    if (this.scene !== 'intro' || this.transitions.busy) return;
    this.save.data.introSeen = true; this.save.write(true);
    this.transitions.run('iris', () => { this.introEl.classList.add('hidden'); this.enterMenu(); });
  }
  replayIntro() {
    while (this.ui.closeTopModal());
    this.transitions.run('petals', () => this.startIntro());
  }
  enterMenu() {
    this.scene = 'menu';
    this.dayT = this.menuDayT;
    this.renderer.setCamera('menu');
    this.renderer.resetOrbit();
    this.hud.classList.add('hidden');
    this.chat.show(false);
    this.renderer.setFocus(0, 0, false);
    this.speech.clear();
    for (const c of this.world.characters) { c.forcedSleep = false; c.anim.sleeping = false; }
    this.menu.show();
    this.audio.playMusic('menu', 3);
    this.updateAmbience();
    this.busy = false;
  }
  play() {
    if (this.scene !== 'menu' || this.busy) return;
    this.busy = true;
    this.audio.sfx('play');
    for (const c of this.world.characters) { c.cheer(); }
    if (this.world.egg) { this.world.egg.wobble = 1; }
    this.menu.floatAway();
    this.speech.clear();
    this.renderer.setCamera('game', 2.1);
    this.audio.playMusic(nightness(this.clockDayT()) > 0.6 ? 'night' : 'game', 3.5);
    this.after(2.1, () => { this.menu.hide(); this.enterGame(); });
  }
  enterGame() {
    this.scene = 'game';
    this.busy = false;
    this.hud.classList.remove('hidden');
    this.updateAmbience();
    this.chat.show(true);
    if (!this.world.characters.length) { if (this.guide) this.guide.maybeStory(() => this.startHatch()); else this.startHatch(); return; }
    const c = this.world.characters[0];
    c.brain?.set('idle', 6);
    c.moveTo(0, 0.32, 0.32);
    this.chat.show(true);
    this.waitArrive(c, () => {
      c.facing = 1; c.lookAt(...this.chat.cameraSpot(c), 2); c.jump(0.45);
      const away = this.awaySince ? Date.now() - this.awaySince : 0;
      const env = this.chat.env(c, { timeAgo: away > 30 * 60 * 1000 ? timeAgoText(away) : null });
      const r = lineFor(c, env.timeAgo && !this.greetedThisSession ? 'welcome_back' : 'greeting', { ...env, noExtras: true });
      this.chat.say(c, r.text, 'happy');
      // after a long absence, she brings up something she remembered while you were gone
      if (env.timeAgo && !this.greetedThisSession) {
        const mem = pickCallback(c, this.save.data.player.facts);
        if (mem) this.after(4.2, () => { if (this.scene !== 'game') return; const r2 = lineFor(c, 'callbacks', { ...this.chat.env(c), memoryFact: mem, noExtras: true }); if (r2?.text) { this.chat.say(c, r2.text, 'love'); markCallbackUsed(c, mem); } });
      }
      this.greetedThisSession = true;
    });
    this.save.data.stats.sessions++;
  }
  /** Pause the 3D drawing for a moment (e.g. while a phone's graphics chip loads a model), with a calm note on screen. */
  holdRender(on, text = '', { cancel = null } = {}) {
    this.renderer.hold = !!on;
    let n = document.querySelector('.gpu-rest');
    if (!on) { if (n && !this.renderer.lost) n.remove(); return; }
    if (!n) { n = el('div', { class: 'gpu-rest', role: 'status' }); document.body.append(n); }
    if (n.dataset.text === text && !!n.querySelector('button') === !!cancel) return;
    n.dataset.text = text;
    n.replaceChildren(...[el('div', { class: 'gpu-moon', 'aria-hidden': 'true' }, '🌙'), el('p', {}, text),
      cancel && el('button', { class: 'pill pill-butter', onclick: cancel }, '⏸️ Not now, keep playing')].filter(Boolean));
  }
  /** The browser reset the graphics. Wait for them to come back; offer a reload if they don't. Nothing is lost: the save is written first. */
  onGpu(kind) {
    if (kind === 'lost') {
      try { this.save.write(true); } catch { /* */ }
      const blamed = this.smart?.onGpuLost?.();
      this.holdRender(true, blamed ? 'The graphics got a bit overwhelmed by the Smart Mode model, so the model is taking a nap. One moment…' : 'The graphics are taking a tiny nap. One moment…');
      clearTimeout(this.gpuT);
      this.gpuT = setTimeout(() => {
        if (!this.renderer.lost) return;
        try { this.renderer.gl.forceContextRestore?.(); } catch { /* */ }
        setTimeout(() => {
          if (!this.renderer.lost) return;
          const n = document.querySelector('.gpu-rest');
          n?.append(el('button', { class: 'pill pill-mint', onclick: () => { try { this.save.write(true); } catch { /* */ } location.reload(); } }, '🔄 Wake the hollow up again'));
        }, 3000);
      }, 3000);
    } else if (kind === 'restored') {
      clearTimeout(this.gpuT);
      this.renderer.hold = false;
      document.querySelector('.gpu-rest')?.remove();
      this.ui?.toast('The hollow is back 🌙', { icon: '✨' });
    }
  }
  waitArrive(c, fn, max = 4) {
    let t = 0;
    const tick = () => { if (c.arrived() || t > max) fn(); else { t += 0.1; this.after(0.1, tick); } };
    tick();
  }
  backToMenu() {
    if (this.scene !== 'game' || this.transitions.busy) return;
    this.save.write(true);
    this.transitions.run('petals', () => this.enterMenu(), { dur: 0.8 });
  }
  async newGame() {
    if (this.busy) return;
    if (this.save.hasSave()) {
      let ans = await this.ui.confirm('Start a new hollow?', 'Are you sure? Your friends will miss you! Starting fresh lets them drift off to a faraway garden.', [
        { label: '💾 Export save first', value: 'export', cls: 'pill-mint' }, { label: 'Start fresh', value: 'yes', cls: 'pill-rose' }, { label: 'Never mind', value: null, cls: 'pill-cream' }]);
      if (ans === 'export') {
        this.save.exportFile();
        ans = await this.ui.confirm('Saved! Start fresh now?', 'Your save file is downloading. You can import it again from Settings any time.', [{ label: 'Start fresh', value: 'yes', cls: 'pill-rose' }, { label: 'Never mind', value: null, cls: 'pill-cream' }], '💾');
      }
      if (ans !== 'yes') return;
    }
    // Every system (home island, islands, shop, levels…) holds on to the old save and has already built its
    // scenery, so the only truly clean start is a fresh page: wipe, reload, then go straight into the new game.
    this.save.reset();
    this.freshReload('play');
  }
  freshReload(then = '') {
    try { if (then) sessionStorage.setItem('ph.after', then); } catch { /* fine */ }
    this.reloading = true;
    this.transitions.run('petals', () => { try { location.reload(); } catch { this.populateWorld(); this.menu.refresh(); } });
  }
  deleteSave() { this.save.deleteAll(); this.freshReload(); }
  async importSave(file) { await this.save.importFile(file); this.save.write?.(true); this.freshReload(); }

  // ---------- hatching a new friend ----------
  startHatch() {
    const e = this.world.egg || (this.world.egg = this.makeEgg());
    e.x = 0; e.y = 0.15; e.awake = true;
    this.hatch = { t: 0, popped: false };
  }
  updateHatch(dt) {
    const H = this.hatch; if (!H) return;
    const e = this.world.egg; H.t += dt;
    if (!e) { this.hatch = null; return; }
    if (H.t > 1 && H.t < 3.6) {
      e.crack = clamp((H.t - 1) / 2.4); e.glow = e.crack;
      if (Math.floor(H.t * 2.5) !== Math.floor((H.t - dt) * 2.5)) { e.wobble = 0.6 + e.crack * 0.6; this.audio.sfx('squeak', { pitch: 0.9 + e.crack * 0.5 }); }
    }
    e.wobble = Math.max(0, e.wobble - dt * 1.5);
    if (H.t >= 3.6 && !H.popped) {
      H.popped = true;
      this.world.egg = null;
      const data = makeCharacterData({ extra: this.newCharacterExtras?.() });
      const c = this.world.addCharacter(data);
      c.x = e.x; c.y = e.y; c.scaleIn = 0.2; c.jump(0.7); c.setEmotion('surprised', 1.2);
      this.particles.burst('sparkle', c.x, c.y, 0.1, 22, { color: '#ffe39b', speed: 0.5 });
      this.particles.burst('confetti', c.x, c.y, 0.15, 18, { color: '#ffb3c7', gravity: 1.2, life: 1.8 });
      this.particles.spawn('pop', c.x, c.y, 0.08, { vx: 0, vy: 0, vz: 0, life: 0.6, size: 0.05, color: '#fff1dc' });
      this.audio.sfx('hatch');
      this.renderer.shake = 4;
      this.save.data.created = Date.now();
      this.save.write(true);
      this.after(1.3, () => this.speech.say(c, '…!', 'surprised', { hold: 0.8 }));
      this.after(2.8, () => { c.setEmotion('happy', 2); this.chat.say(c, `oh! hello. i'm ${c.name}. is this… home?`, 'happy'); remember(c, { what: 'hatched', clause: 'i hatched and you were the first thing i saw', kind: 'care', valence: 0.9 }); this.onHatched?.(c); });
      this.after(5, () => { this.hatch = null; });
    }
  }

  // ---------- friends ----------
  /** /adopt [hedgewitch|alchemist|starseer|familiar|<critter>] — a new friend arrives in a sparkle. */
  onAdopt(arg = '') {
    if (this.scene !== 'game' || !this.world.characters.length) return;
    if (this.world.characters.length >= HOLLOW_MAX) { this.ui.toast('The hollow is cozy and full right now 🌿'); return; }
    const a = arg.toLowerCase().replace(/[^a-z]/g, '');
    const aliases = { hedge: 'hedgewitch', herbalist: 'hedgewitch', flower: 'hedgewitch', potion: 'alchemist', alchemy: 'alchemist', star: 'starseer', stars: 'starseer', moon: 'starseer', seer: 'starseer', wizard: 'wizard', boy: 'wizard', mage: 'wizard' };
    const have = new Set(this.world.characters.map((c) => c.look.species));
    let species = FRIEND_SPECIES.includes(a) || FAMILIAR_SPECIES.includes(a) ? a : aliases[a] || (/familiar|pet|critter/.test(a) ? pick(FAMILIAR_SPECIES) : null);
    if (!species) species = pick(FRIEND_SPECIES.filter((s) => !have.has(s))) || pick(FAMILIAR_SPECIES);
    const taken = new Set(this.world.characters.map((c) => c.name));
    const data = makeCharacterData({ species, extra: this.newCharacterExtras?.() });
    for (let i = 0; i < 8 && taken.has(data.name); i++) data.name = makeCharacterData({ species }).name;
    data.pos = { x: rand(-0.4, 0.4), y: rand(-0.3, 0.3) };
    const c = this.world.addCharacter(data);
    this.save.data.stats.adopted = (this.save.data.stats.adopted || 0) + 1;
    this.particles.burst('sparkle', c.x, c.y, 0.2, 18, { color: '#ffe39b' });
    this.audio.sfx('hatch'); c.jump(0.6); c.setEmotion('happy', 2);
    const what = { hedgewitch: 'a hedge-witch', alchemist: 'a little alchemist', starseer: 'a star-seer', wizard: 'a little wizard' }[species] || 'a familiar';
    this.ui.toast(`${c.name}, ${what}, joined the hollow ✨`);
    const host = this.world.characters.find((o) => o !== c);
    // an old resident wanders over to say hello (waits politely if they're busy)
    const tryGreet = (n) => {
      if (!host || !this.world.characters.includes(c) || n > 12) return;
      const ok = !this.social.convo && !host.busyWith && !c.busyWith && !host.anim.sleeping && !c.anim.sleeping && !this.speech.sayingFor(host) && !this.speech.sayingFor(c) && !['eat', 'flee', 'goto', 'stay'].includes(host.brain?.state);
      if (ok) this.social.start(host, c, 'greet'); else this.after(1.5, () => tryGreet(n + 1));
    };
    this.after(4.2, () => tryGreet(0));
    this.after(1.2, () => this.chat.say(c, pick(["hello! is there room for one more?", "oh. it's lovely here.", "hi! i followed the fireflies.", "…hello. i'm " + c.name + "."]), 'happy'));
    this.save.write(true);
  }

  // ---------- easter eggs ----------
  danceParty(dur = 6) { for (const c of this.world.characters) c.dance(dur); this.audio.sfx('giggle'); if (this.world.egg) this.world.egg.wobble = 1.2; }
  secretSurprise() {
    this.ui.toast('The moon winked at you 🌙', { icon: '✨', ms: 3500 });
    this.audio.sfx('hatch');
    for (let i = 0; i < 40; i++) this.after(i * 0.06, () => this.particles.spawn('sparkle', rand(-1.1, 1.1), rand(-0.8, 0.8), rand(1.2, 1.8), { vz: -0.7, vx: 0.15, vy: 0, life: 2.6, size: 0.04, color: pick(['#ffe39b', '#fff1dc', '#ffb3c7', '#9fe3c8']) }));
    for (const c of this.world.characters) { c.lookAt(c.x, c.y - 1, 3); this.after(0.8, () => c.cheer()); }
    if (this.world.egg) this.world.egg.wobble = 1.5;
  }

  // ---------- input ----------
  bindInput() {
    const cv = this.canvas;
    this.pointers = new Map();
    cv.addEventListener('pointerdown', (e) => { try { this.onPointerDown(e); } catch (err) { console.error(err); } });
    cv.addEventListener('wheel', (e) => { if (this.scene !== 'game') return; e.preventDefault(); this.renderer.zoomBy(e.deltaY > 0 ? 1.08 : 1 / 1.08); }, { passive: false });
    cv.addEventListener('dblclick', (e) => { if (this.scene === 'game' && !this.world.characterAt(e.clientX, e.clientY)) this.renderer.resetOrbit(); });
    addEventListener('pointercancel', (e) => { this.pointers.delete(e.pointerId); });
    document.addEventListener('keydown', (e) => {
      if (this.scene !== 'game' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === 'q' || e.key === 'ArrowLeft') { this.renderer.orbitBy(-30); e.preventDefault(); }
      else if (k === 'e' || e.key === 'ArrowRight') { this.renderer.orbitBy(30); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { this.renderer.orbitBy(0, 6); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { this.renderer.orbitBy(0, -6); e.preventDefault(); }
      else if (k === '+' || k === '=') this.renderer.zoomBy(1 / 1.1);
      else if (k === '-') this.renderer.zoomBy(1.1);
      else if (k === 'r') this.renderer.resetOrbit();
      if ('wasd'.includes(k) && k.length === 1 && !e.altKey) { this.panKeys.add(k); e.preventDefault(); }
    });
    this.panKeys = new Set();
    document.addEventListener('keyup', (e) => { this.panKeys.delete(e.key.toLowerCase()); });
    addEventListener('blur', () => this.panKeys.clear());
    cv.addEventListener('pointermove', (e) => { try { this.onPointerMove(e); } catch (err) { console.error(err); } });
    addEventListener('pointerup', (e) => { try { this.onPointerUp?.(e); } catch (err) { console.error(err); } });
    addEventListener('resize', () => this.renderer.resize());
    window.visualViewport?.addEventListener('resize', () => this.renderer.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save.write(true); });
    addEventListener('pagehide', () => { if (!this.save.noLive) this.save.write(true); });
    document.addEventListener('keydown', (e) => {
      if (this.scene === 'intro' && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); this.finishIntro(); }
    });
  }
  onPointerDown(e) {
    const x = e.clientX, y = e.clientY;
    if (this.scene === 'wake') { this.wake(); return; }
    if (this.scene === 'intro') return;
    const egg = this.world.egg;
    if (egg) {
      const p = this.renderer.project(egg.x, egg.y, 0.09);
      if (Math.hypot(x - p.x, y - p.y) < p.s * 0.12) {
        egg.wobble = 1.2; this.audio.sfx('squeak', { pitch: rand(0.9, 1.3) }); this.particles.burst('sparkle', egg.x, egg.y, 0.15, 6, { color: '#fff1dc' });
        return;
      }
    }
    const c = this.world.characterAt(x, y);
    if (c) { this.petCharacter(c, x, y); return; }
    if (this.scene === 'game' && this.tryGrabItem?.(x, y)) {
      this.pointers.set(e.pointerId, { x, y });
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    if (this.scene === 'game') {
      this.pointers.set(e.pointerId, { x, y });
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
      if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, ang: Math.atan2(b.y - a.y, b.x - a.x) }; if (this.down) this.down.drag = true; return; }
      const p = this.renderer.unproject(x, y);
      const sendable = this.select?.active && walkRegion(p.x, p.y) !== 'out';
      this.down = { ground: Math.hypot(p.x, p.y) <= 1 || sendable ? p : null, x0: x, y0: y, lx: x, ly: y, t0: performance.now(), drag: false, pending: true };
      return;
    }
    if (this.scene === 'menu') this.tapGround?.(x, y);
  }
  onPointerMove(e) {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.dragItem?.(e.clientX, e.clientY)) return;
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 10 && this.pinch.d > 10) this.renderer.zoomBy(this.pinch.d / d);
      // two fingers together: slide to move the camera, twist to turn it
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x), P = this.pinch;
      if (P.mx !== undefined) {
        this.renderer.dragPan(P.mx, P.my, mx, my);
        let da = ang - P.ang; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) < 0.5 && d > 60) this.renderer.orbitBy((da * 180) / Math.PI, 0);
      }
      P.d = d; P.mx = mx; P.my = my; P.ang = ang; return;
    }
    const d0 = this.down;
    if (d0 && d0.pending && this.scene === 'game') {
      if (!d0.drag && Math.hypot(e.clientX - d0.x0, e.clientY - d0.y0) > 9 && !d0.following) d0.drag = true;
      if (d0.drag && e.pointerType !== 'mouse') {
        // touch: drag the world like a map (forward, back, left, right); twist/pinch with two fingers to turn/zoom
        this.renderer.dragPan(d0.lx, d0.ly, e.clientX, e.clientY);
      } else if (d0.drag) {
        this.renderer.orbitBy(-(e.clientX - d0.lx) * 0.35, (e.clientY - d0.ly) * 0.18);
        this.canvas.style.cursor = 'grabbing';
      }
      d0.lx = e.clientX; d0.ly = e.clientY;
      if (d0.drag) return;
    }
    const c = this.world.characterAt(e.clientX, e.clientY);
    const hovered = !c && e.pointerType === 'mouse' && !this.down ? this.hoverItem?.(e.clientX, e.clientY) : this.hoverItem?.(-999, -999);
    this.canvas.style.cursor = c || hovered ? 'grab' : 'default';
    this.pointerWorld = this.renderer.unproject(e.clientX, e.clientY);
    if (this.down && this.down.char && c === this.down.char) {
      this.down.stroke += Math.hypot(e.movementX || 0, e.movementY || 0);
      if (this.down.stroke > 60) { this.down.stroke = 0; c.brain?.pet(e.clientX, e.clientY, true); }
    }
  }
  onPointerUp(e) {
    if (e) this.pointers.delete(e.pointerId);
    if (this.items?.drag) { this.dropItem?.(); this.canvas.style.cursor = 'default'; this.down = null; return; }
    if (this.pointers.size < 2) this.pinch = null;
    const d0 = this.down;
    if (d0 && d0.pending && !d0.drag && !d0.following && d0.ground) this.groundTap(d0.ground);
    if (this.pointers.size) return;
    if (this.down && this.down.following) for (const c of this.world.characters) if (c.brain?.state === 'follow') c.brain.followT = Math.min(c.brain.followT, 1.2);
    this.down = null;
  }
  petCharacter(c, x, y) {
    this.down = { char: c, stroke: 0, t0: performance.now() };
    this.focusId = c.id;
    this.select?.tapFriend(c);
    if (this.tutorial) this.tutorial.patted = true;
    if (!c.brain) { this.simplePet(c); return 'ok'; }
    const r = c.brain.pet(x, y);
    this.smart?.feedback(c, 'pet');
    this.petTalk(c, r);
    this.onPetted?.(c, r);
    return r || 'ok';
  }
  tapGround(x, y) {
    const p = this.renderer.unproject(x, y);
    if (Math.hypot(p.x, p.y) > 1) return;
    this.down = { ground: p, t0: performance.now() };
    this.groundTap(p);
  }
  /** A tap on the moss: a ripple, and everyone looks over. */
  groundTap(p) {
    this.pointerWorld = p;
    if (this.scene === 'game' && this.select?.active && this.select.send(p)) return;
    if (Math.hypot(p.x, p.y) > 1) return;
    this.particles.spawn('ripple', p.x, p.y, 0, { vx: 0, vy: 0, vz: 0, life: 0.9, size: 0.05, color: '#fff1dc' });
    this.audio.sfx('tap');
    for (const c of this.world.characters) c.brain?.attention(p.x, p.y);
  }
  checkFollow() {
    const d = this.down;
    if (!d || !d.ground || d.following || d.drag || this.scene !== 'game' || this.select?.active) return;
    if (performance.now() - d.t0 > 650) {
      d.following = true;
      if (d.pending) this.groundTap(d.ground);
      for (const c of this.world.characters) { const b = c.brain; if (b && (b.s.trust > 12 || b.traits.boldness > 0.2)) { b.follow(30); c.emote('♥', '#ffb3c7'); } }
    }
  }
  simplePet(c) {
    c.setEmotion('love', 1.4); c.kick(0.82);
    this.audio.sfx('squeak', { pitch: c.look.voice });
    for (let i = 0; i < 3; i++) this.particles.spawn('heart', c.x + rand(-0.04, 0.04), c.y, c.headHeight * 0.85, { vz: 0.25, life: 1.4, size: 0.03 });
  }

  // ---------- ambient speech (brain hooks) ----------
  /** One line from any pool, for tools and tests. */
  dialogueLine(c, intent, env = null) { return lineFor(c, intent, env || { ...this.chat.env(c), noExtras: true }).text; }
  /** Sometimes a pat gets a little line back (from the shared @petted pool or her own voice). */
  petTalk(c, r) {
    try {
      this.lastPlayerTouch = Date.now();
      if (this.scene !== 'game' || this.speech.sayingFor(c) || r === 'woken') return;
      const now = Date.now();
      if (now - (c._petTalkAt || 0) < 9000 || Math.random() > (r === 'sleepy-pet' ? 0.25 : 0.45)) return;
      c._petTalkAt = now;
      const intent = r === 'sleepy-pet' ? 'nap' : 'petted';
      const l = lineFor(c, intent, { ...this.chat.env(c), noExtras: true });
      this.speech.say(c, l.text, l.emotion || (intent === 'nap' ? 'sleepy' : 'happy'), { thought: l.text.startsWith('*'), hold: 1.8 });
    } catch (e) { console.warn(e); }
  }
  /** Which ambient pool to speak from: weather, nearby things, self-talk, little moments, wandering, ignored. */
  idleIntent(c, env) {
    const quiet = Date.now() - Math.max(this.lastPlayerTouch || 0, this.chat.lastMsgAt || 0, this.sessionStart || 0);
    const roll = Math.random();
    if (quiet > 150000 && roll < 0.18) return 'ignored';
    if (env.weather && env.weather !== 'clear' && roll < 0.36) return 'idle_weather';
    if (env.itemName && roll < 0.5) return 'idle_item';
    if (roll < 0.56) return 'unprompted';
    if (roll < 0.64) return ['proverb', 'musing', 'musing', 'poem', 'fortune', 'saying', 'cheer', 'cheer'][Math.floor(Math.random() * 8)];
    if (roll < 0.74) return 'monologue';
    if (roll < 0.84) return 'moment';
    if (roll < 0.92) return 'wander';
    return 'idle';
  }
  onIdleChatter(c) {
    if (this.scene !== 'game' || this.speech.sayingFor(c) || this.chatFocusedRecently()) return;
    if (c.brain?.s.hunger > 72 && Math.random() < 0.55) {
      c.setEmotion('sad', 2); c.emote('🍎');
      this.speech.say(c, pick(['my tummy is rumbling…', '*tummy grumbles* …was that me?', 'is it snack time? it feels like snack time.', 'i could eat a whole cloud. a cookie cloud.', 'hungry… just a little bit. okay, a lot.', 'i keep thinking about cookies.', 'a snack would make everything cozier.']), 'sad', { hold: 2.2 });
      return;
    }
    const env = { ...this.chat.env(c), noExtras: true };
    const intent = this.idleIntent(c, env);
    const r = lineFor(c, intent, env);
    this.lastIdlePick = { who: c.name, intent, ...(r.debug?.chosen || {}) };
    this.speech.say(c, r.text, 'content', { thought: r.text.startsWith('*') || r.text.length < 14, hold: 2.2 });
  }
  onDream(c) {
    if (this.scene !== 'game' || this.speech.sayingFor(c)) return;
    if (Math.random() < 0.35) { const n = lineFor(c, 'nap', { ...this.chat.env(c), noExtras: true }); this.speech.say(c, n.text, 'sleepy', { thought: true, hold: 2.2, speed: 18 }); return; }
    let text = null;
    try { text = this.living?.dream(c); } catch (e) { console.warn(e); }
    if (!text) text = lineFor(c, 'dream', { ...this.chat.env(c), noExtras: true }).text;
    this.speech.say(c, text, 'sleepy', { thought: true, hold: 2.5, speed: 20 });
  }
  chatFocusedRecently() { return this.chatFocused || (this.chat.lastMsgAt && Date.now() - this.chat.lastMsgAt < 12000); }

  // ---------- time / ambience ----------
  clockDayT() {
    if (params.has('t')) return Number(params.get('t'));
    const d = new Date(); return (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600) / 24;
  }
  updateAmbience() {
    const n = nightness(this.dayT);
    this.audio.setAmbience({ rain: this.weather === 'rain' ? 1 : 0, crickets: n > 0.5 && this.weather !== 'rain' && this.weather !== 'snow' ? 1 : 0, birds: n < 0.4 && this.weather !== 'rain' ? 1 : 0, wind: this.weather === 'mist' || this.weather === 'snow' ? 1 : this.weather === 'leaves' ? 0.6 : 0.2 });
    this.world.wind = this.weather === 'rain' ? 0.6 : this.weather === 'mist' ? 0.4 : 0.2;
  }

  // ---------- loop ----------
  frame(now) {
    let dt = (now - this.last) / 1000; this.last = now;
    if (!(dt > 0)) dt = 0.016;
    const rawDt = dt; dt = Math.min(dt, 0.05);
    try {
      this.time += dt;
      this.monitorFps(rawDt);
      this.ui.pollGamepad();
      this.runTimers(dt);
      if (this.scene === 'menu') { this.menuDayT = (this.menuDayT + dt / 480) % 1; this.dayT = this.menuDayT; }
      else if (this.scene === 'game') this.dayT = (this.clockDayT() + (this.dayShift || 0) + 1) % 1;
      if (Math.floor(this.time / 5) !== Math.floor((this.time - dt) / 5)) this.updateAmbience();
      const r = this.renderer;
      r.time += dt; r.updateCamera(dt); r.updateFireflies(dt);
      if (this.world.egg) this.world.egg.wobble = Math.max(0, this.world.egg.wobble - dt * 1.2);
      this.updateHatch(dt);
      if (this.panKeys?.size && this.scene === 'game') {
        if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) this.panKeys.clear();
        const K = this.panKeys, sp = 0.9 * dt;
        this.renderer.panBy(((K.has('w') ? 1 : 0) - (K.has('s') ? 1 : 0)) * sp, ((K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0)) * sp);
      }
      this.world.update(dt);
      this.particles.update(dt);
      this.speech.update(dt);
      this.menu.update(dt);
      this.checkFollow();
      if (this.scene === 'game' && Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) this.renderStatus();
      if (this.scene === 'game') this.chat.update(dt);
      if (Math.floor(this.time / 5) !== Math.floor((this.time - dt) / 5)) this.smart?.tick();
      try { this.social.update(dt); } catch (e) { console.warn('social', e); }
      try { this.living?.update(dt); } catch (e) { console.warn('living', e); }
      try { this.interact?.update(dt); } catch (e) { console.warn('interact', e); }
      try { this.uses?.update(dt); } catch (e) { console.warn('uses', e); }
      try { this.pets?.update(dt); } catch (e) { console.warn('pets', e); }
      try { this.goals?.update(dt); } catch (e) { console.warn('goals', e); }
      try { this.pocketMenu?.update(dt); } catch (e) { console.warn('menu', e); }
      try { this.styleSys?.update(dt); } catch (e) { console.warn('style', e); }
      try { this.shards?.update(dt); } catch (e) { console.warn('shards', e); }
      try { this.home?.update(dt); } catch (e) { console.warn('home', e); }
      try { this.depth?.update(dt); } catch (e) { console.warn('depth', e); }
      try { this.minigames?.update(dt); } catch (e) { console.warn('minigames', e); }
      try { this.games?.update(dt); } catch (e) { console.warn('games', e); }
      try { this.select?.update(dt); this.guide?.update(dt); this.onFrameItemActions?.(); } catch (e) { console.warn('select', e); }
      try { this.magic?.update(dt); this.friends?.update(dt); } catch (e) { console.warn('magic', e); }
      try { this.isles?.update(dt); } catch (e) { console.warn('isles', e); }
      try { this.arena?.update(dt); } catch (e) { console.warn('arena', e); }
      try { this.summon?.update(dt); } catch (e) { console.warn('summon', e); }
      try { this.hobbies?.update(dt); } catch (e) { console.warn('hobbies', e); }
      try { this.life?.update(dt); } catch (e) { console.warn('life', e); }
      try { this.progress?.update(dt); } catch (e) { console.warn('progress', e); }
      try { this.visitors?.update(dt); } catch (e) { console.warn('visitors', e); }
      try { this.potions?.update(dt); } catch (e) { console.warn('potions', e); }
      try { this.bigTree?.update(dt); } catch (e) { console.warn('tree', e); }
      try { this.fourthWall?.update(dt); } catch (e) { console.warn('fourth wall', e); }
      try { this.journey?.update(dt); } catch (e) { console.warn('journey', e); }
      // never leave a friend stuck "busy": drop any tag whose owner isn't running it any more
      if ((this.busySweepT = (this.busySweepT || 0) - dt) <= 0) {
        this.busySweepT = 2;
        const own = { errand: (c) => this.potions?.errand?.c === c, brew: (c) => this.potions?.brewing?.c === c, fourth: (c) => this.fourthWall?.cur?.c === c, tree: (c) => this.bigTree?.sitter?.c === c, fish: (c) => this.isles?.fishing?.c === c, leave: (c) => !!this.friends?.leaving?.has(c),
          duel: (c) => !!this.arena?.duel, summon: (c) => !!this.summon?.S, battle: (c) => !!this.battle?.B && !this.battle.B.ended };
        for (const c of this.world.characters) if (c.busyWith && !(own[c.busyWith]?.(c))) c.busyWith = null;
      }
      try { this.battle?.update(dt); } catch (e) { console.warn('battle', e); }
      try { this.market?.update(dt); } catch (e) { console.warn('market', e); }
      try { this.growth?.update(dt); } catch (e) { console.warn('growth', e); }
      this.onUpdate?.(dt);
      r.begin();
      if (this.scene === 'intro') this.drawIntro(dt);
      else this.drawWorld(dt);
      this.save.tick();
    } catch (e) {
      console.error(e);
      const now = performance.now();
      this.errTimes = (this.errTimes || []).filter((t) => now - t < 5000); this.errTimes.push(now);
      if (this.errTimes.length > 40) window.__phShowError?.(e && (e.stack || e.message));   // failing every frame: show the friendly screen
    }
    try { this.transitions.update(rawDt > 0.1 ? 0.016 : rawDt); } catch (e) { console.error(e); }
    requestAnimationFrame((t) => this.frame(t));
  }
  drawWorld(dt) {
    const r = this.renderer, ctx = r.ctx;
    r.drawSky(this.dayT, this.weather);
    r.drawArena(this.dayT, this.arenaSkin || 'moss');
    this.world.sync(dt);
    try { this.living?.sync(); } catch (e) { console.warn(e); }
    r.drawFireflies(this.dayT);
    r.render3D();
    this.particles.draw();
    r.drawWeather(dt, this.weather, (this.settings.calm ? 0.5 : 1) * (this.living?.intensity ?? 1));
    this.speech.draw(ctx, r);
    this.onDrawOverlay?.(ctx);
    r.drawVignette();
  }
  drawIntro(dt) {
    const r = this.renderer, ctx = r.ctx, w = r.w, h = r.h;
    const t = (this.introT += dt);
    ctx.fillStyle = '#120a1a'; ctx.fillRect(0, 0, w, h);
    const cue = (k, at, fn) => { if (t >= at && !this.introCues[k]) { this.introCues[k] = 1; fn(); } };
    cue('c1', 0.8, () => this.audio.sfx('chime'));
    cue('c2', 3.8, () => this.audio.sfx('sparkle'));
    cue('c3', 5.6, () => this.audio.sfx('squeak'));
    cue('c4', 6.2, () => { this.audio.sfx('hatch'); this.introEl.classList.add('show-title'); });
    // the egg
    const ea = ease.outCubic(clamp((t - 3.2) / 2));
    const cx = w / 2, cy = h * 0.62, S = Math.min(w, h) * 1.4;
    if (ea > 0) {
      ctx.globalAlpha = ea;
      const glow = clamp((t - 4.2) / 1.5);
      drawEgg(ctx, { x: cx, y: cy, s: S }, t, { glow: glow * (0.8 + 0.2 * Math.sin(t * 3)), wobble: t > 5.4 && t < 6.6 ? 0.8 : 0.05, awake: t > 6.2 });
      ctx.globalAlpha = 1;
    }
    // one firefly drifting in
    const ft = clamp((t - 0.6) / 4.2), fe = ease.inOutSine(ft);
    const fx = w * (0.1 + 0.4 * fe) + Math.sin(t * 2.1) * 24 * (1 - fe);
    const fy = h * (0.75 - 0.32 * fe) + Math.cos(t * 1.7) * 30 * (1 - fe) - (t > 4.8 ? Math.sin((t - 4.8) * 1.3) * 18 : 0);
    const fa = clamp((t - 0.6) / 0.8);
    const spr = r.glowSprite('#f4ffb0');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fa * (0.7 + 0.3 * Math.sin(t * 4));
    const fr = Math.min(w, h) * (0.035 + 0.02 * Math.sin(t * 3));
    ctx.drawImage(spr, fx - fr, fy - fr, fr * 2, fr * 2); ctx.restore();
    if (t > 10.2) this.finishIntro();
  }
  monitorFps(dt) {
    const f = this.fps; f.acc += dt; f.frames++;
    if (f.acc >= 3) {
      const fps = f.frames / f.acc; f.acc = 0; f.frames = 0; this.lastFps = fps;
      if (!document.hidden && this.scene !== 'wake') {
        if (fps < 42) f.low++; else f.low = Math.max(0, f.low - 1);
        if (f.low >= 2 && !this.fpsLow) { this.fpsLow = true; this.applySettings(); console.info('Pocket Hollow: switching to lighter effects for smoothness'); }
      }
    }
  }
}

const GREETINGS = ['Hi hi! You\'re here!', 'Oh! There you are!', 'Hello again, friend!', 'Yay, company!', 'I was hoping you\'d come.', 'Welcome back to the hollow!'];

try { window.__ph = new Game(); }
catch (e) { console.error(e); window.__phShowError?.(e && (e.stack || e.message)); }
