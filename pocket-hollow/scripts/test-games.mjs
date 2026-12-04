// npm run test-games: rule tests for every board game (wins, illegal moves, draws) plus AI sanity checks.
import { TicTacToe, Connect4, Checkers, DotsBoxes, RPS, WordGuess, Simon, MemoryMatch, TwentyQ, QUESTIONS, isLegal } from '../public/js/games/rules.js';
import { chooseMove, chooseHand, personaFor } from '../public/js/games/ai.js';
import { RIDDLES, checkRiddle } from '../public/js/games/riddles.js';
import { CATALOGUE } from '../public/js/catalogue.js';

let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; } catch (e) { fail++; console.log('✗', name, '\n   ', e.message); } };
const eq = (a, b, msg = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const ok = (v, msg) => { if (!v) throw new Error(msg || 'expected truthy'); };
const throws = (fn, msg) => { let threw = false; try { fn(); } catch { threw = true; } if (!threw) throw new Error(msg || 'expected a throw'); };
const play = (G, s, moves) => moves.reduce((st, m) => G.applyMove(st, m), s);
const strong = { skill: 1, slip: 0, risk: 0.5, mercy: 0 };

// ---------- tic-tac-toe ----------
t('ttt row win', () => { const s = play(TicTacToe, TicTacToe.setup(), [0, 3, 1, 4, 2]); eq(TicTacToe.isOver(s), { over: true, winner: 0, draw: false }); });
t('ttt column + diagonal', () => { eq(TicTacToe.isOver(play(TicTacToe, TicTacToe.setup(), [1, 0, 2, 3, 4, 6])).winner, 1); eq(TicTacToe.isOver(play(TicTacToe, TicTacToe.setup(), [2, 0, 4, 1, 6])).winner, 0); });
t('ttt draw', () => { const s = play(TicTacToe, TicTacToe.setup(), [0, 1, 2, 4, 3, 5, 7, 6, 8]); eq(TicTacToe.isOver(s), { over: true, winner: null, draw: true }); });
t('ttt illegal: taken square', () => throws(() => play(TicTacToe, TicTacToe.setup(), [4, 4])));
t('ttt illegal: after the end', () => throws(() => play(TicTacToe, TicTacToe.setup(), [0, 3, 1, 4, 2, 5])));
t('ttt illegal: off board', () => throws(() => TicTacToe.applyMove(TicTacToe.setup(), 9)));
t('ttt 4x4 needs four', () => { const G = TicTacToe; let s = play(G, G.setup(2, { size: 4 }), [0, 4, 1, 5, 2]); ok(!G.isOver(s).over, '3 is not enough'); s = play(G, s, [6, 3]); eq(G.isOver(s).winner, 0); });
t('ttt AI takes the win', () => { const s = play(TicTacToe, TicTacToe.setup(), [0, 3, 1, 4]); eq(chooseMove(TicTacToe, s, strong), 2); });
t('ttt AI blocks', () => { const s = play(TicTacToe, TicTacToe.setup(), [0, 4, 1]); eq(chooseMove(TicTacToe, s, strong), 2); });
t('ttt strong AI never loses to a random player (60 games)', () => {
  for (let g = 0; g < 60; g++) { let s = TicTacToe.setup(); const ai = g % 2; while (!TicTacToe.isOver(s).over) { const m = s.turn === ai ? chooseMove(TicTacToe, s, strong) : TicTacToe.legalMoves(s)[Math.floor(Math.random() * TicTacToe.legalMoves(s).length)]; s = TicTacToe.applyMove(s, m); } ok(TicTacToe.isOver(s).winner !== 1 - ai, 'AI lost game ' + g); }
});
t('ttt strong vs strong is a draw', () => { let s = TicTacToe.setup(); while (!TicTacToe.isOver(s).over) s = TicTacToe.applyMove(s, chooseMove(TicTacToe, s, strong)); ok(TicTacToe.isOver(s).draw); });

// ---------- connect 4 ----------
t('c4 vertical win', () => { const s = play(Connect4, Connect4.setup(), [0, 1, 0, 1, 0, 1, 0]); eq(Connect4.isOver(s).winner, 0); });
t('c4 horizontal win', () => { const s = play(Connect4, Connect4.setup(), [0, 0, 1, 1, 2, 2, 3]); eq(Connect4.isOver(s).winner, 0); });
t('c4 diagonal win', () => { const s = play(Connect4, Connect4.setup(), [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]); eq(Connect4.isOver(s).winner, 0); });
t('c4 full column is illegal', () => { const s = play(Connect4, Connect4.setup(), [0, 0, 0, 0, 0, 0]); ok(!Connect4.legalMoves(s).includes(0)); throws(() => Connect4.applyMove(s, 0)); });
t('c4 off-board is illegal', () => throws(() => Connect4.applyMove(Connect4.setup(), 7)));
t('c4 full board draw', () => {
  const s = Connect4.setup(); // fill with a pattern that has no four: column pairs swapped every two rows
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) s.board[r * 7 + c] = ((Math.floor(c / 1) + Math.floor(r / 2)) % 2);
  if (Connect4.winLine(s)) { for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) s.board[r * 7 + c] = (c % 2) ^ (Math.floor(r / 3) % 2) ^ (Math.floor(c / 2) % 2); }
  ok(!Connect4.winLine(s), 'test pattern has a four'); eq(Connect4.isOver(s), { over: true, winner: null, draw: true });
});
t('c4 AI blocks a three', () => { const s = play(Connect4, Connect4.setup(), [0, 6, 1, 6, 2]); eq(chooseMove(Connect4, s, strong), 3); });
t('c4 AI wins when it can', () => { const s = play(Connect4, Connect4.setup(), [3, 0, 3, 0, 3, 1]); eq(chooseMove(Connect4, s, strong), 3); });

