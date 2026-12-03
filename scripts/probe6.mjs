import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
await page.goto('http://localhost:4173/?town=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(6000)
const snap = () => page.evaluate(() => {
  const g = window.__aetherfall
  const hero = g.sim.entities.find((e) => e.isHero && e.faction === g.sim.playerFaction)
  const u = g.sim.entities.find((e) => e.kind === 'unit' && !e.isHero && e.faction === g.sim.playerFaction)
  const view = (e) => {
    const v = [...g.renderer.views.values()].find((vv) => vv.c.position.x === 0 && false)
    return null
  }
  return {
    hero: { x: +hero.x.toFixed(1), z: +hero.z.toFixed(1), state: hero.state, frame: g.renderer.frameFor ? 'n/a' : '' },
    unit: { x: +u.x.toFixed(1), z: +u.z.toFixed(1), state: u.state, walkPhase: +(u.walkPhase ?? 0).toFixed(2) },
    time: +g.sim.time.toFixed(2),
  }
})
console.log('before:', JSON.stringify(await snap()))
await page.evaluate(() => {
  const g = window.__aetherfall
  const u = g.sim.entities.find((e) => e.kind === 'unit' && !e.isHero && e.faction === g.sim.playerFaction)
  g.sim.orderMove([u], 60, 60)
  const h = g.sim.entities.find((e) => e.isHero)
  g.sim.orderMove([h], 70, 50)
})
await page.waitForTimeout(9000)
console.log('after move order:', JSON.stringify(await snap()))
await page.screenshot({ path: 'shots/54-moved.png' })
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
