// npm run sim-battles [waves=1000]: runs AI-only portal waves at every difficulty and prints win rates, durations
// and shard income, so the economy is tuned with numbers rather than guesswork.
// It is a lean, headless model of battle.js: same Gloomling data, difficulty multipliers, wave scaling, elements,
// witch roles and cooldowns, healing, dizzy spells and revives, boss attack timing and stagger windows, and the
// same shard payout formulas. No rendering, no movement paths: contact is modelled by each foe's walking time.
import { register } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
register(pathToFileURL(path.join(here, 'lib-three-loader.mjs')).href);
const G = await import(pathToFileURL(path.join(here, '../public/js/battle/gloomlings.js')).href);
const { FOE, DIFFS, SIZES, endlessWave, waveScale, mult, weakTo, EL_IDS } = G;

const N = Number(process.argv[2]) || 1000;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ROLES = ['front', 'support', 'trick'];
const CD = { front: 1.25, trick: 1.5, tinker: 1.6, support: 2.0 };

function wave(n, diff, sizeN, team = 3) {
  const ids = endlessWave(n, 'mixed', sizeN, diff);
  const scale = waveScale(n);
  const foes = ids.map((id) => { const def = FOE[id]; const hp = Math.round(def.hp * diff.hp * scale * (def.boss || def.mini ? 0.6 + team * 0.1 : 1)); return { def, hp, max: hp, t: 0, arrive: 0.6 / (def.spd * diff.spd * 1.6) + rnd(0, 1.5), atk: rnd(1, 2), stag: 0, n: 0 }; });
  // spawning from the portal, one at a time
  let s = 0; for (const f of foes) { f.spawn = s; s += f.def.boss || f.def.mini ? 2.4 : rnd(0.45, 0.9) / diff.spd; }
  const ws = ROLES.slice(0, team).map((role) => ({ role, hp: 100, max: 100, ko: 0, cd: rnd(0.5, 1.5), big: rnd(4, 7), sup: 2, mana: 100, aff: Object.fromEntries(EL_IDS.map((e) => [e, rnd(0.15, 0.5)])), known: new Set() }));
  let t = 0, meter = 20, poofs = 0, shards = 0, kos = 0;
  const dt = 0.1;
  while (t < 300) {
    t += dt;
    const alive = ws.filter((w) => !w.ko), live = foes.filter((f) => f.hp > 0 && t >= f.spawn);
    if (!live.length && foes.every((f) => f.hp <= 0)) break;
    if (!alive.length) return { won: false, t, poofs, shards: Math.round(shards * 0.5), kos };
    // witches
    for (const w of ws) {
      if (w.ko) { w.ko -= dt; if (w.ko <= 0) { w.ko = 0; w.hp = 45; } continue; }
      w.mana = Math.min(100, w.mana + dt * 4);
      w.cd -= dt; w.big -= dt; w.sup -= dt;
      if (w.role === 'support' && w.sup <= 0 && w.mana >= 10) { const h = ws.filter((o) => !o.ko && o.hp < o.max * 0.6).sort((a, b) => a.hp - b.hp)[0]; if (h) { h.hp = Math.min(h.max, h.hp + 28); w.mana -= 10; w.sup = 3; } }
      if (w.role === 'support') { const k = ws.find((o) => o.ko > 0); if (k && Math.random() < dt / 2.2) { k.ko = 0; k.hp = 45; } }
      if (w.cd > 0 || !live.length) continue;
      w.cd = CD[w.role] * rnd(0.9, 1.15);
      const f = live.find((x) => x.def.boss || x.def.mini) || pick(live);
      const el = w.known.has(f.def.id) ? weakTo(f.def.el) : Object.entries(w.aff).sort((a, b) => b[1] - a[1])[0][0];
      if (mult(el, f.def.el) > 1.2 || Math.random() < 0.15) w.known.add(f.def.id);
      let d = 11 * (0.75 + w.aff[el]) * mult(el, f.def.el) * (f.stag > 0 ? 2 : 1);
      if (w.role === 'front' && w.big <= 0 && w.mana >= 25) { d *= 2.2; w.mana -= 25; w.big = rnd(7, 10); }
      if (w.role === 'trick' && w.big <= 0 && w.mana >= 10) { d *= 1.6; w.mana -= 10; w.big = rnd(6, 9); }
      f.hp -= d; meter = Math.min(100, meter + 1.5);
      if (f.hp <= 0) { poofs++; meter = Math.min(100, meter + (f.def.boss ? 20 : f.def.mini ? 10 : 3)); shards += Math.round((f.def.boss ? 22 : f.def.mini ? 10 : f.def.id === 'gnat' ? 0.4 : 1.3) * diff.shards * (Math.random() < 0.5 ? 1 : 0.7)); }
    }
    // gloomlings
    for (const f of live) {
      if (t - f.spawn < f.arrive) continue;
      f.atk -= dt; f.stag -= dt;
      if (f.atk > 0 || f.stag > 0) continue;
      const big = f.def.boss || f.def.mini;
      f.atk = big ? rnd(2.4, 3.2) : rnd(1.3, 2.2);
      if (big && ++f.n % 3 === 0) f.stag = 4;
      // telegraphed hits are often dodged
      const targets = big ? ws.filter((w) => !w.ko).slice(0, 2) : [pick(ws.filter((w) => !w.ko))].filter(Boolean);
      for (const w of targets) {
        if (Math.random() < (big ? 0.45 : 0.25)) continue;
        w.hp -= f.def.dmg * diff.dmg * (big ? 1.4 : 1);
        if (w.hp <= 0) { w.ko = 8; w.hp = 0; kos++; }
      }
    }
    // the Star Keeper's boosts (as an attentive player would use them)
    if (meter >= 40 && ws.some((w) => w.ko || w.hp < 40)) { meter -= 40; for (const w of ws) { if (w.ko) { w.ko = 0; w.hp = 45; } w.hp = Math.min(w.max, w.hp + 45); } }
    else if (meter >= 35 && live.length >= 4) { meter -= 35; for (const w of ws) w.hp = Math.min(w.max, w.hp + 15); }
  }
  const won = foes.every((f) => f.hp <= 0);
  return { won, t, poofs, shards: won ? shards + Math.round(n * 3 * diff.shards) : Math.round(shards * 0.5), kos };
}

