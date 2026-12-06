// Phase 14: the Games Shelf. One framework every game plugs into:
//  - a shelf of game boxes (🎮 tab, /games), drag a box into the hollow to start it with whoever is nearest
//  - three modes: Play with me, Watch them play (friend vs friend, or a friend solo), Teach me (they explain as they go)
//  - a shared table overlay for board games, driven by the pure rules in rules.js and the AI in ai.js
//  - records per friend (wins/losses/draws, favourite game, a "nemesis"), practice that grows skill,
//    live reactions from the dialogue engine, shards for playing, invites when a friend is bored, and Game Night.
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { nightness } from '../render.js';
import { rand, pick, chance, clamp, dist } from '../util.js';
import { TicTacToe, Connect4, Checkers, DotsBoxes, MemoryMatch, RPS } from './rules.js';
import { chooseMove, personaFor, practise, chooseHand } from './ai.js';
import { BOARDS } from './boards.js';
import { OVERLAY_GAMES } from './overlay-games.js';
import { WORLD_GAMES } from './world-games.js';

export const SHELF = [
  { id: 'tictactoe', icon: '⭕', name: 'Tic-tac-toe', kind: 'board', rules: TicTacToe, opts: { size: 3 }, desc: 'Three in a row on a cozy quilt.', how: 'Take turns placing a token. Three in a row (across, down or corner to corner) wins. A full board with no row is a draw.' },
  { id: 'tictactoe4', icon: '🔷', name: 'Big Tic-tac-toe', kind: 'board', rules: TicTacToe, opts: { size: 4 }, desc: 'The 4×4 version: four in a row!', how: 'Same as tic-tac-toe on a 4×4 quilt, but you need four in a row. Blocking matters even more.' },
  { id: 'connect4', icon: '🟡', name: 'Connect 4', kind: 'board', rules: Connect4, desc: 'Drop tokens, line up four.', how: 'Tap a column to drop a token; it falls to the lowest empty spot. Four in a row across, up, or diagonally wins.' },
  { id: 'checkers', icon: '🏁', name: 'Checkers', kind: 'board', rules: Checkers, desc: 'Hop over pieces, make kings.', how: 'Tap a glowing piece, then a ring to move diagonally forward. Jump over a friend\'s piece to take it; if you can jump, you must. Reach the far side to become a king (kings move backwards too). Whoever can\'t move loses.' },
  { id: 'dots', icon: '🔲', name: 'Dots & Boxes', kind: 'board', rules: DotsBoxes, desc: 'Draw lines, close boxes.', how: 'Take turns drawing one line between two dots. Close the fourth side of a box to claim it and take another turn. Most boxes wins. Try not to leave boxes with three sides!' },
  { id: 'memory', icon: '🃏', name: 'Memory Match', kind: 'board', rules: MemoryMatch, desc: 'Pairs of things you\'ve spawned. They remember too!', how: 'Flip two cards. A pair is yours and you go again; otherwise it\'s their turn. Your friend remembers cards they\'ve seen… mostly.' },
  { id: 'rps', icon: '✊', name: 'Rock Paper Scissors', kind: 'overlay', desc: 'First to 3. They learn your habits!', how: 'Pick rock, paper or scissors. Rock blunts scissors, scissors snip paper, paper wraps rock. First to 3 wins. Your friend remembers what you like to pick…' },
  { id: 'hangman', icon: '🌼', name: 'Petal Guess', kind: 'overlay', desc: 'Guess their word before the petals fall.', how: 'Your friend thinks of a word they know. Guess letters. Each wrong letter blows a petal off the flower. Find the word before the last petal drifts away.' },
  { id: 'simon', icon: '🎵', name: 'Echo Song', kind: 'overlay', desc: 'Repeat the growing tune.', how: 'Watch and listen to the tune, then tap the bells in the same order. Each round adds one note. You and your friend take turns; whoever slips first loses.' },
  { id: 'hide', icon: '🙈', name: 'Hide & Seek', kind: 'world', desc: 'They hide behind things in the hollow.', how: 'Close your eyes while friends hide behind things. Tap where you think they are. Listen for giggles; hints get stronger the longer you look. No time limit.' },
  { id: 'tag', icon: '🏃', name: 'Tag', kind: 'world', desc: 'Catch them as they run around!', how: 'Your friends run away from your finger (or mouse). Tap them to tag them! Tagged friends cheer from the side.' },
  { id: 'fetch', icon: '🎾', name: 'Fetch & Catch', kind: 'world', desc: 'Throw a ball, they fetch it.', how: 'Tap a spot in the hollow to throw the ball there. Your friend runs to fetch it. If they get there before it lands, it\'s a catch!' },
  { id: 'race', icon: '🏁', name: 'Tiny Racing', kind: 'world', desc: 'Friends race on things you\'ve spawned.', how: 'Friends hop on something and race across the hollow. Pick a racer to cheer for, then tap anywhere to cheer them on!' },
  { id: 'twentyq', icon: '❓', name: '20 Questions', kind: 'overlay', desc: 'Guess the thing in 20 questions.', how: 'One of you thinks of a thing from the hollow; the other asks yes/no questions. Guess it within 20 questions to win.' },
  { id: 'riddles', icon: '🦉', name: 'Riddles', kind: 'overlay', desc: 'Five riddles. Can you answer them?', how: 'Your friend asks five riddles. Type your answer. You can ask for a hint, or give up and they\'ll tell you.' },
  { id: 'balloons', icon: '🎈', name: 'Balloon Pop', kind: 'overlay', desc: 'Pop the balloons before they float off.', how: 'Tap balloons to pop them. Gold ones are worth 3. Your friend pops some too!' },
  { id: 'dressup', icon: '👗', name: 'Dress-up Challenge', kind: 'overlay', desc: 'Style a friend for a theme, the others judge.', how: 'You get a theme. Pick colours and an accessory for your friend. The others judge by their own tastes (and the theme). You can keep the look afterwards.' },
  { id: 'starcatch', icon: '🌠', name: 'Star Catch', kind: 'overlay', desc: 'Catch falling stars in your basket.', how: 'Drag your basket (or use ← →) to catch falling stars. Pink ones are worth 3. A friend catches with you.' },
  { id: 'fishing', icon: '🎣', name: 'Pond Fishing', kind: 'overlay', desc: 'Fish off the dock side by side with a friend.', how: 'Wait for your bobber to dip (little nibbles don\'t count!), then tap or press space to hook. Tap again while the marker is in the green band three times to reel in. Every fish is met, added to the Pond journal and let go. The trip ends when the moon crosses the sky.' },
];
const MODES = [['play', '🎲 Play with me'], ['watch', '👀 Watch them'], ['teach', '🧑‍🏫 Teach me']];
const YOU_COL = '#ffe39b';
const cdist = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** A friend's token colour (their cloak), swapped for a contrasting pastel if it's too close to the other player's. */
const charCol = (c, alt) => { const l = c?.data?.look || {}; let v = l.cloak || l.color || l.hat || '#c9b0f0'; if (!/^#[0-9a-f]{6}$/i.test(v)) v = '#c9b0f0'; if (alt && cdist(v, alt) < 110) v = ['#9fe3c8', '#ffb3c7', '#ffc3a0', '#b8e0f0'].find((x) => cdist(x, alt) >= 110) || '#9fe3c8'; return v; };

export class GameShelf {
  constructor(game) {
    this.g = game; game.games = this;
    const d = game.save.data;
    d.games ||= { played: 0, wins: 0, best: {}, byGame: {} };
    d.games.seenHow ||= {};
    d.gameNight ||= { last: 0, nights: 0, champs: {} };
    this.d = d.games; this.mode = 'play'; this.opp = null; this.active = null;
    this.inviteT = rand(70, 120); this.nightT = rand(40, 80); this.speed = 1;
    (game.panels ||= {}).games = (menu) => this.panel(menu);
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'games' || cmd === 'shelf') { game.pocketMenu?.show('games'); return true; }
      if (cmd === 'play') { const [id, mode] = arg.trim().split(/\s+/); const def = SHELF.find((x) => x.id === id || x.name.toLowerCase() === arg.trim().toLowerCase()); if (def) { this.start(def.id, mode || 'play'); return true; } }
      if (cmd === 'gamenight') { this.startNight(true); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    this.worldPtr = (e) => { if (this.world?.onPointer && e.target === game.canvas && game.scene === 'game') { if (this.world.onPointer(e)) { e.stopImmediatePropagation(); e.preventDefault(); } } };
    for (const ev of ['pointerdown', 'pointermove']) document.addEventListener(ev, this.worldPtr, { capture: true });
  }
  get calm() { return !!this.g.settings.calm; }
  chars() { return this.g.world.characters; }
  awake() { return this.chars().filter((c) => !c.anim.sleeping); }
  opponent() { const cs = this.chars(); return cs.find((c) => c.id === this.opp) || cs.find((c) => !c.anim.sleeping) || cs[0]; }
  partnerFor(c) { return this.chars().find((x) => x !== c && !x.anim.sleeping) || this.chars().find((x) => x !== c) || null; }
  def(id) { return SHELF.find((x) => x.id === id); }
  busy() { return !!(this.active || this.world || this.g.minigames?.active || this.night?.watching); }

  // ---------- records ----------
  rec(c, id) { const R = (c.data.gameRecords ||= {}); return (R[id] ||= { w: 0, l: 0, d: 0, vs: {} }); }
  nemesis(c) {
    const tally = {};
    for (const r of Object.values(c.data.gameRecords || {})) for (const [k, v] of Object.entries(r.vs || {})) tally[k] = (tally[k] || 0) + (v.l || 0);
    const [k, n] = Object.entries(tally).sort((a, b) => b[1] - a[1])[0] || [];
    if (!k || n < 2) return null;
    return k === 'you' ? 'you' : this.chars().find((x) => x.id === k)?.name || null;
  }
  favourite(c) { const R = Object.entries(c.data.gameRecords || {}); if (!R.length) return null; const [id] = R.sort((a, b) => (b[1].w + b[1].l + b[1].d) * 1 + b[1].w * 0.5 - ((a[1].w + a[1].l + a[1].d) + a[1].w * 0.5))[0]; return this.def(id); }
  recLine(c, id) { const r = c.data.gameRecords?.[id]; if (!r || !(r.w + r.l + r.d)) return 'never played'; return `${c.name}: ${r.w} won · ${r.l} lost${r.d ? ` · ${r.d} tied` : ''}`; }

  // ---------- shelf panel ----------
  panel(menu) {
    const cs = this.chars(), opp = this.opponent();
    if (!cs.length) return el('p', { class: 'pm-hint' }, 'Hatch a friend first, then you can play together!');
    const who = el('div', { class: 'pm-chips' }, ...cs.map((c) => el('button', { class: 'pm-chip' + (c === opp ? ' on' : ''), onclick: () => { this.opp = c.id; menu.render(); } }, c.name + (c.anim.sleeping ? ' 💤' : ''))));
    const modes = el('div', { class: 'pm-chips', role: 'radiogroup', 'aria-label': 'Mode' }, ...MODES.map(([k, t]) => el('button', { class: 'pm-chip' + (k === this.mode ? ' on' : ''), role: 'radio', 'aria-checked': String(k === this.mode), onclick: () => { this.mode = k; menu.render(); } }, t)));
    const fav = this.favourite(opp), nem = this.nemesis(opp);
    const info = el('p', { class: 'pm-hint gm-info' }, [fav ? `${opp.name}'s favourite: ${fav.icon} ${fav.name}` : `${opp.name} hasn't picked a favourite game yet`, nem ? ` · nemesis: ${nem === 'you' ? 'you! 😤💕' : nem}` : ''].join(''));
    const boxes = SHELF.map((G) => {
      const box = el('div', { class: 'shop-card gm-box', 'data-game': G.id, tabindex: '-1' },
        el('span', { class: 'shop-ico', 'aria-hidden': 'true' }, G.icon), el('b', {}, G.name), el('small', {}, G.desc),
        el('small', { class: 'shop-own' }, this.recLine(opp, G.id)),
        el('div', { class: 'shop-row' }, el('button', { class: 'pm-chip mint', onclick: () => { menu.close(); this.start(G.id, this.mode); } }, '▶ ' + (this.mode === 'watch' ? 'watch' : this.mode === 'teach' ? 'learn' : 'play')), el('button', { class: 'pm-chip', 'aria-label': `How to play ${G.name}`, onclick: () => this.howCard(G) }, '?')));
      this.dragBox(box, G, menu);
      return box;
    });
    const n = this.g.save.data.gameNight;
    return el('div', { class: 'pm-col' }, el('div', { class: 'pm-sec' }, el('h3', {}, 'Play with'), who), modes, info,
      el('div', { class: 'shop-grid gm-shelf' }, ...boxes),
      el('p', { class: 'pm-hint' }, `✦ Every game earns star shards; winning earns a bit more. Drag a box into the hollow to play with whoever is closest. ${n.nights ? `🎲 Game nights so far: ${n.nights}.` : 'Friends hold a game night on some evenings.'}`),
      this.night ? el('div', { class: 'shop-row' },
        el('button', { class: 'pm-chip mint', onclick: () => { menu.close(); this.night.hidden = false; this.nightBanner(); } }, '🎲 Game night is on: show it'),
        el('button', { class: 'pm-chip', onclick: () => { menu.close(); this.leaderboard(); } }, '🏆 Scores'),
        el('button', { class: 'pm-chip', onclick: () => { menu.close(); if (!this.active) this.endNight(); else this.g.ui.toast('Let them finish this game first 🎲'); } }, '🌙 Call it a night'))
        : el('div', { class: 'shop-row' }, el('button', { class: 'pm-chip', onclick: () => { menu.close(); this.startNight(true); } }, '🎲 Start a game night')));
  }
  howCard(G) { this.g.ui.modal(`${G.icon} ${G.name}`, el('p', {}, G.how), { icon: G.icon }); }
  dragBox(box, G, menu) {
    let st = null, ghost = null;
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; st = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    box.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (!ghost && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 12) { ghost = el('div', { class: 'gm-ghost', 'aria-hidden': 'true' }, G.icon); document.body.append(ghost); box.setPointerCapture(e.pointerId); }
      if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
    });
    const up = (e) => {
      if (!st) return; st = null; if (!ghost) return; ghost.remove(); ghost = null;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (under !== this.g.canvas) return;
      const p = this.g.renderer.unproject(e.clientX, e.clientY);
      const c = this.chars().slice().sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
      if (!c) return; this.opp = c.id; menu.close();
      this.g.particles.burst('confetti', p.x, p.y, 0.05, 14); this.g.audio.sfx('pop');
      this.start(G.id, this.mode);
    };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', () => { st = null; ghost?.remove(); ghost = null; });
  }

  // ---------- starting a game ----------
  /** players: [{ kind: 'you'|'char', c, name, col }] */
  playersFor(mode, def) {
    const opp = this.opponent(); if (!opp) return null;
    if (mode === 'watch') {
      const other = this.partnerFor(opp);
      return [{ kind: 'char', c: opp, name: opp.name, col: charCol(opp) }, other ? { kind: 'char', c: other, name: other.name, col: charCol(other, charCol(opp)) } : { kind: 'char', c: opp, name: opp.name + ' (again)', col: '#9fe3c8', shadow: true }];
    }
    return [{ kind: 'you', name: 'you', col: YOU_COL }, { kind: 'char', c: opp, name: opp.name, col: charCol(opp, YOU_COL) }];
  }
  start(id, mode = 'play', opts = {}) {
    const g = this.g, def = this.def(id);
    if (!def || g.scene !== 'game' || !this.chars().length) return false;
    if (this.busy() && !opts.force) { g.ui.toast('Finish this game first! 🎲'); return false; }
    if (!MODES.some(([k]) => k === mode)) mode = 'play';
    if (g.home?.visiting) g.home.toggleVisit(false);
    g.pocketMenu?.close(); this.hideInvite();
    const players = opts.players || this.playersFor(mode, def); if (!players) return false;
    for (const p of players) if (p.c?.anim.sleeping) { p.c.brain?.wake?.(); }
    try {
      if (id === 'starcatch' || id === 'fishing' || (id === 'hide' && mode !== 'watch')) { const opp = players.find((p) => p.c)?.c; if (opp && this.g.minigames) this.g.minigames.opp = opp.id; this.g.minigames?.start(id); return true; }
      if (def.kind === 'board') this.runBoard(def, mode, players, opts);
      else if (def.kind === 'overlay') OVERLAY_GAMES[id](this, def, mode, players, opts);
      else if (def.kind === 'world') WORLD_GAMES[id](this, def, mode, players, opts);
      g.audio.sfx('open');
      return true;
    } catch (e) { console.warn('game', id, e); this.closeTable(); this.active = null; this.world = null; g.ui.toast('That game box is stuck. Try another? 📦'); return false; }
  }

  // ---------- the table (shared overlay) ----------
  openTable(def, mode, players, { canvas = true } = {}) {
    this.closeTable();
    const L = el('div', { class: 'mg-layer gm-table', role: 'dialog', 'aria-label': def.name });
    const chips = players.map((p, i) => el('span', { class: 'gm-pl', 'data-i': i }, el('i', { style: { background: p.col } }), el('span', { class: 'gm-pn' }, p.name), el('b', { class: 'gm-ps' }, '')));
    const top = el('div', { class: 'mg-top' }, el('b', {}, `${def.icon} ${def.name}`), el('span', { class: 'gm-mode' }, MODES.find(([k]) => k === mode)?.[1] || ''),
      el('div', { class: 'gm-pls' }, ...chips), el('button', { class: 'pm-x mg-x', 'aria-label': 'Stop playing', onclick: () => this.quit() }, '✕'));
    const say = el('div', { class: 'mg-say', 'aria-live': 'polite' });
    const status = el('div', { class: 'mg-turn', 'aria-live': 'polite' });
    const stage = el('div', { class: 'gm-stage' });
    const bar = el('div', { class: 'gm-bar' });
    L.append(top, say, status, stage, bar);
    let cv = null, ctx = null;
    if (canvas) { cv = el('canvas', { class: 'gm-canvas', 'aria-label': def.name + ' board' }); stage.append(cv); ctx = cv.getContext('2d'); }
    document.body.append(L);
    const T = { L, top, say, status, stage, bar, cv, ctx, chips, players, def, mode, W: 0, H: 0, dpr: 1 };
    T.resize = () => { if (!cv) return; const r = cv.getBoundingClientRect(); T.dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(10, r.width * T.dpr); cv.height = Math.max(10, r.height * T.dpr); T.W = cv.width; T.H = cv.height; T.draw?.(); };
    addEventListener('resize', T.resize); requestAnimationFrame(T.resize);
    T.lastSay = 0;
    this.table = T;
    return T;
  }
  closeTable() { const T = this.table; if (!T) return; removeEventListener('resize', T.resize); cancelAnimationFrame(T.raf); T.closed = true; T.L.remove(); this.table = null; try { T.onClose?.(); } catch (e) { console.warn(e); } }
  setScores(T, scores) { T.chips.forEach((ch, i) => { ch.querySelector('.gm-ps').textContent = scores?.[i] != null ? String(scores[i]) : ''; }); }
  setTurn(T, i) { T.chips.forEach((ch, k) => ch.classList.toggle('turn', k === i)); }
  /** A line from a player, shown in the table and kept in the chat log. */
  sayIn(c, pool, extra = {}, { force = false, gap = 3.2 } = {}) {
    const T = this.table, g = this.g; if (!c) return null;
    const now = performance.now() / 1000; if (T && !force && now - T.lastSay < gap) return null;
    const l = lineFor(c, pool, { ...g.chat.env(c), ...extra }); if (!l?.text) return null;
    if (T) { T.lastSay = now; T.say.textContent = `${c.name}: ${l.text}`; T.say.classList.remove('pop'); void T.say.offsetWidth; T.say.classList.add('pop'); }
    g.chat.pushLog?.(c.name, l.text);
    if (!T) g.chat.say(c, l.text, l.emotion);
    return l;
  }
  note(text) { const T = this.table; if (!T) return; T.say.textContent = text; T.say.classList.remove('pop'); void T.say.offsetWidth; T.say.classList.add('pop'); T.lastSay = performance.now() / 1000; }
  wait(ms) { return new Promise((r) => setTimeout(r, ms / (this.speed || 1))); }
  quit() { const A = this.active; if (A?.quit) A.quit(); else { this.closeTable(); this.active = null; } if (this.onFinishOnce) { const f = this.onFinishOnce; this.onFinishOnce = null; f({ winner: null, draw: true }); } }
  showHowOnce(def) { if (this.d.seenHow[def.id] || this.table?.mode === 'watch') return Promise.resolve(); this.d.seenHow[def.id] = 1; return this.tutorial(def); }
  tutorial(def) {
    const T = this.table; if (!T) return Promise.resolve();
    return new Promise((res) => { const card = el('div', { class: 'gm-how', role: 'dialog', 'aria-label': 'How to play' }, el('b', {}, `${def.icon} How to play`), el('p', {}, def.how), el('button', { class: 'pm-chip mint', onclick: () => { card.remove(); res(); } }, 'Let\'s play!')); T.L.append(card); card.querySelector('button').focus({ preventScroll: true }); });
  }

  // ================= turn-based board games =================
  async runBoard(def, mode, players, opts = {}) {
    const g = this.g, G = def.rules;
    const T = this.openTable(def, mode, players);
    let s;
    if (def.id === 'memory') { const opp = players.find((p) => p.c)?.c; const pairs = innerWidth < 600 ? 6 : 8; const deck = g.minigames?.memoryDeck(opp, pairs) || []; s = G.setup(2, { faces: deck.slice(0, pairs).map((c) => c.e) }); s.deck = deck.map((c) => c.e); s.done = Array(s.deck.length).fill(-1); }
    else s = G.setup(2, def.opts || {});
    if (opts.firstTurn != null) s.turn = opts.firstTurn;
    else if (players[0].kind === 'you' && this.d.byGame?.[def.id]?.plays % 2 === 1) s.turn = 1;   // take turns going first
    const A = { id: def.id, def, mode, players, s, hist: [], over: false, view: { cols: players.map((p) => p.col), t: 0, hover: null, hint: null, sel: null }, memo: new Map() };
    this.active = A;
    const Bd = BOARDS[def.id];
    const persona = (i) => { const p = players[i], other = players[1 - i]; const pr = personaFor(p.c, def.id, { vsPlayer: other.kind === 'you', trailing: false }); if (mode === 'teach' && other.kind === 'you') { pr.mercy = 0.25; pr.slip += 0.1; } return pr; };
    const draw = () => { if (T.closed || !T.ctx) return; const v = { ...A.view, W: T.W, H: T.H, last: A.s.last, mine: players[A.s.turn]?.kind === 'you' && !A.over }; T.ctx.clearRect(0, 0, T.W, T.H); Bd.render(T.ctx, A.s, v); };
    T.draw = draw;
    const loop = () => { if (T.closed) return; A.view.t += 1 / 60; if (A.view.hint != null || A.view.sel != null || A.anim) draw(); if (A.anim) { A.anim.k = Math.min(1, A.anim.k + 0.08); A.view.anim = A.anim; if (A.anim.k >= 1) { A.anim = null; A.view.anim = null; draw(); } } T.raf = requestAnimationFrame(loop); };
    T.raf = requestAnimationFrame(loop);
    const scores = () => (A.s.score ? A.s.score : def.id === 'checkers' ? [Checkers.count(A.s, 0).all, Checkers.count(A.s, 1).all] : null);
    const refresh = () => { this.setScores(T, scores()); this.setTurn(T, A.over ? -1 : A.s.turn); const p = players[A.s.turn]; T.status.textContent = A.over ? '' : p.kind === 'you' ? (def.id === 'checkers' ? 'Your turn: tap a glowing piece' : 'Your turn') : `${p.name} is thinking…`; draw(); };
    // buttons
    const undoBtn = el('button', { class: 'pm-chip', onclick: () => undo(), disabled: true }, '↶ Undo');
    const hintBtn = el('button', { class: 'pm-chip', onclick: () => giveHint(true) }, '💡 Hint');
    const howBtn = el('button', { class: 'pm-chip', onclick: () => this.tutorial(def) }, '? How to play');
    const speedBtn = el('button', { class: 'pm-chip', onclick: () => { this.speed = this.speed >= 3 ? 1 : this.speed + 1; speedBtn.textContent = `⏩ ×${this.speed}`; } }, `⏩ ×${this.speed}`);
    if (mode === 'watch') T.bar.append(speedBtn, howBtn); else T.bar.append(...(def.id === 'memory' ? [] : [undoBtn]), ...(def.id === 'memory' ? [] : [hintBtn]), howBtn);
    // reactions: compare the position from each friend's side before and after a move
    const react = (before, after, moverIdx) => {
      players.forEach((p, i) => {
        if (p.kind !== 'char' || p.shadow) return;
        const b = G.evaluate ? G.evaluate(before, i) : 0, a = G.evaluate ? G.evaluate(after, i) : 0, swing = a - b, big = def.id === 'checkers' ? 0.8 : def.id === 'dots' ? 8 : def.id === 'connect4' ? 40 : 6;
        if (moverIdx !== i && swing < -big) this.sayIn(p.c, chance(0.5) ? 'game_gasp' : 'game_nervous', {}, { gap: 2.5 });
        else if (moverIdx === i && swing > big && chance(0.6)) this.sayIn(p.c, 'game_good_move');
      });
    };
    const memoSee = (st) => { for (const i of [...(st.open || []), ...(st.shown || [])]) A.memo.set(i, st.deck[i]); };
    const memoryAI = (st, pr) => {
      const hidden = st.deck.map((_, i) => i).filter((i) => st.done[i] < 0 && !st.open.includes(i));
      const recall = clamp(0.35 + pr.skill * 0.6 - pr.slip, 0.2, 0.95), known = (i) => A.memo.has(i) && chance(recall);
      if (st.open.length === 1) { const f = st.deck[st.open[0]]; const m = hidden.find((i) => A.memo.get(i) === f && known(i)); return m ?? (pick(hidden.filter((i) => !A.memo.has(i))) ?? pick(hidden)); }
      for (const a of hidden) { if (!known(a)) continue; const b = hidden.find((x) => x !== a && A.memo.get(x) === A.memo.get(a) && known(x)); if (b != null) return a; }
      return pick(hidden.filter((i) => !A.memo.has(i))) ?? pick(hidden);
    };
    const giveHint = (asked) => {
      if (A.over || players[A.s.turn].kind !== 'you' || def.id === 'memory') return;
      const m = chooseMove(G, A.s, { skill: 0.95, slip: 0, risk: 0.5, mercy: 0 });
      A.view.hint = m; draw();
      const teacher = players.find((p) => p.c)?.c;
      if (teacher && (asked || mode === 'teach')) { const ex = G.explain?.({ ...A.s }, m); if (ex) this.note(`${teacher.name}: psst… ${ex.replace(/^i('m| am)? /, 'you could ').replace(/\bi\b/g, 'you').replace(/\bmy\b/g, 'your')}`); }
    };
    const undo = () => {
      if (A.over || !A.hist.length || A.thinking) return;
      A.s = A.hist.pop(); A.view.hint = null; A.view.sel = null; undoBtn.disabled = !A.hist.length;
      g.audio.sfx('tap', { pitch: 0.8 }); refresh();
      const c = players.find((p) => p.c)?.c; if (c && chance(0.4)) this.note(`${c.name}: take-backs are allowed here. i'm nice like that.`);
    };
    const apply = async (m, idx) => {
      const before = A.s;
      A.s = G.applyMove(A.s, m); A.view.hint = null; A.view.sel = null;
      if (def.id === 'connect4') A.anim = { i: A.s.last, k: 0 };
      g.audio.sfx(def.id === 'dots' ? 'tap' : 'pop', { pitch: idx === 0 ? 1.1 : 0.9 });
      if (def.id === 'memory') { memoSee(A.s); if (A.s.shown) { A.view.peek = A.s.shown; refresh(); await this.wait(A.s.matched ? 500 : 1000); A.view.peek = null; if (A.s.matched) g.audio.sfx('chime', { pitch: 1.2 }); } }
      if (def.id === 'dots' && A.s.made) g.audio.sfx('chime', { pitch: 1 + A.s.made * 0.1 });
      if (def.id === 'checkers' && A.s.last?.taken?.length) g.audio.sfx('boing');
      react(before, A.s, idx);
      refresh();
    };
    T.cv.addEventListener('pointermove', (e) => {
      if (A.over || players[A.s.turn].kind !== 'you' || !Bd.hoverAt) return;
      const r = T.cv.getBoundingClientRect(), h = Bd.hoverAt(A.s, { ...A.view, W: T.W, H: T.H }, (e.clientX - r.left) * T.dpr, (e.clientY - r.top) * T.dpr);
      if (h !== A.view.hover) { A.view.hover = h; draw(); }
    });
    T.cv.addEventListener('pointerdown', async (e) => {
      if (A.over || A.busy || players[A.s.turn].kind !== 'you') return;
      const r = T.cv.getBoundingClientRect(), x = (e.clientX - r.left) * T.dpr, y = (e.clientY - r.top) * T.dpr;
      const h = Bd.hit(A.s, { ...A.view, W: T.W, H: T.H }, x, y); if (!h) return;
      if ('select' in h && !('move' in h)) { A.view.sel = h.select; if (h.select != null) g.audio.sfx('tap'); draw(); return; }
      A.tryMove(h.move);
    });
    /** Your move (also used by the tests). */
    A.legal = () => G.legalMoves(A.s);
    A.tryMove = async (move) => {
      if (A.over || A.busy || players[A.s.turn].kind !== 'you') return false;
      const legal = G.legalMoves(A.s).some((m) => JSON.stringify(m) === JSON.stringify(move)); if (!legal) { g.audio.sfx('tap', { pitch: 0.6 }); return false; }
      if (def.id !== 'memory') { A.hist.push(A.s); undoBtn.disabled = false; }
      A.busy = true; try { await apply(move, A.s.turn); } finally { A.busy = false; }
      next(); return true;
    };
    const next = async () => {
      if (T.closed || A.over) return;
      const o = G.isOver(A.s);
      if (o.over) return end(o);
      const idx = A.s.turn, p = players[idx];
      if (p.kind === 'you') { refresh(); if (mode === 'teach') giveHint(false); return; }
      A.thinking = true; refresh();
      const pr = persona(idx);
      if (chance(0.25) && mode !== 'watch') this.sayIn(p.c, 'game_thinking', {}, { gap: 6 });
      await this.wait(rand(500, 1100) + (def.id === 'checkers' ? 300 : 0));
      if (T.closed || A.over) return;
      let m;
      try { m = def.id === 'memory' ? memoryAI(A.s, pr) : chooseMove(G, A.s, pr); } catch (e) { console.warn(e); m = pick(G.legalMoves(A.s)); }
      if (m == null) { A.thinking = false; return end(G.isOver(A.s)); }
      const ex = (mode === 'teach' || (mode === 'watch' && chance(0.3))) && G.explain ? G.explain(A.s, m) : null;
      await apply(m, idx);
      if (ex) this.note(`${p.name}: ${ex}`);
      A.thinking = false;
      next();
    };
    const end = async (o) => {
      A.over = true; refresh();
      const winner = o.draw ? null : o.winner;
      await this.wait(500);
      this.finish({ def, mode, players, winner, draw: !!o.draw, scores: scores() });
    };
    A.quit = () => { if (this.onFinishOnce) { const f = this.onFinishOnce; this.onFinishOnce = null; f({ winner: null, draw: true, players }); } if (A.over) { this.closeTable(); this.active = null; return; } A.over = true; this.closeTable(); this.active = null; const c = players.find((p) => p.c)?.c; if (c && mode !== 'watch') g.after(0.5, () => g.chat.say(c, pick(['aww, we can finish another time.', 'okay! the board will wait for us.', 'saved it in my head. kind of.']), 'content')); };
    refresh();
    if (mode !== 'watch') await this.showHowOnce(def);
    const c0 = players.find((p) => p.c)?.c;
    if (mode === 'teach' && c0) this.sayIn(c0, 'game_teach', {}, { force: true });
    else if (mode === 'watch') { const host = this.commentator(players); if (host) this.sayIn(host, 'game_commentary', { otherCharacter: players[0].name }, { force: true }); }
    next();
  }
  commentator(players) { return this.awake().find((c) => !players.some((p) => p.c === c)) || null; }

  // ================= results (every game ends here) =================
  /** winner: index into players, or null. solo games pass { solo: true, score }. */
  finish({ def, mode, players, winner = null, draw = false, scores = null, solo = false, score = 0, quiet = false, coop = false, night = false, records = true }) {
    const g = this.g;
    if (this.onFinishOnce && !(night && quiet)) {   // a watched game-night match resolves too (only the quick background ones don't)
      const f = this.onFinishOnce; this.onFinishOnce = null; setTimeout(() => { if (this.table) this.closeTable(); this.active = null; f({ winner, draw, players }); }, 2600 / (this.speed || 1)); }
    const youIdx = players.findIndex((p) => p.kind === 'you');
    const youWon = youIdx >= 0 && winner === youIdx, together = coop || (this.calm && youIdx >= 0);
    // records + practice + memories for every friend at the table
    if (records) players.forEach((p, i) => {
      if (p.kind !== 'char' || p.shadow) return;
      const other = players[1 - i];
      const r = this.rec(p.c, def.id), key = !other ? 'solo' : other.kind === 'you' ? 'you' : other.c?.id || 'solo', vs = (r.vs[key] ||= { w: 0, l: 0, d: 0 });
      const res = solo ? (score > 0 ? 'w' : 'd') : draw || winner == null ? 'd' : winner === i ? 'w' : 'l';
      r[res]++; vs[res]++;
      practise(p.c, def.id, res === 'w');
      const vsName = key === 'you' ? 'you' : other?.name || 'myself';
      remember(p.c, { what: 'game:' + def.id, clause: res === 'w' ? `i beat ${vsName} at ${def.name.toLowerCase()}` : res === 'l' ? `${vsName} beat me at ${def.name.toLowerCase()}` : `we played ${def.name.toLowerCase()}`, kind: 'activity', valence: res === 'l' ? 0.35 : 0.7, activity: def.name.toLowerCase() });
      if (other?.kind === 'char' && !other.shadow && !draw && winner != null) { try { const rel = g.depth?.rel?.(p.c, other.c); if (rel) { rel.rival = clamp((rel.rival || 0) + 0.03, 0, 1); if (winner === i) rel.wins = (rel.wins || 0) + 1; } } catch { /* */ } }
    });
    // reactions
    const chars = players.filter((p) => p.kind === 'char' && !p.shadow);
    if (!quiet) chars.forEach((p, k) => g.after(0.3 + k * 1.4, () => {
      const i = players.indexOf(p);
      const pool = together ? 'game_draw' : draw || (solo && !score) ? 'game_draw' : winner === i ? (youIdx >= 0 ? 'game_gloat' : 'game_victory') : 'game_lose_grace';
      this.sayIn(p.c, pool, {}, { force: true });
      if (winner === i && !together) { p.c.cheer?.(); g.particles.burst('confetti', p.c.x, p.c.y, 0.25, 16); } else p.c.jump?.(0.35);
    }));
    // you: shards + stats
    let n = 0;
    if (!night && (youIdx >= 0 || mode === 'watch')) {
      const s = (this.d.byGame[def.id] ||= { plays: 0, wins: 0, best: 0 });
      s.plays++; this.d.played++;
      if (youWon && !together) { s.wins++; this.d.wins++; }
      const mine = solo ? score : scores?.[youIdx] ?? 0; if (mine > (s.best || 0)) s.best = mine;
      n = mode === 'watch' ? 1 : Math.min(10, 2 + (together ? 2 : youWon ? 3 : draw ? 1 : 0) + (solo ? Math.min(4, Math.floor(score / 4)) : 0) + (mode === 'teach' ? 1 : 0));
      g.after(0.5, () => g.shards?.add(n, 'game'));
      g.save.markDirty?.();
      g.goals?.checkAchievements?.();
    }
    // end card
    const T = this.table;
    const head = together ? 'Lovely teamwork! 💞' : solo ? `${players[0].name} scored ${score}!` : draw || winner == null ? 'A draw! 🤝' : players[winner].kind === 'you' ? 'You won! 🏆' : `${players[winner].name} won! 🏆`;
    if (T && !T.closed) {
      T.status.textContent = head;
      const opp = chars[0]?.c;
      const again = el('button', { class: 'pm-chip mint', onclick: () => { this.closeTable(); this.active = null; this.start(def.id, mode, { force: true, players }); } }, '🔁 Rematch');
      const back = el('button', { class: 'pm-chip', onclick: () => { this.closeTable(); this.active = null; g.pocketMenu?.show('games'); } }, '📦 Shelf');
      const done = el('button', { class: 'pm-chip', onclick: () => { this.closeTable(); this.active = null; } }, '✓ Done');
      T.bar.replaceChildren(again, back, done);
      if (opp && youIdx >= 0) g.after(2.6, () => { if (this.table === T) this.sayIn(opp, 'game_rematch', {}, { force: true }); });
      again.focus({ preventScroll: true });
    } else { this.active = null; }
    if (n) g.ui.toast(`${head} +${n} ✦`, { icon: def.icon, ms: 3200 });
    this.lastGameAt = Date.now();
    if (!T || T.closed) this.active = null; else this.active = { quit: () => { this.closeTable(); this.active = null; }, over: true };
    return { n };
  }

  // ================= invites (a bored friend asks you to play) =================
  maybeInvite() {
    const g = this.g;
    if (this.busy() || g.journey?.has('invites') === false || g.ui.modalOpen || g.pocketMenu?.open || g.home?.visiting || g.styleSys?.photo || this.invite) return;
    if (Date.now() - (this.lastGameAt || 0) < 6 * 60 * 1000) return;
    const c = pick(this.chars().filter((x) => g.social?.free?.(x) && (x.brain?.s.energy ?? 60) > 35));
    if (!c || !chance(0.45 + (c.data.traits?.playfulness || 0) * 0.2)) return;
    const fav = this.favourite(c), def = fav && chance(0.6) ? fav : pick(SHELF.filter((x) => x.kind !== 'world' || x.id === 'tag' || x.id === 'fetch'));
    const l = lineFor(c, 'game_invite', { ...g.chat.env(c), itemName: def.name });
    if (l?.text) g.chat.say(c, l.text, l.emotion || 'playful');
    c.lookAt?.(...(g.chat.cameraSpot?.(c) || [0, 0.6]), 3); c.jump?.(0.3);
    const card = el('div', { class: 'gm-invite', role: 'dialog', 'aria-label': 'Game invite' },
      el('span', {}, `${def.icon} ${c.name} wants to play ${def.name}`),
      el('button', { class: 'pm-chip mint', onclick: () => { this.hideInvite(); this.opp = c.id; this.start(def.id, 'play'); } }, 'Play!'),
      el('button', { class: 'pm-chip', onclick: () => { this.hideInvite(); g.after(0.4, () => g.chat.say(c, pick(['okay! later then.', 'aww. i\'ll practise by myself.', 'that\'s okay, i\'ll be here.']), 'content')); } }, 'Maybe later'));
    g.ui.root.append(card); this.invite = card;
    this.inviteHideT = setTimeout(() => this.hideInvite(), 25000);
  }
  hideInvite() { clearTimeout(this.inviteHideT); this.invite?.remove(); this.invite = null; }

  // ================= Game Night =================
  startNight(manual = false) {
    const g = this.g, cs = this.awake();
    if (this.night || this.busy()) { if (manual) g.ui.toast('Finish this game first! 🎲'); return; }
    if (cs.length < 2) { if (manual) g.ui.toast('Game night needs at least two awake friends 🌙'); return; }
    g.pocketMenu?.close();
    const games = ['tictactoe', 'connect4', 'dots', 'rps', 'tictactoe4'];
    const pairs = []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) pairs.push([cs[i], cs[j]]);
    const matches = pairs.slice(0, 6).map(([a, b], k) => ({ a, b, game: games[k % games.length] }));
    if (pairs.length === 1) matches.push({ a: pairs[0][1], b: pairs[0][0], game: 'connect4' }, { a: pairs[0][0], b: pairs[0][1], game: 'dots' });
    const N = this.night = { matches, i: 0, points: Object.fromEntries(cs.map((c) => [c.id, 0])), cs, t: 2, watching: false, log: [] };
    const nd = g.save.data.gameNight; nd.last = Date.now(); nd.nights++; g.save.markDirty?.();
    g.ui.announce?.('Game night!'); g.ui.toast('🎲 Game night! Your friends gather to play.', { icon: '🌙', ms: 4000 });
    const host = pick(cs); const l = lineFor(host, 'gamenight_start', g.chat.env(host)); if (l?.text) g.chat.say(host, l.text, l.emotion);
    // gather in a ring in the middle of the hollow
    cs.forEach((c, k) => { const a = (k / cs.length) * Math.PI * 2 + 0.3; c.brain?.set('use', 9999); c.moveTo(Math.cos(a) * 0.16, Math.sin(a) * 0.12 + 0.05, 0.3); });
    N.banner = el('div', { class: 'place-banner gm-night-banner', role: 'status' });
    g.ui.root.append(N.banner); this.nightBanner();
  }
  nightBanner() {
    const N = this.night; if (!N) return;
    const m = N.matches[N.i];
    N.banner.replaceChildren(el('span', {}, m ? `🎲 Game night · ${m.a.name} vs ${m.b.name} · ${this.def(m.game).name}` : '🎲 Game night'),
      m ? el('button', { class: 'pm-chip mint', onclick: () => this.watchMatch() }, '👀 Watch') : null,
      el('button', { class: 'pm-chip', onclick: () => this.leaderboard() }, '🏆 Scores'),
      el('button', { class: 'pm-chip gm-night-x', 'aria-label': 'Hide the game night banner', title: 'Hide (they keep playing)', onclick: () => { N.hidden = true; N.banner.classList.add('hidden'); this.g.ui.toast('They\'ll keep playing quietly. Scores are on the 🎲 Games shelf.', { icon: '🌙' }); } }, '✕'));
    N.banner.classList.toggle('hidden', !!N.hidden);
  }
  leaderboard() {
    const N = this.night || this.lastNight; if (!N) return;
    const rows = N.cs.slice().sort((a, b) => N.points[b.id] - N.points[a.id]).map((c, k) => el('li', {}, `${['🥇', '🥈', '🥉'][k] || '🎀'} ${c.name}: ${N.points[c.id]} pts`));
    const body = el('div', {}, el('ol', { class: 'gm-board' }, ...rows), el('p', { class: 'pm-hint' }, N.log.slice(-6).join(' · ') || 'No games finished yet.'));
    this.g.ui.modal('🏆 Game night scores', body, { icon: '🏆' });
  }
  /** Resolve one match: watched on the table, or quickly in the background. */
  async playMatch(m, watch) {
    const def = this.def(m.game), players = [{ kind: 'char', c: m.a, name: m.a.name, col: charCol(m.a) }, { kind: 'char', c: m.b, name: m.b.name, col: charCol(m.b, charCol(m.a)) }];
    if (watch) {
      return new Promise((res) => { this.onFinishOnce = res; if (def.kind === 'board') this.runBoard(def, 'watch', players, { night: true }); else OVERLAY_GAMES[def.id](this, def, 'watch', players, { night: true }); });
    }
    let winner = null, draw = false;
    if (def.kind === 'board') {
      const G = def.rules; let s = G.setup(2, def.opts || {}), guard = 0;
      while (!G.isOver(s).over && guard++ < 200) s = G.applyMove(s, chooseMove(G, s, personaFor(players[s.turn].c, def.id)));
      const o = G.isOver(s); winner = o.draw ? null : o.winner; draw = !!o.draw || !o.over;
    } else {
      let s = RPS.setup(); const h = [[], []];
      while (!RPS.isOver(s).over) { const a = chooseHand(RPS, h[1], personaFor(m.a, 'rps')), b = chooseHand(RPS, h[0], personaFor(m.b, 'rps')); h[0].push(a); h[1].push(b); s = RPS.play(s, a, b); }
      winner = RPS.isOver(s).winner;
    }
    this.finish({ def, mode: 'watch', players, winner, draw, quiet: true, night: true });
    return { winner, draw, players };
  }
  async watchMatch() { const N = this.night; if (!N || N.watching) return; N.watching = true; if (!N.running) N.t = 0; this.speed = Math.max(this.speed, 2); N.banner?.classList.remove('hidden'); }
  async nightStep() {
    const N = this.night, g = this.g; if (!N || N.running) return;
    const m = N.matches[N.i];
    if (!m) return this.endNight();
    N.running = true;
    try {
      const watch = N.watching;
      const r = watch ? await this.playMatch(m, true) : await this.playMatch(m, false);
      const res = r || this.lastResult || {};
      const w = res.draw || res.winner == null ? null : (res.winner === 0 ? m.a : m.b);
      if (w) { N.points[w.id] += 2; N.log.push(`${w.name} won ${this.def(m.game).name}`); g.chat.pushLog?.(w.name, `i won ${this.def(m.game).name.toLowerCase()}!`); w.cheer?.(); }
      else { N.points[m.a.id]++; N.points[m.b.id]++; N.log.push(`${m.a.name} & ${m.b.name} tied`); }
      if (!watch) { const c = this.commentator([{ c: m.a }, { c: m.b }]) || m.a; const l = lineFor(c, 'game_commentary', { ...g.chat.env(c), otherCharacter: (w || m.b).name }); if (l?.text) g.chat.say(c, l.text, l.emotion); }
    } catch (e) { console.warn('night', e); }
    N.i++; N.running = false; N.watching = false; N.t = rand(14, 22) / (this.calm ? 0.7 : 1);
    this.nightBanner();
  }
  endNight() {
    const N = this.night, g = this.g; if (!N) return;
    this.night = null; this.lastNight = N; N.banner?.remove();
    const best = N.cs.slice().sort((a, b) => N.points[b.id] - N.points[a.id]);
    const champ = best[0], tie = best[1] && N.points[best[1].id] === N.points[champ.id];
    for (const c of N.cs) c.brain?.set('idle', 2);
    const nd = g.save.data.gameNight; if (!tie) nd.champs[champ.id] = (nd.champs[champ.id] || 0) + 1;
    g.ui.toast(tie ? '🎲 Game night ends in a tie! Everyone\'s a champion.' : `🏆 ${champ.name} is tonight's game night champion!`, { icon: '🌙', ms: 4500 });
    if (!tie) { champ.cheer?.(); g.particles.burst('confetti', champ.x, champ.y, 0.3, 30); remember(champ, { what: 'game night champion', clause: 'i was the champion of game night', kind: 'activity', valence: 0.9, activity: 'game night' }); }
    for (const c of N.cs) if (c !== champ || tie) remember(c, { what: 'game night', clause: 'we had a game night together', kind: 'activity', valence: 0.7, activity: 'game night' });
    g.after(0.6, () => g.shards?.add(3, 'game'));
    g.save.markDirty?.();
  }

  // ================= per frame =================
  update(dt) {
    const g = this.g;
    if (g.scene !== 'game') { if (this.active || this.table) this.quit(); return; }
    try { this.world?.update?.(dt); } catch (e) { console.warn('world game', e); this.world?.end?.(true); }
    if (this.night) { const N = this.night; N.age = (N.age || 0) + dt; if (N.age > 480 && !this.active) { this.endNight(); return; } if (!N.running) { N.t -= dt; if (N.t <= 0) this.nightStep(); } return; }
    this.inviteT -= dt;
    if (this.inviteT <= 0) { this.inviteT = rand(80, 150) * (this.calm ? 1.6 : 1); try { this.maybeInvite(); } catch (e) { console.warn(e); } }
    this.nightT -= dt;
    if (this.nightT <= 0) {
      this.nightT = rand(50, 90);
      const nd = g.save.data.gameNight;
      if (nightness() > 0.45 && Date.now() - nd.last > 20 * 3600 * 1000 && this.awake().length >= 2 && !this.busy() && !g.depth?.trav && g.journey?.has('invites') !== false && chance(this.calm ? 0.15 : 0.3)) this.startNight();
    }
  }
}
