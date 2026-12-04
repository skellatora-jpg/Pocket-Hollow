// Phase 15: spell data. Every spell is effect + modifier + element (+ a target the effect implies),
// so new spells are one line, and /cast can compose new ones from words.
// Row format: Name|school|effect|modifier|element|mana cost|lore

export const SCHOOLS = {
  sparkle: { name: 'Sparkle', icon: '✨', shape: '◆', col: '#ffe39b', desc: 'Light and charm. Glows, hearts, rainbows and fairy lights.' },
  mischief: { name: 'Mischief', icon: '🎭', shape: '▲', col: '#ffb3c7', desc: 'Harmless pranks. Tiny hats, giggles, hiccups and wobbles.' },
  nature: { name: 'Nature', icon: '🌿', shape: '●', col: '#9fe3c8', desc: 'Plants and weather. Flowers, rain, snow and breezes.' },
  tinker: { name: 'Tinker', icon: '⚙️', shape: '■', col: '#ffc3a0', desc: 'Objects and movement. Float, shrink, grow, juggle, build.' },
  dream: { name: 'Dream', icon: '🌙', shape: '◐', col: '#c9b0f0', desc: 'Sleep and illusions. Lullabies, dream bubbles and mirages.' },
  star: { name: 'Star', icon: '🌟', shape: '★', col: '#a9c8ff', desc: 'Power spells. Starfall, auroras, constellations. Opens later.' },
};
export const SCHOOL_IDS = Object.keys(SCHOOLS);

/** Elements colour and voice a spell. */
export const ELEMENTS = {
  light: { name: 'light', cols: ['#fff6c8', '#ffe39b', '#fff1dc'], note: 0, particle: 'sparkle' },
  candy: { name: 'candy', cols: ['#ffb3c7', '#ffd6e8', '#c9b0f0', '#9fe3c8'], note: 4, particle: 'confetti' },
  wind: { name: 'wind', cols: ['#e7f3ff', '#cfe4ff', '#fff6ea'], note: 7, particle: 'sparkle' },
  water: { name: 'water', cols: ['#a9d8ff', '#cfe9ff', '#9fe3e0'], note: 2, particle: 'ripple' },
  leaf: { name: 'leaf', cols: ['#9fe3c8', '#a9d98a', '#ffe39b'], note: 5, particle: 'petal' },
  frost: { name: 'frost', cols: ['#e8f6ff', '#cfe4ff', '#ffffff'], note: 9, particle: 'sparkle' },
  gear: { name: 'gear', cols: ['#ffc3a0', '#ffe39b', '#d9b48a'], note: 3, particle: 'sparkle' },
  moon: { name: 'moon', cols: ['#c9b0f0', '#e6dcff', '#a9c8ff'], note: 9, particle: 'sparkle' },
  star: { name: 'star', cols: ['#a9c8ff', '#fff6c8', '#ffb3c7', '#e6dcff'], note: 12, particle: 'sparkle' },
};

/** Modifiers: k = strength, dur = duration factor, plus a flourish the effect engine reads. */
export const MODS = {
  none: { name: '', k: 1, dur: 1 },
  glitter: { name: 'glittery', k: 1.1, dur: 1, extra: 'glitter' },
  rainbow: { name: 'rainbow', k: 1.1, dur: 1, extra: 'rainbow' },
  gentle: { name: 'gentle', k: 0.8, dur: 1.3 },
  bouncy: { name: 'bouncy', k: 1, dur: 1, extra: 'bounce' },
  wave: { name: 'wavy', k: 1, dur: 1, extra: 'wave' },
  spiral: { name: 'spiral', k: 1, dur: 1, extra: 'spiral' },
  tiny: { name: 'tiny', k: 0.6, dur: 0.8, size: 0.6 },
  giant: { name: 'giant', k: 1.6, dur: 1.2, size: 1.6 },
  echo: { name: 'echoing', k: 1, dur: 1, echo: true },
  swift: { name: 'swift', k: 1.1, dur: 0.7, fast: true },
  sleepy: { name: 'sleepy', k: 0.9, dur: 1.4, extra: 'zzz' },
  giggly: { name: 'giggly', k: 1, dur: 1, extra: 'giggle' },
};

/** Effects: what they act on (char = a friend, self = the caster, item = a thing, world = the hollow) and whether they are a prank. */
export const EFFECTS = {
  // on friends
  shower: { on: 'char', words: 'sparkle shower over', dur: 4 },
  hearts: { on: 'char', words: 'hearts around', dur: 3 },
  glow: { on: 'char', words: 'a soft glow on', dur: 14 },
  trail: { on: 'char', words: 'a trail behind', dur: 16 },
  twirl: { on: 'char', words: 'a twirl for', dur: 2 },
  halo: { on: 'char', words: 'a halo for', dur: 16, acc: 'fx_halo' },
  bubbles: { on: 'char', words: 'bubbles around', dur: 6 },
  tinyhat: { on: 'char', words: 'a tiny hat on', dur: 16, acc: 'fx_tinyhat', prank: true },
  giggle: { on: 'char', words: 'the giggles for', dur: 5, prank: true },
  hiccups: { on: 'char', words: 'hiccups for', dur: 9, prank: true },
  wobble: { on: 'char', words: 'wobbly legs for', dur: 8, prank: true },
  sneeze: { on: 'char', words: 'a confetti sneeze for', dur: 6, prank: true },
  float: { on: 'char', words: 'upside-down floating for', dur: 5, prank: true },
  tickle: { on: 'char', words: 'a tickle gust for', dur: 3, prank: true },
  colorswap: { on: 'char', words: 'new colours for', dur: 18, prank: true },
  squeak: { on: 'char', words: 'a squeaky voice for', dur: 14, prank: true },
  bounce: { on: 'char', words: 'bouncy feet for', dur: 7, prank: true },
  bloomhead: { on: 'char', words: 'a daisy sprout on', dur: 16, acc: 'fx_daisy', prank: true },
  cloudlet: { on: 'char', words: 'a little rain cloud over', dur: 9, prank: true },
  shrinkme: { on: 'char', words: 'tiny-ness for', dur: 10, prank: true },
  grow: { on: 'char', words: 'big-ness for', dur: 10, prank: true },
  swapplaces: { on: 'char', words: 'a place-swap with', dur: 1, prank: true },
  sleepy: { on: 'char', words: 'a little nap for', dur: 10 },
  hover: { on: 'char', words: 'a gentle float for', dur: 6 },
  dreambubble: { on: 'char', words: 'a dream bubble for', dur: 6 },
  // on things
  levitate: { on: 'item', words: 'floating', dur: 10 },
  juggle: { on: 'item', words: 'juggling', dur: 8, many: true },
  shrink: { on: 'item', words: 'shrinking', dur: 20 },
  enlarge: { on: 'item', words: 'growing', dur: 20 },
  transform: { on: 'item', words: 'transforming' },
  recolor: { on: 'item', words: 'repainting' },
  spin: { on: 'item', words: 'spinning', dur: 4 },
  dance: { on: 'item', words: 'dancing', dur: 5, many: true },
  bloom: { on: 'item', words: 'blooming' },
  gather: { on: 'item', words: 'gathering', many: true },
  scatter: { on: 'item', words: 'scattering', many: true },
  stack: { on: 'item', words: 'stacking', many: true },
  orbit: { on: 'item', words: 'orbiting', dur: 9, many: true },
  boing: { on: 'item', words: 'boinging' },
  copy: { on: 'item', words: 'copying' },
  illusion: { on: 'item', words: 'an illusion of' },
  // on the hollow
  fireflies: { on: 'world', words: 'fireflies', dur: 25 },
  rainbow: { on: 'world', words: 'a rainbow', dur: 22 },
  dawn: { on: 'world', words: 'a little morning', dur: 30 },
  dusk: { on: 'world', words: 'a little night', dur: 30 },
  rain: { on: 'world', words: 'rain', weather: 'rain' },
  clearsky: { on: 'world', words: 'clear skies', weather: 'clear' },
  snow: { on: 'world', words: 'snow', weather: 'snow' },
  petals: { on: 'world', words: 'petals', weather: 'petals' },
  leaves: { on: 'world', words: 'falling leaves', weather: 'leaves' },
  mist: { on: 'world', words: 'mist', weather: 'mist' },
  flowers: { on: 'world', words: 'flowers' },
  mushrooms: { on: 'world', words: 'mushrooms' },
  conjure: { on: 'world', words: 'something' },
  picnic: { on: 'world', words: 'a picnic' },
  fort: { on: 'world', words: 'a cozy fort' },
  bridge: { on: 'world', words: 'a little bridge' },
  breeze: { on: 'world', words: 'a breeze', dur: 4 },
  ripples: { on: 'world', words: 'ripples', dur: 4 },
  lullaby: { on: 'world', words: 'a lullaby', dur: 8 },
  yawn: { on: 'world', words: 'a big yawn', dur: 3 },
  starfall: { on: 'world', words: 'falling stars', dur: 9 },
  aurora: { on: 'world', words: 'an aurora', dur: 24 },
  constellation: { on: 'world', words: 'a constellation', dur: 14 },
  shardcall: { on: 'world', words: 'star shards' },
};
export const PRANKS = Object.keys(EFFECTS).filter((k) => EFFECTS[k].prank);

