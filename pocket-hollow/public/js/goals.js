// Phase 11: goals without pressure.
// - Moments diary: each day a character writes an entry, in their own voice, from what really happened.
// - Gentle quests the characters ask for (no timers that punish, no fail states; they just say "never mind!").
// - Collection book of every item ever spawned, with how each character reacted.
// - Cute achievements that unlock cosmetics (used by customisation in phase 12).
import { CATALOGUE } from './catalogue.js';
import { ensureMemory, remember } from './memory.js';
import { rand, pick, chance } from './util.js';

const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const prettyDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }); };

// ---------------------------------------------------------------- diary voice
const OPEN = {
  happy: ['dear diary, today was a good one.', 'dear diary! guess what.', 'today was lovely. here is why.', 'dear diary, i\'m smiling while i write this.', 'what a day, diary. a really nice one.'],
  calm: ['dear diary,', 'a quiet entry today.', 'dear diary, here is what happened.', 'it was a soft sort of day.', 'diary, i want to remember this.'],
  sad: ['dear diary, today was a bit wobbly.', 'not my best day, diary. but here goes.', 'dear diary, i felt a little small today.'],
  sleepy: ['dear diary… *yawn*', 'a sleepy entry, diary.', 'diary, my eyes are heavy but i\'ll be quick.'],
};
const LINK = ['then', 'and', 'after that', 'also', 'later', 'oh, and', 'and then', 'best of all,', 'somewhere in there,', 'i almost forgot:'];
const CLOSE = {
  happy: ['i hope tomorrow is just like this.', 'i\'m so lucky.', 'goodnight, diary.', 'what a hollow, what a friend.', 'i\'m keeping all of it.'],
  calm: ['that\'s all for today.', 'goodnight, diary.', 'the fireflies are out now. bye.', 'tomorrow, more.', 'i\'ll write again soon.'],
  sad: ['tomorrow will be softer, i think.', 'i\'m okay. really.', 'a hug would help. just saying.'],
  sleepy: ['zzz… goodnight.', 'too sleepy to write more.', 'i\'ll finish this tomo— zzz'],
};
const NOTHING = ['nothing much happened. i watched the moss. the moss watched me.', 'a quiet day. i mostly waited for you.', 'i counted fireflies and lost count at nine.', 'no big things today. just small cozy ones.'];
const MISSED = ['i missed you today. the hollow was very quiet.', 'you didn\'t visit today. that\'s okay. i saved you a spot on the moss.'];