console.log(`Simulating ${N} AI-only portal waves per difficulty (wave 1–15, medium size, three witches)…\n`);
console.log('difficulty     win rate   avg time   avg dizzy   avg shards   shards/min   boss waves won');
const sizeN = SIZES.find((s) => s.id === 'medium').n;
const rows = [];
for (const diff of DIFFS) {
  let wins = 0, time = 0, kos = 0, sh = 0, bossW = 0, bossN = 0;
  for (let i = 0; i < N; i++) {
    const n = 1 + Math.floor(Math.random() * 15);
    const r = wave(n, diff, sizeN);
    wins += r.won ? 1 : 0; time += r.t; kos += r.kos; sh += r.shards;
    if (n % 5 === 0) { bossN++; if (r.won) bossW++; }
  }
  rows.push({ diff: diff.id, win: wins / N, time: time / N, spm: sh / (time / 60) });
  console.log(`${diff.name.padEnd(14)} ${(wins / N * 100).toFixed(1).padStart(6)}%   ${(time / N).toFixed(0).padStart(6)}s   ${(kos / N).toFixed(2).padStart(9)}   ${(sh / N).toFixed(1).padStart(10)}   ${(sh / (time / 60)).toFixed(1).padStart(10)}   ${bossN ? (bossW / bossN * 100).toFixed(0) + '%' : '—'}`);
}
// sanity targets from the design: cozy should almost always win, rounds stay under ~3-5 minutes
const cozy = rows.find((r) => r.diff === 'cozy'), spicy = rows.find((r) => r.diff === 'spicy');
const notes = [];
if (cozy.win < 0.95) notes.push('Easy Cozy should win at least 95% of waves');
if (rows.some((r) => r.time > 240)) notes.push('some rounds run past 4 minutes on average');
if (spicy.win > cozy.win) notes.push('Spicy is somehow easier than Easy Cozy');
console.log(notes.length ? '\n⚠ ' + notes.join('\n⚠ ') : '\n✓ balance targets met (cozy ≥ 95% wins, rounds under 4 minutes, difficulty ordered)');
