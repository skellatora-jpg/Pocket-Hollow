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
`.github/workflows/pocket-hollow-web.yml` publishes `public/` as a static site on every push that touches it. One-time setup: repository **Settings → Pages → Source: GitHub Actions**. The workflow adds `<meta name="ph-static">` to the page, so the game skips the optional AI server and runs fully on its offline engines. Saves live in the player's browser (localStorage, with persistent storage requested so the browser doesn't clear them). GitHub Pages needs a public repository on a free GitHub plan. Any other static host (Netlify, Cloudflare Pages, itch.io as an HTML game) works the same way: upload **`PocketHollow-web.zip`** from the top of the repository (rebuild it with `npm run web-zip`). Don't upload GitHub's "Download ZIP" of the whole repository: its top-level `index.html` belongs to a different, unbuilt project, so the page stays blank.

## Controls
- The button row above the chat does everything without typing: 🎁 **Spawn** (browse every item by category, search, pick how many and a colour, or type anything and tap *Make it*), ✨ **Do** (hug, dance, nap, party, tricks and teaching, use or give a thing, weather, invite friends), 🧪 **Mix** (combine two things, with ideas to try), 📖 **Book** (wishes, diary, collection, awards). 🎨 **Style** (restyle each friend, change the hollow, photo mode). 🎮 **Games**, 🪄 **Magic** (spells, mana, spellbook) and 🛍️ **Shop**.
- Type to chat; `/help` lists commands. `/friends` (or ✨ Do → 👭) shows who might come to live in the hollow.
- Tap a witch to pet her, tap the moss to get her attention, hold to have her follow you.
- Drag the moss or sky to rotate the camera, scroll or pinch to zoom, Q/E or arrow keys to rotate and tilt, **WASD to slide the camera around**, R or double-click to reset.
- The 🔊 button (top right) opens a **volume** popover: music and sound sliders plus mute.

