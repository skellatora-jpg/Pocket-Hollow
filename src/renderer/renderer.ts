// PixiJS v8 2D isometric renderer for Aetherfall.
// Iso projection: tile 64x32, sx=(x-z)*16, sy=(x+z)*8 (world 0..128).
// One pre-rendered terrain texture, depth-sorted entity sprites, fog-of-war
// overlay, effects, Rapier projectiles, ambient particles.
import { Application, Container, Graphics, Sprite, Text, Texture } from 'pixi.js'
import { SpriteBank, paintTerrain, isoX, isoY, ISO_W, ISO_H, TEAM_COLORS, unitKindOf } from './sprites'
import { BIOMES } from '../engine/textures'
import { GRID, TILE, type Simulation } from '../engine/simulation'
import { factionById } from '../data/factions'
import type { BiomeId, Entity } from '../types/game'
import type { WorldData } from '../engine/world'

interface EntView {
  c: Container
  sprite: Sprite
  ring: Graphics
  hp: Graphics
  baseScale: number
  height: number
  lastFrame: number
  deathAt: number
  isBuilding: boolean
  isNode: boolean
  emitter: boolean
}
interface Fx {
  obj: Container | Graphics | Text | Sprite
  life: number
  max: number
  kind: 'text' | 'slash' | 'boom' | 'ring'
  vy?: number
}
interface Particle { s: Sprite; vx: number; vy: number; ph: number }

const WALK_FRAMES = [1, 2, 3, 4]

export class Renderer {
  app: Application
  sim: Simulation
  biome: BiomeId
  bank: SpriteBank
  ready: Promise<void>
  zoom = 1
  fps = 0
  drawCalls = 0
  lowFx: boolean
  camX = 64
  camZ = 64
  shake = 0
  hitStop = 0

  private container: HTMLElement
  private world = new Container()
  private entityLayer = new Container()
  private fxLayer = new Container()
  private terrainSprite: Sprite | null = null
  private fogSprite: Sprite | null = null
  private fogCanvas: HTMLCanvasElement
  private fogCtx: CanvasRenderingContext2D
  private fogTex: Texture | null = null
  private fogLast = new Uint8Array(GRID * GRID)
  private fogDirty = true
  private lastFog = 0
  private views = new Map<number, EntView>()
  private decoViews: Sprite[] = []
  private effects: Fx[] = []
  private particles: Particle[] = []
  private smokePool: { s: Sprite; life: number; max: number }[] = []
  private smokeTimer = 0
  private projPool: Sprite[] = []
  private time = 0
  private destroyed = false
  private onResize = (): void => this.updateCamera()

  constructor(container: HTMLElement, sim: Simulation, biome: BiomeId, lowFx = false) {
    this.container = container
    this.sim = sim
    this.biome = biome
    this.lowFx = lowFx
    this.app = new Application()
    this.bank = new SpriteBank(lowFx)
    this.fogCanvas = document.createElement('canvas')
    this.fogCanvas.width = ISO_W
    this.fogCanvas.height = ISO_H + 32
    this.fogCtx = this.fogCanvas.getContext('2d')!
    this.ready = this.init()
    window.addEventListener('resize', this.onResize)
  }

  private async init(): Promise<void> {
    await this.app.init({
      background: BIOMES[this.biome].sky,
      resizeTo: this.container,
      antialias: true,
      autoStart: false,
    })
    this.container.appendChild(this.app.canvas)
    this.app.canvas.style.position = 'absolute'
    this.app.canvas.style.inset = '0'
    this.world.sortableChildren = true
    this.entityLayer.sortableChildren = true
    this.fxLayer.sortableChildren = true
    this.world.addChild(this.entityLayer)
    this.world.addChild(this.fxLayer)
    this.app.stage.addChild(this.world)
    await this.bank.ready
    this.updateCamera()
  }

