// Optional AI layer. Runs only on the server: the key is read from .env / the environment and never
// sent to the browser. Every function returns plain JSON; on any failure it returns { error } and the
// game falls back to the offline engines. Swap the implementation here without touching the game.
//
// Credentials: ANTHROPIC_API_KEY in pocket-hollow/.env (or the environment).
let Anthropic = null;
let client = null;
let sdkTried = false;

const MODEL = process.env.POCKET_HOLLOW_MODEL || 'claude-opus-5-5';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

async function getClient() {
  if (client) return client;
  if (!sdkTried) {
    sdkTried = true;
    try { Anthropic = (await import('@anthropic-ai/sdk')).default; } catch { Anthropic = null; }
  }
  if (!Anthropic || !process.env.ANTHROPIC_API_KEY) return null;
  client = new Anthropic({ timeout: 20_000, maxRetries: 1 });
  return client;
}
// warm the SDK import so hasKey() can answer synchronously
getClient().catch(() => {});

export function hasKey() { return !!(process.env.ANTHROPIC_API_KEY && (Anthropic || !sdkTried)); }

const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').slice(0, n);
const list = (a, n, m = 120) => (Array.isArray(a) ? a : []).slice(-n).map((x) => clip(x, m));

/** One JSON-schema-constrained call. Returns the parsed object or throws. */
async function ask({ system, user, schema, maxTokens = 1500 }) {
  const c = await getClient();
  if (!c) throw new Error('no-key');
  const res = await c.beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: [FALLBACK_BETA],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (res.stop_reason === 'refusal') throw new Error('refusal');
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return JSON.parse(text);
}

const EMOTIONS = ['content', 'happy', 'joy', 'love', 'shy', 'curious', 'surprised', 'scared', 'sad', 'grumpy', 'sleepy', 'proud', 'thinking', 'playful'];
const ACTIONS = ['none', 'dance', 'sing', 'play', 'yawn', 'hearts', 'blush', 'giggle', 'wave', 'jump', 'come', 'spin', 'magic', 'sit', 'bow', 'look', 'sulk', 'comfort'];

const CHAT_SYSTEM = `You voice a tiny character who lives in "Pocket Hollow", a cozy storybook night-garden pet game.
Stay fully in character. Reply with 1 or 2 very short sentences (usually under 18 words total), all lowercase, gentle and a little deadpan, like a small curious creature. Never mention being an AI, a model, or a game.
Use the memories you're given: when it fits naturally, refer back to something specific the player did or said before. Use the player's name only sometimes.
Keep everything wholesome and cozy: no violence, romance, or anything unkind. If the player is mean, be a little hurt but kind. If they ask for something inappropriate, decline sweetly in character.
Pick an emotion that matches your reply and, only if it fits, one small action.`;

const CHAT_SCHEMA = {
  type: 'object',
  properties: {
    text: { type: 'string' },
    emotion: { type: 'string', enum: EMOTIONS },
    action: { type: 'string', enum: ACTIONS },
  },
  required: ['text', 'emotion', 'action'],
  additionalProperties: false,
};

export async function chat(body = {}) {
  try {
    const ch = body.character || {};
    const w = body.world || {};
    const user = [
      `you are ${clip(ch.name, 30) || 'a little witch'}, a ${clip(ch.species, 20) || 'witch'}.`,
      `personality: ${list(ch.traits, 6, 20).join(', ') || 'gentle'}. current mood: ${clip(ch.mood, 20) || 'calm'}. bond with the player: ${clip(ch.bond, 20) || 'stranger'}.`,
      ch.favourites ? `your favourites: ${clip(JSON.stringify(ch.favourites), 200)}.` : '',
      ch.quirks?.length ? `little things you sometimes say: ${list(ch.quirks, 5, 40).join(' / ')}.` : '',
      `world: ${clip(w.time, 12)}, weather ${clip(w.weather, 12)}${w.otherCharacter ? `, your friend ${clip(w.otherCharacter, 30)} is nearby` : ''}${w.items?.length ? `, things around you: ${list(w.items, 8, 30).join(', ')}` : ''}.`,
      body.playerName ? `the player's name is ${clip(body.playerName, 30)}.` : '',
      body.memories?.length ? `memories:\n- ${list(body.memories, 12).join('\n- ')}` : 'no memories yet.',
      body.recent?.length ? `your last few lines (don't repeat them):\n- ${list(body.recent, 6).join('\n- ')}` : '',
      `the player says: "${clip(body.playerText, 300)}"`,
    ].filter(Boolean).join('\n');
    const out = await ask({ system: CHAT_SYSTEM, user, schema: CHAT_SCHEMA });
    const text = clip(out.text, 220).trim();
    if (!text) return { error: 'empty' };
    return { text, emotion: EMOTIONS.includes(out.emotion) ? out.emotion : 'happy', action: out.action && out.action !== 'none' ? out.action : null };
  } catch (e) {
    return { error: String(e?.message || e).slice(0, 80) };
  }
}

