# Pocket Hollow 🌙

A cozy 3D virtual-pet game for the browser: a little witch lives on a floating moss island, remembers you, and chats.

## Play
- **Windows:** download `PocketHollow.exe` from the [Releases page](../../releases/latest) and double-click it. No install needed; your hollow is saved between launches.
- **On the web (no download):** the game is published to GitHub Pages at `https://<owner>.github.io/<repo>/`. Progress saves automatically in that browser on that device, so coming back on the same phone or computer picks up where you left off. To move to another device, use *Settings → Export save*, then *Import save* there.
- **From the source:** `npm install` then `npm start`, and open http://localhost:5173. No build step. Everything works offline without an API key.

## Desktop app (.exe)
The desktop app is the same game wrapped in Electron (`desktop/main.mjs`). It serves the game from a private `app://` address, so saves persist.
```
npm install
npm run desktop      # run it as a desktop app
npm run dist:win     # build dist/PocketHollow.exe (portable, single file)
npm run dist:mac     # .dmg (on a Mac)
npm run dist:linux   # .AppImage
```
Every push builds the .exe on GitHub Actions (Actions tab → latest run → Artifacts), and pushing a tag like `v0.2.0` attaches it to a release (`.github/workflows/pocket-hollow-desktop.yml`). Optional AI chat in the desktop app: put a `.env` file containing `ANTHROPIC_API_KEY=...` next to the .exe.

## Website (GitHub Pages)
`.github/workflows/pocket-hollow-web.yml` publishes `public/` as a static site on every push that touches it. One-time setup: repository **Settings → Pages → Source: GitHub Actions**. The workflow adds `<meta name="ph-static">` to the page, so the game skips the optional AI server and runs fully on its offline engines. Saves live in the player's browser (localStorage, with persistent storage requested so the browser doesn't clear them). GitHub Pages needs a public repository on a free GitHub plan. Any other static host (Netlify, Cloudflare Pages, itch.io as an HTML game) works the same way: upload the contents of `public/`.

## Controls
- The button row above the chat does everything without typing: 🎁 **Spawn** (browse every item by category, search, pick how many and a colour, or type anything and tap *Make it*), ✨ **Do** (hug, dance, nap, party, tricks and teaching, use or give a thing, weather, invite friends), 🧪 **Mix** (combine two things, with ideas to try), 📖 **Book** (wishes, diary, collection, awards). 🎨 **Style** (restyle each friend, change the hollow, photo mode). 🎮 **Games**, 🪄 **Magic** (spells, mana, spellbook) and 🛍️ **Shop**.
- Type to chat; `/help` lists commands. `/friends` (or ✨ Do → 👭) shows who might come to live in the hollow.
- Tap a witch to pet her, tap the moss to get her attention, hold to have her follow you.
- Drag the moss or sky to rotate the camera, scroll or pinch to zoom, Q/E or arrow keys to rotate and tilt, **WASD to slide the camera around**, R or double-click to reset.
- The 🔊 button (top right) opens a **volume** popover: music and sound sliders plus mute.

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

## Weather & critters
Weather follows the season and changes every few minutes; `/weather rain` (or snow, petals, leaves, mist, clear, auto) picks it yourself. Critters, dreams and time-of-day moods live in `public/js/living.js`; their lines are in `dialogue-data/world-lines.js`.

## Things they do on their own
- **Use objects:** they sit on chairs, nap in beds, wear hats and crowns, read books, play instruments (friends dance along), water flowers, cuddle teddies, ride brooms, bounce on trampolines, open presents and more (`public/js/uses.js`, lines in `dialogue-data/use-lines.js`). Ask them ("wear the crown", "sit on the chair"), use `/use drum`, or drop a thing on them.
- **Answer questions about themselves:** favourite colour, food, animal, season, song, book, smell, number and more, plus age, home, fears, dreams and best friend. Each character settles on their own answers and keeps them, says why if you ask "why?", and often asks you back (`public/js/qa.js`, checked by `npm run check-qa`).
- **Recipes, gifts, tricks:** `/combine`, `/give`, `/teach`, `/trick`, `/nest`, `/recipes` (`public/js/interact.js`).

