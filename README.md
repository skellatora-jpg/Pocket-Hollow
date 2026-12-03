# Aetherfall: Shattered Meridian — Vite + TypeScript rebuild

A real Vite + TypeScript project (NOT a single-file static artifact). Anime-styled
Age of Empires II-like RTS in the browser, built on the researched stack.

## Stack (verified, pinned)
- **Three.js 0.186.1** (ES module, `three` + `three/addons` postprocessing) — orthographic isometric camera, MeshToonMaterial cel shading, UnrealBloomPass, ACES tone mapping, soft shadows.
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
No external GLB files are bundled. Attempts to download real CC0 GLBs failed:
- Poly Pizza API requires an API key (`{"error":"You need an API key…"}`).
- Quaternius' site is JS-driven with no direct .zip/.glb download links found.
- KayKit is distributed via itch.io with no direct download URL.
- Kenney returned 403 to direct fetch.
Models are therefore **detailed procedural multi-part models** built in
`src/engine/models.ts`: articulated humanoids (legs, torso, belt, head, helmet/hood,
arms, weapon, shield, cape, plume), mechs (chassis, turret, lance, 4 legs, glowing
core), buildings (stone-textured walls, timber framing, tiled pitched roofs, towers,
chimneys, glowing windows, doors, banners), trees, crystals and sanctums — all with
canvas-painted textures (grass, cobble, stone, wood, roof tiles, water), cel
shading and dark outlines. They are NOT single cubes or flat-colour blocks.
See `CREDITS.md` for licences of the sources that were *attempted*.

## Voice lines — honest status
No verified free recorded hero-voice pack exists (per the research report).
Hero barks use **device speech synthesis**, throttled to one bark per ~1.2s, and
the in-game menu labels this plainly. Real recorded voices would need a
recording session or a paid TTS licence — that is a decision for the user, not
something to fake.
