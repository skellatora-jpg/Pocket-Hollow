// Phase 14: quick games played at the table: Rock Paper Scissors, Petal Guess (word guessing), Echo Song
// (repeat the tune), 20 Questions, Riddles, Balloon Pop and the Dress-up Challenge.
// Each is (shelf, def, mode, players, opts) and ends with shelf.finish(...).
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { rand, pick, chance, clamp, TAU } from '../util.js';
import { RPS, RPS_HANDS, WordGuess, Simon, TwentyQ, QUESTIONS } from './rules.js';
import { personaFor, chooseHand } from './ai.js';
import { RIDDLES, checkRiddle } from './riddles.js';
import { CATALOGUE } from '../catalogue.js';
import { ACCESSORIES } from '../character-art.js';
import { token } from './boards.js';

const HAND_ICON = { rock: '✊', paper: '✋', scissors: '✌️' };
const youIndex = (players) => players.findIndex((p) => p.kind === 'you');
const charOf = (players) => players.find((p) => p.kind === 'char')?.c;
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

// ================= ✊ Rock Paper Scissors =================
function rps(shelf, def, mode, players) {
  const g = shelf.g, T = shelf.openTable(def, mode, players, { canvas: false }), yi = youIndex(players);
  const A = { s: RPS.setup(), hist: [[], []], over: false, busy: false };
  shelf.active = A;
  const c = charOf(players);
  const saved = yi >= 0 ? ((c.data.rpsHistory ||= [])) : null;   // your habits, remembered across games
  const hands = players.map((p) => el('div', { class: 'gm-hand' }, el('span', { class: 'gm-hand-ico' }, '❔'), el('small', {}, p.name)));
  const vs = el('div', { class: 'gm-vs' }, hands[0], el('b', { class: 'gm-count' }, 'vs'), hands[1]);
  T.stage.append(vs);
  const setHand = (i, h, shake) => { const ico = hands[i].querySelector('.gm-hand-ico'); ico.textContent = h ? HAND_ICON[h] : '✊'; ico.classList.toggle('shake', !!shake); };
  const count = vs.querySelector('.gm-count');
  const round = async (mine) => {
    if (A.over || A.busy) return; A.busy = true;
    // both hands are chosen before anything is shown, so nobody peeks
    const pick0 = mine ?? chooseHand(RPS, A.hist[1], personaFor(players[0].c, 'rps'));
    const history = yi >= 0 ? [...saved.slice(-30), ...A.hist[yi]] : A.hist[0];
    const pick1 = chooseHand(RPS, history, personaFor(players[1].c, 'rps'));
    for (const w of ['rock…', 'paper…', 'scissors…']) { count.textContent = w; setHand(0, null, true); setHand(1, null, true); g.audio.sfx('tap'); await shelf.wait(420); if (A.over) return; }
    count.textContent = 'shoot!'; setHand(0, pick0); setHand(1, pick1); g.audio.sfx('pop');
    A.s = RPS.play(A.s, pick0, pick1); A.hist[0].push(pick0); A.hist[1].push(pick1);
    if (yi >= 0) { saved.push(yi === 0 ? pick0 : pick1); if (saved.length > 40) saved.shift(); }
    const w = A.s.rounds.at(-1)[2];
    shelf.setScores(T, A.s.score);
    const cIdx = players.findIndex((p) => p.kind === 'char');
    if (w == null) shelf.note('a tie! again!');
    else if (players[w].kind === 'char') shelf.sayIn(players[w].c, 'game_good_move', {}, { gap: 1.5 });
    else if (chance(0.6)) shelf.sayIn(players[cIdx].c, 'game_gasp', {}, { gap: 1.5 });
    if (mode === 'teach' && yi >= 0) { const guess = RPS.predict(history); if (guess && A.s.rounds.length >= 2) g.after(1.2, () => shelf.note(`${c.name}: you've picked ${guess} a lot… so i'd expect you to pick ${guess}. try ${RPS.counter(RPS.counter(guess))} to surprise me!`)); }
    await shelf.wait(900);
    A.busy = false;
    const o = RPS.isOver(A.s); if (o.over) { A.over = true; buttons.forEach((b) => { b.disabled = true; }); return shelf.finish({ def, mode, players, winner: o.winner, draw: o.draw, scores: A.s.score }); }
    count.textContent = 'vs'; T.status.textContent = yi >= 0 ? 'Pick your hand!' : '';
    if (yi < 0) round();
  };
  const buttons = RPS_HANDS.map((h) => el('button', { class: 'gm-big', onclick: () => round(h), 'aria-label': h }, HAND_ICON[h], el('small', {}, h)));
  if (yi >= 0) { T.bar.append(...buttons); T.status.textContent = 'Pick your hand! First to 3.'; }
  shelf.setScores(T, [0, 0]);
  A.quit = () => { A.over = true; shelf.closeTable(); shelf.active = null; };
  shelf.showHowOnce(def).then(() => { if (yi < 0) round(); else if (mode === 'teach') shelf.sayIn(c, 'game_teach', {}, { force: true }); });
}

