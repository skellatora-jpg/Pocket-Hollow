// Pocket Hollow — spawned animals are alive. A cat you /spawn isn't a statue: it wanders, sniffs about, naps
// (more at night), trots over to the witch it likes best and sits beside her, follows her for a while, chases
// rolling toys, nibbles food that's lying about, runs from scary things, and makes its own little noises.
// Every animal moves its own way: cats and dogs trot, bunnies and frogs hop, birds and butterflies flutter,
// snails and turtles creep, fish and jellyfish drift in a bubble of water, ghosts and fairies float.
// Witches pet them (uses.js kind 'pet'): small ones get scooped up and cuddled, big ones get a pat on the head.
// Pets remember who's nice to them (it.fav) and prefer that witch afterwards.
import { nightness } from './render.js';
import { walkRegion, clampWalk } from './world.js';
import { rand, pick, chance, clamp, dist } from './util.js';

const LIVE = /\b(cat|kitten|dog|puppy|bunny|rabbit|hamster|mouse|bird|chick|duckling|duck|owl|penguin|frog|turtle|snail|hedgehog|fox|deer|panda|koala|bear|pig|cow|sheep|lamb|horse|pony|elephant|giraffe|whale|dolphin|fish|goldfish|octopus|crab|jellyfish|butterfly|bee|ladybug|caterpillar|firefly|unicorn|dragon|fairy|ghost|spider|bat|snake|shark|crocodile|monster|starfish|lion|tiger|monkey|squirrel|raccoon|otter|seal|goat|chicken|hen|parrot|swan|moth|worm|lizard|dinosaur)s?\b/;
const FLY = /\b(bird|owl|butterfly|bee|ladybug|firefly|bat|fairy|parrot|moth|dragon|swan)s?\b/;
const FLOAT = /\b(ghost|jellyfish)s?\b/;
const SWIM = /\b(fish|goldfish|whale|dolphin|octopus|shark|seal)s?\b/;
const HOP = /\b(bunny|rabbit|frog|chick|hamster|mouse|kangaroo|squirrel|duckling)s?\b/;
const SLOW = /\b(snail|turtle|caterpillar|starfish|worm|sloth)s?\b/;
const SIDE = /\b(crab)s?\b/;
const SMALL = /\b(cat|kitten|puppy|bunny|rabbit|hamster|mouse|bird|chick|duckling|frog|hedgehog|snail|caterpillar|ladybug|butterfly|bee|firefly|fairy|turtle|crab|starfish|squirrel|fish|goldfish|owl|penguin|dog)s?\b/;

/** Is this spawned thing a living creature? */
export const isPet = (it) => !!it && !it.dead && (it.tags?.category === 'animal' || LIVE.test(it.name || '')) && !it.tags?.edible && !/\b(toy|plush|teddy|statue|lamp|house|bed|costume|hat|mask|rubber|cookie|cake|jelly|gummy|kite|balloon|nest)\b/.test(it.name || '');
export const petGait = (n) => FLOAT.test(n) ? 'float' : SWIM.test(n) ? 'swim' : FLY.test(n) ? 'fly' : HOP.test(n) ? 'hop' : SLOW.test(n) ? 'slow' : SIDE.test(n) ? 'side' : 'walk';
export const cuddly = (it) => SMALL.test(it.name) && !it.tags?.scary && it.tags?.size !== 'large';

// each animal's voice: a little procedural noise from audio.js
export function petVoice(n) {
  if (/cat|kitten|lion|tiger/.test(n)) return 'meow';
  if (/dog|puppy|fox/.test(n)) return 'woof';
  if (/bird|chick|duck|parrot|penguin|swan|chicken|hen/.test(n)) return /duck/.test(n) ? 'quack' : 'chirp';
  if (/owl/.test(n)) return 'hoot';
  if (/frog|toad/.test(n)) return 'ribbit';
  if (/cow/.test(n)) return 'moo';
  if (/sheep|lamb|goat/.test(n)) return 'baa';
  if (/pig/.test(n)) return 'oink';
  if (/bee|fly/.test(n)) return 'buzz';
  if (/dragon|dinosaur|bear|crocodile|monster|shark/.test(n)) return 'rawr';
  if (/ghost/.test(n)) return 'boo';
  if (/horse|pony|unicorn|deer/.test(n)) return 'neigh';
  if (/fairy|butterfly|firefly|jellyfish|moth/.test(n)) return 'twinkle';
  if (/fish|whale|dolphin|octopus|seal/.test(n)) return 'blub';
  return 'squeak';
}
const SPEED = { walk: 0.11, hop: 0.13, fly: 0.15, float: 0.06, swim: 0.07, slow: 0.022, side: 0.08 };