// Name|school|effect|modifier|element|cost|lore
const ROWS = `
Twinkle|sparkle|shower|glitter|light|4|A pinch of light sprinkled from above. Most witches learn it before they learn to tie their boots.
Glowbug Call|sparkle|fireflies|gentle|light|5|A soft whistle that fireflies can't resist. They come for the company and stay for the moss.
Heart Bloom|sparkle|hearts|none|candy|4|Little hearts drift up like bubbles. Best cast on someone who has had a long day.
Shimmer Coat|sparkle|glow|glitter|light|6|Wraps a friend in a warm shine, like standing in a sunbeam on purpose.
Rainbow Ribbon|sparkle|trail|rainbow|light|7|Leaves a ribbon of colour wherever a friend wanders. Lovely for parades and getting lost.
Pastel Wash|sparkle|recolor|gentle|candy|6|Paints a thing in soft sweet colours. The old ones say it was invented on a rainy afternoon.
Sunbeam Pocket|sparkle|dawn|gentle|light|14|Pulls a little morning out of your pocket, even at midnight. Put it back when you're done.
Starlight Twirl|sparkle|twirl|spiral|light|5|Spins a friend round in a spiral of light. Dizziness not included.
Glitter Rain|sparkle|shower|rainbow|candy|8|A downpour of glitter. Nobody has ever managed to sweep it all up afterwards.
Lantern Float|sparkle|levitate|gentle|light|7|Lifts a thing up as gently as a paper lantern. Good for reaching shelves you don't have.
Charm Bubble|sparkle|bubbles|none|water|5|Pretty bubbles that hum one note each when they pop.
Prism Pop|sparkle|recolor|rainbow|light|9|Turns a thing every colour at once. It picks a favourite after a while.
Halo Hoop|sparkle|halo|glitter|light|8|A ring of light that sits just above someone's head. It makes them stand up a bit straighter.
Golden Hour|sparkle|dusk|gentle|light|16|Borrows the sleepy gold of evening. Everything looks like a memory for a while.
Kindly Sparkle|sparkle|hearts|glitter|light|6|A sparkle that only works if you mean it. Try it on a friend who looks lonely.
Moonbeam Ribbon|sparkle|trail|wave|moon|8|A silver ribbon that ripples behind every step, like a moon reflected in a pond.
Rainbow Arch|sparkle|rainbow|none|light|15|Hangs a rainbow over the hollow. The end of it is always just behind the next bush.
Glimmer Juggle|sparkle|juggle|glitter|light|10|Keeps a few things twirling in the air, trailing glitter. Applause encouraged.
Sugar Sprinkle|sparkle|shower|tiny|candy|5|The tiniest sparkle, like a dusting of sugar on a cinnamon bun.
Twinkle Toes|sparkle|trail|bouncy|light|7|Every step leaves a little star that bounces away.
Shine Up|sparkle|glow|wave|light|7|A glow that pulses in slow waves, like a heartbeat made of light.
Fairy Lights|sparkle|fireflies|rainbow|candy|10|Calls fireflies in every colour. They argue about who gets to be pink.
Petal Glow|sparkle|petals|glitter|light|12|Glowing petals drift down from nowhere in particular.
Bright Bloom|sparkle|bloom|glitter|light|9|Coaxes shining flowers out of anything, even a teacup.
Dazzle Dance|sparkle|dance|rainbow|light|9|Things nearby hop about in rainbow light, as if a song only they can hear is playing.
Big-Heart Burst|sparkle|hearts|giant|candy|10|A great big burst of hearts. Very hard to cast while grumpy.
Tiny Hat|mischief|tinyhat|none|candy|5|Pops a very small hat onto someone. It is extremely serious about being a hat.
Giggle Fizz|mischief|giggle|none|candy|4|A fizz of giggles that bubbles up from the toes. Highly catching.
Hiccup Hex|mischief|hiccups|none|wind|5|A few harmless hiccups, each with a tiny puff of sparkle. Hic!
Wobble Walk|mischief|wobble|none|wind|6|Turns legs to jelly for a little while. Walking becomes an adventure.
Confetti Sneeze|mischief|sneeze|rainbow|candy|6|The next few sneezes come out as confetti. Bless you!
Topsy-Turvy|mischief|float|none|wind|9|Floats a friend gently upside down. The view is said to be wonderful.
Tickle Gust|mischief|tickle|none|wind|5|A breeze with feathers in it. Nobody keeps a straight face.
Colour Swap|mischief|colorswap|none|candy|8|Shuffles a friend's colours like a deck of cards. They shuffle back before long.
Surprise Shower|mischief|shower|giant|candy|7|A sudden shower of sparkles right on top of someone. Surprise!
Rainbow Footprints|mischief|trail|rainbow|candy|6|Every footstep leaves a rainbow print. Sneaking is now impossible.
Squeak Voice|mischief|squeak|none|wind|5|Makes a voice go high and squeaky. Saying serious things becomes very hard.
Bouncy Boots|mischief|bounce|bouncy|wind|6|Puts springs in someone's step, quite literally.
Noodle Hat|mischief|tinyhat|wave|candy|6|A tiny hat that wiggles like a noodle. Even sillier than the regular one.
Daisy Sprout|mischief|bloomhead|none|leaf|6|A daisy sprouts on someone's head and waves at everyone.
Sock Shuffle|mischief|scatter|none|wind|7|Sends things skittering about, like socks escaping the laundry.
Dizzy Twirl|mischief|twirl|spiral|wind|5|A spin that goes on just slightly too long.
Bubble Bonnet|mischief|bubbles|giant|water|6|A big wobbly bubble settles around someone's head, then pops. Boop.
Puddle Plop|mischief|cloudlet|none|water|6|A tiny rain cloud follows someone around. It means well.
Jelly Legs|mischief|wobble|bouncy|candy|7|Legs go bouncy and wobbly at the same time. A rare and silly combination.
Shrinky Dink|mischief|shrinkme|tiny|candy|9|Makes someone teeny for a little while. Everything looks enormous from down there.
Biggy Boo|mischief|grow|giant|candy|9|Makes someone tall for a moment. They usually bump their hat on the sky.
Rainbow Sneeze|mischief|sneeze|glitter|light|7|Sneezes of glitter and light. Very pretty, very surprising.
Chuckle Cloud|mischief|cloudlet|giggly|wind|7|A little cloud that rains giggles instead of water.
Prankster's Echo|mischief|giggle|echo|wind|6|A giggle that comes back a second time just when you think it's over.
Pocket Prank|mischief|giggle|tiny|candy|4|A pocket-sized prank: one small giggle, then it's gone.
Swap-a-roo|mischief|swapplaces|none|wind|10|Two friends blink and find they've swapped places. Nobody knows how.
Sprout|nature|flowers|none|leaf|5|Asks a few flowers to pop up. They usually say yes.
Little Rain|nature|rain|gentle|water|12|Calls a gentle rain for the moss. The frogs are very grateful.
Clear Skies|nature|clearsky|none|light|12|Politely asks the clouds to move along.
Petal Breeze|nature|petals|none|leaf|10|A breeze full of blossom, borrowed from a spring somewhere.
Snowfall|nature|snow|gentle|frost|12|Soft snow, the quiet kind that makes everything listen.
Leaf Dance|nature|leaves|none|leaf|10|Autumn leaves come tumbling in and dance on the way down.
Bloom Ring|nature|flowers|wave|leaf|9|Flowers pop up in a ring that ripples outward like a pond.
Mushroom Pop|nature|mushrooms|none|leaf|7|A family of mushrooms pops up to see what's going on.
Breeze|nature|breeze|none|wind|6|A friendly gust that nudges light things across the moss.
Mist Veil|nature|mist|gentle|water|10|A soft mist rolls in. Good for secrets and naps.
Firefly Meadow|nature|fireflies|giant|leaf|10|Wakes every firefly in the meadow at once. They are thrilled.
Blossom Touch|nature|bloom|none|leaf|6|One tap and a thing sprouts a little flower. Even rocks like it.
After-Rain Rainbow|nature|rainbow|gentle|water|14|The rainbow that comes after a good rain, called a little early.
Acorn Tumble|nature|conjure:acorn|bouncy|leaf|7|A handful of acorns tumbles out of thin air. The squirrels will want a word.
Berry Basket|nature|conjure:strawberry|none|leaf|7|Ripe berries, picked from a summer that hasn't happened yet.
Picnic Blanket|nature|picnic|none|leaf|14|Rolls out a blanket with a little snack. Perfect for doing nothing together.
Watering Cloud|nature|cloudlet|gentle|water|6|A tiny cloud that waters whoever it follows. Flowers love it. People less so.
Seedling Spiral|nature|flowers|spiral|leaf|9|Flowers come up in a spiral, like a snail drew a garden.
Sunflower Call|nature|conjure:sunflower|giant|light|8|Calls up a tall sunflower that turns to face whoever it likes most.
Frost Lace|nature|snow|glitter|frost|13|Glittering snow, every flake a different lace pattern.
Hedge Hug|nature|fort|none|leaf|16|Things nearby gather into a leafy little fort. Password required.
Ripple Song|nature|ripples|wave|water|6|Rings ripple across the moss as if it were a pond.
Autumn Hush|nature|leaves|gentle|leaf|10|A quiet fall of golden leaves. Everyone speaks a little softer.
Grow Big|nature|enlarge|giant|leaf|9|Asks a thing to grow, the way plants do, only much faster.
Clover Luck|nature|conjure:clover|glitter|leaf|6|Finds a lucky clover. It may have only three leaves, but it's trying its best.
Rain Dance|nature|rain|bouncy|water|13|Dance a little, and the rain comes to join in.
Levitate|tinker|levitate|none|gear|6|The first spell every tinkerer learns: things float, gently and on purpose.
Juggle|tinker|juggle|none|gear|8|Keeps several things in the air at once. Much easier than doing it with hands.
Shrink|tinker|shrink|tiny|gear|6|Makes a thing pocket-sized for a while. Don't lose it.
Enlarge|tinker|enlarge|giant|gear|8|Makes a thing big. Big things are a lot more impressive.
Transmute|tinker|transform|none|gear|12|Turns a thing into a different thing. It usually turns into something related, if it's feeling cooperative.
Spin Spin|tinker|spin|spiral|gear|5|Sets a thing spinning like a top. It does not get dizzy, apparently.
Gather Round|tinker|gather|none|gear|7|Calls nearby things over like they're puppies.
Scatter|tinker|scatter|none|wind|6|Sends things rolling off in every direction. Not for tidy witches.
Bridge Builder|tinker|bridge|none|gear|14|Lines things up into a little bridge. Where it goes is anybody's guess.
Blanket Fort|tinker|fort|none|gear|16|Builds a fort out of whatever's around. Pillows preferred.
Repaint|tinker|recolor|none|gear|6|A fresh coat of colour without the mess of a brush.
Hop Hop|tinker|dance|bouncy|gear|6|Things nearby start hopping, like they heard good news.
Stack Tower|tinker|stack|none|gear|10|Stacks things into a wobbly tower. The wobble is part of the art.
Featherweight|tinker|levitate|gentle|wind|6|Makes a thing light as a feather so it drifts up and away for a bit.
Clockwork Twirl|tinker|spin|swift|gear|6|A fast, precise spin. Click, click, whirr.
Echo Copy|tinker|copy|echo|gear|12|Makes a copy of a thing. The copy insists it was there first.
Teacup Conjure|tinker|conjure:teacup|none|gear|6|A warm teacup appears, already full, in exactly the right place.
Wind-up Walk|tinker|bounce|swift|gear|6|Makes a friend walk like a little wind-up toy for a while.
Magnet Pull|tinker|gather|swift|gear|8|Pulls things over to the caster in a hurry.
Orbit|tinker|orbit|spiral|gear|10|Things circle the caster like little moons.
Toy Parade|tinker|dance|wave|gear|9|Things nearby hop in a wave, one after another, like a parade.
Pebble Polish|tinker|recolor|glitter|gear|6|Polishes a thing until it shines like a creek pebble.
Bounce Charm|tinker|boing|bouncy|gear|6|Gives a thing a big bounce, straight up. Boing!
Hover Hop|tinker|hover|gentle|gear|8|Lifts a friend off the ground for a gentle float. Feet optional.
Tea Party|tinker|picnic|tiny|gear|14|Conjures a tiny tea party. The cups are small but the chat is big.
Grand Transmute|tinker|transform|giant|gear|18|A big, sparkly transformation. Even the thing is surprised.
Drowsy Dust|dream|sleepy|none|moon|6|A sprinkle of sleepy dust for someone who needs a rest.
Lullaby|dream|lullaby|gentle|moon|8|A hummed tune that settles everyone down, even the fireflies.
Dream Bubble|dream|dreambubble|none|moon|5|Shows a little dream in a bubble above someone's head.
Illusion Twin|dream|illusion|none|moon|8|A shimmering copy of a thing that fades if you look too closely.
Moon Hush|dream|dusk|gentle|moon|16|Lets the night in early for a little while. Shh.
Cloud Pillow|dream|conjure:pillow|gentle|moon|6|A pillow made from the softest part of a cloud.
Sweet Dreams|dream|hearts|sleepy|moon|6|Sleepy hearts that drift up slowly. A goodnight spell.
Starry Mist|dream|mist|glitter|moon|12|A mist with little stars caught in it.
Sleepwalk|dream|wobble|sleepy|moon|6|A dreamy, wobbly walk, like someone half asleep.
Daydream|dream|hover|gentle|moon|8|Floats a friend up into a daydream for a while.
Mirage|dream|illusion|rainbow|light|9|A rainbow illusion that shimmers and then is gone.
Wish Whisper|dream|dreambubble|glitter|moon|6|Shows someone's little wish in a glittering bubble.
Nightlight|dream|fireflies|gentle|moon|8|A few soft lights for anyone afraid of the dark.
Yawn Wave|dream|yawn|wave|moon|7|One yawn that ripples through everyone nearby. Very contagious.
Pillow Fort|dream|fort|gentle|moon|16|A fort for napping in, built from whatever's soft.
Lucid Spark|dream|glow|gentle|moon|6|A gentle glow that helps you remember your dreams.
Hush Bubble|dream|bubbles|sleepy|moon|6|Sleepy bubbles that pop with a tiny yawn.
Nap Tap|dream|sleepy|tiny|moon|5|A tiny nap, just a few winks long.
Dream Swap|dream|colorswap|gentle|moon|8|Gives someone the colours they wear in their dreams.
Moonwalk|dream|hover|wave|moon|8|A float that bobs up and down like walking on the moon.
Sandman Spiral|dream|sleepy|spiral|moon|8|Sleepy sand that swirls down in a spiral.
Fog Friend|dream|illusion|giant|moon|10|A big friendly illusion made of fog.
Pastel Haze|dream|recolor|gentle|moon|6|Gives a thing the soft colours of a dream.
Morning Glow|dream|dawn|gentle|light|14|Calls a little early morning, the gentle kind.
Echo Dream|dream|dreambubble|echo|moon|7|A dream bubble that shows two dreams, one after the other.
Dream Parade|dream|dance|gentle|moon|9|Things nearby sway along as if they were dreaming too.
Starfall|star|starfall|none|star|20|Stars drop softly onto the moss and wink out like they're shy.
Comet Trail|star|trail|swift|star|10|A streak of comet light behind every step.
Shooting Wish|star|starfall|tiny|star|14|Just one or two falling stars. Make a wish quickly!
Aurora Veil|star|aurora|wave|star|18|Silky lights ripple across the sky in green and pink.
Nova Burst|star|shower|giant|star|14|A great big burst of starlight right overhead.
Constellation|star|constellation|none|star|16|Draws a new constellation in the sky. Name it whatever you like.
Starlight Halo|star|halo|glitter|star|10|A halo made of real starlight, cold and twinkling.
Meteor Sprinkle|star|starfall|bouncy|star|16|Little meteors that bounce off the moss and roll away giggling.
Moon Lift|star|levitate|giant|moon|12|Lifts things up as if the moon itself were pulling them.
Gravity Hop|star|bounce|giant|star|10|Jumps go much higher than they should, like on the moon.
Night Sky|star|dusk|none|star|18|Calls the whole starry night down for a little while.
Supernova Smile|star|hearts|giant|star|12|A bright burst of heart-shaped stars.
Star Shard Call|star|shardcall|none|star|24|Asks the sky for a few spare star shards. It usually has some.
Galaxy Swirl|star|spin|spiral|star|10|Spins a thing with a little galaxy swirling around it.
Celestial Bloom|star|flowers|giant|star|14|Flowers with petals like starlight bloom all over the moss.
Orbit of Stars|star|orbit|glitter|star|14|Things circle the caster like planets around a tiny sun.
Polaris Point|star|glow|giant|star|10|A bright, steady glow, like the star everyone steers by.
Stardust Coat|star|recolor|glitter|star|10|Gives a thing a coat of stardust that never quite rubs off.
Starlit Picnic|star|picnic|glitter|star|18|A picnic under borrowed stars. The best kind.
Twin Moons|star|illusion|glitter|moon|12|A twin of a thing appears, glowing like a second moon.
Rainbow Comet|star|rainbow|swift|star|16|A rainbow that streaks across the sky like a comet.
Star Bridge|star|bridge|glitter|star|18|Lines things up into a bridge that glitters like the milky way.
Cosmic Confetti|star|shower|rainbow|star|14|Confetti from the edge of the sky, every colour there is.
Moonrise|star|dusk|gentle|moon|16|Brings the moon up early, slow and silver.
Star Song|star|lullaby|glitter|star|12|The tune the stars hum. Everyone who hears it smiles.
Grand Starfall|star|starfall|giant|star|30|A great slow fall of stars. Witches tell stories about the night they saw one.
`;

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
export const SPELLS = ROWS.trim().split('\n').map((line, i) => {
  const [name, school, effRaw, mod, el, cost, lore] = line.split('|');
  const [effect, param] = effRaw.split(':');
  return { id: slug(name), name, school, effect, param: param || null, mod, el, cost: Number(cost), lore, n: i };
});
// cast time, cooldown and range follow from cost; unlock routes follow position in the school
const bySchool = {};
for (const s of SPELLS) {
  const idx = (bySchool[s.school] ||= []).push(s) - 1;
  s.castTime = Math.min(2.2, 0.7 + s.cost * 0.06);
  s.cooldown = Math.round(4 + s.cost * 1.6);
  s.range = EFFECTS[s.effect].on === 'world' ? 0 : EFFECTS[s.effect].on === 'item' ? 0.7 : 0.9;
  s.tags = [s.school, s.effect, s.mod, s.el, EFFECTS[s.effect].on, EFFECTS[s.effect].prank ? 'prank' : null].filter(Boolean);
  if (s.school === 'star') s.unlock = idx === 0 ? { by: 'star' } : { by: 'shards', price: 30 + s.cost * 2 };
  else if (idx < 2) s.unlock = { by: 'start' };
  else if (idx % 6 === 5) s.unlock = { by: 'mastery', of: bySchool[s.school][idx - 1].id };
  else if (idx === 9 || idx === 20) s.unlock = { by: 'quest' };
  else if (idx === 13) s.unlock = { by: 'recipe' };
  else if (idx === 16) s.unlock = { by: 'event' };
  else s.unlock = { by: 'shards', price: 8 + s.cost * 2 };
}
export const SPELL = Object.fromEntries(SPELLS.map((s) => [s.id, s]));
export const UNLOCK_TEXT = {
  start: 'Known from the start',
  shards: (u) => `Unlock with ✦${u.price}`,
  mastery: (u) => `Master ${SPELL[u.of]?.name || 'the spell before'} (3 stars)`,
  quest: 'A reward for helping with a quest',
  recipe: 'Discovered by mixing things in the Mix tab',
  event: 'A gift from a rare event (a traveller or a meteor shower)',
  star: 'Opens when your friends have earned 15 mastery stars',
};
export const unlockText = (s) => { const t = UNLOCK_TEXT[s.unlock.by]; return typeof t === 'function' ? t(s.unlock) : t; };
export const MASTERY_STEPS = [1, 4, 10, 20, 40];
export const stars = (casts = 0) => MASTERY_STEPS.filter((n) => casts >= n).length;

