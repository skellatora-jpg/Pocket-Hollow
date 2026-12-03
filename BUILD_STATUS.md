# Build status — PixiJS 2D isometric rebuild, verified 2026-12-04 (UTC)

## Verdict: PASS with documented caveats

The renderer pivot is done and the visual gate is met: the dense-town
screenshot (`shots/51-town.png`, side-by-side `shots/50-side-by-side.png`)
reads as an anime-styled AoE2-like town — stone citadel with stained glass
and banners, timber houses with glowing windows, watchtowers, market stall,
stone walls, farm rows, cobble plaza, crystals, sakura/pine trees, and 42
readable animated units — versus the rejected build's 2 buildings, 5 tiny
units and flat speckled green (`shots/31-base-low.png`). It is not AoE2 DE
fidelity (see caveats), but it is no longer "simplistic".

## Stack — verified in node_modules and the production bundle
- **PixiJS 8.23.0** (pinned, `pixi.js` — 2D isometric sprite renderer)
- **@dimforge/rapier2d-compat 0.21.0** (real Rapier WASM world; projectiles
  are dynamic rigid bodies, knockback applies real impulses)
- **Howler.js 2.2.4** (all SFX + both music loops play through real `Howl` objects)
- **Vite 7.3.8, TypeScript 5.9.3** (strict). `npm run build` = `tsc --noEmit && vite build`
- **Three.js REMOVED** — `three` and `@types/three` uninstalled; no `three`
  import remains anywhere in `src/` (only the words "Three.js" in comments).
  `src/engine/models.ts` (Three.js models) deleted; `src/engine/textures.ts`
  is now plain biome palettes. No GLB files anywhere.
- Node v24.22.1, npm 10.9.4. `npm run build` exits 0; `npx tsc --noEmit` exits 0.
  Bundle: `dist/assets/index-*.js` 3.86 MB (1.43 MB gzip) — Rapier WASM
  dominates; Vite warns about the chunk size.

## Sprite sources — honest list
### PRIMARY: image-generated sprites (used in-game)
- Source files: `public/sprites-gen/*.png` (14 generated images + report
  `public/sprites-gen/SPRITES-GEN-REPORT.md`). All RGB on solid magenta;
  the magenta value **varies per file**, so the pipeline samples each
  file's own corner pixel.
- Processed (chroma-keyed to RGBA, trimmed, bleed-filtered) by
  `scripts/process-sprites.py` + `scripts/cleanup-sprites.py` into
  `public/sprites/*.png` (13 MB, 88 files). Re-run either script to
  regenerate. Verification: contact sheets inspected visually after each
  pass; neighbour-frame bleed and magenta fringing removed with
  connected-component filtering + despill.
- Buildings in-game: `building-citadel.png` (HQ, vanguard + syndicate),
  `building-church.png` (HQ shrine, upgrade buildings), `building-barracks.png`
  (barracks), `building-farmhouse.png` (factory), `building-watchtower.png`
  (turret), `building-house-timber.png` (supply + town houses),
  `building-market.png` (market stall deco), `building-wall.png` (wall deco;
  flipped horizontally for the second orientation).
- Units in-game (8 frames each: idle, walk x4, attack/work x2, dead):
  `unit-worker-*.png` (workers), `unit-archer-*.png` (ranged),
  `unit-knight-*.png` (cavalry), `unit-hero-*.png` (all three heroes),
  `combined-swordsman-*.png` (infantry — the ONLY swordsman art; the
  standalone swordsman sheet was blocked by the image tool and NOT retried).
- Terrain in-game: `terrain-cobble/farm/shore/grass-flower/road/dirt.png`
  are stamped as large ground patches (base plazas, farm fields, shore);
  the per-tile ground is painted procedurally (see below).
- What failed: the standalone swordsman sheet (blocked, not retried); all
  generated images are RGB with no alpha (solved by chroma-key); unit walk
  frames are near-identical (mitigated with procedural bob + frame cycling);
  no generated trees, resource sprites, siege/support units, or second wall
  orientation (filled procedurally / by mirroring).

### PROCEDURAL (fallback / filler, `src/renderer/sprites.ts`)
- One pre-rendered iso terrain canvas (4096x2048, single texture): per-tile
  seeded grass variants with blades/tufts/flowers/stones, dirt, cobblestone
  with individual stones, roads with wheel ruts, farm rows, water, dirt
  plazas — no two tiles identical.
- Trees (oak/pine/sakura, canvas-painted), crystals, rocks, relic sanctum,
  siege engines (cannon/mortar/torii), support units (chibi humanoid
  painter, per-faction colours/weapons), smoke/ember/petal particle dots.
- Procedural humanoids are used only where no generated art exists
  (siege + support kinds); every other unit/building is generated art.

### CC0 haul — NOT used as primary art (verdict recorded)
- `public/sprites-cc0/` (45 MB, 1,636 files, 9 packs; manifest
  `public/sprites-cc0/MANIFEST.md`): Kenney Medieval RTS (top-down 64px,
  static frames, flat simplistic), Kenney Iso Buildings/Landscape/City
  (pre-rendered 3D→2D, flat, city is modern), Screaming Brain Iso Overworld
  (photorealistic noisy textures), Pixel Village Pack (front-view 16px,
  AI-generated per its LICENSE.txt), OGA DezrasDragons Iso Hero (tiny 32px),
  OGA 2DPIXX Warrior/Archer/Wizard (CC-BY 3.0, attribution to Jana Ochse /
  2D!PIXX, painted not pixel art, 3 units only). Fatal gaps: no
  walls/towers/gates, no farms, only 3–8 unit types with no workers or team
  colours, no pixel-art iso terrain, nothing anime-styled, four mutually
  clashing styles. **None of it is loaded by the game** (verified: no
  reference to `sprites-cc0` in `src/`). Rejected packs were not downloaded
  (Tiny Empires $15, licence forbids redistribution; Pixel Kingdom Strategy
  paid; Gridwright no resale). No CC-BY pack is used, so no CC-BY
  attribution is owed. See CREDITS.md.