  /** Build terrain + decorations from world data (call after buildWorld). */
  async initWorld(w: WorldData): Promise<void> {
    await this.ready
    if (this.destroyed) return
    const terrainCanvas = paintTerrain(w.tileTypes, this.biome, 7)
    const tex = Texture.from(terrainCanvas)
    this.terrainSprite = new Sprite(tex)
    this.terrainSprite.position.set(-ISO_W / 2, 0)
    this.terrainSprite.zIndex = -10000
    this.world.addChildAt(this.terrainSprite, 0)
    // generated terrain diamonds as large ground patches (plazas / farms / shore)
    const patch = (name: string, wx: number, wz: number, width: number) => {
      const t = this.bank.terrainPatch(name)
      if (!t) return
      const s = new Sprite(t)
      s.anchor.set(0.5, 0.5)
      s.width = width
      s.height = (width * t.height) / t.width
      s.position.set(isoX(wx, wz), isoY(wx, wz))
      s.zIndex = -9000
      this.world.addChild(s)
    }
    patch('cobble', 17, 109, 460)
    patch('cobble', 109, 17, 460)
    patch('cobble', 109, 109, 460)
    patch('farm', 26, 100, 300)
    patch('farm', 100, 26, 300)
    patch('grass-flower', 60, 60, 380)
    patch('grass-flower', 40, 90, 320)
    if (this.biome === 'ruins' || this.biome === 'caldera') patch('shore', 64, 42, 420)
    // decorations (walls, farms, stalls, houses, rocks) — static sprites
    for (const d of w.decorations) {
      const wx = d.tx * TILE + 1, wz = d.tz * TILE + 1
      let t: Texture | null = null
      let width = 120
      if (d.type === 'wall') { t = this.bank.wallTexture(); width = 130 }
      else if (d.type === 'stall') { t = this.bank.marketTexture(); width = 110 }
      else if (d.type === 'house') { t = this.bank.buildingTexture('supply', 'vanguard'); width = 140 }
      else if (d.type === 'farm') { t = this.bank.terrainPatch('farm'); width = 150 }
      else if (d.type === 'rock') { t = this.bank.nodeTexture({ nodeType: 'wreck' } as Entity, this.biome); width = 64 }
      if (!t) continue
      const s = new Sprite(t)
      s.anchor.set(0.5, 1)
      s.width = width
      s.height = (width * t.height) / t.width
      if (d.flip) s.scale.x = -s.scale.x
      s.position.set(isoX(wx, wz), isoY(wx, wz))
      s.zIndex = wx + wz
      this.entityLayer.addChild(s)
      this.decoViews.push(s)
    }
    // trees (static, depth-sorted with entities)
    for (const tr of w.treeTiles) {
      const wx = tr.tx * TILE + 1, wz = tr.tz * TILE + 1
      const t = this.bank.treeTexture(tr.variant, this.biome)
      const s = new Sprite(t)
      s.anchor.set(0.5, 1)
      const h = 118 + (tr.variant % 3) * 16
      s.height = h
      s.width = (h * t.width) / t.height
      s.position.set(isoX(wx, wz), isoY(wx, wz))
      s.zIndex = wx + wz
      this.entityLayer.addChild(s)
      this.decoViews.push(s)
    }
    // fog overlay
    this.fogTex = Texture.from(this.fogCanvas)
    this.fogSprite = new Sprite(this.fogTex)
    this.fogSprite.position.set(-ISO_W / 2, 0)
    this.fogSprite.zIndex = 9000
    this.world.addChild(this.fogSprite)
    this.fogDirty = true
    // ambient particles
    if (!this.lowFx) {
      const colors: ('pink' | 'orange' | 'cyan' | 'white')[] =
        this.biome === 'sakura' ? ['pink', 'white'] : this.biome === 'caldera' ? ['orange', 'white'] : ['white', 'cyan']
      for (let i = 0; i < 110; i++) {
        const s = new Sprite(this.bank.dot(colors[i % colors.length]))
        s.anchor.set(0.5, 0.5)
        const sc = 0.35 + Math.random() * 0.5
        s.scale.set(sc, sc)
        s.alpha = 0.45 + Math.random() * 0.35
        s.position.set(-1800 + Math.random() * 3600, Math.random() * 2000)
        s.zIndex = 9500
        this.world.addChild(s)
        this.particles.push({ s, vx: -6 - Math.random() * 10, vy: 8 + Math.random() * 14, ph: Math.random() * 6 })
      }
    }
    this.updateCamera()
  }