// ---------------------------------------------------------------- magical objects (112)
// slot: hat | wand | charm | familiar (equippable, shown on the friend) or a household treasure:
// cauldron | crystal | broom | potion (drink for a short boost) | tome (helps a school grow)
// bonus keys: regen (mana/s ×), max (+mana), crit (+chance), steady (-fizzle chance), aff (school growth ×), glow, trail
const RAR = { c: 'common', s: 'sweet', h: 'shiny', l: 'legendary' };
const PRICE = { common: 15, sweet: 35, shiny: 70, legendary: 140 };
// name|icon|rarity|colour|bonus|lore
const OBJ_ROWS = {
  wand: `
Twig Wand|🪄|c|#a77a52|steady:0.03|A twig that fell at exactly the right moment. Every witch's first.
Willow Wand|🪄|c|#9fbf7a|aff:nature|Bends but never breaks, like a good friend.
Birch Wand|🪄|c|#efe6d8|regen:0.1|Pale and quiet. Mana trickles back a little faster.
Candy Cane Wand|🍭|c|#ffb3c7|aff:mischief|Sticky at one end. Nobody asks which.
Pencil Wand|✏️|c|#ffe39b|steady:0.04|Was a pencil once. Still writes, if you ask nicely.
Reed Wand|🪄|c|#b8d98a|aff:nature|Hums when the wind blows across it.
Spoon Wand|🥄|c|#d9dce6|aff:tinker|Tinkerers swear by it. Also good for soup.
Feather Wand|🪶|s|#fff1dc|aff:dream|Light as a sigh. Dream spells float off the tip.
Moonstone Wand|🪄|s|#e6dcff|crit:0.04|A pale stone that glows brighter on lucky casts.
Coral Wand|🪄|s|#ffc3a0|regen:0.15|Found at the bottom of a dream about the sea.
Crystal Wand|💎|s|#cfe9ff|aff:sparkle|Splits every spell into little rainbows.
Glow Worm Wand|🪄|s|#c9f2a9|glow:#c9f2a9|A friendly glow worm lives in the tip. Pays no rent.
Licorice Wand|🪄|s|#5b3a4a|aff:mischief|Smells faintly of sweets and trouble.
Gear Wand|⚙️|s|#d9b48a|aff:tinker|Clicks pleasingly with every spell.
Rainbow Wand|🌈|h|#ffb3c7|trail:rainbow|Leaves a faint rainbow after every flick.
Starglass Wand|🪄|h|#a9c8ff|aff:star|Made of glass that fell from a star. Very old, very kind.
Honey Wand|🍯|h|#ffd27a|regen:0.25|Slow and sweet. Mana comes back like honey from a spoon.
Snowflake Wand|❄️|h|#e8f6ff|steady:0.08|Cool and calm. Spells almost never fizzle with it.
Comet Wand|☄️|l|#fff6c8|crit:0.1|Caught by its tail one autumn night. It still hasn't forgiven anyone.
Heartwood Wand|💗|l|#ff9ab5|max:40|Grown from the heart of a very old, very happy tree.`,
  hat: `
Cozy Beanie|🧢|c|#ffc3a0|regen:0.08|Keeps ears warm and thoughts cozy.
Daisy Sunhat|👒|c|#fff1dc|aff:nature|Smells of grass and summer.
Paper Crown|👑|c|#ffe39b|steady:0.03|Folded from an old spell page. Slightly lopsided.
Mint Witch Hat|🎩|c|#9fe3c8|aff:sparkle|The classic pointy hat, in mint.
Rose Witch Hat|🎩|c|#ff9ab5|aff:mischief|The classic pointy hat, in rose.
Night Witch Hat|🎩|c|#3f3a6e|aff:dream|The classic pointy hat, the colour of half past midnight.
Acorn Cap|🌰|c|#a77a52|aff:nature|A very big acorn's very small hat.
Thinking Cap|🎓|s|#5b6e9e|steady:0.06|Makes spells think twice before fizzling.
Bunny Ear Hood|🐰|s|#fff6ea|aff:mischief|Ears that twitch when a prank is near.
Cloud Beret|☁️|s|#f4f8ff|aff:dream|Soft as a cloud. Occasionally drizzles.
Tea Cosy Hat|🫖|s|#ffd6e8|regen:0.15|Keeps your head warm like a teapot.
Starry Hat|🎩|s|#2f2a4e|aff:star|Embroidered with real constellations.
Mushroom Hat|🍄|s|#ff7f8f|max:20|Spotty, sturdy, and full of forest magic.
Lantern Hat|🏮|h|#ffb36b|glow:#ffd27a|A tiny lantern dangles from the tip.
Tinker Goggles Hat|🥽|h|#d9b48a|aff:tinker|Goggles for seeing how spells work inside.
Moon Hat|🌙|h|#c9b0f0|crit:0.06|The brim curls like a crescent moon.
Flower Garden Hat|💐|h|#ffb3c7|aff:nature|A whole garden lives on this hat. It needs watering.
Aurora Hat|🎩|h|#9fe3c8|trail:aurora|Shimmers green and pink when it moves.
Crown of Fireflies|✨|l|#fff6c8|glow:#fff6c8|Fireflies take turns being the jewels.
Grand Witch Hat|🎩|l|#5b3a7a|max:40|So tall the tip has its own weather.`,
  charm: `
Clover Charm|🍀|c|#9fe3c8|crit:0.03|Only three leaves, but very optimistic.
Button Charm|🔘|c|#ffc3a0|steady:0.03|A lucky button from a favourite coat.
Pebble Charm|🪨|c|#c9c1d6|regen:0.08|A smooth pebble that's nice to hold.
Bell Charm|🔔|c|#ffe39b|aff:sparkle|Jingles whenever something good happens.
Shell Charm|🐚|c|#ffd6e8|aff:dream|Hold it to your ear to hear somebody's dream.
Leaf Charm|🍃|c|#a9d98a|aff:nature|Stays green all year round.
Cog Charm|⚙️|c|#d9b48a|aff:tinker|Turns by itself when nobody's looking.
Heart Locket|💗|s|#ff9ab5|regen:0.15|Holds a tiny picture of someone kind.
Star Pin|⭐|s|#ffe39b|crit:0.05|Pinned on, it makes spells shine a bit brighter.
Moon Pendant|🌙|s|#e6dcff|aff:dream|Glows faintly on sleepy nights.
Whistle Charm|📯|s|#ffc3a0|aff:mischief|Blow it and a prank feels possible.
Sea Glass Charm|🔷|s|#9fe3e0|steady:0.05|Worn smooth by a thousand gentle waves.
Feather Charm|🪶|s|#fff1dc|max:15|Makes heavy spells feel lighter.
Hourglass Charm|⏳|h|#ffd27a|regen:0.25|The sand inside runs upward when mana fills.
Prism Charm|🔮|h|#c9b0f0|trail:rainbow|Scatters rainbows wherever you go.
Snow Globe Charm|❄️|h|#e8f6ff|aff:nature|A tiny winter that never melts.
Comet Pendant|☄️|h|#a9c8ff|aff:star|Warm to the touch, like a little star.
Firefly Jar|🫙|h|#fff6c8|glow:#fff6c8|A jar of fireflies who chose to stay.
Wishbone Charm|🌟|l|#ffe39b|crit:0.1|Every wish made on it has come true. So far.
Heart of the Hollow|💚|l|#9fe3c8|max:40|A green stone found in the deepest moss.`,
  familiar: `
Moss Mouse|🐭|c|#c9c1d6|steady:0.04|A tiny grey mouse who sleeps in a hat brim.
Pond Frog|🐸|c|#9fe3c8|aff:nature|Croaks once before every rain.
Puff Bunny|🐰|c|#fff6ea|aff:mischief|Twitches its nose at pranks before they happen.
Ladybird|🐞|c|#ff7f8f|crit:0.03|Lands on your hat for luck.
Sleepy Owl|🦉|s|#d9b48a|aff:dream|Mostly asleep. Wise when awake.
Ember Newt|🦎|s|#ffb36b|regen:0.15|Warm and cheerful, like a hearth with legs.
Cloud Lamb|🐑|s|#f4f8ff|aff:dream|A lamb made of the softest cloud.
Clockwork Bird|🐦|s|#d9b48a|aff:tinker|Sings the time, mostly correctly.
Glow Moth|🦋|h|#e6dcff|glow:#e6dcff|Its wings glow like two small moons.
Star Kitten|🐱|h|#a9c8ff|aff:star|Its fur has little stars in it.
Rainbow Snail|🐌|h|#ffb3c7|trail:rainbow|Leaves a rainbow trail. Slowly.
Moon Fox|🦊|l|#c9b0f0|crit:0.1|A fox with a crescent on its tail. Very good luck.`,
  cauldron: `
Copper Pot|🍲|c|#d98c5f|regen:0.08|A cosy copper pot. Soup or spells, it isn't fussy.
Bubble Cauldron|🫧|c|#9fe3e0|aff:sparkle|Blows bubbles whenever it's happy.
Mossy Cauldron|🌿|s|#9fe3c8|aff:nature|Green on the outside, stew on the inside.
Clockwork Kettle|⚙️|s|#d9b48a|aff:tinker|Whistles when spells are ready.
Dreaming Cauldron|🌙|s|#c9b0f0|aff:dream|Bubbles slowly, like breathing in sleep.
Prank Pot|🎭|s|#ffb3c7|aff:mischief|Every so often it burps confetti.
Starbrew Cauldron|🌟|h|#a9c8ff|aff:star|Brews starlight. Do not drink.
Great Hearth Cauldron|🔥|l|#ffb36b|regen:0.3|Big enough for the whole hollow's spells at once.`,
  crystal: `
Clear Crystal Ball|🔮|c|#e6f0ff|steady:0.04|Shows tomorrow's weather, mostly.
Rose Crystal Ball|🔮|s|#ffd6e8|crit:0.04|Everything looks rosier in it.
Mist Orb|🔮|s|#e6dcff|aff:dream|Full of a mist that shows dreams.
Sea Orb|🔮|h|#9fe3e0|regen:0.2|The tide inside goes in and out with your breath.
Sky Orb|🔮|h|#a9c8ff|aff:star|Holds a tiny night sky.
Seer's Great Orb|🔮|l|#c9b0f0|crit:0.08|It once showed a witch exactly where she'd left her hat.`,
  broom: `
Twig Broom|🧹|c|#a77a52|steady:0.03|Sweeps floors and the occasional sky.
Straw Broom|🧹|c|#ffe39b|aff:nature|Smells of hay and harvest.
Ribbon Broom|🧹|s|#ffb3c7|aff:mischief|Ribbons flutter behind it like streamers.
Cloud Broom|🧹|s|#f4f8ff|aff:dream|Rides like sitting on a pillow.
Copper Broom|🧹|s|#d98c5f|aff:tinker|Has a little bell, and a little engine.
Starlight Broom|🧹|h|#a9c8ff|aff:star|Leaves a trail of stardust in the air.
Rainbow Broom|🧹|h|#ffb3c7|aff:sparkle|Every bristle a different colour.
Comet Broom|☄️|l|#fff6c8|regen:0.3|The fastest broom in any story.`,
  potion: `
Mana Tea|🍵|c|#9fe3c8|boost:mana|Fills everyone's mana right up. Tastes of mint.
Steady Cocoa|☕|c|#a77a52|boost:steady|For a while, spells hardly ever fizzle.
Lucky Lemonade|🍋|s|#ffe39b|boost:crit|For a while, spells shine brighter more often.
Giggle Soda|🥤|s|#ffb3c7|boost:mischief|Everyone feels a bit pranky for a while.
Bloom Tonic|🌼|s|#a9d98a|boost:nature|Nature spells come easily for a while.
Dream Milk|🥛|s|#e6dcff|boost:dream|Dream spells come easily for a while.
Gear Oil Fizz|🧃|s|#ffc3a0|boost:tinker|Tinker spells come easily for a while.
Sparkle Syrup|🍯|s|#fff6c8|boost:sparkle|Sparkle spells come easily for a while.
Star Nectar|🌟|h|#a9c8ff|boost:star|Star spells come easily for a while.
Rainbow Elixir|🌈|l|#ffb3c7|boost:all|Everything goes beautifully for a while.`,
  tome: `
Sparkle Primer|📒|c|#ffe39b|aff:sparkle|A first book of shiny spells, with stickers.
Book of Small Jokes|📕|c|#ffb3c7|aff:mischief|Every page has a joke and a prank idea.
Herbarium|📗|c|#9fe3c8|aff:nature|Pressed flowers and the spells that grew them.
Tinker's Notebook|📙|c|#ffc3a0|aff:tinker|Diagrams, doodles and one coffee stain.
Pillow Book|📘|s|#c9b0f0|aff:dream|Written in bed, mostly at night.
Star Atlas|📓|h|#a9c8ff|aff:star|Maps of skies that may or may not exist.
Grand Grimoire|📚|h|#5b3a7a|max:25|A very big book of very gentle magic.
The Hollow Codex|📜|l|#9fe3c8|regen:0.3|The oldest book in the hollow. It purrs when opened.`,
};
const SLOTS = ['hat', 'wand', 'charm', 'familiar'];
export const OBJECTS = [];
for (const [kind, rows] of Object.entries(OBJ_ROWS)) {
  for (const line of rows.trim().split('\n')) {
    const [name, icon, r, col, bonusRaw, lore] = line.split('|');
    const [bk, bv] = bonusRaw.split(':');
    const rarity = RAR[r];
    const bonus = {};
    if (bk === 'aff') bonus.aff = bv; else if (bk === 'glow' || bk === 'trail' || bk === 'boost') bonus[bk] = bv; else bonus[bk] = Number(bv);
    OBJECTS.push({ id: kind + '_' + slug(name), name, icon, kind, slot: SLOTS.includes(kind) ? kind : null, rarity, col, bonus, lore,
      price: PRICE[rarity] + (kind === 'potion' ? -8 : 0), consumable: kind === 'potion' });
  }
}
export const OBJECT = Object.fromEntries(OBJECTS.map((o) => [o.id, o]));
export const RARITY_COL = { common: '#c9c1d6', sweet: '#ffb3c7', shiny: '#a9c8ff', legendary: '#ffe39b' };
export const bonusText = (o) => {
  const b = o.bonus;
  if (b.aff) return `${SCHOOLS[b.aff].icon} ${SCHOOLS[b.aff].name} spells grow faster`;
  if (b.regen) return `💧 Mana comes back ${Math.round(b.regen * 100)}% faster`;
  if (b.max) return `💧 +${b.max} mana`;
  if (b.crit) return `🌟 +${Math.round(b.crit * 100)}% chance of a bright cast`;
  if (b.steady) return `🎯 ${Math.round(b.steady * 100)}% less fizzling`;
  if (b.glow) return '✨ a soft glow follows them';
  if (b.trail) return `🌈 a ${b.trail} trail when they walk`;
  if (b.boost) return b.boost === 'mana' ? '🍵 fills everyone\'s mana' : `⏳ ${b.boost === 'all' ? 'every' : b.boost} spells go well for 3 minutes`;
  return '';
};

