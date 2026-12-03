# Aetherfall: Shattered Meridian — Vite + TypeScript rebuild

A real Vite + TypeScript project (NOT a single-file static artifact). Anime-styled
Age of Empires II-like RTS in the browser, built on the researched stack.

## Stack (verified, pinned)
- **PixiJS 8.23.0** — 2D isometric sprite renderer (one pre-rendered terrain texture, depth-sorted sprites, fog-of-war overlay, effects, particles).
- **@dimforge/rapier2d-compat 0.21.0** — real Rapier WASM world, stepped every frame; projectiles are dynamic rigid bodies, knockback applies real impulses, debris uses Rapier bodies.
- **Howler.js 2.2.4** — all SFX and both adaptive music loops play through real `Howl` objects.
- **Vite 7 + TypeScript 5 (strict)** — `npm run build` runs `tsc --noEmit && vite build`.

## Run
```bash
npm install
npm run gen-sfx   # regenerates public/sfx/*.wav + public/music/*.wav (synthesised PCM, no downloads)
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve dist/ on :4173
```
Open `?demo=1` to auto-start a skirmish (used by automated screenshot checks).
`?town=1` does the same plus a dense showcase town (15+ buildings, 30+ units).

## Game
3 asymmetric factions (Solar Vanguard, Whispering Shrine, Iron Syndicate), each with
a Lv1–10 hero with 3 abilities, 6 units, 6 buildings, 3 tech tiers, 6 researches —
all with real Aetherium / Timber costs shown in the command card. Economy
(Aetherium, Timber/Alloy, Supply), Aether Storms, Relic Sanctums, tri-state fog of
war, A* + flow-field + boids movement, 3-difficulty AI, 5-mission campaign with
visual-novel dialogue, skirmish (1v1 / 2v2 / FFA), endless survival with roguelike
augments every 3 waves, full HUD (top bar, minimap, selection panel, 3×4 command
card), post-match stats.

## Assets — honest status
No Three.js, no GLB files. The renderer is 2D isometric sprites:
- **Primary art: image-generated sprites** (`public/sprites-gen/`, processed
  to transparent PNGs in `public/sprites/` by `scripts/process-sprites.py` +
  `scripts/cleanup-sprites.py`, which chroma-key each file's own magenta
  background). Buildings (citadel, church, barracks, farmhouse, watchtower,
  timber house, market, wall), units (worker, archer, knight, hero, swordsman
  — 8 frames each: idle, walk x4, attack/work x2, dead) and terrain diamonds
  (cobble, farm, shore, grass, road, dirt). The standalone swordsman sheet
  was blocked by the image tool and was not retried; the swordsman comes
  from the combined spritesheet instead.
- **Procedural filler** (`src/renderer/sprites.ts`): the per-tile terrain
  canvas (grass variants, cobble, dirt, roads, farms, water, plazas), trees,
  crystals, rocks, sanctums, siege engines and support units — used only
  where no generated art exists.
- **CC0 packs fetched but NOT used in-game** (`public/sprites-cc0/`, 9 packs,
  manifest there): Kenney, Screaming Brain, Pixel Village, OGA packs were
  judged unable to carry the game (top-down/flat/photorealistic/front-view,
  clashing styles, missing walls/farms/workers/anime style). No CC-BY pack
  is used, so no CC-BY attribution is owed.
See `CREDITS.md` and `BUILD_STATUS.md` for the full record.

## Voice lines — honest status
No verified free recorded hero-voice pack exists (per the research report).
Hero barks use **device speech synthesis**, throttled to one bark per ~1.2s, and
the in-game menu labels this plainly. Real recorded voices would need a
recording session or a paid TTS licence — that is a decision for the user, not
something to fake.
