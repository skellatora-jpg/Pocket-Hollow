// Pocket Hollow — pond life and star names (data only).
// FISH: every fish is caught and gently released; each one you meet goes into the Pond journal.
//   when: any | day | night | dawn (morning/evening) ; wx: any | rain | clear | snow ; rare: 1 common … 4 legendary
// Constellation names are built from two small word pools so every night can bring a new one.
import { pick, mulberry32, hashStr } from '../util.js';

export const FISH = [
  { id: 'minnow', name: 'Puddle minnow', icon: '🐟', col: '#b8e0f0', when: 'any', wx: 'any', rare: 1, lore: 'Tiny, quick and always first to the bait.' },
  { id: 'bubblet', name: 'Bubblet', icon: '🐟', col: '#ffc3d6', when: 'any', wx: 'any', rare: 1, lore: 'Blows one perfect bubble when it is happy.' },
  { id: 'reedfin', name: 'Reedfin', icon: '🐟', col: '#9fe3c8', when: 'day', wx: 'any', rare: 1, lore: 'Hides in the reeds and pretends to be one.' },
  { id: 'pebblepuff', name: 'Pebble puff', icon: '🐡', col: '#d8cfe6', when: 'any', wx: 'any', rare: 1, lore: 'Puffs up round when surprised, then looks embarrassed.' },
  { id: 'lilyloach', name: 'Lily loach', icon: '🐟', col: '#ffe0e8', when: 'day', wx: 'clear', rare: 1, lore: 'Naps under lily pads on sunny afternoons.' },
  { id: 'teacup', name: 'Teacup carp', icon: '🐠', col: '#ffc3a0', when: 'any', wx: 'any', rare: 2, lore: 'Small enough to fit in a teacup. Please do not.' },
  { id: 'rainbowtail', name: 'Rainbow tail', icon: '🐠', col: '#ffe39b', when: 'day', wx: 'rain', rare: 2, lore: 'Only rises when it rains; its tail is every colour.' },
  { id: 'dewgill', name: 'Dewgill', icon: '🐟', col: '#cdeef5', when: 'dawn', wx: 'any', rare: 2, lore: 'Wakes with the morning dew and sleeps by noon.' },
  { id: 'mossback', name: 'Mossback', icon: '🐢', col: '#8fc9a4', when: 'any', wx: 'any', rare: 2, lore: 'A tiny turtle with a garden growing on its shell.' },
  { id: 'frogling', name: 'Frogling tadpole', icon: '🐸', col: '#b5e08f', when: 'any', wx: 'rain', rare: 2, lore: 'Will be a singer in the frog chorus one day.' },
  { id: 'glimmer', name: 'Glimmer guppy', icon: '🐠', col: '#c9b0f0', when: 'night', wx: 'any', rare: 2, lore: 'Glows faintly, like a nightlight that swims.' },
  { id: 'snowsnout', name: 'Snow snout', icon: '🐟', col: '#f4f8ff', when: 'any', wx: 'snow', rare: 2, lore: 'Comes up under the ice to look at snowflakes.' },
  { id: 'petalfin', name: 'Petal fin', icon: '🐠', col: '#ffb3c7', when: 'day', wx: 'petals', rare: 2, lore: 'Its fins look exactly like cherry petals.' },
  { id: 'moonfin', name: 'Moonfin', icon: '🐟', col: '#e8e2ff', when: 'night', wx: 'clear', rare: 3, lore: 'Silver as the moon. Only bites on clear nights.' },
  { id: 'cloudcod', name: 'Cloud cod', icon: '🐟', col: '#ffffff', when: 'any', wx: 'mist', rare: 3, lore: 'Some say it fell out of the cloud island.' },
  { id: 'lanternjaw', name: 'Lantern jaw', icon: '🐡', col: '#ffd27a', when: 'night', wx: 'any', rare: 3, lore: 'Carries its own little lantern to find snacks.' },
  { id: 'jellybell', name: 'Jelly bell', icon: '🪼', col: '#f6d6ff', when: 'evening', wx: 'any', rare: 3, lore: 'Rings softly when it bumps into a lily pad.' },
  { id: 'crowncrab', name: 'Crown crab', icon: '🦀', col: '#ff9f8f', when: 'day', wx: 'any', rare: 3, lore: 'Wears a pebble crown and walks very proudly sideways.' },
  { id: 'sleepyeel', name: 'Sleepy eel', icon: '🐍', col: '#a8b8e8', when: 'night', wx: 'any', rare: 3, lore: 'Yawns more than it swims.' },
  { id: 'starfry', name: 'Star fry', icon: '⭐', col: '#ffe39b', when: 'night', wx: 'clear', rare: 3, lore: 'Baby fish shaped like stars. They twinkle.' },
  { id: 'dreamkoi', name: 'Dream koi', icon: '🐠', col: '#ffd0e6', when: 'night', wx: 'any', rare: 4, lore: 'People say if you see one, you will have a lovely dream.' },
  { id: 'auroratrout', name: 'Aurora trout', icon: '🐟', col: '#9fe3c8', when: 'night', wx: 'snow', rare: 4, lore: 'Its scales ripple green and pink like the northern sky.' },
  { id: 'wishwhale', name: 'Wish whale (very small)', icon: '🐋', col: '#b8c4f0', when: 'any', wx: 'any', rare: 4, lore: 'The smallest whale there is. It grants no wishes, but it listens.' },
  { id: 'goldenpaddle', name: 'Golden paddlefish', icon: '🐠', col: '#ffcf4a', when: 'dawn', wx: 'clear', rare: 4, lore: 'Shines like the first sunbeam of the day.' },
];
export const FISH_BY = Object.fromEntries(FISH.map((f) => [f.id, f]));
export const RARE_NAME = ['', 'common', 'sweet', 'shiny', 'legendary'];
export const RARE_COL = ['', '#d8cfe6', '#9fe3c8', '#c9b0f0', '#ffe39b'];

