// The Guide Witch: Pocket Hollow's 2D narrator, who only the player can see. She replaces the old welcome tour
// and hint pills. She never slides in like a UI panel: every entrance, exit and move is a little magical poof.
//
//   - A bedtime story (skippable) opens a brand-new hollow, before the first egg hatches.
//   - After that she pops in only when something is worth saying: you seem stuck, something new opened up, or
//     it's time for the next crumb of lore. One idea per visit, a few seconds long, then she poofs away.
//   - She stays quiet whenever you're busy: menus, games, battles, typing, photo mode, hatching, cutscenes.
//   - Settings: "Guide witch" turns her off entirely; "Her little nudges" silences hints (lore still comes).
//   - /guide calls her over; /notebook (or Settings) lists everything she's told you.
//
// Design notes and the full lore arc: docs/GUIDE_WITCH.md
import { el } from '../ui.js';
import { WitchArt } from './witch-art.js';
import { StoryPainter } from './story-art.js';
import { STORY, LORE, BEATS, RIFT_LINES, RIFT_AFTER } from './guide-lines.js';
import { ISLES } from '../isles/isles.js';
import { DOCK, PORTAL } from '../life/visitors.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------------------------------------------------------
// Poof particles: smoke puffs, sparkles, stars, tiny moons, hearts, dust and wand glitter, on a screen-sized canvas.
class PoofFx {
  constructor(root) {
    this.cv = el('canvas', { class: 'gw-fx', 'aria-hidden': 'true' }); root.append(this.cv);
    this.ctx = this.cv.getContext('2d'); this.ps = []; this.rings = []; this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() { const d = Math.min(2, devicePixelRatio || 1); this.d = d; this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; }
  add(p) { this.ps.push({ vx: 0, vy: 0, g: 0, rot: rand(0, TAU), vr: rand(-3, 3), life: 0, ...p }); }
  /** the signature poof: a glint, then a puff of lilac smoke that swells, with little magical bits flung out */
  poof(x, y, { size = 1, kind = 'in', lite = false } = {}) {
    const S = size, n = lite ? 0.4 : 1;
    this.add({ k: 'glint', x, y, max: 0.32, s: 26 * S });
    const puffs = Math.round(9 * n) + 2;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * TAU + rand(-0.3, 0.3), sp = rand(40, 95) * S;
      this.add({ k: 'smoke', x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 10, max: rand(0.5, 0.8), s: rand(16, 26) * S, s2: rand(34, 52) * S, delay: rand(0, 0.08), col: pick(['#efe6ff', '#e2d2ff', '#fff6fb', '#d9c6f5']) });
    }
    const bits = kind === 'celebrate' ? ['star', 'heart', 'sparkle', 'moon', 'star', 'heart'] : kind === 'out' ? ['sparkle', 'dust', 'sparkle', 'glitter'] : ['sparkle', 'star', 'moon', 'heart', 'sparkle', 'glitter'];
    const nb = Math.round((kind === 'celebrate' ? 22 : 13) * n);
    for (let i = 0; i < nb; i++) {
      const a = rand(0, TAU), sp = rand(70, 170) * S;
      this.add({ k: pick(bits), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: 120, max: rand(0.6, 1.0), s: rand(5, 10) * S, delay: rand(0.04, 0.14), col: pick(['#ffe39b', '#fff6c8', '#c9a6f0', '#ffb3d1', '#ffffff']) });
    }
  }
  /** dissolving into sparkles: bits rise from a box and drift */
  dissolve(r) {
    for (let i = 0; i < 26; i++) this.add({ k: pick(['sparkle', 'glitter', 'dust', 'dust']), x: rand(r.left, r.right), y: rand(r.top, r.bottom), vx: rand(-25, 25), vy: rand(-80, -20), g: -10, max: rand(0.5, 1.0), s: rand(3, 7), delay: rand(0, 0.25), col: pick(['#ffe39b', '#ffffff', '#d9c6f5']) });
  }
  /** a falling-star trail (for the "fall from above" entrance) */
  trail(x, y) { this.add({ k: 'glitter', x: x + rand(-10, 10), y, vx: rand(-10, 10), vy: rand(-30, 0), max: 0.5, s: rand(3, 6), col: pick(['#ffe39b', '#fff']) }); }
  /** a star-shaped portal that opens, holds and closes */
  portal(x, y, dur = 0.9) { this.rings.push({ x, y, t: 0, dur }); }
  /** a sparkle column rising from a point (materialising over an island) */
  column(x, y) { for (let i = 0; i < 18; i++) this.add({ k: pick(['sparkle', 'glitter']), x: x + rand(-14, 14), y: y + rand(-6, 6), vx: rand(-8, 8), vy: rand(-220, -120), max: rand(0.4, 0.7), s: rand(3, 7), delay: rand(0, 0.25), col: pick(['#ffe39b', '#fff6c8', '#c9a6f0']) }); }
  get busy() { return this.ps.length > 0 || this.rings.length > 0; }
  update(dt) {
    const c = this.ctx, d = this.d;
    if (!this.busy) { if (this.dirty) { c.clearRect(0, 0, this.cv.width, this.cv.height); this.dirty = false; } return; }
    this.dirty = true;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
    for (const R of this.rings) {
      R.t += dt; const k = R.t / R.dur, open = k < 0.25 ? k / 0.25 : k > 0.8 ? (1 - k) / 0.2 : 1;
      c.save(); c.translate(R.x, R.y); c.scale(1, 0.42); c.rotate(R.t * 2.2);
      const r = 46 * Math.max(0, open);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.2); g.addColorStop(0, 'rgba(255,246,200,0.9)'); g.addColorStop(0.5, 'rgba(201,166,240,0.55)'); g.addColorStop(1, 'rgba(120,80,190,0)');
      c.fillStyle = g; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.55 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,227,155,0.9)'; c.lineWidth = 3; c.stroke(); c.restore();
    }
    this.rings = this.rings.filter((R) => R.t < R.dur);
    for (const p of this.ps) {
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life += dt; p.vy += p.g * dt; p.vx *= 1 - 2.2 * dt; p.vy *= 1 - (p.k === 'smoke' ? 3 : 1.2) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const k = p.life / p.max; if (k >= 1) continue;
      c.save(); c.translate(p.x, p.y);
      if (p.k === 'smoke') {
        const s = p.s + (p.s2 - p.s) * (1 - (1 - k) ** 2), a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
        const g = c.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, p.col); g.addColorStop(0.6, p.col + 'cc'); g.addColorStop(1, p.col + '00');
        c.globalAlpha = a * 0.85; c.fillStyle = g; c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fill();
      } else if (p.k === 'glint') {
        const s = p.s * Math.sin(Math.min(1, k * 1.4) * Math.PI); c.globalAlpha = 1 - k * 0.6; c.fillStyle = '#fff'; c.rotate(k * 2); this.star4(c, s); c.fillStyle = '#ffe39b'; this.star4(c, s * 0.5);
      } else {
        c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; c.rotate(p.rot); c.fillStyle = p.col;
        const s = p.s * (p.k === 'sparkle' ? 0.8 + 0.4 * Math.sin(p.life * 18) : 1);
        if (p.k === 'sparkle') this.star4(c, s);
        else if (p.k === 'star') this.star5(c, s);
        else if (p.k === 'moon') { c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(s * 0.45, -s * 0.2, s * 0.85, 0, TAU); c.fill(); }
        else if (p.k === 'heart') { c.beginPath(); c.moveTo(0, s * 0.8); c.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.5, -s * 1.2, 0, -s * 0.35); c.bezierCurveTo(s * 0.5, -s * 1.2, s * 1.4, -s * 0.2, 0, s * 0.8); c.fill(); }
        else { c.beginPath(); c.arc(0, 0, s * (p.k === 'glitter' ? 0.45 : 0.35), 0, TAU); c.fill(); }
      }
      c.restore();
    }
    this.ps = this.ps.filter((p) => p.delay > 0 || p.life < p.max);
  }
  star4(c, s) { c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * 0.18, -s * 0.18, s, 0); c.quadraticCurveTo(s * 0.18, s * 0.18, 0, s); c.quadraticCurveTo(-s * 0.18, s * 0.18, -s, 0); c.quadraticCurveTo(-s * 0.18, -s * 0.18, 0, -s); c.fill(); }
  star5(c, s) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
}

