// Characters pick things up and use them: sit on chairs, nap in beds, wear hats, read books, play instruments,
// water flowers, cuddle teddies, ride brooms, bounce on trampolines, open presents, blow bubbles and more.
// They do it on their own when something catches their eye, when you drop a thing on them,
// or when you ask ("wear the crown", "sit on the chair", /use drum).
import { lineFor } from './dialogue.js';
import { resolveItem } from './catalogue.js';
import { remember, noteItemOpinion } from './memory.js';
import { rand, pick, chance, clamp, dist } from './util.js';
import { beginAct, tickAct, stopAct, seekBed } from './use-acts.js';
import { isPet } from './pets.js';
import { W as WU } from './render.js';

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const STAND = new Set(['warm', 'tv', 'table', 'window', 'door', 'snowman', 'sign', 'mail', 'feeder', 'browse', 'type', 'gaze', 'tend', 'den', 'pet', 'build', 'dance']);
const W = (s) => new RegExp(`\\b(${s})s?\\b`);
// order matters: first match wins
export const USES = [
  { kind: 'wear_hat', re: W('hat|witch hat|crown|tiara|cap|beanie|helmet|flower crown|top hat|party hat|beret|bonnet'), verb: 'wear', pool: 'use_wear', at: 1.02, dur: [45, 90] },
  { kind: 'wear_face', re: W('glasses|sunglasses|goggles|monocle|mask'), verb: 'wear', pool: 'use_wear', at: 0.74, dur: [35, 70] },
  { kind: 'wear_ears', re: W('headphones|earmuffs'), verb: 'wear', pool: 'use_wear', at: 0.82, dur: [30, 60], music: true },
  { kind: 'wear_neck', re: W('scarf|necklace|ribbon|bow tie|bow|medal|amulet|cape|bandana'), verb: 'wear', pool: 'use_wear', at: 0.5, dur: [45, 90] },
  { kind: 'umbrella', re: W('umbrella|parasol'), verb: 'hold', pool: 'use_umbrella', at: 1.35, dur: [20, 40] },
  { kind: 'rock', re: W('rocking chair|rocking horse|rocker'), verb: 'rock on', pool: 'use_rock', perch: 0.5, dur: [12, 22] },
  { kind: 'skip', re: W('jump rope|skipping rope|skip rope|jumprope|skipping'), verb: 'skip with', pool: 'use_skip', dur: [10, 16] },
  { kind: 'sleep', re: W('bed|hammock|sleeping bag|cot|crib|nest|egg nest'), verb: 'nap in', pool: 'use_sleep', perch: 0.45, dur: [18, 32] },
  { kind: 'sit', re: W('chair|armchair|sofa|couch|bench|beanbag|stool|throne|log|stepping stone|cushion|pillow|rug|pouf|mushroom'), verb: 'sit on', pool: 'use_sit', perch: 0.5, dur: [12, 22] },
  { kind: 'bounce', re: W('trampoline|bouncy castle|bounce house|space hopper'), verb: 'bounce on', pool: 'use_bounce', perch: 0.4, dur: [6, 10] },
  { kind: 'swing', re: W('swing|tire swing|tree swing'), verb: 'swing on', pool: 'use_swing', perch: 0.45, dur: [12, 20] },
  { kind: 'slide', re: W('slide|slide'), verb: 'slide down', pool: 'use_slide', perch: 0.85, dur: [5, 7] },
  { kind: 'dig', re: W('spade|shovel|trowel|rake|hoe|garden fork|pitchfork'), verb: 'dig with', pool: 'use_dig', dur: [9, 12] },
  { kind: 'tinker', re: W('hammer|mallet|saw|wrench|spanner|screwdriver|toolbox|tool box|pliers|tools'), verb: 'make something with', pool: 'use_tinker', dur: [9, 12] },
  { kind: 'snip', re: W('scissors|sewing kit|sewing machine|thread|spool|knitting needles|knitting|fabric|cloth|buttons'), verb: 'make something with', pool: 'use_snip', dur: [8, 10] },
  { kind: 'mop', re: W('mop|duster|feather duster|vacuum|hoover|dustpan'), verb: 'tidy up with', pool: 'use_mop', dur: [9, 12] },
  { kind: 'dressup', re: W('dress|gown|tutu|skirt|shirt|t-shirt|tshirt|jumper|sweater|cardigan|hoodie|coat|jacket|raincoat|apron|pyjamas|pajamas|onesie|kimono|costume|outfit|overalls|dungarees|tuxedo'), verb: 'try on', pool: 'use_dressup', dur: [7, 9] },
  { kind: 'read', re: W('book|spellbook|notebook|letter|map|scroll|newspaper|comic|diary|postcard|storybook|novel'), verb: 'read', pool: 'use_read', dur: [12, 20] },
  { kind: 'music', re: W('drum|bongo|guitar|piano|trumpet|horn|flute|piccolo|whistle|pipe|violin|fiddle|harp|ukulele|uke|lute|xylophone|tambourine|maracas|recorder|cello|banjo|accordion|keyboard|microphone|mic|bell|music box|radio|triangle|saxophone|trombone'), verb: 'play', pool: 'use_music', dur: [12, 20] },
  { kind: 'water', re: W('watering can|hose'), verb: 'water the flowers with', pool: 'use_water', dur: [8, 12] },
  { kind: 'cuddle', re: W('teddy bear|teddy|doll|plush|plushie|stuffed animal|nesting doll|toy bunny|blanket|pet rock'), verb: 'cuddle', pool: 'use_cuddle', dur: [7, 11] },
  { kind: 'ride', re: W('broom|broomstick|magic carpet'), verb: 'ride', pool: 'use_ride', at: 0.08, dur: [7, 10] },
  { kind: 'skate', re: W('skateboard|scooter|roller skates|toy car|go kart'), verb: 'ride', pool: 'use_ride', at: 0.02, dur: [6, 9] },
  { kind: 'kite', re: W('kite|balloon'), verb: 'fly', pool: 'use_kite', at: 2.1, dur: [8, 12] },
  { kind: 'look', re: W('telescope|binoculars|magnifying glass|spyglass'), verb: 'look through', pool: 'use_look', dur: [6, 9] },
  { kind: 'mirror', re: W('mirror|magic mirror'), verb: 'look in', pool: 'use_mirror', dur: [5, 8] },
  { kind: 'crystal', re: W('crystal ball|snow globe|wand|magic wand|star wand'), verb: 'use', pool: 'use_magic', dur: [5, 8] },
  { kind: 'photo', re: W('camera'), verb: 'take a photo with', pool: 'use_photo', dur: [4, 6] },
  { kind: 'open', re: W('present|gift|treasure chest|chest|gift box|box|jack in the box|surprise|egg'), verb: 'open', pool: 'use_open', dur: [4, 6], once: true },
  { kind: 'bubbles', re: W('bubble wand|bubble|bubbles|soap'), verb: 'blow bubbles with', pool: 'use_bubbles', dur: [6, 9] },
  { kind: 'stir', re: W('cauldron|pot|teapot|bowl|saucepan|frying pan|pan|wok|kettle|mixing bowl'), verb: 'stir', pool: 'use_stir', dur: [6, 9] },
  { kind: 'paint', re: W('paint|paintbrush|easel|crayon|crayons|pencil|chalk|marker'), verb: 'paint with', pool: 'use_paint', dur: [7, 10] },
  { kind: 'light', re: W('lantern|candle|lamp|fairy lights|torch|flashlight|jar of fireflies|pumpkin lantern'), verb: 'carry', pool: 'use_light', dur: [10, 16] },
  { kind: 'wish', re: W('fountain|wishing well|coin|shooting star|comet|dandelion'), verb: 'make a wish on', pool: 'use_wish', dur: [5, 7] },
  { kind: 'throw', re: W('paper plane|paper airplane|paper aeroplane|plane|airplane|aeroplane|toy plane|glider|frisbee|flying disc|boomerang|shuttlecock|dart'), verb: 'throw', pool: 'use_throw', dur: [9, 14] },
  { kind: 'spin', re: W('spinning top|top|yo-yo|yoyo|pinwheel|fidget spinner|dreidel|whirligig|windmill'), verb: 'spin', pool: 'use_spin', dur: [6, 9] },
  { kind: 'squeeze', re: W('rubber duck|duck|squeaky toy|squeaky|squishy|stress ball|slime'), verb: 'squeeze', pool: 'use_squeeze', dur: [5, 8] },
  { kind: 'kick', re: W('ball|football|beach ball|tennis ball|basketball|soccer ball|balloon|yarn'), verb: 'kick', pool: 'use_kick', dur: [5, 8] },
  { kind: 'smell', re: W('flower|rose|tulip|sunflower|daisy|lily|lavender|bouquet|vase|petal'), verb: 'smell', pool: 'use_smell', dur: [4, 6] },
  // ---- object pass 2: everything else is a real thing too (behaviours in use-acts2.js) ----
  { kind: 'trophy', re: W('trophy|trophy cup|award|prize cup'), verb: 'hold up', pool: null, dur: [5, 7] },
  { kind: 'bath', re: W('bathtub|bath|tub|hot tub|paddling pool'), verb: 'take a bath in', pool: null, perch: 0.35, dur: [14, 22] },
  { kind: 'groom', re: W('sponge|toothbrush|towel|comb|hairbrush|loofah'), verb: 'use', pool: null, dur: [6, 9] },
  { kind: 'potion', re: W('potion|elixir|tonic|magic potion'), verb: 'drink', pool: null, dur: [6, 8] },
  { kind: 'tea', re: W('teacup|cup|mug|plate|spoon|fork|saucer|tea set|cup of tea'), verb: 'have tea with', pool: null, dur: [10, 16] },
  { kind: 'table', re: W('table|desk|picnic table|coffee table'), verb: 'sit at', pool: null, dur: [14, 22] },
  { kind: 'browse', re: W('bookshelf|bookcase|bookshelves|shelf|library'), verb: 'browse', pool: null, dur: [12, 18] },
  { kind: 'den', re: W('tent|wardrobe|closet|cupboard|blanket fort|fort|teepee|igloo|house|cottage|castle|lighthouse|dollhouse|doghouse|playhouse|treehouse|hut|cabin'), verb: 'go inside', pool: null, dur: [6, 10] },
  { kind: 'feeder', re: W('birdhouse|bird house|bird feeder|feeder|bird table'), verb: 'fill', pool: null, dur: [5, 7] },
  { kind: 'mail', re: W('mailbox|letterbox|postbox'), verb: 'check', pool: null, dur: [4, 5] },
  { kind: 'door', re: W('door|gate|front door'), verb: 'knock on', pool: null, dur: [5, 6] },
  { kind: 'window', re: W('window|porthole'), verb: 'look out of', pool: null, dur: [6, 9] },
  { kind: 'clock', re: W('alarm clock|alarm|clock|cuckoo clock|watch|wristwatch|hourglass|sand timer'), verb: 'check', pool: null, dur: [4, 6] },
  { kind: 'gather', re: W('basket|bucket|pail|wicker basket|picnic basket'), verb: 'fill', pool: null, dur: [14, 22] },
  { kind: 'wear_hands', re: W('mittens|mitten|gloves|glove|bracelet|bangle|wristband'), verb: 'wear', pool: 'use_wear', at: 0.36, dur: [30, 60] },
  { kind: 'wear_feet', re: W('boots|boot|wellies|wellington boots|shoes|shoe|slippers|slipper|sneakers'), verb: 'wear', pool: 'use_wear', at: 0.03, dur: [30, 60] },
  { kind: 'wear_back', re: W('backpack|rucksack|satchel|school bag|bag|purse|handbag|tote'), verb: 'wear', pool: 'use_wear', at: 0.5, dur: [30, 60] },
  { kind: 'puppet', re: W('sock|socks|puppet|hand puppet|sock puppet'), verb: 'play with', pool: null, dur: [7, 10] },
  { kind: 'gamepad', re: W('game controller|controller|gamepad|joystick|game console|console|handheld'), verb: 'play', pool: null, dur: [10, 15] },
  { kind: 'type', re: W('computer|laptop|typewriter|keyboard computer'), verb: 'type on', pool: null, dur: [8, 12] },
  { kind: 'tv', re: W('television|tv|telly|cinema|projector'), verb: 'watch', pool: null, dur: [12, 18] },
  { kind: 'phone', re: W('phone|telephone|smartphone|mobile phone|cellphone|walkie talkie'), verb: 'call someone on', pool: null, dur: [7, 10] },
  { kind: 'vroom', re: W('toy train|train|toy boat|boat|sailboat|toy rocket|rocket|spaceship|robot|toy robot|robot toy'), verb: 'play with', pool: null, dur: [9, 13] },
  { kind: 'build', re: W('blocks|block|building blocks|lego|puzzle|jigsaw|sandcastle|sand castle|dominoes|domino|card tower'), verb: 'build with', pool: null, dur: [8, 12] },
  { kind: 'dice', re: W('dice|die|marbles|marble|jacks'), verb: 'play with', pool: null, dur: [8, 12] },
  { kind: 'slinky', re: W('slinky|spring'), verb: 'play with', pool: null, dur: [5, 7] },
  { kind: 'snowball', re: W('snowball'), verb: 'throw', pool: null, dur: [6, 8] },
  { kind: 'snowman', re: W('snowman|snow woman|snowwoman|snow witch'), verb: 'decorate', pool: null, dur: [7, 9] },
  { kind: 'warm', re: W('campfire|bonfire|fireplace|fire pit|firepit|stove|brazier'), verb: 'warm up by', pool: null, dur: [14, 22] },
  { kind: 'gaze', re: W('storm cloud|thundercloud|cloud|rainbow|sun|moon|star|planet|lightning|lightning bolt|tornado|volcano|raindrop|aurora|galaxy|comet tail'), verb: 'look at', pool: null, dur: [5, 8] },
  { kind: 'splash', re: W('puddle|mud|mud puddle|sand|sandpit|sandbox|leaf pile'), verb: 'play in', pool: null, dur: [6, 9] },
  { kind: 'tend', re: W('cactus|tree|pine tree|palm tree|oak tree|bonsai|potted plant|houseplant|plant|clover|four leaf clover|bamboo|seed|seeds|sapling|fern|herb|succulent|sprout|vine|bush|shrub'), verb: 'look after', pool: null, dur: [6, 9] },
  { kind: 'twig', re: W('stick|twig|branch'), verb: 'play with', pool: null, dur: [6, 9] },
  { kind: 'admire', re: W('leaf|maple leaf|autumn leaf|rock|pebble|stone|crystal|diamond|gem|gemstone|jewel|ruby|emerald|sapphire|pearl|shell|seashell|conch|feather|pinecone|pine cone|acorn|ice cube|icicle|snowflake|treasure|gold|nugget|spiderweb|cobweb|fossil|geode|amethyst|quartz|button|bead'), verb: 'look at', pool: null, dur: [5, 7] },
  { kind: 'key', re: W('key|keys|lock|padlock|skeleton key'), verb: 'use', pool: null, dur: [6, 12] },
  { kind: 'compass', re: W('compass'), verb: 'follow', pool: null, dur: [8, 12] },
  { kind: 'wave', re: W('flag|bunting|banner|pennant|streamer'), verb: 'wave', pool: null, dur: [7, 10] },
  { kind: 'sign', re: W('signpost|sign|road sign|street sign|notice board'), verb: 'read', pool: null, dur: [4, 6] },
  { kind: 'dance', re: W('skeleton|skelly'), verb: 'dance with', pool: null, dur: [5, 7] },
  { kind: 'carry', re: /./, verb: 'pick up', pool: 'use_carry', dur: [5, 9] },
];
export function useFor(it) {
  if (!it || it.dead) return null;
  if (it.tags?.edible) return { kind: 'eat', verb: 'eat', pool: null };
  // the name decides first; the art shape only helps when the name says nothing (a towel is drawn like a blanket, but it's a towel)
  const s1 = `${it.name} ${it.key || ''}`.toLowerCase();
  let u = USES.find((x) => x.re.test(s1)) || null;
  if (!u || u.kind === 'carry') u = USES.find((x) => x.re.test(`${s1} ${it.spec?.shape || ''}`.toLowerCase())) || u;
  // living animals get petted (cuddly toys, rubber ducks and the like matched earlier, so they stay toys)
  if ((!u || u.kind === 'carry' || u.kind === 'kick') && isPet(it)) return PET_USE;
  return u;
}
const PET_USE = { kind: 'pet', re: /$^/, verb: 'pet', pool: null, dur: [6, 9] };