## Optional AI chat
Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY=...`. The key is read only by the Node server (`ai-proxy.js`) and never sent to the browser. Turn it on in **Settings → Chat brain**. If the key is missing or a request fails, the offline dialogue engine answers instead. (For AI that runs on your own device with no key at all, see **Smart Mode** below.)

## Smart Mode (optional local AI)
Smart Mode gives your friends a small language model that runs **on your own device**. It's off by default. Without it, everything works the same using the scripted library.

**Turn it on:** tap **🧠 Smart Mode** under the main-menu buttons, or open **Settings → Chat**. The panel shows:
- what your device can run (WebGPU, memory, cores);
- each model's size, speed and licence, and whether it will fit on your device;
- a progress bar while the model downloads, with **Pause**, **Resume** and **Delete model**.

The model is stored in the browser's cache, so it only downloads once. A paused download keeps the parts it already has. If your device can't run a model, the panel says so kindly and the game stays scripted.

**Models.** All are small and quantised, and all are Apache-2.0 licensed apart from your own Ollama models.

| Model | Engine | Download | Notes |
|---|---|---|---|
| Qwen2.5 1.5B Instruct | WebLLM (WebGPU) | ≈ 880 MB | Best quality. Chosen by default on laptops and desktops with WebGPU. |
| Qwen2.5 0.5B Instruct | WebLLM (WebGPU) | ≈ 290 MB | Quick. Chosen by default on phones, tablets and low-memory devices. |
| SmolLM2 360M Instruct | WebLLM (WebGPU) | ≈ 210 MB | Tiny and fast. |
| Qwen2.5 0.5B Instruct (CPU) | wllama (llama.cpp → WASM) | ≈ 400 MB | Needs no WebGPU, so it works anywhere. Chosen by default without WebGPU. |
| Ollama on this computer | Ollama (`localhost:11434`) | none | Uses a model you already run. |

**Why these?** I compared four options in December 2026:
- **WebLLM** decodes fastest in the browser. It ships prebuilt, cached model builds and an off-thread worker engine.
- **wllama** runs llama.cpp on the CPU with any GGUF file. It's the fallback when there's no WebGPU.
- **Transformers.js v4** is excellent for embeddings and classifiers, but chat generation was slower and its runtime heavier, so it isn't used here.
- **Ollama** suits players who already run it.

Llama 3.2 was left out because its licence isn't permissive. Qwen3 was left out because its "thinking" output is slow for chat.

**How replies work.** One function, `getReply()`, returns `{text, emotion, action, source}`. It tries, in order:
1. the local model;
2. the optional Claude proxy, if your server has a key and Settings → Chat brain is on;
3. the scripted engine.

Each step falls back instantly on an error, a 6-second timeout or a reply that fails validation. Inference runs in a Web Worker (WebLLM) or wllama's own worker, so the game never freezes. Words stream into the speech bubble as they come, and a little "hmm…" appears if the first word is slow.

Quick moments stay scripted because they're instant: greetings, jokes, games, commands and battle callouts. The model handles free-form chat, feelings and memory-driven replies. Choose how much it's used in the panel: **Scripted only / Mostly scripted / Balanced / Mostly AI**.

**The prompt** stays tiny (≈ 370 tokens) so replies are fast. It contains:
- a persona card: name, species, voice archetype, five trait words (these follow the friend's changing traits), favourites and catchphrases;
- mood, time, weather, who's around and nearby items;
- up to four real memories;
- 3–4 example lines from the friend's own voice pack, picked to match the intent and mood;
- the last few chat turns.

The model answers as `[emotion] text {action}`.

**The validation gate** (`public/js/ai/validate.js`) rejects or repairs replies that:
- are too long (cut back to two sentences; run-on sentences are rejected);
- are in another language or the wrong format (markdown, lists, code);
- break character (mention being an AI, a model, a prompt or a game);
- claim memories that aren't stored;
- contain anything un-cozy;
- ask for personal details;
- repeat a recent line.

A rejected reply is retried once at a lower temperature, then the scripted engine answers. Player messages that try to jailbreak the model or ask for personal data never reach it.

**It grows with you:**
- If you heart, laugh at or pet a friend right after a model line, that line is saved to the friend's personal collection (capped at 40) and reused now and then, even offline.
- When the model is idle and the frame rate is healthy, it does small background jobs: a diary line in the friend's voice (see /memories), a new catchphrase, a nickname for you, and summaries of old memories. All of this is cached in the save and never blocks play.
- If inference makes the frame rate drop, replies get shorter and the game leans on scripted lines for a while.

**Privacy.** Everything runs locally. Nothing you type is sent anywhere unless you set up the Claude proxy.

**Switch models:** pick another card in the panel. To add your own model:
- **WebGPU:** add an entry to `public/js/ai/models.js` with any [WebLLM prebuilt](https://github.com/mlc-ai/web-llm) `model_id`.
- **CPU:** add an entry with a GGUF file, either `{engine: 'wllama', hf: {repo, file}}` or `{engine: 'wllama', url}` for one you host.

**Use Ollama instead:** install [Ollama](https://ollama.com), then run `ollama pull qwen2.5:1.5b` and `ollama serve`. Choose **Ollama on this computer** in the panel; you can change the address and model name there. Ollama allows `localhost` pages by default. If you serve the game from another address, start Ollama with `OLLAMA_ORIGINS=http://your-address`.

**Fully offline / self-hosted libraries:** `npm run vendor-ai` copies WebLLM and wllama into `public/vendor/ai/` (git-ignored). The game prefers those files; without them it loads pinned versions from jsDelivr. Model weights always come from Hugging Face the first time.

**Tests:** `npm run test-smart` runs the validation-gate cases, then sends 200 varied messages through the whole chain. It prints each reply with its latency, source and validation outcome, and sums up the rejections.
- `--provider=mock` (the default) simulates a small model with typical failures.
- `--provider=ollama --model=qwen2.5:1.5b` uses a real local model.
- `--provider=none` covers Smart Mode on with the model missing.

