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
