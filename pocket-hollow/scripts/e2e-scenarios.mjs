// Scenarios for scripts/e2e.mjs — each phase adds to this list.
export default [
  {
    name: 'p1-arena',
    url: '/?t=0.9',
    async run({ page, wait, shot }) {
      await page.mouse.click(200, 200);
      await wait(2500); await shot('night');
      await page.goto(page.url().replace('t=0.9', 't=0.5') + '&weather=petals'); await wait(2000); await shot('day-petals');
    },
  },
];
