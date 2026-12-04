// npm run check-dialogue
// Counts templates per intent, flags exact / near-duplicates and bad tags or slots, and fails if anything is under its minimum.
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, '..', 'public', 'js', 'dialogue-data');
const { parseTemplate, SLOTS, similarity } = await import(pathToFileURL(join(here, '..', 'public', 'js', 'dialogue.js')));
const { ALL_INTENTS } = await import(pathToFileURL(join(here, '..', 'public', 'js', 'intents.js')));
const { splitLines } = await import(pathToFileURL(join(dataDir, 'index.js')));

const VERBOSE = process.argv.includes('-v');
const NEAR = 0.8;
let problems = 0, warnings = 0, total = 0;
const rows = [];
const files = readdirSync(dataDir).filter((f) => f.endsWith('.js') && f !== 'index.js').sort();
const seenGlobal = new Map();
const coveredIntents = new Set();

function contentWords(t) { return new Set(t.toLowerCase().replace(/\{\w+\}/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w.length > 3)).size; }
function norm(t) { return t.toLowerCase().replace(/[^a-z{} ]/g, '').replace(/\s+/g, ' ').trim(); }

for (const f of files) {
  const mod = (await import(pathToFileURL(join(dataDir, f)))).default;
  const groups = mod.groups || { [mod.intent]: { min: mod.min, lines: mod.lines } };
  for (const [name, g] of Object.entries(groups)) {
    const lines = splitLines(g.lines);
    const parsed = lines.map((l, i) => parseTemplate(l, name, i));
    coveredIntents.add(name);
    const issues = [];
    const seen = new Map();
    for (const t of parsed) {
      if (t.bad.length) { issues.push(`unknown tag(s) ${t.bad.join(',')} in: ${t.text}`); problems++; }
      for (const s of t.slots) if (!SLOTS.includes(s)) { issues.push(`unknown slot {${s}} in: ${t.text}`); problems++; }
      if (!t.text.trim()) { issues.push('empty template'); problems++; }
      const k = norm(t.text);
      if (seen.has(k)) { issues.push(`DUPLICATE: "${t.text}"`); problems++; }
      seen.set(k, t);
      const g2 = seenGlobal.get(k);
      if (g2 && g2 !== name && k.length > 14) { issues.push(`also in ${g2}: "${t.text}"`); warnings++; }
      seenGlobal.set(k, name);
    }
    // near-duplicates within the intent (word overlap)
    let near = 0;
    for (let i = 0; i < parsed.length; i++) {
      for (let j = i + 1; j < parsed.length; j++) {
        const a = parsed[i].text, b = parsed[j].text;
        if (a.length < 18 || b.length < 18) continue;
        if (contentWords(a) < 4 || contentWords(b) < 4) continue;
        if (similarity(a, b) >= NEAR && Math.abs(a.length - b.length) < 20) { near++; if (VERBOSE) issues.push(`near-dup: "${a}" ~ "${b}"`); }
      }
    }
    if (near > Math.max(3, parsed.length * 0.03)) { issues.push(`${near} near-duplicate pairs (run with -v)`); problems++; }
    else if (near) warnings++;
    const min = g.min || 0;
    const ok = parsed.length >= min;
    if (!ok) { problems++; issues.push(`UNDER MINIMUM: ${parsed.length} < ${min}`); }
    // tag coverage
    const cats = new Set(); for (const t of parsed) for (const c of Object.keys(t.tags)) cats.add(c);
    total += parsed.length;
    rows.push({ name, n: parsed.length, min, ok, cats: [...cats].join(','), near, issues });
  }
}

