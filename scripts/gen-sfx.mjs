// Generates small WAV files (16-bit PCM, 22050 Hz) with pure Node — no deps.
// SFX are synthesised (oscillator sweeps + filtered noise), music loops are
// simple pentatonic pad/pluck sequences. Written to public/sfx/ and public/music/.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
mkdirSync(join(out, 'sfx'), { recursive: true })
mkdirSync(join(out, 'music'), { recursive: true })
const SR = 22050

function wav(samples) {
  const n = samples.length
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]))
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2)
  }
  return buf
}
const env = (t, d, a = 0.005) => (t < a ? t / a : Math.max(0, 1 - (t - a) / (d - a)))
function tone(freq, dur, type = 'sine', vol = 0.5, slideTo = 0) {
  const n = Math.floor(SR * dur); const s = new Float32Array(n)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const f = slideTo ? freq + (slideTo - freq) * (t / dur) : freq
    phase += (2 * Math.PI * f) / SR
    let v = Math.sin(phase)
    if (type === 'square') v = Math.sign(v) * 0.6
    if (type === 'saw') v = 2 * ((phase / (2 * Math.PI)) % 1) - 1
    if (type === 'tri') v = Math.asin(Math.sin(phase)) * 0.9
    s[i] = v * vol * env(t, dur)
  }
  return s
}
function noise(dur, vol = 0.5, lowpass = 0.3) {
  const n = Math.floor(SR * dur); const s = new Float32Array(n)
  let last = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const w = Math.random() * 2 - 1
    last = last + lowpass * (w - last)
    s[i] = last * vol * env(t, dur, 0.002)
  }
  return s
}
function mix(...tracks) {
  const n = Math.max(...tracks.map((t) => t.length))
  const s = new Float32Array(n)
  for (const t of tracks) for (let i = 0; i < t.length; i++) s[i] += t[i]
  return s
}
const sfx = {
  click: () => tone(880, 0.07, 'sine', 0.4, 660),
  select: () => mix(tone(660, 0.09, 'sine', 0.35), tone(990, 0.09, 'sine', 0.25)),
  move: () => tone(520, 0.1, 'tri', 0.3, 700),
  slash: () => mix(noise(0.18, 0.6, 0.5), tone(220, 0.15, 'saw', 0.25, 90)),
  bow: () => mix(tone(1400, 0.08, 'sine', 0.3, 500), noise(0.06, 0.25, 0.7)),
  explosion: () => mix(noise(0.7, 0.8, 0.12), tone(90, 0.6, 'sine', 0.7, 35)),
  thud: () => mix(tone(70, 0.25, 'sine', 0.7, 40), noise(0.12, 0.3, 0.2)),
  build: () => mix(tone(300, 0.08, 'square', 0.25, 180), noise(0.08, 0.35, 0.4)),
  coin: () => mix(tone(1320, 0.12, 'sine', 0.35), tone(1760, 0.18, 'sine', 0.3)),
  alert: () => mix(tone(440, 0.16, 'square', 0.3), tone(440, 0.16, 'square', 0.3, 440)),
  levelup: () => mix(tone(523, 0.15, 'tri', 0.4), tone(659, 0.15, 'tri', 0.4), tone(784, 0.3, 'tri', 0.4), tone(1046, 0.35, 'tri', 0.35)),
  error: () => tone(180, 0.18, 'square', 0.3, 120),
  heal: () => mix(tone(660, 0.2, 'sine', 0.3, 990), tone(990, 0.25, 'sine', 0.25)),
  horn: () => mix(tone(196, 0.5, 'saw', 0.35), tone(294, 0.5, 'saw', 0.3), tone(392, 0.4, 'saw', 0.25)),
}
for (const [name, fn] of Object.entries(sfx)) {
  writeFileSync(join(out, 'sfx', `${name}.wav`), wav(fn()))
  console.log('sfx', name)
}
// Music loops: 16 bars, pentatonic plucks over a soft pad, 90 BPM.
function musicLoop(seed, minor) {
  const bpm = 90, beat = 60 / bpm, bars = 8, dur = bars * 4 * beat
  const n = Math.floor(SR * dur); const s = new Float32Array(n)
  let rnd = seed
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647 }
  const scale = minor ? [220, 261.6, 293.7, 329.6, 392, 440] : [261.6, 293.7, 329.6, 392, 440, 523.3]
  for (let bar = 0; bar < bars; bar++) {
    for (let b = 0; b < 4; b++) {
      const t0 = (bar * 4 + b) * beat
      const root = scale[(bar * 2) % scale.length] / 2
      const pad = tone(root, beat * 4, 'sine', 0.10)
      for (let i = 0; i < pad.length; i++) { const idx = Math.floor(t0 * SR) + i; if (idx < n) s[idx] += pad[i] * 0.5 }
      if (rand() < 0.85) {
        const note = scale[(rand() * scale.length) | 0] * (rand() < 0.3 ? 2 : 1)
        const pluck = tone(note, beat * 0.9, 'tri', 0.28)
        for (let i = 0; i < pluck.length; i++) { const idx = Math.floor((t0 + (rand() < 0.5 ? 0 : beat / 2)) * SR) + i; if (idx < n) s[idx] += pluck[i] }
      }
      if (b === 0 && bar % 2 === 0) {
        const drum = mix(tone(60, 0.2, 'sine', 0.5, 40), noise(0.05, 0.2, 0.3))
        for (let i = 0; i < drum.length; i++) { const idx = Math.floor(t0 * SR) + i; if (idx < n) s[idx] += drum[i] }
      }
    }
  }
  return s
}
writeFileSync(join(out, 'music', 'calm.wav'), wav(musicLoop(12345, false)))
writeFileSync(join(out, 'music', 'battle.wav'), wav(musicLoop(999, true)))
console.log('music calm + battle written')
