import { AudioEngine } from './engine/audio'
import { Renderer } from './renderer/renderer'
import { Simulation, GRID, TILE } from './engine/simulation'
import { buildWorld, basePositions } from './engine/world'
import { HUD } from './ui/hud'
import { AIController } from './ai/ai'
import { factionById, AUGMENTS } from './data/factions'
import { MISSIONS } from './campaign/campaign'
import type { Entity, FactionId, GameConfig } from './types/game'

const app = document.getElementById('app')!
const audio = new AudioEngine()
audio.init()

let sim: Simulation | null = null
let gameReady = false
let renderer: Renderer | null = null
let hud: HUD | null = null
let ais: AIController[] = []
let selection: Entity[] = []
let controlGroups = new Map<number, number[]>()
let buildMode: string | null = null
let attackMoveMode = false
let abilityMode: string | null = null
let lastAlert: { x: number; z: number } | null = null
let keys = new Set<string>()
let dragStart: { x: number; y: number } | null = null
let dragRect: HTMLDivElement | null = null
let lastFrame = performance.now()
let lastHud = 0
let fpsAcc = 0; let fpsN = 0

async function startGame(cfg: GameConfig): Promise<void> {
  // clean previous
  gameReady = false
  if (renderer) { renderer.destroy(); }
  selection = []; controlGroups.clear(); buildMode = null; ais = []
  const events = {
    onAlert: (msg: string) => { hud?.alert(msg); lastAlert = null },
    onObjective: () => { /* HUD re-reads objectives each frame */ },
    onVictory: (won: boolean, stats: { killed: number; lost: number; trained: number; harvested: number }) => {
      hud?.showEnd(won, stats, () => startGame(cfg), () => { location.reload() })
    },
    onSound: (name: string) => audio.play(name as never),
    onBark: (text: string) => audio.bark(text),
  }
  sim = new Simulation(cfg, events)
  void sim.initRapier()
  const lowFx = new URLSearchParams(location.search).get('lowfx') === '1'
  renderer = new Renderer(app, sim, cfg.biome, lowFx)
  const world = buildWorld(sim, cfg.biome, cfg.seed ?? 7)
  await renderer.initWorld(world)
  // bases
  const spots = basePositions(cfg.mode, [cfg.faction, ...sim.enemies])
  sim.spawnBase(cfg.faction, spots[cfg.faction][0], spots[cfg.faction][1])
  for (const ef of sim.enemies) {
    const [tx, tz] = spots[ef]
    sim.spawnBase(ef, tx, tz)
    ais.push(new AIController(sim, ef, cfg.difficulty))
  }
  // survival: central spire is the player HQ; extra enemy spawn handled by sim
  if (cfg.mode === 'survival') {
    // add a few extra workers + a turret to start
    const f = factionById(cfg.faction)
    for (let i = 0; i < 2; i++) sim.addUnit(f.units[0].id, cfg.faction, spots[cfg.faction][0] + 2, spots[cfg.faction][1] + 4 + i)
  }
  // campaign: extra starting resources / mission setup
  if (cfg.mode === 'campaign' && cfg.mission) {
    if (cfg.mission.id === 4) {
      // allied shrine base
      sim.spawnBase('shrine', GRID - 10, GRID - 10)
    }
    if (cfg.mission.id === 5) {
      // Corrupted Core: enemy sanctum-like target in the centre
      const core = sim.addSanctum(32, 32); core.faction = 'syndicate'; core.hp = 1500; core.maxHp = 1500
    }
  }
  renderer.jumpTo(spots[cfg.faction][0] * TILE, spots[cfg.faction][1] * TILE)
  // dense showcase town (?town=1 or ?demo=1): 15+ buildings, 30+ units
  const params = new URLSearchParams(location.search)
  if (params.get('town') === '1' || params.get('demo') === '1') {
    spawnTown(sim, cfg, spots)
    renderer.setZoom(1.3)
    renderer.jumpTo(spots[cfg.faction][0] * TILE + 10, spots[cfg.faction][1] * TILE - 6)
  }
  gameReady = true
  hud?.hideMenu()
  audio.unlock()
  if (cfg.mission) {
    hud?.showDialogue(cfg.mission.dialogue, () => { /* begin */ })
  }
  // initial camera + selection: select HQ
  const hq = sim.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === cfg.faction)
  if (hq) select([hq])
}

