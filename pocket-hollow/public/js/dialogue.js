// Offline dialogue engine.
// Templates live in dialogue-data/*.js as "tags|text" strings. Tags restrict where a line fits
// (OR within a category, AND across categories); matching tags raise its score.
// Selection: hard filters (tags, slots, recent-use) -> scoring (tag fit, similarity penalty, length variety, jitter)
// -> optional fragment dressing (opener / closer / quirk) -> optional memory callback / unprompted aside.
// Pure module: works in browser and Node.

import { DATA, FRAGMENTS, QUIRK_POOL, SPECIAL } from './dialogue-data/index.js';
import { detect, FEELINGS, isCommonWord } from './intents.js';
import { mulberry32, hashStr } from './util.js';

export const TAG_CATS = {
  mood: ['happy', 'excited', 'calm', 'sleepy', 'sad', 'grumpy', 'anxious', 'curious'],
  trait: ['shy', 'bold', 'tidy', 'messy', 'playful', 'serious'],
  bond: ['stranger', 'acquaintance', 'friend', 'best', 'devoted'],
  time: ['morning', 'day', 'evening', 'night'],
  weather: ['clear', 'rain', 'snow', 'mist', 'petals', 'leaves'],
  season: ['spring', 'summer', 'autumn', 'winter'],
  // themes only narrow a pick when the caller asks for one (env.theme); otherwise every themed line fits
  theme: ['friendship', 'kindness', 'nature', 'courage', 'rest', 'home', 'change', 'stars', 'food', 'growing', 'joy', 'comfort', 'seasons', 'silly', 'weather', 'grandmother'],
  energy: ['tired', 'energetic'],
  species: ['witch', 'critter'],
};
const TAG_TO_CAT = {};
for (const [cat, list] of Object.entries(TAG_CATS)) for (const t of list) TAG_TO_CAT[t] = cat;
export const BOND_ORDER = TAG_CATS.bond;
export const SLOTS = ['playerName', 'itemName', 'favouriteItem', 'lastThingWeDid', 'foodMentioned', 'mood', 'timeAgo', 'weather', 'otherCharacter',
  'memoryFact', 'playerFact', 'name', 'placeMentioned', 'nameMentioned', 'slang', 'timeOfDay', 'season', 'favColor', 'favFood', 'favThing', 'learned', 'emotionMentioned', 'spellName', 'count', 'timeNow'];
const SLOT_RE = /\{(\w+)\}/g;

export const LIMITS = { template: 260, fragment: 15, texts: 24, long: 1400 };
// a compact fingerprint of a template id, for the long "already said that" memory kept in the save
const shortHash = (id) => hashStr(id).toString(36).slice(-6);

// ------------------------------------------------------------------ parsing
export function parseTemplate(line, intent, idx) {
  const bar = line.indexOf('|');
  const tagStr = bar >= 0 ? line.slice(0, bar).trim() : '';
  let text = (bar >= 0 ? line.slice(bar + 1) : line).trim();
  const tags = {}; const bad = [];
  for (const raw of tagStr.split(/\s+/).filter(Boolean)) {
    const m = raw.match(/^([a-z]+)([+-]?)$/);
    const cat = m && TAG_TO_CAT[m[1]];
    if (!cat) { bad.push(raw); continue; }
    if (cat === 'bond' && m[2]) {
      const i = BOND_ORDER.indexOf(m[1]);
      const list = m[2] === '+' ? BOND_ORDER.slice(i) : BOND_ORDER.slice(0, i + 1);
      (tags.bond ||= new Set()); list.forEach((b) => tags.bond.add(b));
    } else (tags[cat] ||= new Set()).add(m[1]);
  }
  let emotion = null, refuse = false, action = null;
  text = text.replace(/^\((\w+)\)\s*/, (_, e) => { emotion = e; return ''; });
  text = text.replace(/\s*\[no\]\s*$/, () => { refuse = true; return ''; });
  text = text.replace(/\s*\[act:(\w+)\]\s*$/, (_, a) => { action = a; return ''; });
  const slots = [...text.matchAll(SLOT_RE)].map((m) => m[1]);
  return { id: `${intent}#${idx}`, intent, tags, text, slots, emotion, refuse, action, bad, shape: shapeOf(text), len: text.length };
}
export function shapeOf(text) {
  // rough "sentence shape": first two words + punctuation skeleton + length bucket
  const words = text.toLowerCase().replace(/\{\w+\}/g, 'X').replace(/[^a-z x?!.…,]/g, '').split(/\s+/).filter(Boolean);
  const punct = text.replace(/[^?!.…,]/g, '').slice(0, 6);
  return `${words.slice(0, 2).join(' ')}|${punct}|${lenBucket(text.length)}`;
}
export const lenBucket = (n) => (n <= 8 ? 'tiny' : n <= 30 ? 'short' : n <= 75 ? 'mid' : 'long');

