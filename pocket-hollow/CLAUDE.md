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
- Phase 9 ✅ living world (`living.js`): weather drifts with the season (winter snow, spring petals, autumn leaves, summer clear/rain) every 3–6 min and cross-fades; `/weather rain|snow|petals|leaves|mist|clear|auto`. Characters react to weather (rain: playful ones dance with ripples, others shelter under big items/umbrellas or huddle; snow: catch flakes, sometimes build a snowman; petals/leaves: chase; mist: drowsy and slow). Time-of-day lines once per bucket per day (morning stretch, evening wind-down, night). Dreams hint at memories: favourite item, closest friend, or you (`dream_item/friend/player`). Critters (butterfly, bird, frog in rain/at night, bunny), max 4 (2 with lighter effects), shy of characters, noticed with `critter_notice` lines and sometimes chased; sightings counted in `flags.critters`. New pools in `dialogue-data/world-lines.js`. e2e `p9-living`.

---

## User request after phase 8 (saved verbatim): "Continue on.. also I want the following added."

ADD-ON: GAMES, SPELLS AND STAR SHARDS
Build only after Phases 1-8 are stable. Same rules as before: everything works offline, test each phase with Playwright, screenshot, commit, and give me a 3-line "what to try" after each. Keep everything wholesome and cozy. No gore, no death, no real-money anything.

PHASE 14: GAME ENGINE AND BOARD GAMES
Shared game framework (one module, so every game plugs in the same way):
- A Game interface: setup(players), legalMoves(), applyMove(), isOver(), render(), plus an "AI player" interface that takes a character's brain. Players can be me, a character, or another character, in any combination.
- Three modes for every game: Play with me, Watch them play (character vs character, or a character solo), and Teach me (a character explains moves as they go).
- Games appear on a cute "Games Shelf" opened with /games or by dragging a game box into the arena. The characters can also pick a game on their own when bored, and invite me ("Want to play Connect 4?").
- Character skill is a stat that grows with practice. Implement AI with minimax/MCTS, but tune strength by personality and mood: bold characters take risks, shy ones play safe, sleepy or distracted ones make deliberate mistakes, and a best friend might "let you win" now and then. Never feel unbeatable or random.
- Characters react live with the dialogue engine: gloating, nerves, gasps, graceful losses, victory dances, rematch requests. They remember results (win/loss records, rivalries, favourite games, a "nemesis").
- Each game has a cute tabletop look in the same art style, a tutorial card, undo where it makes sense, and a draw/stalemate handler.

