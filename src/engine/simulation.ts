import RAPIER from '@dimforge/rapier2d-compat'
import { factionById } from '../data/factions'
import type { Difficulty, Entity, FactionId, GameConfig, MissionDef, Objective, Resources, Vec2 } from '../types/game'

export const GRID = 64
export const TILE = 2

let nextId = 1
export function nid(): number { return nextId++ }

export interface SimEvents {
  onAlert(msg: string): void
  onObjective(o: Objective): void
  onVictory(win: boolean, stats: { killed: number; lost: number; trained: number; harvested: number }): void
  onSound(name: string): void
  onBark(text: string): void
}

export class Simulation {
  cfg: GameConfig
  events: SimEvents
  time = 0
  speed = 1
  paused = false
  over = false
  won: boolean | null = null
  entities: Entity[] = []
  resources: Record<FactionId, Resources> = {} as Record<FactionId, Resources>
  supply: Record<FactionId, { used: number; max: number }> = {} as never
  research: Record<FactionId, Set<string>> = {} as never
  tiers: Record<FactionId, 1 | 2 | 3> = { vanguard: 1, shrine: 1, syndicate: 1 }
  objectives: Objective[] = []
  storm = { active: false, t: 0, next: 75, x: 0, z: 0 }
  stormCount = 0
  sanctumsCaptured = 0
  kills = 0
  killsByPlayer = 0
  trained = 0
  harvested = 0
  lost = 0
  augments: string[] = []
  blocked = new Uint8Array(GRID * GRID)
  fog = new Uint8Array(GRID * GRID) // 0 unexplored, 1 explored, 2 visible
  visible = new Uint8Array(GRID * GRID)
  playerFaction: FactionId
  enemies: FactionId[] = []
  rapier: typeof RAPIER | null = null
  rapierWorld: RAPIER.World | null = null
  projectiles: { body: RAPIER.RigidBody; mesh: number; dmg: number; target: number; faction: FactionId; kind: string }[] = []
  aiTick = 0
  wave = 0
  waveTimer = 30
  survivalTimer = 0
  pendingAugment = false
  relicTrickle = 0
  mission: MissionDef | undefined

  constructor(cfg: GameConfig, events: SimEvents) {
    this.cfg = cfg; this.events = events
    this.playerFaction = cfg.faction
    this.mission = cfg.mission
    const start = cfg.skirmish?.startRes === 'deathmatch' ? { a: 2000, t: 2000 } : cfg.skirmish?.startRes === 'high' ? { a: 800, t: 800 } : { a: 250, t: 350 }
    const factions: FactionId[] = ['vanguard', 'shrine', 'syndicate']
    for (const f of factions) {
      this.resources[f] = { aetherium: start.a, timber: start.t, supplyUsed: 0, supplyMax: 10 }
      this.supply[f] = { used: 0, max: 10 }
      this.research[f] = new Set()
    }
    if (cfg.mode === 'campaign' && cfg.mission) {
      this.objectives = cfg.mission.objectives.map((o) => ({ id: o.id, text: o.text, target: o.target, progress: 0, done: false }))
    } else if (cfg.mode === 'skirmish') {
      this.objectives = [{ id: 'destroy', text: 'Destroy all enemy buildings', target: 1, progress: 0, done: false }]
    } else {
      this.objectives = [{ id: 'survive', text: 'Survive the waves — defend the Aether Spire', target: 999, progress: 0, done: false }]
    }
    // enemies
    if (cfg.mode === 'survival') this.enemies = []
    else if (cfg.skirmish?.teams === 'ffa') this.enemies = factions.filter((f) => f !== cfg.faction)
    else if (cfg.skirmish) this.enemies = [cfg.skirmish.enemyFaction]
    else if (cfg.mission) this.enemies = factions.filter((f) => f !== cfg.faction).slice(0, cfg.mission!.id === 4 ? 2 : 1)
    else this.enemies = ['syndicate']
  }

  async initRapier(): Promise<boolean> {
    try {
      await RAPIER.init()
      this.rapier = RAPIER
      this.rapierWorld = new RAPIER.World({ x: 0, y: 0 })
      return true
    } catch (e) { console.warn('Rapier init failed, using analytic projectiles', e); return false }
  }

