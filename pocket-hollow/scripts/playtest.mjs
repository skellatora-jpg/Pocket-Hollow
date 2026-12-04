// npm run playtest — simulates 300 varied player messages to one character and prints the replies,
// then reports repetition statistics. Usage: node scripts/playtest.mjs [count] [--quiet] [--seed=N]
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const js = (f) => pathToFileURL(join(here, '..', 'public', 'js', f));
const { offlineReply, BOND_ORDER, factClause } = await import(js('dialogue.js'));
const { mulberry32 } = await import(js('util.js'));

const args = process.argv.slice(2);
const COUNT = parseInt(args.find((a) => /^\d+$/.test(a)) || '300', 10);
const QUIET = args.includes('--quiet');
const seedArg = args.find((a) => a.startsWith('--seed='));
const rng = mulberry32(seedArg ? +seedArg.split('=')[1] : 7);
const pick = (a) => a[Math.floor(rng() * a.length)];

const MESSAGES = [
  'hi', 'hello!', 'hey there', 'heyyy', 'good morning', 'how are you?', 'how r u', 'how are you feeling today?', 'you ok?',
  'you are so cute', 'i love your hat', 'you are really smart', 'good job!', 'you look pretty today',
  'you are dumb', 'shut up', 'i hate you', 'you are annoying',
  'thank you', 'thanks so much', 'ty', 'sorry', 'i am sorry, i did not mean it', 'my bad',
  'i love you', 'love you lots', 'you are my best friend', 'i missed you',
  'what is your name?', 'who are you?', 'my name is Rosa', 'call me Theo', "i'm Juniper",
  'tell me about yourself', 'are you a witch?', 'how old are you', 'what is your favourite color?', 'do you like music?',
  'what are you doing?', 'wyd', 'are you hungry?', 'are you tired?', 'are you happy here?', 'are you sad?',
  'i am so happy today', 'i feel great', "i'm sad", 'i had a really bad day', 'i am so angry right now', "i'm really nervous about my exam",
  "i'm tired", 'i feel lonely', "i'm so excited for tomorrow", "i'm bored", "i'm not sad anymore",
  'today i went to the park', 'i had a long day at work', 'school was hard today',
  'tell me a joke', 'give me a riddle', 'tell me a story', 'how is the weather?', 'it is raining here', 'what time is it?',
  'i had pizza for dinner', 'i love strawberries', 'do you like cake?', 'i made pancakes this morning',
  'what music do you like?', 'do you dream?', 'i had a weird dream', 'do you have friends?', 'my dog is called Biscuit', 'i have a cat named Mochi',
  'why is the sky blue?', 'how do birds fly?', 'what is the meaning of life?', 'do you have a soul?', 'what happens when we die?',
  'do you like the ball?', 'look at this!', 'i got you a present', 'i do not like that', 'that is ugly',
  "let's play!", 'want to play tag?', 'can you dance?', 'sing me a song', 'go to sleep', 'take a nap',
  'come here', 'jump!', 'do a spin', 'wave at me', 'cast a spell',
  'you are a silly goose', 'boop', 'your hat is too big', 'tell me a secret', 'can you keep a secret?',
  'good night', 'nighty night', "i'm back!", 'did you miss me?', 'bye', 'see you later', 'gotta go',
  'asdfghjk', 'blorp zxcv', 'ok', 'cool', 'hmm', 'yes', 'yeah', 'no', 'nope', 'maybe', 'i dunno',
  'i like reading books', 'my favourite food is sushi', 'i live in a small town', 'i am learning piano',
  'what do you think about clouds', 'purple', 'the moon is pretty tonight', 'i think frogs are neat', 'wanna hear something funny',
];
const MOODS = ['happy', 'excited', 'calm', 'sleepy', 'sad', 'grumpy', 'anxious', 'curious'];
const TIMES = ['morning', 'day', 'evening', 'night'];
const WEATHER = ['clear', 'clear', 'rain', 'snow', 'mist', 'petals'];

const char = { name: 'Fern', data: { id: 'playtest-fern', species: 'witch' } };
const memories = [];
let playerName = null, bondI = 0, mood = 'calm', time = 'day', weather = 'clear', lastThing = null;
const stats = { intents: {}, extras: {}, composed: 0, texts: new Map(), templateHits: new Map(), maxRepeatGap: Infinity };
const history = [];

for (let i = 0; i < COUNT; i++) {
  // the world slowly changes during the session
  if (i % 25 === 0) { mood = pick(MOODS); time = TIMES[Math.floor(i / 25) % 4]; weather = pick(WEATHER); }
  if (i % 50 === 49 && bondI < BOND_ORDER.length - 1) bondI++;
  const msg = pick(MESSAGES);
  const mem = memories.length ? pick(memories) : null;
  const r = offlineReply(char, msg, {
    mood, traits: ['shy', 'tidy', 'playful'], bond: BOND_ORDER[bondI], time, weather, energyValue: mood === 'sleepy' ? 20 : 70,
    playerName, memoryFact: mem, lastThingWeDid: lastThing, favouriteItem: i > 100 ? 'the rubber duck' : null, season: 'spring',
    itemName: /ball|this|present|that/.test(msg) ? pick(['ball', 'rubber duck', 'teacup']) : null, timeAgo: '2 days',
  });
  const ent = r.debug.det?.entities;
  if (ent?.names[0]) { playerName = ent.names[0]; memories.push(`you told me your name`); }
  for (const f of ent?.facts || []) { const c = factClause(f); if (c) memories.push(`you told me ${c}`); }
  if (i === 120) memories.push('you gave me the rubber duck');
  if (r.intent === 'play') lastThing = 'that game of tag';
  if (r.intent === 'dance') lastThing = 'our little dance';
  stats.intents[r.intent] = (stats.intents[r.intent] || 0) + 1;
  for (const e of r.debug.extras) { const k = e.split(' ')[0]; stats.extras[k] = (stats.extras[k] || 0) + 1; }
  if (r.debug.chosen?.id === 'composed') stats.composed++;
  const id = r.debug.chosen?.id;
  if (id && id !== 'composed') {
    if (stats.templateHits.has(id)) stats.maxRepeatGap = Math.min(stats.maxRepeatGap, i - stats.templateHits.get(id));
    stats.templateHits.set(id, i);
  }
  stats.texts.set(r.text, (stats.texts.get(r.text) || 0) + 1);
  history.push({ i, msg, r });
  if (!QUIET) console.log(`${String(i + 1).padStart(3)} [${mood}/${BOND_ORDER[bondI]}/${time}/${weather}] > ${msg}\n    ${r.intent.padEnd(13)} ${r.text}${r.action ? `   {${r.action}}` : ''}`);
}

const uniq = stats.texts.size;
const dupes = [...stats.texts.entries()].filter(([, n]) => n > 1);
console.log('\n=== playtest summary ===');
console.log(`messages: ${COUNT}   unique replies: ${uniq} (${(uniq / COUNT * 100).toFixed(1)}%)   composed-from-fragments: ${stats.composed}`);
console.log(`closest template reuse: ${stats.maxRepeatGap === Infinity ? 'never reused' : stats.maxRepeatGap + ' replies apart'} (rule: ≥ 100 per intent pool)`);
console.log('extras:', JSON.stringify(stats.extras));
console.log('intents:', Object.entries(stats.intents).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' '));
if (dupes.length) console.log('repeated exact replies:', dupes.slice(0, 12).map(([t, n]) => `"${t}" ×${n}`).join(' | '));