// ================= 🌼 Petal Guess =================
const WORDS = ['apple', 'teacup', 'lantern', 'mushroom', 'pumpkin', 'moonbeam', 'firefly', 'blanket', 'cupcake', 'snowflake', 'butterfly', 'acorn', 'kettle', 'pillow', 'rainbow', 'cottage', 'cocoa', 'honey', 'feather', 'ribbon', 'bubble', 'dandelion', 'cauldron', 'starlight', 'pebble', 'muffin', 'puddle', 'whisker', 'meadow', 'clover'];
function wordFor(g, c) {
  const ok = (w) => /^[a-z]+( [a-z]+)?$/.test(w) && w.replace(' ', '').length >= 3 && w.length <= 12;
  const own = [...(c?.data.words || []), ...Object.keys(c?.data.itemOpinions || {}), ...Object.keys(g.save.data.discovered || {})].map((w) => String(w).toLowerCase()).filter(ok);
  return pick(own.length && chance(0.75) ? own : WORDS);
}
const DICT = [...new Set([...WORDS, ...CATALOGUE.map((e) => e.name.toLowerCase())])];
function hangman(shelf, def, mode, players) {
  const g = shelf.g, yi = youIndex(players), T = shelf.openTable(def, mode, players);
  const setter = yi >= 0 ? players[1 - yi] : players[0], guesser = yi >= 0 ? players[yi] : players[1];
  let s = WordGuess.setup(2, { word: wordFor(g, setter.c), petals: shelf.calm ? 9 : 7 });
  const A = { over: false, falling: [] }; shelf.active = A;
  const dict = [...new Set([...DICT, ...(setter.c?.data.words || []), s.word])];
  const keys = el('div', { class: 'gm-keys' }, ...'abcdefghijklmnopqrstuvwxyz'.split('').map((l) => el('button', { class: 'gm-key', 'data-l': l, onclick: () => guess(l) }, l)));
  if (guesser.kind === 'you') T.bar.append(keys, el('button', { class: 'pm-chip', onclick: () => hint() }, '💡 Hint'));
  const draw = () => {
    const ctx = T.ctx; if (!ctx || T.closed) return; const W = T.W, H = T.H; ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.36, R = Math.min(W, H) * 0.13, left = s.petals - s.misses;
    ctx.strokeStyle = '#7fb89a'; ctx.lineWidth = R * 0.12; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx - R * 0.4, cy + R * 1.6, cx, H * 0.7); ctx.stroke();
    ctx.fillStyle = '#9fe3c8'; ctx.beginPath(); ctx.ellipse(cx - R * 0.45, cy + R * 1.4, R * 0.4, R * 0.16, -0.5, 0, TAU); ctx.fill();
    for (let i = 0; i < s.petals; i++) { if (i >= left) continue; const a = (i / s.petals) * TAU - Math.PI / 2; ctx.save(); ctx.translate(cx + Math.cos(a) * R * 0.75, cy + Math.sin(a) * R * 0.75); ctx.rotate(a); ctx.fillStyle = '#ffb3c7'; ctx.strokeStyle = '#d4607e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.55, R * 0.3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
    for (const f of A.falling) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 2); ctx.translate(f.x * W, f.y * H); ctx.rotate(f.r); ctx.fillStyle = '#ffb3c7'; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.5, R * 0.27, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    token(ctx, cx, cy, R * 0.5, '#ffe39b', { face: true });
    const shown = WordGuess.shown(s).split('').join(' ');
    ctx.fillStyle = '#fff1dc'; ctx.font = `600 ${Math.min(W / (shown.length * 0.62 + 2), H * 0.09)}px Fredoka, Nunito, system-ui`; ctx.textAlign = 'center'; ctx.fillText(shown, cx, H * 0.86);
    const wrong = s.guessed.filter((l) => !s.word.includes(l)).join(' ');
    ctx.fillStyle = 'rgba(255,179,199,0.8)'; ctx.font = `${Math.min(W, H) * 0.035}px Fredoka, Nunito, system-ui`; ctx.fillText(wrong ? 'not in it: ' + wrong : '', cx, H * 0.95);
  };
  T.draw = draw;
  const anim = () => { if (T.closed) return; for (const f of A.falling) { f.t += 1 / 60; f.y += 0.004; f.x += Math.sin(f.t * 3) * 0.002; f.r += 0.03; } A.falling = A.falling.filter((f) => f.t < 2); draw(); T.raf = requestAnimationFrame(anim); };
  T.raf = requestAnimationFrame(anim);
  const status = () => { T.status.textContent = A.over ? '' : guesser.kind === 'you' ? `Guess ${setter.name}'s word! ${s.petals - s.misses} petals left` : `${guesser.name} is guessing ${setter.name}'s word…`; shelf.setScores(T, players.map((p) => (p === guesser ? s.petals - s.misses : ''))); };
  const guess = (l) => {
    if (A.over || s.guessed.includes(l)) return;
    s = WordGuess.applyMove(s, l);
    keys.querySelector(`[data-l="${l}"]`)?.classList.add(s.word.includes(l) ? 'hit' : 'miss');
    if (s.word.includes(l)) { g.audio.sfx('chime', { pitch: 1.1 }); if (setter.kind === 'char' && chance(0.4)) shelf.sayIn(setter.c, 'game_nervous'); }
    else { g.audio.sfx('tap', { pitch: 0.7 }); A.falling.push({ x: 0.5 + rand(-0.05, 0.05), y: 0.36, t: 0, r: rand(TAU) }); if (setter.kind === 'char' && chance(0.35)) shelf.sayIn(setter.c, 'game_good_move'); }
    status(); draw();
    const o = WordGuess.isOver(s);
    if (o.over) {
      A.over = true; T.status.textContent = o.winner === 0 ? `It was "${s.word}"! Found it!` : `The word was "${s.word}".`;
      const wi = o.winner === 0 ? players.indexOf(guesser) : players.indexOf(setter);
      shelf.finish({ def, mode, players, winner: wi, scores: players.map((p) => (p === guesser ? s.petals - s.misses : 0)) });
    }
  };
  const hint = () => {
    if (A.over) return; const c = setter.c || charOf(players);
    const l = WordGuess.bestGuess(s, dict, 1), cat = CATALOGUE.find((e) => e.name === s.word);
    shelf.note(`${c.name}: ${cat ? `it's a kind of ${cat.tags.category} ${cat.emoji}. ` : ''}maybe try "${l}"?`);
  };
  const key = (e) => { if (/^[a-z]$/i.test(e.key) && guesser.kind === 'you' && !A.over) { guess(e.key.toLowerCase()); e.preventDefault(); } };
  addEventListener('keydown', key);
  A.quit = () => { A.over = true; shelf.closeTable(); shelf.active = null; };
  T.onClose = () => removeEventListener('keydown', key);
  const aiTurn = async () => { while (!A.over && !T.closed) { await shelf.wait(rand(900, 1500)); if (A.over || T.closed) break; guess(WordGuess.bestGuess(s, dict, personaFor(guesser.c, 'hangman').skill)); } };
  status(); requestAnimationFrame(draw);
  shelf.showHowOnce(def).then(() => {
    if (setter.kind === 'char') shelf.note(`${setter.name}: i'm thinking of a word with ${s.word.replace(/ /g, '').length} letters${s.word.includes(' ') ? ' (two words!)' : ''}.`);
    if (mode === 'teach') g.after(1.5, () => hint());
    if (guesser.kind === 'char') aiTurn();
  });
}

