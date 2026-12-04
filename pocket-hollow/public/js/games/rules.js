// Phase 14: pure game rules. No DOM, no game objects, so they can be tested in Node (npm run test-games).
// Every turn-based game follows the same interface:
//   setup(players, opts) -> state          state.turn = index of the player to move
//   legalMoves(state)    -> [move]
//   applyMove(state, m)  -> new state      (never mutates; throws on an illegal move)
//   isOver(state)        -> { over, winner: index|null, draw }
//   evaluate(state, p)   -> number         (heuristic for the AI, from player p's view)
//   explain(state, m)    -> short text     (what a teacher would say about a move)
const clone = (s) => JSON.parse(JSON.stringify(s));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function isLegal(G, s, m) { return G.legalMoves(s).some((x) => same(x, m)); }
function guard(G, s, m) { if (G.isOver(s).over) throw new Error('game is over'); if (!isLegal(G, s, m)) throw new Error('illegal move ' + JSON.stringify(m)); }

// ================= Tic-tac-toe (3x3, and 4x4 with four in a row) =================
function linesFor(n, k) {
  const L = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = []; for (let i = 0; i < k; i++) { const rr = r + dr * i, cc = c + dc * i; if (rr < 0 || rr >= n || cc < 0 || cc >= n) break; cells.push(rr * n + cc); }
    if (cells.length === k) L.push(cells);
  }
  return L;
}
const TTT_LINES = { 3: linesFor(3, 3), 4: linesFor(4, 4) };
export const TicTacToe = {
  id: 'tictactoe', name: 'Tic-tac-toe', turnBased: true,
  setup(players = 2, { size = 3 } = {}) { return { size, board: Array(size * size).fill(-1), turn: 0, moves: 0 }; },
  legalMoves(s) { return this.isOver(s).over ? [] : s.board.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0); },
  applyMove(s, m) { guard(this, s, m); const n = clone(s); n.board[m] = s.turn; n.turn = 1 - s.turn; n.moves++; n.last = m; return n; },
  winLine(s) { for (const L of TTT_LINES[s.size]) { const v = s.board[L[0]]; if (v >= 0 && L.every((i) => s.board[i] === v)) return L; } return null; },
  isOver(s) { const L = this.winLine(s); if (L) return { over: true, winner: s.board[L[0]], draw: false }; if (s.board.every((v) => v >= 0)) return { over: true, winner: null, draw: true }; return { over: false, winner: null, draw: false }; },
  evaluate(s, p) {
    const o = this.isOver(s); if (o.over) return o.draw ? 0 : o.winner === p ? 1000 : -1000;
    let v = 0;
    for (const L of TTT_LINES[s.size]) { const mine = L.filter((i) => s.board[i] === p).length, theirs = L.filter((i) => s.board[i] === 1 - p).length; if (!theirs) v += mine * mine; if (!mine) v -= theirs * theirs; }
    return v;
  },
  explain(s, m) {
    const after = this.applyMove(s, m), me = s.turn;
    if (this.isOver(after).winner === me) return 'that makes a whole row. i win!';
    const threat = (st, who) => TTT_LINES[st.size].some((L) => L.filter((i) => st.board[i] === who).length === st.size - 1 && L.some((i) => st.board[i] < 0));
    const blockBoard = { ...s, board: s.board.slice() }; blockBoard.board[m] = 1 - me;
    if (this.isOver(blockBoard).winner === 1 - me) return 'i have to block there, or you\'d get a row.';
    if (threat(after, me)) return 'now i only need one more for a row. watch out!';
    if (s.size === 3 && m === 4) return 'the middle touches the most rows. it\'s the best square.';
    if (s.size === 3 && [0, 2, 6, 8].includes(m)) return 'corners are good. they\'re part of three rows.';
    return 'i\'m keeping my options open.';
  },
};

