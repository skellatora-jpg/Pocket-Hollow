// npm run build-dialogue
// Bundles the phase-19 dialogue library: every dialogue-src/*.txt becomes public/dialogue-packs/<pack>.json plus a
// manifest. The game loads the packs lazily after startup, so the first paint stays fast.
//
// Source format (one file = one pack):
//   # pack: voice-shy                         pack id (defaults to the file name)
//   ## v_shy_greeting min=60                  start a group (an engine intent, an @special pool, or a voice pool)
//   happy friend+ w2|(happy)oh! hi…           tags | text, exactly like dialogue-data/*.js; extra tag wN = weight N
//   // comment
// Conversations (packs whose groups start with "convo"):
//   ## convo friends                          relationship: friends, rivals, crush, tease, mentor, any
//   A: (happy)did you see the moon?            one exchange per paragraph; blank line between exchanges
//   B: it winked at me.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, '..', 'dialogue-src');
const OUT = path.join(here, '..', 'public', 'dialogue-packs');
const { parseTemplate, TAG_CATS, BOND_ORDER, SLOTS } = await import(pathToFileURL(path.join(here, '..', 'public', 'js', 'dialogue.js')));

export function readPack(file) {
  const raw = fs.readFileSync(file, 'utf8').split('\n');
  let pack = path.basename(file, '.txt');
  const groups = {}, mins = {}, convos = [], errors = [];
  let group = null, rel = null, convo = null, n = 0;
  const endConvo = () => { if (convo?.lines.length) { if (convo.lines.length < 2 || convo.lines.length > 6) errors.push(`${pack}: exchange ${convo.id} has ${convo.lines.length} lines (2–6)`); convos.push(convo); } convo = null; };
  raw.forEach((line, i) => {
    const L = line.trim();
    if (!L) { endConvo(); return; }
    if (L.startsWith('//')) return;
    let m = L.match(/^#\s*pack:\s*([\w-]+)/); if (m) { pack = m[1]; return; }
    m = L.match(/^##\s*convo\s+(\w+)/); if (m) { endConvo(); group = null; rel = m[1]; return; }
    m = L.match(/^##\s*([@\w-]+)(?:\s+min=(\d+))?/); if (m) { endConvo(); rel = null; group = m[1]; groups[group] ||= []; if (m[2]) mins[group] = Number(m[2]); return; }
    if (rel) {
      m = L.match(/^([AB]):\s*(.+)$/);
      if (!m) { errors.push(`${pack}:${i + 1} expected "A:" or "B:" in a conversation`); return; }
      convo ||= { id: `${pack}~${convos.length}`, rel, lines: [] };
      let text = m[2], emotion = null; text = text.replace(/^\((\w+)\)\s*/, (_, e) => { emotion = e; return ''; });
      for (const s of text.matchAll(/\{(\w+)\}/g)) if (!['A', 'B', 'playerName', 'itemName', 'weather', 'timeOfDay', 'season'].includes(s[1])) errors.push(`${pack}:${i + 1} slot {${s[1]}} not allowed in conversations`);
      convo.lines.push({ who: m[1], text, ...(emotion ? { emotion } : {}) });
      return;
    }
    if (!group) { errors.push(`${pack}:${i + 1} line before any ## group`); return; }
    // pull out weight tags (wN) before the normal parser sees them
    const bar = L.indexOf('|');
    let tagStr = bar >= 0 ? L.slice(0, bar) : '', weight = 1;
    tagStr = tagStr.replace(/\bw(\d+(?:\.\d+)?)\b/, (_, w) => { weight = Number(w); return ''; });
    const t = parseTemplate(`${tagStr}|${bar >= 0 ? L.slice(bar + 1) : L}`, group, n);
    if (t.bad.length) errors.push(`${pack}:${i + 1} unknown tag(s) ${t.bad.join(',')}`);
    for (const s of t.slots) if (!SLOTS.includes(s)) errors.push(`${pack}:${i + 1} unknown slot {${s}}`);
    const tags = t.tags, list = (k) => (tags[k] ? [...tags[k]] : undefined);
    let bondMin;
    if (tags.bond) bondMin = BOND_ORDER.find((b) => tags.bond.has(b));
    const e = { id: `${pack}:${group}:${n++}`, text: t.text };
    const tagList = Object.values(tags).flatMap((s) => [...s]); if (tagList.length) e.tags = tagList;
    if (list('mood')) e.mood = list('mood');
    if (list('trait')) e.personality = list('trait');
    if (bondMin && bondMin !== 'stranger') e.bondMin = bondMin;
    if (list('time')) e.timeOfDay = list('time');
    if (list('weather')) e.weather = list('weather');
    if (list('energy')) e.energy = list('energy')[0];
    if (list('species')) e.species = list('species');
    if (list('season')) e.season = list('season');
    if (list('theme')) e.theme = list('theme');
    if (t.slots.length) e.slots = t.slots;
    if (weight !== 1) e.weight = weight;
    if (t.emotion) e.emotion = t.emotion;
    if (t.action) e.action = t.action;
    if (t.refuse) e.refuse = true;
    groups[group].push(e);
  });
  endConvo();
  return { pack, groups, mins, convos, errors };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.txt')).sort();
  const manifest = { v: 1, built: new Date().toISOString(), packs: [] };
  let total = 0, errs = [];
  for (const f of files) {
    const P = readPack(path.join(SRC, f));
    errs = errs.concat(P.errors);
    const count = Object.values(P.groups).reduce((a, g) => a + g.length, 0) + P.convos.length;
    total += count;
    const json = { pack: P.pack, v: 1, groups: P.groups, mins: P.mins, ...(P.convos.length ? { convos: P.convos } : {}) };
    const file = `${P.pack}.json`;
    fs.writeFileSync(path.join(OUT, file), JSON.stringify(json));
    manifest.packs.push({ id: P.pack, file, count, bytes: fs.statSync(path.join(OUT, file)).size });
    console.log(`  ${P.pack.padEnd(24)} ${String(count).padStart(6)} lines`);
  }
  manifest.total = total;
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log(`\n${manifest.packs.length} packs, ${total} lines → public/dialogue-packs/`);
  if (errs.length) { console.log(`\n✗ ${errs.length} problem(s):\n` + errs.slice(0, 40).map((e) => '  - ' + e).join('\n')); process.exit(1); }
}