export class Uses {
  constructor(game) {
    this.g = game; this.active = new Map(); this.outfits = []; this.checkT = 2;
    game.uses = this;
    const prev = game.onInspected;
    game.onInspected = (c, it) => { prev?.(c, it); if (!this.active.has(c.id) && chance(0.55)) this.start(c, it, { auto: true }); };
    const prevCmd = game.onCommand;
    game.onCommand = (cmd, arg = '') => {
      if (cmd === 'use' || cmd === 'wear' || cmd === 'sit' || cmd === 'read' || cmd === 'ride') { this.command(cmd, arg); return true; }
      return prevCmd ? prevCmd(cmd, arg) : false;
    };
    const chat = game.chat, origTalk = chat.talk.bind(chat);
    chat.talk = async (text) => { try { if (this.fromChat(text)) return; } catch (e) { console.warn(e); } return origTalk(text); };
  }
  say(c, pool, it, emotion) { try { const r = lineFor(c, pool, { ...this.g.chat.env(c), itemName: it?.name || 'thing', noExtras: true }); this.g.speech.say(c, r.text, emotion || r.emotion || 'happy', { hold: 2 }); this.g.chat.pushLog?.(c.name, r.text); } catch (e) { console.warn(e); } }
  kindFor(it) { return useFor(it)?.kind || null; }
  busy(it) { for (const u of this.active.values()) if (u.it === it) return true; return false; }

