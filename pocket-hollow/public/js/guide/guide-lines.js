// Everything the Guide Witch says: the bedtime story, her "beats" (one thing per appearance), and the lore she
// lets slip a crumb at a time. See docs/GUIDE_WITCH.md for the thinking behind when and why.
//
// A beat:
//   id       unique; remembered in the save once shown (unless `repeat`)
//   kind     'hello' | 'stuck' | 'unlock' | 'lore' | 'quirk' (decides cooldowns and which setting silences it)
//   pri      higher wins when several are ready at once
//   when     (g, G) => true when it's relevant right now
//   wait     seconds the condition must hold first (so she never pounces the moment something happens)
//   lines    1–3 short lines: { t, ex (expression), po (pose), at (where), ent (special entrance) }
//            t may be a function (g) => string
//   at       'friend' | 'chat' | 'tummy' | 'shards' | 'tab:<id>' | 'isle:<id>' | 'dock' | 'portal' | 'corner' | 'edge' | 'top' | css selector
//
// Her voice: sweet, curious, a little scatterbrained. Short. Never more than one idea per beat.

const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
const tap = () => (touch() ? 'tap' : 'click');
const friend = (g) => g.world.characters[0]?.name || 'your friend';
const S = (g) => g.save.data.stats || {};
const isleOpen = (g, id) => !!g.isles?.isOpen?.(id) || !!g.save.data.isles?.open?.[id];
const flags = (g) => g.save.data.flags || {};

/** The bedtime story told at the very start of a new hollow. Short on purpose; skippable at any point. */
export const STORY = [
  { scene: 'sky', t: 'Once upon a time, the night sky had a little pocket in it.', ex: 'story' },
  { scene: 'wish', t: 'Whenever somebody made a wish and nobody caught it, the wish fell… and fell… and landed there, very softly.', ex: 'story' },
  { scene: 'isles', t: 'The wishes grew into moss and mushrooms and floating islands. Somebody folded it all up very carefully. Nobody remembers who.', ex: 'thinking' },
  { scene: 'egg', t: 'And sometimes, a wish grows into a friend.', ex: 'happy' },
  { scene: 'you', t: 'Every pocket needs someone to keep it cozy. Oh! That\'s you, I think. Yes. Definitely you. Probably.', ex: 'excited' },
];

