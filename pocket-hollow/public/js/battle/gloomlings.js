// Phase 16 data: Gloomlings (little mischief-makers from the star portal), mini-bosses, bosses,
// the element chart and the Story Trials. Nobody gets hurt: Gloomlings burst into confetti and star shards,
// witches who run out of puff just get dizzy and curl up for a nap.
import { SCHOOLS } from '../magic/spells.js';

/** The six elements are the six schools of magic. Each one is strong against the next. */
export const EL_IDS = ['nature', 'tinker', 'dream', 'mischief', 'star', 'sparkle'];
export const BEATS = { nature: 'tinker', tinker: 'dream', dream: 'mischief', mischief: 'star', star: 'sparkle', sparkle: 'nature' };
export const WHY = {
  nature: 'roots crack stone and jam little gears',
  tinker: 'alarm-clock gadgets wake up dreamy things',
  dream: 'a lullaby calms any rascal',
  mischief: 'a good prank makes stars giggle and wobble',
  star: 'starlight outshines glitter',
  sparkle: 'glitter makes flowers sneeze',
};
export const EL = (id) => SCHOOLS[id] || SCHOOLS.sparkle;   // { name, icon, shape, col }
export function mult(atk, def) { if (!atk || !def) return 1; if (BEATS[atk] === def) return 1.6; if (BEATS[def] === atk) return 0.6; return 1; }
export const weakTo = (def) => EL_IDS.find((e) => BEATS[e] === def);