  // ---------- asking ----------
  findItem(q) {
    const g = this.g, items = g.items?.live() || [];
    const n = String(q || '').toLowerCase().replace(/^(the|a|an|my|your|that|this)\s+/, '').trim();
    if (!n) return null;
    return items.find((i) => i.name === n) || items.find((i) => i.name.includes(n) || n.includes(i.name) || (i.key || '').includes(n)) || null;
  }
  command(cmd, arg) {
    const g = this.g, c = g.chat.target();
    if (!c || g.scene !== 'game') return;
    let it = this.findItem(arg);
    if (!it && !arg && cmd !== 'use') it = this.nearestUsable(c, 2, cmd);
    if (!it) { g.ui.toast(arg ? `There's no ${arg} here. /spawn ${arg} first?` : 'Try /use drum, /wear crown, /sit chair'); return; }
    if (!this.start(c, it, { asked: true })) g.chat.say(c, pick([`i'm not sure how to use the ${it.name}.`, `hmm, what do you do with a ${it.name}?`]), 'thinking');
  }
  fromChat(text) {
    const g = this.g;
    const n = text.toLowerCase().replace(/[’`]/g, "'").replace(/[!?.]+$/, '').trim();
    const m = n.match(/^(?:can you |could you |please |go |try (?:to )?|let'?s |will you )?(wear|put on|sit (?:on|in)|lie (?:on|in)|sleep (?:on|in)|nap (?:on|in)|play (?:the|with)|read|ride|use|hug|cuddle|open|water(?: the flowers with)?|kick|blow bubbles with|stir|bounce on|swing on|fly|look (?:through|in|at)|pick up|carry|hold|smell|eat|drink)\s+(.+?)(?: please)?$/);
    if (!m) return false;
    const it = this.findItem(m[2]);
    if (!it) return false;
    const c = g.chat.target(); if (!c) return false;
    g.chat.pushLog('you', text);
    g.chat.lastMsgAt = Date.now();
    if (!this.start(c, it, { asked: true, verb: m[1] })) g.chat.say(c, pick([`hmm, i'm not sure how to do that with the ${it.name}.`, `the ${it.name}? how?`]), 'thinking');
    return true;
  }
  /** You dropped something onto them. */
  offer(c, it) { if (this.active.has(c.id) || !useFor(it) || useFor(it).kind === 'carry') return false; return this.start(c, it, { asked: true, offered: true }); }

  nearestUsable(c, maxD = 0.5, cmd = null) {
    const g = this.g; let best = null, bd = maxD;
    for (const it of g.items?.live() || []) {
      if (it.held || it.carriedBy || it.wornBy || this.busy(it) || this.outfits.some((o) => o.it === it)) continue;
      const u = useFor(it); if (!u || u.kind === 'eat') continue;
      if (cmd === 'wear' && u.verb !== 'wear') continue;
      if (cmd === 'sit' && !['sit', 'sleep', 'swing', 'rock'].includes(u.kind)) continue;
      if (cmd === 'read' && u.kind !== 'read') continue;
      if (cmd === 'ride' && !['ride', 'skate'].includes(u.kind)) continue;
      const d = dist(c.x, c.y, it.x, it.y); if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  // ---------- running a use ----------
  start(c, it, opts = {}) {
    const g = this.g;
    if (!it || it.dead || it.held) return false;
    let u = useFor(it); if (!u) return false;
    if (opts.verb && /^(pick up|carry|hold)$/.test(opts.verb) && u.verb !== 'wear') u = USES[USES.length - 1];
    if (u.kind === 'eat') { c.brain?.set('eat', 14, it); return true; }
    { const S = g.social?.convo; if (S && (S.a === c || S.b === c)) { try { const t0 = g.social.t; g.social.end(true); g.social.t = Math.max(g.social.t, t0); } catch { /* fine */ } } }
    if (this.busy(it) || (it.wornBy && it.wornBy !== c)) return false;
    if (it.treasured && it.nestOwner && it.nestOwner !== c.name && it.nestOwner !== 'you' && !opts.asked) return false;
    if (u.kind === 'sleep' && !opts.asked && !opts.tired && (c.brain?.s.energy ?? 70) > 55) return false;
    if (u.kind === 'umbrella' && !opts.asked && g.weather !== 'rain') return false;
    // things that get used up or are loud: mostly only when asked
    if (!opts.asked && (u.kind === 'potion' || (u.kind === 'clock' && /alarm/.test(it.name)) || (u.kind === 'tend' && /seed/.test(it.name))) && chance(0.75)) return false;
    // keep wearing the hat while doing something else
    const cur = this.active.get(c.id);
    if (cur && cur.u.verb === 'wear' && cur.phase === 'use' && u.verb !== 'wear') { this.active.delete(c.id); c.using = null; this.outfits.push({ c, it: cur.it, until: g.time + Math.max(12, cur.dur - cur.t), unit0: cur.unit0 }); }
    this.stop(c, true);
    if (c.anim.sleeping) c.brain?.wake();
    const dur = rand(...u.dur) * (opts.asked ? 1 : 0.85);
    const st = { c, it, u, t: 0, dur, phase: 'go', beat: 0, asked: !!opts.asked, tired: !!opts.tired };
    this.active.set(c.id, st);
    c.using = st;
    c.brain?.set('use', dur + 12);
    // walk over (wearing/holding things that were dropped on you needs no walk)
    if (opts.offered) st.phase = 'begin';
    else { const sp = this.goSpot(st); c.moveTo(sp.x, sp.y, 0.26); }
    return true;
  }
  /** Where to stand to start: chairs are approached from the front (she turns round and hops up). */
  goSpot(st) {
    const { it, u } = st;
    if (u.kind === 'sit') { const p = this.g.renderer.camera.position, a = Math.atan2(p.x - it.x * WU, p.z - it.y * WU); return { x: it.x + Math.sin(a) * 0.09, y: it.y + Math.cos(a) * 0.09 }; }
    // big or hot things: stand beside them (a little to the camera side so you can see both), not in them
    if (STAND.has(u.kind)) { const p = this.g.renderer.camera.position, a = Math.atan2(p.x - it.x * WU, p.z - it.y * WU) + (st.side ??= (Math.random() < 0.5 ? -0.7 : 0.7)), R = (it.r || 0.05) + 0.07; return { x: it.x + Math.sin(a) * R, y: it.y + Math.cos(a) * R }; }
    return { x: it.x + (u.perch ? 0 : 0.06), y: it.y + (u.perch ? 0.005 : 0.03) };
  }
  begin(st) {
    const { c, it, u } = st, g = this.g;
    st.phase = 'use'; st.t = 0;
    c.stop(); c.lookAt(it.x, it.y, 1.2);
    if (u.verb === 'wear' || u.kind === 'umbrella' || u.kind === 'ride' || u.kind === 'skate' || u.kind === 'kite') {
      it.carriedBy = null; it.wornBy = c; it.wornAt = u.at; it.wornDX = u.kind === 'kite' ? -0.14 : 0; it.wornSpin = u.kind === 'skate' ? 0 : 0;
      st.unit0 = it.unit; const cap = u.kind === 'kite' ? 0.9 : u.verb === 'wear' ? 0.5 : u.kind === 'umbrella' ? 0.8 : 0.7;
      if (it.unit > cap) it.unit = cap;
      g.audio.sfx('pop', { pitch: 1.2 });
    } else if (['read', 'cuddle', 'light', 'water', 'carry', 'paint', 'bubbles', 'look', 'crystal', 'photo', 'kick', 'throw', 'spin', 'squeeze'].includes(u.kind) && it.tags?.size !== 'large' && u.kind !== 'kick') {
      it.carry(c, st.dur + 2);
    }
    if (u.perch && !['sit', 'swing'].includes(u.kind)) { c.x = it.x; c.y = it.y + 0.004; c.ground = Math.max(0.01, it.h * u.perch); c.vz = 0.5; c.z = Math.max(c.z, 0.01); if (u.kind !== 'bounce') c.anim.sitting = true; }
    try { beginAct(this, st); } catch (e) { console.warn('use begin', e); }
    if (u.kind === 'read') c.anim.sitting = true;
    if (u.pool && (st.asked || (chance(0.75) && !g.speech.sayingFor(c)))) this.say(c, u.pool, it);
    noteItemOpinion(c, it.name, 0.15);
    const k = (c.data.used ||= {}); k[u.kind] = (k[u.kind] || 0) + 1;
    if ((k[u.kind] === 1 || st.asked) && chance(0.6)) remember(c, { what: `use:${u.kind}:${it.name}`, clause: `i got to ${u.verb} the ${it.name}`, kind: 'item', valence: 0.6, item: it.name, activity: `${u.verb.split(' ')[0]}ing the ${it.name}`.replace('eing', 'ing') });
    g.save.data.flags.uses = (g.save.data.flags.uses || 0) + 1;
  }
  tick(st, dt) {
    try { if (tickAct(this, st, dt)) return; } catch (e) { console.warn('use act', e); }
    const { c, it, u } = st, g = this.g, P = g.particles;
    st.beat -= dt;
    const every = (s) => { if (st.beat <= 0) { st.beat = s; return true; } return false; };
    switch (u.kind) {
      case 'music': {
        if (it.carriedBy !== c && dist(c.x, c.y, it.x, it.y) > 0.12) c.moveTo(it.x + 0.06, it.y + 0.03, 0.2);
        c.armTarget = 1; c.anim.leanExtra = Math.sin(st.t * 7) * 0.12;
        if (every(/drum|tambourine|maracas/.test(it.name) ? 0.32 : 0.42)) {
          g.audio.instrument(it.name, 67 + pick(PENTA) + (/flute|harp|music box|bell|triangle/.test(it.name) ? 12 : 0), { step: (st.bn = (st.bn || 0) + 1) });
          P.spawn('note', it.x + rand(-0.04, 0.04), it.y, it.z + it.h, { text: pick(['♪', '♫', '♬']), vz: 0.15, color: pick(['#ffe39b', '#ffb3c7', '#9fe3c8', '#c9b8ff']), life: 1.3, size: 0.05 });
          it.squash = 0.2;
        }
        // friends nearby dance along
        if (!st.danced && st.t > 1.5) { st.danced = true; for (const o of g.world.characters) if (o !== c && !o.anim.sleeping && !o.using && dist(o.x, o.y, c.x, c.y) < 0.7 && ['idle', 'wander'].includes(o.brain?.state) && chance(0.7)) o.dance(Math.min(5, st.dur - 1)); }
        break;
      }
      case 'water': {
        if (!st.goal) { const plants = (g.items.live() || []).filter((i) => i !== it && /flower|rose|tulip|sunflower|daisy|lily|lavender|tree|plant|cactus|bonsai|clover|bamboo|seed|mushroom/.test(i.name)); st.goal = plants.sort((a, b) => dist(c.x, c.y, a.x, a.y) - dist(c.x, c.y, b.x, b.y))[0] || { x: clamp(c.x + rand(-0.2, 0.2), -0.6, 0.6), y: clamp(c.y + rand(-0.15, 0.15), -0.5, 0.5), ground: true }; c.moveTo(st.goal.x + 0.07, st.goal.y + 0.03, 0.2); }
        if (c.arrived(0.05)) {
          c.lookAt(st.goal.x, st.goal.y, 1); c.anim.leanExtra = 0.25;
          if (every(0.12)) P.spawn('sparkle', st.goal.x + rand(-0.03, 0.03), st.goal.y, 0.1, { color: '#9fd8ff', vz: -0.2, life: 0.6, size: 0.02 });
          if (!st.grew && st.t > 3 && !st.goal.ground) { st.grew = true; const t0 = st.goal.unit0 ||= st.goal.unit; st.goal.unit = Math.min(t0 * 1.6, st.goal.unit * 1.15); st.goal.squash = 0.3; P.burst('sparkle', st.goal.x, st.goal.y, st.goal.h, 8, { color: '#b5f2c2' }); g.audio.sfx('sparkle'); }
        }
        break;
      }
      case 'cuddle': c.setEmotion('love', 0.5); if (every(0.9)) { P.spawn('heart', c.x + rand(-0.04, 0.04), c.y, c.headHeight * 0.8, { vz: 0.2, life: 1.3, size: 0.03 }); c.kick(0.9); } break;
      case 'read': c.setEmotion(st.t % 6 < 4.5 ? 'thinking' : 'surprised', 0.4); if (every(2.4)) c.emote(pick(['📖', '!', '?', '…', '✨']), '#fff1dc'); break;
      case 'bounce': if (c.z <= (c.ground || 0) + 0.002) { c.vz = 0.75; c.kick(1.25); g.audio.sfx('boing', { pitch: rand(0.9, 1.3) }); it.squash = 0.35; } c.setEmotion('joy', 0.4); break;
      case 'swing': c.anim.leanExtra = Math.sin(st.t * 3) * 0.35; c.x = it.x + Math.sin(st.t * 3) * 0.02; break;
      case 'slide': if (every(2.4)) { c.ground = 0; c.moveTo(clamp(it.x + 0.16, -0.8, 0.8), it.y + 0.02, 0.5); c.anim.sitting = true; g.after(1.2, () => { if (c.using === st) { c.moveTo(it.x, it.y + 0.004, 0.3); g.after(0.9, () => { if (c.using === st) { c.x = it.x; c.ground = it.h * u.perch; c.vz = 0.6; } }); } }); g.audio.sfx('whoosh'); } break;
      case 'ride': c.ground = Math.min(0.22, c.ground + dt * 0.12) + Math.sin(st.t * 2) * 0.01; if (c.arrived(0.04) || every(2.5)) c.moveTo(rand(-0.6, 0.6), rand(-0.5, 0.5), 0.34); if (chance(dt * 6)) P.spawn('sparkle', c.x, c.y, c.z, { color: '#ffe39b', life: 0.6, size: 0.02 }); break;
      case 'skate': if (c.arrived(0.04) || every(2)) c.moveTo(rand(-0.6, 0.6), rand(-0.5, 0.5), 0.45); c.anim.leanExtra = 0.15 * (c.facing || 1); break;
      case 'kite': if (c.arrived(0.04)) c.moveTo(rand(-0.6, 0.6), rand(-0.5, 0.5), 0.3); it.wornSpin = Math.sin(st.t * 2) * 0.6; break;
      case 'look': c.lookAt(c.x + (c.facing || 1) * 0.2, c.y - 0.5, 1); c.anim.leanExtra = -0.15; if (every(2)) c.emote(pick(['✨', '⭐', '!', '🌙']), '#ffe39b'); break;
      case 'mirror': if (every(1.4)) { c.facing *= -1; c.setEmotion(pick(['joy', 'playful', 'shy', 'surprised']), 1.2); if (chance(0.5)) g.audio.sfx('giggle', { pitch: c.look.voice }); } break;
      case 'crystal': if (every(0.25)) P.spawn('sparkle', it.x + rand(-0.04, 0.04), it.y, it.z + it.h * rand(0.5, 1.2), { color: pick(['#c9b8ff', '#9fe3c8', '#ffe39b']), life: 0.8, size: 0.025 }); c.armTarget = 1; break;
      case 'photo': if (!st.flash && st.t > 1.5) { st.flash = true; P.burst('sparkle', c.x, c.y, c.headHeight, 14, { color: '#ffffff' }); g.audio.sfx('click'); for (const o of g.world.characters) if (o !== c && !o.anim.sleeping) { o.setEmotion('joy', 1.5); o.lookAt(c.x, c.y, 1.5); } } break;
      case 'open': if (!st.opened && st.t > 1.2) { st.opened = true; this.openSurprise(c, it); } break;
      case 'bubbles': if (every(0.18)) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.z + it.h + 0.02, { color: pick(['#cfe4ff', '#ffd6f2', '#e6fff4']), vz: 0.12 + Math.random() * 0.1, vx: rand(-0.05, 0.05), life: 1.6, size: 0.035 }); c.anim.leanExtra = 0.08; break;
      case 'stir': c.anim.leanExtra = Math.sin(st.t * 5) * 0.2; if (every(0.3)) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.z + it.h * 0.9, { color: /cauldron/.test(it.name) ? '#9fe3a8' : '#f5e6d3', vz: 0.1, life: 0.9, size: 0.025 }); if (!st.brewed && st.t > 4 && /cauldron/.test(it.name) && chance(0.4)) { st.brewed = true; this.spawnNear(it, 'potion'); } else if (st.t > 4) st.brewed = true; break;
      case 'paint': if (every(0.5)) { P.burst('confetti', c.x + (c.facing || 1) * 0.06, c.y + 0.02, 0.01, 2, {}); c.facing *= chance(0.3) ? -1 : 1; } c.armTarget = 1; break;
      case 'light': if (c.arrived(0.04) || every(3)) c.moveTo(rand(-0.55, 0.55), rand(-0.45, 0.45), 0.14); if (chance(dt * 4)) P.spawn('sparkle', it.x, it.y, it.z + 0.04, { color: '#ffe39b', life: 0.8, size: 0.02 }); break;
      case 'wish': if (!st.wished && st.t > 1.5) { st.wished = true; c.setEmotion('content', 3); P.burst('sparkle', it.x, it.y, it.z + it.h, 12, { color: '#ffe39b' }); g.audio.sfx('chime', { pitch: c.look.voice }); } break;
      case 'kick': if (!st.kicked && dist(c.x, c.y, it.x, it.y) < 0.09) { st.kicked = true; const a = Math.atan2(it.y - c.y, it.x - c.x) + rand(-0.4, 0.4); it.vx = Math.cos(a) * 0.9; it.vy = Math.sin(a) * 0.7; it.vz = 0.6; it.vspin = 8; g.audio.sfx('boing', { pitch: 1.2 }); c.jump(0.3); st.beat = 1; } else if (st.kicked && every(1.6) && st.t < st.dur - 1.5) { st.kicked = false; c.moveTo(it.x - 0.05, it.y + 0.02, 0.32); } else if (!st.kicked) c.moveTo(it.x - 0.04, it.y + 0.01, 0.32); break;
      case 'smell': c.anim.leanExtra = 0.2; if (every(1.4)) { P.spawn('heart', it.x, it.y, it.z + it.h, { vz: 0.12, life: 1, size: 0.025 }); c.setEmotion('content', 1); } break;
      case 'umbrella': if (g.weather === 'rain') c.setEmotion('content', 0.5); else { it.wornSpin = 3; } break;
      case 'throw': {
        // pick it up, wind up, let it fly, trot after it, pick it up again
        st.sub ||= 'hold';
        if (st.sub === 'hold') {
          if (it.carriedBy !== c) it.carry(c, 30);
          c.armTarget = 0.6;
          if ((st.hold = (st.hold || 0) + dt) > 0.9) {
            const a = Math.atan2(it.y - c.y, it.x - c.x) || 0, ang = st.throwA ?? (Math.atan2(-c.y, -c.x) + rand(-0.9, 0.9));   // roughly toward the middle
            st.throwA = undefined;
            it.carriedBy = null; c.armTarget = 1; c.kick(1.12);
            const sp = /frisbee|disc|boomerang/.test(it.name) ? 0.7 : 0.5;
            it.vx = Math.cos(ang) * sp; it.vy = Math.sin(ang) * sp * 0.85; it.vz = 0.55; it.z = Math.max(it.z, c.headHeight * 0.6); it.glideT = 3; it.vspin = 0;
            if (/boomerang/.test(it.name)) st.boom = ang;
            g.audio.sfx('whoosh', { pitch: rand(1.1, 1.3) });
            st.sub = 'fly'; st.hold = 0; st.flyT = 0; c.lookAt(c.x + Math.cos(ang), c.y + Math.sin(ang), 2);
            if (chance(0.35) && !g.speech.sayingFor(c)) this.say(c, u.pool, it);
            void a;
          }
        } else if (st.sub === 'fly') {
          st.flyT += dt; c.lookAt(it.x, it.y, 0.5);
          if (st.boom !== undefined && st.flyT > 0.8 && st.flyT < 1.6) { it.vx -= Math.cos(st.boom) * dt * 1.1; it.vy -= Math.sin(st.boom) * dt * 0.9; }
          if (chance(dt * 8) && it.z > 0.02) P.spawn('sparkle', it.x, it.y, it.z, { color: '#fff1dc', life: 0.5, size: 0.015 });
          if ((it.z <= 0.005 && st.flyT > 0.4) || st.flyT > 4) { st.sub = 'fetch'; c.armTarget = 0; c.setEmotion('playful', 1); }
        } else {
          c.moveTo(it.x - 0.03, it.y + 0.02, 0.34);
          if (dist(c.x, c.y, it.x, it.y) < 0.08) { st.sub = 'hold'; st.hold = 0; c.jump(0.25); }
        }
        break;
      }
      case 'spin': {
        if (!st.set && st.t > 0.6) { st.set = true; if (/top|dreidel/.test(it.name)) { it.carriedBy = null; it.x = c.x + (c.facing || 1) * 0.07; it.y = c.y + 0.03; it.z = 0.02; } }
        if (it.carriedBy === c || /top|dreidel/.test(it.name)) it.spin += dt * (14 - Math.min(10, st.t)); 
        if (/yo-?yo/.test(it.name) && it.carriedBy === c) { it.z = c.headHeight * 0.38 - Math.abs(Math.sin(st.t * 3)) * c.headHeight * 0.3; }
        c.armTarget = /top|dreidel/.test(it.name) ? 0 : 0.8; c.lookAt(it.x, it.y, 0.5);
        if (every(1.2)) { c.setEmotion(pick(['joy', 'playful', 'curious']), 1); if (/top|dreidel/.test(it.name)) { it.vspin = 0; } }
        if (chance(dt * 4)) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.z + it.h * 0.6, { color: pick(['#ffe39b', '#9fe3c8', '#ffb3c7']), life: 0.6, size: 0.016 });
        break;
      }
      case 'squeeze': {
        c.armTarget = 0.7;
        if (every(rand(0.6, 1.1))) { it.squash = 0.45; g.audio.sfx('squeak', { pitch: rand(1.3, 1.7) }); c.setEmotion(pick(['joy', 'playful']), 0.8); if (chance(0.4)) c.jump(0.18); P.spawn('note', it.x, it.y, it.z + it.h, { text: pick(['♪', '!', '♥']), vz: 0.15, color: '#ffe39b', life: 0.9, size: 0.04 }); }
        if (chance(dt * 0.4)) c.moveTo(c.x + rand(-0.15, 0.15), c.y + rand(-0.1, 0.1), 0.18);
        break;
      }
      case 'carry': if (c.arrived(0.04) || every(3)) c.moveTo(rand(-0.55, 0.55), rand(-0.45, 0.45), 0.2); break;
    }
  }
  openSurprise(c, it) {
    const g = this.g;
    g.particles.burst('confetti', it.x, it.y, it.z + it.h, 22); g.audio.sfx('pop'); g.audio.sfx('chime', { pitch: 1.2 });
    c.setEmotion('joy', 2); c.jump(0.4);
    it.remove();
    const inside = pick(['rubber duck', 'cupcake', 'star', 'teddy bear', 'balloon', 'crown', 'marbles', 'yo-yo', 'pearl', 'crystal', 'cookie', 'spinning top', 'music box', 'flower', 'feather', 'key']);
    this.spawnNear(it, inside, (n) => g.after(0.4, () => { if (!g.speech.sayingFor(c)) g.speech.say(c, pick([`a ${n.name}!`, `ooh! it was a ${n.name}!`, `there was a ${n.name} inside!`]), 'joy'); }));
  }
  spawnNear(it, name, then) {
    const g = this.g;
    resolveItem(name).then((r) => { if (r.status !== 'ok') return; const [n] = g.items.spawn(r.spec, 1, { x: it.x, y: it.y }); n.vz = 0.6; then?.(n); }).catch(() => {});
  }
  stop(c, quiet = false) {
    const st = this.active.get(c.id); if (!st) return;
    const { it, u } = st, g = this.g;
    this.active.delete(c.id); c.using = null;
    try { stopAct(this, st); } catch (e) { console.warn('use stop', e); }
    if (it.wornBy === c) { it.wornBy = null; it.vz = 0.35; it.vx = (c.facing || 1) * 0.12; }
    if (st.unit0) it.unit = st.unit0;
    if (it.carriedBy === c) it.carriedBy = null;
    if (c.ground) { c.ground = 0; c.vz = 0.35; }
    c.anim.sitting = false; c.anim.leanExtra = 0; c.armTarget = 0;
    if (u.kind === 'sleep' && c.forcedSleep) { c.forcedSleep = false; c.brain?.wake(); }
    if (!quiet && c.brain?.state === 'use') c.brain.set('idle', rand(1.5, 3));
    if (!quiet && !it.dead && st.phase === 'use' && st.t > 2) c.brain?.add?.('mood', 3);
  }
  /** The item was grabbed away. */
  release(it) {
    for (const st of [...this.active.values()]) if (st.it === it) this.stop(st.c);
    this.outfits = this.outfits.filter((o) => { if (o.it !== it) return true; if (o.unit0) it.unit = o.unit0; return false; });
  }
  updateOutfits() {
    const g = this.g;
    this.outfits = this.outfits.filter((o) => {
      const gone = o.it.dead || o.it.wornBy !== o.c || !g.world.characters.includes(o.c);
      if (gone || g.time > o.until) { if (o.it.wornBy === o.c) { o.it.wornBy = null; o.it.vz = 0.35; } if (o.unit0) o.it.unit = o.unit0; return false; }
      return true;
    });
  }

  update(dt) {
    const g = this.g;
    this.updateOutfits();
    try { seekBed(this); } catch (e) { console.warn('seek bed', e); }
    for (const st of [...this.active.values()]) {
      const { c, it } = st;
      try {
        if (it.dead && st.u.kind !== 'open') { this.stop(c); continue; }
        if (it.held || !g.world.characters.includes(c) || c.brain?.state === 'flee' || (c.brain?.state !== 'use' && !(st.u.kind === 'sleep' && c.anim.sleeping))) { this.stop(c); continue; }
        st.t += dt;
        if (st.phase === 'go') {
          if (st.u.kind !== 'kick') { const sp = this.goSpot(st); c.moveTo(sp.x, sp.y, 0.26); }
          const d = dist(c.x, c.y, it.x, it.y);
          if (d < (st.u.perch ? 0.1 : 0.12) || (c.arrived(0.04) && d < Math.max(0.2, (it.r || 0) + 0.15)) || (st.t > 5 && d < Math.max(0.25, (it.r || 0) + 0.2)) || st.u.kind === 'kick' && st.t > 0.1) this.begin(st);
          else if (st.t > 9) { this.stop(c); continue; }
        } else {
          if (st.u.perch && !['slide', 'swing'].includes(st.u.kind) && !(st.u.kind === 'sit' && st.sub !== 'sit')) { c.x = it.x; c.y = it.y + 0.004; c.stop(); it.vx = it.vy = 0; }
          this.tick(st, dt);
          if (st.t > st.dur || (st.u.kind === 'open' && st.opened && st.t > 2.5)) this.stop(c);
        }
      } catch (e) { console.warn('use', e); this.stop(c); }
    }
    // now and then, someone idle picks up something nearby and uses it
    if (g.scene !== 'game') return;
    this.checkT -= dt;
    if (this.checkT > 0) return;
    this.checkT = rand(4, 8);
    const free = g.world.characters.filter((c) => !c.using && !c.busyWith && !c.anim.sleeping && !c.action && ['idle', 'wander'].includes(c.brain?.state) && (c.data.lastUse || 0) < Date.now() - 15000);
    const c = pick(free); if (!c) return;
    const it = this.nearestUsable(c, 0.55);
    if (!it) return;
    const play = c.data.traits?.playfulness ?? 0;
    if (!chance(0.35 + play * 0.15)) return;
    if (this.start(c, it, { auto: true })) c.data.lastUse = Date.now();
  }
}
