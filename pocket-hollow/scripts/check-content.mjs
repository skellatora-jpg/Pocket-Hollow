// npm run check-content: every spell, magical object, Gloomling, trial, game, decor piece and market item has its
// required fields, art, sounds and prices. Imports the real browser modules (with "three" mapped to the vendored copy
// and a tiny DOM stub), so the data checked is exactly what the game uses.
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const js = path.join(here, '../public/js');
register(pathToFileURL(path.join(here, 'lib-three-loader.mjs')).href);
const noop = () => {};
globalThis.window = globalThis;
globalThis.document = { createElement: () => ({ getContext: () => null, style: {}, append: noop, addEventListener: noop }), addEventListener: noop, documentElement: { style: {}, dataset: {} }, body: { append: noop } };
globalThis.addEventListener = noop;
globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
const imp = (p) => import(pathToFileURL(path.join(js, p)).href);

const src = (dir = js) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? src(path.join(dir, d.name)) : d.name.endsWith('.js') ? [fs.readFileSync(path.join(dir, d.name), 'utf8')] : []);
const ALL = src().join('\n');
const errors = [], warns = [];
const bad = (what, msg) => errors.push(`${what}: ${msg}`);
const need = (what, o, fields) => { for (const f of fields) if (o[f] === undefined || o[f] === null || o[f] === '') bad(what, `missing ${f}`); };
const hex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
const row = (name, n, min) => { const ok = n >= min; console.log(`${ok ? '✓' : '✗'} ${name.padEnd(28)} ${String(n).padStart(5)}  (min ${min})`); if (!ok) bad(name, `only ${n}, need ${min}`); };

// ---------- spells and magical objects ----------
const S = await imp('magic/spells.js');
row('spells', S.SPELLS.length, 150);
for (const s of S.SPELLS) {
  need(`spell ${s.id}`, s, ['name', 'school', 'effect', 'mod', 'el', 'cost', 'lore', 'unlock']);
  if (!S.SCHOOLS[s.school]) bad(`spell ${s.id}`, `unknown school ${s.school}`);
  if (!S.EFFECTS[s.effect]) bad(`spell ${s.id}`, `unknown effect ${s.effect}`);
  if (!S.MODS[s.mod]) bad(`spell ${s.id}`, `unknown modifier ${s.mod}`);
  if (!S.ELEMENTS[s.el]) bad(`spell ${s.id}`, `unknown element ${s.el}`);
  if (s.unlock?.by === 'shards' && !(s.unlock.price > 0)) bad(`spell ${s.id}`, 'shop spell without a price');
}
const ids = new Set(); for (const s of S.SPELLS) { if (ids.has(s.id)) bad(`spell ${s.id}`, 'duplicate id'); ids.add(s.id); }
row('magical objects', S.OBJECTS.length, 100);
for (const o of S.OBJECTS) {
  need(`object ${o.id}`, o, ['name', 'icon', 'kind', 'rarity', 'col', 'lore', 'price']);
  if (!hex(o.col)) bad(`object ${o.id}`, `colour ${o.col}`);
  if (!(o.price > 0)) bad(`object ${o.id}`, 'no shop price');
}
for (const sc of Object.values(S.SCHOOLS)) need('school', sc, ['name', 'icon', 'shape', 'col']);

// ---------- Gloomlings ----------
const G = await imp('battle/gloomlings.js');
const battleSrc = fs.readFileSync(path.join(js, 'battle/battle.js'), 'utf8');
row('Gloomlings', G.MINIONS.length, 20);
row('mini-bosses', G.MINI.length, 3);
row('bosses', G.BOSSES.length, 5);
for (const f of G.ALL) {
  need(`foe ${f.id}`, f, ['id', 'name', 'el', 'hp', 'spd', 'dmg', 'r', 'col', 'shape', 'desc', ...(f.boss ? [] : ['beh'])]);
  if (!G.EL_IDS.includes(f.el)) bad(`foe ${f.id}`, `unknown element ${f.el}`);
  if (!hex(f.col)) bad(`foe ${f.id}`, `colour ${f.col}`);
  if (!battleSrc.includes(`case '${f.shape}'`) && !battleSrc.includes(`=== '${f.shape}'`)) bad(`foe ${f.id}`, `no model for shape "${f.shape}"`);
  if (!f.boss && !f.mini && f.beh !== 'tank' && !battleSrc.includes(`'${f.beh}'`)) bad(`foe ${f.id}`, `behaviour "${f.beh}" isn't handled`);
}
for (const b of G.BOSSES) { if (!b.phases?.length) bad(`boss ${b.id}`, 'no phases'); for (const p of b.phases || []) { if (!p?.length) bad(`boss ${b.id}`, 'a phase without attacks'); for (const a of p || []) if (!battleSrc.includes(`'${a}'`)) bad(`boss ${b.id}`, `attack "${a}" isn't handled`); } if (b.adds && !G.FOE[b.adds]) bad(`boss ${b.id}`, `unknown helpers ${b.adds}`); }
for (const m of G.MINI) if (!m.attacks?.length) bad(`mini-boss ${m.id}`, 'no attacks');
row('Story Trials', G.TRIALS.length, 30);
for (const t of G.TRIALS) {
  need(`trial ${t.id}`, t, ['name', 'goal', 'waves', 'tip']);
  for (const w of t.waves) for (const [id] of w) if (!G.FOE[id]) bad(`trial ${t.id}`, `unknown Gloomling ${id}`);
  if (t.boss && !G.FOE[t.boss]) bad(`trial ${t.id}`, `unknown boss ${t.boss}`);
  if (t.goal === 'survive' && !t.time) bad(`trial ${t.id}`, 'survive goal without a time');
}
for (const [id, f] of Object.entries(G.FAMILIES)) for (const x of f.ids) if (!G.FOE[x]) bad(`family ${id}`, `unknown Gloomling ${x}`);
for (const b of G.BOOSTS) need(`boost ${b.id}`, b, ['name', 'icon', 'cost', 'desc']);