// beh: what makes each one special (handled in battle.js)
// shape: body style for the procedural model
export const MINIONS = [
  { id: 'puddle', name: 'Puddle Pip', el: 'dream', hp: 34, spd: 0.05, dmg: 6, r: 0.035, col: '#8fc7ff', col2: '#cfe9ff', shape: 'drop', beh: 'split', desc: 'Slow and squishy. Splits into two tiny pips when you bop it.' },
  { id: 'bat', name: 'Boop Bat', el: 'mischief', hp: 18, spd: 0.15, dmg: 5, r: 0.028, col: '#9a7fd0', col2: '#ffb3c7', shape: 'bat', beh: 'erratic', fly: 1, desc: 'Flutters every which way and boops noses.' },
  { id: 'rock', name: 'Grumble Rock', el: 'tinker', hp: 90, spd: 0.035, dmg: 10, r: 0.05, col: '#a89a92', col2: '#d6ccc4', shape: 'rock', beh: 'tank', desc: 'Very sturdy, very grumpy. Hates being tickled by roots.' },
  { id: 'sock', name: 'Sock Sprite', el: 'mischief', hp: 22, spd: 0.12, dmg: 3, r: 0.03, col: '#ff9aa8', col2: '#fff6ea', shape: 'sock', beh: 'steal', desc: 'Grabs a little thing and runs for the portal. Bop it to get it back.' },
  { id: 'wisp', name: 'Fizz Wisp', el: 'sparkle', hp: 14, spd: 0.11, dmg: 9, r: 0.026, col: '#ffe39b', col2: '#fff6c8', shape: 'wisp', beh: 'fizz', fly: 1, desc: 'Floats close, flashes, and goes off like a sparkler. Loves lamps.' },
  { id: 'mug', name: 'Mimic Mug', el: 'tinker', hp: 40, spd: 0.07, dmg: 7, r: 0.035, col: '#ffc3a0', col2: '#fff1dc', shape: 'mug', beh: 'mimic', desc: 'Copies the last spell that hit it and shrugs that kind off.' },
  { id: 'slug', name: 'Snooze Slug', el: 'dream', hp: 46, spd: 0.04, dmg: 4, r: 0.04, col: '#c9b0f0', col2: '#f4ecff', shape: 'slug', beh: 'sleepy', desc: 'Its yawns are catching. Witches nearby cast slowly.' },
  { id: 'chum', name: 'Chill Chum', el: 'nature', hp: 36, spd: 0.07, dmg: 6, r: 0.034, col: '#bfe6ff', col2: '#ffffff', shape: 'snow', beh: 'frost', desc: 'Leaves slippy frosty patches that make witches slow.' },
  { id: 'bun', name: 'Bumble Bun', el: 'nature', hp: 28, spd: 0.1, dmg: 6, r: 0.032, col: '#ffd6e8', col2: '#fff6ea', shape: 'bun', beh: 'hop', desc: 'Hops along and bumps witches backwards.' },
  { id: 'twig', name: 'Tangle Twig', el: 'nature', hp: 32, spd: 0.06, dmg: 5, r: 0.032, col: '#a9d98a', col2: '#7fb069', shape: 'twig', beh: 'root', desc: 'Wiggles roots around a witch\'s boots so she stands still a moment.' },
  { id: 'ghost', name: 'Giggle Ghost', el: 'dream', hp: 24, spd: 0.09, dmg: 5, r: 0.032, col: '#f4ecff', col2: '#c9b0f0', shape: 'ghost', beh: 'blink', fly: 1, desc: 'Fades in and out. Spells pass right through it while it\'s see-through.' },
  { id: 'crab', name: 'Crumb Crab', el: 'tinker', hp: 30, spd: 0.09, dmg: 5, r: 0.032, col: '#ff8f6b', col2: '#ffd6c4', shape: 'crab', beh: 'snack', desc: 'Scuttles sideways towards any snacks lying around.' },
  { id: 'puff', name: 'Pillow Puff', el: 'dream', hp: 30, spd: 0.06, dmg: 3, r: 0.036, col: '#fff1dc', col2: '#ffd6e8', shape: 'cloud', beh: 'mend', desc: 'Fluffs up its friends and makes them feel better.' },
  { id: 'tot', name: 'Thunder Tot', el: 'star', hp: 32, spd: 0.06, dmg: 11, r: 0.032, col: '#a9c8ff', col2: '#ffe39b', shape: 'cloud', beh: 'dash', desc: 'Puffs up, points, then zooms in a straight line. Watch for its arrow.' },
  { id: 'moth', name: 'Moth Muddle', el: 'mischief', hp: 20, spd: 0.1, dmg: 4, r: 0.03, col: '#d9b48a', col2: '#fff1dc', shape: 'moth', beh: 'muddle', fly: 1, desc: 'Its dusty wings make witches muddle up their targets.' },
  { id: 'blob', name: 'Bubble Blob', el: 'dream', hp: 26, spd: 0.07, dmg: 2, r: 0.033, col: '#9fe3e0', col2: '#e8fffd', shape: 'drop', beh: 'bubble', desc: 'Pops a witch into a floaty bubble. A friend (or you) can tap her free.' },
  { id: 'hat', name: 'Hat Snatcher', el: 'mischief', hp: 22, spd: 0.13, dmg: 2, r: 0.028, col: '#6b5aa3', col2: '#ffe39b', shape: 'imp', beh: 'hat', desc: 'Pinches hats. Always gives them back when bopped.' },
  { id: 'gnat', name: 'Glitter Gnat', el: 'sparkle', hp: 8, spd: 0.14, dmg: 2, r: 0.018, col: '#ffe39b', col2: '#ffb3c7', shape: 'wisp', beh: 'swarm', fly: 1, desc: 'Tiny! Comes in little clouds of three.' },
  { id: 'pup', name: 'Pebble Pup', el: 'tinker', hp: 34, spd: 0.11, dmg: 6, r: 0.032, col: '#b8a99a', col2: '#fff1dc', shape: 'pup', beh: 'knock', desc: 'Bounds about knocking things over. Very waggy.' },
  { id: 'drip', name: 'Drizzle Drop', el: 'nature', hp: 22, spd: 0.08, dmg: 3, r: 0.028, col: '#8fc7ff', col2: '#ffffff', shape: 'drop', beh: 'shoot', fly: 1, desc: 'Plinks little raindrops at witches from a distance.' },
  { id: 'jelly', name: 'Wobble Jelly', el: 'sparkle', hp: 44, spd: 0.06, dmg: 6, r: 0.038, col: '#ffb3c7', col2: '#ffd6e8', shape: 'jelly', beh: 'reflect', desc: 'So wobbly that some spells bounce right off.' },
  { id: 'sprout', name: 'Static Sprout', el: 'star', hp: 28, spd: 0.05, dmg: 5, r: 0.03, col: '#ffe39b', col2: '#9fe3c8', shape: 'sprout', beh: 'shoot', desc: 'Crackles with little zaps. Fizzy, never ouchy.' },
  { id: 'comet', name: 'Comet Kit', el: 'star', hp: 26, spd: 0.16, dmg: 7, r: 0.03, col: '#cfe4ff', col2: '#ffe39b', shape: 'kit', beh: 'dash', desc: 'A speedy little star-fox. Telegraphs its zooms with a sparkly line.' },
  { id: 'lint', name: 'Lint Bunny', el: 'sparkle', hp: 16, spd: 0.12, dmg: 3, r: 0.026, col: '#e6e0f0', col2: '#ffffff', shape: 'bun', beh: 'snack', desc: 'Made of fluff from under the sofa. Rolls towards cushions.' },
];
// ---------- the other Tangle folk ----------
// The Gloomlings aren't the only things living in the Tangle (the knotty space outside the Hush). Lost things and
// leftover wishes grow into all sorts of creatures out there. They come through the star portal too.
export const TRIBES = {
  gloom: { name: 'Gloomlings', icon: '🌑', blurb: 'Grumbly little mischief-makers, grown from wishes that went a bit sour.' },
  bramble: { name: 'Bramblings', icon: '🌿', blurb: 'Prickly plant creatures from gardens somebody wished for and then forgot to water.' },
  clock: { name: 'Clockwork Critters', icon: '⚙️', blurb: 'Wind-up toys that nobody wound. They ticked off into the Tangle to find someone who would.' },
  mist: { name: 'Mistfolk', icon: '🌫️', blurb: 'Soft, drifty things made from dreams people forgot the moment they woke up.' },
  ember: { name: 'Embers', icon: '🕯️', blurb: 'Warm, sparky creatures from birthday-candle wishes. They tickle more than they singe.' },
};
const TF = (tribe, list) => list.map((m) => ({ ...m, tribe }));
MINIONS.push(
  ...TF('bramble', [
    { id: 'burr', name: 'Burr Ball', el: 'nature', hp: 30, spd: 0.1, dmg: 6, r: 0.032, col: '#9fc46a', col2: '#e7f2b8', shape: 'burr', beh: 'hop', desc: 'A round prickly seed that bounces at witches and sticks to their capes.' },
    { id: 'snap', name: 'Snapdragon', el: 'nature', hp: 40, spd: 0.05, dmg: 7, r: 0.036, col: '#7fc47a', col2: '#ff8fae', shape: 'flytrap', beh: 'root', desc: 'A potted chomper that nibbles at boots and holds a witch still for a moment.' },
    { id: 'pollen', name: 'Pollen Puffer', el: 'sparkle', hp: 18, spd: 0.09, dmg: 3, r: 0.03, col: '#fff6c8', col2: '#a9d98a', shape: 'dandelion', beh: 'muddle', fly: 1, desc: 'A drifting dandelion clock. Its fluff makes witches sneeze and aim funny.' },
    { id: 'hedge', name: 'Thornback', el: 'nature', hp: 80, spd: 0.04, dmg: 9, r: 0.045, col: '#a47a5a', col2: '#f2d6b8', shape: 'hedgehog', beh: 'tank', desc: 'A grumpy hedgehog of brambles. Curls up and shrugs off little spells.' },
    { id: 'puffcap', name: 'Puffcap', el: 'dream', hp: 36, spd: 0.05, dmg: 4, r: 0.034, col: '#ff8f8f', col2: '#fff6ea', shape: 'toadstool', beh: 'sleepy', desc: 'A spotty toadstool that puffs sleepy spores around itself.' },
  ]),
  ...TF('clock', [
    { id: 'mouse', name: 'Wind-up Mouse', el: 'tinker', hp: 22, spd: 0.14, dmg: 6, r: 0.028, col: '#c9c2d6', col2: '#ffcf4a', shape: 'mouse', beh: 'dash', desc: 'Whirrs in a straight line until its key runs down. Watch for the arrow.' },
    { id: 'cogbug', name: 'Cog Beetle', el: 'tinker', hp: 46, spd: 0.06, dmg: 6, r: 0.036, col: '#d9a55a', col2: '#fff1dc', shape: 'cogbug', beh: 'reflect', desc: 'Its shiny brass shell bounces some spells right back.' },
    { id: 'jack', name: 'Boing Box', el: 'mischief', hp: 34, spd: 0.08, dmg: 7, r: 0.034, col: '#ff9aa8', col2: '#9fe3c8', shape: 'jackbox', beh: 'hop', desc: 'A jack-in-the-box that springs about going "boing!" and bumps witches.' },
    { id: 'kettle', name: 'Kettle Kit', el: 'tinker', hp: 30, spd: 0.05, dmg: 4, r: 0.032, col: '#a9c8ff', col2: '#fff6ea', shape: 'kettle', beh: 'shoot', desc: 'Toots little puffs of warm steam from a distance. Smells like tea.' },
    { id: 'drummer', name: 'Tin Drummer', el: 'tinker', hp: 38, spd: 0.09, dmg: 5, r: 0.032, col: '#e86a6a', col2: '#ffe39b', shape: 'drummer', beh: 'knock', desc: 'Marches about drumming and knocking everything over in time.' },
  ]),
  ...TF('mist', [
    { id: 'owlet', name: 'Hush Owlet', el: 'dream', hp: 26, spd: 0.08, dmg: 3, r: 0.03, col: '#b8a6d6', col2: '#fff1dc', shape: 'owl', beh: 'sleepy', fly: 1, desc: 'Hoots a soft lullaby. Witches nearby get very yawny.' },
    { id: 'lanternfish', name: 'Lantern Fish', el: 'star', hp: 16, spd: 0.1, dmg: 9, r: 0.028, col: '#6fa0d6', col2: '#fff6a8', shape: 'fish', beh: 'fizz', fly: 1, desc: 'Swims through the air with a little light. It flashes like a sparkler when it gets close.' },
    { id: 'fogcat', name: 'Fog Cat', el: 'dream', hp: 26, spd: 0.1, dmg: 5, r: 0.03, col: '#dcd6ee', col2: '#9b8fc4', shape: 'cat', beh: 'blink', desc: 'Half there, half not. Spells drift through it when it goes misty.' },
    { id: 'snail', name: 'Nebula Snail', el: 'star', hp: 34, spd: 0.03, dmg: 3, r: 0.034, col: '#c9b8ff', col2: '#5b4a8a', shape: 'snail', beh: 'mend', desc: 'Carries a little galaxy on its back and patches up its friends. Very, very slow.' },
  ]),
  ...TF('ember', [
    { id: 'newt', name: 'Cinder Newt', el: 'sparkle', hp: 26, spd: 0.15, dmg: 7, r: 0.03, col: '#ff9a5a', col2: '#ffe39b', shape: 'newt', beh: 'dash', desc: 'A quick, glowy newt that scoots in straight lines leaving warm sparkles.' },
    { id: 'candle', name: 'Candle Imp', el: 'mischief', hp: 14, spd: 0.1, dmg: 9, r: 0.027, col: '#fff1dc', col2: '#ffb35c', shape: 'candle', beh: 'fizz', desc: 'A little candle with a cheeky flame. Pops like a party popper.' },
    { id: 'match', name: 'Match Mite', el: 'mischief', hp: 7, spd: 0.14, dmg: 2, r: 0.017, col: '#f2d6b8', col2: '#ff6b6b', shape: 'match', beh: 'swarm', desc: 'Tiny matchstick folk. They always come in little gangs of three.' },
    { id: 'toad', name: 'Lava Toad', el: 'sparkle', hp: 42, spd: 0.07, dmg: 7, r: 0.038, col: '#e86a4a', col2: '#ffcf4a', shape: 'toad', beh: 'hop', desc: 'A warm, squat toad with glowing spots. Its hops make the floor go "plap".' },
    { id: 'glowbug', name: 'Glowbug', el: 'sparkle', hp: 12, spd: 0.13, dmg: 3, r: 0.022, col: '#9fe3a0', col2: '#fff6a8', shape: 'bug', beh: 'erratic', fly: 1, desc: 'Zigzags about with a blinking bottom. Loves lamps.' },
  ]),
);
for (const m of MINIONS) m.tribe ||= 'gloom';
export const MINI = [
  { id: 'bigrock', name: 'Big Grumble', el: 'tinker', hp: 320, spd: 0.03, dmg: 14, r: 0.075, col: '#988a82', col2: '#d6ccc4', shape: 'rock', beh: 'tank', mini: true, attacks: ['slam', 'slam', 'wave'], desc: 'The grumpiest rock of all. Its stomps make the ground wobble.' },
  { id: 'queenpip', name: 'Queen Puddle', el: 'dream', hp: 260, spd: 0.04, dmg: 9, r: 0.07, col: '#6fb0f0', col2: '#cfe9ff', shape: 'drop', beh: 'split', mini: true, attacks: ['summon', 'rain', 'slam'], adds: 'puddle', desc: 'Wears a tiny crown. Every bop sends little pips splashing out.' },
  { id: 'capboop', name: 'Captain Boop', el: 'mischief', hp: 240, spd: 0.09, dmg: 9, r: 0.065, col: '#7a5fb0', col2: '#ffb3c7', shape: 'bat', beh: 'erratic', fly: 1, mini: true, attacks: ['summon', 'line', 'line'], adds: 'bat', desc: 'Leads the Boop Bat squadron. Swoops in straight lines.' },
  { id: 'bramblebear', name: 'Old Bramblebear', el: 'nature', hp: 330, spd: 0.03, dmg: 14, r: 0.08, col: '#8a6a4a', col2: '#9fc46a', shape: 'bear', beh: 'tank', mini: true, tribe: 'bramble', attacks: ['slam', 'wave', 'summon'], adds: 'burr', desc: 'A huge sleepy bear made of hedges. Burrs fall off it when it stomps.' },
  { id: 'tortoise', name: 'Clockwork Tortoise', el: 'tinker', hp: 300, spd: 0.025, dmg: 12, r: 0.075, col: '#d9a55a', col2: '#a9c8ff', shape: 'tortoise', beh: 'reflect', mini: true, tribe: 'clock', attacks: ['line', 'slam', 'summon'], adds: 'mouse', desc: 'Ticks very slowly and very loudly. Wind-up mice ride on its shell.' },
  { id: 'soupfrog', name: 'Sir Soupsalot', el: 'nature', hp: 280, spd: 0.04, dmg: 10, r: 0.07, col: '#9fe3c8', col2: '#fff1dc', shape: 'bun', beh: 'hop', mini: true, attacks: ['slam', 'rain', 'wave'], desc: 'A frog who fell in a soup pot and liked it. Splashes everywhere.' },
];
export const BOSSES = [
  { id: 'grump', name: 'Gloomhilda the Cloud Grump', el: 'dream', hp: 700, spd: 0.03, dmg: 12, r: 0.1, col: '#8a86a8', col2: '#c9c4e0', shape: 'cloud', boss: true, phases: [['rain', 'slam', 'summon'], ['rain', 'rain', 'wave', 'summon'], ['rain', 'wave', 'slam', 'rain']], adds: 'drip', desc: 'A rain cloud having a very bad day. Just needs a hug, really.' },
  { id: 'snore', name: 'Sir Snorington', el: 'dream', hp: 760, spd: 0.025, dmg: 11, r: 0.1, col: '#b49fe0', col2: '#f4ecff', shape: 'slug', boss: true, phases: [['wave', 'slam', 'summon'], ['wave', 'line', 'summon'], ['wave', 'wave', 'slam', 'line']], adds: 'slug', desc: 'The sleepiest slug. Each snore sends out a dreamy ring.' },
  { id: 'sockking', name: 'The Sock Monarch', el: 'mischief', hp: 720, spd: 0.06, dmg: 10, r: 0.095, col: '#ff7a95', col2: '#fff6ea', shape: 'sock', boss: true, phases: [['summon', 'line', 'slam'], ['line', 'line', 'summon'], ['line', 'summon', 'line', 'wave']], adds: 'sock', desc: 'Rules a kingdom of single socks. Wants all the pairs.' },
  { id: 'pudding', name: 'Professor Pudding', el: 'tinker', hp: 820, spd: 0.03, dmg: 12, r: 0.105, col: '#e0a070', col2: '#fff1dc', shape: 'jelly', boss: true, phases: [['slam', 'rain', 'summon'], ['slam', 'wave', 'rain'], ['rain', 'slam', 'wave', 'summon']], adds: 'mug', desc: 'A wobbly pudding scientist with very loud experiments.' },
  { id: 'frost', name: 'Frostbelle', el: 'nature', hp: 780, spd: 0.04, dmg: 11, r: 0.1, col: '#cfe9ff', col2: '#ffffff', shape: 'snow', boss: true, phases: [['wave', 'rain', 'summon'], ['line', 'wave', 'rain'], ['rain', 'rain', 'wave', 'line']], adds: 'chum', desc: 'A snow-lady who wants the whole hollow to be a skating rink.' },
  { id: 'gloom', name: 'The Great Gloom', el: 'star', hp: 1000, spd: 0.035, dmg: 13, r: 0.115, col: '#5b4a8a', col2: '#ffe39b', shape: 'ghost', fly: 1, boss: true, phases: [['slam', 'line', 'summon'], ['rain', 'wave', 'line', 'summon'], ['wave', 'rain', 'line', 'slam', 'summon']], adds: 'gnat', desc: 'Where all the Gloomlings come from. Secretly just lonely.' },
];
for (const m of [...MINI, ...BOSSES]) m.tribe ||= 'gloom';
export const ALL = [...MINIONS, ...MINI, ...BOSSES];
export const FOE = Object.fromEntries(ALL.map((m) => [m.id, m]));