function select(ents: Entity[]): void {
  for (const e of sim?.entities ?? []) e.selected = false
  selection = ents.filter((e) => e.hp > 0)
  for (const e of selection) e.selected = true
  if (selection.length === 1) {
    const e = selection[0]
    audio.play('select')
    if (e.isHero) {
      const f = factionById(e.faction as FactionId)
      audio.bark(f.hero.voice[Math.floor(Math.random() * f.hero.voice.length)])
    }
  }
}
function selectedUnits(): Entity[] { return selection.filter((e) => e.kind === 'unit') }

hud = new HUD(app, {
  onStartGame: (cfg) => startGame(cfg),
  onSelectFaction: () => { /* menu re-renders */ },
  onCommand: (cmd, payload) => handleCommand(cmd, payload),
  onMinimapClick: (x, z) => { renderer?.jumpTo(x, z) },
  onAudioChange: (kind, v) => {
    if (kind === 'master') audio.setMaster(v as number)
    if (kind === 'sfx') audio.setSfx(v as number)
    if (kind === 'music') audio.setMusic(v as number)
    if (kind === 'mute') audio.setMuted(v as boolean)
    if (kind === 'voice') audio.voiceOn = v as boolean
  },
  onQuitToMenu: () => location.reload(),
})

function handleCommand(cmd: string, payload?: unknown): void {
  if (!sim) return
  if (cmd === 'speed') { sim.speed = sim.speed === 1 ? 1.5 : sim.speed === 1.5 ? 2 : 1; return }
  if (cmd === 'mute') { audio.setMuted(!audio.muted); return }
  if (cmd === 'menu') { if (confirm('Quit to main menu?')) location.reload(); return }
  if (cmd === 'build') { buildMode = buildMode ? null : 'barracks'; hud?.alert(buildMode ? 'Build mode: click a spot to place a Barracks (Esc to cancel). Right-click a building in the command card to choose.' : 'Build cancelled'); return }
  if (cmd === 'attackmove') { attackMoveMode = true; hud?.alert('Attack-move: right-click a destination.'); return }
  if (cmd === 'stop') { for (const u of selectedUnits()) { u.state = 'idle'; u.path = undefined; u.targetId = undefined } return }
  if (cmd === 'hold') { for (const u of selectedUnits()) { u.state = 'idle'; u.path = undefined } return }
  if (cmd === 'gather') {
    const nodes = sim.entities.filter((e) => e.kind === 'node' && (e.amount ?? 0) > 0)
    const u = selectedUnits()[0]
    if (u && nodes.length) { const n = nodes.sort((a, b) => (a.x - u.x) ** 2 + (a.z - u.z) ** 2 - ((b.x - u.x) ** 2 + (b.z - u.z) ** 2))[0]; sim.orderGather(selectedUnits(), n) }
    return
  }
  if (cmd === 'ability' && typeof payload === 'string') {
    abilityMode = payload
    hud?.alert('Ability ready: click a target location.')
    return
  }
  if (cmd === 'train' && typeof payload === 'string') {
    const b = selection.find((e) => e.kind === 'building')
    if (b) sim.trainUnit(b, payload)
    return
  }
  if (cmd === 'research' && typeof payload === 'string') {
    sim.researchUpgrade(sim.playerFaction, payload); return
  }
  if (cmd === 'tier') { sim.advanceTier(sim.playerFaction); return }
  if (cmd === 'rally') { hud?.alert('Rally: right-click a spot with this building selected.'); return }
}

