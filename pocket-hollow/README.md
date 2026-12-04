# Pocket Hollow 🌙

A cozy 3D virtual-pet game for the browser: a little witch lives on a floating moss island, remembers you, and chats.

## Run
```
cd pocket-hollow
npm install        # optional: only needed for AI chat
npm start          # then open http://localhost:5173
```
No build step. Everything works offline without an API key.

## Controls
- Type to chat; `/help` lists commands. `/adopt hedgewitch` (or `alchemist`, `starseer`) invites a friend.
- Tap a witch to pet her, tap the moss to get her attention, hold to have her follow you.
- Drag the moss or sky to rotate the camera, scroll or pinch to zoom, Q/E or arrow keys to rotate and tilt, R or double-click to reset.

## Optional AI chat
Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY=...`. The key is read only by the Node server (`ai-proxy.js`) and never sent to the browser. Turn it on in **Settings → Chat brain**. If the key is missing or a request fails, the offline dialogue engine answers instead.

## Add dialogue
Dialogue lives in `public/js/dialogue-data/*.js`, one group per intent. Each line is `tags|text`:
- tags (optional, space-separated): moods (`happy sad grumpy…`), traits (`shy bold playful…`), bond (`stranger friend+ best+ devoted`), time (`morning night…`), weather (`rain snow…`), species (`witch critter`).
- text can use slots like `{playerName}`, `{itemName}`, `{memoryFact}`; start with `(emotion)`, end with `[act:dance]`.
Run `npm run check-dialogue` (counts, duplicates, slot checks) and `npm run playtest` (300 simulated messages).

## Characters
Characters are built from primitives in `public/js/character-art.js`. Each witch role is one entry in `ROLE_BUILDERS` (body, outfit, hair style, head accessory) with palettes in `ROLE_LOOKS`. Open `/lineup.html` to see the whole cast side by side.

## Items
`/spawn <anything>` (also `/spawn 3 red balloons`, `/remove apple`, `/clear`). Drag items to pick them up and throw them.
- The catalogue is `public/js/catalogue-data.js`, one line per item: `name|emoji|shape|#hex|size(T/S/M/L)|flags|category|aliases`. Flags: `e` edible, `t` toy, `s` scary, `f` soft, `n` noisy, `h` shiny, `b` bouncy, `c` cold, `w` warm.
- Shapes are the procedural builders in `public/js/spawn-art.js` (`B`, plus `ALIAS` for reusing one). Unknown shapes fall back to an emoji card. Open `/items.html?page=0` (pages 0–5) to see every item.
- Names that aren't in the catalogue: fuzzy/plural/alias match → the head noun ("chocolate cake" → cake) → AI tagging via `/api/tag` when a key is set → keyword guesses. Results are cached in localStorage. Unsuitable requests get a gentle no (blocklist in `catalogue.js`).
- Reaction lines are the `react_*` groups in `dialogue-data/reactions-*.js`.

## Settings worth knowing
Reduced motion, colourblind palette, calm mode, lighter effects and "Show hints" are in Settings. Lighter effects switch on by themselves if the frame rate drops.

## Tests
`npm test` runs Playwright scenarios at desktop and phone sizes and saves screenshots to `shots/`.