/** Lore crumbs, in order. Each one answers a question and leaves another. `gate` decides when it may surface. */
export const LORE = [
  { id: 'l1-eggs', title: 'Why friends hatch from eggs', gate: (g) => g.world.characters.length >= 1 && S(g).pets >= 3,
    lines: [{ t: 'Fun fact! Wishes land here as eggs. That\'s why your friends hatch. Little wrapped-up wishes.', ex: 'excited' }, { t: '…I wonder whose wishes they were, though.', ex: 'thinking' }] },
  { id: 'l2-whose', title: 'Whose wishes?', gate: (g) => g.world.characters.length >= 2,
    lines: [{ t: 'Somebody, somewhere, once wished for a friend exactly like that one. And here she is!', ex: 'happy' }, { t: 'Nobody wished for me, though. I checked. I think I just… was here.', ex: 'confused' }] },
  { id: 'l3-meridian', title: 'The Meridian', gate: (g) => !!g.home?.d?.bridge || isleOpen(g, 'grove') || isleOpen(g, 'pond'),
    lines: [{ t: 'All these islands used to be one big piece. The Meridian, it was called. Or I called it that. Somebody did!', ex: 'story', po: 'read' }, { t: 'Then it went *crack*. Gently. Like a cookie. I don\'t know why yet.', ex: 'concerned' }] },
  { id: 'l4-stitches', title: 'Why magic wobbles', gate: (g) => (g.save.data.magic?.casts || 0) >= 8,
    lines: [{ t: 'Magic is wobbly here because the pocket is stitched together with starlight. Some of the stitches are loose.', ex: 'thinking', po: 'cast' }, { t: 'Who stitched it? Ooh. Good question. Ask me later. I mean, I\'ll ask me later.', ex: 'embarrassed' }] },
  { id: 'l5-dreams', title: 'Islands that dream', gate: (g) => ['grove', 'pond', 'tower', 'cloud', 'arena'].filter((i) => isleOpen(g, i)).length >= 2,
    lines: [{ t: 'Each island remembers a different dream. The grove dreams of rain. The pond dreams of being the sea.', ex: 'story' }, { t: 'I dream of… hm. Do I dream? I\'ve never actually slept.', ex: 'thinking' }] },
  { id: 'l6-shards', title: 'Star shards', gate: (g) => (g.shards?.n || 0) + (S(g).shardsEarned || 0) >= 120,
    lines: [{ t: 'Those star shards you collect? They\'re crumbs of the very first wish. The one that made the pocket.', ex: 'curious' }, { t: 'I can almost remember what it was. It\'s on the tip of my hat.', ex: 'thinking' }] },
  { id: 'l7-visitors', title: 'Nobody else can see her', gate: (g) => Object.keys(g.visitors?.d?.met || {}).length >= 2,
    lines: [{ t: 'Visitors can\'t see me either. I waved at one for ages. Nothing. Rude! Well, not rude. Just… not able to.', ex: 'embarrassed' }, { t: 'Only you can. I wonder why only you.', ex: 'curious' }] },
  { id: 'l8-portals', title: 'Other pockets', gate: (g) => !!g.visitors?.d?.built?.portal || (g.save.data.portals?.opened || 0) >= 1,
    lines: [{ t: 'Portals peek at faraway places. Some of them look an awful lot like other little pockets.', ex: 'curious', po: 'look' }, { t: 'Maybe somebody keeps those cozy too.', ex: 'happy' }] },
  { id: 'l9-sketch', title: 'The sketch in the margin', gate: (g) => (g.save.data.magic?.casts || 0) >= 30 && g.world.characters.length >= 3,
    lines: [{ t: 'I found an old drawing in the margin of a spellbook. A witch with a big hat and a little star wand.', ex: 'surprised', po: 'read' }, { t: 'It looked exactly like me. Who drew me?', ex: 'concerned' }] },
  { id: 'l10-first', title: 'The first witch', gate: (g) => ['grove', 'pond', 'tower', 'cloud', 'arena'].filter((i) => isleOpen(g, i)).length >= 4,
    lines: [{ t: 'The first witch folded the pocket shut so the wishes wouldn\'t blow away. But a pocket needs something to hold its edges.', ex: 'story', po: 'read' }, { t: 'So she… stayed. In the edges. Oh. Ohh. Hmm.', ex: 'surprised' }] },
  { id: 'l11-name', title: 'Her name', gate: (g, G) => G.loreN() >= 10 && g.world.characters.length >= 4,
    lines: [{ t: 'I remembered something! My name. It\'s Vesper. I had it in my pocket the whole time.', ex: 'celebrating', po: 'celebrate' }, { t: 'I didn\'t come to the hollow. I *am* the hollow\'s edge. The part that remembers.', ex: 'story' }, { t: 'And the first wish was for someone to keep it cozy. It was for you. Thank you for coming.', ex: 'encouraging' }],
    after: (g, G) => { G.d.name = 'Vesper'; } },
];

const isNight = (g) => { try { return g.nightness?.() > 0.6 || (g.clockDayT && Math.abs(((g.clockDayT() % 1) + 1) % 1 - 0.0) < 0.18); } catch { return false; } };

