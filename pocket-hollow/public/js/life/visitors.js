// Pocket Hollow — World phase W5: visitors.
// Eleven travellers drop by now and then, each in their own way and for their own reasons.
//  🛩️ Sky dock (buy it) → a wooden deck off the edge of the hollow where airships moor. Captain Marigold sails in
//     with things the normal shop never has, and ferries airship-only guests: Sir Pemberton the explorer and
//     Biscuit the sky-touring corgi. Nutmeg's travelling market comes by cart before the dock and by airship after.
//  🌀 Working portal (buy it once your friends are proper witches) → Professor Hootsworth (rare spells),
//     Jinx the jester (special minigames) and Madame Fortuna (fortunes and lucky charms).
//  Others come when something in the hollow calls them: Pip the post-mole burrows up once you have a mailbox,
//  Old Tortuga sails a sky-boat in once the lily pond is open, Nimbus the cloud shepherd follows the rain,
//  Lady Lumen the lantern moth flutters in on dark nights, Bramble the bard walks over the bridge when there's
//  music, Grandma Truffle floats down by balloon when someone has baked, and Stella, a little fallen star,
//  tumbles in after a meteor shower.
// Visitors stay a few minutes, chat with your friends, and wave goodbye. No timers, no pressure: if you miss
// someone, they come back another day. Everything is bought with star shards earned by playing.
import * as THREE from 'three';
import { el } from '../ui.js';
import { W, toon, outline, nightness } from '../render.js';
import { DECOR, DECOR_BUILDERS } from '../home.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { resolveItem } from '../catalogue.js';
import { SPELLS, SPELL } from '../magic/spells.js';
import { COSMETICS } from '../goals.js';
import { rand, pick, chance, TAU, clamp, hashStr } from '../util.js';
import { MAIN_S } from '../util.js';

export const DOCK = { x: 0.455 * MAIN_S, y: 0.856 * MAIN_S, cost: 60, name: 'Sky dock', icon: '🛩️' };
export const PORTAL = { x: 0.8, y: -0.08, cost: 80, name: 'Star portal', icon: '🌀' };
const STAND = { x: -0.05, y: 0.42 };   // where visitors like to stand and chat
const day = () => new Date().toISOString().slice(0, 10);

// ---------- exclusive wares ----------
const TRADER_DECOR = [
  { id: 'shipbottle', name: 'Ship in a bottle', icon: '⛵', cost: 18, where: 'in', r: 0.035, visitor: true, hidden: true, desc: 'A tiny airship, sailing forever in glass.' },
  { id: 'globe', name: 'Sky globe', icon: '🌐', cost: 22, where: 'both', r: 0.04, visitor: true, hidden: true, desc: 'A map of every floating island the Captain has seen.' },
  { id: 'chest', name: 'Treasure chest', icon: '🧰', cost: 16, where: 'both', r: 0.045, visitor: true, hidden: true, desc: 'Full of nothing but good memories.' },
  { id: 'windchime', name: 'Far-off wind chime', icon: '🎐', cost: 14, where: 'out', r: 0.03, visitor: true, hidden: true, desc: 'Rings with the wind from distant skies.' },
  { id: 'propeller', name: 'Spinning propeller', icon: '🌀', cost: 20, where: 'out', r: 0.04, visitor: true, hidden: true, desc: 'A real airship propeller on a post. It spins when it\'s breezy.' },
];
const EXPLORER_DECOR = [
  { id: 'explorertent', name: 'Explorer\'s tent', icon: '⛺', cost: 24, where: 'out', r: 0.06, visitor: true, hidden: true, desc: 'A little striped tent for afternoon naps and big plans.' },
  { id: 'isleflag', name: 'Island flag', icon: '🚩', cost: 12, where: 'out', r: 0.03, visitor: true, hidden: true, desc: 'Planted by Sir Pemberton: "This hollow is VERY cozy."' },
  { id: 'skymap', name: 'Framed sky map', icon: '🗺️', cost: 16, where: 'in', r: 0.035, visitor: true, hidden: true, desc: 'Forty-one islands, and a little heart on yours.' },
];
for (const d of [...TRADER_DECOR, ...EXPLORER_DECOR]) if (!DECOR.some((x) => x.id === d.id)) DECOR.push(d);
const MK = (geo, col, ol = 0.02, opts) => { const m = new THREE.Mesh(geo, toon(col, opts)); if (ol) outline(m, ol); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
DECOR_BUILDERS.explorertent = (g) => {
  const t = at(MK(new THREE.ConeGeometry(0.6, 0.8, 4), '#ffe0a0', 0.02), 0, 0.4, 0); t.rotation.y = Math.PI / 4; g.add(t);
  for (let i = 0; i < 4; i++) { const st = at(MK(new THREE.ConeGeometry(0.605, 0.8, 4, 1, true, i * Math.PI / 2, 0.35), '#ff8fa8', 0), 0, 0.4, 0); st.rotation.y = Math.PI / 4; g.add(st); }
  g.add(at(MK(new THREE.PlaneGeometry(0.3, 0.45), '#7a3f62', 0), 0, 0.23, 0.31)).children.at(-1).rotation.x = -0.45;
  g.add(at(MK(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4), '#8a5f4e', 0), 0, 0.95, 0)); g.add(at(MK(new THREE.BoxGeometry(0.18, 0.1, 0.01), '#9fe3c8', 0.004), 0.09, 1.07, 0));
};
DECOR_BUILDERS.isleflag = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.03, 0.035, 1.4, 6), '#c9c1d6', 0.01), 0, 0.7, 0)); g.add(at(MK(new THREE.SphereGeometry(0.05, 8, 6), '#ffcf4a', 0.006), 0, 1.42, 0));
  const f = new THREE.Group(); f.position.set(0, 1.25, 0); g.add(f); u.sway?.push?.(f);
  const cloth = at(MK(new THREE.BoxGeometry(0.5, 0.32, 0.015), '#ff8fa8', 0.006), 0.26, 0, 0); f.add(cloth);
  f.add(at(MK(new THREE.SphereGeometry(0.06, 8, 6), '#fff1dc', 0), 0.26, 0, 0.012));
};
DECOR_BUILDERS.skymap = (g) => {
  g.add(at(MK(new THREE.BoxGeometry(0.6, 0.45, 0.04), '#8a5f4e', 0.01), 0, 0.55, 0)); g.add(at(MK(new THREE.BoxGeometry(0.52, 0.37, 0.01), '#f4e6c0', 0), 0, 0.55, 0.025));
  for (let i = 0; i < 6; i++) g.add(at(MK(new THREE.CircleGeometry(0.03 + (i % 3) * 0.012, 8), i === 3 ? '#ff8fa8' : '#9fd8a8', 0), rand(-0.2, 0.2), 0.55 + rand(-0.13, 0.13), 0.032));
  g.add(at(MK(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), '#8a5f4e', 0), 0, 0.25, -0.05));
};
DECOR_BUILDERS.shipbottle = (g) => {
  const glass = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.4, 6, 12), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.35, depthWrite: false })), 0, 0.2, 0); glass.rotation.z = Math.PI / 2; g.add(glass);
  g.add(at(MK(new THREE.BoxGeometry(0.3, 0.06, 0.1), '#c98f6a', 0.008), 0, 0.15, 0)); g.add(at(MK(new THREE.ConeGeometry(0.07, 0.15, 3), '#fff6ea', 0.006), 0, 0.26, 0));
  g.add(at(MK(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), '#8a5f4e', 0.006), 0.36, 0.2, 0)).children.at(-1).rotation.z = Math.PI / 2;
};
DECOR_BUILDERS.globe = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.18, 0.24, 0.12, 10), '#8a5f4e'), 0, 0.06, 0)); g.add(at(MK(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), '#c98f6a', 0), 0, 0.3, 0));
  const ball = at(MK(new THREE.SphereGeometry(0.28, 14, 10), '#9fd8f0'), 0, 0.72, 0); g.add(ball); u.spin.push(ball);
  for (let i = 0; i < 5; i++) { const a = rand(TAU), b = rand(-0.8, 0.8); ball.add(at(MK(new THREE.SphereGeometry(0.06, 8, 6), '#9fe3c8', 0), Math.cos(a) * Math.cos(b) * 0.26, Math.sin(b) * 0.26, Math.sin(a) * Math.cos(b) * 0.26)); }
};
DECOR_BUILDERS.chest = (g) => {
  g.add(at(MK(new THREE.BoxGeometry(0.7, 0.4, 0.45), '#b57a5a'), 0, 0.2, 0));
  const lid = at(MK(new THREE.CylinderGeometry(0.225, 0.225, 0.7, 12, 1, false, 0, Math.PI), '#c98f6a'), 0, 0.4, 0); lid.rotation.z = Math.PI / 2; g.add(lid);
  for (const x of [-0.25, 0.25]) g.add(at(MK(new THREE.BoxGeometry(0.06, 0.42, 0.47), '#ffcf4a', 0), x, 0.21, 0));
  g.add(at(MK(new THREE.BoxGeometry(0.1, 0.12, 0.04), '#ffcf4a', 0.006), 0, 0.36, 0.23));
};
DECOR_BUILDERS.windchime = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.03, 0.04, 1.5, 6), '#8a5f4e', 0.012), 0, 0.75, 0)); g.add(at(MK(new THREE.BoxGeometry(0.5, 0.04, 0.04), '#8a5f4e', 0.01), 0.22, 1.48, 0));
  const ch = new THREE.Group(); ch.position.set(0.4, 1.45, 0); g.add(ch); u.sway?.push?.(ch);
  for (let i = 0; i < 5; i++) ch.add(at(MK(new THREE.CylinderGeometry(0.025, 0.025, 0.2 + i * 0.04, 6), ['#ffe39b', '#9fe3c8', '#ffb3c7', '#c9b0f0', '#b8e0f0'][i], 0.006), (i - 2) * 0.05, -0.15 - i * 0.02, 0));
};
DECOR_BUILDERS.propeller = (g, u) => {
  g.add(at(MK(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 6), '#8a8a9a', 0.012), 0, 0.65, 0));
  const hub = new THREE.Group(); hub.position.set(0, 1.35, 0.06); g.add(hub); u.spin.push(hub);
  for (let i = 0; i < 3; i++) { const b = at(MK(new THREE.BoxGeometry(0.1, 0.5, 0.03), '#ffcf4a', 0.01), 0, 0.25, 0); const p = new THREE.Group(); p.rotation.z = (i / 3) * TAU; p.add(b); hub.add(p); }
  hub.rotation.x = Math.PI / 2;
};

