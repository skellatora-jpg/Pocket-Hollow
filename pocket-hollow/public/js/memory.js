// Character memory: events {what, when, valence, kind, clause}, player facts, compressed summaries.
// `clause` is the past-tense phrase dialogue uses for callbacks: "you gave me the rubber duck".
import { pick, timeAgoText } from './util.js';

export const MEMORY_CAP = 90;          // raw events kept before older ones are compressed
const MIN_AGE_FOR_CALLBACK = 45 * 1000; // don't call back to something said a moment ago

export function ensureMemory(d) {
  d.memory ||= {};
  const m = d.memory;
  m.events ||= []; m.summaries ||= []; m.facts ||= [];
  m.usedCallbacks ||= [];
  d.itemOpinions ||= {};   // item name -> { score -1..1, count, last }
  d.traitLog ||= [];       // [{ trait, from, to, when }] when a personality tag flips
  return m;
}

/** Store something that happened. kind: chat | item | activity | care | fact | name | feeling */
export function remember(c, ev) {
  const m = ensureMemory(c.data);
  const e = { what: ev.what || ev.clause || '?', clause: ev.clause || null, kind: ev.kind || 'chat', valence: ev.valence ?? 0, when: Date.now(), activity: ev.activity || null, item: ev.item || null };
  // collapse repeats of the same thing within a few minutes
  const last = m.events[m.events.length - 1];
  if (last && last.what === e.what && e.when - last.when < 3 * 60 * 1000) { last.when = e.when; last.count = (last.count || 1) + 1; return last; }
  m.events.push(e);
  if (m.events.length > MEMORY_CAP) compress(m);
  return e;
}

/** Old events fold into summaries ("we played together 6 times", "you were kind 12 times"). */
export function compress(m) {
  const old = m.events.splice(0, m.events.length - Math.floor(MEMORY_CAP * 0.66));
  const buckets = {};
  for (const e of old) {
    // vivid memories (strong feelings or with a callback phrase) are kept as they are
    if (e.clause && Math.abs(e.valence) >= 0.7) { m.summaries.push({ clause: e.clause, when: e.when, valence: e.valence, vivid: true }); continue; }
    const k = e.kind + (e.valence > 0.2 ? '+' : e.valence < -0.2 ? '-' : '=');
    (buckets[k] ||= []).push(e);
  }
  for (const [k, list] of Object.entries(buckets)) {
    const kind = k.slice(0, -1), sign = k.slice(-1);
    m.summaries.push({ kind, sign, count: list.reduce((n, e) => n + (e.count || 1), 0), from: list[0].when, to: list[list.length - 1].when, sample: list.find((e) => e.clause)?.clause || null });
  }
  if (m.summaries.length > 60) m.summaries.splice(0, m.summaries.length - 60);
}

/** A memory phrase for {memoryFact}: real, not too fresh, not used recently. */
export function pickCallback(c, playerFacts = []) {
  const m = ensureMemory(c.data);
  const now = Date.now();
  const used = new Set(m.usedCallbacks);
  const cands = [];
  for (const e of m.events) if (e.clause && now - e.when > MIN_AGE_FOR_CALLBACK && !used.has(e.clause)) cands.push({ clause: e.clause, w: 1 + Math.abs(e.valence) * 2 + (e.kind === 'item' ? 0.5 : 0) });
  for (const s of m.summaries) { const cl = s.clause || s.sample; if (cl && !used.has(cl)) cands.push({ clause: cl, w: s.vivid ? 2.5 : 1 }); }
  for (const f of playerFacts) if (f.clause && now - (f.when || 0) > MIN_AGE_FOR_CALLBACK && !used.has('you told me ' + f.clause)) cands.push({ clause: 'you told me ' + f.clause, w: 1.6 });
  if (!cands.length) return null;
  let total = cands.reduce((a, b) => a + b.w, 0), r = Math.random() * total;
  let pickd = cands[0];
  for (const cnd of cands) { r -= cnd.w; if (r <= 0) { pickd = cnd; break; } }
  return pickd.clause;
}
export function markCallbackUsed(c, clause) {
  if (!clause) return;
  const m = ensureMemory(c.data);
  m.usedCallbacks.push(clause);
  if (m.usedCallbacks.length > 12) m.usedCallbacks.shift();
}

/** Noun phrase for {lastThingWeDid}. */
export function lastActivity(c) {
  const m = ensureMemory(c.data);
  for (let i = m.events.length - 1; i >= 0; i--) if (m.events[i].activity && Date.now() - m.events[i].when > 30 * 1000) return m.events[i].activity;
  return null;
}

/** Facts the player shared (shared across characters, stored on the save). */
export function addPlayerFact(save, fact, clause) {
  const facts = (save.player.facts ||= []);
  const key = fact.type + ':' + fact.value;
  if (facts.some((f) => f.key === key)) return false;
  facts.push({ key, type: fact.type, value: fact.value, clause, when: Date.now() });
  if (facts.length > 40) facts.shift();
  return true;
}

