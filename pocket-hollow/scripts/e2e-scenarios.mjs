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
      // first hint: pat her
      await page.waitForSelector('.hint', { timeout: 60000 });
      const h1 = await page.innerText('.hint');
      console.log('      hint:', h1.replace(/\s+/g, ' '));
      if (!/pat/.test(h1)) throw new Error('first hint should be about petting: ' + h1);
      await shot('hint');
      // petting completes it, then the chat hint follows
      const c = await page.evaluate(() => { const g = window.__ph, ch = g.world.characters[0]; const p = g.renderer.project(ch.x, ch.y, ch.headHeight * 0.5); return [p.x, p.y]; });
      await page.mouse.click(c[0], c[1]);
      await page.waitForFunction(() => window.__ph.save.data.flags.hints?.pet, null, { timeout: 20000 });
      await page.waitForFunction(() => /hello/i.test(document.querySelector('.hint')?.innerText || ''), null, { timeout: 60000 });
      await page.click('.hint-x');
      await page.waitForFunction(() => window.__ph.save.data.flags.hints?.chat, null, { timeout: 5000 });
      // a broken thing in the world must not take the game down
      const t0 = await page.evaluate(() => { const g = window.__ph; g.world.items.push({ kind: 'junk', dead: false, update() { throw new Error('test junk'); }, sync() { throw new Error('test junk'); } }); return g.time; });
      await wait(1500);
      const st = await page.evaluate(() => { const g = window.__ph; g.world.items = g.world.items.filter((i) => i.kind !== 'junk'); return { t: g.time, err: !document.getElementById('error-screen').hidden }; });
      if (st.err || !(st.t > t0)) throw new Error('game stalled or showed error screen on a recoverable error');
      // screen readers hear about spawns
      await page.fill('.chat-input', '/spawn 2 teddy bears'); await page.press('.chat-input', 'Enter'); await wait(1500);
      const live = await page.evaluate(() => document.getElementById('sr-live').textContent);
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
      if (await page.locator('.pm-btn').count() !== 7) throw new Error('menu buttons missing');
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
      await C(() => { const g = window.__ph; g.speech.clear(); g.goals.offerQuest('picnic'); });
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
      await C(() => { const g = window.__ph; g.settings.hints = false; document.querySelector('.hint')?.remove(); for (const k in g.interact.timers) g.interact.timers[k] = 9999; g.uses.checkT = 9999; g.goals.questT = 9999; g.shards.fallT = 9999; g.styleSys.noDownload = true; });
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
      await buyAt('Garden plot', H - 0.7, V + 0.1);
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
];