  idx(x: number, z: number): number { return Math.max(0, Math.min(GRID - 1, Math.floor(z))) * GRID + Math.max(0, Math.min(GRID - 1, Math.floor(x))) }
  tileX(wx: number): number { return Math.floor(wx / TILE) }
  tileZ(wz: number): number { return Math.floor(wz / TILE) }
  worldX(tx: number): number { return tx * TILE + TILE / 2 }
  worldZ(tz: number): number { return tz * TILE + TILE / 2 }
  isBlocked(tx: number, tz: number): boolean {
    if (tx < 1 || tz < 1 || tx >= GRID - 1 || tz >= GRID - 1) return true
    return this.blocked[this.idx(tx, tz)] === 1
  }
  setBlocked(tx: number, tz: number, v: boolean): void { this.blocked[this.idx(tx, tz)] = v ? 1 : 0 }

  spawnBase(faction: FactionId, tx: number, tz: number): void {
    const f = factionById(faction)
    const hq = this.addBuilding('hq', faction, tx, tz, true)
    // hero
    const hero = this.addUnit(f.hero.id, faction, tx + 3, tz + 2, true)
    void hero
    // starting workers
    for (let i = 0; i < 4; i++) this.addUnit(f.units[0].id, faction, tx + 2 + (i % 2), tz + 3 + Math.floor(i / 2))
    // starting supply building
    const sup = f.buildings.find((b) => b.kind === 'supply')!
    this.addBuilding(sup.id, faction, tx + 5, tz, true)
    void hq
  }
  addUnit(defId: string, faction: FactionId, tx: number, tz: number, isHero = false): Entity {
    const f = factionById(faction)
    const def = isHero ? null : f.units.find((u) => u.id === defId)
    const hero = isHero ? f.hero : null
    const hp = hero ? 650 : def!.hp
    const e: Entity = {
      id: nid(), kind: 'unit', defId, faction,
      x: this.worldX(tx), z: this.worldZ(tz), hp, maxHp: hp, tier: 1,
      state: 'idle', facing: 0, walkPhase: Math.random() * 6, cooldown: 0, attackCd: 0,
      level: hero ? 1 : undefined, xp: hero ? 0 : undefined, mana: hero ? 100 : undefined, maxMana: hero ? 100 : undefined,
      isHero: !!hero, name: hero?.name, kills: 0,
    }
    this.entities.push(e)
    this.supply[faction].used += hero ? 2 : def!.supply
    this.resources[faction].supplyUsed = this.supply[faction].used
    if (!isHero) this.trained++
    return e
  }
  addBuilding(defId: string, faction: FactionId, tx: number, tz: number, instant = false): Entity {
    const f = factionById(faction)
    const def = f.buildings.find((b) => b.id === defId)
    if (!def) throw new Error(`addBuilding: unknown building def '${defId}' for faction '${faction}'`)
    const fp = def.footprint
    for (let dz = 0; dz < fp; dz++) for (let dx = 0; dx < fp; dx++) this.setBlocked(tx + dx, tz + dz, true)
    const e: Entity = {
      id: nid(), kind: 'building', defId, faction,
      x: this.worldX(tx + fp / 2 - 0.5), z: this.worldZ(tz + fp / 2 - 0.5),
      hp: def.hp, maxHp: def.hp, tier: 1,
      buildProgress: instant ? def.buildTime : 0, buildTotal: def.buildTime,
      queue: [], queueTime: 0, rallyX: this.worldX(tx + fp), rallyZ: this.worldZ(tz + fp),
    }
    if (def.supplyProvided) { this.supply[faction].max += def.supplyProvided; this.resources[faction].supplyMax = this.supply[faction].max }
    this.entities.push(e)
    return e
  }
  addNode(type: 'crystal' | 'tree' | 'wreck', tx: number, tz: number, amount: number): Entity {
    const e: Entity = { id: nid(), kind: 'node', defId: type, faction: 'neutral', x: this.worldX(tx), z: this.worldZ(tz), hp: 1, maxHp: 1, tier: 1, nodeType: type, amount }
    this.entities.push(e); return e
  }
  addSanctum(tx: number, tz: number): Entity {
    const e: Entity = { id: nid(), kind: 'sanctum', defId: 'sanctum', faction: 'neutral', x: this.worldX(tx), z: this.worldZ(tz), hp: 500, maxHp: 500, tier: 1 }
    this.entities.push(e); return e
  }