## What was verified (and how)
- **Build/typecheck:** green, 2026-12-04. `npx tsc --noEmit` exits 0;
  `npm run build` exits 0.
- **Headless browser (Playwright chromium + SwiftShader, `scripts/shot5.mjs`):**
  zero console errors, zero failed requests. Town mode: 93 entities,
  42 units, 18 buildings, Rapier on, no missing sprites. Drag-box select
  picks units (Vow-Blade Infantry, HQ) and the HUD top bar / selection panel
  / command card populate; minimap populated. Menu skirmish starts (48
  entities); campaign Mission 1 starts with dialogue visible; survival
  starts at wave 0. Movement + walk cycle verified separately
  (`scripts/probe6.mjs`): ordered units move, `walkPhase` advances,
  state changes idle → move, zero errors.
- **Headless simulation (Node, no WebGL — `scripts/simtest.ts`, esbuild
  bundle + node):** real Simulation + AI, 180 sim-seconds at 60 Hz.
  Economy: harvested 540–1,070, resources 250 → 610+, AI trained 12–14
  units. Fog of war reveals 382–390 tiles. Combat: ordered attack dealt
  damage (foe 65 HP → 50–60 HP in 10 s). One test-only fix: the combat
  check could pick an already-dead unit (it did not filter `hp > 0`) and
  report a false 65 → 65; fixed the test to pick a live unit — sim logic
  untouched, confirmed working by a fresh-base debug run (65 → 55).
- **Visuals:** `shots/51-town.png` (dense town, zoom 1.3) and
  `shots/50-side-by-side.png` (reference vs rebuild). Town mode
  (`?town=1` or `?demo=1`) spawns 15+ buildings and 32+ units around the
  player base plus enemy-base extras; normal starts are unaffected
  (town spawn is gated on the query param). All games also get denser
  dressing from `world.ts`: wall runs, farms, market stalls, houses and
  framing trees around every base.

## Rendering / performance (headless numbers only)
- Terrain = 1 texture/sprite; ground patches = 7 sprites; entities are
  individual Pixi sprites (auto-batched by texture). `renderer.drawCalls`
  as reported is a renderable-item count, not GPU draw calls: **~390 in
  town mode, ~224 in a normal skirmish** (entity containers + decor/tree
  sprites + effects + fog + particles). Pixi batches sprites sharing a
  texture, so real GPU draw calls are well below that.
- **Real-GPU fps is unverified.** Headless SwiftShader (software GL) runs
  ~1 frame/sec at 1440x900, so in-browser sim time runs at ~0.1x real time
  and the dt clamp (0.12 s) is the only reason it progresses at all. The
  `fps` counter reads 0 in headless because fewer than 60 frames elapse
  in the probe window. `?lowfx=1` disables ambient particles and smoke.
- **Audio playback itself was not heard** (no audio device in this VM).
  Howler initialises without errors and all 16 WAVs return HTTP 200.
  Run `npm run gen-sfx` after checkout to regenerate them.

## Known caveats — do not hide these
- **Not AoE2 DE fidelity.** The reference has 100+ units and a whole city;
  our town shot has 42 units / 18 buildings. Open grass still reads
  brighter/flatter than the reference's earthy palette, and the procedural
  sakura trees still read as round pink canopies on bare trunks.
  All unit sheets face one direction only (mirrored horizontally for the
  other way); no diagonal-facing variants.
- **Generated art is one style, procedural filler is another.** Siege
  engines, support units, trees, crystals and rocks are canvas-painted
  and visibly simpler than the generated buildings/units next to them.
- **No real GLB assets, no recorded voices.** Voices are still device
  speech synthesis, labelled in-game. No free recorded hero-voice pack exists.
- **Two bugs found and fixed during this pivot:** (1) making `startGame`
  async let the main loop run `sim.update` before bases spawned, which
  instantly triggered the skirmish win check (empty enemy buildings) and
  showed a VICTORY modal at t=0 — fixed with a `gameReady` gate in
  `src/main.ts`; (2) the simtest combat check could pick a dead unit —
  fixed the test, not the sim.
- **Fog-of-war is a 4096x2080 canvas texture** updated incrementally
  (throttled to 0.4 s, only changed tiles redrawn).
- **dist/ is ~105 MB** because Vite copies all of `public/` including the
  unused `sprites-cc0/` (45 MB) and `sprites-gen/` source art; only
  `public/sprites/` (13 MB) is loaded by the game.
- **Not playtested end-to-end:** full campaign playthrough, survival past
  wave 1, and win/lose screens were not completed in-browser (only started
  and sim-tested).

## Run
```
npm install && npm run gen-sfx && npm run build && npm run preview
```
`?demo=1` or `?town=1` auto-starts a skirmish with the dense showcase town.
`?lowfx=1` disables ambient particles and smoke.
Test scripts: `scripts/shot5.mjs` (Playwright gate), `scripts/probe5.mjs`
(town probe), `scripts/probe6.mjs` (movement/animation probe),
`scripts/simtest.ts` (Node sim test, esbuild bundle + node),
`scripts/process-sprites.py` + `scripts/cleanup-sprites.py`
(chroma-key pipeline, public/sprites-gen → public/sprites).