// ---------------------------------------------------------------------------------------------------------------
// Little storybook illustrations for the bedtime story.
const SCENES = {
  sky: `<rect width="300" height="150" fill="url(#gsSky)"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 97) % 300}" cy="${(i * 53) % 120 + 6}" r="${1 + (i % 3) * 0.7}" fill="#fff6c8" opacity="${0.5 + (i % 4) * 0.12}"/>`).join('')}<path d="M118 70 Q150 50 182 70 Q176 104 150 108 Q124 104 118 70Z" fill="#2a1a3e" stroke="#ffe39b" stroke-width="2" stroke-dasharray="4 4"/>`,
  wish: `<rect width="300" height="150" fill="url(#gsSky)"/><path d="M40 20 L170 96" stroke="#ffe39b" stroke-width="3" stroke-linecap="round" opacity="0.5"/><path d="M178 100 l5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2z" fill="#ffe39b" stroke="#fff" stroke-width="1.5"/><path d="M150 126 Q190 110 230 126" fill="none" stroke="#c9a6f0" stroke-width="3"/>`,
  isles: `<rect width="300" height="150" fill="url(#gsSky)"/><ellipse cx="150" cy="86" rx="62" ry="16" fill="#86c2a0"/><path d="M90 86 Q150 150 210 86Z" fill="#7a5470"/><ellipse cx="62" cy="58" rx="26" ry="8" fill="#a99ad6"/><path d="M36 58 Q62 90 88 58Z" fill="#5f4064"/><ellipse cx="244" cy="48" rx="22" ry="7" fill="#bfe8cf"/><path d="M222 48 Q244 76 266 48Z" fill="#5f4064"/><circle cx="140" cy="78" r="5" fill="#ffb3c7"/><circle cx="162" cy="80" r="4" fill="#e6c9ff"/>`,
  egg: `<rect width="300" height="150" fill="url(#gsSky)"/><circle cx="150" cy="80" r="44" fill="#fff6c8" opacity="0.18"/><ellipse cx="150" cy="84" rx="24" ry="30" fill="#fff1dc" stroke="#2b1d33" stroke-width="2.5"/><path d="M130 84 l6 -6 6 6 6 -6 6 6 6 -6 6 6" fill="none" stroke="#c9a6f0" stroke-width="2.5"/><path d="M118 40 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1z M184 52 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#ffe39b"/>`,
  you: `<rect width="300" height="150" fill="url(#gsSky)"/><ellipse cx="150" cy="104" rx="90" ry="16" fill="#86c2a0"/><path d="M60 104 Q150 168 240 104Z" fill="#7a5470"/><circle cx="150" cy="80" r="9" fill="#ffeade" stroke="#2b1d33" stroke-width="2"/><path d="M141 104 Q150 84 159 104Z" fill="#ffb3c7" stroke="#2b1d33" stroke-width="2"/><path d="M150 52 C146 46 138 50 144 56 L150 62 L156 56 C162 50 154 46 150 52Z" fill="#ff8fb1"/>`,
};
const sceneSvg = (k) => `<svg class="gw-scene" viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="gsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1030"/><stop offset="1" stop-color="#3a2654"/></linearGradient></defs>${SCENES[k] || SCENES.sky}</svg>`;
const svgEl = (m) => { const t = document.createElement('template'); t.innerHTML = m.trim(); return t.content.firstChild; };

// ---------------------------------------------------------------------------------------------------------------
export class Guide {
  constructor(g) {
    this.g = g; g.guide = this; g.tutorial = this;   // g.tutorial: older call sites (maybeStart, patted, replay)
    this.d = (g.save.data.guide ||= {}); this.d.seen ||= {}; this.d.lore ||= []; this.d.told ||= 0;
    this.playT = 0; this.lastEnd = -999; this.lastLore = -999; this.quirks = 0; this.shownAt = {}; this.waitT = {}; this.checkT = 1.5; this.primed = false;
    this.cur = null; this.on = false;   // `on`: the story overlay is up (blocks other systems like the old tour did)
    this.layer = el('div', { class: 'gw-layer', 'aria-live': 'polite' });
    g.ui.root.append(this.layer);
    this.fx = new PoofFx(this.layer);
    const prev = g.onCommand;
    g.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'guide' || cmd === 'witch') { this.summon(); return true; }
      if (cmd === 'notebook' || cmd === 'lore') { this.openNotebook(); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
  }

  // ---------- settings / gating ----------
  get enabled() {
    const g = this.g;
    if (g.settings.tutorial === false) return false;
    if (window.__phE2E && !window.__phE2EGuide && !window.__phE2ETutorial) return false;
    return true;
  }
  get name() { return this.d.name || (this.d.met ? 'Guide Witch' : '???'); }
  seen(id) { return !!this.d.seen[id]; }
  since(id) { return this.shownAt[id] != null ? this.playT - this.shownAt[id] : (this.seen(id) ? 1e9 : -1); }
  loreN() { return this.d.lore.length; }
  /** Anything going on that she shouldn't interrupt? */
  silent() {
    const g = this.g;
    if (g.scene !== 'game' || g.hatch || g.world.egg || g.transitions?.busy || g.transitions?.active) return 'scene';
    if (g.ui.modalOpen || document.querySelector('.modal-card')) return 'modal';
    if (g.minigames?.active || g.games?.busy?.() || g.battle?.active || g.arena?.duel) return 'busy';
    if (g.chatFocused && !this.cur) return 'typing';
    if (document.body.classList.contains('photo-mode')) return 'photo';
    if (g.items?.drag) return 'drag';
    if (g.visitors?.cur && ['in', 'out'].includes(g.visitors.cur.phase)) return 'arrival';
    if (document.querySelector('.mg-layer, .story-trial')) return 'busy';
    return '';
  }

  // ---------- old tutorial API (kept so nothing else has to change) ----------
  maybeStart() { /* the "hello" beat takes care of itself once the friend has hatched */ }
  get done() { return this.seen('hello') || this.seen('hello-again'); }
  replay() { this.playStory(); }

  // ---------- the bedtime story ----------
  /** Shown once at the start of a brand-new hollow; `then` runs when it ends (or is skipped). */
  maybeStory(then) {
    if (!this.enabled || this.d.story) { then?.(); return; }
    this.playStory(then);
  }
  playStory(then) {
    const g = this.g;
    if (this.on) return;
    this.endBeat(true);
    this.on = true; let i = -1;
    const art = new WitchArt(); art.setPose('story'); art.setExpression('story');
    const cv = el('canvas', { class: 'gw-scene', 'aria-hidden': 'true' });
    const pic = el('div', { class: 'gw-story-pic' }, cv);
    const text = el('p', { class: 'gw-story-text' });
    const dots = el('div', { class: 'gw-story-dots', 'aria-hidden': 'true' }, ...STORY.map(() => el('i')));
    const next = el('button', { class: 'pill pill-mint small gw-story-next' }, 'Next ›');
    const skip = el('button', { class: 'gw-story-skip' }, 'Skip story');
    const witch = el('div', { class: 'gw-story-witch' }, art.svg);
    const book = el('div', { class: 'gw-story-book', role: 'dialog', 'aria-label': 'A bedtime story' }, witch, pic, text, el('div', { class: 'gw-story-row' }, skip, dots, next));
    const wrap = el('div', { class: 'gw-story' }, book);
    this.layer.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('in'));
    const S = this.story = { art, typed: 0, full: '', t: 0, done: false };
    let painter = null;
    try { painter = new StoryPainter(cv, { reducedMotion: !!g.settings.reducedMotion }); } catch (e) { console.warn('story art', e); }
    S.painter = painter;
    const show = () => {
      i++;
      if (i >= STORY.length) { finish(false); return; }
      const P = STORY[i];
      if (painter) { painter.resize(); painter.show(P.scene); } else pic.replaceChildren(svgEl(sceneSvg(P.scene)));
      pic.classList.remove('turn'); void pic.offsetWidth; pic.classList.add('turn');
      S.full = P.t; S.typed = 0; text.textContent = ''; art.setExpression(P.ex || 'story'); art.talk(true);
      [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
      next.textContent = i === STORY.length - 1 ? 'Begin ✨' : 'Next ›';
      g.audio?.sfx?.('page');
    };
    const advance = () => { if (S.typed < S.full.length) { S.typed = S.full.length; text.textContent = S.full; art.talk(false); return; } show(); };
    const finish = (skipped) => {
      if (S.done) return; S.done = true;
      this.d.story = skipped ? 'skipped' : 'done'; g.save.markDirty?.();
      const r = witch.getBoundingClientRect(); this.fx.poof(r.left + r.width / 2, r.top + r.height * 0.6, { kind: 'out' }); this.fx.dissolve(r); g.audio?.sfx?.('poof', { pitch: 1.5 }); g.audio?.sfx?.('sparkle');
      witch.classList.add('gw-poof-out');
      wrap.classList.remove('in'); wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); painter?.dispose(); this.on = false; this.story = null; then?.(); }, 520);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(true); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); } };
    document.addEventListener('keydown', onKey);
    next.onclick = (e) => { e.stopPropagation(); advance(); };
    skip.onclick = (e) => { e.stopPropagation(); finish(true); };
    book.onclick = () => advance();
    S.finish = finish;
    this.after(0.35, () => { const r = witch.getBoundingClientRect(); this.fx.poof(r.left + r.width / 2, r.top + r.height * 0.55, { size: 0.9 }); this.sfxIn(); witch.classList.add('gw-pop-in'); show(); });
    setTimeout(() => next.focus({ preventScroll: true }), 120);
  }
  after(s, fn) { this.g.after ? this.g.after(s, fn) : setTimeout(fn, s * 1000); }

  // ---------- sounds: soft and never startling ----------
  sfxIn() { const a = this.g.audio; a?.sfx?.('poof', { pitch: 1.7 }); this.after(0.06, () => a?.sfx?.('sparkle')); }
  sfxOut() { const a = this.g.audio; a?.sfx?.('poof', { pitch: 1.3 }); this.after(0.05, () => a?.sfx?.('chime')); }

  // ---------- the director: should she pop in? ----------
  update(dt) {
    const g = this.g;
    if (this.story) this.updateStory(dt);
    this.fx.update(dt);
    if (g.scene === 'game') this.playT += dt;
    if (this.cur) { this.updateBeat(dt); return; }
    if (!this.enabled || this.on) return;
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 0.5;
    const quiet = this.silent();
    if (quiet) { if (quiet !== 'typing') this.waitT = {}; return; }
    if (!this.primed) { this.prime(); return; }
    const b = this.choose(0.5);
    if (b) this.startBeat(b);
  }
  /** On an old save, things that already happened don't need announcing. */
  prime() {
    this.primed = true;
    const g = this.g, fresh = (g.save.data.stats.sessions || 0) <= 1 && !this.seen('hello');
    if (fresh) return;
    for (const b of BEATS) if (b.kind === 'unlock' && !b.noPrime && !this.seen(b.id)) { try { if (b.when(g, this)) this.d.seen[b.id] = 1; } catch { /* fine */ } }
    if ((g.save.data.stats.pets || 0) > 0) for (const id of ['stuck-pat', 'stuck-chat', 'stuck-spawn', 'stuck-drag']) this.d.seen[id] = 1;
  }
  choose(step) {
    const g = this.g, gap = this.playT - this.lastEnd, nudges = g.settings.hints !== false;
    let best = null;
    for (const b of BEATS) {
      if (!b.repeat && this.seen(b.id)) continue;
      if ((b.kind === 'stuck' || b.kind === 'unlock') && !nudges) continue;
      let ok = false; try { ok = !!b.when(g, this); } catch { ok = false; }
      if (!ok) { this.waitT[b.id] = 0; continue; }
      this.waitT[b.id] = (this.waitT[b.id] || 0) + step;
      if (this.waitT[b.id] < (b.wait ?? 3)) continue;
      // cooldowns: first meeting and news can come quite soon after each other, everything else waits its turn
      const need = b.kind === 'hello' ? 0 : b.kind === 'unlock' ? 25 : b.kind === 'stuck' ? 45 : 0;
      if (gap < need) continue;
      if (b.kind === 'quirk') { if (gap < (g.settings.calm ? 1200 : 720) || this.quirks >= 3 || Math.random() > 0.02) continue; if (b.repeat && this.d.seen[b.id] && Math.random() < 0.7) continue; }
      if (b.kind !== 'hello' && !this.done) continue;   // never before she's said hello
      if (!best || b.pri > best.pri) best = b;
    }
    if (best) return best;
    // lore: the next unread crumb, when its moment has come, and not too often
    if (this.done && gap > 90 && this.playT - this.lastLore > (g.settings.calm ? 420 : 300)) {
      const L = LORE.find((l) => !this.d.lore.includes(l.id));
      if (L) { let ok = false; try { ok = !!L.gate(g, this); } catch { ok = false; } if (ok && (this.waitT[L.id] = (this.waitT[L.id] || 0) + step) > 6) return { id: L.id, kind: 'lore', lore: L, lines: L.lines.map((x, i) => ({ at: i ? undefined : pick(['corner', 'edge', 'corner']), po: 'read', ent: i ? undefined : 'book', ...x })) }; }
    }
    return null;
  }
  /** /guide: call her over. She has something to say, even if it's a bit of nonsense. */
  summon() {
    if (!this.enabled) { this.g.ui.toast('The guide witch is resting (turn her on in Settings)', { icon: '🔮' }); return; }
    if (this.cur || this.on) return;
    const nx = this.done ? LORE.find((l) => !this.d.lore.includes(l.id)) : null, L = nx && (() => { try { return nx.gate(this.g, this); } catch { return false; } })() ? nx : null;   // lore stays in order
    if (L) { this.startBeat({ id: L.id, kind: 'lore', lore: L, lines: L.lines.map((x, i) => ({ at: i ? undefined : 'corner', po: 'read', ent: i ? undefined : 'book', ...x })) }); return; }
    const q = pick(BEATS.filter((b) => b.kind === 'quirk'));
    const first = !this.done;
    this.startBeat(first ? BEATS.find((b) => b.id === 'hello-again') : { ...q, id: q.id, summoned: true, lines: [{ t: pick(['You called? Oh! Hello!', 'Poof! Here I am. What were we doing?', 'Did somebody say my name? Well, you don\'t know it. Did somebody think it?']), ex: 'excited', po: 'wave', at: 'corner' }, ...q.lines.map((l) => ({ ...l, at: undefined }))] });
  }

  // ---------- the first rift (battle/battle.js decides when; she tells it) ----------
  /** Her spell to make the stars twinkle brighter snags a thread of the Hush and tears the sky open. */
  riftBeat() {
    if (this.cur) return;
    const lines = RIFT_LINES.map((l) => ({ ...l }));   // copies, so each line's `do` runs once per telling
    this.startBeat({ id: 'rift', kind: 'story', lines, done: (g) => g.after(0.8, () => g.battle?.riftGo()) });
  }
  /** Once the first fight is over: how the portal works from now on. */
  riftAfter(won) {
    if (!this.enabled) return;
    const go = () => { if (this.cur || this.silent()) { this.g.after(2, go); return; } this.startBeat({ id: 'rift-after', kind: 'story', lines: RIFT_AFTER(won).map((l) => ({ ...l })) }); };
    go();
  }

  // ---------- one appearance ----------
  startBeat(b) {
    const g = this.g;
    if (!b) return;
    if (b.id === 'hello' || b.id === 'hello-again') { this.d.seen.hello = 1; this.d.seen['hello-again'] = 1; }
    this.d.seen[b.id] = 1; this.shownAt[b.id] = this.playT; this.waitT = {};
    if (b.kind === 'quirk') this.quirks++;
    if (b.kind === 'lore' && b.lore && !this.d.lore.includes(b.lore.id)) { this.d.lore.push(b.lore.id); this.lastLore = this.playT; }
    this.d.told++; g.save.markDirty?.();
    const art = new WitchArt();
    const name = el('span', { class: 'gw-name' });
    const text = el('p', { class: 'gw-text' });
    const more = el('span', { class: 'gw-more', 'aria-hidden': 'true' }, '›');
    const bubble = el('div', { class: 'gw-bubble', role: 'status' }, name, text, more);
    const witch = el('button', { class: 'gw-witch', 'aria-label': 'The guide witch. Tap to continue' }, art.svg);
    const box = el('div', { class: 'gw hidden' }, witch, bubble); bubble.style.visibility = 'hidden';
    this.layer.append(box);
    const C = this.cur = { b, i: -1, art, box, witch, bubble, text, name, more, phase: 'wait', t: 0, typed: 0, full: '', hold: 0, place: null };
    const tapped = (e) => { e.stopPropagation(); this.advance(); };
    witch.onclick = tapped; bubble.onclick = tapped;
    this.nextLine(true);
  }
  nextLine(first = false) {
    const C = this.cur; if (!C) return;
    C.i++;
    if (C.i >= C.b.lines.length) { this.endBeat(); return; }
    const L = C.b.lines[C.i], g = this.g;
    const at = L.at || (first ? 'corner' : null);
    const go = () => {
      C.full = typeof L.t === 'function' ? L.t(g) : L.t; C.typed = 0; C.text.textContent = ''; C.hold = 0; C.phase = 'talk';
      if (C.bubble.style.visibility === 'hidden') { C.bubble.style.visibility = ''; C.bubble.style.animation = 'none'; void C.bubble.offsetWidth; C.bubble.style.animation = ''; }
      C.art.setExpression(L.ex || 'neutral'); C.art.setPose(L.po || 'idle'); C.art.talk(true);
      C.name.textContent = this.name; C.more.classList.toggle('last', C.i === C.b.lines.length - 1);
      C.box.classList.toggle('pointing', !!this.targetOf(C.at));
      this.layout();
      g.ui.announce?.(`${this.name}: ${C.full}`);
      if (L.do && !L.did) { L.did = true; try { L.do(g, this); } catch (e) { console.warn('guide line', e); } }
    };
    if (first) { C.at = at || 'corner'; const free = ['corner', 'edge', 'top', 'hang'].includes(C.at); this.appear(L.ent && (free || L.ent !== 'peek') ? L.ent : (free && Math.random() < 0.14 ? pick(['fall', 'peek', 'portal']) : 'poof'), go, L); return; }
    if (at && at !== C.at) { C.at = at; this.teleport(go); return; }
    go();
  }
  /** Tap: finish typing, or move on. */
  advance() {
    const C = this.cur; if (!C || C.phase !== 'talk') return;
    if (C.typed < C.full.length) { C.typed = C.full.length; C.text.textContent = C.full; C.art.talk(false); this.layout(); return; }
    this.nextLine();
  }
  updateBeat(dt) {
    const C = this.cur; C.t += dt; C.art.update(dt);
    if (C.phase === 'talk') {
      if (C.typed < C.full.length) {
        C.typed = Math.min(C.full.length, C.typed + dt * (this.g.settings.reducedMotion ? 400 : 48));
        C.text.textContent = C.full.slice(0, Math.floor(C.typed));
        if (C.typed >= C.full.length) C.art.talk(false);
      } else {
        C.hold += dt;
        if (C.hold > Math.max(2.8, C.full.length * 0.05)) this.nextLine();
      }
      if ((C.layT = (C.layT || 0) - dt) <= 0) { C.layT = 0.12; this.layout(); }
      // she leaves politely if something takes over the screen
      const q = this.silent(); if (q && q !== 'typing' && C.phase === 'talk') this.endBeat(false, true);
    }
  }

  // ---------- where she goes ----------
  targetOf(at) {
    const g = this.g, R = g.renderer;
    const elRect = (sel) => { const e = [...document.querySelectorAll(sel)].find((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden' && !n.closest('.hidden'); }); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r }; };
    const world = (x, y, z = 0.05) => { const p = R.project(x, y, z); return p && p.x > -50 && p.x < innerWidth + 50 && p.y > -50 && p.y < innerHeight + 50 ? { x: p.x, y: p.y, w: 60, h: 60, world: true } : null; };
    try {
      if (!at || ['corner', 'edge', 'top', 'hang'].includes(at)) return null;
      if (at === 'friend') { const c = g.world.characters[0]; return c ? world(c.x, c.y, c.headHeight * 0.6) : null; }
      if (at === 'chat') return elRect('.chat-bar, .chat-wrap');
      if (at === 'tummy') return elRect('.tummy-row');
      if (at === 'shards') return elRect('.shard-pill');
      if (at.startsWith('tab:')) return elRect(`.pm-btn[data-tab="${at.slice(4)}"]`);
      if (at === 'dock') return world(DOCK.x, DOCK.y, 0.04);
      if (at === 'portal') return world(PORTAL.x, PORTAL.y, 0.08);
      if (at === 'rift') { const P = g.battle?.preview; return P ? world(P.at.x, P.at.y, 0.1) : null; }
      if (at.startsWith('isle:')) {
        let id = at.slice(5); if (id === 'any') id = ['grove', 'pond', 'tower', 'cloud', 'arena'].find((k) => g.isles?.isOpen?.(k));
        const I = ISLES.find((x) => x.id === id); return I ? world(I.x, I.y, 0.1) : null;
      }
      return elRect(at);
    } catch { return null; }
  }
  /** Decide her spot (feet position + how she's perched) for the current `at`. */
  spot(at) {
    const W = innerWidth, H = innerHeight, phone = W < 640, sz = this.size();
    const T = this.targetOf(at);
    const mid = { x: W - sz.w * 0.6 - 12, y: H * (phone ? 0.5 : 0.56), mode: 'float' };
    if (at === 'edge') { const right = Math.random() < 0.6; return { x: right ? W - sz.w * 0.32 : sz.w * 0.32, y: H * rand(0.4, 0.6), mode: right ? 'peek-r' : 'peek-l' }; }
    if (at === 'top' || at === 'hang') return { x: W * rand(0.3, 0.7), y: 0, mode: 'hang' };
    if (!T) return mid;
    if (at === 'chat' && T.r) {
      // beside the chat bar if there's room, otherwise perched on top of the button row above it
      if (T.r.left > sz.w + 16) return { x: T.r.left - sz.w * 0.55 - 6, y: T.r.bottom, mode: 'float', T };
      const tops = [...document.querySelectorAll('.pm-btn')].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
      const top = tops.length ? Math.min(...tops.map((r) => r.top)) : T.r.top;
      const lefts = tops.length ? Math.min(...tops.map((r) => r.left)) : T.r.left;
      return { x: clamp(lefts + sz.w * 0.5, sz.w * 0.5, W - sz.w * 0.5), y: top + 4, mode: 'sit', T };
    }
    if (T.r && T.r.top > H * 0.6) {   // something near the bottom (tabs, tummies): stand on top of it, off to one side
      const side = T.x > W * 0.5 ? -1 : 1;
      return { x: clamp(T.x + side * (sz.w * 0.75 + T.w * 0.3), sz.w * 0.5, W - sz.w * 0.5), y: T.r.top - 6, mode: 'float', T };
    }
    if (T.r && T.r.top < H * 0.25) return { x: clamp(T.x + (T.x > W / 2 ? -1 : 1) * (sz.w * 0.8), sz.w * 0.5, W - sz.w * 0.5), y: T.r.bottom + sz.h + 10, mode: 'float', T };
    // something in the world: hover beside it, on whichever side has more room
    const side = T.x > W * 0.55 ? -1 : 1;
    return { x: clamp(T.x + side * (sz.w * 0.9 + 30), sz.w * 0.5, W - sz.w * 0.5), y: clamp(T.y + sz.h * 0.45, sz.h + 70, H - 140), mode: 'float', T };
  }
  size() { const w = innerWidth < 640 ? 96 : 128; return { w, h: w * 1.31 }; }
  /** Put her (and her bubble) where `C.place` says, aim her wand, keep it all on screen. */
  layout(fresh = false) {
    const C = this.cur; if (!C) return;
    if (fresh || !C.place) C.place = this.spot(C.at);
    const P = C.place, sz = this.size(), W = innerWidth, H = innerHeight, box = C.box, wEl = C.witch;
    if (P.T && !fresh) { const T = this.targetOf(C.at); if (T) P.T = T; }
    let left = P.x - sz.w / 2, top = P.y - sz.h, rot = 0;
    if (P.mode === 'sit') top = P.y - sz.h * 0.84;
    if (P.mode === 'hang') { top = -sz.h * 0.22; rot = 180; }
    if (P.mode === 'peek-r') { rot = -18; left = W - sz.w * 0.62; }
    if (P.mode === 'peek-l') { rot = 18; left = -sz.w * 0.38; }
    left = P.mode.startsWith('peek') ? left : clamp(left, 4, W - sz.w - 4);
    top = P.mode === 'hang' ? top : clamp(top, 60, H - sz.h - 8);
    Object.assign(wEl.style, { left: `${left}px`, top: `${top}px`, width: `${sz.w}px`, height: `${sz.h}px` }); wEl.style.setProperty('--rot', `${rot}deg`);
    box.dataset.mode = P.mode;
    if (P.mode === 'sit' || P.mode === 'hang') C.art.svg.dataset.legs = P.mode === 'sit' ? 'sit' : 'dangle';
    // aim: point the wand at the target from her shoulder
    let flip = P.x > W * 0.5 && !P.T;   // look toward the middle of the screen when there's nothing to point at
    if (P.T && ['point', 'look', 'wandUp', 'cast'].includes(C.art.pose) && P.mode !== 'hang') {
      const sx = left + sz.w * 0.41, sy = top + sz.h * 0.57;
      flip = C.art.aimAt(Math.atan2(P.T.y - sy, P.T.x - sx) * 180 / Math.PI);
      if (C.art.pose === 'look') C.art.setPose('look');
    } else if (P.T) flip = P.T.x > left + sz.w / 2;
    if (P.mode === 'peek-r') flip = false; if (P.mode === 'peek-l') flip = true;
    C.art.svg.classList.toggle('flip', flip);
    // bubble: beside her on the roomier side; above her if neither side has room
    const bw = Math.min(W < 640 ? 230 : 280, W - 24), b = C.bubble;
    b.style.width = `${bw}px`;
    const bh = b.offsetHeight || 80;
    const cx = left + sz.w / 2, T = P.T, pad = 14;
    const fits = (x, y) => x >= 8 && x + bw <= W - 8 && y >= 56 && y + bh <= H - 8;
    const covers = (x, y) => T && x < T.x + T.w / 2 + pad && x + bw > T.x - T.w / 2 - pad && y < T.y + T.h / 2 + pad && y + bh > T.y - T.h / 2 - pad;
    const opts = [];
    if (P.mode === 'hang') opts.push([clamp(cx - bw / 2, 10, W - bw - 10), top + sz.h + 8, 'up']);
    const away = T ? (T.x < cx ? 1 : -1) : (cx < W / 2 ? 1 : -1);
    for (const sd of [away, -away]) opts.push(sd > 0 ? [left + sz.w + 6, top + sz.h * 0.18, 'left'] : [left - bw - 6, top + sz.h * 0.18, 'right']);
    opts.push([clamp(cx - bw / 2, 10, W - bw - 10), top - bh - 10, 'down'], [clamp(cx - bw / 2, 10, W - bw - 10), top + sz.h + 8, 'up']);
    let choice = opts.find(([x, y]) => fits(x, y) && !covers(x, y)) || opts.find(([x, y]) => fits(x, y)) || opts[opts.length - 2];
    let [bx, by, tail] = choice;
    by = clamp(by, 56, H - bh - 10); bx = clamp(bx, 8, W - bw - 8);
    Object.assign(b.style, { left: `${bx}px`, top: `${by}px` });
    b.dataset.tail = tail;
  }
  center() { const r = this.cur.witch.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55, r }; }

  // ---------- entrances, exits, moving about ----------
  appear(kind, then, L) {
    const C = this.cur, g = this.g, rm = g.settings.reducedMotion;
    C.box.classList.remove('hidden'); C.phase = 'in';
    C.art.setExpression(L?.ex || 'happy'); C.art.setPose(L?.po || 'idle');
    if (kind === 'peek') C.at = 'edge';
    this.layout(true);
    const P = C.place, w = C.witch, c = this.center();
    const done = (ms) => setTimeout(() => { if (this.cur !== C) return; w.className = 'gw-witch'; C.phase = 'talk'; then(); }, ms);
    if (rm) { this.fx.poof(c.x, c.y, { lite: true }); this.sfxIn(); w.classList.add('gw-fade-in'); done(250); return; }
    if (kind === 'fall') {
      w.classList.add('gw-fall'); for (let i = 0; i < 8; i++) this.after(i * 0.04, () => this.fx.trail(c.x, c.y - (8 - i) * 50));
      this.after(0.42, () => { if (this.cur !== C) return; this.fx.poof(c.x, c.r.bottom - 10, { size: 1.1 }); this.sfxIn(); });
      done(780); return;
    }
    if (kind === 'peek') { w.classList.add(P.mode === 'peek-l' ? 'gw-peek-l' : 'gw-peek-r'); this.after(0.3, () => this.fx.poof(c.x, c.y, { size: 0.6, lite: true })); g.audio?.sfx?.('giggle', { pitch: 1.3 }); done(650); return; }
    if (kind === 'portal') {
      this.fx.portal(c.x, c.r.bottom - 6, 1.1); g.audio?.sfx?.('charge', { dur: 0.5 });
      w.classList.add('gw-rise'); this.after(0.55, () => { if (this.cur === C) { this.fx.poof(c.x, c.r.bottom - 10, { size: 0.7, lite: true }); this.sfxIn(); } });
      done(900); return;
    }
    if (kind === 'island' && P.T) { this.fx.column(P.T.x, P.T.y); this.after(0.28, () => { if (this.cur !== C) return; this.fx.poof(c.x, c.y, { kind: 'celebrate' }); this.sfxIn(); w.classList.add('gw-pop-in'); }); w.classList.add('gw-pre'); done(820); return; }
    if (kind === 'pop') {   // pops out of a button in the bottom bar and arcs over
      const src = document.querySelector('.shard-pill, .pm-btn'); const r = src?.getBoundingClientRect();
      if (r) { this.fx.poof(r.left + r.width / 2, r.top + r.height / 2, { size: 0.6, lite: true }); w.style.setProperty('--from-x', `${r.left + r.width / 2 - c.x}px`); w.style.setProperty('--from-y', `${r.top + r.height / 2 - c.y}px`); }
      w.classList.add('gw-pop-from'); this.sfxIn(); this.after(0.4, () => { if (this.cur === C) this.fx.poof(c.x, c.y, { kind: 'celebrate', size: 0.8 }); });
      done(700); return;
    }
    if (kind === 'book') {
      const bk = el('div', { class: 'gw-flybook', 'aria-hidden': 'true' }, '📖'); Object.assign(bk.style, { left: `${c.x - 24}px`, top: `${c.y - 10}px` }); this.layer.append(bk);
      g.audio?.sfx?.('page'); setTimeout(() => bk.remove(), 900);
      w.classList.add('gw-pre'); this.after(0.35, () => { if (this.cur !== C) return; this.fx.poof(c.x, c.y - 10); this.sfxIn(); w.classList.add('gw-pop-in'); });
      done(800); return;
    }
    // the signature poof: glint → puff → swell → sparkles, moons and hearts → she pops out → settles
    w.classList.add('gw-pre'); this.fx.poof(c.x, c.y, { kind: L?.ex === 'surprised' ? 'in' : L?.po === 'celebrate' ? 'celebrate' : 'in' });
    this.after(0.12, () => { if (this.cur !== C) return; this.sfxIn(); w.classList.add('gw-pop-in'); });
    done(650);
  }
  /** Move somewhere else: poof out, poof in (or a quick burst teleport). Never a slide. */
  teleport(then) {
    const C = this.cur, w = C.witch; C.phase = 'move'; C.bubble.style.visibility = 'hidden';
    const a = this.center(); this.fx.poof(a.x, a.y, { size: 0.7, kind: 'out', lite: true }); this.fx.dissolve(a.r); this.g.audio?.sfx?.('poof', { pitch: 1.6 });
    w.className = 'gw-witch gw-poof-out';
    setTimeout(() => {
      if (this.cur !== C) return;
      this.layout(true);
      const b = this.center(); this.fx.poof(b.x, b.y, { size: 0.9 }); this.sfxIn();
      w.className = 'gw-witch gw-pop-in';
      setTimeout(() => { if (this.cur !== C) return; w.className = 'gw-witch'; C.phase = 'talk'; then(); }, 420);
    }, 330);
  }
  /** Goodbye: a little wave, a puff of smoke, she dissolves into sparkles that drift a moment. */
  endBeat(instant = false, hurried = false) {
    const C = this.cur; if (!C) return;
    this.cur = null; this.lastEnd = this.playT;
    const g = this.g;
    try { C.b.lore?.after?.(g, this); } catch { /* fine */ }
    try { C.b.done?.(g, this, hurried); } catch (e) { console.warn('guide beat', e); }
    if (C.b.kind === 'hello') this.d.met = 1;   // after the first meeting she's 'the Guide Witch' (her real name comes much later)
    g.save.markDirty?.();
    if (instant) { C.box.remove(); return; }
    C.bubble.classList.add('gw-bubble-out');
    const go = () => {
      const c = this.center2(C); this.fx.poof(c.x, c.y, { kind: 'out', size: 0.85 }); this.fx.dissolve(c.r); this.sfxOut();
      C.witch.className = 'gw-witch gw-poof-out';
      setTimeout(() => C.box.remove(), 600);
    };
    if (hurried || g.settings.reducedMotion) { go(); return; }
    C.art.setPose('wave'); C.art.setExpression(pick(['happy', 'happy', 'mischievous', 'encouraging'])); C.art.talk(false);
    setTimeout(go, 380);
  }
  center2(C) { const r = C.witch.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55, r }; }
  updateStory(dt) {
    const S = this.story; S.art.update(dt);
    if (!S.done) S.painter?.update(Math.min(dt, 0.1));
    const t = this.layer.querySelector('.gw-story-text'); if (!t || S.done) return;
    if (S.typed < S.full.length) { S.typed = Math.min(S.full.length, S.typed + dt * (this.g.settings.reducedMotion ? 400 : 40)); t.textContent = S.full.slice(0, Math.floor(S.typed)); if (S.typed >= S.full.length) S.art.talk(false); }
  }

  // ---------- her notebook: everything she's told you so far ----------
  openNotebook() {
    const g = this.g, told = LORE.filter((l) => this.d.lore.includes(l.id)), left = LORE.length - told.length;
    const lineText = (l) => (typeof l.t === 'function' ? l.t(g) : l.t);
    const body = el('div', { class: 'gw-notebook' },
      el('p', { class: 'muted' }, told.length ? 'Little things she has told you about Pocket Hollow, in the order she remembered them.' : 'She hasn\'t told you anything yet. She will, a little at a time.'),
      ...told.map((l, i) => el('div', { class: 'gw-note' }, el('h4', {}, `${i + 1}. ${l.title}`), ...l.lines.map((x) => el('p', {}, `“${lineText(x)}”`)))),
      left ? el('p', { class: 'gw-note-left' }, `${left} more ${left === 1 ? 'page is' : 'pages are'} still blank…`) : el('p', { class: 'gw-note-left' }, 'Every page is full. Thank you for listening, Star Keeper.'),
      el('div', { class: 'gw-note-row' }, el('button', { class: 'pill pill-lilac small', onclick: () => { g.ui.closeTopModal(); this.playStory(); } }, '📖 Hear the bedtime story again')));
    g.ui.modal(this.d.name ? `${this.d.name}'s notebook` : 'The guide witch\'s notebook', body, { icon: '🔮' });
  }
}