/** Which fish could bite right now. */
export function fishFor(tod, weather, luck = 0) {
  const fits = FISH.filter((f) =>
    (f.when === 'any' || f.when === tod || (f.when === 'dawn' && (tod === 'morning' || tod === 'evening'))) &&
    (f.wx === 'any' || f.wx === weather));
  const pool = [];
  for (const f of fits) { const w = [0, 10, 5, 2, 0.6][f.rare] * (f.rare > 1 ? 1 + luck : 1); pool.push([f, w]); }
  let tot = pool.reduce((s, [, w]) => s + w, 0), r = Math.random() * tot;
  for (const [f, w] of pool) { if ((r -= w) <= 0) return f; }
  return FISH[0];
}

const STAR_A = ['Sleepy', 'Little', 'Giggling', 'Wandering', 'Velvet', 'Patient', 'Dancing', 'Lost', 'Shy', 'Gentle', 'Humming', 'Tiny', 'Brave', 'Whispering', 'Cozy', 'Drifting', 'Silver', 'Rosy', 'Dreaming', 'Curious', 'Fluffy', 'Midnight', 'Singing', 'Hopeful'];
const STAR_B = ['Teapot', 'Mushroom', 'Kitten', 'Kite', 'Lantern', 'Witch Hat', 'Moth', 'Teacup', 'Whale', 'Frog', 'Broom', 'Cauldron', 'Bunny', 'Snail', 'Owl', 'Ribbon', 'Boot', 'Biscuit', 'Hedgehog', 'Fox', 'Seashell', 'Bell', 'Cloud', 'Sock', 'Acorn', 'Paper Boat', 'Spoon', 'Bee'];
export function starName(rng = Math.random) { return `The ${pick(STAR_A, rng)} ${pick(STAR_B, rng)}`; }

/** A constellation: 4–7 stars on a unit square, joined in a chain (with a little branch sometimes). */
export function makeConstellation(seed) {
  const rng = mulberry32(hashStr(String(seed)));
  const n = 4 + Math.floor(rng() * 4), pts = [];
  let x = 0.2 + rng() * 0.2, y = 0.3 + rng() * 0.4;
  for (let i = 0; i < n; i++) { pts.push([+(x).toFixed(3), +(y).toFixed(3), +(0.6 + rng() * 0.8).toFixed(2)]); x = Math.min(0.95, x + 0.08 + rng() * 0.14); y = Math.max(0.05, Math.min(0.95, y + (rng() - 0.5) * 0.4)); }
  const lines = []; for (let i = 1; i < n; i++) lines.push([i - 1, i]);
  if (n > 4 && rng() < 0.6) lines.push([1 + Math.floor(rng() * (n - 2)), n - 1 - Math.floor(rng() * 2)]);
  return { pts, lines: lines.filter(([a, b]) => a !== b), name: starName(rng) };
}
