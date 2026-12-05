// Registry of every dialogue data module. Each intent file exports
//   { intent, min, lines: `tags|text\n...` }
// and fragments.js / special.js export { groups: { name: { min, lines } } }.
// Line format: optional space-separated tags, a "|", then the text.
//   tags: moods (happy excited calm sleepy sad grumpy anxious curious), traits (shy bold tidy messy playful serious),
//         bond (stranger acquaintance friend best devoted, with + / - for "and above / and below"),
//         time (morning day evening night), weather (clear rain snow mist petals), energy (tired energetic), species (witch critter)
//   text may start with (emotion) and end with [no] (refuses the request) or [act:name].
//   slots: {playerName} {itemName} {favouriteItem} {lastThingWeDid} {foodMentioned} {mood} {timeAgo} {weather} {otherCharacter}
//          {memoryFact} {name} {placeMentioned} {nameMentioned} {slang} {timeOfDay} {season} {favColor} {favFood} {favThing} {learned} {emotionMentioned}
// Lines starting with // are comments.

import greeting from './greeting.js';
import howareyou from './howareyou.js';
import compliment from './compliment.js';
import insult from './insult.js';
import thanks from './thanks.js';
import love from './love.js';
import goodbye from './goodbye.js';
import catchall from './catchall.js';
import question from './question.js';
import item_praise from './item_praise.js';
import play from './play.js';
import food from './food.js';
import sleep from './sleep.js';
import ask_name from './ask_name.js';
import feelings from './feelings.js';
import feelings2 from './feelings2.js';
import self from './self.js';
import talk from './talk.js';
import requests from './requests.js';
import social from './social.js';
import short from './short.js';
import items from './items.js';
import reactionsA from './reactions-a.js';
import reactionsB from './reactions-b.js';
import reactionsC from './reactions-c.js';
import chatter from './chatter.js';
import worldLines from './world-lines.js';
import interactLines from './interact-lines.js';
import useLines from './use-lines.js';
import useLines2 from './use-lines2.js';
import styleLines from './style-lines.js';
import homeLines from './home-lines.js';
import depthLines from './depth-lines.js';
import gamesLines from './games-lines.js';
import magicLines from './magic-lines.js';
import isleLines from './isle-lines.js';
import hobbyLines from './hobby-lines.js';
import lifeLines from './life-lines.js';
import battleLines from './battle-lines.js';
import marketLines from './market-lines.js';
import summonLines from './summon-lines.js';
import fragments from './fragments.js';
import special from './special.js';

export function splitLines(s) {
  return String(s).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//'));
}

const MODULES = [greeting, howareyou, compliment, insult, thanks, love, goodbye, catchall, question, item_praise, play, food, sleep, ask_name,
  feelings, feelings2, self, talk, requests, social, short, items, reactionsA, reactionsB, reactionsC, chatter, worldLines, interactLines, useLines, useLines2, styleLines, homeLines, depthLines, gamesLines, magicLines, isleLines, hobbyLines, lifeLines, battleLines, marketLines, summonLines];

export const DATA = {};
for (const m of MODULES) {
  const groups = m.groups || { [m.intent]: { min: m.min, lines: m.lines } };
  for (const [k, g] of Object.entries(groups)) DATA[k] = { min: g.min, templates: splitLines(g.lines) };
}
export const FRAGMENTS = {};
for (const [k, g] of Object.entries(fragments.groups)) FRAGMENTS[k] = splitLines(g.lines);
export const SPECIAL = {};
for (const [k, g] of Object.entries(special.groups)) SPECIAL[k] = splitLines(g.lines);

// personal quirks: "pre:", "post:" or "solo:" + text
export const QUIRK_POOL = splitLines(fragments.quirks).map((l) => {
  const m = l.match(/^(pre|post|solo):\s*(.*)$/);
  return m ? { pos: m[1], text: m[2] } : { pos: 'solo', text: l };
});
