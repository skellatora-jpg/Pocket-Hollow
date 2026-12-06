// Phase 10: deeper interaction.
// /combine recipes (built-in table → cached → AI → a cozy procedural mash-up), gifts both ways and a nest for treasures,
// teaching tricks and words (practised and performed unprompted), questions and item requests from the characters,
// jealousy and pride, favourite spots and little routines.
import { isIngredient } from './life/potions.js';
import * as THREE from 'three';
import { W, toon, outline } from './render.js';
import { lineFor } from './dialogue.js';
import { resolveItem, matchCatalogue, itemMatches, isBlocked, norm } from './catalogue.js';
import { remember, addPlayerFact, noteItemOpinion } from './memory.js';
import { kv } from './save.js';
import { el } from './ui.js';
import { QA, FAVS } from './qa.js';
import { rand, pick, chance, clamp, dist } from './util.js';

export const NEST = { x: -0.5, y: -0.4 };
export const TRICKS = ['spin', 'bow', 'jump', 'flip', 'wave', 'twirl', 'sit', 'hop', 'sparkle', 'wiggle'];
const TRICK_ALIAS = { pirouette: 'twirl', curtsy: 'bow', 'back flip': 'flip', backflip: 'flip', somersault: 'flip', hello: 'wave', shimmy: 'wiggle', magic: 'sparkle', bounce: 'hop', spinny: 'spin' };
const TRICK_DUR = { spin: 1.4, twirl: 1.8, bow: 1.6, jump: 1.6, flip: 1.8, wave: 1.6, sit: 2.4, hop: 1.8, sparkle: 1.8, wiggle: 1.4 };
const MAX_NEST = 10;

// a+b=result. result is a catalogue name, or "name|emoji|base item|#hex" for a new thing built on a base shape.
const RECIPE_TEXT = `
snowball+carrot=snowman
snowball+snowball=snowman
snowflake+snowflake=snowball
ice cube+ice cube=igloo
milk+chocolate=hot chocolate
tea+honey=honey tea|🍯|teacup|#e8b04a
tea+milk=bubble tea
bread+cheese=sandwich
bread+jam=jam toast|🍞|bread|#e05a6b
carrot+cake=carrot cake
cherry+pie=cherry pie
apple+pie=apple pie|🥧|pie|#d8a25a
blueberry+pie=berry tart
strawberry+cake=strawberry cake|🍰|cake|#ff9db5
banana+milk=smoothie
strawberry+milk=strawberry milk|🥛|milk|#ffb3c7
lemon+ice cube=lemonade
sun+raindrop=rainbow
sun+cloud=rainbow
star+star=constellation|✨|star|#ffe39b
moon+star=moonbeam|🌙|moon|#e9e4ff
seed+raindrop=flower
seed+sun=sunflower
acorn+raindrop=tree
seed+puddle=flower
egg+nest=egg nest
feather+paint=quill|🪶|feather|#c9b8ff
yarn+yarn=blanket
yarn+stick=scarf
pumpkin+candle=pumpkin lantern
candle+cake=birthday cake|🎂|cake|#ffd6e8
witch hat+star=starry hat|🎩|witch hat|#6b5bd6
broom+star=shooting broom|🧹|broom|#ffe39b
wand+star=star wand|🪄|wand|#ffe39b
cauldron+flower=potion
cauldron+mushroom=potion
book+wand=spellbook
book+star=star map|🗺️|map|#3b3576
balloon+rubber duck=flying duck|🦆|rubber duck|#ffd84d
soap+bubble wand=bubble
soap+sponge=bubble
teddy bear+crown=teddy king|🧸|teddy bear|#c99060
cat+yarn=happy cat|🐱|cat|#ffb86b
sand+bucket=sandcastle
coin+coin=treasure
key+treasure chest=treasure
pancake+honey=honey pancakes|🥞|pancake|#f2b84b
waffle+ice cream=waffle sundae|🍨|ice cream|#ffd6a5
marshmallow+campfire=toasted marshmallow|🍡|marshmallow|#d9a36a
chocolate+marshmallow=s'more|🍪|cookie|#b07a4a
rice+fish=sushi
noodles+soup=noodle soup|🍜|soup|#f4c27a
mushroom+house=mushroom house
tree+bird=nest
rock+paint=pet rock
rock+rock=little cairn|🪨|rock|#a7a1b5
flower+flower=bouquet|💐|vase|#ff9db5
flower+vase=flower vase|💐|vase|#ff9db5
lamp+lightning=glowing lamp|💡|lamp|#ffe39b
`;
export const RECIPES = new Map();
for (const line of RECIPE_TEXT.trim().split('\n')) {
  const [lhs, rhs] = line.split('='); if (!rhs) continue;
  const [a, b] = lhs.split('+').map((s) => s.trim());
  RECIPES.set([a, b].sort().join('+'), rhs.trim());
}
const RECIPE_CACHE = 'pockethollow.recipes';