// ================= 🎵 Echo Song =================
const PAD = [{ col: '#9fe3c8', note: 72 }, { col: '#ffc3a0', note: 76 }, { col: '#c9b0f0', note: 79 }, { col: '#ffe39b', note: 84 }];
function simon(shelf, def, mode, players) {
  const g = shelf.g, T = shelf.openTable(def, mode, players, { canvas: false }), yi = youIndex(players);
  const solo = players[1]?.shadow;
  const coop = shelf.calm && yi >= 0;
  let s = Simon.setup();
  const A = { over: false, input: null, round: 0 }; shelf.active = A;
  const pads = PAD.map((p, i) => el('button', { class: 'gm-pad', style: { background: p.col }, 'aria-label': `bell ${i + 1}`, onclick: () => A.input?.(i) }));
  T.stage.append(el('div', { class: 'gm-pads' }, ...pads));
  const flash = async (i, ms = 380) => { pads[i].classList.add('lit'); g.audio.sfx('note', { note: PAD[i].note }); await shelf.wait(ms); pads[i].classList.remove('lit'); await shelf.wait(110); };
  const playSeq = async () => { T.status.textContent = 'Listen…'; await shelf.wait(500); for (const p of s.seq) { if (A.over) return; await flash(p, Math.max(220, 420 - s.seq.length * 12)); } };
  const youRepeat = () => new Promise((res) => { let st = { ...s, pos: 0 }; T.status.textContent = 'Your turn: play it back!'; A.input = (i) => { if (A.over) return; flash(i, 200); st = Simon.applyMove(st, i); if (st.failed) { A.input = null; res(false); } else if (Simon.roundDone(st)) { A.input = null; res(true); } }; });
  const charRepeat = async (p) => {
    const pr = personaFor(p.c, 'simon'); T.status.textContent = `${p.name}'s turn…`;
    const perNote = clamp(0.985 - (1 - pr.skill) * 0.05 - pr.slip * 0.1 - s.seq.length * 0.004, 0.75, 0.995) * (shelf.calm ? 1.01 : 1);
    for (const n of s.seq) { await shelf.wait(rand(250, 420)); if (A.over) return false; if (!chance(perNote)) { await flash((n + 1 + Math.floor(rand(3))) % 4, 260); return false; } await flash(n, 260); }
    return true;
  };
  const loop = async () => {
    while (!A.over && !T.closed) {
      s = Simon.grow(s, Math.floor(rand(4))); A.round = s.seq.length; shelf.setScores(T, players.map(() => A.round - 1));
      await playSeq(); if (A.over) return;
      const ok = [];
      for (const p of (solo ? [players[0]] : players)) { ok.push(p.kind === 'you' ? await youRepeat() : await charRepeat(p)); if (A.over) return; await shelf.wait(300); if (!ok.at(-1) && coop) break; }
      const fails = ok.map((x) => !x);
      if (fails.some(Boolean) || A.round >= 14) {
        A.over = true;
        const score = A.round - (fails.every((x) => x) ? 1 : fails.some(Boolean) ? 1 : 0);
        if (solo || coop) return shelf.finish({ def, mode, players: solo ? [players[0]] : players, solo: true, score, coop });
        const draw = A.round >= 14 && !fails.some(Boolean) || fails.every(Boolean);
        T.status.textContent = draw ? (A.round >= 14 ? 'A perfect duet!' : 'You both slipped!') : '';
        return shelf.finish({ def, mode, players, winner: draw ? null : fails[0] ? 1 : 0, draw, scores: players.map(() => score) });
      }
      g.audio.sfx('chime', { pitch: 1 + A.round * 0.02 });
      if (A.round % 3 === 0) { const c = charOf(players); if (c) shelf.sayIn(c, 'game_cheer', {}, { gap: 2 }); }
    }
  };
  A.quit = () => { A.over = true; A.input = null; shelf.closeTable(); shelf.active = null; };
  shelf.showHowOnce(def).then(loop);
}