export class Pets {
  constructor(game) { this.g = game; this.n = 0; game.pets = this; }
  list() { return (this.g.items?.live() || []).filter(isPet); }
  voice(it, vol = 0.5) { try { const n = it.name; this.g.audio.sfx('critter', { v: petVoice(n), pitch: (it.P?.pitch || 1) * (it.unit > 1 ? 0.75 : it.unit < 0.6 ? 1.3 : 1), vol }); } catch { /* quiet */ } }
  init(it) {
    const gait = petGait(it.name);
    it.P = { gait, st: 'look', t: 0, dur: rand(1, 3), tx: it.x, ty: it.y, pitch: rand(0.9, 1.15), hopT: 0, face: it.spin || 0, near: null, ate: 0, sleepy: rand(0.6, 1.4), petted: 0, z0: 0 };
    if (gait === 'fly' || gait === 'float' || gait === 'swim') it.floaty = true;
    return it.P;
  }
  set(it, st, dur, tx, ty) { const P = it.P; P.st = st; P.t = 0; P.dur = dur; if (tx != null) { const q = clampWalk(tx, ty); P.tx = q.x; P.ty = q.y; } }

  update(dt) {
    const g = this.g; if (g.scene !== 'game' && g.scene !== 'menu') return;
    const pets = this.list(); this.n = pets.length;
    if (!pets.length) return;
    const night = nightness(g.dayT || 0.5), cs = g.world.characters;
    const scary = (g.items.live() || []).filter((i) => i.tags?.scary && !isPet(i));
    for (const it of pets) {
      try { this.tick(it, dt, night, cs, scary); } catch (e) { console.warn('pet', e); }
    }
  }