// ---------------------------------------------------------------- quests
// q: {id, ask: [...], how (button hint), act (menu action to help), check(g, base) -> bool, base(g) -> snapshot, when(g) -> offer?}
const liveItems = (g) => g.items?.live() || [];
const count = (g, f) => liveItems(g).filter(f).length;
const usedAny = (g, kind) => g.world.characters.reduce((n, c) => n + (c.data.used?.[kind] || 0), 0);
const tricksLearned = (g) => g.world.characters.reduce((n, c) => n + Object.values(c.data.tricks || {}).filter((t) => t.learned).length, 0);
const critterTotal = (g) => Object.values(g.save.data.flags.critters || {}).reduce((a, b) => a + b, 0);
export const QUESTS = [
  { id: 'picnic', ask: ['could we have a picnic? three yummy things would be perfect.', 'i\'m dreaming of a picnic. three snacks?'], how: 'Spawn three foods', act: { panel: 'spawn', cat: 'food' }, check: (g) => count(g, (i) => i.tags.edible) >= 3 },
  { id: 'shiny', ask: ['i want to see something shiny today. anything sparkly!', 'could you find me something that glitters?'], how: 'Spawn something shiny (crystal, star, crown…)', act: { panel: 'spawn', cat: 'magic' }, check: (g, b) => count(g, (i) => i.tags.shiny) > b.n, base: (g) => ({ n: count(g, (i) => i.tags.shiny) }) },
  { id: 'party', ask: ['can we have a dance party? pleeease?', 'my feet want to dance. party?'], how: 'Throw a party (Do → Party)', act: { panel: 'do' }, check: (g, b) => (g.save.data.stats.parties || 0) > b.n, base: (g) => ({ n: g.save.data.stats.parties || 0 }) },
  { id: 'trick', ask: ['will you teach me a new trick?', 'i want to learn something new. a trick, maybe?'], how: 'Teach a trick until they learn it (Do → Teach)', act: { panel: 'do' }, check: (g, b) => tricksLearned(g) > b.n, base: (g) => ({ n: tricksLearned(g) }) },
  { id: 'recipe', ask: ['let\'s invent something! mix two things together?', 'i wonder what happens if you combine two things…'], how: 'Combine two things (Mix)', act: { panel: 'mix' }, check: (g, b) => Object.keys(g.save.data.recipes || {}).length > b.n, base: (g) => ({ n: Object.keys(g.save.data.recipes || {}).length }) },
  { id: 'gift', ask: ['is it silly to want a present? i\'d love a present.', 'could you give me something? anything. i\'ll treasure it.'], how: 'Give them a gift (Do → Give)', act: { panel: 'do' }, check: (g, b) => (g.save.data.gifts?.given || 0) > b.n, base: (g) => ({ n: g.save.data.gifts?.given || 0 }) },
  { id: 'pets', ask: ['i could really use some head pats.', 'pats? five of them? i\'m counting.'], how: 'Pat them five times (tap them)', check: (g, b) => (g.save.data.stats.pets || 0) >= b.n + 5, base: (g) => ({ n: g.save.data.stats.pets || 0 }) },
  { id: 'snow', ask: ['i wish it would snow. just a little.', 'can you make it snow? i want to catch flakes.'], how: 'Make it snow (Do → Weather)', act: { panel: 'do' }, check: (g) => g.weather === 'snow', when: (g) => g.weather !== 'snow' },
  { id: 'rain', ask: ['a little rain would be cozy right now.', 'i want to hear rain. could it rain?'], how: 'Make it rain (Do → Weather)', act: { panel: 'do' }, check: (g) => g.weather === 'rain', when: (g) => g.weather !== 'rain' },
  { id: 'music', ask: ['i want to play some music!', 'could we have an instrument? i feel a song coming.'], how: 'Spawn an instrument and let them play it', act: { panel: 'spawn', cat: 'instrument' }, check: (g, b) => usedAny(g, 'music') > b.n, base: (g) => ({ n: usedAny(g, 'music') }) },
  { id: 'dressup', ask: ['i want to try on something fancy.', 'dress-up time? a hat, a crown, anything!'], how: 'Spawn a hat, crown or scarf and let them wear it', act: { panel: 'spawn', cat: 'clothing' }, check: (g, b) => usedAny(g, 'wear_hat') + usedAny(g, 'wear_neck') + usedAny(g, 'wear_face') > b.n, base: (g) => ({ n: usedAny(g, 'wear_hat') + usedAny(g, 'wear_neck') + usedAny(g, 'wear_face') }) },
  { id: 'critter', ask: ['i hope a little animal comes to visit today.', 'have you seen any butterflies? i want to see one.'], how: 'Wait for a critter to wander by (they come every so often)', check: (g, b) => critterTotal(g) > b.n, base: (g) => ({ n: critterTotal(g) }) },
  { id: 'garden', ask: ['the hollow needs more flowers. three, maybe?', 'can we grow a little garden? three plants!'], how: 'Spawn three plants or flowers', act: { panel: 'spawn', cat: 'plant' }, check: (g) => count(g, (i) => /plant|flower/.test(i.tags.category || '') || /flower|rose|tulip|daisy|sunflower|lily|lavender|cactus|tree|clover|bonsai/.test(i.name)) >= 3 },
  { id: 'cozy', ask: ['i\'m sleepy. could we have a bed? or a blanket?', 'somewhere soft to nap would be lovely.'], how: 'Spawn a bed, blanket, pillow or hammock', act: { panel: 'spawn', cat: 'furniture' }, check: (g) => count(g, (i) => /bed|blanket|pillow|hammock|beanbag/.test(i.name)) > 0 },
  { id: 'tea', ask: ['let\'s have a tea party!', 'tea party? we need a teapot or a teacup.'], how: 'Spawn a teapot or teacup', act: { panel: 'spawn', q: 'tea' }, check: (g) => count(g, (i) => /teapot|teacup|tea\b/.test(i.name)) > 0 },
  { id: 'nest', ask: ['my nest feels a bit empty.', 'could we add something to the nest?'], how: 'Give a gift; it goes in the nest', act: { panel: 'do' }, check: (g, b) => (g.save.data.nest || []).length > b.n, base: (g) => ({ n: (g.save.data.nest || []).length }) },
  { id: 'friend', ask: ['do you think another friend could come and live here?', 'it would be nice to have a friend to play with…'], how: 'Invite a friend (Do → Adopt)', act: { panel: 'do' }, check: (g, b) => g.world.characters.length > b.n, base: (g) => ({ n: g.world.characters.length }), when: (g) => g.world.characters.length < 3 },
  { id: 'name', ask: ['i never asked… what\'s your name?', 'what should i call you?'], how: 'Tell them your name (type it in the chat)', check: (g) => !!g.save.data.player.name, when: (g) => !g.save.data.player.name },
  { id: 'snowman', ask: ['i want to build a snowman!', 'snowman? snowman. please?'], how: 'Spawn a snowman (or combine snowball + carrot)', act: { panel: 'mix' }, check: (g) => count(g, (i) => /snowman/.test(i.name)) > 0 },
  { id: 'tidy', ask: ['it\'s getting a little crowded in here…', 'could we tidy up a bit? my treasures will stay safe.'], how: 'Tidy up (Spawn → Tidy all)', act: { panel: 'spawn' }, check: (g) => liveItems(g).filter((i) => !i.treasured).length <= 2, when: (g) => liveItems(g).filter((i) => !i.treasured).length >= 12 },
];
const QUEST_CLAUSE = { picnic: 'you made us a picnic', shiny: 'you found me something shiny', party: 'we had the dance party i wished for', trick: 'you taught me a new trick, like i asked', recipe: 'we invented something new together', gift: 'you gave me the present i hoped for', pets: 'you gave me all the head pats i asked for', snow: 'you made it snow for me', rain: 'you made it rain, all cozy', music: 'we played music together', dressup: 'we had a dress-up day', critter: 'a little critter came to visit, like i hoped', garden: 'we grew a little garden', cozy: 'you made me a cozy nap spot', tea: 'we had a tea party', nest: 'you helped fill my nest', friend: 'a new friend came to live with us', name: 'you told me your name', snowman: 'we built the snowman i wanted', tidy: 'we tidied the hollow together' };
const QUEST_DONE = ['you did it! thank you!', 'yay! that\'s exactly what i hoped for.', 'you\'re the best. really.', 'perfect! my heart is doing a little dance.', 'thank you, thank you!'];
const QUEST_NEVERMIND = ['never mind! it\'s okay. maybe another day.', 'oh, that\'s fine. i\'m happy anyway.', 'it\'s okay! being here is enough.'];