/** Minion families you can pick in the portal setup. */
export const FAMILIES = {
  mixed: { name: 'A bit of everything', icon: '🎲', ids: MINIONS.map((m) => m.id) },
  squishy: { name: 'Squishy ones', icon: '💧', ids: ['puddle', 'blob', 'jelly', 'drip', 'puff', 'slug'] },
  flappy: { name: 'Flappy ones', icon: '🦇', ids: ['bat', 'moth', 'wisp', 'gnat', 'ghost', 'drip'] },
  sneaky: { name: 'Sneaky ones', icon: '🧦', ids: ['sock', 'hat', 'crab', 'lint', 'moth', 'mug'] },
  sturdy: { name: 'Sturdy ones', icon: '🪨', ids: ['rock', 'pup', 'mug', 'twig', 'chum', 'bun'] },
  zappy: { name: 'Zappy ones', icon: '⚡', ids: ['tot', 'sprout', 'comet', 'wisp', 'gnat', 'jelly'] },
  gloom: { name: 'Only Gloomlings', icon: '🌑', ids: MINIONS.filter((m) => m.tribe === 'gloom').map((m) => m.id) },
  bramble: { name: 'Bramblings', icon: '🌿', ids: MINIONS.filter((m) => m.tribe === 'bramble').map((m) => m.id), tribe: 'bramble' },
  clock: { name: 'Clockwork Critters', icon: '⚙️', ids: MINIONS.filter((m) => m.tribe === 'clock').map((m) => m.id), tribe: 'clock' },
  mist: { name: 'Mistfolk', icon: '🌫️', ids: MINIONS.filter((m) => m.tribe === 'mist').map((m) => m.id), tribe: 'mist' },
  ember: { name: 'Embers', icon: '🕯️', ids: MINIONS.filter((m) => m.tribe === 'ember').map((m) => m.id), tribe: 'ember' },
};
export const DIFFS = [
  { id: 'cozy', name: 'Easy Cozy', icon: '🧸', hp: 0.6, spd: 0.75, dmg: 0.45, count: 0.8, shards: 1.25, desc: 'Slower Gloomlings, softer bumps, extra shards.' },
  { id: 'gentle', name: 'Gentle', icon: '🌱', hp: 0.85, spd: 0.9, dmg: 0.75, count: 1, shards: 1, desc: 'A relaxed little scuffle.' },
  { id: 'normal', name: 'Normal', icon: '⭐', hp: 0.95, spd: 1, dmg: 0.88, count: 1, shards: 1.1, desc: 'A proper wave. Watch the telegraphs!' },
  { id: 'spicy', name: 'Spicy', icon: '🌶️', hp: 1.15, spd: 1.1, dmg: 1.1, count: 1.2, shards: 1.5, desc: 'Lots of Gloomlings and big bumps. More shards.' },
];
export const SIZES = [{ id: 'small', name: 'Small', n: 5 }, { id: 'medium', name: 'Medium', n: 9 }, { id: 'big', name: 'Big', n: 14 }];