  tick(it, dt, night, cs, scary) {
    const g = this.g, P0 = g.particles;
    const P = it.P || this.init(it);
    P.t += dt;
    // held by you, carried, worn, or being petted: it just enjoys it
    const petting = g.uses?.busy?.(it);
    if (it.held || it.carriedBy || it.wornBy || it.hidden || petting) {
      if (P.st === 'sleep') { P.st = 'look'; it.tilt = 0; }
      if (it.held && chance(dt * 0.25)) this.voice(it, 0.35);
      return;
    }
    const gait = P.gait, sp = SPEED[gait] * clamp(0.75 + (1 / Math.max(0.4, it.unit)) * 0.25, 0.7, 1.3);
    // fly / float / swim height
    if (it.floaty) {
      const base = gait === 'fly' ? (P.st === 'sleep' ? 0.02 : 0.2 + Math.sin(g.time * 2 + it.born) * 0.05) : gait === 'swim' ? 0.08 : 0.14;
      it.vz += ((base + Math.sin(g.time * (gait === 'fly' ? 9 : 1.4) + it.born) * (gait === 'fly' ? 0.012 : 0.02)) - it.z) * dt * 6 - it.vz * dt * 3;
      if (gait === 'swim' && chance(dt * 1.6)) P0.spawn('bubble', it.x + rand(-0.03, 0.03), it.y, it.z + it.h * 0.6, { color: '#bfe6ff', vz: 0.08, life: 1.2, size: 0.02 });
      if (gait === 'fly' && /firefly|fairy/.test(it.name) && chance(dt * 4)) P0.spawn('sparkle', it.x, it.y, it.z + it.h * 0.5, { color: /fairy/.test(it.name) ? '#ffd1f0' : '#f6ff9b', life: 0.7, size: 0.02 });
    }
    // fright beats everything: scary things, being thrown, a storm
    const fright = scary.find((s) => dist(s.x, s.y, it.x, it.y) < 0.35 && !it.tags?.scary);
    if (fright && P.st !== 'flee' && P.st !== 'sleep') { const a = Math.atan2(it.y - fright.y, it.x - fright.x); this.set(it, 'flee', 2.2, it.x + Math.cos(a) * 0.5, it.y + Math.sin(a) * 0.5); this.voice(it, 0.6); P0.spawn('note', it.x, it.y, it.z + it.h + 0.03, { text: '!', color: '#ffb3c7', vz: 0.14, life: 1, size: 0.04 }); }

    const moveTo = (tx, ty, speed) => {
      const dx = tx - it.x, dy = ty - it.y, d = Math.hypot(dx, dy);
      if (d < 0.015) return true;
      if (gait === 'hop') {
        // hops: only moves while in the air
        if (it.z <= 0.002 && (P.hopT -= dt) <= 0) { P.hopT = rand(0.25, 0.5); it.vz = 0.42 + it.unit * 0.05; it.squash = 0.3; }
        if (it.z <= 0.002) return false;
      }
      const step = Math.min(d, speed * dt);
      const nx = it.x + dx / d * step, ny = it.y + dy / d * step;
      if (walkRegion(nx, ny) === walkRegion(it.x, it.y)) { it.x = nx; it.y = ny; } else { P.dur = 0; return true; }
      // face where it's going (crabs go sideways)
      const want = Math.atan2(dx, dy) + (gait === 'side' ? Math.PI / 2 : 0);
      let df = want - P.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
      P.face += df * Math.min(1, dt * 8); it.spin = P.face; it.vspin = 0;
      if (gait === 'walk' || gait === 'side') { it.tilt = Math.sin(g.time * 14 + it.born) * 0.06; if (chance(dt * 1.5)) g.audio.sfx('step', { pitch: 1.4 }); }
      if (gait === 'slow') { it.squash = Math.max(it.squash, Math.max(0, Math.sin(g.time * 3 + it.born)) * 0.12); }
      if (gait === 'fly') it.tilt = Math.sin(g.time * 18 + it.born) * 0.1;
      return false;
    };

    switch (P.st) {
      case 'look': {
        // looks about, sniffs, then decides what to do next
        if (P.t < P.dur) { if (chance(dt * 0.6)) { P.face += rand(-0.6, 0.6); it.spin = P.face; } if (chance(dt * 0.12)) this.voice(it, 0.35); break; }
        it.tilt = 0;
        this.decide(it, night, cs);
        break;
      }
      case 'wander': case 'flee':
        if (moveTo(P.tx, P.ty, sp * (P.st === 'flee' ? 2.2 : 1)) || P.t > P.dur) this.set(it, 'look', rand(1.2, 3.5));
        break;
      case 'friend': {
        // trots to a witch, sits beside her, looks up, maybe follows
        const c = P.near; if (!c || !cs.includes(c) || c.hiding) { this.set(it, 'look', 1); break; }
        const side = (it.x < c.x ? -1 : 1) * 0.09;
        const arrived = moveTo(c.x + side, c.y + 0.03, sp * 1.15);
        if (arrived) {
          it.tilt = 0; P.face = Math.atan2(c.x - it.x, c.y - it.y); it.spin = P.face;
          if (!P.greeted) {
            P.greeted = true; this.voice(it, 0.6); it.squash = 0.3;
            if (chance(0.5)) P0.spawn('heart', it.x, it.y, it.z + it.h + 0.02, { vz: 0.15, life: 1.2, size: 0.024 });
            if (!c.using && !c.anim.sleeping && ['idle', 'wander'].includes(c.brain?.state)) {
              c.lookAt(it.x, it.y, 2);
              // she notices, and often stops to pet it
              if (chance(it.fav === c.name ? 0.75 : 0.45)) g.after(rand(0.6, 1.4), () => { if (!c.using && !it.dead && !g.uses?.busy(it)) g.uses?.start(c, it, { auto: true }); });
              else if (!g.speech.sayingFor(c) && chance(0.5)) g.uses?.say(c, 'pet_notice', it);
            }
          }
        }
        if (P.t > P.dur) { P.greeted = false; this.set(it, chance(0.4) ? 'follow' : 'look', rand(6, 12)); P.near = c; }
        break;
      }
      case 'follow': {
        const c = P.near; if (!c || !cs.includes(c) || c.anim.sleeping) { this.set(it, 'look', 1); break; }
        if (dist(it.x, it.y, c.x, c.y) > 0.14) moveTo(c.x - (c.facing || 1) * 0.08, c.y + 0.04, sp * 1.3); else it.tilt = 0;
        if (P.t > P.dur) this.set(it, 'look', 2);
        break;
      }
      case 'chase': {
        const b = P.toy; if (!b || b.dead || b.held || b.carriedBy) { this.set(it, 'look', 1); break; }
        if (moveTo(b.x, b.y, sp * 1.6) || dist(it.x, it.y, b.x, b.y) < 0.06) {
          // pounce: bat it along
          const a = Math.atan2(b.y - it.y, b.x - it.x) + rand(-0.6, 0.6); b.vx += Math.cos(a) * 0.35; b.vy += Math.sin(a) * 0.3; b.vz = 0.25; it.vz = 0.3; it.squash = 0.3;
          g.audio.sfx('boing', { pitch: 1.4, vol: 0.3 }); if (chance(0.4)) this.voice(it, 0.5);
        }
        if (P.t > P.dur) this.set(it, 'look', rand(1.5, 3));
        break;
      }
      case 'eat': {
        const f = P.food; if (!f || f.dead || f.held || f.carriedBy) { this.set(it, 'look', 1); break; }
        if (moveTo(f.x, f.y, sp) || dist(it.x, it.y, f.x, f.y) < 0.05 + f.r) {
          it.tilt = Math.sin(g.time * 16) * 0.12;
          if ((P.nib = (P.nib || 0) - dt) <= 0) {
            P.nib = 0.9; f.squash = 0.3; f.unit *= 0.84; g.audio.sfx('munch', { pitch: 1.4, vol: 0.4 });
            P0.burst('crumb', f.x, f.y, f.z + f.h * 0.5, 3, { color: f.color || '#e8c9a0' });
            if (f.unit < 0.22) { f.remove?.(); P.ate++; it.squash = 0.35; P0.spawn('heart', it.x, it.y, it.z + it.h + 0.02, { vz: 0.15, life: 1.2, size: 0.024 }); this.voice(it, 0.6); this.set(it, 'look', 2); P.full = g.time + 90; }
          }
        }
        if (P.t > P.dur) this.set(it, 'look', 1);
        break;
      }
      case 'sleep': {
        // curls up: settles low and tucks in; zzz; wakes slowly
        it.tilt = Math.sin(g.time * 1.2) * 0.04; it.squash = Math.max(it.squash, 0.08 + Math.sin(g.time * 1.6) * 0.04);
        if (chance(dt * 0.7)) P0.spawn('zzz', it.x + 0.03, it.y, it.z + it.h + 0.02, { vz: 0.07, vx: 0.02, vy: 0, life: 2, size: 0.026 });
        const someoneLoud = cs.some((c) => c.action?.name === 'dance' && dist(c.x, c.y, it.x, it.y) < 0.25);
        if (P.t > P.dur || someoneLoud || (night < 0.3 && P.t > 12 && chance(dt * 0.1))) { this.set(it, 'look', 2); it.tilt = 0; if (chance(0.5)) this.voice(it, 0.3); }
        break;
      }
    }
  }