// ---------------------------------------------------------------- achievements & unlocks
export const COSMETICS = {
  acc_flowercrown: { name: 'Flower crown', icon: '🌼', kind: 'accessory' },
  acc_bow: { name: 'Ribbon bow', icon: '🎀', kind: 'accessory' },
  acc_starclip: { name: 'Star clip', icon: '⭐', kind: 'accessory' },
  acc_leafcape: { name: 'Leaf scarf', icon: '🍃', kind: 'accessory' },
  acc_moonpin: { name: 'Moon pin', icon: '🌙', kind: 'accessory' },
  acc_heartglasses: { name: 'Heart glasses', icon: '💖', kind: 'accessory' },
  acc_bell: { name: 'Little bell', icon: '🔔', kind: 'accessory' },
  acc_mushroomcap: { name: 'Mushroom cap', icon: '🍄', kind: 'accessory' },
  skin_garden: { name: 'Mossy garden', icon: '🌿', kind: 'arena' },
  skin_snowy: { name: 'Snowy hill', icon: '❄️', kind: 'arena' },
  skin_candy: { name: 'Candy meadow', icon: '🍬', kind: 'arena' },
  skin_pond: { name: 'Moonlit pond', icon: '🌙', kind: 'arena' },
  col_sunset: { name: 'Sunset hat colour', icon: '🌅', kind: 'colour' },
  col_mint: { name: 'Mint hat colour', icon: '🌱', kind: 'colour' },
  col_starlight: { name: 'Starlight hat colour', icon: '✨', kind: 'colour' },
};
const S = (g) => g.save.data;
const disc = (g) => Object.keys(S(g).discovered || {}).length;
const chars = (g) => g.world.characters;
export const ACHIEVEMENTS = [
  { id: 'hatched', icon: '🥚', name: 'Hello, little one', desc: 'Hatch your first friend', test: (g) => chars(g).length >= 1, unlock: 'acc_bow' },
  { id: 'chatty', icon: '💬', name: 'Chatterbox', desc: 'Send 50 messages', test: (g) => (S(g).stats.messages || 0) >= 50, unlock: 'acc_bell' },
  { id: 'pats', icon: '🤲', name: 'Head pat expert', desc: 'Give 25 pats', test: (g) => (S(g).stats.pets || 0) >= 25 },
  { id: 'named', icon: '🌸', name: 'Nice to meet you', desc: 'Tell them your name', test: (g) => !!S(g).player.name },
  { id: 'collect10', icon: '📦', name: 'Little collector', desc: 'Discover 10 different things', test: (g) => disc(g) >= 10, unlock: 'acc_starclip' },
  { id: 'collect30', icon: '🧺', name: 'Curious collector', desc: 'Discover 30 different things', test: (g) => disc(g) >= 30, unlock: 'skin_garden' },
  { id: 'collect75', icon: '🏺', name: 'Grand collector', desc: 'Discover 75 different things', test: (g) => disc(g) >= 75, unlock: 'skin_candy' },
  { id: 'chef', icon: '🧪', name: 'Little alchemist', desc: 'Discover 5 recipes', test: (g) => Object.keys(S(g).recipes || {}).length >= 5, unlock: 'col_mint' },
  { id: 'trick1', icon: '🌀', name: 'First trick', desc: 'Teach a trick', test: (g) => tricksLearned(g) >= 1 },
  { id: 'trick5', icon: '🎪', name: 'Little circus', desc: 'Teach 5 tricks', test: (g) => tricksLearned(g) >= 5, unlock: 'acc_starclip' },
  { id: 'gifts', icon: '🎁', name: 'Generous heart', desc: 'Give 5 gifts', test: (g) => (S(g).gifts?.given || 0) >= 5, unlock: 'acc_heartglasses' },
  { id: 'gotgift', icon: '💌', name: 'Thinking of you', desc: 'Receive a gift from a friend', test: (g) => (S(g).gifts?.got || []).length >= 1 },
  { id: 'wish', icon: '🌠', name: 'Wish granted', desc: 'Give a friend the thing they wished for', test: (g) => (S(g).flags.wishes || 0) >= 1 },
  { id: 'quests3', icon: '📜', name: 'Helpful', desc: 'Help with 3 little quests', test: (g) => (S(g).quests?.done || 0) >= 3, unlock: 'acc_flowercrown' },
  { id: 'quests10', icon: '🏅', name: 'Hollow hero', desc: 'Help with 10 little quests', test: (g) => (S(g).quests?.done || 0) >= 10, unlock: 'col_starlight' },
  { id: 'weather', icon: '🌦️', name: 'Weather witch', desc: 'See three kinds of weather', test: (g) => (S(g).flags.weathersSeen || []).length >= 3, unlock: 'skin_snowy' },
  { id: 'critters', icon: '🦋', name: 'Critter spotter', desc: 'Spot three kinds of critters', test: (g) => Object.keys(S(g).flags.critters || {}).length >= 3, unlock: 'acc_leafcape' },
  { id: 'party', icon: '🎉', name: 'Party animal', desc: 'Throw 3 dance parties', test: (g) => (S(g).stats.parties || 0) >= 3 },
  { id: 'dressup', icon: '👑', name: 'Dress-up day', desc: 'Watch a friend wear something', test: (g) => usedAny(g, 'wear_hat') + usedAny(g, 'wear_neck') + usedAny(g, 'wear_face') >= 1, unlock: 'acc_mushroomcap' },
  { id: 'music', icon: '🥁', name: 'Little band', desc: 'Watch a friend play music', test: (g) => usedAny(g, 'music') >= 1 },
  { id: 'nap', icon: '🛏️', name: 'Sweet dreams', desc: 'Watch a friend nap in a bed', test: (g) => usedAny(g, 'sleep') >= 1 },
  { id: 'friends', icon: '💞', name: 'Best friends', desc: 'Reach best friends with someone', test: (g) => chars(g).some((c) => (c.brain?.s.bond || 0) >= 60), unlock: 'col_sunset' },
  { id: 'devoted', icon: '💖', name: 'Devoted', desc: 'Reach the deepest bond', test: (g) => chars(g).some((c) => (c.brain?.s.bond || 0) >= 85), unlock: 'skin_pond' },
  { id: 'family', icon: '🏡', name: 'Full hollow', desc: 'Live with three friends', test: (g) => chars(g).length >= 3 },
  { id: 'nightowl', icon: '🦉', name: 'Night owl', desc: 'Visit the hollow at night', test: (g) => g.living?.tod === 'night', unlock: 'acc_moonpin' },
  { id: 'earlybird', icon: '🐦', name: 'Early bird', desc: 'Visit the hollow in the morning', test: (g) => g.living?.tod === 'morning' },
  { id: 'days3', icon: '📅', name: 'Regular', desc: 'Visit on 3 different days', test: (g) => (S(g).stats.daysPlayed || []).length >= 3 },
  { id: 'days7', icon: '🗓️', name: 'A whole week', desc: 'Visit on 7 different days', test: (g) => (S(g).stats.daysPlayed || []).length >= 7 },
  { id: 'nest5', icon: '🪺', name: 'Cozy nest', desc: 'Keep 5 treasures in the nest', test: (g) => (S(g).nest || []).length >= 5 },
  { id: 'answers', icon: '📝', name: 'Getting to know you', desc: 'Answer 5 questions from your friends', test: (g) => (S(g).player.facts || []).filter((f) => f.type.startsWith('q_')).length >= 5 },
  { id: 'diary', icon: '📔', name: 'Dear diary', desc: 'Read a diary entry', test: (g) => !!S(g).flags.readDiary },
  { id: 'stylist', icon: '🎨', name: 'Little stylist', desc: 'Give a friend a new look', test: (g) => (S(g).flags.restyled || 0) >= 1, unlock: 'acc_flowercrown' },
  { id: 'photo', icon: '📷', name: 'Say cheese', desc: 'Take a photo in photo mode', test: (g) => (S(g).flags.photos || 0) >= 1, unlock: 'acc_heartglasses' },
  { id: 'bridge', icon: '🌉', name: 'Over the water', desc: 'Build the bridge to the home island', test: (g) => !!S(g).home?.bridge, unlock: 'acc_bell' },
  { id: 'decorator', icon: '🪴', name: 'Home sweet home', desc: 'Put 5 things in the garden', test: (g) => (S(g).home?.placed || []).length >= 5, unlock: 'skin_garden' },
  { id: 'gardener', icon: '🥕', name: 'Green thumbs', desc: 'Harvest the garden 3 times', test: (g) => (S(g).flags.harvests || 0) >= 3, unlock: 'acc_mushroomcap' },
  { id: 'stargazer', icon: '🌠', name: 'Star catcher', desc: 'Catch 10 falling star shards', test: (g) => (S(g).flags.shardsCaught || 0) >= 10, unlock: 'acc_starclip' },
  { id: 'album', icon: '🖼️', name: 'Photo album', desc: 'Take 10 photos', test: (g) => (S(g).flags.photos || 0) >= 10, unlock: 'skin_pond' },
  { id: 'traveller', icon: '🧳', name: 'A visitor!', desc: 'Meet a travelling witch', test: (g) => (S(g).depth?.travellers || 0) >= 1 },
  { id: 'meteors', icon: '☄️', name: 'Wish upon a shower', desc: 'Watch a meteor shower', test: (g) => (S(g).depth?.meteors || 0) >= 1 },
  { id: 'eggling', icon: '🐣', name: 'Kept it warm', desc: 'Hatch a mystery egg', test: (g) => (S(g).depth?.hatched || 0) >= 1 },
  { id: 'rivals', icon: '⚡', name: 'Friendly rivals', desc: 'Two friends become rivals', test: (g) => chars(g).some((c) => Object.values(c.data.friends || {}).some((r) => r.rival)) },
  { id: 'crush', icon: '💗', name: 'Butterflies', desc: 'Someone gets a little crush', test: (g) => chars(g).some((c) => Object.values(c.data.friends || {}).some((r) => r.crush)) },
  { id: 'firstgame', icon: '🎮', name: 'Game on', desc: 'Play a minigame', test: (g) => (S(g).games?.played || 0) >= 1 },
  { id: 'champ', icon: '🏅', name: 'Little champion', desc: 'Win 5 minigames', test: (g) => (S(g).games?.wins || 0) >= 5 },
];