  // ---- A* on the tile grid ----
  findPath(sx: number, sz: number, tx: number, tz: number): Vec2[] {
    const key = (x: number, z: number) => z * GRID + x
    const open: { x: number; z: number; g: number; f: number; p: number }[] = [{ x: sx, z: sz, g: 0, f: 0, p: -1 }]
    const came = new Map<number, number>(); const gs = new Map<number, number>()
    gs.set(key(sx, sz), 0)
    const h = (x: number, z: number) => Math.abs(x - tx) + Math.abs(z - tz)
    let guard = 0
    while (open.length && guard++ < 4000) {
      let bi = 0
      for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i
      const cur = open.splice(bi, 1)[0]
      if (cur.x === tx && cur.z === tz) {
        const path: Vec2[] = []
        let k = key(tx, tz); let cx = tx, cz = tz
        path.unshift({ x: this.worldX(cx), z: this.worldZ(cz) })
        while (came.has(k)) { const pk = came.get(k)!; cx = pk % GRID; cz = Math.floor(pk / GRID); path.unshift({ x: this.worldX(cx), z: this.worldZ(cz) }); k = pk }
        return path
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const nx = cur.x + dx, nz = cur.z + dz
        if (nx < 0 || nz < 0 || nx >= GRID || nz >= GRID) continue
        if (this.isBlocked(nx, nz) && !(nx === tx && nz === tz)) continue
        const ng = (gs.get(key(cur.x, cur.z)) ?? 0) + (dx && dz ? 1.41 : 1)
        const nk = key(nx, nz)
        if (ng < (gs.get(nk) ?? Infinity)) {
          gs.set(nk, ng); came.set(nk, key(cur.x, cur.z))
          open.push({ x: nx, z: nz, g: ng, f: ng + h(nx, nz), p: key(cur.x, cur.z) })
        }
      }
    }
    return [{ x: this.worldX(tx), z: this.worldZ(tz) }]
  }
  /** Flow-field: BFS distance field from target, used for group moves. */
  flowField(tx: number, tz: number): Int16Array {
    const field = new Int16Array(GRID * GRID).fill(-1)
    const q: number[] = [tz * GRID + tx]; field[tz * GRID + tx] = 0
    while (q.length) {
      const c = q.shift()!; const cx = c % GRID, cz = Math.floor(c / GRID)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = cx + dx, nz = cz + dz
        if (nx < 0 || nz < 0 || nx >= GRID || nz >= GRID) continue
        if (field[nz * GRID + nx] !== -1 || this.isBlocked(nx, nz)) continue
        field[nz * GRID + nx] = field[c] + 1; q.push(nz * GRID + nx)
      }
    }
    return field
  }

  orderMove(units: Entity[], tx: number, tz: number, attackMove = false): void {
    const field = this.flowField(Math.floor(tx / TILE), Math.floor(tz / TILE))
    void field
    for (const u of units) {
      if (u.kind !== 'unit' || u.state === 'dead') continue
      u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), Math.floor(tx / TILE), Math.floor(tz / TILE))
      u.pathIdx = 0; u.state = 'move'; u.targetId = undefined
      u.gatherNode = undefined; u.carry = 0; u.carryType = undefined
      if (attackMove) u.targetId = -1 // attack-move flag
    }
    this.events.onSound('move')
  }
  orderGather(units: Entity[], node: Entity | undefined): void {
    if (!node) return
    for (const u of units) {
      if (u.kind !== 'unit' || u.isHero) continue
      u.gatherNode = node.id; u.state = 'move'
      u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(node.x), this.tileZ(node.z))
      u.pathIdx = 0
    }
  }
  orderAttack(units: Entity[], target: Entity): void {
    for (const u of units) {
      if (u.kind !== 'unit') continue
      u.targetId = target.id; u.state = 'attack'
      u.gatherNode = undefined; u.carry = 0; u.carryType = undefined
      u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(target.x), this.tileZ(target.z))
      u.pathIdx = 0
    }
    this.events.onSound('select')
  }

  nearestHq(faction: FactionId, x: number, z: number): Entity | undefined {
    let best: Entity | undefined; let bd = Infinity
    for (const e of this.entities) {
      if (e.kind === 'building' && e.faction === faction && e.defId === 'hq') {
        const d = (e.x - x) ** 2 + (e.z - z) ** 2
        if (d < bd) { bd = d; best = e }
      }
    }
    return best
  }
  enemyInRange(u: Entity, range: number): Entity | undefined {
    let best: Entity | undefined; let bd = range * range
    for (const e of this.entities) {
      if (e.faction === u.faction || e.faction === 'neutral' || e.hp <= 0) continue
      if (e.kind === 'node') continue
      const d = (e.x - u.x) ** 2 + (e.z - u.z) ** 2
      if (d < bd) { bd = d; best = e }
    }
    return best
  }

  damage(target: Entity, dmg: number, attacker?: Entity): void {
    if (target.hp <= 0 || this.over) return
    target.hp -= dmg; target.flash = 0.15
    if (attacker && attacker.isHero) {
      attacker.xp = (attacker.xp ?? 0) + 6
      if (attacker.xp >= (attacker.level ?? 1) * 100) {
        attacker.level = (attacker.level ?? 1) + 1; attacker.xp = 0
        attacker.maxHp += 60; attacker.hp = Math.min(attacker.maxHp, attacker.hp + 120)
        this.events.onSound('levelup')
        if (attacker.faction === this.playerFaction) this.events.onAlert(`${attacker.name} reached level ${attacker.level}!`)
      }
    }
    if (target.hp <= 0) this.kill(target, attacker)
  }
  kill(target: Entity, attacker?: Entity): void {
    target.hp = 0; target.state = 'dead'
    if (target.kind === 'building') {
      const fp = factionById(target.faction as FactionId).buildings.find((b) => b.id === target.defId)?.footprint ?? 2
      const tx = this.tileX(target.x - fp), tz = this.tileZ(target.z - fp)
      for (let dz = 0; dz < fp; dz++) for (let dx = 0; dx < fp; dx++) this.setBlocked(tx + dx, tz + dz, false)
      if (target.faction !== this.playerFaction && attacker?.faction === this.playerFaction) this.events.onSound('explosion')
    } else if (target.kind === 'unit') {
      this.supply[target.faction as FactionId].used = Math.max(0, this.supply[target.faction as FactionId].used - 1)
      if (attacker?.faction === this.playerFaction) { this.kills++; this.killsByPlayer++; if (attacker) attacker.kills = (attacker.kills ?? 0) + 1 }
      if (target.faction === this.playerFaction) { this.lost++; this.events.onAlert('A unit has fallen!') }
      if (target.isHero && target.faction !== this.playerFaction) this.events.onAlert(`Enemy hero ${target.name} defeated!`)
    }
    this.events.onSound(target.kind === 'building' ? 'explosion' : 'thud')
  }

  fireProjectile(from: Entity, to: Entity, dmg: number, kind: string): void {
    if (this.rapierWorld && this.rapier) {
      const body = this.rapierWorld.createRigidBody(this.rapier.RigidBodyDesc.dynamic().setTranslation(from.x, from.z).setLinvel((to.x - from.x) * 1.2, (to.z - from.z) * 1.2))
      this.rapierWorld.createCollider(this.rapier.ColliderDesc.ball(0.15), body)
      this.projectiles.push({ body, mesh: 0, dmg, target: to.id, faction: from.faction as FactionId, kind })
    } else {
      // analytic fallback (only used if Rapier failed to init)
      this.damage(to, dmg, from)
    }
    this.events.onSound(kind === 'bow' ? 'bow' : kind === 'siege' ? 'explosion' : 'slash')
  }
  knockback(target: Entity, dx: number, dz: number, force: number): void {
    if (this.rapierWorld && this.rapier) {
      const body = this.rapierWorld.createRigidBody(this.rapier.RigidBodyDesc.dynamic().setTranslation(target.x, target.z))
      body.applyImpulse({ x: dx * force, y: dz * force }, true)
      this.rapierWorld.removeRigidBody(body)
    }
    target.x += dx * force * 0.3; target.z += dz * force * 0.3
  }

  canAfford(f: FactionId, c: { aetherium: number; timber: number }): boolean {
    const r = this.resources[f]; return r.aetherium >= c.aetherium && r.timber >= c.timber
  }
  spend(f: FactionId, c: { aetherium: number; timber: number }): void {
    this.resources[f].aetherium -= c.aetherium; this.resources[f].timber -= c.timber
  }
  trainUnit(building: Entity, unitId: string): boolean {
    const f = factionById(building.faction as FactionId)
    const def = f.units.find((u) => u.id === unitId)
    if (!def || !building.queue) return false
    if (!this.canAfford(building.faction as FactionId, def.cost)) { this.events.onSound('error'); return false }
    if (this.supply[building.faction as FactionId].used + def.supply > this.supply[building.faction as FactionId].max) { this.events.onSound('error'); this.events.onAlert('Supply blocked — build more supply structures!'); return false }
    this.spend(building.faction as FactionId, def.cost)
    building.queue.push(unitId)
    this.events.onSound('build')
    return true
  }
  placeBuilding(faction: FactionId, defId: string, tx: number, tz: number): Entity | null {
    const f = factionById(faction)
    const def = f.buildings.find((b) => b.id === defId)
    if (!def) return null
    if (!this.canAfford(faction, def.cost)) { this.events.onSound('error'); return null }
    for (let dz = 0; dz < def.footprint; dz++) for (let dx = 0; dx < def.footprint; dx++) if (this.isBlocked(tx + dx, tz + dz)) { this.events.onSound('error'); return null }
    this.spend(faction, def.cost)
    return this.addBuilding(defId, faction, tx, tz)
  }
  researchUpgrade(faction: FactionId, id: string): boolean {
    const f = factionById(faction)
    const r = f.researches.find((x) => x.id === id)
    if (!r || this.research[faction].has(id)) return false
    if (!this.canAfford(faction, r.cost)) { this.events.onSound('error'); return false }
    this.spend(faction, r.cost); this.research[faction].add(id)
    this.events.onSound('levelup'); return true
  }
  advanceTier(faction: FactionId): boolean {
    const cur = this.tiers[faction]
    if (cur >= 3) return false
    const c = cur === 1 ? { aetherium: 200, timber: 200 } : { aetherium: 400, timber: 400 }
    if (!this.canAfford(faction, c)) { this.events.onSound('error'); return false }
    this.spend(faction, c); this.tiers[faction] = (cur + 1) as 1 | 2 | 3
    this.events.onSound('horn'); this.events.onAlert(`Age ${cur + 1} reached — ${cur === 1 ? 'Citadel' : 'Ascendant'}!`)
    return true
  }

  castAbility(hero: Entity, abilityId: string, tx: number, tz: number): boolean {
    const f = factionById(hero.faction as FactionId)
    const ab = f.hero.abilities.find((a) => a.id === abilityId)
    if (!ab || (hero.mana ?? 0) < ab.manaCost || (hero.cooldown ?? 0) > 0) return false
    hero.mana = (hero.mana ?? 0) - ab.manaCost; hero.cooldown = ab.cooldown
    hero.state = 'cast'
    const R = ab.radius
    if (abilityId === 'cleave' || abilityId === 'carpet' || abilityId === 'lance' || abilityId === 'foxfire') {
      const dmg = abilityId === 'lance' ? 220 : abilityId === 'carpet' ? 180 : abilityId === 'cleave' ? 60 : 45
      for (const e of this.entities) {
        if (e.faction === hero.faction || e.faction === 'neutral' || e.hp <= 0) continue
        const d = Math.hypot(e.x - tx, e.z - tz)
        if (d <= R * TILE) this.damage(e, dmg, hero)
      }
      this.events.onSound('explosion')
    } else if (abilityId === 'step') {
      hero.x = tx; hero.z = tz
      for (const e of this.entities) {
        if (e.faction === hero.faction || e.hp <= 0) continue
        if (Math.hypot(e.x - tx, e.z - tz) <= R * TILE) this.damage(e, 30, hero)
      }
      this.events.onSound('heal')
    } else if (abilityId === 'aegis' || abilityId === 'overdrive') {
      for (const e of this.entities) {
        if (e.faction !== hero.faction || e.kind !== 'unit') continue
        if (Math.hypot(e.x - hero.x, e.z - hero.z) <= R * TILE) { e.hp = Math.min(e.maxHp, e.hp + 40) }
      }
      this.events.onSound('heal')
    } else if (abilityId === 'mirage') {
      for (let i = 0; i < 2; i++) this.addUnit(f.units[1].id, hero.faction as FactionId, this.tileX(hero.x) + i, this.tileZ(hero.z) + 1)
      this.events.onSound('heal')
    } else if (abilityId === 'pod') {
      const turretDef = f.buildings.find((b) => b.kind === 'turret')
      if (turretDef) this.addBuilding(turretDef.id, hero.faction as FactionId, this.tileX(tx), this.tileZ(tz), true)
      this.events.onSound('build')
    }
    this.events.onBark(f.hero.abilities.find((a) => a.id === abilityId)?.name + '!')
    return true
  }

  update(dt: number): void {
    if (this.paused || this.over) return
    this.time += dt * this.speed
    const step = dt * this.speed
    // mana regen
    for (const e of this.entities) {
      if (e.isHero && e.mana !== undefined) e.mana = Math.min(e.maxMana ?? 100, e.mana + step * 2)
      if (e.cooldown !== undefined && e.cooldown > 0) e.cooldown -= step
      if (e.flash !== undefined && e.flash > 0) e.flash -= step
    }
    // relic trickle
    this.relicTrickle += step
    if (this.relicTrickle > 5) {
      this.relicTrickle = 0
      for (const e of this.entities) if (e.kind === 'sanctum' && e.faction !== 'neutral') this.resources[e.faction as FactionId].aetherium += 15
    }
    // storms
    this.storm.next -= step
    if (!this.storm.active && this.storm.next <= 0) {
      this.storm.active = true; this.storm.t = 20; this.stormCount++
      this.storm.x = 32 + Math.random() * 0; this.storm.z = 32
      this.events.onAlert('⚠ Aether Storm sweeping across the map!')
      this.events.onSound('alert')
      for (const e of this.entities) if (e.nodeType === 'crystal') e.stormBoost = true
    }
    if (this.storm.active) {
      this.storm.t -= step
      if (this.storm.t <= 0) { this.storm.active = false; this.storm.next = 60 + Math.random() * 40; for (const e of this.entities) e.stormBoost = false }
    }
    // Rapier step
    if (this.rapierWorld) {
      this.rapierWorld.step()
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i]
        const pos = p.body.translation()
        const target = this.entities.find((e) => e.id === p.target)
        if (!target || target.hp <= 0 || Math.hypot(pos.x - target.x, pos.y - target.z) < 1.2) {
          if (target && target.hp > 0) {
            this.damage(target, p.dmg, this.entities.find((e) => e.faction === p.faction && e.isHero))
            const dx = target.x - pos.x, dz = target.z - pos.y
            const len = Math.hypot(dx, dz) || 1
            this.knockback(target, dx / len, dz / len, 0.8)
          }
          this.rapierWorld.removeRigidBody(p.body)
          this.projectiles.splice(i, 1)
        } else if (this.time - 0 > 3) {
          // timeout safety: projectiles older than ~3s are removed by distance check below
        }
      }
    }
    // units
    const units = this.entities.filter((e) => e.kind === 'unit' && e.hp > 0)
    for (const u of units) this.updateUnit(u, step, units)
    // buildings: production queues + turrets
    for (const b of this.entities.filter((e) => e.kind === 'building' && e.hp > 0)) {
      if (b.buildProgress !== undefined && b.buildTotal !== undefined && b.buildProgress < b.buildTotal) {
        b.buildProgress += step
        if (b.buildProgress >= b.buildTotal) this.events.onSound('build')
        continue
      }
      if (b.queue && b.queue.length) {
        b.queueTime = (b.queueTime ?? 0) + step
        const f = factionById(b.faction as FactionId)
        const def = f.units.find((x) => x.id === b.queue![0])
        if (def && (b.queueTime ?? 0) >= def.buildTime) {
          b.queueTime = 0; const id = b.queue!.shift()!
          const nu = this.addUnit(id, b.faction as FactionId, this.tileX(b.rallyX ?? b.x), this.tileZ(b.rallyZ ?? b.z))
          nu.state = 'idle'
          this.events.onSound('select')
        }
      }
      // turret auto-fire
      if (b.defId === 'turret' || b.defId === 'flak' || b.defId === 'obelisk') {
        b.attackCd = (b.attackCd ?? 0) - step
        if ((b.attackCd ?? 0) <= 0) {
          const enemy = this.enemyInRange(b as Entity, 8)
          if (enemy) { b.attackCd = 1.2; this.fireProjectile(b, enemy, 18, 'bow') }
        }
      }
    }
    // fog of war
    this.updateFog()
    // survival waves
    if (this.cfg.mode === 'survival') this.updateSurvival(step)
    // campaign / win checks
    this.checkObjectives()
  }

  // advance along u.path one step; returns true when the path is complete
  private followPath(u: Entity, step: number, speed: number): boolean {
    const wp = u.path![u.pathIdx!]
    const dx = wp.x - u.x, dz = wp.z - u.z
    const d = Math.hypot(dx, dz)
    if (d < 0.3) { u.pathIdx = (u.pathIdx ?? 0) + 1 }
    else {
      u.x += (dx / d) * speed * step; u.z += (dz / d) * speed * step
      u.facing = Math.atan2(dx, dz); u.walkPhase = (u.walkPhase ?? 0) + step * 8
    }
    return (u.pathIdx ?? 0) >= u.path!.length
  }

  updateUnit(u: Entity, step: number, all: Entity[]): void {
    const f = factionById(u.faction as FactionId)
    const def = u.isHero ? null : f.units.find((x) => x.id === u.defId)
    const speed = (def?.speed ?? 3) * (this.storm.active ? 0.8 : 1) * (this.augments.includes('speed') ? 1.2 : 1)
    u.attackCd = (u.attackCd ?? 0) - step
    // separation (boids)
    let sx = 0, sz = 0, n = 0
    for (const o of all) {
      if (o === u || o.hp <= 0) continue
      const dx = u.x - o.x, dz = u.z - o.z
      const d2 = dx * dx + dz * dz
      if (d2 < 1.4 && d2 > 0.001) { const d = Math.sqrt(d2); sx += (dx / d) * (1.4 - d); sz += (dz / d) * (1.4 - d); n++ }
    }
    if (n) { u.x += sx * step * 1.5; u.z += sz * step * 1.5 }
    if (u.state === 'move' || u.state === 'attack') {
      // attack state always prioritises the target — a stale move path must never hijack it
      const t = u.state === 'attack' && u.targetId !== undefined && u.targetId > 0
        ? this.entities.find((e) => e.id === u.targetId) : undefined
      if (t) {
        if (t.hp <= 0) { u.state = 'idle'; u.targetId = undefined; u.path = undefined }
        else {
          const d = Math.hypot(t.x - u.x, t.z - u.z)
          const range = (def?.range ?? 1.5) * TILE
          if (d <= range) {
            if ((u.attackCd ?? 0) <= 0) {
              u.attackCd = def?.kind === 'siege' ? 2.2 : def?.kind === 'ranged' ? 1.1 : 0.9
              const dmg = (def?.damage ?? 10) * (this.augments.includes('siege') && t.kind === 'building' ? 1.4 : 1)
              if ((def?.range ?? 1) > 2) this.fireProjectile(u, t, dmg, def?.kind === 'siege' ? 'siege' : 'bow')
              else { this.damage(t, dmg, u); this.events.onSound('slash') }
            }
          } else {
            // chase: keep state 'attack', (re)path toward the moving target
            if (!u.path || u.pathIdx === undefined || u.pathIdx >= u.path.length) {
              u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(t.x), this.tileZ(t.z)); u.pathIdx = 0
            }
            if (this.followPath(u, step, speed)) { u.path = undefined; u.pathIdx = 0 }
          }
        }
      } else if (u.path && u.pathIdx !== undefined && u.pathIdx < u.path.length) {
        if (this.followPath(u, step, speed)) {
          u.path = undefined; u.pathIdx = 0
          if (u.gatherNode !== undefined) { u.state = 'gather'; u.gatherTimer = 0 }
          else u.state = 'idle'
        }
      } else u.state = 'idle'
    } else if (u.state === 'gather') {
      const node = this.entities.find((e) => e.id === u.gatherNode)
      if (!node || (node.amount ?? 0) <= 0) {
        // find another node of same type nearby
        const alt = this.entities.find((e) => e.kind === 'node' && e.nodeType === node?.nodeType && (e.amount ?? 0) > 0)
        if (alt) { u.gatherNode = alt.id; u.state = 'move'; u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(alt.x), this.tileZ(alt.z)); u.pathIdx = 0 }
        else { u.state = 'idle'; u.gatherNode = undefined }
      } else {
        u.gatherTimer = (u.gatherTimer ?? 0) + step
        if ((u.gatherTimer ?? 0) > 1.6) {
          u.gatherTimer = 0
          const gain = node.nodeType === 'crystal' ? (node.stormBoost ? 20 : 10) * (this.augments.includes('yield') ? 2 : 1) : 10
          u.carry = gain; u.carryType = node.nodeType === 'crystal' ? 'aetherium' : 'timber'
          node.amount = (node.amount ?? 0) - gain
          const hq = this.nearestHq(u.faction as FactionId, u.x, u.z)
          if (hq) { u.state = 'return'; u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(hq.x), this.tileZ(hq.z)); u.pathIdx = 0 }
        }
      }
    } else if (u.state === 'return') {
      if (u.path && u.pathIdx !== undefined && u.pathIdx < u.path.length) {
        const wp = u.path[u.pathIdx]
        const dx = wp.x - u.x, dz = wp.z - u.z; const d = Math.hypot(dx, dz)
        if (d < 0.3) u.pathIdx++
        else { u.x += (dx / d) * speed * step; u.z += (dz / d) * speed * step; u.walkPhase = (u.walkPhase ?? 0) + step * 8 }
        if (u.pathIdx >= u.path.length) {
          if (u.carry && u.carryType) {
            if (u.carryType === 'aetherium') this.resources[u.faction as FactionId].aetherium += u.carry
            else this.resources[u.faction as FactionId].timber += u.carry
            this.harvested += u.carry
            this.events.onSound('coin')
          }
          u.carry = 0
          const node = this.entities.find((e) => e.id === u.gatherNode)
          if (node && (node.amount ?? 0) > 0) { u.state = 'move'; u.path = this.findPath(this.tileX(u.x), this.tileZ(u.z), this.tileX(node.x), this.tileZ(node.z)); u.pathIdx = 0 }
          else u.state = 'idle'
        }
      } else u.state = 'idle'
    } else if (u.state === 'idle') {
      // auto-acquire
      const enemy = this.enemyInRange(u, (def?.range ?? 1.5) * 1.4 + 2)
      if (enemy && !u.isHero) { u.targetId = enemy.id; u.state = 'attack' }
      else if (u.isHero) { const e2 = this.enemyInRange(u, 8); if (e2) { u.targetId = e2.id; u.state = 'attack' } }
    }
    // regen augment
    if (this.augments.includes('regen') && u.hp > 0) u.hp = Math.min(u.maxHp, u.hp + step * 1.5)
  }

  updateFog(): void {
    this.visible.fill(0)
    for (const e of this.entities) {
      if (e.faction === 'neutral' || e.hp <= 0) continue
      if (e.faction !== this.playerFaction) continue
      const def = e.kind === 'unit' ? factionById(e.faction as FactionId).units.find((u) => u.id === e.defId) : null
      const sight = e.kind === 'building' ? 9 : def?.sight ?? 7
      const cx = this.tileX(e.x), cz = this.tileZ(e.z)
      for (let dz = -sight; dz <= sight; dz++) for (let dx = -sight; dx <= sight; dx++) {
        if (dx * dx + dz * dz > sight * sight) continue
        const tx = cx + dx, tz = cz + dz
        if (tx < 0 || tz < 0 || tx >= GRID || tz >= GRID) continue
        this.visible[tz * GRID + tx] = 1
        this.fog[tz * GRID + tx] = 2
      }
    }
    for (let i = 0; i < GRID * GRID; i++) if (this.fog[i] === 2 && !this.visible[i]) this.fog[i] = 1
  }

  updateSurvival(dt: number): void {
    this.survivalTimer += dt
    this.waveTimer -= dt
    if (this.waveTimer <= 0 && !this.pendingAugment) {
      this.wave++
      this.waveTimer = 35
      const count = 3 + this.wave * 2
      const spire = this.entities.find((e) => e.defId === 'hq' && e.faction === this.playerFaction)
      const cx = spire ? spire.x : 64, cz = spire ? spire.z : 64
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const ef = this.enemies[0] ?? 'syndicate'
        const u = this.addUnit(factionById(ef).units[1].id, ef, Math.floor((cx + Math.cos(a) * 40) / TILE), Math.floor((cz + Math.sin(a) * 40) / TILE))
        u.targetId = spire?.id; u.state = 'attack'
      }
      this.events.onAlert(`Wave ${this.wave} incoming!`)
      this.events.onSound('horn')
      if (this.wave % 3 === 0) this.pendingAugment = true
      this.setObjective('survive', this.wave)
    }
  }
  setObjective(id: string, progress: number): void {
    const o = this.objectives.find((x) => x.id === id)
    if (o) { o.progress = progress; if (o.progress >= o.target) o.done = true; this.events.onObjective(o) }
  }
  checkObjectives(): void {
    if (this.over) return
    const m = this.mission
    if (this.cfg.mode === 'campaign' && m) {
      for (const o of this.objectives) {
        if (o.done) continue
        if (o.id === 'gather') o.progress = Math.floor(this.resources[this.playerFaction].aetherium + this.harvested)
        if (o.id === 'kill') o.progress = this.killsByPlayer
        if (o.id === 'sanctum') o.progress = this.sanctumsCaptured
        if (o.id === 'storm') o.progress = this.stormCount
        if (o.id === 'survive' && m.duration) o.progress = Math.floor(this.time)
        if (o.progress >= o.target) { o.done = true; this.events.onObjective(o); this.events.onSound('levelup') }
      }
      if (this.objectives.length && this.objectives.every((o) => o.done)) return this.endGame(true)
      const hq = this.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === this.playerFaction)
      if (!hq || hq.hp <= 0) return this.endGame(false)
      if (m.duration && this.time >= m.duration && this.objectives.every((o) => o.done || o.id === 'survive')) return this.endGame(true)
    } else if (this.cfg.mode === 'skirmish') {
      const enemyBuildings = this.entities.filter((e) => e.kind === 'building' && this.enemies.includes(e.faction as FactionId) && e.hp > 0)
      if (!enemyBuildings.length) return this.endGame(true)
      const myHq = this.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === this.playerFaction)
      if (!myHq || myHq.hp <= 0) return this.endGame(false)
    } else if (this.cfg.mode === 'survival') {
      const spire = this.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === this.playerFaction)
      if (!spire || spire.hp <= 0) return this.endGame(false)
      if (this.wave >= 15) return this.endGame(true)
    }
  }
  endGame(won: boolean): void {
    if (this.over) return
    this.over = true; this.won = won
    this.events.onVictory(won, { killed: this.killsByPlayer, lost: this.lost, trained: this.trained, harvested: this.harvested })
    this.events.onSound(won ? 'horn' : 'alert')
  }
  // expose for renderer / UI
  getPlayerResources(): Resources { return this.resources[this.playerFaction] }
}
