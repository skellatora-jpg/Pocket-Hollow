// Phase 13: minigames with your friends (the 🎮 Games tab). Every game pays star shards for playing,
// and a little more for winning. Nobody loses anything. In calm mode the games are slower and
// played together as a team.
//  - Star Catch: catch falling stars in your basket; a friend plays with their own basket.
//  - Hide & Seek: friends hide behind things in the hollow; tap where you think they are.
//  - Memory Cards: pairs of things your friends remember; take turns with a friend who remembers too.
import { el } from './ui.js';
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { rand, pick, chance, clamp, dist, TAU } from './util.js';

export const GAMES = [
  { id: 'starcatch', icon: '🌠', name: 'Star Catch', desc: 'Catch the falling stars in your basket. A friend plays too!' },
  { id: 'hide', icon: '🙈', name: 'Hide & Seek', desc: 'Your friends hide around the hollow. Tap where you think they are.' },
  { id: 'memory', icon: '🃏', name: 'Memory Cards', desc: 'Find the pairs: things your friends remember. Take turns!' },
];
const FALLBACK_EMOJI = ['🍎', '🧸', '🌷', '🍄', '⭐', '🎈', '🍰', '🐸', '🌙', '🫖', '🍓', '🎀', '🔮', '🌻', '🍪', '🪁', '🐚', '🍯'];