  decide(it, night, cs) {
    const g = this.g, P = it.P;
    // sleepy at night, and now and then in the day
    if (chance((0.06 + night * 0.35) * P.sleepy)) { const nest = (g.items.live() || []).find((i) => /bed|cushion|pillow|basket|rug|nest/.test(i.name) && !g.uses?.busy(i) && dist(i.x, i.y, it.x, it.y) < 0.5); if (nest && P.gait !== 'swim') { it.x = nest.x + rand(-0.02, 0.02); it.y = nest.y + 0.01; it.z = nest.h * 0.5; } this.set(it, 'sleep', rand(14, 30) * (0.6 + night)); return; }
    // hungry for something that's lying about?
    if (!(P.full > g.time) && P.gait !== 'float') {
      const food = (g.items.live() || []).filter((f) => f.tags?.edible && !f.held && !f.carriedBy && dist(f.x, f.y, it.x, it.y) < 0.6 && walkRegion(f.x, f.y) === walkRegion(it.x, it.y)).sort((a, b) => dist(a.x, a.y, it.x, it.y) - dist(b.x, b.y, it.x, it.y))[0];
      if (food && chance(0.6)) { P.food = food; this.set(it, 'eat', 14); return; }
    }
    // playful critters chase rolling toys
    if (/cat|kitten|dog|puppy|fox|otter|dolphin|seal|monkey|raccoon|dragon/.test(it.name)) {
      const toy = (g.items.live() || []).find((b) => b !== it && b.rolls && !b.held && !b.carriedBy && dist(b.x, b.y, it.x, it.y) < 0.6);
      if (toy && chance(0.45)) { P.toy = toy; this.set(it, 'chase', rand(5, 9)); return; }
    }
    // go and see a witch (the one it likes best, if she's about)
    const awake = cs.filter((c) => !c.anim.sleeping && !c.hiding && walkRegion(c.x, c.y) === walkRegion(it.x, it.y) && dist(c.x, c.y, it.x, it.y) < 0.9);
    if (awake.length && chance(it.tags?.scary ? 0.2 : 0.38)) {
      const fav = awake.find((c) => c.name === it.fav);
      P.near = fav && chance(0.7) ? fav : pick(awake); P.greeted = false;
      this.set(it, 'friend', rand(5, 9)); return;
    }
    // otherwise potter about
    const a = rand(Math.PI * 2), r = P.gait === 'slow' ? rand(0.05, 0.15) : rand(0.12, 0.4);
    this.set(it, 'wander', rand(3, 7), it.x + Math.cos(a) * r, it.y + Math.sin(a) * r * 0.8);
  }

  /** A witch petted it: it loves her a little more. */
  petted(it, c) {
    const P = it.P || this.init(it); P.petted++; it.petCount = (it.petCount || 0) + 1;
    const k = (it.likes ||= {}); k[c.name] = (k[c.name] || 0) + 1;
    const best = Object.entries(k).sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 2) it.fav = best[0];
    if (P.st === 'sleep') this.set(it, 'look', 1);
  }
}