let PARSED = null;
export function parsed() {
  if (PARSED) return PARSED;
  PARSED = {};
  for (const [intent, mod] of Object.entries(DATA)) PARSED[intent] = mod.templates.map((l, i) => parseTemplate(l, intent, i));
  for (const [k, list] of Object.entries(SPECIAL)) PARSED['@' + k] = list.map((l, i) => parseTemplate(l, '@' + k, i));
  for (const [k, list] of Object.entries(FRAGMENTS)) PARSED['%' + k] = list.map((l, i) => parseTemplate(l, '%' + k, i));
  return PARSED;
}

// ------------------------------------------------------------------ dialogue packs (phase 19)
// Packs are JSON files built from dialogue-src/*.txt by `npm run build-dialogue` and loaded lazily after startup.
// Each entry: {id, text, tags, mood, personality, bondMin, timeOfDay, weather, energy, species, slots, weight, emotion, action, refuse}.
export const PACKS = {};          // pack id -> { count, groups }
export const CONVOS = [];         // scripted two-friend exchanges: { id, rel, lines: [{ who: 'A'|'B', text }] }
export function packEntryToTemplate(e, group, pack) {
  // e.tags is the full tag list (bond ranges already expanded); the named fields are there for tools and readers
  const tags = (e.tags || [...(e.mood || []), ...(e.personality || []), e.bondMin ? e.bondMin + '+' : '', ...(e.timeOfDay || []), ...(e.weather || []), e.energy || '', ...(e.species || [])]).filter(Boolean).join(' ');
  const line = `${tags}|${e.emotion ? `(${e.emotion})` : ''}${e.text}${e.refuse ? ' [no]' : e.action ? ` [act:${e.action}]` : ''}`;
  const t = parseTemplate(line, group, 0);
  t.id = e.id; t.pack = pack; t.weight = e.weight || 1;
  return t;
}
export function addPack(json) {
  if (!json?.pack || PACKS[json.pack]) return 0;
  const P = parsed(); let n = 0;
  for (const [group, entries] of Object.entries(json.groups || {})) {
    const list = (P[group] ||= []);
    for (const e of entries) { list.push(packEntryToTemplate(e, group, json.pack)); n++; }
  }
  for (const cv of json.convos || []) { CONVOS.push(cv); n++; }
  PACKS[json.pack] = { count: n, groups: Object.keys(json.groups || {}).length };
  return n;
}
// Every character speaks with one of ten voices, picked from personality and species (stable per character).
export const ARCHETYPES = ['shy', 'bold', 'goofy', 'scholarly', 'grumpysweet', 'dreamy', 'mischievous', 'noble', 'sleepy', 'chaotic'];
export function archetypeOf(c) {
  const d = c.data, s = (d.speech ||= {});
  if (s.arch && ARCHETYPES.includes(s.arch)) return s.arch;
  const t = d.traits || {}, b = t.boldness ?? 0, m = t.messiness ?? 0, p = t.playfulness ?? 0;
  const sp = d.look?.species || d.species || 'witch';
  const score = {
    shy: -b * 1.2 - p * 0.2, bold: b * 1.2 + p * 0.2 + (sp === 'wizard' ? 0.4 : 0), goofy: p * 1.1 + m * 0.3, scholarly: -p * 0.9 - m * 0.4 + (sp === 'alchemist' ? 0.9 : 0),
    grumpysweet: -p * 0.7 + b * 0.3, dreamy: -b * 0.4 + p * 0.2 + (sp === 'hedgewitch' ? 0.8 : 0), mischievous: p * 0.8 + b * 0.4 + m * 0.3 + (sp === 'wizard' ? 0.5 : 0),
    noble: -m * 0.8 + b * 0.4 + (sp === 'starseer' ? 0.9 : 0), sleepy: -b * 0.3 - p * 0.3 + m * 0.2, chaotic: m * 1.1 + p * 0.5,
  };
  // a little per-character seed so two friends with similar traits can still sound different
  const rng = mulberry32(hashStr((d.id || c.name || 'x') + 'arch'));
  for (const k of ARCHETYPES) score[k] += rng() * 0.5;
  s.arch = ARCHETYPES.reduce((a, k) => (score[k] > score[a] ? k : a), 'shy');
  return s.arch;
}

