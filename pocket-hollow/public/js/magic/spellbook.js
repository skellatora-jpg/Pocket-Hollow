// Phase 15: the Spellbook. A two-page book (one page at a time on phones) with a ribbon tab per school,
// a "Recently used" tab, Treasures (wands, hats, charms, familiars, cauldrons, crystal balls, brooms,
// potions, tomes) and a Witches page with mana, affinities and equipment slots.
// Locked spells show as silhouettes with a hint; page turns animate and rustle.
import { el } from '../ui.js';
import { ATTACKS, ATTACK_IDS } from './attacks.js';
import { SPELLS, SPELL, SCHOOLS, SCHOOL_IDS, EFFECTS, MODS, OBJECTS, OBJECT, RARITY_COL, bonusText, unlockText, stars } from './spells.js';

const KINDS = [['wand', '🪄 Wands'], ['hat', '🎩 Hats'], ['charm', '📿 Charms'], ['familiar', '🐾 Familiars'], ['cauldron', '🍲 Cauldrons'], ['crystal', '🔮 Crystal balls'], ['broom', '🧹 Brooms'], ['potion', '🧪 Potions'], ['tome', '📚 Tomes']];
const starRow = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

export class SpellBook {
  constructor(magic) {
    this.m = magic; this.g = magic.g;
    this.tab = 'sparkle'; this.sel = null; this.kind = 'wand'; this.detail = false;
    this.wrap = null;
  }
  get isOpen() { return !!this.wrap; }
  open(arg = '') {
    const g = this.g;
    const a = String(arg || '').toLowerCase().trim();
    if (SCHOOLS[a]) this.tab = a; else if (/treasure|object|wand|hat|shop/.test(a)) this.tab = 'treasures'; else if (/witch|friend/.test(a)) this.tab = 'witches'; else if (/battle|attack|fight/.test(a)) this.tab = 'battle'; else if (/recent/.test(a)) this.tab = 'recent';
    else if (a) { const s = SPELLS.find((x) => x.name.toLowerCase() === a || x.id === a); if (s) { this.tab = s.school; this.sel = s.id; this.detail = true; } }
    g.pocketMenu?.close();
    this.close(true);
    this.wrap = el('div', { class: 'sb-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Spellbook', onclick: (e) => { if (e.target === this.wrap) this.close(); } });
    this.wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.close(); } e.stopPropagation(); });
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) this.wrap.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    g.ui.root.append(this.wrap);
    this.modalTok = { close: () => this.close() }; g.ui.modals?.push(this.modalTok);
    g.audio.sfx('page'); g.audio.sfx('open');
    this.render(true);
    setTimeout(() => this.wrap?.querySelector('.sb-tab.on')?.focus({ preventScroll: true }), 50);
    g.save.data.flags.spellbook = (g.save.data.flags.spellbook || 0) + 1;
  }
  close(silent = false) {
    if (!this.wrap) return;
    this.wrap.remove(); this.wrap = null; const M = this.g.ui.modals; if (M) { const i = M.indexOf(this.modalTok); if (i >= 0) M.splice(i, 1); }
    if (!silent) this.g.audio.sfx('close');
  }
  refresh() { if (this.wrap && !this.busy) this.render(false); }
  go(tab) {
    if (tab === this.tab) return;
    this.tab = tab; this.sel = null; this.detail = false;
    this.g.audio.sfx('page');
    this.render(true);
  }
  pick(id) { this.sel = id; this.detail = true; this.g.audio.sfx('page'); this.render(false, true); }

  render(turn = false, turnRight = false) {
    if (!this.wrap) return;
    const tabs = [...SCHOOL_IDS.map((k) => [k, SCHOOLS[k].icon, SCHOOLS[k].name, SCHOOLS[k].col, SCHOOLS[k].shape]), ['recent', '⏱', 'Recent', '#fff1dc', '◷'], ['battle', '⚔️', 'Battle', '#ffb38a', '✦'], ['treasures', '🎒', 'Treasures', '#ffd27a', '❖'], ['witches', '🧙', 'Witches', '#e6dcff', '☺']];
    const left = el('div', { class: 'sb-page left' + (turn ? ' turn' : '') }, ...this.leftPage());
    const right = el('div', { class: 'sb-page right' + (turn || turnRight ? ' turn' : '') }, ...this.rightPage());
    const book = el('div', { class: 'sb-book' + (this.detail ? ' show-detail' : '') },
      el('div', { class: 'sb-tabs', role: 'tablist', 'aria-label': 'Spellbook sections' },
        ...tabs.map(([id, icon, name, col, shape]) => el('button', { class: 'sb-tab' + (this.tab === id ? ' on' : ''), role: 'tab', 'aria-selected': String(this.tab === id), style: `--sc:${col}`, title: name, onclick: () => this.go(id) },
          el('span', { class: 'sb-tab-shape', 'aria-hidden': 'true' }, shape), el('span', { class: 'sb-tab-ico', 'aria-hidden': 'true' }, icon), el('span', { class: 'sb-tab-lbl' }, name)))),
      el('button', { class: 'icon-btn sb-x', 'aria-label': 'Close the spellbook', onclick: () => this.close() }, '✕'),
      left, el('div', { class: 'sb-spine', 'aria-hidden': 'true' }), right);
    this.wrap.replaceChildren(book);
  }

  // ---------------------------------------------------------------- left page: lists
  leftPage() {
    const m = this.m, t = this.tab;
    if (SCHOOLS[t]) {
      const S = SCHOOLS[t], list = SPELLS.filter((s) => s.school === t), got = list.filter((s) => m.unlocked(s.id)).length;
      return [
        el('h2', { class: 'sb-h', style: `--sc:${S.col}` }, el('span', { class: 'sb-shape', 'aria-hidden': 'true' }, S.shape), ` ${S.icon} ${S.name}`),
        el('p', { class: 'sb-sub' }, `${S.desc} · ${got} of ${list.length} spells`),
        el('div', { class: 'sb-grid' }, ...list.map((s) => this.spellChip(s))),
      ];
    }
    if (t === 'battle') {
      const seen = m.M.atk || {};
      const chip = (A) => el('button', { class: 'sb-spell' + (this.sel === A.id ? ' sel' : ''), style: `--sc:${SCHOOLS[A.school].col}`, 'aria-label': A.name, onclick: () => this.pick(A.id) },
        el('span', { class: 'sb-shape', 'aria-hidden': 'true' }, A.icon), el('span', { class: 'sb-name' }, A.name), el('small', { class: 'sb-stars' }, A.support ? 'support' : A.big ? 'big spell' : `${seen[A.id] || 0} cast`));
      return [el('h2', { class: 'sb-h', style: '--sc:#ffb38a' }, '⚔️ Battle spells'),
        el('p', { class: 'sb-sub' }, 'What your friends throw at Gloomlings through the portal and in friendly arena duels. Each school has its own; a full sparkle meter unlocks the big one.'),
        el('div', { class: 'sb-grid' }, ...ATTACK_IDS.map((id) => chip(ATTACKS[id])))];
    }
    if (t === 'recent') {
      const list = m.M.recent.map((id) => SPELL[id]).filter(Boolean);
      return [el('h2', { class: 'sb-h' }, '⏱ Recently used'), el('p', { class: 'sb-sub' }, list.length ? 'The spells your friends cast most lately.' : 'Nothing cast yet. Try the Twinkle spell!'), el('div', { class: 'sb-grid' }, ...list.map((s) => this.spellChip(s)))];
    }
    if (t === 'treasures') {
      const list = OBJECTS.filter((o) => o.kind === this.kind), own = OBJECTS.filter((o) => m.owned(o.id)).length;
      return [
        el('h2', { class: 'sb-h' }, '🎒 Treasures'),
        el('p', { class: 'sb-sub' }, `Wands, hats, charms and familiars show on your friends; treasures help the whole hollow. You have ${own} of ${OBJECTS.length}. ✦ ${this.g.shards?.n ?? 0} star shards`),
        el('div', { class: 'sb-kinds' }, ...KINDS.map(([k, label]) => el('button', { class: 'pm-chip' + (k === this.kind ? ' on' : ''), onclick: () => { this.kind = k; this.sel = null; this.g.audio.sfx('page'); this.render(false, true); } }, label))),
        el('div', { class: 'sb-grid' }, ...list.map((o) => el('button', { class: 'sb-item' + (this.sel === o.id ? ' sel' : '') + (m.owned(o.id) ? ' own' : ''), style: `--rc:${RARITY_COL[o.rarity]}`, onclick: () => this.pick(o.id) },
          el('span', { class: 'sb-ico', 'aria-hidden': 'true' }, o.icon), el('span', { class: 'sb-name' }, o.name),
          el('small', {}, m.owned(o.id) ? (o.consumable ? `owned ×${m.M.objects[o.id]}` : '✓ yours') : `✦${o.price}`)))),
      ];
    }
    // witches
    const cs = m.chars();
    return [el('h2', { class: 'sb-h' }, '🧙 Your witches'), el('p', { class: 'sb-sub' }, 'Mana, focus and how each friend leans toward the six schools. Affinities grow with every cast.'),
      ...cs.map((c) => el('button', { class: 'sb-witch' + (this.sel === c.id ? ' sel' : ''), onclick: () => this.pick(c.id) }, el('b', {}, c.name), el('span', {}, ` 💧${Math.round(m.md(c).mana)} · ${m.md(c).casts} casts · ${Object.values(m.md(c).mastery).reduce((a, n) => a + stars(n), 0)}★`)))];
  }
  spellChip(s) {
    const m = this.m, open = m.unlocked(s.id) || m.chars().some((c) => m.knows(c, s.id));
    const best = Math.max(0, ...m.chars().map((c) => stars(m.md(c).mastery[s.id] || 0)));
    return el('button', { class: 'sb-spell' + (open ? '' : ' locked') + (this.sel === s.id ? ' sel' : ''), style: `--sc:${SCHOOLS[s.school].col}`, 'aria-label': open ? `${s.name}, ${best} stars` : 'Locked spell', onclick: () => this.pick(s.id) },
      el('span', { class: 'sb-shape', 'aria-hidden': 'true' }, open ? SCHOOLS[s.school].shape : '?'),
      el('span', { class: 'sb-name' }, open ? s.name : '???'),
      el('small', { class: 'sb-stars', 'aria-hidden': 'true' }, open ? starRow(best) : '🔒'));
  }

  // ---------------------------------------------------------------- right page: detail
  rightPage() {
    const back = el('button', { class: 'pm-chip sb-back', onclick: () => { this.detail = false; this.g.audio.sfx('page'); this.render(false); } }, '← back');
    if (this.tab === 'treasures' && this.sel && OBJECT[this.sel]) return [back, ...this.objectDetail(OBJECT[this.sel])];
    if (this.tab === 'witches') { const c = this.m.chars().find((x) => x.id === this.sel) || this.m.chars()[0]; return c ? [back, ...this.witchDetail(c)] : [el('p', {}, 'No witches yet.')]; }
    if (this.tab === 'battle') {
      const A = ATTACKS[this.sel];
      if (!A) return [el('div', { class: 'sb-empty' }, el('div', { class: 'sb-big', 'aria-hidden': 'true' }, '⚔️'), el('p', {}, 'Tap a battle spell to read about it, and ask a friend to show you.'))];
      const S = SCHOOLS[A.school], how = { ball: 'Thrown', arrow: 'Thrown, very fast', shards: 'Thrown as a fan of three', slice: 'Thrown, can pass through', wave: 'Rolls along the ground, hits everything in its path', tornado: 'Wanders down the line, hits everything in its path', sky: 'Lands on a marked spot after a warning', spikes: 'Bursts up under a marked spot', meteor: 'Falls on a big marked circle', heal: 'Heals a friend', shield: 'Blocks the next spell' }[A.form];
      return [back, el('div', { class: 'sb-big', 'aria-hidden': 'true' }, A.icon), el('h2', { class: 'sb-h', style: `--sc:${S.col}` }, A.name),
        el('p', { class: 'sb-sub' }, `${S.shape} ${S.name} school · ${A.support ? 'support' : A.big ? 'big spell' : 'everyday spell'}`),
        el('p', {}, A.desc), el('p', { class: 'sb-sub' }, how),
        el('button', { class: 'pill pill-mint', onclick: () => this.showAttack(A) }, '✨ Show me')];
    }
    const s = SPELL[this.sel];
    if (!s) return [el('div', { class: 'sb-empty' }, el('div', { class: 'sb-big', 'aria-hidden': 'true' }, '📖'), el('p', {}, 'Tap a spell (or a treasure) to read about it.'), el('p', { class: 'sb-sub' }, `${this.m.M.spells.length} of ${SPELLS.length} spells unlocked · ${this.m.starsEarned()} mastery stars · ${this.m.M.casts} spells cast`))];
    return [back, ...this.spellDetail(s)];
  }
  /** A friend shows the spell off: winds up and throws it at a spot on the grass in front of her. */
  showAttack(A) {
    const g = this.g, AF = g.magic?.atk; if (!AF) return;
    const c = g.world.characters.filter((x) => !x.anim.sleeping && !x.visitor).sort((a, b) => (b.data.traits?.bold || 0) - (a.data.traits?.bold || 0))[0];
    if (!c) { g.ui.toast('Everyone is asleep 🌙', { icon: '⚔️' }); return; }
    this.close();
    const k = c.facing || 1, to = { x: c.x + k * 0.3, y: c.y + 0.04, z: 0.03 };
    c.stop?.(); c.lookAt?.(to.x, to.y, 4);
    if (A.form === 'heal') { const h = AF.windup(c, A, A.wind); g.after(A.wind, () => { h.release(true); AF.heal(c); }); }
    else if (A.form === 'shield') { const h = AF.windup(c, A, A.wind); let on = true; g.after(A.wind, () => { h.release(true); AF.shield(c, () => on); }); g.after(A.wind + 2.5, () => { on = false; }); }
    else { const h = AF.windup(c, A, A.wind); g.after(A.wind, () => { h.release(true); AF.fly(A, AF.hand(c), to, { power: 1 }); }); }
    try { g.speech.say(c, A.name + '!', 'excited', { hold: 1.2 }); } catch { /* fine */ }
  }
  spellDetail(s) {
    const m = this.m, g = this.g, S = SCHOOLS[s.school], E = EFFECTS[s.effect];
    const open = m.unlocked(s.id) || m.chars().some((c) => m.knows(c, s.id));
    if (!open) {
      return [el('div', { class: 'sb-emblem locked', 'aria-hidden': 'true' }, '?'), el('h3', { class: 'sb-title' }, 'A locked spell'),
        el('p', { class: 'sb-school', style: `--sc:${S.col}` }, `${S.shape} ${S.icon} ${S.name}`),
        el('p', { class: 'sb-lore' }, `🔒 ${unlockText(s)}`),
        s.unlock.by === 'shards' ? el('button', { class: 'pill pill-mint sb-buy', onclick: () => { if (m.buySpell(s.id)) this.render(false, true); } }, `Unlock for ✦${s.unlock.price}`) : null];
    }
    const cs = m.chars();
    const target = E.on === 'char' ? (E.prank ? 'a friend (prank)' : 'a friend') : E.on === 'item' ? 'a thing nearby' : 'the hollow';
    return [
      el('div', { class: 'sb-emblem', style: `--sc:${S.col}`, 'aria-hidden': 'true' }, S.shape),
      el('h3', { class: 'sb-title' }, s.name),
      el('p', { class: 'sb-school', style: `--sc:${S.col}` }, `${S.shape} ${S.icon} ${S.name} · ${[MODS[s.mod]?.name, s.el].filter(Boolean).join(' · ')}`),
      el('div', { class: 'sb-stats' }, el('span', {}, `💧 ${s.cost} mana`), el('span', {}, `⏱ ${s.castTime.toFixed(1)}s cast`), el('span', {}, `⌛ ${s.cooldown}s rest`), el('span', {}, `🎯 ${target}`)),
      el('p', { class: 'sb-lore' }, s.lore),
      el('div', { class: 'sb-mastery' }, ...cs.map((c) => { const n = m.md(c).mastery[s.id] || 0; return el('div', { class: 'sb-mrow' }, el('span', {}, c.name), el('span', { class: 'sb-stars', 'aria-label': `${stars(n)} of 5 stars` }, starRow(stars(n))), el('small', {}, n ? `${Math.floor(n)} casts` : 'not learned yet')); })),
      el('p', { class: 'sb-sub' }, 'Cast it with:'),
      el('div', { class: 'pm-row' }, ...cs.map((c) => el('button', { class: 'pm-chip mint', disabled: m.md(c).mana < s.cost ? '' : null, onclick: () => { this.close(); const tgt = E.on === 'char' && E.prank ? cs.find((x) => x !== c) : undefined; m.cast(c, s, { from: 'player', target: tgt }); } }, `🪄 ${c.name}${m.md(c).mana < s.cost ? ' (resting)' : ''}`))),
    ];
  }
  objectDetail(o) {
    const m = this.m, cs = m.chars(), own = m.owned(o.id);
    const wearing = cs.filter((c) => o.slot && m.md(c).equip[o.slot] === o.id);
    return [
      el('div', { class: 'sb-emblem obj', style: `--sc:${o.col}`, 'aria-hidden': 'true' }, o.icon),
      el('h3', { class: 'sb-title' }, o.name),
      el('p', { class: 'sb-school', style: `--sc:${RARITY_COL[o.rarity]}` }, `${o.rarity} ${o.slot ? '· worn as a ' + o.slot : o.consumable ? '· a potion' : '· a treasure for the hollow'}`),
      el('p', { class: 'sb-lore' }, o.lore),
      el('p', { class: 'sb-bonus' }, bonusText(o)),
      !own || o.consumable ? el('button', { class: 'pill pill-mint sb-buy', onclick: () => { if (m.buyObject(o.id)) this.render(false, true); } }, `${own ? 'Buy another' : 'Buy'} for ✦${o.price}`) : el('p', { class: 'sb-sub' }, '✓ This is yours.'),
      own && o.slot ? el('p', { class: 'sb-sub' }, wearing.length ? `${wearing[0].name} is wearing it. Tap again to take it off.` : 'Who should wear it?') : null,
      own && o.slot ? el('div', { class: 'pm-row' }, ...cs.map((c) => el('button', { class: 'pm-chip' + (m.md(c).equip[o.slot] === o.id ? ' on' : ''), onclick: () => { m.equip(c, o.id); this.render(false); } }, `${m.md(c).equip[o.slot] === o.id ? '✓ ' : ''}${c.name}`))) : null,
      own && o.consumable ? el('button', { class: 'pill pill-cream', onclick: () => { m.drink(o.id); this.render(false); } }, `🧪 Share it (×${m.M.objects[o.id]})`) : null,
    ];
  }
  witchDetail(c) {
    const m = this.m, D = m.md(c), mx = m.maxMana(c);
    const top = Object.entries(D.mastery).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => SPELL[id] ? `${SPELL[id].name} ${starRow(stars(n))}` : null).filter(Boolean);
    return [
      el('h3', { class: 'sb-title' }, c.name),
      el('div', { class: 'mg-mana' }, el('span', { class: 'mg-mana-fill', style: `width:${Math.round((D.mana / mx) * 100)}%` }), el('span', { class: 'mg-mana-txt' }, `💧 ${Math.round(D.mana)} / ${Math.round(mx)} · focus ${Math.round(m.focus(c) * 100)}%`)),
      el('div', { class: 'sb-affs' }, ...SCHOOL_IDS.map((k) => el('div', { class: 'sb-aff' }, el('span', { style: `color:${SCHOOLS[k].col}`, 'aria-hidden': 'true' }, SCHOOLS[k].shape), el('span', {}, SCHOOLS[k].name), el('span', { class: 'sb-bar' }, el('i', { style: `width:${Math.round(D.aff[k] * 100)}%;background:${SCHOOLS[k].col}` })), el('small', {}, Math.round(D.aff[k] * 100))))),
      el('p', { class: 'sb-sub' }, 'Equipped:'),
      el('div', { class: 'sb-slots' }, ...['hat', 'wand', 'charm', 'familiar'].map((slot) => { const o = OBJECT[D.equip[slot]]; return el('button', { class: 'sb-slot' + (o ? ' full' : ''), onclick: () => { if (o) { m.equip(c, o.id); this.render(false); } else { this.tab = 'treasures'; this.kind = slot; this.sel = null; this.detail = false; this.g.audio.sfx('page'); this.render(true); } } }, el('span', { 'aria-hidden': 'true' }, o ? o.icon : '＋'), el('small', {}, o ? o.name : slot)); })),
      el('p', { class: 'sb-sub' }, top.length ? 'Favourite spells:' : 'No spells practised yet.'),
      ...top.map((t) => el('p', { class: 'sb-line' }, t)),
    ];
  }
}
