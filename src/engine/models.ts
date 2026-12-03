import * as THREE from 'three'
import { cobbleTexture, dirtTexture, grassTexture, roofTexture, stoneTexture, toonGradient, woodTexture, type BiomePalette } from './textures'

// Detailed procedural models: every unit/building is a multi-part group
// (torso, head, helmet, cape, arms, legs, weapon, shield, plume, banners…)
// with canvas-painted textures, MeshToonMaterial cel shading and dark
// outlines. No single cubes / flat-colour blocks.
const grad = toonGradient()
const texCache = new Map<string, THREE.Texture>()
export function toon(color: number | string, opts: { map?: THREE.Texture; emissive?: number; emissiveIntensity?: number; transparent?: boolean; opacity?: number } = {}): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color, gradientMap: grad, map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1,
  })
}
function std(color: number | string, opts: { map?: THREE.Texture; emissive?: number; emissiveIntensity?: number; roughness?: number; metalness?: number } = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, map: opts.map ?? null, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0.05 })
}
function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
}
function cyl(rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 10): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
}
function sph(r: number, mat: THREE.Material, x = 0, y = 0, z = 0, w = 12, h = 9): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
}
function cone(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 10): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
}
/** Dark outline shell: a slightly larger back-face copy, for heroes & buildings. */
export function outline(group: THREE.Group, scale = 1.06): void {
  const mat = new THREE.MeshBasicMaterial({ color: 0x14121d, side: THREE.BackSide })
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const src = o as THREE.Mesh
      const shell = new THREE.Mesh(src.geometry, mat)
      shell.position.copy(src.position); shell.rotation.copy(src.rotation); shell.scale.copy(src.scale).multiplyScalar(scale)
      shell.castShadow = false
      src.parent?.add(shell)
    }
  })
}
export interface ModelCtx { palette: BiomePalette; team: number; teamCss: string }
function teamMat(ctx: ModelCtx): THREE.MeshToonMaterial { return toon(ctx.team) }
function skinMat(): THREE.MeshToonMaterial { return toon(0xe8b88a) }
function clothMat(color: number): THREE.MeshToonMaterial { return toon(color) }

