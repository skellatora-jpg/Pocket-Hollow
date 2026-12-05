// Phase 15: the magic system. Every friend is a little witch with mana, focus and an affinity for six schools.
// Casting is animated (flourish, glowing runes, a spoken incantation in their own spell-words, then a burst);
// spells can fizzle, backfire (harmlessly and funnily) or shine brighter, and skill grows with practice.
// Friends cast on their own (pranks, weather, flowers, practice), react to pranks by personality,
// fall into a gentle pranks war that always ends in making up, and teach each other spells they like.
import * as THREE from 'three';
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { isBlocked } from '../catalogue.js';
import { nightness } from '../render.js';
import { rand, pick, chance, clamp, dist, TAU } from '../util.js';
import { SPELLS, SPELL, SCHOOLS, SCHOOL_IDS, EFFECTS, MODS, ELEMENTS, OBJECT, OBJECTS, PRANKS, composeSpell, incantation, stars, MASTERY_STEPS } from './spells.js';
import { SpellFx } from './effects.js';
import { SpellVisuals } from './spell-visuals.js';
import { AttackFX } from './attacks.js';
import { SpellBook } from './spellbook.js';

const RUNES = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᛁ', 'ᛃ', 'ᛇ', '✦', '☽', '✧', '❋'];
const SPECIES_AFF = { witch: { sparkle: 0.15 }, hedgewitch: { nature: 0.2 }, alchemist: { tinker: 0.2 }, starseer: { dream: 0.1, star: 0.15 }, wizard: { star: 0.12, tinker: 0.1 } };
const ASK_RE = /\b(cast|spell|magic|conjure|summon|enchant|abracadabra)\b|\bcan you (make|turn|change|float|shrink|grow)\b|\bmake it (rain|snow|sunny|stop|night|morning|day)|\bturn (the |my |that |this )?[a-z]+ into\b|\bplease (make|turn)\b/i;
const CACHE_KEY = 'pockethollow.spells';
const loadCache = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { return {}; } };
const saveCache = (c) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch { /* */ } };

export class Magic {
  constructor(game) {
    this.g = game; game.magic = this;
    const d = game.save.data;
    d.magic ||= {};
    const M = d.magic;
    M.spells ||= SPELLS.filter((s) => s.unlock.by === 'start').map((s) => s.id);
    M.objects ||= {};        // id -> count owned
    M.recent ||= [];
    M.casts ||= 0; M.pranks ||= 0; M.wars ||= 0; M.taught ||= 0; M.crits ||= 0; M.backfires ||= 0;
    M.seenUnlocks ||= [];
    this.M = M;
    this.fx = new SpellFx(this);
    try { this.vis = new SpellVisuals(game); } catch (e) { console.warn('spell visuals', e); this.vis = null; }
    try { this.atk = new AttackFX(game); } catch (e) { console.warn('attack fx', e); this.atk = null; }
    this.book = new SpellBook(this);
    this.casting = new Map();  // char id -> cast state (for the rune circle)
    this.autoT = new Map();
    this.war = null; this.lesson = null;
    this.cache = loadCache();
    this.boost = null;         // potion: { kind, until }
    this.familiars = new Map();
    // restore anything a spell left behind if the page closed mid-spell (old colours, voices)
    for (const c of game.world.characters) this.cleanLeftovers(c);
    const prevAdd = game.onCharacterAdded; game.onCharacterAdded = (c) => { prevAdd?.(c); this.cleanLeftovers(c); };
    // commands
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'cast') { this.castCommand(arg); return true; }
      if (cmd === 'spellbook' || cmd === 'spells' || cmd === 'grimoire') { this.book.open(arg); return true; }
      if (cmd === 'magic') { game.pocketMenu?.show('magic'); return true; }
      if (cmd === 'prank') { this.prankCommand(arg); return true; }
      if (cmd === 'equip') { this.equipCommand(arg); return true; }
      if (cmd === 'potion' || cmd === 'drink') { this.drinkCommand(arg); return true; }
      if (cmd === 'spellteach' || cmd === 'teachspell') { this.lessonCommand(arg); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    (game.panels ||= {}).magic = (menu) => this.panel(menu);
    // "can you make it rain?" in plain chat
    const chat = game.chat, origTalk = chat.talk.bind(chat);
    chat.talk = async (text) => { try { if (ASK_RE.test(text) && this.fromChat(text)) return; } catch (e) { console.warn(e); } return origTalk(text); };
    // unlock routes: quests, rare events, recipes
    const sh = game.shards;
    if (sh?.add) { const add = sh.add.bind(sh); sh.add = (n, why, ...r) => { try { this.onShards(why); } catch (e) { console.warn(e); } return add(n, why, ...r); }; }
    const ix = game.interact;
    if (ix?.combineCmd) { const comb = ix.combineCmd.bind(ix); ix.combineCmd = async (...a) => { const r = await comb(...a); try { if (chance(0.35)) this.unlockBy('recipe', 'mixing things together'); } catch (e) { console.warn(e); } return r; }; }
    const prevDraw = game.onDrawOverlay;
    game.onDrawOverlay = (ctx) => { prevDraw?.(ctx); try { this.draw(ctx); } catch (e) { console.warn(e); } };
  }
  get calm() { return !!this.g.settings.calm; }
  chars() { return this.g.world.characters; }

  // ---------------------------------------------------------------- per-friend magic data
  md(c) {
    const D = (c.data.magic ||= {});
    if (!D.aff) {
      const t = c.data.traits || {}, b = t.boldness || 0, p = t.playfulness || 0, m = t.messiness || 0, sp = SPECIES_AFF[c.look.species] || {};
      D.aff = { sparkle: 0.3 + p * 0.1, mischief: 0.18 + p * 0.25 + b * 0.08, nature: 0.28 - m * 0.08, tinker: 0.2 + m * 0.12, dream: 0.28 - b * 0.12, star: 0.08 + b * 0.06 };
      for (const k of SCHOOL_IDS) D.aff[k] = clamp(D.aff[k] + (sp[k] || 0), 0.05, 0.6);
    }
    D.mana ??= 60; D.mastery ||= {}; D.equip ||= { hat: null, wand: null, charm: null, familiar: null }; D.cd ||= {}; D.prankedBy ||= {}; D.casts ||= 0;
    return D;
  }
  cleanLeftovers(c) { const R = c.data.magicRestore; if (!R) return; if (R.voice) { c.look.voice = R.voice; delete R.voice; } if (R.look) this.fx.restoreLook(c); delete c.data.magicRestore; }
  bonus(c) {
    const D = this.md(c), B = { regen: 0, max: 0, crit: 0, steady: 0, aff: {} };
    const add = (o) => { if (!o) return; const b = o.bonus; for (const k of ['regen', 'max', 'crit', 'steady']) if (b[k]) B[k] += b[k]; if (b.aff) B.aff[b.aff] = (B.aff[b.aff] || 0) + 0.5; };
    for (const id of Object.values(D.equip)) add(OBJECT[id]);
    for (const id of Object.keys(this.M.objects)) { const o = OBJECT[id]; if (o && !o.slot && !o.consumable && this.M.objects[id] > 0) { const b = o.bonus; B.regen += (b.regen || 0) * 0.5; B.crit += (b.crit || 0) * 0.5; B.steady += (b.steady || 0) * 0.5; B.max += (b.max || 0) * 0.5; if (b.aff) B.aff[b.aff] = (B.aff[b.aff] || 0) + 0.25; } }
    if (this.boost && this.boost.until > this.g.time) { const k = this.boost.kind; if (k === 'steady' || k === 'all') B.steady += 0.15; if (k === 'crit' || k === 'all') B.crit += 0.12; if (SCHOOLS[k] || k === 'all') B.boostSchool = k; }
    return B;
  }
  maxMana(c) { return 100 + this.bonus(c).max; }
  focus(c) { const s = c.data.stats || {}; return clamp(((s.energy ?? 70) / 100) * 0.55 + ((s.mood ?? 70) / 100) * 0.45, 0.1, 1); }
  knows(c, id) { return (this.md(c).mastery[id] || 0) > 0; }
  skill(c, spell) {
    const D = this.md(c), B = this.bonus(c);
    return clamp((D.aff[spell.school] || 0.1) * 0.9 + stars(D.mastery[spell.id] || 0) * 0.07 + this.focus(c) * 0.2 + ((B.boostSchool === spell.school || B.boostSchool === 'all') ? 0.2 : 0), 0, 1.2);
  }
  unlocked(id) { return this.M.spells.includes(id); }
  starsEarned() { let n = 0; for (const c of this.chars()) for (const v of Object.values(this.md(c).mastery)) n += stars(v); return n; }