The `p20-smart` e2e scenario checks the menu chip, the panel, a failed download with the model missing, streaming, rejects, retries, timeouts and errors, and turning Smart Mode off again. If you've run `npm run vendor-ai` and `npm run test-smart -- --make-tiny`, it also loads a tiny random GGUF into the real wllama engine to prove gibberish never reaches a friend.

## Add dialogue
Dialogue lives in `public/js/dialogue-data/*.js`, one group per intent. Each line is `tags|text`:
- tags (optional, space-separated): moods (`happy sad grumpy…`), traits (`shy bold playful…`), bond (`stranger friend+ best+ devoted`), time (`morning night…`), weather (`rain snow…`), species (`witch critter`).
- text can use slots like `{playerName}`, `{itemName}`, `{memoryFact}`; start with `(emotion)`, end with `[act:dance]`.
Run `npm run check-dialogue` (counts, duplicates, slot checks) and `npm run playtest` (300 simulated messages).

### The dialogue library (packs)
On top of the core pools there's a library of about 19,000 more lines in `dialogue-src/*.txt`, so the whole thing is now about 31,000 lines:
- **Ten voice packs** (`voice-<archetype>.txt`, 1,500+ lines each): shy, bold, goofy, scholarly, grumpy-sweet, dreamy, mischievous, noble, sleepy, chaotic. Every friend gets one voice, picked from their personality and species and kept in `data.speech.arch`. Voice lines are preferred about half the time, a bit more once you're close. Their catchphrases and signature sounds dress other lines now and then.
- **Ambient talk:** `idle-a/b.txt` covers being petted, being ignored, self-talk, wandering, weather, nearby things, sleep-talk and little time-of-day moments.
- **Wisdom:** `wisdom-*.txt` holds 2,000 original proverbs, fortunes, musings, poems, cheer and folk sayings, tagged by theme (`friendship`, `rest`, `stars`…) and mood. They're said unprompted and answer deep questions.
- **Conversations:** `convos-*.txt` has 500+ two-friend exchanges (2–6 lines) for friends, rivals, crushes, teasers, mentors or anyone. Slots: `{A}`, `{B}`, `{playerName}`, `{itemName}`, `{weather}`, `{timeOfDay}`, `{season}`.
- **Stories:** `stories-*.txt` holds 245 more tiny stories, 307 in total.

Format: `## <group> min=N` starts a group (an intent like `story`, an `@special` pool, or a voice pool `v_<arch>_<intent>`). Lines are `tags|text` (tags as in the core data, plus `season` and `theme`; `w3` sets a weight). Conversations use `## convo <relationship>` with `A:` / `B:` lines, with a blank line between exchanges.