// ------------------------------------------------------------------ per-character speech data
const SLANG_A = ['flim', 'snoo', 'blib', 'mop', 'wum', 'tib', 'glo', 'pim', 'zoo', 'fen', 'nub', 'lul', 'mib', 'spro', 'twee', 'bop', 'quim', 'dro', 'lum', 'puff'];
const SLANG_B = ['ble', 'gle', 'ny', 'sh', 'kin', 'wop', 'zle', 'mo', 'pip', 'ret', 'bly', 'doo', 'fle', 'nik', 'ster', 'wiggle', 'bean', 'puff', 'loo', 'tot'];
const FAV = {
  color: ['mint', 'plum', 'butter yellow', 'peach', 'moss green', 'lilac', 'starlight silver', 'rose', 'sky blue', 'honey gold'],
  food: ['honey toast', 'plum tarts', 'moon cookies', 'mint tea', 'strawberry mochi', 'warm soup', 'blueberry jam', 'sugared petals', 'cinnamon buns', 'pear slices'],
  thing: ['fireflies', 'round pebbles', 'my hat', 'the sound of rain', 'soft moss', 'shiny buttons', 'the moon', 'warm blankets', 'mushrooms', 'naps in the sun'],
};
export function ensureDialogueData(c) {
  const d = c.data;
  d.speech ||= {};
  const s = d.speech;
  s.recentT ||= []; s.recentS ||= []; s.longH ||= []; s.recentO ||= []; s.recentC ||= []; s.recentQ ||= []; s.recentTexts ||= []; s.recentLens ||= [];
  s.lexicon ||= {};              // words picked up from the player: word -> count
  s.caught ||= [];               // catchphrases picked up (from player or other characters)
  s.count ||= 0;
  const rng = mulberry32(hashStr((d.id || c.name || 'x') + 'voice'));
  if (!s.slang) {
    s.slang = [];
    for (let i = 0; i < 4; i++) s.slang.push(SLANG_A[Math.floor(rng() * SLANG_A.length)] + SLANG_B[Math.floor(rng() * SLANG_B.length)]);
  }
  if (!s.quirks) {
    // 45 personal quirks drawn from the shared pool, deterministic per character
    const idx = QUIRK_POOL.map((_, i) => i).sort(() => rng() - 0.5);
    s.quirks = idx.slice(0, 45);
  }
  if (!d.favs) d.favs = { color: FAV.color[Math.floor(rng() * FAV.color.length)], food: FAV.food[Math.floor(rng() * FAV.food.length)], thing: FAV.thing[Math.floor(rng() * FAV.thing.length)] };
  return s;
}