// ================= Connect 4 =================
const C4W = 7, C4H = 6;
const C4_LINES = (() => { const L = []; for (let r = 0; r < C4H; r++) for (let c = 0; c < C4W; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells = []; for (let i = 0; i < 4; i++) { const rr = r + dr * i, cc = c + dc * i; if (rr < 0 || rr >= C4H || cc < 0 || cc >= C4W) break; cells.push(rr * C4W + cc); } if (cells.length === 4) L.push(cells); } return L; })();
export const Connect4 = {
  id: 'connect4', name: 'Connect 4', turnBased: true, W: C4W, H: C4H,
  setup() { return { board: Array(C4W * C4H).fill(-1), turn: 0, moves: 0 }; },   // row 0 = bottom
  dropRow(s, col) { for (let r = 0; r < C4H; r++) if (s.board[r * C4W + col] < 0) return r; return -1; },
  legalMoves(s) { if (this.isOver(s).over) return []; const out = []; for (let c = 0; c < C4W; c++) if (this.dropRow(s, c) >= 0) out.push(c); return out; },
  applyMove(s, col) { guard(this, s, col); const n = clone(s), r = this.dropRow(s, col); n.board[r * C4W + col] = s.turn; n.turn = 1 - s.turn; n.moves++; n.last = r * C4W + col; return n; },
  winLine(s) { for (const L of C4_LINES) { const v = s.board[L[0]]; if (v >= 0 && L.every((i) => s.board[i] === v)) return L; } return null; },
  isOver(s) { const L = this.winLine(s); if (L) return { over: true, winner: s.board[L[0]], draw: false }; if (s.board.every((v) => v >= 0)) return { over: true, winner: null, draw: true }; return { over: false, winner: null, draw: false }; },
  evaluate(s, p) {
    const o = this.isOver(s); if (o.over) return o.draw ? 0 : o.winner === p ? 100000 - s.moves : -100000 + s.moves;
    let v = 0;
    for (const L of C4_LINES) { let a = 0, b = 0; for (const i of L) { if (s.board[i] === p) a++; else if (s.board[i] === 1 - p) b++; } if (a && !b) v += a === 3 ? 50 : a === 2 ? 6 : 1; else if (b && !a) v -= b === 3 ? 60 : b === 2 ? 6 : 1; }
    for (let r = 0; r < C4H; r++) { const i = r * C4W + 3; if (s.board[i] === p) v += 3; else if (s.board[i] === 1 - p) v -= 3; }
    return v;
  },
  explain(s, col) {
    const me = s.turn, after = this.applyMove(s, col);
    if (this.isOver(after).winner === me) return 'four in a row! that\'s the game.';
    const alt = { ...s, turn: 1 - me }; if (this.legalMoves(alt).includes(col) && this.isOver(this.applyMove(alt, col)).winner === 1 - me) return 'i had to drop it there, you were one away from four!';
    if (col === 3) return 'the middle column is part of the most fours.';
    const r = this.dropRow(s, col); if (r >= 0 && this.dropRow(after, col) >= 0) { const above = { ...after, turn: 1 - me }; if (this.isOver(this.applyMove(above, col)).winner === 1 - me) return 'hmm, that lets you go on top of mine. oops?'; }
    return 'building up slowly. watch the diagonals!';
  },
};

