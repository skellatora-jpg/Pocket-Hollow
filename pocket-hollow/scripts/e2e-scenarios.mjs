// Scenarios for scripts/e2e.mjs — each phase adds to this list.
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
];