// ------------------------------------------------------------------ context
const TIME_WORD = { morning: 'morning', day: 'afternoon', evening: 'evening', night: 'night' };
const WEATHER_WORD = { clear: 'clear skies', rain: 'rain', snow: 'snow', mist: 'mist', petals: 'falling petals', leaves: 'falling leaves' };
/** Build everything the selector needs to know. `env` is supplied by the game (or by test scripts). */
export function buildContext(c, env = {}) {
  ensureDialogueData(c);
  const d = c.data;
  const mood = env.mood || 'calm';
  const ctx = {
    mood,
    traits: env.traits || ['shy', 'tidy', 'playful'],
    bond: env.bond || 'stranger',
    time: env.time || 'day',
    weather: env.weather || 'clear',
    season: env.season || null,
    theme: env.theme || null,
    energy: (env.energyValue ?? 70) < 35 ? 'tired' : (env.energyValue ?? 70) > 70 ? 'energetic' : null,
    species: ['witch', 'hedgewitch', 'alchemist', 'starseer', 'wizard'].includes(d.look?.species || d.species || 'witch') ? 'witch' : 'critter',
  };
  const mem = env.memories || [];
  const slots = {
    name: c.name,
    playerName: env.playerName || null,
    itemName: env.itemName || null, spellName: env.spellName || null,
    favouriteItem: env.favouriteItem || null,
    lastThingWeDid: env.lastThingWeDid || null,
    foodMentioned: env.foodMentioned || null,
    placeMentioned: env.placeMentioned || null,
    nameMentioned: env.nameMentioned || null,
    emotionMentioned: env.emotionMentioned || null,
    playerFact: env.playerFact || null,
    mood,
    timeAgo: env.timeAgo || null,
    weather: WEATHER_WORD[ctx.weather] || 'sky',
    timeOfDay: TIME_WORD[ctx.time] || 'day',
    season: env.season || 'spring',
    otherCharacter: env.otherCharacter || null,
    memoryFact: env.memoryFact || null,
    slang: d.speech.slang[Math.floor(Math.random() * d.speech.slang.length)],
    favColor: d.favs.color, favFood: d.favs.food, favThing: d.favs.thing,
    learned: topLearned(d.speech),
  };
  return { ctx, slots, mem, speech: d.speech, rng: env.rng || Math.random, arch: archetypeOf(c) };
}
function topLearned(s) {
  const e = Object.entries(s.lexicon).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
  return e.length ? e[Math.floor(Math.random() * Math.min(5, e.length))][0] : null;
}

// ------------------------------------------------------------------ scoring
function fits(t, ctx) {
  for (const [cat, set] of Object.entries(t.tags)) {
    if (cat === 'theme' && !ctx.theme) continue;
    const v = cat === 'trait' ? ctx.traits : [ctx[cat]];
    if (!v.some((x) => x && set.has(x))) return false;
  }
  return true;
}
const CAT_W = { mood: 1.7, trait: 1.1, bond: 1.1, time: 1.0, weather: 1.0, energy: 1.2, species: 0.4, season: 0.8, theme: 0.5 };
function tagScore(t) { let s = 0; for (const [cat, set] of Object.entries(t.tags)) s += (CAT_W[cat] || 1) / Math.sqrt(set.size); return s; }
function words(text) { return new Set(text.toLowerCase().replace(/\{\w+\}/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w.length > 3)); }
export function similarity(a, b) {
  const A = words(a), B = words(b); if (!A.size || !B.size) return 0;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}
const hasSlots = (t, slots) => t.slots.every((k) => slots[k] != null && slots[k] !== '');