// ---------- Story Trials: hand-made levels ----------
// goal: defeat (clear every wave) · protect (keep the flower happy) · survive (last the time) · boss · rescue (get the lost thing back)
// waves: list of waves, each a list of [id, count]
const T = (id, name, goal, waves, extra = {}) => ({ id, name, goal, waves, ...extra });
export const TRIALS = [
  T(1, 'First Fizz', 'defeat', [[['wisp', 3]]], { tip: 'Fizz Wisps flash before they pop. Easy does it!' }),
  T(2, 'Puddle Trouble', 'defeat', [[['puddle', 3]], [['puddle', 4]]], { tip: 'Puddle Pips split. Bop the little ones too.' }),
  T(3, 'Mind the Flower', 'protect', [[['bun', 3], ['bat', 2]], [['bun', 4]]], { tip: 'Keep the Gloomlings away from the flower.' }),
  T(4, 'Bat Flurry', 'survive', [[['bat', 4]], [['bat', 4]], [['bat', 5]]], { time: 75, tip: 'Just hold on for a little while.' }),
  T(5, 'Where\'s My Sock?', 'rescue', [[['sock', 2], ['lint', 3]]], { tip: 'A Sock Sprite has your treasure. Catch it before it reaches the portal!' }),
  T(6, 'Rock and Roll', 'defeat', [[['rock', 1], ['pup', 2]], [['rock', 2]]], { tip: 'Rocks are weak to Nature magic.' }),
  T(7, 'Big Grumble', 'boss', [[['pup', 2]]], { boss: 'bigrock', tip: 'Watch the ground: stomps glow before they land.' }),
  T(8, 'Snack Thieves', 'protect', [[['crab', 3], ['lint', 2]], [['crab', 4]]], { tip: 'Crumb Crabs love snacks. And flowers, apparently.' }),
  T(9, 'Sleepy Time', 'defeat', [[['slug', 2], ['puff', 2]], [['slug', 2], ['blob', 2]]], { tip: 'Snooze Slugs make witches drowsy. Pop the Pillow Puffs first!' }),
  T(10, 'Gloomhilda', 'boss', [[['drip', 3]]], { boss: 'grump', tip: 'A grumpy cloud! Hit hard while she\'s dizzy.' }),
  T(11, 'Frosty Floor', 'survive', [[['chum', 3]], [['chum', 3], ['bun', 2]]], { time: 90, tip: 'Frosty patches are slippy. Stay off them if you can.' }),
  T(12, 'Hat Heist', 'rescue', [[['hat', 3], ['sock', 2]]], { tip: 'Catch the sneaky one carrying your treasure.' }),
  T(13, 'Mirror Mugs', 'defeat', [[['mug', 3]], [['mug', 2], ['jelly', 2]]], { tip: 'Mimic Mugs copy spells. Mix up your magic!' }),
  T(14, 'Queen of Puddles', 'boss', [[['puddle', 3]]], { boss: 'queenpip', tip: 'The Queen splashes out pips. Keep a healer close.' }),
  T(15, 'Zip Zap', 'defeat', [[['tot', 2], ['sprout', 2]], [['comet', 3]]], { tip: 'Zoomers show an arrow before they dash.' }),
  T(16, 'The Garden Party', 'protect', [[['twig', 3], ['bun', 2]], [['crab', 2], ['pup', 3]]], { tip: 'Tangle Twigs hold witches still. Free them quickly!' }),
  T(17, 'Bubble Bath', 'survive', [[['blob', 3]], [['blob', 3], ['drip', 2]], [['blob', 4]]], { time: 100, tip: 'Tap bubbled witches to pop them free.' }),
  T(18, 'Captain Boop', 'boss', [[['bat', 3]]], { boss: 'capboop', tip: 'He swoops in straight lines. Step aside when you see the arrow.' }),
  T(19, 'Muddle Moths', 'defeat', [[['moth', 4]], [['moth', 3], ['ghost', 2]]], { tip: 'Muddled witches aim funny for a moment.' }),
  T(20, 'Sir Snorington', 'boss', [[['slug', 2]]], { boss: 'snore', tip: 'His snores roll out in rings. Shield bubbles help a lot.' }),
  T(21, 'Gnat Storm', 'survive', [[['gnat', 6]], [['gnat', 6], ['wisp', 2]], [['gnat', 9]]], { time: 100, tip: 'Lots of tiny ones. Big spells hit lots at once.' }),
  T(22, 'Lost Locket', 'rescue', [[['sock', 3], ['moth', 2], ['hat', 2]]], { tip: 'Only one of them has it. Which one?' }),
  T(23, 'Soup\'s On', 'boss', [[['bun', 3]]], { boss: 'soupfrog', tip: 'Sir Soupsalot splashes in circles. Keep moving!' }),
  T(24, 'Wobbly Wall', 'defeat', [[['jelly', 3], ['rock', 1]], [['jelly', 2], ['rock', 2]]], { tip: 'Sturdy and bouncy. Lightning Glow helps a lot here.' }),
  T(25, 'The Sock Monarch', 'boss', [[['sock', 3]]], { boss: 'sockking', tip: 'Socks everywhere! Bop the sneaky ones before they run off.' }),
  T(26, 'Night Shift', 'protect', [[['ghost', 3], ['moth', 2]], [['ghost', 3], ['wisp', 3]]], { tip: 'Ghosts are see-through sometimes. Wait for them to appear.' }),
  T(27, 'Professor Pudding', 'boss', [[['mug', 2]]], { boss: 'pudding', tip: 'Loud experiments! Watch for glowing circles.' }),
  T(28, 'Everything At Once', 'survive', [[['puddle', 2], ['bat', 2], ['rock', 1]], [['sock', 2], ['chum', 2], ['tot', 1]], [['jelly', 2], ['gnat', 4]]], { time: 120, tip: 'A bit of everything. Use your Star Meter!' }),
  T(29, 'Frostbelle', 'boss', [[['chum', 3]]], { boss: 'frost', tip: 'She wants a skating rink. Keep off the frost!' }),
  T(30, 'The Big Rescue', 'rescue', [[['sock', 3], ['hat', 3], ['crab', 2], ['pup', 2]]], { tip: 'So many sneaky ones. Point your witches at the carrier!' }),
  T(31, 'Bodyguards', 'protect', [[['rock', 2], ['comet', 2]], [['tot', 2], ['pup', 3]], [['bigrock', 1]]], { tip: 'The last wave has a mini-boss. Keep the flower safe!' }),
  T(32, 'The Great Gloom', 'boss', [[['gnat', 4]]], { boss: 'gloom', tip: 'The very last trial. It just wants some friends.' }),
  T(33, 'Overgrown', 'protect', [[['burr', 3], ['snap', 1]], [['pollen', 3], ['hedge', 1]], [['puffcap', 2], ['burr', 3]]], { tip: 'Bramblings! Snapdragons hold witches still, so free them quickly.' }),
  T(34, 'Old Bramblebear', 'boss', [[['burr', 3]]], { boss: 'bramblebear', tip: 'He drops burrs when he stomps. Nature magic barely tickles him.' }),
  T(35, 'Toy Box Trouble', 'defeat', [[['mouse', 3], ['jack', 2]], [['cogbug', 2], ['drummer', 2]], [['kettle', 2], ['mouse', 3]]], { tip: 'Cog Beetles bounce spells back. Mix up your magic!' }),
  T(36, 'Clockwork Tortoise', 'boss', [[['mouse', 2]]], { boss: 'tortoise', tip: 'Slow, loud and very shiny. Watch for its long charge.' }),
  T(37, 'Lullaby Fog', 'survive', [[['owlet', 2], ['fogcat', 2]], [['lanternfish', 3], ['snail', 1]], [['owlet', 2], ['fogcat', 3]]], { time: 100, tip: 'Owlets make witches drowsy. Pop the Nebula Snail before it patches everyone up.' }),
  T(38, 'Birthday Sparks', 'defeat', [[['match', 6]], [['candle', 3], ['newt', 2]], [['toad', 2], ['glowbug', 4]]], { tip: 'Embers! Candle Imps pop when they get close. Keep your distance.' }),
];
export const TRIAL = Object.fromEntries(TRIALS.map((t) => [t.id, t]));

