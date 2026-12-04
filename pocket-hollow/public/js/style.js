// Phase 12: expression.
// - Restyle any friend: colours, eye style, unlocked accessories (from achievements).
// - Hollow styles (arena skins) unlocked by achievements.
// - Photo mode: frames, filters, a caption, saves a PNG and keeps a thumbnail in the gallery.
// - Adaptive music: tempo, busyness and colour follow mood, weather and time of day.
import { el } from './ui.js';
import { kv } from './save.js';
import { CharacterModel, WITCH_LOOKS, BODY_COLORS, ACCESSORIES, isHumanoid } from './character-art.js';
import { COSMETICS } from './goals.js';
import { lineFor } from './dialogue.js';
import { remember } from './memory.js';
import { pick, chance } from './util.js';
import { nightness } from './render.js';

export const SKINS = [
  { id: 'moss', name: 'Mossy hollow', icon: '🌱', unlock: null },
  { id: 'garden', name: 'Mossy garden', icon: '🌿', unlock: 'skin_garden' },
  { id: 'snow', name: 'Snowy hill', icon: '❄️', unlock: 'skin_snowy' },
  { id: 'candy', name: 'Candy meadow', icon: '🍬', unlock: 'skin_candy' },
  { id: 'pond', name: 'Moonlit pond', icon: '🌙', unlock: 'skin_pond' },
];
const EYE_STYLES = [['classic', '✨ sparkly'], ['gentle', '😌 gentle'], ['starry', '⭐ starry'], ['heart', '💗 heart glint'], ['lashes', '🦋 lashes'], ['dot', '• button']];
const UNLOCK_COLOURS = { col_sunset: '#e8946c', col_mint: '#5fae90', col_starlight: '#e9e3ff' };
const PALETTES = {
  hair: [...WITCH_LOOKS.hair, '#e6e8ff', '#e8b07a', '#3f3a6e', '#b8e0f0', '#9fe3c8'],
  hat: [...WITCH_LOOKS.hat, '#2b1d33', '#8e7aa8', '#d4607e'],
  cloak: [...WITCH_LOOKS.cloak, '#7fbf9a', '#3b3a78', '#ffe39b', '#fff1dc'],
  dress: [...WITCH_LOOKS.dress, '#a9c98a', '#b5674e', '#7a86c8', '#c9b0f0'],
  eyeColor: [...WITCH_LOOKS.eyes, '#7a9a4a', '#2b1d33'],
  ribbon: ['#9fe3c8', '#ffb3c7', '#ffe39b', '#c9b0f0', '#ffc3a0', '#b8e0f0'],
  color: [...BODY_COLORS, '#e6e8ff', '#fff1dc'],
};
const PART_LABEL = { hair: 'Hair', hat: 'Hat', cloak: 'Cloak', dress: 'Dress', eyeColor: 'Eyes', ribbon: 'Ribbon', color: 'Fluff' };
const FRAMES = [['polaroid', '🖼️ polaroid'], ['storybook', '📖 storybook'], ['stars', '✨ starry'], ['none', '▫️ plain']];
const FILTERS = [['none', 'natural'], ['warm', '🌅 warm'], ['dreamy', '🌸 dreamy'], ['night', '🌙 night glow'], ['mono', '🤍 soft mono']];
const FILTER_TINT = { warm: ['#ffb070', 0.22, 'soft-light'], dreamy: ['#ffc6e0', 0.28, 'screen'], night: ['#5a4aa8', 0.3, 'multiply'] };

