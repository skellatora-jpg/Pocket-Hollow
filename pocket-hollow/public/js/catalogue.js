// Item catalogue + lookup: exact → alias → plural → fuzzy → AI tagging → offline heuristics.
// Everything learned about unknown items is cached in localStorage so it's instant next time.
import { CATALOGUE_TEXT } from './catalogue-data.js';
import { kv } from './save.js';

const FLAG = { e: 'edible', t: 'toy', s: 'scary', f: 'soft', n: 'noisy', h: 'shiny', b: 'bouncy', c: 'cold', w: 'warm' };
const SIZE = { T: 'tiny', S: 'small', M: 'medium', L: 'large' };
export const SIZE_UNITS = { tiny: 0.3, small: 0.45, medium: 0.75, large: 1.2 };
const CACHE_KEY = 'pockethollow.tagcache';

export const CATALOGUE = [];
const INDEX = new Map();
for (const raw of CATALOGUE_TEXT.split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('//')) continue;
  const [name, emoji, shape, hex, size, flags = '', category = 'thing', aliases = ''] = line.split('|');
  const tags = { size: SIZE[size] || 'small', category };
  for (const ch of flags) if (FLAG[ch]) tags[FLAG[ch]] = true;
  const e = { name, emoji, shape, hex, tags };
  CATALOGUE.push(e);
  if (!INDEX.has(name)) INDEX.set(name, e);
  for (const a of aliases.split(',').map((s) => s.trim()).filter(Boolean)) if (!INDEX.has(a)) INDEX.set(a, e);
}

// ---------- gentle refusals ----------
// Not a moral lecture: things that don't belong in a cosy hollow just get a soft "no".
const BLOCK = /\b(guns?|rifles?|pistols?|shotguns?|weapons?|bombs?|grenades?|explosives?|dynamite|knife|knives|daggers?|swords?|axes?|machetes?|blood|bloody|gore|corpses?|dead body|murder|kill|killing|suicide|drugs?|cocaine|heroin|meth|weed|cannabis|marijuana|cigarettes?|cigars?|vapes?|beer|wine|vodka|whisk(e)?y|alcohol|booze|poison|nazi|swastika|porn|nude|naked|sex|sexy|boobs?|penis|vagina|bikini|lingerie|nsfw|hentai|poop|turd|vomit|puke|syringe|needle|noose|hate|racist)\b/i;
export function isBlocked(text) { return BLOCK.test(text || ''); }

// ---------- words ----------
export const COLOURS = {
  red: '#ff6b6b', pink: '#ff9ec7', rose: '#ffb3c7', orange: '#ffa53d', peach: '#ffc3a0', yellow: '#ffe066', gold: '#ffd54f', golden: '#ffd54f',
  green: '#7cc77f', mint: '#9fe3c8', teal: '#4fc1b0', blue: '#6fa8ff', sky: '#9fd4f0', navy: '#4a5a9e', purple: '#9b6bd6', violet: '#9b6bd6',
  lilac: '#c9b0f0', lavender: '#c9b0f0', brown: '#a1673d', black: '#4a3a5e', white: '#ffffff', grey: '#b0b4c0', gray: '#b0b4c0', silver: '#d6dbe6',
  rainbow: '#ff9ec7', cream: '#fff1dc',
};
const SIZE_WORDS = { tiny: 'tiny', little: 'small', small: 'small', mini: 'tiny', big: 'medium', large: 'large', huge: 'large', giant: 'large', enormous: 'large', massive: 'large' };
const FILLER = /^(a|an|the|some|my|one|of|please|pls)$/;

export function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function singular(w) {
  if (w.length <= 3) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(ches|shes|xes|sses|oes)$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
  return w;
}
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Parse "5 big blue apples" → {count, colour, size, noun}. */
export function parseSpawn(text) {
  let words = norm(text).split(' ').filter(Boolean);
  let count = 1;
  const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3, several: 4, lots: 6, many: 6, dozen: 10 };
  if (words.length > 1 && /^\d+$/.test(words[0])) { count = parseInt(words[0], 10); words.shift(); }
  else if (words.length > 1 && NUM[words[0]]) { count = NUM[words[0]]; words.shift(); if (words[0] === 'of') words.shift(); }
  count = Math.max(1, Math.min(10, count || 1));
  words = words.filter((w) => !FILLER.test(w));
  let colour = null, size = null;
  // only treat colour/size words as modifiers when something is left after them
  while (words.length > 1 && (COLOURS[words[0]] || SIZE_WORDS[words[0]])) {
    const w = words.shift();
    if (COLOURS[w] && !colour) colour = w; else if (SIZE_WORDS[w] && !size) size = SIZE_WORDS[w];
  }
  return { count, colour, size, noun: words.join(' ') };
}

