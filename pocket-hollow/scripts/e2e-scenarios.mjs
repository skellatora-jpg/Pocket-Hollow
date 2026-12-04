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
      await wait(2200); await shot('menu');
      await page.hover('.menu-btn.big'); await wait(500);
      await page.click('text=Settings'); await wait(700); await shot('settings');
      await page.keyboard.press('Escape'); await wait(500);
      for (let i = 0; i < 5; i++) await page.click('.title .ltr >> nth=0', { force: true });
      await page.keyboard.type('moonbeam'); await wait(900); await shot('easter');
      await page.click('.menu-btn.big'); await wait(800); await shot('play-transition');
      await wait(5500); await shot('hatched');
      await page.click('.hud-menu'); await wait(2400); await shot('back-to-menu');
      await page.click('text=New Game'); await wait(700); await shot('newgame-confirm');
    },
  },
];