export class Style {
  constructor(game) {
    this.g = game; game.styleSys = this;
    const d = game.save.data;
    game.arenaSkin = d.arenaSkin && this.skinUnlocked(d.arenaSkin) ? d.arenaSkin : 'moss';
    (game.panels ||= {}).style = (menu) => this.panel(menu);
    this.musicT = 1; this.photo = null; this.photoFrame = 'polaroid'; this.photoFilter = 'none'; this.caption = true;
    // snapshot hook: drawWorld finishes a frame, then we copy both canvases in the same task
    const draw = game.drawWorld.bind(game);
    game.drawWorld = (dt) => { draw(dt); if (this.snapNext) { const f = this.snapNext; this.snapNext = null; try { f(); } catch (e) { console.warn('photo', e); this.g.ui.toast('The camera hiccuped. Try again?', { icon: '📷' }); } } };
    // commands still work for typers
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (cmd === 'photo' || cmd === 'camera') { this.openPhoto(); return true; }
      if (cmd === 'style' || cmd === 'dress' || cmd === 'outfit') { game.pocketMenu?.show('style'); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
  }
  has(u) { return (this.g.save.data.unlocks || []).includes(u); }
  skinUnlocked(id) { const s = SKINS.find((x) => x.id === id); return !!s && (!s.unlock || this.has(s.unlock)); }

  // ---------- restyling ----------
  rebuild(c) {
    const w = this.g.world;
    try { c.model?.dispose(w.r.world3d); } catch { /* */ }
    c.model = new CharacterModel(c.data.look, w.r.world3d);
  }
  setLook(c, patch, { quiet = false } = {}) {
    Object.assign(c.data.look, patch);
    this.rebuild(c);
    this.g.particles.burst('sparkle', c.x, c.y, c.headHeight * 0.7, 14, { color: '#ffe39b' });
    this.g.audio.sfx('chime', { pitch: c.look.voice });
    this.g.save.data.flags.restyled = (this.g.save.data.flags.restyled || 0) + 1;
    this.g.save.markDirty?.();
    if (quiet) return;
    clearTimeout(this.reactT);
    // wait until you've finished fiddling, then they react (and maybe a friend notices)
    this.reactT = setTimeout(() => this.reactRestyle(c), 1400);
  }
  reactRestyle(c) {
    const g = this.g; if (g.scene !== 'game' || !g.world.characters.includes(c)) return;
    if (c.anim.sleeping) c.brain?.wake?.(); if (c.anim.sleeping) return;
    c.stop?.(); c.lookAt?.(...g.chat.cameraSpot(c), 2.5); c.trick ? c.trick('spin', 1, 1.2) : c.jump(0.4);
    const r = lineFor(c, 'style_new', g.chat.env(c)); if (r?.text) g.chat.say(c, r.text, r.emotion || 'happy');
    c.brain?.add('mood', 4);
    if (Date.now() - (this.lastRemember || 0) > 5 * 60 * 1000) { this.lastRemember = Date.now(); remember(c, { what: 'restyle', clause: 'you gave me a new look', kind: 'care', valence: 0.6 }); }
    const other = pick(g.world.characters.filter((o) => o !== c && !o.anim.sleeping));
    if (other && chance(0.75)) g.after(2.6, () => { if (g.scene !== 'game') return; other.lookAt?.(c.x, c.y, 2); const r2 = lineFor(other, 'style_other', { ...g.chat.env(other), otherCharacter: c.name }); if (r2?.text) g.chat.say(other, r2.text, r2.emotion); });
  }
  setSkin(id) {
    const g = this.g; if (!this.skinUnlocked(id) || g.arenaSkin === id) return;
    g.arenaSkin = id; g.save.data.arenaSkin = id; g.save.markDirty?.();
    g.particles.burst('confetti', 0, 0, 0.3, 26); g.audio.sfx('chime', { pitch: 1.1 });
    g.ui.announce(`The hollow is now ${SKINS.find((s) => s.id === id).name}`);
    const c = pick(g.world.characters.filter((x) => !x.anim.sleeping));
    if (c) g.after(1.2, () => { const r = lineFor(c, 'skin_new', g.chat.env(c)); if (r?.text) g.chat.say(c, r.text, r.emotion); });
  }
  randomise(c) {
    const look = c.data.look, patch = {};
    for (const k of this.partsFor(c)) patch[k] = pick(this.palette(k));
    patch.eyeStyle = pick(EYE_STYLES)[0];
    const accs = ACCESSORIES.filter((a) => this.has(a)); patch.acc = chance(0.7) && accs.length ? pick(accs) : null;
    if (!look.base) look.base = { ...look };
    this.setLook(c, patch);
  }
  reset(c) { const base = c.data.look.base; if (!base) return; const keep = { species: c.data.look.species, voice: c.data.look.voice }; c.data.look = { ...base, ...keep, base }; this.setLook(c, {}); }
  partsFor(c) {
    const sp = c.data.look.species || 'witch';
    if (!isHumanoid(sp)) return ['color', 'eyeColor'];
    return sp === 'witch' ? ['hair', 'hat', 'ribbon', 'cloak', 'dress', 'eyeColor'] : ['hair', 'cloak', 'dress', 'eyeColor'];
  }
  palette(k) {
    const base = PALETTES[k] || [];
    const extra = (k === 'hat' || k === 'cloak' || k === 'color') ? Object.entries(UNLOCK_COLOURS).filter(([u]) => this.has(u)).map(([, v]) => v) : [];
    return [...base, ...extra];
  }

  // ---------- panel ----------
  panel(menu) {
    const g = this.g, c = menu.target();
    if (!c) return el('p', { class: 'pm-empty' }, 'Your egg is still sleepy… tap it! 🥚');
    const look = c.data.look;
    if (!look.base) look.base = { ...look };
    const push = () => { g.chat.focusUntil = g.time + 4; g.renderer.setFocus(c.x, c.y, true); };
    push();
    const swatches = (k) => {
      const lockedCols = (k === 'hat' || k === 'cloak' || k === 'color') ? Object.entries(UNLOCK_COLOURS).filter(([u]) => !this.has(u)) : [];
      return el('div', { class: 'pm-sec' }, el('h3', {}, PART_LABEL[k]),
        el('div', { class: 'st-swatches' },
          ...this.palette(k).map((col) => el('button', { class: 'st-sw' + (look[k] === col ? ' on' : ''), style: { background: col }, 'aria-label': `${PART_LABEL[k]} colour ${col}`, 'aria-pressed': String(look[k] === col), onclick: () => { this.setLook(c, { [k]: col }); menu.render(); } })),
          ...lockedCols.map(([u, col]) => el('button', { class: 'st-sw locked', style: { background: col }, 'aria-label': `${COSMETICS[u].name} (locked)`, onclick: () => g.ui.toast(`${COSMETICS[u].icon} ${COSMETICS[u].name} unlocks with an award · 📖 Book → Awards`, { icon: '🔒' }) }, '🔒'))));
    };
    const accs = el('div', { class: 'pm-chips' },
      el('button', { class: 'pm-chip' + (!look.acc ? ' on' : ''), onclick: () => { this.setLook(c, { acc: null }); menu.render(); } }, '✖️ none'),
      ...ACCESSORIES.map((a) => { const cos = COSMETICS[a], got = this.has(a);
        return el('button', { class: 'pm-chip' + (look.acc === a ? ' on' : '') + (got ? '' : ' dim'), 'aria-label': cos.name + (got ? '' : ' (locked)'),
          onclick: () => { if (!got) { g.ui.toast(`${cos.icon} ${cos.name} unlocks with an award · 📖 Book → Awards`, { icon: '🔒' }); return; } this.setLook(c, { acc: a }); menu.render(); } }, `${got ? cos.icon : '🔒'} ${cos.name}`); }));
    const eyes = el('div', { class: 'pm-chips' }, ...EYE_STYLES.map(([k, t]) => el('button', { class: 'pm-chip' + ((look.eyeStyle || 'classic') === k ? ' on' : ''), onclick: () => { this.setLook(c, { eyeStyle: k }); menu.render(); } }, t)));
    const skins = el('div', { class: 'pm-chips' }, ...SKINS.map((s) => { const ok = this.skinUnlocked(s.id), lockName = s.unlock ? COSMETICS[s.unlock]?.name : '';
      return el('button', { class: 'pm-chip' + (g.arenaSkin === s.id ? ' on' : '') + (ok ? '' : ' dim'), 'aria-label': s.name + (ok ? '' : ' (locked)'), onclick: () => { if (!ok) { g.ui.toast(`${s.icon} ${lockName || s.name} unlocks with an award · 📖 Book → Awards`, { icon: '🔒' }); return; } this.setSkin(s.id); menu.render(); } }, `${ok ? s.icon : '🔒'} ${s.name}`); }));
    return el('div', { class: 'pm-col' },
      menu.whoPicker(),
      el('div', { class: 'pm-row' },
        el('button', { class: 'pill pill-rose pm-go', onclick: () => { menu.close(); this.openPhoto(); } }, '📷 Photo mode'),
        el('span', { class: 'pm-spacer' }),
        menu.btn('🎲 surprise me', () => { this.randomise(c); menu.render(); }), menu.btn('↩️ original look', () => { this.reset(c); menu.render(); })),
      el('div', { class: 'pm-sec' }, el('h3', {}, `Accessory for ${c.name}`), accs),
      el('div', { class: 'pm-sec' }, el('h3', {}, 'Eye style'), eyes),
      ...this.partsFor(c).map(swatches),
      el('div', { class: 'pm-sec' }, el('h3', {}, 'The hollow'), skins));
  }

  // ---------- photo mode ----------
  openPhoto() {
    const g = this.g;
    if (g.scene !== 'game' || this.photo) return;
    g.pocketMenu?.close();
    document.body.classList.add('photo-mode');
    const chips = (list, cur, set) => el('div', { class: 'pm-chips' }, ...list.map(([k, t]) => el('button', { class: 'pm-chip' + (cur() === k ? ' on' : ''), onclick: (e) => { set(k); for (const b of e.target.parentNode.children) b.classList.toggle('on', b === e.target); this.updateFrame(); } }, t)));
    const frame = el('div', { class: 'photo-frame' });
    const ui = el('div', { class: 'photo-ui', role: 'dialog', 'aria-label': 'Photo mode' },
      el('div', { class: 'photo-top' },
        el('button', { class: 'icon-btn', 'aria-label': 'Leave photo mode', onclick: () => this.closePhoto() }, '✕'),
        el('span', { class: 'photo-title' }, '📷 Photo mode'),
        el('button', { class: 'pm-chip', onclick: () => this.pose() }, '🙌 pose!')),
      el('div', { class: 'photo-bottom' },
        chips(FRAMES, () => this.photoFrame, (k) => { this.photoFrame = k; }),
        chips(FILTERS, () => this.photoFilter, (k) => { this.photoFilter = k; }),
        el('div', { class: 'pm-row photo-row' },
          el('label', { class: 'photo-cap' }, el('input', { type: 'checkbox', checked: this.caption, onchange: (e) => { this.caption = e.target.checked; this.updateFrame(); } }), ' caption'),
          el('button', { class: 'photo-shutter', 'aria-label': 'Take the photo', onclick: () => this.snap() }, el('span', {})),
          el('span', { class: 'photo-hint' }, 'drag to frame · pinch to zoom'))));
    ui.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closePhoto(); e.stopPropagation(); });
    g.ui.root.append(frame, ui);
    this.photo = { ui, frame };
    this.updateFrame();
    g.audio.sfx('open');
    this.pose();
    setTimeout(() => ui.querySelector('.photo-shutter')?.focus({ preventScroll: true }), 50);
  }
  updateFrame() { if (this.photo) this.photo.frame.className = `photo-frame f-${this.photoFrame} filt-${this.photoFilter}${this.caption ? ' cap' : ''}`; }
  closePhoto() {
    if (!this.photo) return;
    this.photo.ui.remove(); this.photo.frame.remove(); this.photo = null;
    document.body.classList.remove('photo-mode');
    this.g.audio.sfx('close');
  }
  pose() {
    const g = this.g, cs = g.world.characters.filter((c) => !c.anim.sleeping);
    cs.forEach((c, i) => g.after(i * 0.25, () => {
      c.stop?.(); c.lookAt?.(...g.chat.cameraSpot(c), 3);
      if (c.cheer && chance(0.5)) c.cheer(); else c.jump(0.4);
      if (i === 0) { const r = lineFor(c, 'photo_pose', g.chat.env(c)); if (r?.text) g.chat.say(c, r.text, r.emotion); }
    }));
  }
  caption_text() {
    const g = this.g, names = g.world.characters.map((c) => c.name);
    const who = names.length <= 1 ? (names[0] || 'the hollow') : names.length === 2 ? names.join(' & ') : names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1];
    return `${who} · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
  snap() {
    const g = this.g;
    if (this.snapNext || !this.photo) return;
    // hide our own chrome for the frame we capture
    this.photo.ui.classList.add('snapping');
    this.snapNext = () => {
      const r = g.renderer, src3 = r.canvas3d, src2 = r.canvas;
      const w = src3.width, h = src3.height;
      const shot = document.createElement('canvas'); shot.width = w; shot.height = h;
      const sx = shot.getContext('2d');
      sx.drawImage(src3, 0, 0, w, h);
      sx.drawImage(src2, 0, 0, w, h);
      this.applyFilter(sx, w, h);
      const out = this.framed(shot);
      this.finishPhoto(out);
    };
  }
  applyFilter(x, w, h) {
    const f = this.photoFilter;
    if (f === 'mono') { const img = x.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = l * 0.95 + 14; d[i + 1] = l * 0.9 + 10; d[i + 2] = l * 0.95 + 18; } x.putImageData(img, 0, 0); return; }
    const t = FILTER_TINT[f]; if (!t) return;
    x.save(); x.globalCompositeOperation = t[2]; x.globalAlpha = t[1]; x.fillStyle = t[0]; x.fillRect(0, 0, w, h); x.restore();
    if (f === 'dreamy') { const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7); gr.addColorStop(0, 'rgba(255,240,250,0)'); gr.addColorStop(1, 'rgba(255,220,240,0.35)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
  }
  framed(img) {
    const w = img.width, h = img.height, u = Math.round(Math.min(w, h) / 40);
    const kind = this.photoFrame, cap = this.caption ? this.caption_text() : '';
    let pad = [0, 0, 0, 0], bg = null;                 // top right bottom left
    if (kind === 'polaroid') { pad = [u * 2, u * 2, cap ? u * 7 : u * 4, u * 2]; bg = '#fff6ea'; }
    else if (kind === 'storybook') { pad = [u * 3, u * 3, cap ? u * 6 : u * 3, u * 3]; bg = '#3d2652'; }
    else if (kind === 'stars') { pad = [u * 2.5, u * 2.5, cap ? u * 5.5 : u * 2.5, u * 2.5]; bg = '#2a1838'; }
    const c = document.createElement('canvas'); c.width = w + pad[1] + pad[3]; c.height = h + pad[0] + pad[2];
    const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(img, pad[3], pad[0]);
    const font = (px) => `${Math.round(px)}px Fredoka, 'Baloo 2', Nunito, ui-rounded, 'Segoe UI', sans-serif`;
    if (kind === 'storybook') {
      x.strokeStyle = '#ffe39b'; x.lineWidth = u * 0.35; x.strokeRect(pad[3] - u, pad[0] - u, w + u * 2, h + u * 2);
      x.lineWidth = u * 0.15; x.strokeRect(pad[3] - u * 1.8, pad[0] - u * 1.8, w + u * 3.6, h + u * 3.6);
      for (const [cx, cy] of [[pad[3] - u, pad[0] - u], [pad[3] + w + u, pad[0] - u], [pad[3] - u, pad[0] + h + u], [pad[3] + w + u, pad[0] + h + u]]) this.star(x, cx, cy, u * 1.1, '#ffe39b');
    }
    if (kind === 'stars') { let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 70; i++) { const side = i % 4; const px = side < 2 ? rnd() * c.width : side === 2 ? rnd() * pad[3] : c.width - rnd() * pad[1]; const py = side === 0 ? rnd() * pad[0] : side === 1 ? c.height - rnd() * pad[2] : rnd() * c.height; this.star(x, px, py, u * (0.25 + rnd() * 0.6), ['#ffe39b', '#fff1dc', '#c9b0f0', '#9fe3c8'][i % 4]); } }
    if (cap) {
      const dark = kind === 'polaroid';
      x.fillStyle = dark ? '#5b3a7a' : '#fff1dc'; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (kind === 'none') { x.textAlign = 'right'; x.font = font(u * 1.4); x.fillStyle = 'rgba(255,241,220,0.9)'; x.shadowColor = 'rgba(20,6,30,0.6)'; x.shadowBlur = u * 0.6; x.fillText(`${cap} · Pocket Hollow`, c.width - u * 1.5, c.height - u * 1.5); x.shadowBlur = 0; }
      else {
        const cy = c.height - pad[2] / 2;
        x.font = font(u * 2.1); x.fillText(cap, c.width / 2, cy - u * 0.6);
        x.font = font(u * 1.1); x.globalAlpha = 0.7; x.fillText('✿ Pocket Hollow ✿', c.width / 2, cy + u * 1.6); x.globalAlpha = 1;
      }
    }
    return c;
  }
  star(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + (i / 10) * Math.PI * 2; i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
  finishPhoto(canvas) {
    const g = this.g;
    this.photo?.ui.classList.remove('snapping');
    // flash
    const flash = el('div', { class: 'photo-flash', 'aria-hidden': 'true' }); document.body.append(flash); setTimeout(() => flash.remove(), 600);
    g.audio.sfx('tap'); g.audio.sfx('chime', { pitch: 1.4 });
    // thumbnail for the gallery (small jpeg so storage stays happy)
    const tw = Math.min(640, canvas.width), th = Math.round(canvas.height * (tw / canvas.width));
    const t = document.createElement('canvas'); t.width = tw; t.height = th; t.getContext('2d').drawImage(canvas, 0, 0, tw, th);
    const when = Date.now();
    let thumb = ''; try { thumb = t.toDataURL('image/jpeg', 0.84); } catch (e) { console.warn(e); }
    if (thumb) { const list = kv.getJSON('pockethollow.photos', []); list.push({ src: thumb, when }); while (list.length > 12) list.shift(); while (!kv.setJSON('pockethollow.photos', list) && list.length > 1) list.shift(); }
    g.save.data.flags.photos = (g.save.data.flags.photos || 0) + 1;
    this.lastPhoto = { when, w: canvas.width, h: canvas.height };
    // full-size PNG download
    const fname = `pocket-hollow-${new Date(when).toISOString().slice(0, 19).replace(/[T:]/g, '-')}.png`;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      if (!this.noDownload) { const a = el('a', { href: url, download: fname }); document.body.append(a); a.click(); a.remove(); }
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }, 'image/png');
    g.ui.toast('Snap! Saved, and added to the Photo Gallery 📷', { icon: '📸' });
    for (const c of g.world.characters) if (!c.anim.sleeping) remember(c, { what: 'photo', clause: 'we took a photo together', kind: 'activity', valence: 0.6, activity: 'taking photos' });
  }

  // ---------- adaptive music ----------
  updateMusic() {
    const g = this.g, a = g.audio;
    if (g.scene !== 'game' || !a?.setAdaptive) return;
    const n = nightness(g.dayT || 0);
    // day/night tune swaps (with a little hysteresis)
    if (a.current === 'game' && n > 0.7) a.playMusic('night', 6); else if (a.current === 'night' && n < 0.4) a.playMusic('game', 6);
    const moods = g.world.characters.map((c) => c.brain?.mood || 'content');
    const has = (re) => moods.some((m) => re.test(m));
    const all = (re) => moods.length && moods.every((m) => re.test(m));
    let tempo = 1, density = 1, bright = 0.2, soft = 1, sparkle = 0, drops = 0;
    if (has(/joy|happy|excited|playful/)) { tempo += 0.06; bright = 0.7; density += 0.1; }
    if (all(/sleepy|tired/) || g.world.characters.every((c) => c.anim.sleeping)) { tempo -= 0.14; density -= 0.3; soft = 0.7; bright = 0; }
    if (has(/sad|lonely/)) { tempo -= 0.06; bright = 0; density -= 0.1; }
    if (g.weather === 'snow') sparkle = 0.8; else if (g.weather === 'petals') sparkle = 0.45; else if (g.weather === 'rain') drops = 0.8;
    if (g.weather === 'mist') { soft = Math.min(soft, 0.8); tempo -= 0.04; }
    if (g.calmMode || g.settings.calm) { tempo -= 0.08; density -= 0.15; sparkle *= 0.5; }
    tempo -= n * 0.06;
    a.setAdaptive({ tempo, density, bright, soft, sparkle, drops });
  }

  update(dt) {
    this.musicT -= dt;
    if (this.musicT <= 0) { this.musicT = 4; try { this.updateMusic(); } catch (e) { console.warn('music', e); } }
    if (this.photo && this.g.scene !== 'game') this.closePhoto();
  }
}