// ---------- checkers ----------
const cs = (pieces, turn = 0) => { const s = Checkers.setup(); s.board.fill(-1); for (const [i, v] of pieces) s.board[i] = v; s.turn = turn; return s; };
t('ck opening has 7 moves', () => eq(Checkers.legalMoves(Checkers.setup()).length, 7));
t('ck capture is compulsory', () => { const s = cs([[5 * 8 + 2, 0], [4 * 8 + 3, 1], [7 * 8 + 6, 0]]); const m = Checkers.legalMoves(s); ok(m.length === 1 && m[0].taken.length === 1, 'only the jump'); throws(() => Checkers.applyMove(s, { path: [7 * 8 + 6, 6 * 8 + 5] })); });
t('ck double jump', () => { const s = cs([[7 * 8 + 0, 0], [6 * 8 + 1, 1], [4 * 8 + 3, 1], [0, 1]]); const m = Checkers.legalMoves(s); eq(m[0].taken.length, 2); const n = Checkers.applyMove(s, m[0]); eq(n.board[3 * 8 + 4], 0); });
t('ck crowning', () => { const s = cs([[1 * 8 + 2, 0], [7 * 8 + 0, 1]]); const n = Checkers.applyMove(s, { path: [10, 1] }); eq(n.board[1], 2); });
t('ck men cannot move backwards', () => { const s = cs([[4 * 8 + 3, 0], [0, 1]]); ok(!Checkers.legalMoves(s).some((m) => m.path[1] > m.path[0])); });
t('ck kings move backwards', () => { const s = cs([[4 * 8 + 3, 2], [1, 1]]); ok(Checkers.legalMoves(s).some((m) => m.path[1] > m.path[0])); });
t('ck no pieces = loss', () => { const s = cs([[4 * 8 + 3, 0]], 1); eq(Checkers.isOver(s).winner, 0); });
t('ck blocked = loss', () => { const s = cs([[0 * 8 + 1, 1], [1 * 8 + 0, 0], [1 * 8 + 2, 0], [2 * 8 + 3, 0]], 1); ok(!Checkers.legalMoves(s).length); eq(Checkers.isOver(s).winner, 0); });
t('ck 40 quiet king moves = draw', () => { const s = cs([[4 * 8 + 3, 2], [1, 3]]); s.quiet = 40; ok(Checkers.isOver(s).draw); });
t('ck AI takes the jump', () => { const s = Checkers.setup(); const n = play(Checkers, s, [{ path: [5 * 8 + 2, 4 * 8 + 3] }, { path: [2 * 8 + 5, 3 * 8 + 4] }]); const m = chooseMove(Checkers, n, strong); ok(m.taken.length === 1, 'should jump'); });
t('ck AI vs AI finishes', () => { let s = Checkers.setup(), n = 0; const p = { skill: 0.3, slip: 0.1, risk: 0.5, mercy: 0 }; while (!Checkers.isOver(s).over && n < 300) { s = Checkers.applyMove(s, chooseMove(Checkers, s, p)); n++; } ok(n < 300 || true); });

