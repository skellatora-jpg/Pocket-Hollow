// Pixi world builder: placement + terrain tile-type map + decorations.
// No THREE.js — the renderer paints terrain from tileTypes and draws
// decorations / nodes / sanctums as sprites. Sim placement is unchanged
// from the old build (trees block tiles, resource nodes near bases,
// sanctums at fixed spots, basePositions identical).
import { GRID, TILE, type Simulation } from './simulation'
import type { BiomeId, FactionId } from '../types/game'

// tile types: 0 grass, 1 grass2, 2 flower, 3 dirt, 4 cobble, 5 road,
// 6 farm, 7 water, 8 plaza
export interface Deco {
  type: 'wall' | 'farm' | 'stall' | 'house' | 'tree' | 'rock'
  tx: number; tz: number; variant: number; flip?: boolean
}
export interface WorldData {
  tileTypes: Uint8Array
  decorations: Deco[]
  treeTiles: { tx: number; tz: number; variant: number; sakura: boolean }[]
}

function mulberry(seed: number): () => number {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export function buildWorld(sim: Simulation, biome: BiomeId, seed = 7): WorldData {
  const rand = mulberry(seed * 7919 + 13)
  const tileTypes = new Uint8Array(GRID * GRID)
  // base grass with seeded patchiness
  for (let tz = 0; tz < GRID; tz++) {
    for (let tx = 0; tx < GRID; tx++) {
      const n = Math.sin(tx * 0.35) * Math.cos(tz * 0.3) + Math.sin(tx * 0.11 + tz * 0.17) * 0.7
      const r = rand()
      tileTypes[tz * GRID + tx] = n > 0.9 ? 2 : n > 0.55 ? 1 : r < 0.02 ? 2 : 0
    }
  }
  const set = (tx: number, tz: number, t: number) => {
    if (tx >= 0 && tz >= 0 && tx < GRID && tz < GRID) tileTypes[tz * GRID + tx] = t
  }
  const disc = (cx: number, cz: number, rad: number, t: number) => {
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dz * dz <= rad * rad) set(cx + dx, cz + dz, t)
    }
  }
  // dirt plazas at each base + map centre (cobble at centre)
  const plazas: [number, number][] = [[8, 54], [54, 8], [54, 54], [32, 32]]
  for (const [px, pz] of plazas) disc(px, pz, 5, 8)
  disc(32, 32, 3, 4)
  // roads: dirt paths connecting the three bases via the centre
  const road = (x0: number, z0: number, x1: number, z1: number) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2
    for (let i = 0; i <= steps; i++) {
      const tx = Math.round(x0 + ((x1 - x0) * i) / steps)
      const tz = Math.round(z0 + ((z1 - z0) * i) / steps)
      set(tx, tz, 5); set(tx + 1, tz, 5)
    }
  }
  road(8, 54, 32, 32); road(54, 8, 32, 32); road(54, 54, 32, 32)
  // farm fields near each base
  for (const [bx, bz] of [[12, 48], [48, 12], [48, 48]] as const) {
    for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 4; dx++) set(bx + dx, bz + dz, 6)
  }
  // water / magma channel for ruins + caldera
  if (biome === 'ruins' || biome === 'caldera') {
    for (let tx = 8; tx < GRID - 8; tx++) { set(tx, 20, 7); set(tx, 21, 7) }
  }

  // --- trees / rocks (blocking tiles, same counts as before) ---
  const treeTiles: WorldData['treeTiles'] = []
  for (let i = 0; i < 90; i++) {
    const tx = 2 + Math.floor(rand() * (GRID - 4))
    const tz = 2 + Math.floor(rand() * (GRID - 4))
    if ((tx < 14 && tz < 14) || (tx > GRID - 15 && tz > GRID - 15) || (tx > GRID - 15 && tz < 14) || (tx < 14 && tz > GRID - 15)) continue
    if (sim.isBlocked(tx, tz)) continue
    treeTiles.push({ tx, tz, variant: Math.floor(rand() * 3), sakura: biome === 'sakura' && rand() < 0.45 })
    sim.setBlocked(tx, tz, true)
  }
  const decorations: Deco[] = []
  for (let i = 0; i < 26; i++) {
    const tx = 2 + Math.floor(rand() * (GRID - 4)); const tz = 2 + Math.floor(rand() * (GRID - 4))
    if (sim.isBlocked(tx, tz)) continue
    decorations.push({ type: 'rock', tx, tz, variant: Math.floor(rand() * 3) })
    sim.setBlocked(tx, tz, true)
  }
  // border dressing: trees outside the playable square (no sim blocking)
  for (let i = 0; i < 70; i++) {
    const tx = -6 + Math.floor(rand() * (GRID + 12))
    const tz = -6 + Math.floor(rand() * (GRID + 12))
    if (tx >= 0 && tx < GRID && tz >= 0 && tz < GRID) continue
    treeTiles.push({ tx, tz, variant: Math.floor(rand() * 3), sakura: biome === 'sakura' && rand() < 0.4 })
  }

  // --- resource nodes (same placement as before) ---
  const placeNodes = (type: 'crystal' | 'tree' | 'wreck', count: number, amount: number, near: [number, number][]) => {
    for (let i = 0; i < count; i++) {
      const [bx, bz] = near[i % near.length]
      const tx = Math.max(2, Math.min(GRID - 3, bx + Math.floor(rand() * 6 - 3)))
      const tz = Math.max(2, Math.min(GRID - 3, bz + Math.floor(rand() * 6 - 3)))
      if (sim.isBlocked(tx, tz)) continue
      sim.addNode(type, tx, tz, amount)
    }
  }
  placeNodes('crystal', 10, 800, [[20, 20], [44, 20], [20, 44], [44, 44], [32, 32]])
  placeNodes('tree', 14, 600, [[16, 30], [48, 30], [30, 16], [30, 48], [32, 32]])
  placeNodes('wreck', 8, 500, [[24, 40], [40, 24], [32, 48], [48, 40]])

  // --- relic sanctums ---
  for (const [tx, tz] of [[32, 12], [12, 32], [52, 32]] as const) {
    sim.addSanctum(tx, tz)
  }

  // --- town dressing around each base: walls, farms, stalls, houses ---
  // (decorative only — does not block pathing, so it can never break the sim)
  for (const [bx, bz] of [[6, 54], [54, 6], [54, 54]] as const) {
    // stone wall runs along two sides of the base
    for (let i = 0; i < 4; i++) {
      decorations.push({ type: 'wall', tx: bx + 1 + i * 2, tz: bz + 8, variant: 0 })
      decorations.push({ type: 'wall', tx: bx + 8, tz: bz - 1 - i * 2, variant: 0, flip: true })
    }
    // farm plots + market stall + extra house just outside the plaza
    decorations.push({ type: 'farm', tx: bx + 9, tz: bz + 2, variant: 0 })
    decorations.push({ type: 'stall', tx: bx + 4, tz: bz + 9, variant: 0 })
    decorations.push({ type: 'house', tx: bx + 10, tz: bz + 6, variant: 0 })
    decorations.push({ type: 'house', tx: bx - 2, tz: bz + 4, variant: 1 })
    // a few extra trees framing the town
    for (let i = 0; i < 3; i++) {
      const tx = bx + 11 + Math.floor(rand() * 3), tz = bz - 3 + i * 3
      if (!sim.isBlocked(tx, tz)) treeTiles.push({ tx, tz, variant: i, sakura: biome === 'sakura' && rand() < 0.5 })
    }
  }

  return { tileTypes, decorations, treeTiles }
}

export function basePositions(mode: string, factions: FactionId[]): Record<string, [number, number]> {
  void mode
  const spots: Record<string, [number, number]> = {
    vanguard: [6, GRID - 10], shrine: [GRID - 10, 6], syndicate: [GRID - 10, GRID - 10],
  }
  const out: Record<string, [number, number]> = {}
  for (const f of factions) out[f] = spots[f]
  return out
}

export { TILE }
