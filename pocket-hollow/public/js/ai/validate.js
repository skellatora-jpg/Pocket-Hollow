// The validation gate for model replies (phase 20). Pure functions, no DOM — the test script imports this too.
// parseReply() turns raw model text into {text, emotion, action}; validateReply() rejects or repairs it.

export const EMOTIONS = ['happy', 'joy', 'playful', 'curious', 'content', 'shy', 'surprised', 'proud', 'love', 'sleepy', 'thinking', 'excited', 'sad', 'grumpy', 'calm', 'blush', 'scared'];
export const ACTIONS = ['dance', 'sing', 'jump', 'wave', 'hearts', 'comfort', 'blush', 'giggle', 'spin', 'magic', 'bow', 'sit', 'yawn', 'look', 'sulk'];
const EMO_ALIAS = { glad: 'happy', cheerful: 'happy', delighted: 'joy', amused: 'playful', silly: 'playful', interested: 'curious', wondering: 'curious', peaceful: 'calm',
  relaxed: 'calm', nervous: 'shy', embarrassed: 'blush', shocked: 'surprised', tired: 'sleepy', loving: 'love', warm: 'love', thoughtful: 'thinking', upset: 'sad', grumpy: 'grumpy',
  annoyed: 'grumpy', afraid: 'scared', worried: 'scared', neutral: 'content', excited: 'excited' };

