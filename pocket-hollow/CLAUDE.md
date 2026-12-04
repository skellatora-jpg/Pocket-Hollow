# Pocket Hollow — project brief (saved verbatim from the original prompt)

> This file is the master plan. Everything below the line is the original request, word for word.
> A short build log lives at the very bottom.

---

Build a cozy, cute virtual-pet game that runs in the browser. Make every decision yourself and don't ask me questions. Priorities, in order: it works on the first run, it looks lovely, it feels good to play. Build it phase by phase, run and test each phase yourself before moving on, and commit to git after each one. First, save this whole prompt as CLAUDE.md in the project so you never lose the plan.

NAME: "Pocket Hollow" (change it if you find something better)

CONCEPT
A small bounded arena with cute characters that live, remember, and grow. I type to them and they react with personality and memory. I type /spawn <anything> and thousands of different things can appear for them to interact with. Inspired by a cozy Godot-style pet game: a small character in a circular arena seen at a slight angle.

TECH
- Vanilla JS + Canvas 2D, ES modules, no framework, no build step. Tiny Node static server (npm start). Modules: world, render, brain, memory, chat, dialogue-data, catalogue, spawn-art, audio, ui, menu, save.
- Optional AI: a small Node proxy (/api/chat, /api/tag) that reads ANTHROPIC_API_KEY from .env, never exposed to the browser. With no key, the game runs fully on the offline engines. Keep the AI layer swappable behind one interface.
- Test with Playwright at desktop and phone sizes: load the page, check for zero console errors, screenshot each phase, and look at the screenshots to judge visuals. Fix problems before presenting.
- Write a short README (how to run, add the API key, add items and characters, add dialogue).

LOOK
- Soft pastel "storybook night-garden": deep plum background fading to dusty lilac, mint and peach accents, cream highlights, glowing fireflies. Not white/blue.
- Round squishy characters, thick soft outlines, big eyes, blush cheeks. Stylised, not pixel art.
- Circular moss-and-grass arena as a tilted ellipse with a glowing rim. Depth-sort by Y, soft shadows.
- Polish: breathing idle, squash-and-stretch, floating hearts/sparkles, spawn pop bursts, vignette, slow day/night tint, fireflies, swaying grass.
- All art procedural (Canvas paths/gradients). No external image files.

FEEL
- Smooth 60fps, easing everywhere, no snapping.
- Characters visibly react: head-turn toward new items, walk over, sniff, play, get scared, fall asleep.
- Speech bubbles with typewriter effect and emotion icon.
- Mobile-friendly: responsive canvas, big tap targets, works with on-screen keyboard.
- Tap/click to pet, drag items to move them, tap the arena to draw attention.
- Automatic lower-effects fallback if frame rate drops.

MAIN MENU AND TITLE SCREEN
- The menu is a living version of the game world: the arena from a lower, cinematic camera, with fireflies, swaying grass, and a slow day/night cycle. Each launch picks a random time of day and weather.
- Title "Pocket Hollow" in a soft, rounded, hand-lettered style with a gentle glow. Letters bob in a slow wave and sparkle when hovered.
- My saved characters wander, nap, and chase fireflies in the background in their current mood and cosmetics. New players see a sleepy mystery egg that wobbles when clicked. Characters look toward hovered buttons, jump when I click Play, and yawn after 20 seconds idle.
- Buttons: Play/Continue (label depends on save), New Game, Settings, Collection Book, Photo Gallery, About. Big round pastel pill buttons that bounce on hover, squish on press, and burst sparkles on click. Keyboard, mouse, touch, and gamepad navigation, with visible focus.
- New Game with an existing save asks gently ("Are you sure? Your friends will miss you!") and offers to export the save first.
- Transitions: Play eases the camera down into the arena as the UI floats away and the character trots over to greet me. Petal-swirl or iris wipes between screens, never hard cuts.
- Menu music: a music-box-style theme generated live in WebAudio (pentatonic melody on a celesta/bell tone, warm sine pad, soft bass, random chimes), procedurally varied so it never obviously loops. Weather and time-of-day ambience layered under it (rain, crickets, birdsong). Hover blip, plush click pop, rising chime on Play. Music crossfades into the in-game music.
- Browsers block autoplay, so start with a "Tap to wake up the hollow" screen: a sleeping character who wakes on tap, which unlocks audio.
- First launch only: a skippable 10-second intro (dark screen, one firefly, the egg glows, the title appears). "Replay intro" lives in Settings.
- Extras: easter eggs (click the title 5 times and the characters dance; a secret word triggers a surprise), rotating tip bubbles from a character, a "Today in Hollow" line (days together, items spawned, season), version and credits in the corner.
- Settings: music/SFX volume, mute (also a persistent corner icon), text size, reduced motion, colourblind palette, calm mode, replay intro, export/import/delete save.