// ---------- games ----------
const { SHELF } = await imp('games/shelf.js');
row('games on the shelf', SHELF.length, 16);
for (const d of SHELF) need(`game ${d.id}`, d, ['icon', 'name', 'kind', 'desc', 'how']);

// ---------- decor ----------
await imp('hobbies/hobbies.js'); await imp('life/progress.js'); await imp('life/visitors.js');
const H = await imp('home.js');
const M = await imp('life/market.js');
row('decor pieces', H.DECOR.length, 40);
for (const d of H.DECOR) {
  need(`decor ${d.id}`, d, ['name', 'icon', 'cost', 'r']);
  const art = ALL.includes(`case '${d.id}'`) || H.DECOR_BUILDERS[d.id] || new RegExp(`DECOR_BUILDERS\\.${d.id}\\b`).test(ALL);
  if (!art) bad(`decor ${d.id}`, 'no 3D model');
  if (!(d.cost >= 0)) bad(`decor ${d.id}`, 'no price');
}

// ---------- the Star Market ----------
const rar = Object.keys(M.RARITY);
for (const t of M.PORTAL_THEMES) { need(`theme ${t.id}`, t, ['name', 'icon', 'rarity', 'lore', 'ring', 'swirl', 'inner']); if (!rar.includes(t.rarity)) bad(`theme ${t.id}`, 'rarity'); }
for (const b of M.STAR_BOOSTS) { need(`star boost ${b.id}`, b, ['name', 'icon', 'price', 'rarity', 'lore']); if (!battleSrc.includes('useBoosts')) bad('star boosts', 'never used in battle'); }
for (const l of M.LURES) { if (!G.FAMILIES[l.id]) bad(`lure ${l.id}`, 'unknown family'); if (!(l.price > 0)) bad(`lure ${l.id}`, 'no price'); }
for (const c of M.CLOTHS) { need(`cloth ${c.id}`, c, ['name', 'icon', 'price', 'rarity', 'top', 'edge', 'lore']); if (!hex(c.top) || !hex(c.edge)) bad(`cloth ${c.id}`, 'colours'); }
const { ROSTER } = await imp('friends.js');
for (const r of ROSTER) need(`friend ${r.id}`, r, ['name', 'icon', 'title']);
const { COSMETICS } = await imp('goals.js');
for (const [k, c] of Object.entries(COSMETICS)) need(`cosmetic ${k}`, c, ['name', 'icon', 'kind']);
// a big thing to save up for, and always something cheap
const prices = [...S.OBJECTS.map((o) => o.price), ...H.DECOR.map((d) => d.cost), ...M.PORTAL_THEMES.map((t) => t.price).filter(Boolean)];
console.log(`  prices run from ✦${Math.min(...prices.filter((p) => p > 0))} to ✦${Math.max(...prices)}`);
if (Math.max(...prices) < 500) bad('economy', 'nothing big to save up for');
if (Math.min(...prices.filter((p) => p > 0)) > 15) bad('economy', 'nothing cheap to buy');

// ---------- sounds and dialogue pools used by the add-on ----------
const audio = fs.readFileSync(path.join(js, 'audio.js'), 'utf8');
const sfx = new Set([...audio.matchAll(/case '([\w-]+)'/g)].map((m) => m[1]));
const used = new Set([...ALL.matchAll(/sfx\('([\w-]+)'/g)].map((m) => m[1]));
for (const s of used) if (!sfx.has(s)) bad('sound', `sfx('${s}') has no sound`);
console.log(`  ${used.size} sounds used, all ${[...used].every((s) => sfx.has(s)) ? 'present' : 'NOT present'}`);
const { DATA } = await imp('dialogue-data/index.js');
const pools = new Set([...ALL.matchAll(/'((?:battle|market)_[a-z_]+)'/g)].map((m) => m[1]));
for (const p of pools) if (!DATA[p]) bad('dialogue', `pool ${p} is missing`);
console.log(`  ${pools.size} battle/market dialogue pools referenced`);

if (warns.length) console.log('\n' + warns.map((w) => '  ⚠ ' + w).join('\n'));
if (errors.length) { console.log('\n✗ ' + errors.length + ' problem(s):\n' + errors.slice(0, 60).map((e) => '  - ' + e).join('\n')); process.exit(1); }
console.log('\n✓ all content checks pass');