  // ---- camera ----
  updateCamera(): void {
    if (!this.app.renderer) return
    const w = this.app.renderer.width || this.container.clientWidth
    const h = this.app.renderer.height || this.container.clientHeight
    this.world.scale.set(this.zoom)
    this.world.position.set(
      w / 2 - isoX(this.camX, this.camZ) * this.zoom,
      h * 0.55 - isoY(this.camX, this.camZ) * this.zoom,
    )
  }
  setZoom(z: number): void {
    this.zoom = Math.max(0.45, Math.min(2.2, z))
    this.updateCamera()
  }
  pan(dx: number, dz: number): void {
    this.camX = Math.max(8, Math.min(120, this.camX + dx))
    this.camZ = Math.max(8, Math.min(120, this.camZ + dz))
    this.updateCamera()
  }
  jumpTo(x: number, z: number): void {
    this.camX = x; this.camZ = z
    this.updateCamera()
  }
  worldToScreen(x: number, z: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect()
    return {
      x: isoX(x, z) * this.zoom + this.world.position.x + rect.left,
      y: isoY(x, z) * this.zoom + this.world.position.y + rect.top,
    }
  }
  screenToWorld(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.app.canvas.getBoundingClientRect()
    const lx = (clientX - rect.left - this.world.position.x) / this.zoom
    const ly = (clientY - rect.top - this.world.position.y) / this.zoom
    const x = (lx / 16 + ly / 8) / 2
    const z = (ly / 8 - lx / 16) / 2
    return { x, z }
  }
  pickEntity(clientX: number, clientY: number): Entity | null {
    const w = this.screenToWorld(clientX, clientY)
    if (!w) return null
    let best: Entity | null = null
    let bestScore = Infinity
    for (const e of this.sim.entities) {
      if (e.hp <= 0 && e.kind !== 'building') continue
      if (e.kind === 'node' && (e.amount ?? 0) <= 0) continue
      const dx = e.x - w.x, dz = e.z - w.z
      const screenDx = (dx - dz) * 16 * this.zoom
      const screenDy = (dx + dz) * 8 * this.zoom
      const dist = Math.hypot(screenDx, screenDy)
      const fp = e.kind === 'building'
        ? (factionById(e.faction === 'neutral' ? 'vanguard' : e.faction).buildings.find((b) => b.id === e.defId)?.footprint ?? 2) * TILE
        : 0
      const radius = e.kind === 'building' ? 46 + fp * 6 : e.kind === 'sanctum' ? 50 : 30
      if (dist < radius * this.zoom + 14) {
        // prefer front-most (largest depth) among near candidates
        const score = dist - (e.x + e.z) * 0.5
        if (score < bestScore) { bestScore = score; best = e }
      }
    }
    return best
  }

  // ---- effects ----
  damageText(x: number, z: number, text: string, color = '#ffd75e'): void {
    const t = new Text({
      text, style: { fontFamily: 'Segoe UI, sans-serif', fontSize: 20, fontWeight: 'bold', fill: color, stroke: { color: '#14121d', width: 4 } },
    })
    t.anchor.set(0.5, 1)
    t.position.set(isoX(x, z), isoY(x, z) - 46)
    t.zIndex = 9600
    this.fxLayer.addChild(t)
    this.effects.push({ obj: t, life: 0.9, max: 0.9, kind: 'text', vy: -34 })
  }
  slash(x: number, z: number, color = '#ffe9a8'): void {
    const g = new Graphics()
    g.arc(0, 0, 34, -0.4, Math.PI * 0.9)
    g.stroke({ color, width: 7 })
    g.position.set(isoX(x, z), isoY(x, z) - 26)
    g.rotation = Math.random() * 3
    g.zIndex = 9600
    this.fxLayer.addChild(g)
    this.effects.push({ obj: g, life: 0.22, max: 0.22, kind: 'slash' })
    this.hitStop = Math.max(this.hitStop, 0.05)
  }
  explosion(x: number, z: number, big = false): void {
    const g = new Graphics()
    g.circle(0, 0, big ? 46 : 26)
    g.fill({ color: 0xffa030, alpha: 0.85 })
    g.circle(0, -8, big ? 28 : 15)
    g.fill({ color: 0xffd75e, alpha: 0.9 })
    g.position.set(isoX(x, z), isoY(x, z) - 18)
    g.zIndex = 9600
    this.fxLayer.addChild(g)
    this.effects.push({ obj: g, life: 0.4, max: 0.4, kind: 'boom' })
    this.shake = Math.max(this.shake, big ? 10 : 5)
  }
  ring(x: number, z: number, color = 0x37e0d8): void {
    const g = new Graphics()
    g.ellipse(0, 0, 34, 14)
    g.stroke({ color, width: 4 })
    g.position.set(isoX(x, z), isoY(x, z))
    g.zIndex = 9600
    this.fxLayer.addChild(g)
    this.effects.push({ obj: g, life: 0.5, max: 0.5, kind: 'ring' })
  }