/** Rank candidate templates for an intent. Returns sorted [{t, score, why}] (score -Infinity = filtered). */
export function rankTemplates(intent, state, { forDebug = false } = {}) {
  const list = parsed()[intent] || [];
  const { ctx, slots, speech, rng } = state;
  // dressing pools (catch/sound) keep their own short list; everything else (intents, @specials, voice pools) shares recentT
  const recentSet = new Set(/_(catch|sound)$/.test(intent) ? speech.recentS : intent.startsWith('@') ? [...speech.recentT, ...speech.recentS] : speech.recentT);
  const recentTexts = speech.recentTexts.slice(-10);
  const recentShapes = new Set(speech.recentTexts.slice(-6).map(shapeOf));
  const longSet = new Set(speech.longH || []);
  const lastLens = speech.recentLens.slice(-4);
  const out = [];
  for (const t of list) {
    const why = [];
    if (!fits(t, ctx)) { if (forDebug) out.push({ t, score: -Infinity, why: ['tags'] }); continue; }
    if (!hasSlots(t, slots)) { if (forDebug) out.push({ t, score: -Infinity, why: ['slots'] }); continue; }
    if (recentSet.has(t.id)) { if (forDebug) out.push({ t, score: -Infinity, why: ['recent'] }); continue; }
    let s = tagScore(t); if (s) why.push(`+tags ${s.toFixed(1)}`);
    // said it some time ago (beyond the hard window): prefer lines this character hasn't used yet
    if (longSet.has(shortHash(t.id))) { s -= 2.2; why.push('-said'); }
    if (t.slots.length) { s += 0.35 * t.slots.length; why.push('+slots'); }
    let sim = 0; for (const r of recentTexts) sim = Math.max(sim, similarity(t.text, r));
    if (sim > 0.25) { s -= sim * 2.2; why.push(`-sim ${sim.toFixed(2)}`); }
    if (recentShapes.has(t.shape)) { s -= 0.9; why.push('-shape'); }
    const lb = lenBucket(t.len);
    const sameLen = lastLens.filter((l) => l === lb).length;
    if (sameLen >= 2) { s -= 0.4 * sameLen; why.push('-len'); }
    if (t.weight && t.weight !== 1) { s += Math.log(t.weight) * 0.6; why.push('w' + t.weight); }
    s += rng() * 1.6;
    out.push({ t, score: s, why });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

// ------------------------------------------------------------------ fragments
function pickFragment(kind, state, recentKey) {
  const list = parsed()['%' + kind] || [];
  const recent = new Set(state.speech[recentKey] || []);
  const cands = list.filter((f) => fits(f, state.ctx) && hasSlots(f, state.slots) && !recent.has(f.id));
  if (!cands.length) return null;
  // prefer tagged matches a little
  cands.sort((a, b) => (tagScore(b) + state.rng() * 1.5) - (tagScore(a) + state.rng() * 1.5));
  const f = cands[0];
  if (recentKey) { state.speech[recentKey].push(f.id); trim(state.speech[recentKey], LIMITS.fragment); }
  return f;
}
function pickQuirk(state) {
  const own = state.speech.quirks || [];
  const recent = new Set(state.speech.recentQ);
  const cands = own.map((i) => ({ i, q: QUIRK_POOL[i] })).filter((x) => x.q && !recent.has(x.i) && [...x.q.text.matchAll(SLOT_RE)].every((m) => state.slots[m[1]]));
  if (!cands.length) return null;
  const x = cands[Math.floor(state.rng() * cands.length)];
  state.speech.recentQ.push(x.i); trim(state.speech.recentQ, LIMITS.fragment);
  return x.q; // {pos: 'pre'|'post'|'solo', text}
}
const trim = (arr, n) => { while (arr.length > n) arr.shift(); };

// grammar-safe joining
function joinParts(parts) {
  let out = '';
  for (let p of parts) {
    if (!p) continue;
    p = p.trim(); if (!p) continue;
    if (!out) { out = p; continue; }
    const endsSentence = /[.!?…~)]$/.test(out) || /[☀-➿]|♪|♡|☆/.test(out.slice(-1));
    if (endsSentence) out += ' ' + p;
    else if (/^[,]/.test(p)) out += p;
    else out += /[,—-]$/.test(out) ? ' ' + p : '. ' + p;
  }
  return out.replace(/\s+/g, ' ').replace(/\s([,.!?])/g, '$1').trim();
}
export function fill(text, slots) {
  return text.replace(SLOT_RE, (_, k) => (slots[k] != null ? String(slots[k]) : ''))
    .replace(/\b([Aa]) (?=[aeiou][a-z])/g, '$1n ');   // "a apple" → "an apple"
}
const lowerStart = (s) => s;

// ------------------------------------------------------------------ main reply
const INTENT_EMOTION = {
  greeting: 'happy', goodbye: 'sad', howareyou: null, compliment: 'love', insult: 'sad', thanks: 'happy', apology: 'content', love: 'love',
  ask_name: 'happy', tell_name: 'happy', about_self: 'content', favourites: 'happy', whatdoing: 'curious', ask_hungry: null, ask_tired: 'sleepy',
  ask_happy: 'happy', ask_sad: null, feel_happy: 'happy', feel_sad: 'sad', feel_angry: 'surprised', feel_anxious: 'content', feel_tired: 'sleepy',
  feel_lonely: 'love', share_fact: 'curious', feel_excited: 'excited', feel_bored: 'curious', my_day: 'curious', joke: 'happy', riddle: 'curious', story: 'content',
  weather: 'content', time: 'curious', food: 'happy', music: 'happy', dreams: 'sleepy', friends: 'love', question: 'curious', philosophy: 'curious',
  item_praise: 'happy', item_complaint: 'surprised', play: 'excited', dance: 'excited', sing: 'happy', sleep: 'sleepy', goodnight: 'sleepy',
  goodmorning: 'happy', imback: 'excited', command: 'happy', tease: 'grumpy', secret: 'curious', gibberish: 'confused', oneword: 'curious',
  yes: 'happy', no: 'content', maybe: 'curious', catchall: null,
};
const MOOD_EMOTION = { happy: 'happy', excited: 'excited', calm: 'content', sleepy: 'sleepy', sad: 'sad', grumpy: 'grumpy', anxious: 'scared', curious: 'curious' };
const COMMAND_ACTIONS = [
  [/\b(come|over here|come here)\b/, 'come'], [/\bfollow\b/, 'follow'], [/\bjump|hop\b/, 'jump'], [/\b(spin|twirl|turn around)\b/, 'spin'],
  [/\bwave|say hi\b/, 'wave'], [/\b(magic|spell)\b/, 'magic'], [/\b(sit|stay|stand still|stop)\b/, 'sit'], [/\bbow\b/, 'bow'], [/\bflip\b/, 'spin'], [/\bdance\b/, 'dance'], [/\blook at me\b/, 'look'],
];
const INTENT_ACTION = { dance: 'dance', sing: 'sing', play: 'play', sleep: 'sleep', love: 'hearts', compliment: 'blush', insult: 'sulk', goodnight: 'yawn', greeting: 'wave', goodbye: 'wave', joke: 'giggle', feel_sad: 'comfort', feel_lonely: 'comfort', thanks: 'blush', imback: 'jump', feel_excited: 'jump' };

const GENTLE = new Set(['insult', 'feel_sad', 'feel_lonely', 'feel_anxious', 'feel_angry', 'apology', 'ask_sad']);
// tiny acknowledgements for a secondary intent
const NODS = {
  tell_name: ['{nameMentioned}. got it.', 'hi {nameMentioned}.', '{nameMentioned}… nice name.'],
  feel_sad: ['also… i hope you\'re okay.', 'and hey, i\'m sorry it\'s a sad day.'],
  feel_tired: ['you sound sleepy, by the way.', 'also, rest soon, okay?'],
  feel_happy: ['and you sound happy! good.', 'also yay for you.'],
  feel_lonely: ['and you\'re not alone. i\'m here.'],
  feel_anxious: ['and breathe, okay? slow.'],
  greeting: ['oh, and hello.', 'hi, by the way.'],
  thanks: ['and you\'re welcome.'],
  love: ['…and i like you too.'],
  compliment: ['also, thank you. hehe.'],
};

/**
 * getReply-compatible offline core. Returns {text, emotion, action, debug}.
 * env: {mood, traits, bond, time, weather, energyValue, playerName, memories, memoryFact, lastThingWeDid, ...}
 */
export function offlineReply(c, playerText, env = {}) {
  const det = env.detected || detect(playerText, { items: env.itemNames || [] });
  const ent = det.entities;
  const env2 = { ...env };
  if (ent.foods[0]) env2.foodMentioned = ent.foods[0];
  if (ent.places[0]) env2.placeMentioned = ent.places[0];
  if (ent.names[0]) env2.nameMentioned = ent.names[0];
  if (ent.emotions[0]) env2.emotionMentioned = ent.emotions[0];
  if (ent.items[0] && !env2.itemName) env2.itemName = ent.items[0];
  if (ent.facts[0]) env2.playerFact = factClause(ent.facts[0]);
  const state = buildContext(c, env2);
  learnWords(state.speech, det);
  return compose(det.primary, state, { det, secondary: det.secondary, playerText, forceUnprompted: env.forceUnprompted, forceCallback: env.forceCallback });
}

export const FACT_CLAUSE = {
  likes: (v) => `you like ${v}`, favourite: (v) => `your favourite ${v.split('|')[0]} is ${v.split('|')[1]}`, dislikes: (v) => `you don't like ${v}`,
  'has-named': (v) => `you have a ${v.split('|')[0]} called ${cap1(v.split('|')[1])}`, has: (v) => `you have a ${v}`, lives: (v) => `you live in ${v}`,
  is: (v) => `you're a ${v}`, works: (v) => `you work at ${v}`, age: (v) => `you're ${v}`, birthday: (v) => `your birthday is ${v}`,
  learning: (v) => `you're learning ${v}`, plays: (v) => `you play ${v}`,
};
const cap1 = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export function factClause(f) { return FACT_CLAUSE[f.type] ? FACT_CLAUSE[f.type](f.value) : null; }

/** Say something for an intent without a player message (item reactions, idle chatter, welcome back...). */
export function lineFor(c, intent, env = {}) {
  const state = buildContext(c, env);
  return compose(intent, state, { noExtras: env.noExtras });
}

function compose(intent, state, opts = {}) {
  const { ctx, slots, speech, rng } = state;
  const debug = { intent, secondary: opts.secondary || null, det: opts.det ? { ranked: opts.det.ranked, fixes: opts.det.fixes, negations: opts.det.negations, entities: opts.det.entities } : null, ctx, chosen: null, candidates: [], extras: [] };
  let key = intent;
  if (!parsed()[key] || !parsed()[key].length) key = parsed()['@' + intent] ? '@' + intent : 'catchall';
  // deep questions sometimes get a musing or a proverb from the wisdom library instead
  const WISE = { philosophy: ['@musing', '@proverb', '@saying'], dreams: ['@musing'], question: ['@musing'] };
  if (WISE[intent] && rng() < (intent === 'philosophy' ? 0.35 : 0.08)) { const w = WISE[intent][Math.floor(rng() * WISE[intent].length)]; if (parsed()[w]?.length) key = w; }
  // her own voice pack first, about half the time (more once you're close)
  const vkey = `v_${state.arch}_${intent.replace(/^@/, '')}`;
  const vp = parsed()[vkey];
  if (vp?.length && rng() < (['friend', 'best', 'devoted'].includes(ctx.bond) ? 0.6 : 0.45)) {
    const vr = rankTemplates(vkey, state);
    if (vr.some((r) => r.score > -Infinity)) key = vkey;
  }
  debug.voice = state.arch; debug.pool = key;
  let ranked = rankTemplates(key, state, { forDebug: true });
  if (key === vkey && !ranked.some((r) => r.score > -Infinity)) { key = intent in parsed() ? intent : key; ranked = rankTemplates(key, state, { forDebug: true }); }
  debug.candidates = ranked.slice(0, 12).map((r) => ({ id: r.t.id, score: r.score === -Infinity ? '×' : +r.score.toFixed(2), why: r.why.join(' '), text: r.t.text.slice(0, 60) }));
  debug.filtered = { recent: ranked.filter((r) => r.why[0] === 'recent').length, tags: ranked.filter((r) => r.why[0] === 'tags').length, slots: ranked.filter((r) => r.why[0] === 'slots').length };
  const best = ranked.find((r) => r.score > -Infinity);
  let text, emotion = null, action = null, refuse = false, usedId = null;

  if (best) {
    const t = best.t; usedId = t.id;
    text = fill(t.text, slots); emotion = t.emotion; action = t.action; refuse = t.refuse;
    debug.chosen = { id: t.id, pack: t.pack || 'core', score: +best.score.toFixed(2), why: best.why.join(' ') };
  } else {
    // everything has been used recently: build a fresh line from fragments
    const core = pickFragment('cores', state, null);
    const op = pickFragment('openers', state, 'recentO');
    const cl = pickFragment('closers', state, 'recentC');
    text = joinParts([op && fill(op.text, slots), core ? fill(core.text, slots) : '…', cl && fill(cl.text, slots)]);
    debug.chosen = { id: 'composed', why: 'all templates recent' };
  }

  // dressing: openers / closers / quirks (keeps one-word replies tiny sometimes)
  const tiny = text.length <= 8;
  const gentle = GENTLE.has(intent);
  let asides = 0;
  if (!opts.noExtras && gentle) {
    // comforting replies stay simple: maybe a soft closer, maybe a real memory
    if (slots.memoryFact && rng() < 0.15) { const cb = pickSpecial('callbacks', state); if (cb) { text = joinParts([text, cb]); debug.extras.push('callback'); } }
  } else if (!opts.noExtras) {
    const r = rng();
    if (!tiny && r < 0.16) { const o = pickFragment('openers', state, 'recentO'); if (o) { text = joinParts([fill(o.text, slots), lowerStart(text)]); debug.extras.push('opener ' + o.id); } }
    else if (!tiny && r < 0.3 && !/\?$/.test(text)) { const cl = pickFragment('closers', state, 'recentC'); if (cl) { text = joinParts([text, fill(cl.text, slots)]); debug.extras.push('closer ' + cl.id); } }
    if (rng() < 0.11) {
      const q = pickQuirk(state);
      if (q) {
        const qt = fill(q.text, slots);
        if (q.pos === 'pre') text = joinParts([qt, lowerStart(text)]);
        else if (q.pos === 'post' && !/\?$/.test(text)) text = text.replace(/[.!…]*$/, '') + qt;
        else text = joinParts([text, qt]);
        debug.extras.push('quirk ' + q.text);
      }
    }
    // her signature sound or catchphrase now and then
    if (!tiny && rng() < 0.07) { const vc = pickSpecialKey(`v_${state.arch}_catch`, state); if (vc) { text = joinParts([text, vc]); debug.extras.push('catchphrase'); } }
    else if (rng() < 0.05) { const vs = pickSpecialKey(`v_${state.arch}_sound`, state); if (vs) { text = joinParts([vs, lowerStart(text)]); debug.extras.push('sound'); } }
    // nod to a second intent
    if (opts.secondary && NODS[opts.secondary] && rng() < 0.6) {
      const n = NODS[opts.secondary].filter((x) => [...x.matchAll(SLOT_RE)].every((m) => slots[m[1]]));
      if (n.length) { text = joinParts([text, fill(n[Math.floor(rng() * n.length)], slots)]); debug.extras.push('nod ' + opts.secondary); }
    }
    // memory callback (~1 in 5, only with real memories)
    const cbChance = opts.forceCallback ? 1 : 0.2;
    if ((slots.memoryFact || slots.lastThingWeDid) && debug.extras.length < 2 && rng() < cbChance && !['goodbye', 'gibberish'].includes(intent) && text.length < 90) {
      const cb = pickSpecial('callbacks', state);
      if (cb) { text = joinParts([text, cb]); debug.extras.push('callback'); asides++; }
    }
    // unprompted aside (~1 in 12), never stacked on a callback
    const upChance = opts.forceUnprompted ? 1 : 1 / 12;
    if (!asides && debug.extras.length < 2 && rng() < upChance) {
      const up = pickSpecial('unprompted', state);
      if (up) { text = joinParts([text, up]); debug.extras.push('unprompted'); }
    }
  }

  // emotion & action
  if (!emotion) emotion = INTENT_EMOTION[intent] || MOOD_EMOTION[ctx.mood] || 'content';
  if (!action && !refuse) {
    if (intent === 'command') {
      const raw = opts.det ? opts.det.norm : '';
      for (const [re, a] of COMMAND_ACTIONS) if (re.test(raw)) { action = a; break; }
      action ||= 'jump';
    } else action = INTENT_ACTION[intent] || null;
  }
  if (refuse) action = null;

  // bookkeeping for anti-repetition
  if (usedId) { speech.recentT.push(usedId); trim(speech.recentT, LIMITS.template); (speech.longH ||= []).push(shortHash(usedId)); trim(speech.longH, LIMITS.long); }
  speech.recentTexts.push(text); trim(speech.recentTexts, LIMITS.texts);
  speech.recentLens.push(lenBucket(text.length)); trim(speech.recentLens, 8);
  speech.count++;
  return { text: text || '…', emotion, action, intent, refuse, debug };
}

function pickSpecialKey(key, state) {
  if (!parsed()[key]?.length) return null;
  const best = rankTemplates(key, state).find((r) => r.score > -Infinity);
  if (!best) return null;
  state.speech.recentS.push(best.t.id); trim(state.speech.recentS, 60);
  return fill(best.t.text, state.slots);
}
function pickSpecial(kind, state) {
  const ranked = rankTemplates('@' + kind, state);
  const best = ranked.find((r) => r.score > -Infinity);
  if (!best) return null;
  state.speech.recentS.push(best.t.id); trim(state.speech.recentS, 60);
  return fill(best.t.text, state.slots);
}

// words the player uses a lot become part of the character's vocabulary
const BORING = new Set('that this with have what your about there they them then than when were will would could should just like really very some much more from into also okay yeah sure know think going want need make tell your yours mine because hello thank thanks please sorry good great nice love cute'.split(' '));
function learnWords(speech, det) {
  for (const t of det.tokens) {
    if (t.length < 5 || t.length > 12 || BORING.has(t) || isCommonWord(t) || !/^[a-z]+$/.test(t)) continue;
    speech.lexicon[t] = (speech.lexicon[t] || 0) + 1;
  }
  const keys = Object.keys(speech.lexicon);
  if (keys.length > 220) { keys.sort((a, b) => speech.lexicon[a] - speech.lexicon[b]); for (const k of keys.slice(0, 40)) delete speech.lexicon[k]; }
}

export { detect, FEELINGS };
