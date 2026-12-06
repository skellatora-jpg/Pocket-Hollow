// Phase 15: the spell effect engine. A spell is effect + modifier + element; this file turns that into
// particles, sounds, poses and gentle changes to friends, things and the hollow. Every effect has a
// duration and cleans up after itself (and on reload), so nobody is ever left stuck tiny or upside down.
import { EFFECTS, MODS, ELEMENTS } from './spells.js';
import { CATALOGUE } from '../catalogue.js';
import { rand, pick, chance, clamp, dist, TAU } from '../util.js';
import { clampWalk } from '../world.js';

const ease = (t) => t * t * (3 - 2 * t);
const RAINBOW = ['#ffb3c7', '#ffc3a0', '#ffe39b', '#9fe3c8', '#a9c8ff', '#c9b0f0'];
const SWAP_SETS = [
  { hat: '#ffb3c7', cloak: '#9fe3c8', dress: '#ffe39b' }, { hat: '#9fe3c8', cloak: '#ffc3a0', dress: '#c9b0f0' },
  { hat: '#ffe39b', cloak: '#a9c8ff', dress: '#ffb3c7' }, { hat: '#c9b0f0', cloak: '#ffe39b', dress: '#9fe3c8' },
  { hat: '#ff9ab5', cloak: '#fff1dc', dress: '#a9d98a' }, { hat: '#a9c8ff', cloak: '#ffd6e8', dress: '#ffc3a0' },
];
const TRANSFORM_OK = new Set(['food', 'toy', 'plant', 'nature', 'decoration', 'instrument', 'magic', 'clothing', 'furniture', 'animal']);

export class SpellFx {
  constructor(magic) {
    this.m = magic; this.g = magic.g;
    this.char = new Map();   // char id -> [fx]
    this.items = [];          // {it, kind, t, dur, ...}
    this.world = [];          // {kind, t, dur, ...}
    this.t = 0;
  }
  get P() { return this.g.particles; }
  get A() { return this.g.audio; }
  get reduced() { return !!this.g.settings?.reducedMotion; }
  cols(spell) { const m = MODS[spell.mod] || MODS.none; return m.extra === 'rainbow' ? RAINBOW : (ELEMENTS[spell.el] || ELEMENTS.light).cols; }
  col(spell) { return pick(this.cols(spell)); }
  ptype(spell) { return (ELEMENTS[spell.el] || ELEMENTS.light).particle; }

  /** Apply a spell. ctx: { caster, target (character), item, spell, power (1, or ~1.6 on a bright cast) }. Returns a short description. */
  apply(ctx) {
    const { spell } = ctx, E = EFFECTS[spell.effect], M = MODS[spell.mod] || MODS.none;
    ctx.k = (ctx.power || 1) * M.k; ctx.dur = (E.dur || 4) * M.dur * (ctx.power > 1 ? 1.25 : 1);
    let out = '';
    try {
      if (E.on === 'char' || E.on === 'self') out = this.onChar(ctx);
      else if (E.on === 'item') out = this.onItem(ctx);
      else out = this.onWorld(ctx);
    } catch (e) { console.warn('spell effect', spell.effect, e); }
    this.flourish(ctx);
    if (M.echo && !ctx.echoed) this.g.after(1.6, () => this.apply({ ...ctx, echoed: true, power: (ctx.power || 1) * 0.7 }));
    return out;
  }
  /** The modifier's extra flourish around the spot the spell landed. */
  flourish(ctx) {
    const { spell } = ctx, M = MODS[spell.mod] || MODS.none, at = this.spot(ctx), P = this.P;
    const n = Math.round((this.reduced ? 4 : 10) * Math.min(1.6, ctx.k));
    if (M.extra === 'glitter' || ctx.power > 1) P.burst('sparkle', at.x, at.y, at.z, n, { color: this.col(spell), speed: 0.4 });
    if (M.extra === 'rainbow') for (let i = 0; i < 6; i++) P.spawn('confetti', at.x, at.y, at.z, { color: RAINBOW[i], vz: rand(0.3, 0.6), vx: rand(-0.2, 0.2), vy: rand(-0.1, 0.1), gravity: 0.6 });
    if (M.extra === 'wave') for (let i = 0; i < 3; i++) this.g.after(i * 0.25, () => P.spawn('ripple', at.x, at.y, 0.01, { color: this.col(spell), vx: 0, vy: 0, vz: 0, life: 1.2, size: 0.04 + i * 0.03 }));
    if (M.extra === 'spiral') for (let i = 0; i < 12; i++) { const a = i * 0.7, r = 0.02 + i * 0.008; P.spawn('sparkle', at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.6, at.z + i * 0.012, { color: this.col(spell), vx: Math.cos(a + 1.5) * 0.1, vy: 0, vz: 0.15, life: 1 }); }
    if (M.extra === 'zzz') for (let i = 0; i < 3; i++) P.spawn('zzz', at.x + 0.02 * i, at.y, at.z + 0.05, { vz: 0.1, vx: 0.03, vy: 0, life: 1.8, size: 0.03 });
    if (M.extra === 'giggle') this.A.sfx('giggle', { pitch: rand(1.1, 1.4) });
    if (M.extra === 'bounce' && ctx.target && ctx.target !== ctx.caster) ctx.target.jump?.(0.4);
  }
  spot(ctx) {
    if (ctx.target) return { x: ctx.target.x, y: ctx.target.y, z: (ctx.target.headHeight || 0.2) * 0.8 };
    if (ctx.item) return { x: ctx.item.x, y: ctx.item.y, z: ctx.item.z + 0.05 };
    const c = ctx.caster; return c ? { x: c.x, y: c.y, z: c.headHeight + 0.1 } : { x: 0, y: 0, z: 0.3 };
  }