- `npm run build-dialogue` turns every source file into `public/dialogue-packs/<pack>.json` plus a manifest. The game fetches them a pack at a time once it's running, so startup isn't slowed and nothing waits on them.
- `npm run check-dialogue` covers the packs as well. It checks counts against every group minimum, duplicates and near-duplicates, slots, overly long lines and a wholesome word filter. It also checks the targets: 1,500 per voice, 2,000 wisdom lines, 3,000 ambient lines, 500 conversations, 300 stories, 500 riddles and jokes, and 20,000 lines overall.
- `npm run sim-repetition` plays 2,000 mixed messages and ambient lines to one friend of each voice. It reports the exact-repeat rate (about 4%), the longest run without a repeat, and how much came from the packs. A compact "already said that" memory is kept per friend in the save, so a friend keeps finding lines they haven't used yet.
- The debug panel (`` ` ``) shows the voice, pool, pack and line id for every reply, the last ambient pick, and which packs have loaded.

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
Only the first little witch is there at the start. Open the 👭 **Friends** tab (or `/friends`) to see everyone else: each friend has her own arrival screen with a turning 3D preview, lore, how she arrives, and two ways in: a milestone you reach just by playing (become proper friends with someone → Hedge witch, discover 3 recipes → Alchemist, earn 8 mastery stars → Star seer, shoo 25 Gloomlings home → Little wizard (he's bookish, with a tall drooping hat, round glasses and a scarf), pats / spawns / chats / days / spells / game wins → the six familiars) or star shards (25–120 ✦). Unlocked friends can be welcomed any time (up to 8 live in the hollow; send one home for a while from the Friends tab and welcome her back later with her name, memories and bonds intact). Friends from older saves stay unlocked.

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

## More islands
Open 🗺️ (top left, once the home bridge is built) or type `/islands`. Every island starts locked. Each one needs something first, then a few ✦ (or a cosiness level, which opens it for free).
- 🍄 **Mushroom grove**: glowing caps that light up as friends walk past, daytime naps and night foraging for 🧪 Mix ingredients. An old tree hides a tiny door that only opens if you answer its riddle. Behind it is the 🚪 **secret glade**.
- 🪷 **Lily pond and dock**: catch-and-release fishing with 24 fish in the Pond journal, paper boats, skipping stones and frog choruses. The pond rises when it rains, and something is hidden behind the waterfall.
- 🔭 **Starwatch tower**: on clear nights friends name constellations, which go into the Star journal (`/stargaze <new name>` renames the latest). It's the Star seer's favourite place.
- ☁️ **Cloud island**: it only drifts in now and then. It has bouncy clouds, a rainbow slide and a weather machine.
- 🏟️ **Sparkle arena** (past the lily pond, after 15 spells): a rune floor ringed by glowing stones, banners and spectator benches. Friends hold **friendly spell duels** here: two of them walk out, bow, count down, and trade spells in their best schools (with shouted incantations, shields and hops to dodge) while everyone else cheers from the benches. Nobody gets hurt: when someone's sparkle runs out they just see stars for a moment, then the two meet in the middle for a hug. Duels start on their own now and then, when you ask in chat ("have a magic duel!", "duel Juniper!"), with `/duel [name] [name]`, or from the duel board (tap the trophy). Both duellists earn a little XP and you get 5 ✦; wins go on the board.
- 🎣 **Fishing**: friends sit on the pond dock with a rod and fish when they like, or when you ask ("go fishing!", `/fish`). Play **Pond Fishing** yourself on the 🎮 Games shelf: wait for the bobber to dip, strike, and press when the marker is in the green to reel in.
- Commands: `/map`, `/visit <island>`, `/fish`, `/boat`, `/stargaze`, `/duel`.

## Hobbies and things to do
🛍️ Shop → 🎨 Hobbies has objects that give friends something to do: an easel (paintings you can hang on the cottage walls), a kite post (it flies only when it's windy), a journal desk and a typewriter (poems and stories), a sewing table (accessories for each other), a baking oven (burnt, perfect or "creative" depending on who bakes), a music corner (they practise for days, then give a concert), a pet bed and a bird feeder (a critter may move in for good), and a snow globe, music box and lava lamp to gaze at. Each friend picks one or two hobbies and levels them up. `/hobbies` and `/gallery` show what they've made.

## Idle life
The hollow keeps going while you watch:
- **Chores**: tidy friends sweep and stack loose things into a pile, messy friends leave socks about, and someone waters the garden (it grows faster).
- **Routines**: morning stretches, afternoon tea, a story by the fire at night, and a morning trip to the mailbox.
- 📮 **Mailbox**: letters to you (from real memories), notes to each other, and postcards from the travelling witch.
- 💭 **Daydreams**: a thought bubble shows something a friend wants. Spawn it and her wish comes true.
- 📒 **Collections**: each friend collects something (shiny things, pressed leaves, pebbles, feathers, buttons or shells). See them with `/scrapbook`.
- **Group activities** start by themselves: picnics, a campfire with marshmallows, a conga line, and a nap pile when it rains. Start one yourself with `/picnic`, `/campfire`, `/conga` or `/nappile`.

## Cosiness, stories and seasons
- 🏡 The chip on the left shows the **hollow's cosiness level**. It rises as you place things, open islands, and keep everyone happy, and it never goes down. Levels give ✦, unlock special decor (fairy lights, a hammock, a wishing well, a gazebo, firefly jars, a star arch) and open islands for free. `/cozy`
- 📖 **Friend storylines**: the Hedgewitch, the Alchemist and the Star seer each have a four-chapter story. The last chapter builds her own room by the cottage (a greenhouse, a little lab, a star loft). `/stories`
- 🍂 **Seasonal things** are in the shop only in their season (a snow pal and an ice lantern in winter, a blossom arch and tulips in spring, sunflowers and a paddling pool in summer, pumpkins and a leaf pile in autumn). Once they're yours, they stay forever. `/seasons`
- ❔ **Hidden awards** show in the Book as silhouettes with a hint until you find them.

## Visitors
`/visitors` (or 🧺 Do → Islands → 🎈 visitors) shows who might come and how.
- Build the 🛩️ **sky dock** (after the home bridge): a wooden deck off the edge of the hollow with railings, lanterns, a windsock and a gangplank. Airships sail in, moor beside it, slide the gangplank out, and guests walk down the deck onto the island. They wander about, go over to chat with your friends (sometimes there's a little dance), hang around a while, then walk back aboard and sail off. Some guests only travel by air:
  - 🛩️ Captain Marigold: a sky trader with things the normal shop doesn't have. She also ferries the others, waving from the wheel.
  - 🐧 Sir Pemberton: an explorer with adventure stories, postcards for your 📮 and souvenirs (an explorer's tent, an island flag, a framed sky map).
  - 🐶 Biscuit: a sky-touring corgi who rates your hollow for the sky guide (and leaves a tip), plays fetch and takes group photos.
- Build the 🌀 **star portal** (after 10 spells) for Professor Hootsworth (rare spells), Jinx the jester (special games: find the star under the cups, higher or lower) and Madame Fortuna (fortunes and a lucky charm, in the evenings).
- Others come when something calls them:
  - 📦 Pip the post-mole: a mailbox.
  - 🐢 Old Tortuga: the lily pond (she tells stories).
  - 🐑 Nimbus: rainy days (weather in jars).
  - 🦋 Lady Lumen: dark nights (a lantern festival).
  - 🦊 Bramble the bard: the bridge (songs and dancing).
  - 🦔 Grandma Truffle: baking (pies for everyone).
  - 🌟 Stella, a fallen star: after a meteor shower (she grants one wish).
- Visitors stay a few minutes, chat with your friends and wave goodbye. There are no timers: if you miss someone, they'll come back another day. Tap the visitor or the "Visit…" pill to see what they've brought.

## Star portals and Gloomlings

Open a portal from the 🌀 **Portal** tab (or `/portal`) and little Gloomlings tumble out to make mischief. Your witches shoo them home with magic: they burst into confetti and star shards. Nobody ever gets hurt.

- **Portal Mode**: endless waves that grow a little each time. Pick who comes through (squishy, flappy, sneaky, sturdy, zappy or a bit of everything), the wave size, how tricky it is (Easy Cozy, Gentle, Normal, Spicy) and which edge the portal opens on. Every 5th wave brings a mini-boss and every 10th a boss. Stop whenever you like.
- **Story Trials**: 32 hand-made levels with goals (shoo them all, protect the flower, hold on, calm the boss, get the stolen thing back) and up to three stars.
- **24 Gloomlings, 4 mini-bosses, 6 bosses**, each with its own trick: Puddle Pips split, Boop Bats flutter about, Sock Sprites pinch things (you always get them back), Fizz Wisps pop like sparklers and love lamps, Mimic Mugs copy spells, Snooze Slugs make witches drowsy, Chill Chums leave frosty patches, Bubble Blobs float witches away until you tap them free. Bosses have telegraphed attacks (glowing circles, arrows and rings), get dizzy after three attacks, and change pattern as they tire.
- **Elements**: the six schools of magic go round in a circle, each beating the next (Nature → Tinker → Dream → Mischief → Star → Sparkle → Nature). Your witches learn weaknesses by trying things, call them out, and remember them. Each element has a shape as well as a colour.
- **Witch styles**: bold witches stand up front and use big spells, shy ones heal, shield and wake friends from the back, playful ones lay rune traps, tinkerers build little gadget turrets. They call out targets, combo spells with each other, step out of glowing danger zones, and step back to catch their breath when their mana runs low.
- **Dizzy, not hurt**: at 0 puff a witch curls up seeing stars. A friend, a healing spell or a tap from you wakes her. A cushion nearby wakes her by itself. If everyone gets dizzy, the Gloomlings get sleepy and go home, and you still get some shards.
- **You are the Star Keeper**: tap a Gloomling to point everyone at it (Tab cycles), fill the ⭐ Star Meter and spend it on a shield bubble, healing rain, lightning glow or a freeze (keys 1–4). Spawn things to help: lamps lure Fizz Wisps, mirrors bounce shots back, bouncy things bounce Gloomlings away, big things block them, snacks distract Crumb Crabs. Or just type: "heal Isla", "everyone attack the rock", "shield!", "fall back".
- Telegraphed hits only, short rounds, reduced-motion and calm mode respected, at most 25 Gloomlings at once. Hit-stop, screen shake, combo counter, shape-coded damage numbers, and music that builds as the wave goes on.

## Nutmeg's Star Market

Nutmeg the squirrel is a **rare travelling visitor**. Now and then she comes by (pulling her cart over the bridge, or by airship once there's a sky dock) and sets up her striped market stall at the front-left edge of the hollow for a few minutes. Tap the stall or her "Visit Nutmeg's stall" pill. Between visits, her **catalogue** still takes orders by star-post (the sign at the top of the Shop tab, or `/market`). Her pick of the day (20% off) and the stall-only finds are there only while she's visiting.

- **Tabs:** Today (fresh stock every morning, plus Nutmeg's pick at 20% off while she's here), Magic, Wardrobe, Portal, Friends, Games, Home, Wishlist, Recent and Your things.
- **What she sells:** spell pages, wands, hats, charms, familiars, tomes and potions; accessories and hollow styles; portal themes, Gloomling lures (they unlock the flappy, sneaky, sturdy and zappy families in Portal Mode) and star boosts; new friends; game-table cloths; and decor, including two pieces only she sells (the Lantern tree and the 750 ✦ Wishing Star).
- **Rarities:** each has a shape as well as a colour: ● common, ♥ sweet, ◆ shiny, ★ legendary.
- **Wishlist:** tap 🤍 to add something. You get a gentle note when you can afford it.
- **Gifts:** give magical things to your friends from *Your things* or with `/gift <name> <thing>`. Everyone has a favourite kind of thing and a favourite rarity.
- **Familiars:** they have little brains of their own. They follow their witch, sniff around nearby things, nap when she naps, play chase with other familiars and zap Gloomlings in fights.
- **Shard drops:** Gloomlings drop shards of different sizes, with the odd rare coloured one, that hop out and fly to your wallet.
- **The star jar:** shards past the wallet's 9999 cap go into the jar and pour back in when there's room.
- **Fair play:** nothing costs real money, nothing is random-for-a-price, and nothing has a timer.

## Growing up: levels, talents, challenges and the Grimoire

- **Levels:** witch friends earn XP from casting spells, portal fights and board games. Each level gives a talent point and +2 mana; levels 5, 10, 15 and 20 come with a title.
- **Talents:** open with `/levels` or from Book → 📕 Grimoire. Each witch has three branches that match her personality:
  - Brave Heart, Gentle Glow and Trickster
  - Scholar, Steady Hands and Wildcraft
- Each branch grows in four steps. The last step is a special ability:
  - Second wind
  - A shield bubble for everyone at the start of a fight
  - Faster big spells
  - Instant weakness-spotting
  - Extra shards
  - A confetti splash
- **Challenges:** three daily and two weekly cozy goals with shard rewards (`/challenges`). Nothing is lost if you skip them; new ones simply turn up.
- **Grimoire of Achievements:** every award, grouped into Portal, Magic, Games, Growing, Market and Secrets. Hidden ones show a hint.
- **Highlights:** the best moment of your last portal fight is snapped automatically. Keep it in the Photo Gallery, or open photo mode for frames and filters.
- **How you help in a fight:** pick one in the portal setup.
  - *Star Keeper* gives you all four boosts.
  - *One button* gives a single ✨ Help! button (or the space bar) that picks the best boost.
  - *Just watch* is spectator mode: friends use the boosts themselves and Nutmeg commentates.
  - ⏩ changes the fight speed. Nutmeg also commentates when you watch friends play a board game.
- **Main menu:** shortcuts to Games, Spellbook, Market, Portal and Grimoire. The friends in the menu now cast tiny spells and play clapping games.
- **Tools:**
  - `npm run sim-battles [waves]` runs 1000 AI-only waves per difficulty and prints win rates, durations and shard income.
  - `npm run check-content` verifies every spell, object, Gloomling, trial, game, decor piece and market item, plus the sounds and dialogue pools they use.

## Everyday care and handy controls
- **Welcome tour:** on a new game, Lumi the lamplighter (a little chibi guide with a star lantern) pops up after the egg hatches, tells you why the hollow exists, and points at the important buttons one by one: pat your friend, chat, Spawn, Do, Friends, the tummy meters and star shards. **Skip tour** ends it at any time; Settings has a *Welcome tour* switch and *Replay the welcome tour*.
- **Send one friend:** tap a friend (a gold ring appears under her), then tap the grass anywhere she can walk to: only she goes there and stays a while. ✕ on the chip, Esc or a quick second tap lets go.
- **Tummies:** small meters under the top bar show how full each friend is. Nobody can starve: a hungry friend just gets a bit glum and rumbly until fed. Tap a glowing meter to give them a snack.
- **Tidy up and feed:** tap anything you spawned for a little chip: 🍎 *Feed* (for food) or 🗑 *Put away*. While you drag something, a 🧺 basket appears bottom-left: drop it in to tidy it away. Drop food gently on a friend and she eats it.
- **Toys get used properly:** paper planes are thrown and glide, boomerangs curve back, spinning tops get spun, squishy toys squeezed; only balls and other round things get kicked and roll.
- **Portal rests:** after a battle (or *Not now* on a surprise portal) the portal rests for a few minutes. A surprise portal always shows a warning first.
- **Spells look like magic:** each school flies in its own style: sparkle stars, zig-zag confetti mischief, spiralling nature leaves, spinning tinker gears, slow wobbly dream bubbles, and big star comets. Each spell has a glowing ribbon trail and lands with a light pillar, a shockwave and a burst. Portal battles use the same 3D spells.
- **New Game** really starts over: the page reloads into a fresh hollow with a new egg.
- **Island edges:** every island has its own rim of stone clusters, little trees, bushes, mushrooms, fences, signposts, lanterns that glow at night, and springs that spill off the edge as waterfalls.

## Settings worth knowing
Reduced motion, colourblind palette, calm mode, lighter effects and "Show hints" are in Settings. Lighter effects switch on by themselves if the frame rate drops.

## Tests
`npm test` runs Playwright scenarios at desktop and phone sizes and saves screenshots to `shots/`. `npm run test-games` checks every game's rules (wins, illegal moves, draws) and the AI.