// ---- input ----
const canvasHost = app
canvasHost.addEventListener('pointerdown', (ev) => {
  if (!sim || !renderer) return
  if ((ev.target as HTMLElement).closest('#hud') && !(ev.target as HTMLElement).closest('canvas')) return
  if (ev.button === 0) { dragStart = { x: ev.clientX, y: ev.clientY } }
})
window.addEventListener('pointermove', (ev) => {
  if (!dragStart || !renderer) return
  if (!dragRect) {
    dragRect = document.createElement('div')
    dragRect.style.cssText = 'position:fixed;border:2px solid #ffd75e;background:rgba(255,215,94,.15);z-index:30;pointer-events:none'
    document.body.appendChild(dragRect)
  }
  const x = Math.min(dragStart.x, ev.clientX), y = Math.min(dragStart.y, ev.clientY)
  dragRect.style.left = x + 'px'; dragRect.style.top = y + 'px'
  dragRect.style.width = Math.abs(ev.clientX - dragStart.x) + 'px'; dragRect.style.height = Math.abs(ev.clientY - dragStart.y) + 'px'
})
window.addEventListener('pointerup', (ev) => {
  if (!sim || !renderer) return
  if (ev.button === 2) return // right-click handled separately
  if (!dragStart) return
  const dx = ev.clientX - dragStart.x, dy = ev.clientY - dragStart.y
  dragRect?.remove(); dragRect = null
  if (Math.hypot(dx, dy) < 6) {
    // single click
    if (buildMode && sim) {
      const w = renderer.screenToWorld(ev.clientX, ev.clientY)
      if (w) {
        const b = sim.placeBuilding(sim.playerFaction, buildMode, Math.floor(w.x / TILE), Math.floor(w.z / TILE))
        if (b) { audio.play('build'); buildMode = null }
      }
      dragStart = null; return
    }
    if (abilityMode) {
      const hero = selection.find((e) => e.isHero)
      const w = renderer.screenToWorld(ev.clientX, ev.clientY)
      if (hero && w) sim.castAbility(hero, abilityMode, w.x, w.z)
      abilityMode = null; dragStart = null; return
    }
    const picked = renderer.pickEntity(ev.clientX, ev.clientY)
    if (picked) select(ev.shiftKey ? [...selection, picked] : [picked])
    else if (!ev.shiftKey) select([])
  } else {
    // drag-box: select units whose screen projection falls in the rect
    const rect = { x1: Math.min(dragStart.x, ev.clientX), y1: Math.min(dragStart.y, ev.clientY), x2: Math.max(dragStart.x, ev.clientX), y2: Math.max(dragStart.y, ev.clientY) }
    const units = sim.entities.filter((e) => e.kind === 'unit' && e.faction === sim!.playerFaction && e.hp > 0)
    const inBox: Entity[] = []
    for (const u of units) {
      const p = projectToScreen(u.x, u.z)
      if (p && p.x >= rect.x1 && p.x <= rect.x2 && p.y >= rect.y1 && p.y <= rect.y2) inBox.push(u)
    }
    const pf = sim.playerFaction
    const combat = inBox.filter((u) => factionById(pf).units.find((d) => d.id === u.defId)?.kind !== 'worker')
    select(ev.shiftKey ? [...selection, ...(combat.length ? combat : inBox)] : (combat.length ? combat : inBox))
  }
  dragStart = null
})
function projectToScreen(x: number, z: number): { x: number; y: number } | null {
  if (!renderer) return null
  return renderer.worldToScreen(x, z)
}

/** Dense showcase town around the player base (screenshot / demo mode). */
function spawnTown(sim: Simulation, cfg: GameConfig, spots: Record<string, [number, number]>): void {
  const f = factionById(cfg.faction)
  const [bx, bz] = spots[cfg.faction]
  sim.resources[cfg.faction].aetherium = 3000
  sim.resources[cfg.faction].timber = 3000
  const byKind = (kind: string): string => f.buildings.find((b) => b.kind === kind)?.id ?? 'hq'
  const builds: [string, number, number][] = [
    [byKind('supply'), bx + 8, bz], [byKind('supply'), bx + 8, bz + 3],
    [byKind('supply'), bx + 5, bz + 5], [byKind('supply'), bx + 2, bz + 5],
    [byKind('supply'), bx - 3, bz + 3], [byKind('supply'), bx - 3, bz + 6],
    [byKind('barracks'), bx + 8, bz - 3], [byKind('barracks'), bx + 11, bz + 3],
    [byKind('barracks'), bx + 13, bz + 8],
    [byKind('factory'), bx + 11, bz - 3],
    [byKind('turret'), bx + 5, bz - 3], [byKind('turret'), bx + 13, bz],
    [byKind('turret'), bx + 2, bz - 3],
    [byKind('upgrade'), bx + 13, bz + 5],
  ]
  for (const [defId, tx, tz] of builds) {
    try {
      const def = f.buildings.find((b) => b.id === defId)!
      let blocked = false
      for (let dz = 0; dz < def.footprint; dz++) for (let dx = 0; dx < def.footprint; dx++) {
        if (sim.isBlocked(tx + dx, tz + dz)) blocked = true
      }
      if (!blocked) sim.addBuilding(defId, cfg.faction, tx, tz, true)
    } catch { /* blocked / unknown def — skip, town stays dense anyway */ }
  }
  // 32 units in formation north of the base (clear of the wall runs at
  // bz-1..bz-7 / bz+8 and the buildings)
  const combat = f.units.filter((u) => u.kind !== 'worker')
  const worker = f.units[0]
  for (let i = 0; i < 32; i++) {
    const def = i < 8 ? worker : combat[i % combat.length]
    sim.addUnit(def.id, cfg.faction, bx + 1 + (i % 8), bz - 10 - Math.floor(i / 8))
  }
  // enemy base gets a little extra density too
  for (const ef of sim.enemies) {
    const [ex, ez] = spots[ef]
    const ef2 = factionById(ef)
    const sup = ef2.buildings.find((b) => b.kind === 'supply')?.id
    const tur = ef2.buildings.find((b) => b.kind === 'turret')?.id
    try { if (sup) sim.addBuilding(sup, ef, ex + 8, ez, true) } catch { /* skip */ }
    try { if (tur) sim.addBuilding(tur, ef, ex + 5, ez - 3, true) } catch { /* skip */ }
  }
}

