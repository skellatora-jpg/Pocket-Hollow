// First-play tutorial: Lumi, the hollow's tiny lamplighter, pops in after your egg hatches and shows you around,
// one thing at a time. She is a flat cartoon (inline SVG) with frames for talking (mouth open/closed),
// expressions (happy, wink, surprised, proud, wave) and an arm that points straight at whatever she's talking about,
// which also gets a soft golden spotlight ring.
//
//  - Shown once per save, on a new game only (old saves never see it).
//  - "Skip" ends it at any point; Settings → "Replay the welcome tour" brings it back; the "Tutorial tips" setting
//    turns it (and the small hint pills) off entirely.
//  - Steps that ask you to do something (pat her, say hello) move on by themselves when you do it, or with Next.
import { el } from './ui.js';

// The little story of the place, told on the first step (also used on the About screen).
export const LORE = [
  'Welcome to Pocket Hollow!',
  'Long ago, the very first witch folded a tiny pocket into the night sky, a soft place where lost wishes could land instead of fading away.',
  'Every wish that lands here grows into something: a flower, a firefly… or a friend. But a hollow needs someone to keep it cozy. That someone is you, the new Star Keeper!',
];

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(markup) { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; }

// Lumi: a chibi lamplighter in a moon-blue hood with a star lantern. Parts are toggled by classes on the root.
const LUMI = `
<svg class="lumi-svg" viewBox="0 0 140 170" xmlns="${SVG_NS}" aria-hidden="true">
  <defs>
    <radialGradient id="lumiGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8"/><stop offset="0.5" stop-color="#ffe39b" stop-opacity="0.6"/><stop offset="1" stop-color="#ffe39b" stop-opacity="0"/></radialGradient>
    <linearGradient id="lumiCloak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8fd6"/><stop offset="1" stop-color="#5a62a8"/></linearGradient>
  </defs>
  <g class="lumi-body">
    <!-- cloak -->
    <path d="M44 96 Q70 84 96 96 L108 150 Q70 162 32 150 Z" fill="url(#lumiCloak)" stroke="#2b1d33" stroke-width="3" stroke-linejoin="round"/>
    <path d="M58 98 Q70 106 82 98 L80 112 Q70 116 60 112 Z" fill="#fff1dc" stroke="#2b1d33" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="70" cy="112" r="4" fill="#ffe39b" stroke="#2b1d33" stroke-width="2"/>
    <!-- boots -->
    <ellipse cx="56" cy="154" rx="10" ry="6" fill="#6b4a5e" stroke="#2b1d33" stroke-width="2.5"/>
    <ellipse cx="84" cy="154" rx="10" ry="6" fill="#6b4a5e" stroke="#2b1d33" stroke-width="2.5"/>
    <!-- lantern arm (her right, our left): holds a little star lantern on a stick -->
    <g class="lumi-arm-l">
      <path d="M46 104 Q34 116 30 126" fill="none" stroke="#5a62a8" stroke-width="11" stroke-linecap="round"/>
      <circle cx="29" cy="128" r="6" fill="#ffe4d6" stroke="#2b1d33" stroke-width="2.5"/>
      <line x1="29" y1="128" x2="22" y2="96" stroke="#8a6446" stroke-width="3.5" stroke-linecap="round"/>
      <circle class="lumi-lamp-glow" cx="20" cy="88" r="16" fill="url(#lumiGlow)"/>
      <path d="M20 79 l3 6 6 1 -4.5 4 1.2 6 -5.7 -3 -5.7 3 1.2 -6 -4.5 -4 6 -1z" fill="#ffe39b" stroke="#2b1d33" stroke-width="2" stroke-linejoin="round"/>
    </g>
    <!-- head -->
    <g class="lumi-head">
      <path d="M26 60 Q24 22 70 18 Q116 22 114 60 Q118 82 100 92 L40 92 Q22 82 26 60 Z" fill="#9fe3c8" stroke="#2b1d33" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="70" cy="62" rx="38" ry="34" fill="#ffe4d6" stroke="#2b1d33" stroke-width="3"/>
      <!-- bangs -->
      <path d="M32 54 Q38 30 70 28 Q102 30 108 54 Q98 44 90 48 Q84 38 74 46 Q66 36 56 46 Q48 40 40 50 Z" fill="#9fe3c8" stroke="#2b1d33" stroke-width="3" stroke-linejoin="round"/>
      <!-- hood with moon -->
      <path d="M22 62 Q16 10 70 6 Q124 10 118 62 Q112 30 70 24 Q28 30 22 62 Z" fill="url(#lumiCloak)" stroke="#2b1d33" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 6 Q86 -6 104 4" fill="none" stroke="#2b1d33" stroke-width="3"/>
      <path d="M96 0 a8 8 0 1 0 8 10 a6 6 0 1 1 -8 -10z" fill="#fff6c8" stroke="#2b1d33" stroke-width="2"/>
      <!-- blush -->
      <ellipse cx="46" cy="74" rx="7" ry="4" fill="#ffb3c7" opacity="0.8"/>
      <ellipse cx="94" cy="74" rx="7" ry="4" fill="#ffb3c7" opacity="0.8"/>
      <!-- eyes: one set per expression -->
      <g class="eyes eyes-open">
        <ellipse cx="54" cy="62" rx="7" ry="9.5" fill="#2b1d33"/><ellipse cx="86" cy="62" rx="7" ry="9.5" fill="#2b1d33"/>
        <ellipse cx="54" cy="66" rx="5" ry="5" fill="#5a62a8"/><ellipse cx="86" cy="66" rx="5" ry="5" fill="#5a62a8"/>
        <circle cx="51.5" cy="58" r="2.8" fill="#fff"/><circle cx="83.5" cy="58" r="2.8" fill="#fff"/><circle cx="56.5" cy="67" r="1.4" fill="#fff"/><circle cx="88.5" cy="67" r="1.4" fill="#fff"/>
      </g>
      <g class="eyes eyes-happy" fill="none" stroke="#2b1d33" stroke-width="3.5" stroke-linecap="round">
        <path d="M47 64 Q54 55 61 64"/><path d="M79 64 Q86 55 93 64"/>
      </g>
      <g class="eyes eyes-wink">
        <ellipse cx="54" cy="62" rx="7" ry="9.5" fill="#2b1d33"/><ellipse cx="54" cy="66" rx="5" ry="5" fill="#5a62a8"/><circle cx="51.5" cy="58" r="2.8" fill="#fff"/>
        <path d="M79 64 Q86 56 93 64" fill="none" stroke="#2b1d33" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      <g class="eyes eyes-surprised">
        <circle cx="54" cy="62" r="7.5" fill="#2b1d33"/><circle cx="86" cy="62" r="7.5" fill="#2b1d33"/><circle cx="52" cy="59" r="2.6" fill="#fff"/><circle cx="84" cy="59" r="2.6" fill="#fff"/>
        <path d="M46 49 Q52 45 59 48" fill="none" stroke="#2b1d33" stroke-width="2.5" stroke-linecap="round"/><path d="M81 48 Q88 45 94 49" fill="none" stroke="#2b1d33" stroke-width="2.5" stroke-linecap="round"/>
      </g>
      <!-- mouths -->
      <path class="mouth mouth-closed" d="M64 79 Q70 84 76 79" fill="none" stroke="#2b1d33" stroke-width="3" stroke-linecap="round"/>
      <path class="mouth mouth-open" d="M63 78 Q70 77 77 78 Q76 88 70 88 Q64 88 63 78 Z" fill="#c2566e" stroke="#2b1d33" stroke-width="2.5" stroke-linejoin="round"/>
      <path class="mouth mouth-o" d="M70 77 a4.5 5.5 0 1 0 0.1 0z" fill="#c2566e" stroke="#2b1d33" stroke-width="2.5"/>
    </g>
    <!-- pointing arm (rotates about the shoulder at 94,104) -->
    <g class="lumi-arm-r" style="transform-origin: 94px 104px">
      <path d="M94 104 L122 104" fill="none" stroke="#2b1d33" stroke-width="14" stroke-linecap="round"/>
      <path d="M94 104 L122 104" fill="none" stroke="#5a62a8" stroke-width="9" stroke-linecap="round"/>
      <circle cx="126" cy="104" r="6" fill="#ffe4d6" stroke="#2b1d33" stroke-width="2.5"/>
      <path d="M129 102 L137 101" stroke="#2b1d33" stroke-width="5" stroke-linecap="round"/>
      <path d="M129 102 L137 101" stroke="#ffe4d6" stroke-width="2.5" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;

const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };

/** The tour. `at` finds what to point at (element, or a function returning a screen point); `wait` moves on by itself. */
function steps(g) {
  const name = () => g.world.characters[0]?.name || 'your friend';
  const tap = touch() ? 'Tap' : 'Click';
  return [
    { face: 'wave', text: LORE[0] + ' I\'m Lumi. I light the lanterns round here.' },
    { face: 'happy', text: LORE[1] },
    { face: 'proud', text: LORE[2] },
    { face: 'happy', at: () => { const c = g.world.characters[0]; return c && g.renderer.project(c.x, c.y, c.headHeight * 0.55); }, text: () => `This is ${name()}, your very first friend. ${tap} her to give her a pat!`, wait: () => !!g.tutorial?.patted || (g.save.data.stats.pets || 0) > 0 },
    { face: 'wink', at: '.chat-bar', text: 'She understands what you type, too. Say hello down here, or ask her anything you like.', wait: () => (g.save.data.stats.messages || 0) > 0 },
    { face: 'happy', at: '.pm-btn[data-tab="spawn"]', text: '🎁 Spawn makes things appear. Toys, snacks, hats… anything you can imagine. She\'ll play with them, eat them, or wear them.' },
    { face: 'proud', at: '.pm-btn[data-tab="do"]', text: '✨ Do is for asking her to dance, sing, nap, learn tricks… and 👭 Friends shows who else might move in once you\'ve played a while.' },
    { face: 'surprised', at: '.tummy-row', text: 'These are tummies! When one glows, she\'s getting hungry. Nobody ever gets hurt here, but a hungry friend gets a little sad. Tap it for a snack.' },
    { face: 'happy', at: '.shard-pill', text: '✦ Star shards! You earn them just by playing, and you can tap the ones that fall from the sky. Spend them on decorations, friends and more.' },
    { face: 'wink', text: () => `Drag the sky to look around${touch() ? ' (pinch to zoom)' : ''}. ${tap} a friend, then the grass, to send just her somewhere. Games, magic and portals unlock in the tabs as you go.` },
    { face: 'wave', text: () => `That's everything for now. Have fun, Star Keeper! (You can see this tour again in Settings.)` },
  ];
}