export class Minigames {
  constructor(game) {
    this.g = game; game.minigames = this;
    const d = game.save.data;
    d.games ||= { played: 0, wins: 0, best: {}, byGame: {} };
    this.d = d.games;
    this.opp = null; this.active = null;
    (game.panels ||= {}).games = (menu) => this.panel(menu);
    document.addEventListener('pointerdown', (e) => { if (e.target !== game.canvas || game.scene !== 'game' || this.active?.id !== 'hide') return; if (this.hideTap(e.clientX, e.clientY)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'games') { game.pocketMenu?.show('games'); return true; }
      if (cmd === 'play' && GAMES.some((x) => x.id === arg.trim())) { this.start(arg.trim()); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
  }
  get calm() { return !!this.g.settings.calm; }
  friends() { return this.g.world.characters; }
  opponent() { const cs = this.friends(); return cs.find((c) => c.id === this.opp) || cs.find((c) => !c.anim.sleeping) || cs[0]; }

  panel(menu) {
    const g = this.g, cs = this.friends(), opp = this.opponent();
    const who = cs.length > 1 ? el('div', { class: 'pm-sec' }, el('h3', {}, 'Play with'), el('div', { class: 'pm-chips' }, ...cs.map((c) => el('button', { class: 'pm-chip' + (c === opp ? ' on' : ''), onclick: () => { this.opp = c.id; menu.render(); } }, c.name + (c.anim.sleeping ? ' 💤' : ''))))) : null;
    const cards = GAMES.map((G) => { const s = this.d.byGame[G.id] || {};
      return el('div', { class: 'shop-card mg-card' }, el('span', { class: 'shop-ico', 'aria-hidden': 'true' }, G.icon), el('b', {}, G.name), el('small', {}, G.desc),
        el('small', { class: 'shop-own' }, s.plays ? `played ${s.plays} · won ${s.wins || 0}${s.best ? ' · best ' + s.best : ''}` : 'not played yet'),
        el('div', { class: 'shop-row' }, el('button', { class: 'pm-chip mint', onclick: () => { menu.close(); this.start(G.id); } }, '▶ play'))); });
    return el('div', { class: 'pm-col' }, who,
      el('div', { class: 'shop-grid' }, ...cards),
      el('p', { class: 'pm-hint' }, this.calm ? '🌙 Calm mode: games are slower and played as a team. Everyone earns the winner\'s shards.' : '✦ Every game earns star shards, and winning earns a bit more. Nobody ever loses anything.'));
  }
  start(id) {
    const g = this.g;
    if (this.active || g.scene !== 'game' || !this.friends().length) return;
    if (g.home?.visiting) g.home.toggleVisit(false);
    g.pocketMenu?.close();
    const opp = this.opponent();
    try {
      if (id === 'starcatch') this.startStars(opp);
      else if (id === 'hide') this.startHide();
      else if (id === 'memory') this.startMemory(opp);
    } catch (e) { console.warn(e); this.active = null; this.closeLayer(); }
  }
  /** Shards + records + memories + a line from the friend. */
  finish(id, { you = 0, them = 0, opp = null, base = 2, perPoint = 0.2, extra = '' }) {
    const g = this.g, together = this.calm || !opp;
    const win = together || you > them, tie = !together && you === them;
    const n = Math.min(10, Math.round(base + you * perPoint + (win ? 3 : tie ? 1 : 0)));
    const s = (this.d.byGame[id] ||= { plays: 0, wins: 0, best: 0 });
    s.plays++; this.d.played++; if (win && !together) { s.wins++; this.d.wins++; } if (you > (s.best || 0)) s.best = you;
    g.save.markDirty?.();
    g.after(0.4, () => g.shards?.add(n, 'game'));
    const name = GAMES.find((x) => x.id === id).name.toLowerCase();
    if (opp) {
      const rec = ((opp.data.games ||= {})[id] ||= { w: 0, l: 0 });
      if (!together && !tie) { if (you > them) rec.l++; else rec.w++; }
      remember(opp, { what: 'game:' + id, clause: together ? `we played ${name} together` : you > them ? `you beat me at ${name}` : tie ? `we tied at ${name}` : `i beat you at ${name}`, kind: 'activity', valence: 0.7, activity: name });
      g.after(1.2, () => { const pool = together || you > them || tie ? 'game_win_you' : 'game_win_me'; const l = lineFor(opp, pool, g.chat.env(opp)); if (l?.text) g.chat.say(opp, l.text, l.emotion); if (pool === 'game_win_me') opp.cheer(); else opp.jump(0.4); });
    }
    const head = together ? 'Lovely teamwork!' : win ? 'You won! 🏆' : tie ? 'A tie!' : `${opp?.name || 'Your friend'} won this one!`;
    g.ui.toast(`${head} ${extra}+${n} ✦`, { icon: GAMES.find((x) => x.id === id).icon, ms: 3600 });
    g.goals?.checkAchievements?.();
    return { n, win };
  }

  // ---------- shared overlay ----------
  openLayer(title, opp) {
    this.closeLayer();
    const L = el('div', { class: 'mg-layer', role: 'dialog', 'aria-label': title });
    const score = el('div', { class: 'mg-score', 'aria-live': 'polite' });
    const say = el('div', { class: 'mg-say' });
    L.append(el('div', { class: 'mg-top' }, el('b', {}, title), score, el('button', { class: 'pm-x mg-x', 'aria-label': 'Stop playing', onclick: () => this.quit() }, '✕')), say);
    document.body.append(L);
    this.layer = { L, score, say, opp };
    return this.layer;
  }
  sayIn(c, pool) { if (!c || !this.layer) return; const l = lineFor(c, pool, this.g.chat.env(c)); if (l?.text) { this.layer.say.textContent = `${c.name}: ${l.text}`; this.layer.say.classList.remove('pop'); void this.layer.say.offsetWidth; this.layer.say.classList.add('pop'); } }
  closeLayer() { this.layer?.L.remove(); this.layer = null; }
  quit() { const A = this.active; if (!A) { this.closeLayer(); return; } A.quit?.(); }

  // ================= 🌠 Star Catch =================
  startStars(opp) {
    const g = this.g, L = this.openLayer('🌠 Star Catch', opp);
    const cv = el('canvas', { class: 'mg-canvas' }); L.L.append(cv);
    const help = el('div', { class: 'mg-help' }, 'Drag (or use ← →) to move your basket'); L.L.append(help);
    const ctx = cv.getContext('2d');
    const A = { id: 'starcatch', t: 0, dur: this.calm ? 50 : 40, you: 0, them: 0, stars: [], spawn: 0, px: 0.4, ox: 0.6, ovx: 0, oTarget: null, keys: {}, done: false, cheerT: 4 };
    const skill = clamp(0.55 + (opp?.data.traits?.playfulness || 0) * 0.15 + (opp?.brain?.s.energy || 60) / 400 + ((opp?.data.games?.starcatch?.w || 0) + (opp?.data.games?.starcatch?.l || 0)) * 0.01, 0.4, 0.85);
    const resize = () => { const r = cv.getBoundingClientRect(); cv.width = r.width * devicePixelRatio; cv.height = r.height * devicePixelRatio; };
    resize(); addEventListener('resize', resize);
    const move = (e) => { const r = cv.getBoundingClientRect(); A.px = clamp((e.clientX - r.left) / r.width, 0.06, 0.94); help.classList.add('fade'); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); move(e); });
    cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') move(e); });
    const kd = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { A.keys[e.key] = e.type === 'keydown'; e.preventDefault(); help.classList.add('fade'); } };
    addEventListener('keydown', kd); addEventListener('keyup', kd);
    const col = opp?.look?.cloak || opp?.look?.color || '#c9b0f0';
    A.quit = () => end(true);
    const end = (early) => {
      if (A.done) return; A.done = true;
      removeEventListener('resize', resize); removeEventListener('keydown', kd); removeEventListener('keyup', kd);
      this.closeLayer(); this.active = null;
      if (!early || A.you + A.them > 0 || A.t > 5) this.finish('starcatch', { you: A.you, them: this.calm ? 0 : A.them, opp, base: 2, perPoint: 0.25, extra: `(${A.you}${this.calm ? ' + ' + A.them + ' together' : ' to ' + A.them}) ` });
    };
    let last = performance.now(); const t0 = last;
    const frame = (now) => {
      if (A.done) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; A.t = (now - t0) / 1000;  // real time, so slow devices don't get a longer round
      const W = cv.width, H = cv.height, S = Math.min(W, H);
      // you
      if (A.keys.ArrowLeft) A.px -= dt * 0.9; if (A.keys.ArrowRight) A.px += dt * 0.9; A.px = clamp(A.px, 0.06, 0.94);
      // stars
      A.spawn -= dt;
      if (A.t < A.dur - 1 && A.spawn <= 0) { A.spawn = rand(0.35, 0.7) * (this.calm ? 1.35 : 1); const pink = chance(0.12); A.stars.push({ x: rand(0.05, 0.95), y: -0.05, v: rand(0.22, 0.34) * (this.calm ? 0.75 : 1), r: pink ? 1.25 : 1, val: pink ? 3 : 1, col: pink ? '#ffb3c7' : '#ffe39b', rot: rand(TAU), spin: rand(-2, 2) }); }
      // your friend: heads for a star it can reach, with a little thinking time and the odd daydream
      if (!A.oTarget || A.oTarget.gone || A.oTarget.y > 0.95 || chance(dt * 0.6)) {
        const cand = A.stars.filter((s) => !s.gone && s.y < 0.85).sort((a, b) => (Math.abs(a.x - A.ox) / 0.7 - (0.88 - a.y) / a.v) - (Math.abs(b.x - A.ox) / 0.7 - (0.88 - b.y) / b.v));
        A.oTarget = chance(skill) ? cand.find((s) => Math.abs(s.x - A.ox) / 0.65 < (0.88 - s.y) / s.v) || cand[0] : pick(cand);
      }
      const goal = A.oTarget ? A.oTarget.x + (1 - skill) * Math.sin(A.t * 3) * 0.06 : 0.5;
      A.ovx += clamp((goal - A.ox) * 6, -1, 1) * dt * 3.2 * skill; A.ovx *= 0.86; A.ox = clamp(A.ox + A.ovx, 0.06, 0.94);
      for (const s of A.stars) {
        if (s.gone) continue; s.y += s.v * dt; s.rot += s.spin * dt;
        if (s.y > 0.86 && s.y < 0.94) {
          if (Math.abs(s.x - A.px) < 0.075) { s.gone = true; A.you += s.val; g.audio.sfx('note', { note: 76 + (A.you % 8) * 2 }); if (s.val > 1) this.sayIn(opp, 'game_cheer'); }
          else if (Math.abs(s.x - A.ox) < 0.075) { s.gone = true; A.them += s.val; g.audio.sfx('note', { note: 69 + (A.them % 6) }); }
        }
        if (s.y > 1.05) s.gone = true;
      }
      A.stars = A.stars.filter((s) => !s.gone || s.y < 0);
      A.cheerT -= dt; if (A.cheerT <= 0) { A.cheerT = rand(6, 10); this.sayIn(opp, 'game_cheer'); }
      // draw: a soft night sky, a moon that crosses the sky as the round goes (no ticking clock)
      const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b1d40'); gr.addColorStop(1, '#5b3f78'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      const mk = A.t / A.dur, mx = W * (0.08 + mk * 0.84), my = H * (0.22 - Math.sin(mk * Math.PI) * 0.12);
      ctx.fillStyle = 'rgba(255,241,220,0.9)'; ctx.beginPath(); ctx.arc(mx, my, S * 0.035, 0, TAU); ctx.fill();
      for (const s of A.stars) { if (s.gone) continue; star(ctx, s.x * W, s.y * H, S * 0.03 * s.r, s.col, s.rot); }
      ctx.fillStyle = '#7fb89a'; ctx.fillRect(0, H * 0.94, W, H * 0.06);
      basket(ctx, A.ox * W, H * 0.9, S * 0.075, col, opp?.name || 'friend');
      basket(ctx, A.px * W, H * 0.9, S * 0.075, '#ffe39b', 'you');
      L.score.textContent = this.calm ? `together ✦ ${A.you + A.them}` : `you ${A.you} · ${opp?.name || 'friend'} ${A.them}`;
      if (A.t >= A.dur) { end(false); return; }
      requestAnimationFrame(frame);
    };
    this.active = A;
    requestAnimationFrame(frame);
  }