// ------------------------------------------------------------------ phase 19: the pack library
import { readFileSync, existsSync } from 'node:fs';
const packDir = join(here, '..', 'public', 'dialogue-packs');
// words that never belong in the hollow (whole words only, so "hello" and "grass" are fine)
const BLOCK = ['damn', 'hell', 'crap', 'shit', 'fuck', 'ass', 'arse', 'bitch', 'bastard', 'piss', 'sexy', 'sex', 'kill', 'killed', 'killing', 'murder', 'blood', 'bloody', 'gore', 'corpse',
  'drunk', 'beer', 'wine', 'vodka', 'whisky', 'cigarette', 'smoke weed', 'gun', 'guns', 'stab', 'stupid', 'idiot', 'moron', 'dumb', 'shut up', 'fart', 'farts', 'poop', 'vomit', 'puke', 'burp', 'twerk', 'hate you', 'die', 'dying', 'suicide'];
const BLOCK_RE = new RegExp(`\\b(${BLOCK.map((w) => w.replace(/ /g, '\\s+')).join('|')})\\b`, 'i');
const LONG = { story: 330, '@poem': 260, default: 190 };
const cat = { voice: {}, wisdom: 0, idle: 0, convos: 0, stories: 0, jokes: 0, packLines: 0 };
const WISDOM = new Set(['@proverb', '@fortune', '@musing', '@poem', '@cheer', '@saying']);
const IDLE = new Set(['@petted', '@ignored', '@monologue', '@wander', '@idle_weather', '@idle_item', '@nap', '@moment', '@idle', '@unprompted', '@dream']);
const packRows = [];
if (!existsSync(join(packDir, 'manifest.json'))) { console.log('✗ no dialogue packs built (run npm run build-dialogue)'); problems++; }
else {
  const manifest = JSON.parse(readFileSync(join(packDir, 'manifest.json'), 'utf8'));
  for (const p of manifest.packs) {
    const P = JSON.parse(readFileSync(join(packDir, p.file), 'utf8'));
    const issues = [];
    for (const [name, list] of Object.entries(P.groups || {})) {
      const seen = new Map(); let near = 0;
      for (const e of list) {
        // tiny lines ("oh!" vs "oh?") differ by punctuation on purpose, so compare those exactly
        const k = norm(e.text).length < 9 ? e.text.toLowerCase() : norm(e.text);
        if (seen.has(k)) { issues.push(`DUPLICATE in ${name}: "${e.text}"`); problems++; }
        seen.set(k, e);
        const g2 = seenGlobal.get(k);
        if (g2 && g2 !== name && k.length > 24 && !name.startsWith('v_')) { warnings++; if (VERBOSE) issues.push(`also in ${g2}: "${e.text}"`); }
        seenGlobal.set(k, name);
        const max = LONG[name] || LONG.default;
        if (e.text.length > max) { issues.push(`LONG (${e.text.length} > ${max}) in ${name}: "${e.text.slice(0, 60)}…"`); problems++; }
        if (BLOCK_RE.test(e.text)) { issues.push(`BLOCKED WORD in ${name}: "${e.text}"`); problems++; }
        for (const s of e.slots || []) if (!SLOTS.includes(s)) { issues.push(`unknown slot {${s}} in ${name}`); problems++; }
      }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i].text, b = list[j].text;
        if (a.length < 18 || b.length < 18 || contentWords(a) < 4 || contentWords(b) < 4) continue;
        if (similarity(a, b) >= NEAR && Math.abs(a.length - b.length) < 20) { near++; if (VERBOSE) issues.push(`near-dup in ${name}: "${a}" ~ "${b}"`); }
      }
      if (near > Math.max(3, list.length * 0.03)) { issues.push(`${near} near-duplicate pairs in ${name} (run with -v)`); problems++; } else if (near) warnings++;
      const min = P.mins?.[name] || 0;
      if (list.length < min) { issues.push(`UNDER MINIMUM: ${name} ${list.length} < ${min}`); problems++; }
      const m = name.match(/^v_([a-z]+)_/); if (m) cat.voice[m[1]] = (cat.voice[m[1]] || 0) + list.length;
      if (WISDOM.has(name)) cat.wisdom += list.length;
      if (IDLE.has(name) || /^v_[a-z]+_(petted|ignored|monologue|idle|unprompted)$/.test(name)) cat.idle += list.length;
      if (name === 'story') cat.stories += list.length;
      if (/^v_[a-z]+_joke$/.test(name)) cat.jokes += list.length;
      cat.packLines += list.length;
    }
    const allowed = new Set(['A', 'B', 'playerName', 'itemName', 'weather', 'timeOfDay', 'season']);
    for (const cv of P.convos || []) {
      cat.convos++;
      if (cv.lines.length < 2 || cv.lines.length > 6) { issues.push(`exchange ${cv.id} has ${cv.lines.length} lines`); problems++; }
      for (const l of cv.lines) {
        for (const s of l.text.matchAll(/\{(\w+)\}/g)) if (!allowed.has(s[1])) { issues.push(`bad slot {${s[1]}} in ${cv.id}`); problems++; }
        if (BLOCK_RE.test(l.text)) { issues.push(`BLOCKED WORD in ${cv.id}: "${l.text}"`); problems++; }
        if (l.text.length > LONG.default) { issues.push(`LONG line in ${cv.id}`); problems++; }
      }
    }
    packRows.push({ id: p.id, n: p.count, issues });
  }
  // the core pools count toward the category targets too
  const coreCount = (name) => rows.find((r) => r.name === name)?.n || 0;
  cat.idle += coreCount('idle') + coreCount('unprompted') + coreCount('dream');
  cat.stories += coreCount('story');
  let riddles = 0; try { const R = await import(pathToFileURL(join(here, '..', 'public', 'js', 'games', 'riddles.js'))); riddles = (R.RIDDLES || R.default || []).length; } catch { /* optional */ }
  cat.jokes += coreCount('joke') + coreCount('riddle') + riddles;
  console.log('\npack'.padEnd(30) + 'lines');
  console.log('-'.repeat(80));
  for (const r of packRows) { console.log(`${r.issues.length ? '✗' : '✓'} ${r.id.padEnd(28)}${String(r.n).padStart(6)}`); for (const i of r.issues.slice(0, 25)) console.log('     ' + i); }
  const T = { voice: 1500, wisdom: 2000, idle: 3000, convos: 500, stories: 300, jokes: 500, total: 20000 };
  const grand = total + cat.packLines;
  const line = (label, n, min) => { const ok = n >= min; if (!ok) problems++; console.log(`${ok ? '✓' : '✗'} ${label.padEnd(36)}${String(n).padStart(7)}  (target ${min})`); };
  console.log('-'.repeat(80) + '\ncategory targets');
  for (const a of ['shy', 'bold', 'goofy', 'scholarly', 'grumpysweet', 'dreamy', 'mischievous', 'noble', 'sleepy', 'chaotic']) line(`voice pack: ${a}`, cat.voice[a] || 0, T.voice);
  line('quotes, proverbs, fortunes, poems', cat.wisdom, T.wisdom);
  line('idle & ambient lines', cat.idle, T.idle);
  line('character conversations', cat.convos, T.convos);
  line('tiny stories', cat.stories, T.stories);
  line('riddles & jokes', cat.jokes, T.jokes);
  line('whole library (core + packs)', grand, T.total);
}

const missing = ALL_INTENTS.filter((i) => !coveredIntents.has(i));
console.log('\nintent'.padEnd(22) + 'count'.padStart(6) + '  min'.padStart(6) + '  tag categories');
console.log('-'.repeat(80));
for (const r of rows) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.name.padEnd(20)}${String(r.n).padStart(6)}${String(r.min).padStart(6)}  ${r.cats}${r.near ? `  (near:${r.near})` : ''}`);
  for (const i of r.issues) console.log('     ' + i);
}
console.log('-'.repeat(80));
console.log(`${rows.length} pools, ${total} lines total.`);
if (missing.length) { console.log(`✗ intents without data: ${missing.join(', ')}`); problems++; }
console.log(problems ? `\n✗ ${problems} problem(s), ${warnings} warning(s)` : `\n✓ all good (${warnings} warning(s))`);
process.exit(problems ? 1 : 0);