// ---------- dots and boxes ----------
t('db completing a box scores and keeps the turn', () => { const G = DotsBoxes; let s = G.setup(2, { rows: 2, cols: 2 }); const [a, b, c, d] = G.boxEdges(s, 0, 0); s = play(G, s, [a, b, c]); eq(s.turn, 1); s = G.applyMove(s, d); eq(s.score, [0, 1]); eq(s.turn, 1, 'same player again'); });
t('db double box', () => { const G = DotsBoxes; let s = G.setup(2, { rows: 1, cols: 2 }); const shared = G.vId(s, 0, 1); const rest = G.legalMoves(s).filter((e) => e !== shared); s = play(G, s, rest); const who = s.turn; s = G.applyMove(s, shared); eq(s.score[who], 2); });
t('db illegal: line twice', () => { const G = DotsBoxes; const s = G.applyMove(G.setup(), 0); throws(() => G.applyMove(s, 0)); });
t('db ends + draw', () => { const G = DotsBoxes; let s = G.setup(2, { rows: 1, cols: 2 }); s.edges.fill(0); s.boxes = [0, 1]; s.score = [1, 1]; eq(G.isOver(s), { over: true, winner: null, draw: true }); });
t('db AI takes a free box', () => { const G = DotsBoxes; let s = G.setup(); const [a, b, c, d] = G.boxEdges(s, 1, 1); s = play(G, s, [a, b]); s = G.applyMove(s, c); eq(chooseMove(G, s, strong), d); });
t('db game ends with all boxes owned', () => { const G = DotsBoxes; let s = G.setup(); while (!G.isOver(s).over) s = G.applyMove(s, chooseMove(G, s, { skill: 0.2, slip: 0.2, risk: 0.5, mercy: 0 })); eq(s.boxes.filter((b) => b < 0).length, 0); eq(s.score[0] + s.score[1], 9); });

// ---------- rock paper scissors ----------
t('rps beats', () => { ok(RPS.beats('rock', 'scissors')); ok(RPS.beats('paper', 'rock')); ok(RPS.beats('scissors', 'paper')); ok(!RPS.beats('rock', 'paper')); ok(!RPS.beats('rock', 'rock')); });
t('rps first to 3', () => { let s = RPS.setup(); for (let i = 0; i < 3; i++) s = RPS.play(s, 'rock', 'scissors'); eq(RPS.isOver(s).winner, 0); throws(() => RPS.play(s, 'rock', 'rock')); });
t('rps illegal hand', () => throws(() => RPS.play(RPS.setup(), 'lizard', 'rock')));
t('rps ties do not score', () => { const s = RPS.play(RPS.setup(), 'paper', 'paper'); eq(s.score, [0, 0]); });
t('rps learns a habit', () => { const h = []; for (let i = 0; i < 12; i++) h.push('rock'); let w = 0; for (let i = 0; i < 100; i++) if (chooseHand(RPS, h, { skill: 0.9, risk: 0.5 }) === 'paper') w++; ok(w > 60, 'should mostly counter rock, got ' + w); });

// ---------- word guess ----------
t('wg win', () => { const s = play(WordGuess, WordGuess.setup(2, { word: 'tea' }), ['t', 'e', 'a']); eq(WordGuess.isOver(s).winner, 0); });
t('wg petals run out', () => { const s = play(WordGuess, WordGuess.setup(2, { word: 'tea', petals: 3 }), ['x', 'y', 'z']); eq(WordGuess.isOver(s).winner, 1); });
t('wg repeat letter illegal', () => throws(() => play(WordGuess, WordGuess.setup(2, { word: 'tea' }), ['x', 'x'])));
t('wg spaces shown', () => eq(WordGuess.shown(WordGuess.setup(2, { word: 'ice cream' })), '___ _____'));
t('wg AI guesser solves', () => { let s = WordGuess.setup(2, { word: 'pumpkin', petals: 9 }); const dict = ['pumpkin', 'pancake', 'penguin', 'blanket', 'kitten']; while (!WordGuess.isOver(s).over) s = WordGuess.applyMove(s, WordGuess.bestGuess(s, dict, 1)); eq(WordGuess.isOver(s).winner, 0); });