/** The beats. Ordered roughly by when they become relevant, but `when` is what really decides. */
export const BEATS = [
  // ---- first meeting (new hollow) --------------------------------------------------------------------
  { id: 'hello', kind: 'hello', pri: 100, when: (g) => g.world.characters.length > 0 && !g.hatch && !!g.save.data.created && (g.save.data.stats.sessions || 0) <= 1, wait: 5,
    lines: [
      { t: 'Oh! Hello! You can see me? …Huh. Nobody else can.', ex: 'surprised', po: 'wave', at: 'corner', ent: 'fall' },
      { t: (g) => `That\'s ${friend(g)}. She just hatched! Try giving her a pat. Everybody likes pats. I think.`, ex: 'happy', po: 'point', at: 'friend' },
    ] },
  // ---- an old save meeting her for the first time ----------------------------------------------------
  { id: 'hello-again', kind: 'hello', pri: 99, when: (g) => g.world.characters.length > 0 && (g.save.data.stats.sessions || 0) > 1, wait: 6,
    lines: [
      { t: 'Oh! You can see me! I\'ve been here the whole time, you know. Sitting on the edges of things.', ex: 'excited', po: 'wave', at: 'corner', ent: 'peek' },
      { t: 'I\'m the guide. Of the hollow. I think. I\'ll pop in now and then. Not too often! Promise.', ex: 'embarrassed', po: 'explain' },
    ] },
  // ---- stuck: only when the player hasn't found the thing on their own -----------------------------
  { id: 'stuck-pat', kind: 'stuck', pri: 60, when: (g, G) => G.seen('hello') && (S(g).pets || 0) === 0 && G.since('hello') > 25, wait: 3,
    lines: [{ t: () => `Psst. ${tap()[0].toUpperCase() + tap().slice(1)} her! Right on the head. She won\'t mind.`, ex: 'mischievous', po: 'point', at: 'friend' }] },
  { id: 'stuck-chat', kind: 'stuck', pri: 58, when: (g, G) => (S(g).pets || 0) > 0 && (S(g).messages || 0) === 0 && G.playT > 70, wait: 5,
    lines: [{ t: 'You can talk to her, you know. Type down here. She understands more than you\'d think!', ex: 'encouraging', po: 'point', at: 'chat' }] },
  { id: 'stuck-spawn', kind: 'stuck', pri: 56, when: (g, G) => (S(g).messages || 0) > 0 && (S(g).itemsSpawned || 0) === 0 && G.playT > 150, wait: 5,
    lines: [{ t: 'Ooh, the 🎁 button makes things appear. Apples, hats, a rubber duck… I once made a teapot by accident.', ex: 'excited', po: 'point', at: 'tab:spawn' }] },
  { id: 'stuck-drag', kind: 'stuck', pri: 50, when: (g, G) => (S(g).itemsSpawned || 0) > 0 && !flags(g).dragged && G.playT > 240, wait: 6,
    lines: [{ t: () => `You can pick things up! ${touch() ? 'Press and drag' : 'Drag'} them. Throw them, even. Gently. Mostly gently.`, ex: 'mischievous', po: 'cast', at: 'corner' }] },
  { id: 'stuck-look', kind: 'stuck', pri: 30, when: (g, G) => G.playT > (touch() ? 150 : 420) && Math.abs(g.renderer.orbit?.yaw || 0) < 5 && Math.hypot(g.renderer.orbit?.tpx || 0, g.renderer.orbit?.tpy || 0) < 0.05, wait: 8,
    lines: [{ t: () => touch() ? 'Slide one finger to wander about. Twist two fingers to spin the hollow round, pinch to zoom! A bit dizzy-making. In a nice way.' : 'Drag the sky to spin the hollow round. Scroll to zoom! It\'s a bit dizzy-making. In a nice way.', ex: 'happy', po: 'pointUp', at: 'top' }] },
  // ---- something became relevant ------------------------------------------------------------------
  { id: 'hungry', kind: 'unlock', pri: 70, when: (g) => g.world.characters.some((c) => (c.brain?.s?.hunger || 0) > 70), wait: 4,
    lines: [{ t: 'See that little glowing tummy? Somebody\'s peckish. Tap it for a snack. Nobody ever gets hurt here, but hungry is sad.', ex: 'concerned', po: 'point', at: 'tummy' }] },
  { id: 'shards', kind: 'unlock', pri: 40, when: (g) => (g.shards?.n || 0) >= 15, wait: 6,
    lines: [{ t: '✦ Star shards! You get them just for playing. They fall from the sky too, if you look up. Shiny, aren\'t they?', ex: 'excited', po: 'point', at: 'shards' }] },
  { id: 'friend2', kind: 'unlock', pri: 45, when: (g, G) => (g.journey?.has?.('tab:friends') ?? true) && g.world.characters.length === 1 && (g.shards?.n || 0) >= 40 && G.playT > 360, wait: 10,
    lines: [{ t: 'The hollow has room for more friends, you know. Have a peek in 👭 Friends. No rush! Friends are patient.', ex: 'encouraging', po: 'point', at: 'tab:friends' }] },
  // the sky dock: easy to miss, so she mentions it once the bridge is up and there are shards for it (old saves too: noPrime)
  { id: 'sky-dock', kind: 'unlock', pri: 44, noPrime: true, when: (g, G) => (g.journey?.has?.('tab:friends') ?? true) && !!g.home?.d?.bridge && !g.visitors?.d?.built?.dock && (g.shards?.n || 0) >= 60 && G.playT > 120, wait: 8,
    lines: [
      { t: 'Psst. The front edge of the hollow is just begging for a sky dock. Airships float right past without one! Such a shame.', ex: 'curious', po: 'point', at: 'dock' },
      { t: 'Have a look in 👭 Friends, under Visitors. Then wait and watch the sky… travellers bring the oddest things.', ex: 'excited', po: 'point', at: 'tab:friends' },
    ] },
  { id: 'two-friends', kind: 'unlock', pri: 52, when: (g) => g.world.characters.length >= 2, wait: 8,
    lines: [{ t: 'Two friends! They\'ll play together now, even when you\'re not looking. Especially when you\'re not looking.', ex: 'mischievous', po: 'celebrate', at: 'corner', ent: 'pop' }] },
  { id: 'bridge', kind: 'unlock', pri: 55, when: (g) => !!g.home?.d?.bridge, wait: 3,
    lines: [{ t: 'A bridge! Ooh, where does it go? Oh, I know where it goes. I just like asking.', ex: 'excited', po: 'look', at: 'corner', ent: 'portal' }] },
  { id: 'isle', kind: 'unlock', pri: 54, when: (g) => ['grove', 'pond', 'tower', 'cloud'].some((i) => isleOpen(g, i)), wait: 4,
    lines: [{ t: 'A new island! Your friends will wander over by themselves. Or tap one and send her, if she\'s being shy.', ex: 'celebrating', po: 'celebrate', at: 'isle:any', ent: 'island' }] },
  { id: 'magic', kind: 'unlock', pri: 48, when: (g) => (g.save.data.magic?.casts || 0) >= 1, wait: 4,
    lines: [{ t: 'Was that a spell?! Ooh. The 🪄 Magic tab has a whole spellbook. Some pages are still blank. Spooky! Nice spooky.', ex: 'excited', po: 'cast', at: 'tab:magic', ent: 'book' }] },
  { id: 'games', kind: 'unlock', pri: 46, when: (g, G) => (g.journey?.has?.('tab:games') ?? true) && G.playT > 600 && !(S(g).gamesPlayed > 0) && !(g.save.data.games?.played > 0), wait: 10,
    lines: [{ t: 'Your friends love games. The 🎮 shelf has lots. I\'m very good at hide and seek. Nobody can see me, so.', ex: 'mischievous', po: 'point', at: 'tab:games' }] },
  { id: 'dock', kind: 'unlock', pri: 50, when: (g) => !!g.visitors?.d?.built?.dock, wait: 4,
    lines: [{ t: 'A sky dock! Airships might stop by now. Some travellers only come by air, you know. Fancy ones.', ex: 'excited', po: 'point', at: 'dock' }] },
  { id: 'visitor', kind: 'unlock', pri: 44, when: (g) => !!g.visitors?.cur && g.visitors.cur.phase === 'stay', wait: 3,
    lines: [{ t: 'A visitor! Say hi. They can\'t see me. I\'ll just… wave anyway.', ex: 'happy', po: 'wave', at: 'corner', ent: 'peek' }] },
  { id: 'portal', kind: 'unlock', pri: 44, when: (g) => !!g.visitors?.d?.built?.portal, wait: 4,
    lines: [{ t: 'A star portal! It opens to faraway places. Sometimes it opens by itself. Don\'t worry, it always knocks first.', ex: 'curious', po: 'look', at: 'portal', ent: 'portal' }] },
  { id: 'arena', kind: 'unlock', pri: 43, when: (g) => isleOpen(g, 'arena'), wait: 4,
    lines: [{ t: 'The Sparkle arena! Friendly duels only. Nobody gets hurt. Somebody gets very dizzy, usually.', ex: 'determined', po: 'wandUp', at: 'isle:arena', ent: 'island' }] },
  { id: 'rain', kind: 'unlock', pri: 20, when: (g) => g.weather?.kind === 'rain' || g.weather === 'rain' || g.weatherNow?.() === 'rain', wait: 15,
    lines: [{ t: 'Rain! Your friends might go looking for puddles. I can\'t get wet. I\'ve tried.', ex: 'curious', po: 'pointUp', at: 'top' }] },
  // ---- quirks: no lesson, just her. Rare. ---------------------------------------------------------
  { id: 'q-moss', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 900, lines: [{ t: 'Did you know moss is soft on purpose? Well. I assume it\'s on purpose.', ex: 'thinking', po: 'think', at: 'edge' }] },
  { id: 'q-where', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 900, lines: [{ t: 'I came to tell you something important. …It\'ll come back to me. Hi, though!', ex: 'confused', po: 'confused', at: 'edge' }] },
  { id: 'q-hat', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 900, lines: [{ t: 'My hat is bigger on the inside. I keep things in there. I don\'t know what. I\'ve never looked.', ex: 'mischievous', po: 'proud', at: 'hang' }] },
  { id: 'q-friend', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 900 && g.world.characters.length > 0, lines: [{ t: (g) => `${friend(g)} is doing so well. Don\'t tell her I said that. She can\'t hear me anyway.`, ex: 'happy', po: 'look', at: 'friend' }] },
  { id: 'q-night', kind: 'quirk', repeat: true, pri: 6, when: (g, G) => G.playT > 600 && isNight(g), lines: [{ t: 'The stars are out! I\'m fairly sure I\'ve counted them all. Except that one. And that one.', ex: 'sleepy', po: 'pointUp', at: 'top' }] },
  { id: 'q-fact', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 1200, lines: [{ t: 'Magic fact: spells cast on a Tuesday sparkle 4% more. I made that up. But maybe!', ex: 'mischievous', po: 'cast', at: 'edge' }] },
  { id: 'q-thanks', kind: 'quirk', repeat: true, pri: 5, when: (g, G) => G.playT > 1500, lines: [{ t: 'Where was I? Oh! Right. You\'re doing lovely. That was it. Bye!', ex: 'encouraging', po: 'wave', at: 'corner' }] },
];