// ---------------------------------------------------------------- incantations
// Every friend has their own syllable palette (seeded by id) so their spell-words sound like them.
const ONSETS = ['b', 'l', 'm', 'n', 'f', 'v', 'z', 'sh', 'th', 'pr', 'gl', 'fl', 'kr', 'w', 'tw', 'sn', 'pl', 'r', 'd', 'qu'];
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ee', 'oo', 'ai', 'ou', 'ia', 'ei', 'y'];
const CODAS = ['', '', '', 'n', 'm', 'sh', 'l', 'x', 'p', 'r', 'ss', 'th'];
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }; }
export function voicePalette(seed) {
  const r = rng(hashStr(String(seed)) || 7), pickR = (a) => a[Math.floor(r() * a.length)];
  return { on: Array.from({ length: 6 }, () => pickR(ONSETS)), vo: Array.from({ length: 5 }, () => pickR(VOWELS)), co: Array.from({ length: 4 }, () => pickR(CODAS)), end: pickR(['!', '~', '!', '…!']) };
}
/** The same friend always says the same words for the same spell. */
export function incantation(seed, spellKey) {
  const P = voicePalette(seed), r = rng(hashStr(seed + ':' + spellKey) || 3), pickR = (a) => a[Math.floor(r() * a.length)];
  const word = (n) => { let w = ''; for (let i = 0; i < n; i++) w += pickR(P.on) + pickR(P.vo) + (i === n - 1 ? pickR(P.co) : ''); return w; };
  const words = [word(2 + Math.floor(r() * 2)), word(1 + Math.floor(r() * 2))];
  if (r() < 0.4) words.push(word(1));
  const s = words.join(' ');
  return s[0].toUpperCase() + s.slice(1) + P.end;
}