  // ---------------------------------------------------------------- unlocking
  unlock(id, why = '') {
    const s = SPELL[id]; if (!s || this.unlocked(id)) return false;
    this.M.spells.push(id); this.g.save.markDirty?.();
    this.g.ui.toast(`New spell for the book: ${SCHOOLS[s.school].icon} ${s.name}${why ? ' (' + why + ')' : ''}`, { icon: '📖' });
    this.g.audio.sfx('page'); this.g.after(0.25, () => this.g.audio.sfx('sparkle'));
    return true;
  }
  unlockBy(by, why) {
    const cands = SPELLS.filter((s) => s.unlock.by === by && !this.unlocked(s.id));
    if (!cands.length) return false;
    return this.unlock(cands[0].id, why);
  }
  onShards(why) {
    if (why === 'quest' && chance(0.6)) this.unlockBy('quest', 'a thank-you for your help');
    if ((why === 'traveller' || why === 'meteor') && chance(0.7)) this.unlockBy('event', why === 'traveller' ? 'a gift from the traveller' : 'found in the meteor shower');
  }
  checkUnlocks() {
    // mastery routes and the Star school gate
    for (const s of SPELLS) {
      if (this.unlocked(s.id)) continue;
      if (s.unlock.by === 'mastery' && this.chars().some((c) => stars(this.md(c).mastery[s.unlock.of] || 0) >= 3)) this.unlock(s.id, 'mastered the spell before it');
      if (s.unlock.by === 'star' && this.starsEarned() >= 15) { this.unlock(s.id, 'the Star school opens!'); this.g.ui.announce?.('The Star school is open'); }
    }
  }
  buySpell(id) {
    const s = SPELL[id]; if (!s || this.unlocked(id) || s.unlock.by !== 'shards') return false;
    if (s.school === 'star' && !this.unlocked(SPELLS.find((x) => x.school === 'star').id)) { this.g.ui.toast('The Star school opens after 15 mastery stars ✦', { icon: '🌟' }); return false; }
    const sh = this.g.shards; if (!sh || sh.n < s.unlock.price) { this.g.ui.toast(`You need ✦${s.unlock.price} star shards for that one`, { icon: '✦' }); this.g.audio.sfx('error'); return false; }
    sh.spend ? sh.spend(s.unlock.price, 'spell') : (sh.add(-s.unlock.price, 'spend'));
    return this.unlock(id, 'learned from the shop');
  }

  // ---------------------------------------------------------------- objects (wands, hats, charms, familiars, treasures, potions)
  owned(id) { return (this.M.objects[id] || 0) > 0; }
  buyObject(id) {
    const o = OBJECT[id]; if (!o) return false;
    if (this.owned(id) && !o.consumable) return false;
    const sh = this.g.shards; if (!sh || sh.n < o.price) { this.g.ui.toast(`You need ✦${o.price} star shards`, { icon: '✦' }); this.g.audio.sfx('error'); return false; }
    sh.spend ? sh.spend(o.price, 'object') : sh.add(-o.price, 'spend');
    this.give(id);
    return true;
  }
  give(id, quiet = false) {
    const o = OBJECT[id]; if (!o) return;
    this.M.objects[id] = (this.M.objects[id] || 0) + 1; this.g.save.markDirty?.();
    if (!quiet) { this.g.ui.toast(`${o.icon} ${o.name} is yours!`, { icon: '🎁' }); this.g.audio.sfx('hatch'); }
  }
  equip(c, id) {
    const o = OBJECT[id]; if (!c || !o?.slot) return false;
    if (!this.owned(id)) return false;
    const D = this.md(c);
    // one of each object: take it off whoever had it
    for (const o2 of this.chars()) { const E = this.md(o2).equip; if (E[o.slot] === id && o2 !== c) E[o.slot] = null; }
    D.equip[o.slot] = D.equip[o.slot] === id ? null : id;
    this.refreshLooks(true);
    if (D.equip[o.slot]) {
      this.say(c, 'spell_gift', { itemName: o.name.toLowerCase() }, 'joy');
      this.g.particles.burst('sparkle', c.x, c.y, c.headHeight * 0.7, 14, { color: o.col }); this.g.audio.sfx('chime', { pitch: c.look.voice });
      remember(c, { what: 'equip:' + id, clause: `you gave me the ${o.name.toLowerCase()}`, kind: 'gift', valence: 0.7 });
    }
    this.g.save.markDirty?.();
    return true;
  }
  drink(id, c = null) {
    const o = OBJECT[id]; if (!o?.consumable || !this.owned(id)) return false;
    this.M.objects[id]--; c ||= this.g.chat.target();
    const k = o.bonus.boost;
    if (k === 'mana') for (const x of this.chars()) this.md(x).mana = this.maxMana(x);
    else this.boost = { kind: k, until: this.g.time + 180, name: o.name };
    if (c) { c.setEmotion?.('joy', 2); this.g.particles.burst('bubble', c.x, c.y, c.headHeight, 8, { color: o.col, speed: 0.12, lift: 0.4, life: 2 }); this.g.audio.sfx('munch'); }
    this.g.ui.toast(`${o.icon} ${o.name}! ${k === 'mana' ? 'Everyone\'s mana is full.' : 'Spells feel easy for a while.'}`, { icon: '🧪' });
    this.g.save.markDirty?.(); return true;
  }
  refreshLooks(force = false) {
    for (const c of this.chars()) {
      const m = c.model; if (!m) continue;
      if (!force && m === c._magicModel) continue;
      c._magicModel = m;
      const E = this.md(c).equip, col = (id) => OBJECT[id]?.col || null;
      try { m.setEquip({ hat: col(E.hat), wand: col(E.wand), charm: col(E.charm) }); } catch (e) { console.warn('equip', e); }
      // re-apply a hat-like spell effect if the model was rebuilt (colour swaps rebuild it)
      const hat = (this.fx.char.get(c.id) || []).find((f) => f.kind === 'hat' || f.kind === 'backfire');
      if (hat) m.setFx(hat.acc || 'fx_duck', hat.col);
    }
  }

