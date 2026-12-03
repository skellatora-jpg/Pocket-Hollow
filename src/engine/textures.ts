import * as THREE from 'three'

// Canvas-generated textures — NOT flat colours. Each texture is painted with
// noise, speckles, blades, stones and tile seams so surfaces read as detailed
// AoE-style terrain / stone / wood / roof at close zoom.
function makeCanvas(size: number, painter: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = size
  const ctx = c.getContext('2d')!
  painter(ctx, size)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function speckle(ctx: CanvasRenderingContext2D, s: number, n: number, colors: string[], rMin = 0.5, rMax = 2.2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0]
    ctx.globalAlpha = 0.15 + Math.random() * 0.5
    const r = rMin + Math.random() * (rMax - rMin)
    ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, r, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1
}
function blades(ctx: CanvasRenderingContext2D, s: number, n: number, colors: string[]) {
  ctx.lineWidth = 1.1
  for (let i = 0; i < n; i++) {
    ctx.strokeStyle = colors[(Math.random() * colors.length) | 0]
    ctx.globalAlpha = 0.35 + Math.random() * 0.45
    const x = Math.random() * s, y = Math.random() * s, h = 3 + Math.random() * 6
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1.5, y - h / 2, x + (Math.random() * 4 - 2), y - h); ctx.stroke()
  }
  ctx.globalAlpha = 1
}

export interface BiomePalette { ground: string; ground2: string; grass: string[]; tree: string[]; accent: string; sky: string; fog: string }

export const BIOMES: Record<string, BiomePalette> = {
  sakura: { ground: '#6d9c50', ground2: '#5a8a44', grass: ['#7cb45c', '#92c46a', '#5a8a44', '#a8d47e'], tree: ['#3f6b2e', '#e8a7c0', '#f2c1d4'], accent: '#f2a7c3', sky: '#bcd8f0', fog: '#cfe0ea' },
  wastes: { ground: '#b98a4e', ground2: '#a3743c', grass: ['#c99a58', '#d8b070', '#8a6a35'], tree: ['#7a5a28', '#c96a3a'], accent: '#37e0d8', sky: '#e8c9a0', fog: '#e0c49a' },
  ruins: { ground: '#5f7a5a', ground2: '#4e6850', grass: ['#6d8a66', '#7fa070', '#546b52'], tree: ['#3d5a3a', '#6a8a5a'], accent: '#5fd8c8', sky: '#a8c8c0', fog: '#b8ccc4' },
  caldera: { ground: '#4a4648', ground2: '#3a3638', grass: ['#5a5456', '#6a6264', '#3a3638'], tree: ['#2e2a2c', '#c94a2a'], accent: '#ff7a30', sky: '#d8a888', fog: '#c8a090' },
}

export function grassTexture(p: BiomePalette): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = p.ground; ctx.fillRect(0, 0, s, s)
    // large soft patches
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 ? p.ground2 : p.grass[(Math.random() * p.grass.length) | 0]
      ctx.globalAlpha = 0.25 + Math.random() * 0.3
      ctx.beginPath(); ctx.ellipse(Math.random() * s, Math.random() * s, 12 + Math.random() * 30, 8 + Math.random() * 20, Math.random() * 3, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
    speckle(ctx, s, 900, [p.ground2, '#4a6b38', '#8ab45e', '#3f5c30'])
    blades(ctx, s, 700, p.grass)
    // tiny flowers / stones
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? p.accent : '#e8e0c8'
      ctx.globalAlpha = 0.5 + Math.random() * 0.4
      ctx.beginPath(); ctx.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 1.6, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  })
}
export function dirtTexture(): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#8a6a42'; ctx.fillRect(0, 0, s, s)
    speckle(ctx, s, 1200, ['#6a4e30', '#a8865a', '#5a4028', '#c8a878'])
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = '#7a5a38'; ctx.globalAlpha = 0.4
      ctx.beginPath(); ctx.ellipse(Math.random() * s, Math.random() * s, 3 + Math.random() * 8, 2 + Math.random() * 5, Math.random() * 3, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  })
}
export function cobbleTexture(): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#8d8578'; ctx.fillRect(0, 0, s, s)
    const n = 6, cell = s / n
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 0.85 + Math.random() * 0.3
      ctx.fillStyle = `rgb(${Math.floor(141 * v)},${Math.floor(133 * v)},${Math.floor(120 * v)})`
      const ox = (y % 2) * cell * 0.5
      ctx.beginPath(); ctx.roundRect(x * cell + ox - cell / 2 + 2, y * cell + 2, cell - 4, cell - 4, 6); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
      ctx.beginPath(); ctx.roundRect(x * cell + ox - cell / 2 + 3, y * cell + 3, cell - 6, 4, 3); ctx.fill()
    }
    speckle(ctx, s, 500, ['#6a6258', '#a89e8c'])
  })
}
export function stoneTexture(): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#9a938a'; ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = '#6e675e'; ctx.lineWidth = 3
    const rows = 5
    for (let y = 0; y < rows; y++) {
      const h = s / rows
      ctx.beginPath(); ctx.moveTo(0, y * h); ctx.lineTo(s, y * h); ctx.stroke()
      const off = (y % 2) * 32
      for (let x = -1; x < 4; x++) { ctx.beginPath(); ctx.moveTo(x * 64 + off, y * h); ctx.lineTo(x * 64 + off, (y + 1) * h); ctx.stroke() }
    }
    speckle(ctx, s, 800, ['#7a7268', '#b8b0a4', '#5e574e'])
    ctx.fillStyle = 'rgba(120,140,90,0.25)'
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.ellipse(Math.random() * s, Math.random() * s, 8 + Math.random() * 18, 4 + Math.random() * 8, Math.random() * 3, 0, Math.PI * 2); ctx.fill() }
  })
}
export function woodTexture(base = '#8a5f34'): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s)
    for (let p = 0; p < 8; p++) {
      const y = p * 32
      ctx.fillStyle = p % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.06)'
      ctx.fillRect(0, y, s, 3)
      ctx.strokeStyle = 'rgba(60,35,10,0.5)'; ctx.lineWidth = 1
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(0, y + 6 + Math.random() * 20)
        ctx.bezierCurveTo(s * 0.3, y + 4 + Math.random() * 22, s * 0.7, y + 8 + Math.random() * 20, s, y + 6 + Math.random() * 20); ctx.stroke()
      }
    }
    speckle(ctx, s, 400, ['#5e3d1e', '#a87a48'])
  })
}
export function roofTexture(color: string, dark: string): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, s, s)
    const rows = 8
    for (let y = 0; y < rows; y++) {
      const h = s / rows
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 ? color : dark
        ctx.globalAlpha = 0.85
        ctx.beginPath(); ctx.roundRect(x * 32 + 2, y * h + 2, 28, h - 3, 8); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.beginPath(); ctx.roundRect(x * 32 + 3, y * h + 3, 26, 4, 3); ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  })
}
export function waterTexture(): THREE.CanvasTexture {
  return makeCanvas(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s)
    g.addColorStop(0, '#2a7a9a'); g.addColorStop(0.5, '#1e5f7e'); g.addColorStop(1, '#3a9ab8')
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2
    for (let i = 0; i < 24; i++) {
      const y = Math.random() * s
      ctx.beginPath(); ctx.moveTo(Math.random() * s, y)
      ctx.quadraticCurveTo(Math.random() * s, y + 6, Math.random() * s, y); ctx.stroke()
    }
  })
}
export function toonGradient(): THREE.DataTexture {
  const data = new Uint8Array([90, 160, 220, 255])
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat)
  tex.needsUpdate = true
  return tex
}