## Goals without pressure
- **Wishes:** every so often a friend asks for something small (a picnic, a dance party, a new trick, snow). The 📖 button gets a dot; the Book says how to help and has a *Help* button. Nothing is timed and nothing fails: an old wish just fades with a "never mind!".
- **Diary:** each friend writes a daily entry in their own voice from what really happened that day.
- **Collection:** every catalogue item as a silhouette until you spawn it, with how often and how your friends felt.
- **Awards:** 34 little milestones; many unlock cosmetics (accessories, hat colours, hollow styles) used by the Style panel.
- Neglect never hurts anyone: time away only makes them sleepy, peckish and a little lonely.

## Style, photos and music
- **🎨 Style:** pick a friend, then choose hair, hat, ribbon, cloak, dress and eye colours, an eye style (sparkly, gentle, starry, heart glint, lashes, button), and any accessory you've unlocked (ribbon bow, flower crown, star clip, leaf scarf, moon pin, heart glasses, little bell, mushroom cap). *Surprise me* rolls a random look, *Original look* puts it back. Friends react to their new look and notice each other's.
- **Hollow styles:** Mossy hollow, plus Mossy garden, Snowy hill, Candy meadow and Moonlit pond as you earn them. Each one recolours the ground, grass and rim glow and adds its own little decorations.
- **📷 Photo mode** (camera button at the top left, or `/photo`): the menus hide, friends pose, and you choose a frame (polaroid, storybook, starry, plain), a filter (warm, dreamy, night glow, soft mono) and a caption. The shutter saves a full-size PNG and keeps a thumbnail in the main menu's Photo Gallery (last 12).
- **Music** follows the hollow: it gets livelier when your friends are happy, slower and softer when they're sleepy or sad, adds soft raindrop plucks in rain and high sparkles in snow and petals, and switches to the night tune after dark.

## Star shards and the home island
- **✦ Star shards** (counter at the top right) are earned only by playing: +5 for visiting each day, +1 every couple of minutes of play, +1 for each snack you feed (up to 20 a day), +3 per granted wish, +5 per award, +2 per garden harvest, and shards that sometimes fall from the sky (tap them: +1, pink +3, gold +5). A friend may fetch one for you.
- **🛍️ Shop → build the bridge (30 ✦)** to a big second island with a cottage. The 🏡 button visits it, and your friends cross the bridge with you.
- **Walk-in cottage:** friends go in and out through the door and potter around inside. **🛋️ Peek inside** lifts the roof and front wall off. Furniture goes indoors (beds, bunk beds, sofa, armchair, tea table, chairs, beanbag, bookshelf, fireplace, cauldron, potion shelf, piano, dresser, toy chest, desk, floor lamp, grandfather clock, fish tank, cushions). Wall pieces snap against the nearest wall. Friends sit on seats by themselves, go to bed at night, and you can tap a seat to send someone to it.
- **Garden:** 24 outdoor things (plots that really grow and can be harvested, fountain, pond, swing, hammock, trees, lamps, windmill, wishing well…). Some things go indoors or out.
- **🏡 Cottage tab:** paint the outside walls, roof, door, inside walls and floor (a new colour costs 3 ✦ once), and add extras: window boxes, porch lanterns, awning, ivy, fairy lights, weathervane, stepping stones, a star chandelier and starry wallpaper.
- **Moving things between islands:** Shop → 🎒 Your things → ✋ *move furniture & decor*: tap a piece to pick it up, then use 🌿 *the hollow* / 🏡 *home island* / 🛋️ *inside view* on the banner and tap where it should go. Garden things can live on either island. Spawned things can be dragged across the bridge, or sent over with 🧺 *send things home* / *bring things back* (`/sendhome [thing]`, `/bringback [thing]`). Anything you buy or spawn while visiting home appears there.
- `/home`, `/inside`, `/shop`, `/movedecor`.

## Friends you unlock
Only the first little witch is there at the start. Open `/friends` (✨ Do → 👭 *who might come?*) to see everyone else: each friend has her own arrival screen with a turning 3D preview, lore, how she arrives, and two ways in: a milestone you reach just by playing (become proper friends with someone → Hedge witch, discover 3 recipes → Alchemist, earn 8 mastery stars → Star seer, pats / spawns / chats / days / spells / game wins → the six familiars) or star shards (25–120 ✦). Unlocked friends can be welcomed any time (up to 4 live in the hollow). Friends from older saves stay unlocked.