/** Humanoid unit: legs, torso, belt, head, helmet/hood, arms, weapon, shield, cape, plume. */
export function buildUnit(kind: string, ctx: ModelCtx, isHero = false): THREE.Group {
  const g = new THREE.Group()
  const s = isHero ? 1.35 : 1
  const team = teamMat(ctx)
  const dark = toon(0x2a2438)
  const metal = std(0xb8bcc4, { metalness: 0.55, roughness: 0.35 })
  const wood = std(0x7a5230, { map: woodTexture() })
  const skin = skinMat()
  // legs
  const legL = box(0.16 * s, 0.42 * s, 0.16 * s, dark, -0.11 * s, 0.21 * s, 0); legL.name = 'legL'
  const legR = box(0.16 * s, 0.42 * s, 0.16 * s, dark, 0.11 * s, 0.21 * s, 0); legR.name = 'legR'
  g.add(legL, legR)
  // torso — tunic / plate with team sash
  const torso = box(0.52 * s, 0.55 * s, 0.32 * s, kind === 'worker' ? clothMat(0x8a6a42) : metal, 0, 0.7 * s, 0)
  g.add(torso)
  g.add(box(0.54 * s, 0.1 * s, 0.34 * s, team, 0, 0.5 * s, 0)) // sash
  g.add(box(0.2 * s, 0.08 * s, 0.06 * s, toon(0xd8a928), 0, 0.62 * s, 0.18 * s)) // belt buckle
  // arms
  const armL = box(0.13 * s, 0.48 * s, 0.13 * s, skin, -0.33 * s, 0.72 * s, 0); armL.name = 'armL'
  const armR = box(0.13 * s, 0.48 * s, 0.13 * s, skin, 0.33 * s, 0.72 * s, 0); armR.name = 'armR'
  g.add(armL, armR)
  // head + face
  g.add(sph(0.2 * s, skin, 0, 1.18 * s, 0))
  g.add(box(0.1 * s, 0.04 * s, 0.02 * s, dark, -0.06 * s, 1.2 * s, 0.19 * s)) // eyes
  g.add(box(0.1 * s, 0.04 * s, 0.02 * s, dark, 0.06 * s, 1.2 * s, 0.19 * s))
  // helmet / hood by kind
  if (kind === 'hero') {
    g.add(cone(0.24 * s, 0.3 * s, team, 0, 1.42 * s, 0))
    g.add(sph(0.08 * s, toon(0xffd75e), 0, 1.6 * s, 0)) // plume jewel
  } else if (kind === 'ranged' || kind === 'support') {
    g.add(cone(0.26 * s, 0.42 * s, clothMat(0x5a4a6a), 0, 1.38 * s, 0)) // hood
  } else if (kind === 'infantry' || kind === 'cavalry') {
    g.add(cyl(0.21 * s, 0.23 * s, 0.18 * s, metal, 0, 1.36 * s, 0))
    g.add(box(0.05 * s, 0.22 * s, 0.05 * s, team, 0, 1.55 * s, 0)) // plume
  } else {
    g.add(cyl(0.24 * s, 0.28 * s, 0.12 * s, clothMat(0x6a4a2a), 0, 1.36 * s, 0)) // worker hat
  }
  // cape for heroes / infantry
  if (kind === 'hero' || kind === 'infantry') {
    const cape = box(0.46 * s, 0.7 * s, 0.04 * s, team, 0, 0.72 * s, -0.2 * s); cape.name = 'cape'; cape.rotation.x = 0.12; g.add(cape)
  }
  // weapon / tool
  if (kind === 'worker') {
    const tool = new THREE.Group(); tool.name = 'tool'
    tool.add(box(0.06 * s, 0.5 * s, 0.06 * s, wood, 0, 0, 0))
    tool.add(box(0.3 * s, 0.08 * s, 0.08 * s, metal, 0, 0.26 * s, 0))
    tool.position.set(0.42 * s, 0.7 * s, 0.1 * s); tool.rotation.z = -0.5; g.add(tool)
  } else if (kind === 'ranged') {
    const bow = new THREE.Group(); bow.name = 'tool'
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.32 * s, 0.03 * s, 6, 14, Math.PI), wood)
    arc.rotation.z = Math.PI / 2; bow.add(arc)
    bow.position.set(0.42 * s, 0.75 * s, 0.05 * s); g.add(bow)
  } else if (kind === 'siege') {
    g.add(cyl(0.09 * s, 0.11 * s, 0.7 * s, dark, 0.42 * s, 0.8 * s, 0.1 * s)) // cannon barrel
  } else {
    const sword = new THREE.Group(); sword.name = 'tool'
    sword.add(box(0.05 * s, 0.18 * s, 0.05 * s, wood, 0, 0, 0))
    sword.add(box(0.09 * s, 0.62 * s, 0.02 * s, metal, 0, 0.4 * s, 0))
    sword.position.set(0.42 * s, 0.55 * s, 0.12 * s); sword.rotation.z = -0.35; g.add(sword)
    if (kind === 'infantry' || isHero) {
      const sh = box(0.06 * s, 0.5 * s, 0.4 * s, team, -0.42 * s, 0.7 * s, 0.05 * s)
      sh.rotation.y = 0.3; g.add(sh) // shield
    }
  }
  // team-coloured ground ring (selection helper, subtle)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42 * s, 0.5 * s, 24), new THREE.MeshBasicMaterial({ color: ctx.team, transparent: true, opacity: 0.35, side: THREE.DoubleSide }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring)
  if (isHero) outline(g, 1.05)
  return g
}

/** Mech / cavalry: chassis, legs, turret, lance/cannon, glowing core. */
export function buildMech(ctx: ModelCtx): THREE.Group {
  const g = new THREE.Group()
  const team = teamMat(ctx)
  const metal = std(0x9aa0ac, { metalness: 0.6, roughness: 0.3 })
  const dark = toon(0x2a2438)
  g.add(box(0.7, 0.5, 1.0, metal, 0, 0.75, 0)) // chassis
  g.add(box(0.72, 0.12, 1.02, team, 0, 0.55, 0))
  g.add(sph(0.18, toon(0x37e0d8, { emissive: 0x37e0d8, emissiveIntensity: 1.6 }), 0, 0.85, 0.35)) // glowing core
  g.add(cyl(0.28, 0.34, 0.35, metal, 0, 1.15, -0.1)) // turret
  g.add(cyl(0.06, 0.06, 0.9, dark, 0, 1.2, 0.55)) // lance barrel
  for (const [x, z] of [[-0.3, 0.35], [0.3, 0.35], [-0.3, -0.35], [0.3, -0.35]] as const) {
    const leg = box(0.16, 0.55, 0.16, dark, x, 0.28, z); leg.name = 'leg'; g.add(leg)
    g.add(box(0.22, 0.1, 0.3, metal, x, 0.05, z))
  }
  return g
}