  // ---------------------------------------------------------------- casting
  /** Cast a spell. opts: { target (friend), item, from: 'player' | 'auto' | 'request' | 'teach' | 'prank', force: 'fizzle' | 'ok', quiet }. Resolves to the outcome. */
  cast(c, spell, opts = {}) {
    const g = this.g;
    if (!c || !spell || !g.world.characters.includes(c)) return Promise.resolve(null);
    if (this.casting.has(c.id)) return Promise.resolve(null);
    const D = this.md(c);
    if (c.anim.sleeping) { if (opts.from === 'auto') return Promise.resolve(null); c.brain?.wake?.(); c.forcedSleep = false; }
    const cost = Math.max(2, Math.round(spell.cost * (opts.from === 'teach' ? 0.5 : 1)));
    if (D.mana < cost) { if (opts.from !== 'auto') { this.say(c, 'spell_low_mana', {}, 'sleepy'); g.particles.burst('dust', c.x, c.y, c.headHeight, 4, { speed: 0.1 }); } return Promise.resolve('tired'); }
    D.mana -= cost;
    const E = EFFECTS[spell.effect];
    // pick a target if the effect needs one
    let target = opts.target || null, item = opts.item || null;
    if ((E.on === 'char') && !target) target = E.prank ? this.chars().filter((x) => x !== c).sort((a, b) => dist(c.x, c.y, a.x, a.y) - dist(c.x, c.y, b.x, b.y))[0] || c : c;
    if (E.on === 'item' && !item) item = this.fx.itemsNear(c, 1.2, 1)[0] || null;
    const look = target && target !== c ? target : item;
    c.stop?.(); c.brain?.set?.('idle', spell.castTime + 3);
    if (look) c.lookAt(look.x, look.y, spell.castTime + 1.5); else c.lookAt(...g.chat.cameraSpot(c), spell.castTime + 1);
    const words = incantation(c.id, spell.id);
    const st = { c, spell, t: 0, dur: spell.castTime * (opts.from === 'teach' ? 1.3 : 1), words, cols: ELEMENTS[spell.el]?.cols || ['#fff6c8'], target, item };
    this.casting.set(c.id, st);
    try { st.vis = this.vis?.charge(c, st.cols, st.dur); } catch (e) { console.warn('spell visuals', e); }
    c.armTarget = 1; c.setEmotion?.('thinking', spell.castTime);
    if (!opts.quiet) g.speech.say(c, words, 'playful', { hold: 0.8, speed: 1.4 });
    g.audio.sfx('charge', { pitch: c.look.voice, dur: st.dur });
    return new Promise((resolve) => {
      g.after(st.dur, () => {
        this.casting.delete(c.id); c.armTarget = 0;
        if (!g.world.characters.includes(c)) { st.vis?.release(false); resolve(null); return; }
        let res = 'ok';
        try { res = this.resolve(c, spell, { ...opts, target, item }); } catch (e) { console.warn('cast', e); res = 'fizzle'; }
        st.vis?.release(res === 'ok' || res === 'crit');
        resolve(res);
      });
    });
  }
  resolve(c, spell, opts) {
    const g = this.g, D = this.md(c), B = this.bonus(c), sk = this.skill(c, spell);
    let fizz = clamp(0.32 - sk * 0.32 - B.steady + (this.focus(c) < 0.35 ? 0.08 : 0), 0.03, 0.4);
    if (opts.from === 'player' || opts.from === 'request') fizz *= 0.6;   // they try extra hard for you
    let crit = clamp(0.04 + sk * 0.12 + B.crit, 0.02, 0.4);
    let out = opts.force || (chance(fizz) ? (chance(0.38) ? 'backfire' : 'fizzle') : chance(crit) ? 'crit' : 'ok');
    if (this.calm && out === 'backfire') out = 'fizzle';
    D.cd[spell.id] = g.time + spell.cooldown;
    D.casts++; this.M.casts++;
    const learnt = !this.knows(c, spell.id);
    D.mastery[spell.id] = (D.mastery[spell.id] || 0) + (out === 'fizzle' || out === 'backfire' ? 0.5 : 1);
    D.aff[spell.school] = clamp((D.aff[spell.school] || 0.1) + (0.006 + (B.aff[spell.school] || 0) * 0.006) * (out === 'crit' ? 2 : 1), 0, 1);
    if (!spell.composed) { this.M.recent = [spell.id, ...this.M.recent.filter((x) => x !== spell.id)].slice(0, 12); }
    const before = stars((D.mastery[spell.id] || 0) - 1);
    if (out === 'fizzle') {
      g.particles.burst('dust', c.x + (c.facing || 1) * 0.04, c.y, c.headHeight * 0.8, 8, { speed: 0.15, lift: 0.4 });
      g.particles.spawn('note', c.x, c.y, c.headHeight + 0.05, { text: '💨', vz: 0.1, vx: 0, vy: 0, life: 1.2, size: 0.05 });
      g.audio.sfx('fizzle', { pitch: c.look.voice }); c.kick?.(0.85);
      if (opts.from !== 'teach' || chance(0.5)) this.say(c, opts.from === 'teach' ? 'spell_learn_try' : 'spell_fizzle', {}, 'shy');
    } else if (out === 'backfire') {
      this.M.backfires++;
      g.particles.burst('confetti', c.x, c.y, c.headHeight, 10, { color: '#ffe39b' });
      g.audio.sfx('poof'); const what = this.fx.backfire(c);
      g.after(0.6, () => this.say(c, 'spell_backfire', {}, what === 'duck' ? 'surprised' : 'shy'));
      remember(c, { what: 'backfire', clause: what === 'duck' ? 'my hat turned into a duck' : 'one of my spells went silly', kind: 'activity', valence: 0.3 });
    } else {
      const power = out === 'crit' ? 1.6 : 1;
      if (out === 'crit') this.M.crits++;
      const el = ELEMENTS[spell.el] || ELEMENTS.light;
      g.audio.sfx(out === 'crit' ? 'crit' : 'cast', { note: el.note });
      g.particles.burst(el.particle === 'confetti' ? 'confetti' : 'sparkle', c.x + (c.facing || 1) * 0.04, c.y, c.headHeight * 0.75, out === 'crit' ? 20 : 10, { color: pick(el.cols), speed: 0.3 });
      if (out === 'crit') g.particles.burst('star', c.x, c.y, c.headHeight + 0.05, 8, { color: '#fff6c8', speed: 0.35 });
      c.kick?.(1.15); c.setEmotion?.('proud', 2);
      // the spell flies to whoever (or whatever) it's for, and takes effect when it lands
      const cols = el.cols || ['#fff6c8'];
      const dest = opts.target && opts.target !== c ? { x: opts.target.x, y: opts.target.y, z: (opts.target.headHeight || 0.2) * 0.6 } : opts.item && !opts.item.dead ? { x: opts.item.x, y: opts.item.y, z: 0.06 } : null;
      const applyNow = () => { this.fx.apply({ caster: c, target: opts.target, item: opts.item, spell, power }); };
      const hand = { x: c.x + (c.facing || 1) * 0.032, y: c.y + 0.015, z: (c.headHeight || 0.2) * 0.62 };
      if (this.vis && dest && dist(hand.x, hand.y, dest.x, dest.y) > 0.06) {
        try { this.vis.bolt(hand, dest, cols, { power, school: spell.school, onHit: () => { this.vis.impact(dest, cols, power, spell.school); applyNow(); } }); } catch (e) { console.warn('spell visuals', e); applyNow(); }
      } else {
        try { this.vis?.impact(dest || { x: c.x, y: c.y, z: (c.headHeight || 0.2) * 0.5 }, cols, power); } catch (e) { console.warn('spell visuals', e); }
        applyNow();
      }
      if (EFFECTS[spell.effect].prank && opts.target && opts.target !== c) this.prankLanded(c, opts.target, spell);
      else if (out === 'crit') this.say(c, 'spell_crit', {}, 'joy');
      else if (opts.from !== 'teach' && chance(opts.from === 'auto' ? 0.35 : 0.6)) this.say(c, 'spell_cast', { spellName: spell.name.toLowerCase() }, 'proud');
      // friends who saw it are impressed now and then
      if (chance(0.25)) { const w = this.chars().find((o) => o !== c && o !== opts.target && !o.anim.sleeping && dist(o.x, o.y, c.x, c.y) < 0.6); if (w) this.g.after(1.4, () => this.say(w, 'spell_watch', { otherCharacter: c.name }, 'surprised')); }
    }
    const after = stars(D.mastery[spell.id]);
    if (!spell.composed && after > before && after >= 2) { g.ui.toast(`${c.name}: ${'★'.repeat(after)}${'☆'.repeat(5 - after)} ${spell.name}`, { icon: SCHOOLS[spell.school].icon }); if (after === 3) remember(c, { what: 'mastered:' + spell.id, clause: `i mastered ${spell.name.toLowerCase()}`, kind: 'activity', valence: 0.6 }); }
    if (learnt && !spell.composed && out !== 'fizzle' && out !== 'backfire' && opts.from !== 'teach') remember(c, { what: 'spell:' + spell.id, clause: `i cast ${spell.name.toLowerCase()} for the first time`, kind: 'activity', valence: 0.5 });
    this.checkUnlocks();
    g.save.markDirty?.();
    this.book.refresh?.();
    return out;
  }
  say(c, pool, extra = {}, emotion) {
    try {
      const r = lineFor(c, pool, { ...this.g.chat.env(c), noExtras: true, ...extra });
      if (!r?.text) return;
      this.g.speech.say(c, r.text, emotion || r.emotion || 'happy', { hold: 2 });
      this.g.chat.pushLog?.(c.name, r.text);
    } catch (e) { console.warn(e); }
  }