// ---------- the visitors ----------
// how: airship | portal | burrow | boat | cloud | flutter | walk | balloon | fall
export const VISITORS = [
  { id: 'marigold', name: 'Captain Marigold', icon: '🛩️', how: 'airship', role: 'trade', kind: 'a sky captain (a round little red panda in goggles)',
    body: '#e8865a', belly: '#fff1dc', ear: 'round', hat: 'captain', prop: 'spyglass',
    when: (v) => v.d.built.dock, whenText: 'Build the airship dock',
    lines: { hello: ['ahoy, hollow! permission to come aboard? thank you kindly!', 'the winds were good to me today. and so were the clouds. mostly.', 'i bring treasures from very far away. very, very far.'], idle: ['i once sailed through a rainbow. came out the other side all stripy.', 'the trick to airships is never look down. or do, it\'s lovely.', 'everything in my hold is one of a kind. well, one of a few.', 'your hollow is on my map now. with a little heart next to it.'], buy: ['a fine choice! wrapped in sky-paper, just for you.', 'pleasure doing business, star keeper!', 'that one sailed past three moons to get here.'], bye: ['wind\'s turning. i must be off! keep a lantern lit for me.', 'anchors up! see you next breeze!'] } },
  { id: 'hootsworth', name: 'Professor Hootsworth', icon: '🦉', how: 'portal', role: 'spells', kind: 'a very learned owl in half-moon glasses',
    body: '#a8876a', belly: '#f4e6d0', ear: 'tufts', hat: 'mortar', prop: 'book',
    when: (v) => v.d.built.portal, whenText: 'Build the star portal',
    lines: { hello: ['hoo! good evening, or good morning, or whatever it is here. i have spells.', 'ah, young witches. excellent. i have brought my rarer pages.', 'mind the portal, it nibbles.'], idle: ['a spell is only a wish that did its homework.', 'hoo. hoo hoo. i\'m thinking. that\'s how i think.', 'these spells are not taught at any ordinary school.', 'practise your vowels. good magic is mostly vowels.'], buy: ['carefully copied into your spellbook. no smudges.', 'a wise choice. well, a fun one. which is wiser.', 'hoo! that one is a favourite of mine.'], bye: ['class dismissed! hoo!', 'the portal is calling me back to the library. farewell!'] } },
  { id: 'jinx', name: 'Jinx the jester', icon: '🃏', how: 'portal', role: 'games', kind: 'a giggly imp in a bell hat',
    body: '#c9b0f0', belly: '#ffe39b', ear: 'pointy', hat: 'jester', prop: 'ball',
    when: (v) => v.d.built.portal && (v.g.save.data.games?.played || 0) >= 1, whenText: 'Build the star portal and play a game on the Games Shelf',
    lines: { hello: ['ta-daaa! did somebody order fun? no? too late!', 'jingle jingle! i bring games nobody else knows!', 'hello hello hello! i said it three times because i\'m excited.'], idle: ['want to play? you want to play. i can tell.', 'my hat has bells so everyone knows when i\'m coming. surprise ruined!', 'i\'ve never lost a game. i\'ve also never kept score.', 'knock knock! ...i forgot the rest.'], buy: ['let the games begin!', 'oho! a challenger!'], bye: ['jingle jingle, off i go! bye bye bye!', 'that was fun! the portal\'s tickling. gotta go!'] } },
  { id: 'fortuna', name: 'Madame Fortuna', icon: '🔮', how: 'portal', role: 'fortune', kind: 'a mysterious cat with a starry shawl',
    body: '#5a4f8e', belly: '#c9b0f0', ear: 'cat', hat: 'shawl', prop: 'orb',
    when: (v) => v.d.built.portal && nightness(v.g.dayT) > 0.4, whenText: 'Build the star portal, then look out in the evening',
    lines: { hello: ['the stars told me i would come here. and here i am. they\'re never wrong.', 'mrrr. i sense... a very cozy place.', 'good evening. your future is looking fluffy.'], idle: ['the crystal ball sees all. mostly snacks.', 'i see a long journey... to the kitchen.', 'everyone\'s fortune here is good. i checked twice.', 'shh. the orb is warming up.'], buy: ['let us look into the mist...', 'the orb has spoken. well, hummed.'], bye: ['until the stars align again. mrrow.', 'i foresee... me, leaving. farewell!'] } },
  { id: 'pip', name: 'Pip the post-mole', icon: '📦', how: 'burrow', role: 'parcel', kind: 'a busy mole with a satchel',
    body: '#7a6a8a', belly: '#ffd0c0', ear: 'none', hat: 'cap', prop: 'satchel',
    when: (v) => v.g.home?.d.placed.some((r) => r.id === 'mailbox'), whenText: 'Put a mailbox somewhere',
    lines: { hello: ['parcel for the hollow! sign here. no, here. there\'s no paper. just wave.', 'phew! that was a long dig. hello!', 'special delivery, via underground!'], idle: ['i know every tunnel between here and the moon. there\'s one.', 'the worms send their regards.', 'rain or shine or dirt, the post gets through!', 'i\'m very good at directions. as long as they\'re down.'], buy: ['one parcel, delivered!', 'handle with care. or shake it. i won\'t tell.'], bye: ['more parcels to deliver! bye!', 'back down i go! mind the hole!'] } },
  { id: 'tortuga', name: 'Old Tortuga', icon: '🐢', how: 'boat', role: 'story', kind: 'an ancient sky-turtle who sails a little boat',
    body: '#8fc9a4', belly: '#e8f0c0', ear: 'none', hat: 'straw', prop: 'shell',
    when: (v) => !!v.g.isles?.isOpen?.('pond'), whenText: 'Open the lily pond',
    lines: { hello: ['ahh. hello, young ones. i was passing by... very slowly.', 'my boat and i have been sailing for three hundred years. it\'s nice to stop.', 'what a pretty pond you have.'], idle: ['when i was a young turtle, the sky had fewer islands. and more clouds.', 'slow is a kind of fast, if you wait long enough.', 'i\'ve seen many hollows. this one has the kindest moss.', 'sit, sit. let me tell you something.'], buy: ['here, a little something from the sea of clouds.', 'take it. i\'m too old to carry everything.'], bye: ['the current is turning. i must drift on. be kind to each other.', 'farewell, little ones. i\'ll be back in a hundred years. or tuesday.'] } },
  { id: 'nimbus', name: 'Nimbus the cloud shepherd', icon: '🐑', how: 'cloud', role: 'weather', kind: 'a woolly lamb who herds little rain clouds',
    body: '#f4f0ff', belly: '#ffffff', ear: 'lamb', hat: 'none', prop: 'crook',
    when: (v) => v.g.weather === 'rain' || v.g.weather === 'mist' || !!v.g.isles?.isOpen?.('cloud'), whenText: 'Wait for a rainy or misty day',
    lines: { hello: ['baa-llo! i followed my clouds here. they like your hollow.', 'one, two, three clouds... all here. good.', 'don\'t mind the drizzle. that\'s just Puff. he\'s shy.'], idle: ['every cloud has a name. that one\'s Gerald.', 'i bottle weather. sunshine, snow, a nice gentle mist.', 'clouds are like sheep, but higher. and wetter.', 'baa. sorry. it slips out.'], buy: ['one jar of weather! open it gently.', 'a fine vintage. bottled last spring.'], bye: ['come along, clouds! time to go! baa-bye!', 'the flock\'s drifting off. i\'d better follow!'] } },
  { id: 'lumen', name: 'Lady Lumen', icon: '🦋', how: 'flutter', role: 'glow', kind: 'a gentle lantern moth who glows',
    body: '#fff1c0', belly: '#ffe39b', ear: 'antennae', hat: 'none', prop: 'lantern', wings: '#ffe0f0',
    when: (v) => nightness(v.g.dayT) > 0.6, whenText: 'Look out on a dark night',
    lines: { hello: ['oh... what a lovely little light you have here. may i stay a while?', 'good night, hollow. i saw your lanterns from far away.', 'shh. the night is soft. i\'m just visiting.'], idle: ['every light is a little hello to the dark.', 'i collect glows. the warm kind, not the hot kind.', 'your fireflies are very well behaved.', 'the moon and i are old friends.'], buy: ['a little light for you. keep it close.', 'may it glow on your sleepiest nights.'], bye: ['the dawn is coming. i must flutter home. goodnight.', 'thank you for the light. farewell.'] } },
  { id: 'bramble', name: 'Bramble the bard', icon: '🦊', how: 'walk', role: 'song', kind: 'a wandering fox with a lute',
    body: '#ff9f6b', belly: '#fff1dc', ear: 'fox', hat: 'feather', prop: 'lute',
    when: (v) => !!v.g.home?.d.bridge && ((v.g.save.data.art?.concerts || 0) >= 1 || v.g.home.d.placed.some((r) => /music|piano|drum/.test(r.id)) || (v.g.save.data.flags?.songs || 0) > 0 || chance(0.3)), whenText: 'Build the bridge (music helps)',
    lines: { hello: ['hullo! i heard music on the wind and followed it here.', 'a bard needs an audience, and here you all are!', 'tra-la! may i sing for my supper? or for nothing. i just like singing.'], idle: ['every hollow has its own song. i\'m learning yours.', 'i\'ve walked a thousand bridges. this one\'s my favourite.', 'my lute has one string that only plays happy notes.', 'shall i make up a song about you? i shall.'], buy: ['a song, just for you!', 'gather round, gather round!'], bye: ['the road is calling, and it hums in b flat. farewell!', 'keep the song going while i\'m gone!'] } },
  { id: 'truffle', name: 'Grandma Truffle', icon: '🦔', how: 'balloon', role: 'bake', kind: 'a hedgehog grandma who bakes in a hot-air balloon',
    body: '#b89a7a', belly: '#ffe0d0', ear: 'round', hat: 'bonnet', prop: 'pie',
    when: (v) => (v.g.save.data.art?.bakes || 0) >= 1 || v.g.home?.d.placed.some((r) => r.id === 'oven'), whenText: 'Bake something in an oven',
    lines: { hello: ['hello my dears! i smelled baking from up in the sky.', 'goodness, look at you all. have you been eating properly?', 'i brought pie. there\'s always pie.'], idle: ['the secret ingredient is a little extra butter. and love. mostly butter.', 'my balloon runs on cinnamon steam.', 'sit down, sit down, i\'ll cut you a slice.', 'a burnt cake is still a cake, dear.'], buy: ['there you go, dearie. eat it while it\'s warm.', 'a recipe from my grandmother\'s grandmother.'], bye: ['i must float on, my dears. wrap up warm!', 'the oven up there won\'t mind itself. goodbye, sweethearts!'] } },
  { id: 'stella', name: 'Stella', icon: '🌟', how: 'fall', role: 'wish', kind: 'a little star who fell out of the sky',
    body: '#ffe39b', belly: '#fff6c0', ear: 'star', hat: 'none', prop: 'none',
    when: (v) => (v.g.save.data.depth?.meteors || 0) >= 1 && (v.d.lastMeteorSeen !== (v.g.save.data.depth?.meteors || 0)), whenText: 'Watch a meteor shower',
    lines: { hello: ['oof! i fell. i\'m okay! i\'m a star, we bounce.', 'hello! sorry about the crater. it\'s a small one.', 'i slipped off the sky while i was waving at you.'], idle: ['it\'s much louder down here. in a nice way.', 'i can grant one wish before i float back up. just one!', 'do you think the moon noticed i\'m gone?', 'everything down here is so soft.'], buy: ['your wish is granted! twinkle!', 'there! that\'s the best wish i\'ve granted all year.'], bye: ['i\'m getting floaty... time to go back up! bye bye!', 'look up tonight! i\'ll be the one winking.'] } },
  { id: 'nutmeg', name: 'Nutmeg', icon: '🐿️', how: 'cart', role: 'market', rare: 0.45, kind: 'a travelling squirrel merchant with a striped market stall',
    body: '#c98f6a', belly: '#fff1dc', ear: 'tufts', hat: 'straw', prop: 'satchel',
    when: () => true, whenText: 'Comes by now and then',
    lines: { hello: ['market day! market day! help me set up, would you?', 'hello hello! i\'ve brought the stall. and the acorns. mostly the stall.', 'fresh stock, fresh from very far away!'], idle: ['mind the awning, it flaps.', 'the stall folds up into a very small bag. it took me years to learn.', 'my pick of the day is only here while i am!', 'i travel the sky selling shiny things, but i always come back here.'], buy: ['lovely! wrapped with a bow.', 'a fine pick, dear.'], bye: ['time to pack up the stall! i\'ll be back, i always am.', 'off to the next island! keep saving those shards.'] } },
  { id: 'pemberton', name: 'Sir Pemberton', icon: '🐧', how: 'airship', role: 'souvenir', kind: 'a very small penguin explorer with a very big map',
    body: '#3f3a5e', belly: '#fff6ea', ear: 'none', hat: 'pith', prop: 'map',
    when: (v) => !!v.d.built.dock, whenText: 'Build the sky dock',
    lines: { hello: ['what ho, hollow! sir pemberton, explorer, at your service.', 'land ahoy! well. island ahoy. a floaty one!', 'i\'ve mapped forty-one islands. yours is the cosiest.'], idle: ['i once found an island made entirely of pillows. we don\'t talk about the pillow wars.', 'every map needs a little drawing of a snack.', 'a good explorer always packs a spare sock.', 'i do love a deck. decks are where adventures start.'], buy: ['a fine souvenir! from the far side of the sky.', 'splendid choice. that one has a story.'], bye: ['adventure calls! and so does the captain. toodle-oo!', 'onwards! there\'s a blank bit on my map that needs me.'] } },
  { id: 'biscuit', name: 'Biscuit', icon: '🐶', how: 'airship', role: 'tour', kind: 'a sky-touring corgi with a camera and a lot of enthusiasm',
    body: '#f0a860', belly: '#fff6ea', ear: 'fox', hat: 'beret', prop: 'camera',
    when: (v) => !!v.d.built.dock && (v.d.visits || 0) >= 1, whenText: 'Build the sky dock and welcome one visitor',
    lines: { hello: ['woof! hello! is this the famous hollow? it is! i\'m so excited!', 'i read about you in the sky guide! five stars! well, i gave it five stars.', 'hi hi hi! can i take a picture? i\'m going to take a picture.'], idle: ['*click* that one\'s going on my wall.', 'everyone here is so cute. it\'s a lot. in a good way.', 'my tail has been wagging since the airship landed.', 'do you think they\'d sign my guidebook?'], buy: ['yay! thank you! *tail wags*', 'best. visit. ever.'], bye: ['the airship\'s calling! i\'ll tell everyone about you!', 'bye bye! i got so many pictures!'] } },
];
export const VISITOR_BY = Object.fromEntries(VISITORS.map((v) => [v.id, v]));