## Friendships, rare events and minigames
- **Friends, rivals and crushes:** pairs of friends grow closer, hold friendly contests (rivals keep a score), have small squabbles that always end in a make-up, and sometimes get an innocent crush (blushing, compliments, shy glances). See them in 📖 Book → 💞 Friends.
- **Rare events:** a travelling witch visits now and then with a gift; meteor showers on some nights (extra falling shards); a mystery egg can appear and hatch into a new friend after about 3 real days. Try them anytime with `/event traveller`, `/event meteor`, `/event egg`.
- **Minigames:** Star Catch, Hide & Seek and Memory Cards now live on the Games Shelf (below).
- **Calm mode** slows walking, spaces out events, skips squabbles and turns minigames into team play.

## Games Shelf
Open 🎮 Games in the menu or type `/games`. Pick who plays, pick a mode (**Play** with me, **Watch** them play, **Teach** me, where a friend explains every move), then drag a game box into the arena or press ▶.
- **Board games:** tic-tac-toe (3×3 and 4×4), Connect 4, checkers (compulsory jumps, kings), dots & boxes, memory match (cards from things you've spawned; friends remember cards they've seen). Undo and hints, speed button when watching.
- **Quick games:** rock-paper-scissors (friends learn your habits), Petal Guess (word guessing with words they know), Echo Song (musical pattern memory), 20 questions (both ways), riddles (345 original ones), balloon pop, dress-up challenge judged by each friend's taste, Star Catch.
- **Arena games:** tag, fetch, tiny racing on spawned rides, hide & seek.
- Friends' AI is minimax tuned by personality and mood: bold ones take risks, sleepy ones slip, best friends sometimes let you win. Skill grows with practice. Records (wins/losses/draws, favourite game, nemesis) show on the shelf.
- Bored friends invite you to a game. On some evenings they hold a **Game Night** (or `/gamenight`): a round-robin with a leaderboard; watch any match with commentary.
- Every game pays a few star shards, winning a little more. Shortcuts: `/play <game> [play|watch|teach]`.

## Magic and the spellbook
- Every witch has **mana** (refills faster when she's happy and rested), focus, and an affinity for six schools: ✨ Sparkle, 🎭 Mischief, 🌿 Nature, ⚙️ Tinker, 🌙 Dream and 🌟 Star (Star opens after 15 mastery stars).
- **156 spells** built from effect + modifier + element (`public/js/magic/spells.js`): weather, flowers, fireflies, rainbows, aurora, levitating and juggling things, shrinking/enlarging, transforming, picnics, blanket forts, bridges, a short trip to dawn or dusk, plus harmless pranks (tiny hats, colour swaps, hiccups, floating upside down, confetti sneezes…). Casting shows runes, a per-witch incantation and a burst. Spells can fizzle, backfire (the hat becomes a duck) or crit, and mastery grows with practice.
- Friends cast by themselves based on personality and mood, prank each other (the victim laughs, sulks, tells you or pranks back; repeated pranks start a little prank war that ends in a make-up), and teach each other spells.
- Ask in plain chat ("can you make it snow?") or type `/cast <anything>`. Unknown spells are built from keywords (and tagged by the AI once if it's on). Inappropriate ones get a gentle refusal.
- 🪄 **Magic** tab: mana, affinities, quick spells. `/spellbook` opens the book: a page per school, locked silhouettes with how to unlock, lore, mastery stars, a recently-used tab, treasures (112 wands, hats, charms, familiars, cauldrons, crystal balls, brooms, potions and tomes) with equip slots per witch (hat, wand, charm, familiar) that show on her.
- Commands: `/cast`, `/spellbook`, `/magic`, `/prank`, `/equip`, `/potion`, `/spellteach`.

## Settings worth knowing
Reduced motion, colourblind palette, calm mode, lighter effects and "Show hints" are in Settings. Lighter effects switch on by themselves if the frame rate drops.

## Tests
`npm test` runs Playwright scenarios at desktop and phone sizes and saves screenshots to `shots/`. `npm run test-games` checks every game's rules (wins, illegal moves, draws) and the AI.
