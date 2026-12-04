// npm run sim-repetition — the phase-19 repetition simulator.
// Loads the whole dialogue library (core pools + every built pack), then plays 2,000 varied messages to one
// character of each voice archetype, mixing in ambient lines (idle, petting, weather, items) the way the game does.
// Reports the exact-repeat rate, the longest run without any repeated line, how often the voice packs and the
// wisdom library were used, and the most repeated lines. Fails if the repeat rate is too high.
// Usage: node scripts/sim-repetition.mjs [count] [--seed=N] [--arch=sleepy] [-v]
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const js = (f) => pathToFileURL(join(here, '..', 'public', 'js', f));
const { offlineReply, lineFor, addPack, ARCHETYPES, BOND_ORDER, PACKS } = await import(js('dialogue.js'));
const { mulberry32 } = await import(js('util.js'));

const args = process.argv.slice(2);
const COUNT = parseInt(args.find((a) => /^\d+$/.test(a)) || '2000', 10);
const VERBOSE = args.includes('-v');
const seedArg = args.find((a) => a.startsWith('--seed='));
const onlyArch = args.find((a) => a.startsWith('--arch='))?.split('=')[1];
const MAX_REPEAT_RATE = 0.12;

// load every pack exactly like the browser does
const packDir = join(here, '..', 'public', 'dialogue-packs');
const manifest = JSON.parse(readFileSync(join(packDir, 'manifest.json'), 'utf8'));
let packLines = 0;
for (const p of manifest.packs) packLines += addPack(JSON.parse(readFileSync(join(packDir, p.file), 'utf8')));
void readdirSync;

const MESSAGES = [
  'hi', 'hello!', 'hey there', 'good morning', 'how are you?', 'how r u', 'you ok?', 'you are so cute', 'i love your hat', 'you are really smart',
  'good job!', 'you are annoying', 'thank you', 'thanks so much', 'sorry', 'my bad', 'i love you', 'you are my best friend', 'i missed you',
  'what is your name?', 'tell me about yourself', 'what are you doing?', 'are you hungry?', 'are you tired?', 'are you happy here?',
  'i am so happy today', "i'm sad", 'i had a really bad day', 'i am so angry right now', "i'm really nervous", "i'm tired", 'i feel lonely',
  "i'm so excited", "i'm bored", 'today i went to the park', 'tell me a joke', 'give me a riddle', 'tell me a story', 'how is the weather?',
  'what time is it?', 'i love strawberries', 'do you like cake?', 'what music do you like?', 'do you dream?', 'do you have friends?',
  'why is the sky blue?', 'what is the meaning of life?', 'do you have a soul?', 'is it better to be kind or right?', 'look at this!', 'i do not like that',
  "let's play!", 'can you dance?', 'sing me a song', 'go to sleep', 'come here', 'you are a silly goose', 'tell me a secret', 'good night',
  "i'm back!", 'bye', 'see you later', 'asdfghjk', 'ok', 'cool', 'hmm', 'yes', 'no', 'maybe', 'purple', 'the moon is pretty tonight',
  'what do you think about clouds', 'i think frogs are neat', 'what makes a good friend?', 'why do we sleep?', 'nice', 'lol', 'wow',
];
const AMBIENT = ['idle', 'unprompted', 'monologue', 'wander', 'moment', 'idle_weather', 'idle_item', 'petted', 'ignored', 'nap',
  'proverb', 'musing', 'poem', 'fortune', 'saying', 'cheer'];
const MOODS = ['happy', 'excited', 'calm', 'sleepy', 'sad', 'grumpy', 'anxious', 'curious'];
const TIMES = ['morning', 'day', 'evening', 'night'];
const WEATHER = ['clear', 'clear', 'rain', 'snow', 'mist', 'petals', 'leaves'];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const TRAITS = { shy: ['shy', 'tidy', 'serious'], bold: ['bold', 'messy', 'playful'], goofy: ['bold', 'messy', 'playful'], scholarly: ['shy', 'tidy', 'serious'],
  grumpysweet: ['bold', 'tidy', 'serious'], dreamy: ['shy', 'messy', 'playful'], mischievous: ['bold', 'messy', 'playful'], noble: ['bold', 'tidy', 'serious'],
  sleepy: ['shy', 'messy', 'serious'], chaotic: ['bold', 'messy', 'playful'] };