window.addEventListener('contextmenu', (ev) => {
  ev.preventDefault()
  if (!sim || !renderer) return
  const w = renderer.screenToWorld(ev.clientX, ev.clientY)
  if (!w) return
  if (abilityMode) { const hero = selection.find((e) => e.isHero); if (hero) sim.castAbility(hero, abilityMode, w.x, w.z); abilityMode = null; return }
  const picked = renderer.pickEntity(ev.clientX, ev.clientY)
  const building = selection.find((e) => e.kind === 'building')
  if (building && !picked) { building.rallyX = w.x; building.rallyZ = w.z; hud?.alert('Rally point set.'); return }
  const units = selectedUnits()
  if (!units.length) return
  if (picked && picked.faction !== sim.playerFaction && picked.faction !== 'neutral') {
    sim.orderAttack(units, picked)
    audio.bark('Attack!')
  } else if (picked && picked.kind === 'node') {
    sim.orderGather(units, picked)
  } else if (picked && picked.kind === 'sanctum') {
    // capture sanctum by moving adjacent
    sim.orderMove(units, picked.x, picked.z)
    const s = picked; setTimeout(() => {
      if (units[0] && Math.hypot(units[0].x - s.x, units[0].z - s.z) < 6 && s.faction === 'neutral') {
        s.faction = sim!.playerFaction; sim!.sanctumsCaptured++; sim!.setObjective('sanctum', sim!.sanctumsCaptured)
        hud?.alert('Relic Sanctum captured! +Aetherium trickle.')
        audio.play('coin')
      }
    }, 4000)
  } else {
    if (attackMoveMode) { sim.orderMove(units, w.x, w.z, true); attackMoveMode = false }
    else sim.orderMove(units, w.x, w.z)
  }
})
window.addEventListener('keydown', (ev) => {
  if (!sim || !renderer) return
  const s = sim
  keys.add(ev.key.toLowerCase())
  if (ev.key === 'F10') { ev.preventDefault(); s.paused = !s.paused; hud?.alert(s.paused ? 'Paused — F10 to resume' : 'Resumed') }
  if (ev.key === ' ') { ev.preventDefault(); if (lastAlert) renderer.jumpTo(lastAlert.x, lastAlert.z); else { const hq = s.entities.find((e) => e.kind === 'building' && e.defId === 'hq' && e.faction === s.playerFaction); if (hq) renderer.jumpTo(hq.x, hq.z) } }
  if (ev.key.toLowerCase() === 'a') { attackMoveMode = true }
  if (ev.key.toLowerCase() === 's') handleCommand('stop')
  if (ev.key.toLowerCase() === 'h') handleCommand('hold')
  if (ev.key.toLowerCase() === 'b') handleCommand('build')
  if (ev.key === 'Escape') { buildMode = null; abilityMode = null; select([]) }
  if (ev.key.toLowerCase() === 'q' || ev.key.toLowerCase() === 'w' || ev.key.toLowerCase() === 'e') {
    const hero = selection.find((e) => e.isHero)
    if (hero) {
      const f = factionById(s.playerFaction)
      const ab = f.hero.abilities.find((a) => a.key.toLowerCase() === ev.key.toLowerCase())
      if (ab) { abilityMode = ab.id; hud?.alert(`${ab.name} ready — click a target.`) }
    }
  }
  if (ev.ctrlKey && /^[1-9]$/.test(ev.key)) {
    controlGroups.set(Number(ev.key), selection.map((e) => e.id))
    hud?.alert(`Control group ${ev.key} assigned.`)
  } else if (/^[1-9]$/.test(ev.key) && !ev.ctrlKey) {
    const ids = controlGroups.get(Number(ev.key))
    if (ids) {
      const ents = sim.entities.filter((e) => ids.includes(e.id) && e.hp > 0)
      select(ents)
      if (ents[0]) renderer.jumpTo(ents[0].x, ents[0].z)
    }
  }
})
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()))

