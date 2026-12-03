// Pixi gate check: town mode screenshot + menu/skirmish/campaign/survival
// starts + drag-box select + HUD/minimap, zero console errors.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
mkdirSync('shots', { recursive: true })

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
page.on('requestfailed', (r) => errors.push('REQFAIL: ' + r.url()))

const state = () => page.evaluate(() => {
  const g = window.__aetherfall
  if (!g?.sim) return { error: 'no sim' }
  const s = g.sim
  return {
    entities: s.entities.length,
    units: s.entities.filter((e) => e.kind === 'unit').length,
    buildings: s.entities.filter((e) => e.kind === 'building').length,
    nodes: s.entities.filter((e) => e.kind === 'node').length,
    aetherium: Math.floor(s.resources[s.playerFaction].aetherium),
    rapier: !!s.rapierWorld,
    drawCalls: g.renderer?.drawCalls,
    fps: g.renderer?.fps,
    zoom: g.renderer?.zoom,
    missingSprites: g.renderer?.bank?.missingFiles ?? 'n/a',
    time: +s.time.toFixed(1),
  }
})

// 1. TOWN mode (dense showcase)
await page.goto('http://localhost:4173/?town=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(6000)
console.log('TOWN state:', JSON.stringify(await state()))
await page.screenshot({ path: 'shots/51-town.png' })

// drag-box select in town
await page.mouse.move(500, 300)
await page.mouse.down()
await page.mouse.move(1000, 700, { steps: 12 })
await page.mouse.up()
await page.waitForTimeout(800)
console.log('after drag-box:', JSON.stringify(await page.evaluate(() => {
  const g = window.__aetherfall
  const sel = document.querySelector('#selPanel')?.textContent?.slice(0, 80)
  return { sel, topbar: document.querySelector('#topbar')?.textContent?.slice(0, 120) }
})))
await page.screenshot({ path: 'shots/52-town-selected.png' })

// 2. MENU + normal skirmish via menu button
await page.goto('http://localhost:4173/?lowfx=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(1500)
await page.screenshot({ path: 'shots/50-menu.png' })
const started = await page.evaluate(() => {
  const b = [...document.querySelectorAll('#menu button.big')].find((x) => x.textContent.includes('Skirmish'))
  if (b) { b.click(); return true }
  return false
})
console.log('skirmish clicked:', started)
await page.waitForTimeout(5000)
console.log('SKIRMISH state:', JSON.stringify(await state()))
await page.screenshot({ path: 'shots/53-skirmish.png' })
console.log('minimap populated:', await page.evaluate(() => {
  const c = document.querySelector('#minimap')
  if (!c) return false
  const ctx = c.getContext('2d')
  const d = ctx.getImageData(0, 0, c.width, c.height).data
  let nonBg = 0
  for (let i = 0; i < d.length; i += 400) if (d[i] > 40 || d[i + 1] > 40) nonBg++
  return nonBg > 10
}))

// 3. CAMPAIGN + SURVIVAL starts
await page.goto('http://localhost:4173/?lowfx=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(1500)
await page.evaluate(() => { [...document.querySelectorAll('#menu button.big')].find((x) => x.textContent.includes('Campaign'))?.click() })
await page.waitForTimeout(3500)
console.log('CAMPAIGN:', JSON.stringify(await page.evaluate(() => {
  const s = window.__aetherfall?.sim
  return s ? { mode: s.cfg.mode, mission: s.cfg.mission?.id, entities: s.entities.length, dialogue: getComputedStyle(document.querySelector('#dialogue')).display } : null
})))
await page.goto('http://localhost:4173/?lowfx=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(1500)
await page.evaluate(() => { [...document.querySelectorAll('#menu button.big')].find((x) => x.textContent.includes('Survival'))?.click() })
await page.waitForTimeout(3500)
console.log('SURVIVAL:', JSON.stringify(await page.evaluate(() => {
  const s = window.__aetherfall?.sim
  return s ? { mode: s.cfg.mode, wave: s.wave, entities: s.entities.length } : null
})))
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none')
await browser.close()