  // ================= 🃏 Memory Cards =================
  memoryDeck(opp, pairs) {
    const g = this.g, disc = g.save.data.discovered || {};
    const liked = Object.keys(opp?.data.itemOpinions || {});
    const pool = [];
    for (const k of [...liked, ...Object.keys(disc)]) { const e = disc[k]?.emoji; if (e && !pool.some((p) => p.e === e)) pool.push({ e, name: disc[k].name || k }); }
    for (const e of FALLBACK_EMOJI) if (pool.length < pairs + 4 && !pool.some((p) => p.e === e)) pool.push({ e, name: '' });
    const pickd = pool.sort(() => Math.random() - 0.5).slice(0, pairs);
    const deck = [...pickd, ...pickd].map((p, i) => ({ ...p, i, up: false, done: false })).sort(() => Math.random() - 0.5);
    deck.forEach((c, i) => { c.i = i; });
    return deck;
  }
  startMemory(opp) {
    const g = this.g, L = this.openLayer('🃏 Memory Cards', opp);
    const narrow = innerWidth < 600, pairs = narrow ? 6 : 8;
    const deck = this.memoryDeck(opp, pairs);
    const A = { id: 'memory', you: 0, them: 0, turn: 'you', open: [], seen: new Map(), busy: false, done: false };
    const recall = clamp(0.45 + (opp?.brain?.bond?.value ?? 30) / 250 + (opp?.data.traits?.playfulness || 0) * 0.05, 0.4, 0.8) * (this.calm ? 1.05 : 1);
    const grid = el('div', { class: 'mg-grid' + (narrow ? ' narrow' : '') });
    const turnEl = el('div', { class: 'mg-turn', 'aria-live': 'polite' });
    L.L.append(turnEl, grid);
    const btns = deck.map((c) => el('button', { class: 'mg-cardbtn', 'aria-label': 'face-down card', onclick: () => { if (A.turn === 'you' && !A.busy) flip(c); } }, el('span', { class: 'mg-face' }, c.e)));
    grid.append(...btns);
    const render = () => {
      deck.forEach((c, i) => { btns[i].classList.toggle('up', c.up || c.done); btns[i].classList.toggle('done', c.done); btns[i].setAttribute('aria-label', c.up || c.done ? (c.name || c.e) : 'face-down card'); });
      L.score.textContent = this.calm ? `pairs found together: ${A.you + A.them}` : `you ${A.you} · ${opp?.name || 'friend'} ${A.them}`;
      turnEl.textContent = A.turn === 'you' ? 'Your turn: flip two cards' : `${opp?.name || 'Your friend'} is thinking…`;
    };
    const flip = (c) => {
      if (c.up || c.done || A.open.length >= 2) return;
      c.up = true; A.open.push(c); A.seen.set(c.i, c.e); g.audio.sfx('tap', { pitch: rand(0.9, 1.2) }); render();
      if (A.open.length === 2) {
        A.busy = true;
        const [a, b] = A.open;
        setTimeout(() => {
          if (A.done) return;
          if (a.e === b.e) {
            a.done = b.done = true; A[A.turn === 'you' ? 'you' : 'them']++; g.audio.sfx('chime', { pitch: 1.2 });
            if (A.turn === 'you' && chance(0.6)) this.sayIn(opp, 'game_cheer');
          } else { a.up = b.up = false; A.turn = A.turn === 'you' ? 'them' : 'you'; }
          A.open = []; A.busy = false; render();
          if (deck.every((c) => c.done)) return end();
          if (A.turn === 'them') setTimeout(friendTurn, 900);
        }, 850);
      }
    };
    // the friend remembers cards it has seen (sometimes it forgets, like anyone)
    const friendTurn = () => {
      if (A.done || A.turn !== 'them') return;
      const hidden = deck.filter((c) => !c.done && !c.up);
      const known = (c) => A.seen.has(c.i) && chance(recall);
      let first = null, second = null;
      for (const a of hidden) { if (!known(a)) continue; const b = hidden.find((x) => x !== a && x.e === a.e && known(x)); if (b) { first = a; second = b; break; } }
      if (!first) { first = pick(hidden.filter((c) => !A.seen.has(c.i))) || pick(hidden); }
      flip(first);
      setTimeout(() => {
        if (A.done) return;
        if (!second) { const rest = deck.filter((c) => !c.done && !c.up); second = rest.find((x) => x.e === first.e && A.seen.has(x.i) && chance(recall)) || pick(rest.filter((c) => !A.seen.has(c.i))) || pick(rest); }
        if (second) flip(second);
      }, 750);
    };
    const end = (early) => {
      if (A.done) return; A.done = true; this.closeLayer(); this.active = null;
      if (!early || A.you + A.them > 0) this.finish('memory', { you: A.you, them: this.calm ? 0 : A.them, opp, base: 2, perPoint: 0.5, extra: `(${A.you} pairs) ` });
    };
    A.quit = () => end(true);
    this.active = A;
    render();
  }

