// Scenarios for scripts/e2e.mjs — each phase adds to this list.
import fs from 'node:fs';
/** Play a board game on the Games Shelf table: pick(A) returns your move; friends move on their own. */
async function playBoard(page, pick, maxSteps = 120) {
  const src = pick.toString();
  for (let k = 0; k < maxSteps; k++) {
    const st = await page.evaluate((src) => { const A = window.__ph.games.active; if (!A || A.over || !A.s) return 'over'; if (A.busy || A.thinking || A.players[A.s.turn].kind !== 'you') return 'wait'; const f = eval('(' + src + ')'); A.tryMove(f(A)); return 'moved'; }, src);
    if (st === 'over') return;
    await page.waitForTimeout(st === 'wait' ? 300 : 450);
  }
  throw new Error('board game did not finish');
}

export default [
  {
    name: 'p1-arena',
    url: '/?t=0.9&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(200, 200);
      await wait(2500); await shot('night');
    },
  },
  {
    name: 'p2-menu',
    url: '/?t=0.85&weather=clear',
    async run({ page, wait, shot }) {
      await wait(600); await shot('wake');
      await page.mouse.click(300, 400);
      await wait(2800); await shot('intro-early');
      await wait(4500); await shot('intro-title');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.__ph.scene === 'menu', null, { timeout: 30000 });
      await wait(1500); await shot('menu');
      await page.hover('.menu-btn.big'); await wait(500);
      await page.click('text=Settings'); await wait(700); await shot('settings');
      await page.keyboard.press('Escape'); await wait(500);
      for (let i = 0; i < 5; i++) await page.click('.title .ltr >> nth=0', { force: true });
      await page.keyboard.type('moonbeam'); await wait(900); await shot('easter');
      await page.click('.menu-btn.big'); await wait(800); await shot('play-transition');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0, null, { timeout: 60000 }); await wait(2500); await shot('hatched');
      await page.click('.hud-menu'); await wait(2400); await shot('back-to-menu');
      await page.click('text=New Game'); await wait(700); await shot('newgame-confirm');
    },
  },
  {
    name: 'p3-brain',
    url: '/?t=0.6&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await wait(3000);
      const pos = await page.evaluate(() => { const g = window.__ph, c = g.world.characters[0]; const p = g.renderer.project(c.x, c.y, c.headHeight * 0.5); return { x: p.x, y: p.y }; });
      for (let i = 0; i < 4; i++) { await page.mouse.click(pos.x, pos.y); await wait(150); }
      await wait(300); await shot('petting');
      await page.click('.status-pill'); await wait(500); await shot('status');
      await page.click('.status-pill');
      const vp = page.viewportSize();
      await page.mouse.click(vp.width * 0.3, vp.height * 0.62); await wait(2500); await shot('attention');
      await page.evaluate(() => { const c = window.__ph.world.characters[0]; c.data.stats.energy = 10; c.brain.next(); });
      await wait(3500); await shot('sleeping');
      await page.evaluate(() => { const c = window.__ph.world.characters[0]; c.data.stats.energy = 80; c.anim.sleeping = false; c.brain.scare(c.x + 0.1, c.y); });
      await wait(600); await shot('scared');
    },
  },
  {
    name: 'p4-chat',
    url: '/?t=0.55&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await wait(3500);
      const say = async (t, w = 2600) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      await say('hi! my name is Rosa');
      await shot('chat-name');
      const r1 = await page.evaluate(() => ({ name: window.__ph.save.data.player.name, bubbles: window.__ph.speech.bubbles.map((b) => b.text) }));
      if (r1.name !== 'Rosa') throw new Error('name not remembered: ' + JSON.stringify(r1));
      await say('you are so cute');
      await say('i love strawberries');
      await say('can you dance?', 1800); await shot('chat-dance');
      await page.keyboard.press('Escape');
      await page.keyboard.press('`'); await wait(300);
      await say('tell me a joke', 2200); await shot('chat-debug');
      const dbg = await page.evaluate(() => document.querySelector('.dlg-debug').innerText);
      if (!/joke/.test(dbg)) throw new Error('debug panel missing intent');
      await page.keyboard.press('Escape'); await page.keyboard.press('`');
      await say('/help', 900); await shot('chat-help'); await page.keyboard.press('Escape'); await wait(400);
      await say('asdfgh qwerty'); await say('i am so tired today');
      const log = await page.evaluate(() => window.__ph.chat.log.map((l) => l.who + ': ' + l.text));
      console.log('      chat log:', JSON.stringify(log));
      await shot('chat-end');
    },
  },
  {
    name: 'p4b-cast',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, vp }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await wait(3000);
      const say = async (t, w = 1800) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      await say('/adopt hedgewitch'); await say('/adopt alchemist'); await say('/adopt starseer', 3500);
      const n = await page.evaluate(() => window.__ph.world.characters.map((c) => c.look.species));
      if (n.length !== 4) throw new Error('adopt failed: ' + n);
      await page.evaluate(() => document.activeElement.blur());
      await shot('cast');
      // drag the sky to orbit the camera
      const W = page.viewportSize().width, H = page.viewportSize().height;
      const y0 = Math.round(H * 0.12);
      await page.mouse.move(W * 0.7, y0); await page.mouse.down();
      for (let i = 1; i <= 12; i++) { await page.mouse.move(W * 0.7 - i * 30, y0 + i * 2); await wait(16); }
      await page.mouse.up(); await wait(900);
      const yaw = await page.evaluate(() => window.__ph.renderer.orbit.yaw);
      if (Math.abs(yaw) < 40) throw new Error('orbit drag did not rotate: ' + yaw);
      await shot('orbit');
      await page.keyboard.press('e'); await page.keyboard.press('e'); await page.keyboard.press('e'); await wait(1200);
      await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, -500); await wait(1000);
      await shot('orbit-back');
      await page.keyboard.press('r'); await wait(1200);
    },
  },
  {
    name: 'p5-memory',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot }) {
      // an old (v3) save from two days ago: migration, time away and welcome-back all get exercised
      await page.addInitScript(() => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        const day = 86400000, now = Date.now();
        localStorage.setItem('pockethollow.save', JSON.stringify({
          version: 3, created: now - 9 * day, lastSeen: now - 2 * day, introSeen: true,
          player: { name: 'Rosa', facts: [{ key: 'pet:Biscuit', type: 'pet', value: 'Biscuit', clause: 'you have a dog called Biscuit', when: now - 3 * day }] },
          characters: [{ id: 'w1', name: 'Posy', born: now - 9 * day, look: { species: 'witch', hair: '#c97b84', hat: '#5b3a7a', cloak: '#c9b0f0', dress: '#7b4f9e', eyeColor: '#e0913a', skin: '#ffe4d6', voice: 1.1 },
            stats: { mood: 80, energy: 30, hunger: 20, curiosity: 60, trust: 50, bond: 45 }, traits: { boldness: -0.12, messiness: 0, playfulness: 0.4 },
            memory: { events: [{ what: 'gift', clause: 'you gave me the rubber duck', kind: 'item', valence: 0.8, when: now - 3 * day }, { what: 'dance', clause: 'we danced in the rain', kind: 'activity', valence: 0.7, when: now - 4 * day }], summaries: [], facts: [] } }],
          stats: { itemsSpawned: 3, messages: 40, pets: 12, sessions: 4, daysPlayed: [], adopted: 0 }, discovered: {}, flags: {},
        }));
      });
      await page.goto(page.url()); await wait(500);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.scene === 'game', null, { timeout: 60000 });
      await wait(6500);
      const st = await page.evaluate(() => { const g = window.__ph; const c = g.world.characters[0]; return { v: g.save.data.version, energy: c.data.stats.energy, hunger: c.data.stats.hunger, log: g.chat.log.map((l) => l.text), mem: c.data.memory.events.length, used: c.data.memory.usedCallbacks }; });
      console.log('      after 2 days away:', JSON.stringify(st));
      if (st.v !== 4) throw new Error('save not migrated to v4');
      if (!(st.energy > 90)) throw new Error('time away did not rest her: ' + st.energy);
      if (!st.log.length) throw new Error('no welcome-back greeting');
      await shot('welcome-back');
      const say = async (t, w = 1300) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      for (let i = 0; i < 12; i++) await say(['you are so cute', 'you are amazing', 'i love your hat', 'you are really clever'][i % 4], 700);
      const tr = await page.evaluate(() => ({ b: window.__ph.world.characters[0].data.traits.boldness, log: window.__ph.world.characters[0].data.traitLog }));
      console.log('      boldness after praise:', tr.b.toFixed(3), JSON.stringify(tr.log));
      if (!(tr.b > -0.12)) throw new Error('praise did not make her bolder');
      await say('/memories', 900); await shot('memories');
      const diary = await page.evaluate(() => document.querySelector('.memory-list')?.innerText || '');
      if (!/rubber duck/.test(diary) || !/Rosa/.test(diary)) throw new Error('diary missing memories: ' + diary.slice(0, 200));
      await page.keyboard.press('Escape'); await wait(300);
      // save -> reload keeps everything
      await page.evaluate(() => window.__ph.save.write(true));
      await page.reload(); await wait(500);
      const kept = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pockethollow.save')); return { n: s.characters[0].memory.events.length, name: s.player.name, speech: (s.characters[0].speech?.recentT || []).length }; });
      console.log('      after reload:', JSON.stringify(kept));
      if (kept.name !== 'Rosa' || kept.n < 2 || kept.speech < 5) throw new Error('save did not persist memory / speech history');
    },
  },
  {
    name: 'p6-spawn',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await wait(2500);
      const say = async (t, w = 1500) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      const live = () => page.evaluate(() => window.__ph.items.live().map((i) => i.name));
      await say('/adopt alchemist', 2500);
      await say('/spawn apple', 2200);
      let names = await live();
      if (names.length !== 1 || names[0] !== 'apple') throw new Error('spawn apple failed: ' + names);
      const lines = await page.evaluate(() => window.__ph.chat.log.map((l) => l.text));
      console.log('      reaction:', lines[lines.length - 1]);
      await say('/spawn 3 red balloons'); await say('/spawn chocolate cake'); await say('/spawn teddy bear'); await say('/spawn rubber duck');
      await say('/spawn glimmerwhisk'); await say('/spawn ghost', 2500);
      names = await live();
      console.log('      items:', names.join(', '));
      if (names.length !== 9) throw new Error('expected 9 items, got ' + names.length);
      if (!names.includes('red balloon') || !names.includes('chocolate cake') || !names.includes('glimmerwhisk')) throw new Error('names wrong: ' + names);
      await page.evaluate(() => document.activeElement.blur());
      await shot('spawned');
      // a refusal: nothing appears, a gentle line instead
      await say('/spawn a knife', 1500);
      if ((await live()).length !== 9) throw new Error('refused item spawned anyway');
      // hungry character eats
      await say('/remove ghost', 600);
      await page.evaluate(() => { const g = window.__ph; for (const c of g.world.characters) { c.brain.s.hunger = 10; } const c = g.world.characters[0]; c.anim.sleeping = false; c.brain.s.hunger = 85; c.brain.next = () => c.brain.set('idle', 9); });
      await say('/spawn cookie', 400);
      await page.evaluate(() => { const g = window.__ph; const c = g.world.characters[0]; const it = g.items.live().find((i) => i.name === 'cookie'); c.brain.set('eat', 30, it); });
      await page.waitForFunction(() => !window.__ph.items.live().some((i) => i.name === 'cookie'), null, { timeout: 60000 }).catch(async (e) => { console.log('      eat debug:', await page.evaluate(() => { const c = window.__ph.world.characters[0]; return c.brain.state + ' ' + c.brain.s.hunger; })); throw e; });
      const ate = await page.evaluate(() => window.__ph.world.characters[0].data.memory.events.map((e) => e.clause).join(' | '));
      if (!/ate the cookie/.test(ate)) throw new Error('no eating memory: ' + ate);
      await page.evaluate(() => { const c = window.__ph.world.characters[0]; delete c.brain.next; });
      // drag & throw the duck
      await page.evaluate(() => { const g = window.__ph; const it = g.items.live().find((i) => i.name === 'rubber duck'); it.x = 0.12; it.y = 0.25; it.vx = it.vy = 0; for (const c of g.world.characters) { c.x = -0.4; c.y = -0.2; c.brain?.set('idle', 9); } g.speech.clear(); });
      // let the camera settle (it eases toward whoever spoke last)
      let prevP = null;
      for (let k = 0; k < 40; k++) { const q = await page.evaluate(() => { const g = window.__ph; const it = g.items.live().find((i) => i.name === 'rubber duck'); const p = g.renderer.project(it.x, it.y, 0); return [p.x, p.y]; }); if (prevP && Math.hypot(q[0] - prevP[0], q[1] - prevP[1]) < 0.5) break; prevP = q; await wait(200); }
      const pos = await page.evaluate(() => { const g = window.__ph; const it = g.items.live().find((i) => i.name === 'rubber duck'); it.vx = it.vy = 0; const p = g.renderer.project(it.x, it.y, it.z + it.h * 0.5); return { x: p.x, y: p.y, wx: it.x, wy: it.y }; });
      await page.mouse.move(pos.x, pos.y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(pos.x + i * 14, pos.y - i * 4); await wait(16); }
      const held = await page.evaluate(() => window.__ph.items.drag?.it?.name);
      if (!held) console.log('      drag debug:', JSON.stringify(pos), await page.evaluate(([x, y]) => { const g = window.__ph; const it = g.items.live().find((i) => i.name === 'rubber duck'); const el = document.elementFromPoint(x, y); return { at: g.items.itemAt(x, y)?.name, char: g.world.characterAt(x, y)?.name, el: el?.tagName + '.' + el?.className, it: [it.x, it.y, it.z, it.h, it.dead] }; }, [pos.x, pos.y]));
      await page.mouse.up(); await wait(1500);
      const moved = await page.evaluate(() => { const it = window.__ph.items.live().find((i) => i.name === 'rubber duck'); return { x: it.x, y: it.y }; });
      if (held !== 'rubber duck' || Math.hypot(moved.x - pos.wx, moved.y - pos.wy) < 0.05) throw new Error('drag failed: ' + held + ' ' + JSON.stringify(moved));
      await say('/remove balloon');
      names = await live();
      if (names.some((n) => /balloon/.test(n))) throw new Error('remove balloon failed');
      for (let i = 0; i < 5; i++) await say('/spawn 10 cookies', 300);
      await wait(1500);
      const n = (await live()).length;
      console.log('      after 50 cookies:', n);
      if (n > 40) throw new Error('item cap broken: ' + n);
      await page.evaluate(() => document.activeElement.blur());
      await shot('crowded');
      await say('/clear', 1500);
      const left = await page.evaluate(() => window.__ph.items.live().filter((i) => !i.treasured).length);
      if (left) throw new Error('/clear left ' + left);
      const book = await page.evaluate(() => ({ keys: Object.keys(window.__ph.save.data.discovered), n: window.__ph.save.data.stats.itemsSpawned }));
      console.log('      collection book:', book.keys.join(', '), '· spawned', book.n);
      if (!book.keys.includes('apple') || book.n < 50) throw new Error('collection book not updated');
    },
  },
  {
    name: 'p7-social',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await wait(2500);
      const say = async (t, w = 1500) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      await say('/adopt hedgewitch', 2000); await say('/spawn rubber duck', 1500);
      await page.evaluate(() => document.activeElement.blur());
      // the newcomer gets greeted on their own
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => Object.values(c.data.friends || {}).some((r) => r.meets > 0)), null, { timeout: 90000 }).catch(async (e) => { console.log('      social debug:', await page.evaluate(() => JSON.stringify({ log: window.__ph.social.log, convo: window.__ph.social.convo && { k: window.__ph.social.convo.kind, ph: window.__ph.social.convo.phase, t: window.__ph.social.convo.t }, cs: window.__ph.world.characters.map((c) => [c.name, c.brain.state, c.anim.sleeping, c.forcedSleep, !!window.__ph.speech.sayingFor(c)]) }))); throw e; });
      const run = async (kind) => {
        await page.evaluate(() => { for (const c of window.__ph.world.characters) { c.anim.sleeping = false; c.forcedSleep = false; c.brain.set('idle', 30); } window.__ph.speech.clear(); });
        if (kind === 'comfort') await page.evaluate(() => { window.__ph.world.characters[1].brain.s.mood = 25; });
        await page.evaluate((k) => window.__ph.social.force(k), kind);
        await page.waitForFunction(() => !window.__ph.social.convo, null, { timeout: 60000 });
        const log = await page.evaluate(() => window.__ph.chat.log.slice(-3).map((l) => l.who + ': ' + l.text));
        console.log(`      ${kind}:`, log.join(' / '));
      };
      for (const k of ['wonder', 'opinion', 'play', 'comfort']) await run(k);
      // two characters speaking at once: bubbles must not overlap
      await page.evaluate(() => { const [a, b] = window.__ph.world.characters; a.x = -0.05; b.x = 0.05; a.y = b.y = 0; window.__ph.speech.say(a, 'this is a fairly long line so the bubble is wide', 'happy'); window.__ph.speech.say(b, 'and so is this one, it is also rather wide', 'happy'); });
      await wait(1200);
      const ov = await page.evaluate(() => { const bs = window.__ph.speech.bubbles.map((b) => b._L); const [p, q] = bs; return p && q && p.bx < q.bx + q.bw && p.bx + p.bw > q.bx && p.by < q.by + q.bh && p.by + p.bh > q.by; });
      if (ov) throw new Error('speech bubbles overlap');
      await shot('two-bubbles');
      const rel = await page.evaluate(() => { const [a, b] = window.__ph.world.characters; return a.data.friends[b.id]; });
      console.log('      friendship:', JSON.stringify(rel));
      if (!rel || rel.meets < 4 || !(rel.score > 0.2)) throw new Error('friendship did not grow');
      // close friends pick up each other's quirks
      const q = await page.evaluate(() => {
        const g = window.__ph, [a, b] = g.world.characters; const r = g.relation(a, b); r.score = 0.9; r.meets = 10;
        const before = a.data.speech.quirks.slice(0, 15).join();
        for (let i = 0; i < 40; i++) g.social.maybeShareQuirk(a, b, r);
        return { changed: a.data.speech.quirks.slice(0, 15).join() !== before, caught: a.data.caughtFrom };
      });
      if (!q.changed || !q.caught?.length) throw new Error('quirk sharing failed');
      await say('/memories', 900);
      const diary = await page.evaluate(() => document.querySelector('.memory-list')?.innerText || '');
      if (!/💞/.test(diary)) throw new Error('memories missing friendship: ' + diary.slice(0, 200));
      await shot('friends-diary');
      await page.keyboard.press('Escape');
    },
  },
  {
    name: 'p8-polish',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      // a broken thing in the world must not take the game down
      const t0 = await page.evaluate(() => { const g = window.__ph; g.world.items.push({ kind: 'junk', dead: false, update() { throw new Error('test junk'); }, sync() { throw new Error('test junk'); } }); return g.time; });
      await wait(1500);
      const st = await page.evaluate(() => { const g = window.__ph; g.world.items = g.world.items.filter((i) => i.kind !== 'junk'); return { t: g.time, err: !document.getElementById('error-screen').hidden }; });
      if (st.err || !(st.t > t0)) throw new Error('game stalled or showed error screen on a recoverable error');
      // screen readers hear about spawns
      await page.evaluate(() => { const n = document.getElementById('sr-live'); window.__srLog = []; new MutationObserver(() => window.__srLog.push(n.textContent)).observe(n, { childList: true, characterData: true, subtree: true }); });
      await page.fill('.chat-input', '/spawn 2 teddy bears'); await page.press('.chat-input', 'Enter'); await wait(1500);
      const live = await page.evaluate(() => (window.__srLog || []).join(' | ') + ' | ' + document.getElementById('sr-live').textContent);
      console.log('      announced:', live);
      if (!/teddy/.test(live)) throw new Error('spawn not announced: ' + live);
      // phone: nothing sticks out sideways
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (wide > 1) throw new Error('page scrolls sideways by ' + wide + 'px');
      // reduced motion + lighter effects can be switched on without trouble
      await page.evaluate(() => { const g = window.__ph; g.settings.reducedMotion = true; g.settings.lowFx = true; g.applySettings(); });
      await page.fill('.chat-input', '/spawn 3 balloons'); await page.press('.chat-input', 'Enter'); await wait(2000);
      const cap = await page.evaluate(() => window.__ph.items.cap);
      if (cap !== 24) throw new Error('item cap not lowered with lighter effects: ' + cap);
      console.log('      fps:', await page.evaluate(() => Math.round(window.__ph.lastFps || 0)));
      await page.evaluate(() => document.activeElement.blur());
      await shot('polish');
    },
  },
  {
    name: 'p9-living',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => { const g = window.__ph; g.hints.off = true; document.querySelector('.hint')?.remove(); g.settings.hints = false; });
      // /weather fades to rain and someone remarks on it
      await page.fill('.chat-input', '/weather rain'); await page.press('.chat-input', 'Enter');
      await page.waitForFunction(() => window.__ph.weather === 'rain' && window.__ph.living.fade > 0.6, null, { timeout: 60000 });
      await page.waitForFunction(() => window.__ph.speech.bubbles?.length > 0 || document.querySelector('#sr-live')?.textContent.includes('rain'), null, { timeout: 30000 }).catch(() => {});
      // a frog hops in; a nearby witch notices it
      await page.evaluate(() => { const g = window.__ph, c = g.world.characters[0]; c.brain.set('idle', 8); c.moveTo(0, 0, 0.3); const k = g.living.forceCritter('frog'); k.x = 0.12; k.y = 0.12; });
      await page.waitForFunction(() => Object.keys(window.__ph.save.data.flags.critters || {}).length > 0, null, { timeout: 60000 });
      console.log('      critters seen:', JSON.stringify(await page.evaluate(() => window.__ph.save.data.flags.critters)));
      await page.evaluate(() => document.activeElement.blur());
      await shot('rain');
      // weather behaviour runs without trouble, every kind
      for (const w of ['snow', 'petals', 'leaves', 'mist', 'rain']) {
        await page.evaluate((w) => { const g = window.__ph; g.living.setWeather(w, { instant: true }); for (let i = 0; i < 4; i++) { g.living.behaveTimer = 0; g.living.behave(0.016); } }, w);
        await wait(400);
      }
      // snow + a snowman
      await page.evaluate(() => { const g = window.__ph; g.living.setWeather('snow', { instant: true }); g.items.spawnByName('snowman', { x: 0.2, y: 0.1 }); g.living.forceCritter('bunny'); });
      await page.waitForFunction(() => window.__ph.world.items.some((i) => /snowman/.test(i.name)), null, { timeout: 20000 });
      await wait(1500);
      await shot('snow');
      // dreams can hint at real memories
      const dream = await page.evaluate(() => { const g = window.__ph, c = g.world.characters[0]; c.data.itemOpinions = { 'rubber duck': { score: 0.9, count: 4 } }; let t = null; for (let i = 0; i < 40 && !t; i++) t = g.living.dream(c); return t; });
      console.log('      dream:', dream);
      if (!dream || !/duck/.test(dream)) throw new Error('dream did not mention a favourite: ' + dream);
      // time-of-day pool exists
      const tod = await page.evaluate(() => window.__ph.living.tod);
      console.log('      time of day:', tod);
      if (!tod) throw new Error('time-of-day not tracked');
      await page.evaluate(() => { const g = window.__ph; g.living.setWeather('leaves', { instant: true }); g.living.forceCritter('butterfly'); });
      await wait(1200);
      await shot('leaves');
    },
  },
  {
    name: 'p10-interact',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      const say = async (t) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); };
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); g.world.characters[0].brain.s.bond = 45; for (const k in g.interact.timers) g.interact.timers[k] = 9999; });
      // teach a trick until it sticks
      for (let i = 0; i < 8; i++) {
        if (await page.evaluate(() => window.__ph.world.characters[0].data.tricks?.spin?.learned)) break;
        await say('/teach spin'); await wait(2600);
      }
      const tr = await page.evaluate(() => window.__ph.world.characters[0].data.tricks?.spin);
      console.log('      spin:', JSON.stringify(tr));
      if (!tr?.learned) throw new Error('spin never learned');
      await page.waitForFunction(() => !window.__ph.world.characters[0].action, null, { timeout: 15000 });
      await say('do a spin');
      await page.waitForFunction(() => window.__ph.world.characters[0].action?.type === 'trick' && window.__ph.world.characters[0].data.tricks.spin.shown >= 1, null, { timeout: 15000 }).catch(() => { throw new Error('"do a spin" did not perform'); });
      await say('good job!'); await wait(600);
      // a word
      await say('/teach word wibble'); await wait(600);
      if (!(await page.evaluate(() => window.__ph.world.characters[0].data.words?.includes('wibble')))) throw new Error('word not learned');
      // recipes: a known one and a mash-up
      await say('/combine snowball + carrot');
      await page.waitForFunction(() => window.__ph.world.items.some((i) => /snowman/.test(i.name)), null, { timeout: 20000 });
      await say('/combine apple and balloon');
      await page.waitForFunction(() => Object.keys(window.__ph.save.data.recipes || {}).length >= 2, null, { timeout: 20000 });
      console.log('      recipes:', await page.evaluate(() => Object.values(window.__ph.save.data.recipes).map((r) => r.name).join(', ')));
      // a gift goes to the nest and is saved
      await say('/give flower');
      await page.waitForFunction(() => (window.__ph.save.data.nest || []).some((n) => /flower/.test(n.spec.name)), null, { timeout: 30000 });
      // a question gets answered and remembered
      await page.evaluate(() => document.activeElement.blur());
      await page.evaluate(() => { const g = window.__ph; g.chat.lastMsgAt = 0; g.chatFocused = false; g.speech.clear(); g.interact.askQuestion(); });
      const q = await page.evaluate(() => window.__ph.interact.pendingQ?.q.key);
      console.log('      asked:', q);
      if (!q) throw new Error('no question asked');
      await say('blue'); await wait(800);
      const fact = await page.evaluate(() => window.__ph.save.data.player.facts.find((f) => f.type.startsWith('q_')));
      console.log('      fact:', fact?.clause);
      if (!fact) throw new Error('answer not remembered');
      // a wish comes true
      await page.evaluate(() => { const g = window.__ph, c = g.world.characters[0]; c.brain.set('idle', 5); g.speech.clear(); g.interact.request = null; g.interact.makeRequest(); });
      const want = await page.evaluate(() => window.__ph.interact.request?.name);
      console.log('      wish:', want);
      if (!want) throw new Error('no request made');
      await say('/spawn ' + want);
      await page.waitForFunction(() => (window.__ph.save.data.flags.wishes || 0) >= 1, null, { timeout: 30000 });
      await wait(1500);
      await page.evaluate(() => document.activeElement.blur());
      await shot('nest');
      await say('/recipes'); await wait(700);
      await shot('recipes');
      await page.keyboard.press('Escape');
    },
  },
  {
    name: 'p10b-uses',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      const say = async (t) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); };
      const C = (fn) => page.evaluate(fn);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; });
      // questions about them get a fitting answer
      await say("what's your favourite colour?");
      await page.waitForFunction(() => window.__ph.chat.log.some((l) => /colou?r|mint|plum|yellow|peach|green|lilac|silver|pink|blue|gold|coral|lavender|red|brown/.test(l.text || l[1] || '') && !/^you/.test(l.who || l[0] || '')), null, { timeout: 20000 });
      console.log('      colour:', await C(() => JSON.stringify(window.__ph.chat.log.slice(-1))));
      await say('how old are you?'); await wait(1200);
      await say('/spawn crown'); await say('/spawn drum'); await say('/spawn chair'); await say('/spawn present');
      await page.waitForFunction(() => window.__ph.items.live().length >= 4, null, { timeout: 20000 });
      await C(() => { const g = window.__ph; for (const it of g.items.live()) { it.vx = it.vy = 0; } g.items.live().find((i) => i.name === 'crown').x = 0.1; });
      // asked to wear something
      await say('wear the crown');
      await page.waitForFunction(() => window.__ph.items.live().some((i) => i.name === 'crown' && i.wornBy), null, { timeout: 40000 });
      await wait(800);
      await page.evaluate(() => document.activeElement.blur());
      await shot('crown');
      // play an instrument
      const u0 = await C(() => window.__ph.save.data.flags.uses || 0);
      await say('/use drum');
      await page.waitForFunction((u0) => (window.__ph.save.data.flags.uses || 0) > u0 && window.__ph.world.characters[0].using?.u.kind === 'music', u0, { timeout: 40000 });
      await wait(1500);
      await shot('drum');
      // sit on a chair
      await say('sit on the chair');
      await page.waitForFunction(() => { const c = window.__ph.world.characters[0]; return c.using?.u.kind === 'sit' && c.using.phase === 'use' && c.ground > 0; }, null, { timeout: 40000 });
      // open a present: it's replaced by a surprise
      await say('open the present');
      await page.waitForFunction(() => !window.__ph.items.live().some((i) => i.name === 'present'), null, { timeout: 40000 });
      console.log('      items now:', await C(() => window.__ph.items.live().map((i) => i.name).join(', ')));
      // grabbing the worn crown takes it off cleanly
      await C(() => { const g = window.__ph, it = g.items.live().find((i) => i.name === 'crown'); if (it) { g.items.startDrag(it, 0, 0); g.items.endDrag(); } });
      if (await C(() => window.__ph.items.live().some((i) => i.wornBy))) throw new Error('crown still worn after grabbing');
    },
  },
  {
    name: 'p11-menu',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; });
      // toolbar is there
      if (await page.locator('.pm-btn').count() < 8) throw new Error('menu buttons missing');
      // spawn panel: browse food and tap an apple
      await page.click('.pm-btn[data-tab="spawn"]');
      await page.waitForSelector('.pm-sheet:not(.hidden) .pm-item');
      await page.click('.pm-chip:has-text("food")');
      await shot('spawn');
      await page.locator('.pm-item[title="apple"]').click();
      await page.waitForFunction(() => window.__ph.items.live().some((i) => i.name === 'apple'), null, { timeout: 30000 });
      // custom text spawns too
      if (!(await page.locator('.pm-sheet').isVisible())) await page.click('.pm-btn[data-tab="spawn"]');
      await page.fill('.pm-sheet .pm-input', 'teddy bear');
      await page.press('.pm-sheet .pm-input', 'Enter');
      await page.waitForFunction(() => window.__ph.items.live().some((i) => /teddy/.test(i.name)), null, { timeout: 30000 });
      // do panel: dance + weather
      if (await page.locator('.pm-sheet').isVisible()) await page.click('.pm-x');
      await page.click('.pm-btn[data-tab="do"]');
      await shot('do');
      await page.click('.pm-chip:has-text("snow")');
      await page.waitForFunction(() => window.__ph.weather === 'snow', null, { timeout: 10000 });
      // mix panel
      await page.click('.pm-btn[data-tab="mix"]');
      const inputs = page.locator('.pm-sheet .pm-input');
      await inputs.nth(0).fill('snowball'); await inputs.nth(1).fill('carrot');
      await shot('mix');
      await page.click('.pm-go');
      await page.waitForFunction(() => Object.keys(window.__ph.save.data.recipes || {}).length > 0, null, { timeout: 30000 });
      // quests: force a picnic wish and grant it
      await wait(1500);
      await C(() => { const g = window.__ph; g.speech.clear(); g.save.data.quests.active = null; for (const c of g.world.characters) { g.uses.stop(c); c.anim.sleeping = false; } g.goals.offerQuest('picnic'); });
      if (!(await C(() => window.__ph.save.data.quests.active?.id === 'picnic'))) throw new Error('quest not offered');
      await page.click('.pm-btn[data-tab="book"]');
      await page.waitForSelector('.pm-card.quest');
      await shot('quest');
      await C(() => { window.__ph.chat.command('/spawn 3 cookies'); });
      await page.waitForFunction(() => !window.__ph.save.data.quests.active && window.__ph.save.data.quests.done >= 1, null, { timeout: 30000 });
      // diary, collection, achievements
      await page.click('.pm-btn[data-tab="book"]').catch(() => {});
      if (!(await page.locator('.pm-sheet').isVisible())) await page.click('.pm-btn[data-tab="book"]');
      await page.click('.pm-chip:has-text("Diary")');
      await page.waitForSelector('.pm-diary');
      console.log('      diary:', await page.locator('.pm-diary').first().textContent());
      await shot('diary');
      await page.click('.pm-chip:has-text("Collection")');
      await page.waitForSelector('.pm-dex-i:not(.unknown)');
      await shot('collection');
      await page.click('.pm-chip:has-text("Awards")');
      await page.waitForFunction(() => Object.keys(window.__ph.save.data.achievements || {}).length >= 2, null, { timeout: 15000 });
      await shot('awards');
      console.log('      achievements:', await C(() => Object.keys(window.__ph.save.data.achievements).join(', ')));
      // locked tabs just toast
      await page.click('.pm-btn[data-tab="shop"]');
      await page.keyboard.press('Escape');
    },
  },
  {
    name: 'p12-style',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, view, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999;
        g.save.data.unlocks.push('acc_flowercrown', 'acc_heartglasses', 'skin_snowy', 'skin_candy', 'col_sunset'); g.styleSys.noDownload = true; });
      await C(() => window.__ph.chat.command('/adopt hedgewitch'));
      await page.waitForFunction(() => window.__ph.world.characters.length === 2, null, { timeout: 20000 });
      await wait(2500);
      // style panel is unlocked now
      await page.click('.pm-btn[data-tab="style"]');
      await page.waitForSelector('.pm-sheet .st-sw');
      await page.click('.pm-chip:has-text("Flower crown")');
      await page.waitForFunction(() => window.__ph.world.characters[0].data.look.acc === 'acc_flowercrown');
      await page.click('.pm-chip:has-text("starry")');
      await page.locator('.st-sw').nth(3).click();
      await page.waitForFunction(() => window.__ph.world.characters[0].data.look.eyeStyle === 'starry');
      await shot('panel');
      // a locked accessory only explains itself
      await page.click('.pm-chip:has-text("Moon pin")');
      if (await C(() => window.__ph.world.characters[0].data.look.acc) !== 'acc_flowercrown') throw new Error('locked accessory applied');
      // second friend: heart glasses
      await page.selectOption('.pm-sheet select', { index: 1 });
      await page.click('.pm-chip:has-text("Heart glasses")');
      await page.waitForFunction(() => window.__ph.world.characters[1].data.look.acc === 'acc_heartglasses');
      // hollow style
      await page.click('.pm-chip:has-text("Snowy hill")');
      await page.waitForFunction(() => window.__ph.arenaSkin === 'snow' && window.__ph.save.data.arenaSkin === 'snow');
      await page.click('.pm-x');
      await wait(2500);
      await shot('snowy');
      // saved looks survive a reload of the model
      if (!(await C(() => !!window.__ph.world.characters[0].model.accGroup))) throw new Error('accessory not on model');
      // photo mode
      await page.click('.hud-photo');
      await page.waitForSelector('.photo-ui');
      await page.click('.photo-ui .pm-chip:has-text("storybook")');
      await wait(800);
      await shot('photo-mode');
      const n0 = await C(() => (JSON.parse(localStorage.getItem('pockethollow.photos') || '[]')).length);
      await page.click('.photo-shutter');
      await page.waitForFunction((n0) => (JSON.parse(localStorage.getItem('pockethollow.photos') || '[]')).length > n0, n0, { timeout: 20000 });
      const src = await C(() => { const l = JSON.parse(localStorage.getItem('pockethollow.photos')); return l[l.length - 1].src; });
      fs.writeFileSync(`shots/p12-style-${view}-photo.jpg`, Buffer.from(src.split(',')[1], 'base64'));
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('.photo-ui'));
      // adaptive music follows the weather
      await C(() => { const g = window.__ph; g.living.setWeather('rain', { instant: true }); g.styleSys.musicT = 0; });
      await wait(600);
      const ad = await C(() => window.__ph.audio.adapt);
      console.log('      adapt:', JSON.stringify(ad));
      if (!ad || !(ad.drops > 0)) throw new Error('music did not adapt to rain');
      await page.waitForFunction(() => window.__ph.save.data.achievements.photo && window.__ph.save.data.achievements.stylist, null, { timeout: 10000 });
    },
  },
  {
    name: 'p12b-home',
    url: '/?t=0.62&weather=clear&nointro',
    async run({ page, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const clickWorld = async (x, y, z = 0) => { const p = await C(([x, y, z]) => window.__ph.renderer.project(x, y, z), [x, y, z]); await page.mouse.click(p.x, p.y); };
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.styleSys.noDownload = true; if (g.isles) g.isles.autoT = 9999; if (g.hobbies) g.hobbies.nextT = 9999; if (g.games) g.games.inviteT = 9999; const L = g.life; if (L) L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; if (g.progress) g.progress.storyT = g.progress.roomT = 9999; if (g.visitors) g.visitors.checkT = 9999; });
      await page.waitForSelector('.shard-pill');
      // the shop starts with the bridge
      await C(() => window.__ph.shards.add(200, 'test'));
      await page.click('.pm-btn[data-tab="shop"]');
      await page.waitForSelector('.shop-bridge');
      await shot('shop-bridge');
      await page.click('.shop-bridge .pill');
      await page.waitForFunction(() => window.__ph.save.data.home.bridge && window.__ph.home.visiting, null, { timeout: 15000 });
      // friends cross the bridge
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => Math.hypot(c.x + 1.25, c.y + 2.3) < 0.95), null, { timeout: 60000 });
      await wait(2500);
      await shot('home');
      const H = -1.25, V = -2.3;   // island centre; cottage room x -1.69..-0.81, y -2.92..-2.28, door at x -1.25
      const buyAt = async (name, x, y) => {
        const n = await C(() => window.__ph.save.data.home.placed.length);
        await page.click('.pm-btn[data-tab="shop"]');
        const tab = await C((nm) => window.__ph.home.constructor && (window.__ph.home.d && ['Cozy bed', 'Squishy sofa', 'Bookshelf', 'Fireplace', 'Armchair'].includes(nm)), name);
        await page.click(tab ? '.pm-chip:has-text("Furniture")' : '.pm-chip:has-text("Garden")');
        await page.click(`.shop-card:has-text("${name}") .pm-chip`);
        await page.waitForSelector('.place-banner:not(.hidden)');
        await wait(2200);    // let the camera settle
        await clickWorld(x, y);
        const ok = await page.waitForFunction((n) => window.__ph.save.data.home.placed.length === n + 1, n, { timeout: 5000 }).then(() => true, () => false);
        if (!ok) {
          console.log('      retry', name, await C(([x, y]) => { const g = window.__ph, h = g.home, p = g.renderer.project(x, y, 0), u = g.renderer.unproject(p.x, p.y); const m = h.decorMeshes; return JSON.stringify({ u, why: h.canPlace(u.x, u.y, { r: 0.085, where: 'in', wall: true }), near: m.map((q) => [q.rec.id, q.rec.x, q.rec.y, +q.def.r.toFixed(3)]), placing: h.placing }); }, [x, y]));
          await wait(1500); await clickWorld(x, y);
          await page.waitForFunction((n) => window.__ph.save.data.home.placed.length === n + 1, n, { timeout: 8000 });
        }
      };
      await buyAt('Fountain', H - 0.4, V + 0.55);
      await buyAt('Garden plot', H - 0.15, V + 0.75);   // front of the garden: clear of the fountain and of the phone HUD
      await buyAt('Lamp post', H + 0.3, V + 0.38);
      await buyAt('Garden bench', H + 0.68, V + 0.1);
      await buyAt('Blossom tree', H + 0.62, V - 0.5);
      // paint + extras
      await page.click('.pm-btn[data-tab="shop"]');
      await page.click('.pm-chip:has-text("Cottage")');
      await page.locator('.pm-sec:has-text("Outside walls") .st-sw').nth(4).click();
      await page.click('.pm-chip:has-text("Window boxes")');
      await page.click('.pm-chip:has-text("Fairy lights")');
      if (await page.locator('.pm-sheet').isVisible()) await page.click('.pm-x');
      await C(() => window.__ph.home.setInside(false));
      await wait(2500);
      await shot('decorated');
      // furniture inside the cottage (the roof lifts off)
      await buyAt('Cozy bed', H - 0.3, V - 0.5);
      await buyAt('Squishy sofa', H + 0.15, V - 0.35);
      await buyAt('Bookshelf', H + 0.3, V - 0.55);
      await buyAt('Armchair', H - 0.3, V - 0.2);
      const inside = await C(() => window.__ph.save.data.home.placed.slice(-4).map((r) => window.__ph.home.decorMeshes.find((m) => m.rec === r)?.indoor));
      if (inside.some((x) => !x)) throw new Error('furniture not indoors: ' + inside);
      // friends walk in through the door and use the furniture
      await C(() => { const h = window.__ph.home; for (const c of window.__ph.world.characters) { const m = h.decorMeshes.find((m) => m.rec.id === 'sofa'); h.goUse(c, m, true); } });
      const sat = await page.waitForFunction(() => [...window.__ph.home.sitters.keys()].length >= 1, null, { timeout: 40000 }).then(() => true, () => false);
      if (!sat) { console.log('      stuck:', await C(() => JSON.stringify(window.__ph.world.characters.map((c) => ({ x: +c.x.toFixed(3), y: +c.y.toFixed(3), st: c.brain?.state, route: c.route, target: c.target, head: window.__ph.home.heading.get(c) ? { t: window.__ph.home.heading.get(c).t, id: window.__ph.home.heading.get(c).m.rec.id } : null, using: !!c.using, sleeping: c.anim.sleeping }))))); throw new Error('nobody sat down'); }
      await wait(1500);
      await shot('inside');
      console.log('      sitting:', await C(() => [...window.__ph.home.sitters.values()].map((s) => s.m.rec.id).join(',')));
      if (await page.locator('.pm-sheet').isVisible()) await page.click('.pm-x');
      await page.click('.hud-inside');
      await wait(1500);
      // ripen and harvest the plot
      await C(() => { const r = window.__ph.save.data.home.placed.find((p) => p.id === 'plot'); r.plant.t0 = Date.now() - 13 * 60 * 1000; });
      await wait(1500);
      const plot = await C(() => window.__ph.save.data.home.placed.find((p) => p.id === 'plot'));
      await clickWorld(plot.x, plot.y, 0.04);
      await page.waitForFunction(() => (window.__ph.save.data.flags.harvests || 0) >= 1, null, { timeout: 8000 });
      // a friend wanders over and tends the plot on her own (forced to happen now)
      await C(() => { const g = window.__ph; for (const c of g.world.characters) { c.brain?.set('idle', 5); } g.home.tendT = 0; });
      await page.waitForFunction(() => !!window.__ph.home.tend, null, { timeout: 15000 });
      const tender = await C(() => window.__ph.home.tend.c.name);
      await page.waitForFunction(() => window.__ph.home.tend?.at, null, { timeout: 40000 });
      await wait(1200); await shot('garden-tend');
      await page.waitForFunction(() => (window.__ph.save.data.flags.tended || 0) >= 1, null, { timeout: 15000 });
      console.log(`   · ${tender} tended the garden`);
      // back to the hollow; a falling star to catch
      await page.click('.hud-home');
      await page.waitForFunction(() => !window.__ph.home.visiting);
      await page.waitForFunction(() => window.__ph.world.characters.every((c) => Math.hypot(c.x, c.y) < 0.9), null, { timeout: 40000 }).catch(() => {});
      await wait(2500);
      const n0 = await C(() => window.__ph.shards.n);
      await C(() => window.__ph.shards.spawnFalling({ at: { x: 0.25, y: 0.35 }, instant: true, kind: 'rose' }));
      await wait(500);
      await shot('falling');
      await clickWorld(0.25, 0.35, 0.08);
      await page.waitForFunction((n0) => window.__ph.shards.n >= n0 + 3, n0, { timeout: 8000 });
      console.log('      shards:', await C(() => JSON.stringify(window.__ph.save.data.shards)), 'placed:', await C(() => window.__ph.save.data.home.placed.map((p) => p.id).join(',')));
      // the save survives a reload
      await C(() => window.__ph.save.write(true));
      await page.reload(); await wait(1500);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.scene === 'game' && window.__ph.home && window.__ph.home.decorMeshes.length === 9, null, { timeout: 60000 });
    },
  },
  {
    name: 'p13-depth',
    views: process.env.P13_VIEWS ? process.env.P13_VIEWS.split(',') : undefined,
    url: '/?t=0.85&weather=clear&nointro',
    async run({ page, view, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; });
      await C(() => window.__ph.chat.command('/adopt alchemist'));
      await page.waitForFunction(() => window.__ph.world.characters.length === 2, null, { timeout: 20000 });
      await wait(2500);
      // a friendly contest, then a crush moment
      await C(() => window.__ph.social.force('challenge'));
      await page.waitForFunction(() => !window.__ph.social.convo, null, { timeout: 25000 }).catch(async () => { throw new Error('convo stuck ' + JSON.stringify(await C(() => { const s = window.__ph.social, cv = s.convo; return { log: s.log, kind: cv?.kind, phase: cv?.phase, t: cv?.t, line: cv?.line, st: window.__ph.world.characters.map((c) => [c.name, c.brain.state, c.anim.sleeping]) }; }))); });
      await C(() => window.__ph.social.force('crush'));
      await wait(1500); await shot('crush');
      await page.waitForFunction(() => !window.__ph.social.convo, null, { timeout: 25000 }).catch(async () => { throw new Error('convo stuck ' + JSON.stringify(await C(() => { const s = window.__ph.social, cv = s.convo; return { log: s.log, kind: cv?.kind, phase: cv?.phase, t: cv?.t, line: cv?.line, st: window.__ph.world.characters.map((c) => [c.name, c.brain.state, c.anim.sleeping]) }; }))); });
      // rare events on demand
      await C(() => window.__ph.chat.command('/event meteor'));
      await wait(2500); await shot('meteors');
      await C(() => window.__ph.chat.command('/event traveller'));
      await page.waitForFunction(() => !!window.__ph.depth.trav, null, { timeout: 10000 });
      await wait(5000); await shot('traveller');
      await page.waitForFunction(() => (window.__ph.save.data.depth.travellers || 0) >= 1);
      await C(() => window.__ph.chat.command('/event egg'));
      await page.waitForFunction(() => !!window.__ph.save.data.depth.egg);
      await wait(1200); await shot('egg');
      await C(() => window.__ph.chat.command('/event hatch'));
      await page.waitForFunction(() => window.__ph.world.characters.length === 3 && !window.__ph.save.data.depth.egg, null, { timeout: 20000 });
      // friends page in the book
      await page.click('.pm-btn[data-tab="book"]');
      await page.click('.pm-chip:has-text("Friends")');
      await page.waitForSelector('.fr-card');
      await shot('friends');
      // minigames: the Games tab is unlocked
      await page.click('.pm-btn[data-tab="games"]');
      await page.waitForSelector('.gm-box');
      await shot('games-panel');
      const before = await C(() => window.__ph.shards.n);
      await page.click('.gm-box:has-text("Star Catch") button.mint');
      await page.waitForSelector('.mg-canvas');
      const box = await page.locator('.mg-canvas').boundingBox();
      for (let i = 0; i < 28; i++) { await page.mouse.move(box.x + box.width * (0.2 + (i % 5) * 0.15), box.y + box.height * 0.8); await wait(250); }
      await shot('starcatch');
      await page.click('.mg-x');
      await page.waitForFunction(() => !document.querySelector('.mg-layer') && !window.__ph.minigames.active);
      // memory cards (now on the Games Shelf table): play it through by peeking at the deck
      await C(() => window.__ph.chat.command('/play memory'));
      await page.waitForSelector('.gm-table canvas');
      await page.click('.gm-how button').catch(() => {});
      await wait(600); await shot('memory');
      await playBoard(page, (A) => { const s = A.s; const open = A.legal(); if (s.open.length === 1) { const f = s.deck[s.open[0]]; return open.find((i) => s.deck[i] === f) ?? open[0]; } for (const a of open) { const b = open.find((x) => x !== a && s.deck[x] === s.deck[a]); if (b != null) return a; } return open[0]; });
      await page.click('.gm-bar button:has-text("Done")');
      // hide and seek in the hollow
      await wait(2000);
      await C(() => window.__ph.chat.command('/play hide'));
      await page.waitForFunction(() => window.__ph.minigames.active?.phase === 'seek', null, { timeout: 15000 });
      await wait(800); await shot('hide');
      await C(() => { const m = window.__ph.minigames; for (const h of [...m.active.hiders]) m.foundHider(h); });
      await page.waitForFunction(() => !window.__ph.minigames.active, null, { timeout: 10000 });
      await page.waitForFunction(() => window.__ph.world.characters.every((c) => c.model.root.visible));
      const g = await C(() => ({ played: window.__ph.save.data.games.played, by: window.__ph.save.data.games.byGame, shards: window.__ph.shards.n }));
      if (g.played < 3) throw new Error('games not recorded ' + JSON.stringify(g));
      await wait(1500);
      if ((await C(() => window.__ph.shards.n)) <= before) throw new Error('no shards from games');
      await shot('after');
    },
  },
  {
    name: 'p14-games',
    url: '/?t=0.45&weather=clear&nointro',
    views: process.env.P14_VIEWS ? process.env.P14_VIEWS.split(',') : undefined,
    async run({ page, view, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log('   ·', view, m);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.games.inviteT = 9999; g.games.nightT = 9999; g.depth && (g.depth.evT = 9999); g.social.t = 9999; });
      await C(() => window.__ph.chat.command('/adopt starseer'));
      await page.waitForFunction(() => window.__ph.world.characters.length === 2, null, { timeout: 20000 });
      await wait(2500);
      await C(() => { for (const c of window.__ph.world.characters) { c.brain.s.energy = 90; c.brain.wake?.(); } window.__ph.social.t = 9999; if (window.__ph.social.convo) window.__ph.social.end(true); });
      const startShards = await C(() => window.__ph.shards.n);
      const done = async () => { await page.waitForSelector('.gm-bar button:has-text("Done")', { timeout: 60000 }); await page.click('.gm-bar button:has-text("Done")'); await page.waitForFunction(() => !document.querySelector('.gm-table')); };
      const how = async () => { await page.click('.gm-how button', { timeout: 3000 }).catch(() => {}); };
      // shelf
      await page.click('.pm-btn[data-tab="games"]');
      await page.waitForSelector('.gm-box');
      if ((await page.locator('.gm-box').count()) < 18) throw new Error('shelf is missing games');
      await shot('shelf');
      // tic-tac-toe from the shelf button
      await page.click('.gm-box:has-text("Tic-tac-toe") button.mint');
      await page.waitForSelector('.gm-how'); await shot('how'); await how();
      await playBoard(page, (A) => { const l = A.legal(); return l.includes(4) ? 4 : l[0]; });
      await wait(400); await shot('ttt-end');
      await done(); log('tic-tac-toe ok');
      // connect 4, watch mode at full speed
      await C(() => { window.__ph.games.speed = 3; window.__ph.chat.command('/play connect4 watch'); });
      await page.waitForSelector('.gm-table canvas'); await wait(2500); await shot('c4-watch');
      await page.waitForSelector('.gm-bar button:has-text("Done")', { timeout: 120000 }); await done(); log('connect 4 watch ok');
      // checkers, teach mode: the hint ring shows, take a few turns, then stop
      await C(() => { window.__ph.games.speed = 1; window.__ph.chat.command('/play checkers teach'); });
      await page.waitForSelector('.gm-table canvas'); await how();
      await playBoard(page, (A) => A.legal()[0], 4).catch(() => {});
      await wait(800); await shot('checkers-teach');
      await page.click('.gm-table .mg-x'); await page.waitForFunction(() => !document.querySelector('.gm-table')); log('checkers ok');
      // dots and boxes: play it through
      await C(() => window.__ph.chat.command('/play dots'));
      await page.waitForSelector('.gm-table canvas'); await how();
      await playBoard(page, (A) => { const l = A.legal(); return l[Math.floor(l.length / 2)]; }, 60);
      await shot('dots-end'); await done(); log('dots ok');
      // rock paper scissors
      await C(() => window.__ph.chat.command('/play rps'));
      await page.waitForSelector('.gm-big'); await how();
      for (let k = 0; k < 14 && await page.locator('.gm-big:not([disabled])').count(); k++) { await page.locator('.gm-big').nth(k % 3).click().catch(() => {}); await wait(2300); if (k === 1) await shot('rps'); }
      await done(); log('rps ok');
      // petal guess: guess the word's letters
      await C(() => window.__ph.chat.command('/play hangman'));
      await page.waitForSelector('.gm-key'); await how();
      await wait(500); await page.keyboard.press('e'); await page.keyboard.press('q'); await wait(400); await shot('hangman');
      const word = await C(() => [...document.querySelectorAll('.gm-key')].length && window.__ph.games.table && null);
      void word;
      for (const l of 'aeioustrnlcdpmhgbfywkvxzj') { if (!(await page.locator('.gm-table').count())) break; if (await page.locator('.gm-bar button:has-text("Done")').count()) break; await page.locator(`.gm-key[data-l="${l}"]`).click({ timeout: 2000 }).catch(() => {}); await wait(120); }
      await done(); log('petal guess ok');
      // echo song: watch the friends play it
      await C(() => { window.__ph.games.speed = 3; window.__ph.chat.command('/play simon watch'); });
      await page.waitForSelector('.gm-pad'); await wait(1500); await shot('simon');
      await page.waitForSelector('.gm-bar button:has-text("Done")', { timeout: 120000 }).catch(async (e) => { throw new Error('simon stuck: ' + JSON.stringify(await C(() => ({ round: window.__ph.games.active?.round, over: window.__ph.games.active?.over, status: document.querySelector('.gm-table .mg-turn')?.textContent, bar: document.querySelector('.gm-bar')?.textContent })))); });
      await done(); log('echo song ok');
      await C(() => { window.__ph.games.speed = 1; });
      // 20 questions: you guess their thing
      await C(() => window.__ph.chat.command('/play twentyq'));
      await page.waitForSelector('.gm-table'); await how();
      await page.click('.gm-bar button:has-text("I guess")');
      await page.locator('.gm-qs button').nth(0).click(); await page.locator('.gm-qs button').nth(1).click(); await page.locator('.gm-qs button').nth(11).click();
      await wait(300); await shot('twentyq');
      for (let k = 0; k < 20 && !(await page.locator('.gm-bar button:has-text("Done")').count()); k++) { await page.fill('.gm-guess input', 'zebra' + k); await page.click('.gm-guess button'); await wait(80); }
      await done(); log('20q ok');
      // riddles: answer correctly by peeking
      await C(() => window.__ph.chat.command('/play riddles'));
      await page.waitForSelector('.gm-riddle'); await how();
      await wait(400); await shot('riddle');
      await page.fill('.gm-guess input', 'definitely not it'); await page.click('.gm-guess button'); await wait(300);
      for (let k = 0; k < 6; k++) { if (await page.locator('.gm-bar button:has-text("Done")').count()) break; await page.click('.gm-bar button:has-text("Tell me")').catch(() => {}); await wait(1700); }
      await done(); log('riddles ok');
      // balloon pop: tap the balloons for a bit, then stop
      await C(() => window.__ph.chat.command('/play balloons'));
      await page.waitForSelector('.gm-table canvas'); await how();
      const box = await page.locator('.gm-canvas').boundingBox();
      for (let k = 0; k < 16; k++) { await page.mouse.click(box.x + box.width * (0.15 + (k % 6) * 0.14), box.y + box.height * (0.3 + (k % 3) * 0.2)); await wait(220); }
      await shot('balloons');
      await page.click('.gm-table .mg-x'); await page.waitForFunction(() => !window.__ph.games.table || !!document.querySelector('.gm-bar button:has-text("Done")'));
      if (await page.locator('.gm-bar button:has-text("Done")').count()) await done();
      log('balloons ok');
      // dress-up challenge
      await C(() => window.__ph.chat.command('/play dressup'));
      await page.waitForSelector('.gm-dress .st-sw'); await how();
      await page.locator('.gm-dress .st-sw').nth(1).click(); await page.locator('.gm-dress .st-sw').nth(12).click();
      await wait(800); await shot('dressup');
      await page.click('.gm-ready');
      await page.waitForSelector('.gm-judge', { timeout: 15000 }); await page.waitForSelector('.gm-bar button:has-text("Change back")', { timeout: 15000 });
      await wait(800); await shot('dressup-judged');
      await page.click('.gm-bar button:has-text("Change back")'); await page.waitForFunction(() => !document.querySelector('.gm-table')); log('dress-up ok');
      // tag: tap a friend
      await C(() => window.__ph.chat.command('/play tag'));
      await page.waitForSelector('.gm-world-banner'); await wait(1500);
      const pos = await C(() => { const g = window.__ph, c = g.world.characters[0], p = g.renderer.project(c.x, c.y, c.headHeight * 0.5); return { x: p.x, y: p.y }; });
      await page.mouse.click(pos.x, pos.y); await wait(600); await shot('tag');
      if (!(await C(() => window.__ph.games.world?.tagged?.size >= 1))) log('(tag: tap missed, friend ran too fast)');
      await page.click('.gm-world-banner button:has-text("Stop")'); await page.waitForFunction(() => !window.__ph.games.world);
      if (await page.locator('.gm-bar button:has-text("Done")').count()) await done();
      log('tag ok');
      // fetch: throw twice
      await C(() => window.__ph.chat.command('/play fetch'));
      await page.waitForSelector('.gm-world-banner'); await wait(2500);
      const vp = page.viewportSize();
      await page.mouse.click(vp.width * 0.35, vp.height * 0.45); await wait(3500); await shot('fetch');
      await page.click('.gm-world-banner button:has-text("Stop")'); await page.waitForFunction(() => !window.__ph.games.world); await wait(300);
      log('fetch ok');
      // tiny racing, watched
      await C(() => window.__ph.chat.command('/play race watch'));
      await page.waitForSelector('.gm-world-banner'); await wait(5500); await shot('race');
      await page.waitForFunction(() => !window.__ph.games.world, null, { timeout: 40000 }); log('race ok');
      // hide and seek with a friend seeking
      await wait(1500);
      await C(() => window.__ph.chat.command('/play hide watch'));
      await page.waitForSelector('.gm-world-banner'); await wait(6000); await shot('hide-watch');
      await page.waitForFunction(() => !window.__ph.games.world, null, { timeout: 90000 }).catch(async () => { await page.click('.gm-world-banner button:has-text("Stop")'); });
      await page.waitForFunction(() => window.__ph.world.characters.every((c) => c.model.root.visible)); log('hide watch ok');
      // a bored friend invites you
      await wait(1500);
      for (let k = 0; k < 30 && !(await page.locator('.gm-invite').count()); k++) { await C(() => { const G = window.__ph.games; G.lastGameAt = 0; for (const c of window.__ph.world.characters) { if (!['idle', 'wander'].includes(c.brain.state)) c.brain.set('idle', 5); c.anim.sleeping = false; } G.maybeInvite(); }); await wait(500); }
      await page.waitForSelector('.gm-invite', { timeout: 5000 }); await shot('invite');
      await page.click('.gm-invite button:has-text("Maybe later")');
      // game night: a couple of matches in the background, then the scores
      await C(() => window.__ph.chat.command('/gamenight'));
      await page.waitForSelector('.gm-night-banner');
      await C(() => { window.__ph.games.night.t = 0; });
      await page.waitForFunction(() => window.__ph.games.night?.i >= 1, null, { timeout: 20000 });
      await page.click('.gm-night-banner button:has-text("Scores")'); await wait(500); await shot('gamenight');
      await page.keyboard.press('Escape');
      await C(() => { const G = window.__ph.games; G.night.matches.length = Math.min(G.night.matches.length, G.night.i); G.night.t = 0; });
      await page.waitForFunction(() => !window.__ph.games.night, null, { timeout: 10000 });
      // records, shards, skill
      const r = await C(() => { const g = window.__ph, c = g.world.characters[0]; return { recs: Object.keys(c.data.gameRecords || {}).length, skill: Object.keys(c.data.gameSkill || {}).length, played: g.save.data.games.played, shards: g.shards.n, nights: g.save.data.gameNight.nights }; });
      log(JSON.stringify(r));
      if (r.recs < 6 || r.skill < 6 || r.played < 8 || r.nights < 1) throw new Error('records not kept ' + JSON.stringify(r));
      if (r.shards <= startShards) throw new Error('no shards from games');
      await wait(1000); await shot('after');
    },
  },
  {
    name: 'p15-magic',
    url: '/?t=0.9&weather=clear&nointro',
    views: process.env.P15_VIEWS ? process.env.P15_VIEWS.split(',') : undefined,
    async run({ page, view, wait, shot }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log('   ·', view, m);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /magic|spell|effect|equip|fx/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.games.inviteT = 9999; g.games.nightT = 9999; g.depth && (g.depth.evT = 9999); g.social.t = 9999; });
      await C(() => window.__ph.chat.command('/adopt hedgewitch'));
      await page.waitForFunction(() => window.__ph.world.characters.length === 2, null, { timeout: 20000 });
      await wait(2500);
      const calm = async () => C(() => { const g = window.__ph; for (const c of g.world.characters) { c.brain.s.energy = 90; c.brain.s.mood = 85; c.brain.wake?.(); c.forcedSleep = false; g.magic.autoT.set(c.id, 9999); g.magic.md(c).mana = 200; } g.social.t = 9999; if (g.social.convo) g.social.end(true); });
      await calm();
      await C(() => { const g = window.__ph; g.items.spawnByName('ball', { x: 0.1, y: 0.1 }); g.items.spawnByName('apple', { x: -0.1, y: 0.15 }); g.items.spawnByName('teddy bear', { x: 0.05, y: 0.25 }); });
      await wait(1200);
      // the Magic tab
      await page.click('.pm-btn[data-tab="magic"]');
      await page.waitForSelector('.mg-panel');
      await shot('panel');
      await page.click('.mg-spell:has-text("Twinkle")');
      await wait(500); await shot('casting');
      await page.waitForFunction(() => window.__ph.magic.M.casts >= 1, null, { timeout: 10000 });
      await wait(800); await shot('twinkle');
      log('panel cast ok');
      // every effect at least once
      const effects = await C(() => { const { SPELLS } = window.__phMagic; const seen = new Set(), out = []; for (const s of SPELLS) if (!seen.has(s.effect)) { seen.add(s.effect); out.push(s.id); } return out; });
      const shotsOf = new Set(['tiny_hat', 'topsy_turvy', 'colour_swap', 'rainbow_arch', 'aurora_veil', 'constellation', 'juggle', 'blanket_fort', 'starfall', 'puddle_plop', 'halo_hoop', 'enlarge', 'picnic_blanket', 'orbit']);
      for (const id of effects) {
        await calm();
        const castIt = () => C(async (id) => { const g = window.__ph, M = g.magic, cs = g.world.characters, s = window.__phMagic.SPELL[id]; const out = await M.cast(cs[0], s, { from: 'player', force: 'ok', target: s.effect === 'swapplaces' || window.__phMagic.EFFECTS[s.effect].prank ? cs[1] : undefined }); return out; }, id);
        let ok = await castIt();
        if (ok === null) { await wait(1500); await calm(); ok = await castIt(); }
        if (ok !== 'ok') log(`(${id}: ${ok})`);
        await wait(shotsOf.has(id) ? 1300 : 350);
        if (shotsOf.has(id)) await shot('fx-' + id);
      }
      log(`effects ok (${effects.length})`);
      // backfire: the hat turns into a duck
      await calm();
      await C(async () => { const g = window.__ph; await g.magic.cast(g.world.characters[0], window.__phMagic.SPELL.twinkle, { from: 'player', force: 'backfire' }); });
      await wait(900); await shot('backfire');
      // plain chat request
      await calm();
      await page.fill('.chat-input', 'can you make it snow?'); await page.press('.chat-input', 'Enter');
      await page.waitForFunction(() => window.__ph.weather === 'snow' || window.__ph.living?.next === 'snow', null, { timeout: 15000 });
      log('chat request ok');
      await C(() => window.__ph.chat.command('/cast tiny hat on ' + window.__ph.world.characters[1].name));
      await page.waitForFunction(() => window.__ph.magic.fx.activeOn(window.__ph.world.characters[1]).includes('hat'), null, { timeout: 12000 });
      // a pranks war that ends in making up
      await calm();
      await C(() => { const g = window.__ph, [a, b] = g.world.characters; g.magic.startWar(a, b); g.magic.war.rounds = 2; });
      await page.waitForFunction(() => !window.__ph.magic.war, null, { timeout: 40000 });
      await wait(4500); await shot('makeup');
      if (!(await C(() => window.__ph.world.characters[0].data.memories?.some?.((m) => /made up/.test(m.clause || '')) ?? true))) log('(no makeup memory found)');
      log('pranks war ok');
      // a lesson between friends
      await calm();
      await C(() => window.__ph.magic.startLesson());
      await page.waitForFunction(() => !window.__ph.magic.lesson, null, { timeout: 60000 });
      if ((await C(() => window.__ph.magic.M.taught)) < 1) throw new Error('lesson did not finish');
      log('lesson ok');
      // the spellbook
      await C(() => window.__ph.shards.add(400, 'test'));
      await C(() => window.__ph.chat.command('/spellbook'));
      await page.waitForSelector('.sb-book'); await wait(500); await shot('book');
      await page.click('.sb-tab[title="Mischief"]'); await wait(500);
      await page.click('.sb-spell.locked >> nth=0'); await wait(500); await shot('book-locked');
      const bought = await page.locator('.sb-buy').count();
      if (bought) { await page.click('.sb-buy'); await wait(400); }
      await page.click('.sb-tab[title="Treasures"]'); await wait(400);
      await page.click('.sb-item:has-text("Twig Wand")'); await page.click('.sb-buy'); await wait(300);
      await page.click('.sb-page.right .pm-row .pm-chip >> nth=0'); await wait(300);
      await shot('book-treasure');
      await page.click('.sb-tab[title="Witches"]'); await wait(400); await shot('book-witches');
      await page.click('.sb-x');
      if (!(await C(() => !!window.__ph.world.characters[0].model.wandG))) throw new Error('wand not shown');
      await C(() => { const g = window.__ph, c = g.world.characters[0]; g.renderer.setView(c.x, c.y, true, 0.55); });
      await wait(1500); await shot('wand');
      await C(() => { const g = window.__ph; g.renderer.setView(0, 0, false); });
      // volume popover + WASD
      await page.click('.corner-mute'); await page.waitForSelector('.vol-pop:not(.hidden)'); await shot('volume');
      await page.locator('.vol-row input >> nth=0').fill('0.3');
      if (Math.abs((await C(() => window.__ph.settings.music)) - 0.3) > 0.01) throw new Error('volume slider did not set music');
      await page.mouse.click(40, 300); await wait(200);
      await page.keyboard.down('d'); await wait(600); await page.keyboard.up('d');
      if (!(await C(() => Math.abs(window.__ph.renderer.orbit.tpx) + Math.abs(window.__ph.renderer.orbit.tpy) > 0.1))) throw new Error('WASD did not pan');
      await C(() => window.__ph.renderer.resetOrbit());
      // everything wears off cleanly
      await C(() => window.__ph.magic.fx.clearAll());
      await wait(800);
      const left = await C(() => window.__ph.world.characters.map((c) => ({ pose: !!c.magicPose, restore: c.data.magicRestore?.look || c.data.magicRestore?.voice || null })));
      if (left.some((x) => x.pose || x.restore)) throw new Error('spell leftovers: ' + JSON.stringify(left));
      const st = await C(() => { const M = window.__ph.magic.M; return { casts: M.casts, spells: M.spells.length, taught: M.taught, wars: M.wars }; });
      log(JSON.stringify(st));
      if (warns.length) throw new Error('magic warnings: ' + warns.slice(0, 4).join(' | '));
      await shot('after');
    },
  },
  {
    name: 'p15b-roster',
    url: '/?t=0.55&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const clickWorld = async (x, y, z = 0) => { const p = await C(([x, y, z]) => window.__ph.renderer.project(x, y, z), [x, y, z]); await page.mouse.click(p.x, p.y); };
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { window.__phE2ERoster = 1; const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; });
      // a locked witch opens her arrival screen instead of appearing
      await page.fill('.chat-input', '/adopt alchemist'); await page.press('.chat-input', 'Enter');
      await page.waitForSelector('.fr-wrap .fr-card', { timeout: 5000 });
      if (await C(() => window.__ph.world.characters.length) !== 1) throw new Error('locked friend arrived anyway');
      await wait(900); await shot('locked');
      log('locked screen ok');
      // buy the hedge witch with shards, then welcome her
      await page.click('.fr-card[aria-label^="Hedge witch"], .fr-card[aria-label^="???"]', { timeout: 3000 }).catch(() => {});
      await C(() => { const f = window.__ph.friends; f.sel = 'hedgewitch'; f.render(); window.__ph.shards.add(60, 'test'); f.render(); });
      await page.click('.fr-buy');
      if (!(await C(() => window.__ph.friends.isUnlocked('hedgewitch')))) throw new Error('buying did not unlock');
      await wait(900); await shot('unlocked');
      await page.click('.fr-go');
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => c.look.species === 'hedgewitch'), null, { timeout: 6000 });
      log('bought + welcomed');
      // a milestone unlocks a familiar for free
      await C(() => { const g = window.__ph; g.save.data.stats.pets = 40; g.friends.checkT = 0; });
      await page.waitForFunction(() => window.__ph.friends.isUnlocked('puff'), null, { timeout: 4000 });
      log('milestone unlock ok');
      // the 👭 Friends tab: every witch, wizard and familiar in one place; the wizard unlocks from portal poofs
      await page.click('.pm-btn[data-tab="friends"]'); await page.waitForSelector('.pm-friend'); await wait(300);
      const cards = await C(() => [...document.querySelectorAll('.pm-friend')].map((b) => b.getAttribute('aria-label')));
      log('friends tab: ' + cards.length + ' cards');
      if (cards.length < 10) throw new Error('friends tab is missing cards');
      await shot('friends-tab');
      await C(() => { const g = window.__ph; (g.save.data.battle ||= {}).poofs = 30; g.friends.checkT = 0; });
      await page.waitForFunction(() => window.__ph.friends.isUnlocked('wizard'), null, { timeout: 4000 });
      await C(() => window.__ph.pocketMenu.render()); await page.click('.pm-friend[aria-label^="Little wizard"]');
      await page.waitForSelector('.fr-wrap .fr-go'); await wait(900); await shot('wizard');
      await page.click('.fr-go');
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => c.look.species === 'wizard'), null, { timeout: 6000 });
      log('wizard welcomed: ' + await C(() => window.__ph.world.characters.find((c) => c.look.species === 'wizard').name));
      await wait(2500); await shot('wizard-here');
      // decor in the hollow, then carried over to the home island
      await C(() => { const g = window.__ph; g.shards.add(200, 'test'); g.home.buildBridgeNow(); g.home.buy('bench'); });
      await wait(1200);
      await page.click('.place-banner .pm-chip:has-text("the hollow")', { timeout: 3000 }).catch(async () => { await C(() => window.__ph.home.viewFor('main')); });
      await wait(1500);
      await clickWorld(0.35, 0.25);
      await wait(600);
      const placed = await C(() => window.__ph.home.d.placed.filter((r) => r.id === 'bench').map((r) => [r.x, r.y]));
      if (!placed.some(([x, y]) => Math.hypot(x, y) < 0.8)) throw new Error('bench not placed in the hollow: ' + JSON.stringify(placed));
      await shot('bench-hollow');
      await C(() => window.__ph.home.stopPlacing());
      await C(() => window.__ph.home.startMoving()); await C(() => window.__ph.home.viewFor('main')); await wait(1500);
      await clickWorld(0.35, 0.25);
      if (!(await C(() => window.__ph.home.carrying))) throw new Error('move mode did not pick the bench up');
      await C(() => window.__ph.home.viewFor('home')); await wait(1500);
      const H = await C(() => ({ x: window.__ph.home.d ? -1.25 : 0, y: -2.3 }));
      await clickWorld(H.x - 0.45, H.y + 0.35);
      await wait(600);
      const moved = await C(() => window.__ph.home.d.placed.filter((r) => r.id === 'bench').map((r) => [r.x, r.y]));
      if (!moved.some(([x, y]) => Math.hypot(x + 1.25, y + 2.3) < 1)) throw new Error('bench did not move to the home island: ' + JSON.stringify(moved));
      await shot('bench-home');
      await C(() => window.__ph.home.stopPlacing());
      log('decor moved between islands');
      // spawned things: send home and bring back
      await C(() => { const g = window.__ph; g.home.toggleVisit(false); });
      await page.fill('.chat-input', '/spawn 2 balls'); await page.press('.chat-input', 'Enter'); await wait(1200);
      await page.fill('.chat-input', '/sendhome ball'); await page.press('.chat-input', 'Enter'); await wait(1500);
      const atHome = await C(() => window.__ph.items.live().filter((i) => /ball/.test(i.name)).every((i) => Math.hypot(i.x + 1.25, i.y + 2.3) < 1.05));
      if (!atHome) throw new Error('items not sent home');
      await shot('items-home');
      await page.fill('.chat-input', '/bringback'); await page.press('.chat-input', 'Enter'); await wait(1500);
      const back = await C(() => window.__ph.items.live().filter((i) => /ball/.test(i.name)).every((i) => Math.hypot(i.x, i.y) < 0.8));
      if (!back) throw new Error('items not brought back');
      log('items carried both ways');
    },
  },
  {
    name: 'w1-isles',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /isle|cloud|pond|grove/i.test(m.text())) warns.push(m.text()); });
      const say = async (t, ms = 1200) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(ms); };
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.games.inviteT = 9999; });
      await say('/adopt hedgewitch', 2500);
      // everything starts locked
      const st0 = await C(() => ({ open: Object.keys(window.__ph.isles.d.open).length, walk: window.__ph.isles.isWalkable('grove'), canGrove: window.__ph.isles.canUnlock('grove') }));
      if (st0.open || st0.walk || st0.canGrove) throw new Error('islands should start locked: ' + JSON.stringify(st0));
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); });
      await wait(1500);
      await say('/islands', 900);
      await page.waitForSelector('.isle-card');
      if (await page.locator('.isle-card').count() !== 7) throw new Error('map should list home + 6 islands (grove, glade, pond, tower, cloud, arena)');
      await shot('map');
      // open the grove from the map
      await page.click('.isle-card:has-text("Mushroom grove") button');
      await page.waitForFunction(() => window.__ph.isles.isWalkable('grove') && window.__ph.isles.visiting === 'grove', null, { timeout: 6000 });
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => window.__ph.isles.onIsle(c, 'grove')), null, { timeout: 100000 });
      await wait(1500); await shot('grove');
      log('grove open, friends walked over');
      // the tiny door riddle → secret glade
      await C(() => window.__ph.isles.knock()); await page.waitForSelector('.modal-card input');
      const ans = await C(() => window.__ph.isles.riddle.a);
      await page.fill('.modal-card input', 'banana'); await page.click('.modal-card .pill-mint'); await wait(300);
      if (await C(() => window.__ph.isles.d.found.door)) throw new Error('wrong answer opened the door');
      await page.fill('.modal-card input', ans); await page.click('.modal-card .pill-mint');
      await page.waitForFunction(() => window.__ph.isles.isWalkable('glade'), null, { timeout: 5000 });
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => window.__ph.isles.onIsle(c, 'glade')), null, { timeout: 120000 });
      await wait(1200); await shot('glade');
      log('riddle door + glade ok');
      // pond: fishing + a paper boat
      await C(() => window.__ph.isles.unlock('pond'));
      await page.waitForFunction(() => window.__ph.isles.isWalkable('pond'), null, { timeout: 5000 });
      for (let k = 0; k < 15 && !(await C(() => Object.keys(window.__ph.isles.d.fish).length > 0)); k++) {
        await C(() => { const I = window.__ph.isles; if (!I.fishing) I.goFish(); if (I.fishing) I.fishing.bite = Math.min(I.fishing.bite, 1.5); });
        await wait(10000);
      }
      if (!(await C(() => Object.keys(window.__ph.isles.d.fish).length > 0))) throw new Error('no fish caught');
      await C(() => window.__ph.isles.paperBoat()); await wait(1500);
      await shot('pond');
      await C(() => { window.__ph.living.setWeather('rain', { instant: true }); }); await wait(4000);
      const lvl = await C(() => window.__ph.isles.pondLevel);
      if (!(lvl > 0.05)) throw new Error('pond did not rise in the rain: ' + lvl);
      await C(() => window.__ph.living.setWeather('clear', { instant: true }));
      log('fishing, boat, rising pond ok');
      // tower at night: a new constellation
      await C(() => { const g = window.__ph; g.isles.unlock('tower'); g.dayShift = ((0.93 - g.clockDayT()) + 1) % 1; });
      await page.waitForFunction(() => window.__ph.isles.isWalkable('tower'), null, { timeout: 5000 });
      await C(() => window.__ph.isles.stargaze(true));
      await page.waitForFunction(() => window.__ph.isles.d.stars.length > 0, null, { timeout: 150000 });
      await wait(2500); await shot('stars');
      await say('/stargaze Little Teacup', 600);
      if (await C(() => window.__ph.isles.d.stars.at(-1).name) !== 'Little Teacup') throw new Error('rename failed');
      log('constellation named + renamed');
      // the cloud island drifts in, weather machine, rainbow slide, drifts away
      await C(() => { const g = window.__ph; g.dayShift = ((0.5 - g.clockDayT()) + 1) % 1; g.isles.unlock('cloud'); });
      await page.waitForFunction(() => window.__ph.isles.isWalkable('cloud'), null, { timeout: 30000 });
      await C(() => window.__ph.isles.visit('cloud'));
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => window.__ph.isles.onIsle(c, 'cloud')), null, { timeout: 150000 });
      const w0 = await C(() => window.__ph.weather);
      await C(() => window.__ph.isles.weatherMachine()); await wait(800);
      if (await C(() => window.__ph.living.next || window.__ph.weather) === w0) throw new Error('weather machine did nothing');
      await wait(1500); await shot('cloud');
      await C(() => { const g = window.__ph, c = g.world.characters.find((x) => g.isles.onIsle(x, 'cloud')); g.isles.slide(c); });
      await wait(1200); await shot('slide');
      await page.waitForFunction(() => !window.__ph.isles.sliding?.size, null, { timeout: 10000 });
      await C(() => window.__ph.isles.cloudLeave());
      if (await C(() => window.__ph.isles.isWalkable('cloud') || window.__ph.world.characters.some((c) => /cloud/.test(String(window.__ph.isles.regionOf(c)))))) throw new Error('cloud left with someone on it');
      log('cloud island ok');
      // the Star seer finds the waterfall cave
      await say('/adopt starseer', 2500);
      await C(() => { const g = window.__ph; g.isles.findCave(g.world.characters.find((c) => c.look.species === 'starseer')); });
      if (!(await C(() => window.__ph.isles.d.found.cave))) throw new Error('cave not found');
      // routes: someone walks from the glade all the way to the pond
      const ok = await C(async () => { const g = window.__ph, c = g.world.characters[0]; c.isleStay = { id: 'pond', until: Date.now() + 60000 }; const p = g.isles.spotIn('pond'); c.moveTo(p.x, p.y, 0.4); return c.route?.length || 0; });
      if (!(ok >= 1)) throw new Error('no bridge route planned');
      await C(() => window.__ph.isles.leave()); await wait(800);
      await say('/islands', 900); await shot('map-open');
      if (warns.length) throw new Error('island warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'w2-hobbies',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /hobby|painting|sew/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; g.chat.command('/adopt hedgewitch'); });
      await wait(2500);
      // set up the objects: some in the hollow, some in the cottage
      const placed = await C(() => {
        const g = window.__ph, H = g.home; g.shards.add(900, 'test'); H.buildBridgeNow();
        const put = (id, spots) => { H.d.owned[id] = (H.d.owned[id] || 0) + 1; for (const [x, y] of spots) { const def = window.__phDecor(id); if (!H.canPlace(x, y, def)) { H.place(id, x, y); return true; } } return false; };
        window.__phDecor = (id) => H.decorMeshes.length >= 0 && window.__phDECOR.find((d) => d.id === id);
        const out = {};
        out.easel = put('easel', [[0.35, 0.1], [0.4, 0.2]]); out.music = put('musiccorner', [[-0.4, 0.15], [-0.35, 0.3]]); out.kite = put('kitepost', [[0.1, -0.45], [0.2, -0.5]]);
        out.petbed = put('petbed', [[-0.15, 0.45], [0, 0.5]]); out.feeder = put('birdfeeder', [[0.5, -0.2], [0.55, -0.1]]); out.type = put('typewriter', [[-0.55, -0.15], [-0.5, -0.3]]);
        const hx = -1.25, hy = -2.6; const inside = [];
        for (let i = 0; i < 40; i++) inside.push([hx + (Math.random() - 0.5) * 0.7, hy + (Math.random() - 0.5) * 0.4]);
        out.oven = put('oven', inside); out.sewing = put('sewing', inside); out.journal = put('journal', inside); out.lamp = put('lavalamp', inside); out.box = put('musicbox', inside);
        return out;
      });
      if (Object.values(placed).some((v) => !v)) throw new Error('could not place: ' + JSON.stringify(placed));
      await wait(800); await shot('objects');
      const fast = () => C(() => { for (const j of window.__ph.hobbies.busy.values()) j.dur = Math.min(j.dur, 3); });
      const run = async (kind, test, label) => {
        await C((k) => window.__ph.hobbies.request(k), kind);
        for (let i = 0; i < 80; i++) { await fast(); if (await C(test)) { log(label); return; } await wait(700); }
        throw new Error(label + ' never finished');
      };
      await run('paint', () => window.__ph.hobbies.d.paintings.length > 0, 'painted');
      await run('write', () => window.__ph.hobbies.d.writings.length > 0, 'wrote');
      await run('bake', () => window.__ph.hobbies.d.bakes > 0, 'baked');
      await page.waitForFunction(() => window.__ph.items.live().some((i) => /perfect|creative|burnt/.test(i.name)), null, { timeout: 8000 });
      await run('sew', () => window.__ph.hobbies.d.sewn > 0, 'sewed');
      await C(() => window.__ph.living.setWeather('leaves', { instant: true }));
      await C(() => window.__ph.hobbies.request('kite'));
      await page.waitForFunction(() => window.__ph.hobbies.kites.size > 0, null, { timeout: 40000 });
      await wait(1500); await shot('kite');
      log('kite flying');
      await C(() => { const g = window.__ph; g.living.setWeather('clear', { instant: true }); for (const c of g.world.characters) { c.data.hobby = c.data.hobby || { xp: {} }; g.hobbies.hob(c).xp.music = 60; } });
      await C(() => window.__ph.hobbies.concert(true));
      await page.waitForFunction(() => !!window.__ph.hobbies.concertOn, null, { timeout: 3000 });
      await wait(9000); await shot('concert');
      await C(() => { window.__ph.hobbies.concertOn.t = 25.5; });
      await page.waitForFunction(() => !window.__ph.hobbies.concertOn && window.__ph.hobbies.d.concerts > 0, null, { timeout: 5000 });
      log('concert');
      // a resident moves in
      await C(() => { const H = window.__ph.hobbies; for (const k in H.d.placedAt) H.d.placedAt[k] = 1000; for (const m of window.__ph.home.decorMeshes) if (m.rec.id === 'petbed') H.d.placedAt[`${m.rec.id}@${m.rec.x},${m.rec.y}`] = 1000; H.checkResidents(60); });
      if (!(await C(() => window.__ph.hobbies.d.residents.length))) throw new Error('no resident moved in');
      await wait(800); await shot('resident');
      log('resident');
      // hang the painting in the cottage
      await C(() => { const g = window.__ph, H = g.hobbies; H.hang(H.d.paintings[0].id); });
      const hung = await C(() => { const g = window.__ph, home = g.home; for (let i = 0; i < 60; i++) { const x = -1.25 + (Math.random() - 0.5) * 0.7, y = -2.6 + (Math.random() - 0.5) * 0.4; if (!home.canPlace(x, y, window.__phDECOR.find((d) => d.id === 'painting'))) { const m = home.place('painting', x, y); home.stopPlacing(); return { pid: m.rec.pid, tex: !!m.u.pic.material.map }; } } return null; });
      if (!hung?.pid || !hung.tex) throw new Error('painting not hung: ' + JSON.stringify(hung));
      await C(() => window.__ph.home.setInside(true)); await wait(1500); await shot('cottage-art');
      await C(() => window.__ph.home.setInside(false));
      await C(() => window.__ph.hobbies.openBook('paint')); await wait(600); await shot('book');
      await page.click('.hb-book .pm-chip:has-text("Hobbies")'); await wait(300); await shot('levels');
      if (warns.length) throw new Error('hobby warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'w3-life',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /life|chore|dream|collect|group|routine/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.chat.command('/adopt hedgewitch'); g.chat.command('/adopt alchemist'); });
      await wait(3000);
      // mail: a morning delivery + a postcard
      const n = await C(() => { const L = window.__ph.life; L.d.lastLetter = ''; const n = L.deliver(); L.postcard(true); return n; });
      if (!n) throw new Error('no letters delivered');
      const badge = await C(() => document.querySelector('.mail-badge')?.textContent);
      log('letters ' + n + ' badge ' + badge);
      await page.click('.hud-mail'); await wait(500); await shot('mailbox');
      if (!(await C(() => document.querySelectorAll('.mail-card').length >= 2))) throw new Error('mail cards missing');
      await page.keyboard.press('Escape'); await wait(300);
      if (!(await C(() => document.querySelector('.mail-badge').classList.contains('hidden')))) throw new Error('badge not cleared');
      // daydream -> spawn the thing -> wish granted
      const dream = await C(() => { const L = window.__ph.life; L.daydream(); const [[c, d]] = [...L.dreams]; return d.name; });
      await wait(900); await shot('daydream');
      await C((d) => window.__ph.chat.command('/spawn ' + d), dream);
      await page.waitForFunction(() => window.__ph.life.d.stats.granted > 0, null, { timeout: 8000 });
      log('daydream granted: ' + dream);
      // chores: sock + tidy pile + watering
      await C(() => { const g = window.__ph; for (let i = 0; i < 4; i++) g.chat.command('/spawn ball'); });
      await wait(1500);
      await C(() => { const L = window.__ph.life, c = window.__ph.world.characters[0]; c.data.traits.messiness = -0.6; L.tidyUp(c, window.__ph.items.live().filter((i) => !i.treasured)); });
      await page.waitForFunction(() => window.__ph.items.live().filter((i) => Math.hypot(i.x - 0.52, i.y - 0.38) < 0.1).length >= 2, null, { timeout: 150000 });
      log('tidied into a pile'); await shot('pile');
      await C(() => { const L = window.__ph.life, c = window.__ph.world.characters[1]; L.sock(c); });
      await page.waitForFunction(() => window.__ph.items.live().some((i) => /sock/.test(i.name)), null, { timeout: 8000 });
      // collecting
      await C(() => window.__ph.life.collect());
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => c.data.collect?.items?.length), null, { timeout: 40000 });
      await C(() => window.__ph.chat.command('/scrapbook')); await wait(500); await shot('scrapbook');
      await page.keyboard.press('Escape'); await wait(300);
      // group activities
      for (const k of ['picnic', 'conga', 'campfire']) {
        await C(() => { const L = window.__ph.life; if (L.group) L.group.t = L.group.dur; L.updateGroup(0.01); });
        const ok = await C((k) => window.__ph.life.startGroup(k, true), k);
        if (!ok) throw new Error('group failed ' + k);
        await wait(k === 'conga' ? 5000 : 7000); await shot(k); log(k);
      }
      await C(() => { const L = window.__ph.life; L.group.t = L.group.dur; L.updateGroup(0.01); });
      if (await C(() => !!window.__ph.life.group || !!window.__ph.life.prop)) throw new Error('group did not clean up');
      // story at night
      await C(() => { const g = window.__ph; g.life.d.routines.story = ''; g.life.routine('story', true); g.life.group.t = 6.9; });
      await wait(5000); await shot('story');
      if (warns.length) throw new Error('life warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'w4-progress',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /cozy|story|room|progress/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.chat.command('/adopt hedgewitch'); });
      await wait(3000);
      const lv0 = await C(() => window.__ph.progress.best);
      if (!(await C(() => !!document.querySelector('.hud-cozy')))) throw new Error('no cozy chip');
      // build up the hollow → cosiness rises
      await C(() => { const g = window.__ph, H = g.home; g.shards.add(900, 'test'); H.buildBridgeNow();
        const put = (id) => { H.d.owned[id] = (H.d.owned[id] || 0) + 1; for (let k = 0; k < 80; k++) { const a = Math.random() * 6.28, r = 0.2 + Math.random() * 0.6; const x = -1.25 + Math.cos(a) * r, y = -2.3 + Math.sin(a) * r * 0.9; const def = window.__phDECOR.find((d) => d.id === id); if (!H.canPlace(x, y, def)) { H.place(id, x, y); return; } } };
        for (const id of ['plot', 'fountain', 'lamp', 'bench', 'blossom', 'lamp', 'bench']) put(id);
        H.d.extras.push('windowbox', 'lantern'); H.buildHouse(); g.progress.recalc(); });
      await wait(1500);
      const lv1 = await C(() => window.__ph.progress.best);
      log(`cosiness level ${lv0} → ${lv1}, score ${await C(() => window.__ph.progress.score)}`);
      if (lv1 < 2) throw new Error('cosiness did not rise');
      // the shop shows cozy + seasonal decor
      await C(() => { const g = window.__ph; g.home.tab = 'decor'; g.pocketMenu.show('shop'); });
      await wait(500);
      const txt = await C(() => document.querySelector('.pm-sheet').textContent);
      if (!/Fairy lights/.test(txt)) throw new Error('fairy lights not in shop');
      const seasonal = { 11: 'Snow pal', 0: 'Snow pal', 1: 'Snow pal' }[new Date().getMonth()] || null;
      if (seasonal && !txt.includes(seasonal)) throw new Error('seasonal decor missing');
      await shot('shop');
      await C(() => window.__ph.pocketMenu.close());
      // storyline → greenhouse
      await C(() => { const g = window.__ph, c = g.world.characters.find((x) => x.look.species === 'hedgewitch'); c.brain.s.bond = 30; g.save.data.flags.harvests = 3; g.progress.best = g.progress.d.best = Math.max(3, g.progress.best); });
      for (let i = 0; i < 90 && (await C(() => (window.__ph.progress.d.stories.hedgewitch || 0) < 4)); i++) { await C(() => { const g = window.__ph, p = g.progress, c = g.world.characters.find((x) => x.look.species === 'hedgewitch'); if (c?.anim.sleeping) { c.forcedSleep = false; c.anim.sleeping = false; c.brain?.set?.('idle', 5); } g.speech.bubbles.forEach((b) => (b.done = true)); p.checkStories(); }); await wait(600); }
      log('story chapters: ' + (await C(() => window.__ph.progress.d.stories.hedgewitch)));
      await page.waitForFunction(() => !!window.__ph.progress.rooms.greenhouse, null, { timeout: 60000 });
      log('greenhouse built');
      await wait(2000); await shot('greenhouse');
      // free island via cosiness
      await C(() => window.__ph.chat.command('/islands')); await wait(500);
      if (!(await C(() => /free \(cosiness\)/.test(document.querySelector('.isle-map')?.textContent || '')))) throw new Error('grove not free at cosiness 3');
      await page.keyboard.press('Escape'); await wait(300);
      // the cosiness book, all three tabs
      await C(() => window.__ph.chat.command('/cozy')); await wait(500); await shot('cozy');
      await page.click('.cz-book .pm-chip:has-text("Stories")'); await wait(300); await shot('stories');
      await page.click('.cz-book .pm-chip:has-text("Seasons")'); await wait(300); await shot('seasons');
      await page.keyboard.press('Escape'); await wait(300);
      // hidden awards: silhouettes, then found
      await C(() => { const g = window.__ph; g.pocketMenu.bookTab = 'awards'; g.pocketMenu.show('book'); });
      await wait(400);
      if (!(await C(() => /\?\?\?/.test(document.querySelector('.pm-sheet').textContent)))) throw new Error('no hidden award silhouettes');
      await C(() => window.__ph.pocketMenu.close());
      await C(() => { const g = window.__ph; g.save.data.life.stats.congas = 3; g.goals.checkAchievements(); });
      if (!(await C(() => !!window.__ph.save.data.achievements.h_conga))) throw new Error('hidden award not earned');
      if (!(await C(() => !!window.__ph.save.data.achievements.h_story))) throw new Error('story award not earned');
      if (warns.length) throw new Error('progress warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'w5-visitors',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /visitor/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); });
      await wait(2500);
      // the book: both structures locked/buildable
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); g.save.data.magic.casts = 12; });
      await wait(2500);
      await C(() => window.__ph.chat.command('/visitors')); await wait(500); await shot('book');
      await page.click('.vis-struct:has-text("Sky dock") button'); await wait(300);
      await page.click('.vis-struct:has-text("portal") button'); await wait(300);
      if (!(await C(() => window.__ph.visitors.d.built.dock && window.__ph.visitors.d.built.portal))) throw new Error('structures not built');
      await page.keyboard.press('Escape'); await wait(300);
      const stay = () => page.waitForFunction(() => window.__ph.visitors.cur?.phase === 'stay', null, { timeout: 40000 });
      const gone = () => page.waitForFunction(() => !window.__ph.visitors.cur, null, { timeout: 40000 });
      // airship trader
      await C(() => window.__ph.chat.command('/invite marigold'));
      await wait(2600); await shot('airship');
      await stay(); log('marigold arrived');
      await wait(800); await shot('marigold');
      await C(() => document.querySelector('.vis-talk').click()); await wait(400); await shot('trader');
      const n0 = await C(() => window.__ph.items.live().length);
      await page.click('.vis-shop .shop-card:has-text("Crate") button'); await wait(1500);
      if ((await C(() => window.__ph.items.live().length)) <= n0) throw new Error('fruit crate did not arrive');
      await page.click('.vis-shop button:has-text("Wave goodbye")');
      await gone(); log('marigold left');
      // portal: Jinx and her cups
      await C(() => { window.__ph.save.data.games.played = 2; window.__ph.chat.command('/invite jinx'); });
      await wait(1500); await shot('portal');
      await stay(); await C(() => document.querySelector('.vis-talk').click()); await wait(300);
      await page.click('.vis-shop button:has-text("Find the star")');
      await page.waitForFunction(() => document.querySelector('.vis-msg')?.textContent === 'Where is it?', null, { timeout: 20000 });
      await shot('cups');
      await page.click('.vis-cup >> nth=1'); await wait(300);
      if (!(await C(() => /found it|not that one/.test(document.querySelector('.vis-msg').textContent)))) throw new Error('cup game did not answer');
      await page.keyboard.press('Escape'); await wait(300);
      await C(() => window.__ph.visitors.leave()); await gone();
      // a falling star grants a wish
      await C(() => { const g = window.__ph; g.save.data.depth.meteors = 1; g.chat.command('/invite stella'); });
      await stay(); await wait(500); await shot('stella');
      const s0 = await C(() => window.__ph.shards.n);
      await C(() => document.querySelector('.vis-talk').click()); await wait(300);
      await page.click('.vis-shop .shop-card:has-text("pocket of stars") button'); await wait(600);
      if ((await C(() => window.__ph.shards.n)) < s0 + 30) throw new Error('wish not granted');
      await page.keyboard.press('Escape'); await wait(300);
      await C(() => window.__ph.visitors.leave()); await gone();
      // the burrowing post-mole once there's a mailbox
      await C(() => { const H = window.__ph.home; H.d.owned.mailbox = 1; H.place('mailbox', -1.0, -1.85); window.__ph.chat.command('/invite pip'); });
      await wait(1200); await shot('burrow');
      await stay(); await C(() => document.querySelector('.vis-talk').click()); await wait(300);
      await page.click('.vis-shop .shop-card:has-text("parcel") button'); await wait(1200);
      if (!(await C(() => window.__ph.life.d.mail.some((m) => /Pip/.test(m.from))))) throw new Error('no letter from pip');
      await page.keyboard.press('Escape');
      await C(() => window.__ph.chat.command('/visitors')); await wait(500); await shot('book-after');
      if (warns.length) throw new Error('visitor warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'p16-battle',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /battle/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); g.chat.command('/adopt alchemist'); });
      await wait(3000);
      await wait(3500); log(`fps before: ${await C(() => window.__ph.lastFps)}`);
      // the Portal tab in the menu
      await page.click('.pm-btn[data-tab="portal"]'); await wait(400); await shot('panel');
      await page.click('.pm-body button:has-text("Portal Mode")'); await wait(400); await shot('setup');
      await page.click('.bt-tabs button:has-text("Creatures")'); await wait(300); await shot('guide');
      await page.click('.bt-tabs button:has-text("Portal Mode")'); await wait(200);
      await page.click('.bt-chips button:has-text("Gentle")'); await page.click('.bt-chips button:has-text("Small")');
      const s0 = await C(() => window.__ph.shards.n);
      await page.click('.bt-go'); await wait(500);
      if (!(await C(() => !!window.__ph.battle.B))) throw new Error('portal did not open');
      await page.waitForFunction(() => window.__ph.battle.B?.foes.length >= 3, null, { timeout: 60000 }).catch(async (e) => { console.log(await C(() => { const B = window.__ph.battle.B; return JSON.stringify(B && { fps: window.__ph.lastFps, time: window.__ph.time, low: window.__ph.renderer.lowFx, phase: B.phase, wave: B.wave, q: B.queue, foes: B.foes.length, intro: B.introT, t: B.t, spawnT: B.spawnT }); })); throw e; });
      await wait(3500); await shot('fight');
      // point at a Gloomling by tapping it
      const tapped = await C(() => { const b = window.__ph.battle, f = b.B.foes.find((x) => !x.dead && x.spawnK >= 1); if (!f) return false; const p = window.__ph.renderer.project(f.x, f.y, f.r); return b.tap(p.x, p.y) && b.B.focus === f; });
      if (!tapped) throw new Error('could not point at a gloomling');
      // the Star Meter
      await C(() => { window.__ph.battle.B.meter = 100; window.__ph.battle.renderHud(); }); await wait(300);
      await C(() => document.querySelector('.bt-boost[title^="Shield"]').click()); await wait(200);
      if (!(await C(() => [...window.__ph.battle.B.ws.values()].every((w) => w.shield > 0)))) throw new Error('shield boost did nothing');
      await page.keyboard.press('3'); await wait(400); await shot('boosts');
      // a dizzy friend wakes when tapped; orders in plain words
      const woke = await C(() => { const b = window.__ph.battle, w = [...b.B.ws.values()][0]; b.knockOut(w); const p = window.__ph.renderer.project(w.c.x, w.c.y, 0.05); b.tap(p.x, p.y); return !w.ko; });
      if (!woke) throw new Error('tapping a dizzy friend did not wake her');
      await C(() => { const B = window.__ph.battle.B, f = B.foes.find((x) => !x.dead); if (f) window.__ph.chat.talk('everyone attack the ' + f.def.name); window.__ph.battle.speed = 3; });
      await page.waitForFunction(() => window.__ph.battle.B?.between, null, { timeout: 300000 });
      log(`wave 1 cleared, poofs ${await C(() => window.__ph.battle.B.poofs)}`);
      await shot('between');
      if ((await C(() => window.__ph.shards.n)) <= s0) throw new Error('no shards from poofed gloomlings');
      await page.click('.bt-between button:has-text("Next wave")');
      await page.waitForFunction(() => window.__ph.battle.B?.wave === 2 && window.__ph.battle.B.foes.length > 0, null, { timeout: 60000 });
      await wait(2000);
      await page.click('.bt-close'); await wait(1800);
      await page.waitForSelector('.modal-card:has-text("Portal closed")', { timeout: 8000 }); await shot('end');
      await page.keyboard.press('Escape'); await wait(400);
      if (await C(() => window.__ph.world.characters.some((c) => c.brain?.state === 'use' && c.brain.dur > 999))) throw new Error('a witch is still stuck in battle mode');
      // Story Trial 1, then a boss trial
      await C(() => { window.__ph.battle.d.lastAt = 0; window.__ph.chat.command('/portal story 1'); });
      await page.waitForFunction(() => !window.__ph.battle.B, null, { timeout: 300000 });
      if (!(await C(() => window.__ph.battle.d.trials[1] >= 1))) { console.log(await C(() => JSON.stringify({ trials: window.__ph.battle.d.trials, last: window.__ph.battle.d.last, toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent) }))); await shot('trial1-fail'); throw new Error('trial 1 not cleared'); }
      log(`trial 1: ${await C(() => window.__ph.battle.d.trials[1])} stars`);
      await page.waitForSelector('.bt-end', { timeout: 30000 }); await wait(800); await shot('trial-end'); await page.keyboard.press('Escape'); await wait(500);
      await C(() => { const b = window.__ph.battle; for (let i = 1; i <= 6; i++) b.d.trials[i] ||= 1; b.d.pref.diff = 'cozy'; b.d.lastAt = 0; b.command('story 7'); });
      await page.waitForFunction(() => window.__ph.battle.B?.bossFoe, null, { timeout: 30000 });
      await page.waitForFunction(() => window.__ph.battle.B?.tele.length > 0, null, { timeout: 30000 }).catch(() => {});
      await wait(4000); await shot('boss');
      await wait(6000); await shot('boss-2');
      await page.waitForFunction(() => { const b = window.__ph.battle; if (b.B) b.B.meter = Math.max(b.B.meter, 60); return !b.B; }, null, { timeout: 420000, polling: 2000 });
      if (!(await C(() => window.__ph.battle.d.trials[7] >= 1 && window.__ph.battle.d.bosses))) throw new Error('boss trial not cleared');
      log(`boss trial: ${await C(() => window.__ph.battle.d.trials[7])} stars`);
      await page.waitForSelector('.bt-end', { timeout: 30000 }); await wait(800); await shot('boss-end'); await page.keyboard.press('Escape'); await wait(500);
      await C(() => window.__ph.chat.command('/portal guide')); await wait(400); await shot('guide-after');
      if (warns.length) throw new Error('battle warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'p17-market',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /market|battle/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); g.shards.add(400, 'test'); });
      await wait(2500); await shot('stall');
      // the Shop tab has the market sign
      await page.click('.pm-btn[data-tab="shop"]'); await page.waitForSelector('.mk-sign'); await wait(300); await shot('shop-sign');
      await page.click('.mk-sign .pill'); await page.waitForSelector('.mk-grid'); await wait(500); await shot('today');
      // every tab renders
      for (const t of ['Magic', 'Wardrobe', 'Portal', 'Friends', 'Games', 'Home', 'Wishlist', 'Recent', 'Your things']) {
        await C((t) => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes(t)).click(), t); await wait(250);
        if (t === 'Magic' || t === 'Portal') await shot('tab-' + t.toLowerCase());
      }
      // wishlist a wand, look at its detail, buy it
      await C(() => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes('Magic')).click()); await wait(250);
      const key = await C(() => document.querySelector('.mk-card[data-key^="obj:wand_"]')?.dataset.key);
      if (!key) throw new Error('no wand in the market');
      await C((k) => document.querySelector(`.mk-card[data-key="${k}"] .mk-heart`).click(), key); await wait(250);
      if (!(await C((k) => window.__ph.save.data.market.wish.includes(k), key))) throw new Error('wishlist did not save');
      await C((k) => document.querySelector(`.mk-card[data-key="${k}"] .mk-open`).click(), key); await wait(400); await shot('detail');
      const before = await C(() => window.__ph.shards.n);
      await C(() => [...document.querySelectorAll('.mk-detail .pill')].find((b) => /Buy/.test(b.textContent)).click()); await wait(400); await shot('confirm');
      await C(() => [...document.querySelectorAll('.modal-actions .pill')].find((b) => /Yes/.test(b.textContent)).click()); await wait(300); await shot('stamp');
      const after = await C(() => window.__ph.shards.n);
      if (!(after < before)) throw new Error('buying did not cost shards');
      const owned = await C((k) => window.__ph.magic.owned(k.slice(4)), key);
      if (!owned) throw new Error('bought wand not owned');
      if (await C((k) => window.__ph.save.data.market.wish.includes(k), key)) throw new Error('bought thing still on wishlist');
      await wait(800);
      await C(() => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes('Recent')).click()); await wait(250); await shot('recent');
      // give it to a friend
      await C(() => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes('Your things')).click()); await wait(250);
      await C(() => [...document.querySelectorAll('.mk-card .pm-chip')].find((b) => /give/.test(b.textContent)).click()); await wait(400);
      await C(() => document.querySelectorAll('.modal-wrap')[document.querySelectorAll('.modal-wrap').length - 1].querySelector('.pm-chip').click()); await wait(1500);
      if (!(await C(() => window.__ph.save.data.market.gifts >= 1))) throw new Error('gift not given');
      // portal things: a lure, a theme and a star boost
      await C(() => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes('Portal')).click()); await wait(250);
      for (const k of ['lure:zappy', 'theme:moon', 'boost:bubble']) {
        await C((k) => document.querySelector(`.mk-card[data-key="${k}"] .mk-row .pm-chip`).click(), k); await wait(300);
        await C(() => [...document.querySelectorAll('.modal-actions .pill')].find((b) => /Yes/.test(b.textContent)).click()); await wait(700);
      }
      const M = await C(() => { const M = window.__ph.save.data.market; return { lures: M.lures, theme: M.theme, boosts: M.boosts }; });
      log(JSON.stringify(M));
      if (!M.lures.includes('zappy') || M.theme !== 'moon' || !(M.boosts.bubble > 0)) throw new Error('portal purchases failed');
      // a table cloth
      await C(() => [...document.querySelectorAll('.mk-tabs .pm-chip')].find((b) => b.textContent.includes('Games')).click()); await wait(250);
      await C(() => document.querySelector('.mk-card[data-key="cloth:starry"] .mk-row .pm-chip').click()); await wait(300);
      await C(() => [...document.querySelectorAll('.modal-actions .pill')].find((b) => /Yes/.test(b.textContent)).click()); await wait(700); await shot('games-tab');
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // the star jar catches overflow
      await C(() => { const g = window.__ph; g.shards.d.n = 9990; g.shards.add(30, 'test'); });
      const jar = await C(() => window.__ph.save.data.market.jar);
      if (jar !== 21) throw new Error('star jar should hold 21, has ' + jar);
      await C(() => { const g = window.__ph; g.shards.d.n = 100; g.market.jarT = 0; }); await wait(1500);
      if (await C(() => window.__ph.save.data.market.jar) !== 0) throw new Error('star jar did not pour back');
      // a fight: boosts used, zappy family offered, shards drop and fly to the wallet
      await C(() => { const g = window.__ph; g.save.data.market.carry = ['bubble']; g.battle.d.pref.family = 'zappy'; g.battle.d.pref.size = 'small'; g.battle.d.pref.diff = 'cozy'; g.battle.d.lastAt = 0; g.chat.command('/portal'); });
      await wait(500); await shot('setup');
      await C(() => [...document.querySelectorAll('.bt-go')][0].click());
      await page.waitForFunction(() => window.__ph.battle.B, null, { timeout: 10000 });
      if (await C(() => window.__ph.save.data.market.boosts.bubble) !== 0) throw new Error('boost not used');
      await C(() => { window.__ph.battle.speed = 3; });
      await page.waitForFunction(() => window.__ph.market.drops.length > 0 || window.__ph.battle.B?.between, null, { timeout: 240000 });
      await shot('drops');
      const n0 = await C(() => window.__ph.shards.n);
      await page.waitForFunction(() => window.__ph.battle.B?.between || !window.__ph.battle.B, null, { timeout: 300000 });
      await wait(3000);
      const n1 = await C(() => window.__ph.shards.n);
      log(`shards ${n0} -> ${n1}, theme ${await C(() => window.__ph.market.theme().id)}`);
      await C(() => window.__ph.battle.B && window.__ph.battle.end('closed')); await wait(2500);
      await C(() => window.__ph.ui.closeTopModal()); await wait(300);
      // Nutmeg visits: her stall pops up, and tapping it opens the market
      await C(async () => { const { VISITOR_BY } = await import('/js/life/visitors.js'); const V = window.__ph.visitors; if (!V.cur) V.arrive(VISITOR_BY.nutmeg); });
      await page.waitForFunction(() => window.__ph.market.here, null, { timeout: 60000 }); await wait(1500);
      const p = await C(() => window.__ph.renderer.project(-0.6, 0.24, 0.08));
      await page.mouse.click(p.x, p.y); await wait(600);
      const open = await C(() => !!document.querySelector('.mk-grid'));
      log(`stall tap opened the market: ${open}`);
      await shot('end');
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'p18-growth',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /growth|battle|market|highlight|grimoire/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      // the menu has shortcuts now
      await page.waitForSelector('.gw-menu'); await wait(2500); await shot('menu');
      await C(() => [...document.querySelectorAll('.gw-menu-chip')].find((b) => /Grimoire/.test(b.textContent)).click());
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await page.waitForSelector('.gw', { timeout: 30000 }); await wait(400); await shot('grimoire');
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(2500);
      // levels: earn XP, grow a talent
      await C(() => { const g = window.__ph; for (const c of g.world.characters) g.growth.xp(c, 400, 'test'); });
      const lv = await C(() => window.__ph.world.characters.map((c) => c.data.growth?.lv));
      log('levels ' + JSON.stringify(lv));
      if (!(lv[0] > 3)) throw new Error('levelling did not work');
      await C(() => window.__ph.chat.command('/levels')); await page.waitForSelector('.gw-tree'); await wait(300);
      await C(() => document.querySelector('.gw-node.can').click()); await wait(300);
      await C(() => document.querySelector('.gw-node.can')?.click()); await wait(300); await shot('talents');
      const tal = await C(() => window.__ph.world.characters[0].data.growth.tal);
      log('talents ' + JSON.stringify(tal));
      if (!Object.values(tal).some((n) => n >= 1)) throw new Error('talent did not grow');
      // challenges: make one complete and claim it
      await C(() => [...document.querySelectorAll('.gw .mk-tabs .pm-chip')].find((b) => /Challenges/.test(b.textContent)).click()); await wait(300);
      await C(() => { const g = window.__ph, ch = g.save.data.growth.ch.daily[0]; g.growth.count(ch.id, ch.n + 2); if (['pets', 'msg', 'spawn'].includes(ch.id)) { const k = { pets: 'pets', msg: 'messages', spawn: 'itemsSpawned' }[ch.id]; g.save.data.stats[k] = (g.save.data.stats[k] || 0) + ch.n + 2; } g.growth.render(); });
      await wait(300); await shot('challenges');
      const before = await C(() => window.__ph.shards.n);
      await C(() => document.querySelector('.gw-ch.done .pm-chip').click()); await wait(500);
      if (!((await C(() => window.__ph.shards.n)) > before)) throw new Error('challenge reward not paid');
      await C(() => [...document.querySelectorAll('.gw .mk-tabs .pm-chip')].find((b) => /Awards/.test(b.textContent)).click()); await wait(300); await shot('awards');
      await C(() => window.__ph.ui.closeTopModal()); await wait(300);
      // one-button help
      await C(() => { const g = window.__ph; Object.assign(g.battle.d.pref, { helpMode: 'one', family: 'mixed', size: 'small', diff: 'cozy' }); g.battle.d.lastAt = 0; g.battle.start({ mode: 'endless' }); });
      await page.waitForFunction(() => window.__ph.battle.B?.phase === 'fight', null, { timeout: 60000 });
      if (!(await C(() => getComputedStyle(document.querySelector('.gw-help')).display !== 'none'))) throw new Error('help button hidden in one-button mode');
      await C(() => { const B = window.__ph.battle.B; B.meter = 100; for (const w of B.ws.values()) w.hp = 20; });
      await wait(600); await page.keyboard.press('Space'); await wait(400);
      const meter = await C(() => window.__ph.battle.B?.meter);
      log('meter after Help: ' + meter);
      if (!(meter < 100)) throw new Error('space did not use a boost');
      await shot('one-button');
      await C(() => window.__ph.battle.end('closed')); await wait(2500); await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // spectating with commentary and a highlight
      await C(() => { const g = window.__ph; g.battle.d.pref.helpMode = 'watch'; g.battle.d.lastAt = 0; g.battle.start({ mode: 'endless' }); g.battle.speed = 3; });
      await page.waitForFunction(() => window.__ph.battle.B?.phase === 'fight', null, { timeout: 60000 });
      await page.waitForFunction(() => (document.querySelector('.gw-ticker')?.textContent || '').length > 5, null, { timeout: 60000 });
      await shot('spectate');
      await page.waitForFunction(() => window.__ph.battle.B?.between || !window.__ph.battle.B, null, { timeout: 300000 });
      await wait(1000);
      await C(() => window.__ph.battle.B && window.__ph.battle.end('closed'));
      await page.waitForSelector('.bt-end', { timeout: 30000 }); await wait(500);
      const hl = await C(() => !!window.__ph.save.data.growth.highlight?.img);
      log('highlight saved: ' + hl);
      if (!hl) throw new Error('no highlight');
      await shot('end');
      await C(() => document.querySelector('.gw-hl .pm-chip')?.click()); await wait(300);
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // commentary while watching a board game
      await C(() => window.__ph.games.start('tictactoe', 'watch'));
      await page.waitForSelector('.gw-watch', { timeout: 30000 });
      await page.waitForFunction(() => (document.querySelector('.gw-watch')?.textContent || '').length > 5, null, { timeout: 60000 });
      await shot('watch-game');
      await C(() => window.__ph.games.quit?.()); await wait(800);
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    name: 'p19-dialogue',
    url: '/?t=0.45&weather=rain&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      // the library arrives lazily, a pack at a time, after the game is already up
      await page.waitForFunction(() => window.__ph.packLines > 15000, null, { timeout: 90000 });
      log('pack lines loaded: ' + await C(() => window.__ph.packLines));
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(2500);
      const say = async (t, w = 1600) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      // every friend speaks in one of the ten voices; the debug panel names the pack and line
      await C(() => { if (!window.__ph.chat.debugOn) window.__ph.chat.toggleDebug(); });
      const voices = await C(() => window.__ph.world.characters.map((c) => c.name + ':' + c.data.speech?.arch));
      log('voices ' + voices.join(' '));
      let fromPack = 0;
      for (const m of ['hello!', 'how are you?', 'what is the meaning of life?', 'tell me a story', 'thank you', 'you are lovely']) {
        await say(m);
        const row = await C(() => [...document.querySelectorAll('.dbg-row')].find((r) => /pack · line/.test(r.textContent))?.textContent || '');
        if (!/· core ·/.test(row)) fromPack++;
        log(m + ' → ' + row.replace('pack · line', '').trim());
      }
      await shot('debug');
      if (!fromPack) throw new Error('no reply came from the pack library');
      await C(() => window.__ph.chat.toggleDebug());
      await page.evaluate(() => document.activeElement.blur());
      // ambient talk: petting, weather, self-talk and wisdom all come from the new pools
      const amb = await C(() => { const g = window.__ph, c = g.world.characters[0], env = { ...g.chat.env(c), noExtras: true }; return ['petted', 'idle_weather', 'monologue', 'proverb', 'poem', 'fortune', 'nap', 'ignored'].map((k) => k + ': ' + g.dialogueLine(c, k, env)); });
      for (const a of amb) log(a);
      if (amb.some((a) => /: $|undefined/.test(a))) throw new Error('an ambient pool came back empty');
      // a scripted conversation between two friends
      // (a natural moment can pre-empt the forced one, so try a few times until a library exchange is under way)
      for (let tries = 0; tries < 4; tries++) {
        await C(() => { for (const c of window.__ph.world.characters) { c.anim.sleeping = false; c.forcedSleep = false; c.brain.set('idle', 30); } window.__ph.speech.clear(); window.__ph.social.force('script'); });
        const ok = await page.waitForFunction(() => window.__ph.social.convo?.kind === 'script' && (window.__ph.social.convo.line || 0) >= 2, null, { timeout: 20000 }).then(() => true, () => false);
        if (ok) break;
      }
      await wait(500); await shot('convo');
      await page.waitForFunction(() => !window.__ph.social.convo, null, { timeout: 60000 });
      const lines = await C(() => window.__ph.chat.log.slice(-4).map((l) => l.who + ': ' + l.text));
      log('convo ' + (await C(() => window.__ph.social.lastScript)) + ' — ' + lines.join(' / '));
      if (!(await C(() => window.__ph.social.lastScript))) throw new Error('scripted conversation did not play');
      // pets get a line back now and then
      await C(() => { const g = window.__ph, c = g.world.characters[0]; c._petTalkAt = 0; const orig = Math.random; Math.random = () => 0.01; try { g.petTalk(c, 'happy'); } finally { Math.random = orig; } });
      await wait(700); await shot('pet-line');
    },
  },
  {
    // phase 20: Smart Mode. Headless Chromium has no WebGPU and no network to the model hosts, which is exactly the
    // "device can't / model missing" case; then a stand-in engine exercises streaming, validation, retries and fallbacks.
    name: 'p20-smart',
    url: '/?t=0.45&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 }); await wait(600);
      // main menu chip → Smart Mode panel
      await page.click('.smart-chip');
      await page.waitForSelector('.smart-panel');
      await page.click('.smart-panel .toggle');
      await page.waitForFunction(() => window.__ph.smart.dev && window.__ph.smart.state.status !== 'checking', null, { timeout: 15000 });
      log('device ' + JSON.stringify(await C(() => { const d = window.__ph.smart.dev; return { webgpu: d.webgpu, f16: d.f16, cores: d.cores, mem: d.memoryGB, notes: d.notes }; })));
      log('chose ' + await C(() => window.__ph.smart.model.id) + ' · status ' + await C(() => window.__ph.smart.state.status));
      await wait(400); await shot('panel');
      // try to download with no route to the model: it must fail kindly, never break
      const dl = await page.$('.smart-panel .btn-row .pill-mint');
      if (dl) { await dl.click(); await page.waitForFunction(() => ['error', 'ready', 'unsupported'].includes(window.__ph.smart.state.status), null, { timeout: 30000 }); }
      log('after download attempt: ' + await C(() => window.__ph.smart.state.status + ' — ' + window.__ph.smart.state.error));
      await wait(300); await shot('missing');
      if (await C(() => window.__ph.smart.ready)) throw new Error('model should not be ready here');
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      if (!/Smart Mode: /.test(await page.textContent('.smart-chip'))) throw new Error('menu chip missing');
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.social.cool = 9999; });
      await C(() => { if (!window.__ph.chat.debugOn) window.__ph.chat.toggleDebug(); });
      const say = async (t, w = 1800) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(w); };
      const src = () => C(() => [...document.querySelectorAll('.dbg-row')].find((r) => /^source/.test(r.textContent))?.textContent.replace(/^source/, '') || '');
      // Smart Mode on, model missing → the scripted library answers, instantly
      for (const m of ['hi there', 'what do you think about clouds?']) { await say(m); const s2 = await src(); log(`missing-model: ${m} → ${s2}`); if (!/scripted|personal/.test(s2)) throw new Error('expected a scripted reply'); }
      // a stand-in engine: good lines, a character break, a stall, an error, a made-up memory, foreign text
      await C(async () => {
        const { FnEngine } = await import('/js/ai/engines.js');
        const g = window.__ph; let n = 0;
        const script = [
          '[curious] clouds look like pillows for giants, i think! {spin}',
          'As an AI language model I do not have opinions.',            // rejected → retry
          '[happy] i like the fluffy ones best, they look so soft.',
          'stall', 'stall',                                               // timeout, timeout → scripted
          '[calm] remember when we went to the moon together?',          // made-up memory → retry
          '[playful] hehe, you are silly! {giggle}',
          'error', '我也喜欢云', '[content] mm, the garden smells like rain today.',
        ];
        window.__phSmartCalls = [];
        g.smart.useEngine(new FnEngine(async (msgs) => {
          const s = script[n++ % script.length]; window.__phSmartCalls.push(s.slice(0, 30));
          if (s === 'stall') return new Promise(() => {});
          if (s === 'error') return new Error('engine hiccup');
          return s;
        }, { delayMs: 45 }));
        g.setSetting('smartBlend', 'mostlyai');
      });
      const rows = [];
      for (const m of ['what do you think about clouds?', 'what is your favourite kind of cloud?', 'do you ever wonder about the sky?', 'what are you thinking about?', 'haha you are funny', 'tell me something about the garden', 'what do you smell?']) {
        const t0 = Date.now();
        await page.fill('.chat-input', m); await page.press('.chat-input', 'Enter');
        if (rows.length === 0) { await wait(700); await shot('streaming'); }
        await page.waitForFunction(() => !window.__ph.smart.busy, null, { timeout: 20000 }); await wait(500);
        const s2 = await src(); const said = await C(() => window.__ph.chat.log.at(-1)?.text);
        rows.push(`${m} → [${s2.trim()}] "${said}" (${Date.now() - t0}ms)`);
      }
      for (const r of rows) log(r);
      const st = await C(() => ({ row: window.__ph.smart.debugRow(), calls: window.__phSmartCalls, liked: (window.__ph.world.characters[0].data.aiLines || []).length, fps: Math.round(window.__ph.lastFps || 0) }));
      log('smart: ' + st.row); log('engine calls: ' + st.calls.join(' | ')); log('liked lines kept: ' + st.liked + ' · fps ' + st.fps);
      if (!rows.some((r) => /\[local/.test(r))) throw new Error('no local reply came through');
      if (!rows.some((r) => /\[scripted|\[personal/.test(r))) throw new Error('no fallback happened');
      if (!/broke character/.test(st.row)) throw new Error('the validation gate did not reject the character break');
      if (rows.some((r) => /language model|我/.test(r))) throw new Error('a rejected line reached the player');
      await shot('chat');
      // optional: the real CPU engine (wllama) with a tiny random test model — vendored libs + `npm run test-smart -- --make-tiny`.
      // Its output is gibberish, so the gate must reject it and the friend answers from the scripted library.
      const hasTiny = await C(() => fetch('/vendor/ai/test/tiny.gguf', { method: 'HEAD' }).then((r) => r.ok, () => false));
      if (hasTiny) {
        await C(async () => { const E = await import('/js/ai/engines.js'); const eng = new E.WllamaEngine({ engine: 'wllama', url: location.origin + '/vendor/ai/test/tiny.gguf' }, {}); await eng.load(() => {}); window.__ph.smart.useEngine(eng); window.__ph.smart.stats.reasons = {}; });
        await page.fill('.chat-input', 'what do you think about the moon?'); await page.press('.chat-input', 'Enter');
        await page.waitForFunction(() => !window.__ph.smart.busy, null, { timeout: 30000 }); await wait(400);
        const s4 = await src(); const said = await C(() => window.__ph.chat.log.at(-1)?.text);
        log(`real wllama engine (tiny random model) → [${s4.trim()}] "${said}" · ${await C(() => JSON.stringify(window.__ph.smart.stats.reasons))}`);
        if (/local/.test(s4)) throw new Error('gibberish from the tiny model got through');
      } else log('real wllama check skipped (run npm run vendor-ai && npm run test-smart -- --make-tiny)');
      // off again: everything still works
      await C(() => { window.__ph.smart.setEnabled(false); });
      await say('good night!'); const s3 = await src(); log('smart off → ' + s3);
      if (await C(() => window.__ph.smart.ready)) throw new Error('smart mode should be off');
    },
  },
  {
    // polish pass: spell visuals, sending one friend somewhere, the surprise-portal warning and cooldown, the UI look
    name: 'p21-polish',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 }); await wait(500);
      await shot('menu');
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.social.cool = 9999; g.chat.command('/adopt hedgewitch'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(2500);
      await shot('garden');
      // ---- a spell from one friend to another: rune circle, bolt, landing
      await C(() => { const g = window.__ph, [a, b] = g.world.characters; a.x = -0.25; a.y = 0.1; b.x = 0.2; b.y = 0.05; for (const c of [a, b]) { c.stop(); c.brain?.set('idle', 30); } a.lookAt(b.x, b.y, 5); g.renderer.setFocus(0, 0.05, true); });
      await wait(800);
      await C(async () => { const { SPELL } = await import('/js/magic/spells.js'); const g = window.__ph, [a, b] = g.world.characters; g.magic.md(a).mana = 100; window.__phCast = g.magic.cast(a, SPELL.heart_bloom, { target: b, from: 'player', force: 'crit' }).then((r) => { window.__phCastR = r; }); });
      const spellOk = await C(() => !!window.__phCast);
      if (!spellOk) throw new Error('no cast');
      await wait(view === 'phone' ? 700 : 900); await shot('spell-charge');
      await page.waitForFunction(() => window.__ph.magic.vis.live.some((o) => o.kind === 'bolt'), null, { timeout: 15000 }); await wait(250); await shot('spell-bolt');
      await page.waitForFunction(() => window.__ph.magic.vis.live.some((o) => o.kind === 'impact'), null, { timeout: 15000 }); await wait(150); await shot('spell-land');
      await page.waitForFunction(() => window.__phCastR, null, { timeout: 15000 }); log('cast → ' + await C(() => window.__phCastR));
      await page.waitForFunction(() => window.__ph.magic.vis.live.length === 0, null, { timeout: 15000 });
      // ---- send one friend on her own
      const [na, nb] = await C(() => window.__ph.world.characters.map((c) => c.name));
      const tapAt = async (x, y) => { const p = await C(([x, y]) => window.__ph.renderer.project(x, y, 0), [x, y]); await page.mouse.click(p.x, p.y); };
      const charPt = async (i) => C((i) => { const c = window.__ph.world.characters[i]; return window.__ph.renderer.project(c.x, c.y, c.headHeight * 0.5); }, i);
      await C(() => { for (const c of window.__ph.world.characters) { c.brain?.set('idle', 40); c.stop(); } });
      const pa = await charPt(0); await page.mouse.click(pa.x, pa.y); await wait(500);
      if (!(await C(() => window.__ph.select.active && window.__ph.select.c === window.__ph.world.characters[0]))) throw new Error('friend not selected');
      await shot('send-selected');
      await C(() => { const b = window.__ph.world.characters[0].brain, o = b.set.bind(b); window.__setLog = []; b.set = (s2, ...r) => { if (b.state === 'goto' || b.state === 'stay') window.__setLog.push(b.state + '->' + s2 + ' ' + new Error().stack.split('\n').slice(2, 5).join(' | ')); return o(s2, ...r); }; });
      const before2 = await C(() => { const b = window.__ph.world.characters[1]; return [b.x, b.y]; });
      await tapAt(0.1, 0.45); await wait(300);
      const st = await C(() => window.__ph.world.characters.map((c) => c.brain?.state));
      log('after send: ' + st.join(','));
      if (st[0] !== 'goto') throw new Error('selected friend did not go');
      if (st[1] === 'investigate') throw new Error('the other friend came too');
      await wait(400); await shot('send-walking');
      await page.waitForFunction(() => window.__ph.world.characters[0].brain.state === 'stay', null, { timeout: 20000 }).catch(async (e) => { console.log(await C(() => { const c = window.__ph.world.characters[0]; return JSON.stringify({ st: c.brain.state, x: c.x, y: c.y, t: c.target, r: c.route, using: !!c.using, log: window.__setLog }); })); throw e; });
      const posA = await C(() => { const c = window.__ph.world.characters[0]; return [c.x, c.y]; });
      log(`${na} arrived at ${posA.map((v) => v.toFixed(2))}, ${nb} stayed near ${before2.map((v) => v.toFixed(2))}`);
      if (Math.hypot(posA[0] - 0.1, posA[1] - 0.45) > 0.1) throw new Error('arrived somewhere else');
      // ✕ lets go: the next tap is the old group ripple
      await page.click('.send-chip-x'); await wait(200);
      if (await C(() => window.__ph.select.active)) throw new Error('chip ✕ did not clear');
      // ---- tummies: a hungry friend glows, one tap feeds her
      await C(() => { const g = window.__ph, c = g.world.characters[0]; c.brain.s.hunger = 92; g.tummyKey = ''; g.renderStatus(); });
      await wait(400);
      if (!(await C(() => !!document.querySelector('.tummy.low')))) throw new Error('no hungry tummy');
      await shot('tummy-hungry');
      await C(() => document.querySelector('.tummy.low').click());
      await page.waitForFunction(() => window.__ph.world.characters[0].brain.s.hunger < 80, null, { timeout: 20000 });
      log('fed: hunger now ' + Math.round(await C(() => window.__ph.world.characters[0].brain.s.hunger)));
      // ---- a paper plane gets thrown, not kicked
      await C(async () => { const g = window.__ph, c = g.world.characters[1]; const { resolveItem } = await import('/js/catalogue.js'); const r = await resolveItem('paper plane'); const [it] = g.items.spawn(r.spec, 1, { x: c.x + 0.05, y: c.y + 0.03 }); window.__plane = it; g.after(0.6, () => g.uses.start(c, it, { asked: true })); });
      await page.waitForFunction(() => window.__ph.uses.active.get(window.__ph.world.characters[1].id)?.sub === 'fly', null, { timeout: 15000 });
      await wait(350); await shot('plane-throw');
      const pz = await C(() => window.__plane.z); log('plane in the air at z=' + pz.toFixed(3));
      if (!(pz > 0.02)) throw new Error('plane is not flying');
      // ---- surprise portal: themed warning, Not now -> cooldown, then accept
      await C(() => window.__ph.battle.warn('left')); await wait(900);
      await shot('portal-warn');
      if (!(await C(() => !!document.querySelector('.portal-warn.in')))) throw new Error('no portal warning');
      await page.click('.portal-warn button:has-text("Not now")'); await wait(600);
      const cd = await C(() => window.__ph.battle.cooldownLeft());
      log('cooldown after "Not now": ' + Math.round(cd / 1000) + 's');
      if (!(cd > 60000)) throw new Error('no cooldown after cancel');
      await C(() => window.__ph.battle.start({ mode: 'endless' })); await wait(300);
      if (await C(() => !!window.__ph.battle.B)) throw new Error('portal opened during cooldown');
      const toast = await C(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
      log('toast: ' + toast);
      if (!/resting/.test(toast)) throw new Error('no resting toast');
      await C(() => { const g = window.__ph; g.battle.d.lastAt = 0; g.battle.d.pref.size = 'small'; g.battle.d.pref.diff = 'cozy'; g.battle.warn('right'); }); await wait(600);
      await page.click('.portal-warn button:has-text("Shoo them home")'); await wait(500);
      if (!(await C(() => !!window.__ph.battle.B))) throw new Error('accepting did not open the portal');
      await C(() => window.__ph.battle.end('closed')); await wait(2500); await C(() => { while (window.__ph.ui.closeTopModal()); });
      if (!(await C(() => window.__ph.battle.cooldownLeft() > 0))) throw new Error('no cooldown after a fight');
      // ---- the facelift: a menu sheet and a dialog
      await page.click('.pm-btn[data-tab="do"]'); await wait(500); await shot('ui-sheet');
      await C(() => window.__ph.pocketMenu.close()); await wait(200);
      await C(() => window.__ph.chat.command('/memories')); await wait(700); await shot('ui-modal');
      await C(() => { while (window.__ph.ui.closeTopModal()); }); await wait(300);
    },
  },
  {
    // the Guide Witch: bedtime story on a new hollow, poofs in to say hello, points, sits on the chat bar, lore, notebook
    name: 'p21-guide',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await C(() => { window.__phE2EGuide = 1; });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      // the bedtime story comes first, before the egg hatches
      await page.waitForSelector('.gw-story.in', { timeout: 60000 });
      await wait(1400); await shot('story-1');
      if (await C(() => window.__ph.world.characters.length)) throw new Error('egg hatched before the story');
      for (let k = 0; k < 16 && await C(() => !!document.querySelector('.gw-story.in')); k++) { await page.click('.gw-story-next').catch(() => {}); await wait(450); if (k === 4) await shot('story-3'); }
      await page.waitForFunction(() => !document.querySelector('.gw-story'), null, { timeout: 5000 });
      if (await C(() => window.__ph.save.data.guide.story) !== 'done') throw new Error('story not recorded');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && !window.__ph.hatch, null, { timeout: 30000 });
      await C(() => { const g = window.__ph; for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.isles.autoT = 9999; });
      // she poofs in to say hello
      await page.waitForFunction(() => !!window.__ph.guide.cur, null, { timeout: 30000 });
      await wait(180); await shot('poof-in');
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 5000 });
      await wait(1600); await shot('hello');
      const nm = await C(() => document.querySelector('.gw-name').textContent);
      if (nm !== '???') throw new Error('she should be a mystery at first: ' + nm);
      for (let k = 0; k < 4 && await C(() => window.__ph.guide.cur?.i === 0); k++) { await page.click('.gw-bubble', { timeout: 2000 }).catch(() => {}); await wait(250); }
      await page.waitForFunction(() => window.__ph.guide.cur?.i === 1 && window.__ph.guide.cur.phase === 'talk', null, { timeout: 5000 });
      await wait(1800); await shot('point-friend');
      const pose = await C(() => ({ pose: window.__ph.guide.cur.art.pose, pt: document.querySelector('.gw').classList.contains('pointing') }));
      if (pose.pose !== 'point' || !pose.pt) throw new Error('not pointing at her friend: ' + JSON.stringify(pose));
      for (let k = 0; k < 4 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(250); }
      await page.waitForFunction(() => !window.__ph.guide.cur, null, { timeout: 5000 });
      await wait(250); await shot('poof-out');
      log('story, hello, point, poof out ok');
      // stuck: not chatting → she sits on the chat bar
      await C(() => { const g = window.__ph, G = g.guide; g.save.data.stats.pets = 1; g.save.data.stats.messages = 0; G.playT = 200; G.lastEnd = -999; });
      await page.waitForFunction(() => window.__ph.guide.cur?.b.id === 'stuck-chat' && window.__ph.guide.cur.phase === 'talk', null, { timeout: 20000 });
      await wait(1500); await shot('sit-chat');
      const near = await C(() => { const w = document.querySelector('.gw-witch').getBoundingClientRect(), c = document.querySelector('.chat-wrap, .chat-bar').getBoundingClientRect(); return w.bottom > c.top - 140 && w.top < c.bottom; });
      if (!near) throw new Error('should be by the chat bar');
      await C(() => window.__ph.guide.endBeat(true));
      log('stuck nudge pops up by the chat bar');
      // lore: the first crumb, with her book
      await C(() => { const g = window.__ph, G = g.guide; g.save.data.stats.pets = 5; g.save.data.stats.messages = 3; g.save.data.stats.itemsSpawned = 1; (g.save.data.flags ||= {}).dragged = 1; G.d.seen['stuck-look'] = 1; G.d.seen.shards = 1; G.d.seen.hungry = 1; G.d.seen.friend2 = 1; G.d.seen.games = 1; G.lastEnd = -999; G.lastLore = -999; });
      await page.waitForFunction(() => window.__ph.guide.cur?.b.kind === 'lore' && window.__ph.guide.cur.phase === 'talk', null, { timeout: 30000 });
      await wait(1500); await shot('lore');
      await C(() => window.__ph.guide.endBeat(true));
      if (!(await C(() => window.__ph.save.data.guide.lore.includes('l1-eggs')))) throw new Error('lore not remembered');
      log('lore crumb told and kept');
      // unlock news: the bridge (portal entrance)
      await C(() => { const g = window.__ph; g.guide.lastEnd = -999; g.shards.add(500, 'test'); g.home.buildBridgeNow(); });
      await wait(400); await C(() => { while (window.__ph.ui.closeTopModal()); if (window.__ph.home.visiting) window.__ph.home.toggleVisit(false); });
      await page.waitForFunction(() => window.__ph.guide.cur?.b.id === 'bridge', null, { timeout: 30000 });
      await wait(450); await shot('portal-entrance');
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 5000 }); await wait(1200); await shot('bridge');
      await C(() => window.__ph.guide.endBeat(true));
      // she stays quiet while a menu is open
      await C(() => { const g = window.__ph; g.guide.lastEnd = -999; g.guide.d.seen['two-friends'] = 0; g.ui.modal('Test', document.createElement('div')); });
      await C(() => { const g = window.__ph; g.world.characters.length < 2 && g.adopt?.(); });
      await wait(9000);
      if (await C(() => !!window.__ph.guide.cur)) throw new Error('she popped in over a menu');
      await C(() => { while (window.__ph.ui.closeTopModal()); });
      log('quiet while a menu is open');
      // /guide calls her over; the notebook lists what she said
      await C(() => { const g = window.__ph; g.guide.endBeat(true); g.onCommand('guide'); });
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 8000 }); await wait(1200); await shot('summoned');
      await C(() => { window.__ph.guide.endBeat(true); window.__ph.onCommand('notebook'); }); await wait(700); await shot('notebook');
      if (!(await C(() => /Why friends hatch/.test(document.querySelector('.gw-notebook')?.textContent || '')))) throw new Error('notebook missing the lore');
      await C(() => { while (window.__ph.ui.closeTopModal()); });
      // turned off in settings: silence
      await C(() => { const g = window.__ph; g.settings.tutorial = false; g.guide.lastEnd = -999; g.guide.d.seen.magic = 0; g.save.data.magic = { ...(g.save.data.magic || {}), casts: 3 }; });
      await wait(8000);
      if (await C(() => !!window.__ph.guide.cur)) throw new Error('she appeared while turned off');
      log('notebook, summon, off switch ok');
    },
  },
  {
    // the Sparkle arena: friendly spell duels when asked (chat), from the board, and on their own
    name: 'p24-arena',
    url: '/?t=0.55&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /arena|isle|spell/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.arena.autoT = 9999; g.chat.command('/adopt hedgewitch'); g.chat.command('/adopt alchemist'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(1500);
      await C(() => window.__ph.ui.closeTopModal()); await wait(1500);
      // locked until the pond is open and 15 spells were cast
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); });
      await wait(1500);
      if (await C(() => window.__ph.isles.canUnlock('arena'))) throw new Error('arena should be locked');
      await C(() => { const g = window.__ph; g.isles.d.open.pond = true; g.isles.openIsle('pond', true); g.save.data.magic.casts = 20; });
      await C(() => window.__ph.isles.openMap()); await wait(500); await shot('map');
      await page.click('.isle-card:has-text("Sparkle arena") button'); await wait(500);
      if (!(await C(() => window.__ph.isles.isOpen('arena')))) throw new Error('arena did not open');
      await wait(6000); await shot('island');
      await C(() => { for (const c of window.__ph.world.characters) { c.brain?.set('idle', 2); } });
      // ask in chat
      await C(() => window.__ph.isles.leave(true)); await wait(1500);
      const who = await C(() => { const g = window.__ph; const c = g.world.characters[0]; g.chat.talk(c, 'can you have a magic duel?'); return c.name; });
      await wait(400);
      if (!(await C(() => !!window.__ph.arena.duel))) throw new Error('asking for a duel did not start one');
      log(`${who} started a duel when asked`);
      await page.waitForFunction(() => ['count', 'fight'].includes(window.__ph.arena.duel?.phase), null, { timeout: 90000 }).catch(async (e) => { await shot('gather-stuck'); console.log(await C(() => { const D = window.__ph.arena.duel; return JSON.stringify(D && { t: D.t, phase: D.phase, f: [D.A, D.B].map((f) => ({ n: f.c.name, x: +f.c.x.toFixed(3), y: +f.c.y.toFixed(3), sx: +f.spot.x.toFixed(3), sy: +f.spot.y.toFixed(3), tgt: f.c.target, st: f.c.brain?.state })) }); })); throw e; });
      await wait(1500); await shot('countdown');
      await page.waitForFunction(() => window.__ph.arena.duel?.phase === 'fight' && window.__ph.magic.atk.live.some((o) => o.kind === 'windup'), null, { timeout: 30000 });
      await wait(200); await shot('duel-windup');
      await page.waitForFunction(() => window.__ph.magic.atk.live.some((o) => o.kind === 'shot' || o.kind === 'strike'), null, { timeout: 30000 });
      await wait(200); await shot('duel-spell');
      await page.waitForFunction(() => window.__ph.magic.atk.live.some((o) => o.kind === 'impact'), null, { timeout: 15000 }); await wait(60); await shot('duel-hit');
      // the sparkle meter fills with hits; a full one means a big spell
      await C(() => { const D = window.__ph.arena.duel; if (D) { D.A.meter = 100; D.A.cd = 0; D.A.hp = Math.max(D.A.hp, 60); D.B.hp = Math.max(D.B.hp, 60); } });
      await page.waitForFunction(() => window.__ph.magic.atk.live.some((o) => o.kind === 'windup' && o.A.big), null, { timeout: 15000 }).catch(() => {});
      await wait(500); await shot('duel-big-windup');
      await page.waitForFunction(() => window.__ph.magic.atk.live.some((o) => o.kind === 'impact' && o.P > 1.2), null, { timeout: 15000 }).catch(() => {});
      await wait(80); await shot('duel-big-hit');
      await page.waitForFunction(() => window.__ph.arena.duel?.phase === 'end', null, { timeout: 180000 });
      await wait(2200); await shot('duel-end');
      const res = await C(() => ({ n: window.__ph.arena.d.duels, last: window.__ph.arena.d.last }));
      if (res.n !== 1) throw new Error('duel not recorded');
      log(`duel over: ${res.last.w} beat ${res.last.l}`);
      await page.waitForFunction(() => !window.__ph.arena.duel, null, { timeout: 70000 });
      // the duel board
      await C(() => window.__ph.arena.openBoard()); await wait(400); await shot('board');
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // on their own
      await C(() => { const g = window.__ph; for (const c of g.world.characters) c.brain?.set('idle', 2); g.arena.autoT = 0; });
      await wait(1500);
      let auto = await C(() => !!window.__ph.arena.duel);
      if (!auto) { await C(() => { window.__ph.arena.autoT = 0; }); await wait(1500); auto = await C(() => !!window.__ph.arena.duel); }
      log(`friends start a duel on their own: ${auto}`);
      if (!auto) throw new Error('no autonomous duel');
      await C(() => window.__ph.arena.stop()); await wait(500);
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    // the first rift: the portal is locked until the Guide Witch's star spell tears the sky, she explains, the first fight, unlock
    name: 'r1-rift',
    url: '/?t=0.5&weather=clear&nointro&rift',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await C(() => { window.__phE2EGuide = 1; });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForSelector('.gw-story.in', { timeout: 60000 });
      for (let k = 0; k < 16 && await C(() => !!document.querySelector('.gw-story.in')); k++) { await page.click('.gw-story-next').catch(() => {}); await wait(400); }
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && !window.__ph.hatch && !window.__ph.world.egg, null, { timeout: 40000 });
      await C(() => { const g = window.__ph; for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.isles.autoT = 9999; g.arena.autoT = 9999; g.summon.autoT = 9999; });
      // locked at first: no Portal panel, commands refuse
      if (await C(() => !window.__ph.battle.locked || !!window.__ph.panels?.portal)) throw new Error('portal should start locked');
      if (await C(() => window.__ph.battle.start({ mode: 'endless' })) !== false) throw new Error('start should refuse while locked');
      // say hello first
      await page.waitForFunction(() => !!window.__ph.guide.cur, null, { timeout: 30000 });
      for (let k = 0; k < 12 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(300); }
      await page.waitForFunction(() => !window.__ph.guide.cur && window.__ph.guide.done, null, { timeout: 10000 });
      // not yet: too early in the game
      await wait(3000);
      if (await C(() => !!window.__ph.battle.preview || window.__ph.guide.cur?.b.id === 'rift')) throw new Error('rift came too early');
      // time passes (about 25 minutes of play)
      await C(() => { window.__ph.battle.d.playS = 26 * 60; });
      await page.waitForFunction(() => window.__ph.guide.cur?.b.id === 'rift', null, { timeout: 30000 });
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 8000 });
      await wait(1500); await shot('spell');
      for (let k = 0; k < 8 && await C(() => !window.__ph.battle.preview); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(500); }
      await page.waitForFunction(() => !!window.__ph.battle.preview, null, { timeout: 8000 });
      await wait(4500); await shot('rip');
      for (let k = 0; k < 3; k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(400); }
      await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(1800); await shot('explain');
      for (let k = 0; k < 14 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(400); }
      // the first fight starts by itself, through the same portal
      await page.waitForFunction(() => window.__ph.battle.B?.rift, null, { timeout: 15000 });
      await wait(5000); await shot('fight');
      await C(() => { window.__ph.battle.speed = 3; });
      await page.waitForFunction(() => !window.__ph.battle.B, null, { timeout: 240000 });
      const kinds = await C(() => [...new Set(Object.keys(window.__ph.battle.d.seen).map((id) => window.__ph.battle.d.seen[id] && window.__ph.battle.d.seen[id] && id))]);
      const tribes = await C(() => import('/js/battle/gloomlings.js').then((m) => [...new Set(Object.keys(window.__ph.battle.d.seen).map((id) => m.FOE[id]?.tribe))]));
      if (tribes.length < 3) throw new Error('first rift should bring a mix of tribes: ' + tribes + ' / ' + kinds);
      await page.waitForFunction(() => window.__ph.battle.d.unlocked && !!window.__ph.panels?.portal, null, { timeout: 5000 });
      await page.waitForFunction(() => window.__ph.guide.cur?.b.id === 'rift-after', null, { timeout: 30000 });
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 8000 });
      await wait(1500); await shot('after');
      for (let k = 0; k < 10 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(400); }
      if (await C(() => !!window.__ph.save.data.battle.trials[0])) throw new Error('rift should not write a trial');
      await page.click('.pm-btn[data-tab="portal"]'); await wait(500); await shot('portal-tab');
      log('locked, rift beat, first fight, unlocked ok');
    },
  },
  {
    // the sky dock is easy to miss: a Visitors button in the Friends tab, and the Guide Witch mentions it once
    name: 'v1-dockhint',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await C(() => { window.__phE2EGuide = 1; });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForSelector('.gw-story.in', { timeout: 60000 });
      for (let k = 0; k < 16 && await C(() => !!document.querySelector('.gw-story.in')); k++) { await page.click('.gw-story-next').catch(() => {}); await wait(400); }
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && !window.__ph.hatch && !window.__ph.world.egg, null, { timeout: 40000 });
      await C(() => { const g = window.__ph; for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.visitors.checkT = 9999; g.isles.autoT = 9999; g.arena.autoT = 9999; g.summon.autoT = 9999; });
      await page.waitForFunction(() => !!window.__ph.guide.cur, null, { timeout: 30000 });
      for (let k = 0; k < 12 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(300); }
      // bridge up, enough shards, a couple of minutes in: she mentions the dock
      await C(() => { const g = window.__ph; g.shards.add(150, 'test'); g.home.buildBridgeNow(); g.guide.playT = Math.max(g.guide.playT, 400); g.guide.lastEnd = 0; for (const id of ['shards', 'friend2', 'hungry']) g.guide.d.seen[id] = 1; });
      const other = [];
      for (let k = 0; k < 200 && await C(() => window.__ph.guide.cur?.b.id !== 'sky-dock'); k++) {
        const id = await C(() => window.__ph.guide.cur?.b.id);
        if (id) { if (!other.includes(id)) other.push(id); await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 1500 }).catch(() => {}); }
        else await C(() => { window.__ph.guide.lastEnd = -999; });   // skip her cooldown between beats (headless runs slow)
        await wait(400);
      }
      if (await C(() => window.__ph.guide.cur?.b.id !== 'sky-dock')) throw new Error('no sky-dock beat; saw ' + other.join(',') + ' ' + JSON.stringify(await C(() => ({ seen: window.__ph.guide.d.seen['sky-dock'], when: (() => { const g = window.__ph; return [!!g.home?.d?.bridge, !g.visitors?.d?.built?.dock, g.shards?.n, g.guide.playT]; })() }))));
      if (other.length) log('other beats first: ' + other.join(','));
      await page.waitForFunction(() => window.__ph.guide.cur?.phase === 'talk', null, { timeout: 8000 });
      await wait(1500); await shot('hint-dock');
      await page.click('.gw-bubble:not(.gw-bubble-out)').catch(() => {}); await wait(300); await page.click('.gw-bubble:not(.gw-bubble-out)').catch(() => {});
      await page.waitForFunction(() => window.__ph.guide.cur?.i === 1 && window.__ph.guide.cur.phase === 'talk', null, { timeout: 8000 });
      await wait(1500); await shot('hint-tab');
      for (let k = 0; k < 6 && await C(() => !!window.__ph.guide.cur); k++) { await page.click('.gw-bubble:not(.gw-bubble-out)', { timeout: 2000 }).catch(() => {}); await wait(300); }
      // the button in the Friends tab opens the visitor book, where the dock can be built
      await page.click('.pm-btn[data-tab="friends"]'); await wait(500);
      await page.locator('.gw-vis-btn').scrollIntoViewIfNeeded(); await wait(300); await shot('friends-tab');
      await page.click('.gw-vis-btn'); await wait(700);
      if (!await C(() => window.__ph.ui.modalOpen)) throw new Error('visitor book should open');
      await shot('book');
      await page.click('button:has-text("Build · 60")'); await wait(800);
      if (!await C(() => window.__ph.visitors.d.built.dock)) throw new Error('dock should be built');
      log('dock hint, Friends button, visitor book, dock built ok');
    },
  },
  {
    // the Summoning Arena: Professor Bramblewick, every creature's arrival, a win, and a cozy loss (poofed home to nap)
    name: 's1-summon',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /summon|arena|prof/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.arena.autoT = 9999; g.summon.autoT = 9999; g.chat.command('/adopt hedgewitch'); g.chat.command('/adopt alchemist'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(1200);
      await C(() => window.__ph.ui.closeTopModal()); await wait(800);
      if (await C(() => !!window.__ph.summon.prof)) throw new Error('professor should not exist before the arena opens');
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); g.isles.d.open.pond = true; g.isles.openIsle('pond', true); g.isles.d.open.arena = true; g.isles.openIsle('arena', true); });
      await wait(4500); await C(() => { const g = window.__ph; if (g.home?.visiting) g.home.toggleVisit(false); }); await wait(1000);
      for (let i = 0; i < 4 && !(await C(() => window.__ph.isles.visiting === 'arena' && window.__ph.summon.d.met)); i++) { await C(() => { if (window.__ph.isles.visiting !== 'arena') window.__ph.isles.visit('arena'); }); await wait(4000); }
      if (!(await C(() => !!window.__ph.summon.prof))) throw new Error('no professor on the arena');
      await page.waitForFunction(() => window.__ph.summon.d.met, null, { timeout: 15000 }).catch(async (e) => { console.log(await C(() => { const g = window.__ph; return JSON.stringify({ v: g.isles.visiting, sc: g.scene, m: g.ui.modals.length, mt: g.summon.metT, t: [...document.querySelectorAll('.modal h2, .modal-title')].map((x) => x.textContent) }); })); await shot('met-stuck'); throw e; });
      await wait(600); await shot('prof-hello');
      await wait(6000); await shot('prof-explains');
      const said = await C(() => window.__ph.chat.log?.filter?.((l) => /Bramblewick/.test(l.who || '')).length ?? -1);
      log(`professor met (log lines: ${said})`);
      // the panel
      await C(() => { for (const m of document.querySelectorAll('.modal')) window.__ph.ui.closeTopModal(); window.__ph.summon.openPanel(); }); await wait(600);
      if (!(await page.$('.summon-panel .sm-ladder'))) throw new Error('summon panel missing');
      await shot('panel');
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // every creature's arrival
      for (let k = 0; k < 12; k++) {
        const name = await C((k) => { const g = window.__ph, S = g.summon, c = g.world.characters[0], o = g.isles.objs.arena; S.stop(); c.exhaustedT = 0; c.x = o.center.x - o.side; c.y = o.center.y + 0.02; c.stop?.(); S.start(c, { k }); return S.S?.T.name; }, k);
        if (!name) throw new Error('summon did not start at ' + k);
        await page.waitForFunction(() => window.__ph.summon.S?.phase === 'summon' && window.__ph.summon.S.sumT > 2.2, null, { timeout: 30000 });
        if (k === 0 || k === 6) await shot(`gather-energy-${k}`);
        await page.waitForFunction(() => window.__ph.summon.S?.flash && window.__ph.summon.S.sumT > 3.75, null, { timeout: 10000 });
        if (k < 3 || k % 3 === 0) await shot(`rise-${k}`);
        await page.waitForFunction(() => window.__ph.summon.S?.phase === 'fight', null, { timeout: 10000 });
        await wait(1500); await shot(`creature-${k}`);
        log(`${k}: ${name} arrived`);
      }
      // a full fight that the witch wins
      const r1 = await C(() => { const g = window.__ph, S = g.summon, c = g.world.characters[0], o = g.isles.objs.arena; S.stop(); S.ws(c).top = 0; c.x = o.center.x - o.side; c.y = o.center.y + 0.02; return S.start(c, { asked: true }); });
      if (!r1) throw new Error('could not start the training fight');
      await page.waitForFunction(() => window.__ph.summon.S?.phase === 'fight', null, { timeout: 60000 });
      await page.waitForFunction(() => window.__ph.magic.atk.live.some((o) => o.kind === 'impact'), null, { timeout: 20000 }); await wait(80); await shot('fight-hit');
      await wait(2500); await shot('fight');
      await C(() => { const S = window.__ph.summon.S; S.cr.hp = 3; S.wit.hp = S.wit.max; });
      await page.waitForFunction(() => window.__ph.summon.S?.phase === 'end', null, { timeout: 30000 });
      await wait(1800); await shot('win');
      const w1 = await C(() => { const g = window.__ph, w = g.summon.ws(g.world.characters[0]); return { top: w.top, xp: w.xp, lvl: w.lvl, shelf: g.summon.d.shelf.length }; });
      log(`after win: ${JSON.stringify(w1)}`);
      if (w1.top !== 1 || !w1.shelf) throw new Error('win not recorded');
      await page.waitForFunction(() => !window.__ph.summon.S, null, { timeout: 60000 });
      // a cozy loss: exhausted, the professor comes over, poof, home for a nap
      await C(() => { const g = window.__ph, S = g.summon, c = g.world.characters[0], o = g.isles.objs.arena; c.x = o.center.x - o.side; c.y = o.center.y + 0.02; S.start(c, { asked: true }); });
      await page.waitForFunction(() => window.__ph.summon.S?.phase === 'fight', null, { timeout: 60000 });
      await C(() => { const S = window.__ph.summon.S; S.wit.hp = 1; S.wit.shield = 0; S.w.st.spd = 0; S.cr.cd = 0; });
      await page.waitForFunction(() => window.__ph.summon.S?.phase === 'end', null, { timeout: 40000 });
      await wait(1500); await shot('exhausted');
      await wait(2000); await shot('prof-comforts');
      await page.waitForFunction(() => window.__ph.world.characters[0].exhaustedT > Date.now(), null, { timeout: 40000 }).catch(() => {});
      const home = await C(() => { const g = window.__ph, c = g.world.characters[0]; return { y: +c.y.toFixed(2), sleep: c.brain?.state, ex: c.exhaustedT > Date.now(), losses: g.summon.ws(c).losses[1] }; });
      log(`after loss: ${JSON.stringify(home)}`);
      if (!home.ex || home.losses !== 1) throw new Error('loss not handled');
      if (await C(() => window.__ph.summon.start(window.__ph.world.characters[0]))) throw new Error('exhausted witch should be resting');
      await C(() => window.__ph.isles.leave(true)); await wait(2500); await shot('napping');
      await page.waitForFunction(() => !window.__ph.summon.S, null, { timeout: 60000 });
      // a level-up and spending a training point
      await C(() => { const g = window.__ph, c = g.world.characters[1]; g.summon.addXp(c, 200); g.summon.openPanel(c); }); await wait(600);
      const pts = await C(() => window.__ph.summon.ws(window.__ph.world.characters[1]).pts);
      await page.click('.sm-stat .pm-chip'); await wait(300);
      const pts2 = await C(() => window.__ph.summon.ws(window.__ph.world.characters[1]).pts);
      if (!(pts > 0 && pts2 === pts - 1)) throw new Error(`training point not spent ${pts} → ${pts2}`);
      await shot('panel-train');
      await C(() => window.__ph.ui.closeTopModal());
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    // attack spells: every spell's wind-up, flight and impact in the arena, then the new spells inside a portal battle
    name: 'm1-attacks',
    url: '/?t=0.5&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /attack|spell|arena|battle/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); g.chat.command('/adopt alchemist'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(1200);
      await C(() => window.__ph.ui.closeTopModal()); await wait(800);
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); g.isles.d.open.pond = true; g.isles.openIsle('pond', true); g.isles.d.open.arena = true; g.isles.openIsle('arena', true); g.arena.autoT = 9999; });
      await wait(4500); await C(() => { const g = window.__ph; if (g.home?.visiting) g.home.toggleVisit(false); }); await wait(1500);
      await C(() => window.__ph.isles.visit('arena')); await wait(6000);
      if (!(await C(() => window.__ph.isles.visiting === 'arena'))) throw new Error('camera did not go to the arena');
      await shot('arena');
      // two friends on the duel pads
      const ok = await C(() => {
        const g = window.__ph, o = g.isles.objs.arena, cs = g.world.characters.slice(0, 2); if (cs.length < 2) return false;
        cs.forEach((c, i) => { const k = i ? 1 : -1; c.isleStay = { id: 'arena', until: Date.now() + 600000 }; c.brain?.set?.('use', 9999); c.x = o.center.x + k * o.side; c.y = o.center.y + 0.02; c.stop?.(); c.anim.sleeping = false; });
        cs[0].lookAt(cs[1].x, cs[1].y, 999); cs[1].lookAt(cs[0].x, cs[0].y, 999);
        return true;
      });
      if (!ok) throw new Error('need two friends');
      await wait(1500); await shot('pads');
      const spells = ['fireball', 'lightning', 'wind_slice', 'water_wave', 'rock_spikes', 'ice_shards', 'arcane_orb', 'star_arrow', 'cyclone', 'meteor'];
      for (const id of spells) {
        const info = await C(async (id) => {
          const { ATTACKS } = await import('/js/magic/attacks.js');
          const g = window.__ph, AF = g.magic.atk, A = ATTACKS[id], [a, b] = g.world.characters, o = g.isles.objs.arena;
          [a, b].forEach((c, i) => { c.x = o.center.x + (i ? 1 : -1) * o.side; c.y = o.center.y + 0.02; c.stop?.(); c.brain?.set?.('use', 9999); });
          a.lookAt(b.x, b.y, 999); b.lookAt(a.x, a.y, 999);
          const h = AF.windup(a, A, A.wind);
          window.__hit = 0;
          setTimeout(() => { h.release(true); const hand = AF.hand(a), dest = { x: b.x, y: b.y, z: b.headHeight * 0.55 }; AF.fly(A, hand, dest, { power: 1, onHit: () => { window.__hit = performance.now(); } }); }, A.wind * 1000);
          return { wind: A.wind, form: A.form, delay: A.delay || 0 };
        }, id);
        await wait(info.wind * 1000 - 120); await shot(`${id}-1-windup`);
        const tele = ['sky', 'spikes', 'meteor'].includes(info.form);
        await wait(tele ? info.delay * 700 + 120 : 260); await shot(`${id}-2-travel`);
        await page.waitForFunction(() => window.__hit > 0, null, { timeout: 8000 });
        await wait(70); await shot(`${id}-3-impact`);
        await wait(1300);
        const live = await C(() => window.__ph.magic.atk.live.length + window.__ph.magic.atk.puffs.length);
        log(`${id}: ok (${live} fx left after 1.3 s)`);
      }
      // support: shield dome + healing light
      await C(() => { const g = window.__ph, [a, b] = g.world.characters; window.__sh = true; g.magic.atk.shield(a, () => window.__sh); g.magic.atk.heal(b); });
      await wait(500); await shot('support');
      await C(() => { window.__sh = false; }); await wait(600);
      // big spells
      for (const id of ['solar_flare', 'thunderstorm', 'great_wave', 'moon_orb']) {
        await C(async (id) => { const { ATTACKS } = await import('/js/magic/attacks.js'); const g = window.__ph, AF = g.magic.atk, A = ATTACKS[id], [a, b] = g.world.characters; window.__hit = 0; AF.fly(A, AF.hand(a), { x: b.x, y: b.y, z: b.headHeight * 0.55 }, { power: 1.2, onHit: () => { window.__hit = 1; } }); }, id);
        await wait(380); await shot(`${id}-travel`);
        await page.waitForFunction(() => window.__hit > 0, null, { timeout: 8000 }); await wait(90); await shot(`${id}-impact`);
        await wait(1400);
      }
      const left = await C(() => { const AF = window.__ph.magic.atk; return { live: AF.live.length, puffs: AF.puffs.length, kids: AF.root.children.length }; });
      log(`after the gallery: ${JSON.stringify(left)}`);
      if (left.kids > 12) throw new Error('spell effects did not clean up: ' + JSON.stringify(left));
      await C(() => { for (const c of window.__ph.world.characters) { c.brain?.set?.('idle', 2); c.isleStay = null; c.x = (Math.random() - 0.5) * 0.4; c.y = 0.1 + (Math.random() - 0.5) * 0.3; c.stop?.(); } window.__ph.isles.leave(true); }); await wait(2500);
      // inside a portal battle the friends throw the same spells (wind-up, element shapes, sweeps and strikes)
      await page.click('.pm-btn[data-tab="portal"]'); await wait(400);
      await page.click('.pm-body button:has-text("Portal Mode")'); await wait(400);
      await page.click('.bt-chips button:has-text("Gentle")'); await page.click('.bt-chips button:has-text("Small")');
      await page.click('.bt-go'); await wait(500);
      await page.waitForFunction(() => window.__ph.battle.B?.foes.filter((f) => !f.dead).length >= 2, null, { timeout: 60000 });
      const seen = new Set();
      for (let i = 0; i < 40 && seen.size < 4; i++) {
        const k = await C(() => (window.__ph.battle.B?.proj || []).filter((p) => p.atk).map((p) => p.kind + ':' + p.atk));
        k.forEach((x) => seen.add(x));
        if (i === 6) await shot('battle-spells');
        await wait(400);
      }
      // force one of each landing style so we see them in the battle too
      await C(async () => { const { ATTACKS } = await import('/js/magic/attacks.js'); const b = window.__ph.battle, B = b.B, w = [...B.ws.values()][0], f = B.foes.find((x) => !x.dead); if (!w || !f) return; b.fire(w, f, ATTACKS.lightning, 'tinker', 5, false, false); b.fire(w, f, ATTACKS.water_wave, 'nature', 5, false, false); });
      await wait(420); await shot('battle-strike-wave');
      await C(() => { const b = window.__ph.battle, B = b.B, w = [...B.ws.values()][0], f = B.foes.find((x) => !x.dead); if (w && f) { window.__ph.magic.md(w.c).mana = 100; b.bigSpell(w, f); } });
      await wait(1100); await shot('battle-big');
      log(`battle spells seen: ${[...seen].join(', ')}`);
      if (!seen.size) throw new Error('no attack spells in battle');
      await C(() => window.__ph.battle.end('closed')); await wait(800);
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    // the sky dock: airships moor, guests walk down the gangplank, roam and chat, and Nutmeg's market visits
    name: 'w6-skydock',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const warns = [];
      page.on('console', (m) => { if (m.type() === 'warning' && /visitor|market/i.test(m.text())) warns.push(m.text()); });
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.hobbies.nextT = 9999; g.games.inviteT = 9999; const L = g.life; L.choreT = L.groupT = L.dreamT = L.collectT = L.checkT = 9999; g.progress.storyT = g.progress.roomT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(2000);
      const inv = (id) => C(async (id) => { const { VISITOR_BY } = await import('/js/life/visitors.js'); const V = window.__ph.visitors; if (V.cur) V.remove(); V.arrive(VISITOR_BY[id]); }, id);
      const stay = () => page.waitForFunction(() => window.__ph.visitors.cur?.phase === 'stay', null, { timeout: 60000 });
      const gone = () => page.waitForFunction(() => !window.__ph.visitors.cur, null, { timeout: 60000 });
      // before the dock: Nutmeg comes by cart over the bridge, and her stall pops up while she's here
      if (await C(() => window.__ph.market.here)) throw new Error('stall is up before anyone visited');
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); });
      await wait(2000); await C(() => window.__ph.home.toggleVisit(false)); await wait(1500);
      await C(() => { const g = window.__ph; g.pocketMenu?.show?.('shop'); }); await wait(500); await shot('catalogue-away');
      await C(() => window.__ph.pocketMenu?.close?.()); await wait(300);
      await inv('nutmeg');
      if (await C(() => window.__ph.visitors.cur.V.how) !== 'walk') throw new Error('nutmeg should walk in before the dock');
      await page.waitForFunction(() => window.__ph.market.here, null, { timeout: 60000 }); await wait(1600);
      await C(() => { const g = window.__ph; if (g.home.visiting) g.home.toggleVisit(false); g.renderer.setView(-0.5, 0.2, true, 0.6); }); await wait(2200); await shot('stall-up'); await C(() => window.__ph.renderer.setView(0, 0, false));
      await C(() => document.querySelector('.vis-talk').click()); await wait(500);
      if (!(await C(() => !!document.querySelector('.mk-grid')))) throw new Error('stall did not open the market');
      await shot('market-here');
      await C(() => window.__ph.ui.closeTopModal()); await wait(300);
      await C(() => window.__ph.visitors.leave()); await wait(2500);
      if (await C(() => window.__ph.market.here)) throw new Error('stall did not pack away');
      await gone(); log('nutmeg visited by cart, stall up and packed away');
      // build the sky dock
      await C(() => window.__ph.chat.command('/visitors')); await wait(500);
      await page.click('.vis-struct:has-text("Sky dock") button'); await wait(400);
      if (!(await C(() => !!window.__ph.visitors.d.built.dock))) throw new Error('dock not built');
      await C(() => window.__ph.ui.closeTopModal()); await wait(300);
      await C(() => { const g = window.__ph; if (g.home.visiting) g.home.toggleVisit(false); const D = g.visitors.dockGeo(); g.renderer.setView(D.end.x * 0.8, D.end.y * 0.8, true, 0.55); }); await wait(2200); await shot('dock');
      // an airship-only guest: sails in, moors, gangplank out, walks down onto the deck
      await inv('pemberton');
      await wait(3000); await shot('airship-in');
      await page.waitForFunction(() => window.__ph.visitors.cur?.phase === 'walk', null, { timeout: 30000 });
      await C(() => { const g = window.__ph, D = g.visitors.dockGeo(); g.renderer.setView(D.moor.x, D.moor.y, true, 0.32); }); await wait(2200); await shot('ship-close');
      await C(() => { const g = window.__ph, D = g.visitors.dockGeo(); g.renderer.setView(D.end.x * 0.8, D.end.y * 0.8, true, 0.55); });
      await wait(400); await shot('gangplank');
      const plank = await C(() => window.__ph.visitors.structs.dock.userData.plank.scale.z);
      if (plank < 0.5) throw new Error('gangplank did not slide out: ' + plank);
      await wait(1800); await shot('on-deck');
      await stay(); log('pemberton came down the gangplank');
      await shot('ship-moored');
      await C(() => window.__ph.renderer.setView(0, 0, false));
      await C(() => { const V = window.__ph.visitors; V.cur.roamT = 0; }); await wait(6000); await shot('roam');
      const roamed = await C(() => { const c = window.__ph.visitors.cur.c; return Math.hypot(c.x - -0.05, c.y - 0.42) > 0.05 || !!window.__ph.visitors.cur.goal; });
      log(`visitor roams to friends: ${roamed}`);
      await C(() => document.querySelector('.vis-talk').click()); await wait(400); await shot('souvenirs');
      await page.click('.vis-shop .shop-card:has-text("postcard") button'); await wait(500);
      if (!(await C(() => window.__ph.life.d.mail.some((m) => /Pemberton/.test(m.from))))) throw new Error('no postcard');
      await page.click('.vis-shop button:has-text("Wave goodbye")'); await wait(2500);
      await shot('walk-back');
      await gone(); log('pemberton sailed away');
      // Nutmeg after the dock: by airship
      await inv('nutmeg');
      if (await C(() => window.__ph.visitors.cur.V.how) !== 'airship') throw new Error('nutmeg should fly in once the dock is built');
      await page.waitForFunction(() => window.__ph.market.here, null, { timeout: 160000 }).catch(async (e) => { console.log('      nutmeg stuck', await C(() => { const C = window.__ph.visitors.cur; return C && JSON.stringify({ ph: C.phase, t: C.t, wait: C.wait, x: C.x, y: C.y, z: C.z, path: C.path, fps: JSON.stringify(window.__ph.fps), gt: window.__ph.time, ren: window.__ph.renderer.renderer?.info?.render, ship: C.ship && { x: C.ship.position?.x, z: C.ship.position?.z } }); })); throw e; }); log('nutmeg flew in and set up');
      await C(() => window.__ph.visitors.leave()); await gone();
      // Biscuit rates the hollow
      await inv('biscuit'); await stay();
      const s0 = await C(() => window.__ph.shards.n);
      await C(() => document.querySelector('.vis-talk').click()); await wait(300);
      await page.click('.vis-shop .shop-card:has-text("Rate my hollow") button'); await wait(800); await shot('biscuit');
      if ((await C(() => window.__ph.shards.n)) <= s0) throw new Error('no tip from biscuit');
      await page.keyboard.press('Escape');
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 4).join(' | '));
    },
  },
  {
    // every school flies and lands in its own style; battle shots are real 3D spells too
    name: 'p23-spells',
    url: '/?t=0.8&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.games.inviteT = 9999; g.visitors.checkT = 9999; g.chat.command('/adopt hedgewitch'); for (const c of g.world.characters) { g.magic.autoT.set(c.id, 9999); c.brain?.set('idle', 60); c.stop(); c.x = -0.5; c.y = 0.2; } g.renderer.setFocus(0, 0.05, true); });
      await C(() => window.__ph.ui.closeTopModal()); await wait(2500);
      await C(() => { const g = window.__ph; for (const c of g.world.characters) { g.magic.autoT.set(c.id, 9999); c.brain?.set('idle', 60); c.stop(); c.x = -0.5; c.y = 0.2; } });
      await wait(800);
      for (const school of ['sparkle', 'mischief', 'nature', 'tinker', 'dream', 'star']) {
        await C(async (school) => { const { SCHOOLS } = await import('/js/magic/spells.js'); const v = window.__ph.magic.vis; const S = SCHOOLS[school]; const cols = S.cols || [S.col || '#ffe39b', '#fffaf0'];
          window.__hit = 0; v.bolt({ x: -0.45, y: 0.15, z: 0.1 }, { x: 0.4, y: 0.0, z: 0.05 }, cols, { power: 1.1, school, onHit: () => { window.__hit = 1; v.impact({ x: 0.4, y: 0, z: 0.05 }, cols, 1.1, school); } }); }, school);
        await wait(school === 'dream' ? 520 : 420); await shot('flight-' + school);
        await page.waitForFunction(() => window.__hit, null, { timeout: 8000 }); await wait(160); await shot('land-' + school);
        await wait(1300);
      }
      log('all six schools fly and land');
      // a real cast through magic.cast still works
      await C(async () => { const { SPELL } = await import('/js/magic/spells.js'); const g = window.__ph, a = g.world.characters[0]; g.magic.md(a).mana = 100; window.__r = null; g.magic.cast(a, SPELL.heart_bloom, { target: a, from: 'player', force: 'ok' }).then((r) => { window.__r = r || 'done'; }); });
      await page.waitForFunction(() => window.__r, null, { timeout: 20000 });
      // battle projectiles are 3D now
      await C(() => { const g = window.__ph; g.shards.add?.(500); });
      await page.click('.pm-btn[data-tab="portal"]'); await wait(400);
      await page.click('.pm-body button:has-text("Portal Mode")'); await wait(400);
      await page.click('.bt-chips button:has-text("Gentle")'); await page.click('.bt-chips button:has-text("Small")');
      await page.click('.bt-go'); await wait(500);
      await page.waitForFunction(() => window.__ph.battle.B?.proj.some((p) => p.vis && p.vis !== 1), null, { timeout: 90000 });
      await wait(250); await shot('battle-spells');
      const n = await C(() => window.__ph.magic.vis.live.filter((o) => o.kind === 'follow').length + window.__ph.magic.atk.live.filter((o) => o.kind === 'shot' || o.kind === 'strike').length);
      if (!n) throw new Error('no 3D battle spells');
      log(`battle spells in flight: ${n}`);
      await C(() => window.__ph.battle.end?.('quit')); await wait(800);
    },
  },
  {
    name: 'p22-items-fish',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      const say = async (t, ms = 1200) => { await page.fill('.chat-input', t); await page.press('.chat-input', 'Enter'); await wait(ms); };
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.isles.autoT = 9999; g.games.inviteT = 9999; g.visitors.checkT = 9999; });
      const still = () => C(() => { for (const c of window.__ph.world.characters) { c.brain?.set('idle', 60); c.stop(); c.x = -0.45; c.y = -0.1; } });
      const under = (pt) => C((pt) => { const g = window.__ph; return JSON.stringify({ c: g.world.characterAt(pt.x, pt.y)?.name || null, it: g.items.itemAt?.(pt.x, pt.y)?.name || null, pt }); }, pt);
      const spawnAt = async (name, x, y) => { await still(); await C(() => document.querySelector('.item-actions')?.classList.add('hidden')); return spawnAt0(name, x, y); };
      const spawnAt0 = (name, x, y) => C(async ([name, x, y]) => { const g = window.__ph; const { resolveItem } = await import('/js/catalogue.js'); const r = await resolveItem(name); const [it] = g.items.spawn(r.spec, 1, { x, y }); window.__it = it; return !!it; }, [name, x, y]);
      const grabPt = async () => { let q0 = await itPt(), q; for (let k = 0; k < 30; k++) { await wait(200); q = await itPt(); if (Math.hypot(q.x - q0.x, q.y - q0.y) < 1) break; q0 = q; } return C((p) => { const g = window.__ph; for (const [dx, dy] of [[0, 0], [0, 6], [0, -6], [5, 0], [-5, 0], [0, 12], [0, -12]]) if (g.items.itemAt(p.x + dx, p.y + dy) === window.__it) return { x: p.x + dx, y: p.y + dy }; return p; }, q); };
      const itPt = () => C(() => { const it = window.__it; it.vx = it.vy = 0; if ('vz' in it) it.vz = 0; return window.__ph.renderer.project(it.x, it.y, (it.z || 0) + (it.h || 0.04) * 0.5); });
      await still();
      // ---- tap a thing: Put away
      await spawnAt('cupcake', 0.25, 0.3); await wait(1500);
      let p = await itPt(); await page.mouse.click(p.x, p.y); await wait(500);
      if (!(await C(() => !!document.querySelector('.item-actions:not(.hidden)')))) throw new Error('no item actions chip ' + await under(p));
      await shot('item-actions');
      await page.click('.item-act:has-text("Put away")'); await wait(600);
      if (!(await C(() => window.__it.dead))) throw new Error('put away did not remove');
      log('tap → put away ok');
      // ---- drag into the basket
      await spawnAt('teddy bear', 0.05, 0.2); await wait(1500);
      p = await grabPt(); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 10, p.y + 5, { steps: 3 }); await wait(200);
      const b = await C(() => { const r = document.querySelector('.put-away-zone').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; });
      if (!b.w) throw new Error('basket did not appear while dragging ' + await under(p) + await C((p) => { const e = document.elementFromPoint(p.x, p.y); return ' el=' + (e?.tagName + '.' + e?.className) + ' drag=' + !!window.__ph.items.drag + ' modal=' + window.__ph.ui.modalOpen + ' it=' + JSON.stringify({ d: window.__it.dead, cb: window.__it.carriedBy?.name, wb: window.__it.wornBy?.name, x: window.__it.x, y: window.__it.y, z: window.__it.z, held: window.__it.held }); }, p));
      await page.mouse.move(b.x, b.y, { steps: 12 }); await wait(250); await shot('basket'); const dbgB = await C(() => JSON.stringify({ over: document.querySelector('.put-away-zone').className, drag: !!window.__ph.items.drag, lp: window.__ph.items.lastPt })); await page.mouse.up(); await wait(600);
      if (!(await C(() => window.__it.dead))) throw new Error('basket did not tidy it away ' + dbgB);
      log('drag → basket ok');
      // ---- tap food: Feed
      await C(() => { window.__ph.world.characters[0].brain.s.hunger = 80; });
      await C(() => { const c = window.__ph.world.characters[0]; c.x = -0.45; c.y = -0.1; });
      await spawnAt('apple', 0.05, 0.2); await wait(1500);
      p = await grabPt(); await page.mouse.click(p.x, p.y); await wait(500);
      await page.click('.item-act:has-text("Feed")'); await wait(400);
      const st1 = await C(() => window.__ph.world.characters[0].brain.state);
      if (st1 !== 'eat') throw new Error('feed button did not make her eat: ' + st1);
      await page.waitForFunction(() => window.__it.dead, null, { timeout: 20000 });
      log('tap → feed ok');
      // ---- drag food onto her
      await still(); await wait(300);
      await spawnAt('cookie', 0.05, 0.2); await wait(1500);
      p = await grabPt();
      const cp = await C(() => { const c = window.__ph.world.characters[0]; return window.__ph.renderer.project(c.x, c.y, 0.02); });
      await page.mouse.move(p.x, p.y); await page.mouse.down(); await wait(100);
      if (!(await C(() => !!window.__ph.items.drag))) { await page.mouse.up(); await wait(300); p = await grabPt(); await page.mouse.move(p.x, p.y); await page.mouse.down(); await wait(100); }
      if (!(await C(() => !!window.__ph.items.drag))) throw new Error('could not grab the cookie ' + await under(p));
      await page.mouse.move(cp.x, cp.y, { steps: 25 }); await wait(300);
      const cp2 = await C(() => { const c = window.__ph.world.characters[0]; return window.__ph.renderer.project(c.x, c.y, 0.02); });   // she may have shuffled
      await page.mouse.move(cp2.x, cp2.y, { steps: 6 }); await wait(400); await page.mouse.up(); await wait(400);
      const st2 = await C(() => window.__ph.world.characters[0].brain.state);
      if (st2 !== 'eat') throw new Error('dropping food on her did not feed her: ' + st2 + ' ' + await C(() => JSON.stringify({ dead: window.__it.dead, it: [window.__it.x, window.__it.y], c: [window.__ph.world.characters[0].x, window.__ph.world.characters[0].y] })));
      log('drag food → eats ok');
      // ---- the pond: ask her to go fishing
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); });
      await wait(1200);
      await C(() => { document.querySelector('.modal-x, .modal-close')?.click(); window.__ph.isles.unlock('pond'); });
      await page.waitForFunction(() => window.__ph.isles.isWalkable('pond'), null, { timeout: 8000 });
      await still();
      await say("let's go fishing!", 800);
      if (!(await C(() => !!window.__ph.isles.fishing))) throw new Error('chat did not start fishing');
      await page.waitForFunction(() => ['wait', 'catch'].includes(window.__ph.isles.fishing?.phase), null, { timeout: 90000 });
      await wait(1500);
      const rod = await C(() => { const F = window.__ph.isles.fishing, c = F?.c; return { sit: !!c?.anim.sitting, rod: !!c?.model?.propG, line: !!window.__ph.isles.fishLine?.visible }; });
      if (!rod.sit || !rod.rod || !rod.line) throw new Error('fishing pose missing: ' + JSON.stringify(rod));
      await shot('dock-fishing');
      log('sitting on the dock with a rod');
      await C(() => { const F = window.__ph.isles.fishing; F.bite = Math.min(F.bite, F.t + 0.5); });
      await page.waitForFunction(() => !window.__ph.isles.fishing, null, { timeout: 20000 });
      if (await C(() => !!window.__ph.world.characters[0].model.propG)) throw new Error('rod not put away');
      log('caught one and put the rod away');
      // ---- the fishing minigame
      await C(() => window.__ph.isles.leave?.(true)); await wait(800);
      await C(() => window.__ph.games.start('fishing', 'play'));
      await page.waitForSelector('.mg-layer canvas');
      await wait(1200); await shot('fishing-game');
      // set the state and press in the same tick, so a slow frame can't drift the marker out of the zone
      const sp = () => dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await C(`(() => { const P = window.__ph.minigames.active.P; P.you.phase = 'bite'; P.you.t = 0; (${sp})(); })()`); await wait(100);
      for (let k = 0; k < 3; k++) { await C(`(() => { window.__ph.minigames.active.P.you.mk = 0.5; (${sp})(); })()`); await wait(120); }
      await wait(500); await shot('fishing-catch');
      const caught = await C(() => window.__ph.minigames.active?.youN || 0);
      if (caught < 1) throw new Error('reeling in did not land a fish');
      log('landed a fish in the minigame');
      await page.click('.mg-x'); await wait(800);
      if (await C(() => !!window.__ph.minigames.active)) throw new Error('minigame did not close');
      const toast = await C(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
      if (!/fish/.test(toast)) throw new Error('no result toast: ' + toast);
    },
  },
  {
    name: 'p22-newgame',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      // make some progress: a second friend, shards, the bridge, a name
      await C(() => { const g = window.__ph; g.shards.add(500, 'test'); g.home.buildBridgeNow(); g.chat.command('/adopt hedgewitch'); g.save.data.player.name = 'Tester'; });
      await wait(2500);
      const before = await C(() => ({ n: window.__ph.world.characters.length, names: window.__ph.world.characters.map((c) => c.name), shards: window.__ph.shards.n, bridge: !!window.__ph.home.d.bridge }));
      log('before: ' + JSON.stringify(before));
      if (before.n < 2 || !before.bridge) throw new Error('setup failed');
      await C(() => window.__ph.save.write(true));
      await page.click('.hud-menu');
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 30000 });
      await page.click('.menu-btn:has-text("New Game")');
      await page.click('.modal-card .pill-rose:has-text("Start fresh")');
      // the page reloads into a brand-new hollow
      await page.waitForFunction(() => !window.__ph || window.__ph.scene === 'wake', null, { timeout: 20000 });
      await page.waitForLoadState('load'); await wait(1500);
      await page.waitForFunction(() => window.__ph?.scene === 'wake', null, { timeout: 30000 });
      await page.mouse.click(300, 400);
      await page.waitForFunction(() => window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => window.__ph.world.characters.length === 1, null, { timeout: 40000 });
      await wait(1500); await shot('fresh');
      const after = await C(() => ({ n: window.__ph.world.characters.length, names: window.__ph.world.characters.map((c) => c.name), shards: window.__ph.shards.n, bridge: !!window.__ph.home.d.bridge, player: window.__ph.save.data.player.name || '' }));
      log('after: ' + JSON.stringify(after));
      if (after.n !== 1 || after.bridge || after.shards > 20 || after.player === 'Tester') throw new Error('new game kept old progress: ' + JSON.stringify(after));
      // and it stays fresh after another reload
      await page.reload(); await page.waitForFunction(() => window.__ph?.scene === 'wake', null, { timeout: 30000 });
      const again = await C(() => ({ n: window.__ph.world.characters.length, bridge: !!window.__ph.home.d.bridge }));
      if (again.n !== 1 || again.bridge) throw new Error('old hollow came back after reload: ' + JSON.stringify(again));
      log('new game starts from the very beginning');
    },
  },
  {
    // phone camera, no on-screen panel: one finger drags the world like a map, two fingers twist to turn and pinch to zoom
    name: 'p25-touchcam',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => window.__ph.ui.closeTopModal()); await wait(1500);
      if (await C(() => !!document.querySelector('.cam-pad, .cp-panel'))) throw new Error('there should be no camera panel');
      await shot('before');
      // synthetic touch pointers on open moss (characters ignored so the gesture never pets anyone)
      const gesture = (steps) => C((steps) => {
        const g = window.__ph, cv = g.canvas, o = g.renderer.orbit, a0 = { px: o.tpx, py: o.tpy, ty: o.ty, tz: o.tz };
        const ca = g.world.characterAt, gi = g.tryGrabItem; g.world.characterAt = () => null; g.tryGrabItem = () => false;
        const ev = (type, id, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 11 }));
        const W = innerWidth / 2, H = innerHeight * 0.55;
        for (const [i, f] of steps.entries()) { const pts = f.map(([x, y]) => [W + x, H + y]); if (i === 0) pts.forEach(([x, y], k) => ev('pointerdown', 11 + k, x, y)); else pts.forEach(([x, y], k) => ev('pointermove', 11 + k, x, y)); if (i === steps.length - 1) pts.forEach(([x, y], k) => ev('pointerup', 11 + k, x, y)); }
        g.world.characterAt = ca; g.tryGrabItem = gi;
        return { dx: o.tpx - a0.px, dy: o.tpy - a0.py, dyaw: o.ty - a0.ty, zoom: o.tz / a0.tz, sent: !!g.select?.active };
      }, steps);
      // one finger down the screen = walk forward (the ground follows the finger), no turning
      const fwd = await gesture(Array.from({ length: 12 }, (_, i) => [[0, i * 10]]));
      if (Math.hypot(fwd.dx, fwd.dy) < 0.15) throw new Error('one-finger drag did not move the camera ' + JSON.stringify(fwd));
      if (Math.abs(fwd.dyaw) > 0.01) throw new Error('one-finger touch drag should not spin ' + JSON.stringify(fwd));
      // ground stays under the finger: dragging down moves toward the back (−y in the default view)
      if (!(fwd.dy < 0)) throw new Error('drag down should move forward/away ' + JSON.stringify(fwd));
      // sideways
      const side = await gesture(Array.from({ length: 12 }, (_, i) => [[-i * 10, 0]]));
      if (!(side.dx > 0.1)) throw new Error('drag left should move right ' + JSON.stringify(side));
      await wait(900); await shot('moved');
      // two fingers: twist turns, spread zooms in
      const twist = await gesture(Array.from({ length: 10 }, (_, i) => { const t = i * 0.04, r = 70 + i * 4; return [[-r * Math.cos(t), -r * Math.sin(t)], [r * Math.cos(t), r * Math.sin(t)]]; }));
      if (Math.abs(twist.dyaw) < 8) throw new Error('two-finger twist did not turn ' + JSON.stringify(twist));
      if (!(twist.zoom < 0.95)) throw new Error('spreading two fingers did not zoom in ' + JSON.stringify(twist));
      await wait(900); await shot('turned');
      // a plain tap still works as a tap (no camera move)
      const tap = await gesture([[[0, 0]], [[2, 1]]]);
      if (Math.hypot(tap.dx, tap.dy) > 0.001) throw new Error('a tap moved the camera');
      // mouse drag still orbits on desktop
      const m0 = await C(() => window.__ph.renderer.orbit.ty);
      const vw = await C(() => [innerWidth, innerHeight]);
      await page.mouse.move(vw[0] * 0.15, vw[1] * 0.12); await page.mouse.down(); await page.mouse.move(vw[0] * 0.15 + 120, vw[1] * 0.12, { steps: 6 }); await page.mouse.up();
      if (Math.abs((await C(() => window.__ph.renderer.orbit.ty)) - m0) < 10) throw new Error('mouse drag should still orbit');
      log(`forward ${Math.hypot(fwd.dx, fwd.dy).toFixed(2)} · side ${side.dx.toFixed(2)} · twist ${twist.dyaw.toFixed(0)}° zoom ×${twist.zoom.toFixed(2)}`);
    },
  },
  {
    // object behaviour: bed, book, flute (+ listeners), skipping rope (+ cheering), swing, chair — each with its own pose
    name: 'o1-objects',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; if (g.social) g.social.t = 9999; });
      await C(() => window.__ph.chat.command('/adopt hedgewitch')); await wait(2500);
      await C(() => window.__ph.chat.command('/adopt alchemist')); await wait(2500);
      await C(() => window.__ph.ui.closeTopModal()); await wait(500);
      const warns = []; page.on('console', (m) => { if (m.type() === 'warning' && /use|pose|seek/i.test(m.text())) warns.push(m.text()); });
      const spawn = (name, x, y) => C(async ([name, x, y]) => { const { resolveItem } = await import('/js/catalogue.js'); const g = window.__ph; const r = await resolveItem(name); const [it] = g.items.spawn(r.spec, 1, { x, y }); it.vx = it.vy = 0; return it.id; }, [name, x, y]);
      const use = (who, id) => C(([who, id]) => { const g = window.__ph, c = g.world.characters[who], it = g.items.live().find((i) => i.id === id); for (const o of g.world.characters) o.brain?.set('idle', 3); return g.uses.start(c, it, { asked: true }); }, [who, id]);
      const poseOf = (who) => C((who) => { const c = window.__ph.world.characters[who]; return c.pose ? c.pose.kind : null; }, who);
      const look = (x, y) => C(([x, y]) => window.__ph.renderer.setView(x, y, true, 0.55), [x, y]);
      const waitPose = async (who, kind, ms = 30000) => { await page.waitForFunction(([who, kind]) => window.__ph.world.characters[who].pose?.kind === kind, [who, kind], { timeout: ms }).catch(async () => { throw new Error(`no ${kind} pose: ` + await C((who) => { const c = window.__ph.world.characters[who]; return JSON.stringify({ pos: [c.x, c.y], using: c.using && { k: c.using.u.kind, ph: c.using.phase, sub: c.using.sub }, pose: c.pose, st: c.brain?.state }); }, who)); }); };
      // bed: lie down under the blanket, then wake with a stretch
      const bed = await spawn('bed', -0.25, 0.15); await wait(1200);
      if (!(await use(0, bed))) throw new Error('could not start the bed');
      await waitPose(0, 'lie'); await look(-0.25, 0.15); await wait(1500);
      if (!(await C(() => window.__ph.world.characters[0].anim.sleeping))) throw new Error('not asleep in bed');
      await shot('bed');
      await C(() => { const c = window.__ph.world.characters[0]; c.using.dur = c.using.t + 0.2; });
      await waitPose(0, 'stretch', 8000); log('bed: lay down, slept, woke with a stretch');
      // book: held open, pages turn
      const book = await spawn('spellbook', 0.25, 0.1); await wait(1200);
      const ub = await use(1, book); await wait(3000);
      await waitPose(1, 'read');
      await page.waitForFunction(() => (window.__ph.world.characters[1].using?.pages || 0) >= 1, null, { timeout: 15000 });
      if (!(await C((id) => window.__ph.items.live().find((i) => i.id === id).hidden, book))) throw new Error('book should be in her hands, not on the ground');
      await look(0.25, 0.1); await wait(1200); await shot('read'); log('book: open in her hands, turning pages');
      // flute: to the lips, notes, and friends come and listen
      await C(() => { const c = window.__ph.world.characters[1]; if (c.using) window.__ph.uses.stop(c); });
      const flute = await spawn('flute', 0.05, -0.2); await wait(1200);
      await C(() => { const g = window.__ph; for (const c of g.world.characters) { g.uses.stop(c); c.x = 0.05 + (c === g.world.characters[0] ? 0 : (Math.random() - 0.5) * 0.4); c.y = -0.1; } });
      await wait(500); await use(0, flute); await waitPose(0, 'flute');
      await page.waitForFunction(() => window.__ph.world.characters.some((c) => c.pose?.kind === 'listen'), null, { timeout: 25000 }).catch(async (e) => { console.log('      listeners?', await C(() => { const g = window.__ph, st = g.world.characters[0].using; return JSON.stringify({ t: st?.t, dur: st?.dur, watch: (st?.watch || []).map((w) => ({ n: w.c.name, at: w.at, st: w.c.brain.state, d: Math.hypot(w.c.x - w.spot.x, w.c.y - w.spot.y) })), chars: g.world.characters.map((c) => ({ n: c.name, st: c.brain?.state, say: !!g.speech.sayingFor(c), using: c.using?.u.kind, sl: c.anim.sleeping, x: c.x.toFixed(2), y: c.y.toFixed(2) })) }); })); throw e; });
      await look(0.05, -0.15); await wait(1800); await shot('flute'); log('flute: playing, a friend sat down to listen');
      await C(() => { const g = window.__ph; g.uses.stop(g.world.characters[0]); }); await wait(800);
      if (await C(() => window.__ph.world.characters.some((c) => c.pose?.kind === 'listen'))) throw new Error('listeners did not get up when the music stopped');
      // skipping rope: hops on the beat, counts
      const rope = await spawn('jump rope', -0.1, 0.35); await wait(1200);
      await use(2, rope); await waitPose(2, 'skip');
      await page.waitForFunction(() => (window.__ph.world.characters[2].using?.count || 0) >= 3 || window.__ph.world.characters[2].using?.tangle > 0, null, { timeout: 20000 });
      await look(-0.1, 0.35); await wait(400); await shot('skip'); log('rope: skipping on the beat');
      await C(() => { const g = window.__ph; g.uses.stop(g.world.characters[2]); });
      // swing: the seat really swings and she rides it
      const sw = await spawn('swing', 0.35, -0.3); await wait(1200);
      await use(1, sw); await waitPose(1, 'swing');
      await wait(6000);
      const sa = await C((id) => { const it = window.__ph.items.live().find((i) => i.id === id), c = window.__ph.world.characters[1]; return { a: it.swingA, z: c.z, A: c.using?.A }; }, sw);
      if (!(sa.A > 0.1)) throw new Error('swing is not swinging ' + JSON.stringify(sa));
      await look(0.35, -0.3); await wait(1000); await shot('swing'); log(`swing: amplitude ${sa.A.toFixed(2)}`);
      await C(() => { const g = window.__ph; g.uses.stop(g.world.characters[1]); });
      // chair: approach from the front, turn, hop up, sit
      const ch = await spawn('chair', -0.4, -0.25); await wait(1200);
      await use(0, ch); await waitPose(0, 'chair');
      await look(-0.4, -0.25); await wait(1500); await shot('chair'); log('chair: turned round and hopped up');
      await C(() => { const g = window.__ph; for (const c of g.world.characters) g.uses.stop(c); });
      await wait(500);
      if (await C(() => window.__ph.world.characters.some((c) => c.pose && c.poseBy === 'use'))) throw new Error('a pose stayed on after stopping');
      // a tired friend heads for the bed by herself
      await C(() => { const g = window.__ph, c = g.world.characters[2]; c.brain.s.energy = 10; c.brain.set('sleep', 30); });
      await page.waitForFunction(() => window.__ph.world.characters[2].using?.u.kind === 'sleep', null, { timeout: 8000 });
      log('a tired friend went to the bed on her own');
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 3).join(' | '));
    },
  },
  {
    // fourth-wall moments: a friend comes to the glass (cake splat, tap, wave, fog heart, paper-plane note, flower, bonk)
    name: 'q3-fourthwall',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.potions.prankT = 9999; g.bigTree.sitT = 9999; if (g.guide) g.guide.lastEnd = 1e9; });
      const go = async (kind, until, shotAt) => {
        await C(() => { const g = window.__ph; for (const c of g.world.characters) { g.uses.stop(c); c.brain.set('idle', 30); } });
        const ok = await C((k) => window.__ph.fourthWall.start(k, null, true), kind);
        if (!ok) throw new Error(kind + ': nobody came to the glass');
        await page.waitForFunction(() => window.__ph.fourthWall.cur?.phase === 'act', null, { timeout: 90000 });
        await page.waitForFunction(until, null, { timeout: 60000 });
        if (shotAt) { await wait(shotAt); await shot(kind); }
        await page.waitForFunction(() => !window.__ph.fourthWall.cur, null, { timeout: 120000 });
        console.log(`   · ${view} ${kind} ok`);
      };
      await go('cake', () => !!document.querySelector('.fw-splat'), 150);
      // tap the splat to wipe it
      await C(() => document.querySelector('.fw-splat')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      await go('tap', () => window.__ph.fourthWall.cur?.st.k >= 2, 0);
      await go('fog', () => !!document.querySelector('.fw-fog.draw'), 1600);
      await go('note', () => !!document.querySelector('.fw-note'), 400);
      await C(() => document.querySelector('.fw-note')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      await go('flower', () => !!document.querySelector('.fw-pressed'), 600);
      await go('wave', () => window.__ph.fourthWall.cur?.t > 1, 400);
      await go('bonk', () => window.__ph.fourthWall.cur?.st.hit, 200);
      const n = await C(() => window.__ph.save.data.fourth.n);
      if (n < 7) throw new Error('moments not counted: ' + n);
      // the setting turns them off
      await C(() => window.__ph.chat.command('/fourthwall off'));
      if (await C(() => window.__ph.fourthWall.on)) throw new Error('setting');
      await C(() => window.__ph.chat.command('/fourthwall on'));
    },
  },
  {
    // the journey: a new hollow starts with only a couple of tabs, and each chapter's goals open the next few
    name: 'j1-journey',
    url: '/?t=0.45&weather=clear&nointro&journey',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; });
      const tabs = () => C(() => [...document.querySelectorAll('.pm-btn')].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.dataset.tab));
      await page.waitForFunction(() => !document.querySelector('.hud-journey').classList.contains('hidden'), null, { timeout: 20000 });
      let t = await tabs();
      if (t.join() !== 'spawn,do') throw new Error('chapter 1 tabs: ' + t);
      if (await C(() => getComputedStyle(document.querySelector('.hud-photo')).display !== 'none')) throw new Error('photo button should wait');
      if (await C(() => window.__ph.fourthWall.canRun())) throw new Error('fourth wall should wait');
      await wait(1500); await shot('start');
      await C(() => window.__ph.journey.open());
      await wait(500); await shot('journal-1');
      await C(() => window.__ph.ui.closeTopModal());
      // chapter 1 goals
      await C(() => { const s = window.__ph.save.data.stats; s.pets = 1; s.messages = 1; s.itemsSpawned = 1; });
      await page.waitForFunction(() => window.__ph.journey.d.ch === 1, null, { timeout: 20000 });
      await wait(1500);
      t = await tabs();
      if (t.join() !== 'spawn,do,book') throw new Error('chapter 2 tabs: ' + t);
      if (!await C(() => document.querySelector('.pm-btn[data-tab="book"]').classList.contains('jy-new'))) throw new Error('NEW badge');
      await page.waitForFunction(() => window.__ph.guide?.cur || !window.__ph.journey.pending.length, null, { timeout: 40000 });
      await wait(2500); await shot('chapter-2');
      await C(() => { const G = window.__ph.guide; while (G?.cur) G.endBeat(); });
      await C(() => window.__ph.pocketMenu.show('book'));
      await wait(600);
      if (await C(() => document.querySelector('.pm-btn[data-tab="book"]').classList.contains('jy-new'))) throw new Error('NEW badge should clear');
      await C(() => window.__ph.pocketMenu.close());
      // run through the rest
      const step = async (n, fn) => { await C(fn); await page.waitForFunction((k) => window.__ph.journey.d.ch === k, n, { timeout: 20000 }); await C(() => { const G = window.__ph.guide; while (G?.cur) G.endBeat(); window.__ph.journey.pending.length = 0; }); };
      await step(2, () => { const g = window.__ph; g.save.data.stats.fed = 1; (g.save.data.gifts ||= { given: 0, got: [] }).given = 1; g.save.data.shards.total = 99; });
      if (!await C(() => window.__ph.fourthWall.canRun() || !!window.__ph.guide?.on)) console.log('   · (fourth wall busy, fine)');
      await step(3, () => { const g = window.__ph; g.save.data.games.played = 1; g.save.data.flags.restyled = 1; });
      await step(4, () => { const g = window.__ph; g.save.data.recipes = { a: 1 }; g.home.d.bridge = true; });
      t = await tabs();
      if (!['shop', 'mix', 'games', 'style', 'friends'].every((x) => t.includes(x)) || t.includes('magic')) throw new Error('chapter 5 tabs: ' + t);
      await step(5, () => { const g = window.__ph; g.journey.d.flags.home = 1; g.journey.d.done.friend = 1; });
      await step(6, () => { const g = window.__ph; (g.save.data.magic ||= {}).casts = 3; g.isles.d.open.grove = true; });
      await wait(1500);
      t = await tabs();
      for (const x of ['spawn', 'do', 'friends', 'mix', 'book', 'games', 'magic', 'portal', 'style', 'shop']) if (!t.includes(x)) throw new Error('free play missing ' + x + ': ' + t);
      if (!await C(() => window.__ph.journey.all && window.__ph.journey.has('rift'))) throw new Error('free play');
      await C(() => window.__ph.journey.open());
      await wait(500); await shot('journal-free');
      await C(() => window.__ph.ui.closeTopModal());
      console.log(`   · ${view} journey ok`);
    },
  },
  {
    // the bigger main island, its old tree (shake, shade, apples) and the roomier home island
    name: 'q2-island',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.potions.prankT = 9999; if (g.guide) g.guide.lastEnd = 1e9; });
      await wait(1500); await shot('main');
      if (!(await C(() => !!window.__ph.bigTree?.o))) throw new Error('no big tree');
      const n0 = await C(() => window.__ph.items.live().length);
      await C(() => { const g = window.__ph; g.bigTree.appleT = 0; g.bigTree.tap(); g.bigTree.tap(); });
      await wait(2000);
      const n1 = await C(() => window.__ph.items.live().length);
      console.log(`   · ${view} tree shaken, items ${n0} -> ${n1}`);
      await C(() => { const g = window.__ph, c = g.world.characters.find((x) => x.model?.humanoid); g.uses.stop(c); g.bigTree.sitUnder(c); });
      await page.waitForFunction(() => window.__ph.bigTree.sitter?.at, null, { timeout: 30000 });
      await C(() => { const g = window.__ph; g.renderer.setView(-0.62, -0.38, true, 0.55); }); await wait(2200); await shot('tree');
      await C(() => window.__ph.bigTree.endSit());
      // the tap spot works through the island tap handler too
      const tapped = await C(() => { const g = window.__ph, T = window.__phBIG_TREE || { x: g.bigTree.o.g.position.x / 10, y: g.bigTree.o.g.position.z / 10 }; const p = g.renderer.project(T.x, T.y, 0.35); return g.isles.onTap(p.x, p.y); });
      if (!tapped) throw new Error('tree tap spot missed');
      // walk limit grew with the island
      const lim = await C(() => { const g = window.__ph, c = g.world.characters[0]; c.x = 0.9; c.y = 0; return Math.hypot(c.x, c.y); });
      if (lim < 0.89) throw new Error('walk limit');
    },
  },
  {
    // pantry, grove forage bushes, the potion bench and prank potions
    name: 'q1-potions',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.potions.prankT = 9999; g.potions.brewT = 9999; if (g.guide) g.guide.lastEnd = 1e9; });
      await C(() => window.__ph.chat.command('/adopt hedgewitch')); await wait(2500);
      await C(() => window.__ph.ui.closeTopModal()); await wait(400);
      // the grove opens and its forage bushes grow
      await C(() => { const g = window.__ph; g.isles.d.open.grove = true; g.isles.openIsle('grove'); });
      await page.waitForFunction(() => window.__ph.potions.bushObjs?.length === 5, null, { timeout: 20000 });
      await C(() => { const g = window.__ph, B = g.potions.bushObjs[0]; g.renderer.setView(B.x, B.y, true, 0.5); }); await wait(1800); await shot('bushes');
      const picked = await C(() => { const g = window.__ph; for (const B of g.potions.bushObjs) g.potions.pick(B, null); return { ...g.potions.d.stock }; });
      if (!(picked.frogberry >= 1 && picked.giggleweed >= 1)) throw new Error('bushes should fill the pantry: ' + JSON.stringify(picked));
      const again = await C(() => { const g = window.__ph; return g.potions.pick(g.potions.bushObjs[0], null); });
      if (again) throw new Error('a picked bush should need time to grow back');
      log('picked: ' + JSON.stringify(picked));
      // ingredients can't be conjured
      const before = await C(() => window.__ph.items.live().length);
      await C(() => window.__ph.chat.command('/spawn frogberry')); await wait(1500);
      if ((await C(() => window.__ph.items.live().length)) !== before) throw new Error('frogberry should not spawn');
      log('/spawn frogberry refused');
      // store something from the hollow
      await C(() => window.__ph.chat.command('/spawn lettuce')); await wait(1500);
      const stored = await C(() => { const g = window.__ph, it = g.items.live().find((i) => i.name === 'lettuce'); if (!it) return 'no lettuce'; g.pantry.store(it); return g.pantry.count('lettuce'); });
      if (stored !== 1) throw new Error('lettuce should be stored: ' + stored);
      // a potion bench on the main island
      await C(() => { const g = window.__ph, H = g.home, def = window.__phDECOR.find((d) => d.id === 'potionbench'); for (let i = 0; i < 80; i++) { const x = (Math.random() - 0.5) * 0.9, y = (Math.random() - 0.5) * 0.6 + 0.1; if (!H.canPlace(x, y, def)) { H.place('potionbench', x, y); H.stopPlacing?.(); return; } } });
      if (!(await C(() => !!window.__ph.potions.bench()))) throw new Error('bench not placed');
      await C(() => { const g = window.__ph; g.potions.add('dewdrop berry', 3, { quiet: true }); g.potions.add('featherleaf', 2, { quiet: true }); g.potions.add('bubble bloom', 2, { quiet: true }); g.potions.add('puffcap spore', 2, { quiet: true }); g.potions.add('giggleweed', 2, { quiet: true }); });
      const brewer = await C(() => { const g = window.__ph, c = g.world.characters.find((x) => x.model?.humanoid); g.uses.stop(c); c.brain.set('idle', 5); return g.potions.brew(c, 'frogberry', 'dewdrop berry') ? c.name : null; });
      if (!brewer) throw new Error('brew refused');
      await page.waitForFunction(() => window.__ph.potions.brewing?.phase === 'stir', null, { timeout: 40000 });
      await C(() => { const g = window.__ph, m = g.potions.bench(); g.renderer.setView(m.rec.x, m.rec.y, true, 0.5); }); await wait(2500); await shot('brewing');
      await page.waitForFunction(() => !window.__ph.potions.brewing && window.__ph.world.characters.some((c) => c.data.potions?.frog), null, { timeout: 40000 });
      log(`${brewer} brewed Frogify Fizz`);
      // pranks: frog, big head, up-and-oops
      await C(() => { const g = window.__ph, w = g.world.characters.filter((x) => x.model?.humanoid); for (const c of w) { g.uses.stop(c); c.brain.set('idle', 30); } w[1].x = w[0].x + 0.18; w[1].y = w[0].y; });
      await C(() => { const g = window.__ph, w = g.world.characters.filter((x) => x.model?.humanoid), c = w.find((x) => x.data.potions?.frog), t = w.find((x) => x !== c); g.potions.use(c, 'frog', t); g.renderer.setView(t.x, t.y, true, 0.45); });
      await page.waitForFunction(() => window.__ph.potions.frogs.size === 1, null, { timeout: 10000 });
      await wait(1200); await shot('frog');
      log('frog prank landed');
      await C(() => { const g = window.__ph, w = g.world.characters.filter((x) => x.model?.humanoid); for (const f of [...g.potions.frogs.values()]) g.potions.unfrog(f.c); for (const c of w) g.magic.fx.char.set(c.id, []); const c = w[0]; c.data.potions = { bighead: 1, liftdrop: 1 }; g.potions.use(c, 'bighead', w[1]); });
      await page.waitForFunction(() => { const w = window.__ph.world.characters.filter((x) => x.model?.humanoid); return (w[1].magicPose?.head || 1) > 1.5; }, null, { timeout: 12000 });
      await wait(400); await shot('bighead');
      await C(() => { const g = window.__ph, w = g.world.characters.filter((x) => x.model?.humanoid); g.potions.use(w[0], 'liftdrop', w[1]); });
      await page.waitForFunction(() => { const w = window.__ph.world.characters.filter((x) => x.model?.humanoid); return w[1].z > 0.25; }, null, { timeout: 12000 });
      await shot('lifted');
      await page.waitForFunction(() => { const w = window.__ph.world.characters.filter((x) => x.model?.humanoid); return w[1].z < 0.02 && !window.__ph.magic.fx.has(w[1], 'liftdrop'); }, null, { timeout: 15000 });
      log('big head + up-and-oops');
      // errands: a friend forages in the grove on her own, tidies a stray into the chest, grabs a pantry snack
      await C(() => { const g = window.__ph, H = g.home, def = window.__phDECOR.find((d) => d.id === 'pantry'); for (let i = 0; i < 80; i++) { const x = (Math.random() - 0.5) * 0.8, y = (Math.random() - 0.5) * 0.5 + 0.1; if (!H.canPlace(x, y, def)) { H.place('pantry', x, y); H.stopPlacing?.(); return; } } });
      await C(() => { const g = window.__ph; g.potions.d.bushes = {}; for (const c of g.world.characters) { g.uses.stop(c); g.magic.fx.char.set(c.id, []); c.brain.set('idle', 3); } });
      const fo = await C(() => window.__ph.potions.startErrand('forage'));
      if (!fo) throw new Error('forage errand refused');
      await page.waitForFunction(() => !window.__ph.potions.errand, null, { timeout: 150000 });
      log('forage errand: ' + JSON.stringify(await C(() => window.__ph.potions.d.stock)));
      await C(() => { const g = window.__ph; g.chat.command('/spawn apple'); });
      await wait(1200);
      const st = await C(() => { const g = window.__ph, it = g.items.live().find((i) => i.name === 'apple'); it.born = -999; for (const c of g.world.characters) { g.uses.stop(c); c.brain.s.hunger = 0; c.brain.set('idle', 3); } return g.potions.startErrand('store'); });
      if (!st) throw new Error('store errand refused');
      await page.waitForFunction(() => !window.__ph.potions.errand, null, { timeout: 200000 });
      if (!(await C(() => window.__ph.potions.count('apple') >= 1))) throw new Error('apple not stored: ' + await C(() => window.__ph.potions.lastEnd));
      log('store errand ok');
      // the panels
      await C(() => window.__ph.potions.openPantry()); await wait(600); await shot('pantry');
      await C(() => window.__ph.ui.closeTopModal()); await C(() => { const g = window.__ph; g.potions.ui = { tab: 'book' }; g.potions.openBench(); }); await wait(600); await shot('recipes');
      await C(() => window.__ph.ui.closeTopModal()); await C(() => { const g = window.__ph; g.potions.ui = { tab: 'bags' }; g.potions.openBench(); }); await wait(600); await shot('bags');
      await C(() => window.__ph.ui.closeTopModal());
    },
  },
  {
    // object behaviour pass 2: living animals, and a purpose-built use for every other kind of spawnable thing
    name: 'o2-everything',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.waitForFunction(() => window.__ph.scene === 'menu' && !window.__ph.transitions.active, null, { timeout: 60000 });
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; if (g.social) g.social.t = 9999; if (g.living) g.living.critterT = 9999; });
      await C(() => window.__ph.chat.command('/adopt hedgewitch')); await wait(2500);
      await C(() => window.__ph.ui.closeTopModal()); await wait(500);
      const warns = []; page.on('console', (m) => { if (m.type() === 'warning' && /use|pose|pet|act/i.test(m.text())) warns.push(m.text()); });
      const spawn = (name, x, y) => C(async ([name, x, y]) => { const { resolveItem } = await import('/js/catalogue.js'); const g = window.__ph; const r = await resolveItem(name); const [it] = g.items.spawn(r.spec, 1, { x, y }); it.vx = it.vy = 0; return it.id; }, [name, x, y]);
      const item = (id) => C((id) => { const it = window.__ph.items.live().find((i) => i.id === id); return it ? { x: it.x, y: it.y, z: it.z, unit: it.unit, st: it.P?.st, dead: it.dead, hidden: !!it.hidden, pet: it.petCount || 0, fav: it.fav || null } : null; }, id);
      const clearAll = () => C(() => { const g = window.__ph; for (const c of g.world.characters) g.uses.stop(c); for (const i of g.items.live()) i.remove(); });
      const look = (x, y) => C(([x, y]) => window.__ph.renderer.setView(x, y, true, 0.55), [x, y]);

      // ---- animals are alive ----
      const pets = { cat: await spawn('cat', 0.25, 0.1), bunny: await spawn('bunny', -0.25, 0.2), bird: await spawn('bird', 0, -0.25), fish: await spawn('fish', 0.35, -0.2), snail: await spawn('snail', -0.35, -0.15) };
      const start = {}; for (const [k, id] of Object.entries(pets)) start[k] = await item(id);
      await wait(9000);
      let moved = 0; const report = [];
      for (const [k, id] of Object.entries(pets)) { const a = start[k], b = await item(id); const d = Math.hypot(b.x - a.x, b.y - a.y); if (d > 0.015 || b.st !== 'look') moved++; report.push(`${k}:${b.st}/${d.toFixed(2)}`); }
      const birdZ = (await item(pets.bird)).z, fishZ = (await item(pets.fish)).z;
      if (moved < 4) throw new Error('animals are not doing anything: ' + report.join(' '));
      if (!(birdZ > 0.06)) throw new Error('the bird should fly, z=' + birdZ);
      if (!(fishZ > 0.03)) throw new Error('the fish should float in its bubble, z=' + fishZ);
      await look(0, 0); await wait(600); await shot('pets'); log('animals: ' + report.join(' ') + ` (bird z ${birdZ.toFixed(2)})`);
      // a hungry bunny finds a carrot
      const carrot = await spawn('carrot', (await item(pets.bunny)).x + 0.2, (await item(pets.bunny)).y);
      await C(([b, f]) => { const g = window.__ph, it = g.items.live().find((i) => i.id === b), food = g.items.live().find((i) => i.id === f); it.P.food = food; it.P.full = 0; g.pets.set(it, 'eat', 20); }, [pets.bunny, carrot]);
      await page.waitForFunction((b) => { const it = window.__ph.items.live().find((i) => i.id === b); return it?.P?.nib !== undefined; }, pets.bunny, { timeout: 25000 });
      log('bunny nibbled the carrot');
      // petting: small ones are scooped up and cuddled
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.08; c.y = it.y + 0.02; for (const o of g.world.characters) o.brain?.set('idle', 3); g.uses.start(c, it, { asked: true }); }, pets.cat);
      await page.waitForFunction(() => ['hug', 'pat'].includes(window.__ph.world.characters[0].pose?.kind), null, { timeout: 15000 });
      const how = await C(() => window.__ph.world.characters[0].pose.kind);
      await wait(2500); await look((await item(pets.cat)).x, (await item(pets.cat)).y); await wait(800); await shot('pet'); 
      await C(() => { const g = window.__ph; g.uses.stop(g.world.characters[0]); }); await wait(300);
      if (!((await item(pets.cat)).pet >= 1)) throw new Error('the cat should remember being petted');
      log(`petting: ${how}, the cat remembers`);
      await clearAll(); await wait(600);

      // ---- every other kind of thing ----
      const CASES = [
        ['potted plant', 'kneel'], ['shell', 'ear'], ['crystal', 'admire'], ['stick', null], ['campfire', 'warm'], ['rainbow', 'gaze'], ['storm cloud', 'shiver'],
        ['puddle', 'stomp'], ['blocks', 'kneel'], ['puzzle', 'kneel'], ['toy train', 'kneel'], ['robot', null], ['dice', 'kneel'], ['slinky', 'hug'],
        ['game controller', 'gamepad'], ['computer', 'keys'], ['television', 'chair'], ['phone', 'phone'], ['teacup', 'sip'], ['table', 'chair'], ['bookshelf', 'reach'],
        ['door', 'knock'], ['window', 'chair'], ['clock', 'gaze'], ['sock', 'puppet'], ['bathtub', 'bath'], ['toothbrush', 'scrub'], ['towel', 'scrub'],
        ['compass', 'hug'], ['trophy', 'raise'], ['spade', 'dig'], ['rake', 'dig'], ['hammer', 'hammer'], ['saw', 'saw'], ['scissors', 'kneel'], ['thread', 'kneel'], ['mop', 'dig'], ['dress', 'twirl'], ['jumper', 'twirl'], ['wardrobe', null], ['frying pan', null], ['xylophone', null], ['flag', 'wave'], ['signpost', 'gaze'], ['mailbox', 'reach'], ['snowman', 'pat'], ['skeleton', null], ['mittens', null], ['hourglass', 'admire'],
      ];
      const kinds = {};
      for (const [name, poseKind] of CASES) {
        const id = await spawn(name, 0.1, 0.05); await wait(700);
        const ok = await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.09; c.y = it.y + 0.03; for (const o of g.world.characters) o.brain?.set('idle', 3); return g.uses.start(c, it, { asked: true }) && g.uses.active.get(c.id)?.u.kind; }, id);
        if (!ok || ok === 'carry') throw new Error(`${name}: no proper use (${ok})`);
        kinds[ok] = (kinds[ok] || 0) + 1;
        await page.waitForFunction(([pk]) => { const c = window.__ph.world.characters[0], st = c.using; return st && st.phase === 'use' && (!pk || c.pose?.kind === pk); }, [poseKind], { timeout: 15000 })
          .catch(async () => { throw new Error(`${name}: wanted pose ${poseKind}, got ` + await C(() => { const c = window.__ph.world.characters[0]; return JSON.stringify({ use: c.using && [c.using.u.kind, c.using.phase, c.using.t.toFixed(1)], pose: c.pose?.kind, st: c.brain?.state }); })); });
        await wait(1800);
        if (['campfire', 'robot', 'bathtub', 'sock', 'trophy', 'teacup', 'game controller', 'storm cloud'].includes(name)) { await look(0.1, 0.05); await wait(500); await shot(name.replace(/ /g, '-')); }
        await C(() => { const g = window.__ph; g.uses.stop(g.world.characters[0]); });
        await clearAll(); await wait(300);
      }
      log('kinds used: ' + Object.keys(kinds).join(', '));

      // ---- outcomes ---- (the other friend naps so she doesn't wander over and borrow the thing first)
      await C(() => { const c = window.__ph.world.characters[1]; c.x = -0.5; c.y = -0.35; c.brain.set('sleep', 999); });
      // a seed sprouts into a flower
      const seed = await spawn('seed', 0, 0.1); await wait(600);
      const seedOk = await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.08; c.y = it.y; window.__stops = []; const U = g.uses, st0 = U.stop.bind(U); U.stop = (cc, ...r) => { const s1 = U.active.get(cc.id); if (s1) window.__stops.push(cc.name + ' ' + s1.u.kind + '/' + s1.phase + '/' + s1.t.toFixed(1) + ' ' + new Error().stack.split('\n').slice(2, 4).join(' | ')); return st0(cc, ...r); }; return [g.uses.start(c, it, { asked: true }), g.uses.active.get(c.id)?.u.kind, it.tags]; }, seed);
      await page.waitForFunction(() => window.__ph.items.live().some((i) => /flower|tulip|sunflower|daisy|clover/.test(i.name)), null, { timeout: 20000 }).catch(async () => { throw new Error('no sprout ' + JSON.stringify(seedOk) + ' ' + await C(() => JSON.stringify(window.__stops))); });
      log('the seed sprouted'); await clearAll(); await wait(300);
      // a tent: she goes inside (hidden), then pops back out
      const tent = await spawn('tent', -0.2, 0); await wait(600);
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.1; c.y = it.y; g.uses.start(c, it, { asked: true }); window.__hid = ''; const f = () => { const h = c.hiding ? 'H' : '.'; if (!window.__hid.endsWith(h)) window.__hid += h; if (!/H\./.test(window.__hid)) requestAnimationFrame(f); }; f(); }, tent);
      await page.waitForFunction(() => /H\./.test(window.__hid), null, { timeout: 30000 });
      if (!(await C(() => window.__ph.world.characters[0].model.root.visible))) throw new Error('she should be visible again after the tent');
      log('tent: hid inside, came back out'); await clearAll(); await wait(300);
      // a toy rocket lifts off
      const rk = await spawn('toy rocket', 0.1, 0.1); await wait(600);
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.08; c.y = it.y; g.uses.start(c, it, { asked: true }); }, rk);
      await page.waitForFunction((id) => { const it = window.__ph.items.live().find((i) => i.id === id); return it && it.z > 0.25; }, rk, { timeout: 15000 });
      log('rocket: 3, 2, 1, liftoff'); await clearAll(); await wait(300);
      // a basket: she gathers little things into a neat pile
      for (const [n, x, y] of [['pebble', -0.3, 0.2], ['acorn', 0.2, 0.3], ['shell', 0.35, -0.1]]) await spawn(n, x, y);
      const bk = await spawn('basket', 0, 0); await wait(600);
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.08; c.y = it.y; g.uses.start(c, it, { asked: true }); }, bk);
      await page.waitForFunction(() => window.__ph.world.characters[0].using?.tipped, null, { timeout: 40000 });
      const pile = await C(() => { const g = window.__ph, st = g.world.characters[0].using; return st.got.map((o) => [o.x, o.y, o.hidden]); });
      if (pile.length < 2 || pile.some((p) => p[2])) throw new Error('basket pile wrong ' + JSON.stringify(pile));
      log(`basket: gathered ${pile.length} things into a pile`); await clearAll(); await wait(300);
      // snowball: thrown at a friend, who reacts
      await C(() => { const g = window.__ph, o = g.world.characters[1]; o.brain.wake?.(); o.anim.sleeping = false; o.x = 0.35; o.y = 0.05; o.brain.set('idle', 20); });
      const sb = await spawn('snowball', 0, 0.05); await wait(600);
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.05; c.y = it.y; g.uses.start(c, it, { asked: true }); }, sb);
      await page.waitForFunction(() => window.__ph.world.characters[0].using?.hit, null, { timeout: 15000 });
      log('snowball: thrown and hit a friend'); await clearAll(); await wait(300);
      // a bird feeder brings a bird
      const fd = await spawn('birdhouse', 0, 0); await wait(600);
      await C((id) => { const g = window.__ph, c = g.world.characters[0], it = g.items.live().find((i) => i.id === id); c.x = it.x + 0.08; c.y = it.y; g.uses.start(c, it, { asked: true }); }, fd);
      await page.waitForFunction(() => window.__ph.items.live().some((i) => /bird|owl|butterfly/.test(i.name) && i.name !== 'birdhouse'), null, { timeout: 20000 });
      log('birdhouse: a bird moved in');
      // nothing spawnable falls back to plain carrying any more, except true odds and ends
      const audit = await C(async () => { const { CATALOGUE } = await import('/js/catalogue.js'); const { useFor } = await import('/js/uses.js'); const carry = []; for (const e of CATALOGUE) { const u = useFor({ name: e.name, key: e.name, tags: e.tags, spec: { shape: e.shape } }); if (!u || u.kind === 'carry') carry.push(e.name); } return carry; });
      log(`catalogue items still only carried: ${audit.length} (${audit.slice(0, 12).join(', ')})`);
      if (audit.length > 25) throw new Error('too many spawnables with no purpose-built use: ' + audit.join(', '));
      if (warns.length) throw new Error('warnings: ' + warns.slice(0, 3).join(' | '));
    },
  },
  {
    // more friends at once (8), sending one home and welcoming her back as herself; fishing only ever happens at the pond
    name: 'f2-friends-fish',
    url: '/?t=0.45&weather=clear&nointro',
    async run({ page, wait, shot, view }) {
      const C = (fn, a) => page.evaluate(fn, a);
      const log = (m) => console.log(`   · ${view} ${m}`);
      await page.mouse.click(300, 400); await wait(2600);
      await page.click('.menu-btn.big');
      await page.waitForFunction(() => window.__ph.world.characters.length > 0 && window.__ph.scene === 'game', null, { timeout: 60000 });
      await page.waitForFunction(() => !window.__ph.world.egg && !window.__ph.hatch, null, { timeout: 30000 }).catch(() => {});
      await C(() => { const g = window.__ph; g.ui.closeTopModal?.(); g.settings.hints = false; for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; if (g.visitors) g.visitors.nextT = 99999; });
      // fill the hollow up to 8
      for (const id of ['hedgewitch', 'alchemist', 'starseer', 'wizard', 'puff', 'bun', 'mochi', 'drop']) { await C((id) => window.__ph.friends.arrive(id), id); await wait(250); }
      const n = await C(() => window.__ph.world.characters.length);
      log('friends living here: ' + n);
      if (n !== 8) throw new Error('expected 8 friends, got ' + n);
      await wait(1500); await shot('eight');
      // the friends tab lists who lives here with a send-home button each
      await page.click('.pm-btn[data-tab="friends"]'); await page.waitForSelector('.pm-resident'); await wait(400);
      if (await C(() => document.querySelectorAll('.pm-resident').length) !== 8) throw new Error('residents list wrong');
      await shot('friends-tab');
      // send the alchemist home (whatever she's doing, free her first)
      const who = await C(() => { const g = window.__ph, c = g.world.characters.find((c) => c.look.species === 'alchemist'); c.busyWith = null; c.using = null; c.action = null; if (g.social.convo) g.social.convo = null; return { id: c.id, name: c.name, mem: (c.data.memory?.events || []).length }; });
      await C(() => { const g = window.__ph, c = g.world.characters.find((c) => c.look.species === 'alchemist'); if (!g.friends.sendHome(c)) throw new Error('send home refused'); });
      await page.waitForFunction((id) => !window.__ph.world.characters.some((c) => c.id === id), who.id, { timeout: 25000 });
      if (!(await C(() => !!window.__ph.friends.awayOf('alchemist')))) throw new Error('away record missing');
      log(`${who.name} went home`);
      await wait(400); await shot('sent-home');
      // she comes back as herself
      await C(() => window.__ph.friends.arrive('alchemist'));
      const back = await C(() => { const c = window.__ph.world.characters.find((c) => c.look.species === 'alchemist'); return c && { id: c.id, name: c.name }; });
      if (!back || back.id !== who.id || back.name !== who.name) throw new Error('did not come back as herself: ' + JSON.stringify(back));
      if (await C(() => window.__ph.friends.awayOf('alchemist'))) throw new Error('still listed as away');
      log(`${back.name} came back, same friend`);
      await C(() => window.__ph.pocketMenu.close());
      // fishing: every spot is on the pond island, and nobody casts from anywhere else
      await C(() => { const g = window.__ph; g.shards.add(900, 'test'); g.home.buildBridgeNow(); });
      await wait(1200);
      await C(() => { document.querySelector('.modal-x, .modal-close')?.click(); window.__ph.isles.unlock('pond'); });
      await page.waitForFunction(() => window.__ph.isles.isWalkable('pond'), null, { timeout: 15000 });
      const spots = await C(() => { const I = window.__ph.isles, out = []; for (let k = 0; k < 40; k++) { const s = I.fishSpot(window.__ph.world.characters[0]); out.push([s.dock, I.regionOf({ x: s.x, y: s.y })]); } return out; });
      const bad = spots.filter((s) => s[1] !== 'pond');
      log(`fishing spots: ${spots.filter((s) => s[0]).length} dock, ${spots.filter((s) => !s[0]).length} shore, ${bad.length} off-pond`);
      if (bad.length) throw new Error('fishing spot off the pond: ' + JSON.stringify(bad));
      if (!spots.some((s) => !s[0])) throw new Error('no shore spots ever chosen');
      const casts = [];
      for (const shore of [true, false]) {
        await C((shore) => { const g = window.__ph, I = g.isles; const orig = I.fishSpot.bind(I); I.fishSpot = (c) => { let s; for (let k = 0; k < 30; k++) { s = orig(c); if (!s.dock === shore) break; } I.fishSpot = orig; return s; };
          const c = g.world.characters.find((c) => !c.anim.sleeping) || g.world.characters[0]; c.anim.sleeping = false; c.busyWith = null; c.using = null; c.action = null; c.x = 0.3; c.y = 0.2; c.route = null; c.target = null; I.goFish(c); if (I.fishing) I.fishing.bite = 2; }, shore);
        let seen = false;
        for (let k = 0; k < 240 && !seen; k++) {
          await wait(1000);
          const st = await C(() => { const I = window.__ph.isles, F = I.fishing; if (!F) return { gone: true }; const c = F.c; return { phase: F.phase, region: I.regionOf(c), dock: !!F.spot?.dock, t: +F.t.toFixed(1), at: [+c.x.toFixed(2), +c.y.toFixed(2)], spot: [+F.spot.x.toFixed(2), +F.spot.y.toFixed(2)], route: c.route?.length || 0, tgt: c.target ? [+c.target.x.toFixed(2), +c.target.y.toFixed(2)] : null, busy: c.busyWith, brain: c.brain?.state, using: !!c.using, action: c.action?.type || !!c.action }; });
          if (k % 30 === 29) log('walk ' + JSON.stringify(st));
          if (st.gone) throw new Error('fishing trip ended without casting');
          if (st.phase !== 'walk') { casts.push(st); seen = true; if (st.region !== 'pond') throw new Error('cast from off the pond: ' + JSON.stringify(st)); }
        }
        if (!seen) throw new Error('never reached the fishing spot');
        await wait(1200); await shot(shore ? 'fish-shore' : 'fish-dock');
        await page.waitForFunction(() => !window.__ph.isles.fishing, null, { timeout: 20000 });
      }
      log('casts: ' + casts.map((c) => `${c.dock ? 'dock' : 'shore'}@${c.region}`).join(', '));
    },
  },
];