  // ---------------------------------------------------------------- friends
  addChar(c, fx) { const L = this.char.get(c.id) || []; L.push(fx); this.char.set(c.id, L); return fx; }
  has(c, kind) { return (this.char.get(c.id) || []).some((f) => f.kind === kind); }
  onChar(ctx) {
    const g = this.g, c = ctx.target || ctx.caster, { spell } = ctx, P = this.P, col = this.col(spell);
    if (!c) return '';
    const E = EFFECTS[spell.effect], k = ctx.k, dur = ctx.dur;
    // a sleeper woken by a prank wakes up gently first
    if (E.prank && c.anim.sleeping) { c.brain?.wake?.(); c.forcedSleep = false; }
    switch (spell.effect) {
      case 'shower': this.addChar(c, { kind: 'shower', t: 0, dur: dur * Math.min(1.5, k), cols: this.cols(spell), type: this.ptype(spell) === 'confetti' ? 'confetti' : chance(0.5) ? 'star' : 'sparkle', rate: 14 * k }); break;
      case 'hearts': { const n = Math.round(6 * k); for (let i = 0; i < n; i++) g.after(i * 0.08, () => P.spawn('heart', c.x + rand(-0.06, 0.06), c.y, c.headHeight * rand(0.6, 1), { vz: rand(0.15, 0.32), life: 1.8, size: 0.03 * Math.min(1.6, k), color: pick(['#ffb3c7', '#ff9ab5', ...this.cols(spell)]) })); this.A.sfx('heart'); c.brain?.add?.('mood', 3); break; }
      case 'glow': this.addChar(c, { kind: 'glow', t: 0, dur, cols: this.cols(spell), rate: 8 * k }); break;
      case 'trail': this.addChar(c, { kind: 'trail', t: 0, dur, cols: this.cols(spell), rate: 18, star: spell.mod === 'bouncy' }); break;
      case 'twirl': c.trick?.('spin', 1, 1.4 * Math.min(1.6, k)); this.addChar(c, { kind: 'shower', t: 0, dur: 1.4, cols: this.cols(spell), type: 'sparkle', rate: 10 }); break;
      case 'halo': case 'tinyhat': case 'bloomhead': this.addChar(c, { kind: 'hat', acc: E.acc, col, t: 0, dur }); c.model?.setFx(E.acc, col); this.A.sfx('pop'); break;
      case 'bubbles': this.addChar(c, { kind: 'bubbles', t: 0, dur, cols: this.cols(spell), big: spell.mod === 'giant', rate: 5 * k }); break;
      case 'giggle': this.addChar(c, { kind: 'giggle', t: 0, dur, beat: 0 }); break;
      case 'hiccups': this.addChar(c, { kind: 'hiccups', t: 0, dur, beat: 0.4, col }); break;
      case 'wobble': this.addChar(c, { kind: 'wobble', t: 0, dur, amp: 0.22 * Math.min(1.5, k) }); break;
      case 'sneeze': this.addChar(c, { kind: 'sneeze', t: 0, dur, beat: 0.8, cols: this.cols(spell) }); break;
      case 'float': c.stop?.(); c.brain?.set?.('idle', dur + 1); this.addChar(c, { kind: 'float', t: 0, dur, flip: true }); break;
      case 'hover': c.stop?.(); c.brain?.set?.('idle', dur + 1); this.addChar(c, { kind: 'float', t: 0, dur, flip: false, bob: spell.mod === 'wave' }); break;
      case 'tickle': this.addChar(c, { kind: 'tickle', t: 0, dur, beat: 0 }); for (let i = 0; i < 8; i++) P.spawn('petal', c.x - 0.15, c.y + rand(-0.03, 0.03), c.headHeight * rand(0.3, 0.9), { vx: 0.35, vy: 0, vz: rand(-0.02, 0.05), life: 1, color: col }); break;
      case 'colorswap': this.colorSwap(c, dur); break;
      case 'squeak': if (!this.has(c, 'squeak')) { const v = c.look.voice || 1; (c.data.magicRestore ||= {}).voice ??= v; c.look.voice = v * 1.45; } this.addChar(c, { kind: 'squeak', t: 0, dur }); this.A.sfx('squeak', { pitch: 1.4 }); break;
      case 'bounce': this.addChar(c, { kind: 'bounce', t: 0, dur, beat: 0, power: spell.mod === 'giant' ? 0.75 : 0.45, wind: spell.mod === 'swift' }); break;
      case 'cloudlet': this.addChar(c, { kind: 'cloud', t: 0, dur, giggly: spell.mod === 'giggly', col }); break;
      case 'shrinkme': this.addChar(c, { kind: 'scale', t: 0, dur, to: spell.mod === 'tiny' ? 0.5 : 0.62 }); this.A.sfx('squeak', { pitch: 1.5 }); break;
      case 'grow': this.addChar(c, { kind: 'scale', t: 0, dur, to: 1.45 }); this.A.sfx('boing', { pitch: 0.7 }); break;
      case 'swapplaces': {
        const a = ctx.caster; if (!a || a === c) break;
        P.burst('pop', a.x, a.y, a.headHeight * 0.5, 4, { color: col }); P.burst('pop', c.x, c.y, c.headHeight * 0.5, 4, { color: col });
        [a.x, c.x] = [c.x, a.x]; [a.y, c.y] = [c.y, a.y]; a.stop?.(); c.stop?.();
        P.burst('sparkle', a.x, a.y, a.headHeight * 0.5, 10, { color: col }); P.burst('sparkle', c.x, c.y, c.headHeight * 0.5, 10, { color: col }); this.A.sfx('poof'); break;
      }
      case 'sleepy': {
        if (c.anim.sleeping) break;
        c.yawn?.(); P.burst('sparkle', c.x, c.y, c.headHeight + 0.05, 8, { color: col, speed: 0.15, lift: 0.3 });
        g.after(1.5, () => { if (!g.world.characters.includes(c)) return; c.forcedSleep = true; c.brain?.set?.('sleep', dur); });
        g.after(1.5 + dur, () => { if (c.forcedSleep && g.world.characters.includes(c)) { c.forcedSleep = false; c.brain?.wake?.(); } });
        break;
      }
      case 'dreambubble': {
        const fav = c.data.favouriteItem || Object.entries(c.data.itemOpinions || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
        const em = (fav && CATALOGUE.find((x) => x.name === fav)?.emoji) || pick(['🌙', '⭐', '🍰', '🧸', '🌷', '🎈', '🫖', '🐸']);
        g.speech.say(c, `${em} ${pick(['…', '✨', '♡'])}`, 'sleepy', { thought: true, hold: dur * 0.6 });
        P.burst('bubble', c.x, c.y, c.headHeight + 0.1, 4, { color: col, speed: 0.08, lift: 0.3, life: 2 });
        if (ctx.echoed !== true && spell.mod === 'echo') { /* echo handled by apply */ }
        break;
      }
      default: break;
    }
    return E.words + ' ' + c.name;
  }
  colorSwap(c, dur) {
    const S = this.g.styleSys; if (!S) return;
    const R = (c.data.magicRestore ||= {});
    if (!R.look) R.look = { hat: c.data.look.hat, cloak: c.data.look.cloak, dress: c.data.look.dress, color: c.data.look.color };
    const set = pick(SWAP_SETS), patch = c.model?.humanoid ? set : { color: set.cloak };
    try { S.setLook(c, patch, { quiet: true }); } catch (e) { console.warn(e); }
    const fx = this.char.get(c.id)?.find((f) => f.kind === 'colorswap');
    if (fx) fx.dur = fx.t + dur; else this.addChar(c, { kind: 'colorswap', t: 0, dur });
  }
  endChar(c, f) {
    const g = this.g;
    if (f.kind === 'hat') { if (!(this.char.get(c.id) || []).some((x) => x !== f && x.kind === 'hat')) c.model?.setFx(null); this.P.burst('sparkle', c.x, c.y, c.headHeight + 0.05, 6, { color: f.col }); }
    if (f.kind === 'squeak') { if (c.data.magicRestore?.voice) { c.look.voice = c.data.magicRestore.voice; delete c.data.magicRestore.voice; } }
    if (f.kind === 'colorswap') this.restoreLook(c);
    if (f.kind === 'float' || f.kind === 'scale' || f.kind === 'wobble' || f.kind === 'tickle') { c.magicPose = null; if (f.kind === 'float') { c.vz = -0.2; } }
    if (f.kind === 'bighead') { c.magicPose = null; this.P.burst('pop', c.x, c.y, c.headHeight, 3, { color: '#ffe39b' }); g.audio.sfx('pop'); }
    if (f.kind === 'liftdrop') { c.magicPose = null; g.after(0.35, () => { if (!g.world.characters.includes(c)) return; g.audio.sfx('thud'); c.kick?.(1.35); this.P.burst('dust', c.x, c.y, 0.01, 8, { speed: 0.12 }); for (let i = 0; i < 4; i++) g.after(i * 0.4, () => this.P.burst('star', c.x, c.y, c.headHeight + 0.04, 2, { color: '#ffe39b', speed: 0.06, lift: 0.05 })); c.setEmotion?.('surprised', 2.5); }); }
    if (f.kind === 'frog') g.potions?.unfrog(c);
    if (f.kind === 'backfire') { c.model?.setFx(null); this.P.burst('pop', c.x, c.y, c.headHeight + 0.05, 3, { color: '#ffe39b' }); g.audio.sfx('poof'); }
  }
  restoreLook(c) {
    const R = c.data.magicRestore; if (!R?.look) return;
    const patch = {}; for (const [k, v] of Object.entries(R.look)) if (v !== undefined) patch[k] = v;
    delete R.look;
    try { this.g.styleSys?.setLook(c, patch, { quiet: true }); } catch (e) { Object.assign(c.data.look, patch); }
  }
  /** A harmless, funny backfire on the caster (hat into a duck, a confetti sneeze, a squeak, tiny-ness, hiccups). */
  backfire(c) {
    const kind = pick(c.model?.humanoid ? ['duck', 'duck', 'sneeze', 'hiccups', 'shrink', 'colorswap'] : ['sneeze', 'hiccups', 'shrink']);
    if (kind === 'duck') { c.model?.setFx('fx_duck'); this.addChar(c, { kind: 'backfire', t: 0, dur: 7 }); this.g.after(0.3, () => this.A.sfx('quack')); this.g.after(2.2, () => this.A.sfx('quack')); return 'duck'; }
    if (kind === 'sneeze') { this.addChar(c, { kind: 'sneeze', t: 0, dur: 4, beat: 0.2, cols: RAINBOW }); return 'sneeze'; }
    if (kind === 'hiccups') { this.addChar(c, { kind: 'hiccups', t: 0, dur: 6, beat: 0.3, col: '#ffe39b' }); return 'hiccups'; }
    if (kind === 'shrink') { this.addChar(c, { kind: 'scale', t: 0, dur: 6, to: 0.6 }); this.A.sfx('squeak', { pitch: 1.5 }); return 'shrink'; }
    this.colorSwap(c, 8); return 'colours';
  }
  updateChar(c, L, dt) {
    const P = this.P, g = this.g;
    let pose = null;
    for (const f of L) {
      f.t += dt;
      const fin = ease(clamp(f.t / 0.6)) * ease(clamp((f.dur - f.t) / 0.6));
      switch (f.kind) {
        case 'shower': if (Math.random() < dt * f.rate) P.spawn(f.type, c.x + rand(-0.07, 0.07), c.y + rand(-0.02, 0.02), c.headHeight + rand(0.12, 0.22), { vz: -0.12, vx: rand(-0.02, 0.02), vy: 0, gravity: 0.25, life: 1.2, color: pick(f.cols), size: rand(0.018, 0.03) }); break;
        case 'glow': if (Math.random() < dt * f.rate) { const a = rand(TAU); P.spawn('sparkle', c.x + Math.cos(a) * 0.06, c.y + Math.sin(a) * 0.03, c.headHeight * rand(0.2, 1), { vz: 0.05, vx: 0, vy: 0, life: 0.9, color: pick(f.cols), size: 0.02 }); } break;
        case 'trail': { const sp = Math.hypot(c.vx, c.vy); if (sp > 0.02 && Math.random() < dt * f.rate) P.spawn(f.star ? 'star' : 'sparkle', c.x, c.y, 0.015, { vz: f.star ? 0.25 : 0.02, vx: 0, vy: 0, gravity: f.star ? 0.8 : 0, life: 1.6, color: f.cols[Math.floor(f.t * 6) % f.cols.length], size: 0.022 }); break; }
        case 'bubbles': if (Math.random() < dt * f.rate) P.spawn('bubble', c.x + rand(-0.06, 0.06), c.y, c.headHeight * rand(0.5, 1.1), { vz: rand(0.06, 0.14), vx: rand(-0.02, 0.02), vy: 0, life: rand(1.6, 2.6), color: pick(f.cols), size: f.big ? 0.06 : rand(0.02, 0.035) }); break;
        case 'giggle': f.beat -= dt; if (f.beat <= 0) { f.beat = rand(0.9, 1.5); c.setEmotion?.('joy', 1.2); c.kick?.(0.86); this.A.sfx('giggle', { pitch: c.look.voice }); c.emote?.(pick(['hee', 'ha!', '♪', 'hehe']), '#ffd6e8'); } break;
        case 'hiccups': f.beat -= dt; if (f.beat <= 0) { f.beat = rand(0.9, 1.5); if (c.z <= 0.001) c.jump?.(0.22); c.emote?.('hic!', '#fff1dc'); this.A.sfx('hic', { pitch: c.look.voice }); P.burst('sparkle', c.x, c.y, c.headHeight, 3, { color: f.col, speed: 0.1 }); } break;
        case 'wobble': pose = { ...pose, wob: Math.sin(f.t * 9) * f.amp * fin }; c.anim.leanExtra = Math.sin(f.t * 7) * 0.2 * fin; break;
        case 'tickle': pose = { ...pose, wob: Math.sin(f.t * 22) * 0.12 * fin }; f.beat -= dt; if (f.beat <= 0) { f.beat = 0.7; this.A.sfx('giggle', { pitch: (c.look.voice || 1) * 1.1 }); c.setEmotion?.('joy', 1); } break;
        case 'sneeze': f.beat -= dt; if (f.beat <= 0) { f.beat = rand(1.4, 2.2); c.setEmotion?.('surprised', 0.5); g.after(0.35, () => { if (!g.world.characters.includes(c)) return; this.A.sfx('sneeze', { pitch: c.look.voice }); c.kick?.(0.8); const dir = c.facing || 1; for (let i = 0; i < (this.reduced ? 5 : 14); i++) P.spawn('confetti', c.x + dir * 0.03, c.y + 0.01, c.headHeight * 0.75, { vx: dir * rand(0.15, 0.45), vy: rand(-0.08, 0.08), vz: rand(0.1, 0.35), gravity: 0.7, life: 1.4, color: pick(f.cols) }); }); } break;
        case 'float': {
          const k = fin; c.stop?.();
          c.z = Math.max(c.z, (c.ground || 0) + 0.12 * k + (f.bob ? Math.sin(f.t * 2.5) * 0.03 * k : 0)); c.vz = 0;
          if (f.t > f.dur - 0.05) c.vz = -0.1;
          pose = { ...pose, flip: f.flip ? k : 0, spin: f.flip ? 0 : Math.sin(f.t * 1.5) * 0.3 * k };
          if (Math.random() < dt * 6) P.spawn('sparkle', c.x + rand(-0.05, 0.05), c.y, c.z + rand(0, 0.05), { vz: -0.05, vx: 0, vy: 0, life: 0.8, color: '#fff6c8', size: 0.018 });
          break;
        }
        case 'bounce': f.beat -= dt; if (f.beat <= 0 && c.z <= (c.ground || 0) + 0.001) { f.beat = f.wind ? 0.32 : 0.55; c.jump?.(f.wind ? 0.25 : f.power); this.A.sfx('boing', { pitch: rand(1, 1.3) }); } if (f.wind) pose = { ...pose, wob: Math.sin(f.t * 16) * 0.08 }; break;
        case 'cloud': if (Math.random() < dt * 10) P.spawn(f.giggly ? 'confetti' : 'sweat', c.x + rand(-0.04, 0.04), c.y, c.headHeight + 0.14, { vz: -0.25, vx: 0, vy: 0, gravity: 0.6, life: 0.7, color: f.giggly ? pick(RAINBOW) : '#cfe9ff', size: 0.018 }); if (f.giggly && Math.random() < dt * 0.8) c.emote?.('hee', '#ffd6e8'); break;
        case 'scale': { const s = 1 + (f.to - 1) * fin; pose = { ...pose, scale: s }; break; }
        case 'bighead': { pose = { ...pose, head: 1 + (f.to - 1) * fin, wob: Math.sin(f.t * 3) * 0.06 * fin }; if (Math.random() < dt * 0.5) c.emote?.(pick(['!', '?', '…']), '#ffe39b'); break; }
        case 'liftdrop': {
          // up, up, up… (legs kicking), a wobble at the top, then down she comes
          c.stop?.(); const up = ease(clamp(f.t / 1.6)), top = 0.38;
          if (f.t < f.dur - 0.25) { c.z = Math.max(c.z, (c.ground || 0) + top * up + Math.sin(f.t * 3) * 0.02 * up); c.vz = 0; pose = { ...pose, wob: Math.sin(f.t * 8) * 0.12 * up }; if (Math.random() < dt * 5) P.spawn('sparkle', c.x + rand(-0.05, 0.05), c.y, c.z, { vz: -0.05, vx: 0, vy: 0, life: 0.8, color: '#c9b0f0', size: 0.016 }); if (!f.yelp && f.t > 1.2) { f.yelp = 1; c.emote?.('!?', '#ffe39b'); c.setEmotion?.('surprised', 2); } }
          else c.vz = -1.4;
          break;
        }
        case 'frog': { if (Math.random() < dt * 0.4) { this.A.sfx('ribbit', { pitch: rand(0.7, 0.85) }); c.emote?.('ribbit', '#9fe3c8'); } break; }
        case 'squeak': case 'colorswap': case 'hat': case 'backfire': break;
      }
    }
    c.magicPose = pose;
    const done = L.filter((f) => f.t >= f.dur);
    if (done.length) { for (const f of done) { try { this.endChar(c, f); } catch (e) { console.warn(e); } } this.char.set(c.id, L.filter((f) => f.t < f.dur)); }
  }

  // ---------------------------------------------------------------- things
  itemsNear(c, r = 0.7, n = 6) {
    const live = (this.g.items?.live() || []).filter((i) => !i.held && !i.carriedBy && !i.wornBy && !i.magic);
    return live.map((i) => [i, c ? dist(c.x, c.y, i.x, i.y) : Math.hypot(i.x, i.y)]).filter(([, d]) => d < r).sort((a, b) => a[1] - b[1]).slice(0, n).map(([i]) => i);
  }
  claim(it, kind, data) { it.magic = kind; const f = { it, kind, t: 0, ...data }; this.items.push(f); return f; }
  onItem(ctx) {
    const g = this.g, P = this.P, { spell, caster: c } = ctx, E = EFFECTS[spell.effect], col = this.col(spell);
    let list = ctx.item ? [ctx.item] : [];
    if (E.many || spell.mod === 'giant') list = [...new Set([...list, ...this.itemsNear(c, 0.75, spell.effect === 'juggle' ? 3 : spell.effect === 'stack' ? 5 : 8)])];
    if (!list.length && c) list = this.itemsNear(c, 2, 1);
    list = list.filter((i) => !i.dead);
    if (!list.length) {
      // nothing to work on: conjure a little something to play with instead
      const thing = pick(['ball', 'teacup', 'apple', 'flower', 'star', 'cupcake']);
      g.items?.spawnByName?.(thing, { x: clamp((c?.x || 0) + 0.12, -0.7, 0.7), y: clamp((c?.y || 0) + 0.06, -0.5, 0.6) });
      return 'a little ' + thing;
    }
    const dur = ctx.dur;
    switch (spell.effect) {
      case 'levitate': list.slice(0, spell.mod === 'giant' ? 6 : 1).forEach((it, i) => { it.held = true; this.claim(it, 'levitate', { dur: dur + i * 0.3, base: it.z, ph: rand(TAU), h: 0.12 + 0.04 * ctx.k }); }); break;
      case 'juggle': if (!c) break; list.slice(0, 3).forEach((it, i) => { it.held = true; this.claim(it, 'juggle', { dur, c, ph: (i / 3) * TAU, n: Math.min(3, list.length) }); }); c.stop?.(); c.brain?.set?.('idle', dur + 1); break;
      case 'orbit': if (!c) break; list.slice(0, 5).forEach((it, i, a) => { it.held = true; this.claim(it, 'orbit', { dur, c, ph: (i / a.length) * TAU, r: 0.14 + a.length * 0.01 }); }); break;
      case 'shrink': list.slice(0, spell.mod === 'giant' ? 6 : 1).forEach((it) => this.claim(it, 'scale', { dur, to: spell.mod === 'tiny' ? 0.35 : 0.5 })); this.A.sfx('squeak', { pitch: 1.4 }); break;
      case 'enlarge': list.slice(0, spell.mod === 'giant' && list.length > 1 ? 4 : 1).forEach((it) => this.claim(it, 'scale', { dur, to: spell.mod === 'giant' ? 2 : 1.6 })); this.A.sfx('boing', { pitch: 0.7 }); break;
      case 'spin': list.slice(0, 3).forEach((it) => { it.vspin = (spell.mod === 'swift' ? 40 : 22) * ctx.k; it.bump(0, 0, 0.3); this.claim(it, 'spin', { dur: 2.5, col }); }); break;
      case 'boing': list.slice(0, 3).forEach((it) => { it.bump(rand(-0.1, 0.1), rand(-0.05, 0.05), 0.9 * Math.min(1.5, ctx.k)); it.squash = 0.5; }); this.A.sfx('boing'); break;
      case 'dance': list.forEach((it, i) => this.claim(it, 'hop', { dur: dur, beat: i * 0.12 * (spell.mod === 'wave' ? 2 : 1), col })); break;
      case 'gather': list.forEach((it) => { const dx = c.x - it.x, dy = c.y - it.y, d = Math.hypot(dx, dy) || 1; const sp = (spell.mod === 'swift' ? 1.3 : 0.9) * Math.min(d, 0.6); it.bump(dx / d * sp, dy / d * sp, 0.25); }); break;
      case 'scatter': list.forEach((it) => { const a = c ? Math.atan2(it.y - c.y, it.x - c.x) + rand(-0.5, 0.5) : rand(TAU); it.bump(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.35); }); this.A.sfx('whoosh'); break;
      case 'stack': {
        const base = c ? { x: clamp(c.x + 0.1 * (c.facing || 1), -0.7, 0.7), y: c.y + 0.02 } : { x: 0, y: 0 };
        let z = 0; list.slice(0, 5).forEach((it, i) => { it.held = true; const f = this.claim(it, 'stack', { dur: 8 + i * 0.3, x: base.x + rand(-0.006, 0.006), y: base.y, z, tz: z }); z += Math.max(0.03, it.h * (it.magicK || 1) * 0.9); f.wob = rand(TAU); });
        break;
      }
      case 'transform': list.slice(0, 1).forEach((it) => this.transform(it, spell, ctx)); break;
      case 'recolor': list.slice(0, spell.mod === 'giant' ? 5 : 1).forEach((it) => this.recolor(it, spell.mod === 'rainbow' ? null : col, spell.mod === 'rainbow')); break;
      case 'bloom': list.slice(0, 2).forEach((it) => { const n = Math.round(1 + ctx.k); for (let i = 0; i < n; i++) g.after(0.2 * i, () => g.items?.spawnByName?.(pick(['flower', 'daisy', 'tulip', 'rose', 'sunflower']), { x: clamp(it.x + rand(-0.08, 0.08), -0.78, 0.78), y: clamp(it.y + rand(-0.05, 0.06), -0.6, 0.7) })); P.burst('petal', it.x, it.y, it.z + 0.05, 8, { color: col }); }); break;
      case 'copy': list.slice(0, 1).forEach((it) => g.items?.spawnByName?.(it.name, { x: clamp(it.x + 0.08, -0.78, 0.78), y: it.y + 0.02 })); break;
      case 'illusion': list.slice(0, 1).forEach(async (it) => {
        const made = await g.items?.spawnByName?.(it.name, { x: clamp(it.x + rand(-0.12, 0.12), -0.78, 0.78), y: clamp(it.y + rand(0.03, 0.08), -0.6, 0.7) });
        const copy = Array.isArray(made) ? made[0] : made;
        if (copy && copy.x !== undefined) this.claim(copy, 'illusion', { dur: 7 * (spell.mod === 'giant' ? 1.4 : 1), cols: this.cols(spell), big: spell.mod === 'giant' });
      }); break;
      default: break;
    }
    for (const it of list.slice(0, 4)) P.burst(this.ptype(spell) === 'confetti' ? 'confetti' : 'sparkle', it.x, it.y, it.z + 0.04, this.reduced ? 3 : 7, { color: col, speed: 0.2 });
    return E.words + ' ' + (list.length > 1 ? 'things' : 'the ' + list[0].name);
  }
  async transform(it, spell, ctx) {
    const g = this.g;
    let name = spell.param;
    if (!name) {
      const cat = it.spec?.tags?.category || it.tags?.category;
      const pool = CATALOGUE.filter((x) => x.name !== it.name && TRANSFORM_OK.has(x.tags?.category) && (x.tags?.category === cat || !TRANSFORM_OK.has(cat)));
      name = pick(pool.length ? pool : CATALOGUE.filter((x) => TRANSFORM_OK.has(x.tags?.category)))?.name || 'flower';
    }
    const at = { x: it.x, y: it.y };
    this.P.burst('pop', at.x, at.y, it.z + 0.05, 3, { color: this.col(spell) }); this.A.sfx('poof');
    it.remove();
    try { const out = await g.items?.spawnByName?.(name, at); ctx.made = name; return out; } catch (e) { console.warn(e); }
  }
  recolor(it, col, rainbow) {
    const mats = [];
    it.model?.traverse((o) => { if (o.isMesh && o.material?.color && o.material.side !== 1 && !o.userData.outline) { if (!o.material.userData?.ownCopy) { o.material = o.material.clone(); o.material.userData = { ownCopy: true }; } mats.push(o.material); } });
    if (!mats.length) return;
    if (rainbow) { this.claim(it, 'rainbow', { dur: 9, mats }); return; }
    for (const m of mats.slice(0, 3)) m.color.set(col);
    it.color = col;
  }
  updateItems(dt) {
    const P = this.P;
    for (const f of this.items) {
      const it = f.it; f.t += dt;
      if (it.dead) { f.t = f.dur = 1; continue; }
      const fin = ease(clamp(f.t / 0.5)) * ease(clamp((f.dur - f.t) / 0.5));
      switch (f.kind) {
        case 'levitate': it.z = f.base + f.h * fin + Math.sin(f.t * 2 + f.ph) * 0.015 * fin; it.spin += dt * 0.8; it.vx = it.vy = it.vz = 0; if (Math.random() < dt * 3) P.spawn('sparkle', it.x, it.y, it.z - 0.01, { vz: -0.05, vx: 0, vy: 0, life: 0.6, color: '#fff6c8', size: 0.015 }); break;
        case 'juggle': { const c = f.c; if (!c || !this.g.world.characters.includes(c)) { f.dur = f.t; break; } const a = f.t * 4 + f.ph; it.x = c.x + Math.cos(a) * 0.06; it.y = c.y + 0.02; it.z = c.headHeight + 0.04 + Math.abs(Math.sin(a)) * 0.14; it.vx = it.vy = it.vz = 0; c.armTarget = 1; break; }
        case 'orbit': { const c = f.c; if (!c || !this.g.world.characters.includes(c)) { f.dur = f.t; break; } const a = f.t * 1.6 + f.ph; it.x = c.x + Math.cos(a) * f.r * fin; it.y = c.y + Math.sin(a) * f.r * 0.7 * fin; it.z = 0.05 + 0.08 * fin + Math.sin(a * 2) * 0.02; it.vx = it.vy = it.vz = 0; break; }
        case 'scale': it.magicK = 1 + (f.to - 1) * fin; break;
        case 'spin': if (Math.random() < dt * 8) P.spawn('sparkle', it.x, it.y, it.z + 0.03, { life: 0.5, color: f.col, size: 0.015 }); break;
        case 'hop': f.beat -= dt; if (f.beat <= 0 && it.z < 0.01) { f.beat = 0.5; it.bump(0, 0, 0.45); it.squash = 0.3; } break;
        case 'stack': it.x = f.x + Math.sin(f.t * 2 + f.wob) * 0.004; it.y = f.y; it.z = f.tz + 0.01; it.vx = it.vy = it.vz = 0; break;
        case 'rainbow': { const c = ['#ffb3c7', '#ffc3a0', '#ffe39b', '#9fe3c8', '#a9c8ff', '#c9b0f0'][Math.floor(f.t * 3) % 6]; for (const m of f.mats.slice(0, 3)) m.color.set(c); it.color = c; break; }
        case 'illusion': if (Math.random() < dt * 5) P.spawn('sparkle', it.x + rand(-0.03, 0.03), it.y, it.z + rand(0, 0.08), { life: 0.6, color: pick(f.cols), size: 0.016 }); it.magicK = (f.big ? 1.5 : 1) * (0.92 + Math.sin(f.t * 5) * 0.06); break;
      }
    }
    const done = this.items.filter((f) => f.t >= f.dur);
    if (!done.length) return;
    for (const f of done) {
      const it = f.it; it.magic = null;
      if (['levitate', 'juggle', 'orbit', 'stack'].includes(f.kind)) { it.held = false; it.vz = f.kind === 'stack' ? 0.1 : 0; if (f.kind === 'stack') it.bump(rand(-0.15, 0.15), rand(-0.1, 0.1), 0.2); }
      if (f.kind === 'scale') it.magicK = 1;
      if (f.kind === 'illusion') { it.magicK = 1; this.P.burst('sparkle', it.x, it.y, it.z + 0.04, 8, { color: pick(f.cols) }); it.remove(); }
    }
    this.items = this.items.filter((f) => f.t < f.dur);
  }

  // ---------------------------------------------------------------- the hollow
  onWorld(ctx) {
    const g = this.g, P = this.P, { spell, caster: c } = ctx, E = EFFECTS[spell.effect], col = this.col(spell), k = ctx.k;
    const here = c ? { x: c.x, y: c.y } : { x: 0, y: 0.1 };
    const near = (r = 0.18) => { const a = rand(TAU), d = rand(0.06, r); return clampWalk(clamp(here.x + Math.cos(a) * d, -0.78, 0.78), clamp(here.y + Math.sin(a) * d * 0.7, -0.6, 0.7)); };
    const spawn = (name, at) => { try { return g.items?.spawnByName?.(name, at); } catch (e) { console.warn(e); } };
    if (E.weather) { g.living?.setWeather(E.weather) ?? (g.weather = E.weather); }
    switch (spell.effect) {
      case 'fireflies': this.world.push({ kind: 'fireflies', t: 0, dur: ctx.dur, cols: this.cols(spell), n: Math.round(14 * Math.min(1.8, k)), pts: [] }); break;
      case 'rainbow': this.world.push({ kind: 'rainbow', t: 0, dur: ctx.dur * (spell.mod === 'swift' ? 0.6 : 1), swift: spell.mod === 'swift' }); this.A.sfx('chime'); break;
      case 'aurora': this.world.push({ kind: 'aurora', t: 0, dur: ctx.dur }); break;
      case 'constellation': this.world.push({ kind: 'constellation', t: 0, dur: ctx.dur, pts: Array.from({ length: 7 }, (_, i) => ({ x: 0.15 + i * 0.11 + rand(-0.04, 0.04), y: 0.08 + rand(0, 0.14), tw: rand(TAU) })) }); this.A.sfx('crit'); break;
      case 'dawn': case 'dusk': {
        const now = g.clockDayT?.() ?? g.dayT, want = spell.effect === 'dawn' ? 0.33 : 0.93;
        let shift = want - now; if (shift > 0.5) shift -= 1; if (shift < -0.5) shift += 1;
        this.world = this.world.filter((w) => w.kind !== 'time'); this.world.push({ kind: 'time', t: 0, dur: ctx.dur, shift }); break;
      }
      case 'flowers': {
        const n = Math.round((spell.mod === 'giant' ? 6 : 3) * Math.min(1.4, k));
        for (let i = 0; i < n; i++) {
          let at;
          if (spell.mod === 'wave') { const a = (i / n) * TAU; at = { x: here.x + Math.cos(a) * 0.14, y: here.y + Math.sin(a) * 0.1 }; }
          else if (spell.mod === 'spiral') { const a = i * 1.3, r = 0.06 + i * 0.03; at = { x: here.x + Math.cos(a) * r, y: here.y + Math.sin(a) * r * 0.7 }; }
          else at = near(0.22);
          at = clampWalk(clamp(at.x, -0.78, 0.78), clamp(at.y, -0.6, 0.7));
          g.after(i * 0.18, () => { spawn(spell.school === 'star' ? pick(['star flower', 'moonflower', 'flower']) : pick(['flower', 'daisy', 'tulip', 'rose', 'sunflower', 'bluebell']), at); P.burst('petal', at.x, at.y, 0.05, 5, { color: pick(this.cols(spell)) }); });
        }
        break;
      }
      case 'mushrooms': for (let i = 0; i < 3; i++) g.after(i * 0.25, () => spawn('mushroom', near(0.2))); break;
      case 'conjure': { const n = spell.mod === 'giant' ? 1 : spell.mod === 'bouncy' ? 4 : Math.round(1 + k); for (let i = 0; i < n; i++) g.after(i * 0.2, async () => { const out = await spawn(spell.param || 'flower', near(0.16)); const it = Array.isArray(out) ? out[0] : out; if (it?.bump && spell.mod === 'bouncy') it.bump(rand(-0.2, 0.2), rand(-0.1, 0.1), 0.6); if (it && spell.mod === 'giant') this.claim(it, 'scale', { dur: 30, to: 1.6 }); }); break; }
      case 'picnic': {
        const set = spell.mod === 'tiny' ? ['teacup', 'teapot', 'cookie'] : spell.mod === 'glitter' ? ['blanket', 'cupcake', 'star', 'teapot'] : ['blanket', 'sandwich', 'apple', 'teapot'];
        const spot = near(0.14);
        set.forEach((n, i) => g.after(i * 0.3, () => spawn(n, { x: clamp(spot.x + (i ? rand(-0.06, 0.06) : 0), -0.78, 0.78), y: clamp(spot.y + (i ? rand(-0.04, 0.05) : 0), -0.6, 0.7) })));
        g.after(1.6, () => { for (const o of g.world.characters) if (!o.anim.sleeping && g.social?.free?.(o) !== false && chance(0.8)) { const a = rand(TAU); o.moveTo(spot.x + Math.cos(a) * 0.12, spot.y + Math.sin(a) * 0.08, 0.2); g.after(4, () => { if (o.arrived?.(0.06)) { o.anim.sitting = true; o.setEmotion?.('content', 4); g.after(7, () => { o.anim.sitting = false; }); } }); } });
        break;
      }
      case 'fort': case 'bridge': {
        const softs = spell.mod === 'gentle' ? ['pillow', 'cushion', 'blanket'] : spell.effect === 'fort' && spell.school === 'nature' ? ['bush', 'leaf', 'flower'] : ['cushion', 'pillow', 'block', 'book'];
        let things = this.itemsNear(c, 0.9, 6);
        const need = Math.max(0, 5 - things.length);
        const spot = spell.effect === 'fort' ? near(0.08) : here;
        const build = () => {
          things = this.itemsNear(c, 1.1, 6);
          things.forEach((it, i) => {
            let tx, ty;
            if (spell.effect === 'fort') { const a = (i / things.length) * TAU; tx = spot.x + Math.cos(a) * 0.13; ty = spot.y + Math.sin(a) * 0.09; }
            else { const dir = c ? (c.facing || 1) : 1; tx = clamp(here.x + dir * (0.08 + i * 0.075), -0.78, 0.78); ty = here.y + 0.04; }
            P.burst('sparkle', it.x, it.y, it.z + 0.03, 4, { color: col }); it.x = tx; it.y = ty; it.vx = it.vy = 0; it.vz = 0.3; it.restT = 0;
            g.after(0.1, () => P.burst('sparkle', tx, ty, 0.05, 5, { color: col }));
          });
          if (spell.effect === 'fort') g.after(0.8, () => { if (c && g.world.characters.includes(c)) { c.moveTo(spot.x, spot.y, 0.2); g.after(2.5, () => { c.anim.sitting = true; c.setEmotion?.('joy', 3); g.after(6, () => { c.anim.sitting = false; }); }); } });
        };
        for (let i = 0; i < need; i++) g.after(i * 0.15, () => spawn(pick(softs), near(0.25)));
        g.after(need ? need * 0.15 + 0.9 : 0.1, build);
        break;
      }
      case 'breeze': { const a = rand(TAU), vx = Math.cos(a), vy = Math.sin(a); for (const it of g.items?.live() || []) if (!it.held && it.unit <= 0.75) it.bump(vx * 0.4 * k, vy * 0.3 * k, 0.15); for (let i = 0; i < 18; i++) P.spawn('petal', rand(-0.7, 0.7) - vx * 0.3, rand(-0.5, 0.6) - vy * 0.3, rand(0.05, 0.3), { vx: vx * 0.5, vy: vy * 0.35, vz: 0.02, life: 1.6, color: pick(['#a9d98a', '#fff1dc', '#ffd6e8']) }); for (const o of g.world.characters) o.anim.leanExtra = 0.2; g.after(1.2, () => { for (const o of g.world.characters) o.anim.leanExtra = 0; }); this.A.sfx('whoosh'); break; }
      case 'ripples': for (let i = 0; i < 6; i++) g.after(i * 0.3, () => P.spawn('ripple', here.x + rand(-0.2, 0.2), here.y + rand(-0.15, 0.15), 0.01, { vx: 0, vy: 0, vz: 0, life: 1.4, size: rand(0.04, 0.08), color: col })); break;
      case 'lullaby': {
        this.world.push({ kind: 'notes', t: 0, dur: ctx.dur, c, cols: this.cols(spell) });
        for (const o of g.world.characters) { if (o === c) continue; o.brain?.add?.('mood', 4); if ((o.data.stats?.energy ?? 70) < 55 && chance(0.6)) g.after(rand(1, 3), () => o.yawn?.()); }
        break;
      }
      case 'yawn': g.world.characters.forEach((o) => g.after(0.3 + dist(o.x, o.y, here.x, here.y) * 3, () => o.yawn?.())); break;
      case 'starfall': {
        const n = Math.round((spell.mod === 'tiny' ? 2 : spell.mod === 'giant' ? 16 : 8) * Math.min(1.5, k));
        for (let i = 0; i < n; i++) g.after(i * rand(0.15, 0.4), () => {
          const x = rand(-0.7, 0.7), y = rand(-0.4, 0.6), z = 1.1;
          const p = P.spawn('star', x - 0.25, y, z, { vx: 0.25, vy: 0, vz: -1.0, gravity: 0, life: 1.0, color: pick(this.cols(spell)), size: 0.035 });
          if (p) g.after(1.0, () => { P.burst('sparkle', x, y, 0.02, this.reduced ? 3 : 8, { color: '#fff6c8', speed: 0.25 }); if (spell.mod === 'bouncy') P.spawn('star', x, y, 0.02, { vx: rand(-0.2, 0.2), vy: 0, vz: 0.5, gravity: 1.2, life: 1.1, color: '#ffe39b', size: 0.025 }); this.A.sfx('note', { note: 84 + Math.floor(rand(0, 8)), vol: 0.04 }); });
        });
        break;
      }
      case 'shardcall': { const n = ctx.power > 1 ? 3 : 2; for (let i = 0; i < n; i++) g.after(i * 0.5, () => g.shards?.spawnFalling?.({ force: true, at: near(0.3) })); break; }
      default: break;
    }
    return E.words;
  }
  updateWorld(dt) {
    const g = this.g, P = this.P;
    for (const w of this.world) {
      w.t += dt;
      const fin = ease(clamp(w.t / 2)) * ease(clamp((w.dur - w.t) / 2));
      if (w.kind === 'fireflies') { if (Math.random() < dt * w.n * 0.6) P.spawn('sparkle', rand(-0.75, 0.75), rand(-0.5, 0.65), rand(0.04, 0.3), { vx: rand(-0.03, 0.03), vy: rand(-0.02, 0.02), vz: rand(-0.01, 0.03), life: rand(1.5, 2.6), color: pick(w.cols), size: rand(0.015, 0.025) }); }
      if (w.kind === 'time') g.dayShift = w.shift * ease(clamp(w.t / 3)) * ease(clamp((w.dur - w.t) / 3));
      if (w.kind === 'notes') { const c = w.c; if (c && g.world.characters.includes(c) && Math.random() < dt * 2.5) { c.emote?.(pick(['♪', '♫', '♬']), pick(w.cols)); if (Math.random() < 0.5) this.A.sfx('note', { note: 72 + pick([0, 2, 4, 7, 9]), vol: 0.05 }); } }
      w.fin = fin;
    }
    const done = this.world.filter((w) => w.t >= w.dur);
    if (done.length) { if (done.some((w) => w.kind === 'time')) g.dayShift = 0; this.world = this.world.filter((w) => w.t < w.dur); }
  }
  /** Screen-space sky effects: rainbow arcs, aurora ribbons, constellations, the lullaby glow. */
  draw(ctx) {
    const r = this.g.renderer, W = r.w, H = r.h;
    for (const w of this.world) {
      const a = w.fin ?? 0; if (a <= 0.01) continue;
      if (w.kind === 'rainbow') {
        ctx.save(); ctx.globalAlpha = a * 0.45; ctx.lineWidth = Math.max(5, W * 0.012);
        const cx = W * 0.5, cy = H * 0.95, R0 = Math.min(W, H * 1.5) * 0.62;
        RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, R0 - i * ctx.lineWidth, Math.PI * 1.08, Math.PI * (w.swift ? 1.08 + 0.84 * clamp(w.t / 1.2) : 1.92)); ctx.stroke(); });
        ctx.restore();
      } else if (w.kind === 'aurora') {
        ctx.save(); ctx.globalAlpha = a * 0.32;
        for (let b = 0; b < 3; b++) {
          const grd = ctx.createLinearGradient(0, 0, 0, H * 0.35); grd.addColorStop(0, ['#9fe3c8', '#ffb3c7', '#a9c8ff'][b]); grd.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, 0);
          for (let x = 0; x <= W; x += W / 24) ctx.lineTo(x, H * (0.12 + b * 0.05) + Math.sin(x / W * 6 + w.t * 0.8 + b * 2) * H * 0.04);
          ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (w.kind === 'constellation') {
        ctx.save(); ctx.globalAlpha = a * 0.85; ctx.strokeStyle = 'rgba(230,220,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
        const k = clamp(w.t / 3);
        w.pts.forEach((p, i) => { const x = p.x * W, y = p.y * H; if (i === 0) ctx.moveTo(x, y); else if (i / w.pts.length <= k) ctx.lineTo(x, y); });
        ctx.stroke();
        for (const p of w.pts) { const s = 3 + Math.sin(w.t * 3 + p.tw) * 1.5; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, s, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
    }
    // little rain clouds over friends
    for (const [id, L] of this.char) {
      const f = L.find((x) => x.kind === 'cloud'); if (!f) continue;
      const c = this.g.world.characters.find((x) => x.id === id); if (!c) continue;
      const p = r.project(c.x, c.y, c.z + c.headHeight + 0.16), s = p.s * 0.05, k = ease(clamp(f.t / 0.4)) * ease(clamp((f.dur - f.t) / 0.4));
      ctx.save(); ctx.globalAlpha = 0.92 * k; ctx.fillStyle = f.giggly ? '#fff1fa' : '#eef2fb';
      for (const [dx, dy, rr] of [[-0.9, 0.1, 0.7], [0, -0.25, 0.9], [0.9, 0.1, 0.7], [0, 0.25, 0.75]]) { ctx.beginPath(); ctx.arc(p.x + dx * s, p.y + dy * s, rr * s, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
  }
  update(dt) {
    this.t += dt;
    for (const [id, L] of this.char) {
      const c = this.g.world.characters.find((x) => x.id === id);
      if (!c) { this.char.delete(id); continue; }
      try { this.updateChar(c, L, dt); } catch (e) { console.warn(e); this.char.delete(id); c.magicPose = null; }
      if (!this.char.get(id)?.length) { this.char.delete(id); c.magicPose = null; }
    }
    try { this.updateItems(dt); } catch (e) { console.warn(e); }
    try { this.updateWorld(dt); } catch (e) { console.warn(e); }
  }
  /** Undo everything right now (leaving the game, loading a save). */
  clearAll() {
    for (const [id, L] of this.char) { const c = this.g.world.characters.find((x) => x.id === id); if (c) for (const f of L) { f.t = f.dur; try { this.endChar(c, f); } catch { /* */ } } if (c) c.magicPose = null; }
    this.char.clear();
    for (const f of this.items) { f.it.magic = null; if (['levitate', 'juggle', 'orbit', 'stack'].includes(f.kind)) f.it.held = false; f.it.magicK = 1; }
    this.items = []; this.world = []; this.g.dayShift = 0;
  }
  activeOn(c) { return (this.char.get(c.id) || []).map((f) => f.kind); }
}
