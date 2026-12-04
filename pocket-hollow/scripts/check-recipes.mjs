// Every built-in recipe must use real catalogue items (inputs, and the base of each result).
import { matchCatalogue } from '../public/js/catalogue.js';
const src = (await import('node:fs')).readFileSync(new URL('../public/js/interact.js', import.meta.url), 'utf8');
const text = src.match(/const RECIPE_TEXT = `([\s\S]*?)`/)[1];
let bad = 0, n = 0;
for (const line of text.trim().split('\n')) {
  const [lhs, rhs] = line.split('='); n++;
  const [a, b] = lhs.split('+').map((s) => s.trim());
  const [name, emoji, base] = rhs.split('|');
  for (const x of [a, b, emoji ? base : name]) if (!matchCatalogue(x)?.exact) { console.log('✗', line, '→ not in catalogue:', x); bad++; }
}
console.log(bad ? `✗ ${bad} problem(s) in ${n} recipes` : `✓ ${n} recipes ok`);
process.exit(bad ? 1 : 0);
