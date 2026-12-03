// Headless playtest: loads the built game, screenshots menu + gameplay,
// captures console errors, and reports sim state (resources, entities, Rapier).
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:4173/?demo=1'
const out = process.argv[3] ?? 'shots'
import { mkdirSync } from 'node:fs'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
page.on('requestfailed', (r) => errors.push('REQFAIL: ' + r.url()))

await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(3000)
await page.screenshot({ path: `${out}/01-menu.png` })

// Start a skirmish via the menu button
const started = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('#menu button.big')]
  const b = btns.find((x) => x.textContent.includes('Skirmish'))
  if (b) { b.click(); return true }
  return false
})
console.log('skirmish clicked:', started)
await page.waitForTimeout(5000)
await page.screenshot({ path: `${out}/02-game-5s.png` })
const state1 = await page.evaluate(() => {
  const g = window.__aetherfall
  if (!g?.sim) return { error: 'no sim' }
  const s = g.sim
  return {
    entities: s.entities.length,
    units: s.entities.filter((e) => e.kind === 'unit').length,
    buildings: s.entities.filter((e) => e.kind === 'building').length,
    nodes: s.entities.filter((e) => e.kind === 'node').length,
    aetherium: Math.floor(s.resources[s.playerFaction].aetherium),
    timber: Math.floor(s.resources[s.playerFaction].timber),
    rapier: !!s.rapierWorld,
    drawCalls: g.renderer?.drawCalls,
    time: Math.floor(s.time),
  }
})
console.log('state @5s:', JSON.stringify(state1))
// let it run: workers should gather, AI should act
await page.waitForTimeout(25000)
await page.screenshot({ path: `${out}/03-game-30s.png` })
const state2 = await page.evaluate(() => {
  const g = window.__aetherfall
  if (!g?.sim) return { error: 'no sim' }
  const s = g.sim
  return {
    entities: s.entities.length,
    aetherium: Math.floor(s.resources[s.playerFaction].aetherium),
    timber: Math.floor(s.resources[s.playerFaction].timber),
    harvested: s.harvested,
    trained: s.trained,
    time: Math.floor(s.time),
    fps: g.renderer?.fps,
    drawCalls: g.renderer?.drawCalls,
    projectiles: s.projectiles.length,
  }
})
console.log('state @30s:', JSON.stringify(state2))
// select HQ via clicking centre-ish, then screenshot HUD
await page.mouse.click(720, 450)
await page.waitForTimeout(1000)
await page.screenshot({ path: `${out}/04-click.png` })
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
await browser.close()
