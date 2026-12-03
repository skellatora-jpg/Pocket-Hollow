import { factionById } from '../data/factions'
import type { Difficulty, FactionId } from '../types/game'
import { GRID, type Simulation } from '../engine/simulation'

export class AIController {
  sim: Simulation
  faction: FactionId
  difficulty: Difficulty
  tick = 0
  scouted = false
  waveTimer = 50
  aggression: number
  constructor(sim: Simulation, faction: FactionId, difficulty: Difficulty) {
    this.sim = sim; this.faction = faction; this.difficulty = difficulty
    this.aggression = difficulty === 'hard' ? 1.4 : difficulty === 'normal' ? 1 : 0.6
  }
  private units(): import('../types/game').Entity[] { return this.sim.entities.filter((e) => e.kind === 'unit' && e.faction === this.faction && e.hp > 0) }
  private bKind(b: import('../types/game').Entity): string { return factionById(this.faction).buildings.find((x) => x.id === b.defId)?.kind ?? '' }
  private buildings(): import('../types/game').Entity[] { return this.sim.entities.filter((e) => e.kind === 'building' && e.faction === this.faction && e.hp > 0) }
  private workers(): import('../types/game').Entity[] { return this.units().filter((u) => !u.isHero && factionById(this.faction).units.find((d) => d.id === u.defId)?.kind === 'worker') }
  private army(): import('../types/game').Entity[] { return this.units().filter((u) => !u.isHero && factionById(this.faction).units.find((d) => d.id === u.defId)?.kind !== 'worker') }

