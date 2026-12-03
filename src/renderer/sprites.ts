// Sprite bank for the PixiJS renderer.
//
// PRIMARY source: image-generated sprites (public/sprites/*.png), produced by
// chroma-keying the magenta backgrounds of public/sprites-gen/*.png
// (see scripts/process-sprites.py + scripts/cleanup-sprites.py).
// FALLBACK / FILLER: procedural canvas-painted sprites in the same chibi
// style — trees, crystals, rocks, sanctums, siege engines, support units
// (no generated art exists for those yet) and anything that fails to load.
import { Assets, Texture } from 'pixi.js'
import { BIOMES, type BiomePalette } from '../engine/textures'
import { factionById } from '../data/factions'
import type { BiomeId, Entity, FactionId } from '../types/game'

export const TILE_W = 64
export const TILE_H = 32
/** iso screen position (in iso-space pixels) of world point (x, z). */
export function isoX(x: number, z: number): number { return (x - z) * 16 }
export function isoY(x: number, z: number): number { return (x + z) * 8 }
/** iso-space size of the whole 128x128 world. */
export const ISO_W = 4096
export const ISO_H = 2048

export function mulberry(seed: number): () => number {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

export const TEAM_COLORS: Record<string, number> = {
  vanguard: 0xd8a928, shrine: 0xc65a8a, syndicate: 0x7fb069, neutral: 0x9a938a,
}
export const TEAM_CSS: Record<string, string> = {
  vanguard: '#d8a928', shrine: '#c65a8a', syndicate: '#7fb069', neutral: '#9a938a',
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d')!]
}
function outline(ctx: CanvasRenderingContext2D, lw = 2.5): void {
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = lw; ctx.lineJoin = 'round'
}
function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)))
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)))
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)))
  return `rgb(${r},${g},${b})`
}
function shadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  ctx.fillStyle = 'rgba(20,16,10,0.28)'
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
}

// ---------------------------------------------------------------------------
// Procedural chibi humanoid (fallback + siege/support units).
// Same proportions as the generated sheets: big head, big eyes, ~120x150.
// Frames: 0 idle, 1 walk-A, 2 walk-B, 3 attack.
// ---------------------------------------------------------------------------
export interface HumanoidOpts {
  skin?: string; hair?: string; hairStyle?: 'short' | 'long' | 'hood' | 'helmet' | 'hat' | 'horns' | 'goggles'
  tunic: string; trim: string; pants?: string
  weapon?: 'sword' | 'bow' | 'staff' | 'gun' | 'axe' | 'flame' | 'shield' | 'none'
  cape?: string; scale?: number
}