// ================= ❓ 20 Questions =================
function itemPool(g) {
  const disc = Object.keys(g.save.data.discovered || {});
  const known = CATALOGUE.filter((e) => disc.includes(e.name));
  const extra = CATALOGUE.filter((e) => !disc.includes(e.name) && hash(e.name) % 3 === 0);
  return [...known, ...extra].slice(0, 140);
}
function twentyq(shelf, def, mode, players) {
  const g = shelf.g, yi = youIndex(players), T = shelf.openTable(def, mode, players, { canvas: false });
  const A = { over: false }; shelf.active = A;
  const pool = itemPool(g);
  A.quit = () => { A.over = true; shelf.closeTable(); shelf.active = null; };
  const log = el('div', { class: 'gm-log', 'aria-live': 'polite' }); T.stage.append(log);
  const add = (who, text, cls = '') => { log.append(el('p', { class: cls }, el('b', {}, who + ': '), text)); log.scrollTop = 1e6; };
  const count = (st) => TwentyQ.count(st);
  const status = (st) => { T.status.textContent = `${count(st)} / 20 questions`; };

  // friend guesses (your thing, or another friend's thing when watching)
  const theyGuess = (asker, holderName, secret, answerFn) => {
    let st = TwentyQ.setup(2, { pool });
    const step = async () => {
      if (A.over || T.closed) return; status(st);
      const o = TwentyQ.isOver(st);
      if (o.over) { A.over = true; return shelf.finish({ def, mode, players, winner: o.winner === 0 ? players.indexOf(asker) : players.findIndex((p) => p !== asker) }); }
      await shelf.wait(rand(700, 1200)); if (A.over) return;
      const Q = TwentyQ.bestQuestion(st, pool);
      if (!Q || st.cands.length <= 2 || count(st) >= 17) {
        const guess = st.cands.length ? pick(st.cands) : pick(pool).name;
        const e = pool.find((p) => p.name === guess);
        add(asker.name, `is it… ${e?.emoji || ''} ${guess}?`);
        const yes = await answerFn({ guess });
        st = TwentyQ.guess(st, guess, yes ? guess : '__no__');
        if (yes) { add(holderName, 'yes!', 'yes'); g.audio.sfx('chime', { pitch: 1.2 }); } else { add(holderName, 'nope!', 'no'); if (chance(0.5)) shelf.sayIn(asker.c, 'game_thinking', {}, { gap: 1 }); }
        if (!yes && !st.cands.length) st.cands = pool.map((p) => p.name).filter((n) => !st.guesses.includes(n));
        return step();
      }
      add(asker.name, Q.q);
      const ans = await answerFn({ q: Q });
      add(holderName, ans === 'maybe' ? 'not sure…' : ans, ans);
      st = TwentyQ.answer(st, pool, Q.id, ans);
      step();
    };
    step();
  };
  // you guess a friend's thing
  const youGuess = (holder) => {
    const fav = Object.keys(holder.c.data.itemOpinions || {}).filter((k) => pool.some((p) => p.name === k));
    const want = fav.length && chance(0.5) ? pick(fav) : pick(pool).name;
    const secret = pool.find((p) => p.name === want) || pool[0];
    let st = TwentyQ.setup(2, { pool }); status(st);
    add(holder.name, 'okay, i\'m thinking of something in the hollow. ask away!');
    const qs = el('div', { class: 'pm-chips gm-qs' }, ...QUESTIONS.map((Q) => el('button', { class: 'pm-chip', onclick: (e) => { if (A.over) return; e.currentTarget.disabled = true; add('you', Q.q); const yes = Q.test(secret.tags); add(holder.name, yes ? 'yes!' : 'no.', yes ? 'yes' : 'no'); st = TwentyQ.answer(st, pool, Q.id, yes ? 'yes' : 'no'); status(st); check(); } }, Q.q)));
    const input = el('input', { class: 'pm-input', placeholder: 'Guess the thing…', list: 'gm-items', 'aria-label': 'Your guess' });
    const dl = el('datalist', { id: 'gm-items' }, ...pool.map((p) => el('option', { value: p.name })));
    const form = el('form', { class: 'gm-guess', onsubmit: (e) => { e.preventDefault(); const v = input.value.trim().toLowerCase(); if (!v || A.over) return; input.value = ''; add('you', `is it ${v}?`); st = TwentyQ.guess(st, v, secret.name); const right = st.solved || (secret.name.includes(v) && v.length > 3); if (right) st.solved = true; add(holder.name, right ? `yes!! it was ${secret.emoji} ${secret.name}!` : 'nope!', right ? 'yes' : 'no'); status(st); check(); } }, input, dl, el('button', { class: 'pm-chip mint' }, 'Guess'));
    T.bar.append(qs, form);
    const check = () => { const o = TwentyQ.isOver(st); if (!o.over) return; A.over = true; if (!st.solved) add(holder.name, `it was ${secret.emoji} ${secret.name}! hehe.`); shelf.finish({ def, mode, players, winner: st.solved ? yi : players.indexOf(holder) }); };
    if (mode === 'teach') shelf.note(`${holder.name}: start with big questions, like "is it food?". each answer cuts the list in half!`);
  };

  shelf.showHowOnce(def).then(() => {
    if (yi < 0) { // watch: friend 0 thinks, friend 1 asks
      const secret = pick(pool); add(players[0].name, `(whispers) i'm thinking of something…`);
      theyGuess(players[1], players[0].name, secret, async ({ q, guess }) => { await shelf.wait(500); return guess ? guess === secret.name : q.test(secret.tags) ? 'yes' : 'no'; });
      return;
    }
    const holder = players[1 - yi];
    const choose = el('div', { class: 'pm-chips' },
      el('button', { class: 'pm-chip mint', onclick: () => { choose.remove(); pickSecret(); } }, `🤔 ${holder.name} guesses my thing`),
      el('button', { class: 'pm-chip mint', onclick: () => { choose.remove(); youGuess(holder); } }, `🔎 I guess ${holder.name}'s thing`));
    T.bar.append(choose);
    const pickSecret = () => {
      const opts = pool.slice().sort(() => Math.random() - 0.5).slice(0, 12);
      T.status.textContent = 'Pick your secret thing (they won\'t peek!)';
      const grid = el('div', { class: 'pm-chips gm-secret' }, ...opts.map((p) => el('button', { class: 'pm-chip', onclick: () => { grid.remove(); start(p); } }, `${p.emoji} ${p.name}`)));
      T.bar.append(grid);
    };
    const start = (secret) => {
      const reminder = el('div', { class: 'gm-secret-note' }, `your secret: ${secret.emoji} ${secret.name}`);
      T.stage.prepend(reminder);
      theyGuess(players[1 - yi], 'you', secret, ({ q, guess }) => new Promise((res) => {
        const truth = guess ? guess === secret.name : q.test(secret.tags);
        if (mode === 'teach') shelf.note(`psst: the true answer is "${truth ? 'yes' : 'no'}"`);
        const done = (v) => { row.remove(); res(guess ? v === 'yes' : v); };
        const row = el('div', { class: 'pm-chips' }, el('button', { class: 'pm-chip mint', onclick: () => done('yes') }, '👍 Yes'), el('button', { class: 'pm-chip', onclick: () => done('no') }, '👎 No'), guess ? null : el('button', { class: 'pm-chip', onclick: () => done('maybe') }, '🤷 Not sure'));
        T.bar.append(row); row.querySelector('button').focus({ preventScroll: true });
      }));
    };
  });
}