export class Tutorial {
  constructor(g) {
    this.g = g; g.tutorial = this; this.i = -1; this.on = false;
  }
  get done() { return !!this.g.save.data.flags?.tutorialDone; }
  /** Called once the first friend has hatched on a brand-new save. */
  maybeStart() {
    const g = this.g;
    if (this.on || this.done || g.settings.tutorial === false) return;
    if (/[?&]notutorial\b/.test(location.search) || (window.__phE2E && !window.__phE2ETutorial)) return;
    this.start();
  }
  start() {
    const g = this.g;
    if (this.on) return;
    g.pocketMenu?.close?.(); g.hints?.hide?.();
    this.on = true; this.i = -1; this.patted = false; this.list = steps(g);
    this.ring = el('div', { class: 'tut-ring hidden', 'aria-hidden': 'true' });
    this.lumi = svg(LUMI);
    this.textEl = el('p', { class: 'tut-text', 'aria-live': 'polite' });
    this.nextBtn = el('button', { class: 'pill pill-mint small tut-next', onclick: () => this.next() }, 'Next ›');
    this.skipBtn = el('button', { class: 'tut-skip', onclick: () => this.finish(true) }, 'Skip tour');
    this.count = el('span', { class: 'tut-count' });
    this.box = el('div', { class: 'tut', role: 'dialog', 'aria-label': 'Welcome tour' },
      el('div', { class: 'tut-lumi' }, this.lumi),
      el('div', { class: 'tut-bubble' }, this.textEl, el('div', { class: 'tut-row' }, this.skipBtn, this.count, this.nextBtn)));
    g.ui.root.append(this.ring, this.box);
    this.onKey = (e) => { if (!this.on) return; if (e.key === 'Escape') this.finish(true); };
    document.addEventListener('keydown', this.onKey);
    requestAnimationFrame(() => this.box.classList.add('in'));
    g.audio?.sfx?.('chime', { pitch: 1.3 });
    this.next();
  }
  next() {
    if (!this.on) return;
    this.i++;
    if (this.i >= this.list.length) { this.finish(false); return; }
    const s = this.list[this.i];
    this.cur = { s, t: 0, typed: 0, text: typeof s.text === 'function' ? s.text() : s.text };
    this.setFace(s.face);
    this.textEl.textContent = '';
    this.count.textContent = `${this.i + 1} / ${this.list.length}`;
    this.nextBtn.textContent = this.i === this.list.length - 1 ? 'Off you go ✨' : s.wait ? 'Next ›' : 'Next ›';
    this.box.classList.toggle('waiting', !!s.wait);
    this.g.audio?.sfx?.('blip', { pitch: 1.4 });
    this.place();
  }
  setFace(f) {
    const L = this.lumi; if (!L) return;
    L.setAttribute('class', `lumi-svg face-${f || 'happy'}`);
  }
  /** Where's the thing we're talking about, on screen? */
  target() {
    const s = this.cur?.s; if (!s?.at) return null;
    try {
      if (typeof s.at === 'function') { const p = s.at(); return p ? { x: p.x, y: p.y, w: 70, h: 90, pt: true } : null; }
      const e = [...document.querySelectorAll(s.at)].find((n) => n.offsetParent !== null && n.getBoundingClientRect().width > 0);
      if (!e) return null;
      const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    } catch { return null; }
  }
  place() {
    const T = this.target();
    if (!T) { this.ring.classList.add('hidden'); this.lumi.style.setProperty('--arm', '-35deg'); this.box.classList.remove('pointing'); return; }
    const pad = 10;
    Object.assign(this.ring.style, { left: `${T.x - T.w / 2 - pad}px`, top: `${T.y - T.h / 2 - pad}px`, width: `${T.w + pad * 2}px`, height: `${T.h + pad * 2}px` });
    this.ring.classList.remove('hidden'); this.ring.classList.toggle('round', !!T.pt);
    // never sit on top of the thing we're pointing at: hop to the top of the screen (or back) if we would
    const br = this.box.getBoundingClientRect(), m = 16;
    const hits = (r) => T.x + T.w / 2 + m > r.left && T.x - T.w / 2 - m < r.right && T.y + T.h / 2 + m > r.top && T.y - T.h / 2 - m < r.bottom;
    const C = this.cur;
    if (C && hits(br) && (C.hops || 0) < 2) { C.hops = (C.hops || 0) + 1; this.box.classList.toggle('top'); }
    // aim the arm from her shoulder at the target
    const lr = this.lumi.getBoundingClientRect();
    const sx = lr.left + lr.width * (94 / 140), sy = lr.top + lr.height * (104 / 170);
    const ang = Math.atan2(T.y - sy, T.x - sx) * 180 / Math.PI;
    // the arm can reach from straight up to straight down on her right side; for things on her left she turns round
    const flip = T.x < lr.left + lr.width * 0.3;
    this.lumi.classList.toggle('flip', flip);
    const a = flip ? 180 - ang : ang;
    this.lumi.style.setProperty('--arm', `${Math.max(-100, Math.min(100, a))}deg`);
    this.box.classList.add('pointing');
  }
  update(dt) {
    if (!this.on || !this.cur) return;
    const C = this.cur; C.t += dt;
    // typewriter + mouth flapping while she talks
    if (C.typed < C.text.length) {
      C.typed = Math.min(C.text.length, C.typed + dt * (this.g.settings.reducedMotion ? 400 : 55));
      this.textEl.textContent = C.text.slice(0, Math.floor(C.typed));
      this.lumi.classList.toggle('talk', Math.floor(C.t * 8) % 2 === 0);
    } else this.lumi.classList.remove('talk');
    // follow moving targets (her friend walks about; the layout may change)
    if ((this.placeT = (this.placeT || 0) - dt) <= 0) { this.placeT = 0.15; this.place(); }
    if (C.s.wait && C.t > 1 && C.s.wait()) { this.setFace('happy'); this.g.audio?.sfx?.('chime', { pitch: 1.5 }); C.s.wait = null; this.g.after(0.9, () => { if (this.cur === C) this.next(); }); }
  }
  finish(skipped) {
    if (!this.on) return;
    this.on = false;
    const g = this.g;
    (g.save.data.flags ||= {}).tutorialDone = skipped ? 'skipped' : 'done';
    g.save.markDirty?.(); g.save.write?.(true);
    document.removeEventListener('keydown', this.onKey);
    this.box.classList.remove('in'); this.box.classList.add('out'); this.ring.remove();
    const b = this.box; setTimeout(() => b.remove(), 450);
    if (skipped) g.ui.toast('Tour skipped. You can replay it from Settings any time', { icon: '🏮' });
    else g.ui.toast('Have fun, Star Keeper!', { icon: '🏮' });
  }
  /** Settings → replay. */
  replay() { if (this.on) return; if (this.g.scene !== 'game') { this.g.ui.toast('Start playing first, then Lumi will pop in', { icon: '🏮' }); return; } this.start(); }
}