Games to build (all procedural art, all with offline AI):
1. Tic-tac-toe, plus a 4x4 variant
2. Connect 4
3. Memory match (flip cards using items I've spawned, and the character remembers the positions it has seen)
4. Rock-paper-scissors (characters learn my habits and adapt)
5. Checkers
6. Dots and Boxes
7. Hangman / word guess, with the character picking words from what it has learned
8. Simon-says style pattern memory with musical tones
9. Hide and seek (in the arena, using items as hiding spots)
10. Tag / chase
11. Fetch / catch
12. Tiny racing (characters race across the arena on spawned items)
13. 20 questions (the character guesses what I'm thinking, or I guess its secret item)
14. Riddles (the dialogue engine plus a data file of 300+ riddles)
15. Balloon pop / bubble catch (reflex minigame)
16. Dress-up/Decorate challenge (judged by the characters' personal tastes)
Also add a "Game Night" event: scheduled whenever the characters decide it's time, where they play each other with a leaderboard and I can spectate with commentary.

PHASE 15: SPELLS, MAGIC SYSTEM AND SPELLBOOK
Core:
- Characters are witches/wizards with a Magic stat set: mana (regenerates, faster when happy or well-rested), focus, and an affinity for each of 6 schools: Sparkle (light and charm), Mischief (pranks), Nature (plants, weather), Tinker (objects, movement), Dream (sleep, illusions), Star (power spells, unlocked later). Affinities depend on personality and grow with use.
- Spells have a mana cost, cast time, cooldown, range, visual effect, sound, and tags. Spells follow a data file so thousands of effects can be built by combining an effect + modifier + element + target (for example, "bouncy" + "glitter" + "wave"), so new spells are cheap to add.
- Casting is animated: wand/paw flourish, glowing runes in the air, a spoken incantation (from a procedural syllable generator so every character has its own spell-words), and a satisfying burst.
- Spells can fizzle, backfire (harmlessly and funnily, like turning the caster's hat into a duck), or crit with a brighter effect. Skill grows with practice.

Free-time magic (non-combat), and the AI casts by itself based on personality and mood:
- Pranks on other characters (harmless and cute only): swap colours, a tiny hat appears, a giggle bubble, hiccups, wobbly walking, a confetti sneeze, floating upside down briefly, a tickle gust, a surprise sparkle shower, rainbow trails. Targets react by personality: laugh, retaliate with a counter-prank, sulk, or tell me. Pranks build rivalry and friendship scores, and repeated pranks the victim dislikes lead to a gentle "pranks war" mini event and a make-up scene.
- Environment magic: grow flowers, make it rain or stop rain, light fireflies, levitate/juggle items, shrink/enlarge items, transform an item into another (links to /combine), conjure a picnic, build a bridge or blanket fort from spawned items, change the time of day briefly.
- Magic requests: I can type "/cast <anything>" or ask in plain chat ("can you make it rain?") and the character interprets it. Unknown spells are tagged by AI once (effect, element, cost) with an offline keyword fallback, and cached, same as /spawn. Characters refuse or fizzle things that are inappropriate, in a cute way.
- Characters teach each other spells they like. Spell-learning is visible: a student watches, practises with clumsy attempts, then succeeds.

Spellbook UI:
- A gorgeous book with pages for each school, locked silhouettes, spell lore, mastery stars, and a "recently used" tab. Page-turn animation and sound.
- Spells and objects unlock through: the shop, quest rewards, mastery levels, discovering recipes, and rare events. Include 150+ spells at launch across all schools, plus 100+ magical objects (wands, hats, familiars, cauldrons, crystal balls, broomsticks, charms, potions, tomes) that give passive bonuses or cosmetic effects.
- Equipment slots per character: hat, wand, charm, familiar. Each shows on the character.

PHASE 16: PORTAL, MINIONS AND ARENA BATTLES (cozy co-op)
Premise: the player opens star portals, and little mischief creatures called Gloomlings tumble out. The witches defeat them with magic, and the Gloomlings burst into confetti and star shards. Nobody dies.
- /portal or a Portal button opens a swirling portal in the arena. I choose the wave size, the type of minions, and difficulty. Portals can be placed at the arena edge and closed when done.
- Minions: design 20+ cute Gloomling types with distinct behaviours and weaknesses, for example: Puddle Pip (slow, splits when hit), Boop Bat (flies erratically), Grumble Rock (tanky, weak to Nature), Sock Sprite (steals items), Fizz Wisp (explodes into harmless sparkles), Mimic Mug (copies a spell), Snooze Slug (puts casters to sleep nearby), Chill Chum (freezes the ground). Minions are mischief-makers: they knock things over, steal items, and bump witches. Add mini-bosses every few waves and 5+ bosses with simple pattern-based phases (telegraphed attacks, a stagger window, finale burst).
- Elements and weaknesses: Sparkle, Mischief, Nature, Tinker, Dream, Star. A simple rock-paper-scissors-style chart that the characters learn over time.
- Witch AI in battle: each character fights in its own style (bold = frontline and big spells, shy = support and shields from the back, playful = tricky traps, tinker = turrets and gadgets). They coordinate: call out targets, combo spells, protect knocked-out friends, and banter during fights using the dialogue engine. They use mana wisely and run low and retreat if needed.
- Knocked out, not dead: at 0 HP a witch goes "poof" into a sleepy dizzy-star state and curls up on the ground. She can be revived by another witch's heal spell, by me tapping her, or at the end of the round. If every witch is knocked out, the round ends gently ("The Gloomlings got sleepy and went home") with partial star shards rewarded. No penalty, no loss of items, and no stat drops.
- How I help (I'm the "Star Keeper"): I'm not just watching.
  - Tap or drag to point my witch's attention at a target.
  - I get a Star Meter that charges as the fight goes, which I spend on boosts: a shield bubble, a healing rain, a lightning glow that makes all spells stronger, or freezing the minions.
  - Spawn helpful items mid-fight (/spawn cushion, /spawn trampoline, /spawn lamp) and they interact with the fight by tags (cushion = softer knockouts, lamp = attracts Fizz Wisps, mirror = reflects spells).
  - Place traps and barriers by dragging items.
  - Type commands in plain language ("heal Mochi", "everyone, attack the rock") and they respond.
- Wave structure: endless "Portal Mode" with scaling difficulty, plus a "Story Trials" mode with 30+ hand-designed levels with goals (protect the flower, survive 3 minutes, defeat a boss, rescue a lost item), 1-3 star ratings and replay.
- Balancing: difficulty slider and an "Easy Cozy" mode (minions are slower, more shards, fewer knockouts). Fairness: always telegraph threats, avoid cheap hits, and keep battles under 3-5 minutes per round.
- Feel: hit-stop, camera shake (respect the reduced-motion setting), floating damage numbers as cute shapes, combo counter, satisfying poof/confetti/shard-burst animations, and adaptive battle music that builds as the wave progresses (WebAudio).

PHASE 17: STAR SHARDS ECONOMY AND SHOP
- Defeated minions drop star shards (varied sizes and rare coloured shards). Shards also come from game wins, quests, daily visits, and achievements. They magnetise to the player with a satisfying collect sound and counter.
- Shop (a cozy market stall run by a character, with its own personality and chatter, plus rotating daily stock): spells, spellbook pages, wands, hats, charms, familiars, arena decorations, cosmetics, new game boxes, new minion types, new portal themes, new witch characters, potions (temporary buffs), and consumable "star boosts".
- Pricing curve designed so there's always something to buy and a big goal to save for. Each item has a rarity (common, sweet, shiny, legendary), a lore blurb, and preview. Buy confirmation with a cute animation. A wishlist and a "recently unlocked" shelf.
- Items can be gifted to the characters, who react and have favourites. Familiars are tiny AI companions with their own small brains.
- Earnable only through play: no real money, no timers that pressure me, no loot boxes.
- Dedicated save data for shards, owned items and mastery, with versioned migrations. Cap shard overflow gracefully.

PHASE 18: PROGRESSION AND POLISH
- Witch levels: XP from fights and spells, new slots and abilities at levels, a gentle talent tree of 3 branches per character that matches her personality.
- A "Grimoire of Achievements" for the whole addon (e.g., first prank, 10 wins at Connect 4, defeat a boss without any knockouts).
- Daily and weekly cozy challenges with shard rewards.
- Spectator mode for AI-only battles and games, with a speed toggle and a commentator character.
- Replays and highlights: save the last battle's "best moment" and let me take photos in photo mode with effects.
- Update the main menu with Games, Spellbook, Shop and Portal entries, and update the menu's background characters to occasionally play games or cast tiny spells.
- Accessibility: colourblind-safe elemental icons (shapes as well as colours), full keyboard and touch support, simple one-button battle control, reduced-motion and calm-mode options, and adjustable text size.
- Performance: cap simultaneous minions (around 25) and particles, use object pools, and auto-reduce effects if FPS drops. Test a full portal wave at phone size and fix any slowdowns.
- A balance-simulation script (npm run sim-battles) that runs 1000 AI-only waves at different difficulties and prints win rates, average duration, and shard income, so you can tune the economy with numbers rather than guesswork. Also an npm run check-content script that verifies every spell, item, minion, and game has all required fields, art, sounds, and shop prices.

QUALITY RULES FOR THIS ADD-ON
- Games and magic must work with zero AI connection. AI only adds extra flavour (spell tagging, commentary, banter).
- Every game must have tests for its rules (win detection, illegal moves, draws) before the AI is wired in.
- Never let a character get stuck, trapped, or lose an item permanently. Add a "rescue" fallback that teleports a stuck character or item back to the arena centre.
- No part of this addon is allowed to break old saves.

### Build order decided
Continue the original plan first (phases 9–13: living world, deeper interaction, goals, expression, depth), then the add-on phases 14–18 in order. One commit + 3-line summary per phase.

- Phase 10 ✅ deeper interaction (`interact.js`): `/combine a + b` (59 built-in recipes checked by `npm run check-recipes` → cached → AI `/api/combine` with an `allowed` flag → procedural mash-up "apple balloon"; recipe book `/recipes`), `/give` gifts and characters gifting you things, a nest (3D, instanced twigs) where treasures gather and persist in `save.nest`, `/teach <trick>` (10 tricks, skill grows with practice, fizzles until learned, practised and shown off unprompted, "do a spin", praise → proud), `/teach word`, characters ask you questions (answers become player facts) and request items (wish granted → joy), jealousy when you pet someone else (soothed by a pet), favourite spots and evening-to-nest routines. e2e `p10-interact`.
- Extras ✅ (user, mid-phase): `qa.js` answers questions about the character (17 favourites, 17 about-me topics, "do you like X?"), stable per character, "why?", "me too", asks you back and compares (`npm run check-qa`, 43 phrasings). `uses.js`: characters pick up and use things (30 use kinds: wear, sit, nap, read, play music with friends dancing, water plants that grow, cuddle, ride, kite, bounce, swing, slide, telescope, mirror, magic, camera, open presents, bubbles, stir, paint, lantern, wish, kick, smell, carry), autonomously, when asked ("wear the crown", `/use drum`), or when you drop a thing on them; worn things stay on during other uses. e2e `p10b-uses`. Desktop app: Electron (`desktop/main.mjs`, private `app://` origin so saves persist, `.env` beside the exe for AI), `npm run dist:win` → portable `dist/PocketHollow.exe` (built here from Linux), `scripts/check-desktop.mjs` boots it under xvfb.

- Phase 11 ✅ goals (`goals.js`) + in-game menu (`pocket-menu.js`, user request: buttons instead of typed commands). Diary entries written per character per day from real memories (tone from mood); 20 gentle wishes/quests with check functions (no timers, fade after 20 min with "never mind"), 31 achievements, 15 unlockable cosmetics in `save.unlocks` (used in phase 12), collection book with silhouettes. Menu: toolbar above the chat → bottom sheets: Spawn (categories, search, count, colour, make-anything, tidy), Do (who picker, actions, tricks/teach, words, use/give a thing, weather, adopt), Mix (two inputs + ideas + recipe book), Book (wishes, diary, collection, awards); Games/Style/Shop show a lock until `g.panels[id]` is registered by later phases. All actions go through `g.chat.command`. e2e `p11-menu`.

- Phase 12 ✅ expression (`style.js`): Style panel (registered as `g.panels.style`, so the menu tab unlocks) with per-part colour swatches, 6 eye styles (painted into the face texture, part of its cache key), 8 accessories built in unit-head space and attached to the head (`CharacterModel.setAccessory`, `look.acc`), unlock-gated hat/cloak colours, random + reset (original look kept in `look.base`); characters react (`style_new`, `style_other`). Arena skins moss/garden/snow/candy/pond: ground texture + grass tint + rim glow + per-skin set-dressing (`Renderer.buildSkinExtras`), saved as `save.arenaSkin`. Photo mode: hides UI, friends pose (`photo_pose`), frames/filters/caption, captured right after `drawWorld` in the same task, PNG download + 640px JPEG thumbnail into `pockethollow.photos` (gallery). Adaptive music: `audio.setAdaptive({tempo, density, bright, soft, sparkle, drops})` driven every 4s by moods, weather, night and calm mode, plus day/night tune swap. 3 more awards. e2e `p12-style`.

## ADD-ON 2 (verbatim from the user): MASSIVE SCRIPTED DIALOGUE + FREE LOCAL AI BRAIN
Build after the main phases are stable. Same rules: everything works offline, test with Playwright, commit per phase, 3-line "what to try" after each.

PHASE 19: HUGE DIALOGUE LIBRARY (target: 20,000+ real lines)
Replace "templates" thinking with a full content library. Write every line for real, with no near-duplicates, no padding, and no stopping early. Build in batches and report counts after each batch.
- Reply lines by intent, mood, personality, bond level, time of day, weather and energy (extending the existing dialogue engine). Aim for 150-400 per major intent and 60+ for minor ones.
- Per-character voice packs: each character archetype (shy, bold, goofy, scholarly, grumpy-sweet, dreamy, mischievous, noble, sleepy, chaotic) gets its own 1,500+ lines: catchphrases, verbal tics, favourite words, ways of saying yes/no/thanks/sorry, signature sounds, inner monologue, and speech that changes with bond level.
- Quotes and wisdom: 2,000+ original cozy quotes, proverbs, fortune-cookie lines, "character philosophy" musings and poems (original only, never copied from real works), tagged by theme and mood, plus things characters say unprompted.
- Idle chatter and ambient talk: 3,000+ lines for wandering, napping, watching weather, looking at items, being petted, being ignored, and talking to themselves.
- Reaction banks: item reactions by tag, game reactions (win/loss/draw/gloat/nerves/rematch for every game), spell and prank reactions (casting, fizzling, victim, witness), battle banter (taunts, cheers, rescue, knocked out, revived, boss telegraphs), shop chatter, achievement celebrations, and welcome-back greetings by time away.
- Character-to-character conversations: 500+ short scripted exchanges (2-6 lines each) with slots for names and relationship states: friends, rivals, crushes, teasers, mentors.
- Stories and riddles: 300+ tiny stories and 500+ riddles/jokes, original.
- Data format: JSON files per intent/pack with fields {id, text, tags, mood, personality, bondMin, timeOfDay, weather, slots, weight}. Include a build script that bundles and lazy-loads packs so startup stays fast.
- Quality scripts: npm run check-dialogue to count per category, detect duplicates and near-duplicates (fuzzy similarity), validate slots, flag overly long lines, and fail below targets. Add a profanity/inappropriate filter check. Add a "repetition simulator" that plays 2,000 varied messages and reports the repeat rate and the longest run without a repeat. Read samples yourself and rewrite anything robotic or off-character.
- A debug panel shows which pack and line were chosen and why.

PHASE 20: LOCAL AI ("SMART MODE")
Research the current best free options first (as of today) and choose the best default plus fallbacks. Candidates to evaluate: WebLLM (WebGPU in the browser), Transformers.js with ONNX/WebGPU, wllama or llama.cpp WASM (CPU fallback), and an optional Ollama or llama.cpp local server at localhost. Pick small instruction-tuned models (roughly 0.5B-3B parameters, quantised) with permissive licenses. Report your choices and why before building.
- Smart Mode is opt-in. The settings panel shows the model name, download size, estimated speed, and WebGPU/memory detection. If the device can't handle it, say so kindly and stay on scripted mode. Download with a cute progress bar, cache it (Cache API/IndexedDB), and allow pause/resume and deleting it.
- An AI provider interface with a priority order: Local model → optional Claude API proxy (if a key is set) → scripted engine. One function getReply() returns {text, emotion, action, source}. The engine always falls back instantly if the model errors, times out (e.g., 6 seconds), or the output fails validation.
- Run inference in a Web Worker so the game never freezes. Stream tokens into the speech bubble. Show a "thinking" animation and optionally speak a quick scripted filler line while waiting.
- Prompt construction (keep it tiny to stay fast): short persona card (name, archetype, 5 trait words, voice rules, catchphrases), current mood/stats, the last 4-6 chat turns, 2-4 relevant memories (retrieved by keyword/tag), the current situation (weather, items nearby, who's present), and 3-5 few-shot example lines pulled from that character's scripted voice pack matching the same intent and mood. Output format: one or two short sentences, in character, with an emotion tag and optional action in a strict compact format.
- Validation gate: reject or repair replies that are too long, in the wrong language or format, break character (mention being an AI, a model, or a prompt), claim memories that aren't stored, contain anything inappropriate, or repeat recent lines. Retry once with a lower temperature, then fall back to scripted.
- Hybrid blending: scripted lines handle fast reactions (spawns, game moves, battle callouts, idle chatter). The local model handles free-form conversation, memory-driven replies, and "creative" moments. Scripted lines can also be sent through the model as light "rephrase in this mood" passes if quality allows. Make the ratio adjustable in settings (Scripted only / Mostly scripted / Balanced / Mostly AI).
- Use the model for more than chat when cheap: tagging /spawn and /cast requests, writing diary entries in the character's voice, summarising old memories, and inventing new nicknames and catchphrases. Cache everything and never block gameplay on it.
- Personality development: the model's persona card is updated from the brain stats (traits shift with experience), and good AI-generated lines the player reacts positively to (a heart, a laugh, a reply) can be saved into that character's personal line collection and used later offline. Cap and curate this to avoid drift.
- Safety and cozy rules: keep a hard system prompt for tone, and block violence, adult themes, and personal-data requests. Keep all processing local and say so in the UI. Never send chat data anywhere unless the user has set up the Claude proxy.
- Test: a script runs 200 varied player messages through the local model and prints replies with latency, source, and validation outcomes. Read them and tune the prompts. Measure memory and FPS impact during inference, and degrade gracefully (lower token limit, scripted fallback) if the frame rate drops. Test Smart Mode on and off, and with the model missing, to make sure nothing breaks.

QUALITY RULES FOR THIS ADD-ON
- Without the model downloaded or without WebGPU, the game must behave perfectly using the scripted library.
- The local model must never freeze the UI, block saving, or break old saves.
- Document in the README how to enable Smart Mode, how to switch models, how to run Ollama as an alternative, and how to add dialogue packs. maybe even have a "smart mode" toggle in the main menu.

## Extra requests (user, mid-phase-10)
- Characters must pick up and interact with / use objects (done: `uses.js`).
- Many more replies to questions the player asks (favourite colour etc. must get a fitting answer) (done: `qa.js`; deepened again in phase 19).
- A downloadable .exe so people can play without hassle.
- Remove every mention of "Aetherfall"; the game is called "Pocket Hollow".
- Order: finish phase 10 + these extras → phases 11–13 → 14–18 → 19–20.

## User request after phase 12 (saved verbatim)
"now i also want you to add on maybe a small cute bridge to another circle nearby (this can be unlocked) where a house will be. furniture and garden plots and fountains and other stuff to customize house can be unlocked with star shards.

regarding gaining star shards, player can also earn them by just playing and feeding the characters, playing minigames (winning earns a bit more) and clicking on randomly falling star shards that fall from the sky sometimes onto the ground."

Decision: build this next as "Home island" (before phase 13): star-shard wallet + earning (play, feeding, quests, awards, daily visit, falling shards you tap), an unlockable bridge to a second small island with a house, and a decor catalogue bought with shards (furniture, garden plots that grow, fountains, lamps, fences…), placed by tapping a spot. Minigame payouts plug in when phase 13/14 games land; the full shop of phase 17 builds on this same wallet.

## User follow-ups on the home island (saved verbatim)
- "house and area where house is on needs to be alot bigger. like a house they can walk in and out of, furniture and stuff can be place in and around it etc. on the right track, but implement this"
- "house needs to be a bit bigger still, and doorway looks too small/skinny compared to characters"
- "also, i want this also not only to be a exe for ease of use when people download it for their PC's (as majority of people dont know how to use github or anything related), but I want it also hosted on a website for people that dont want to put it on their pc. is this possible? if so, make it happen. obviously needs to be able to save progress each time the unique user open the webpage from their device."

- Home island ✅ (`shards.js`, `home.js`): star-shard wallet + earning (daily, play time, feeding, wishes, awards, harvests, tappable falling shards a friend may fetch). Bridge (30 ✦) to a big second island (r 1.0) with a walk-in cottage: real walls with a wide doorway (`WALK.house` in world.js: door routing + wall collision), cutaway "peek inside" view (roof + front wall hidden, camera moves in), 20 indoor furniture pieces (wall pieces snap to walls) + 24 garden things, friends sit on seats and sleep in beds on their own (`sitters`/`heading`), paint 5 parts, 10 cottage extras. Camera `setView(x, y, on, zoom)`; speaker push-in is damped while viewing home. Old saves from the small island are migrated (`home.v = 2`). Pools `house_inside`, `furniture_sit`, `bed_sleep`. e2e `p12b-home`.
- Website ✅: `.github/workflows/pocket-hollow-web.yml` deploys `public/` to GitHub Pages (static build flagged with `<meta name="ph-static">`, which skips the AI proxy). Saves are per browser/device in localStorage (persistent storage requested); export/import moves them between devices.
- Phase 13 ✅ depth (`depth.js`, `minigames.js`, pools in `dialogue-data/depth-lines.js`): relationships hook into social.js (friendly contests with win tallies → rivals, squabbles → sulk → make-up, innocent crushes with blushes and glances), 💞 Friends page in the Book; rare events (travelling witch with a gift, meteor shower at night with extra shards, mystery egg that hatches after 3 real days via `onAdopt`), `/event`; 🎮 Games tab: Star Catch (canvas, AI basket tuned by traits/energy, moon crosses the sky instead of a countdown), Memory Cards (spawned/remembered emoji, friend remembers seen cards), Hide & Seek in the hollow (friends hide behind items/popped bushes, giggle hints, no time limit, give-up button); shards for playing, +3 for winning; calm mode = slower walking, rarer events, no squabbles, co-op games. 7 more awards. e2e `p13-depth`.
- Phase 14 ✅ games (`games/rules.js` pure rules + `npm run test-games` 63 tests, `games/ai.js` minimax/alpha-beta tuned by personality, mood, practice and mercy, `games/boards.js` canvas tabletops, `games/shelf.js` Games Shelf + table + records + invites + Game Night, `games/overlay-games.js`, `games/world-games.js`, `games/riddles.js` 345 riddles, pools in `dialogue-data/games-lines.js`): 16 games + 4×4 variant, Play/Watch/Teach modes, drag a box into the arena, undo/hints/tutorial cards/draws, W/L/D records with favourite and nemesis, Game Night round-robin with leaderboard and spectating. The phase-13 minigames moved onto the shelf. e2e `p14-games`.

## User request during phase 15 (saved verbatim)
"I also want these implemented:

New areas
Each could be a new island you reach by building another bridge, like the cottage one.

* Mushroom grove. A dim, glowy island where mushrooms light up when a witch walks past. Sleepy friends nap there in the daytime. At night, friends could forage there for ingredients for 🧪 Mix.
* Starwatch tower. A small observatory. On clear nights friends name constellations, and you could let them name new ones that go into the Book. It's the natural home for the Starseer and for meteor nights.
* Lily pond and dock. Fishing (catch-and-release, with each fish added to the Collection), paper boats, skipping stones and frog chorus nights. Rain makes the pond rise.
* Cloud island. It only drifts in sometimes, so you can't always visit. It could have bouncy clouds, a rainbow slide and a weather machine.
* Secret area. A tiny door in a tree that only opens after a riddle, or a hidden cave behind a waterfall that the Starseer finds.

Objects that create behaviour:

* Easel and paints. Friends make procedural paintings, which you already have the art system for. The paintings can be hung on cottage walls.
* Kite. Only works when there's wind, so it ties into your weather.
* Telescope, journal desk, typewriter. Friends write tiny poems and stories that show up in the Diary.
* Sewing table. Friends make accessories for each other, which links into the Style cosmetics.
* Baking oven. Real recipes with a timer, so things come out burnt, perfect or "creative" depending on the baker's personality.
* Music corner. Instruments friends practise and get better at over days. Later they could give a concert for you.
* Pet beds and bird feeder. These attract critters that move in for good, e.g. a resident frog or a sleepy owl.
* Snow globe, music box, lava lamp. Things for friends to stare at, which fills idle time with something cute.

Idle behaviours:
These would make the world feel alive when you're not interacting:

* Hobbies that level up. Each friend picks one or two (gardening, painting, cooking, music, stargazing, knitting) and visibly improves. Early cakes look lopsided, and after a week they're beautiful.
* Chores they choose. The tidy friend sweeps and the messy friend leaves socks around. Someone waters the garden without being asked. Someone tidies spawned items into a pile.
* Little routines. Morning stretches, a tea break in the afternoon, a group story by the fireplace at night, and checking the mailbox.
* Mailbox. Friends write letters to you and to each other. Postcards arrive from the travelling witch.
* Daydream bubbles. A small thought bubble showing an item they want, which nudges into wishes.
* Collecting habits. One friend hoards shiny things and another collects pressed leaves in a scrapbook you can look at.
* Group activities that start by themselves. Picnics, a campfire with marshmallows, a conga line, a nap pile under a tree on a rainy day.

Progression
These give the unlockables a reason to exist:

* Island level or "hollow cosiness" score. It rises as you place objects and friends are happy, and unlocks areas at set levels so not everything costs shards.
* Friend-specific unlocks. Each witch has her own small storyline that unlocks her personal room or area (the Alchemist's lab, the Hedgewitch's greenhouse).
* Seasonal unlocks. Some objects and areas only appear in certain seasons and stay in the Collection.
* Hidden achievements in the Book. Shown as silhouettes with a hint, like your item Collection."

Decision: finish phase 15 first, then build this as four "World" phases before phase 16 — W1 new islands (mushroom grove, starwatch tower, lily pond + dock, drifting cloud island, secret tree door/waterfall cave), W2 behaviour objects, W3 idle life (hobbies, chores, routines, mailbox, daydreams, collecting, group activities), W4 progression (cosiness level unlocking areas, friend storylines + personal rooms, seasonal unlocks, hidden achievements). Then phases 16–18, then 19–20.

## User request (verbatim): "upload each stage of the repo, but dont ask to continue on from there, i want you to keep making the game until finished.. also add a volume slider."
Decision: commit + push after every phase and carry straight on to the next one without stopping. Volume slider: a quick in-game volume popover beside the corner mute button (music + sound), synced with Settings.
- User (verbatim): "and WASD movement to manually move the camera" → WASD pans the camera focus (alongside Q/E/arrows), added in phase 15.
- User (verbatim): "new islands are unlockable too, not available straight off the bat" → every W1 island starts locked (cosiness level and/or shards, cloud island also needs it to drift in).
- User (verbatim): "ontop of other changes, the bright white halo around the islands needs to be toned down, also furniture is only spawning on the main island not on house island, make it so i can move furniture and objects between islands easily." → fixed in phase 15: softer rim glow, placed decor/furniture lands on the home island when you're there, and things can be carried between islands (drag across the bridge, or a "send to the other island" button).

## User request during phase 15 (verbatim)
"also make a pool of visitors that can visit the island via a portal or airship or variety of other ways of "appearing" or travelling to the island. make about 10 different characters of varying types, each with their own lines and reasons to visit, maybe one is a trader of special items you cant get in the normal shop, one lets you play special minigames, one sells special magic spells and so forth. be creative. for some, lets say player can buy or unlock a airship dock or working portal, then visitors can come every now and then after that. or when certain conditions are met in the game."
Decision: built as world phase W5 "Visitors" right after W1–W4 (it shares the island/unlock systems): ~10 visitor characters with their own arrival style (airship, portal, balloon, boat, burrow, falling star…), lines, wares/minigames/spells; an airship dock and a working portal are unlockable structures that let certain visitors come every now and then, others arrive when conditions are met.
- User (verbatim): "and other witch characters should have their own spawn screen but need to be unlocked or bought. not all instantly accessible straight away for free" → `friends.js` roster in phase 15: each friend (3 witches + 6 familiars) has an arrival screen (live 3D preview on a pedestal, silhouette when locked, lore, arrival style) and unlocks by a play milestone or shards; `/adopt` of a locked friend opens her screen; old saves keep anyone already living there.
- Phase 15 ✅ magic (`magic/spells.js` 156 spells + 112 objects, `magic/effects.js`, `magic/magic.js`, `magic/spellbook.js`, pools in `dialogue-data/magic-lines.js`): mana/focus/6 school affinities, animated casting with runes + per-witch incantations, fizzle/backfire/crit, mastery stars, auto-casting by personality, pranks with reactions + prank wars + make-ups, spell lessons between friends, chat/`/cast` requests (keyword composer, optional AI `/api/spell` cached), spellbook with page turns, locked silhouettes, recent tab, treasures + equip slots shown on the model. Also: volume popover, WASD camera pan, softer island rim glow, decor placeable on either island + move mode that picks things up and re-places them, `/sendhome` `/bringback`, friend roster. e2e `p15-magic`, `p15b-roster`.
- World W1 ✅ islands (`isles/isles.js`): grove, glade, pond, star tower and cloud isles, each bought with shards or earned (cosiness rewards), with bridges, a map, walk routing between islands, stays, and island-specific moments (fishing, stargazing, pond that fills in rain). e2e `w1-isles`.
- World W2 ✅ hobbies: paintings, gardening, music and crafts objects in a 🎨 Hobbies decor tab that friends use on their own. e2e `w2-hobbies`.
- World W3 ✅ idle life (`life/idle.js`): chores, daily routines, mailbox with letters and postcards, daydream bubbles, collections scrapbook, group moments (picnic, campfire, conga, nap pile). e2e `w3-life`.
- World W4 ✅ progression (`life/progress.js`): cosiness score and 10 levels with decor and free-island rewards, seasonal decor, three friend stories that unlock a room each (greenhouse, lab, star loft), hidden awards with hints. e2e `w4-progress`.
- World W5 ✅ visitors (`life/visitors.js`): 11 visitors with their own arrival (airship, portal, burrow, boat, cloud, flutter, walk, balloon, falling star), roles (trader, spells, games, fortunes, parcels, stories, weather jars, lanterns, songs, pies, wishes), lines and conditions. The airship dock (60 ✦, needs the bridge) and portal (80 ✦, after 10 casts) are built; others come when their conditions are met. At most one visitor at a time, first one no sooner than 2.5 min after load, then a 6-minute gap. Visitor book in the menu, `/visitors`, `/invite <id>`. Decision: `/portal` stays reserved for phase 16 battles. e2e `w5-visitors`.
- Phase 16 ✅ portal battles (`battle/gloomlings.js` data: 24 Gloomlings + 4 mini-bosses + 6 bosses, element circle over the six magic schools, 6 families, 4 difficulties, 32 Story Trials, endless waves, Star Keeper boosts; `battle/battle.js` engine; pools in `dialogue-data/battle-lines.js`): 🌀 Portal tab + `/portal`, portal on any edge, witch roles from traits/species (front/support/trick/tinker) with targeting, callouts, combos, learnt weaknesses (per witch in `c.data.battle.known`), heals/shields/revives, traps, turrets, mana retreat, telegraph dodging; Gloomling behaviours (split, erratic, steal, fizz, mimic, sleepy aura, frost, hop, root, blink, snack, mend, dash, muddle, bubble, hat, swarm, knock, shoot, reflect); bosses with phases, telegraphs, stagger windows and finales; KO = dizzy, tap/heal/cushion revive, all-KO ends gently with half shards; item interactions by tag (soft, lamp, mirror, bouncy, big); plain-language orders; hit-stop, shake (reduced motion off), shaped damage numbers, combo counter, adaptive music; `games.busy()` also covers battles; 9 awards; save `save.data.battle`. `battle.speed` multiplier (used by the e2e test, later the spectator speed toggle). e2e `p16-battle`.
- Phase 17 ✅ star market (`life/market.js`, pools in `dialogue-data/market-lines.js`): Nutmeg the squirrel's striped 3D stall at the hollow's front-left edge (tap it, the 🏪 sign on the Shop tab, or `/market`). It has one catalogue over spells, objects, cosmetics, portal themes (6), Gloomling lures (flappy, sneaky, sturdy and zappy families are now locked until bought), star boosts (snack, bubble, bell, jam: taken along in the portal setup and used up at the start), friends, game-table cloths (`games/boards.js` `setCloth`) and decor, including two market-only pieces (Lantern tree and the 750 ✦ Wishing Star, which makes falling shards more frequent). Rarity has a shape as well as a colour (● ♥ ◆ ★). There's a daily rotating stall with Nutmeg's 20%-off pick, a wishlist with an affordable-now note, a recent shelf, a detail preview with lore, and a buy confirm with a stamp and confetti; a friend comments on purchases. Gifts are given via *Your things* or `/gift`, and each friend has a favourite kind and rarity. Familiars got small brains (follow, explore, nap, play chase, zap Gloomlings). Battle shards drop as hopping pieces of different sizes, with rare coloured or rainbow ones, and magnetise to the wallet. The star jar catches overflow past 9999 and pours back. Save `save.data.market` (v2). Wide modals are capped to the viewport on phones. e2e `p17-market`.
- Phase 18 ✅ progression and polish (`life/growth.js`):
  - **Levels:** witch levels 1–20 (XP from casts, poofs, wins and games; +2 mana per level; titles at 5/10/15/20).
  - **Talent tree:** three branches per witch chosen by her trait tags (bold/shy, tidy/messy, playful/serious), four steps each, with a special ability at the top (second wind, team shield, star burst, insight, lucky shards, confetti splash) wired into battle.js through `g.growth` hooks.
  - **Challenges:** 3 daily and 2 weekly cozy challenges with shard rewards and no pressure.
  - **Grimoire of Achievements:** all awards grouped, hidden ones with hints, 13 new add-on awards (first prank, 10 Connect 4 wins…).
  - **Highlights:** the best moment of each fight is auto-snapped and can be kept in the gallery.
  - **Battle help modes:** Star Keeper, one-button Help! (space), or Just watch with Nutmeg commentating; ⏩ speed toggle; commentary while watching board games.
  - **Main menu:** shortcuts row, and menu friends cast tiny spells and play.
  - **Scripts:** `npm run sim-battles` (headless model of battle.js; used to soften Normal/Spicy and boss hp) and `npm run check-content`.
  - **Fixes:** phone top bar is compact; level-up toasts are coalesced.
  - **e2e:** `p18-growth`.
- Phase 19 ✅ dialogue library (`dialogue-src/*.txt` → `npm run build-dialogue` → `public/dialogue-packs/*.json`, lazy-loaded by `dialogue-packs.js`):
  - **Voices:** ten voice packs of 1,500+ lines each; each friend gets an archetype (`archetypeOf`).
  - **Ambient:** 3,870 ambient lines. Petting, being ignored, self-talk, wandering, weather, items, sleep-talk and moments are wired into `main.js` (`petTalk`, `idleIntent`, `onDream`).
  - **Wisdom:** 2,002 lines (proverbs, fortunes, musings, poems, cheer, sayings) with `theme` and `season` tags.
  - **Conversations:** 504 two-friend exchanges played by `social.js` (`script` kind, picked by relationship state).
  - **Stories:** 307, plus 681 riddles and jokes.
  - **Total:** about 31,000 lines across core and packs.
  - **Checks:** `check-dialogue` also checks the packs (targets, duplicates and near-duplicates, slots, long lines, word filter).
  - **Repetition:** `sim-repetition` reports about 4% repeats over 2,000 lines per voice. Fixed a bug where `@` pools never counted as recently used. The window is now 260 templates, plus a 1,400-entry hashed long memory with a soft penalty.
  - **Debug panel:** shows the voice, pack and line.
  - **e2e:** `p19-dialogue`.
- Phase 20 ✅ Smart Mode (opt-in local AI, `public/js/ai/`):
  - **Research and choice:** WebLLM 0.2.89 (WebGPU) with Qwen2.5 1.5B/0.5B and SmolLM2 360M; wllama 4.0 on CPU with Qwen2.5 0.5B GGUF; optional Ollama. Transformers.js was evaluated and not used. See README.
  - **`smart.js`:** state, download/pause/resume/delete, the provider chain (local → Claude proxy → scripted) with a 6 s timeout, one retry at a lower temperature, a streaming bubble and a "hmm…" filler.
    - The blend setting and the FAST/FREE intent split decide when the model answers.
    - Frame-rate guard.
    - Liked lines are kept and reused offline.
    - Background diary, catchphrase, nickname and memory-summary jobs.
  - **`prompt.js`:** persona card plus voice-pack few-shots, about 370 tokens.
  - **`validate.js`:** the validation gate (length, language, format, character breaks, made-up memories, un-cozy content, personal data, repeats).
  - **`engines.js`:** WebLLM worker, wllama, Ollama and a test engine.
  - **UI:** the `smart-ui.js` panel in Settings, plus a main-menu "🧠 Smart Mode" chip and modal.
  - **Debug panel:** source and Smart Mode stats.
  - **Scripts:** `npm run test-smart` (gate cases plus 200 messages: mock/ollama/none) and `npm run vendor-ai`.
  - **e2e:** `p20-smart`. With vendored libraries it also runs the real wllama engine on a tiny random GGUF. Headless has no WebGPU or network to the hosts, so no real model was run in this sandbox. The CPU engine was checked end to end with a tiny GGUF.


## User requests after phase 20 (summarised)
Portal cooldown + themed warning; cooler but not over-the-top spells; select and send one friend; magical UI facelift; friend unlocks moved to their own 👭 Friends tab; a male wizard friend (unlockable); toys used properly instead of kicked; a hunger meter (never fatal, just a bit sad until fed); more varied island borders (trees, signs, waterfalls off the edge); a first-play welcome tour with a chibi guide who points at menus, a short lore line, and a way to skip it.
- Polish pass ✅: `battle.js` cooldown + warning, `magic/spell-visuals.js`, `select.js` (send one friend, `brain.goTo` → `stay`), CSS facelift layer, `pocket-menu.js` Friends tab, wizard (`character-art.js` `HE_SPECIES`, `isHe`), `uses.js` throw/spin/squeeze kinds + `brain.updPlay` hand-off (only `rolls` items get kicked), tummy meters + `feed()` in `main.js`, `rim-decor.js` (seeded, merged vertex-colour rim per island: stones, trees, bushes, mushrooms, fences, signs, lanterns, waterfalls), `tutorial.js` (Lumi SVG guide, `LORE`, 11 steps, Skip, settings toggle + replay). e2e `p21-polish`, `p21-tour`.

## User requests after the polish pass (summarised)
Nicer pond shore; bigger garden plots tended by friends (sometimes shards or Mix ingredients); remove spawned things, feed by tap or drop; friends fish from the dock with a rod (on their own or when asked) + a fishing minigame; New Game must truly start fresh; cooler spell projectiles/effects; an arena island for friendly spell duels (on their own or when told); Nutmeg's market as a rare visitor; an unlockable sky dock where airship guests moor, walk off, mingle with the witches and leave (some guests only come by air, some come before the dock).
- Pond + garden ✅ `rim-decor.js` `buildPondShore`, `home.js` tendTick/tendDone. Items ✅ `item-play.js` action chip, basket, feed-by-drop. Fishing ✅ `isles.js` rod/line/wrapFishTalk, `minigames.js` Pond Fishing. New Game ✅ `save.noLive` + reload (`freshReload`). e2e `p22-items-fish`, `p22-newgame`.
- Spells ✅ `spell-visuals.js`: per-school STYLE (core/satellite textures, wobble, shed particles), hot-core ribbon shader, `follow()` heads for battle `B.proj`, impacts with light shaft + shockwave + school bursts. e2e `p23-spells`.
- Sky dock + visitors ✅ `life/visitors.js`: deck with gangplank (`dockGeo()`), airship with open gondola (+ Marigold at the wheel when ferrying), path walking on/off the deck, roaming + chatting/dancing with friends, new guests Pemberton (souvenir) and Biscuit (tour), Nutmeg (`how: 'cart'` → walk or airship, rare). `life/market.js`: stall only while she's here (`setHere`), catalogue otherwise. e2e `w6-skydock` (and `p17-market`, `w5-visitors` updated).
- Sparkle arena ✅ `isles/isles.js` arena island (parent pond) + `isles/arena.js` duels (gather → countdown → fight → hug), chat/`/duel`/board/autonomous starts, duel lines in `dialogue-data/isle-lines.js`. e2e `p24-arena`.


## Standing rule from the user: OBJECT BEHAVIOUR PHILOSOPHY (summarised; applies to every new object)
Pocket Hollow is not a decoration simulator. Every new item, furniture piece, tool, toy, instrument, structure or
appliance is a real thing in the world. For each one ask: "If this existed, how would a witch interact with it?"
and implement the answer: the animations (purpose-built, never a generic "hold item" or "sit" stand-in), the AI
behaviour and pathfinding to use it, the needs it satisfies, social reactions from nearby witches, visual feedback
and sounds. Objects should create emergent behaviour (a flute attracts listeners, a campfire gathers a group, a bed
becomes someone's favourite spot, a book inspires learning magic). Validation test for every object: what would a
witch do with it, which animations/sounds/AI/needs/social interactions/emergent stories does it need, and would a
player expect it to be usable? If yes, build it. Examples given: bed (walk to, get in, lie down, sleep, dream, wake),
flute (pick up, hold to mouth, play real notes, others listen, happiness, idle practice), skipping rope, chair,
book (read, turn pages, learn), swing (sit, swing at different speeds, social).

## The Guide Witch (user request, replaces the old Lumi tour and hint pills)
A 2D chibi witch (silver hair, violet eyes, big black hat with a violet bow, star wand) that only the player can see.
She poofs in and out (never slides), points at things, tells a skippable bedtime story on a new hollow, nudges only
when the player seems stuck or something new opens, and drips lore that slowly reveals she is Vesper, the hollow's
edge. Full design bible: docs/GUIDE_WITCH.md. Code: public/js/guide/.
- Touch camera ✅ (user: phones need an easy way to move the camera, but no intrusive panel): one finger drags the world like a map (`Renderer.dragPan`, ground stays under the finger), two fingers twist to turn, pinch to zoom and slide to pan; mouse drag still orbits, WASD/QE still work. The Guide Witch's 'look around' nudge teaches the gestures on touch screens. e2e `p25-touchcam`.
- Object behaviour pass 1 ✅ (`poses.js` pose layer on the model + held props, `use-acts.js` behaviours, `public/poses.html` pose sheet / `scripts/pose-sheet.mjs`): bed (real bed model, climbs in, lies under a duvet, zzz + dreams, wakes with a stretch, tired friends seek a bed), book (held open, pages turn, spellbooks teach magic), instruments (flute/recorder/trumpet at the lips, guitar strum, violin bow, drums, keys, shakers, mic; phrases, wrong notes for beginners, practice skill; friends sit and listen, clap), skipping rope (rope loop, hop on the beat, count, trip, personal best, cheering friends take a turn), swing (A-frame with a swinging seat, pumping, a friend pushes), rocking chair/horse (rocks, drowsy), chair (approach, turn, hop up, feet/lean/look/doze, chat with a seated friend). Busy friends no longer drop what they're doing for a new toy. e2e `o1-objects`.
- Attack spells + bigger arena ✅ (user: classic attack spells that look cool, researched from game VFX practice; bigger, good-looking arena). `magic/attacks.js`: 16 battle spells (Fireball, Solar Flare, Wind Slice, Cyclone, Water Wave, Rock Spikes, Great Wave, Lightning Bolt, Thunderstorm, Ice Shards, Arcane Orb, Moon Orb, Star Arrow, Star Meteor, Healing Light, Bubble Shield), one shape language per element, three beats each: wind-up (rune circle + element-flavoured gathering; ground warning ring for spells that land on a spot), travel (thrown / rolls along the ground / strikes a marked spot), impact (white core flash, shockwave, element burst, ground mark, tiny shake; big spells add a light shaft, hit-stop and a soft flash, all off with reduced motion). Coloured layers use normal blending so they read on the pale arena floor; only white cores are additive. Battles: `Battle.fire()` sends thrown bolts, `sweep` (waves/tornado hit everything in a line), `strike` (telegraphed, follows the target until just before landing); wind slice pierces; shields are a 3D bubble dome. Duels: wind-up + spell name, a sparkle meter (hits fill it; full = the school's big spell), Healing Light, Bubble Shield, dodging telegraphs, knock-back, puffball crowd hops. Arena island is now r 1.1 at (-3.75, -2.1): rune floor with duel pads, curb, crystal pillars with bunting, three tiers of stands with puffball spectators, banners, entrance arch, trophy podium, rune halo during duels. Spellbook has a ⚔️ Battle tab with "Show me". New sfx: fire, fireHit, zap, charge2, splash, slice, rumble, freeze, orb, meteor, boom, heal, shieldUp, shieldPop. e2e `m1-attacks` (gallery + battle), `p24-arena`.
- Object behaviour pass 2 ✅ (user: "for all current spawnable items"): every catalogue item now has a purpose-built use (audit in e2e: 0 left on plain carry). `pets.js`: spawned animals are alive (walk/hop/fly/float/swim/creep/scuttle gaits, look about, wander, nap more at night and on beds/cushions, trot to a witch and sit by her, follow, chase rolling toys, nibble food, flee scary things, own voices via `audio.critter`), remember who pets them (`it.fav`). `use-acts2.js` + 40 new USES kinds: pet (cuddle small / pat big), tend plants (seeds sprout), admire finds (shell to the ear, feathers make her sneeze, finds go in the scrapbook), twig, snowball fights, snowman, campfire gathering, sky-gazing / storm shivers, puddle stomping & mud pies, blocks/puzzles, toy trains/rockets/robots, dice/marbles, slinky, gamepad, typing, TV with friends, phone calls, tea parties, tables, bookshelf browsing, tents/houses (goes inside, peeks out), doors, windows, clocks (says the real time) / alarms / hourglasses, basket gathering into a tidy pile, mittens/boots/backpacks, sock puppets, baths, grooming, potions (harmless effects), keys that open chests, compass, trophy, flags (parade), signposts, mailbox letters, bird feeders that bring a bird, dancing skeletons. 20 new poses in `poses.js`, held items via `item.holdZ`, big things get a standing spot beside them. Lines in `dialogue-data/use-lines2.js`. Fix: island tops/arena floor shared one cached material, so the arena rune floor showed on other islands. e2e `o2-everything`.
- Summoning Arena ✅ (user: wizard keeper + summoning circle + creature ladder + witch training, all on the existing Sparkle arena, no new island). `isles/summon.js` (`g.summon`, `/summon [name]`): Professor Bramblewick (wizard model + beard) potters about the arena, introduces himself on the first visit, tap him for the panel. Summoning sequence on the arena floor (halo lowers and spins, runes swirl in, energy gathers, flash, then the creature arrives its own way: climb/shards/descend/grow/vine). Ladder (`TIERS`, endless past Legendary ✦n): Training Slime, Greater Slime, Spore Sprite, Crystal Beetle, Storm Wisp, Moonfang, Moss Guardian, Arcane Mimic, Sunroot Behemoth, Ancient Echo, Legendary Summon, each with its own behaviour (bounce, spores, shell guard, evade, telegraphed leap, slam, copies your last spell, sunbeam, echo, legend). Per-witch arena level/XP/points and stats (hp, pow, def, spd, crit, mast) in `save.data.summon.w`; XP for every try. Zero HP = exhausted: dizzy stars, the Professor reassures, poof home, 60 s recovery nap. Wins: shards, memorabilia shelf, items, cosmetics at milestones, hard-won-victory and Arena Champion stories (memories + toasts). Fans watch from the stands, cheer, get inspired and later train on their own. Lines in `dialogue-data/summon-lines.js`. Boys' faces (`HE_SPECIES`, `look.he`): narrower eyes, straight brows, one catchlight, no lash flicks, less blush. e2e `s1-summon`.
- First rift + Tangle tribes ✅ (user: portal locked until the guide witch messes up early on; she explains; variety of creatures, not just Gloomlings). The portal starts locked (`battle.d.unlocked`; old saves with rounds/trials keep it; e2e saves stay unlocked unless the URL has `&rift`). `battle.riftTick` counts `d.playS`; after ~8 min (with some life in the hollow) or 25 min the Guide Witch's `riftBeat` plays `RIFT_LINES` (guide-lines.js): her twinkle spell snags the Hush, a line `do` calls `battle.riftOpen` (portal + peeking creatures), she explains the Tangle, and the beat's `done` hook calls `riftGo` → RIFT trial (id 0, mixed tribes, cozy, not recorded) through the same portal mesh → `unlock()` registers the Portal tab, then `riftAfter`. No guide: toast + auto start. Five tribes (`TRIBES` in gloomlings.js: gloom, bramble, clock, mist, ember; 19 new minions + Old Bramblebear, Clockwork Tortoise; trials 33–38); tribe families open in Portal Mode once one is met (`market.familyOpen`). Creature guide grouped by tribe. Dev gallery `public/foes.html`. e2e `r1-rift`.
- Bedtime story art ✅ (user: replace the placeholder-looking story pictures). `guide/story-art.js` `StoryPainter`: five painted canvas scenes (sky with the stitched pocket, a wish falling from a sleeping town, folded floating islands, the glowing egg in a mossy nest, the keeper with a lantern by the cottage at dusk). Still layer painted once per scene into an offscreen canvas at device resolution; live layer animates (twinkles, motes, falling wish, egg wobble/crack, chimney smoke); slow storybook camera drift (off with reduced motion); vignette. Falls back to the old SVGs if canvas fails. Dev gallery `public/story.html` (`?t=`, `?only=`).
- Tilted-model fix ✅ (user: the Starwatch tower was lying down). `x.add(part).rotation…` rotates the parent because `add()` returns it; 27 spots now use `x.add(part).children.at(-1)`. Dev gallery `public/models.html?set=decor|visitors`.
- Sky dock discoverability ✅ (user: how do I get the airship? add a button + guide hint). 👭 Friends tab has a 🛩️ Visitors section with a visitor book / sky dock button; Guide Witch beat `sky-dock` (bridge built, no dock, ≥ 60 ✦; `noPrime` so old saves hear it too). e2e `v1-dockhint`.

## User requests (verbatim, summarised): instruments, storage, bigger islands, game-night banner, fourth wall, item models, potions
- Instruments ✅ `audio-instruments.js`: each instrument has its own voice (bowed strings, plucked Karplus-Strong strings, reeds, brass, flutes, piano, mallets, voice formants, drum kit patterns, shakers, bells); `audio.instrument(name, note, {step})` used by uses/use-acts/hobbies/concerts.
- Game-night banner ✅ has a ✕ dismiss button (`games/shelf.js`).
- Item models + actions ✅ `spawn-art2.js` (vegetables, foods, clothes, tools, more instruments), ~75 catalogue entries, cache v2 drops old guesses, `use-acts3.js` (dig, tinker, snip, mop, dress-up) + poses dig/hammer/saw/twirl. `scripts/audit-items.mjs`.
- Pantry + potions ✅ `life/potions.js`: pantry chest (10 ✦) stores forage, harvests and stored items (eat or take out later); five grove forage bushes regrow after 4 min; ingredients can't be /spawned; potion bench (90 ✦) where a witch brews two ingredients into one of 15 prank potions (frog, big head, up-and-oops, tiny, giant, giggles, hiccups, squeak, swap, boing, duck, sneeze, float, sleepy, glow) or a Mystery Muddle; potions go into her own bag (`c.data.potions`), she drinks or throws them on her own; victims react, pay back, friends laugh. Mix panel links to both. e2e `q1-potions`.
- Bigger islands ✅ home island r 1.18 and a bigger cottage (save migration home v3); main island ×1.12 (`MAIN_S` in util.js, `ARENA_LIMIT` follows; bridges, dock, portal ring, traveller entry scaled). The old tree (`life/bigtree.js`) at the back-left rim: tap to shake (petals, rustle, sometimes an apple), friends sit in its shade, rainy nap piles gather under it. e2e `q2-island`.
- Fourth-wall moments ✅ `life/fourthwall.js`: every 5–9 min (rarer in calm mode, never during battles/games/panels) a friend walks up to the glass: throws cake that splats on your screen and slides down (tap to wipe; first time: "i like it so much i tried throwing it to you… but i realise you have no arms. sorry."), taps the glass, waves, fogs it up and draws a heart, sends a paper-plane note (kept in the mailbox), presses a flower into the corner of your screen, or bonks into the screen. Setting "Friends notice you", `/fourthwall [kind|on|off]`. e2e `q3-fourthwall`.

## User request: quieter fourth wall, self-driven witches, and a game that "expands and unlocks progressively"
- Fourth-wall moments are rarer (first one 12–18 min in, then 20–40 min apart; calm mode slower). Witches now run their own errands: foraging, brewing (experimenting with unknown pairs), pantry snacks and stashing finds in the item chest (life/potions.js `startErrand`).
- `c.busyWith` (errand, brew, fourth, tree, duel, summon, battle) stops other systems from pulling a witch away mid-task. Brain.set refuses wander/play/chase/etc while it's set, every `free()` filter skips her, and a sweeper in main.js clears stale tags. This also stops witches running out of duels, summoning fights and portal battles.
- **The Journey (life/journey.js, `g.journey`)**: seven chapters that each open a few tabs or features. `g.journey.has(feature)` gates them.
  - First hellos: Spawn, Do
  - Looking after her: Book, photo, mail
  - Play time: Games, Style, fourth wall, game invites
  - Make it home: Shop, Mix, cosiness
  - Company: Friends, visitors
  - Magic and islands: Magic, island map
  - The Meridian: Portal and the rift, then free play
- Each chapter has 2–3 goals the player would do anyway, a shard reward, and a Guide Witch announcement pointing at the new tab (a toast if she's turned off).
- Locked tabs are hidden, not shown greyed out with 🔒. Newly opened tabs get a NEW tag until first opened. The 🧭 pill (top right) shows progress and opens a journal with how-to hints and "Show me" buttons. In free play it lists ideas instead.
- Old saves that already show progress get everything at once. e2e runs have everything open unless the URL has `&journey` (scenario j1-journey).
- Smart Mode phone freeze fix: `start()` is single-flight with a generation counter, so switching models mid-load throws away the old engine instead of leaving several models in graphics memory. The 1.5B model is refused on phones, and phones default to SmolLM2 360M (or Qwen 0.5B with 6 GB+). On phones the automatic wake-up waits until the game has settled. A `ph-smart-waking` flag skips the automatic wake-up after a load that never finished, and `?nosmart` skips it too. The CPU model uses fewer threads and a smaller context on phones. Test: `node scripts/test-smart-race.mjs`.
- Smart Mode phone freeze, part 2: even one small WebGPU model froze Android Chrome. On phones the model and the game's WebGL share one graphics chip.
  - The WebLLM library now lives only in `ai/webllm-worker.js`, which uses its own message protocol, so the page never parses its 6.8 MB.
  - Phones default to a new CPU model, `smol-360m-cpu` (SmolLM2 360M GGUF via wllama), which never touches the graphics chip.
  - While a WebGPU model loads on a phone, the 3D view pauses (`g.holdRender`) behind a progress note with a cancel button.
  - A WebGL context loss (`ph-gpu` event from render.js) pauses drawing and saves. If a GPU model was involved, it unloads, sets `settings.smartNoGpu` and switches to the CPU model. If the graphics don't come back, it offers a reload.
  - A WebGPU load that never finished on a phone also sets `smartNoGpu`.
  - `scripts/test-smart-race.mjs` covers all of this.
- Smart Mode model cards (user request): each card has a 📱 Phone-safe / 📱 Best for phones or 💻 Computers only tag (`deviceTag` in models.js). On phones `fitFor` greys out and disables every non-CPU model, lists the 📱 ones first, and moves an older GPU choice to `smol-360m-cpu`. A "✨ What does Smart Mode do?" explainer for players sits at the top of the panel (open while Smart Mode is off).
- Fishing fix (user report: friends fished "from other islands into the pond"). `updateFishing` used to cast after 20 s wherever she stood.
  - Now she only casts once she is within 0.06 of her spot and `walkRegion` says 'pond'.
  - While walking she re-routes every 4 s; after 75 s she gives up quietly (`endFishing`).
  - `goFish` tags her `busyWith = 'fish'` (sweeper owner `fish` in main.js), so nothing pulls her away on the walk.
  - `fishSpot(c)` picks the dock end half the time, otherwise a shore spot on the pond's own rim (avoids the dock and the waterfall side), with the bobber out in the water in front of her.
- More friends at once (user request): `HOLLOW_MAX = 8` in friends.js (was 4), used by friends.js, main.js `onAdopt` and pocket-menu.js. Grass pushers in render.js went from 4 to 8.
- Changing who lives here: `friends.sendHome(c)` waves, poofs, and stores her full data in `save.data.roster.away`. `arrive(id)` brings an away friend back as herself, with the same name, memories and bonds (`welcomeBack`).
  - The 👭 Friends tab has a "🏡 Living here now (n/8)" list with a 👋 send home button on each friend. The friend book has a send-home button too, and a "Welcome X back" button.
  - She can't leave mid-activity (`canLeave`), and the last friend always stays. busyWith 'leave' has a sweeper owner.
  - e2e: `f2-friends-fish`.
- Web zip for itch.io and other HTML game sites (user report: the repo's "Download ZIP" showed a blank screen there).
  - Cause: the repository root `index.html` is the unrelated, unbuilt Aetherfall Vite stub (`/src/main.ts`).
  - Fix: `npm run web-zip` (scripts/make-web-zip.mjs, no dependencies) writes `PocketHollow-web.zip` at the repo root. It holds public/ with index.html at the root and `<meta name="ph-static">` added. The zip is committed; rebuild it after changes.
  - Smart Mode vendor library paths in ai/models.js are now resolved from `import.meta.url`, so they work from a sub-folder.
  - Checked: served from /html/12345/ inside an iframe with a plain static server, with zero console errors and zero failed requests on desktop and phone.
- Single-file web build (user report: claudegaming.com showed "The game took too long to start").
  - Cause: the host runs uploads in a sandboxed iframe with an opaque ("null") origin. There, module scripts and fetch() of the game's own files fail CORS. Reproduced locally with `<iframe sandbox="allow-scripts">`.
  - Fix: `npm run web-zip` now transpiles every public/js module, plus three.js, to CommonJS with the TypeScript compiler (local or global `typescript`). It wraps them in a tiny loader to make one classic script, game.js. The dialogue packs are inlined into packs.js (`window.__PH_PACKS`, read first by dialogue-packs.js). index.html loads those two scripts.
  - `import.meta.url` becomes the module's original URL. A computed `import(u)` (the optional AI engines) stays a native import.
  - Verified in a sandboxed iframe (desktop and phone) and a normal one: a new game starts, the witch hatches, all 28 packs load, spawn and chat work.
  - In such sandboxes the browser may block localStorage. save.js then falls back to memory, so progress lasts only for that visit.
  - index.html now shows the real reason when js/main.js fails to load (onerror), instead of only the timeout. The timeout went from 12 s to 20 s with a clearer message.
