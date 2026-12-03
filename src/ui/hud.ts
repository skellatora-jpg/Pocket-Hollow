import { FACTIONS, factionById, AUGMENTS } from '../data/factions'
import { MISSIONS } from '../campaign/campaign'
import type { Difficulty, Entity, FactionId, GameConfig, GameMode, MissionDef, SkirmishConfig } from '../types/game'
import { GRID, TILE } from '../engine/simulation'

export interface HudCallbacks {
  onStartGame(cfg: GameConfig): void
  onSelectFaction(id: FactionId): void
  onCommand(cmd: string, payload?: unknown): void
  onMinimapClick(x: number, z: number): void
  onAudioChange(kind: string, v: number | boolean): void
  onQuitToMenu(): void
}
export interface HudState {
  res: { aetherium: number; timber: number; supplyUsed: number; supplyMax: number }
  tier: number; time: number; wave: number; objectives: { text: string; progress: number; target: number; done: boolean }[]
  selection: Entity[]; faction: FactionId; speed: number; storm: boolean; kills: number
}

const css = `
#hud{position:absolute;inset:0;pointer-events:none;font-family:'Segoe UI',system-ui,sans-serif;color:#f0e8d8;z-index:5}
#topbar{position:absolute;top:0;left:0;right:0;height:44px;display:flex;align-items:center;gap:14px;padding:0 14px;background:linear-gradient(180deg,rgba(12,8,28,.92),rgba(12,8,28,.75));border-bottom:2px solid #d8a928;pointer-events:auto}
#topbar .res{font-weight:700;font-size:15px;white-space:nowrap}
#topbar .res b{color:#ffd75e}
#topbar .res .cy{color:#37e0d8}
#topbar .pill{background:#2a2140;border:1px solid #6a5a9a;border-radius:12px;padding:2px 10px;font-size:12px}
#topbar button{background:#2a2140;color:#f0e8d8;border:1px solid #6a5a9a;border-radius:6px;padding:4px 10px;cursor:pointer}
#topbar button:hover{background:#3a2f5a}
#minimapWrap{position:absolute;left:10px;bottom:10px;width:190px;height:190px;border:2px solid #d8a928;border-radius:6px;overflow:hidden;background:#0d0a1a;pointer-events:auto;box-shadow:0 4px 18px rgba(0,0,0,.5)}
#minimap{width:100%;height:100%;display:block;cursor:crosshair}
#selPanel{position:absolute;left:210px;bottom:10px;width:300px;min-height:110px;background:linear-gradient(180deg,rgba(16,12,34,.94),rgba(16,12,34,.85));border:2px solid #6a5a9a;border-radius:8px;padding:10px;pointer-events:auto;font-size:13px}
#selPanel h3{margin:0 0 4px;font-size:15px;color:#ffd75e}
.bar{height:10px;background:#241d3a;border-radius:5px;overflow:hidden;margin:4px 0}
.bar>i{display:block;height:100%;background:#5ec85e}
.bar.mana>i{background:#4a9eff}
.bar.xp>i{background:#c65a8a}
#cmdCard{position:absolute;right:10px;bottom:10px;width:250px;background:linear-gradient(180deg,rgba(16,12,34,.94),rgba(16,12,34,.85));border:2px solid #6a5a9a;border-radius:8px;padding:8px;pointer-events:auto}
#cmdCard .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.cmdBtn{position:relative;background:#2a2140;border:1px solid #8a7ab8;border-radius:6px;color:#f0e8d8;min-height:52px;cursor:pointer;font-size:11px;padding:4px 2px;text-align:center}
.cmdBtn:hover:not(:disabled){background:#3a2f5a;border-color:#ffd75e}
.cmdBtn:disabled{opacity:.45;cursor:not-allowed}
.cmdBtn .cost{color:#37e0d8;font-size:10px;display:block}
.cmdBtn .key{position:absolute;top:2px;right:4px;font-size:9px;color:#ffd75e;font-weight:700}
#alerts{position:absolute;top:54px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}
.alert{background:rgba(20,10,10,.9);border:1px solid #e05a5a;color:#ffd0d0;padding:6px 14px;border-radius:6px;font-weight:700;animation:fadein .3s}
@keyframes fadein{from{opacity:0}to{opacity:1}}
#menu{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;background:radial-gradient(ellipse at 50% 30%,rgba(120,60,160,.45),rgba(10,6,24,.96) 70%);pointer-events:auto;z-index:10;text-align:center;padding:20px;overflow-y:auto}
#menu h1{font-size:52px;margin:auto 0 0;background:linear-gradient(180deg,#fff6c8,#ffd75e 45%,#c65a8a);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 0 40px rgba(255,150,200,.35);letter-spacing:2px}
#menu h2{color:#9ec7ff;font-weight:400;margin:6px 0 18px}
#menu .btns{display:flex;flex-direction:column;gap:10px;width:320px}
#menu button.big{background:linear-gradient(180deg,#3a2f5a,#241d3a);color:#fff;border:2px solid #d8a928;border-radius:10px;padding:12px;font-size:17px;cursor:pointer;font-weight:700}
#menu button.big:hover{background:linear-gradient(180deg,#4a3a72,#2e2450);transform:translateY(-1px)}
#menu .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}
#menu .chip{background:#1c1430;border:1px solid #6a5a9a;color:#d8c8ff;border-radius:14px;padding:5px 12px;cursor:pointer;font-size:13px}
#menu .chip.sel{background:#d8a928;color:#14121d;border-color:#ffd75e;font-weight:700}
#menu .panel{background:rgba(16,12,34,.9);border:1px solid #6a5a9a;border-radius:10px;padding:14px;margin-top:12px;width:520px;max-width:92vw;text-align:left;font-size:14px;line-height:1.5}
#menu select{background:#2a2140;color:#fff;border:1px solid #6a5a9a;border-radius:6px;padding:6px;margin:2px}
#dialogue{position:absolute;left:50%;bottom:220px;transform:translateX(-50%);width:640px;max-width:92vw;background:rgba(10,6,24,.92);border:2px solid #c65a8a;border-radius:10px;padding:14px 18px;pointer-events:auto;z-index:8}
#dialogue .who{color:#ff9ec7;font-weight:700;margin-bottom:4px}
#dialogue .txt{font-size:16px;line-height:1.5;min-height:48px}
#dialogue button{margin-top:8px;background:#c65a8a;color:#fff;border:none;border-radius:6px;padding:6px 16px;cursor:pointer;font-weight:700}
#modal{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,2,14,.7);pointer-events:auto;z-index:12}
#modal .box{background:#1c1430;border:2px solid #d8a928;border-radius:12px;padding:20px;width:560px;max-width:92vw;text-align:center}
#modal .cards{display:flex;gap:10px;margin-top:14px}
#modal .card{flex:1;background:#2a2140;border:1px solid #8a7ab8;border-radius:8px;padding:12px;cursor:pointer}
#modal .card:hover{border-color:#ffd75e;background:#3a2f5a}
#tooltip{position:absolute;pointer-events:none;background:#14121d;border:1px solid #ffd75e;color:#f0e8d8;padding:8px 10px;border-radius:6px;font-size:12px;max-width:260px;z-index:20;display:none}
#stackNote{font-size:12px;color:#9ec7ff;margin-top:10px;margin-bottom:auto;line-height:1.5}
@media (max-width:900px){ #selPanel{left:10px;bottom:210px;width:220px} #minimapWrap{width:130px;height:130px} #cmdCard{width:200px} #menu h1{font-size:34px} }
`