// ================= Checkers (8x8, captures are compulsory, men crown on the far row) =================
// board[i]: -1 empty, 0/1 man of player, 2/3 king of player (king = 2 + player). Player 0 starts at the bottom (rows 5-7) and moves up.
const own = (v) => (v < 0 ? -1 : v % 2);
const isKing = (v) => v >= 2;
export const Checkers = {
  id: 'checkers', name: 'Checkers', turnBased: true,
  setup() {
    const b = Array(64).fill(-1);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) { if (r < 3) b[r * 8 + c] = 1; else if (r > 4) b[r * 8 + c] = 0; }
    return { board: b, turn: 0, moves: 0, quiet: 0 };
  },
  dirs(v) { if (isKing(v)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]]; return own(v) === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]; },
  jumpsFrom(b, from, v, path = [from], taken = []) {
    const r = Math.floor(from / 8), c = from % 8, out = [];
    for (const [dr, dc] of this.dirs(v)) {
      const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
      if (tr < 0 || tr > 7 || tc < 0 || tc > 7) continue;
      const mid = mr * 8 + mc, to = tr * 8 + tc;
      if (own(b[mid]) !== 1 - own(v) || b[to] !== -1 || taken.includes(mid)) continue;
      const nb = b.slice(); nb[from] = -1; nb[mid] = -1; nb[to] = v;
      const crowned = !isKing(v) && ((own(v) === 0 && tr === 0) || (own(v) === 1 && tr === 7));
      const more = crowned ? [] : this.jumpsFrom(nb, to, v, [...path, to], [...taken, mid]);
      if (more.length) out.push(...more); else out.push({ path: [...path, to], taken: [...taken, mid] });
    }
    return out;
  },
  legalMoves(s) {
    if (s.over) return [];
    const b = s.board, jumps = [], steps = [];
    for (let i = 0; i < 64; i++) {
      if (own(b[i]) !== s.turn) continue;
      jumps.push(...this.jumpsFrom(b, i, b[i]));
      const r = Math.floor(i / 8), c = i % 8;
      for (const [dr, dc] of this.dirs(b[i])) { const tr = r + dr, tc = c + dc; if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && b[tr * 8 + tc] === -1) steps.push({ path: [i, tr * 8 + tc], taken: [] }); }
    }
    return jumps.length ? jumps : steps;
  },
  applyMove(s, m) {
    const legal = this.legalMoves(s).find((x) => same(x.path, m.path)); if (!legal) throw new Error('illegal move ' + JSON.stringify(m));
    const n = clone(s), b = n.board, from = legal.path[0], to = legal.path[legal.path.length - 1];
    let v = b[from]; b[from] = -1; for (const t of legal.taken) b[t] = -1;
    const tr = Math.floor(to / 8); if (!isKing(v) && ((own(v) === 0 && tr === 0) || (own(v) === 1 && tr === 7))) { v += 2; n.crowned = to; } else n.crowned = null;
    b[to] = v; n.turn = 1 - s.turn; n.moves++; n.quiet = legal.taken.length || !isKing(s.board[from]) ? 0 : s.quiet + 1; n.last = legal;
    return n;
  },
  count(s, p) { let men = 0, kings = 0; for (const v of s.board) if (own(v) === p) { if (isKing(v)) kings++; else men++; } return { men, kings, all: men + kings }; },
  isOver(s) {
    if (s.quiet >= 40) return { over: true, winner: null, draw: true };          // 40 king moves with no capture: call it a draw
    if (!this.legalMoves(s).length) return { over: true, winner: 1 - s.turn, draw: false };  // can't move (or no pieces): the other side wins
    return { over: false, winner: null, draw: false };
  },
  evaluate(s, p) {
    const o = this.isOver(s); if (o.over) return o.draw ? 0 : o.winner === p ? 10000 - s.moves : -10000 + s.moves;
    let v = 0;
    for (let i = 0; i < 64; i++) { const x = s.board[i]; if (x < 0) continue; const r = Math.floor(i / 8), c = i % 8;
      let w = isKing(x) ? 1.7 : 1 + (own(x) === 0 ? (7 - r) : r) * 0.04; if (c === 0 || c === 7) w += 0.05; if (!isKing(x) && ((own(x) === 0 && r === 7) || (own(x) === 1 && r === 0))) w += 0.1;
      v += own(x) === p ? w : -w; }
    return v;
  },
  explain(s, m) {
    if (m.taken.length > 1) return `a double jump! that's ${m.taken.length} pieces in one go.`;
    if (m.taken.length) return 'when you can jump, you have to. so, jump!';
    const to = m.path[m.path.length - 1], tr = Math.floor(to / 8);
    if (!isKing(s.board[m.path[0]]) && (tr === 0 || tr === 7)) return 'all the way across! that makes a king. kings go backwards too.';
    const after = this.applyMove(s, m); if (this.legalMoves(after).some((x) => x.taken.length)) return 'careful… that one can be jumped. i might be setting a trap.';
    return 'keeping my pieces together, so they guard each other.';
  },
};

