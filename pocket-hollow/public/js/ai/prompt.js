// Prompt construction for Smart Mode (phase 20). Kept tiny so small local models stay fast:
// a persona card + rules (system), 3–5 example lines from the friend's own scripted voice pack (few-shot),
// the last few chat turns, then the player's message. Pure functions: the test script imports this too.
import { parsed, archetypeOf, fill } from '../dialogue.js';
// (same rule as brain.js traitTags; brain.js pulls in the renderer, so it isn't imported here)
const traitTags = (t) => [(t.boldness ?? 0) < 0 ? 'shy' : 'bold', (t.messiness ?? 0) < 0 ? 'tidy' : 'messy', (t.playfulness ?? 0) < 0 ? 'serious' : 'playful'];

export const VOICE = {
  shy: 'soft-spoken and a little bashful; trails off with "um" and "…", gentle and sweet',
  bold: 'loud, brave and enthusiastic; short punchy sentences and exclamation marks',
  goofy: 'silly and bouncy; makes up words, loves puns and giggles',
  scholarly: 'curious and bookish; loves little facts and "actually…", says them kindly',
  grumpysweet: 'pretends to be grumpy ("hmph", "fine") but is secretly very caring',
  dreamy: 'floaty and poetic; talks about clouds, stars and feelings',
  mischievous: 'playful trickster; giggly, loves small harmless pranks and secrets',
  noble: 'polite and gallant like a tiny knight; "indeed", "it would be my honour"',
  sleepy: 'drowsy and cosy; yawns, talks slowly, loves naps and blankets',
  chaotic: 'zippy and random; jumps between ideas, lots of energy and wonder',
};
const TRAIT_EXTRA = { shy: 'gentle', bold: 'brave', tidy: 'neat', messy: 'carefree', serious: 'thoughtful', playful: 'playful' };
const ARCH_WORDS = { shy: ['bashful', 'sweet'], bold: ['loud', 'brave'], goofy: ['silly', 'bouncy'], scholarly: ['curious', 'clever'], grumpysweet: ['grumbly', 'caring'],
  dreamy: ['dreamy', 'poetic'], mischievous: ['cheeky', 'giggly'], noble: ['polite', 'gallant'], sleepy: ['drowsy', 'cosy'], chaotic: ['zippy', 'random'] };
const BOND_WORD = { stranger: 'just met', acquaintance: 'getting to know', friend: 'friends with', close: 'close friends with', best: 'best friends with' };

/** Five trait words for the persona card. Traits drift with experience, so the card changes too. */
export function traitWords(c) {
  const arch = archetypeOf(c);
  const t = traitTags(c.data.traits || { boldness: 0, messiness: 0, playfulness: 0 });
  const words = [...(ARCH_WORDS[arch] || []), ...t.map((x) => TRAIT_EXTRA[x] || x)];
  return [...new Set(words)].slice(0, 5);
}

/** Example lines from this friend's own voice pack (and the core pool) for the same intent, mood first. */
export function exampleLines(c, intent, env = {}, n = 4, rng = Math.random) {
  const P = parsed(), arch = archetypeOf(c);
  const pools = [`v_${arch}_${intent}`, intent, `v_${arch}_catchall`, `v_${arch}_unprompted`];
  const slots = { playerName: env.playerName || 'friend', itemName: env.itemName || 'pebble', favouriteItem: env.favouriteItem || 'my pebble', weather: env.weather || 'sunshine',
    otherCharacter: env.otherCharacter || 'a friend', timeAgo: env.timeAgo || 'a while', mood: env.mood || 'calm', lastThingWeDid: env.lastThingWeDid || 'our little walk' };
  const out = [];
  for (const k of pools) {
    const list = (P[k] || []).filter((t) => !t.refuse && t.len > 6 && t.len < 120 && !t.slots.some((s) => !(s in slots)));
    if (!list.length) continue;
    const moody = list.filter((t) => t.tags.mood?.has(env.mood));
    const src = moody.length >= 2 ? moody : list;
    const seen = new Set(out.map((o) => o.text));
    for (let tries = 0; tries < 12 && out.length < n; tries++) {
      const t = src[Math.floor(rng() * src.length)];
      const text = fill(t.text, slots);
      if (seen.has(text) || /[{}]/.test(text)) continue;
      seen.add(text); out.push({ text, emotion: t.emotion || 'happy', action: t.action || null });
    }
    if (out.length >= n) break;
  }
  return out;
}

/**
 * Build chat messages. opts: { c, playerText, env, intent, log: [{who,text}], memories: [string], maxWords }
 * env needs: mood, bond, time, weather, playerName, otherCharacter, itemNames, season.
 */