// ---------------------------------------------------------------- composing spells from words (/cast <anything>)
const KEYS = [
  [/\brain(y|ing)?\b|\bdrizzle|\bshower of rain/, 'rain'], [/\bstop (the )?rain|\bsun(ny|shine)?\b|clear (the )?sk|no more rain|\bclear\b/, 'clearsky'],
  [/\bsnow/, 'snow'], [/\bpetal|\bblossom/, 'petals'], [/\bleaves|\bautumn|\bfall leaves/, 'leaves'], [/\bmist|\bfog/, 'mist'],
  [/\bflower|\bbloom|\bgarden|\bgrow (some )?plants?/, 'flowers'], [/\bmushroom|\btoadstool/, 'mushrooms'], [/\bfirefl|\blight(s)? up|\bglow ?worm/, 'fireflies'],
  [/\brainbow/, 'rainbow'], [/\bmorning|\bdaytime|\bsunrise|\bday\b/, 'dawn'], [/\bnight|\bdark|\bmoon(rise)?\b|\bevening/, 'dusk'],
  [/\bpicnic|\bsnack|\btea party/, 'picnic'], [/\bfort|\bden\b|\bhideout/, 'fort'], [/\bbridge/, 'bridge'], [/\bbreeze|\bwind|\bgust/, 'breeze'],
  [/\bstarfall|\bshooting star|\bmeteor|\bfalling stars?/, 'starfall'], [/\baurora|northern lights/, 'aurora'], [/\bconstellation/, 'constellation'],
  [/\blullaby|\bsleep song|\bhum\b/, 'lullaby'], [/\bsleep|\bnap|\bdrowsy|\bsnooze/, 'sleepy'],
  [/\bfloat|\blevitat|\bfly\b|\bhover|\blift/, 'levitate'], [/\bjuggl/, 'juggle'], [/\bshrink|\bsmaller|\btiny\b|\bsmall\b/, 'shrink'], [/\bbigger|\benlarge|\bhuge|\bgiant\b|\bgrow\b/, 'enlarge'],
  [/\bturn (\w+ )*into|\btransform|\bchange (\w+ )*into/, 'transform'], [/\bpaint|\bcolou?r|\brecolou?r/, 'recolor'], [/\bspin|\btwirl/, 'spin'],
  [/\bdanc/, 'dance'], [/\bgather|\bcome here|\bbring/, 'gather'], [/\bscatter|\bmess/, 'scatter'], [/\bstack|\btower|\bpile/, 'stack'], [/\borbit|\bcircle/, 'orbit'], [/\bcopy|\bclone|\bduplicat/, 'copy'],
  [/\bhat\b/, 'tinyhat'], [/\bgiggl|\blaugh/, 'giggle'], [/\bhiccup/, 'hiccups'], [/\bwobbl|\bjelly/, 'wobble'], [/\bsneez/, 'sneeze'], [/\bupside/, 'float'], [/\btickl/, 'tickle'],
  [/\bswap|\bswitch places/, 'swapplaces'], [/\bsqueak/, 'squeak'], [/\bbounc|\bjump/, 'bounce'], [/\bcloud\b/, 'cloudlet'],
  [/\bheart|\blove/, 'hearts'], [/\bhalo/, 'halo'], [/\bbubble/, 'bubbles'], [/\btrail|\bfootprint/, 'trail'], [/\bshine|\bglow|\bglitter|\bsparkl|\btwinkl/, 'shower'],
  [/\bdream/, 'dreambubble'], [/\billusion|\bmirage|\bfake/, 'illusion'], [/\bshard|\bstar ?shard/, 'shardcall'], [/\bstar/, 'starfall'],
];
const MOD_KEYS = [[/\bglitter/, 'glitter'], [/\brainbow/, 'rainbow'], [/\bgentl|\bsoft|\blittle\b/, 'gentle'], [/\bbounc/, 'bouncy'], [/\bwav/, 'wave'], [/\bspiral|\bswirl/, 'spiral'], [/\btiny|\bwee\b/, 'tiny'], [/\bgiant|\bhuge|\bbig\b|\benormous/, 'giant'], [/\bsleepy/, 'sleepy'], [/\bfast|\bquick/, 'swift'], [/\bsilly|\bgiggl/, 'giggly']];
const EL_KEYS = [[/\bwater|\brain|\bsea|\bpond/, 'water'], [/\bleaf|\bplant|\bflower|\bgreen/, 'leaf'], [/\bice|\bfrost|\bsnow|\bcold/, 'frost'], [/\bmoon|\bnight|\bdream/, 'moon'], [/\bstar|\bcosmic|\bgalax/, 'star'], [/\bcandy|\bsweet|\bpink/, 'candy'], [/\bwind|\bair|\bbreez/, 'wind'], [/\bgear|\bclock|\bmetal/, 'gear']];
const SCHOOL_OF = { rain: 'nature', clearsky: 'nature', snow: 'nature', petals: 'nature', leaves: 'nature', mist: 'nature', flowers: 'nature', mushrooms: 'nature', breeze: 'nature', ripples: 'nature', bloom: 'nature', picnic: 'nature', conjure: 'nature',
  fireflies: 'sparkle', rainbow: 'sparkle', dawn: 'sparkle', shower: 'sparkle', hearts: 'sparkle', glow: 'sparkle', trail: 'sparkle', twirl: 'sparkle', halo: 'sparkle', bubbles: 'sparkle', recolor: 'sparkle',
  levitate: 'tinker', juggle: 'tinker', shrink: 'tinker', enlarge: 'tinker', transform: 'tinker', spin: 'tinker', dance: 'tinker', gather: 'tinker', scatter: 'tinker', stack: 'tinker', orbit: 'tinker', boing: 'tinker', copy: 'tinker', fort: 'tinker', bridge: 'tinker', hover: 'tinker',
  sleepy: 'dream', lullaby: 'dream', dreambubble: 'dream', illusion: 'dream', dusk: 'dream', yawn: 'dream',
  starfall: 'star', aurora: 'star', constellation: 'star', shardcall: 'star' };
