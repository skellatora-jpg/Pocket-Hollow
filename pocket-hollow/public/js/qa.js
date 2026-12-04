// Questions the player asks a character about themselves get a real, consistent answer.
// Each character settles on their own answers (seeded per character, saved), says why if you ask "why?",
// often asks you back, notices when you match ("me too!"), and remembers what you told them.
import { addPlayerFact, remember } from './memory.js';
import { pick, chance } from './util.js';

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// option|why|why  (whys are optional; "{a}" is the answer)
const T = (s) => s.trim().split('\n').map((l) => { const [a, ...why] = l.split('|').map((x) => x.trim()); return { a, why }; });

// Favourite things. thing = how they name the category in a sentence.
const FAVS = {
  colour: { thing: 'colour', nouns: 'colou?r', opts: T(`
mint green|it's the colour of new leaves|it tastes like it looks, i think
plum purple|it's the colour of my hat at night|it's cozy and a little mysterious
butter yellow|it's like sunshine you can hold|it's the colour of happy
peach|it's soft, like a hug in colour form|sunsets do it best
moss green|it's the colour of home|the hollow is mostly this colour and i love it
lilac|it's gentle and a bit magic|lilacs smell like it too
starlight silver|it's the colour of stars when they're sleepy|it sparkles without trying
rose pink|it's the colour of blushing|everything looks friendlier in pink
sky blue|it's the colour of a good day|you can never run out of it
honey gold|it's warm and sweet|it's the colour of candlelight
sea green|it's the colour of shallow water|it looks cool even on warm days
cocoa brown|it's warm and cozy|it's the colour of tree bark and chocolate
coral|it's cheerful|it's pink that went on holiday
lavender|it's calm and sleepy|it smells purple, if that makes sense
cherry red|it's brave|strawberries wear it best`) },
  food: { thing: 'food', nouns: 'food|thing to eat|snack|meal|dish', opts: T(`
honey toast|it's crunchy and sticky at the same time|it tastes like a sunny morning
plum tarts|they're sweet and a bit sour, like a good joke|grandma owl used to make them. probably
moon cookies|they're shaped like the moon and they glow a tiny bit|crumbs everywhere, every time
strawberry mochi|it's squishy and sweet|it's like eating a pillow made of happiness
warm soup|it warms you from the inside|it's like a blanket you can eat
blueberry jam|it turns my tongue purple|it goes on everything
cinnamon buns|they make the whole hollow smell lovely|the swirls are fun to unroll
pear slices|they're crisp and juicy|pears are underrated
pancakes|you can stack them high|syrup is the best hat
apple pie|it's warm and cinnamony|the smell alone makes me happy
mushroom stew|it's earthy and cozy|i like mushrooms. but only the friendly ones
cheese toasties|stretchy cheese is the best cheese|crispy on the outside, gooey on the inside
berries|you can pick them yourself|they come in so many colours
dumplings|they're little parcels of happiness|i like presents you can eat
popcorn|it's fun to eat one at a time|it sounds like rain when it pops`) },
  animal: { thing: 'animal', nouns: 'animal|creature|critter|beast', opts: T(`
frogs|they're bouncy and they sing at night|they always look a bit surprised
owls|they're wise and fluffy|they stay up late like me
hedgehogs|they're tiny and brave|they roll up when they're shy. relatable
foxes|they're clever and their tails are so fluffy|they look like they know a secret
bunnies|their noses wiggle|they're very good at hopping and i respect that
cats|they're soft and a little bit grumpy|they sit in the best spots
ducks|they waddle and they don't care who sees|they're good at floating
butterflies|they used to be caterpillars and then they got wings|they're like flying flowers
snails|they carry their house everywhere|they're never in a hurry
bees|they make honey and they're fuzzy|they're very hard-working little friends
moths|they love lamps as much as i do|they're fuzzy and secretly pretty
otters|they hold hands when they sleep|they play all day
penguins|they wear tiny suits|they slide on their tummies
deer|they're gentle and quiet|they have the softest eyes
mice|they're small and quick, like me|they always find the crumbs`) },
  season: { thing: 'season', nouns: 'season|time of year', opts: T(`
spring|everything wakes up and grows|the flowers come back
summer|long days and warm moss|you can nap outside all afternoon
autumn|crunchy leaves and cozy sweaters|everything smells like apples and woodsmoke
winter|snow and blankets and hot drinks|the hollow gets so quiet and sparkly`) },
  weather: { thing: 'weather', nouns: 'weather', opts: T(`
rain|it sounds like a lullaby|puddles!
snow|it makes everything quiet and soft|you can catch it on your tongue
sunshine|it's warm on my hat|everything looks brighter
mist|it feels like a secret day|you can't see far, so you stay close
windy days|my hat tries to fly away and i chase it|the leaves dance
thunderstorms. from inside. under a blanket|it's cozy when it's loud outside|the flashes are pretty from far away`) },
  flower: { thing: 'flower', nouns: 'flower|plant', opts: T(`
daisies|they're simple and happy|you can make chains out of them
sunflowers|they always look at the sun|they're taller than me
roses|they smell lovely|they're fancy but a bit prickly, like some friends
tulips|they come in every colour|they look like little cups
lavender|it smells like sleep|bees love it too
bluebells|they ring very quietly|they grow in shady secret places
moonflowers|they only open at night|they're night owls, like me
clover|you might find a lucky one|bunnies like it`) },
  song: { thing: 'song', nouns: 'song|music|tune', opts: T(`
the rain song|it goes pitter patter and never ends the same way twice
the firefly waltz|it's slow and twinkly|you can dance to it very slowly
any song you hum|it's nicer when it's yours
lullabies|they make me sleepy in a good way
the cricket chorus|they sing it every night for free
humming tunes with no words|you don't have to remember anything
the kettle's whistle|it means tea is ready
the wind in the grass|it's a very quiet song but it's always playing`) },
  game: { thing: 'game', nouns: 'game|thing to play', opts: T(`
tag|running and giggling is the best
hide and seek|i'm very good at hiding. i'm small
catching fireflies|you let them go after. that's the rule
stacking pebbles|it's calm and sometimes they fall over and that's funny
puddle jumping|it's the best splash
cloud spotting|that one looks like a teapot
i spy|i spy something green. it's the moss. it's always the moss
pretend|you can be anything`) },
  place: { thing: 'place', nouns: 'place|spot|somewhere', opts: T(`
right here in the hollow|it's home|everyone i love is here
the mossy bit by the mushrooms|it's extra soft
under a big tree|it's shady and safe
by the pond|the frogs tell me things
on top of a hill|you can see everything
anywhere with you|that's true and i'm not even being soppy
my nest|it's full of my treasures
the edge of the island at night|you can see so many stars`) },
  time: { thing: 'time of day', nouns: 'time of (the )?day|time', opts: T(`
morning|everything is new|the dew sparkles
evening|the sky goes all pink|it's cozy and slow
night|the stars come out|the fireflies wake up
afternoon|it's nap time|the sun is warm
sunrise|it's like the day saying hello
sunset|it's like the day saying goodnight
midnight snack time|it's secret and delicious`) },
  book: { thing: 'story', nouns: 'book|story|tale', opts: T(`
the one about the brave little teapot|it was small but it never gave up
stories about the moon|the moon has had a long life
fairy tales|anything can happen
the tale of the lost firefly|it finds its way home in the end
the book of very good naps|it's mostly pictures
stories you make up|they're always new
the one with the dragon who liked tea|he was misunderstood`) },
  smell: { thing: 'smell', nouns: 'smell|scent', opts: T(`
rain on warm stones|it smells clean and old at the same time
fresh bread|it smells like someone loves you
cinnamon|it's a hug for your nose
pine trees|it smells like adventure
lavender|it makes me sleepy
hot cocoa|it's sweet and warm
moss after rain|it's the hollow's smell`) },
  sound: { thing: 'sound', nouns: 'sound|noise', opts: T(`
rain on leaves|it's like tiny applause
crickets at night|they're singing for the stars
a kettle starting to whistle|it means tea
your voice|it means you're here
crunchy leaves|crunch crunch crunch
purring|it's a happy engine
wind chimes|the wind is making music`) },
  drink: { thing: 'drink', nouns: 'drink', opts: T(`
mint tea|it's fresh and warm
hot cocoa|with marshmallows. lots
milk with honey|it's what i have before bed
lemonade|sour then sweet
dew drops|they're very small though
pear juice|it's like drinking a pear's happiness
chamomile tea|it tastes like a nap`) },
  sweet: { thing: 'sweet', nouns: 'sweet|candy|dessert|treat|cake', opts: T(`
marshmallows|they're squishy clouds
honey drops|they glow in the jar
strawberry cake|it's pink and it's cake
chocolate|it's chocolate. it doesn't need a reason
sugared petals|they're pretty and crunchy
cookies|you can share them
toffee apples|crunchy and sticky`) },
  number: { thing: 'number', nouns: 'number', opts: T(`
three|it's round and friendly
seven|it's a lucky one
eight|it's two circles hugging
two|it's best with a friend
twelve|that's how many moons i've counted
one|i like one. one me, one you. wait, that's two
nine|it's a cat's lives number`) },
  toy: { thing: 'toy', nouns: 'toy', opts: T(`
my spinning top|it wobbles when it gets tired, like me
a ball|it always comes back
a little wooden duck|it doesn't do anything and that's perfect
a teddy|it's a good listener
marbles|they're like tiny planets
a kite|it flies when i can't`) },
  word: { thing: 'word', nouns: 'word', opts: T(`
snuggle|it sounds like what it means
moonbeam|it's soft and glowy
puddle|it's a funny word. puddle
wobble|say it fast. wobble wobble
cozy|it's what i want everything to be
twinkle|it twinkles when you say it
blorp|i made it up. it means nothing. it's perfect`) },
  hobby: { thing: 'thing to do', nouns: 'hobby|hobbies|thing to do|activity', opts: T(`
collecting shiny pebbles|each one is different
watching clouds|they turn into things if you're patient
practising little spells|most of them make sparkles. that's fine
napping in the sun|it's a skill
humming|it keeps me company
chatting with you|this is my favourite, honestly
making flower crowns|everyone looks royal in one
counting stars|i always lose count around twelve`) },
};

