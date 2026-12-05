# The Guide Witch: design bible

> Code: `public/js/guide/` — `witch-art.js` (the 2D art, expressions, poses), `guide.js` (the director, placement,
> poof effects, bedtime story, notebook), `guide-lines.js` (every line she says, the beats and the lore).
> She replaces the old "Lumi" welcome tour and the hint pills.

She is the only flat, hand-drawn thing in a 3D world. She lives *on* the screen: in its corners, on its buttons, on
the edge of the glass. Only the player can see her. Nobody in the hollow ever reacts to her, and she has noticed.

The goal: whenever she appears, the player thinks *"oh, there she is again"*, never *"a tutorial window opened"*.

---

## 1. Personality guide

**Core:** sweet, cheerful, curious, a little scatterbrained, and genuinely delighted by small things. She knows a
lot; she just doesn't always know *why* she knows it.

| Trait | How it shows in a line |
|---|---|
| Sweet | Always kind about the player and the friends. Never scolds. "You're doing lovely." |
| Curious | Ends on a question surprisingly often. "I wonder why only you." |
| Easily distracted | Starts on one thing, swerves. "Fun fact! …Where was I?" |
| Forgetful | Openly loses the thread. "I came to tell you something important. It'll come back to me." |
| Thinks out loud | Corrects herself mid-sentence. "Or maybe they're not. No, wait, they definitely are." |
| Loves magical detail | Odd facts, some made up and admitted. "Spells cast on a Tuesday sparkle 4% more. I made that up." |
| Knowledgeable underneath | The actual tip is always correct and always in the line. The ditziness is garnish, never in the way. |

**Rules of voice**
- One idea per appearance. One or two short sentences per line. Three lines at most.
- The useful part comes first, the wobble second: *"Tap the 🎁 button. I once made a teapot by accident."*
- Never sarcastic, never mean, never anxious about the player. She can be anxious about herself (gently).
- Never says "tutorial", "mechanic", "button press", "UI". She says "this little thing here".
- She can't touch the world. She can't get wet. Nobody hears her. She finds this funny more than sad, until late.

## 2. Expression sheet (all implemented: `EXPRESSIONS` in witch-art.js)

Each expression = eye set + brows + mouth + optional extras (floating marks around her head).

| Expression | Eyes | Brows | Mouth | Extras | Used when |
|---|---|---|---|---|---|
| neutral | open | neutral | small smile | – | default, explaining |
| happy | ^ ^ | neutral | open grin with fang | – | greetings, good news |
| excited | sparkle-star highlights | raised | grin | sparkles | discoveries, unlocks |
| curious | glance sideways | one raised | small "o" | ? | wondering about lore |
| thinking | looking up | one raised | "hmph" | thought dots | recalling things |
| proud | ^ ^ | raised | smile | sparkles | the player did well |
| mischievous | wink | angled in | :3 | – | jokes, "throw it, gently" |
| confused | one open, one squint | worried | wobbly | ?, sweat drop | forgot what she came for |
| embarrassed | ^ ^ | worried | wobbly | blush lines, sweat | admitting she's wrong |
| surprised | wide round | raised | "o" | ! | first meeting, revelations |
| concerned | open | worried | small frown | – | hungry friends, the "crack" |
| sleepy | half-lidded | neutral | small | Zz | night quirks |
| celebrating | ^ ^ | raised | grin | sparkles + celebration poof | big unlocks |
| encouraging | open | raised | smile | heart | nudges when stuck |
| determined | narrowed | angled in | "hmph" | – | the arena |
| storytelling | gently closed | neutral | smile | ♪ | bedtime story, lore |

## 3. Pose sheet (implemented: `POSES` in witch-art.js)

Poses set the wand arm, the free arm, the legs, head tilt and props. Pointing poses aim the **star wand** at the real
on-screen target every frame, and she flips to face it.

