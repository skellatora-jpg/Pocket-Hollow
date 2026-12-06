// Pocket Hollow — fourth-wall moments: now and then a witch remembers there's someone on the other side of the glass.
// She walks right up to the screen and…
//   cake   throws a slice of cake at you; it splats on the screen and slides down ("…then i realised you have no arms")
//   tap    taps on the glass (little ripples where her finger lands)
//   wave   a big two-handed hello at the camera
//   fog    breathes on the glass and draws a heart in the mist
//   note   folds a paper plane, throws it, and it opens into a little note for you
//   flower holds up a flower; it gets "pressed" into the corner of your screen for a while
//   bonk   walks into the screen. ow.
// Everything here is DOM over the canvas (pointer-events only on the splat/note so you can wipe or close them).
// Never during battles, games, open panels, sleep or calm-mode quiet; can be turned off in Settings.
import { el } from '../ui.js';
import { lineFor } from '../dialogue.js';
import { remember } from '../memory.js';
import { resolveItem } from '../catalogue.js';
import { walkRegion, inHouse } from '../world.js';
import { rand, pick, chance, clamp } from '../util.js';

export const FW_KINDS = ['cake', 'tap', 'wave', 'fog', 'note', 'flower', 'bonk'];

export class FourthWall {
  constructor(game) {
    this.g = game; game.fourthWall = this;
    const D = game.save.data; D.fourth ||= { n: 0, seen: {} }; this.d = D.fourth;
    this.t = 0; this.nextT = this.d.n ? rand(900, 1500) : rand(720, 1080); this.cur = null;   // rare: the first one after 12+ minutes, then every 20-40 minutes
    this.layer = el('div', { class: 'fw-layer', 'aria-hidden': 'true' }); document.body.append(this.layer);
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '') => {
      if (cmd === 'fourthwall' || cmd === 'hello' && arg === 'screen') {
        if (arg === 'off' || arg === 'on') { game.settings.fourthWall = arg === 'on'; game.save?.saveSettings?.(); game.ui.toast(arg === 'on' ? '👋 Friends may notice you again' : '🙈 Friends will stay on their side of the glass'); return true; }
        if (!this.start(FW_KINDS.includes(arg) ? arg : null, null, true)) game.ui.toast('No one is free to come say hi just now');
        return true;
      }
      return prev ? prev(cmd, arg) : false;
    };
  }
  get on() { return this.g.settings?.fourthWall !== false; }
  reduced() { return !!this.g.settings?.reducedMotion; }
  say(c, pool, extra = {}) { const g = this.g; if (!c) return null; try { const l = lineFor(c, pool, { ...g.chat.env(c), noExtras: true, ...extra }); if (l?.text) { g.chat.say(c, l.text, l.emotion); return l; } } catch (e) { console.warn('fourth wall line', e); } return null; }
  free() {
    const g = this.g;
    return g.world.characters.filter((c) => c.model?.humanoid && !c.busyWith && !c.anim.sleeping && !c.using && !c.action && !c.pose && !c.carrying && !g.games?.busy?.(c) && !g.magic?.casting?.has(c.id) && !(g.home?.sitters?.has(c)) && !inHouse(c.x, c.y) && c.brain?.state !== 'social' && !g.potions?.frogs?.has?.(c.id));
  }
  canRun() {
    const g = this.g;
    return g.scene === 'game' && g.journey?.has('fourth') !== false && !g.ui.modalOpen && !g.battle?.active && !g.arena?.duel && !g.summon?.S && !g.styleSys?.photo && !g.guide?.on && !g.games?.busy?.() && !g.home?.visiting && !g.isles?.visiting;
  }
  /** The spot just in front of the camera on the ground, where a witch stands to be "at the glass". */
  glassSpot() {
    const r = this.g.renderer;
    for (const fy of [0.8, 0.74, 0.68, 0.6, 0.52]) {
      const p = r.unproject(r.w * rand(0.42, 0.58), r.h * fy);
      if (Math.abs(p.x) < 50 && walkRegion(p.x, p.y) && !inHouse(p.x, p.y)) return p;
    }
    return null;
  }
  /** Start a moment. Returns true if someone set off for the glass. */
  start(kind = null, who = null, forced = false) {
    const g = this.g;
    if (this.cur || (!forced && (!this.on || !this.canRun()))) return false;
    if (g.ui.modalOpen && forced) g.ui.closeTopModal();
    const c = who || pick(this.free()); if (!c) return false;
    const spot = this.glassSpot(); if (!spot) return false;
    if (!kind) {
      // the cake happens first, then a fair mix that favours ones you haven't seen in a while
      kind = !this.d.seen.cake ? 'cake' : pick(FW_KINDS.filter((k) => k !== this.d.last)).toString();
    }
    try { g.uses?.stop?.(c); } catch { /* */ }
    c.brain?.set?.('social', 40);
    c.moveTo(spot.x, spot.y, 0.18);
    this.cur = { kind, c, spot, phase: 'walk', t: 0, st: {} }; c.busyWith = 'fourth';
    if (kind === 'cake') {
      resolveItem('cake').then((r) => { if (r?.status === 'ok' && this.cur?.kind === 'cake') { const [it] = g.items.spawn(r.spec, 1, { x: c.x + 0.03, y: c.y }); if (it) { it.carry(c, 60); this.cur.st.item = it; } } }).catch(() => {});
    }
    return true;
  }
  update(dt) {
    const g = this.g; this.t += dt;
    const C = this.cur;
    if (!C) {
      if (!this.on || g.scene !== 'game') return;
      if ((this.nextT -= dt) > 0) return;
      this.nextT = (g.settings?.calm ? rand(2100, 3600) : rand(1200, 2400));
      if (this.canRun() && g.world.characters.length) this.start();
      return;
    }
    const c = C.c;
    if (!g.world.characters.includes(c) || c.anim.sleeping || (C.phase !== 'walk' && c.brain?.state !== 'social')) { this.end(); return; }
    C.t += dt;
    if (C.phase === 'walk') {
      if (c.arrived?.(0.03) || Math.hypot(c.x - C.spot.x, c.y - C.spot.y) < 0.04) { c.stop?.(); C.phase = 'act'; C.t = 0; this.begin(C); }
      else if (C.t > 22) this.end();
      return;
    }
    try { this.act(C, dt); } catch (e) { console.warn('fourth wall', e); this.end(); }
  }
  setPose(c, kind, extra = {}) { c.pose = { kind, faceCam: true, ...extra }; c.poseBy = 'fourth'; }
  /** Screen point of her head / hand. */
  scr(c, dz = 0) { const p = this.g.renderer.project(c.x, c.y, (c.z || 0) + c.headHeight + dz); return { x: p.x, y: p.y, s: p.s }; }
  begin(C) {
    const g = this.g, c = C.c;
    c.brain?.set?.('social', 40);   // fresh time for the moment itself, however long the walk took
    this.d.n++; this.d.seen[C.kind] = (this.d.seen[C.kind] || 0) + 1; this.d.last = C.kind; g.save.markDirty?.();
    switch (C.kind) {
      case 'cake': this.setPose(c, 'raise'); this.say(c, 'fw_cake_hold'); break;
      case 'tap': this.setPose(c, 'knock'); this.say(c, 'fw_tap'); break;
      case 'wave': this.setPose(c, 'wave'); this.say(c, 'fw_wave'); try { g.particles.burst('heart', c.x, c.y, c.headHeight + 0.05, 4, {}); } catch { /* */ } break;
      case 'fog': this.setPose(c, 'listen'); c.anim.sitting = false; break;
      case 'note': this.setPose(c, 'raise'); this.say(c, 'fw_note_say'); break;
      case 'flower': this.setPose(c, 'raise'); this.say(c, 'fw_flower'); break;
      case 'bonk': C.st.from = { x: c.x, y: c.y }; break;
    }
  }
  act(C, dt) {
    const g = this.g, c = C.c, t = C.t, S = C.st;
    switch (C.kind) {
      case 'cake': {
        if (t > 2.2 && !S.wind) { S.wind = true; this.setPose(c, 'throw', { k: 0 }); }
        if (S.wind && c.pose?.kind === 'throw') c.pose.k = clamp((t - 2.2) / 0.5);
        if (t > 2.75 && !S.thrown) {
          S.thrown = true; if (S.item && !S.item.dead) S.item.remove();
          g.audio.sfx('whoosh'); this.flyToScreen(this.scr(c, 0.02), '🍰', () => this.splat());
        }
        if (t > 4.6 && !S.said) { S.said = true; this.setPose(c, 'listen'); if (this.d.seen.cake === 1) g.chat.say(c, 'i like it so much i tried throwing it to you… but i realise you have no arms. sorry.', 'shy'); else this.say(c, 'fw_cake'); remember(c, { what: 'fourth:cake', clause: 'i threw cake at you because i liked it so much, then remembered you have no arms', kind: 'activity', valence: 0.6 }); }
        if (t > 9) this.end();
        break;
      }
      case 'tap': {
        if (!S.k) S.k = 0;
        const taps = [0.8, 1.05, 1.3, 2.6, 2.85];
        while (S.k < taps.length && t > taps[S.k]) { S.k++; const p = this.scr(c, -0.03); this.ripple(p.x + rand(-14, 14) + p.s * 0.03, p.y + rand(-10, 10)); g.audio.sfx('tap', { pitch: rand(1.3, 1.6) }); }
        if (t > 3.4 && !S.said) { S.said = true; this.setPose(c, 'listen'); this.say(c, 'fw_tap_after'); }
        if (t > 7) this.end();
        break;
      }
      case 'wave': {
        if (t > 3.2 && !S.said) { S.said = true; this.say(c, 'fw_wave_after'); }
        if (t > 6.5) this.end();
        break;
      }
      case 'fog': {
        if (t > 0.6 && !S.fog) { S.fog = true; this.say(c, 'fw_fog'); const p = this.scr(c, -0.02); S.el = this.fog(p.x, p.y); g.audio.sfx('whoosh', { pitch: 0.6, vol: 0.4 }); }
        if (t > 2.2 && !S.draw) { S.draw = true; this.setPose(c, 'knock'); S.el?.classList.add('draw'); }
        if (t > 4.2 && !S.done) { S.done = true; this.setPose(c, 'listen'); this.say(c, 'fw_fog_after'); }
        if (t > 6.2 && !S.fade) { S.fade = true; S.el?.classList.add('fade'); }
        if (t > 8) this.end();
        break;
      }
      case 'note': {
        if (t > 2 && !S.wind) { S.wind = true; this.setPose(c, 'throw', { k: 0 }); }
        if (S.wind && c.pose?.kind === 'throw') c.pose.k = clamp((t - 2) / 0.45);
        if (t > 2.5 && !S.thrown) { S.thrown = true; g.audio.sfx('whoosh', { pitch: 1.4 }); this.flyToScreen(this.scr(c, 0.02), '✈️', () => this.note(c), { spin: true }); }
        if (t > 4 && !S.after) { S.after = true; this.setPose(c, 'listen'); }
        if (t > 7) this.end();
        break;
      }
      case 'flower': {
        if (t > 2.4 && !S.given) {
          S.given = true; const p = this.scr(c, 0.02); const f = pick(['🌼', '🌸', '🌷', '🪻', '🌻']);
          this.flyToScreen(p, f, () => this.press(f, c), { small: true });
          g.audio.sfx('chime', { pitch: 1.2 });
        }
        if (t > 4 && !S.said) { S.said = true; this.setPose(c, 'listen'); this.say(c, 'fw_flower_after'); }
        if (t > 7) this.end();
        break;
      }
      case 'bonk': {
        // a couple of steps "forward" (towards the camera), a thunk, dizzy stars
        if (!S.hit) {
          const r = g.renderer, p = r.unproject(r.w * 0.5, r.h * 1.05);
          const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 1;
          if (t < 0.7) { c.x += (dx / d) * dt * 0.05; c.y += (dy / d) * dt * 0.05; }
          else { S.hit = true; g.audio.sfx('thud'); const q = this.scr(c, 0.01); this.thunk(q.x, q.y); try { g.particles.burst('star', c.x, c.y, c.headHeight + 0.06, 6, {}); } catch { /* */ } c.kick?.(0.3); }
        }
        if (t > 1.3 && !S.said) { S.said = true; this.setPose(c, 'listen'); this.say(c, 'fw_bonk'); }
        if (t > 5.5) this.end();
        break;
      }
    }
  }
  end() {
    const C = this.cur; this.cur = null; if (!C) return;
    const c = C.c; if (c.busyWith === 'fourth') c.busyWith = null;
    if (C.st.el) { const e = C.st.el; e.classList.add('fade'); setTimeout(() => e.remove(), 2100); }
    if (c.poseBy === 'fourth') { c.pose = null; c.poseBy = null; }
    if (C.st.item && !C.st.item.dead) { C.st.item.carriedBy = null; C.st.item.carryT = 0; }
    if (c.brain?.state === 'social') c.brain.set('idle', 2);
  }

  // ---------------------------------------------------------------- the screen-side effects
  /** Something flies from her (screen point) straight at you, growing as it comes. */
  flyToScreen(from, emoji, then, o = {}) {
    const W = innerWidth, H = innerHeight, to = { x: W * rand(0.38, 0.62), y: H * rand(0.3, 0.48) };
    const e = el('div', { class: 'fw-fly' }, emoji); this.layer.append(e);
    if (this.reduced()) { e.remove(); then?.(to); return; }
    const dur = o.small ? 700 : 560, s1 = o.small ? 2.2 : 6;
    const a = e.animate([
      { transform: `translate(${from.x}px, ${from.y}px) translate(-50%, -50%) scale(0.4) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${(from.x + to.x) / 2}px, ${Math.min(from.y, to.y) - H * 0.12}px) translate(-50%, -50%) scale(${s1 * 0.4}) rotate(${o.spin ? 200 : 40}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${to.x}px, ${to.y}px) translate(-50%, -50%) scale(${s1}) rotate(${o.spin ? 380 : 70}deg)`, opacity: 1 },
    ], { duration: dur, easing: 'cubic-bezier(.45,.05,.9,.6)' });
    a.onfinish = () => { e.remove(); then?.(to); };
  }
  /** SPLAT. Frosting, sponge crumbs and sprinkles on the glass; it slides down and fades (tap to wipe it). */
  splat(at = { x: innerWidth / 2, y: innerHeight * 0.4 }) {
    const g = this.g; g.audio.sfx('splat');
    const id = 'fw' + Math.floor(Math.random() * 1e6);
    // a soft, lumpy blob: points round a circle, joined by curves through their midpoints
    const pts = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 82 + Math.sin(i * 2.3 + 1) * 9 + (i % 2) * 8; pts.push([120 + Math.cos(a) * r, 118 + Math.sin(a) * r * 0.88]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = (q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    let d = `M${f(mid(pts[11], pts[0]))}`;
    for (let i = 0; i < 12; i++) d += ` Q${f(pts[i])} ${f(mid(pts[i], pts[(i + 1) % 12]))}`;
    d += ' Z';
    const drips = [0, 1, 2, 3].map((k) => { const x = 72 + k * 32 + rand(-5, 5), y0 = 178 + Math.sin((x - 120) / 60) * -6 - Math.abs(x - 120) * 0.25, l = rand(24, 60); return `<path d="M${x - 10},${y0} Q${x - 10},${y0 + l} ${x},${y0 + 10 + l} Q${x + 10},${y0 + l} ${x + 10},${y0} Z" fill="#fff1e8"/>`; }).join('');
    const sprinkles = Array.from({ length: 16 }, () => { const x = rand(60, 180), y = rand(70, 170), r = rand(0, 180); return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="10" height="3.4" rx="1.7" fill="${pick(['#ff9fb5', '#9fe3c8', '#ffe39b', '#c9b0f0', '#8fcbff'])}" transform="rotate(${r.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join('');
    const crumbs = Array.from({ length: 9 }, () => `<circle cx="${rand(30, 210).toFixed(0)}" cy="${rand(30, 210).toFixed(0)}" r="${rand(3, 8).toFixed(1)}" fill="#e8b98a"/>`).join('');
    const svg = `<svg viewBox="0 0 240 260" width="100%" height="100%"><defs><radialGradient id="${id}" cx="45%" cy="40%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#fff1e8"/><stop offset="1" stop-color="#ffd6dc"/></radialGradient></defs>
      ${crumbs}<path d="${d}" fill="url(#${id})" stroke="#f3c6cf" stroke-width="4" stroke-linejoin="round"/>${drips}
      <ellipse cx="120" cy="122" rx="46" ry="34" fill="#f7a8b8"/><ellipse cx="108" cy="112" rx="16" ry="9" fill="#ffd0da"/>
      <circle cx="122" cy="96" r="13" fill="#ff5e7e"/><circle cx="118" cy="92" r="4" fill="#ffc0cc"/>${sprinkles}</svg>`;
    const sz = Math.min(innerWidth, innerHeight) * 0.62;
    const e = el('div', { class: 'fw-splat', role: 'button', 'aria-label': 'cake on the screen — tap to wipe it off', title: 'tap to wipe' });
    e.innerHTML = svg; e.style.width = sz + 'px'; e.style.height = sz * 1.08 + 'px'; e.style.left = at.x - sz / 2 + 'px'; e.style.top = at.y - sz / 2 + 'px';
    this.layer.append(e);
    let gone = false;
    const wipe = (byYou) => {
      if (gone) return; gone = true;
      e.classList.add(byYou ? 'wiped' : 'slide'); setTimeout(() => e.remove(), byYou ? 600 : 2600);
      if (byYou) { g.audio.sfx('squeak'); const c = this.cur?.c || pick(g.world.characters); if (c && chance(0.8)) setTimeout(() => this.say(c, 'fw_cake_wipe'), 500); }
    };
    e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); wipe(true); });
    setTimeout(() => wipe(false), this.reduced() ? 2500 : 4200);
    return e;
  }
  ripple(x, y) {
    const e = el('div', { class: 'fw-ripple' }); e.style.left = x + 'px'; e.style.top = y + 'px';
    this.layer.append(e); setTimeout(() => e.remove(), 900);
  }
  fog(x, y) {
    const sz = Math.min(innerWidth, innerHeight) * 0.36;
    const e = el('div', { class: 'fw-fog' });
    e.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%"><path class="fw-heart" d="M50 78 C20 58 18 36 32 30 C42 26 48 33 50 38 C52 33 58 26 68 30 C82 36 80 58 50 78 Z" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    e.style.width = sz + 'px'; e.style.height = sz + 'px'; e.style.left = x - sz / 2 + 'px'; e.style.top = y - sz * 0.6 + 'px';
    this.layer.append(e);
    return e;
  }
  /** The paper plane unfolds into a note to you. */
  note(c) {
    const g = this.g;
    let text = 'dear you. hello. that is all. love, ' + c.name;
    try { const l = lineFor(c, 'fw_note', { ...g.chat.env(c), noExtras: true }); if (l?.text) text = l.text; } catch { /* */ }
    const e = el('div', { class: 'fw-note', role: 'button', 'aria-label': 'a note from ' + c.name + ' — tap to fold it away' },
      el('div', { class: 'fw-note-to' }, 'to: the one behind the glass'), el('div', { class: 'fw-note-body' }, text), el('div', { class: 'fw-note-from' }, '— ' + c.name.toLowerCase()));
    this.layer.append(e);
    g.audio.sfx('page');
    let gone = false; const close = () => { if (gone) return; gone = true; e.classList.add('fold'); setTimeout(() => e.remove(), 500); };
    e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); close(); });
    setTimeout(close, 9000);
    try { g.life?.d?.mail?.push?.({ kind: 'note', from: c.name, to: 'you', text, day: new Date().toISOString().slice(0, 10), read: true }); } catch { /* */ }
  }
  /** A pressed flower that stays in the corner of your screen for a while. */
  press(f, c) {
    this.layer.querySelectorAll('.fw-pressed').forEach((x) => x.remove());
    const e = el('div', { class: 'fw-pressed', title: `${c.name} gave you this` }, f);
    this.layer.append(e); setTimeout(() => e.classList.add('fade'), 110000); setTimeout(() => e.remove(), 112000);
  }
  thunk(x, y) {
    const e = el('div', { class: 'fw-thunk' }); e.style.left = x + 'px'; e.style.top = y + 'px';
    e.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="M50 8 L58 38 L90 30 L64 52 L84 80 L52 64 L34 92 L38 60 L8 58 L36 44 L20 16 L46 34 Z" fill="#fff6c8" stroke="#ffd27a" stroke-width="3" stroke-linejoin="round"/></svg>';
    this.layer.append(e); setTimeout(() => e.remove(), 700);
    if (!this.reduced()) { const cv = this.g.renderer?.canvas3d || document.querySelector('canvas'); cv?.animate?.([{ transform: 'translate(0,0)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-2px,2px)' }, { transform: 'translate(0,0)' }], { duration: 220 }); }
  }
}