  // ---------------------------------------------------------------- the player asks
  findChar(name) { const n = String(name || '').toLowerCase(); return this.chars().find((c) => c.name.toLowerCase() === n) || null; }
  /** "/cast twinkle", "/cast rain", "/cast tiny hat on Pip", "/cast turn the apple into a cake". */
  async castCommand(arg) {
    const g = this.g, c = g.chat.target();
    if (!c) { g.ui.toast('Nobody is here to cast yet'); return; }
    if (!arg.trim()) { this.book.open(); return; }
    await this.request(c, arg, { from: 'player' });
  }
  fromChat(text) {
    const g = this.g, c = g.chat.target(); if (!c) return false;
    if (!composeSpell(text) && !/\b(cast|spell|magic)\b/i.test(text)) return false;
    g.chat.pushLog('you', text);
    this.request(c, text, { from: 'request', chatty: true });
    return true;
  }
  async request(c, text, { from = 'player', chatty = false } = {}) {
    const g = this.g;
    if (isBlocked(text)) { this.say(c, 'spell_refuse', {}, 'shy'); return null; }
    // "on <name>" picks a friend to aim at
    let target = null;
    const m = text.match(/\b(?:on|at|for|to|give)\s+([A-Za-z]+)\b/i);
    if (m) target = this.findChar(m[1]);
    for (const o of this.chars()) if (!target && o !== c && new RegExp(`\\b${o.name}\\b`, 'i').test(text)) target = o;
    if (/\b(me|myself|yourself|you)\b/i.test(text) && !target) target = c;
    let spell = composeSpell(text);
    if (!spell) spell = await this.tagSpell(text);
    if (!spell) { this.say(c, /\b(cast|spell|magic)\b/i.test(text) ? 'spell_unknown' : 'spell_unknown', {}, 'thinking'); if (!/\b(cast|spell|magic)\b/i.test(text)) return null; spell = pick(SPELLS.filter((s) => this.unlocked(s.id) && EFFECTS[s.effect].on !== 'char')); }
    if (spell.refused) { this.say(c, 'spell_refuse', {}, 'shy'); return null; }
    if (spell.school === 'star' && !spell.composed && !this.unlocked(spell.id) && !this.unlocked(SPELLS.find((s) => s.school === 'star').id)) { this.say(c, 'spell_unknown', {}, 'thinking'); g.ui.toast('Star spells open after 15 mastery stars ✦', { icon: '🌟' }); return null; }
    // named spells you haven't unlocked can still be tried, with a wobblier result
    if (EFFECTS[spell.effect].prank && this.calm && target && target !== c) { this.say(c, 'spell_refuse', {}, 'shy'); return null; }
    if (chatty || chance(0.5)) this.say(c, 'spell_request_ok', {}, 'playful');
    // an item named in the text
    let item = null;
    for (const it of g.items?.live() || []) if (new RegExp(`\\b${it.name}s?\\b`, 'i').test(text)) { item = it; break; }
    await new Promise((r) => g.after(chatty ? 1.0 : 0.4, r));
    return this.cast(c, spell, { from, target: target || undefined, item: item || undefined, force: !spell.composed && !this.unlocked(spell.id) && chance(0.4) ? 'fizzle' : undefined });
  }
  /** Unknown spell words: ask the AI once (if there is one), cache the answer, else return null for the offline fallback. */
  async tagSpell(text) {
    const key = String(text).toLowerCase().replace(/[^a-z ]/g, '').trim().slice(0, 60);
    if (!key) return null;
    if (this.cache[key]) return this.cache[key].refused ? { refused: true } : this.cache[key];
    const g = this.g;
    if (!g.aiAvailable || g.staticHost) return null;
    try {
      const r = await Promise.race([fetch('/api/spell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: key }) }).then((x) => x.json()), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 7000))]);
      const s = r?.spell; if (!s) return null;
      if (s.allowed === false) { this.cache[key] = { refused: true }; saveCache(this.cache); return { refused: true }; }
      if (!EFFECTS[s.effect]) return null;
      const spec = { id: 'ai_' + key.replace(/ /g, '_'), name: String(s.name || key).slice(0, 30), school: SCHOOLS[s.school] ? s.school : 'sparkle', effect: s.effect, param: s.param || null, mod: MODS[s.modifier] ? s.modifier : 'none', el: ELEMENTS[s.element] ? s.element : 'light', cost: clamp(Number(s.cost) || 8, 3, 24), composed: true, lore: 'A spell the hollow made up for you.' };
      spec.castTime = Math.min(2.2, 0.7 + spec.cost * 0.06); spec.cooldown = 3; spec.range = 0.8;
      this.cache[key] = spec; saveCache(this.cache);
      return spec;
    } catch { return null; }
  }
  prankCommand(arg) {
    const g = this.g, c = g.chat.target(); if (!c) return;
    const parts = arg.trim().split(/\s+/).filter(Boolean);
    let target = parts.map((p) => this.findChar(p)).find(Boolean) || this.chars().find((o) => o !== c) || c;
    const rest = parts.filter((p) => !this.findChar(p)).join(' ');
    const spell = (rest && composeSpell(rest)) || SPELL[pick(this.M.spells.filter((id) => EFFECTS[SPELL[id]?.effect]?.prank)) || 'tiny_hat'];
    if (this.calm) { g.ui.toast('Calm mode is on, so friends skip pranks 🌙'); return; }
    this.cast(c, spell, { from: 'player', target });
  }
  equipCommand(arg) {
    const g = this.g, c = g.chat.target(); const n = arg.toLowerCase().trim();
    const o = OBJECTS.find((x) => x.slot && x.name.toLowerCase() === n) || OBJECTS.find((x) => x.slot && x.name.toLowerCase().includes(n));
    if (!o) { g.ui.toast('Try /equip twig wand (see the 📖 Spellbook → Treasures)'); return; }
    if (!this.owned(o.id)) { g.ui.toast(`You don't have the ${o.name} yet (✦${o.price} in the Spellbook)`); return; }
    this.equip(c, o.id);
  }
  drinkCommand(arg) {
    const n = arg.toLowerCase().trim();
    const o = OBJECTS.find((x) => x.consumable && this.owned(x.id) && (!n || x.name.toLowerCase().includes(n)));
    if (!o) { this.g.ui.toast('No potions yet. Find them in 📖 Spellbook → Treasures'); return; }
    this.drink(o.id);
  }
  lessonCommand(arg) {
    const cs = this.chars(); if (cs.length < 2) { this.g.ui.toast('Teaching needs two friends'); return; }
    const s = composeSpell(arg); const spell = s && !s.composed ? s : null;
    this.startLesson(spell);
  }

  // ---------------------------------------------------------------- pranks, reactions, the pranks war
  prankLanded(caster, victim, spell) {
    const g = this.g; this.M.pranks++;
    const t = victim.data.traits || {}, mood = victim.data.stats?.mood ?? 70;
    const r = g.relation ? g.relation(victim, caster) : null;
    const VD = this.md(victim);
    let kind;
    if (this.war && this.war.pair.includes(victim) && this.war.pair.includes(caster)) kind = 'war';
    else if ((t.playfulness || 0) > 0.25 && (t.boldness || 0) > 0 && chance(0.6)) kind = 'retaliate';
    else if ((t.playfulness || 0) > -0.1 && mood > 45 && chance(0.7)) kind = 'laugh';
    else if ((t.boldness || 0) < -0.1 && chance(0.5)) kind = 'tell';
    else kind = mood < 45 ? 'sulk' : pick(['laugh', 'sulk', 'tell']);
    g.after(1.1, () => {
      if (!g.world.characters.includes(victim)) return;
      victim.lookAt(caster.x, caster.y, 2);
      if (kind === 'laugh') { this.say(victim, 'prank_laugh', { otherCharacter: caster.name }, 'joy'); g.audio.sfx('giggle', { pitch: victim.look.voice }); if (r) r.score = clamp(r.score + 0.03, 0, 1); }
      else if (kind === 'sulk') { this.say(victim, 'prank_sulk', { otherCharacter: caster.name }, 'grumpy'); victim.brain?.add?.('mood', -4); VD.prankedBy[caster.id] = (VD.prankedBy[caster.id] || 0) + 1; if (r) r.score = clamp(r.score - 0.02, 0, 1); }
      else if (kind === 'tell') { this.say(victim, 'prank_tell', { otherCharacter: caster.name }, 'sad'); victim.moveTo(...this.towardCamera(victim), 0.2); VD.prankedBy[caster.id] = (VD.prankedBy[caster.id] || 0) + 1; }
      else if (kind === 'retaliate' || kind === 'war') {
        this.say(victim, 'prank_retaliate', { otherCharacter: caster.name }, 'playful');
        if (kind === 'retaliate') { VD.prankedBy[caster.id] = (VD.prankedBy[caster.id] || 0) + 0.5; if (r) r.score = clamp(r.score + 0.01, 0, 1); }
        g.after(rand(1.6, 2.6), () => { if (!this.war || kind !== 'war') { const sp = this.prankSpellFor(victim); if (sp) this.cast(victim, sp, { from: 'prank', target: caster }); } });
      }
      remember(victim, { what: 'pranked:' + spell.id, clause: `${caster.name} pranked me with ${spell.name.toLowerCase()}`, kind: 'social', valence: kind === 'laugh' ? 0.4 : -0.2 });
      // a witness nearby
      const w = this.chars().find((o) => o !== caster && o !== victim && !o.anim.sleeping && dist(o.x, o.y, victim.x, victim.y) < 0.7);
      if (w && chance(0.5)) g.after(1.5, () => this.say(w, 'prank_witness', { otherCharacter: victim.name }, 'joy'));
      else if (kind !== 'war' && chance(0.4)) g.after(2.4, () => this.say(caster, 'prank_proud', { otherCharacter: victim.name }, 'playful'));
      // too many unwanted pranks: a gentle pranks war, which always ends in making up
      if (!this.war && !this.calm && (VD.prankedBy[caster.id] || 0) >= 3) this.startWar(victim, caster);
    });
  }
  towardCamera(c) { const [x, y] = this.g.chat.cameraSpot(c); const d = Math.hypot(x, y) || 1; return [clamp((x / d) * 0.45, -0.7, 0.7), clamp((y / d) * 0.45, -0.5, 0.6)]; }
  prankSpellFor(c) {
    const ids = SPELLS.filter((s) => EFFECTS[s.effect].prank && s.school === 'mischief' && s.effect !== 'swapplaces' && (this.unlocked(s.id) || this.knows(c, s.id)));
    const pool = ids.length ? ids : [SPELL.tiny_hat, SPELL.giggle_fizz, SPELL.hiccup_hex];
    return pick(pool);
  }
  startWar(a, b) {
    const g = this.g;
    this.war = { pair: [a, b], round: 0, t: 0, next: 2.5, rounds: 4 + Math.floor(rand(0, 2)) };
    this.M.wars++;
    g.ui.toast(`🎭 A pranks war between ${a.name} and ${b.name}! (it'll end in hugs)`, { icon: '🎭' });
    this.say(a, 'prankwar_start', { otherCharacter: b.name }, 'playful');
    for (const c of [a, b]) c.brain?.set?.('idle', 30);
  }
  updateWar(dt) {
    const W = this.war; if (!W) return;
    const [a, b] = W.pair, g = this.g;
    if (!g.world.characters.includes(a) || !g.world.characters.includes(b)) { this.war = null; return; }
    W.t += dt; W.next -= dt;
    if (W.next > 0) return;
    if (W.round < W.rounds) {
      const [from, to] = W.round % 2 ? [a, b] : [b, a];
      W.round++; W.next = rand(3.2, 4.2);
      this.md(from).mana = Math.max(this.md(from).mana, 30);
      const sp = this.prankSpellFor(from); if (sp) this.cast(from, sp, { from: 'prank', target: to });
      for (const c of [a, b]) c.brain?.set?.('idle', 8);
      return;
    }
    // the make-up scene: they walk together, say sorry, hug
    this.war = null;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.moveTo(mx - 0.06, my, 0.2); b.moveTo(mx + 0.06, my, 0.2);
    g.after(2.2, () => {
      this.say(a, 'prankwar_makeup', { otherCharacter: b.name }, 'love');
      g.after(1.8, () => {
        this.say(b, 'prankwar_makeup', { otherCharacter: a.name }, 'love');
        for (const c of [a, b]) { c.lookAt?.((a.x + b.x) / 2, (a.y + b.y) / 2, 2); c.kick?.(0.85); for (let i = 0; i < 4; i++) g.particles.spawn('heart', c.x + rand(-0.04, 0.04), c.y, c.headHeight * 0.9, { vz: rand(0.18, 0.3), life: 1.6, size: 0.03 }); }
        g.audio.sfx('heart');
        if (g.relation) { const r1 = g.relation(a, b), r2 = g.relation(b, a); r1.score = clamp(r1.score + 0.08, 0, 1); r2.score = clamp(r2.score + 0.08, 0, 1); }
        this.md(a).prankedBy[b.id] = 0; this.md(b).prankedBy[a.id] = 0;
        for (const [x, y] of [[a, b], [b, a]]) remember(x, { what: 'makeup:' + y.id, clause: `${y.name} and i had a pranks war and then made up`, kind: 'social', valence: 0.6 });
        g.ui.toast(`💞 ${a.name} and ${b.name} made up`, { icon: '💞' });
      });
    });
  }

  // ---------------------------------------------------------------- teaching each other
  startLesson(spell = null) {
    const cs = this.chars().filter((c) => !c.anim.sleeping);
    if (cs.length < 2 || this.lesson) return false;
    // a mentor who loves a spell the student doesn't know
    let best = null;
    for (const m of cs) for (const [id, n] of Object.entries(this.md(m).mastery)) {
      const s = SPELL[id]; if (!s || stars(n) < 2 || (spell && spell.id !== id)) continue;
      if (EFFECTS[s.effect].prank && this.calm) continue;
      for (const st of cs) if (st !== m && !this.knows(st, id)) { const sc = n + rand(0, 4); if (!best || sc > best.sc) best = { m, st, s, sc }; }
    }
    if (!best) {
      // nobody has mastered anything yet: the most practised friend shows a starting spell
      const m = cs.slice().sort((a, b) => this.md(b).casts - this.md(a).casts)[0], st = cs.find((x) => x !== m);
      const s = spell || SPELLS.find((x) => this.unlocked(x.id) && !this.knows(st, x.id) && (!EFFECTS[x.effect].prank || !this.calm)) || SPELL.twinkle;
      best = { m, st, s };
    }
    const { m, st, s } = best;
    this.lesson = { m, st, s, step: 0, t: 0, tries: 0, maxTries: 1 + Math.floor(rand(1, 3)) };
    this.md(m).mana = Math.max(this.md(m).mana, s.cost + 5); this.md(st).mana = Math.max(this.md(st).mana, s.cost * 2 + 5);
    m.brain?.set?.('idle', 25); st.brain?.set?.('idle', 25);
    st.moveTo(clamp(m.x + 0.14, -0.75, 0.75), m.y + 0.02, 0.2);
    this.say(m, 'spell_teach', { otherCharacter: st.name, spellName: s.name.toLowerCase() }, 'proud');
    return true;
  }
  async runLesson() {
    const L = this.lesson; if (!L || L.busy) return;
    const g = this.g, { m, st, s } = L;
    if (!g.world.characters.includes(m) || !g.world.characters.includes(st)) { this.lesson = null; return; }
    L.busy = true;
    try {
      if (L.step === 0) { st.lookAt(m.x, m.y, 4); await this.cast(m, s, { from: 'teach', force: 'ok', target: EFFECTS[s.effect].on === 'char' ? (EFFECTS[s.effect].prank ? st : m) : undefined }); L.step = 1; await this.wait(1.2); }
      else if (L.tries < L.maxTries) { L.tries++; await this.cast(st, s, { from: 'teach', force: 'fizzle' }); await this.wait(1.4); if (chance(0.6)) this.say(m, 'spell_teach', { otherCharacter: st.name, spellName: s.name.toLowerCase() }, 'happy'); await this.wait(1.2); }
      else {
        await this.cast(st, s, { from: 'teach', force: 'ok', target: EFFECTS[s.effect].on === 'char' ? m : undefined });
        await this.wait(1.0);
        this.md(st).mastery[s.id] = Math.max(1, this.md(st).mastery[s.id] || 0);
        this.say(st, 'spell_learned', { otherCharacter: m.name, spellName: s.name.toLowerCase() }, 'joy'); st.cheer?.();
        g.particles.burst('heart', m.x, m.y, m.headHeight, 4, { color: '#ffb3c7' });
        if (g.relation) { const r = g.relation(st, m); r.score = clamp(r.score + 0.05, 0, 1); }
        remember(st, { what: 'learned:' + s.id, clause: `${m.name} taught me ${s.name.toLowerCase()}`, kind: 'social', valence: 0.7 });
        remember(m, { what: 'taught:' + s.id, clause: `i taught ${st.name} ${s.name.toLowerCase()}`, kind: 'social', valence: 0.6 });
        this.M.taught++;
        g.ui.toast(`${st.name} learned ${SCHOOLS[s.school].icon} ${s.name} from ${m.name}`, { icon: '🧑‍🏫' });
        this.lesson = null;
      }
    } catch (e) { console.warn(e); this.lesson = null; }
    if (this.lesson) this.lesson.busy = false;
  }
  wait(s) { return new Promise((r) => this.g.after(s, r)); }

  // ---------------------------------------------------------------- casting on their own
  autoCast(c) {
    const g = this.g, D = this.md(c), t = c.data.traits || {};
    const known = SPELLS.filter((s) => (this.unlocked(s.id) || this.knows(c, s.id)) && (D.cd[s.id] || 0) < g.time && s.cost <= D.mana && s.effect !== 'shardcall');
    if (!known.length) return false;
    const others = this.chars().filter((o) => o !== c && !o.anim.sleeping && dist(o.x, o.y, c.x, c.y) < 0.9 && (g.social?.free?.(o) ?? true));
    const night = nightness?.(g.dayT) || 0;
    const w = (s) => {
      const E = EFFECTS[s.effect]; let v = 0.3 + (D.aff[s.school] || 0);
      if (E.prank) { if (this.calm || !others.length) return 0; v *= 0.6 + Math.max(0, t.playfulness || 0) * 1.6 + (D.aff.mischief || 0); }
      if (E.weather) v *= E.weather === g.weather ? 0 : 0.25;
      if (s.effect === 'fireflies' || s.effect === 'starfall' || s.effect === 'constellation' || s.effect === 'aurora') v *= night > 0.4 ? 2 : 0.2;
      if (s.effect === 'dawn' || s.effect === 'dusk') v *= 0.15;
      if (E.on === 'item' && !(g.items?.live().length)) v *= 0.2;
      if (s.effect === 'sleepy' && !others.length) return 0;
      if (s.effect === 'swapplaces' && !others.length) return 0;
      if (stars(D.mastery[s.id] || 0) < 2) v *= 1.2;   // practice
      return v;
    };
    let tot = 0; const ws = known.map((s) => { const v = Math.max(0, w(s)); tot += v; return v; });
    if (tot <= 0) return false;
    let r = Math.random() * tot, spell = known[0];
    for (let i = 0; i < known.length; i++) { r -= ws[i]; if (r <= 0) { spell = known[i]; break; } }
    const E = EFFECTS[spell.effect];
    const target = E.on === 'char' ? (E.prank || spell.effect === 'sleepy' ? pick(others) : chance(0.6) && others.length ? pick(others) : c) : undefined;
    this.cast(c, spell, { from: 'auto', target });
    return true;
  }
  update(dt) {
    const g = this.g;
    try { this.vis?.update(dt); } catch (e) { console.warn('spell visuals', e); }
    try { this.atk?.update(dt); } catch (e) { console.warn('attack fx', e); }
    if (g.scene !== 'game') return;
    for (const c of this.chars()) {
      const D = this.md(c), B = this.bonus(c), s = c.data.stats || {};
      const regen = (0.55 + (s.mood ?? 70) / 100 * 0.5 + (s.energy ?? 70) / 100 * 0.35) * (1 + B.regen) * (c.anim.sleeping ? 2 : 1);
      D.mana = Math.min(this.maxMana(c), D.mana + regen * dt);
      // passive glow / trail from equipment
      if (Object.values(D.equip).some(Boolean)) {
        for (const id of Object.values(D.equip)) { const o = OBJECT[id]; if (!o) continue;
          if (o.bonus.glow && Math.random() < dt * 2.5) g.particles.spawn('sparkle', c.x + rand(-0.05, 0.05), c.y, c.headHeight * rand(0.3, 1.1), { vz: 0.04, vx: 0, vy: 0, life: 0.9, color: o.bonus.glow, size: 0.016 });
          if (o.bonus.trail && Math.hypot(c.vx, c.vy) > 0.03 && Math.random() < dt * 8) g.particles.spawn('sparkle', c.x, c.y, 0.012, { vz: 0.02, vx: 0, vy: 0, life: 1.2, color: o.bonus.trail === 'aurora' ? pick(['#9fe3c8', '#ffb3c7']) : pick(['#ffb3c7', '#ffe39b', '#9fe3c8', '#a9c8ff']), size: 0.018 });
        }
      }
      // their own casting, now and then, when free
      let t = this.autoT.get(c.id) ?? rand(25, 60);
      t -= dt * (this.calm ? 0.5 : 1);
      if (t <= 0) {
        t = rand(35, 80);
        const free = !c.anim.sleeping && !this.casting.has(c.id) && (g.social?.free?.(c) ?? true) && !g.games?.busy?.() && !g.minigames?.active && !this.war && !this.lesson;
        if (free && chance(0.7)) { try { this.autoCast(c); } catch (e) { console.warn(e); } }
        else if (free && chance(0.12) && !this.lesson && this.chars().length > 1) { try { this.startLesson(); } catch (e) { console.warn(e); } }
      }
      this.autoT.set(c.id, t);
    }
    this.refreshLooks();
    this.updateFamiliars(dt);
    try { this.updateWar(dt); } catch (e) { console.warn(e); this.war = null; }
    if (this.lesson && !this.lesson.busy) this.runLesson();
    for (const st of this.casting.values()) { st.t += dt; st.c.armTarget = 1; if (Math.random() < dt * 10) g.particles.spawn('rune', st.c.x + rand(-0.09, 0.09), st.c.y + rand(-0.04, 0.04), rand(0.02, 0.1), { text: pick(RUNES), vz: 0.18, vx: 0, vy: 0, life: 1.1, color: pick(st.cols), size: 0.03 }); }
    this.fx.update(dt);
    if (this.boost && this.boost.until < g.time) { this.g.ui.toast(`The ${this.boost.name} wore off`, { icon: '🧪' }); this.boost = null; }
  }
  /** Glowing rune circles under casters (projected onto the moss). */
  draw(ctx) {
    const r = this.g.renderer;
    for (const st of this.casting.values()) {
      const c = st.c, k = clamp(st.t / 0.35) * clamp((st.dur - st.t) / 0.2 + 0.4), R = 0.09 + 0.03 * Math.sin(st.t * 6);
      ctx.save(); ctx.globalAlpha = 0.85 * k; ctx.lineWidth = 2; ctx.strokeStyle = st.cols[0];
      for (const rr of [R, R * 0.7]) {
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) { const a = (i / 32) * TAU + st.t * (rr === R ? 1 : -1.6); const p = r.project(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, 0.004); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
        ctx.stroke();
      }
      ctx.fillStyle = st.cols[1] || st.cols[0]; ctx.textAlign = 'center';
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + st.t * 1.2; const p = r.project(c.x + Math.cos(a) * R * 0.85, c.y + Math.sin(a) * R * 0.85, 0.01); ctx.font = `700 ${Math.max(9, p.s * 0.028)}px system-ui`; ctx.fillText(RUNES[(i * 3 + c.id.length) % RUNES.length], p.x, p.y); }
      ctx.restore();
    }
    this.fx.draw(ctx);
  }

  // ---------------------------------------------------------------- familiars: tiny companions that bob along
  // Phase 17: each familiar has a tiny brain of its own: follow its witch, wander off to sniff things, nap when she
  // naps, play chase with another familiar, and give a Gloomling a little zap during portal fights.
  updateFamiliars(dt) {
    const g = this.g, W = 10;
    const fams = [];
    for (const c of this.chars()) {
      const id = this.md(c).equip.familiar, o = OBJECT[id];
      let F = this.familiars.get(c.id);
      if (!o) { if (F) { g.renderer.world3d.remove(F.mesh); this.familiars.delete(c.id); } continue; }
      if (!F || F.id !== id) { if (F) g.renderer.world3d.remove(F.mesh); F = { id, o, c, mesh: this.familiarMesh(o), x: c.x, y: c.y, z: c.headHeight * 0.9, ph: rand(TAU), st: 'follow', stT: rand(6, 12), tx: c.x, ty: c.y }; g.renderer.world3d.add(F.mesh); this.familiars.set(c.id, F); }
      F.c = c; fams.push(F);
    }
    for (const F of fams) {
      const c = F.c, B = g.battle?.B;
      F.ph += dt; F.stT -= dt;
      // choose what to do next
      if (B && !B.ended && F.st !== 'zap') { F.st = 'zap'; F.stT = rand(2, 4); }
      else if (!B && F.st === 'zap') F.st = 'follow';
      if (c.anim.sleeping && F.st !== 'nap' && !B) { F.st = 'nap'; F.stT = 9999; }
      else if (F.st === 'nap' && !c.anim.sleeping) { F.st = 'follow'; F.stT = rand(5, 10); }
      if (F.stT <= 0 && F.st !== 'nap') {
        const other = fams.find((x) => x !== F && x.st !== 'nap' && Math.hypot(x.x - F.x, x.y - F.y) < 0.6);
        const items = (g.world.items || []).filter((it) => !it.held && Math.hypot(it.x - c.x, it.y - c.y) < 0.35);
        if (B) { F.st = 'zap'; F.stT = rand(2.5, 4); }
        else if (other && chance(0.35)) { F.st = 'play'; F.mate = other; F.stT = rand(4, 7); if (other.st !== 'nap') { other.st = 'play'; other.mate = F; other.stT = F.stT; } }
        else if (items.length && chance(0.5)) { const it = pick(items); F.st = 'explore'; F.tx = it.x; F.ty = it.y; F.stT = rand(3, 6); }
        else if (chance(0.3)) { F.st = 'explore'; F.tx = c.x + rand(-0.15, 0.15); F.ty = c.y + rand(-0.12, 0.12); F.stT = rand(3, 5); }
        else { F.st = 'follow'; F.stT = rand(6, 12); }
      }
      // where to go
      let tx, ty, tz = c.headHeight * 0.9 + Math.sin(F.ph * 2.4) * 0.02, sp = 3;
      if (F.st === 'follow') { const side = c.facing || 1; tx = c.x - side * 0.07; ty = c.y - 0.03; }
      else if (F.st === 'explore') { tx = F.tx; ty = F.ty; tz = 0.05 + Math.abs(Math.sin(F.ph * 5)) * 0.03; sp = 1.6; if (Math.hypot(F.x - tx, F.y - ty) < 0.02 && chance(dt * 1.5)) g.particles.burst('sparkle', F.x, F.y, 0.04, 2, { color: F.o.col }); }
      else if (F.st === 'nap') { tx = c.x + 0.05; ty = c.y + 0.03; tz = 0.03; sp = 2; if (chance(dt * 0.6)) g.particles.spawn('zzz', F.x, F.y, 0.08, { life: 1.6, size: 0.018 }); }
      else if (F.st === 'play' && F.mate) { const a = F.ph * 3 + (F.id < F.mate.id ? 0 : Math.PI); const cx = (F.x + F.mate.x) / 2, cy = (F.y + F.mate.y) / 2; tx = cx + Math.cos(a) * 0.06; ty = cy + Math.sin(a) * 0.04; tz = 0.1 + Math.abs(Math.sin(F.ph * 6)) * 0.05; sp = 4; if (chance(dt * 0.5)) g.particles.burst('heart', F.x, F.y, tz + 0.04, 1); }
      else if (F.st === 'zap') {
        const foes = (B?.foes || []).filter((f) => !f.dead && (f.spawnK ?? 1) > 0.5);
        const f = foes.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
        tx = c.x + (c.facing || 1) * 0.05; ty = c.y - 0.04; tz = c.headHeight * 1.1;
        if (f && F.stT <= 0.05 && Math.hypot(f.x - c.x, f.y - c.y) < 0.45) {
          F.stT = rand(3, 5);
          const el = this.md(c).aff ? Object.entries(this.md(c).aff).sort((a, b) => b[1] - a[1])[0]?.[0] : 'sparkle';
          try { g.battle.damage(f, 3, el || 'sparkle', null); } catch { /* */ }
          for (let i = 0; i < 6; i++) { const k = i / 5; g.particles.spawn('sparkle', F.x + (f.x - F.x) * k, F.y + (f.y - F.y) * k, tz + (f.r * 1.5 - tz) * k, { life: 0.4, size: 0.016, color: F.o.col, vx: 0, vy: 0, vz: 0 }); }
          g.audio.sfx('tap', { pitch: 1.8 });
        } else if (F.stT <= 0) F.stT = rand(1, 2);
      }
      const k = Math.min(1, dt * sp);
      F.x += (tx - F.x) * k; F.y += (ty - F.y) * k; F.z += (tz - F.z) * Math.min(1, dt * 3);
      F.mesh.position.set(F.x * W, F.z * W, F.y * W);
      const lx = F.st === 'follow' || F.st === 'nap' ? c.x : tx, ly = F.st === 'follow' || F.st === 'nap' ? c.y : ty;
      if (Math.hypot(lx - F.x, ly - F.y) > 0.005) F.mesh.rotation.y = Math.atan2(lx - F.x, ly - F.y);
      F.mesh.scale.y = F.st === 'nap' ? 0.75 : 1;
      if (F.o.bonus.glow && Math.random() < dt * 2) g.particles.spawn('sparkle', F.x, F.y, F.z, { life: 0.7, color: F.o.bonus.glow, size: 0.014 });
    }
  }
  familiarMesh(o) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: o.col }), dark = new THREE.MeshBasicMaterial({ color: '#2b1d33' });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat); body.scale.set(1, 0.9, 1); grp.add(body);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), mat); ear.position.set(s * 0.12, 0.2, 0); ear.rotation.z = -s * 0.3; grp.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), dark); eye.position.set(s * 0.08, 0.04, 0.19); grp.add(eye); }
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshToonMaterial({ color: '#fff6ea', transparent: true, opacity: 0.8 })); wing.scale.set(1.6, 0.4, 0.8); wing.position.set(0, 0.05, -0.18); grp.add(wing);
    return grp;
  }

  // ---------------------------------------------------------------- the 🪄 Magic tab
  panel(menu) {
    const g = this.g, cs = this.chars();
    const who = cs.find((c) => c.id === this.panelWho) || g.chat.target() || cs[0];
    if (!who) return el('p', {}, 'Your friends will learn magic when they arrive.');
    this.panelWho = who.id;
    const D = this.md(who), mx = this.maxMana(who);
    const quick = [...new Set([...this.M.recent, ...this.M.spells])].map((id) => SPELL[id]).filter(Boolean).slice(0, 12);
    const castBtn = (s) => el('button', { class: 'mg-spell', title: s.lore, style: `--sc:${SCHOOLS[s.school].col}`, disabled: D.mana < s.cost ? '' : null,
      onclick: () => { menu.close(); this.cast(who, s, { from: 'player' }); } },
      el('span', { class: 'mg-shape', 'aria-hidden': 'true' }, SCHOOLS[s.school].shape), el('span', {}, s.name), el('small', {}, `💧${s.cost}`));
    const input = el('input', { class: 'pm-input', placeholder: 'Ask for any spell: make it snow, tiny hat on Pip…', maxlength: '60', onkeydown: (e) => { if (e.key === 'Enter' && input.value.trim()) { menu.close(); this.request(who, input.value.trim(), { from: 'player' }); } } });
    return el('div', { class: 'mg-panel' },
      el('div', { class: 'pm-row' }, ...cs.map((c) => el('button', { class: 'pm-chip' + (c === who ? ' on' : ''), onclick: () => { this.panelWho = c.id; menu.render(); } }, c.name))),
      el('div', { class: 'mg-mana', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(mx)), 'aria-valuenow': String(Math.round(D.mana)), 'aria-label': `${who.name}'s mana` },
        el('span', { class: 'mg-mana-fill', style: `width:${Math.round((D.mana / mx) * 100)}%` }), el('span', { class: 'mg-mana-txt' }, `💧 ${Math.round(D.mana)} / ${Math.round(mx)} mana · focus ${Math.round(this.focus(who) * 100)}%`)),
      el('div', { class: 'mg-affs' }, ...SCHOOL_IDS.map((k) => el('span', { class: 'mg-aff', title: SCHOOLS[k].name, style: `--sc:${SCHOOLS[k].col}` }, el('b', { 'aria-hidden': 'true' }, SCHOOLS[k].shape), ` ${SCHOOLS[k].name} ${Math.round(D.aff[k] * 100)}`))),
      el('div', { class: 'pm-row' }, input, el('button', { class: 'pm-chip mint', onclick: () => { if (input.value.trim()) { menu.close(); this.request(who, input.value.trim(), { from: 'player' }); } } }, '🪄 Cast')),
      el('div', { class: 'mg-quick' }, ...quick.map(castBtn)),
      el('div', { class: 'pm-row' },
        el('button', { class: 'pm-chip', onclick: () => { menu.close(); this.book.open(); } }, '📖 Open the spellbook'),
        cs.length > 1 ? el('button', { class: 'pm-chip', onclick: () => { menu.close(); this.startLesson(); } }, '🧑‍🏫 Teach each other') : null,
        cs.length > 1 && !this.calm ? el('button', { class: 'pm-chip', onclick: () => { menu.close(); const sp = this.prankSpellFor(who); this.cast(who, sp, { from: 'player', target: cs.find((x) => x !== who) }); } }, '🎭 A little prank') : null),
      this.boost ? el('p', { class: 'pm-note' }, `🧪 ${this.boost.name} is working its magic`) : null);
  }
}
export { MASTERY_STEPS };
try { window.__phMagic = { SPELLS, SPELL, EFFECTS, OBJECTS }; } catch { /* */ }