  // ================= 🙈 Hide & Seek (in the hollow) =================
  startHide() {
    const g = this.g;
    const hiders = this.friends().filter((c) => !c.anim.sleeping).slice(0, 3);
    if (!hiders.length) { g.ui.toast('Everyone is asleep. Hide and seek after their nap? 💤'); return; }
    const A = { id: 'hide', hiders: [], props: [], done: false, t: 0, found: 0, hintT: 6, phase: 'count' };
    this.active = A;
    // hiding spots: big things in the hollow, plus a few bushes popped in if there aren't enough
    const spots = (g.items?.live?.() || []).filter((it) => (it.r || it.size || 0.04) >= 0.03 && Math.hypot(it.x, it.y) < 0.8).map((it) => ({ x: it.x, y: it.y, it }));
    const need = Math.max(0, hiders.length + 2 - spots.length);
    for (let i = 0; i < need; i++) {
      const a = (i / Math.max(1, need)) * TAU + rand(-0.4, 0.4), r = rand(0.35, 0.65), p = { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 0.05 };
      spots.push(p);
      g.items?.spawnByName?.(pick(['bush', 'tree', 'box', 'mushroom', 'pumpkin']), p).then((it) => { if (it) { A.props.push(it); p.it = it; } });
    }
    const banner = el('div', { class: 'place-banner mg-hide-banner', role: 'status' });
    g.ui.root.append(banner); A.banner = banner;
    const blind = el('div', { class: 'mg-blind' }, el('div', {}, '🙈'), el('b', {}, 'Close your eyes…'), el('span', { class: 'mg-count' }, '3'));
    document.body.append(blind); A.blind = blind;
    const free = [...spots].sort(() => Math.random() - 0.5);
    hiders.forEach((c, i) => {
      const s = free[i % free.length];
      const h = { c, spot: s, found: false, hid: false };
      A.hiders.push(h);
      c.release?.(); g.home?.release?.(c);
      c.brain?.set('use', 9999); c.using = null;
      // tuck in just behind the thing (further from the camera)
      c.moveTo(s.x + rand(-0.02, 0.02), s.y - 0.055, 0.45);
    });
    let k = 3;
    const tick = () => {
      if (A.done) return;
      k--; const cnt = blind.querySelector('.mg-count');
      if (k > 0) { cnt.textContent = String(k); g.audio.sfx('tap'); setTimeout(tick, 900); return; }
      for (const h of A.hiders) { const c = h.c; c.x = h.spot.x; c.y = h.spot.y - 0.055; c.stop(); this.setHidden(c, true); h.hid = true; }
      blind.classList.add('go'); cnt.textContent = 'Ready or not!'; setTimeout(() => blind.remove(), 700);
      A.phase = 'seek'; g.audio.sfx('giggle');
      this.hideBanner();
    };
    setTimeout(tick, 900);
    A.quit = () => this.endHide(true);
    this.hideBanner();
  }
  setHidden(c, on) { if (c.model) { c.model.root.visible = !on; c.model.shadow.visible = !on; } c.hiding = on; }
  hideBanner() {
    const A = this.active; if (!A?.banner) return;
    const left = A.hiders.filter((h) => !h.found).map((h) => h.c.name);
    A.banner.replaceChildren(el('span', {}, A.phase === 'count' ? '🙈 Counting…' : `🔎 Find ${left.join(', ')}! Tap where you think they're hiding. Listen for giggles.`), el('button', { class: 'pm-chip', onclick: () => this.endHide(true) }, 'I give up'));
  }
  hideTap(sx, sy) {
    const A = this.active, g = this.g; if (!A || A.phase !== 'seek') return true;
    let best = null, bd = 70;
    for (const h of A.hiders) { if (h.found) continue; const p = g.renderer.project(h.spot.x, h.spot.y, 0.03); const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; best = h; } }
    if (best) this.foundHider(best);
    else { const p = g.renderer.unproject(sx, sy); g.particles.burst('dust', p.x, p.y, 0.02, 5, {}); g.audio.sfx('tap', { pitch: 0.8 }); }
    return true;
  }
  foundHider(h) {
    const g = this.g, A = this.active, c = h.c; h.found = true; A.found++;
    this.setHidden(c, false); c.y = h.spot.y + 0.06; c.jump(0.6); c.setEmotion('surprised', 1.5);
    g.particles.burst('sparkle', c.x, c.y, 0.1, 14, { color: '#ffe39b' }); g.audio.sfx('giggle', { pitch: c.look.voice });
    g.after(0.5, () => { const l = lineFor(c, 'hide_found', g.chat.env(c)); if (l?.text) g.chat.say(c, l.text, l.emotion); });
    this.hideBanner();
    if (A.hiders.every((x) => x.found)) g.after(1.5, () => this.endHide(false));
  }
  updateHide(dt) {
    const A = this.active; if (A?.id !== 'hide' || A.phase !== 'seek') return;
    const g = this.g; A.t += dt; A.hintT -= dt;
    for (const h of A.hiders) if (!h.found && h.hid) { h.c.x = h.spot.x; h.c.y = h.spot.y - 0.055; h.c.stop(); }
    // hints get friendlier the longer you look (never a timer, never a fail)
    if (A.hintT <= 0) {
      A.hintT = Math.max(2.5, 9 - A.t * 0.08) * (this.calm ? 0.8 : 1);
      const h = pick(A.hiders.filter((x) => !x.found)); if (!h) return;
      g.audio.sfx('giggle', { pitch: h.c.look.voice * 1.1 });
      g.particles.burst('sparkle', h.spot.x, h.spot.y, 0.05 + Math.min(0.08, A.t * 0.002), Math.min(10, 3 + Math.floor(A.t / 10)), { color: '#fff1dc' });
      if (A.t > 45) h.c.emote('…', '#fff1dc');
    }
  }
  endHide(gaveUp) {
    const A = this.active, g = this.g; if (!A || A.done) return; A.done = true; this.active = null;
    A.blind?.remove(); A.banner?.remove();
    for (const h of A.hiders) {
      const c = h.c;
      if (!h.found) { this.setHidden(c, false); c.y = h.spot.y + 0.06; c.jump(0.5); c.setEmotion('joy', 1.5); }
      c.brain?.set('idle', 3);
      remember(c, { what: 'game:hide', clause: 'we played hide and seek', kind: 'activity', valence: 0.7, activity: 'hide and seek' });
    }
    if (gaveUp && A.hiders.some((h) => !h.found)) { const c = A.hiders.find((h) => !h.found).c; g.after(0.6, () => g.chat.say(c, pick(['here i am! that was a good spot, huh?', 'surprise! i was right here the whole time!', 'boo! hehe. i win this round!']), 'joy')); }
    // tidy away the bushes we popped in (after a moment, so it doesn't feel abrupt)
    g.after(6, () => { for (const it of A.props) { try { if (!it.dead) g.items.dispose(it); } catch (e) { console.warn(e); } } });
    if (A.found > 0 || !gaveUp) this.finish('hide', { you: A.found, them: gaveUp ? A.hiders.length - A.found : 0, opp: null, base: 2, perPoint: 1, extra: `(found ${A.found}) ` });
  }

  update(dt) {
    try { this.updateHide(dt); } catch (e) { console.warn(e); this.endHide(true); }
    if (this.active && this.g.scene !== 'game') this.quit();
  }
}

function star(ctx, x, y, r, col, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.shadowColor = col; ctx.shadowBlur = r * 1.2; ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i / 10) * TAU; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function basket(ctx, x, y, r, col, label) {
  ctx.save();
  ctx.fillStyle = col; ctx.strokeStyle = '#3a2547'; ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.35); ctx.lineTo(x + r, y - r * 0.35); ctx.lineTo(x + r * 0.75, y + r * 0.45); ctx.lineTo(x - r * 0.75, y + r * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - r * 0.35, r * 0.85, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#fff6ea'; ctx.font = `700 ${Math.max(11, r * 0.42)}px Fredoka, Nunito, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.95);
  ctx.restore();
}