function lookupNoun(noun) {
  if (!noun) return null;
  if (INDEX.has(noun)) return INDEX.get(noun);
  const sing = noun.split(' ').map(singular).join(' ');
  if (INDEX.has(sing)) return INDEX.get(sing);
  if (noun.length >= 4) {
    let best = null, bd = 9;
    for (const k of INDEX.keys()) { if (Math.abs(k.length - sing.length) > 2) continue; const d = lev(sing, k); if (d < bd) { bd = d; best = k; } }
    if (best && bd <= (sing.length > 6 ? 2 : 1)) return INDEX.get(best);
  }
  return null;
}

/** Synchronous catalogue match. Returns {entry, exact} or null. "chocolate cake" → cake (not exact). */
export function matchCatalogue(noun) {
  const n = norm(noun);
  const hit = lookupNoun(n);
  if (hit) return { entry: hit, exact: true };
  const words = n.split(' ');
  // try the head noun (last word), then the first word: "fluffy cloud" → cloud
  for (let i = words.length - 1; i >= 0 && words.length > 1; i--) {
    const h = lookupNoun(words.slice(i).join(' ')) || lookupNoun(words[i]);
    if (h) return { entry: h, exact: false };
  }
  return null;
}

// ---------- offline heuristics ----------
const KW = [
  [/lettuce|cabbage|kale|spinach|chard|sprout|greens/, { edible: true, category: 'food', emoji: '🥬', shape: 'lettuce' }],
  [/onion|garlic|shallot/, { edible: true, category: 'food', emoji: '🧅', shape: 'bulb' }],
  [/cucumber|courgette|zucchini|aubergine|eggplant|marrow|gourd|pod/, { edible: true, category: 'food', emoji: '🥒', shape: 'cuke' }],
  [/radish|beet|turnip|swede|yam|root/, { edible: true, category: 'food', emoji: '🌱', shape: 'root' }],
  [/pepper|chilli|chili|capsicum/, { edible: true, category: 'food', emoji: '🫑', shape: 'pepper' }],
  [/herb|basil|thyme|rosemary|parsley|sage|mint|dill|chive/, { edible: true, category: 'food', emoji: '🌿', shape: 'herbs' }],
  [/pasta|spaghetti|noodle|ramen|curry|porridge|cereal|yogh?urt|risotto|stew|soup|broth/, { edible: true, category: 'food', emoji: '🍲', shape: 'noodles' }],
  [/brownie|fudge|flapjack|cracker|bar\b/, { edible: true, category: 'food', emoji: '🍫', shape: 'bar' }],
  [/dress|skirt|gown|tutu/, { soft: true, category: 'clothing', emoji: '👗', shape: 'dress' }],
  [/shirt|jumper|sweater|cardigan|hoodie|coat|jacket|apron|pyjama|pajama|onesie|robe|vest|blouse|overalls/, { soft: true, category: 'clothing', emoji: '👕', shape: 'shirt' }],
  [/shoe|slipper|sandal|trainer|sneaker/, { category: 'clothing', emoji: '👟', shape: 'shoe' }],
  [/spade|shovel|trowel|rake|hoe\b/, { category: 'tool', emoji: '🪏', shape: 'spade' }],
  [/hammer|mallet/, { category: 'tool', emoji: '🔨', shape: 'hammer' }],
  [/\bsaw\b/, { category: 'tool', emoji: '🪚', shape: 'saw' }],
  [/wrench|spanner|screwdriver|pliers|tool/, { category: 'tool', emoji: '🔧', shape: 'wrench' }],
  [/scissor/, { category: 'tool', emoji: '✂️', shape: 'scissors' }],
  [/thread|spool|yarn|wool|ribbon reel/, { soft: true, category: 'tool', emoji: '🧵', shape: 'spool' }],
  [/mop|duster|vacuum|hoover/, { category: 'tool', emoji: '🧽', shape: 'mop' }],
  [/wardrobe|closet|cupboard|cabinet|dresser/, { category: 'furniture', emoji: '🚪', shape: 'wardrobe' }],
  [/cake|pie|bread|cookie|biscuit|candy|sweet|soup|stew|fruit|berry|jam|snack|meal|sandwich|toast|treat|chocolate|cream|tea|juice|milk|sugar|honey|pastry|muffin|bun|roll|noodle|rice|salad|cheese|egg|nut|seed|fudge|toffee|caramel|crumble|scone|brownie|tart|pudding|sorbet|syrup|smoothie|bean|pea|veg/, { edible: true, category: 'food', emoji: '🍽️', shape: 'blob' }],
  [/toy|ball|game|plush|doll|puppet|kite|top|whistle|block|puzzle|rattle|balloon|bubble|yoyo|marble|car|train|boat|robot|figure/, { toy: true, category: 'toy', emoji: '🧸', shape: 'ball' }],
  [/ghost|monster|spider|skeleton|skull|zombie|vampire|witch's|creepy|spooky|scary|haunted|bat|snake|shark|wolf|goblin|troll|demon|beast|dark|shadow|storm|thunder|nightmare|mummy|werewolf/, { scary: true, category: 'spooky', emoji: '👻', shape: 'ghost' }],
  [/pillow|cushion|blanket|plush|fluff|soft|fur|wool|cotton|feather|velvet|fleece|sock|scarf|mitten|quilt|cloud|sponge|marshmallow/, { soft: true, category: 'cosy', emoji: '🧶', shape: 'cushion' }],
  [/gem|jewel|crystal|gold|silver|diamond|glitter|sparkl|shiny|mirror|coin|star|crown|ring|glass|metal|chrome|pearl|opal|ruby|emerald|sapphire|magic|fairy|enchant/, { shiny: true, category: 'treasure', emoji: '✨', shape: 'crystal' }],
  [/ice|snow|frost|frozen|cold|cool|winter|glacier|freez|polar|chill/, { cold: true, category: 'nature', emoji: '❄️', shape: 'crystal' }],
  [/fire|sun|warm|hot|heat|candle|lamp|stove|oven|toasty|cosy|cozy|lava|ember|spicy/, { warm: true, category: 'nature', emoji: '🔥', shape: 'lantern' }],
  [/drum|bell|horn|trumpet|music|song|radio|alarm|whistle|squeak|loud|noise|rattle|piano|guitar|siren|clock/, { noisy: true, category: 'music', emoji: '🎵', shape: 'bell' }],
  [/bounc|spring|jelly|rubber|slime|trampolin|pogo/, { bouncy: true, toy: true, category: 'toy', emoji: '🟢', shape: 'blob' }],
  [/flower|plant|leaf|tree|bush|vine|herb|moss|fern|grass|petal|seed|sprout|weed/, { category: 'plant', emoji: '🌿', shape: 'plant' }],
  [/cat|dog|bunny|rabbit|bird|fox|bear|mouse|hamster|owl|frog|duck|pony|horse|deer|lamb|sheep|pig|cow|kitten|puppy|animal|pet|critter|creature/, { soft: true, category: 'animal', emoji: '🐾', shape: 'critter' }],
  [/house|tower|castle|hut|shed|cottage|building|bridge|statue|fountain|tent/, { category: 'building', emoji: '🏠', shape: 'house', size: 'large' }],
  [/book|letter|map|scroll|paper|note|card|diary|poem|story/, { category: 'paper', emoji: '📜', shape: 'book' }],
  [/box|crate|chest|parcel|package|present|gift/, { category: 'thing', emoji: '📦', shape: 'present' }],
];
export function heuristicTags(name) {
  const n = norm(name);
  const tags = { size: 'small', category: 'thing' };
  let emoji = '❓', shape = null, hex = null;
  for (const [re, t] of KW) {
    if (!re.test(n)) continue;
    for (const [k, v] of Object.entries(t)) {
      if (k === 'emoji') { if (emoji === '❓') emoji = v; } else if (k === 'shape') { if (!shape) shape = v; } else if (k === 'category') { if (tags.category === 'thing') tags.category = v; } else tags[k] = v;
    }
  }
  for (const w of n.split(' ')) if (COLOURS[w]) { hex = COLOURS[w]; break; }
  if (/\b(big|large|huge|giant|tall)\b/.test(n)) tags.size = 'large';
  if (/\b(tiny|little|mini|small|wee)\b/.test(n)) tags.size = 'tiny';
  return { name: n, emoji: emoji === '❓' ? '✨' : emoji, shape: shape || 'emoji', hex: hex || pastelFor(n), tags, source: 'guess' };
}
function pastelFor(s) {
  let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pal = ['#ffb3c7', '#9fe3c8', '#c9b0f0', '#ffe39b', '#ffc3a0', '#b8e0f0', '#d7f0a8', '#f6d6ff'];
  return pal[h % pal.length];
}

// ---------- AI tagging cache ----------
let cache = null;
function getCache() {
  if (!cache) {
    cache = kv.getJSON(CACHE_KEY, {}) || {};
    // v2: the catalogue and the guesser learned many more things, so forget old guesses (AI tags stay)
    if (cache.__v !== 2) { for (const k of Object.keys(cache)) if (cache[k]?.source === 'guess' || cache[k]?.source === 'partial') delete cache[k]; cache.__v = 2; try { kv.setJSON(CACHE_KEY, cache); } catch { /* */ } }
  }
  return cache;
}
function putCache(key, spec) {
  const c = getCache(); c[key] = spec;
  const keys = Object.keys(c).filter((k) => k !== '__v'); if (keys.length > 400) delete c[keys[0]];   // keep it small
  kv.setJSON(CACHE_KEY, c);
}
const SHAPE_FOR_CATEGORY = { food: 'blob', toy: 'ball', animal: 'critter', plant: 'plant', nature: 'rock', magic: 'crystal', treasure: 'crystal', furniture: 'cube', clothing: 'cushion', instrument: 'bell', building: 'house', spooky: 'ghost' };

async function aiTag(name, timeoutMs = 4500) {
  const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('/api/tag', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }), signal: ctrl.signal });
    const j = await res.json();
    if (!j || j.error || !j.tags) return null;
    return j.tags;
  } catch { return null; } finally { clearTimeout(to); }
}