  update(dt: number): void {
    this.tick += dt
    if (this.tick < 0.5) return
    this.tick = 0
    const sim = this.sim
    const f = factionById(this.faction)
    const workers = this.workers()
    const hq = this.buildings().find((b) => b.defId === 'hq')
    if (!hq) return
    // --- economy: train workers to saturation ---
    const workerTarget = this.difficulty === 'hard' ? 12 : this.difficulty === 'normal' ? 10 : 7
    if (workers.length < workerTarget && hq.queue && hq.queue.length < 2) {
      sim.trainUnit(hq, f.units[0].id)
    }
    // reassign idle workers to nearest node
    for (const w of workers) {
      if (w.state === 'idle') {
        const nodes = sim.entities.filter((e) => e.kind === 'node' && (e.amount ?? 0) > 0)
        if (nodes.length) {
          const crystal = nodes.filter((n) => n.nodeType === 'crystal')
          const pick = (workers.indexOf(w) % 3 === 0 && crystal.length ? crystal : nodes)[Math.floor(Math.random() * (workers.indexOf(w) % 3 === 0 && crystal.length ? crystal.length : nodes.length))]
          if (pick) sim.orderGather([w], pick)
        }
      }
    }
    // --- supply: build before blocked ---
    const sup = sim.supply[this.faction]
    if (sup.used >= sup.max - 2) {
      const supDef = f.buildings.find((b) => b.kind === 'supply')!
      const tx = Math.floor(hq.x / 2) + 6 + Math.floor(Math.random() * 3)
      const tz = Math.floor(hq.z / 2) + Math.floor(Math.random() * 3)
      sim.placeBuilding(this.faction, supDef.id, tx, tz)
    }
    // --- base building: barracks then factory, turret near HQ ---
    const hasBarracks = this.buildings().some((b) => this.bKind(b) === 'barracks')
    if (!hasBarracks && sim.canAfford(this.faction, { aetherium: 60, timber: 150 })) {
      sim.placeBuilding(this.faction, f.buildings.find((b) => b.kind === 'barracks')!.id, Math.floor(hq.x / 2) + 5, Math.floor(hq.z / 2) + 4)
    }
    if (sim.tiers[this.faction] === 1 && sim.time > 120 && sim.canAfford(this.faction, { aetherium: 200, timber: 200 })) sim.advanceTier(this.faction)
    if (sim.tiers[this.faction] >= 2 && !this.buildings().some((b) => this.bKind(b) === 'factory')) {
      sim.placeBuilding(this.faction, f.buildings.find((b) => b.kind === 'factory')!.id, Math.floor(hq.x / 2) - 5, Math.floor(hq.z / 2) + 5)
    }
    // --- counter-composition scouting ---
    if (!this.scouted && sim.time > 25) {
      this.scouted = true
      const playerArmy = sim.entities.filter((e) => e.kind === 'unit' && e.faction === sim.playerFaction && e.hp > 0)
      const mechs = playerArmy.filter((u) => ['lancer', 'walker', 'bombard', 'mortar'].includes(u.defId)).length
      const ranged = playerArmy.filter((u) => factionById(sim.playerFaction).units.find((d) => d.id === u.defId)?.kind === 'ranged').length
      this.counter = mechs > 3 ? 'antiArmor' : ranged > 4 ? 'fast' : 'balanced'
    }
    // --- production ---
    const barracks = this.buildings().find((b) => this.bKind(b) === 'barracks' && b.queue && b.queue.length < 2)
    if (barracks) {
      const roster = f.units.filter((u) => u.kind !== 'worker' && u.tier <= sim.tiers[this.faction])
      let pick = roster[Math.floor(Math.random() * roster.length)]
      if (this.counter === 'antiArmor') pick = f.units.find((u) => u.id === 'lancer' || u.id === 'oni' || u.id === 'walker') ?? pick
      if (this.counter === 'fast') pick = f.units.find((u) => u.kind === 'cavalry') ?? pick
      if (pick) sim.trainUnit(barracks, pick.id)
    }
    const factory = this.buildings().find((b) => this.bKind(b) === 'factory' && b.queue && b.queue.length < 1)
    if (factory) {
      const siege = f.units.filter((u) => u.kind === 'siege' && u.tier <= sim.tiers[this.faction])
      if (siege.length && Math.random() < 0.5) sim.trainUnit(factory, siege[0].id)
    }
    // --- hero: retreat when low, cast in combat ---
    const hero = this.units().find((u) => u.isHero)
    if (hero) {
      if (hero.hp < hero.maxHp * 0.3 && hero.state !== 'move') {
        sim.orderMove([hero], hq.x, hq.z)
      } else if (hero.hp > hero.maxHp * 0.7) {
        const enemy = sim.enemyInRange(hero, 9)
        if (enemy && hero.cooldown !== undefined && hero.cooldown <= 0) {
          const ab = f.hero.abilities[0]
          sim.castAbility(hero, ab.id, enemy.x, enemy.z)
        }
      }
    }
    // --- attack waves ---
    this.waveTimer -= 0.5
    const army = this.army()
    const waveSize = Math.floor((this.difficulty === 'hard' ? 10 : this.difficulty === 'normal' ? 7 : 4) * this.aggression)
    if (this.waveTimer <= 0 && army.length >= waveSize) {
      this.waveTimer = this.difficulty === 'hard' ? 40 : 55
      const target = sim.entities.find((e) => e.kind === 'building' && e.faction === sim.playerFaction && e.hp > 0)
      if (target) {
        // focus low-HP / healers first: sort army, send as a group
        for (const u of army) { u.targetId = target.id; u.state = 'attack'; u.path = sim.findPath(Math.floor(u.x / 2), Math.floor(u.z / 2), Math.floor(target.x / 2), Math.floor(target.z / 2)); u.pathIdx = 0 }
      }
    }
    // --- research when rich ---
    if (sim.resources[this.faction].aetherium > 400) {
      const unresearched = f.researches.find((r) => !sim.research[this.faction].has(r.id) && r.tier <= sim.tiers[this.faction])
      if (unresearched) sim.researchUpgrade(this.faction, unresearched.id)
    }
    void GRID
  }
  counter: 'antiArmor' | 'fast' | 'balanced' = 'balanced'
}
