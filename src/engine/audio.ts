import { Howl, Howler } from 'howler'

// Real Howler.js 2.2.4 playback. SFX/music are WAV files generated at build
// time by scripts/gen-sfx.mjs (synthesised PCM, no external downloads).
// Hero voice barks use device speech synthesis ONLY because no verified free
// recorded hero-voice pack exists (see CREDITS.md) — labelled as such in-game.
const SFX = ['click', 'select', 'move', 'slash', 'bow', 'explosion', 'thud', 'build', 'coin', 'alert', 'levelup', 'error', 'heal', 'horn'] as const
export type SfxName = (typeof SFX)[number]

export class AudioEngine {
  private sounds = new Map<string, Howl>()
  private calm?: Howl
  private battle?: Howl
  private inBattle = false
  master = 0.8; sfxVol = 0.8; musicVol = 0.5
  muted = false
  voiceOn = true
  private lastBark = 0
  private unlocked = false

  init(): void {
    for (const name of SFX) {
      this.sounds.set(name, new Howl({ src: [`sfx/${name}.wav`], volume: 0.7, preload: true }))
    }
    this.calm = new Howl({ src: ['music/calm.wav'], volume: this.musicVol * 0.7, loop: true })
    this.battle = new Howl({ src: ['music/battle.wav'], volume: 0, loop: true })
    Howler.volume(this.master)
  }
  unlock(): void {
    if (this.unlocked) return
    this.unlocked = true
    this.calm?.play()
    this.battle?.play()
  }
  play(name: SfxName, vol = 1): void {
    if (this.muted) return
    const h = this.sounds.get(name)
    if (h) { h.volume(Math.min(1, 0.7 * this.sfxVol * vol)); h.play() }
  }
  setBattle(on: boolean): void {
    if (on === this.inBattle) return
    this.inBattle = on
    const target = on ? 0.55 : 0
    this.battle?.fade(this.battle.volume(), this.muted ? 0 : target * this.musicVol, 1200)
    this.calm?.fade(this.calm.volume(), this.muted ? 0 : (on ? 0.15 : 0.5) * this.musicVol, 1200)
  }
  setMaster(v: number): void { this.master = v; Howler.volume(v); if (this.muted) Howler.volume(0) }
  setSfx(v: number): void { this.sfxVol = v }
  setMusic(v: number): void {
    this.musicVol = v
    this.calm?.volume(this.inBattle ? 0.15 * v : 0.5 * v)
    this.battle?.volume(this.inBattle ? 0.55 * v : 0)
  }
  setMuted(m: boolean): void { this.muted = m; Howler.mute(m) }
  /** Device speech-synthesis bark (NOT a recorded voice line — see CREDITS.md). */
  bark(text: string): void {
    if (!this.voiceOn || this.muted || !('speechSynthesis' in window)) return
    const now = performance.now()
    if (now - this.lastBark < 1200) return
    this.lastBark = now
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.rate = 1.05; u.pitch = 0.9; u.volume = 0.7
      window.speechSynthesis.speak(u)
    } catch { /* voices unavailable — degrade silently */ }
  }
}