/**
 * Resolve free text into an item spec.
 * Returns {status:'ok', spec, count} | {status:'refuse', name} | {status:'empty'}.
 * spec = {key, name, emoji, shape, hex, tags, source}
 */
export async function resolveItem(text, { ai = false } = {}) {
  const p = parseSpawn(text);
  if (!p.noun) return { status: 'empty' };
  if (isBlocked(p.noun) || isBlocked(text)) return { status: 'refuse', name: p.noun };
  let spec = null;
  const m = matchCatalogue(p.noun);
  if (m && m.exact) {
    // keep the player's own word for aliases ("kitten" stays a kitten), but fix typos ("bananna" → banana)
    const n = norm(p.noun), sing = n.split(' ').map(singular).join(' ');
    const bare = n.replace(/s$/, '');
    const own = INDEX.has(sing) ? sing : INDEX.has(bare) ? bare : INDEX.has(n) ? n : m.entry.name;
    spec = fromEntry(m.entry, own);
  }
  else {
    const key = norm(p.noun);
    const cached = getCache()[key];
    if (cached) { if (cached.refused) return { status: 'refuse', name: key }; spec = { ...cached, source: 'cache' }; }
    else {
      const t = ai ? await aiTag(key) : null;
      if (t && t.allowed === false) { putCache(key, { refused: true }); return { status: 'refuse', name: key }; }
      if (t) {
        const tags = { size: SIZE_UNITS[t.size] ? t.size : 'small', category: t.category || 'thing' };
        for (const k of ['edible', 'toy', 'scary', 'soft', 'noisy', 'shiny']) if (t[k]) tags[k] = true;
        if (t.temperature === 'cold') tags.cold = true; if (t.temperature === 'warm' || t.temperature === 'hot') tags.warm = true;
        const base = m?.entry;
        spec = { key, name: key, emoji: t.emoji || base?.emoji || '🎁', shape: base?.shape || SHAPE_FOR_CATEGORY[tags.category] || 'emoji', hex: /^#[0-9a-f]{6}$/i.test(t.hex || '') ? t.hex : base?.hex || pastelFor(key), tags, source: 'ai' };
      } else if (m) {
        // "chocolate cake": the catalogue knows cakes; keep the player's full name
        spec = { ...fromEntry(m.entry, key), key, source: 'partial' };
        const extra = heuristicTags(key).tags;   // "haunted lantern" is a bit spooky, "frozen pie" is cold
        for (const k of ['scary', 'cold', 'warm', 'shiny', 'soft', 'noisy', 'bouncy']) if (extra[k]) spec.tags[k] = true;
      } else spec = heuristicTags(key);
      putCache(key, { ...spec });
    }
  }
  spec = { ...spec, tags: { ...spec.tags } };
  if (p.colour) { spec.hex = COLOURS[p.colour]; spec.tint = true; spec.name = /^(red|green|blue|pink|purple|yellow|orange|white|black|gold|golden|silver)\b/.test(spec.name) ? spec.name : `${p.colour} ${spec.name}`; }
  if (p.size) spec.tags.size = p.size;
  spec.key = spec.key || norm(spec.name);
  return { status: 'ok', spec, count: p.count };
}
function fromEntry(e, name) { return { key: e.name, name, emoji: e.emoji, shape: e.shape, hex: e.hex, tags: { ...e.tags }, source: 'catalogue' }; }

/** For `/remove apple`: does this item match the query? */
export function itemMatches(item, query) {
  const q = norm(query); if (!q) return true;
  const n = norm(item.name), k = norm(item.key || '');
  if (n === q || k === q || n.includes(q) || singular(q) === singular(n)) return true;
  const m = lookupNoun(q); return !!(m && (m.name === k || m.name === n));
}