for (const p of PRANKS) SCHOOL_OF[p] = 'mischief';
const DEFAULT_EL = { sparkle: 'light', mischief: 'candy', nature: 'leaf', tinker: 'gear', dream: 'moon', star: 'star' };

/** Turn free text ("make it rain", "a giant glittery rainbow", "turn the apple into a cake") into a spell spec, or null. */
export function composeSpell(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  // a named spell first
  const named = SPELLS.find((s) => t.includes(' ' + s.name.toLowerCase() + ' ') || t.includes(' ' + s.name.toLowerCase().replace(/-/g, ' ') + ' '));
  if (named) return { ...named, composed: false };
  const hit = KEYS.find(([re]) => re.test(t));
  if (!hit) return null;
  const effect = hit[1];
  const mod = (MOD_KEYS.find(([re]) => re.test(t)) || [, 'none'])[1];
  const school = SCHOOL_OF[effect] || 'sparkle';
  const el = (EL_KEYS.find(([re]) => re.test(t)) || [, DEFAULT_EL[school]])[1];
  let param = null;
  const into = t.match(/\binto (?:an? |some )?([a-z][a-z ]{1,24}?)\s*[.!?]?\s*$/);
  if (effect === 'transform' && into) param = into[1].trim();
  const E = EFFECTS[effect];
  const cost = Math.round(6 + (E.on === 'world' ? 6 : 0) + (MODS[mod].k - 1) * 8 + (school === 'star' ? 6 : 0));
  const label = [MODS[mod].name, E.words.replace(/^(a|an) /, '')].filter(Boolean).join(' ');
  return { id: 'custom_' + effect + '_' + mod + '_' + el, name: label.charAt(0).toUpperCase() + label.slice(1), school, effect, param, mod: MODS[mod] ? mod : 'none', el, cost,
    castTime: Math.min(2.2, 0.7 + cost * 0.06), cooldown: 3, range: E.on === 'world' ? 0 : 0.8, composed: true, lore: 'A spell made up on the spot.' };
}