// About-me questions. opts = their answer; lines = how they say it ({a}).
const ABOUT = {
  age: { re: /\bhow old are you\b|\byour age\b|\bwhat age\b/, opts: T(`
about three moons old|i hatched not long ago
old enough to know about naps, young enough to want more
a hundred! no, kidding. i'm quite new
younger than the moss, older than that mushroom
i don't count in years. i count in naps`), lines: ['{a}.', 'hmm, {a}.', 'i think i\'m {a}.', 'let me count… {a}!', '{a}. is that old?'] },
  home: { re: /\bwhere (are you from|do you (come from|live)|did you come from)\b|\byour home\b/, opts: T(`
here! the hollow. i hatched right here|this island floats, did you know?
the hollow, on a floating island of moss|it drifts a little at night
an egg, originally. then here|i don't remember the egg much. it was dark
the hollow. it's small but it's mine|and now it's yours too`), lines: ['{a}.', 'i\'m from {a}.', 'oh! {a}.'] },
  family: { re: /\b(do you have (a )?(family|parents|mum|mom|dad|brother|sister|siblings))\b|\byour (family|parents|mum|mom|dad)\b/, opts: T(`
the moss and the fireflies, i think. and you
not the usual kind. but i have you, and the hollow
a very big family of mushrooms. they're quiet
you're kind of my family now`), lines: ['{a}.', 'hmm. {a}.', '{a}. that counts, right?'] },
  bestfriend: { re: /\bwho('?s| is) your best friend\b|\byour best friend\b|\bdo you have (any )?friends\b/, special: 'bestfriend' },
  fear: { re: /\bwhat are you (scared|afraid|frightened) of\b|\bwhat scares you\b|\bare you scared of\b|\byour fears?\b/, opts: T(`
very loud thunder|but only when i'm not under a blanket
the dark, a little bit|that's why i like the fireflies
spiders. sorry, spiders|they have so many knees
being forgotten|but you always come back, so it's okay
falling off the edge of the island|i stay away from the edge
big waves|i'm very small and they are very big`), lines: ['{a}.', 'hmm… {a}.', '*whispers* {a}.', 'promise not to laugh? {a}.'] },
  dream: { re: /\bwhat('?s| is) your (dream|wish|biggest wish)\b|\bwhat do you wish for\b|\bif you could have (one|any) wish\b/, opts: T(`
to fly up and touch a cloud|i want to know if they're soft
to have a picnic on the moon|i'd bring cookies
for the hollow to stay cozy forever|and for you to keep visiting
to learn a really big spell|a sparkly one
to have a friend for every firefly|that's a lot of friends`), lines: ['{a}.', 'my dream is {a}.', 'i wish… {a}.', 'shh, it\'s a secret. {a}.'] },
  job: { re: /\bwhat do you do( all day| for fun| here)?\b|\bdo you have a job\b|\byour job\b/, opts: T(`
i look after the moss and talk to fireflies|someone has to
mostly naps and wondering about things|it's important work
i practise spells and wait for you|the waiting part is the hardest
i explore the hollow. every day there's something new|yesterday i found a very round pebble`), lines: ['{a}.', 'oh, {a}.', '{a}!'] },
  magic: { re: /\bcan you do (magic|a spell|spells)\b|\bare you magic(al)?\b|\bdo you know (any )?spells\b/, opts: T(`
a little! mostly sparkles|the big spells need practice
yes, but small magic. tiny magic|like making flowers open a bit faster
i'm learning. yesterday i made a dandelion float|well, the wind helped`), lines: ['{a}.', 'mm-hm! {a}.', '{a}. *wiggles fingers*'] },
  eat: { re: /\bwhat do you (eat|like to eat)\b|\bdo you eat\b/, special: 'eat' },
  sleep: { re: /\bdo you (sleep|dream|have dreams)\b|\bwhere do you sleep\b|\bwhat do you dream about\b/, opts: T(`
yes! lots. i dream about floating|and sometimes about you
i sleep on the moss. it's the softest bed|the fireflies are my night lights
i dream about tea parties and clouds|last night the cloud was a teapot`), lines: ['{a}.', 'oh yes. {a}.'] },
  birthday: { re: /\bwhen('?s| is) your birthday\b|\byour birthday\b/, special: 'birthday' },
  happy: { re: /\bwhat makes you (happy|smile|glad)\b/, opts: T(`
you saying hello|it's my favourite sound
a warm patch of sun|and a nap in it
when the fireflies come out|they're like little friends
presents. any present. even a pebble|especially a pebble
when everyone in the hollow is happy|then i get double happy`), lines: ['{a}.', 'hmm! {a}.', '{a}. definitely.'] },
  sad: { re: /\bwhat makes you (sad|cry|upset)\b/, opts: T(`
when you've been gone a long time|but you always come back
when a flower gets squished|they didn't do anything
grey days with no rain. rain is fine. just grey is sad
when someone is mean|but nobody here is mean`), lines: ['{a}.', 'hmm. {a}.', '*small voice* {a}.'] },
  thinking: { re: /\bwhat are you thinking( about)?\b|\bwhat('?s| is) on your mind\b/, opts: T(`
whether clouds have feelings
what you had for breakfast
if snails get bored
how many fireflies there are. i'm at forty
nothing! my head is full of soft moss
you, a little bit`), lines: ['{a}.', 'oh! {a}.', 'i was thinking about… {a}.'] },
  real: { re: /\bare you (real|alive|an ai|a robot|a computer|a person|human)\b/, opts: T(`
i'm real in the hollow. and the hollow is real when you're here
i'm a little witch who lives in your screen. that's real enough for me
i'm made of magic and moss and code, i think. i feel real`), lines: ['{a}.', 'hmm. {a}.'] },
  hat: { re: /\b(why do you wear|what('?s| is)) (a |the |your )?hat\b|\byour hat\b/, opts: T(`
it keeps my thoughts in|without it they'd float away
it's where i keep a spare biscuit|don't tell anyone
every witch needs a hat. it's the rules|also it's very stylish`), lines: ['{a}.', 'my hat? {a}.'] },
  like_me: { re: /\bdo you (like|love) me\b|\bam i your friend\b|\bare we friends\b/, special: 'like_me' },
};

const FAV_LINES = [
  'my favourite {thing} is {a}!', '{a}! definitely {a}.', 'ooh, {a}.', 'hmm… {a}. yes. {a}.', '{a}, of course!',
  'i love {a}.', 'easy. {a}.', '{a}! is that a weird answer?', 'it has to be {a}.', 'my favourite? {a}.',
  'i think… {a}. today, anyway.', '{a}! i could talk about {a} all day.', 'you want to know? {a}.', '{a}. no contest.',
  'that\'s a hard one. {a}, i think.', '{a}! don\'t tell the others.',
];
const FAV_LINES_SHY = ['um… {a}. is that okay?', '*quietly* {a}.', 'i think it\'s {a}. maybe.'];
const FAV_LINES_BOLD = ['{a}, obviously!', '{a}! best {thing} ever, no question.', 'it\'s {a} and i will not be taking questions.'];
const ASK_BACK = ["what's yours?", 'what about you?', 'and yours?', 'your turn! what\'s yours?', 'do you have one?', 'what\'s your favourite?'];
const WHY_FALLBACK = ['i just do! some things you just love.', "hmm, i'm not sure. it feels right.", 'because it makes me happy. that\'s enough, right?', 'it just suits me, i think.'];
const MATCH = ['really? me too! we match!', 'same! we have the same {thing}!', 'yay! twins!', 'i knew we were friends for a reason.', 'that makes me so happy. same!', 'we have such good taste.'];
const DIFFERENT = ['ooh, {p}! that\'s a good one too.', '{p}! i can see why.', 'i like {p} too. just a bit less than {a}.', '{p}… nice. i\'ll try to like it more.', 'that\'s so you. {p}!'];
const REMEMBER_YOURS = ['you told me! it\'s {p}.', '{p}! i remember.', 'it\'s {p}. i wrote it down in my head.', 'easy. {p}! i never forget.'];
const DONT_KNOW_YOURS = ["you haven't told me yet! what is it?", "hmm, i don't know! tell me?", "that's a mystery. what is it?"];

export class QA {
  constructor(game) { this.g = game; this.last = null; }
  answers(c) { return (c.data.qa ||= {}); }
  /** Each character settles on an answer once (seeded by who they are), then keeps it. */
  choose(c, key, opts) {
    const qa = this.answers(c);
    if (qa[key] != null && opts[qa[key]]) return opts[qa[key]];
    let i = hash((c.data.id || c.name) + ':' + key) % opts.length;
    const fv = c.data.favs;
    if (key === 'colour' && fv?.color) { const k = opts.findIndex((o) => o.a.includes(fv.color.split(' ')[0])); if (k >= 0) i = k; }
    if (key === 'food' && fv?.food) { const k = opts.findIndex((o) => o.a === fv.food); if (k >= 0) i = k; }
    qa[key] = i;
    return opts[i];
  }
  favTopic(n) {
    if (!/\bfav(ou?rite|e)?\b/.test(n) && !/\bwhat (\w+ )?do you like (best|most)\b/.test(n)) return null;
    for (const [key, t] of Object.entries(FAVS)) if (new RegExp(`\\b(${t.nouns})s?\\b`).test(n)) return key;
    if (/\bfav(ou?rite|e)?\b.*\b(thing|anything)\b/.test(n)) return 'hobby';
    return null;
  }
  styled(c, lines) {
    const t = c.data.traits || {};
    if ((t.boldness ?? 0) < -0.3 && chance(0.4)) return pick(FAV_LINES_SHY);
    if ((t.boldness ?? 0) > 0.3 && chance(0.35)) return pick(FAV_LINES_BOLD);
    return pick(lines);
  }
  /** Long answers read badly in templates that repeat them. */
  favLine(c, a) { for (let i = 0; i < 6; i++) { const l = this.styled(c, FAV_LINES); if (a.split(' ').length <= 2 || (l.match(/\{a\}/g) || []).length < 2) return l; } return 'my favourite {thing} is {a}!'; }
  fill(s, v) { return s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''); }

  /** Returns {text, emotion, then?} or null if this isn't a question about them. */
  handle(c, text) {
    const g = this.g;
    const n = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
    const last = this.last && this.last.cid === c.id && g.time - this.last.t < 45 ? this.last : null;
    // follow-ups to what they just said
    if (last && /^(why|how come|why's that|why is that|really\??|how so)\b[?!. ]*$/.test(n.replace(/\?/g, ''))) {
      const why = last.opt.why?.length ? pick(last.opt.why) : pick(WHY_FALLBACK);
      this.last = null;
      return { text: why.replace(/^\w/, (m) => m) + (/[.!?]$/.test(why) ? '' : '.'), emotion: 'content' };
    }
    if (last && last.thing && /^(me too|mine too|same|same here|snap|mine is too|me as well)\b/.test(n)) {
      this.last = null;
      this.notePlayer(c, last.key, last.opt.a, last.thing);
      return { text: this.fill(pick(MATCH), { thing: last.thing }), emotion: 'joy', act: 'jump' };
    }
    // "what's MY favourite colour?"
    const mine = n.match(/\bwhat('?s| is) my fav(ou?rite|e)? (.+?)\??$/);
    if (mine) {
      const key = this.favTopic('favourite ' + mine[3]);
      if (key) {
        const f = (g.save.data.player.facts || []).find((x) => x.type === 'q_' + key || (x.type === 'favourite' && new RegExp(FAVS[key].nouns).test(x.key)));
        const v = f ? String(f.value).replace(/^\w+:/, '') : null;
        if (v) return { text: this.fill(pick(REMEMBER_YOURS), { p: v }), emotion: 'happy' };
        g.interact?.askAbout?.(c, key);
        return { text: pick(DONT_KNOW_YOURS), emotion: 'curious', asked: key };
      }
    }
    // favourite things
    const key = this.favTopic(n);
    if (key && /\b(your|you|ur|u|yours)\b/.test(n)) {
      const t = FAVS[key], opt = this.choose(c, key, t.opts);
      let s = this.fill(this.favLine(c, opt.a), { a: opt.a, thing: t.thing });
      if (opt.why?.length && chance(0.45)) s += ' ' + opt.why[0] + '.';
      this.last = { cid: c.id, key, opt, thing: t.thing, t: g.time };
      remember(c, { what: 'told-fav:' + key, clause: `i told you my favourite ${t.thing} is ${opt.a}`, kind: 'chat', valence: 0.4 });
      // often ask back, unless we already know theirs
      const known = (g.save.data.player.facts || []).some((x) => x.type === 'q_' + key);
      if (!known && chance(0.6) && g.interact?.askAbout) { s += ' ' + pick(ASK_BACK); return { text: s, emotion: 'happy', askBack: key }; }
      return { text: s, emotion: 'happy' };
    }
    // about me
    for (const [k, q] of Object.entries(ABOUT)) {
      if (!q.re.test(n)) continue;
      if (q.special) return this.special(c, k);
      const opt = this.choose(c, k, q.opts);
      this.last = { cid: c.id, key: k, opt, t: g.time };
      return { text: this.fill(pick(q.lines), { a: opt.a }), emotion: k === 'fear' || k === 'sad' ? 'shy' : 'content' };
    }
    // "do you like X?"
    const like = n.match(/^do you (like|love|enjoy) (.+?)\??$/);
    if (like && !/\bme\b/.test(like[2])) return this.likes(c, like[2].replace(/^(the|a|an) /, ''));
    return null;
  }
  special(c, k) {
    const g = this.g, others = g.world.characters.filter((o) => o !== c);
    if (k === 'bestfriend') {
      let best = null, bs = -1;
      for (const o of others) { const r = c.data.friends?.[o.id]; if (r && r.score > bs) { bs = r.score; best = o; } }
      const bond = c.brain?.s.bond || 0;
      if (bond >= 50 || !best) return { text: pick([bond >= 50 ? "you! obviously you." : 'you, i think! you\'re the one who visits.', best ? `you. and ${best.name}. don't make me choose!` : 'you! and the fireflies. but mostly you.']), emotion: 'love' };
      return { text: pick([`${best.name}! we ${g.friendLabel ? 'are ' + g.friendLabel(bs) : 'play together'}.`, `probably ${best.name}. and you, of course.`]), emotion: 'happy' };
    }
    if (k === 'eat') { const f = c.data.favs?.food || 'honey toast'; return { text: pick([`all sorts! but mostly ${f}.`, `${f}, if i can get it. and anything you /spawn me.`, `berries, crumbs, ${f}… i'm not fussy.`]), emotion: 'happy' }; }
    if (k === 'birthday') { const d = new Date(c.data.born || Date.now()); const m = d.toLocaleString('en', { month: 'long' }); return { text: pick([`the day i hatched! the ${d.getDate()}${['th', 'st', 'nd', 'rd'][(d.getDate() % 10 > 3 || [11, 12, 13].includes(d.getDate())) ? 0 : d.getDate() % 10]} of ${m}.`, `i hatched in ${m}! so, ${m}.`]), emotion: 'happy' }; }
    if (k === 'like_me') { const b = c.brain?.s.bond || 0; return { text: b >= 60 ? pick(['i love you lots. you\'re my favourite.', 'more than moss. and i really like moss.']) : b >= 25 ? pick(['yes! you\'re my friend.', 'of course i do!']) : pick(['i think so! i\'m still getting to know you.', 'you seem nice! i like you so far.']), emotion: b >= 25 ? 'love' : 'shy' }; }
    return null;
  }
  likes(c, thing) {
    const g = this.g;
    const op = c.data.itemOpinions?.[thing] || c.data.itemOpinions?.[thing.replace(/s$/, '')];
    let v;
    if (op) v = op.score;
    else { const fav = Object.values(FAVS).find((t) => t.opts.some((o) => o.a.includes(thing))); v = fav ? 0.8 : ((hash((c.data.id || '') + thing) % 100) / 100) * 1.6 - 0.45; }
    const t = thing.slice(0, 30);
    if (v > 0.6) return { text: pick([`i love ${t}!`, `${t}? yes! so much.`, `oh, ${t} is one of my favourite things.`, `yes! ${t} makes me happy.`]), emotion: 'joy' };
    if (v > 0.1) return { text: pick([`i like ${t}! quite a lot.`, `${t} is nice!`, `mm-hm, ${t} is good.`, `yes, i think so!`]), emotion: 'happy' };
    if (v > -0.2) return { text: pick([`${t}? hmm. it's okay.`, `i'm not sure! i'd have to think about ${t}.`, `a little bit. maybe.`]), emotion: 'thinking' };
    return { text: pick([`not really… sorry, ${t}.`, `${t}? hmm. not my favourite.`, `i'm a bit funny about ${t}.`]), emotion: 'shy' };
  }
  notePlayer(c, key, value, thing) {
    const g = this.g;
    addPlayerFact(g.save.data, { type: 'q_' + key, value }, `your favourite ${thing} is ${value}`);
    remember(c, { what: 'match:' + key, clause: `we both love ${value}`, kind: 'fact', valence: 0.7 });
    c.brain?.add('bond', 1);
  }
  /** Called when the player answers an ask-back: compare with their own answer. */
  reactToAnswer(c, key, value) {
    const own = this.answers(c)[key] != null && FAVS[key] ? FAVS[key].opts[this.answers(c)[key]].a : null;
    if (!own) return null;
    const p = String(value).toLowerCase();
    const same = own.includes(p) || p.includes(own.split(' ')[0]);
    if (same) return this.fill(pick(MATCH), { thing: FAVS[key].thing });
    return this.fill(pick(DIFFERENT), { p, a: own });
  }
  static topics() { return { favs: Object.keys(FAVS), about: Object.keys(ABOUT) }; }
}
export { FAVS };