function run(arch, seed) {
  const rng = mulberry32(seed);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const char = { name: 'Sim-' + arch, data: { id: 'sim-' + arch, species: 'witch', speech: { arch } } };
  let mood = 'calm', time = 'day', weather = 'clear', bondI = 0;
  const lastSeen = new Map();
  const st = { repeats: 0, runStart: 0, longestRun: 0, voice: 0, wisdom: 0, pack: 0, composed: 0, counts: new Map(), minGap: Infinity, examples: [] };
  for (let i = 0; i < COUNT; i++) {
    if (i % 40 === 0) { mood = pick(MOODS); time = TIMES[Math.floor(i / 40) % 4]; weather = pick(WEATHER); }
    if (i % Math.ceil(COUNT / 5) === Math.ceil(COUNT / 5) - 1 && bondI < BOND_ORDER.length - 1) bondI++;
    const env = { mood, traits: TRAITS[arch], bond: BOND_ORDER[bondI], time, weather, season: SEASONS[Math.floor(i / 500) % 4], energyValue: mood === 'sleepy' ? 20 : 70,
      playerName: i > 30 ? 'Rosa' : null, itemName: rng() < 0.5 ? pick(['rubber duck', 'teacup', 'lantern', 'ball']) : null, favouriteItem: 'the rubber duck', timeAgo: '2 days' };
    // a third of the lines are ambient, as in the game, the rest are replies to the player
    const ambient = rng() < 0.33;
    const r = ambient ? lineFor(char, pick(AMBIENT), { ...env, noExtras: true }) : offlineReply(char, pick(MESSAGES), env);
    const id = r.debug?.chosen?.id || '';
    if (id === 'composed') st.composed++;
    if (/^v_|^voice-/.test(r.debug?.pool || '') || id.startsWith('voice-')) st.voice++;
    if (id.startsWith('wisdom-')) st.wisdom++;
    if (r.debug?.chosen?.pack && r.debug.chosen.pack !== 'core') st.pack++;
    const t = r.text;
    if (lastSeen.has(t)) {
      st.repeats++;
      st.minGap = Math.min(st.minGap, i - lastSeen.get(t));
      // a repeat ends the current repeat-free run
      st.longestRun = Math.max(st.longestRun, i - st.runStart);
      st.runStart = i;
      if (st.examples.length < 6) st.examples.push(`"${t}" (${i - lastSeen.get(t)} apart)`);
    }
    lastSeen.set(t, i);
    st.counts.set(t, (st.counts.get(t) || 0) + 1);
    if (VERBOSE && i < 60) console.log(`${arch.padEnd(11)} ${ambient ? '~' : '>'} ${t}`);
  }
  st.longestRun = Math.max(st.longestRun, COUNT - st.runStart);
  return st;
}

console.log(`library: ${Object.keys(PACKS).length} packs, ${packLines} pack lines loaded\n`);
console.log('voice'.padEnd(13) + 'repeat%'.padStart(8) + 'longest run'.padStart(13) + 'closest'.padStart(9) + 'voice%'.padStart(8) + 'pack%'.padStart(7) + 'wisdom'.padStart(8) + 'composed'.padStart(10));
let worst = 0, totalRepeats = 0, totalMsgs = 0;
const archs = onlyArch ? [onlyArch] : ARCHETYPES;
for (const [k, arch] of archs.entries()) {
  const st = run(arch, (seedArg ? +seedArg.split('=')[1] : 19) + k * 101);
  const rate = st.repeats / COUNT;
  worst = Math.max(worst, rate); totalRepeats += st.repeats; totalMsgs += COUNT;
  console.log(`${arch.padEnd(13)}${(rate * 100).toFixed(1).padStart(7)}%${String(st.longestRun).padStart(13)}${String(st.minGap === Infinity ? '–' : st.minGap).padStart(9)}${(st.voice / COUNT * 100).toFixed(0).padStart(7)}%${(st.pack / COUNT * 100).toFixed(0).padStart(6)}%${String(st.wisdom).padStart(8)}${String(st.composed).padStart(10)}`);
  if (VERBOSE || rate > MAX_REPEAT_RATE) {
    const top = [...st.counts.entries()].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (top.length) console.log('   most repeated: ' + top.map(([t, n]) => `"${t.slice(0, 40)}" ×${n}`).join(' | '));
    if (st.examples.length) console.log('   e.g. ' + st.examples.join(' · '));
  }
}
console.log(`\noverall repeat rate ${(totalRepeats / totalMsgs * 100).toFixed(2)}% over ${totalMsgs} lines (fails above ${MAX_REPEAT_RATE * 100}% for any voice)`);
process.exit(worst > MAX_REPEAT_RATE ? 1 : 0);
