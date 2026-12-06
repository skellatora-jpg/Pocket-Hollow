// Glue between spawned items and everything else: /spawn /remove /clear, the reaction lines,
// memories and opinions, treasured "can i keep this one?" items, and the collection book.
import { isIngredient } from './life/potions.js';
import { ItemSystem } from './items.js';
import { resolveItem, itemMatches, norm } from './catalogue.js';
import { lineFor } from './dialogue.js';
import { remember, noteItemOpinion } from './memory.js';
import { driftTrait } from './brain.js';
import { pick, rand, chance, dist } from './util.js';

const article = (n) => (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n;

export function installItems(g) {
  const sys = new ItemSystem(g);
  g.items = sys;
  /** Spawn a catalogue item by name without the chat flow (used by the living world, e.g. snowmen). */
  sys.spawnByName = async (name, at = null) => {
    try { const r = await resolveItem(name); if (r.status !== 'ok') return null; const its = sys.spawn(r.spec, 1, at); discover(r.spec, 1); return its[0]; } catch (e) { console.warn(e); return null; }
  };
  const lastSaid = new Map();       // char id -> time of last item line
  const busy = { spawning: false };

  /** Say a reaction line, rate limited per character so a pile of apples isn't a chorus. */
  function react(c, pool, it, { force = false, gap = 6, emotion } = {}) {
    if (!c || g.scene !== 'game' || c.anim.sleeping) return null;
    const t = g.time, last = lastSaid.get(c.id) ?? -99;
    if (!force && (t - last < gap || g.speech.sayingFor(c))) return null;
    lastSaid.set(c.id, t);
    try {
      const r = lineFor(c, pool, { ...g.chat.env(c), itemName: it?.name || 'thing', noExtras: true });
      g.chat.say(c, r.text, emotion || r.emotion || null);
      noteReaction(it, pool);
      return r;
    } catch (e) { console.warn('react', e); return null; }
  }
  function noteReaction(it, pool) {
    if (!it) return;
    const book = g.save.data.discovered?.[it.key]; if (!book) return;
    const tag = pool.replace('react_', '');
    book.reactions ||= [];
    if (!book.reactions.includes(tag)) { book.reactions.push(tag); if (book.reactions.length > 8) book.reactions.shift(); }
  }
  function discover(spec, n) {
    const d = (g.save.data.discovered ||= {});
    const fresh = !d[spec.key];
    const e = (d[spec.key] ||= { name: spec.key, emoji: spec.emoji, first: Date.now(), count: 0, reactions: [] });
    e.count += n;
    g.save.data.stats.itemsSpawned = (g.save.data.stats.itemsSpawned || 0) + n;
    if (fresh && Object.keys(d).length % 10 === 0) g.ui.toast(`${Object.keys(d).length} things in your collection book 📖`);
  }

  // ---------- commands ----------
  async function spawnCmd(arg) {
    if (g.scene !== 'game') return;
    if (!arg.trim()) { g.ui.toast('Try /spawn apple, /spawn 3 red balloons, /spawn teddy bear 🌱'); return; }
    if (busy.spawning) return;
    busy.spawning = true;
    let res;
    try { res = await resolveItem(arg, { ai: g.aiAvailable && g.settings.ai !== false }); }
    catch (e) { console.warn(e); res = { status: 'empty' }; }
    finally { busy.spawning = false; }
    if (res.status === 'empty') { g.ui.toast('Spawn what? Try /spawn apple 🍎'); return; }
    if (res.status === 'ok' && g.potions && isIngredient(res.spec.name)) { g.ui.toast(`${res.spec.emoji || '🌿'} ${res.spec.name} can't be conjured: it only grows in the 🍄 grove. Forage for it!`, { icon: '🌿', ms: 4200 }); return; }
    const c = nearestAwake(0, 0) || g.world.characters[0];
    if (res.status === 'refuse') {
      g.audio.sfx('sad');
      if (c) react(c, 'react_refuse', { name: res.name }, { force: true, emotion: 'shy' });
      else g.ui.toast("That doesn't belong in the hollow 🌿");
      return;
    }
    const { spec, count } = res;
    const items = sys.spawn(spec, count);
    g.ui.announce(count > 1 ? `${count} ${spec.name}s appeared in the hollow` : `${article(spec.name)} appeared in the hollow`);
    discover(spec, count);
    try { g.onSpawned?.(items, spec); } catch (e) { console.warn(e); }
    // everyone notices; one of them says something about it
    const speaker = pick(g.world.characters.filter((ch) => !ch.anim.sleeping)) || null;
    for (const ch of g.world.characters) {
      try { ch.brain?.noticeItem(items[0]); } catch (e) { console.warn(e); }
    }
    if (speaker) g.after(rand(0.5, 0.9), () => {
      if (items[0].dead) return;
      const pool = items[0].tags.scary ? 'react_scary' : 'react_new';
      react(speaker, pool, items[0], { force: true });
      if (!items[0].tags.scary) { remember(speaker, { what: `you gave me ${article(spec.name)}`, clause: `you gave me ${article(spec.name)}`, kind: 'item', valence: 0.4, item: spec.name }); }
    });
    if (spec.source === 'guess' && !g.flags_aiHint) { g.flags_aiHint = true; }
    g.save.write();
  }
  function removeCmd(arg) {
    const q = norm(arg);
    const n = q ? sys.removeWhere((it) => itemMatches(it, q)) : (() => { const l = sys.live().filter((i) => !i.treasured); const it = l[l.length - 1]; if (it) { it.remove(); return 1; } return 0; })();
    g.ui.toast(n ? `Tidied away ${n === 1 ? 'one thing' : n + ' things'} ✨` : q ? `No ${q} here` : 'Nothing to tidy');
    if (n) g.audio.sfx('whoosh');
  }
  function clearCmd() {
    const n = sys.clear(true);
    const kept = sys.live().filter((i) => i.treasured).length;
    g.ui.toast(n ? `All tidy ✨${kept ? ` (kept ${kept} treasured)` : ''}` : 'Already tidy');
    if (n) { g.audio.sfx('whoosh'); for (const c of g.world.characters) if (n >= 6) driftTrait(c, 'messiness', -0.02, g); }
  }
  const prevCommand = g.onCommand;
  g.onCommand = (cmd, arg = '') => {
    if (cmd === 'spawn' || cmd === 'add' || cmd === 'summon' || cmd === 'make') { spawnCmd(arg); return true; }
    if (cmd === 'remove' || cmd === 'delete' || cmd === 'tidy') { removeCmd(arg); return true; }
    if (cmd === 'clear' || cmd === 'clean') { clearCmd(); return true; }
    return prevCommand ? prevCommand(cmd, arg) : false;
  };

  function nearestAwake(x, y) {
    let best = null, bd = 1e9;
    for (const c of g.world.characters) { if (c.anim.sleeping) continue; const d = dist(c.x, c.y, x, y); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  // ---------- brain hooks ----------
  g.onInspected = (c, it) => {
    if (!it || it.kind !== 'item') return;
    noteItemOpinion(c, it.name, 0.1);
    const tags = it.tags;
    // sometimes she asks to keep it
    const keepChance = (tags.shiny ? 0.3 : tags.soft ? 0.22 : 0.1) * (it.treasured ? 0 : 1) * (c.brain?.s.bond > 30 ? 1.4 : 1);
    if (chance(keepChance) && !(c.data.treasures || []).includes(it.name)) { askToKeep(c, it); return; }
    const pool = tags.shiny ? 'react_shiny' : tags.soft ? 'react_soft' : 'react_inspect';
    react(c, pool, it);
    if (tags.cold) c.setEmotion('surprised', 1); else if (tags.warm) c.setEmotion('content', 1.5);
  };
  g.onPlay = (c, it) => {
    if (!it || it.kind !== 'item') return;
    noteItemOpinion(c, it.name, 0.5);
    remember(c, { what: `we played with the ${it.name}`, clause: `we played with the ${it.name}`, kind: 'activity', valence: 0.6, activity: 'play', item: it.name });
    react(c, 'react_toy', it);
    if (sys.maybeCarry(c, it)) { c.setEmotion('proud', 1.6); g.after(0.4, () => c.brain && c.brain.state === 'play' && c.moveTo(rand(-0.5, 0.5), rand(-0.4, 0.4), 0.3)); }
    driftTrait(c, 'playfulness', 0.006, g);
  };
  g.onAte = (c, it) => {
    if (!it) return;
    noteItemOpinion(c, it.name, 0.6);
    remember(c, { what: `i ate the ${it.name} you made`, clause: `i ate the ${it.name} you made`, kind: 'item', valence: 0.6, item: it.name });
    g.after(0.3, () => react(c, 'react_food', it, { force: true }));
  };
  g.onScared = (c, it) => {
    if (!it || it.kind !== 'item') return;
    noteItemOpinion(c, it.name, -0.8);
    remember(c, { what: `a ${it.name} scared me`, clause: `${article(it.name)} scared me`, kind: 'item', valence: -0.4, item: it.name });
    react(c, 'react_scary', it, { gap: 4 });
    driftTrait(c, 'boldness', -0.004, g);
  };
  g.onItemVanished = (c, it, why) => {
    if (!c) {    // faded because of the item cap: whoever was looking at it wonders
      const watcher = g.world.characters.find((ch) => ch.brain?.target === it);
      if (watcher) react(watcher, 'react_gone', it, { gap: 8 });
      return;
    }
    if (why !== 'eaten') react(c, 'react_gone', it, { gap: 5 });
  };

  function askToKeep(c, it) {
    const r = react(c, 'react_keep', it, { force: true, emotion: 'shy' });
    if (!r) return;
    c.lookAt(...g.chat.cameraSpot(c), 3);
    // nobody says no in the hollow: if the player doesn't tidy it away soon, it's hers
    g.after(4, () => {
      if (it.dead) return;
      it.treasured = true;
      const t = (c.data.treasures ||= []);
      if (!t.includes(it.name)) { t.push(it.name); if (t.length > 20) t.shift(); }
      noteItemOpinion(c, it.name, 1);
      remember(c, { what: `you let me keep the ${it.name}`, clause: `you let me keep the ${it.name}`, kind: 'item', valence: 0.9, item: it.name });
      c.setEmotion('love', 2); c.emote('♥', '#ffb3c7');
      g.particles.burst('heart', it.x, it.y, it.z + 0.1, 4, {});
      g.ui.toast(`${c.name} is treasuring the ${it.name} ♡`);
    });
  }

  // ---------- pointer: drag & throw items ----------
  g.tryGrabItem = (px, py) => {
    if (g.scene !== 'game') return false;
    const it = sys.itemAt(px, py);
    if (!it) return false;
    hoverEl().classList.add('hidden');
    sys.startDrag(it, px, py);
    hideActions(); sys.lastPt = { x: px, y: py };
    basketEl().classList.remove('hidden'); basketEl().classList.remove('over');
    for (const c of g.world.characters) if (!c.anim.sleeping) c.lookAt(it.x, it.y, 1.5);
    return true;
  };
  g.dragItem = (px, py) => { if (!sys.drag) return false; sys.moveDrag(px, py); sys.lastPt = { x: px, y: py }; basketEl().classList.toggle('over', overBasket(px, py)); return true; };
  g.dropItem = () => {
    const inBasket = !!(sys.lastPt && overBasket(sys.lastPt.x, sys.lastPt.y));
    const res = sys.endDrag(); basketEl().classList.add('hidden'); if (!res) return false;
    if (canHover) hoverEl().classList.add('hidden');
    const { it, moved, speed } = res;
    // dropped into the basket: tidied away
    if (moved >= 6 && inBasket) { putAway(it); return true; }
    g.save.data.flags ||= {}; if (moved >= 6) g.save.data.flags.dragged = true;
    if (moved < 6) {        // a tap on an item: it wiggles and everyone looks; on touch, show its name briefly
      if (false) { const lbl = hoverEl(); const p = g.renderer.project(it.x, it.y, it.z + it.h); lbl.textContent = `${it.emoji || ''} ${it.name}${it.treasured ? ' ♡' : ''}`; lbl.style.left = p.x + 'px'; lbl.style.top = (p.y - 16) + 'px'; lbl.classList.remove('hidden'); clearTimeout(hideT); hideT = setTimeout(() => lbl.classList.add('hidden'), 1600); }
      it.bump(0, 0, 0.5); g.audio.sfx('squeak', { pitch: rand(1.1, 1.4) });
      for (const c of g.world.characters) c.brain?.attention(it.x, it.y);
      showActions(it);
      return true;
    }
    // food gently dropped on (or right next to) a friend: she eats it
    const muncher = it.tags?.edible ? nearestAwake(it.x, it.y) : null;
    if (muncher && speed < 2 && dist(muncher.x, muncher.y, it.x, it.y) < 0.17) { feedWith(muncher, it); return true; }
    // gently dropped on someone: they try it out (wear the hat, hug the teddy, play the drum…)
    const onto = nearestAwake(it.x, it.y);
    if (onto && speed < 1.2 && dist(onto.x, onto.y, it.x, it.y) < 0.12 && g.uses?.offer(onto, it)) return true;
    const watcher = nearestAwake(it.x, it.y);
    if (watcher && dist(watcher.x, watcher.y, it.x, it.y) < 0.9) {
      g.after(0.35, () => react(watcher, 'react_moved', it, { gap: speed > 1.2 ? 3 : 7 }));
      if (speed > 1.2) watcher.setEmotion('surprised', 1.2);
      if (watcher.brain && (it.tags.toy || it.tags.bouncy) && chance(0.45)) g.after(0.8, () => !it.dead && watcher.brain.considerItem(it));
    }
    return true;
  };
  g.hoverItem = (px, py) => {
    const lbl = hoverEl();
    if (g.scene !== 'game' || sys.drag || !canHover) { lbl.classList.add('hidden'); return null; }
    const it = sys.itemAt(px, py);
    if (!it) { lbl.classList.add('hidden'); return null; }
    lbl.textContent = `${it.emoji || ''} ${it.name}${it.treasured ? ' ♡' : ''}`;
    lbl.style.left = px + 'px'; lbl.style.top = (py - 34) + 'px';
    lbl.classList.remove('hidden');
    return it;
  };
  // ---- tidy away + feed ----
  function putAway(it) {
    if (!it || it.dead) return;
    if (it.wornBy || it.carriedBy) { try { g.uses?.stop?.(it.wornBy || it.carriedBy); } catch { /* fine */ } }
    it.carriedBy = null; it.wornBy = null; it.held = false;
    g.particles.burst('sparkle', it.x, it.y, (it.z || 0) + 0.04, 8, { color: it.color || '#ffe39b' });
    g.audio.sfx('pop', { pitch: 0.9 });
    it.remove();
    g.ui.announce?.(`${it.name} tidied away`);
    g.save.data.flags.tidied = (g.save.data.flags.tidied || 0) + 1;
  }
  sys.putAway = putAway;
  /** Who should eat this? The chosen friend, else the hungriest awake one on the same island. */
  function eaterFor(it) {
    const sel = g.select?.active ? g.select.c : null;
    if (sel && sel.brain) return sel;
    const list = g.world.characters.filter((c) => c.brain && !c.dead);
    return list.sort((a, b) => (b.brain.s.hunger - a.brain.s.hunger) + (dist(a.x, a.y, it.x, it.y) - dist(b.x, b.y, it.x, it.y)) * 30)[0] || null;
  }
  function feedWith(c, it) {
    if (!c?.brain || it.dead) return;
    if (c.anim.sleeping) c.brain.wake?.();
    if (c.using) g.uses?.stop?.(c);
    it.held = false;
    c.brain.set('eat', 14, it);
    c.emote?.('♥'); g.audio.sfx('pop', { pitch: 1.25 });
    g.save.data.stats.fed = (g.save.data.stats.fed || 0) + 1;
    hideActions();
  }
  sys.feedWith = feedWith;
  let acts = null, actsT = 0, actsIt = null;
  function actionsEl() {
    if (acts) return acts;
    acts = document.createElement('div'); acts.className = 'item-actions hidden';
    document.body.appendChild(acts);
    document.addEventListener('pointerdown', (e) => { if (acts && !acts.contains(e.target)) hideActions(); }, true);
    return acts;
  }
  function hideActions() { if (acts) acts.classList.add('hidden'); actsIt = null; clearTimeout(actsT); }
  function showActions(it) {
    if (g.scene !== 'game' || g.battle?.active || g.games?.busy?.()) return;
    const box = actionsEl(); box.innerHTML = ''; actsIt = it;
    const title = document.createElement('div'); title.className = 'item-actions-name'; title.textContent = `${it.emoji || ''} ${it.name}${it.treasured ? ' ♡' : ''}`; box.appendChild(title);
    const btn = (label, fn, cls = '') => { const b = document.createElement('button'); b.className = 'item-act ' + cls; b.textContent = label; b.onclick = (e) => { e.stopPropagation(); fn(); hideActions(); }; box.appendChild(b); };
    if (it.tags?.edible) { const c = eaterFor(it); if (c) btn(`🍎 Feed ${c.name}`, () => feedWith(c, it), 'mint'); }
    if (g.pantry) btn('📦 Store in pantry', () => g.pantry.store(it), 'peach');
    btn(it.treasured ? '🗑 Put away (a treasure!)' : '🗑 Put away', () => putAway(it));
    const p = g.renderer.project(it.x, it.y, (it.z || 0) + (it.h || 0.05));
    box.style.left = Math.max(80, Math.min(innerWidth - 80, p.x)) + 'px'; box.style.top = Math.max(70, p.y - 12) + 'px';
    box.classList.remove('hidden');
    clearTimeout(actsT); actsT = setTimeout(hideActions, 5000);
  }
  g.onFrameItemActions = () => { if (actsIt && (actsIt.dead || actsIt.carriedBy)) hideActions(); };
  let bask = null;
  function basketEl() {
    if (bask) return bask;
    bask = document.createElement('div'); bask.className = 'put-away-zone hidden'; bask.setAttribute('aria-hidden', 'true');
    bask.innerHTML = '<span class="paz-icon">🧺</span><span class="paz-text">drop here to put away</span>';
    document.body.appendChild(bask); return bask;
  }
  function overBasket(x, y) { const r = basketEl().getBoundingClientRect(); return r.width > 0 && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10; }

  let hov = null, hideT = 0;
  const canHover = (() => { try { return matchMedia('(hover: hover)').matches; } catch { return true; } })();
  function hoverEl() { if (!hov) { hov = document.createElement('div'); hov.className = 'item-label hidden'; document.body.appendChild(hov); } return hov; }
  return sys;
}