// ================= 🦉 Riddles =================
function riddles(shelf, def, mode, players) {
  const g = shelf.g, yi = youIndex(players), T = shelf.openTable(def, mode, players, { canvas: false });
  const seen = (g.save.data.games.riddlesSeen ||= []);
  const fresh = RIDDLES.filter((r) => !seen.includes(r.q)); if (fresh.length < 10) seen.length = 0;
  const set = (fresh.length >= 10 ? fresh : RIDDLES).slice().sort(() => Math.random() - 0.5).slice(0, 5);
  const asker = yi >= 0 ? players[1 - yi] : players[0], answerer = yi >= 0 ? players[yi] : players[1];
  const A = { over: false, i: 0, score: 0, tries: 0 }; shelf.active = A;
  const card = el('div', { class: 'gm-riddle' }); const out = el('div', { class: 'gm-log' }); T.stage.append(card, out);
  const add = (who, text, cls = '') => { out.append(el('p', { class: cls }, el('b', {}, who + ': '), text)); out.scrollTop = 1e6; };
  const input = el('input', { class: 'pm-input', placeholder: 'Your answer…', 'aria-label': 'Your answer', autocomplete: 'off' });
  const form = el('form', { class: 'gm-guess', onsubmit: (e) => { e.preventDefault(); answer(input.value); input.value = ''; } }, input, el('button', { class: 'pm-chip mint' }, 'Answer'));
  const hintBtn = el('button', { class: 'pm-chip', onclick: () => hint() }, '💡 Hint'), give = el('button', { class: 'pm-chip', onclick: () => reveal(false) }, '🙈 Tell me');
  if (answerer.kind === 'you') T.bar.append(form, hintBtn, give);
  const status = () => { T.status.textContent = `Riddle ${Math.min(5, A.i + 1)} of 5 · solved ${A.score}`; shelf.setScores(T, players.map((p) => (p === answerer ? A.score : ''))); };
  const ask = () => {
    const r = set[A.i]; A.tries = 0; seen.push(r.q); if (seen.length > 250) seen.shift();
    card.textContent = r.q; add(asker.name, r.q); status();
    if (mode === 'teach') g.after(0.8, () => hint());
    if (answerer.kind === 'char') aiAnswer();
    else input.focus({ preventScroll: true });
  };
  const hint = () => { const r = set[A.i]; if (!r) return; const a = r.a; shelf.note(`${asker.name}: it starts with "${a[0]}" and has ${a.replace(/ /g, '').length} letters${a.includes(' ') ? ' (two words)' : ''}.`); };
  const next = async () => { A.i++; await shelf.wait(1300); if (A.over) return; if (A.i >= set.length) return done(); ask(); };
  const reveal = (right) => { const r = set[A.i]; if (!r || A.over) return; if (!right) add(asker.name, `it's ${r.a}! hehe.`, 'no'); next(); };
  const answer = (v) => {
    const r = set[A.i]; if (!r || A.over || !String(v).trim()) return;
    add(answerer.name, v);
    if (checkRiddle(r, v)) { A.score++; add(asker.name, pick(['yes! you got it!', 'correct!', 'ooh, clever!', 'that\'s it!']), 'yes'); g.audio.sfx('chime', { pitch: 1.2 }); status(); next(); }
    else { A.tries++; g.audio.sfx('tap', { pitch: 0.7 }); if (A.tries >= 3) reveal(false); else { add(asker.name, pick(['not quite!', 'hmm, nope. try again?', 'close-ish? no. try again!']), 'no'); if (A.tries === 1) hint(); } }
  };
  const aiAnswer = async () => {
    const pr = personaFor(answerer.c, 'riddles'), r = set[A.i];
    await shelf.wait(rand(1500, 2600)); if (A.over) return;
    if (chance(0.35 + pr.skill * 0.5)) answer(r.a); else { answer(pick(RIDDLES).a); await shelf.wait(1200); if (A.over || set[A.i] !== r) return; if (chance(0.5)) answer(r.a); else reveal(false); }
  };
  const done = () => {
    A.over = true; card.textContent = `${A.score} of 5 solved!`;
    shelf.finish({ def, mode, players: answerer.kind === 'you' ? [answerer, asker] : [answerer, asker], solo: true, score: A.score });
  };
  A.quit = () => { A.over = true; shelf.closeTable(); shelf.active = null; };
  shelf.showHowOnce(def).then(ask);
}