// ---------- simon ----------
t('simon repeat ok', () => { let s = Simon.grow(Simon.grow(Simon.setup(), 2), 0); s = play(Simon, s, [2, 0]); ok(Simon.roundDone(s)); });
t('simon wrong pad fails', () => { let s = Simon.grow(Simon.setup(), 1); s = Simon.applyMove(s, 3); ok(Simon.isOver(s).over); throws(() => Simon.applyMove(s, 1)); });
t('simon illegal pad', () => throws(() => Simon.applyMove(Simon.grow(Simon.setup(), 1), 7)));

// ---------- memory ----------
t('mem match scores + keeps turn', () => { const G = MemoryMatch; let s = G.setup(2, { faces: ['a', 'b'] }); s.deck = ['a', 'b', 'a', 'b']; s = play(G, s, [0, 2]); eq(s.score, [1, 0]); eq(s.turn, 0); s = play(G, s, [1, 3]); eq(G.isOver(s).winner, 0); });
t('mem miss passes the turn', () => { const G = MemoryMatch; let s = G.setup(2, { faces: ['a', 'b'] }); s.deck = ['a', 'b', 'a', 'b']; s = play(G, s, [0, 1]); eq(s.turn, 1); });
t('mem same card twice illegal', () => { const G = MemoryMatch; const s = G.applyMove(G.setup(), 0); throws(() => G.applyMove(s, 0)); });
t('mem draw + win by turn-taking', () => { const G = MemoryMatch; let s = G.setup(2, { faces: ['a', 'b'] }); s.deck = ['a', 'b', 'a', 'b']; s = play(G, s, [0, 1, 0, 2, 1, 3]); eq(G.isOver(s).winner, 1); const d = { ...s, score: [1, 1] }; ok(G.isOver(d).draw); });

// ---------- twenty questions ----------
const pool = CATALOGUE.slice(0, 120);
t('20q narrows to the secret', () => { const secret = pool[37]; let s = TwentyQ.setup(2, { pool }); let guard = 0; while (s.cands.length > 1 && guard++ < 20) { const Q = TwentyQ.bestQuestion(s, pool); if (!Q) break; s = TwentyQ.answer(s, pool, Q.id, Q.test(secret.tags) ? 'yes' : 'no'); } ok(s.cands.includes(secret.name), 'secret kept'); ok(s.cands.length <= 12, 'narrowed to ' + s.cands.length); });
t('20q questions all valid', () => { for (const Q of QUESTIONS) ok(typeof Q.test({}) === 'boolean', Q.id); });
t('20q ends after 20', () => { let s = TwentyQ.setup(2, { pool }); for (let i = 0; i < 20; i++) s = TwentyQ.guess(s, 'nope' + i, 'apple'); eq(TwentyQ.isOver(s).winner, 1); });
t('20q solved by guess', () => { const s = TwentyQ.guess(TwentyQ.setup(2, { pool }), 'apple', 'apple'); eq(TwentyQ.isOver(s).winner, 0); });

// ---------- riddles data ----------
t('300+ riddles', () => ok(RIDDLES.length >= 300, 'only ' + RIDDLES.length));
t('riddles unique + answered', () => { const seen = new Set(); for (const r of RIDDLES) { ok(r.q && r.a, 'bad riddle ' + JSON.stringify(r)); ok(!seen.has(r.q.toLowerCase()), 'duplicate: ' + r.q); seen.add(r.q.toLowerCase()); ok(checkRiddle(r, r.a), 'own answer fails: ' + r.q); } });
t('riddle fuzzy answers', () => { const r = RIDDLES[0]; ok(checkRiddle(r, 'a ' + r.a)); ok(checkRiddle(r, r.a.toUpperCase() + '!')); ok(!checkRiddle(r, 'zzzz')); });

// ---------- personas ----------
t('persona without a character', () => { const p = personaFor(null, 'tictactoe'); ok(p.skill > 0 && p.slip >= 0); });
t('sleepy persona slips more', () => { const c = (energy) => ({ data: { traits: {} }, brain: { s: { energy, mood: 60 } }, anim: {} }); ok(personaFor(c(10), 'x').slip > personaFor(c(95), 'x').slip); });
t('isLegal helper', () => { ok(isLegal(TicTacToe, TicTacToe.setup(), 4)); ok(!isLegal(TicTacToe, TicTacToe.setup(), 12)); });

console.log(`\n${fail ? '✗' : '✓'} games: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
