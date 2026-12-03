# Credits & licences

## Libraries (bundled via npm, licences in node_modules)
- PixiJS 8.23.0 — MIT
- @dimforge/rapier2d-compat 0.21.0 — Apache-2.0
- Howler.js 2.2.4 — MIT
- Vite 7, TypeScript 5 — MIT / Apache-2.0

## Generated sprites (used in-game)
- Buildings, units and terrain tiles in `public/sprites-gen/` were produced
  with the Muse image-generation pipeline for this project (original
  generated work for Aetherfall; see `public/sprites-gen/SPRITES-GEN-REPORT.md`
  for the per-file record). Processed to transparent PNGs in
  `public/sprites/` by `scripts/process-sprites.py` +
  `scripts/cleanup-sprites.py` (chroma-key of each file's own magenta
  background, despill, neighbour-frame bleed removal).
- Procedural filler sprites (terrain canvas, trees, crystals, rocks,
  sanctums, siege engines, support units) are original code-drawn art in
  `src/renderer/sprites.ts`.

## CC0 packs fetched but NOT used in-game
All under `public/sprites-cc0/` (manifest `public/sprites-cc0/MANIFEST.md`).
None of these files is loaded by the game; they are kept as reference only.
- Kenney Medieval RTS, Kenney Isometric Tiles (Buildings / Landscape /
  City) — CC0 1.0, kenney.nl.
- Screaming Brain Iso Overworld — CC0.
- Pixel Village Pack — CC0 per its LICENSE.txt (noting the pack states its
  art is AI-generated).
- OGA DezrasDragons Iso Hero — CC0.
- OGA 2DPIXX Warrior / Archer / Wizard — **CC-BY 3.0** (Jana Ochse /
  2D!PIXX). NOT used in-game, so no attribution is owed in the shipped
  game; credited here because the files sit in the repo.
- Packs that were considered and rejected without download: Tiny Empires
  (itch.io, $15 — licence forbids resale/sharing, would violate shipping in
  a public repo), Pixel Kingdom Strategy (paid), Gridwright Jam Pack (no
  resale/redistribution), SBS Iso Town Pack (downloaded, photorealistic
  modern apartment blocks, unusable).

## Previously attempted 3D sources (not used; Three.js removed)
- KayKit (Kay Lousberg, kaylousberg.itch.io) — CC0, pay-what-you-want. No direct download URL available.
- Quaternius (quaternius.com) — mostly CC0; some kits under Quaternius Asset License (not CC0). No direct .zip/.glb links found.
- Poly Pizza (poly.pizza) — mixed CC0 / CC-BY per model. API requires a key.
- Sketchfab / OpenGameArt — per-asset CC0/CC-BY/BY-SA/GPL; not used.

## Audio
- All SFX and music loops are synthesised in `scripts/gen-sfx.mjs` (original work, no external samples).
- Hero voice barks: device speech synthesis only (no recorded pack).