// ---- the first rift ----------------------------------------------------------------------------------------
// The lore: the pocket is wrapped in the Hush, a soft blanket of night woven from starlight. Outside it is the
// Tangle: where lost things and left-over wishes drift (odd socks, wound-down toys, half-finished birthday wishes,
// the last puff of a dandelion). Out there they slowly grow into little creatures: Gloomlings, Bramblings, Clockwork
// Critters, Mistfolk and Embers. They're not bad! Just noisy and grabby, and they knot up the hollow's magic
// (flowers droop, spells fizzle). A bop of magic untangles them, and they poof home as confetti, shaking loose a
// few star shards. Her spell pulled a thread of the Hush loose, and she can't quite sew it shut, so now and then
// the portal wobbles open again. Shown once, triggered by battle.riftTick (about 8–25 minutes in).
export const RIFT_LINES = [
  { t: 'Ooh, perfect timing! I\'ve been practising a spell to make the stars twinkle brighter. For everyone! Watch this!', ex: 'excited', po: 'wandUp', at: 'corner', ent: 'poof' },
  { t: 'Twinkle, twinkle, extra sparkle… and a little SWISH—', ex: 'determined', po: 'cast' },
  { t: '…oh. Oh no. That wasn\'t a twinkle. That was a *rip*.', ex: 'surprised', po: 'look', do: (g) => g.battle?.riftOpen(['back', 'left', 'right'][Math.floor(Math.random() * 3)]) },
  { t: 'See, our pocket is wrapped in the Hush: a soft blanket of night that keeps everything cozy and quiet. My wand snagged a thread of it. And pulled.', ex: 'embarrassed', po: 'explain', at: 'corner' },
  { t: 'Outside the Hush is the Tangle. Lost socks, wound-down toys, unfinished wishes… they drift there and grow into little creatures.', ex: 'story', po: 'read' },
  { t: 'Gloomlings, Bramblings, Clockwork Critters, Mistfolk, Embers… They\'re not mean! Just noisy and grabby. And they knot up our magic: flowers droop, spells fizzle.', ex: 'concerned', po: 'explain' },
  { t: (g) => `So we shoo them home! A bop of magic untangles them and they poof back as confetti. ${friend(g)} can do it. Ready? Here they come!`, ex: 'determined', po: 'point', at: 'rift' },
];
export const RIFT_AFTER = (won) => [
  { t: won ? 'You did it! All tucked back in the Tangle. And look, they shook loose some star shards. Funny little things.' : 'Phew. They got sleepy and wandered home by themselves. That counts! Mostly!', ex: won ? 'celebrating' : 'embarrassed', po: won ? 'celebrate' : 'think', at: 'corner', ent: 'poof' },
  { t: 'Bad news: I can\'t quite sew that thread shut. So the portal will wobble open now and then. Sorry!', ex: 'embarrassed', po: 'explain' },
  { t: 'Good news: you can open it yourself too, whenever you feel brave. It\'s in the Portal tab. Different creatures every time!', ex: 'excited', po: 'point', at: 'tab:portal' },
];