CHARACTER BRAIN (local, always works)
- Stats: mood, energy, hunger, curiosity, trust, bond, drifting over time.
- Personality traits (shy/bold, tidy/messy, playful/serious) set at creation, slowly shifting with experience.
- State machine: idle, wander, investigate, play, eat, sleep, flee, follow-player.
- Memory: store {what, when, valence} for conversations and item interactions. Remember my name, facts I share, favourite and disliked items. Compress old memories into summaries. Persist to localStorage with autosave, export/import, and a versioned save format with migrations.
- Welcome-back greeting based on time away.

CHAT (hybrid)
- Chat box at the bottom. Interface: getReply({character, memories, mood, playerText}) returns {text, emotion, action}.
- With an API key: the proxy calls Claude. Replies are 1-2 short sentences, in character, referencing memories.
- Without a key: the OFFLINE DIALOGUE ENGINE below. It must feel alive and must not feel repetitive, even after hours of play.

OFFLINE DIALOGUE ENGINE (big, and a core feature, not an afterthought)
Intent detection:
- Cover at least 40 intents: greeting, goodbye, how-are-you, compliment, insult, thanks, apology, I-love-you, asking its name, telling my name, asking about itself, asking its favourite things, asking what it's doing, asking if it's hungry/tired/happy/sad, my feelings (happy, sad, angry, anxious, tired, lonely, excited, bored), my day, jokes, riddles, stories, weather, time of day, food, music, dreams, friends, questions about the world, philosophical questions, compliments on spawned items, complaints about items, requests (play, dance, sing, sleep), commands in plain language, teasing, secrets, goodnight, good morning, I'm back, nonsense/gibberish, one-word answers, yes, no, maybe, and a catch-all for anything else.
- Use keyword and phrase scoring with synonyms, stemming, and negation handling ("I'm not sad"). Allow multiple intents in one message and answer the most important one, optionally nodding to the second. Handle typos with fuzzy matching.
- Extract entities (names, items, foods, places, emotions) so replies can mention what I actually said.

Volume of content:
- At least 150 complete template replies per major intent (greeting, how-are-you, feelings, compliment, insult, thanks, love, goodbye, catch-all, questions, items, play, food, sleep, name) and at least 60 for every other intent. Write them for real, don't pad with near-duplicates. Each must read differently: different structure, length, imagery, and rhythm.
- Every intent also has variants split by mood (at least 8 moods), personality (at least 6 traits), bond level (stranger, acquaintance, friend, best friend, devoted), time of day, weather, and energy level. Tag every template with the conditions it fits and pick the best-matching ones.
- Combinatorial fragments on top: pools of 60+ openers (interjections, sounds, gestures), 150+ cores, 60+ closers (questions back to me, trailing thoughts, sound effects), and 40+ personal quirks per character (catchphrases, verbal tics, favourite words, a signature sound). Assemble replies from compatible fragments with grammar-safe joining so the possible reply count is in the millions.
- Slot filling: {playerName}, {itemName}, {favouriteItem}, {lastThingWeDid}, {foodMentioned}, {mood}, {timeAgo}, {weather}, {otherCharacter}, {memoryFact}. Always check slots exist, and skip or swap templates when they don't.
- Memory callbacks: about 1 in 5 replies should reference something specific I did or said before ("Remember when you gave me that rubber duck?"). Use real stored memories only.
- Occasionally (about 1 in 12) the character says something unprompted and unexpected: a random observation, a tiny story, a question for me, a confession, a made-up word, a silly fact, or a sleepy ramble.

