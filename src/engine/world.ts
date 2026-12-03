import * as THREE from 'three'
import { BIOMES, grassTexture, waterTexture, type BiomePalette } from './textures'
import { buildCrystal, buildRock, buildTree } from './models'
import { GRID, TILE, type Simulation } from './simulation'
import type { BiomeId, FactionId } from '../types/game'

export interface WorldRefs { terrain: THREE.Mesh; trees: THREE.Group; nodes: THREE.Group; water: THREE.Mesh | null; groundPlane: THREE.Mesh }

function mulberry(seed: number): () => number {
  let s = seed
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export function buildWorld(scene: THREE.Scene, sim: Simulation, biome: BiomeId, seed = 7): WorldRefs {
  const palette: BiomePalette = BIOMES[biome]
  const rand = mulberry(seed * 7919 + 13)
  // --- terrain: subdivided plane, 1.5x the playable area so the camera never sees void
  // (AoE2-style map border). Playable 128x128 sits in the middle; local coords are
  // centred on the map centre, so playable corners are at (+-64, +-64).
  const BORDER = 48
  const TSIZE = GRID * TILE + BORDER * 2
  const geo = new THREE.PlaneGeometry(TSIZE, TSIZE, 128, 128)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const cGrass = new THREE.Color(palette.ground)
  const cGrass2 = new THREE.Color(palette.ground2)
  const cDirt = new THREE.Color(0x8a6a42)
  // dirt plazas at each base (local coords) + map centre
  const plazas: [number, number][] = [[-52, 44], [52, -52], [52, 52], [0, 0]]
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const h = (Math.sin(x * 0.08) * Math.cos(z * 0.06) + Math.sin(x * 0.21 + z * 0.13) * 0.5) * 0.55
    pos.setY(i, h)
    const t = (Math.sin(x * 0.35) * Math.cos(z * 0.3) + 1) / 2
    const c = cGrass.clone().lerp(cGrass2, t * 0.7)
    for (const [px, pz] of plazas) {
      const d = Math.hypot(x - px, z - pz)
      if (d < 9) c.lerp(cDirt, 0.55 * (1 - d / 12))
    }
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const groundTex = grassTexture(palette)
  groundTex.repeat.set(16, 16)
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 0.95 }))
  terrain.receiveShadow = true
  terrain.position.set(GRID * TILE / 2, 0, GRID * TILE / 2) // world is 0..128, plane is centred on origin
  scene.add(terrain)

  // water / magma channel by biome
  let water: THREE.Mesh | null = null
  if (biome === 'ruins' || biome === 'caldera') {
    const wgeo = new THREE.PlaneGeometry(GRID * TILE * 0.35, 6)
    wgeo.rotateX(-Math.PI / 2)
    const mat = biome === 'caldera'
      ? new THREE.MeshStandardMaterial({ color: 0xff5a1e, emissive: 0xff4400, emissiveIntensity: 1.2, roughness: 0.3 })
      : new THREE.MeshStandardMaterial({ map: waterTexture(), transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.4 })
    water = new THREE.Mesh(wgeo, mat)
    water.position.set(GRID * TILE / 2, 0.35, 18 + GRID * TILE / 2)
    water.receiveShadow = true
    scene.add(water)
  }

  // --- trees / rocks: InstancedMesh where possible, groups for sakura ---
  const trees = new THREE.Group()
  const treePositions: [number, number, boolean][] = []
  for (let i = 0; i < 90; i++) {
    const tx = 2 + Math.floor(rand() * (GRID - 4))
    const tz = 2 + Math.floor(rand() * (GRID - 4))
    // keep bases clear
    if ((tx < 14 && tz < 14) || (tx > GRID - 15 && tz > GRID - 15) || (tx > GRID - 15 && tz < 14) || (tx < 14 && tz > GRID - 15)) continue
    if (sim.isBlocked(tx, tz)) continue
    treePositions.push([tx, tz, biome === 'sakura' && rand() < 0.45])
  }
  for (const [tx, tz, sakura] of treePositions) {
    const t = buildTree(palette, sakura)
    t.position.set(tx * TILE + TILE / 2, 0, tz * TILE + TILE / 2)
    t.scale.setScalar(0.9 + rand() * 0.7)
    t.rotation.y = rand() * Math.PI * 2
    trees.add(t)
    sim.setBlocked(tx, tz, true)
  }
  for (let i = 0; i < 26; i++) {
    const tx = 2 + Math.floor(rand() * (GRID - 4)); const tz = 2 + Math.floor(rand() * (GRID - 4))
    if (sim.isBlocked(tx, tz)) continue
    const r = buildRock(); r.position.set(tx * TILE + 1, 0, tz * TILE + 1); trees.add(r); sim.setBlocked(tx, tz, true)
  }
  // border dressing: trees + rocks outside the playable square (no sim blocking)
  for (let i = 0; i < 70; i++) {
    const wx = -46 + rand() * (GRID * TILE + 92), wz = -46 + rand() * (GRID * TILE + 92)
    if (wx > 0 && wx < GRID * TILE && wz > 0 && wz < GRID * TILE) continue
    const t = buildTree(palette, biome === 'sakura' && rand() < 0.4)
    t.position.set(wx, 0, wz); t.scale.setScalar(0.9 + rand() * 0.8); t.rotation.y = rand() * Math.PI * 2
    trees.add(t)
  }
  scene.add(trees)

  // --- resource nodes ---
  const nodes = new THREE.Group()
  const placeNodes = (type: 'crystal' | 'tree' | 'wreck', count: number, amount: number, near: [number, number][]) => {
    for (let i = 0; i < count; i++) {
      const [bx, bz] = near[i % near.length]
      const tx = Math.max(2, Math.min(GRID - 3, bx + Math.floor(rand() * 6 - 3)))
      const tz = Math.max(2, Math.min(GRID - 3, bz + Math.floor(rand() * 6 - 3)))
      if (sim.isBlocked(tx, tz)) continue
      sim.addNode(type, tx, tz, amount)
      if (type === 'crystal') {
        const c = buildCrystal(biome === 'wastes' ? 0xff4ad8 : 0x37e0d8)
        c.position.set(tx * TILE + 1, 0, tz * TILE + 1); nodes.add(c)
      } else if (type === 'tree') {
        const t = buildTree(palette, false); t.position.set(tx * TILE + 1, 0, tz * TILE + 1); nodes.add(t)
      } else {
        const r = buildRock(); r.scale.setScalar(1.6); r.position.set(tx * TILE + 1, 0, tz * TILE + 1); nodes.add(r)
      }
    }
  }
  placeNodes('crystal', 10, 800, [[20, 20], [44, 20], [20, 44], [44, 44], [32, 32]])
  placeNodes('tree', 14, 600, [[16, 30], [48, 30], [30, 16], [30, 48], [32, 32]])
  placeNodes('wreck', 8, 500, [[24, 40], [40, 24], [32, 48], [48, 40]])
  scene.add(nodes)

  // --- relic sanctums (neutral, capturable by proximity in sim) ---
  for (const [tx, tz] of [[32, 12], [12, 32], [52, 32]] as const) {
    sim.addSanctum(tx, tz)
  }
  return { terrain, trees, nodes, water, groundPlane: terrain }
}

export function basePositions(mode: string, factions: FactionId[]): Record<string, [number, number]> {
  void mode
  const spots: Record<string, [number, number]> = {
    vanguard: [6, 6], shrine: [GRID - 10, 6], syndicate: [GRID - 10, GRID - 10],
  }
  // player is always bottom-left (6, GRID-10) in the renderer; sim uses these spots
  spots.vanguard = [6, GRID - 10]
  spots.shrine = [GRID - 10, 6]
  spots.syndicate = [GRID - 10, GRID - 10]
  const out: Record<string, [number, number]> = {}
  for (const f of factions) out[f] = spots[f]
  return out
}