export class Goals {
  constructor(game) {
    this.g = game;
    const d = S(game);
    d.diary ||= {}; d.quests ||= { done: 0, active: null, history: [] }; d.achievements ||= {}; d.unlocks ||= [];
    this.checkT = 3; this.questT = rand(150, 300);
    // parties are counted for quests and achievements
    const party = game.danceParty?.bind(game);
    if (party) game.danceParty = (...a) => { if (game.scene === 'game') S(game).stats.parties = (S(game).stats.parties || 0) + 1; return party(...a); };
  }

  // ---------- diary ----------
  /** Write (or rewrite, for today) a character's entry for a day from their real memories. */
  writeEntry(c, day = dayKey()) {
    const m = ensureMemory(c.data);
    const evs = m.events.filter((e) => e.clause && dayKey(e.when) === day);
    const seen = new Set(), picked = [];
    for (const e of [...evs].sort((a, b) => Math.abs(b.valence) - Math.abs(a.valence))) { if (seen.has(e.clause)) continue; seen.add(e.clause); picked.push(e); if (picked.length >= 5) break; }
    picked.sort((a, b) => a.when - b.when);
    const mood = c.brain?.mood || 'calm';
    const tone = /sleepy|tired/.test(mood) ? 'sleepy' : /sad|lonely|grumpy/.test(mood) ? 'sad' : picked.some((e) => e.valence > 0.5) ? 'happy' : 'calm';
    const seed = [...(c.data.id + day)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const at = (arr, k = 0) => arr[(seed + k) % arr.length];
    let text = at(OPEN[tone]) + ' ';
    if (!picked.length) text += day === dayKey() ? at(NOTHING, 1) : at(MISSED, 1);
    else text += picked.map((e, i) => { const s = e.clause.replace(/\.$/, '') + (e.count > 1 ? ` (${e.count} times!)` : ''); return i === 0 ? s.charAt(0) + s.slice(1) + '.' : `${at(LINK, i)} ${s}.`; }).join(' ');
    text += ' ' + at(CLOSE[tone], 2);
    const key = `${day}|${c.data.id}`;
    const entry = { day, cid: c.data.id, name: c.name, text, tone, n: picked.length };
    S(this.g).diary[key] = entry;
    const keys = Object.keys(S(this.g).diary); if (keys.length > 120) for (const k of keys.sort().slice(0, keys.length - 120)) delete S(this.g).diary[k];
    return entry;
  }
  /** Entries for the book, newest first. Today's are refreshed; past days are written once from what's left. */
  diaryEntries() {
    const g = this.g, today = dayKey();
    for (const c of chars(g)) {
      this.writeEntry(c, today);
      const days = new Set(ensureMemory(c.data).events.filter((e) => e.clause).map((e) => dayKey(e.when)));
      for (const d of days) if (!S(g).diary[`${d}|${c.data.id}`]) this.writeEntry(c, d);
    }
    S(g).flags.readDiary = true;
    return Object.values(S(g).diary).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.name.localeCompare(b.name)));
  }
  prettyDay(k) { return k === dayKey() ? 'Today' : prettyDay(k); }

  // ---------- quests ----------
  get active() { return S(this.g).quests.active; }
  offerQuest(force = null) {
    const g = this.g, q = S(g).quests;
    if (q.active || g.scene !== 'game') return false;
    const c = pick(chars(g).filter((x) => !x.anim.sleeping && !g.speech.sayingFor(x) && !x.using));
    if (!c) return false;
    const recent = q.history.slice(-6);
    const opts = QUESTS.filter((x) => (force ? x.id === force : !recent.includes(x.id)) && (!x.when || x.when(g)) && !x.check(g, x.base ? x.base(g) : {}));
    const def = pick(opts); if (!def) return false;
    q.active = { id: def.id, cid: c.data.id, who: c.name, text: pick(def.ask), base: def.base ? def.base(g) : {}, at: Date.now() };
    g.chat.say(c, q.active.text, 'curious');
    g.ui.toast(`${c.name} has a little wish · see the 📖 Book`, { icon: '📜' });
    return true;
  }
  checkQuest() {
    const g = this.g, q = S(g).quests, a = q.active; if (!a) return;
    const def = QUESTS.find((x) => x.id === a.id);
    const c = chars(g).find((x) => x.data.id === a.cid);
    if (!def || !c) { q.active = null; return; }
    if (def.check(g, a.base || {})) {
      q.active = null; q.done++; q.history.push(def.id); if (q.history.length > 30) q.history.shift();
      g.after(0.8, () => {
        g.chat.say(c, pick(QUEST_DONE), 'joy'); c.jump(0.5);
        g.particles.burst('heart', c.x, c.y, c.headHeight, 8, {}); g.particles.burst('sparkle', c.x, c.y, c.headHeight, 10, { color: '#ffe39b' });
        g.audio.sfx('chime', { pitch: c.look.voice });
        c.brain?.add('bond', 3); c.brain?.add('mood', 10);
        remember(c, { what: 'quest:' + def.id, clause: QUEST_CLAUSE[def.id] || 'you helped me with a little wish', kind: 'care', valence: 0.8 });
        g.ui.toast(`Quest done! ${c.name} is so happy 💛`, { icon: '📜' });
        g.shards?.add?.(3, 'quest');
      });
    } else if (Date.now() - a.at > 20 * 60 * 1000) {
      q.active = null; q.history.push(def.id);
      if (!c.anim.sleeping) g.chat.say(c, pick(QUEST_NEVERMIND), 'content');
    }
  }
  questInfo() { const a = this.active; if (!a) return null; const def = QUESTS.find((x) => x.id === a.id); return def ? { ...a, how: def.how, act: def.act } : null; }

  // ---------- achievements ----------
  checkAchievements() {
    const g = this.g, got = S(g).achievements;
    const w = (S(g).flags.weathersSeen ||= []); if (g.scene === 'game' && !w.includes(g.weather) && g.weather !== 'clear') w.push(g.weather);
    for (const a of ACHIEVEMENTS) {
      if (got[a.id]) continue;
      let ok = false; try { ok = a.test(g); } catch { ok = false; }
      if (!ok) continue;
      got[a.id] = Date.now();
      let extra = '';
      if (a.unlock && !S(g).unlocks.includes(a.unlock)) { S(g).unlocks.push(a.unlock); const cos = COSMETICS[a.unlock]; if (cos) extra = ` · unlocked ${cos.icon} ${cos.name}`; }
      g.ui.toast(`${a.icon} ${a.name}${extra}`, { icon: '🏆', ms: 3600 });
      g.after(0.6, () => g.shards?.add?.(5, 'award'));
      g.audio.sfx('chime', { pitch: 1.25 });
      g.particles.burst('confetti', 0, 0.1, 0.3, 18);
      g.save.markDirty?.();
    }
  }

  // ---------- collection ----------
  collection() {
    const found = S(this.g).discovered || {};
    const cats = {};
    for (const e of CATALOGUE) { const k = e.tags.category || 'thing'; (cats[k] ||= []).push({ name: e.name, emoji: e.emoji, found: found[e.name] || null }); }
    const extra = Object.entries(found).filter(([k]) => !CATALOGUE.some((e) => e.name === k)).map(([k, v]) => ({ name: v.name || k, emoji: v.emoji || '✨', found: v }));
    if (extra.length) cats['your own inventions'] = extra;
    return { cats, total: CATALOGUE.length, found: Object.keys(found).length };
  }

  update(dt) {
    const g = this.g;
    if (g.scene !== 'game' || !chars(g).length) return;
    this.checkT -= dt;
    if (this.checkT <= 0) { this.checkT = 2.5; this.checkQuest(); this.checkAchievements(); }
    this.questT -= dt;
    if (this.questT <= 0) { this.questT = this.offerQuest() ? rand(420, 720) : rand(90, 180); }
  }
}
export { dayKey };