const QUESTIONS = [
  { key: 'colour', ask: ["what's your favourite colour?", 'if you were a colour, which one would you be?', 'what colour makes you happiest?'], clause: (v) => `your favourite colour is ${v}` },
  { key: 'food', ask: ["what's your favourite food?", 'what do you like to eat best?', 'if you could only eat one thing forever, what would it be?'], clause: (v) => `you love ${v}` },
  { key: 'animal', ask: ["what's your favourite animal?", 'if you could be any animal, what would you be?'], clause: (v) => `your favourite animal is ${v}` },
  { key: 'season', ask: ['which season do you like best?', 'winter, spring, summer or autumn? which is yours?'], clause: (v) => `your favourite season is ${v}` },
  { key: 'hobby', ask: ['what do you like doing, when you\'re not here?', "what's your favourite thing to do?"], clause: (v) => `you like ${v}` },
  { key: 'smile', ask: ['what made you smile today?', 'tell me one nice thing about today?'], clause: (v) => `${v} made you smile` },
  { key: 'pet', ask: ['do you have any pets? besides me, i mean.', 'is there anyone furry at your house?'], clause: (v) => `you told me about your pets: ${v}` },
  { key: 'song', ask: ["what's a song you like?", 'what music do you like?'], clause: (v) => `you like the song ${v}` },
  { key: 'place', ask: ["what's your favourite place?", 'where do you go to feel cozy?'], clause: (v) => `your cozy place is ${v}` },
  { key: 'dream', ask: ['what do you dream about?', "what's something you wish for?"], clause: (v) => `you wish for ${v}` },
];
const REQUESTABLE = ['cupcake', 'balloon', 'teddy bear', 'kite', 'star', 'cookie', 'flower', 'ball', 'music box', 'strawberry', 'lantern', 'book', 'rubber duck', 'umbrella', 'honey', 'crown', 'yarn', 'bubble', 'marshmallow', 'snow globe', 'pinwheel', 'telescope', 'hot chocolate', 'mochi', 'sunflower'];
const GIFTABLE = ['flower', 'feather', 'shell', 'acorn', 'clover', 'leaf', 'pinecone', 'crystal', 'pearl', 'daisy', 'starfish', 'rock', 'maple leaf', 'tulip'];

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mixHex(a, b) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); try { const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round((v + y[i]) / 2).toString(16).padStart(2, '0')).join(''); } catch { return a || b || '#ffd6e8'; } }
const SIZE_ORDER = ['tiny', 'small', 'medium', 'large'];

function nestModel() {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.2, 10, 24), toon('#b08458')); bowl.rotation.x = Math.PI / 2; bowl.position.y = 0.16; bowl.scale.set(1, 1, 0.8); outline(bowl, 0.025); g.add(bowl);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.12, 20), toon('#d9b88a')); floor.position.y = 0.06; g.add(floor);
  // twigs: one instanced mesh, so the nest costs a handful of draw calls
  const twigs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 5), toon('#9a6e48'), 14);
  const o = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    o.position.set(Math.cos(a) * 0.58, 0.22, Math.sin(a) * 0.58); o.rotation.set(rand(-0.6, 0.6), a, Math.PI / 2 + rand(-0.3, 0.3)); o.updateMatrix();
    twigs.setMatrixAt(i, o.matrix);
  }
  g.add(twigs);
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), toon('#8fd6a8')); moss.scale.set(1.6, 0.3, 1.2); moss.position.set(0.12, 0.13, -0.1); g.add(moss);
  return g;
}

export class Interact {
  constructor(game) {
    const g = this.g = game;
    this.timers = { gift: rand(240, 420), ask: rand(150, 300), request: rand(300, 480), routine: rand(20, 35), practise: rand(30, 60) };
    this.pendingQ = null; this.request = null; this.jealous = new Map(); this.lastTrick = null;
    this.restored = false;
    this.qa = new QA(game);
    try { this.nest = nestModel(); this.nest.position.set(NEST.x * W, 0, NEST.y * W); g.renderer.world3d.add(this.nest); } catch (e) { console.warn('nest', e); }
    this.wrapCommands(); this.wrapTalk(); this.wrapPet();
    const prevSpawned = g.onSpawned;
    g.onSpawned = (items, spec) => { prevSpawned?.(items, spec); this.checkRequest(items[0]); };
  }
  get save() { return this.g.save.data; }
  target() { return this.g.chat.target(); }
  env(c, extra = {}) { return { ...this.g.chat.env(c), noExtras: true, ...extra }; }
  say(c, pool, extra = {}, emotion) { if (!c) return null; const r = lineFor(c, pool, this.env(c, extra)); this.g.chat.say(c, r.text, emotion || r.emotion || 'happy'); return r; }
  awake() { return this.g.world.characters.filter((c) => !c.anim.sleeping && !c.forcedSleep); }

  // ---------- commands ----------
  wrapCommands() {
    const g = this.g, prev = g.onCommand;
    g.onCommand = (cmd, arg = '') => {
      if (cmd === 'combine' || cmd === 'mix') { this.combineCmd(arg); return true; }
      if (cmd === 'give' || cmd === 'gift') { this.giveCmd(arg); return true; }
      if (cmd === 'teach') { this.teachCmd(arg); return true; }
      if (cmd === 'trick' || cmd === 'tricks') { this.trickCmd(arg); return true; }
      if (cmd === 'recipes') { this.showRecipes(); return true; }
      if (cmd === 'nest') { this.showNest(); return true; }
      return prev ? prev(cmd, arg) : false;
    };
  }