  // ---- per-frame sync ----
  private frameFor(e: Entity): number {
    const moving = e.state === 'move' || e.state === 'return'
    if (e.state === 'dead' || e.hp <= 0) return 7
    if (e.state === 'attack') return (Math.floor(this.time * 5) % 2) + 5
    if (e.state === 'gather') return 5
    if (moving) return WALK_FRAMES[Math.floor((e.walkPhase ?? 0) / 1.4) % 4]
    return 0
  }

  sync(dt: number): void {
    if (this.destroyed || !this.app.renderer) return
    this.time += dt
    if (this.hitStop > 0) { this.hitStop -= dt; return }
    const shx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0
    const shy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0
    this.shake = Math.max(0, this.shake - dt * 24)
    this.updateCamera()
    if (shx || shy) { this.world.position.x += shx; this.world.position.y += shy }

    const seen = new Set<number>()
    for (const e of this.sim.entities) {
      if (e.kind === 'node' && (e.amount ?? 0) <= 0) continue
      if (e.hp <= 0 && e.kind === 'unit') {
        const v = this.views.get(e.id)
        if (v) {
          if (!v.deathAt) v.deathAt = this.time
          const age = this.time - v.deathAt
          v.c.alpha = Math.max(0, 1 - age / 2)
          if (age > 2) { this.entityLayer.removeChild(v.c); this.views.delete(e.id) }
        }
        continue
      }
      seen.add(e.id)
      let v = this.views.get(e.id)
      if (!v) {
        const nv = this.createView(e)
        if (!nv) continue
        v = nv
        this.views.set(e.id, v)
      }
      this.updateView(v, e, dt)
    }
    for (const [id, v] of this.views) {
      if (!seen.has(id) && !this.sim.entities.find((e) => e.id === id && e.hp <= 0)) {
        this.entityLayer.removeChild(v.c)
        this.views.delete(id)
      }
    }
    // projectiles (Rapier bodies)
    for (let i = 0; i < this.sim.projectiles.length; i++) {
      const p = this.sim.projectiles[i]
      let s = this.projPool[i]
      if (!s) {
        s = new Sprite(this.bank.dot(p.kind === 'siege' ? 'orange' : 'white'))
        s.anchor.set(0.5, 0.5)
        s.scale.set(0.9, 0.9)
        s.zIndex = 9400
        this.world.addChild(s)
        this.projPool[i] = s
      }
      const pos = p.body.translation()
      s.visible = true
      s.position.set(isoX(pos.x, pos.y), isoY(pos.x, pos.y) - 22)
    }
    for (let i = this.sim.projectiles.length; i < this.projPool.length; i++) this.projPool[i].visible = false
    // effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i]
      ef.life -= dt
      const f = Math.max(0, ef.life / ef.max)
      if (ef.kind === 'text') {
        ef.obj.position.y += (ef.vy ?? 0) * dt
        ef.obj.alpha = f
      } else if (ef.kind === 'slash') {
        ef.obj.alpha = f
        ef.obj.scale.set(1 + (1 - f) * 0.7)
      } else if (ef.kind === 'boom') {
        ef.obj.alpha = f * 0.9
        ef.obj.scale.set(1 + (1 - f) * 1.6)
      } else {
        ef.obj.alpha = f
        ef.obj.scale.set(1 + (1 - f) * 2.4)
      }
      if (ef.life <= 0) {
        ef.obj.parent?.removeChild(ef.obj)
        this.effects.splice(i, 1)
      }
    }
    // ambient particles drift
    for (const p of this.particles) {
      p.s.position.x += p.vx * dt
      p.s.position.y += p.vy * dt + Math.sin(this.time + p.ph) * 6 * dt
      if (p.s.position.y > 2050) { p.s.position.y = -20; p.s.position.x = -1800 + Math.random() * 3600 }
      if (p.s.position.x < -1900) p.s.position.x = 1800
    }
    // chimney smoke + brazier embers
    this.smokeTimer -= dt
    if (!this.lowFx && this.smokeTimer <= 0) {
      this.smokeTimer = 0.16
      for (const v of this.views.values()) {
        if (!v.emitter || Math.random() > 0.4) continue
        const free = this.smokePool.find((s) => s.life <= 0)
        if (!free && this.smokePool.length >= 26) continue
        const s = free ?? (() => {
          const sp = new Sprite(this.bank.dot('smoke'))
          sp.anchor.set(0.5, 0.5)
          sp.zIndex = 9300
          this.world.addChild(sp)
          const rec = { s: sp, life: 0, max: 1 }
          this.smokePool.push(rec)
          return rec
        })()
        s.life = s.max = 1.6 + Math.random() * 0.8
        s.s.position.set(v.c.position.x + (Math.random() - 0.5) * 20, v.c.position.y - v.height * 0.85)
        s.s.alpha = 0.4
        s.s.scale.set(0.5, 0.5)
      }
    }
    for (const s of this.smokePool) {
      if (s.life <= 0) { s.s.visible = false; continue }
      s.life -= dt
      const f = Math.max(0, s.life / s.max)
      s.s.visible = true
      s.s.position.y -= 26 * dt
      s.s.position.x += Math.sin(this.time * 2 + s.max * 10) * 8 * dt
      s.s.alpha = 0.4 * f
      const sc = 0.5 + (1 - f) * 1.1
      s.s.scale.set(sc, sc)
    }
    // fog (throttled, incremental)
    if (this.time - this.lastFog > 0.4) {
      this.lastFog = this.time
      this.updateFog()
    }
    this.drawCalls = this.entityLayer.children.length + this.fxLayer.children.length
      + this.world.children.length + this.projPool.length
  }

  private createView(e: Entity): EntView | null {
    const c = new Container()
    const sprite = new Sprite(Texture.EMPTY)
    sprite.anchor.set(0.5, 1)
    const ring = new Graphics()
    const hp = new Graphics()
    c.addChild(ring)
    c.addChild(sprite)
    c.addChild(hp)
    c.zIndex = e.x + e.z
    this.entityLayer.addChild(c)
    const isBuilding = e.kind === 'building'
    const isNode = e.kind === 'node'
    const v: EntView = {
      c, sprite, ring, hp, baseScale: 1, height: 60, lastFrame: -1,
      deathAt: 0, isBuilding, isNode,
      emitter: isBuilding && (e.defId === 'hq' || e.defId === 'turret' || e.defId === 'flak' || e.defId === 'obelisk'),
    }
    return v
  }

  private updateView(v: EntView, e: Entity, dt: number): void {
    void dt
    const sx = isoX(e.x, e.z)
    const sy = isoY(e.x, e.z)
    v.c.position.set(sx, sy)
    v.c.zIndex = e.x + e.z
    const team = TEAM_COLORS[e.faction] ?? 0x9a938a
    // --- texture + size ---
    if (e.kind === 'sanctum') {
      const t = this.bank.sanctumTexture()
      if (v.sprite.texture !== t) { v.sprite.texture = t }
      v.height = 120
      v.sprite.height = 120 + Math.sin(this.time * 2 + e.id) * 4
      v.sprite.width = (v.sprite.height * t.width) / t.height
    } else if (e.kind === 'node') {
      const t = this.bank.nodeTexture(e, this.biome)
      if (v.sprite.texture !== t) v.sprite.texture = t
      const target = e.nodeType === 'crystal' ? 86 : e.nodeType === 'tree' ? 120 : 64
      v.height = target
      // depleted nodes shrink
      const frac = Math.max(0.35, (e.amount ?? 0) / 800)
      const grow = 0.6 + 0.4 * frac
      v.sprite.scale.set((target / t.width) * grow, (target / t.height) * grow)
    } else if (v.isBuilding) {
      const t = this.bank.buildingTexture(e.defId, e.faction === 'neutral' ? 'vanguard' : e.faction)
      if (v.sprite.texture !== t) v.sprite.texture = t
      const fp = factionById(e.faction === 'neutral' ? 'vanguard' : e.faction).buildings.find((b) => b.id === e.defId)?.footprint ?? 2
      const targetW = fp >= 3 ? 235 : 165
      const maxH = e.defId === 'turret' || e.defId === 'flak' || e.defId === 'obelisk' ? 250 : 230
      let sc = targetW / t.width
      if (t.height * sc > maxH) sc = maxH / t.height
      // construction progress: grow in
      if (e.buildProgress !== undefined && e.buildTotal) {
        const f = Math.max(0.35, e.buildProgress / e.buildTotal)
        sc *= f
        v.sprite.alpha = 0.65 + 0.35 * f
      } else {
        v.sprite.alpha = 1
      }
      v.sprite.scale.set(sc, sc)
      v.height = t.height * sc
      v.baseScale = sc
    } else {
      // unit
      const frames = this.bank.unitFrames(e)
      const fi = this.frameFor(e)
      const generated = frames.length === 8
      const idx = generated ? fi : fi === 7 ? 3 : fi === 0 ? 0 : fi <= 4 ? (fi % 2) + 1 : 3
      const t = frames[Math.min(idx, frames.length - 1)]
      if (v.sprite.texture !== t) v.sprite.texture = t
      const kind = unitKindOf(e)
      const targetH = e.isHero ? 78 : kind === 'cavalry' ? 68 : kind === 'siege' ? 62 : 56
      v.height = targetH
      const sc = targetH / t.height
      // mirror by facing: screen dx of the facing direction
      const f = e.facing ?? 0
      const faceRight = Math.sin(f) - Math.cos(f) >= 0
      const bob = e.state === 'move' || e.state === 'return'
        ? Math.abs(Math.sin(e.walkPhase ?? 0)) * 2.5
        : Math.sin(this.time * 2 + e.id) * 1.5
      v.sprite.scale.set(faceRight ? sc : -sc, sc)
      v.sprite.position.y = -bob
      if (e.flash && e.flash > 0) v.sprite.tint = 0xff8080
      else v.sprite.tint = 0xffffff
      v.lastFrame = fi
    }
    // --- selection ring + team disc ---
    v.ring.clear()
    if (e.kind === 'unit') {
      v.ring.ellipse(0, 0, 20, 8)
      v.ring.fill({ color: team, alpha: 0.4 })
    }
    if (e.selected) {
      v.ring.ellipse(0, 0, e.kind === 'building' ? 46 : 26, e.kind === 'building' ? 16 : 10)
      v.ring.stroke({ color: 0xffd75e, width: 2.5 })
      if (e.kind === 'building') {
        v.ring.ellipse(0, 0, 40, 13)
        v.ring.stroke({ color: 0xffd75e, width: 1.5, alpha: 0.5 })
      }
    }
    // --- HP bar ---
    v.hp.clear()
    if ((e.hp < e.maxHp || e.selected) && e.hp > 0) {
      const w = e.kind === 'building' ? 64 : 40
      const y = -v.height - 12
      v.hp.rect(-w / 2, y, w, 6)
      v.hp.fill({ color: 0x14121d })
      v.hp.rect(-w / 2 + 1, y + 1, (w - 2) * Math.max(0, e.hp / e.maxHp), 4)
      v.hp.fill({ color: e.faction === this.sim.playerFaction ? 0x5ec85e : 0xe05a5a })
    }
  }

  private updateFog(): void {
    const ctx = this.fogCtx
    const diamond = (cx: number, cy: number) => {
      ctx.beginPath()
      ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 32, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 32, cy)
      ctx.closePath()
    }
    for (let tz = 0; tz < GRID; tz++) {
      for (let tx = 0; tx < GRID; tx++) {
        const i = tz * GRID + tx
        const val = this.sim.fog[i]
        if (!this.fogDirty && this.fogLast[i] === val) continue
        const cx = (tx - tz) * 32 + ISO_W / 2
        const cy = (tx + tz) * 16 + 16
        diamond(cx, cy)
        const a = val === 2 ? 0 : val === 1 ? 0.42 : 0.93
        ctx.fillStyle = `rgba(8,6,22,${a})`
        ctx.fill()
        this.fogLast[i] = val
      }
    }
    this.fogDirty = false
    this.fogTex?.update()
  }

  render(): void {
    if (!this.destroyed && this.app.renderer) this.app.render()
  }
  destroy(): void {
    this.destroyed = true
    window.removeEventListener('resize', this.onResize)
    this.app.destroy(true, { children: true })
  }
}