// ================= 🎈 Balloon Pop =================
function balloons(shelf, def, mode, players) {
  const g = shelf.g, yi = youIndex(players), T = shelf.openTable(def, mode, players);
  const A = { t: 0, dur: shelf.calm ? 50 : 40, b: [], spawn: 0, score: players.map(() => 0), done: false, hands: players.map(() => ({ x: 0.5, y: 0.6, target: null, cool: 0 })) };
  shelf.active = A;
  const pal = ['#ffb3c7', '#9fe3c8', '#c9b0f0', '#ffc3a0', '#b8e0f0'];
  const pop = (b, i) => { b.pop = 0.001; A.score[i] += b.gold ? 3 : 1; g.audio.sfx('pop', { pitch: rand(0.9, 1.3) }); shelf.setScores(T, A.score); };
  T.cv.addEventListener('pointerdown', (e) => {
    if (A.done || yi < 0) return; const r = T.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const b = A.b.filter((q) => !q.pop).sort((p, q) => Math.hypot(p.x - x, (p.y - y) * 1.4) - Math.hypot(q.x - x, (q.y - y) * 1.4))[0];
    if (b && Math.hypot(b.x - x, (b.y - y) * T.H / T.W) < b.r * 1.5) pop(b, yi);
  });
  for (let k = 0; k < 6; k++) A.b.push({ x: rand(0.1, 0.9), y: rand(0.45, 1.05), v: rand(0.12, 0.2), r: rand(0.04, 0.055), col: pick(pal), gold: false, sw: rand(TAU), pop: 0 });
  let last = performance.now(); const t0 = last;
  const frame = (now) => {
    if (A.done || T.closed) return;
    const dt = Math.min(0.05, (now - last) / 1000) * (shelf.speed || 1); last = now; A.t = (now - t0) / 1000 * (shelf.speed || 1);
    A.spawn -= dt;
    if (A.t < A.dur - 2 && A.spawn <= 0) { A.spawn = rand(0.3, 0.6) * (shelf.calm ? 1.3 : 1); const gold = chance(0.1); A.b.push({ x: rand(0.08, 0.92), y: 1.1, v: rand(0.12, 0.22) * (shelf.calm ? 0.8 : 1), r: rand(0.04, 0.055), col: gold ? '#ffd54a' : pick(pal), gold, sw: rand(TAU), pop: 0 }); }
    for (const b of A.b) { if (b.pop) { b.pop += dt * 4; continue; } b.y -= b.v * dt; b.x += Math.sin(A.t * 1.5 + b.sw) * 0.0008; }
    A.b = A.b.filter((b) => b.y > -0.15 && b.pop < 1);
    // friends' paws: aim at the nearest balloon, with a little reaction time
    players.forEach((p, i) => {
      if (p.kind !== 'char') return; const h = A.hands[i], pr = personaFor(p.c, 'balloons');
      h.cool -= dt;
      if (!h.target || h.target.pop || h.target.y < -0.05) h.target = A.b.filter((b) => !b.pop && b.y < 0.95).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0] || null;
      if (h.target) { const sp = (0.5 + pr.skill * 0.9) * dt; h.x += clamp(h.target.x - h.x, -sp, sp); h.y += clamp(h.target.y - h.y, -sp, sp); if (Math.hypot(h.target.x - h.x, h.target.y - h.y) < 0.03 && h.cool <= 0) { if (chance(0.6 + pr.skill * 0.35)) pop(h.target, i); h.cool = rand(0.35, 0.7) / (0.6 + pr.skill); h.target = null; } }
    });
    // draw
    const ctx = T.ctx, W = T.W, H = T.H, S = Math.min(W, H);
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fb8e8'); gr.addColorStop(1, '#ffd9c2'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const mk = A.t / A.dur; ctx.fillStyle = 'rgba(255,241,220,0.9)'; ctx.beginPath(); ctx.arc(W * (0.08 + mk * 0.84), H * (0.16 - Math.sin(mk * Math.PI) * 0.08), S * 0.03, 0, TAU); ctx.fill();
    for (const b of A.b) {
      const x = b.x * W, y = b.y * H, r = b.r * S;
      if (b.pop) { ctx.strokeStyle = b.col; ctx.lineWidth = 3; ctx.globalAlpha = 1 - b.pop; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * b.pop, y + Math.sin(a) * r * b.pop); ctx.lineTo(x + Math.cos(a) * r * (0.6 + b.pop * 1.4), y + Math.sin(a) * r * (0.6 + b.pop * 1.4)); ctx.stroke(); } ctx.globalAlpha = 1; continue; }
      ctx.strokeStyle = 'rgba(80,50,90,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x + r * 0.3, y + r * 2, x, y + r * 2.8); ctx.stroke();
      const gg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.1); gg.addColorStop(0, '#fffaf2'); gg.addColorStop(0.3, b.col); gg.addColorStop(1, b.col); ctx.fillStyle = gg;
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.86, r, 0, 0, TAU); ctx.fill();
      if (b.gold) { ctx.fillStyle = '#fff'; ctx.font = `${r * 0.8}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', x, y); }
    }
    players.forEach((p, i) => { if (p.kind !== 'char') return; const h = A.hands[i]; token(ctx, h.x * W, h.y * H, S * 0.025, p.col, { face: false }); ctx.fillStyle = '#3a2547'; ctx.font = `${Math.max(11, S * 0.025)}px Fredoka, Nunito, system-ui`; ctx.textAlign = 'center'; ctx.fillText(p.name, h.x * W, h.y * H + S * 0.05); });
    if (A.t >= A.dur) return end(false);
    T.raf = requestAnimationFrame(frame);
  };
  const end = (early) => {
    if (A.done) return; A.done = true; cancelAnimationFrame(T.raf);
    if (early && !A.score.some(Boolean)) { shelf.closeTable(); shelf.active = null; return; }
    const coop = shelf.calm && yi >= 0;
    const [a, b] = A.score;
    shelf.finish({ def, mode, players, winner: a === b ? null : a > b ? 0 : 1, draw: a === b, scores: A.score, coop });
  };
  A.quit = () => { if (A.done) { shelf.closeTable(); shelf.active = null; return; } end(true); if (shelf.table) { shelf.closeTable(); shelf.active = null; } };
  shelf.setScores(T, A.score);
  T.status.textContent = yi >= 0 ? 'Tap the balloons!' : '';
  shelf.showHowOnce(def).then(() => { last = performance.now(); T.raf = requestAnimationFrame(frame); });
}

// ================= 👗 Dress-up Challenge =================
const THEMES = [
  { name: 'Moonlit tea party', icon: '🌙', cols: ['#3b3a78', '#c9b0f0', '#fff1dc', '#2b1d33', '#8e7aa8'] },
  { name: 'Spring picnic', icon: '🌷', cols: ['#9fe3c8', '#ffc3a0', '#ffe39b', '#ffb3c7', '#a9c98a'] },
  { name: 'Autumn leaves', icon: '🍂', cols: ['#e8946c', '#b5674e', '#ffe39b', '#7a5a3a', '#d4607e'] },
  { name: 'Snowy day', icon: '❄️', cols: ['#fff1dc', '#b8e0f0', '#e6e8ff', '#c9b0f0', '#7a86c8'] },
  { name: 'Star festival', icon: '✨', cols: ['#ffe39b', '#3b3a78', '#c9b0f0', '#fff1dc', '#2b1d33'] },
  { name: 'Garden party', icon: '🌿', cols: ['#7fbf9a', '#ffb3c7', '#fff1dc', '#a9c98a', '#ffe39b'] },
];
const cdist = (a, b) => { const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b); return Math.hypot(r1 - r2, g1 - g2, b1 - b2); };
function judgeScore(judge, outfit, theme) {
  let v = 2;
  const cols = Object.values(outfit.cols).filter(Boolean);
  const themed = cols.filter((c) => theme.cols.some((t) => cdist(c, t) < 70)).length; v += Math.min(2, themed);
  const jl = judge.data.look || {}; if (cols.some((c) => [jl.cloak, jl.hat, jl.color, jl.dress].filter(Boolean).some((j) => cdist(c, j) < 60))) v += 1;
  if (outfit.acc) v += hash(judge.id + outfit.acc) % 3 === 0 ? 1 : hash(judge.id + outfit.acc) % 3 === 1 ? 0.5 : 0;
  if (themed === 0) v -= 1;
  return clamp(Math.round(v), 1, 5);
}
function dressup(shelf, def, mode, players) {
  const g = shelf.g, yi = youIndex(players);
  const model = yi >= 0 ? players[1 - yi].c : players[0].c; if (!model || !g.styleSys) return;
  const theme = pick(THEMES), before = JSON.parse(JSON.stringify(model.data.look));
  const parts = g.styleSys.partsFor(model).filter((k) => ['hat', 'cloak', 'dress', 'color', 'ribbon'].includes(k)).slice(0, 3);
  const outfit = { cols: Object.fromEntries(parts.map((k) => [k, model.data.look[k]])), acc: model.data.look.acc || null };
  const T = shelf.openTable(def, mode, players, { canvas: false }); T.L.classList.add('gm-dress');
  const A = { over: false }; shelf.active = A;
  g.renderer.setView?.(model.x, model.y, true, innerWidth < 600 ? 0.55 : 0.6);
  model.brain?.set('use', 9999); model.stop?.(); model.lookAt?.(...g.chat.cameraSpot(model), 99);
  const apply = (patch) => { g.styleSys.setLook(model, patch, { quiet: true }); };
  T.status.textContent = `Theme: ${theme.icon} ${theme.name}`;
  const rows = parts.map((k) => el('div', { class: 'gm-drow' }, el('small', {}, k), el('div', { class: 'gm-sws' }, ...[...new Set([...theme.cols, ...g.styleSys.palette(k)])].slice(0, 10).map((c) => el('button', { class: 'st-sw', style: { background: c }, 'aria-label': `${k} ${c}`, onclick: () => { outfit.cols[k] = c; apply({ [k]: c }); } })))));
  const accs = [null, ...ACCESSORIES.filter((a) => g.styleSys.has(a))];
  const accRow = el('div', { class: 'gm-drow' }, el('small', {}, 'extra'), el('div', { class: 'pm-chips' }, ...accs.map((a) => el('button', { class: 'pm-chip', onclick: () => { outfit.acc = a; apply({ acc: a }); } }, a ? a.replace('acc_', '') : 'none'))));
  const judgesOf = () => { const j = g.world.characters.filter((c) => c !== model); return j.length ? j : [model]; };
  const judge = async () => {
    if (A.over) return; A.over = true; T.bar.replaceChildren(); T.status.textContent = `Judging: ${theme.icon} ${theme.name}`;
    model.cheer?.(); model.trick?.('spin', 1, 1.4);
    let total = 0; const js = judgesOf(); const cards = el('div', { class: 'gm-judges' }); T.stage.replaceChildren(cards);
    for (const j of js) {
      await shelf.wait(1100); if (T.closed) return;
      const sc = judgeScore(j, outfit, theme); total += sc;
      const l = lineFor(j, sc >= 4 ? 'game_judge_love' : 'game_judge_meh', g.chat.env(j));
      cards.append(el('div', { class: 'pm-card gm-judge' }, el('b', {}, j === model ? `${j.name} (mirror)` : j.name), el('span', { class: 'gm-hearts' }, '💗'.repeat(sc) + '🤍'.repeat(5 - sc)), el('small', {}, l?.text || '')));
      if (l?.text) g.chat.pushLog?.(j.name, l.text);
      g.audio.sfx(sc >= 4 ? 'chime' : 'tap', { pitch: 0.9 + sc * 0.08 });
    }
    const avg = total / js.length;
    shelf.finish({ def, mode, players: yi >= 0 ? [players[yi], players[1 - yi]] : [players[0]], solo: true, score: Math.round(avg * 2), coop: true });
    T.bar.prepend(el('button', { class: 'pm-chip mint', onclick: () => { keep(true); } }, '💾 Keep this look'), el('button', { class: 'pm-chip', onclick: () => keep(false) }, '↩ Change back'));
  };
  const keep = (yes) => {
    if (!yes) { const base = before.base; model.data.look = before; if (base) model.data.look.base = base; g.styleSys.rebuild(model); }
    else { if (!model.data.look.base) model.data.look.base = before.base || before; g.styleSys.reactRestyle?.(model); }
    cleanup();
  };
  T.onClose = () => { g.renderer.setView?.(0, 0, false); model.brain?.set('idle', 2); };
  const cleanup = () => { shelf.closeTable(); shelf.active = null; };
  A.quit = () => { if (!A.over) keep(false); else cleanup(); };
  if (yi >= 0) { T.bar.append(...rows, accRow, el('button', { class: 'pm-chip mint gm-ready', onclick: judge }, '✨ Ready for the judges')); if (mode === 'teach') shelf.note(`${model.name}: pick colours that match the theme… and maybe the judges' favourite colours!`); }
  else { // watch: they dress themselves, picking from the theme with their own taste
    (async () => { for (const k of parts) { await shelf.wait(900); if (A.over) return; const c = chance(0.7) ? pick(theme.cols) : pick(g.styleSys.palette(k)); outfit.cols[k] = c; apply({ [k]: c }); } await shelf.wait(700); const a = pick(accs); outfit.acc = a; apply({ acc: a }); await shelf.wait(900); judge(); })();
  }
}

// Star Catch is played by minigames.js; here it's just routed.
export const OVERLAY_GAMES = { rps, hangman, simon, twentyq, riddles, balloons, dressup, starcatch: (shelf) => shelf.g.minigames?.start('starcatch'), fishing: (shelf) => shelf.g.minigames?.start('fishing') };
export { THEMES, judgeScore };