Anti-repetition (strict):
- Never reuse the same template within the last 100 replies for that character, and never reuse the same opener or closer within the last 15. Track recent usage across sessions in the save.
- Penalise phrases and sentence shapes similar to recent replies, not just identical ones.
- Vary length on purpose: mix single sounds or words, short lines, and occasional longer ramble-y replies.
- Characters evolve their speech: catchphrases picked up from me or from other characters, growing vocabulary as bond increases, and slang they invent.
- If somehow every candidate has been recently used, compose a fresh reply from fragments instead.

Production:
- Store all dialogue as data files (JSON or JS modules, one per intent) so it's easy to extend. Write them in batches, intent by intent, and don't stop early or truncate.
- Write a script (npm run check-dialogue) that counts templates per intent, flags duplicates and near-duplicates, checks all slots are valid, and fails if any intent is under its minimum. Run it and fix problems before moving on.
- Add a debug panel (toggle with a key) that shows detected intents, scores, chosen template, and recent-use penalties, so I can tune it.
- Play-test with a script that simulates 300 varied player messages to one character and prints the replies. Read them, and rewrite any that feel repetitive, robotic, or off-character.

/SPAWN SYSTEM
- /spawn <anything> with a pop animation. Also /spawn 5 apples, /remove, /clear, /help, /name, /mood, /combine, /teach, /adopt, /dance, /sing, /hug, /sleep, /party.
- Built-in catalogue of ~300 items with tags (instant). For unknown items: (1) fuzzy/synonym match, (2) AI tags once as JSON (category, size, colour, edible, toy, scary, soft, noisy, shiny, temperature, emoji, hex colour), (3) offline keyword heuristics. Cache everything in localStorage so the catalogue grows.
- Draw items from ~25 procedural base shapes tinted and decorated by tags, with emoji fallback. Hover label.
- Characters react to tags + personality + memory, never per-item code (scary → flee, edible → eat if hungry, toy → play, shiny → curious). Their spoken reactions use the same dialogue engine with item-reaction intents (at least 100 templates per reaction type).
- Cap about 40 items on screen, oldest fade out. Inappropriate requests get a cute in-character refusal ("I don't think I should have that").

PHASES (stop, test, screenshot, and commit after each)
1. Arena, art style, ambient effects, audio engine, one wandering character.
2. Main menu, tap-to-wake screen, intro, music, transitions, settings.
3. Stats, behaviours, animations, petting, sounds.
4. Chat: intent detection and the full offline dialogue engine with all data files, the check script, and the debug panel. THEN the AI proxy and settings. Do the dialogue content thoroughly. This phase is allowed to be long.
5. Memory, personality drift, save/load, welcome-back, memory callbacks in dialogue.
6. /spawn with catalogue, procedural art, AI tagging, caching, item-reaction dialogue.
7. Second character (unlock at bond milestones or /adopt): they notice each other, play, share opinions, form relationships, talk to each other using the dialogue engine, pick up each other's quirks and catchphrases.
8. Polish: performance, mobile, accessibility, tutorial hints, error handling, a friendly error screen instead of a white screen.
   >>> STOP HERE and ask me to playtest before continuing. <<<
9. Living world: weather and seasons (rain, snow, petals) that affect behaviour and dialogue; time-of-day moods; dream bubbles while asleep that hint at memories; butterflies and critters.
10. Deeper interaction: /combine recipes (AI-invented, cached, logged in a collection book); gifts and treasured items in a nest; teach mode for words and tricks they practise and perform unprompted; characters ask me questions, request items, have favourites, get jealous or proud; routines and favourite spots.
11. Goals without pressure: no death or fail states, neglect only makes them sleepy and sad. A "Moments" diary auto-written from the character's point of view; gentle quests the characters ask for; collection book of all spawned items with reactions; cute achievements and unlockable cosmetics.
12. Expression: character customisation (colour, accessories, eyes), arena skins (mossy garden, snowy hill, candy meadow, moonlit pond), photo mode that saves a framed PNG, adaptive WebAudio music by mood, time, and weather.
13. Depth: friendships, rivalries, innocent crushes; rare events (visiting traveller, meteor shower, mystery egg that hatches after a few real days); mini-games (catch falling stars, hide and seek, memory cards using remembered items); calm mode refinements.

