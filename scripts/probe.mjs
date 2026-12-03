import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
await page.goto('http://localhost:4173/?lowfx=1&demo=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(4000)
console.log(JSON.stringify(await page.evaluate(() => {
  const r = window.__aetherfall.renderer.renderer
  return { calls: r.info.render.calls, tris: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures }
})))
await browser.close()
