import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
await page.goto('http://localhost:4173/?town=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(8000)
console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.__aetherfall
  const s = g?.sim
  if (!s) return { error: 'no sim' }
  const fog = s.fog
  let v0=0,v1=0,v2=0
  for (const v of fog) { if (v===0) v0++; else if (v===1) v1++; else v2++ }
  const r = g.renderer
  // sample fog canvas alpha at base tile (6,54) and map corner (0,0)
  const fc = r.fogCanvas
  const ctx = fc.getContext('2d')
  const sample = (tx,tz) => {
    const cx = (tx-tz)*32 + 2048, cy = (tx+tz)*16 + 16
    return ctx.getImageData(cx, cy, 1, 1).data[3]
  }
  return { over: s.over, won: s.won, time: +s.time.toFixed(2), fog: {v0,v1,v2},
    fogAlphaBase: sample(6,54), fogAlphaCorner: sample(0,0), fogAlphaCenter: sample(32,32),
    modal: document.querySelector('#modal')?.style.display, fps: r.fps, drawCalls: r.drawCalls }
})))
await page.screenshot({ path: 'shots/51-town.png' })
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