// ================= Dots and Boxes =================
// An R x C grid of boxes. Edges: horizontal h[r][c] (r 0..R, c 0..C-1), vertical v[r][c] (r 0..R-1, c 0..C). Move = edge id.
export const DotsBoxes = {
  id: 'dots', name: 'Dots & Boxes', turnBased: true,
  setup(players = 2, { rows = 3, cols = 3 } = {}) { const nE = (rows + 1) * cols + rows * (cols + 1); return { R: rows, C: cols, edges: Array(nE).fill(-1), boxes: Array(rows * cols).fill(-1), score: [0, 0], turn: 0, moves: 0 }; },
  hId(s, r, c) { return r * s.C + c; },
  vId(s, r, c) { return (s.R + 1) * s.C + r * (s.C + 1) + c; },
  boxEdges(s, r, c) { return [this.hId(s, r, c), this.hId(s, r + 1, c), this.vId(s, r, c), this.vId(s, r, c + 1)]; },
  sides(s, b) { const r = Math.floor(b / s.C), c = b % s.C; return this.boxEdges(s, r, c).filter((e) => s.edges[e] >= 0).length; },
  boxesOf(s, e) { const out = []; for (let r = 0; r < s.R; r++) for (let c = 0; c < s.C; c++) if (this.boxEdges(s, r, c).includes(e)) out.push(r * s.C + c); return out; },
  legalMoves(s) { return s.edges.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0); },
  applyMove(s, e) {
    guard(this, s, e); const n = clone(s); n.edges[e] = s.turn; n.moves++; n.last = e; let made = 0;
    for (const b of this.boxesOf(n, e)) if (n.boxes[b] < 0 && this.sides(n, b) === 4) { n.boxes[b] = s.turn; n.score[s.turn]++; made++; }
    n.made = made; if (!made) n.turn = 1 - s.turn;   // finishing a box earns another go
    return n;
  },
  isOver(s) { if (s.edges.some((v) => v < 0)) return { over: false, winner: null, draw: false }; const [a, b] = s.score; return { over: true, winner: a === b ? null : a > b ? 0 : 1, draw: a === b }; },
  evaluate(s, p) {
    const o = this.isOver(s); if (o.over) return o.draw ? 0 : o.winner === p ? 1000 : -1000;
    let v = (s.score[p] - s.score[1 - p]) * 10;
    // boxes with three sides are a gift for whoever moves next
    const threes = s.boxes.filter((b, i) => b < 0 && this.sides(s, i) === 3).length;
    v += (s.turn === p ? 1 : -1) * threes * 6;
    return v;
  },
  explain(s, e) {
    const n = this.applyMove(s, e);
    if (n.made) return n.made > 1 ? 'two boxes at once! and i get another go.' : 'that closes a box, so it\'s mine, and i go again.';
    if (n.boxes.some((b, i) => b < 0 && this.sides(n, i) === 3)) return 'oh no, that leaves a box with three sides. you can take it…';
    return 'i\'m drawing lines that don\'t give you a third side.';
  },
};

