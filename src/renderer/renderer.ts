import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { buildBuilding, buildMech, buildSanctum, buildUnit, type ModelCtx } from '../engine/models'
import { BIOMES } from '../engine/textures'
import { GRID, TILE, type Simulation } from '../engine/simulation'
import type { BiomeId, Entity } from '../types/game'
import { factionById } from '../data/factions'

export class Renderer {
  scene = new THREE.Scene()
  camera: THREE.OrthographicCamera
  renderer: THREE.WebGLRenderer
  composer: EffectComposer | null = null
  sim: Simulation
  biome: BiomeId
  meshes = new Map<number, THREE.Group>()
  hpBars = new Map<number, THREE.Sprite>()
  effects: { mesh: THREE.Object3D; life: number; max: number; kind: string }[] = []
  particles: THREE.Points[] = []
  camTarget = new THREE.Vector3(64, 0, 64)
  zoom = 1
  shake = 0
  hitStop = 0
  fogCanvas: HTMLCanvasElement
  fogTexture: THREE.CanvasTexture
  fogPlane: THREE.Mesh
  selectionBox: THREE.Mesh | null = null
  raycaster = new THREE.Raycaster()
  groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  drawCalls = 0
  fps = 0

  constructor(container: HTMLElement, sim: Simulation, biome: BiomeId, lowFx = false) {
    this.sim = sim; this.biome = biome
    const palette = BIOMES[biome]
    this.scene.background = new THREE.Color(palette.sky)
    this.scene.fog = new THREE.Fog(palette.fog, 90, 190)
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowFx ? 1 : 1.5))
    this.renderer.setSize(container.clientWidth, container.clientHeight)
    this.renderer.shadowMap.enabled = !lowFx
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    container.appendChild(this.renderer.domElement)
    const aspect = container.clientWidth / container.clientHeight
    const frustum = 56
    this.camera = new THREE.OrthographicCamera(-frustum * aspect / 2, frustum * aspect / 2, frustum / 2, -frustum / 2, 0.1, 500)
    this.camera.position.set(64 + 55, 55, 64 + 55)
    this.camera.lookAt(64, 0, 64)
    this.camera.zoom = 1
    this.camera.updateProjectionMatrix()
    // lights: warm sun + cool fill + hemisphere
    const sun = new THREE.DirectionalLight(0xfff1d0, 2.4)
    sun.position.set(40, 70, 20); sun.castShadow = true
    sun.shadow.mapSize.set(lowFx ? 1024 : 2048, lowFx ? 1024 : 2048)
    sun.shadow.camera.left = -80; sun.shadow.camera.right = 80; sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -80
    sun.shadow.camera.far = 200
    this.scene.add(sun)
    this.scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x5a4a35, 0.9))
    const fill = new THREE.DirectionalLight(0x9ec7ff, 0.5); fill.position.set(-30, 40, -40); this.scene.add(fill)
    // composer: bloom only on bright magic/fire (skipped in low-fx mode — also the fast path for software rendering)
    if (!lowFx) {
      this.composer = new EffectComposer(this.renderer)
      this.composer.addPass(new RenderPass(this.scene, this.camera))
      const bloom = new UnrealBloomPass(new THREE.Vector2(container.clientWidth, container.clientHeight), 0.55, 0.5, 0.82)
      this.composer.addPass(bloom)
      this.composer.addPass(new OutputPass())
    }
    // fog-of-war overlay texture (64x64, updated from sim.fog)
    this.fogCanvas = document.createElement('canvas'); this.fogCanvas.width = GRID; this.fogCanvas.height = GRID
    this.fogTexture = new THREE.CanvasTexture(this.fogCanvas)
    const fogGeo = new THREE.PlaneGeometry(GRID * TILE, GRID * TILE)
    fogGeo.rotateX(-Math.PI / 2)
    this.fogPlane = new THREE.Mesh(fogGeo, new THREE.MeshBasicMaterial({ map: this.fogTexture, transparent: true, depthWrite: false }))
    this.fogPlane.position.set(64, 0.25, 64)
    this.scene.add(this.fogPlane)
    // ambient particles: petals / embers / dust
    this.addParticles(biome)
    window.addEventListener('resize', () => this.resize(container))
  }

  addParticles(biome: BiomeId): void {
    const count = biome === 'caldera' ? 260 : 320
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) { pos[i * 3] = Math.random() * 128; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = Math.random() * 128 }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const color = biome === 'sakura' ? 0xf2a7c3 : biome === 'wastes' ? 0xffd27a : biome === 'caldera' ? 0xff7a30 : 0x9fd8c8
    const mat = new THREE.PointsMaterial({ color, size: 0.55, transparent: true, opacity: 0.75, sizeAttenuation: true })
    const pts = new THREE.Points(geo, mat)
    pts.userData.drift = true
    this.scene.add(pts); this.particles.push(pts)
  }

  resize(container: HTMLElement): void {
    const w = container.clientWidth, h = container.clientHeight
    this.renderer.setSize(w, h)
    this.composer?.setSize(w, h)
    const aspect = w / h
    const frustum = 56 / this.zoom
    this.camera.left = -frustum * aspect / 2; this.camera.right = frustum * aspect / 2
    this.camera.top = frustum / 2; this.camera.bottom = -frustum / 2
    this.camera.updateProjectionMatrix()
  }
  setZoom(z: number): void { this.zoom = Math.max(0.5, Math.min(2, z)); this.camera.zoom = this.zoom; this.camera.updateProjectionMatrix(); this.resize(this.renderer.domElement.parentElement as HTMLElement) }
  pan(dx: number, dz: number): void {
    this.camTarget.x = Math.max(10, Math.min(118, this.camTarget.x + dx))
    this.camTarget.z = Math.max(10, Math.min(118, this.camTarget.z + dz))
  }
  jumpTo(x: number, z: number): void { this.camTarget.set(x, 0, z) }

  screenToWorld(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.camera)
    const hit = new THREE.Vector3()
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return { x: hit.x, z: hit.z }
    return null
  }
  pickEntity(clientX: number, clientY: number): Entity | null {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.camera)
    const groups: THREE.Object3D[] = []
    for (const g of this.meshes.values()) groups.push(g)
    const hits = this.raycaster.intersectObjects(groups, true)
    if (!hits.length) return null
    let o: THREE.Object3D | null = hits[0].object
    while (o && !o.userData.entityId) o = o.parent
    if (!o) return null
    return this.sim.entities.find((e) => e.id === o!.userData.entityId) ?? null
  }

  makeHpBar(): THREE.Sprite {
    const c = document.createElement('canvas'); c.width = 64; c.height = 8
    const tex = new THREE.CanvasTexture(c)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }))
    sp.scale.set(2.2, 0.28, 1); sp.position.y = 2.6
    sp.userData.canvas = c; sp.userData.tex = tex
    return sp
  }
  updateHpBar(sp: THREE.Sprite, frac: number, color: string): void {
    const c = sp.userData.canvas as HTMLCanvasElement
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, 64, 8)
    ctx.fillStyle = '#14121d'; ctx.fillRect(0, 0, 64, 8)
    ctx.fillStyle = color; ctx.fillRect(1, 1, 62 * Math.max(0, frac), 6)
    ;(sp.userData.tex as THREE.CanvasTexture).needsUpdate = true
  }

  entityGroup(e: Entity): THREE.Group {
    const f = factionById(e.faction === 'neutral' ? 'vanguard' : e.faction)
    const ctx: ModelCtx = { palette: BIOMES[this.biome], team: f.color, teamCss: f.colorCss }
    let g: THREE.Group
    if (e.kind === 'building') {
      const roof = e.faction === 'shrine' ? ['#c23a2a', '#7a1e14'] : e.faction === 'syndicate' ? ['#3a5a7a', '#22384e'] : ['#8a5f34', '#5e3d1e']
      g = buildBuilding(e.defId, { palette: ctx.palette, team: f.color, roofColor: roof[0], roofDark: roof[1], kind: e.defId })
    } else if (e.kind === 'sanctum') {
      g = buildSanctum(ctx)
    } else if (e.kind === 'node') {
      g = new THREE.Group(); return g
    } else if (e.defId === 'lancer' || e.defId === 'walker' || e.defId === 'bombard' || e.defId === 'mortar' || e.defId === 'torii') {
      g = buildMech(ctx)
    } else {
      g = buildUnit(e.isHero ? 'hero' : (factionById(e.faction === 'neutral' ? 'vanguard' : e.faction).units.find((u) => u.id === e.defId)?.kind ?? 'infantry'), ctx, !!e.isHero)
    }
    g.userData.entityId = e.id
    g.traverse((o) => { o.userData.entityId = e.id })
    return g
  }

  damageText(x: number, z: number, text: string, color = '#ffd75e'): void {
    const c = document.createElement('canvas'); c.width = 128; c.height = 48
    const ctx = c.getContext('2d')!
    ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'
    ctx.lineWidth = 5; ctx.strokeStyle = '#14121d'; ctx.strokeText(text, 64, 34)
    ctx.fillStyle = color; ctx.fillText(text, 64, 34)
    const tex = new THREE.CanvasTexture(c)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }))
    sp.scale.set(3, 1.1, 1); sp.position.set(x, 3.2, z)
    this.scene.add(sp)
    this.effects.push({ mesh: sp, life: 0.9, max: 0.9, kind: 'text' })
  }
  slash(x: number, z: number, color = '#ffe9a8'): void {
    const geo = new THREE.TorusGeometry(1.6, 0.12, 8, 24, Math.PI * 1.2)
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }))
    mesh.position.set(x, 1.2, z); mesh.rotation.set(Math.PI / 3, 0, Math.random() * 3)
    this.scene.add(mesh)
    this.effects.push({ mesh, life: 0.22, max: 0.22, kind: 'slash' })
    this.hitStop = Math.max(this.hitStop, 0.06)
  }
  explosion(x: number, z: number, big = false): void {
    const geo = new THREE.SphereGeometry(big ? 2.2 : 1.2, 12, 8)
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.85 }))
    mesh.position.set(x, 1, z)
    this.scene.add(mesh)
    this.effects.push({ mesh, life: 0.4, max: 0.4, kind: 'boom' })
    this.shake = Math.max(this.shake, big ? 1.2 : 0.5)
  }
  ring(x: number, z: number, color = 0x37e0d8): void {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.3, z)
    this.scene.add(mesh)
    this.effects.push({ mesh, life: 0.5, max: 0.5, kind: 'ring' })
  }

  sync(dt: number): void {
    const seen = new Set<number>()
    for (const e of this.sim.entities) {
      if (e.kind === 'node') continue
      if (e.hp <= 0 && e.kind !== 'building') { // dead units fade then remove
        const g = this.meshes.get(e.id)
        if (g) { g.position.y -= dt * 1.5; g.rotation.z += dt * 1.2; if (g.position.y < -2) { this.scene.remove(g); this.meshes.delete(e.id) } }
        continue
      }
      if (e.hp <= 0 && e.kind === 'building') { // rubble: sink + smoke handled by effects in main
        const g = this.meshes.get(e.id)
        if (g) { g.rotation.z = 0.12; g.position.y = -0.4 }
        continue
      }
      seen.add(e.id)
      let g = this.meshes.get(e.id)
      if (!g) { g = this.entityGroup(e); this.scene.add(g); this.meshes.set(e.id, g) }
      g.position.set(e.x, e.kind === 'building' ? 0 : 0, e.z)
      // walk bob + facing
      if (e.kind === 'unit') {
        const moving = e.state === 'move' || e.state === 'return' || (e.state === 'attack' && e.path)
        g.position.y = moving ? Math.abs(Math.sin(e.walkPhase ?? 0)) * 0.12 : Math.sin(this.sim.time * 2 + e.id) * 0.03
        g.rotation.y = e.facing ?? 0
        const legL = g.getObjectByName('legL'); const legR = g.getObjectByName('legR')
        if (legL && legR && moving) { legL.rotation.x = Math.sin(e.walkPhase ?? 0) * 0.6; legR.rotation.x = -Math.sin(e.walkPhase ?? 0) * 0.6 }
        const cape = g.getObjectByName('cape')
        if (cape) cape.rotation.x = 0.12 + Math.sin(this.sim.time * 3 + e.id) * 0.08
        if (e.flash && e.flash > 0) g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = (o as THREE.Mesh).material })
      }
      // HP bar for damaged / selected
      if (e.hp < e.maxHp || e.selected) {
        let sp = this.hpBars.get(e.id)
        if (!sp) { sp = this.makeHpBar(); g.add(sp); this.hpBars.set(e.id, sp) }
        this.updateHpBar(sp, e.hp / e.maxHp, e.faction === this.sim.playerFaction ? '#5ec85e' : '#e05a5a')
        sp.visible = true
      } else { const sp = this.hpBars.get(e.id); if (sp) sp.visible = false }
      // construction progress: scale up
      if (e.kind === 'building' && e.buildProgress !== undefined && e.buildTotal) {
        const f = Math.max(0.3, (e.buildProgress / e.buildTotal))
        g.scale.setScalar(f)
      }
      // hero aura ring
      if (e.isHero) {
        const t = this.sim.time
        g.position.y += Math.sin(t * 2 + e.id) * 0.02
      }
    }
    // remove stale
    for (const [id, g] of this.meshes) if (!seen.has(id) && !this.sim.entities.find((e) => e.id === id && e.hp <= 0)) { this.scene.remove(g); this.meshes.delete(id) }
    // effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i]
      ef.life -= dt
      const f = Math.max(0, ef.life / ef.max)
      if (ef.kind === 'text') { ef.mesh.position.y += dt * 1.5; (ef.mesh as THREE.Sprite).material.opacity = f }
      else if (ef.kind === 'slash') { const m = (ef.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial; m.transparent = true; m.opacity = f; ef.mesh.scale.setScalar(1 + (1 - f) * 0.8) }
      else if (ef.kind === 'boom') { ef.mesh.scale.setScalar(1 + (1 - f) * 2); ((ef.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = f * 0.85 }
      else if (ef.kind === 'ring') { ef.mesh.scale.setScalar(1 + (1 - f) * 6); ((ef.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = f }
      if (ef.life <= 0) { this.scene.remove(ef.mesh); this.effects.splice(i, 1) }
    }
    // particles drift
    for (const p of this.particles) {
      const arr = (p.geometry.attributes.position as THREE.BufferAttribute)
      for (let i = 0; i < arr.count; i++) {
        let y = arr.getY(i) - dt * 0.5
        let x = arr.getX(i) + Math.sin(this.sim.time + i) * dt * 0.4
        if (y < 0) y = 12
        arr.setY(i, y); arr.setX(i, x)
      }
      arr.needsUpdate = true
    }
    // fog texture
    const ctx = this.fogCanvas.getContext('2d')!
    const img = ctx.createImageData(GRID, GRID)
    for (let i = 0; i < GRID * GRID; i++) {
      const v = this.sim.fog[i]
      const a = v === 2 ? 0 : v === 1 ? 110 : 235
      img.data[i * 4] = 10; img.data[i * 4 + 1] = 8; img.data[i * 4 + 2] = 26; img.data[i * 4 + 3] = a
    }
    ctx.putImageData(img, 0, 0)
    this.fogTexture.needsUpdate = true
    // camera
    if (this.hitStop > 0) { this.hitStop -= dt; return }
    const shx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0
    const shz = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0
    this.shake = Math.max(0, this.shake - dt * 3)
    this.camera.position.set(this.camTarget.x + 55 + shx, 55, this.camTarget.z + 55 + shz)
    this.camera.lookAt(this.camTarget.x + shx, 0, this.camTarget.z + shz)
    this.drawCalls = this.renderer.info.render.calls
  }
  render(): void { if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera) }
}
