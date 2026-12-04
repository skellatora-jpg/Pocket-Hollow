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
  for (const s of m.summaries.slice(-3)) if (s.count) lines.push(`${s.kind} moments (${s.sign === '+' ? 'happy' : s.sign === '-' ? 'unhappy' : 'neutral'}): ${s.count}`);
  return lines;
}

export { timeAgoText, pick };
