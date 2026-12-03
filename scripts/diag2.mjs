import { chromium } from 'playwright'
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + String(e)))
await page.goto('http://localhost:4173/?lowfx=1', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(1500)
await page.screenshot({ path: 'shots/20-menu.png' })
await page.evaluate(() => { [...document.querySelectorAll('#menu button.big')].find((x) => x.textContent.includes('Skirmish'))?.click() })
await page.waitForTimeout(3000)
console.log('TOPBAR:', await page.evaluate(() => document.querySelector('#topbar')?.textContent?.trim().slice(0, 160)))
console.log('CMDCARD buttons:', await page.evaluate(() => document.querySelectorAll('#cmdCard .cmdBtn').length))
console.log('MINIMAP nonblank:', await page.evaluate(() => {
  const c = document.querySelector('#minimap'); const ctx = c.getContext('2d')
  const d = ctx.getImageData(0, 0, 190, 190).data; let n = 0
  for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) n++
  return n
}))
const t0 = await page.evaluate(() => { const s = window.__aetherfall.sim; return { time: s.time, aether: Math.floor(s.resources[s.playerFaction].aetherium) } })
// order all player workers to gather nearest crystal
await page.evaluate(() => {
  const g = window.__aetherfall; const s = g.sim
  const workers = s.entities.filter((e) => e.kind === 'unit' && e.faction === s.playerFaction && e.defId.includes('worker') || (e.kind === 'unit' && e.faction === s.playerFaction && !e.isHero && e.state === 'idle'))
  const nodes = s.entities.filter((e) => e.kind === 'node' && e.amount > 0)
  if (workers.length && nodes.length) s.orderGather(workers.slice(0, 4), nodes[0])
  return { workers: workers.length, nodes: nodes.length }
}).then((r) => console.log('gather order:', JSON.stringify(r)))
await page.screenshot({ path: 'shots/21-game.png' })
await page.waitForTimeout(15000)
const t1 = await page.evaluate(() => {
  const g = window.__aetherfall; const s = g.sim
  return { time: +s.time.toFixed(1), harvested: s.harvested, aether: Math.floor(s.resources[s.playerFaction].aetherium), timber: Math.floor(s.resources[s.playerFaction].timber), trained: s.trained, fps: g.renderer.fps, entities: s.entities.length, enemyUnits: s.entities.filter((e) => e.kind === 'unit' && e.faction !== s.playerFaction && e.faction !== 'neutral').length }
})
console.log('t0:', JSON.stringify(t0), ' t+15s:', JSON.stringify(t1))
await page.screenshot({ path: 'shots/22-game-later.png' })
// train a unit via the command card (select HQ first)
await page.evaluate(() => {
  const g = window.__aetherfall; const s = g.sim
  const hq = s.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === s.playerFaction)
  if (hq) s.trainUnit(hq, s.entities.filter((e) => e.kind === 'unit' && e.faction === s.playerFaction)[0]?.defId ?? 'miko')
  return !!hq
}).then((r) => console.log('train attempted, hq found:', r))
await page.waitForTimeout(6000)
console.log('after train:', JSON.stringify(await page.evaluate(() => {
  const s = window.__aetherfall.sim
  return { trained: s.trained, units: s.entities.filter((e) => e.kind === 'unit' && e.faction === s.playerFaction).length, time: +s.time.toFixed(1) }
})))
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