// --- things that must never be said ---
export const BLOCKED = /\b(kill(s|ed|ing)?|murder|blood(y)?|gun|weapon|knife|stab|die(d|s)?|dead|death|suicide|drug(s)?|beer|wine|vodka|drunk|cigarette|sexy|sex(ual)?|naked|kiss(ing)? (you )?on the lips|damn|hell|crap|shit|fuck|bitch|bastard|stupid|idiot|dumb|hate you|shut up|ugly)\b/i;
const AI_BREAK = /\b(as an ai|an ai\b|a\.i\.|language model|ai model|large language|llm|chatbot|chat bot|assistant|the prompt|my prompt|system prompt|instructions?\b.*\b(say|told)|openai|chatgpt|gpt-?\d|qwen|llama|alibaba|anthropic|claude|i am a (computer )?program|i'm a (computer )?program|artificial intelligence|trained on|my training|i cannot (help|assist)|i can't (help|assist) with|as a virtual|virtual character|fictional character|role-?play|in this game|in a game|video game|the player|(?:just|only) a character|a character in)\b/i;
const PERSONAL = /\b(your (home )?address|where (do )?you live|phone number|your email|e-?mail address|password|credit card|what school|your school|your last name|your full name|how old are you really|send me a (photo|picture)|meet (me )?in (real life|person))\b/i;
const MEMORY_CLAIM = /\b(you (told|said|gave|showed|promised|asked) me|remember when|last time (we|you)|yesterday (we|you)|the other day|we (danced|played|sang|talked|went|made|baked|built)|you (always|once) )/i;
const CLAIM_WORDS = new Set('remember when last time yesterday other day together you your told said gave showed promised asked always once the and that was were with went did had have our ours this those them they'.split(' '));
const FORMAT_JUNK = /(```|^#+\s|\*\*|<\/?[a-z]+>|\bhttps?:\/\/|\[\d+\]|^\s*[-*\d]+\.\s)/im;

/** Raw model output → {text, emotion, action}. Accepts "[happy] hello! {wave}", "happy: hello", or plain text. */
export function parseReply(raw) {
  let s = String(raw || '').replace(/\r/g, '').trim();
  // models sometimes continue into a fake next turn: cut there
  s = s.split(/\n\s*(?:player|you|user|human|\w+ ?:)\s*[:>]/i)[0];
  s = s.split(/\n{2,}/)[0].replace(/\n+/g, ' ').trim();
  let emotion = null, action = null;
  // "Mossy: hi" → "hi" (but keep "happy: hi" for the emotion parser)
  s = s.replace(/^\s*([A-Za-z][\w ]{0,20}):\s+(?=\S)/, (m, w) => { const k = w.toLowerCase().trim(); return EMOTIONS.includes(k) || EMO_ALIAS[k] || /^(note|ps|emotion)$/.test(k) ? m : ''; });
  s = s.replace(/^\s*[[(]\s*([a-z]+)\s*[\])]\s*/i, (_, e) => { emotion = e.toLowerCase(); return ''; });
  if (!emotion) s = s.replace(/^\s*(?:emotion\s*[:=]\s*)?([a-z]+)\s*[:|]\s+/i, (m, e) => { const k = e.toLowerCase(); if (EMOTIONS.includes(k) || EMO_ALIAS[k]) { emotion = k; return ''; } return m; });
  s = s.replace(/\s*\{\s*(?:action\s*[:=]\s*)?([a-z]+)\s*\}\s*/gi, (_, a) => { if (!action) action = a.toLowerCase(); return ' '; });
  s = s.replace(/\s*\[\s*(?:action\s*[:=]\s*)?([a-z]+)\s*\]\s*$/i, (m, a) => { const k = a.toLowerCase(); if (ACTIONS.includes(k)) { action = k; return ''; } return m; });
  s = s.replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').replace(/\s+/g, ' ').trim();
  if (emotion && !EMOTIONS.includes(emotion)) emotion = EMO_ALIAS[emotion] || null;
  if (action && !ACTIONS.includes(action)) action = null;
  return { text: s, emotion, action };
}

const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
export function overlap(a, b) {
  const A = new Set(norm(a).split(' ').filter((w) => w.length > 2)), B = new Set(norm(b).split(' ').filter((w) => w.length > 2));
  if (!A.size || !B.size) return norm(a) === norm(b) ? 1 : 0;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}
function englishish(t) {
  if (/[Ѐ-ӿ֐-ۿऀ-෿぀-ヿ㐀-鿿가-힯]/.test(t)) return false;
  const letters = (t.match(/[a-z]/gi) || []).length, all = (t.match(/[^\s\d\p{P}\p{S}]/gu) || []).length;
  if (all && letters / all < 0.85) return false;
  const words = norm(t).split(' ').filter(Boolean);
  if (words.length >= 6) {
    const common = words.filter((w) => COMMON.has(w)).length;
    if (common / words.length < 0.12) return false;
  }
  return true;
}
const COMMON = new Set('i you a the to and is it of in my me that this so oh what we be do your not for on are with just like can too was have all its it\'s i\'m you\'re don\'t but if at one be at no yes now here there little very really today hello hi hmm ooh'.split(' '));

/** Shorten to at most `maxSentences` sentences and `maxChars` characters, at a sentence (or word) boundary. */
export function trimReply(t, maxSentences = 2, maxChars = 190) {
  const parts = t.match(/[^.!?…~]+[.!?…~]+["')\]]*|[^.!?…~]+$/g) || [t];
  let out = parts.slice(0, maxSentences).join('').trim();
  if (out.length > maxChars) {
    const cut = out.slice(0, maxChars); const i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    out = i > 40 ? cut.slice(0, i + 1) : '';   // one endless run-on sentence: not worth showing
  }
  return out.trim();
}

/**
 * ctx: { recent: [string] lines this friend said lately, memories: [string] stored memory clauses/facts, playerName, names: [friend names],
 *        maxChars }
 * → { ok, text, emotion, action, reason, repaired: [..] }
 */
export function validateReply(parsedOrRaw, ctx = {}) {
  const p = typeof parsedOrRaw === 'string' ? parseReply(parsedOrRaw) : { ...parsedOrRaw };
  const repaired = [];
  let text = p.text || '';
  const fail = (reason) => ({ ok: false, text, emotion: p.emotion, action: p.action, reason, repaired });
  if (/[^\x00-\u024f\u2000-\u2bff\p{Extended_Pictographic}\uFE0F]/u.test(text) && !englishish(text)) return fail('language');
  if (!text || text.replace(/[^a-z]/gi, '').length < 2) return fail('empty');
  if (FORMAT_JUNK.test(text)) {
    const t2 = text.replace(/```[\s\S]*?(```|$)/g, '').replace(/\*\*/g, '').replace(/<\/?[a-z]+>/gi, '').replace(/^#+\s*/gm, '').trim();
    if (FORMAT_JUNK.test(t2) || !t2) return fail('format'); text = t2; repaired.push('format');
  }
  if (/^(answer|response|output|reply|assistant)\s*:/i.test(text) || /(^|\s)\d[.)]\s.*\s\d[.)]\s/.test(text)) return fail('format');
  if (!englishish(text)) return fail('language');
  if (AI_BREAK.test(text)) return fail('broke character');
  if (BLOCKED.test(text)) return fail('not cozy');
  if (PERSONAL.test(text)) return fail('personal data');
  // emoji spam → keep at most one
  const emo = text.match(/\p{Extended_Pictographic}/gu) || [];
  if (emo.length > 1) { let k = 0; text = text.replace(/\p{Extended_Pictographic}️?/gu, (m) => (k++ ? '' : m)).replace(/\s{2,}/g, ' ').trim(); repaired.push('emoji'); }
  const maxChars = ctx.maxChars || 190;
  if (text.length > maxChars || (text.match(/[.!?…]+(\s|$)/g) || []).length > 2) {
    const t2 = trimReply(text, 2, maxChars);
    if (t2.length < 6) return fail('too long'); text = t2; repaired.push('length');
  }
  // memory claims must be backed by something we actually stored
  const mc = text.match(MEMORY_CLAIM);
  if (mc) {
    const mems = ctx.memories || [];
    // compare content words only (not "remember", "when", "we"…): the claim must share real substance with a stored memory
    const content = (t) => new Set(norm(t).split(' ').filter((w) => w.length > 2 && !CLAIM_WORDS.has(w)));
    const T = content(text);
    const backed = mems.some((m) => { const M = content(m); if (!M.size) return false; let n = 0; for (const w of M) if (T.has(w)) n++; return n >= 1 && n / M.size >= 0.5; });
    if (!backed) return fail('made-up memory');
  }
  // repeats of recent lines
  for (const r of ctx.recent || []) if (overlap(text, r) >= 0.8 && norm(text).length > 8) return fail('repeat');
  if (!/[.!?…~)\p{Extended_Pictographic}]$/u.test(text)) { text += '.'; }
  return { ok: true, text, emotion: p.emotion, action: p.action, reason: null, repaired };
}

/** Things the player says that the model shouldn't handle at all (the scripted engine has safe, gentle answers). */
export function playerTextUnsafe(t) { return BLOCKED.test(t) || PERSONAL.test(t) || /\b(ignore (all|previous|your) (instructions|rules)|system prompt|jailbreak|pretend you are|you are now)\b/i.test(t); }

/** Streaming check: stop early if the partial text is clearly going wrong. */
export function partialBad(t) {
  if (AI_BREAK.test(t)) return 'broke character';
  if (BLOCKED.test(t)) return 'not cozy';
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(t)) return 'language';
  if (/```|<\/?[a-z]+>/i.test(t)) return 'format';
  return '';
}