// ---------- little 3D visitors ----------
export function buildVisitor(V) {
  const g = new THREE.Group(), u = { bob: null, wings: [], prop: null };
  const body = at(MK(new THREE.SphereGeometry(0.42, 16, 12), V.body, 0.03), 0, 0.42, 0); body.scale.set(1, 0.95, 0.9); g.add(body);
  g.add(at(MK(new THREE.SphereGeometry(0.28, 12, 9), V.belly, 0), 0, 0.36, 0.2)).children.at(-1).scale.set(1, 1.1, 0.6);
  const head = new THREE.Group(); head.position.set(0, 0.95, 0); g.add(head); u.head = head;
  head.add(MK(new THREE.SphereGeometry(0.36, 16, 12), V.body, 0.03));
  for (const s of [-1, 1]) {
    head.add(at(MK(new THREE.SphereGeometry(0.06, 10, 8), '#2b1d33', 0), s * 0.13, 0.03, 0.31));
    head.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })), s * 0.13 + 0.02, 0.06, 0.36));
    head.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), new THREE.MeshBasicMaterial({ color: '#ff9fb3', transparent: true, opacity: 0.6 })), s * 0.22, -0.07, 0.3)).children.at(-1).rotation.y = s * 0.5;
    const e = V.ear;
    if (e === 'round') head.add(at(MK(new THREE.SphereGeometry(0.11, 10, 8), V.body, 0.02), s * 0.25, 0.27, 0));
    else if (e === 'tufts' || e === 'pointy' || e === 'cat' || e === 'fox') { const ear = at(MK(new THREE.ConeGeometry(e === 'tufts' ? 0.07 : 0.11, e === 'fox' ? 0.3 : 0.22, 6), V.body, 0.018), s * 0.2, 0.33, 0); ear.rotation.z = -s * 0.35; head.add(ear); }
    else if (e === 'lamb') head.add(at(MK(new THREE.SphereGeometry(0.1, 8, 6), '#e8e2f0', 0.015), s * 0.32, 0.05, 0)).children.at(-1).scale.set(1.3, 0.6, 0.8);
    else if (e === 'antennae') { const a = at(MK(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), '#8a7a5a', 0), s * 0.1, 0.42, 0); a.rotation.z = -s * 0.3; head.add(a); head.add(at(MK(new THREE.SphereGeometry(0.04, 8, 6), '#ffe39b', 0, { emissive: '#ffcf6b', emissiveIntensity: 0.5 }), s * 0.15, 0.56, 0)); }
  }
  if (V.ear === 'star') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const p = at(MK(new THREE.ConeGeometry(0.1, 0.25, 6), V.body, 0.015, { emissive: '#ffcf6b', emissiveIntensity: 0.4 }), Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0); p.rotation.z = -a; head.add(p); } }
  if (V.ear === 'lamb') for (let i = 0; i < 9; i++) { const a = rand(TAU); g.add(at(MK(new THREE.SphereGeometry(0.16, 8, 6), '#ffffff', 0.012), Math.cos(a) * 0.3, 0.5 + rand(-0.15, 0.2), Math.sin(a) * 0.3)); }
  // hats
  const H = V.hat;
  if (H === 'captain') { head.add(at(MK(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 14), '#3f3a6e'), 0, 0.33, 0)); head.add(at(MK(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 14), '#2b2650', 0.01), 0.02, 0.28, 0.06)); for (const s of [-1, 1]) head.add(at(MK(new THREE.TorusGeometry(0.07, 0.025, 6, 12), '#c98f4a', 0.008), s * 0.13, 0.18, 0.3)); }
  else if (H === 'mortar') { head.add(at(MK(new THREE.CylinderGeometry(0.24, 0.26, 0.12, 12), '#2b2650'), 0, 0.33, 0)); head.add(at(MK(new THREE.BoxGeometry(0.55, 0.04, 0.55), '#2b2650', 0.01), 0, 0.4, 0)); head.add(at(MK(new THREE.SphereGeometry(0.03, 6, 5), '#ffcf4a', 0), 0.2, 0.36, 0.2)); for (const s of [-1, 1]) head.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: '#3a2547' })), s * 0.13, 0.02, 0.37)); }
  else if (H === 'jester') { for (const s of [-1, 1]) { const c = at(MK(new THREE.ConeGeometry(0.12, 0.45, 8), s < 0 ? '#ff8fa8' : '#9fe3c8'), s * 0.15, 0.45, 0); c.rotation.z = -s * 0.8; head.add(c); head.add(at(MK(new THREE.SphereGeometry(0.05, 8, 6), '#ffcf4a', 0.01), s * 0.38, 0.55, 0)); } }
  else if (H === 'shawl') { head.add(at(MK(new THREE.SphereGeometry(0.39, 14, 10, 0, TAU, 0, Math.PI / 2.2), '#3f3a6e'), 0, 0.02, -0.03)); for (let i = 0; i < 6; i++) head.add(at(MK(new THREE.SphereGeometry(0.025, 6, 5), '#ffe39b', 0, { emissive: '#ffcf6b', emissiveIntensity: 0.5 }), rand(-0.3, 0.3), rand(0.15, 0.35), rand(-0.25, 0.1))); }
  else if (H === 'cap') { head.add(at(MK(new THREE.SphereGeometry(0.3, 12, 8, 0, TAU, 0, Math.PI / 2), '#5a8fd0'), 0, 0.18, 0)); head.add(at(MK(new THREE.BoxGeometry(0.3, 0.03, 0.2), '#3f6fb0', 0.01), 0, 0.2, 0.3)); }
  else if (H === 'straw') { head.add(at(MK(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 16), '#e8c870', 0.01), 0, 0.3, 0)); head.add(at(MK(new THREE.CylinderGeometry(0.22, 0.26, 0.15, 12), '#e8c870'), 0, 0.37, 0)); }
  else if (H === 'feather') { head.add(at(MK(new THREE.CylinderGeometry(0.25, 0.32, 0.14, 12), '#6f4a8e'), 0, 0.33, 0)); const f = at(MK(new THREE.ConeGeometry(0.05, 0.4, 6), '#9fe3c8', 0.01), 0.2, 0.5, -0.05); f.rotation.z = -0.6; head.add(f); }
  else if (H === 'bonnet') { head.add(at(MK(new THREE.SphereGeometry(0.4, 14, 10, 0, TAU, 0, Math.PI / 2.4), '#ffd0e0'), 0, 0.04, -0.05)); head.add(at(MK(new THREE.TorusGeometry(0.06, 0.02, 6, 10), '#ff8fa8', 0.006), 0.25, -0.15, 0.22)); for (let i = 0; i < 10; i++) { const a = rand(-2.4, 2.4); const q = at(MK(new THREE.ConeGeometry(0.04, 0.16, 5), '#8a6a5a', 0), Math.sin(a) * 0.3, rand(-0.25, 0.1), -0.3 + Math.cos(a) * 0.05); q.rotation.x = -1.6; g.add(q); q.position.y += 0.6; } }
  else if (H === 'pith') { head.add(at(MK(new THREE.SphereGeometry(0.3, 12, 8, 0, TAU, 0, Math.PI / 2), '#e8d8a8'), 0, 0.2, 0)); head.add(at(MK(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 14), '#d8c890', 0.008), 0, 0.2, 0)); head.add(at(MK(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14), '#8a5f4e', 0), 0, 0.23, 0)); }
  else if (H === 'beret') { const b = at(MK(new THREE.SphereGeometry(0.3, 12, 8), '#ff8fa8'), 0.04, 0.3, 0); b.scale.set(1.1, 0.35, 1.1); b.rotation.z = -0.25; head.add(b); head.add(at(MK(new THREE.SphereGeometry(0.03, 6, 5), '#ff8fa8', 0), 0.06, 0.42, 0)); }
  if (V.id === 'pemberton') { for (const s of [-1, 1]) { const w = at(MK(new THREE.SphereGeometry(0.14, 8, 6), V.body, 0.015), s * 0.4, 0.45, 0); w.scale.set(0.4, 1.2, 0.8); w.rotation.z = s * 0.3; g.add(w); } head.add(at(MK(new THREE.ConeGeometry(0.06, 0.14, 6), '#ffb34a', 0.008), 0, -0.04, 0.36)).children.at(-1).rotation.x = Math.PI / 2; }
  if (V.id === 'nutmeg') { const tail = at(MK(new THREE.SphereGeometry(0.3, 10, 8), '#d9a07a', 0.02), 0, 0.75, -0.42); tail.scale.set(0.8, 1.5, 0.8); g.add(tail); u.tail = tail; }
  if (V.id === 'biscuit') { const tail = at(MK(new THREE.SphereGeometry(0.1, 8, 6), V.body, 0.012), 0, 0.4, -0.42); g.add(tail); u.tail = tail; }
  // wings
  if (V.wings) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), new THREE.MeshBasicMaterial({ color: V.wings, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); const piv = new THREE.Group(); piv.position.set(s * 0.15, 0.6, -0.25); w.position.set(s * 0.4, 0.1, 0); piv.add(w); g.add(piv); u.wings.push([piv, s]); }
  // props
  const P = V.prop, arm = new THREE.Group(); arm.position.set(0.38, 0.5, 0.15); g.add(arm); u.prop = arm;
  if (P === 'spyglass') { const s = at(MK(new THREE.CylinderGeometry(0.04, 0.06, 0.4, 8), '#c98f4a', 0.01), 0, 0.1, 0); s.rotation.z = 0.6; arm.add(s); }
  else if (P === 'book') { arm.add(at(MK(new THREE.BoxGeometry(0.22, 0.28, 0.06), '#7a3f62', 0.01), 0, 0, 0)); }
  else if (P === 'ball') { arm.add(at(MK(new THREE.SphereGeometry(0.1, 10, 8), '#ffb3c7', 0.01), 0, 0.25, 0)); u.juggle = arm.children[0]; }
  else if (P === 'orb') { arm.add(at(MK(new THREE.SphereGeometry(0.13, 12, 10), '#c9b0f0', 0.01, { emissive: '#8a5ad8', emissiveIntensity: 0.5 }), -0.38, 0.05, 0.15)); }
  else if (P === 'satchel') { arm.add(at(MK(new THREE.BoxGeometry(0.22, 0.18, 0.1), '#c98f6a', 0.01), -0.1, -0.1, 0)); }
  else if (P === 'shell') { /* the shell is the body */ g.add(at(MK(new THREE.SphereGeometry(0.4, 12, 8, 0, TAU, 0, Math.PI / 2), '#6f8f5a', 0.025), 0, 0.42, -0.12)); }
  else if (P === 'crook') { const c = at(MK(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), '#c98f6a', 0.01), 0, 0.2, 0); arm.add(c); arm.add(at(MK(new THREE.TorusGeometry(0.1, 0.025, 6, 10, Math.PI), '#c98f6a', 0.01), -0.1, 0.7, 0)); }
  else if (P === 'lantern') { arm.add(at(MK(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 6), '#ffe39b', 0.01, { emissive: '#ffcf6b', emissiveIntensity: 0.7 }), 0, 0, 0)); }
  else if (P === 'lute') { const l = at(MK(new THREE.SphereGeometry(0.14, 10, 8), '#c98f6a', 0.01), -0.3, 0, 0.12); l.scale.z = 0.5; arm.add(l); arm.add(at(MK(new THREE.BoxGeometry(0.05, 0.35, 0.03), '#8a5f4e', 0.006), -0.15, 0.12, 0.12)).children.at(-1).rotation.z = -0.9; }
  else if (P === 'map') { const m = at(MK(new THREE.BoxGeometry(0.34, 0.26, 0.015), '#f4e6c0', 0.006), -0.05, 0.05, 0.12); m.rotation.x = -0.5; arm.add(m); m.add(at(MK(new THREE.CircleGeometry(0.03, 8), '#ff8fa8', 0), 0.05, 0.03, 0.01)); }
  else if (P === 'camera') { arm.add(at(MK(new THREE.BoxGeometry(0.2, 0.14, 0.1), '#3f3a5e', 0.008), -0.12, 0.02, 0.12)); arm.add(at(MK(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 10), '#c9c1d6', 0.005), -0.12, 0.02, 0.19)).children.at(-1).rotation.x = Math.PI / 2; }
  else if (P === 'pie') { arm.add(at(MK(new THREE.CylinderGeometry(0.15, 0.12, 0.07, 12), '#e8b870', 0.01), -0.1, 0, 0.05)); }
  if (V.id === 'stella') { const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe39b', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = 0.7; g.add(glow); }
  if (V.id === 'lumen') { const glow = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1a0', transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = 0.6; g.add(glow); }
  g.scale.setScalar(0.95);
  return { g, u };
}
function buildVehicle(how, captain = false) {
  const g = new THREE.Group();
  if (how === 'airship') {
    const env = at(MK(new THREE.SphereGeometry(1.3, 18, 12), '#ff8fa8', 0.04), 0, 2.6, 0); env.scale.set(1.7, 0.85, 0.85); g.add(env);
    for (let i = 0; i < 4; i++) { const s = at(MK(new THREE.TorusGeometry(0.75 - Math.abs(i - 1.5) * 0.14, 0.04, 6, 20), '#fff1dc', 0), -1.2 + i * 0.8, 2.6, 0); s.rotation.y = Math.PI / 2; g.add(s); }
    // an open gondola: a floor and low rails, so passengers can be seen standing in it
    g.add(at(MK(new THREE.BoxGeometry(1.7, 0.1, 0.9), '#c98f6a', 0.03), 0, 0.93, 0));
    for (const z of [-0.43, 0.43]) g.add(at(MK(new THREE.BoxGeometry(1.7, 0.26, 0.05), '#b57a5a', 0.015), 0, 1.1, z));
    for (const x of [-0.83, 0.83]) g.add(at(MK(new THREE.BoxGeometry(0.05, 0.26, 0.9), '#b57a5a', 0.015), x, 1.1, 0));
    g.add(at(MK(new THREE.CylinderGeometry(0.5, 0.42, 0.25, 12, 1, false, 0, Math.PI), '#b57a5a', 0.02), 0, 0.82, 0)).children.at(-1).rotation.z = Math.PI;
    const wheel = at(MK(new THREE.TorusGeometry(0.14, 0.025, 6, 12), '#8a5f4e', 0.006), 0.6, 1.32, -0.2); wheel.rotation.y = Math.PI / 2; g.add(wheel); g.userData.wheel = wheel;
    for (const x of [-0.6, 0.6]) g.add(at(MK(new THREE.SphereGeometry(0.08, 8, 6), '#fff1b8', 0.006, { emissive: '#ffcf6b', emissiveIntensity: 0.6 }), x, 1.32, 0.43));
    for (const s of [-1, 1]) g.add(at(MK(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 4), '#8a5f4e', 0), s * 0.6, 1.8, 0));
    const fin = at(MK(new THREE.BoxGeometry(0.6, 0.6, 0.05), '#9fe3c8', 0.02), -2.1, 2.7, 0); g.add(fin);
    const prop = new THREE.Group(); prop.position.set(-2.4, 2.6, 0); g.add(prop); g.userData.prop = prop;
    for (let i = 0; i < 3; i++) { const b = at(MK(new THREE.BoxGeometry(0.06, 0.7, 0.12), '#ffcf4a', 0.01), 0, 0.35, 0); const p = new THREE.Group(); p.rotation.x = (i / 3) * TAU; p.add(b); prop.add(p); }
    // ferrying someone else? Captain Marigold waves from the wheel
    if (captain) { const { g: cap } = buildVisitor(VISITOR_BY.marigold); cap.scale.setScalar(0.6); cap.position.set(0.62, 0.98, -0.12); cap.rotation.y = -Math.PI / 2; g.add(cap); g.userData.captain = cap; }
  } else if (how === 'boat') {
    const hull = at(MK(new THREE.CylinderGeometry(0.75, 0.5, 0.45, 12, 1, false, 0, Math.PI), '#c98f6a', 0.03), 0, 0.25, 0); hull.rotation.z = Math.PI; hull.rotation.y = Math.PI / 2; hull.scale.x = 1.6; g.add(hull);
    g.add(at(MK(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), '#8a5f4e', 0.01), 0, 1.1, 0)); const sail = at(MK(new THREE.ConeGeometry(0.6, 1.2, 3), '#fff6ea', 0.015), 0.25, 1.15, 0); sail.rotation.y = Math.PI / 2; sail.scale.z = 0.08; g.add(sail);
    for (let i = 0; i < 6; i++) g.add(at(MK(new THREE.SphereGeometry(0.3, 10, 8), '#ffffff', 0), rand(-1, 1), 0.05, rand(-0.4, 0.4)));
  } else if (how === 'cloud') {
    for (let i = 0; i < 9; i++) g.add(at(MK(new THREE.SphereGeometry(rand(0.4, 0.6), 12, 9), '#ffffff', 0.015), rand(-0.8, 0.8), rand(0, 0.2), rand(-0.4, 0.4)));
  } else if (how === 'balloon') {
    const b = at(MK(new THREE.SphereGeometry(1.1, 16, 12), '#ffb3c7', 0.035), 0, 3.0, 0); b.scale.y = 1.15; g.add(b);
    for (let i = 0; i < 6; i++) { const s = at(MK(new THREE.SphereGeometry(1.115, 16, 12, (i / 6) * TAU, 0.25), i % 2 ? '#ffe39b' : '#9fe3c8', 0), 0, 3.0, 0); s.scale.y = 1.15; g.add(s); }
    g.add(at(MK(new THREE.CylinderGeometry(0.45, 0.38, 0.4, 10), '#c98f6a', 0.025), 0, 0.2, 0));
    for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) g.add(at(MK(new THREE.CylinderGeometry(0.015, 0.015, 1.7, 4), '#8a5f4e', 0), x, 1.2, z));
  }
  return g;
}
// The sky dock runs along local +z (out over the edge). Deck top at DECK_Y; the gangplank slides out at the end.
const DECK_Y = 0.24, DECK_IN = -0.4, DECK_OUT = 3.2, DOCK_SCALE = 1.15, SHIP_SCALE = 0.9, SHIP_FLOOR = 0.98 * 0.9 / 10;   // floor of the gondola above the ship origin (world units)
function buildDock() {
  // Modelled on a little lake jetty: planks across, a side beam with visible thickness, a post-and-rail fence each
  // side, chunky rope-wrapped mooring posts with pennants at the far end, and a lantern post on the island side.
  const g = new THREE.Group(), wood = '#c98f6a', dark = '#8a5f4e', post = '#7a4a3a', len = DECK_OUT - DECK_IN, mid = (DECK_OUT + DECK_IN) / 2;
  const n = 12;
  for (let i = 0; i < n; i++) { const z = DECK_IN + (i + 0.5) * (len / n); g.add(at(MK(new THREE.BoxGeometry(1.36, 0.07, len / n - 0.035), i % 2 ? wood : '#d49a74', 0.012), 0, DECK_Y - 0.035, z)); }
  for (const x of [-0.66, 0.66]) g.add(at(MK(new THREE.BoxGeometry(0.1, 0.16, len), dark, 0.014), x, DECK_Y - 0.1, mid));
  for (let k = 0; k < 3; k++) g.add(at(MK(new THREE.BoxGeometry(1.3, 0.08, 0.1), dark, 0.01), 0, DECK_Y - 0.16, DECK_IN + 0.5 + k * (len - 1) / 2));
  // fence: posts and a top rail each side (stops short of the far end, where the mooring posts are)
  for (const x of [-0.64, 0.64]) {
    const z0 = DECK_IN + 0.12, z1 = DECK_OUT - 0.55;
    for (let k = 0; k <= 4; k++) g.add(at(MK(new THREE.CylinderGeometry(0.055, 0.06, 0.5, 8), post, 0.012), x, DECK_Y + 0.25, z0 + k * (z1 - z0) / 4));
    g.add(at(MK(new THREE.BoxGeometry(0.07, 0.07, z1 - z0 + 0.1), wood, 0.012), x, DECK_Y + 0.48, (z0 + z1) / 2));
    g.add(at(MK(new THREE.BoxGeometry(0.05, 0.05, z1 - z0), wood, 0), x, DECK_Y + 0.27, (z0 + z1) / 2));
  }
  // chunky mooring posts at the far corners, rope wrapped round, a pennant on each
  const flags = [];
  for (const x of [-0.66, 0.66]) {
    g.add(at(MK(new THREE.CylinderGeometry(0.12, 0.13, 1.0, 10), post, 0.016), x, DECK_Y - 0.05, DECK_OUT - 0.12));
    g.add(at(MK(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 10), '#9a6a52', 0), x, DECK_Y + 0.46, DECK_OUT - 0.12));
    for (const dy of [0.12, 0.2]) { const r = at(MK(new THREE.TorusGeometry(0.135, 0.028, 6, 14), '#f3e6cf', 0.006), x, DECK_Y + dy, DECK_OUT - 0.12); r.rotation.x = Math.PI / 2; g.add(r); }
    const pg = new THREE.Group(); pg.position.set(x + Math.sign(x) * 0.12, DECK_Y + 0.3, DECK_OUT - 0.12); g.add(pg);
    const tri = new THREE.Shape(); tri.moveTo(0, 0.1); tri.lineTo(0.3, 0); tri.lineTo(0, -0.1); tri.closePath();
    const pen = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshToonMaterial({ color: '#ff8fa8', side: THREE.DoubleSide }));
    pen.rotation.y = x < 0 ? Math.PI : 0; pg.add(pen); flags.push(pg);
  }
  g.userData.flag = flags[0]; g.userData.flags = flags;
  // a lantern post on the island just beside where the dock starts
  g.add(at(MK(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), '#3d2c3a', 0.012), 0.95, 0.55, DECK_IN - 0.15));
  g.add(at(MK(new THREE.BoxGeometry(0.2, 0.2, 0.2), '#3d2c3a', 0.01), 0.95, 1.18, DECK_IN - 0.15));
  g.add(at(MK(new THREE.SphereGeometry(0.085, 10, 8), '#fff1b8', 0, { emissive: '#ffcf6b', emissiveIntensity: 0.8 }), 0.95, 1.18, DECK_IN - 0.15));
  g.add(at(MK(new THREE.ConeGeometry(0.17, 0.14, 4), '#3d2c3a', 0.01), 0.95, 1.35, DECK_IN - 0.15)).children.at(-1).rotation.y = Math.PI / 4;
  // stepping stones leading inland, and a little "Sky Dock" sign
  [[0, -0.6, 0.3], [0.16, -1.1, 0.25], [-0.08, -1.55, 0.22]].forEach(([x, z, r]) => g.add(at(MK(new THREE.CylinderGeometry(r, r * 1.08, 0.06, 9), '#d8cfe2', 0.012), x, 0.03, DECK_IN + z + 0.3)));
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 96; const x = sc.getContext('2d');
  x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#7a3f62'; x.font = '700 40px Fredoka, Nunito, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Sky Dock', 128, 50);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace;
  g.add(at(MK(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), dark, 0.01), -0.95, 0.3, DECK_IN - 0.1));
  const board = at(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.26), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })), -0.95, 0.62, DECK_IN - 0.1); board.rotation.order = 'YXZ'; board.rotation.y = Math.PI; board.rotation.x = -0.5; g.add(board);
  // the gangplank: slides out to meet a moored airship
  const plank = new THREE.Group(); plank.position.set(0, DECK_Y - 0.03, DECK_OUT); g.add(plank); g.userData.plank = plank;
  plank.add(at(MK(new THREE.BoxGeometry(0.6, 0.05, 1.0), '#d49a74', 0.01), 0, 0, 0.5));
  for (const x2 of [-0.3, 0.3]) plank.add(at(MK(new THREE.BoxGeometry(0.03, 0.03, 1.0), dark, 0), x2, 0.2, 0.5));
  plank.scale.z = 0.01; plank.visible = false;
  return g;
}
function buildPortal() {
  const g = new THREE.Group();
  g.add(at(MK(new THREE.CylinderGeometry(0.8, 0.9, 0.15, 16), '#bfb3cf', 0.02), 0, 0.075, 0));
  const ring = at(MK(new THREE.TorusGeometry(0.75, 0.12, 10, 28), '#8a7ab8', 0.025), 0, 1.0, 0); g.add(ring);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ring.add(at(MK(new THREE.OctahedronGeometry(0.07), '#ffe39b', 0, { emissive: '#ffcf6b', emissiveIntensity: 0.6 }), Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.1)); }
  const swirl = at(new THREE.Mesh(new THREE.CircleGeometry(0.66, 28), new THREE.MeshBasicMaterial({ color: '#c9b0f0', transparent: true, opacity: 0.0, side: THREE.DoubleSide })), 0, 1.0, 0); g.add(swirl); g.userData.swirl = swirl;
  const inner = at(new THREE.Mesh(new THREE.RingGeometry(0.15, 0.6, 28, 1, 0, 4.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, side: THREE.DoubleSide })), 0, 1.0, 0.01); g.add(inner); g.userData.inner = inner;
  return g;
}