/** Endless Portal Mode: what comes through on wave n. */
export function endlessWave(n, family, sizeN, diff) {
  const ids = FAMILIES[family]?.ids || FAMILIES.mixed.ids;
  const count = Math.max(2, Math.round((sizeN + (n - 1) * 1.2) * diff.count));
  const out = [];
  for (let i = 0; i < count; i++) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    out.push(id);
    if (FOE[id]?.beh === 'swarm') { out.push(id, id); i += 1; }
  }
  if (n % 10 === 0) out.push(BOSSES[(n / 10 - 1) % BOSSES.length].id);
  else if (n % 5 === 0) out.push(MINI[(n / 5 - 1) % MINI.length].id);
  return out;
}
/** Every wave gets a little tougher in Portal Mode. */
export const waveScale = (n) => 1 + (n - 1) * 0.08;

// ---------- Star Keeper boosts ----------
export const BOOSTS = [
  { id: 'shield', name: 'Shield bubble', icon: '🫧', cost: 35, desc: 'Every witch gets a bubble for 6 seconds.' },
  { id: 'rain', name: 'Healing rain', icon: '🌧️', cost: 40, desc: 'Everyone feels better, and dizzy witches wake up.' },
  { id: 'glow', name: 'Lightning glow', icon: '⚡', cost: 45, desc: 'Spells are much stronger for 8 seconds.' },
  { id: 'freeze', name: 'Freeze', icon: '❄️', cost: 55, desc: 'Every Gloomling freezes for 5 seconds.' },
];
