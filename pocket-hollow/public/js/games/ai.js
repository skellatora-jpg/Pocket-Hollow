// Phase 14: game AI. Alpha-beta minimax for every turn-based game, tuned by a "persona" built from a
// character's brain: practice makes them stronger, sleepiness and bad moods make them slip, bold ones
// gamble, shy ones play safe, and a best friend who is way ahead might quietly let you catch up.
// It never plays at random: mistakes are picked from the next-best moves, so they look like real slips.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** Depth range per game: [weakest, strongest]. */
const DEPTH = { tictactoe: [2, 9], tictactoe4: [1, 4], connect4: [1, 6], checkers: [1, 5], dots: [1, 3], memory: [0, 0] };

/** A character's playing personality for one game. Works without a character too (a steady default). */
export function personaFor(c, gameId, { vsPlayer = false, trailing = false } = {}) {
  if (!c) return { skill: 0.6, slip: 0.08, risk: 0.5, mercy: 0, name: 'friend' };
  const d = c.data || {}, t = d.traits || {}, s = c.brain?.s || {};
  const practice = clamp((d.gameSkill?.[gameId] ?? 0.25), 0, 1);
  const energy = (s.energy ?? 70) / 100, mood = (s.mood ?? 60) / 100;
  const skill = clamp(0.25 + practice * 0.6 + (t.curiosity || 0) * 0.05 + (energy - 0.5) * 0.15, 0.15, 0.97);
  const slip = clamp(0.04 + (1 - energy) * 0.22 + (mood < 0.35 ? 0.08 : 0) + (c.anim?.sleeping ? 0.3 : 0), 0, 0.45);
  const risk = clamp(0.5 + (t.boldness || 0) * 0.35, 0.1, 0.9);
  const bond = c.brain?.bond?.value ?? s.bond ?? 30;
  const mercy = vsPlayer && !trailing && bond >= 70 ? 0.18 : 0;   // best friends sometimes let you win
  return { skill, slip, risk, mercy, name: c.name };
}

/** After each game: practice grows (fast at first, then slower). */
export function practise(c, gameId, won) {
  if (!c) return 0;
  const d = (c.data.gameSkill ||= {}), v = d[gameId] ?? 0.25;
  d[gameId] = clamp(v + (1 - v) * (won ? 0.07 : 0.05), 0, 1);
  return d[gameId];
}

function minimax(G, s, depth, alpha, beta, p, deadline) {
  const o = G.isOver(s);
  if (o.over || depth <= 0 || performance.now() > deadline) return G.evaluate(s, p);
  const moves = G.legalMoves(s);
  if (!moves.length) return G.evaluate(s, p);
  const max = s.turn === p;
  let best = max ? -Infinity : Infinity;
  for (const m of order(G, s, moves)) {
    const v = minimax(G, G.applyMove(s, m), depth - 1, alpha, beta, p, deadline);
    if (max) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
    if (beta <= alpha) break;
  }
  return best;
}
/** Cheap move ordering so alpha-beta prunes more: centre columns first, captures first. */
function order(G, s, moves) {
  if (G.id === 'connect4') return moves.slice().sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  if (G.id === 'checkers') return moves.slice().sort((a, b) => b.taken.length - a.taken.length);
  return moves;
}

/** Score every legal move for the side to move. */
export function scoreMoves(G, s, depth, budgetMs = 250) {
  const p = s.turn, deadline = performance.now() + budgetMs;
  return G.legalMoves(s).map((m) => ({ m, v: minimax(G, G.applyMove(s, m), depth - 1, -Infinity, Infinity, p, deadline), quick: G.evaluate(G.applyMove(s, m), p) }));
}

/** Pick a move for the side to move, in character. */
export function chooseMove(G, s, persona, { key = G.id } = {}) {
  const moves = G.legalMoves(s); if (!moves.length) return null; if (moves.length === 1) return moves[0];
  const [lo, hi] = DEPTH[key] || DEPTH[G.id] || [1, 3];
  const depth = Math.max(1, Math.round(lo + (hi - lo) * persona.skill));
  const scored = scoreMoves(G, s, depth).sort((a, b) => b.v - a.v);
  const best = scored[0].v, spread = Math.max(1, Math.abs(best) * 0.12);
  // bold players pick, among near-best moves, the one that looks most exciting right now; shy ones stay with the safest
  let pool = scored.filter((x) => x.v >= best - spread);
  if (persona.risk > 0.6) pool.sort((a, b) => b.quick - a.quick);
  let pickd = pool[0];
  // a slip: a sleepy or sad player takes the 2nd or 3rd best move instead (never a random one)
  const slip = persona.slip + (1 - persona.skill) * 0.25;
  if (Math.random() < slip && scored.length > 1) pickd = scored[Math.min(scored.length - 1, 1 + Math.floor(Math.random() * 2))];
  // mercy: when far ahead against you, a best friend may not take a winning move
  if (persona.mercy && best > 500 && Math.random() < persona.mercy) { const soft = scored.find((x) => x.v < 500 && x.v > -500); if (soft) { pickd = soft; pickd.mercy = true; } }
  return pickd.m;
}

/** Rock-paper-scissors: read the opponent's habits, with a little personality. */
export function chooseHand(RPS, history, persona) {
  const hands = ['rock', 'paper', 'scissors'];
  const guess = RPS.predict(history);
  if (guess && Math.random() < 0.35 + persona.skill * 0.45) return RPS.counter(guess);
  if (persona.risk > 0.6 && Math.random() < 0.4) return 'rock';    // bold friends love rock
  return hands[Math.floor(Math.random() * 3)];
}
