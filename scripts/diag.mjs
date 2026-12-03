import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
await page.goto('http://localhost:4173/', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(2000)
await page.screenshot({ path: 'shots/10-menu.png' })
console.log('MENU topbar:', await page.evaluate(() => document.querySelector('#topbar')?.textContent?.slice(0, 120)))
console.log('MENU visible:', await page.evaluate(() => {
  const m = document.querySelector('#menu'); return m ? getComputedStyle(m).display : 'no menu'
}))
// frame rate probe
const raf = await page.evaluate(() => new Promise((res) => {
  let n = 0; const t0 = performance.now()
  const tick = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else res({ frames: n, ms: performance.now() - t0 }) }
  requestAnimationFrame(tick)
}))
console.log('rAF in 3s:', JSON.stringify(raf))
// start skirmish via UI
await page.evaluate(() => { [...document.querySelectorAll('#menu button.big')].find((x) => x.textContent.includes('Skirmish'))?.click() })
await page.waitForTimeout(4000)
console.log('TOPBAR:', await page.evaluate(() => document.querySelector('#topbar')?.textContent?.slice(0, 200)))
console.log('CMDCARD:', await page.evaluate(() => document.querySelector('#cmdbar')?.textContent?.slice(0, 200)))
console.log('MINIMAP px:', await page.evaluate(() => {
  const c = document.querySelector('#minimap'); if (!c) return 'none'
  const ctx = c.getContext('2d'); const d = ctx.getImageData(0, 0, 4, 4).data; return [...d].join(',')
}))
const st = await page.evaluate(() => {
  const g = window.__aetherfall; const s = g.sim
  return { time: s.time.toFixed(2), fps: g.renderer.fps, drawCalls: g.renderer.renderer.info.render.calls, tris: g.renderer.renderer.info.render.triangles, entities: s.entities.length }
})
console.log('STATE:', JSON.stringify(st))
await page.screenshot({ path: 'shots/11-game.png' })
await page.waitForTimeout(8000)
console.log('STATE+8s:', JSON.stringify(await page.evaluate(() => {
  const g = window.__aetherfall; const s = g.sim
  return { time: s.time.toFixed(2), harvested: s.harvested, aether: Math.floor(s.resources[s.playerFaction].aetherium), fps: g.renderer.fps }
})))
await page.screenshot({ path: 'shots/12-game-later.png' })
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