QUALITY RULES
- Every feature works with no AI connection.
- Wrap risky code in try/catch. Never white-screen.
- Cap particles, pool objects, skip off-screen drawing.
- Keep everything wholesome and cozy: no violence or gore.
- After each phase give me a 3-line summary of what to try.

---

## Build log

- Project lives in `pocket-hollow/` (the repository root holds an older, unrelated project which is left untouched).
- Phase 1 ✅ arena (floating moss island, glowing rim, swaying grass, rim flowers), sky + hills + moon/sun, fireflies, weather FX, day/night tint, vignette, pooled particles, procedural characters (6 species), WebAudio engine (music-box generator, ambience, sfx), one wandering friend.

## Reference video notes (user-supplied inspiration clip, mid-build)
A small cloaked girl in a minimal circular arena, "an AI that lives in" it. Things to carry over (keeping our plum night-garden look, not the white style):
- Noticing new things: a "?" pops over her head, she says "what's that?", turns and walks over, inspects.
- She picks up small items (balls) and carries/holds them; items can be pushed and roll.
- Reacting to the player moving things: "you're not supposed to do that", "are you alive?", "then why are you moving?", "do it again" (+ heart).
- Object permanence humour: an item vanishes -> "where did it go?"; replaced by an identical one -> "but it's not", "but it's different", "I don't know". Items need individual identity, characters remember *which* one they held.
- "can I keep this one?" -> treasured items; happy music note + heart.
- Short, lowercase, deadpan lines ("no.", "i'm play!", "that's not"); empty "..." thinking bubbles; quick "?" / "!" emote pops.
- Camera gently pushes in on the character while she talks.
- Phase 2 ✅ tap-to-wake (unlocks audio), 10s skippable first-launch intro, living menu (random time/weather, cinematic camera, bobbing title with hover sparkles, pill buttons, keyboard/gamepad focus nav), iris + petal transitions, Play camera glide + music crossfade, egg hatching for new players, New Game confirm with export, Settings / Collection / Gallery / About dialogs, easter eggs (title ×5 = dance, type "moonbeam"), tips, Today-in-Hollow line, persistent mute. Test: `npm test` (Playwright, desktop + phone, screenshots in shots/).
- Phase 3 ✅ (logic) brain.js: drifting stats (mood/energy/hunger/curiosity/trust/bond), traits (shy/bold, tidy/messy, playful/serious), 8 derived moods, 5 bond stages, utility state machine (idle, wander, investigate, play, eat, sleep, flee, follow, chase-fireflies), petting + stroke-petting, tap-to-attract, hold-to-follow, status pill + card.

## Direction change from the user (mid-phase 3) — overrides the TECH/LOOK lines above where they conflict
- "Ensure the main character is a humanoid cute anime-ish witch like the video I posted, but unique, not a copy of that exact character. And the environment is 3D, not 2D."
- Decision: the world is rendered in real 3D with Three.js (vendored into public/vendor, loaded via import map — still no build step, works offline). Toon shading + inverted-hull outlines. A 2D overlay canvas stays for speech bubbles, particles, weather and vignette.
- Main character = original chibi witch: rosy-brown bob with two side braids, big amber anime eyes (face drawn procedurally on a canvas texture), deep-plum witch hat with a bent tip, mint band and a dangling butter-yellow star charm, dusty-lilac capelet with cream scalloped collar and a peach bow, plum dress, mint/cream striped stockings, little boots. Everything built from primitives in code.
- The round critter species from phase 1 become 3D "familiars" (second characters, phase 7).
- Phase 3.5 ✅ 3D conversion: Three.js toon world (sky dome, hills, floating island, instanced grass with push shader, fireflies), original chibi witch model with canvas-drawn anime face, familiars, egg; 2D overlay for bubbles/particles. All e2e scenarios pass desktop + phone.
- Phase 4 ✅ chat: intent detection (~50 intents, synonyms, stemming, negation, fuzzy typos, entities), offline dialogue engine (5,800+ tagged templates across 64 pools, fragments/quirks/callbacks/unprompted lines, strict anti-repetition saved per character), `npm run check-dialogue`, `npm run playtest`, debug panel (backtick), chat bar with commands, camera push-in while talking. Optional AI proxy (`ai-proxy.js`, official Anthropic SDK, key read only server-side from `.env`, structured JSON replies, falls back to offline on any error) + Settings toggle.