export function buildMessages({ c, playerText, env = {}, intent = 'catchall', log = [], memories = [], maxWords = 28, rng = Math.random }) {
  const d = c.data, arch = archetypeOf(c);
  const species = d.look?.species || d.species || 'witch';
  const player = env.playerName || 'the visitor';
  const catches = [...(d.speech?.caught || []).slice(-2), ...(d.speech?.aiCatch || []).slice(-1)].map((x) => (typeof x === 'string' ? x : x.text)).filter(Boolean);
  const favs = d.favs ? `${d.favs.food}, ${d.favs.thing}, the colour ${d.favs.color}` : '';
  const others = (env.others || (env.otherCharacter ? [env.otherCharacter] : [])).slice(0, 3);
  const items = (env.itemNames || []).slice(-4);
  const sys = [
    `You are ${c.name}, a tiny round ${species} friend living in Pocket Hollow, a cozy floating garden island.`,
    `Voice: ${VOICE[arch] || VOICE.shy}. Personality: ${traitWords(c).join(', ')}.`,
    favs ? `You love ${favs}.` : '',
    catches.length ? `Things you like to say: ${catches.map((x) => `"${x}"`).join(', ')}.` : '',
    `Right now you feel ${env.mood || 'calm'}. It is ${env.time || 'day'}, ${env.season || 'spring'}, with ${env.weather || 'clear'} weather.`,
    others.length ? `Also here: ${others.join(', ')}.` : 'Nobody else is around.',
    items.length ? `Things lying around: ${items.join(', ')}.` : '',
    `You are ${BOND_WORD[env.bond] || 'getting to know'} ${player}.`,
    memories.length ? `What you really remember (only mention these): ${memories.slice(0, 4).join('; ')}.` : 'You have no special memories with them yet, so don’t pretend you do.',
    `Rules: answer in ONE or TWO short sentences (under ${maxWords} words), in English, in character, warm and kid-friendly.`,
    'Start with your feeling in square brackets, one of [happy] [playful] [curious] [content] [shy] [surprised] [proud] [love] [sleepy] [thinking] [excited] [sad] [grumpy] [calm].',
    'You may end with one action in curly braces: {wave} {dance} {jump} {hearts} {giggle} {spin} {sing} {blush} {yawn}.',
    'Never say you are an AI, a program, a character or in a game. No lists, no emojis spam, no scary, violent or grown-up topics; change the subject kindly instead. Never ask for personal details like addresses or real names.',
  ].filter(Boolean).join('\n');
  // few-shot: this friend's own scripted lines, already in the reply format (as a style sample, not fake turns)
  const ex = exampleLines(c, intent, env, 3 + Math.floor(rng() * 2), rng);
  const exBlock = ex.length ? '\nExamples of how you talk:\n' + ex.map((e) => `[${e.emotion}] ${e.text}${e.action ? ` {${e.action}}` : ''}`).join('\n') : '';
  const msgs = [{ role: 'system', content: sys + exBlock }];
  // the last few real turns
  const turns = log.slice(-5);
  for (const t of turns) {
    if (t.who === 'you') msgs.push({ role: 'user', content: t.text });
    else if (t.who === c.name) msgs.push({ role: 'assistant', content: `[content] ${t.text}` });
  }
  // the newest player line is already the last turn in the log during play; add it if it isn't
  const last = msgs[msgs.length - 1];
  if (!(last.role === 'user' && last.content === playerText)) msgs.push({ role: 'user', content: playerText });
  // chat templates want strictly alternating roles: merge neighbours with the same role
  const merged = [];
  for (const m of msgs) { const p = merged[merged.length - 1]; if (p && p.role === m.role && m.role !== 'system') p.content += '\n' + m.content; else merged.push({ ...m }); }
  return merged;
}

/** Tiny one-shot prompts for background tasks (diary, catchphrase, nickname). */
export function taskMessages(kind, c, extra = {}) {
  const arch = archetypeOf(c);
  const who = `You are ${c.name}, a tiny ${c.data.look?.species || 'witch'} friend in a cozy floating garden. Voice: ${VOICE[arch]}.`;
  const rules = 'Write in English, kid-friendly, cozy, lowercase is fine. Output only the line itself, no quotes, no explanation.';
  if (kind === 'diary') return [{ role: 'system', content: `${who}\n${rules}` }, { role: 'user', content: `Write one short diary line (under 22 words) about today. Things that happened: ${(extra.events || []).slice(0, 4).join('; ') || 'a quiet day in the garden'}.` }];
  if (kind === 'catchphrase') return [{ role: 'system', content: `${who}\n${rules}` }, { role: 'user', content: 'Invent one short new catchphrase you might say (2 to 6 words).' }];
  if (kind === 'nickname') return [{ role: 'system', content: `${who}\n${rules}` }, { role: 'user', content: `Invent one sweet nickname (1 to 3 words) for your friend ${extra.name || 'the visitor'}.` }];
  if (kind === 'summary') return [{ role: 'system', content: `${who}\n${rules}` }, { role: 'user', content: `Sum up these old memories in one cosy sentence (under 20 words), starting with "we": ${(extra.events || []).join('; ')}` }];
  return null;
}
