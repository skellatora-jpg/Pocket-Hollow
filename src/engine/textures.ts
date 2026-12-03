// Biome palettes (plain data — no Three.js). The Pixi renderer paints terrain
// and procedural sprites from these colours.
export interface BiomePalette {
  ground: string; ground2: string; grass: string[]; tree: string[]
  accent: string; sky: string; fog: string
}

export const BIOMES: Record<string, BiomePalette> = {
  sakura: { ground: '#6d9c50', ground2: '#5a8a44', grass: ['#7cb45c', '#92c46a', '#5a8a44', '#a8d47e'], tree: ['#3f6b2e', '#e8a7c0', '#f2c1d4'], accent: '#f2a7c3', sky: '#bcd8f0', fog: '#cfe0ea' },
  wastes: { ground: '#b98a4e', ground2: '#a3743c', grass: ['#c99a58', '#d8b070', '#8a6a35'], tree: ['#7a5a28', '#c96a3a'], accent: '#37e0d8', sky: '#e8c9a0', fog: '#e0c49a' },
  ruins: { ground: '#5f7a5a', ground2: '#4e6850', grass: ['#6d8a66', '#7fa070', '#546b52'], tree: ['#3d5a3a', '#6a8a5a'], accent: '#5fd8c8', sky: '#a8c8c0', fog: '#b8ccc4' },
  caldera: { ground: '#4a4648', ground2: '#3a3638', grass: ['#5a5456', '#6a6264', '#3a3638'], tree: ['#2e2a2c', '#c94a2a'], accent: '#ff7a30', sky: '#d8a888', fog: '#c8a090' },
}