  // ---------- recipes ----------
  parseCombine(arg) {
    const s = arg.replace(/\s+/g, ' ').trim();
    let parts = s.split(/\s*(?:\+|&|,|\bwith\b|\band\b|\binto\b)\s*/i).filter(Boolean);
    if (parts.length < 2) { const w = s.split(' '); if (w.length === 2) parts = w; }
    return parts.length >= 2 ? [parts[0], parts[1]] : null;
  }
  async lookupRecipe(a, b) {
    const key = [a.key, b.key].sort().join('+');
    const builtin = RECIPES.get(key);
    if (builtin) return { key, ...(await this.specFromRecipe(builtin)), source: 'recipe' };
    const cache = kv.getJSON(RECIPE_CACHE, {});
    if (cache[key]) return { key, spec: cache[key].spec, line: cache[key].line, source: 'cache' };
    const g = this.g;
    if (g.aiAvailable && g.settings.ai !== false) {
      try {
        const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 8000);
        const res = await fetch('/api/combine', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a: a.name, b: b.name }), signal: ctrl.signal });
        clearTimeout(to);
        const j = await res.json();
        const r = j?.result;
        if (r && r.name && r.allowed !== false && !isBlocked(r.name)) {
          const got = await resolveItem(String(r.name).slice(0, 40), { ai: true });
          if (got.status === 'ok') {
            const spec = { ...got.spec, emoji: r.emoji || got.spec.emoji, name: norm(r.name) || got.spec.name };
            this.cacheRecipe(key, spec, r.line);
            return { key, spec, line: r.line ? String(r.line).slice(0, 120) : null, source: 'ai' };
          }
        }
      } catch (e) { console.info('combine ai unavailable', e?.message); }
    }
    const spec = this.mashUp(a, b);
    this.cacheRecipe(key, spec, null);
    return { key, spec, source: 'mashup' };
  }
  cacheRecipe(key, spec, line) { const c = kv.getJSON(RECIPE_CACHE, {}); c[key] = { spec, line: line || null }; const ks = Object.keys(c); if (ks.length > 200) delete c[ks[0]]; kv.setJSON(RECIPE_CACHE, c); }
  async specFromRecipe(rhs) {
    const [name, emoji, base, hex] = rhs.split('|');
    if (!emoji) { const r = await resolveItem(name); return { spec: r.spec }; }
    const r = await resolveItem(base || name);
    const spec = { ...(r.spec || {}), key: name, name, emoji, hex: hex || r.spec?.hex, tags: { ...(r.spec?.tags || {}) }, source: 'recipe' };
    return { spec };
  }
  mashUp(a, b) {
    // the bigger (or toy-ier) thing is the head noun: "apple balloon", "honey teddy bear"
    const sa = SIZE_ORDER.indexOf(a.tags.size || 'small'), sb = SIZE_ORDER.indexOf(b.tags.size || 'small');
    const [mod, head] = sb > sa || (sb === sa && (b.tags.toy || hashStr(a.key + b.key) % 2)) ? [a, b] : [b, a];
    const modWord = mod.name.split(' ').slice(-1)[0];
    const name = `${modWord} ${head.name}`;
    const tags = { ...head.tags };
    for (const k of ['edible', 'toy', 'soft', 'noisy', 'shiny', 'bouncy', 'cold', 'warm']) if (mod.tags[k]) tags[k] = true;
    if (!(a.tags.scary && b.tags.scary)) delete tags.scary;
    tags.size = SIZE_ORDER[Math.max(sa, sb)] || 'small';
    return { ...head, key: norm(name), name, hex: mixHex(head.hex || '#ffd6e8', mod.hex || '#ffd6e8'), tint: true, tags, source: 'mashup' };
  }
  async combineCmd(arg) {
    const g = this.g;
    if (g.scene !== 'game') return;
    const pair = this.parseCombine(arg || '');
    if (!pair) { g.ui.toast('Try /combine snowball + carrot 🧪'); return; }
    if (g.potions && pair.some((p) => isIngredient(p))) { g.ui.toast('Ingredients get brewed into potions at the ⚗️ Potion bench (🧪 Mix → Potions) 🌿', { icon: '⚗️', ms: 4000 }); return; }
    if (this.combining) return; this.combining = true;
    try {
      const [ra, rb] = await Promise.all(pair.map((p) => resolveItem(p, { ai: g.aiAvailable && g.settings.ai !== false })));
      if (ra.status !== 'ok' || rb.status !== 'ok') { g.ui.toast(ra.status === 'refuse' || rb.status === 'refuse' ? "That doesn't belong in the hollow 🌿" : 'Combine what? Try /combine moon + star'); return; }
      const a = ra.spec, b = rb.spec;
      const res = await this.lookupRecipe(a, b);
      if (!res?.spec) { g.ui.toast('The magic fizzled. Try another pair?'); return; }
      const sys = g.items;
      // if both things are lying around, pull them together and poof
      const ia = sys.live().find((i) => !i.held && !i.treasured && itemMatches(i, a.name));
      const ib = sys.live().find((i) => i !== ia && !i.held && !i.treasured && itemMatches(i, b.name));
      let at = null;
      if (ia && ib) {
        at = { x: (ia.x + ib.x) / 2, y: (ia.y + ib.y) / 2 };
        for (const it of [ia, ib]) { it.vx = (at.x - it.x) * 2; it.vy = (at.y - it.y) * 2; it.vz = 0.5; }
        await new Promise((r) => g.after(0.6, r));
        ia.remove?.('combined'); ib.remove?.('combined');
      } else {
        const c = this.target(); at = c ? { x: clamp(c.x + 0.15, -0.7, 0.7), y: clamp(c.y + 0.08, -0.6, 0.6) } : { x: 0, y: 0.2 };
      }
      g.particles.burst('sparkle', at.x, at.y, 0.1, 14, { color: '#ffe39b' });
      g.particles.burst('pop', at.x, at.y, 0.1, 6, {});
      g.audio.sfx('sparkle');
      const items = sys.spawn(res.spec, 1, at);
      const book = (this.save.recipes ||= {});
      const fresh = !book[res.key];
      const rec = book[res.key] ||= { name: res.spec.name, emoji: res.spec.emoji, a: a.name, b: b.name, ae: a.emoji, be: b.emoji, first: Date.now(), count: 0, source: res.source };
      rec.count++;
      g.ui.toast(`${fresh ? 'New recipe! ' : ''}${a.emoji || ''} + ${b.emoji || ''} = ${res.spec.emoji || '✨'} ${res.spec.name}`);
      g.ui.announce?.(`${a.name} and ${b.name} made ${res.spec.name}`);
      const c = this.nearestAwake(at.x, at.y);
      if (c) g.after(0.7, () => {
        if (res.line && fresh) g.chat.say(c, res.line, 'surprised'); else this.say(c, fresh ? 'combine_new' : 'combine_again', { itemName: res.spec.name });
        c.lookAt(at.x, at.y, 2); c.jump(0.4);
        if (fresh) remember(c, { what: `recipe:${res.key}`, clause: `we made a ${res.spec.name}`, kind: 'item', valence: 0.6, item: res.spec.name, activity: `making a ${res.spec.name}` });
      });
      try { for (const ch of g.world.characters) ch.brain?.noticeItem(items[0]); } catch (e) { console.warn(e); }
      this.checkRequest(items[0]);
      g.save.write();
    } finally { this.combining = false; }
  }
  showRecipes() {
    const g = this.g, book = this.save.recipes || {};
    const rows = Object.values(book).sort((x, y) => x.first - y.first);
    g.ui.modal('Recipe book', el('div', { class: 'memory-list' },
      el('p', { class: 'memory-sub' }, rows.length ? `${rows.length} recipe${rows.length === 1 ? '' : 's'} discovered · ${RECIPES.size}+ to find` : 'No recipes yet. Try /combine snowball + carrot'),
      ...rows.map((r) => el('div', { class: 'memory-row' }, el('span', { class: 'memory-icon' }, r.emoji || '✨'), el('span', {}, `${r.name}`), el('small', {}, `${r.ae || ''} ${r.a} + ${r.be || ''} ${r.b}${r.count > 1 ? ` · ×${r.count}` : ''}`)))), { icon: '🧪' });
  }

  // ---------- gifts & the nest ----------
  nestSlot(i) { const a = i * 2.39996, r = 0.025 + 0.022 * Math.sqrt(i); return { x: NEST.x + Math.cos(a) * r, y: NEST.y + Math.sin(a) * r * 0.8 }; }
  treasure(it, owner) {
    it.treasured = true; it.nestOwner = owner?.name || 'you';
    if (owner) { const t = (owner.data.treasures ||= []); if (!t.includes(it.name)) { t.push(it.name); if (t.length > 20) t.shift(); } }
  }
  async giveCmd(arg) {
    const g = this.g, c = this.target();
    if (g.scene !== 'game' || !c) return;
    if (!arg.trim()) { g.ui.toast('Try /give flower 🌷'); return; }
    const r = await resolveItem(arg, { ai: g.aiAvailable && g.settings.ai !== false });
    if (r.status === 'refuse') { g.ui.toast("That doesn't belong in the hollow 🌿"); return; }
    if (r.status !== 'ok') { g.ui.toast('Give what? Try /give flower'); return; }
    if (c.anim.sleeping) { c.brain?.wake(); }
    const at = { x: clamp(c.x + 0.08, -0.7, 0.7), y: clamp(c.y + 0.1, -0.6, 0.6) };
    const [it] = g.items.spawn(r.spec, 1, at);
    g.save.data.stats.itemsSpawned = (g.save.data.stats.itemsSpawned || 0) + 1;
    g.particles.burst('heart', at.x, at.y, 0.15, 5, {});
    g.audio.sfx('heart');
    c.brain?.set('idle', 6); c.lookAt(at.x, at.y, 2);
    const wanted = this.request && this.request.cid === c.id && itemMatches(it, this.request.name);
    g.after(0.6, () => {
      if (wanted) this.fulfilRequest(c, it);
      else { this.say(c, 'give_get', { itemName: it.name }); c.setEmotion('love', 2.4); c.emote('♥', '#ffb3c7'); }
      c.brain?.add('bond', 2); c.brain?.add('mood', 6);
      noteItemOpinion(c, it.name, 1);
      remember(c, { what: `gift:${it.name}`, clause: `you gave me a ${it.name} as a present`, kind: 'item', valence: 0.9, item: it.name });
      g.after(2.4, () => { if (!it.dead) { this.treasure(it, c); it.carry?.(c, 0.1); this.walkToNest(c, it); } });
    });
    this.save.gifts ||= { given: 0, got: [] }; this.save.gifts.given++;
  }
  walkToNest(c, it) {
    const g = this.g;
    c.brain?.set('idle', 6); c.moveTo(NEST.x + 0.1, NEST.y + 0.08, 0.24);
    g.after(2.8, () => { if (!it.dead && chance(0.7) && !g.speech.sayingFor(c)) this.say(c, 'nest_tuck', { itemName: it.name }, 'content'); });
  }
  giftPlayer() {
    const g = this.g;
    const cs = this.awake().filter((c) => (c.brain?.s.bond || 0) >= 30 && ['idle', 'wander'].includes(c.brain?.state));
    const c = pick(cs); if (!c) return false;
    const names = GIFTABLE.filter((n) => matchCatalogue(n)?.exact);
    const name = pick(names); if (!name) return false;
    resolveItem(name).then((r) => {
      if (r.status !== 'ok' || g.scene !== 'game') return;
      const [x, y] = g.chat.cameraSpot(c); const d = Math.hypot(x, y) || 1;
      c.moveTo((x / d) * 0.42, (y / d) * 0.42, 0.24); c.brain?.set('idle', 8);
      g.after(2.5, () => {
        const [it] = g.items.spawn(r.spec, 1, { x: clamp(c.x + 0.05, -0.8, 0.8), y: clamp(c.y + 0.06, -0.75, 0.75) });
        it.gift = true; this.treasure(it, null);
        this.say(c, 'gift_give', { itemName: it.name }, 'shy');
        g.particles.burst('heart', it.x, it.y, 0.12, 4, {});
        g.ui.toast(`${c.name} gave you a ${it.name} ${it.emoji || ''} (it's in the nest)`);
        const gl = (this.save.gifts ||= { given: 0, got: [] }); gl.got.push({ name: it.name, emoji: it.emoji, from: c.name, when: Date.now() }); if (gl.got.length > 50) gl.got.shift();
        remember(c, { what: `gave:${it.name}`, clause: `i gave you a ${it.name}`, kind: 'item', valence: 0.7, item: it.name });
      });
    });
    return true;
  }
  updateNest(dt) {
    const g = this.g, sys = g.items; if (!sys) return;
    const nested = sys.live().filter((i) => i.treasured && !i.dead);
    nested.forEach((it, i) => {
      if (it.held || it.carriedBy || it.z > 0.02) return;
      const s = this.nestSlot(i);
      const d = dist(it.x, it.y, s.x, s.y);
      if (d < 0.005) return;
      const k = Math.min(1, dt * (d > 0.3 ? 0.9 : 1.6));
      it.x += (s.x - it.x) * k; it.y += (s.y - it.y) * k; it.vx = 0; it.vy = 0;
    });
    if (!this.restored) return;
    // persist what's in the nest (specs only), so treasures survive a reload
    this.nestSyncT = (this.nestSyncT || 0) - dt;
    if (this.nestSyncT <= 0) {
      this.nestSyncT = 3;
      this.save.nest = nested.slice(-MAX_NEST).map((i) => ({ spec: { key: i.spec.key, name: i.spec.name, emoji: i.spec.emoji, shape: i.spec.shape, hex: i.spec.hex, tint: i.spec.tint, tags: i.spec.tags, source: i.spec.source }, owner: i.nestOwner || null, gift: !!i.gift }));
      if (nested.length > MAX_NEST) for (const it of nested.slice(0, nested.length - MAX_NEST)) { it.treasured = false; }
    }
  }
  restoreNest() {
    if (this.restored) return; this.restored = true;
    const g = this.g;
    for (const n of (this.save.nest || []).slice(-MAX_NEST)) {
      try { const [it] = g.items.spawn(n.spec, 1, this.nestSlot(g.items.live().length)); it.treasured = true; it.nestOwner = n.owner; it.gift = n.gift; it.pop = 1; it.z = 0; } catch (e) { console.warn('nest restore', e); }
    }
  }
  showNest() {
    const g = this.g, nest = this.save.nest || [], got = this.save.gifts?.got || [];
    g.ui.modal('The nest', el('div', { class: 'memory-list' },
      el('p', { class: 'memory-sub' }, nest.length ? 'treasures tucked in the nest (they stay when you /clear)' : 'nothing in the nest yet. /give something, or let them keep a favourite'),
      ...nest.map((n) => el('div', { class: 'memory-row' }, el('span', { class: 'memory-icon' }, n.spec.emoji || '🎁'), el('span', {}, n.spec.name), el('small', {}, n.gift ? 'a gift for you' : n.owner ? `${n.owner}'s` : ''))),
      ...(got.length ? [el('p', { class: 'memory-sub' }, `gifts you've received: ${got.length}`)] : [])), { icon: '🪺' });
  }

  // ---------- teaching ----------
  trickName(s) { const t = norm(s || '').replace(/^(a|an|the|to)\s+/, '').replace(/^do\s+/, ''); return TRICKS.includes(t) ? t : TRICK_ALIAS[t] || (TRICKS.includes(t.replace(/s$/, '')) ? t.replace(/s$/, '') : null); }
  tricksOf(c) { return (c.data.tricks ||= {}); }
  teachCmd(arg) {
    const g = this.g, c = this.target();
    if (g.scene !== 'game' || !c) return;
    const a = (arg || '').trim();
    const mw = a.match(/^(?:word|say)\s+(.+)$/i);
    if (mw) return this.teachWord(c, mw[1]);
    const t = this.trickName(a);
    if (!t) { g.ui.toast(a ? `Tricks to teach: ${TRICKS.join(', ')} · or /teach word <word>` : 'Try /teach spin, or /teach word wibble'); return; }
    this.practise(c, t, true);
  }
  practise(c, t, taught) {
    const g = this.g, tr = this.tricksOf(c);
    if (c.anim.sleeping) c.brain?.wake();
    const rec = tr[t] ||= { skill: 0, learned: false, shown: 0 };
    if (rec.learned) { this.perform(c, t, true); return; }
    const first = rec.skill === 0;
    const play = c.data.traits?.playfulness ?? 0, bond = c.brain?.s.bond || 0;
    const gain = taught ? rand(22, 36) * (1 + play * 0.3) * (bond > 40 ? 1.2 : 1) : rand(5, 10);
    const q = rec.skill / 100;
    rec.skill = Math.min(100, rec.skill + gain);
    if (taught && first) this.say(c, 'teach_start', { itemName: t }, 'curious');
    const dur = TRICK_DUR[t] || 1.6;
    g.after(taught && first ? 1.2 : 0.2, () => {
      c.trick(t, rec.skill >= 100 ? 1 : q, dur);
      g.after(dur + 0.2, () => {
        if (rec.skill >= 100 && !rec.learned) {
          rec.learned = true; rec.when = Date.now();
          this.say(c, 'teach_success', { itemName: t }, 'joy');
          g.particles.burst('confetti', c.x, c.y, c.headHeight, 16); g.audio.sfx('chime', { pitch: c.look.voice });
          c.brain?.add('mood', 8); c.brain?.add('bond', taught ? 2 : 1);
          remember(c, { what: `trick:${t}`, clause: `you taught me to ${t}`, kind: 'activity', valence: 0.9, activity: `learning to ${t}` });
          g.ui.toast(`${c.name} learned to ${t}! Try /trick ${t}`);
          if (chance(0.5)) g.after(3, () => { if (!g.speech.sayingFor(c)) this.say(c, 'proud', {}, 'proud'); });
          this.lastTrick = { cid: c.id, t: g.time };
        } else if (taught) this.say(c, rec.skill >= 70 ? 'teach_close' : 'teach_fail', { itemName: t }, rec.skill >= 70 ? 'happy' : 'shy');
        else if (!g.speech.sayingFor(c) && chance(0.6)) this.say(c, 'practise', { itemName: t }, 'curious');
      });
    });
  }
  perform(c, t, asked) {
    const g = this.g, rec = this.tricksOf(c)[t];
    if (!rec?.learned) return false;
    rec.shown = (rec.shown || 0) + 1;
    if (!asked || chance(0.7)) this.say(c, 'trick_show', { itemName: t }, 'playful');
    g.after(0.5, () => c.trick(t, 1, TRICK_DUR[t] || 1.6));
    this.lastTrick = { cid: c.id, t: g.time + 0.5 };
    return true;
  }
  trickCmd(arg) {
    const g = this.g, c = this.target(); if (!c || g.scene !== 'game') return;
    const tr = this.tricksOf(c), known = TRICKS.filter((t) => tr[t]?.learned);
    const t = arg ? this.trickName(arg) : pick(known);
    if (!arg && !known.length) { g.ui.toast(`${c.name} doesn't know any tricks yet. Try /teach spin`); return; }
    if (!t) { g.ui.toast(`Tricks: ${TRICKS.join(', ')}`); return; }
    if (!tr[t]?.learned) { g.chat.say(c, tr[t] ? `i'm still learning the ${t}! /teach ${t} again?` : `i don't know how to ${t} yet. /teach ${t}?`, 'shy'); return; }
    this.perform(c, t, true);
  }
  teachWord(c, raw) {
    const g = this.g;
    const w = String(raw).toLowerCase().replace(/[^a-z' -]/g, '').trim().split(/\s+/).slice(0, 2).join(' ').slice(0, 18);
    if (!w || w.length < 2) { g.ui.toast('Try /teach word wibble'); return; }
    if (isBlocked(w)) { g.chat.say(c, "hmm. i don't think i'll say that one.", 'shy'); return; }
    const words = (c.data.words ||= []);
    if (!words.includes(w)) { words.push(w); if (words.length > 8) words.shift(); }
    this.say(c, 'word_learn', { itemName: w }, 'curious');
    c.jump(0.35);
    remember(c, { what: `word:${w}`, clause: `you taught me the word "${w}"`, kind: 'chat', valence: 0.6 });
    g.ui.toast(`${c.name} will say "${w}" now and then`);
  }

  // ---------- questions & requests ----------
  askQuestion() {
    const g = this.g;
    if (this.pendingQ || g.chatFocusedRecently()) return false;
    const asked = (this.save.flags.asked ||= []);
    const left = QUESTIONS.filter((q) => !asked.includes(q.key));
    const cs = this.awake().filter((c) => (c.brain?.s.bond || 0) >= 12 && !g.speech.sayingFor(c));
    const c = pick(cs), q = pick(left);
    if (!c || !q) return false;
    asked.push(q.key);
    g.chat.say(c, pick(q.ask), 'curious');
    c.lookAt(...g.chat.cameraSpot(c), 4);
    this.pendingQ = { cid: c.id, q, until: g.time + 120 };
    return true;
  }
  answer(text) {
    const g = this.g, p = this.pendingQ; this.pendingQ = null;
    const c = g.world.characters.find((x) => x.id === p.cid); if (!c) return false;
    let v = text.trim().replace(/[.!?]+$/, '');
    v = v.replace(/^(um+|uh+|well|hmm+|oh)[, ]+/i, '').replace(/^(my favou?rite \w+ (is|are)|i (really )?(like|love)|it'?s|it is|probably|definitely|i think|maybe|i'?d say|i have|i'?ve got)\s+/i, '').replace(/^(a|an|the)\s+/i, '');
    v = v.split(/\s+/).slice(0, 5).join(' ').toLowerCase();
    if (/^(me too|mine too|same|same as you|snap|yours)\b/.test(v) && FAVS[p.q.key] && this.qa.answers(c)[p.q.key] != null) v = FAVS[p.q.key].opts[this.qa.answers(c)[p.q.key]].a;
    if (!v || /^(no|nope|nah|dunno|idk|i don'?t know|not sure|pass)$/.test(v)) { g.chat.pushLog('you', text); g.chat.say(c, pick(["that's okay. you can tell me another time.", 'a mystery! i like mysteries.', 'okay! maybe later.']), 'content'); return true; }
    if (isBlocked(v)) { g.chat.pushLog('you', text); g.chat.say(c, 'hmm, okay!', 'content'); return true; }
    g.chat.pushLog('you', text);
    g.chat.lastMsgAt = Date.now();
    const clause = p.q.clause(v);
    addPlayerFact(this.save, { type: 'q_' + p.q.key, value: v }, clause);
    remember(c, { what: 'answer:' + p.q.key, clause, kind: 'fact', valence: 0.5 });
    c.brain?.add('bond', 1.5); c.brain?.add('mood', 3);
    const cmp = FAVS[p.q.key] ? this.qa.reactToAnswer(c, p.q.key, v) : null;
    g.after(0.5, () => { if (cmp) g.chat.say(c, cmp, /same|too|match|twins/.test(cmp) ? 'joy' : 'happy'); else this.say(c, 'ask_thanks', { itemName: v }, 'happy'); c.emote('♥', '#ffb3c7'); });
    return true;
  }
  makeRequest() {
    const g = this.g;
    if (this.request && g.time < this.request.until) return false;
    const cs = this.awake().filter((c) => (c.brain?.s.bond || 0) >= 15 && ['idle', 'wander'].includes(c.brain?.state) && !g.speech.sayingFor(c));
    const c = pick(cs); if (!c) return false;
    const have = new Set((g.items?.live() || []).map((i) => i.key));
    const play = c.data.traits?.playfulness ?? 0;
    let opts = REQUESTABLE.filter((n) => !have.has(n) && matchCatalogue(n)?.exact);
    if (play > 0.2) opts = opts.filter((n) => matchCatalogue(n).entry.tags.toy) .concat(opts);
    const name = pick(opts); if (!name) return false;
    this.request = { cid: c.id, name, until: g.time + 300 };
    this.say(c, 'request_item', { itemName: name }, 'shy');
    c.lookAt(...g.chat.cameraSpot(c), 3);
    return true;
  }
  checkRequest(it) {
    const g = this.g, r = this.request;
    if (!r || !it || g.time > r.until || !itemMatches(it, r.name)) return;
    const c = g.world.characters.find((x) => x.id === r.cid); if (!c) return;
    g.after(1.2, () => this.fulfilRequest(c, it));
  }
  fulfilRequest(c, it) {
    const g = this.g; if (!this.request) return; this.request = null;
    this.say(c, 'request_happy', { itemName: it.name }, 'joy');
    c.dance(3); c.brain?.add('bond', 3); c.brain?.add('mood', 10);
    g.particles.burst('heart', c.x, c.y, c.headHeight, 6, {});
    remember(c, { what: `wish:${it.name}`, clause: `you got me the ${it.name} i wished for`, kind: 'item', valence: 1, item: it.name });
    noteItemOpinion(c, it.name, 1.2);
    this.save.flags.wishes = (this.save.flags.wishes || 0) + 1;
  }

  /** Ask the player about one favourite (used for "what about you?" after they ask us). */
  askAbout(c, key) {
    const t = FAVS[key]; if (!t) return;
    const known = QUESTIONS.find((q) => q.key === key);
    this.pendingQ = { cid: c.id, q: known || { key, clause: (v) => `your favourite ${t.thing} is ${v}` }, until: this.g.time + 90 };
  }
  replyQA(c, text) {
    const g = this.g;
    const r = this.qa.handle(c, text);
    if (!r) return false;
    g.chat.pushLog('you', text);
    g.save.data.stats.messages = (g.save.data.stats.messages || 0) + 1;
    if (c.anim.sleeping) c.brain?.wake();
    if (c.brain && c.brain.state !== 'flee') { c.brain.set('idle', 6); c.stop(); }
    const think = g.speech.say(c, '…', 'thinking', { thought: true, hold: 0.3, speed: 6 });
    g.after(rand(0.35, 0.7), () => {
      if (think) think.closing = true;
      g.chat.say(c, r.text, r.emotion);
      if (r.act === 'jump') c.jump(0.45);
      if (r.askBack) this.askAbout(c, r.askBack);
      c.brain?.add('bond', 0.3);
    });
    g.chat.lastMsgAt = Date.now();
    return true;
  }

  // ---------- talk hooks: answers, "do a spin", praise after a trick ----------
  wrapTalk() {
    const chat = this.g.chat, orig = chat.talk.bind(chat);
    chat.talk = async (text) => {
      try { if (this.interceptTalk(text)) return; } catch (e) { console.warn(e); }
      return orig(text);
    };
  }
  interceptTalk(text) {
    const g = this.g;
    if (this.pendingQ && g.time < this.pendingQ.until && !/\?\s*$/.test(text) && text.length < 80) return this.answer(text);
    if (this.pendingQ && g.time >= this.pendingQ.until) this.pendingQ = null;
    { const c = this.target(); if (c && this.replyQA(c, text)) return true; }
    const n = norm(text);
    const m = n.match(/\b(?:do|show me|can you do|let'?s see|perform)\s+(?:a|an|the|your|some)?\s*([a-z ]+?)(?:\s+please)?$/);
    const t = m && this.trickName(m[1]);
    if (t) {
      const c = this.target(); if (!c) return false;
      g.chat.pushLog('you', text);
      const rec = this.tricksOf(c)[t];
      if (rec?.learned) this.perform(c, t, true); else this.practise(c, t, true);
      return true;
    }
    if (this.lastTrick && g.time - this.lastTrick.t < 12 && /\b(good job|well done|amazing|great|wow|bravo|nice|clever|so good|awesome|brilliant|perfect|yay|cool)\b/.test(n)) {
      const c = g.world.characters.find((x) => x.id === this.lastTrick.cid); this.lastTrick = null;
      if (!c) return false;
      g.chat.pushLog('you', text);
      this.say(c, 'proud', {}, 'proud'); c.jump(0.45); c.brain?.add('mood', 5); c.brain?.add('bond', 1);
      return true;
    }
    return false;
  }

  // ---------- jealousy ----------
  wrapPet() {
    const g = this.g, prev = g.onPetted;
    g.onPetted = (c, r) => {
      prev?.(c, r);
      try { this.afterPet(c); } catch (e) { console.warn(e); }
    };
  }
  afterPet(c) {
    const g = this.g;
    // soothe a jealous one
    this.learnSpot(c);
    if (this.jealous.has(c.id) && g.time - this.jealous.get(c.id) < 40) { this.jealous.delete(c.id); g.after(0.8, () => this.say(c, 'jealous_soothed', {}, 'happy')); c.brain?.add('mood', 4); return; }
    const others = this.awake().filter((o) => o !== c && (o.brain?.s.bond || 0) >= 20 && dist(o.x, o.y, c.x, c.y) < 0.7 && !g.speech.sayingFor(o));
    for (const o of others) {
      const last = o.data.lastJealous || 0;
      if (Date.now() - last < 90000 || !chance(0.3)) continue;
      o.data.lastJealous = Date.now();
      this.jealous.set(o.id, g.time);
      g.after(1.2, () => {
        this.say(o, 'jealous', { otherCharacter: c.name }, 'grumpy');
        o.moveTo(clamp((o.x + c.x) / 2 + 0.08, -0.8, 0.8), clamp((o.y + c.y) / 2 + 0.05, -0.7, 0.7), 0.22);
      });
      break;
    }
  }

  // ---------- spots & routines ----------
  spotOf(c) {
    if (!c.data.spot) { const a = rand(0, Math.PI * 2), r = rand(0.25, 0.55); c.data.spot = { x: +(Math.cos(a) * r).toFixed(3), y: +(Math.sin(a) * r * 0.85).toFixed(3) }; if (dist(c.data.spot.x, c.data.spot.y, NEST.x, NEST.y) < 0.2) c.data.spot.x *= -1; }
    return c.data.spot;
  }
  /** Happy moments pull a favourite spot a little toward where they happened. */
  learnSpot(c) { const s = this.spotOf(c); s.x = +(s.x * 0.9 + c.x * 0.1).toFixed(3); s.y = +(s.y * 0.9 + c.y * 0.1).toFixed(3); }
  routine() {
    const g = this.g;
    const c = pick(this.awake().filter((x) => ['idle', 'wander'].includes(x.brain?.state) && !x.action && !g.speech.sayingFor(x)));
    if (!c) return;
    const tod = g.living?.tod;
    const s = this.spotOf(c);
    const night = tod === 'night' && (c.brain?.s.energy ?? 70) < 50;
    const go = night ? { x: NEST.x + 0.12, y: NEST.y + 0.1 } : s;
    if (dist(c.x, c.y, go.x, go.y) < 0.08) return;
    c.brain?.set('idle', 8); c.moveTo(go.x, go.y, 0.16);
    const said = c.data.spotSaid || 0;
    if (!night && Date.now() - said > 5 * 60000 && chance(0.5)) {
      g.after(3.5, () => { if (dist(c.x, c.y, go.x, go.y) < 0.12 && !g.speech.sayingFor(c) && !g.chatFocusedRecently()) { c.data.spotSaid = Date.now(); this.say(c, 'spot_love', {}, 'content'); } });
    }
  }
  unprompted() {
    const g = this.g;
    const c = pick(this.awake().filter((x) => ['idle', 'wander'].includes(x.brain?.state) && !x.action && !g.speech.sayingFor(x)));
    if (!c || g.chatFocusedRecently()) return;
    const tr = this.tricksOf(c);
    const learning = TRICKS.filter((t) => tr[t] && !tr[t].learned);
    const known = TRICKS.filter((t) => tr[t]?.learned);
    const words = c.data.words || [];
    const roll = Math.random();
    if (learning.length && roll < 0.45) this.practise(c, pick(learning), false);
    else if (known.length && roll < 0.75) this.perform(c, pick(known), false);
    else if (words.length) this.say(c, 'word_use', { itemName: pick(words) }, 'playful');
  }

  nearestAwake(x, y) { let best = null, bd = 1e9; for (const c of this.awake()) { const d = dist(c.x, c.y, x, y); if (d < bd) { bd = d; best = c; } } return best; }

  update(dt) {
    const g = this.g;
    if (g.scene === 'game' && !this.restored && g.items && !g.hatch && !g.world.egg) this.restoreNest();
    this.updateNest(dt);
    if (g.scene !== 'game' || !g.world.characters.length) return;
    const T = this.timers;
    for (const k of Object.keys(T)) T[k] -= dt;
    if (T.routine <= 0) { T.routine = rand(25, 45); this.routine(); }
    if (T.practise <= 0) { T.practise = rand(35, 70); this.unprompted(); }
    if (T.ask <= 0) { T.ask = this.askQuestion() ? rand(300, 540) : rand(40, 80); }
    if (T.request <= 0) { T.request = this.makeRequest() ? rand(420, 720) : rand(60, 120); }
    if (T.gift <= 0) { T.gift = this.giftPlayer() ? rand(420, 780) : rand(60, 120); }
    if (this.request && g.time > this.request.until) this.request = null;
  }
}