export class HUD {
  root: HTMLElement
  cb: HudCallbacks
  private topbar!: HTMLElement
  private minimap!: HTMLCanvasElement
  private selPanel!: HTMLElement
  private cmdCard!: HTMLElement
  private alerts!: HTMLElement
  private menu!: HTMLElement
  private gamePanels: HTMLElement[] = []
  private dialogue!: HTMLElement
  private modal!: HTMLElement
  private tooltip!: HTMLElement
  private menuFaction: FactionId = 'vanguard'
  private menuBiome = 'sakura'
  private menuDifficulty: Difficulty = 'normal'
  private menuMode: GameMode = 'skirmish'
  private menuMission = 1
  private dialogLines: { speaker: string; color: string; text: string }[] = []
  private dialogIdx = 0
  private dialogTimer: ReturnType<typeof setInterval> | null = null
  onDialogueDone: (() => void) | null = null

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root; this.cb = cb
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style)
    this.build()
  }
  private el(tag: string, id: string, html = ''): HTMLElement {
    const e = document.createElement(tag); e.id = id; e.innerHTML = html; return e
  }
  private build(): void {
    const hud = this.el('div', 'hud')
    this.topbar = this.el('div', 'topbar'); hud.appendChild(this.topbar)
    this.alerts = this.el('div', 'alerts'); hud.appendChild(this.alerts)
    const mm = this.el('div', 'minimapWrap'); this.minimap = document.createElement('canvas'); this.minimap.id = 'minimap'; this.minimap.width = 190; this.minimap.height = 190; mm.appendChild(this.minimap); hud.appendChild(mm)
    this.minimap.addEventListener('click', (ev) => {
      const r = this.minimap.getBoundingClientRect()
      const x = ((ev.clientX - r.left) / r.width) * GRID * TILE
      const z = ((ev.clientY - r.top) / r.height) * GRID * TILE
      this.cb.onMinimapClick(x, z)
    })
    this.selPanel = this.el('div', 'selPanel', '<h3>No selection</h3><div>Drag to select units. Right-click to order.</div>'); hud.appendChild(this.selPanel)
    this.cmdCard = this.el('div', 'cmdCard', '<div class="grid"></div>'); hud.appendChild(this.cmdCard)
    this.gamePanels = [this.topbar, mm, this.selPanel, this.cmdCard]
    this.dialogue = this.el('div', 'dialogue'); this.dialogue.style.display = 'none'; hud.appendChild(this.dialogue)
    this.modal = this.el('div', 'modal'); this.modal.style.display = 'none'; hud.appendChild(this.modal)
    this.tooltip = this.el('div', 'tooltip'); hud.appendChild(this.tooltip)
    this.menu = this.el('div', 'menu'); hud.appendChild(this.menu)
    this.root.appendChild(hud)
    this.showMenu()
  }
  showMenu(): void {
    this.setGameHudVisible(false)
    this.menu.style.display = 'flex'
    this.menu.innerHTML = `
      <h1>AETHERFALL</h1>
      <h2>SHATTERED MERIDIAN — an anime-styled Age of Empires II RTS</h2>
      <div class="btns">
        <button class="big" data-mode="campaign">▶ Story Campaign — 5 Missions</button>
        <button class="big" data-mode="skirmish">⚔ Skirmish vs AI</button>
        <button class="big" data-mode="survival">🛡 Endless Survival</button>
        <button class="big" data-mode="howto">📖 How to Play</button>
        <button class="big" data-mode="audio">🔊 Audio Settings</button>
      </div>
      <div class="row" id="factionRow">${FACTIONS.map((f) => `<span class="chip ${f.id === this.menuFaction ? 'sel' : ''}" data-f="${f.id}">${f.name}</span>`).join('')}</div>
      <div class="row">
        <select id="biomeSel">${['sakura', 'wastes', 'ruins', 'caldera'].map((b) => `<option value="${b}" ${b === this.menuBiome ? 'selected' : ''}>${b[0].toUpperCase() + b.slice(1)}</option>`).join('')}</select>
        <select id="diffSel">${['easy', 'normal', 'hard'].map((d) => `<option value="${d}" ${d === this.menuDifficulty ? 'selected' : ''}>${d[0].toUpperCase() + d.slice(1)} AI</option>`).join('')}</select>
        <select id="missionSel">${MISSIONS.map((m) => `<option value="${m.id}" ${m.id === this.menuMission ? 'selected' : ''}>Mission ${m.id}: ${m.name}</option>`).join('')}</select>
      </div>
      <div class="panel" id="menuPanel">Pick a faction, then choose a mode. Solar Vanguard: armoured paladins &amp; siege. Whispering Shrine: fast skirmishers &amp; spirit magic. Iron Syndicate: swarms, flamethrowers &amp; overdrive.</div>
      <div id="stackNote">Real stack: Three.js 0.186.1 (module) · Rapier 2D-compat 0.21.0 · Howler.js 2.2.4 · Vite 7 + TypeScript.<br>Models: detailed procedural multi-part models with painted textures &amp; cel shading (external KayKit/Quaternius GLB downloads were unavailable — Poly Pizza needs an API key, Quaternius/itch offer no direct download; see CREDITS.md). Voice lines: device speech synthesis — no free recorded hero-voice pack exists.</div>
    `
    this.menu.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => this.onMenuMode((b as HTMLElement).dataset.mode!)))
    this.menu.querySelectorAll('[data-f]').forEach((c) => c.addEventListener('click', () => {
      this.menuFaction = c.getAttribute('data-f') as FactionId
      this.cb.onSelectFaction(this.menuFaction)
      this.showMenu()
    }))
    const bs = this.menu.querySelector('#biomeSel') as HTMLSelectElement
    bs?.addEventListener('change', () => { this.menuBiome = bs.value as never; })
    const ds = this.menu.querySelector('#diffSel') as HTMLSelectElement
    ds?.addEventListener('change', () => { this.menuDifficulty = ds.value as Difficulty })
    const ms = this.menu.querySelector('#missionSel') as HTMLSelectElement
    ms?.addEventListener('change', () => { this.menuMission = Number(ms.value) })
  }
  private onMenuMode(mode: string): void {
    if (mode === 'howto') {
      const p = this.menu.querySelector('#menuPanel')!
      p.innerHTML = `<b>Controls</b><br>Left-click select · Drag-box multi-select · Double-click selects same type · Right-click: move / attack / gather · <b>A</b> attack-move · <b>S</b> stop · <b>H</b> hold · <b>Q/W/E</b> hero abilities · <b>B</b> build · <b>Ctrl+1–9</b> control groups · <b>Space</b> jump to alert · <b>F10</b> pause · WASD / edge-scroll pan · Wheel zoom · Minimap click to move camera.<br><br><b>Economy</b><br>Workers harvest Aetherium crystals (cyan) and Timber (trees) / Alloy (wreckage) and return them to your HQ. Supply buildings raise your army cap. Advance tiers at your upgrade building.`
      return
    }
    if (mode === 'audio') {
      const p = this.menu.querySelector('#menuPanel')!
      p.innerHTML = `<b>Audio Settings</b><br>
        Master <input type="range" id="volMaster" min="0" max="1" step="0.05" value="0.8"> ·
        SFX <input type="range" id="volSfx" min="0" max="1" step="0.05" value="0.8"> ·
        Music <input type="range" id="volMusic" min="0" max="1" step="0.05" value="0.5"><br>
        <label><input type="checkbox" id="chkMute"> Mute</label> ·
        <label><input type="checkbox" id="chkVoice" checked> Hero voice barks (device speech synthesis)</label>
        <div style="margin-top:8px;font-size:12px;color:#9ec7ff">Build &amp; Stack: Three.js 0.186.1 · Rapier 2D-compat 0.21.0 · Howler 2.2.4 · Vite 7 / TypeScript. Music: two adaptive loops (calm / battle) via Howler. SFX: 14 synthesised WAVs via Howler.</div>`
      const bind = (id: string, kind: string) => {
        const el = p.querySelector('#' + id) as HTMLInputElement | null
        el?.addEventListener('input', () => this.cb.onAudioChange(kind, kind === 'mute' || kind === 'voice' ? el.checked : Number(el.value)))
        el?.addEventListener('change', () => this.cb.onAudioChange(kind, kind === 'mute' || kind === 'voice' ? el.checked : Number(el.value)))
      }
      bind('volMaster', 'master'); bind('volSfx', 'sfx'); bind('volMusic', 'music'); bind('chkMute', 'mute'); bind('chkVoice', 'voice')
      return
    }
    const mission = MISSIONS.find((m) => m.id === this.menuMission)!
    const cfg: GameConfig = mode === 'campaign'
      ? { mode: 'campaign', faction: this.menuFaction, biome: mission.biome, difficulty: this.menuDifficulty, mission }
      : mode === 'survival'
        ? { mode: 'survival', faction: this.menuFaction, biome: this.menuBiome as never, difficulty: this.menuDifficulty }
        : { mode: 'skirmish', faction: this.menuFaction, biome: this.menuBiome as never, difficulty: this.menuDifficulty, skirmish: { faction: this.menuFaction, enemyFaction: this.menuFaction === 'vanguard' ? 'syndicate' : 'vanguard', biome: this.menuBiome as never, difficulty: this.menuDifficulty, teams: '1v1', startRes: 'standard', sandbox: false } as SkirmishConfig }
    this.menu.style.display = 'none'
    this.cb.onStartGame(cfg)
  }
  hideMenu(): void { this.menu.style.display = 'none'; for (const p of this.gamePanels) p.style.display = '' }
  private setGameHudVisible(v: boolean): void { for (const p of this.gamePanels) p.style.display = v ? '' : 'none' }
  alert(msg: string): void {
    const d = document.createElement('div'); d.className = 'alert'; d.textContent = msg
    this.alerts.appendChild(d)
    setTimeout(() => d.remove(), 4200)
  }
  showDialogue(lines: { speaker: string; color: string; text: string }[], onDone: () => void): void {
    this.dialogLines = lines; this.dialogIdx = 0; this.onDialogueDone = onDone
    this.dialogue.style.display = 'block'
    this.nextDialogue()
  }
  private nextDialogue(): void {
    if (this.dialogIdx >= this.dialogLines.length) { this.dialogue.style.display = 'none'; this.onDialogueDone?.(); return }
    const line = this.dialogLines[this.dialogIdx]
    this.dialogue.innerHTML = `<div class="who" style="color:${line.color}">${line.speaker}</div><div class="txt"></div><button>Continue ▸</button>`
    const txt = this.dialogue.querySelector('.txt')!
    let i = 0
    if (this.dialogTimer) clearInterval(this.dialogTimer)
    this.dialogTimer = setInterval(() => {
      txt.textContent = line.text.slice(0, ++i)
      if (i >= line.text.length && this.dialogTimer) clearInterval(this.dialogTimer)
    }, 18)
    this.dialogue.querySelector('button')!.addEventListener('click', () => {
      if (this.dialogTimer) clearInterval(this.dialogTimer)
      if (txt.textContent !== line.text) { txt.textContent = line.text; return }
      this.dialogIdx++; this.nextDialogue()
    })
  }
  showAugments(options: { name: string; desc: string }[], onPick: (i: number) => void): void {
    this.modal.style.display = 'flex'
    this.modal.innerHTML = `<div class="box"><h2 style="margin:0;color:#ffd75e">Choose an Augment</h2><p>Every 3 waves, pick one global upgrade.</p><div class="cards">${options.map((o, i) => `<div class="card" data-i="${i}"><b>${o.name}</b><br><span style="font-size:13px">${o.desc}</span></div>`).join('')}</div></div>`
    this.modal.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => { this.modal.style.display = 'none'; onPick(Number((c as HTMLElement).dataset.i)) }))
  }
  showEnd(won: boolean, stats: { killed: number; lost: number; trained: number; harvested: number }, onAgain: () => void, onMenu: () => void): void {
    this.modal.style.display = 'flex'
    this.modal.innerHTML = `<div class="box"><h2 style="margin:0;color:${won ? '#5ec85e' : '#e05a5a'}">${won ? '★ VICTORY ★' : 'DEFEAT'}</h2>
      <p>Units trained: ${stats.trained} · Enemies killed: ${stats.killed} · Units lost: ${stats.lost} · Resources harvested: ${stats.harvested}</p>
      <button id="againBtn" style="background:#d8a928;border:none;border-radius:8px;padding:10px 22px;font-weight:700;cursor:pointer;margin-right:8px">Play Again</button>
      <button id="menuBtn" style="background:#2a2140;color:#fff;border:1px solid #8a7ab8;border-radius:8px;padding:10px 22px;cursor:pointer">Main Menu</button></div>`
    this.modal.querySelector('#againBtn')!.addEventListener('click', () => { this.modal.style.display = 'none'; onAgain() })
    this.modal.querySelector('#menuBtn')!.addEventListener('click', () => { this.modal.style.display = 'none'; onMenu() })
  }
  update(s: HudState, sim: import('../engine/simulation').Simulation, onCmd: (cmd: string, payload?: unknown) => void): void {
    const r = s.res
    this.topbar.innerHTML = `
      <span class="res"><span class="cy">◆</span> <b>${Math.floor(r.aetherium)}</b> Aetherium</span>
      <span class="res">🌲 <b>${Math.floor(r.timber)}</b> Timber/Alloy</span>
      <span class="res">⚑ <b>${r.supplyUsed}/${r.supplyMax}</b> Supply</span>
      <span class="pill">Age ${s.tier} ${s.tier === 1 ? 'Outpost' : s.tier === 2 ? 'Citadel' : 'Ascendant'}</span>
      <span class="pill">⏱ ${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}</span>
      ${s.storm ? '<span class="pill" style="border-color:#37e0d8;color:#37e0d8">⛈ Aether Storm!</span>' : ''}
      ${s.wave ? `<span class="pill">Wave ${s.wave}</span>` : ''}
      <span style="flex:1"></span>
      <button data-a="speed">${s.speed}× Speed</button>
      <button data-a="mute">🔊 Sound</button>
      <button data-a="menu">Menu</button>`
    this.topbar.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = (b as HTMLElement).dataset.a!
      if (a === 'speed') onCmd('speed')
      if (a === 'mute') onCmd('mute')
      if (a === 'menu') onCmd('menu')
    }))
    // objectives
    const objHtml = s.objectives.map((o) => `<div style="color:${o.done ? '#5ec85e' : '#f0e8d8'}">${o.done ? '✓' : '○'} ${o.text} ${o.target > 1 ? `(${o.progress}/${o.target})` : ''}</div>`).join('')
    // selection panel
    if (!s.selection.length) {
      this.selPanel.innerHTML = `<h3>No selection</h3><div>Drag to select units. Right-click to order.</div><div style="margin-top:6px">${objHtml}</div>`
    } else if (s.selection.length === 1) {
      const e = s.selection[0]
      const f = factionById(e.faction === 'neutral' ? 'vanguard' : e.faction)
      const def = e.kind === 'unit' ? (e.isHero ? null : f.units.find((u) => u.id === e.defId)) : f.buildings.find((b) => b.id === e.defId)
      const name = e.isHero ? (e.name ?? 'Hero') : def?.name ?? e.defId
      const hpFrac = e.hp / e.maxHp
      this.selPanel.innerHTML = `<h3>${name} ${e.isHero ? `— Lv.${e.level ?? 1}` : ''}</h3>
        <div>HP</div><div class="bar"><i style="width:${hpFrac * 100}%"></i></div>
        ${e.isHero ? `<div>Mana</div><div class="bar mana"><i style="width:${((e.mana ?? 0) / (e.maxMana ?? 100)) * 100}%"></i></div><div>XP</div><div class="bar xp"><i style="width:${((e.xp ?? 0) / ((e.level ?? 1) * 100)) * 100}%"></i></div>` : ''}
        <div>${def?.desc ?? ''}</div>
        ${e.kind === 'building' && e.buildProgress !== undefined && e.buildTotal && e.buildProgress < e.buildTotal ? `<div>Constructing… ${Math.floor((e.buildProgress / e.buildTotal) * 100)}%</div>` : ''}
        ${e.kills ? `<div>Kills: ${e.kills}</div>` : ''}
        <div style="margin-top:6px">${objHtml}</div>`
    } else {
      this.selPanel.innerHTML = `<h3>${s.selection.length} units selected</h3><div style="display:flex;flex-wrap:wrap;gap:4px">${s.selection.slice(0, 24).map((e) => `<span style="background:#2a2140;border:1px solid #8a7ab8;border-radius:4px;padding:2px 6px;font-size:11px">${e.isHero ? e.name : e.defId} ${Math.ceil(e.hp)}/${e.maxHp}</span>`).join('')}</div><div style="margin-top:6px">${objHtml}</div>`
    }
    // command card
    const grid = this.cmdCard.querySelector('.grid')!
    grid.innerHTML = ''
    const sel = s.selection[0]
    const cmds = this.commandsFor(sel, sim, s)
    for (const c of cmds) {
      const b = document.createElement('button')
      b.className = 'cmdBtn'; b.disabled = !!c.disabled
      b.innerHTML = `<span class="key">${c.key}</span>${c.label}${c.cost ? `<span class="cost">${c.cost}</span>` : ''}`
      b.addEventListener('click', () => onCmd(c.id, c.payload))
      b.addEventListener('mouseenter', (ev) => this.showTip(ev, c.tip))
      b.addEventListener('mouseleave', () => { this.tooltip.style.display = 'none' })
      grid.appendChild(b)
    }
    this.drawMinimap(sim)
  }
  private commandsFor(sel: Entity | undefined, sim: import('../engine/simulation').Simulation, s: HudState): { id: string; label: string; key: string; cost?: string; tip: string; disabled?: boolean; payload?: unknown }[] {
    const cmds: { id: string; label: string; key: string; cost?: string; tip: string; disabled?: boolean; payload?: unknown }[] = [
      { id: 'build', label: '🏗 Build', key: 'B', tip: 'Open the build menu (B).' },
      { id: 'attackmove', label: '⚔ Attack-Move', key: 'A', tip: 'Attack-move: engage anything on the way (A).' },
      { id: 'stop', label: '✋ Stop', key: 'S', tip: 'Stop all orders (S).' },
      { id: 'hold', label: '🛡 Hold', key: 'H', tip: 'Hold position (H).' },
    ]
    if (!sel) return cmds
    const f = factionById(sel.faction === 'neutral' ? 'vanguard' : sel.faction)
    if (sel.isHero) {
      for (const ab of f.hero.abilities) {
        cmds.push({ id: 'ability', label: `✦ ${ab.name}`, key: ab.key, tip: `${ab.desc} — Mana ${ab.manaCost}, cooldown ${ab.cooldown}s.`, payload: ab.id, disabled: (sel.mana ?? 0) < ab.manaCost })
      }
    }
    if (sel.kind === 'building') {
      const def = f.buildings.find((b) => b.id === sel.defId)
      for (const uid of def?.trains ?? []) {
        const u = f.units.find((x) => x.id === uid)!
        cmds.push({ id: 'train', label: `＋ ${u.name}`, key: u.hotkey, cost: `◆${u.cost.aetherium} 🌲${u.cost.timber}`, tip: `${u.desc} — ${u.hp} HP, ${u.damage} dmg.`, payload: uid })
      }
      if (def?.kind === 'upgrade') {
        for (const r of f.researches.slice(0, 3)) {
          cmds.push({ id: 'research', label: `📜 ${r.name}`, key: '', cost: `◆${r.cost.aetherium} 🌲${r.cost.timber}`, tip: r.desc, payload: r.id, disabled: sim.research[sel.faction as FactionId].has(r.id) })
        }
        cmds.push({ id: 'tier', label: '⬆ Advance Age', key: '', cost: `◆${s.tier === 1 ? 200 : 400} 🌲${s.tier === 1 ? 200 : 400}`, tip: 'Advance to the next Age.', payload: null, disabled: s.tier >= 3 })
      }
      cmds.push({ id: 'rally', label: '📍 Rally', key: '', tip: 'Set rally point (right-click with building selected).' })
    }
    if (sel.kind === 'unit' && !sel.isHero) {
      const def = f.units.find((u) => u.id === sel.defId)
      cmds.push({ id: 'gather', label: '⛏ Gather', key: '', tip: 'Send to the nearest resource node.' })
      void def
    }
    return cmds.slice(0, 12)
  }
  private showTip(ev: MouseEvent, text: string): void {
    this.tooltip.style.display = 'block'; this.tooltip.textContent = text
    this.tooltip.style.left = Math.min(window.innerWidth - 270, ev.clientX + 12) + 'px'
    this.tooltip.style.top = (ev.clientY - 10) + 'px'
  }
  drawMinimap(sim: import('../engine/simulation').Simulation): void {
    const ctx = this.minimap.getContext('2d')!
    const S = 190
    ctx.fillStyle = '#1a2a1a'; ctx.fillRect(0, 0, S, S)
    // terrain tint by fog
    for (let tz = 0; tz < GRID; tz += 2) for (let tx = 0; tx < GRID; tx += 2) {
      const v = sim.fog[tz * GRID + tx]
      ctx.fillStyle = v === 2 ? '#4a7a3a' : v === 1 ? '#2a4a2a' : '#0d0a1a'
      ctx.fillRect((tx / GRID) * S, (tz / GRID) * S, (2 / GRID) * S + 1, (2 / GRID) * S + 1)
    }
    for (const e of sim.entities) {
      if (e.hp <= 0) continue
      const x = (e.x / (GRID * TILE)) * S, y = (e.z / (GRID * TILE)) * S
      if (e.kind === 'node') { ctx.fillStyle = e.nodeType === 'crystal' ? '#37e0d8' : '#c8a878'; ctx.fillRect(x - 1, y - 1, 3, 3); continue }
      if (e.faction === 'neutral') continue
      ctx.fillStyle = e.faction === sim.playerFaction ? '#ffd75e' : '#e05a5a'
      const r = e.kind === 'building' ? 3 : 2
      ctx.fillRect(x - r / 2, y - r / 2, r, r)
    }
  }
}