const TAG_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    allowed: { type: 'boolean' },
    category: { type: 'string', enum: ['food', 'toy', 'plant', 'animal', 'furniture', 'nature', 'clothing', 'magic', 'tool', 'instrument', 'decoration', 'vehicle', 'other'] },
    size: { type: 'string', enum: ['tiny', 'small', 'medium', 'large'] },
    colour: { type: 'string' },
    hex: { type: 'string' },
    emoji: { type: 'string' },
    edible: { type: 'boolean' }, toy: { type: 'boolean' }, scary: { type: 'boolean' }, soft: { type: 'boolean' },
    noisy: { type: 'boolean' }, shiny: { type: 'boolean' },
    temperature: { type: 'string', enum: ['cold', 'cool', 'neutral', 'warm', 'hot'] },
  },
  required: ['name', 'allowed', 'category', 'size', 'colour', 'hex', 'emoji', 'edible', 'toy', 'scary', 'soft', 'noisy', 'shiny', 'temperature'],
  additionalProperties: false,
};

export async function tag(body = {}) {
  try {
    const out = await ask({
      system: 'You tag objects for a cozy, wholesome pet game. Describe the requested object as a small toy-like version of itself. Set allowed=false for anything violent, unsafe, rude, or not suitable for a cozy all-ages game. hex is a #rrggbb colour. emoji is a single emoji.',
      user: `object: "${clip(body.name, 60)}"`,
      schema: TAG_SCHEMA,
      maxTokens: 800,
    });
    return { tags: out };
  } catch (e) {
    return { error: String(e?.message || e).slice(0, 80) };
  }
}

const COMBINE_SCHEMA = {
  type: 'object',
  properties: { name: { type: 'string' }, allowed: { type: 'boolean' }, emoji: { type: 'string' }, line: { type: 'string' } },
  required: ['name', 'allowed', 'emoji', 'line'],
  additionalProperties: false,
};

export async function combine(body = {}) {
  try {
    const out = await ask({
      system: 'You invent whimsical, wholesome results of combining two objects in a cozy pet game. name: 1-3 words, lowercase. line: a short lowercase reaction from the little character. Set allowed=false if either object or the result is not suitable for a cozy all-ages game.',
      user: `combine "${clip(body.a, 40)}" with "${clip(body.b, 40)}"`,
      schema: COMBINE_SCHEMA,
      maxTokens: 600,
    });
    return { result: out };
  } catch (e) {
    return { error: String(e?.message || e).slice(0, 80) };
  }
}

// Phase 15: tag a spell the player made up ("/cast make the moon wink") into the game's effect vocabulary.
const SPELL_EFFECTS = ['shower', 'hearts', 'glow', 'trail', 'twirl', 'halo', 'bubbles', 'tinyhat', 'giggle', 'hiccups', 'wobble', 'sneeze', 'float', 'tickle', 'colorswap', 'squeak', 'bounce', 'bloomhead', 'cloudlet', 'shrinkme', 'grow', 'swapplaces', 'sleepy', 'hover', 'dreambubble',
  'levitate', 'juggle', 'shrink', 'enlarge', 'transform', 'recolor', 'spin', 'dance', 'bloom', 'gather', 'scatter', 'stack', 'orbit', 'boing', 'copy', 'illusion',
  'fireflies', 'rainbow', 'dawn', 'dusk', 'rain', 'clearsky', 'snow', 'petals', 'leaves', 'mist', 'flowers', 'mushrooms', 'conjure', 'picnic', 'fort', 'bridge', 'breeze', 'ripples', 'lullaby', 'yawn', 'starfall', 'aurora', 'constellation'];
const SPELL_SCHEMA = {
  type: 'object',
  properties: {
    allowed: { type: 'boolean' },
    name: { type: 'string' },
    effect: { type: 'string', enum: SPELL_EFFECTS },
    param: { type: 'string' },
    modifier: { type: 'string', enum: ['none', 'glitter', 'rainbow', 'gentle', 'bouncy', 'wave', 'spiral', 'tiny', 'giant', 'echo', 'swift', 'sleepy', 'giggly'] },
    element: { type: 'string', enum: ['light', 'candy', 'wind', 'water', 'leaf', 'frost', 'gear', 'moon', 'star'] },
    school: { type: 'string', enum: ['sparkle', 'mischief', 'nature', 'tinker', 'dream', 'star'] },
    cost: { type: 'integer' },
  },
  required: ['allowed', 'name', 'effect', 'param', 'modifier', 'element', 'school', 'cost'],
  additionalProperties: false,
};
export async function spell(body = {}) {
  try {
    const out = await ask({
      system: 'You map a spell request from a cozy, wholesome witch pet game onto the game\'s effect list. Pick the closest effect, a modifier, an element and a school. name: a cute 1-3 word spell name. param: for "conjure" or "transform", the object to make (one or two words), otherwise "". cost: 3-24 mana (bigger effects cost more). Set allowed=false for anything harmful, scary, rude or unkind (pranks must stay harmless and silly).',
      user: `spell request: "${clip(body.text, 80)}"`,
      schema: SPELL_SCHEMA,
      maxTokens: 600,
    });
    return { spell: out };
  } catch (e) {
    return { error: String(e?.message || e).slice(0, 80) };
  }
}