// ---- main loop ----
function frame(now: number): void {
  requestAnimationFrame(frame)
  const rawDt = (now - lastFrame) / 1000
  lastFrame = now
  const dt = Math.min(0.12, rawDt)
  fpsAcc += 1 / Math.max(rawDt, 0.001); fpsN++
  if (sim && renderer && hud && gameReady) {
    // camera keys (arrows only — WASD letters are hotkeys: A attack-move, S stop, etc.)
    const panSpeed = 30 * dt * (keys.has('shift') ? 2 : 1)
    if (keys.has('arrowup')) renderer.pan(0, -panSpeed)
    if (keys.has('arrowdown')) renderer.pan(0, panSpeed)
    if (keys.has('arrowleft')) renderer.pan(-panSpeed, 0)
    if (keys.has('arrowright')) renderer.pan(panSpeed, 0)
    // edge pan
    // (pointer position tracked via mousemove below)
    sim.update(dt)
    for (const ai of ais) ai.update(dt)
    // survival augment modal
    if (sim.pendingAugment) {
      sim.pendingAugment = false
      sim.paused = true
      const opts = [...AUGMENTS].sort(() => Math.random() - 0.5).slice(0, 3)
      hud.showAugments(opts, (i) => {
        sim!.augments.push(opts[i].apply); sim!.paused = false
        hud.alert(`Augment chosen: ${opts[i].name}`)
      })
    }
    // combat audio state
    const inCombat = sim.entities.some((e) => e.kind === 'unit' && e.state === 'attack' && e.faction === sim!.playerFaction)
    audio.setBattle(inCombat)
    renderer.sync(dt)
    renderer.render()
    // HUD update (time-based ~8Hz, so it still updates on slow hardware)
    if (now - lastHud > 120) {
      lastHud = now
      hud.update({
        res: sim.getPlayerResources(), tier: sim.tiers[sim.playerFaction], time: sim.time,
        wave: sim.cfg.mode === 'survival' ? sim.wave : 0,
        objectives: sim.objectives, selection, faction: sim.playerFaction, speed: sim.speed,
        storm: sim.storm.active, kills: sim.killsByPlayer,
      }, sim, (cmd, payload) => handleCommand(cmd, payload))
    }
    if (fpsN % 60 === 0) renderer.fps = Math.round(fpsAcc / fpsN); fpsAcc = 0; fpsN = 0
  }
}
window.addEventListener('wheel', (ev) => {
  if (!renderer) return
  renderer.setZoom(renderer.zoom * (ev.deltaY > 0 ? 0.9 : 1.1))
}, { passive: true })
window.addEventListener('mousemove', (ev) => {
  if (!renderer || !sim) return
  const edge = 24
  if (ev.clientX < edge) renderer.pan(-0.6, 0)
  if (ev.clientX > window.innerWidth - edge) renderer.pan(0.6, 0)
  if (ev.clientY < edge) renderer.pan(0, -0.6)
  if (ev.clientY > window.innerHeight - edge) renderer.pan(0, 0.6)
})
// expose for debugging / automated checks
;(window as unknown as { __aetherfall: unknown }).__aetherfall = {
  get sim() { return sim }, get renderer() { return renderer },
  start: (cfg: GameConfig) => startGame(cfg),
  version: { pixi: '8.23.0', rapier: '0.21.0', howler: '2.2.4' },
}
requestAnimationFrame(frame)
// auto-start a skirmish demo if ?demo=1 or ?town=1 (used by automated screenshot checks)
const params = new URLSearchParams(location.search)
if (params.get('demo') === '1' || params.get('town') === '1') {
  const mission = MISSIONS[0]
  startGame({ mode: 'skirmish', faction: 'vanguard', biome: 'sakura', difficulty: 'normal', skirmish: { faction: 'vanguard', enemyFaction: 'syndicate', biome: 'sakura', difficulty: 'normal', teams: '1v1', startRes: 'standard', sandbox: false } })
  void mission
}