function drawHumanoid(ctx: CanvasRenderingContext2D, o: HumanoidOpts, frame: number): void {
  const S = o.scale ?? 1
  ctx.save(); ctx.translate(60, 6); ctx.scale(S, S)
  const bob = frame === 0 ? 0 : frame === 1 ? -3 : frame === 2 ? -1 : 0
  const legSwing = frame === 1 ? 7 : frame === 2 ? -7 : 0
  const armSwing = frame === 3 ? -14 : frame === 1 ? 5 : frame === 2 ? -5 : 0
  ctx.translate(0, bob)
  shadow(ctx, 0, 138, 30, 8)
  // legs
  ctx.fillStyle = o.pants ?? '#4a3626'
  outline(ctx)
  ctx.beginPath(); ctx.roundRect(-13, 96 + Math.max(0, legSwing) * 0.4, 11, 34 - Math.abs(legSwing) * 0.5 + (frame === 1 ? -6 : 0), 4); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.roundRect(2, 96 + Math.max(0, -legSwing) * 0.4, 11, 34 - Math.abs(legSwing) * 0.5 + (frame === 2 ? -6 : 0), 4); ctx.fill(); ctx.stroke()
  // boots
  ctx.fillStyle = '#3a2a1a'
  ctx.beginPath(); ctx.roundRect(-14, 126, 13, 8, 3); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.roundRect(1, 126, 13, 8, 3); ctx.fill(); ctx.stroke()
  // cape
  if (o.cape) {
    ctx.fillStyle = o.cape
    ctx.beginPath(); ctx.moveTo(-16, 52); ctx.quadraticCurveTo(-26, 96, -20, 122); ctx.lineTo(20, 122); ctx.quadraticCurveTo(26, 96, 16, 52); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  // tunic / torso
  ctx.fillStyle = o.tunic
  ctx.beginPath(); ctx.moveTo(-20, 52); ctx.lineTo(20, 52); ctx.lineTo(16, 100); ctx.lineTo(-16, 100); ctx.closePath(); ctx.fill(); ctx.stroke()
  // chest plate / trim
  ctx.fillStyle = o.trim
  ctx.beginPath(); ctx.roundRect(-20, 52, 40, 7, 3); ctx.fill()
  ctx.fillStyle = shade(o.tunic, 0.75)
  ctx.beginPath(); ctx.roundRect(-20, 74, 40, 5, 2); ctx.fill()
  // belt + buckle
  ctx.fillStyle = '#2e2118'; ctx.fillRect(-17, 92, 34, 7)
  ctx.fillStyle = '#ffd75e'; ctx.fillRect(-3, 92, 7, 7)
  // arms
  ctx.fillStyle = o.tunic
  ctx.beginPath(); ctx.roundRect(-27, 56 + armSwing, 9, 30, 4); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.roundRect(18, 56 - armSwing, 9, 30, 4); ctx.fill(); ctx.stroke()
  // hands
  ctx.fillStyle = o.skin ?? '#e8b88a'
  ctx.beginPath(); ctx.arc(-22, 88 + armSwing, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.arc(23, 88 - armSwing, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // head
  ctx.fillStyle = o.skin ?? '#e8b88a'
  ctx.beginPath(); ctx.arc(0, 30, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // hair / headgear
  ctx.fillStyle = o.hair ?? '#5a3a22'
  if (o.hairStyle === 'hood') {
    ctx.beginPath(); ctx.arc(0, 26, 26, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-26, 26); ctx.lineTo(-18, 52); ctx.lineTo(-10, 30); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(26, 26); ctx.lineTo(18, 52); ctx.lineTo(10, 30); ctx.closePath(); ctx.fill()
  } else if (o.hairStyle === 'helmet') {
    ctx.fillStyle = '#b8bcc4'
    ctx.beginPath(); ctx.arc(0, 24, 25, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.fillRect(-25, 22, 50, 6)
    ctx.fillStyle = o.trim; ctx.fillRect(-2, 2, 4, 14) // crest
    ctx.fillStyle = '#8a8e96'; ctx.fillRect(-25, 28, 50, 4)
  } else if (o.hairStyle === 'hat') {
    ctx.fillStyle = '#d8b45a'
    ctx.beginPath(); ctx.ellipse(0, 14, 30, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(0, 12, 15, Math.PI, 0); ctx.fill(); ctx.stroke()
  } else if (o.hairStyle === 'horns') {
    ctx.beginPath(); ctx.arc(0, 22, 24, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#e8e0d0'
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.quadraticCurveTo(-30, -6, -16, 2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(20, 12); ctx.quadraticCurveTo(30, -6, 16, 2); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (o.hairStyle === 'goggles') {
    ctx.beginPath(); ctx.arc(0, 22, 24, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(-24, 18, 48, 7)
    ctx.fillStyle = '#9fd8e8'; ctx.beginPath(); ctx.arc(-10, 21, 6, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(10, 21, 6, 0, Math.PI * 2); ctx.fill()
  } else if (o.hairStyle === 'long') {
    ctx.beginPath(); ctx.arc(0, 24, 25, Math.PI, 0); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-24, 24); ctx.quadraticCurveTo(-30, 60, -20, 58); ctx.lineTo(-14, 30); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(24, 24); ctx.quadraticCurveTo(30, 60, 20, 58); ctx.lineTo(14, 30); ctx.closePath(); ctx.fill()
  } else {
    ctx.beginPath(); ctx.arc(0, 24, 25, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); ctx.stroke()
  }
  // anime eyes
  ctx.fillStyle = '#241a12'
  ctx.beginPath(); ctx.ellipse(-9, 32, 3.4, 5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(9, 32, 3.4, 5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(-8, 30, 1.4, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(10, 30, 1.4, 0, Math.PI * 2); ctx.fill()
  // mouth + blush
  ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.arc(0, 42, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke()
  ctx.fillStyle = 'rgba(240,120,120,0.5)'
  ctx.beginPath(); ctx.ellipse(-15, 40, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(15, 40, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill()
  // weapon (right hand)
  const wx = 23, wy = 88 - armSwing
  ctx.save(); ctx.translate(wx, wy)
  if (o.weapon === 'sword') {
    ctx.rotate(frame === 3 ? -0.9 : 0.5)
    ctx.fillStyle = '#c8ccd4'; outline(ctx, 2)
    ctx.beginPath(); ctx.roundRect(-3, -44, 6, 40, 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#d8a928'; ctx.fillRect(-8, -6, 16, 5)
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(-3, -1, 6, 10)
  } else if (o.weapon === 'bow') {
    ctx.strokeStyle = '#6a4a26'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(6, -14, 26, -1.2, 1.2); ctx.stroke()
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(6 + 26 * Math.cos(-1.2), -14 + 26 * Math.sin(-1.2)); ctx.lineTo(6 + 26 * Math.cos(1.2), -14 + 26 * Math.sin(1.2)); ctx.stroke()
  } else if (o.weapon === 'staff') {
    ctx.rotate(frame === 3 ? -0.5 : 0.25)
    ctx.strokeStyle = '#6a4a26'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -52); ctx.stroke()
    ctx.fillStyle = o.trim
    ctx.beginPath(); ctx.arc(0, -56, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -56, 3, 0, Math.PI * 2); ctx.fill()
  } else if (o.weapon === 'gun') {
    ctx.rotate(frame === 3 ? -0.2 : 0.1)
    ctx.fillStyle = '#3a3a3a'; outline(ctx, 2)
    ctx.beginPath(); ctx.roundRect(-2, -8, 26, 8, 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#7a5a28'; ctx.fillRect(2, 0, 6, 8)
  } else if (o.weapon === 'axe') {
    ctx.rotate(frame === 3 ? -0.9 : 0.4)
    ctx.strokeStyle = '#6a4a26'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -34); ctx.stroke()
    ctx.fillStyle = '#b8bcc4'; outline(ctx, 2)
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.quadraticCurveTo(20, -36, 18, -20); ctx.quadraticCurveTo(8, -24, 0, -22); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (o.weapon === 'flame') {
    ctx.rotate(0.3)
    ctx.fillStyle = '#5a4a3a'; outline(ctx, 2)
    ctx.beginPath(); ctx.roundRect(-3, -20, 10, 26, 3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ff7a30'
    ctx.beginPath(); ctx.moveTo(7, -18); ctx.quadraticCurveTo(16, -26, 12, -34); ctx.quadraticCurveTo(6, -28, 7, -18); ctx.fill()
  } else if (o.weapon === 'shield') {
    ctx.fillStyle = '#8a94a8'; outline(ctx, 2)
    ctx.beginPath(); ctx.moveTo(-2, -34); ctx.lineTo(16, -28); ctx.lineTo(14, 2); ctx.quadraticCurveTo(6, 12, -2, 4); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = o.trim; ctx.beginPath(); ctx.arc(6, -14, 4, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
  ctx.restore()
}

function humanoidTextures(o: HumanoidOpts): Texture[] {
  const out: Texture[] = []
  for (let f = 0; f < 4; f++) {
    const [c, ctx] = canvas(120, 150)
    drawHumanoid(ctx, o, f)
    out.push(Texture.from(c))
  }
  return out
}

// Procedural siege engine (wheeled cannon / mortar / torii cannon).
function siegeTextures(kind: 'cannon' | 'mortar' | 'torii', trim: string): Texture[] {
  const out: Texture[] = []
  for (let f = 0; f < 2; f++) {
    const [c, ctx] = canvas(150, 130)
    shadow(ctx, 75, 118, 48, 10)
    const recoil = f === 1 ? 6 : 0
    // wheels
    ctx.fillStyle = '#5a3a22'; outline(ctx)
    for (const wx of [42, 108]) {
      ctx.beginPath(); ctx.arc(wx, 96, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.arc(wx, 96, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#5a3a22'
    }
    // carriage
    ctx.fillStyle = '#7a5a34'
    ctx.beginPath(); ctx.roundRect(30, 66, 90, 26, 6); ctx.fill(); ctx.stroke()
    ctx.fillStyle = trim; ctx.fillRect(30, 66, 90, 6)
    if (kind === 'torii') {
      // red torii gate + glowing orb
      ctx.fillStyle = '#c23a2a'; outline(ctx, 2)
      ctx.fillRect(38, 20, 74, 8); ctx.fillRect(46, 30, 58, 6)
      ctx.fillRect(44, 36, 8, 34); ctx.fillRect(98, 36, 8, 34)
      ctx.fillStyle = '#37e0d8'
      ctx.beginPath(); ctx.arc(75, 52, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(75, 52, 5, 0, Math.PI * 2); ctx.fill()
    } else {
      // barrel
      ctx.save(); ctx.translate(75 - recoil, 62); ctx.rotate(kind === 'mortar' ? -0.9 : -0.35)
      ctx.fillStyle = '#3a3f46'; outline(ctx)
      ctx.beginPath(); ctx.roundRect(0, -9, 62, 18, 8); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#20242a'; ctx.beginPath(); ctx.arc(62, 0, 10, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ff9a30'; ctx.beginPath(); ctx.arc(62, 0, 5, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
      // fuse / rivets
      ctx.fillStyle = trim
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(40 + i * 22, 78, 2.5, 0, Math.PI * 2); ctx.fill() }
    }
    out.push(Texture.from(c))
  }
  return out
}

// Trees / crystals / rocks / sanctum (procedural — no generated art yet).
function treeTexture(variant: 'oak' | 'pine' | 'sakura', seed: number): Texture {
  const [c, ctx] = canvas(140, 180)
  const rand = mulberry(seed)
  shadow(ctx, 70, 168, 36, 9)
  // trunk: tapered, with bark strokes and a branch
  ctx.fillStyle = '#4a2e1a'; outline(ctx, 2.5)
  ctx.beginPath(); ctx.moveTo(62, 168); ctx.lineTo(66, 96); ctx.lineTo(74, 96); ctx.lineTo(78, 168); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(122,82,48,0.8)'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(67, 160); ctx.lineTo(69, 120); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(73, 150); ctx.lineTo(71, 118); ctx.stroke()
  ctx.strokeStyle = '#4a2e1a'; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(70, 110); ctx.quadraticCurveTo(52, 96, 44, 82); ctx.stroke()
  if (variant === 'pine') {
    const greens = ['#1e4a28', '#2e5a34', '#3a6b3e', '#2a5230']
    for (let i = 0; i < 4; i++) {
      const w = 58 - i * 11, yTop = 26 + i * 30, yBase = yTop + 44
      ctx.fillStyle = greens[i]
      outline(ctx, 2.5)
      // jagged layered triangle
      ctx.beginPath()
      ctx.moveTo(70, yTop)
      ctx.lineTo(70 + w, yBase)
      ctx.lineTo(70 + w * 0.55, yBase - 8)
      ctx.lineTo(70 + w * 0.75, yBase + 2)
      ctx.lineTo(70, yBase + 10)
      ctx.lineTo(70 - w * 0.75, yBase + 2)
      ctx.lineTo(70 - w * 0.55, yBase - 8)
      ctx.lineTo(70 - w, yBase)
      ctx.closePath(); ctx.fill(); ctx.stroke()
      // needle strokes
      ctx.strokeStyle = 'rgba(200,232,200,0.35)'; ctx.lineWidth = 1.5
      for (let k = 0; k < 6; k++) {
        const yy = yTop + 8 + rand() * 28
        const xx = 70 + (rand() - 0.5) * w * 1.2
        ctx.beginPath(); ctx.moveTo(xx - 8, yy); ctx.lineTo(xx + 8, yy + 3); ctx.stroke()
      }
      ctx.strokeStyle = '#241a12'
    }
    ctx.fillStyle = '#c8e8c8'
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(44 + rand() * 52, 30 + rand() * 110, 1.8, 0, Math.PI * 2); ctx.fill() }
  } else {
    // broadleaf canopy: dense cluster of overlapping shaded blobs + dark outline
    const cols = variant === 'sakura'
      ? ['#d88aa8', '#e8a7c0', '#f2c1d4', '#c97a9c']
      : ['#2e5a28', '#3f6b2e', '#4a7a38', '#356028']
    const blobs: [number, number, number][] = []
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2
      const d = rand() * 34
      blobs.push([70 + Math.cos(a) * d, 62 + Math.sin(a) * d * 0.75 - 8, 17 + rand() * 15])
    }
    for (const [x, y, r] of blobs) {
      ctx.fillStyle = cols[(rand() * cols.length) | 0]
      outline(ctx, 2)
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
    // deep shade blobs underneath + bright highlights on top
    ctx.fillStyle = variant === 'sakura' ? '#b86a8c' : '#24401e'
    for (let i = 0; i < 5; i++) {
      const [x, y] = blobs[i]
      ctx.globalAlpha = 0.55
      ctx.beginPath(); ctx.arc(x + 4, y + 8, 10 + rand() * 6, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = variant === 'sakura' ? '#fff0f5' : '#8ab45e'
    for (let i = 0; i < 22; i++) {
      const [x, y, r] = blobs[(rand() * blobs.length) | 0]
      ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * r, y - r * 0.4 + (rand() - 0.5) * r * 0.5, 2, 0, Math.PI * 2); ctx.fill()
    }
    if (variant === 'sakura') {
      // falling petals at the base
      ctx.fillStyle = '#f2c1d4'
      for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(30 + rand() * 80, 150 + rand() * 16, 2, 0, Math.PI * 2); ctx.fill() }
    } else {
      ctx.fillStyle = '#6a8a3a'
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(40 + rand() * 60, 152 + rand() * 12, 2.4, 0, Math.PI * 2); ctx.fill() }
    }
  }
  return Texture.from(c)
}

function crystalTexture(color: string): Texture {
  const [c, ctx] = canvas(110, 130)
  shadow(ctx, 55, 118, 34, 8)
  const shards: [number, number, number, number, string][] = [
    [55, 20, 26, 92, color], [28, 48, 18, 62, shade(color, 0.8)],
    [84, 44, 17, 66, shade(color, 1.15)], [55, 62, 13, 48, '#ffffff'],
  ]
  for (const [x, y, w, h, col] of shards) {
    ctx.fillStyle = col; outline(ctx, 2)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y + h * 0.55); ctx.lineTo(x, y + h); ctx.lineTo(x - w / 2, y + h * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * 0.22, y + h * 0.4); ctx.lineTo(x, y + h * 0.8); ctx.lineTo(x - w * 0.1, y + h * 0.4); ctx.closePath(); ctx.fill()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(20 + Math.random() * 70, 90 + Math.random() * 24, 1.6, 0, Math.PI * 2); ctx.fill() }
  return Texture.from(c)
}

function rockTexture(seed: number): Texture {
  const [c, ctx] = canvas(110, 90)
  const rand = mulberry(seed)
  shadow(ctx, 55, 78, 36, 8)
  for (let i = 0; i < 3; i++) {
    const x = 26 + i * 26 + rand() * 8, y = 34 + rand() * 10, r = 18 + rand() * 10
    ctx.fillStyle = ['#8a8578', '#7a7568', '#9a958a'][i]
    outline(ctx, 2)
    ctx.beginPath()
    for (let a = 0; a < 7; a++) {
      const ang = (a / 7) * Math.PI * 2
      const rr = r * (0.8 + rand() * 0.4)
      const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.75
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
    ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.2, -0.4, 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = '#6a8a5a'
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(20 + rand() * 70, 66 + rand() * 10, 3, 0, Math.PI * 2); ctx.fill() }
  return Texture.from(c)
}

function sanctumTexture(): Texture {
  const [c, ctx] = canvas(170, 170)
  shadow(ctx, 85, 148, 56, 11)
  // stone ring
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const x = 85 + Math.cos(a) * 56, y = 132 + Math.sin(a) * 16
    ctx.fillStyle = i % 2 ? '#8a8578' : '#9a958a'; outline(ctx, 2)
    ctx.beginPath(); ctx.roundRect(x - 13, y - 12, 26, 24, 6); ctx.fill(); ctx.stroke()
  }
  // floating crystal
  ctx.fillStyle = '#37e0d8'; outline(ctx, 2.5)
  ctx.beginPath(); ctx.moveTo(85, 26); ctx.lineTo(112, 66); ctx.lineTo(85, 118); ctx.lineTo(58, 66); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.beginPath(); ctx.moveTo(85, 26); ctx.lineTo(98, 66); ctx.lineTo(85, 104); ctx.lineTo(74, 66); ctx.closePath(); ctx.fill()
  // glow ring
  ctx.strokeStyle = 'rgba(55,224,216,0.7)'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.ellipse(85, 132, 46, 12, 0, 0, Math.PI * 2); ctx.stroke()
  return Texture.from(c)
}

function dotTexture(color: string, soft = true): Texture {
  const [c, ctx] = canvas(24, 24)
  const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11)
  g.addColorStop(0, color); g.addColorStop(1, soft ? 'rgba(255,255,255,0)' : color)
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(12, 12, 11, 0, Math.PI * 2); ctx.fill()
  return Texture.from(c)
}

// ---------------------------------------------------------------------------
// Terrain painting — one big pre-rendered iso canvas (single texture).
// tileTypes: Uint8Array(64*64): 0 grass, 1 grass2, 2 flower, 3 dirt,
// 4 cobble, 5 road, 6 farm, 7 water, 8 plaza.
// ---------------------------------------------------------------------------
export function paintTerrain(tileTypes: Uint8Array, biome: BiomeId, seed: number): HTMLCanvasElement {
  const pal: BiomePalette = BIOMES[biome]
  const [c, ctx] = canvas(ISO_W, ISO_H + 32)
  const rand = mulberry(seed * 31 + 7)
  ctx.fillStyle = pal.ground; ctx.fillRect(0, 0, c.width, c.height)
  // macro patches so the ground is never flat
  for (let i = 0; i < 130; i++) {
    ctx.fillStyle = i % 3 === 0 ? pal.ground2 : pal.grass[(rand() * pal.grass.length) | 0]
    ctx.globalAlpha = 0.22 + rand() * 0.28
    ctx.beginPath()
    ctx.ellipse(rand() * ISO_W, rand() * ISO_H, 90 + rand() * 260, 50 + rand() * 130, rand() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  const diamond = (cx: number, cy: number) => {
    ctx.beginPath()
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 32, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 32, cy)
    ctx.closePath()
  }
  for (let tz = 0; tz < 64; tz++) {
    for (let tx = 0; tx < 64; tx++) {
      const t = tileTypes[tz * 64 + tx]
      const cx = (tx - tz) * 32 + ISO_W / 2
      const cy = (tx + tz) * 16 + 16
      const r = mulberry(seed + tx * 73 + tz * 131)
      diamond(cx, cy)
      if (t === 3 || t === 8) { // dirt / plaza
        ctx.fillStyle = r() < 0.5 ? '#8a6a42' : '#7d5f3a'; ctx.fill()
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = ['#6a4e30', '#a8865a', '#5a4028', '#c8a878'][(r() * 4) | 0]
          ctx.globalAlpha = 0.4 + r() * 0.4
          ctx.beginPath(); ctx.arc(cx - 24 + r() * 48, cy - 10 + r() * 20, 1 + r() * 2.4, 0, Math.PI * 2); ctx.fill()
        }
        ctx.globalAlpha = 1
        if (t === 8) { // plaza: scatter a few cobbles
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = '#8d8578'
            ctx.beginPath(); ctx.roundRect(cx - 22 + r() * 40, cy - 8 + r() * 14, 7 + r() * 5, 5 + r() * 3, 2); ctx.fill()
          }
        }
      } else if (t === 4) { // cobble
        ctx.fillStyle = '#6a6258'; ctx.fill()
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 4; col++) {
            const v = 0.85 + r() * 0.3
            ctx.fillStyle = `rgb(${Math.floor(141 * v)},${Math.floor(133 * v)},${Math.floor(120 * v)})`
            const ox = row % 2 ? 8 : 0
            ctx.beginPath(); ctx.roundRect(cx - 28 + col * 14 + ox, cy - 12 + row * 11, 12, 9, 3); ctx.fill()
            ctx.fillStyle = 'rgba(255,255,255,0.14)'
            ctx.beginPath(); ctx.roundRect(cx - 27 + col * 14 + ox, cy - 11 + row * 11, 10, 2, 1); ctx.fill()
          }
        }
      } else if (t === 5) { // road
        ctx.fillStyle = '#96744a'; ctx.fill()
        ctx.strokeStyle = 'rgba(90,64,40,0.55)'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.moveTo(cx - 8, cy - 13); ctx.lineTo(cx - 8, cy + 13); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(cx + 8, cy - 13); ctx.lineTo(cx + 8, cy + 13); ctx.stroke()
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = '#6a4e30'; ctx.globalAlpha = 0.5
          ctx.beginPath(); ctx.arc(cx - 24 + r() * 48, cy - 10 + r() * 20, 1 + r() * 2, 0, Math.PI * 2); ctx.fill()
        }
        ctx.globalAlpha = 1
      } else if (t === 6) { // farm rows
        ctx.fillStyle = '#6e4f2e'; ctx.fill()
        ctx.strokeStyle = '#4e3520'; ctx.lineWidth = 2
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(cx + i * 10 - 8, cy - 12); ctx.lineTo(cx + i * 10 + 8, cy + 12); ctx.stroke()
        }
        ctx.fillStyle = '#5a8a44'
        for (let i = 0; i < 10; i++) {
          ctx.beginPath(); ctx.arc(cx - 20 + r() * 40, cy - 10 + r() * 20, 1.6, 0, Math.PI * 2); ctx.fill()
        }
      } else if (t === 7) { // water
        ctx.fillStyle = '#2a7a9a'; ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5
        for (let i = 0; i < 3; i++) {
          const y = cy - 8 + r() * 16
          ctx.beginPath(); ctx.moveTo(cx - 20 + r() * 10, y); ctx.quadraticCurveTo(cx, y + 3, cx + 20 - r() * 10, y); ctx.stroke()
        }
      } else { // grass variants
        const base = t === 1 ? pal.ground2 : t === 2 ? pal.grass[1] : pal.ground
        ctx.fillStyle = base; ctx.fill()
        if (t === 1) {
          ctx.fillStyle = pal.grass[2]; ctx.globalAlpha = 0.5
          ctx.beginPath(); ctx.ellipse(cx, cy, 18, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1
        }
        // blades (denser — flat speckled green was the old failure mode)
        ctx.lineWidth = 1.2
        for (let i = 0; i < 15; i++) {
          ctx.strokeStyle = pal.grass[(r() * pal.grass.length) | 0]
          ctx.globalAlpha = 0.45 + r() * 0.45
          const x = cx - 26 + r() * 52, y = cy - 11 + r() * 22, h = 3 + r() * 6
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1, y - h / 2, x + (r() * 4 - 2), y - h); ctx.stroke()
        }
        // occasional 3-blade tuft
        if (r() < 0.22) {
          ctx.strokeStyle = shade(pal.grass[0], 0.8)
          ctx.lineWidth = 1.4
          const tx0 = cx - 18 + r() * 36, ty0 = cy - 6 + r() * 12
          for (const [dx, hh] of [[-3, 7], [0, 9], [3, 7]] as const) {
            ctx.beginPath(); ctx.moveTo(tx0 + dx, ty0); ctx.lineTo(tx0 + dx * 1.6, ty0 - hh); ctx.stroke()
          }
        }
        ctx.globalAlpha = 1
        // flowers / stones
        if (t === 2 || r() < 0.2) {
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = [pal.accent, '#e8e0c8', '#ffd75e'][(r() * 3) | 0]
            ctx.beginPath(); ctx.arc(cx - 20 + r() * 40, cy - 9 + r() * 18, 1.4 + r(), 0, Math.PI * 2); ctx.fill()
          }
        }
        if (r() < 0.15) {
          ctx.fillStyle = '#9a958a'
          ctx.beginPath(); ctx.arc(cx - 18 + r() * 36, cy - 8 + r() * 16, 2 + r() * 1.5, 0, Math.PI * 2); ctx.fill()
        }
      }
    }
  }
  return c
}

// ---------------------------------------------------------------------------
// SpriteBank — loads generated PNGs, builds procedural fallbacks.
// ---------------------------------------------------------------------------
const GEN_BUILDINGS: Record<string, string> = {
  hq_vanguard: 'building-citadel.png', hq_shrine: 'building-church.png', hq_syndicate: 'building-citadel.png',
  supply: 'building-house-timber.png', barracks: 'building-barracks.png',
  factory: 'building-farmhouse.png', turret: 'building-watchtower.png',
  upgrade: 'building-church.png',
}
const GEN_UNITS: Record<string, string> = {
  worker: 'unit-worker', ranged: 'unit-archer', cavalry: 'unit-knight', hero: 'unit-hero',
}
const TERRAIN_PATCHES = ['terrain-cobble.png', 'terrain-farm.png', 'terrain-shore.png', 'terrain-grass-flower.png', 'terrain-road.png', 'terrain-dirt.png']

export class SpriteBank {
  ready: Promise<void>
  private tex = new Map<string, Texture>()
  private frames = new Map<string, Texture[]>()
  private missing = new Set<string>()
  lowFx = false

  constructor(lowFx = false) {
    this.lowFx = lowFx
    this.ready = this.load()
  }

  private url(name: string): string {
    return `${import.meta.env.BASE_URL}sprites/${name}`
  }
  private async loadOne(name: string): Promise<Texture | null> {
    try {
      const t = await Assets.load(this.url(name)) as Texture
      this.tex.set(name, t)
      return t
    } catch {
      this.missing.add(name)
      return null
    }
  }
  private async load(): Promise<void> {
    // procedural textures first (always available)
    this.buildProcedural()
    // generated textures (may fail in odd environments — fall back gracefully)
    const names = new Set<string>([
      ...Object.values(GEN_BUILDINGS), ...TERRAIN_PATCHES,
      'building-wall.png', 'building-market.png',
    ])
    for (const [prefix] of Object.entries(GEN_UNITS)) {
      void prefix
    }
    const unitFiles: string[] = []
    for (const p of ['unit-worker', 'unit-archer', 'unit-knight', 'unit-hero']) {
      for (let i = 0; i < 8; i++) unitFiles.push(`${p}-${i}.png`)
    }
    for (let i = 0; i < 8; i++) unitFiles.push(`combined-swordsman-${i}.png`)
    for (const f of unitFiles) names.add(f)
    await Promise.all([...names].map((n) => this.loadOne(n)))
    // group unit frames
    for (const [key, prefix] of Object.entries(GEN_UNITS)) {
      const fs: Texture[] = []
      for (let i = 0; i < 8; i++) {
        const t = this.tex.get(`${prefix}-${i}.png`)
        if (t) fs.push(t)
      }
      if (fs.length === 8) this.frames.set(key, fs)
    }
    const sword: Texture[] = []
    for (let i = 0; i < 8; i++) {
      const t = this.tex.get(`combined-swordsman-${i}.png`)
      if (t) sword.push(t)
    }
    if (sword.length === 8) this.frames.set('infantry', sword)
  }

  private buildProcedural(): void {
    // trees
    this.tex.set('tree-oak', treeTexture('oak', 11))
    this.tex.set('tree-pine', treeTexture('pine', 23))
    this.tex.set('tree-sakura', treeTexture('sakura', 37))
    this.tex.set('crystal', crystalTexture('#37e0d8'))
    this.tex.set('crystal-pink', crystalTexture('#ff4ad8'))
    this.tex.set('rock', rockTexture(5))
    this.tex.set('sanctum', sanctumTexture())
    this.tex.set('dot-white', dotTexture('#ffffff'))
    this.tex.set('dot-pink', dotTexture('#f2a7c3'))
    this.tex.set('dot-orange', dotTexture('#ff9a30'))
    this.tex.set('dot-cyan', dotTexture('#37e0d8'))
    this.tex.set('dot-smoke', dotTexture('#9a958a'))
    // procedural humanoids (support / siege-crew fallbacks + missing sheets)
    const trim = (f: FactionId) => TEAM_CSS[f]
    for (const f of ['vanguard', 'shrine', 'syndicate'] as FactionId[]) {
      const t = trim(f)
      this.frames.set(`support-${f}`, humanoidTextures({
        tunic: f === 'shrine' ? '#c65a8a' : f === 'syndicate' ? '#5a6a3a' : '#8a6a2a',
        trim: t, weapon: 'staff', hairStyle: f === 'shrine' ? 'long' : f === 'syndicate' ? 'goggles' : 'short',
        hair: f === 'shrine' ? '#2a1a2a' : '#3a2a1a', cape: f === 'shrine' ? '#e8a7c0' : undefined,
      }))
      this.frames.set(`infantry-${f}`, humanoidTextures({
        tunic: f === 'shrine' ? '#7a3a5a' : f === 'syndicate' ? '#4a5a3a' : '#6a5a2a',
        trim: t, weapon: 'sword', hairStyle: f === 'shrine' ? 'horns' : f === 'syndicate' ? 'goggles' : 'helmet',
        hair: '#3a2a1a',
      }))
      this.frames.set(`ranged-${f}`, humanoidTextures({
        tunic: f === 'shrine' ? '#5a4a7a' : f === 'syndicate' ? '#4a5a3a' : '#7a6a3a',
        trim: t, weapon: 'gun', hairStyle: f === 'syndicate' ? 'goggles' : 'short', hair: '#2a2018',
      }))
      this.frames.set(`siege-${f}`, siegeTextures(
        f === 'shrine' ? 'torii' : f === 'syndicate' ? 'mortar' : 'cannon', t))
    }
    // generic procedural building fallback (timber house, painted)
    this.tex.set('proc-house', this.paintProcHouse())
  }

  private paintProcHouse(): Texture {
    const [c, ctx] = canvas(200, 190)
    shadow(ctx, 100, 178, 62, 10)
    // walls + timber
    ctx.fillStyle = '#f0e8d8'; outline(ctx, 3)
    ctx.beginPath(); ctx.roundRect(30, 70, 140, 100, 4); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#5a3a22'
    ctx.fillRect(30, 70, 140, 8); ctx.fillRect(30, 116, 140, 8); ctx.fillRect(30, 162, 140, 8)
    ctx.fillRect(30, 70, 8, 100); ctx.fillRect(162, 70, 8, 100); ctx.fillRect(96, 70, 8, 100)
    ctx.save(); ctx.translate(100, 120); ctx.rotate(0.6); ctx.fillRect(-4, -50, 8, 100); ctx.restore()
    ctx.save(); ctx.translate(100, 120); ctx.rotate(-0.6); ctx.fillRect(-4, -50, 8, 100); ctx.restore()
    // roof with shingle rows
    ctx.fillStyle = '#8a5f34'; outline(ctx, 3)
    ctx.beginPath(); ctx.moveTo(14, 78); ctx.lineTo(100, 8); ctx.lineTo(186, 78); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#5e3d1e'
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 7 - r; i++) {
        ctx.beginPath(); ctx.roundRect(34 + i * 20 + r * 10, 26 + r * 13, 18, 11, 4); ctx.fill()
      }
    }
    // glowing window + door
    ctx.fillStyle = '#ffd75e'; outline(ctx, 2)
    ctx.beginPath(); ctx.roundRect(52, 92, 24, 24, 3); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#5a3a22'; ctx.beginPath(); ctx.moveTo(64, 92); ctx.lineTo(64, 116); ctx.moveTo(52, 104); ctx.lineTo(76, 104); ctx.stroke()
    ctx.fillStyle = '#6a4a26'; ctx.beginPath(); ctx.roundRect(124, 122, 26, 48, 4); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.arc(144, 148, 2.5, 0, Math.PI * 2); ctx.fill()
    return Texture.from(c)
  }

  get missingFiles(): string[] { return [...this.missing] }

  buildingTexture(defId: string, faction: FactionId): Texture {
    const key = defId === 'hq' ? `hq_${faction}` : defId
    const file = GEN_BUILDINGS[key]
    if (file) {
      const t = this.tex.get(file)
      if (t) return t
    }
    return this.tex.get('proc-house')!
  }
  wallTexture(): Texture { return this.tex.get('building-wall.png') ?? this.tex.get('proc-house')! }
  marketTexture(): Texture { return this.tex.get('building-market.png') ?? this.tex.get('proc-house')! }
  terrainPatch(name: string): Texture | null { return this.tex.get(`terrain-${name}.png`) ?? null }

  /** 8 generated frames (idle, walk x4, attack x2, dead) or procedural fallback. */
  unitFrames(e: Entity): Texture[] {
    if (e.isHero) {
      const f = this.frames.get('hero')
      if (f) return f
    }
    const kind = unitKindOf(e)
    const gen = this.frames.get(kind)
    if (gen) return gen
    const f = e.faction === 'neutral' ? 'vanguard' : e.faction
    return this.frames.get(`${kind}-${f}`) ?? this.frames.get(`infantry-${f}`)!
  }
  nodeTexture(e: Entity, biome: BiomeId): Texture {
    if (e.nodeType === 'crystal') return this.tex.get(biome === 'wastes' ? 'crystal-pink' : 'crystal')!
    if (e.nodeType === 'tree') return this.tex.get(biome === 'sakura' ? 'tree-sakura' : 'tree-oak')!
    return this.tex.get('rock')!
  }
  treeTexture(variant: number, biome: BiomeId): Texture {
    const v = biome === 'sakura' ? (variant % 3 === 0 ? 'tree-sakura' : variant % 3 === 1 ? 'tree-oak' : 'tree-pine')
      : variant % 3 === 0 ? 'tree-pine' : variant % 3 === 1 ? 'tree-oak' : 'tree-pine'
    return this.tex.get(v)!
  }
  sanctumTexture(): Texture { return this.tex.get('sanctum')! }
  dot(color: 'white' | 'pink' | 'orange' | 'cyan' | 'smoke'): Texture {
    return this.tex.get(`dot-${color}`)!
  }
}

export function unitKindOf(e: Entity): string {
  if (e.isHero) return 'hero'
  const def = factionById(e.faction === 'neutral' ? 'vanguard' : e.faction).units.find((u) => u.id === e.defId)
  return def?.kind ?? 'infantry'
}