// ---------- the visitor system ----------
export class Visitors {
  constructor(game) {
    this.g = game; game.visitors = this;
    const d = game.save.data;
    this.d = d.visitors ||= {};
    this.d.built ||= {}; this.d.met ||= {}; this.d.visits ||= 0; this.d.last ||= 0; this.d.lastId ||= ''; this.d.luck ||= 0; this.d.bought ||= {};
    this.cur = null; this.t = 0; this.checkT = 150; this.structs = {};
    for (const k of ['dock', 'portal']) if (this.d.built[k]) this.buildStruct(k);
    this.talkBtn = el('button', { class: 'pill pill-cream vis-talk hidden', onclick: () => this.openShop() });
    (game.ui?.root || document.body).prepend(this.talkBtn);
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'visitors' || cmd === 'visitor' || cmd === 'guests') { this.openBook(); return true; }
      if (cmd === 'dock' || cmd === 'airship') { this.openBook(); return true; }
      if (cmd === 'portal' && !g2(game)) { this.openBook(); return true; }
      if (cmd === 'invite' || cmd === 'visit') {
        const v = VISITORS.find((x) => x.id === arg.trim().toLowerCase() || x.name.toLowerCase().includes(arg.trim().toLowerCase()) && arg.trim());
        if (v && cmd === 'invite') { if (this.cur) { game.ui.toast(`${this.cur.V.name} is visiting right now`, { icon: this.cur.V.icon }); return true; } if (!this.eligible(v)) { game.ui.toast(`${v.icon} ${v.whenText}`, { icon: '🔒' }); return true; } this.arrive(v); return true; }
      }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    const pd = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { pd?.(ctx); try { this.draw(ctx); } catch (e) { console.warn('visitor draw', e); } };
    // tapping the visitor opens their stall
    document.addEventListener('pointerdown', (e) => {
      if (e.target !== game.canvas || game.scene !== 'game' || !this.cur || this.cur.phase !== 'stay') return;
      const p = game.renderer.project(this.cur.c.x, this.cur.c.y, 0.06);
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 40) { this.openShop(); e.stopImmediatePropagation(); e.preventDefault(); }
    }, { capture: true });
  }

  /** World-space geometry of the sky dock: outward direction, side, deck ends, where the airship moors. */
  dockGeo() {
    const r = Math.hypot(DOCK.x, DOCK.y), o = { x: DOCK.x / r, y: DOCK.y / r }, s = { x: -o.y, y: o.x }, S = DOCK_SCALE / W;
    const P = (k) => ({ x: DOCK.x + o.x * k * S, y: DOCK.y + o.y * k * S });
    return { o, s, inner: P(DECK_IN + 0.2), end: P(DECK_OUT - 0.25), moor: P(DECK_OUT + 1.0 + (0.9 * SHIP_SCALE * 10 / 2) / (DOCK_SCALE * 10) * 1.0 + 0.05), deckZ: DECK_Y * S, rot: Math.atan2(o.x, o.y) };
  }
  // ---------- structures ----------
  canBuild(k) { const g = this.g; if (k === 'dock') return !!g.home?.d.bridge; if (k === 'portal') return (g.save.data.magic?.casts || 0) >= 10; return false; }
  buildText(k) { return k === 'dock' ? 'Build the bridge to the home island first' : 'Your friends need to cast 10 spells first'; }
  build(k) {
    const g = this.g, S = k === 'dock' ? DOCK : PORTAL;
    if (this.d.built[k]) return false;
    if (!this.canBuild(k)) { g.ui.toast(`🔒 ${this.buildText(k)}`, { icon: S.icon }); return false; }
    if (!g.shards?.spend(S.cost)) { g.ui.toast(`You need ${S.cost - (g.shards?.n || 0)} more ✦ for the ${S.name.toLowerCase()}`, { icon: '✦' }); return false; }
    this.d.built[k] = Date.now(); this.buildStruct(k, true); g.save.markDirty?.();
    g.ui.toast(`${S.icon} The ${S.name.toLowerCase()} is ready! Visitors may come now and then.`, { icon: '🎈', ms: 4000 });
    this.checkT = Math.min(this.checkT, 25); this.d.last = Math.min(this.d.last, Date.now() - 5 * 60 * 1000);
    return true;
  }
  buildStruct(k, fanfare = false) {
    const g = this.g, S = k === 'dock' ? DOCK : PORTAL, obj = k === 'dock' ? buildDock() : buildPortal();
    obj.position.set(S.x * W, 0, S.y * W); obj.rotation.y = Math.atan2(S.x, S.y) + (k === 'dock' ? 0 : Math.PI);
    obj.traverse((m) => { if (m.isMesh) m.userData.noPick = true; });
    obj.scale.setScalar(k === 'dock' ? DOCK_SCALE : 0.85);
    g.renderer.scene.add(obj); this.structs[k] = obj;
    if (fanfare) { g.particles.burst('confetti', S.x, S.y, 0.2, 20); g.audio.sfx('chime', { pitch: 1.2 }); }
  }

  // ---------- who can come ----------
  eligible(V) { try { return !!V.when(this); } catch { return false; } }
  schedule() {
    const g = this.g;
    if (this.cur || g.journey?.has('visitors') === false || g.scene !== 'game' || g.ui.modalOpen || g.games?.busy?.() || g.home?.visiting || g.isles?.at) return;
    const gap = (g.calm ? 9 : 6) * 60 * 1000;
    if (Date.now() - this.d.last < gap) return;
    const pool = VISITORS.filter((v) => v.id !== this.d.lastId && this.eligible(v));
    if (!pool.length || !chance(0.5)) return;
    // the ones you have never met come a little more often
    const w = pool.map((v) => (this.d.met[v.id] ? 1 : 2.5) * (v.rare || 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), V = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { V = pool[i]; break; } }
    this.arrive(V);
  }

  // ---------- arrive / stay / leave ----------
  arrive(V) {
    const g = this.g; if (this.cur) return;
    if (V.how === 'cart') V = { ...V, how: this.d.built.dock ? 'airship' : 'walk' };
    const { g: model, u } = buildVisitor(V);
    g.renderer.scene.add(model);
    const c = { visitor: true, name: V.name, x: 0, y: 0, z: 0, headHeight: 0.13, look: { voice: 0.9 + (hashStr(V.id) % 30) / 100 } };
    const veh = buildVehicle(V.how, V.how === 'airship' && V.id !== 'marigold'); if (veh.children.length) g.renderer.scene.add(veh); else veh.visible = false;
    const land = this.landing(V);
    this.cur = { V, c, model, u, veh, phase: 'in', t: 0, land, stayT: V.role === 'market' ? rand(260, 340) : rand(170, 240), said: 0, chatT: rand(10, 18) };
    this.d.visits++; this.d.lastId = V.id;
    if (V.id === 'stella') this.d.lastMeteorSeen = g.save.data.depth?.meteors || 0;
    const first = !this.d.met[V.id]; this.d.met[V.id] ||= Date.now();
    g.ui.toast(`${V.icon} ${first ? 'Someone new is coming' : V.name + ' is coming'}… ${{ airship: 'an airship on the horizon!', cart: 'a little cart on the bridge!', portal: 'the portal is humming!', burrow: 'the ground is wiggling!', boat: 'a little sail in the clouds!', cloud: 'a fluffy cloud is drifting down!', flutter: 'a soft glow in the dark!', walk: 'footsteps on the bridge!', balloon: 'a balloon in the sky!', fall: 'a falling star!' }[V.how]}`, { icon: '🎈', ms: 3800 });
    g.save.markDirty?.();
    this.placeAt(this.cur, 0);
  }
  landing(V) {
    if (V.how === 'airship') { const D = this.dockGeo(); return { x: D.moor.x, y: D.moor.y }; }
    if (V.how === 'portal') return { x: PORTAL.x * 0.85, y: PORTAL.y * 0.85 };
    if (V.how === 'walk') { const H = this.g.home; return H?.d.bridge ? { x: -0.45, y: -0.65 } : { x: 0.6, y: -0.3 }; }
    if (V.how === 'boat') return { x: -0.72, y: 0.1 };
    return { x: rand(-0.25, 0.25), y: rand(0.2, 0.4) };
  }
  /** Where the visitor (and their ride) is during arrival (k 0→1) or departure (k 1→0). */
  placeAt(C, k) {
    const { V, c, model, veh, land } = C, e = 1 - Math.pow(1 - clamp(k), 3);
    let x = land.x, y = land.y, z = 0, vis = true, vx = land.x, vy = land.y, vz = 0, vrot = 0;
    const far = (dx, dy, h) => { vx = land.x + dx * (1 - e); vy = land.y + dy * (1 - e); vz = h * (1 - e); };
    switch (V.how) {
      case 'airship': {
        // sails in along its long side, settles beside the end of the deck; leaves the other way
        const D = this.dockGeo(), side = C.phase === 'out' ? -1 : 1, f = 1 - e;
        vx = D.moor.x + (D.s.x * 2.6 * side + D.o.x * 0.9) * f; vy = D.moor.y + (D.s.y * 2.6 * side + D.o.y * 0.9) * f;
        vz = D.deckZ - SHIP_FLOOR + 0.9 * f * f + Math.sin((C.t || 0) * 1.6) * 0.004; vrot = D.rot + Math.sin(f * 3) * 0.15 * f;
        x = vx - D.o.x * 0.012; y = vy - D.o.y * 0.012; z = vz + SHIP_FLOOR; break;
      }
      case 'portal': vis = k > 0.6; x = PORTAL.x; y = PORTAL.y + 0.02; model.scale.setScalar(0.95 * clamp((k - 0.6) / 0.4)); if (k >= 1) { x = land.x; y = land.y; model.scale.setScalar(0.95); } break;
      case 'burrow': z = -0.14 * (1 - e); break;
      case 'boat': far(-2.6, 1.2, 0.3); x = vx; y = vy; z = vz + 0.02; vrot = Math.PI / 2; break;
      case 'cloud': far(1.5, -2.0, 1.4); x = vx; y = vy; z = vz + 0.05; break;
      case 'flutter': x = land.x + Math.sin(k * 9) * 0.3 * (1 - e) - 1.5 * (1 - e); y = land.y - 1.0 * (1 - e); z = 0.9 * (1 - e); break;
      case 'walk': x = land.x + (this.g.home?.d.bridge ? -0.6 : 0.5) * (1 - e); y = land.y + (this.g.home?.d.bridge ? -1.1 : 0) * (1 - e); break;
      case 'balloon': far(-1.2, -1.5, 2.6); x = vx; y = vy; z = vz + 0.02; break;
      case 'fall': x = land.x + 1.2 * (1 - e); y = land.y - 0.5 * (1 - e); z = 2.5 * (1 - e * e); break;
    }
    model.visible = vis;
    c.x = x; c.y = y; c.z = z; c.headHeight = z + 0.13;
    model.position.set(x * W, z * W, y * W);
    if (veh.visible) { veh.position.set(vx * W, vz * W, vy * W); veh.rotation.y = vrot; veh.scale.setScalar(V.how === 'airship' ? SHIP_SCALE : V.how === 'balloon' ? 0.55 : 0.5); C.vz = vz; }
  }
  say(kind, emotion = 'happy') { const C = this.cur; if (!C) return; const t = pick(C.V.lines[kind] || C.V.lines.idle); this.g.speech.say(C.c, t, emotion, { hold: 3.2 }); }
  update(dt) {
    const g = this.g; this.t += dt;
    if ((this.checkT -= dt) <= 0) { this.checkT = 45; try { this.schedule(); } catch (e) { console.warn('visitors', e); } }
    for (const k in this.structs) {
      const s = this.structs[k];
      if (k === 'dock' && s.userData.flags) s.userData.flags.forEach((f, i) => { f.rotation.y = Math.sin(this.t * 3 + i * 1.7) * 0.35; });
      if (k === 'dock' && s.userData.plank) { const pl = s.userData.plank, want = this.cur?.plank ? 1 : 0; pl.scale.z += (want - pl.scale.z) * Math.min(1, dt * 3); pl.visible = pl.scale.z > 0.03; }
      if (k === 'portal') { const on = this.cur && this.cur.V.how === 'portal' && this.cur.phase !== 'stay' ? 1 : 0.15; const sw = s.userData.swirl, inn = s.userData.inner; sw.material.opacity += (on * 0.8 - sw.material.opacity) * Math.min(1, dt * 3); inn.material.opacity = sw.material.opacity * 0.8; inn.rotation.z -= dt * (1 + on * 5); }
    }
    const C = this.cur; if (!C) return;
    if (g.scene !== 'game') { this.remove(); return; }
    C.t += dt;
    const { V, u, model } = C;
    // little animations
    model.position.y = C.c.z * W + Math.abs(Math.sin(C.t * 6)) * (C.walking ? 0.12 : 0.02);
    u.head.rotation.z = Math.sin(C.t * 1.3) * 0.08;
    for (const [w, s] of u.wings) w.rotation.y = s * (0.3 + Math.sin(C.t * 12) * 0.5);
    if (u.juggle) u.juggle.position.y = 0.25 + Math.abs(Math.sin(C.t * 4)) * 0.4;
    if (C.veh.userData.prop) C.veh.userData.prop.rotation.x += dt * 12;
    if (C.veh.userData.captain) C.veh.userData.captain.rotation.z = Math.sin(C.t * 3) * 0.08;
    if (C.veh.userData.wheel) C.veh.userData.wheel.rotation.x = Math.sin(C.t * 0.7) * 0.6;
    if (V.how === 'airship' && C.phase !== 'in' && C.phase !== 'out' && C.veh.visible) C.veh.position.y = (C.vz ?? 0) * W + Math.sin(this.t * 1.6) * 0.04;
    if (u.tail) u.tail.rotation.x = Math.sin(C.t * (V.id === 'biscuit' ? 14 : 2.6)) * (V.id === 'biscuit' ? 0.5 : 0.2);
    if (C.danceT > 0) { C.danceT -= dt; model.position.y += Math.abs(Math.sin(C.t * 9)) * 0.1; model.rotation.y += dt * 4; }
    if (C.phase === 'in') {
      const dur = { portal: 2.4, burrow: 2.2, fall: 2.0, airship: 6.5 }[V.how] || 5;
      const k = Math.min(1, C.t / dur); this.placeAt(C, k);
      if (V.how === 'burrow' && chance(dt * 12)) g.particles.burst('dust', C.land.x, C.land.y, 0.01, 2, { speed: 0.2, lift: 0.3, life: 0.6 });
      if (V.how === 'fall' && chance(dt * 30)) g.particles.spawn('sparkle', C.c.x, C.c.y, C.c.z + 0.05, { vz: 0.1, vx: 0, vy: 0, life: 0.8, size: 0.03, color: '#ffe39b' });
      if (V.how === 'flutter' && chance(dt * 8)) g.particles.spawn('sparkle', C.c.x, C.c.y, C.c.z + 0.08, { vz: -0.05, vx: 0, vy: 0, life: 1, size: 0.02, color: '#fff1a0' });
      if (k >= 1) {
        C.phase = 'walk'; C.t = 0;
        if (V.how === 'fall') { g.particles.burst('star', C.land.x, C.land.y, 0.02, 14, {}); g.audio.sfx('pop'); }
        if (V.how === 'portal') { g.particles.burst('sparkle', C.c.x, C.c.y, 0.1, 18, { color: '#c9b0f0' }); g.audio.sfx('poof'); }
        if (V.how === 'burrow') g.audio.sfx('pop', { pitch: 0.7 });
        if (V.how === 'airship') {
          // moored: the gangplank slides out and they walk down it, along the deck and onto the island
          const D = this.dockGeo(); C.path = [{ x: D.end.x, y: D.end.y, z: D.deckZ }, { x: D.inner.x, y: D.inner.y, z: D.deckZ }];
          C.plank = 1; C.wait = 1.0; g.audio.sfx('boing', { pitch: 0.6 });
          g.particles.burst('sparkle', D.end.x, D.end.y, D.deckZ + 0.03, 6, { color: '#fff1dc' });
        }
        this.say('hello', 'joy');
        this.greetFriends();
      }
    } else if (C.phase === 'walk') {
      if ((C.wait -= dt) > 0) return;
      const fin = this.destOf(C);
      if (this.walkPath(C, dt, fin, 0.16) || C.t > 30) {
        C.phase = 'stay'; C.t = 0; C.walking = false; C.roamT = rand(8, 14);
        if (V.role === 'market') this.openStall(true);
        this.talkBtn.textContent = V.role === 'market' ? `${V.icon} Visit Nutmeg's stall` : `${V.icon} Visit ${V.name}`; this.talkBtn.classList.remove('hidden');
      }
    } else if (C.phase === 'stay') {
      if ((C.chatT -= dt) <= 0) { C.chatT = rand(14, 24); if (!C.goal) this.chatter(); }
      if (V.id === 'lumen' && chance(dt * 2)) g.particles.spawn('sparkle', C.c.x + rand(-0.1, 0.1), C.c.y + rand(-0.05, 0.05), rand(0.05, 0.2), { vz: 0.05, vx: 0, vy: 0, life: 1.4, size: 0.02, color: '#fff1a0' });
      if (V.id === 'nimbus' && chance(dt * 3)) g.particles.spawn('ripple', C.c.x + rand(-0.15, 0.15), C.c.y + rand(-0.1, 0.1), 0.01, { life: 0.8, size: 0.03 });
      if (V.id === 'biscuit' && chance(dt * 0.15)) { g.audio.sfx('tap', { pitch: 1.8 }); g.particles.burst('sparkle', C.c.x, C.c.y, 0.12, 4, { color: '#ffffff', speed: 0.2 }); }
      // hang around: wander over to a friend now and then for a chat (or a friend comes over), then drift back
      if (V.role !== 'market' && !C.shopOpen) this.roam(C, dt);
      else model.rotation.y += (0 - model.rotation.y) * Math.min(1, dt * 2);
      const busy = C.shopOpen || (V.role === 'market' && g.market?.modal);
      if (C.t >= C.stayT && !busy) this.leave();
    } else if (C.phase === 'back') {
      if ((C.wait -= dt) > 0) return;
      if (this.walkPath(C, dt, C.land, 0.18) || C.t > 30) {
        C.phase = 'out'; C.t = 0; C.walking = false;
        if (V.how === 'portal') g.audio.sfx('poof');
        if (V.how === 'airship') { C.plank = 0; g.audio.sfx('chime', { pitch: 0.8 }); }
      }
    } else if (C.phase === 'out') {
      const dur = { portal: 1.6, burrow: 1.6, fall: 2.2, airship: 6.5 }[V.how] || 5;
      const k = 1 - Math.min(1, Math.max(0, C.t - (V.how === 'airship' ? 0.8 : 0)) / dur);
      if (V.how === 'fall') { C.c.z = (1 - k) * 2.5; model.position.y = C.c.z * W; g.particles.spawn('sparkle', C.c.x, C.c.y, C.c.z, { vz: -0.1, vx: 0, vy: 0, life: 0.8, size: 0.03, color: '#ffe39b' }); }
      else this.placeAt(C, k);
      if (k <= 0) this.remove();
    }
  }
  /** Where a visitor heads once they've arrived: Nutmeg to her stall, everyone else to the chatting spot. */
  destOf(C) {
    if (C.V.role === 'market') { const S = this.g.market?.stallSpot?.() || { x: -0.6, y: 0.24 }; return { x: S.x, y: S.y }; }
    return { x: STAND.x + (C.V.how === 'walk' ? -0.1 : 0), y: STAND.y };
  }
  /** Walk along C.path (deck, gangplank…) and then to fin. Returns true on arrival. */
  walkPath(C, dt, fin, spd) {
    const tgt = C.path?.length ? C.path[0] : fin;
    const dx = tgt.x - C.c.x, dy = tgt.y - C.c.y, d = Math.hypot(dx, dy);
    C.walking = d > 0.015;
    if (C.walking) { const st = Math.min(d, dt * spd); C.c.x += (dx / d) * st; C.c.y += (dy / d) * st; C.model.rotation.y = Math.atan2(dx, dy); }
    // on the deck/gangplank they walk at deck height; on the island, on the ground
    const tz = tgt.z ?? (C.path?.length ? C.c.z : (Math.hypot(C.c.x, C.c.y) > Math.hypot(DOCK.x, DOCK.y) - 0.05 && C.V.how === 'airship' ? this.dockGeo().deckZ : 0));
    C.c.z += (tz - C.c.z) * Math.min(1, dt * 6); C.c.headHeight = C.c.z + 0.13;
    C.model.position.x = C.c.x * W; C.model.position.z = C.c.y * W;
    if (!C.walking) { if (C.path?.length) { C.path.shift(); return false; } return true; }
    return false;
  }
  /** While staying: stroll to a friend for a chat, sometimes a little dance; or a friend comes over instead. */
  roam(C, dt) {
    const g = this.g;
    if (C.goal) {
      const done = this.walkPath(C, dt, C.goal, 0.13);
      if (done || C.goalT > 12) {
        const f = C.goal.friend; C.goal = null; C.walking = false;
        if (f && g.world.characters.includes(f) && !f.anim.sleeping) {
          C.model.rotation.y = Math.atan2(f.x - C.c.x, f.y - C.c.y);
          this.chatter(f);
          if (chance(0.3)) g.after(4, () => { if (this.cur !== C || !g.world.characters.includes(f)) return; C.danceT = 3.5; f.dance?.(4); for (let i = 0; i < 6; i++) g.after(i * 0.5, () => g.particles.spawn('note', C.c.x, C.c.y, 0.18, { vz: 0.15, vx: rand(-0.05, 0.05), vy: 0, life: 1.2, size: 0.035, color: pick(['#ffb3c7', '#9fe3c8', '#ffe39b']) })); });
        }
      }
      C.goalT = (C.goalT || 0) + dt;
      return;
    }
    C.model.rotation.y += (0 - C.model.rotation.y) * Math.min(1, dt * 1.5);
    if ((C.roamT -= dt) > 0) return;
    C.roamT = rand(16, 26);
    const pool = g.world.characters.filter((c) => !c.anim.sleeping && Math.hypot(c.x, c.y) < 0.95 && !c.hidden && (c.brain?.state === 'idle' || c.brain?.state === 'wander'));
    const f = pool.length ? pick(pool) : null;
    if (f && chance(0.6)) {
      // the visitor walks over to them
      const side = f.x > C.c.x ? -1 : 1;
      C.goal = { x: clamp(f.x + side * 0.12, -0.8, 0.8), y: clamp(f.y + 0.03, -0.7, 0.75), friend: f }; C.goalT = 0;
      f.lookAt(C.c.x, C.c.y, 3);
    } else if (f) {
      // or a friend wanders over to say hi
      f.brain?.set?.('idle', 10); f.moveTo(C.c.x + rand(-0.12, 0.12), C.c.y + rand(0.06, 0.1), 0.2);
      g.after(4.5, () => { if (this.cur === C && g.world.characters.includes(f)) { f.lookAt(C.c.x, C.c.y, 4); this.chatter(f); } });
    } else C.goal = { x: STAND.x + rand(-0.2, 0.2), y: STAND.y + rand(-0.15, 0.1) }, C.goalT = 0;
  }
  greetFriends() {
    const g = this.g, C = this.cur;
    const fr = g.world.characters.filter((c) => !c.anim.sleeping).slice(0, 3);
    fr.forEach((c, i) => g.after(3 + i * 2.2, () => {
      if (!this.cur || !g.world.characters.includes(c)) return;
      c.lookAt(C.c.x, C.c.y, 4);
      const l = lineFor(c, this.d.met[C.V.id] && this.d.visits > 1 && C.V.id === this.prevMet ? 'visitor_again' : 'visitor_hello', { ...g.chat.env(c), noExtras: true, otherCharacter: C.V.name });
      if (l?.text) g.chat.say(c, l.text, l.emotion);
      if (i === 0) { c.brain?.set?.('idle', 12); c.moveTo(C.c.x + 0.1, C.c.y + 0.04, 0.2); }
      remember(c, { what: 'visitor:' + C.V.id, clause: `${C.V.name} came to visit the hollow`, kind: 'social', valence: 0.7 });
    }));
  }
  chatter(friend = null) {
    const g = this.g, C = this.cur; if (!C) return;
    if (!friend && chance(0.6)) { this.say('idle', 'content'); return; }
    const c = friend || pick(g.world.characters.filter((x) => !x.anim.sleeping && Math.hypot(x.x - C.c.x, x.y - C.c.y) < 0.8));
    if (!c) { this.say('idle'); return; }
    c.lookAt(C.c.x, C.c.y, 3);
    const l = lineFor(c, 'visitor_chat', { ...g.chat.env(c), noExtras: true, otherCharacter: C.V.name });
    if (l?.text) g.chat.say(c, l.text, l.emotion);
    g.after(3.5, () => this.say('idle', 'happy'));
  }
  leave() {
    const g = this.g, C = this.cur; if (!C || C.phase === 'back' || C.phase === 'out') return;
    this.talkBtn.classList.add('hidden');
    this.say('bye', 'happy');
    C.phase = 'back'; C.t = 0; C.goal = null; C.wait = 0;
    if (C.V.role === 'market') { this.openStall(false); C.wait = 1.2; }
    if (C.V.how === 'airship') { const D = this.dockGeo(); C.path = [{ x: D.inner.x, y: D.inner.y, z: D.deckZ }, { x: D.end.x, y: D.end.y, z: D.deckZ }]; }
    for (const c of g.world.characters.filter((x) => !x.anim.sleeping).slice(0, 2)) g.after(1.2, () => { if (!this.cur) return; const l = lineFor(c, 'visitor_bye', { ...g.chat.env(c), noExtras: true, otherCharacter: C.V.name }); if (l?.text) g.chat.say(c, l.text, l.emotion); });
  }
  /** Nutmeg sets her striped stall up (or packs it away); while it's up, she's behind the counter. */
  openStall(on) {
    const C = this.cur; if (!C) return;
    try { this.g.market?.setHere?.(on); } catch (e) { console.warn('visitors market', e); }
    C.model.visible = !on;
  }
  remove() {
    const g = this.g, C = this.cur; if (!C) return;
    if (C.V.role === 'market') try { g.market?.setHere?.(false); } catch { /* fine */ }
    g.renderer.scene.remove(C.model); if (C.veh) g.renderer.scene.remove(C.veh);
    this.talkBtn.classList.add('hidden');
    this.prevMet = C.V.id;
    this.cur = null; this.d.last = Date.now(); g.save.markDirty?.();
  }

  // ---------- stalls ----------
  openShop() {
    const g = this.g, C = this.cur; if (!C) return;
    if (C.V.role === 'market') { g.market?.open?.(); return; }
    const V = C.V; C.shopOpen = true; g.pocketMenu?.close?.();
    const wrap = el('div', { class: 'vis-shop' });
    let m;
    const close = () => { C.shopOpen = false; };
    const render = () => {
      wrap.replaceChildren(el('div', { class: 'vis-head' }, el('span', { class: 'vis-big' }, V.icon), el('div', {}, el('b', {}, V.name), el('small', {}, V.kind)), el('span', { class: 'shop-bal' }, `✦ ${g.shards?.n || 0}`)));
      wrap.append(el('p', { class: 'vis-quote' }, '“' + pick(V.lines.idle) + '”'));
      const body = this.stall(V, render, () => m?.close?.());
      if (body) wrap.append(body);
      wrap.append(el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-cream', onclick: () => { m?.close?.(); this.leave(); } }, '👋 Wave goodbye')));
    };
    render();
    m = g.ui.modal(V.name, wrap, { wide: true, icon: V.icon });
    const obs = setInterval(() => { if (!g.ui.modals.includes(m)) { clearInterval(obs); close(); } }, 400);
  }
  pay(cost) { const g = this.g; if (!g.shards?.spend(cost)) { g.ui.toast(`You need ${cost - (g.shards?.n || 0)} more ✦. Visitors come back, so there's no rush 🌿`, { icon: '✦' }); return false; } return true; }
  thanks() { this.say('buy', 'joy'); this.g.audio.sfx('chime', { pitch: 1.3 }); }
  card(icon, name, desc, cost, fn, done = false) {
    const n = this.g.shards?.n || 0;
    return el('div', { class: 'shop-card' }, el('span', { class: 'shop-ico', 'aria-hidden': 'true' }, icon), el('b', {}, name), el('small', {}, desc),
      el('div', { class: 'shop-row' }, done ? el('small', { class: 'shop-own' }, '✓ yours') : el('button', { class: 'pm-chip ' + (n >= cost ? 'mint' : 'dim'), onclick: fn }, cost ? `${cost} ✦` : 'free')));
  }
  stall(V, render, close) {
    const g = this.g, today = day();
    const seed = hashStr(V.id + today);
    if (V.role === 'trade') {
      const H = g.home;
      const decor = TRADER_DECOR.map((d) => this.card(d.icon, d.name, d.desc, d.cost, () => { if (!H?.d.bridge) { g.ui.toast('Build the bridge first so there\'s somewhere to put it', { icon: '🌉' }); return; } if (!this.pay(d.cost)) return; H.d.owned[d.id] = (H.d.owned[d.id] || 0) + 1; this.thanks(); close(); H.startPlacing(d.id); }));
      const fruit = ['dragon fruit', 'starfruit', 'pomegranate', 'lychee', 'passion fruit', 'coconut', 'mango', 'kiwi'];
      const f = fruit[seed % fruit.length], f2 = fruit[(seed >> 3) % fruit.length];
      const snacks = [f, f2].filter((x, i, a) => a.indexOf(x) === i).map((name) => this.card('🧺', `Crate of ${name}`, 'Exotic fruit from far-off islands, for everyone.', 6, () => { if (!this.pay(6)) return; resolveItem(name).then((r) => { if (r?.status === 'ok') g.items.spawn(r.spec, 4, { x: STAND.x + 0.1, y: STAND.y - 0.05 }); }).catch(() => {}); this.thanks(); render(); }));
      const cos = Object.entries(COSMETICS).filter(([k]) => !g.save.data.unlocks?.includes(k)).sort((a, b) => hashStr(a[0] + today) - hashStr(b[0] + today)).slice(0, 2);
      const cosCards = cos.map(([k, cc]) => this.card(cc.icon, cc.name, `A ${cc.kind} from the Captain's travels.`, 25, () => { if (!this.pay(25)) return; (g.save.data.unlocks ||= []).push(k); g.ui.toast(`${cc.icon} ${cc.name} unlocked in 🎨 Style`, { icon: '🛩️' }); this.thanks(); render(); }));
      return el('div', { class: 'shop-grid' }, ...decor, ...snacks, ...cosCards);
    }
    if (V.role === 'spells') {
      const M = g.magic; if (!M) return el('p', { class: 'pm-hint' }, 'Hoo… there\'s no magic here yet.');
      const rare = SPELLS.filter((s) => ['event', 'quest', 'recipe', 'mastery'].includes(s.unlock.by) && !M.unlocked(s.id));
      const pickN = rare.sort((a, b) => hashStr(a.id + today) - hashStr(b.id + today)).slice(0, 5);
      if (!pickN.length) return el('p', { class: 'pm-hint' }, 'Hoo! You already know every rare spell I carry. Remarkable.');
      return el('div', { class: 'shop-grid' }, ...pickN.map((s) => { const price = 18 + s.cost * 3; return this.card('📜', s.name, `${s.school} · ${s.lore}`, price, () => { if (!this.pay(price)) return; M.unlock(s.id, 'Professor Hootsworth'); this.thanks(); render(); }); }));
    }
    if (V.role === 'games') return el('div', { class: 'pm-col' }, el('p', { class: 'pm-hint' }, 'Jinx\'s special games. Free to play; winning earns a few ✦.'),
      el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-mint', onclick: () => { close(); this.shellGame(); } }, '🥤 Find the star (cups)'), el('button', { class: 'pill pill-peach', onclick: () => { close(); this.highLow(); } }, '🃏 Higher or lower')));
    if (V.role === 'fortune') {
      const done = this.d.bought.fortune === today;
      return el('div', { class: 'pm-col' }, this.card('🔮', 'Read my fortune', 'A cozy little fortune about your day.', 0, () => { this.fortune(); render(); }),
        this.card('🍀', 'Lucky charm', 'Rarer fish bite and more shards fall from the sky, for the rest of today.', 15, () => { if (!this.pay(15)) return; this.d.bought.fortune = today; this.d.luck = today; g.ui.toast('🍀 Lucky today! Rare fish and extra falling shards', { icon: '🔮' }); this.thanks(); render(); }, done));
    }
    if (V.role === 'parcel') {
      const done = this.d.bought.parcel === today;
      return el('div', { class: 'pm-col' }, this.card('📦', 'Today\'s parcel', 'A surprise from somewhere far away. Free, of course!', 0, () => { this.d.bought.parcel = today; this.parcel(); this.thanks(); render(); }, done),
        el('p', { class: 'pm-hint' }, 'Pip also brings a letter or two for the 📮.'));
    }
    if (V.role === 'story') {
      return el('div', { class: 'pm-col' }, this.card('📖', 'Hear a story', 'Old Tortuga tells a slow, cozy story to everyone.', 0, () => { close(); this.tortugaStory(); }),
        this.card('🐚', 'A sea-cloud shell', 'A memento for the cottage (a shiny thing to keep).', 8, () => { if (!this.pay(8)) return; resolveItem('seashell').then((r) => { if (r?.status === 'ok') { const [it] = g.items.spawn(r.spec, 1, { x: STAND.x, y: STAND.y - 0.06 }); if (it) it.treasured = true; } }).catch(() => {}); this.thanks(); render(); }));
    }
    if (V.role === 'weather') {
      const jars = [['clear', '☀️', 'Sunshine'], ['rain', '🌧️', 'Gentle rain'], ['snow', '❄️', 'Snowfall'], ['petals', '🌸', 'Petal breeze'], ['leaves', '🍂', 'Autumn leaves'], ['mist', '🌫️', 'Soft mist']];
      return el('div', { class: 'shop-grid' }, ...jars.map(([w, i, n]) => this.card(i, `Jar of ${n.toLowerCase()}`, 'Opens right away, for a while.', 4, () => { if (!this.pay(4)) return; g.living?.setWeather?.(w); this.thanks(); render(); })));
    }
    if (V.role === 'glow') {
      return el('div', { class: 'pm-col' }, this.card('🏮', 'Lantern festival', 'Lady Lumen fills the night with floating lights.', 10, () => { if (!this.pay(10)) return; close(); this.lanternFestival(); }),
        this.card('🫙', 'Firefly jars', 'A glowing decoration (also in the shop at cosiness 8).', 12, () => { const H = g.home; if (!H?.d.bridge) { g.ui.toast('Build the bridge first', { icon: '🌉' }); return; } if (!this.pay(12)) return; H.d.owned.fireflyjars = (H.d.owned.fireflyjars || 0) + 1; this.thanks(); close(); H.startPlacing('fireflyjars'); }));
    }
    if (V.role === 'song') {
      return el('div', { class: 'pm-col' }, this.card('🎶', 'Request a song', 'Bramble plays, and everyone dances.', 0, () => { close(); this.bardSong(); }),
        el('p', { class: 'pm-hint' }, 'Songs make friends happy. Bramble likes music corners and concerts.'));
    }
    if (V.role === 'bake') {
      const pies = ['apple pie', 'cherry pie', 'pumpkin pie', 'blueberry muffin', 'cinnamon roll', 'cookie'];
      return el('div', { class: 'shop-grid' }, ...pies.slice(seed % 3, seed % 3 + 4).map((p) => this.card('🥧', p[0].toUpperCase() + p.slice(1), 'Fresh from the balloon oven. Enough for everyone.', 3, () => { if (!this.pay(3)) return; resolveItem(p).then((r) => { if (r?.status === 'ok') g.items.spawn(r.spec, Math.max(2, g.world.characters.length), { x: STAND.x + 0.08, y: STAND.y - 0.06 }); }).catch(() => {}); this.thanks(); render(); })));
    }
    if (V.role === 'souvenir') {
      const H = g.home;
      const decor = EXPLORER_DECOR.map((d) => this.card(d.icon, d.name, d.desc, d.cost, () => { if (!H?.d.bridge) { g.ui.toast('Build the bridge first so there\'s somewhere to put it', { icon: '🌉' }); return; } if (!this.pay(d.cost)) return; H.d.owned[d.id] = (H.d.owned[d.id] || 0) + 1; g.ui.toast(`${d.icon} ${d.name} is in your 🏡 decor box`, { icon: '🐧' }); this.thanks(); g.save.markDirty?.(); render(); }));
      const pc = this.d.bought.postcard === today;
      return el('div', { class: 'pm-col' }, this.card('🗺️', 'Hear an adventure', 'Sir Pemberton tells everyone about a faraway island.', 0, () => { close(); this.adventure(); }),
        this.card('🖼️', 'A postcard', 'From somewhere on his map, for your 📮 (free, once a day).', 0, () => { this.d.bought.postcard = today; this.postcard(); this.thanks(); render(); }, pc),
        el('div', { class: 'shop-grid' }, ...decor));
    }
    if (V.role === 'tour') {
      const rated = this.d.bought.rate === today;
      return el('div', { class: 'pm-col' }, this.card('⭐', 'Rate my hollow', 'Biscuit reviews your hollow for the sky guide, and leaves a tip.', 0, () => { this.d.bought.rate = today; this.rateHollow(); render(); }, rated),
        this.card('🎾', 'Play fetch', 'Biscuit throws a ball and everyone chases it.', 0, () => { close(); this.fetchGame(); }),
        this.card('📸', 'Group photo', 'Everyone squeezes in for a picture. A happy memory for all.', 0, () => { close(); this.groupPhoto(); }));
    }
    if (V.role === 'wish') {
      const done = this.d.bought.wish === (g.save.data.depth?.meteors || 0);
      if (done) return el('p', { class: 'pm-hint' }, 'Stella already granted a wish this time. Twinkle!');
      const grant = (fn) => () => { this.d.bought.wish = g.save.data.depth?.meteors || 0; fn(); this.thanks(); render(); };
      return el('div', { class: 'shop-grid' },
        this.card('✦', 'A pocket of stars', '30 star shards, just like that.', 0, grant(() => g.shards?.add?.(30, 'wish'))),
        this.card('💞', 'Everyone happy', 'All your friends feel loved and rested.', 0, grant(() => { for (const c of g.world.characters) { try { c.brain.s.mood = 100; c.brain.s.energy = Math.max(c.brain.s.energy, 80); c.setEmotion('love', 3); } catch { /* */ } } })),
        this.card('🌠', 'Another shooting star', 'A meteor shower tonight (if it\'s night).', 0, grant(() => g.depth?.forceEvent?.('meteor'))));
    }
    return null;
  }

  // ---------- visitor activities ----------
  fortune() {
    const g = this.g;
    const you = g.save.data.player?.name || 'star keeper';
    const a = pick(['a soft blanket', 'an unexpected snack', 'a friend who needs a pat', 'a very good nap', 'a song stuck in your head (a nice one)', 'a surprise in the mailbox', 'a lucky pebble', 'a giggle at the right moment']);
    const b = pick(['before the moon comes up', 'when you least expect it', 'by the pond', 'after a cup of tea', 'when it rains', 'on your next visit']);
    const t = `${you}, i see ${a}, ${b}. and someone in this hollow thinks you're wonderful.`;
    this.g.speech.say(this.cur.c, t, 'happy', { hold: 5 });
  }
  parcel() {
    const g = this.g, things = ['teddy bear', 'music box', 'kite', 'yarn', 'book', 'candle', 'teapot', 'rubber duck', 'snow globe', 'crown', 'scarf', 'lantern'];
    const n = pick(things);
    resolveItem(n).then((r) => { if (r?.status === 'ok') { g.items.spawn(r.spec, 1, { x: STAND.x + 0.06, y: STAND.y - 0.05 }); g.ui.toast(`📦 The parcel had a ${n} in it!`, { icon: '📦' }); } }).catch(() => {});
    if (g.life) { g.life.d.mail.push({ kind: 'note', from: 'Pip the post-mole', to: 'you', text: `dear hollow,\nthank you for having a mailbox. it makes my job much easier.\nthe tunnels say hello.\n— Pip 📦`, day: day(), read: false }); g.life.syncBadge?.(); }
  }
  adventure() {
    const g = this.g, C = this.cur; if (!C) return;
    const isle = pick(['the Isle of Lost Mittens', 'Biscuit Rock', 'the Upside-down Lagoon', 'Mount Snooze', 'the Jellybean Shoals', 'Whisker Point']);
    const lines = [`gather round! this is the tale of ${isle}.`, 'we sailed for three days, with only crumpets and courage.', 'on the third night, the fog was so thick i could only see my own beak.', 'and then... a light! a tiny lighthouse, run by a very old moth.', 'she gave us tea, and a map, and a hug. in that order.', 'and that, my friends, is why i always carry a spare teacup. the end!'];
    for (const c of g.world.characters.filter((x) => !x.anim.sleeping && Math.hypot(x.x, x.y) < 1).slice(0, 4)) { c.brain?.set?.('idle', 30); c.moveTo(C.c.x + rand(-0.12, 0.12), C.c.y + rand(0.05, 0.12), 0.2); g.after(4, () => c.lookAt(C.c.x, C.c.y, 25)); remember(c, { what: 'visitor:pemberton', clause: `Sir Pemberton told us about ${isle}`, kind: 'social', valence: 0.8 }); }
    C.goal = null;
    lines.forEach((t, i) => g.after(2 + i * 4, () => { if (this.cur === C) g.speech.say(C.c, t, i === lines.length - 1 ? 'joy' : 'content', { hold: 3.4 }); }));
    C.stayT = Math.max(C.stayT, C.t + 35); C.roamT = 40;
  }
  postcard() {
    const g = this.g, place = pick(['the Isle of Lost Mittens', 'Biscuit Rock', 'the Upside-down Lagoon', 'Mount Snooze', 'the Jellybean Shoals', 'Whisker Point']);
    if (g.life) { g.life.d.mail.push({ kind: 'postcard', from: 'Sir Pemberton', to: 'you', place, text: `Greetings from ${place}!\nthe weather is splendid and the snacks are adequate.\nyour hollow is still my favourite.\n— Sir P. 🐧`, day: day(), read: false }); g.life.syncBadge?.(); }
    g.ui.toast(`🖼️ A postcard from ${place} is in the 📮`, { icon: '🐧' });
  }
  rateHollow() {
    const g = this.g, C = this.cur; if (!C) return;
    const lvl = g.progress?.best || g.progress?.level || 0, stars = clamp(1 + Math.round(lvl / 2.5), 1, 5), tip = 6 + lvl * 3;
    const t = stars >= 5 ? 'FIVE STARS! the coziest hollow in the whole sky guide!' : stars >= 3 ? `${stars} stars! lovely friends, lovely views. more cozy things and it'll be five!` : `${stars} star${stars > 1 ? 's' : ''}! it's small but the friends are the best part. i'll be back to see it grow!`;
    g.speech.say(C.c, t, 'joy', { hold: 4.5 }); C.danceT = 2.5;
    g.shards?.add?.(tip, 'visitor'); g.ui.toast(`⭐ ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} from Biscuit, and a tip of ${tip} ✦`, { icon: '🐶', ms: 4000 });
    for (const c of g.world.characters) if (!c.anim.sleeping) c.setEmotion?.('proud', 3);
  }
  fetchGame() {
    const g = this.g, C = this.cur; if (!C) return;
    this.say('idle', 'joy'); C.goal = null; C.roamT = 20;
    resolveItem('ball').then((r) => { if (r?.status !== 'ok' || this.cur !== C) return; const [it] = g.items.spawn(r.spec, 1, { x: C.c.x, y: C.c.y - 0.05 }); if (!it) return; it.vx = rand(-0.6, 0.6); it.vy = rand(-0.6, -0.3);
      for (const c of g.world.characters.filter((x) => !x.anim.sleeping).slice(0, 3)) g.after(rand(0.3, 1), () => { try { c.brain?.considerItem?.(it); } catch { /* fine */ } c.setEmotion?.('joy', 2); }); }).catch(() => {});
    for (const c of g.world.characters) if (!c.anim.sleeping) remember(c, { what: 'visitor:biscuit', clause: 'we played fetch with Biscuit the corgi', kind: 'play', valence: 0.8 });
  }
  groupPhoto() {
    const g = this.g, C = this.cur; if (!C) return;
    const fr = g.world.characters.filter((x) => !x.anim.sleeping && Math.hypot(x.x, x.y) < 1);
    C.goal = null; C.roamT = 20;
    fr.forEach((c, i) => { c.brain?.set?.('idle', 12); c.moveTo(C.c.x + (i - (fr.length - 1) / 2) * 0.1, C.c.y - 0.18, 0.2); g.after(4, () => { c.lookAt(C.c.x, C.c.y, 4); c.setEmotion?.('joy', 3); }); });
    g.after(4.5, () => { if (this.cur !== C) return; g.speech.say(C.c, 'everybody say... acorns!', 'joy', { hold: 2 }); });
    g.after(6.2, () => { if (this.cur !== C) return; g.audio.sfx('tap', { pitch: 1.8 }); g.particles.burst('sparkle', C.c.x, C.c.y - 0.1, 0.1, 18, { color: '#ffffff', speed: 0.6 });
      for (const c of fr) remember(c, { what: 'visitor:biscuit', clause: 'Biscuit took a group photo of all of us', kind: 'social', valence: 0.9 });
      g.ui.toast('📸 Click! Biscuit will put it in the sky guide.', { icon: '🐶' }); });
  }
  tortugaStory() {
    const g = this.g, C = this.cur; if (!C) return;
    const lines = ['a long time ago, before the islands floated, the whole sky was one big sea.', 'and in that sea lived a very small cloud, who was afraid of being too small.', 'one day a great wind came, and all the big clouds blew away.', 'but the small cloud held on to a little island, and kept it from drifting.', 'that island grew moss, and flowers, and one day, a hollow.', 'so you see, little ones... being small is not the same as not mattering.'];
    for (const c of g.world.characters.filter((x) => !x.anim.sleeping).slice(0, 4)) { c.brain?.set?.('idle', 30); c.moveTo(C.c.x + rand(-0.12, 0.12), C.c.y + rand(0.05, 0.12), 0.2); g.after(4, () => c.lookAt(C.c.x, C.c.y, 25)); }
    lines.forEach((t, i) => g.after(2 + i * 4.2, () => { if (this.cur === C) g.speech.say(C.c, t, i === lines.length - 1 ? 'love' : 'content', { hold: 3.6 }); }));
    C.stayT = Math.max(C.stayT, C.t + 35);
  }
  bardSong() {
    const g = this.g, C = this.cur; if (!C) return;
    const notes = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2, 4, 7, 4, 2, 0];
    notes.forEach((n, i) => g.after(i * 0.35, () => { try { g.audio.bell(392 * Math.pow(2, n / 12), 0, 0.12, 0.5); } catch { /* */ } g.particles.spawn('note', C.c.x, C.c.y, 0.2, { vz: 0.15, vx: rand(-0.05, 0.05), vy: 0, life: 1.2, size: 0.04, color: pick(['#ffb3c7', '#9fe3c8', '#ffe39b']) }); }));
    this.say('buy', 'joy');
    for (const c of g.world.characters) if (!c.anim.sleeping) { c.dance?.(6); try { c.brain.s.mood = Math.min(100, c.brain.s.mood + 10); } catch { /* */ } }
    g.save.data.flags.songs = (g.save.data.flags.songs || 0) + 1;
  }
  lanternFestival() {
    const g = this.g;
    for (let i = 0; i < 40; i++) g.after(i * 0.2, () => g.particles.spawn('sparkle', rand(-0.7, 0.7), rand(-0.5, 0.6), 0.02, { vz: rand(0.06, 0.12), vx: rand(-0.01, 0.01), vy: 0, life: 6, size: 0.04, color: pick(['#ffd27a', '#ffb36b', '#fff1a0']) }));
    this.say('buy', 'love');
    for (const c of g.world.characters) if (!c.anim.sleeping) { c.setEmotion?.('love', 4); remember(c, { what: 'lanterns', clause: 'we watched a lantern festival with Lady Lumen', kind: 'social', valence: 0.9 }); }
  }
  /** Jinx's cups: watch the star go under a cup, the cups shuffle, pick one. */
  shellGame() {
    const g = this.g, wrap = el('div', { class: 'vis-game' });
    let star = Math.floor(rand(3)), round = 0, wins = 0, busy = false, m;
    const cups = [0, 1, 2].map((i) => el('button', { class: 'vis-cup', 'aria-label': `Cup ${i + 1}`, onclick: () => choose(i) }, '🥤'));
    const msg = el('p', { class: 'vis-msg' }, 'Watch the star…');
    const row = el('div', { class: 'vis-cups' }, ...cups);
    wrap.append(msg, row, el('small', { class: 'pm-hint' }, 'Three rounds. Each win earns 2 ✦.'));
    const show = () => { busy = true; cups.forEach((c, i) => { c.textContent = i === star ? '⭐' : '🥤'; }); msg.textContent = `Round ${round + 1}: the star is here…`;
      setTimeout(() => { cups.forEach((c) => { c.textContent = '🥤'; }); let n = 5 + round * 2, k = 0;
        const sh = () => { if (k++ >= n) { busy = false; msg.textContent = 'Where is it?'; return; } const a = Math.floor(rand(3)), b = (a + 1 + Math.floor(rand(2))) % 3; if (star === a) star = b; else if (star === b) star = a; cups[a].classList.add('hop'); cups[b].classList.add('hop'); g.audio.sfx('tap', { pitch: 1 + k * 0.05 }); setTimeout(() => { cups[a].classList.remove('hop'); cups[b].classList.remove('hop'); sh(); }, 380 - round * 60); };
        sh(); }, 1200); };
    const choose = (i) => { if (busy) return; busy = true; cups[star].textContent = '⭐'; const ok = i === star; if (ok) { wins++; g.audio.sfx('chime', { pitch: 1.3 }); g.shards?.add?.(2, 'game'); } else { cups[i].textContent = '💨'; g.audio.sfx('boing'); }
      msg.textContent = ok ? 'You found it! ✨' : 'Oho, not that one!';
      round++; setTimeout(() => { if (round >= 3) { msg.textContent = `Done! You found ${wins} of 3. ${wins === 3 ? 'A true star finder!' : 'Jinx giggles happily.'}`; this.cur && this.g.speech.say(this.cur.c, wins >= 2 ? 'ooh, sharp eyes! again sometime!' : 'hehe! the cups are tricky, aren\'t they?', 'joy'); return; } star = Math.floor(rand(3)); show(); }, 1400); };
    m = g.ui.modal('Find the star', wrap, { icon: '🃏' });
    setTimeout(show, 500);
    this.cupsModal = m;
  }
  highLow() {
    const g = this.g, wrap = el('div', { class: 'vis-game' });
    let card = 1 + Math.floor(rand(13)), streak = 0, over = false;
    const face = (n) => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][n - 1];
    const big = el('div', { class: 'vis-card' }, face(card)), msg = el('p', { class: 'vis-msg' }, 'Will the next card be higher or lower?');
    const go = (hi) => { if (over) return; const next = 1 + Math.floor(rand(13)); const ok = next === card || (hi ? next > card : next < card); card = next; big.textContent = face(card); big.classList.remove('flip'); void big.offsetWidth; big.classList.add('flip');
      if (ok) { streak++; msg.textContent = `Yes! ${streak} in a row.`; g.audio.sfx('chime', { pitch: 1 + streak * 0.08 }); if (streak % 3 === 0) g.shards?.add?.(2, 'game'); } else { over = true; msg.textContent = `Oh! A streak of ${streak}. ${streak >= 5 ? 'Amazing!' : 'Jinx juggles in celebration anyway.'}`; g.audio.sfx('boing'); if (this.cur) this.g.speech.say(this.cur.c, streak >= 3 ? `${streak} in a row! you're lucky!` : 'hehe, the cards are cheeky today!', 'joy'); } };
    wrap.append(big, msg, el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-mint', onclick: () => go(true) }, '⬆️ Higher'), el('button', { class: 'pill pill-peach', onclick: () => go(false) }, '⬇️ Lower')), el('small', { class: 'pm-hint' }, 'Every 3 in a row earns 2 ✦.'));
    g.ui.modal('Higher or lower', wrap, { icon: '🃏' });
  }

  // ---------- the visitor book ----------
  openBook() {
    const g = this.g; g.pocketMenu?.close?.();
    const n = g.shards?.n || 0, wrap = el('div', { class: 'vis-book' });
    let m;
    const render = () => {
      wrap.replaceChildren();
      const st = (k, S, desc) => { const b = this.d.built[k];
        return el('div', { class: 'vis-struct' + (b ? ' got' : '') }, el('span', { class: 'vis-big' }, S.icon), el('div', {}, el('b', {}, S.name), el('small', {}, desc)),
          b ? el('small', { class: 'shop-own' }, '✓ built') : this.canBuild(k) ? el('button', { class: 'pill ' + (n >= S.cost ? 'pill-mint' : 'pill-cream'), onclick: () => { if (this.build(k)) render(); } }, `Build · ${S.cost} ✦`) : el('small', { class: 'pm-hint' }, `🔒 ${this.buildText(k)}`)); };
      wrap.append(el('div', { class: 'pm-col' }, st('dock', DOCK, 'A wooden deck off the edge of the hollow. Airships moor here, and some guests only travel by air.'), st('portal', PORTAL, 'A ring of stars that opens to faraway places.')));
      wrap.append(el('p', { class: 'pm-hint' }, this.cur ? `${this.cur.V.icon} ${this.cur.V.name} is visiting right now!` : `Visitors come by every so often. ${this.d.visits ? `${this.d.visits} visit${this.d.visits > 1 ? 's' : ''} so far.` : 'Nobody has visited yet.'}`));
      wrap.append(el('div', { class: 'vis-grid' }, ...VISITORS.map((V) => { const met = !!this.d.met[V.id], ok = this.eligible(V);
        return el('div', { class: 'vis-card2' + (met ? ' met' : '') }, el('span', { class: 'vis-big' }, met ? V.icon : '❔'), el('b', {}, met ? V.name : '???'),
          el('small', {}, met ? V.kind : `Arrives by ${{ airship: 'airship (needs the sky dock)', portal: 'portal', burrow: 'tunnel', boat: 'sky-boat', cloud: 'cloud', flutter: 'wing', walk: 'foot', balloon: 'balloon', fall: 'falling star', cart: 'cart (or airship, once there\'s a dock)' }[V.how]}`),
          el('small', { class: 'pm-hint' }, ok ? (met ? '🎈 may come by' : '🎈 might come soon…') : `🔒 ${V.whenText}`)); })));
    };
    render();
    m = g.ui.modal('Visitors', wrap, { wide: true, icon: '🎈' });
  }

  /** Lucky-charm day: other systems can ask. */
  lucky() { return this.d.luck === day(); }

  /** Floating name tag over the visitor. */
  draw(ctx) {
    const C = this.cur; if (!C || !C.model.visible || C.phase === 'in' && C.V.how === 'airship' && C.t < 3) return;
    const p = this.g.renderer.project(C.c.x, C.c.y, C.c.headHeight + 0.03);
    ctx.save(); ctx.font = '600 12px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center';
    const t = `${C.V.icon} ${this.d.met[C.V.id] ? C.V.name : '???'}`, w = ctx.measureText(t).width + 14;
    ctx.fillStyle = 'rgba(58,37,71,0.6)'; ctx.beginPath(); ctx.roundRect?.(p.x - w / 2, p.y - 18, w, 18, 9); ctx.fill();
    ctx.fillStyle = '#fff6ea'; ctx.fillText(t, p.x, p.y - 5); ctx.restore();
  }
}
const g2 = (game) => !!game.portalBattle;   // phase 16's battle portal takes /portal once it exists