| Pose | What it is |
|---|---|
| idle | wand low, other hand at her side |
| wave | free hand waving (animated) — hellos and goodbyes |
| point | wand aimed at the target (friend, button, island, dock…) |
| pointLeft / pointRight / pointUp / pointDown | fixed directions when there's no live target |
| wandUp | wand raised high, star glowing |
| cast | wand swirling (animated), glow pulses fast |
| explain | open palm bobbing outward (animated) |
| think | hand to chin |
| read | floating spellbook in front of her, glowing pages |
| look | head tilted toward the thing, wand loosely aimed |
| celebrate | both arms up, hopping (animated) |
| float | legs dangling and kicking, bigger bob |
| sit | legs folded and swinging — perched on a button row / panel |
| lean | body tilted against something |
| peek | only her top half shows, tilted in from a screen edge |
| hang | upside down from the top of the screen, legs dangling |
| confused | hand on head, head tilted |
| proud | wand down, chin up |
| story | sitting, book open (bedtime story / lore) |
| shrug | both hands out |

**Invented extras:** *hang* (upside down from the top bar), *peek* (leaning in from the edge of the glass), *sit*
(perched on the bottom button row on phones).

## 4. Animation recommendations (and what's built)

Everything is procedural (SVG parts + CSS + a canvas particle layer), so there are no sprite sheets to keep in sync.
The table maps the frame requirements to the implemented equivalents.

| Animation | Requirement | Implementation |
|---|---|---|
| Idle | 4–8 frames | continuous float/breathe bob + gentle head sway (`gw-float`, `gw-tilt`) |
| Blink | 2–3 frames | half → closed → half → open over 0.16 s, every 2–6 s, sometimes a double blink |
| Talk | 3–5 mouth positions | 5 mouth frames (open, small, o, open, smile) cycling ~9×/s while text types |
| Float | 4–8 frames | `gw-float` plus legs kicking alternately when dangling |
| Wave | – | free arm swings −60°…−105° |
| Point | – | wand arm rotates to the live angle of the target, eased with a springy curve |
| Poof In | 6–10 frames | glint → puff → smoke swells → stars/moons/hearts → she pops out (scale 0.2→1.14→0.95→1, flash) → idle. ~0.65 s |
| Poof Out | 6–10 frames | goodbye wave (0.38 s) → smoke ring → squash, brighten, shrink and blur → sparkles drift up → smoke fades. ~0.8 s |
| Teleport | – | quick poof-out + dissolve, then poof-in at the new spot (no wave). ~0.75 s |
| Surprise poof | – | the "fall" entrance: drops from above with a falling-star trail and lands in a poof with a squash |
| Celebration poof | 6–12 frames | bigger burst of stars, hearts and moons; she hops with both arms up |
| Spellcasting | 8–12 frames | wand swirl loop + fast glow pulse |
| Rare surprises | – | double blinks, random special entrances (~14% of plain visits) |

**Particle set** (canvas, `PoofFx`): sparkles (4-point), stars (5-point), tiny moons, hearts, magical dust, wand
glitter, soft lilac smoke puffs, the opening glint, star-shaped portals, sparkle columns.

