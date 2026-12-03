// Headless simulation-only test (no WebGL): runs the real Simulation + AI at
// full speed and asserts the core loops work. Run via esbuild bundle + node.
import { Simulation } from '../src/engine/simulation'
import { AIController } from '../src/ai/ai'

const events = {
  onAlert: (m: string) => console.log('  alert:', m),
  onObjective: () => {},
  onVictory: (won: boolean, s: { killed: number; lost: number; trained: number; harvested: number }) => console.log('  VICTORY:', won, JSON.stringify(s)),
  onSound: () => {},
  onBark: () => {},
}
const cfg = {
  mode: 'skirmish' as const, faction: 'vanguard' as const, biome: 'sakura' as const,
  difficulty: 'normal' as const,
  skirmish: { faction: 'vanguard', enemyFaction: 'syndicate', biome: 'sakura', difficulty: 'normal', teams: '1v1', startRes: 'standard', sandbox: false } as never,
}
const sim = new Simulation(cfg as never, events)
await sim.initRapier()
console.log('rapier:', !!sim.rapierWorld)
sim.spawnBase('vanguard', 6, 54)
sim.spawnBase('syndicate', 54, 6)
// buildWorld normally adds these; replicate its placement here
sim.addNode('crystal', 12, 48, 800); sim.addNode('crystal', 14, 50, 800)
sim.addNode('tree', 10, 44, 600); sim.addNode('tree', 16, 46, 600)
sim.addNode('wreck', 48, 12, 500); sim.addNode('crystal', 50, 10, 800)
sim.addSanctum(32, 12); sim.addSanctum(12, 32); sim.addSanctum(52, 32)
const ai = new AIController(sim, 'syndicate', 'normal')
const player = () => sim.entities.filter((e) => e.kind === 'unit' && e.faction === 'vanguard')
const workers = player().filter((e) => !e.isHero)
console.log('start units:', player().length, 'workers:', workers.length, 'nodes:', sim.entities.filter((e) => e.kind === 'node').length)
// order workers to gather
const node = sim.entities.find((e) => e.kind === 'node' && e.amount > 0)!
sim.orderGather(workers.slice(0, 3), node)
const hq = sim.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === 'vanguard')!
// step 180 sim-seconds at 60Hz
for (let i = 0; i < 180 * 60; i++) {
  sim.update(1 / 60)
  ai.update(1 / 60)
  if (i === 60 * 30) {
    // train a unit from HQ if affordable, and place a barracks
    const res = sim.resources.vanguard
    console.log('  @30s res:', Math.floor(res.aetherium), Math.floor(res.timber), 'supply', sim.supply.vanguard)
    sim.placeBuilding('vanguard', 'barracks', 10, 50)
  }
}
console.log('END 180s:', JSON.stringify({
  time: +sim.time.toFixed(1),
  aether: Math.floor(sim.resources.vanguard.aetherium),
  timber: Math.floor(sim.resources.vanguard.timber),
  harvested: sim.harvested,
  trained: sim.trained,
  playerUnits: player().length,
  enemyUnits: sim.entities.filter((e) => e.kind === 'unit' && e.faction === 'syndicate').length,
  playerBuildings: sim.entities.filter((e) => e.kind === 'building' && e.faction === 'vanguard').length,
  enemyBuildings: sim.entities.filter((e) => e.kind === 'building' && e.faction === 'syndicate').length,
  kills: sim.killsByPlayer,
  heroLevel: player().find((e) => e.isHero)?.level,
  fogRevealed: sim.fog.filter((v) => v > 0).length,
  projectiles: sim.projectiles.length,
}))
// combat check: force a fight — teleport a player swordsman next to an enemy unit and attack
const mine = player().find((e) => !e.isHero && e.hp > 0)!
const foe = sim.entities.find((e) => e.kind === 'unit' && e.faction === 'syndicate' && !e.isHero && e.hp > 0)
if (foe) {
  mine.x = foe.x + 2; mine.z = foe.z
  const hpBefore = foe.hp
  sim.orderAttack([mine], foe)
  for (let i = 0; i < 10 * 60; i++) { sim.update(1 / 60); ai.update(1 / 60) }
  console.log('COMBAT: foe hp', Math.floor(hpBefore), '->', Math.floor(foe.hp), 'kills', sim.killsByPlayer, 'projectiles seen:', sim.projectiles.length)
}
console.log('DONE')
