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

## Tests
`npm test` runs Playwright scenarios at desktop and phone sizes and saves screenshots to `shots/`.