// ================= Rock-paper-scissors (first to 3) =================
export const RPS_HANDS = ['rock', 'paper', 'scissors'];
export const RPS = {
  id: 'rps', name: 'Rock Paper Scissors', simultaneous: true,
  beats(a, b) { return (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper'); },
  setup(players = 2, { to = 3 } = {}) { return { to, score: [0, 0], rounds: [], over: false }; },
  legalMoves(s) { return this.isOver(s).over ? [] : RPS_HANDS.slice(); },
  play(s, a, b) {
    if (this.isOver(s).over) throw new Error('game is over');
    if (!RPS_HANDS.includes(a) || !RPS_HANDS.includes(b)) throw new Error('illegal hand');
    const n = clone(s), w = this.beats(a, b) ? 0 : this.beats(b, a) ? 1 : null; if (w !== null) n.score[w]++;
    n.rounds.push([a, b, w]); return n;
  },
  isOver(s) { const [a, b] = s.score; if (a >= s.to || b >= s.to) return { over: true, winner: a > b ? 0 : 1, draw: false }; if (s.rounds.length >= s.to * 4) return { over: true, winner: a === b ? null : a > b ? 0 : 1, draw: a === b }; return { over: false, winner: null, draw: false }; },
  counter(h) { return h === 'rock' ? 'paper' : h === 'paper' ? 'scissors' : 'rock'; },
  /** Predict the next hand from a history of hands: last-move transitions, then overall habit. */
  predict(history) {
    if (!history.length) return null;
    const last = history[history.length - 1], next = {}, freq = {};
    for (let i = 0; i < history.length; i++) { freq[history[i]] = (freq[history[i]] || 0) + 1; if (i > 0 && history[i - 1] === last) next[history[i]] = (next[history[i]] || 0) + 1.5; }
    const sc = (h) => (next[h] || 0) + (freq[h] || 0) * 0.5;
    return RPS_HANDS.slice().sort((a, b) => sc(b) - sc(a))[0];
  },
};

// ================= Hangman-style word guess ("petal guess": a flower loses a petal per miss) =================
export const WordGuess = {
  id: 'hangman', name: 'Petal Guess',
  setup(players = 2, { word = 'apple', petals = 7 } = {}) { word = String(word).toLowerCase(); return { word, guessed: [], misses: 0, petals, turn: 0 }; },
  letters(s) { return [...new Set(s.word.replace(/[^a-z]/g, ''))]; },
  legalMoves(s) { return this.isOver(s).over ? [] : 'abcdefghijklmnopqrstuvwxyz'.split('').filter((l) => !s.guessed.includes(l)); },
  applyMove(s, l) { guard(this, s, l); const n = clone(s); n.guessed.push(l); if (!s.word.includes(l)) n.misses++; n.last = l; return n; },
  shown(s) { return s.word.split('').map((ch) => (/[a-z]/.test(ch) && !s.guessed.includes(ch) ? '_' : ch)).join(''); },
  isOver(s) { if (this.letters(s).every((l) => s.guessed.includes(l))) return { over: true, winner: 0, draw: false }; if (s.misses >= s.petals) return { over: true, winner: 1, draw: false }; return { over: false, winner: null, draw: false }; },
  /** Guesser AI: the letter that appears in the most remaining candidate words, else common-letter order. */
  bestGuess(s, dict, skill = 0.8) {
    const pat = this.shown(s), wrong = s.guessed.filter((l) => !s.word.includes(l));
    const re = new RegExp('^' + pat.split('').map((ch) => (ch === '_' ? `[^${s.guessed.join('') || '#'}]` : ch.replace(/[^a-z]/, '\\$&'))).join('') + '$');
    const cands = dict.filter((w) => w.length === pat.length && re.test(w) && !wrong.some((l) => w.includes(l)));
    const counts = {};
    for (const w of cands) for (const l of new Set(w)) if (/[a-z]/.test(l) && !s.guessed.includes(l)) counts[l] = (counts[l] || 0) + 1;
    const order = 'eaoirtnslucdpmhgbfywkvxzjq'.split('').filter((l) => !s.guessed.includes(l));
    const ranked = Object.keys(counts).length ? Object.keys(counts).sort((a, b) => counts[b] - counts[a]) : order;
    if (Math.random() > skill) return order[Math.floor(Math.random() * Math.min(6, order.length))] || ranked[0];
    return ranked[0] || order[0];
  },
};

// ================= Simon (repeat the growing tune) =================
export const Simon = {
  id: 'simon', name: 'Echo Song', pads: 4,
  setup(players = 1, { seed = [] } = {}) { return { seq: seed.slice(), pos: 0, round: 0, failed: false }; },
  grow(s, pad) { const n = clone(s); n.seq.push(pad); n.pos = 0; n.round++; return n; },
  legalMoves(s) { return s.failed || s.pos >= s.seq.length ? [] : [0, 1, 2, 3]; },
  applyMove(s, pad) { if (s.failed || s.pos >= s.seq.length) throw new Error('not your turn'); if (![0, 1, 2, 3].includes(pad)) throw new Error('illegal pad'); const n = clone(s); if (s.seq[s.pos] === pad) n.pos++; else n.failed = true; return n; },
  roundDone(s) { return !s.failed && s.pos >= s.seq.length; },
  isOver(s) { return { over: s.failed, winner: null, draw: false }; },
};

// ================= Memory match (pairs) =================
export const MemoryMatch = {
  id: 'memory', name: 'Memory Cards', turnBased: true,
  setup(players = 2, { faces = ['🍎', '🧸', '🌷', '🍄'] } = {}) { const deck = [...faces, ...faces]; return { deck, open: [], done: Array(deck.length).fill(-1), score: [0, 0], turn: 0 }; },
  legalMoves(s) { return s.deck.map((_, i) => i).filter((i) => s.done[i] < 0 && !s.open.includes(i)); },
  applyMove(s, i) {
    guard(this, s, i); const n = clone(s); n.open.push(i);
    if (n.open.length === 2) { const [a, b] = n.open; if (n.deck[a] === n.deck[b]) { n.done[a] = n.done[b] = s.turn; n.score[s.turn]++; n.matched = true; } else { n.turn = 1 - s.turn; n.matched = false; } n.shown = n.open; n.open = []; }
    return n;
  },
  isOver(s) { if (s.done.some((d) => d < 0)) return { over: false, winner: null, draw: false }; const [a, b] = s.score; return { over: true, winner: a === b ? null : a > b ? 0 : 1, draw: a === b }; },
};

// ================= Twenty questions over item tags =================
export const QUESTIONS = [
  { id: 'edible', q: 'can you eat it?', test: (t) => !!t.edible },
  { id: 'toy', q: 'is it a toy?', test: (t) => !!t.toy },
  { id: 'soft', q: 'is it soft?', test: (t) => !!t.soft },
  { id: 'shiny', q: 'is it shiny?', test: (t) => !!t.shiny },
  { id: 'noisy', q: 'does it make noise?', test: (t) => !!t.noisy },
  { id: 'bouncy', q: 'is it bouncy?', test: (t) => !!t.bouncy },
  { id: 'cold', q: 'is it cold?', test: (t) => !!t.cold },
  { id: 'warm', q: 'is it warm?', test: (t) => !!t.warm },
  { id: 'scary', q: 'is it a little spooky?', test: (t) => !!t.scary },
  { id: 'big', q: 'is it bigger than me?', test: (t) => t.size === 'large' },
  { id: 'tiny', q: 'could it fit in my pocket?', test: (t) => t.size === 'tiny' || t.size === 'small' },
  { id: 'food', q: 'is it a kind of food?', test: (t) => t.category === 'food' },
  { id: 'animal', q: 'is it an animal?', test: (t) => t.category === 'animal' },
  { id: 'plant', q: 'is it a plant or flower?', test: (t) => t.category === 'plant' || t.category === 'nature' },
  { id: 'furniture', q: 'is it furniture?', test: (t) => t.category === 'furniture' },
  { id: 'instrument', q: 'can you play music with it?', test: (t) => t.category === 'instrument' },
  { id: 'clothing', q: 'can you wear it?', test: (t) => t.category === 'clothing' },
  { id: 'magic', q: 'is it magic?', test: (t) => t.category === 'magic' },
  { id: 'tool', q: 'is it a tool?', test: (t) => t.category === 'tool' },
  { id: 'decoration', q: 'is it a decoration?', test: (t) => t.category === 'decoration' },
];
export const TwentyQ = {
  id: 'twentyq', name: '20 Questions', max: 20,
  setup(players = 2, { pool = [] } = {}) { return { cands: pool.map((p) => p.name), asked: [], guesses: [], solved: false, turn: 0 }; },
  /** Asker AI: the question that splits the remaining candidates most evenly. */
  bestQuestion(s, pool) {
    const left = pool.filter((p) => s.cands.includes(p.name));
    let best = null, bestScore = Infinity;
    for (const Q of QUESTIONS) { if (s.asked.some((a) => a.id === Q.id)) continue; const yes = left.filter((p) => Q.test(p.tags)).length; if (!yes || yes === left.length) continue; const sc = Math.abs(yes - left.length / 2); if (sc < bestScore) { bestScore = sc; best = Q; } }
    return best;
  },
  answer(s, pool, qid, ans) {   // ans: 'yes' | 'no' | 'maybe'
    const Q = QUESTIONS.find((x) => x.id === qid); if (!Q) throw new Error('no such question');
    const n = clone(s); n.asked.push({ id: qid, ans });
    if (ans !== 'maybe') n.cands = n.cands.filter((name) => { const p = pool.find((x) => x.name === name); return p && Q.test(p.tags) === (ans === 'yes'); });
    return n;
  },
  guess(s, name, secret) { const n = clone(s); n.guesses.push(name); if (name === secret) n.solved = true; else n.cands = n.cands.filter((x) => x !== name); return n; },
  count(s) { return s.asked.length + s.guesses.length; },
  isOver(s) { if (s.solved) return { over: true, winner: 0, draw: false }; if (this.count(s) >= this.max) return { over: true, winner: 1, draw: false }; return { over: false, winner: null, draw: false }; },
};

export const RULES = { tictactoe: TicTacToe, connect4: Connect4, checkers: Checkers, dots: DotsBoxes, rps: RPS, hangman: WordGuess, simon: Simon, memory: MemoryMatch, twentyq: TwentyQ };