export interface BuildingOpts { palette: BiomePalette; team: number; roofColor: string; roofDark: string; kind: string }

/** Detailed building: stone base with texture, timber upper, pitched tiled roof,
 *  towers, chimney, windows, door, banners and team trim. */
export function buildBuilding(kind: string, o: BuildingOpts): THREE.Group {
  const g = new THREE.Group()
  const stone = std(0xffffff, { map: stoneTexture() })
  const wood = std(0xffffff, { map: woodTexture() })
  const roof = std(0xffffff, { map: roofTexture(o.roofColor, o.roofDark) })
  const team = toon(o.team)
  const dark = toon(0x2a2438)
  const foot = kind === 'hq' ? 3.4 : kind === 'turret' || kind === 'supply' ? 2.2 : 2.8
  const w = foot, d = foot
  // stone plinth + cobble base
  g.add(box(w + 0.4, 0.3, d + 0.4, std(0xffffff, { map: cobbleTexture() }), 0, 0.15, 0))
  // main walls
  const h = kind === 'hq' ? 1.9 : 1.5
  g.add(box(w, h, d, stone, 0, 0.3 + h / 2, 0))
  // timber framing
  g.add(box(w + 0.08, 0.14, d + 0.08, wood, 0, 0.3 + h - 0.1, 0))
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) g.add(box(0.14, h, 0.06, wood, x, 0.3 + h / 2, d / 2 + 0.02))
  // windows (glowing) + door
  const winMat = toon(0xffd75e, { emissive: 0xffb52e, emissiveIntensity: 0.9 })
  for (const x of [-w / 4, w / 4]) {
    g.add(box(0.34, 0.5, 0.06, winMat, x, 0.3 + h * 0.55, d / 2 + 0.02))
    g.add(box(0.4, 0.06, 0.08, dark, x, 0.3 + h * 0.55 + 0.28, d / 2 + 0.02))
  }
  g.add(box(0.7, 1.0, 0.08, dark, 0, 0.8, d / 2 + 0.02)) // door
  g.add(box(0.9, 0.12, 0.14, wood, 0, 1.36, d / 2 + 0.04)) // lintel
  // pitched roof: two slabs + ridge
  const roofY = 0.3 + h
  const slabL = box(w * 0.72, 0.16, d * 0.72, roof, -w * 0.18, roofY + 0.45, 0); slabL.rotation.z = 0.62; g.add(slabL)
  const slabR = box(w * 0.72, 0.16, d * 0.72, roof, w * 0.18, roofY + 0.45, 0); slabR.rotation.z = -0.62; g.add(slabR)
  g.add(box(w * 0.9, 0.14, 0.2, dark, 0, roofY + 0.85, 0)) // ridge beam
  if (kind === 'hq') {
    // twin towers with conical roofs + banners
    for (const x of [-w / 2 - 0.3, w / 2 + 0.3]) {
      g.add(cyl(0.42, 0.5, 2.6, stone, x, 1.6, -d / 2 + 0.2))
      g.add(cone(0.62, 1.0, roof, x, 3.4, -d / 2 + 0.2))
      const pole = cyl(0.03, 0.03, 0.9, dark, x, 4.2, -d / 2 + 0.2); g.add(pole)
      const flag = box(0.55, 0.32, 0.03, team, x + 0.3, 4.35, -d / 2 + 0.2); flag.name = 'flag'; g.add(flag)
    }
    g.add(box(0.2, 0.9, 0.2, team, 0, roofY + 1.3, 0)) // central crest
    g.add(sph(0.22, toon(0x37e0d8, { emissive: 0x37e0d8, emissiveIntensity: 1.4 }), 0, roofY + 1.85, 0))
  }
  if (kind === 'turret') {
    g.add(cyl(0.3, 0.38, 1.4, stone, 0, roofY + 0.7, 0))
    g.add(cone(0.5, 0.8, roof, 0, roofY + 1.8, 0))
    g.add(cyl(0.05, 0.05, 1.1, dark, 0, roofY + 1.1, 0.4)) // barrel
  }
  if (kind === 'factory' || kind === 'barracks') {
    // chimney with smoke anchor
    g.add(box(0.4, 1.2, 0.4, stone, w / 2 - 0.5, roofY + 0.6, -d / 4))
    const anvil = box(0.5, 0.25, 0.3, std(0x4a4a52, { metalness: 0.7, roughness: 0.35 }), -w / 2 + 0.4, 0.45, d / 2 + 0.35); g.add(anvil)
    void anvil
  }
  if (kind === 'special') {
    // torii-style gate in front
    const torii = new THREE.Group()
    torii.add(cyl(0.09, 0.09, 1.6, toon(0xc23a2a), -0.7, 0.8, 0))
    torii.add(cyl(0.09, 0.09, 1.6, toon(0xc23a2a), 0.7, 0.8, 0))
    torii.add(box(2.0, 0.18, 0.24, toon(0xc23a2a), 0, 1.7, 0))
    torii.add(box(1.7, 0.12, 0.2, dark, 0, 1.45, 0))
    torii.position.set(0, 0, d / 2 + 0.9); g.add(torii)
  }
  // team banner on the front
  const banner = box(0.5, 0.9, 0.04, team, -w / 2 + 0.35, 1.1, d / 2 + 0.03); banner.name = 'banner'; g.add(banner)
  outline(g, 1.03)
  return g
}

