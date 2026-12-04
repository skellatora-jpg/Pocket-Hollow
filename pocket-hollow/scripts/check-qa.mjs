// Questions about the character must get an on-topic answer, the same one every time.
import { QA, FAVS } from '../public/js/qa.js';
const facts = [];
const g = { time: 0, save: { data: { player: { facts } } }, world: { characters: [] }, interact: { askAbout() {} } };
const c = { name: 'Nell', data: { id: 'abc123', favs: { color: 'lilac', food: 'plum tarts' }, traits: {}, memory: { events: [] }, itemOpinions: {} }, brain: { s: { bond: 40 }, add() {} } };
g.world.characters.push(c);
const qa = new QA(g);
const cases = [
  ["what's your favourite colour?", /lilac|green|purple|yellow|peach|pink|blue|gold|silver|coral|lavender|red|brown/],
  ['what is your favorite color', /./], ['whats ur fave colour', /./], ['fav colour?', null],
  ["what's your favourite food?", /./], ['what food do you like best?', /plum tarts/], ["what's your favourite animal", /./],
  ['which season is your favourite?', /spring|summer|autumn|winter/], ["what's your favourite weather?", /./], ["what's your favourite flower?", /./],
  ["what's your favourite song?", /./], ["what's your favourite game?", /./], ["what's your favourite place?", /./], ["what's your favourite time of day?", /./],
  ["what's your favourite book", /./], ["what's your favourite smell?", /./], ["what's your favourite sound?", /./], ["what's your favourite drink?", /./],
  ["what's your favourite dessert?", /./], ["what's your favourite number?", /./], ["what's your favourite toy?", /./], ["what's your favourite word?", /./], ['what are your hobbies? your favourite hobby?', /./],
  ['how old are you?', /./], ['where are you from?', /./], ['where do you live', /./], ['do you have a family?', /./], ['who is your best friend?', /you/],
  ['what are you scared of?', /./], ["what's your dream?", /./], ['what do you do all day?', /./], ['can you do magic?', /./], ['what do you eat?', /plum tarts/],
  ['do you dream?', /./], ["when's your birthday?", /./], ['what makes you happy?', /./], ['what makes you sad?', /./], ['what are you thinking about?', /./],
  ['are you real?', /./], ['why do you wear a hat?', /./], ['do you like me?', /./], ['do you like frogs?', /frogs/], ['do you like rain?', /rain/],
];
let bad = 0;
for (const [q, want] of cases) {
  const r = qa.handle(c, q);
  const ok = want === null ? true : !!(r && want.test(r.text));
  if (!ok) { bad++; console.log('✗', q, '→', r?.text); } else if (r) console.log('  ', q.padEnd(44), '→', r.text);
}
// consistency + why + me too
const a1 = qa.handle(c, "what's your favourite colour?").text, a2 = qa.handle(c, "what's your favourite colour?").text;
const colour = FAVS.colour.opts[c.data.qa.colour].a;
if (!a1.includes(colour) || !a2.includes(colour)) { bad++; console.log('✗ inconsistent colour', a1, '|', a2); }
console.log('   why? →', qa.handle(c, 'why?')?.text);
qa.handle(c, "what's your favourite animal?"); console.log('   me too →', qa.handle(c, 'me too!')?.text);
if (qa.handle(c, 'i like turtles') !== null) { bad++; console.log('✗ statement treated as a question'); }
console.log(bad ? `✗ ${bad} problem(s)` : `✓ ${cases.length} questions answered on topic`);
process.exit(bad ? 1 : 0);