export function memoryDigest(c, save, n = 8) {
  // short list for the AI prompt / debug panel
  const m = ensureMemory(c.data);
  const lines = [];
  if (save?.player?.name) lines.push(`the player's name is ${save.player.name}`);
  for (const f of (save?.player?.facts || []).slice(-6)) if (f.clause) lines.push('the player told you ' + f.clause.replace(/^you /, 'they ').replace(/\byour\b/g, 'their'));
  for (const e of m.events.slice(-n)) if (e.clause) lines.push(`${timeAgoText(Date.now() - e.when)} ago: ${e.clause.replace(/^you /, 'the player ')}`);
  for (const s of m.summaries.slice(-3)) if (s.aiClause) lines.push(s.aiClause); else if (s.count) lines.push(`${s.kind} moments (${s.sign === '+' ? 'happy' : s.sign === '-' ? 'unhappy' : 'neutral'}): ${s.count}`);
  if (c.data.aiNick) lines.push(`you sometimes call the player "${c.data.aiNick}"`);
  return lines;
}
/** Every memory this friend can honestly mention (Smart Mode's validation gate checks claims against these). */
export function memoryClauses(c, save) {
  const m = ensureMemory(c.data), out = [];
  for (const e of m.events) if (e.clause) out.push(e.clause), e.activity && out.push(e.activity);
  for (const s of m.summaries) { if (s.clause) out.push(s.clause); if (s.sample) out.push(s.sample); if (s.aiClause) out.push(s.aiClause); }
  for (const f of save?.player?.facts || []) if (f.clause) out.push('you told me ' + f.clause);
  return out;
}

// ---------------------------------------------------------------- item opinions
/** Nudge how a character feels about a specific item (by name). v in -1..1. */
export function noteItemOpinion(c, name, v) {
  if (!name) return;
  ensureMemory(c.data);
  const key = String(name).toLowerCase().slice(0, 40);
  const o = (c.data.itemOpinions[key] ||= { score: 0, count: 0, last: 0 });
  o.score = Math.max(-1, Math.min(1, o.score * 0.92 + v * 0.25));
  o.count++; o.last = Date.now();
  const keys = Object.keys(c.data.itemOpinions);
  if (keys.length > 120) { keys.sort((a, b) => c.data.itemOpinions[a].last - c.data.itemOpinions[b].last); delete c.data.itemOpinions[keys[0]]; }
}
export function favouriteItem(c) {
  const ops = Object.entries(ensureMemory(c.data) && c.data.itemOpinions).filter(([, o]) => o.score > 0.25 && o.count >= 2);
  ops.sort((a, b) => b[1].score * Math.log(2 + b[1].count) - a[1].score * Math.log(2 + a[1].count));
  return ops[0] ? 'the ' + ops[0][0] : null;
}
export function dislikedItem(c) {
  const ops = Object.entries(ensureMemory(c.data) && c.data.itemOpinions).filter(([, o]) => o.score < -0.25);
  ops.sort((a, b) => a[1].score - b[1].score);
  return ops[0] ? 'the ' + ops[0][0] : null;
}

// ---------------------------------------------------------------- time away
/**
 * The world kept turning while the player was gone. Neglect never hurts: characters only get
 * sleepy, peckish and a little lonely, and they rest up. Returns a summary for the greeting.
 */
export function applyTimeAway(c, ms) {
  const d = c.data; const s = d.stats; if (!s || !(ms > 60 * 1000)) return null;
  const h = Math.min(ms / 3.6e6, 24 * 14);
  s.energy = Math.min(100, s.energy + h * 12);                     // they napped
  s.hunger = Math.max(s.hunger, Math.min(62, s.hunger + h * 4));     // peckish, never grumpy-hungry
  s.mood = Math.max(Math.min(s.mood, 45), s.mood - h * 1.2);        // a bit lonely, floor 45 if they were happy
  s.curiosity = Math.min(100, s.curiosity + h * 2);
  if (h > 8) remember(c, { what: 'missed you', clause: `you were away for ${timeAgoText(ms)}`, kind: 'care', valence: -0.2 });
  return { hours: h };
}

// ---------------------------------------------------------------- diary (/memories)
const KIND_ICON = { chat: '💬', item: '🎁', activity: '🎈', care: '💗', fact: '📝', name: '🌸', feeling: '🌙', social: '💞' };
/** First-person lines the character "writes" about what they remember. */
export function diaryLines(c, save, n = 12) {
  const m = ensureMemory(c.data), out = [];
  const pn = save?.player?.name;
  if (pn) out.push({ icon: '🌸', text: `your name is ${pn}. i say it in my head sometimes.` });
  for (const f of (save?.player?.facts || []).slice(-5)) if (f.clause) out.push({ icon: '📝', text: `${f.clause}.` });
  const fav = favouriteItem(c), bad = dislikedItem(c);
  if (fav) out.push({ icon: '⭐', text: `my favourite thing is ${fav}.` });
  if (bad) out.push({ icon: '🙅', text: `i'm not sure about ${bad}.` });
  const evs = m.events.filter((e) => e.clause).slice(-n).reverse();
  for (const e of evs) out.push({ icon: KIND_ICON[e.kind] || '✨', text: `${e.clause}${e.count > 1 ? ` (×${e.count})` : ''}.`, when: timeAgoText(Date.now() - e.when) + ' ago' });
  for (const s of m.summaries.slice(-4).reverse()) {
    if (s.vivid) out.push({ icon: '💫', text: `i'll always remember: ${s.clause}.` });
    else if (s.count) out.push({ icon: '📚', text: `${s.count} ${s.sign === '+' ? 'happy' : s.sign === '-' ? 'wobbly' : 'quiet'} ${s.kind} moments, all folded up small.` });
  }
  for (const d of (c.data.aiDiary || []).slice(-3).reverse()) out.push({ icon: '✍️', text: d.text, when: d.day === new Date().toDateString() ? 'today' : d.day });
  for (const s of m.summaries.slice(-4)) if (s.aiClause) out.push({ icon: '📚', text: s.aiClause + '.' });
  for (const t of (c.data.traitLog || []).slice(-3).reverse()) out.push({ icon: '🌱', text: `i used to be more ${t.from}. now i'm a bit more ${t.to}.` });
  return out;
}

export { timeAgoText, pick };