## Direction change from the user (after phase 4)
- "I need it like a humanoid anime-ish witch and other related characters … the environment is 3D and rotatable … don't copy that witch model exactly, make her unique." Then: "ensure it is cute chibi style witches, not human proportioned."
- Phase 4.5 ✅ chibi cast: all witches are ~2-heads-tall chibis with jointed limbs (hips/knees, shoulders/elbows), walk cycle, sit-to-sleep, ahoge, breathing. Main witch keeps her original design (bent hat + star charm, rosy bob with braids, lilac capelet, striped stockings). New related friends: hedge-witch (flower crown, leaf shawl, long wavy hair), alchemist (goggles, apron, glowing flask, messy short hair), star-seer (open midnight hooded cloak with stars, crescent clasp, hime-cut silver hair). Familiar critters stay as pets. `/adopt [hedgewitch|alchemist|starseer]`.
- Rotatable 3D camera: drag the moss/sky to orbit, scroll/pinch to zoom, Q/E/arrows to rotate/tilt, R or double-click to reset; taps and hold-to-follow still work. `public/lineup.html` renders the whole cast for quick visual checks.
- Phase 5 ✅ memory & growth: personality drift (praise → bolder, insults → shyer, play/jokes → more playful, deep questions → more thoughtful, petting → braver; toast + diary note when a trait flips), time away (they rest, get peckish and a little lonely, never hurt), welcome-back greeting with "{timeAgo}" followed by a real memory callback, item opinions → {favouriteItem}, `/memories` diary modal, save v4 migration. Save/autosave/export/import were already in place (save.js). e2e `p5-memory` seeds a 2-day-old v3 save.
- Phase 6 ✅ spawning: `/spawn [n] [colour] [size] <anything>`, `/remove [thing]`, `/clear` (treasures stay). 329-item catalogue (`catalogue-data.js`) → lookup (exact/alias/plural/typo → head noun → AI `/api/tag` → keyword heuristics, cached in localStorage), gentle refusals via blocklist + AI `allowed=false`. ~80 procedural toon shapes (`spawn-art.js`, check with `/items.html?page=0..5`) + emoji-card fallback. Items have pop-in, gravity/bounce/friction, edge bounce, get nudged by walkers, can be dragged & thrown (with "are you alive?" reactions), carried during play, cap 40 (oldest fade, "where did it go?"). Reactions: noticing, eating, playing, scared, shiny/soft/inspect, moved, gone, "can i keep this one?" → treasured. Memories + item opinions + collection book. e2e `p6-spawn`.
- Phase 7 ✅ social: `social.js` — free characters pair up for small scripted moments (hello, wondering, comparing opinions on an item, tag, comforting a sad friend, goodnight, bumping into each other) using `chat_*` pools in `dialogue-data/chatter.js`. Friendships per pair (`data.friends`, toasts on level-ups, shown in `/memories`), opinions are a little contagious, close friends pick up each other's quirks (toast + diary). New arrivals get greeted. Speech bubbles no longer overlap (newer ones slide beside or above). e2e `p7-social`.
- Phase 8 ✅ polish: first-time hints (`hints.js`: pat → say hello → /spawn → drag → look around → /adopt → /help; each once, only if not already discovered, dismissable, "Show hints" setting), rolling error window (stray errors only warn + one gentle toast a minute; the friendly error screen appears only if the loop fails continuously), item cap drops to 24 with lighter effects / low fps, reduced motion turns off item squash/sparkles, spawns announced to screen readers, tap an item on touch to see its name. Measured: 40 items add ~230 draw calls, ~1 fps in software GL. e2e `p8-polish`.
- ⏸ Stopped after phase 8 for the user's playtest (as the brief asks).