export function buildTree(palette: BiomePalette, sakura = false): THREE.Group {
  const g = new THREE.Group()
  const trunk = cyl(0.14, 0.22, 1.1, std(0xffffff, { map: woodTexture('#6a4526') }), 0, 0.55, 0, 7)
  g.add(trunk)
  const cols = sakura ? [0xe8a7c0, 0xf2c1d4, 0xd98aae] : palette.tree
  const blobs: [number, number, number, number][] = [[0, 1.6, 0, 0.85], [0.5, 1.3, 0.2, 0.6], [-0.5, 1.35, -0.15, 0.62], [0.1, 2.0, -0.1, 0.55]]
  for (const [x, y, z, r] of blobs) {
    const m = sph(r, toon(new THREE.Color(cols[(Math.random() * cols.length) | 0]).getHex()), x, y, z, 9, 7)
    m.scale.y = 0.85; g.add(m)
  }
  return g
}
export function buildCrystal(color = 0x37e0d8): THREE.Group {
  const g = new THREE.Group()
  const mat = toon(color, { emissive: color, emissiveIntensity: 1.8 })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 + Math.random() * 0.35), mat)
    c.position.set(Math.cos(a) * 0.5, 0.4 + Math.random() * 0.5, Math.sin(a) * 0.5)
    c.rotation.set(Math.random(), Math.random(), Math.random())
    c.castShadow = true; g.add(c)
  }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12 }))
  glow.position.y = 0.6; g.add(glow)
  return g
}
export function buildRock(): THREE.Group {
  const g = new THREE.Group()
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + Math.random() * 0.4), std(0x8a8578, { roughness: 1 }))
  m.position.y = 0.35; m.scale.y = 0.7; m.rotation.y = Math.random() * 3; m.castShadow = true; g.add(m)
  return g
}
export function buildSanctum(ctx: ModelCtx): THREE.Group {
  const g = new THREE.Group()
  const stone = std(0xffffff, { map: stoneTexture() })
  g.add(cyl(1.4, 1.6, 0.4, stone, 0, 0.2, 0, 12))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    g.add(cyl(0.16, 0.2, 1.6, stone, Math.cos(a) * 1.1, 1.0, Math.sin(a) * 1.1, 8))
  }
  g.add(box(2.6, 0.25, 2.6, stone, 0, 1.9, 0))
  const orb = sph(0.55, toon(0x37e0d8, { emissive: 0x37e0d8, emissiveIntensity: 2 }), 0, 2.6, 0)
  orb.name = 'orb'; g.add(orb)
  void ctx
  return g
}
export function grassTextureFor(p: BiomePalette): THREE.Texture {
  const key = 'grass-' + p.ground
  if (!texCache.has(key)) texCache.set(key, grassTexture(p))
  return texCache.get(key)!
}
export function dirtTextureCached(): THREE.Texture {
  if (!texCache.has('dirt')) texCache.set('dirt', dirtTexture())
  return texCache.get('dirt')!
}