**Sound** (all soft, built from the game's synth): poof-in = a low "pff" puff + twinkly sparkle bells; poof-out =
puff + a single chime; story page turns; a tiny giggle when she peeks. Nothing loud; nothing that startles.

**Reduced motion:** she fades in/out with a tiny puff, no falls or hops; text appears instantly.

## 5. Tutorial philosophy

There is no tutorial. There is a friend who sometimes says something.

- **Discovery first.** Every nudge waits to see whether the player finds the thing alone. If they do, she never
  mentions it (the "stuck" beats check the actual stats: pets, messages, things spawned, dragging, camera turned).
- **One idea per visit.** Seconds, not minutes. Tap to hurry her; she leaves on her own.
- **Relevance, not order.** A beat fires when it *becomes relevant* (a tummy glows, a bridge is built, an island
  opens), not at step 7 of a script.
- **Mystery is a feature.** Some things are deliberately never explained (see §9).

## 6. Progressive learning strategy

| Stage | Roughly when | What she might cover (only if needed) |
|---|---|---|
| First minute | right after the first hatch | that she exists; that your friend likes pats |
| Settling in | 1–5 min | talking in the chat; the 🎁 Spawn tab; picking things up |
| Daily life | 5–15 min | tummies (when one first glows); star shards (when you have 15); turning the camera |
| Growing | after ~6 min with shards | that more friends can come (👭 Friends) |
| Expanding | as they happen | the bridge, each new island, the first spell, games, the sky dock, visitors, portals, the arena |
| Long tail | every few play sessions | a lore crumb, or a rare quirk |

## 7. Screen placement rules

She picks the most readable, most charming spot each time (`Guide.spot()`):

1. **Pointing at something in the world** (a friend, an island, the dock): she hovers beside it on the side with
   more room, aims her wand, and her bubble goes on the side that *doesn't* cover the thing.
2. **A button at the bottom:** she stands on the button row, off to one side, pointing at it.
3. **The chat bar:** she floats beside it (desktop) or perches on the button row above it (phone).
4. **Nothing to point at:** the right-middle of the screen (clear of the HUD), or peeking in from a screen edge, or
   hanging upside down from the top for sky-related remarks.
5. She never covers the thing she's talking about, never covers the chat input, and is always fully inside the
   screen unless she's deliberately peeking.
6. She stays put while talking. If the next line is about something elsewhere, she **teleports** (poof out, poof
   in). She never slides across the screen.

## 8. Trigger conditions (all in `BEATS`)

| Kind | Fires when | Cooldown | Silenced by |
|---|---|---|---|
| hello | first hatch (new hollow) or first session with the new guide (old saves) | none | "Guide witch" off |
| stuck | a basic thing still hasn't been discovered after a generous wait | ≥45 s after any visit | "Her little nudges" off |
| unlock | something new just became relevant (and wasn't already true when the save loaded) | ≥25 s after any visit | "Her little nudges" off |
| lore | the next crumb's gate is met | ≥5 min since the last lore (7 in calm mode), ≥90 s since any visit | "Guide witch" off |
| quirk | long quiet stretches | ≥12 min since any visit (20 in calm), max 3 per session, 2% roll per check | "Guide witch" off |

Every condition must hold for its `wait` time first, so she never pounces the instant something happens.

`/guide` calls her over (she tells the next ready lore crumb, or says something silly). `/notebook` lists all lore
she has told. Both are also reachable in Settings.

## 9. Things that should never be explained immediately

- What the star shards really are (lore #6, much later).
- Why the islands float, and why they're separate (lore #3, after the first bridge).
- Why magic sometimes wobbles or fizzles (lore #4, after several spells).
- Who she is, why only the player sees her, why she's flat (the whole arc; never stated outright until the end).
- What portals lead to (lore #8 only hints).
- Visitors' backstories (they tell their own).
- Friend personalities and memories (discovered by talking).
- Secret islands and hidden spells (never mentioned at all).
- Exact numbers: hunger rates, shard prices, XP. She speaks in feelings, not stats.

## 10. Story introduction sequence (implemented: `STORY`)

A five-page storybook that opens a brand-new hollow, before the first egg hatches. Skippable on every page
(Skip, Escape). Tap anywhere to hurry the words. About 30 seconds if you read every page.

1. *Once upon a time, the night sky had a little pocket in it.* (stars, a dotted pocket shape)
2. *Whenever somebody made a wish and nobody caught it, the wish fell… and landed there, very softly.* (a falling star)
3. *The wishes grew into moss and mushrooms and floating islands. Somebody folded it all up very carefully. Nobody
   remembers who.* (three floating islands) ← the first hook
4. *And sometimes, a wish grows into a friend.* (a glowing egg)
5. *Every pocket needs someone to keep it cozy. Oh! That's you, I think. Yes. Definitely you. Probably.* (a tiny
   keeper on the island) ← her voice breaks through the narration

Then she poofs off the page, the egg hatches, and a few seconds later she *falls* in: "Oh! Hello! You can see me?
…Huh. Nobody else can." Her name tag reads **???**.

## 11. Pocket Hollow lore roadmap (implemented: `LORE`, told in order)

Each crumb answers one question and opens another.

| # | Gate | Answers | Opens |
|---|---|---|---|
| 1 | a few pats | why friends hatch from eggs (wishes land as eggs) | whose wishes? |
| 2 | second friend | somebody wished for exactly that friend | nobody wished for *her* |
| 3 | first bridge or island | the islands were once one: the Meridian | why did it crack? |
| 4 | 8 spells cast | magic wobbles because the pocket is stitched with starlight | who stitched it? |
| 5 | two islands open | each island dreams a different dream | does she dream? she's never slept |
| 6 | ~120 shards earned | shards are crumbs of the very first wish | what was the first wish? |
| 7 | met two visitors | visitors can't see her either | why only the player? |
| 8 | portal built | portals show other pockets | are there other keepers? |
| 9 | 30 spells, 3 friends | a sketch in a spellbook margin looks exactly like her | who drew her? |
| 10 | four islands open | the first witch stayed in the pocket's edges to hold it shut | …is that her? |
| 11 | all of the above, 4 friends | her name is **Vesper**; she *is* the hollow's edge, the part that remembers; the first wish was for someone to keep it cozy, and it was for the player | (the end, and a thank-you) |

After #11 her name tag changes from **Guide Witch** to **Vesper**, and the notebook becomes *Vesper's notebook*.

## 12. Example dialogue across the game

- **First meeting:** "Oh! Hello! You can see me? …Huh. Nobody else can."
- **Pointing at the new friend:** "That's Wren. She just hatched! Try giving her a pat. Everybody likes pats. I think."
- **Stuck on chatting:** "You can talk to her, you know. Type down here. She understands more than you'd think!"
- **Spawn:** "Ooh, the 🎁 button makes things appear. Apples, hats, a rubber duck… I once made a teapot by accident."
- **Hungry:** "See that little glowing tummy? Somebody's peckish. Tap it for a snack. Nobody ever gets hurt here, but hungry is sad."
- **Bridge:** "A bridge! Ooh, where does it go? Oh, I know where it goes. I just like asking."
- **Sky dock:** "A sky dock! Airships might stop by now. Some travellers only come by air, you know. Fancy ones."
- **Arena:** "The Sparkle arena! Friendly duels only. Nobody gets hurt. Somebody gets very dizzy, usually."
- **Quirk:** "My hat is bigger on the inside. I keep things in there. I don't know what. I've never looked."
- **Quirk:** "I came to tell you something important. …It'll come back to me. Hi, though!"
- **Late lore:** "I found an old drawing in the margin of a spellbook. A witch with a big hat and a little star wand. It looked exactly like me. Who drew me?"
- **Finale:** "I remembered something! My name. It's Vesper. I had it in my pocket the whole time."

## 13. Long-term mystery arc: who is she?

- **Act 1 (the oddity):** a cheerful, forgetful guide nobody else can see. Name: ???. Played for charm.
- **Act 2 (the cracks):** she has never slept; visitors can't see her; nobody wished for her; she knows the
  Meridian's name without knowing how. The player starts to wonder.
- **Act 3 (the drawing):** a sketch of her in an old spellbook margin. She was *drawn*. That's why she's flat.
- **Act 4 (the edges):** the first witch folded the pocket shut and stayed in its edges to hold it. She realises it
  mid-sentence and goes quiet.
- **Resolution:** her name, Vesper (the evening star), comes back. She isn't a visitor to the hollow: she is its
  edge, the part that remembers. The very first wish, the one the star shards are made of, was for someone to keep
  the hollow cozy, and that wish was answered by the player. She thanks them.

Nothing about this is ever explained in a menu. It exists only in what she lets slip and in her notebook.

## 14. When she stays silent

- Any menu, modal, shop, spellbook or storybook is open.
- A minigame, a battle, an arena duel, or a story trial is running.
- The player is typing in the chat.
- Photo mode.
- While something is being dragged.
- Hatching, the bedtime story itself, scene transitions, and an airship or visitor arriving or leaving.
- If any of these start while she's talking, she poofs away politely mid-sentence.
- Never more than one visit at a time, and never back-to-back: every kind has its own cooldown.
- With "Her little nudges" off she never gives hints; with "Guide witch" off she never appears at all.
- She doesn't comment on things the player has clearly already figured out.
