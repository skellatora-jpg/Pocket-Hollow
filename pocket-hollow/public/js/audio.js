// WebAudio engine: live music-box generator, ambience (rain, crickets, birds, wind) and SFX.
// Nothing here may throw into the game loop; every public method is guarded.
import { clamp, rand, pick, chance } from './util.js';
import { playInstrument, instrumentKind } from './audio-instruments.js';

const PENTA = [0, 2, 4, 7, 9];           // major pentatonic
const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null; this.ready = false;
    this.vol = { master: 0.8, music: 0.6, sfx: 0.8 };
    this.muted = false;
    this.players = {};
    this.ambience = { rain: 0, crickets: 0, birds: 0, wind: 0 };
    this.calm = false;
  }

  /** Must be called from a user gesture. */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        const c = this.ctx;
        this.master = c.createGain();
        this.comp = c.createDynamicsCompressor();
        this.comp.threshold.value = -14; this.comp.ratio.value = 3;
        this.master.connect(this.comp).connect(c.destination);
        this.musicBus = c.createGain(); this.musicBus.connect(this.master);
        this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
        this.ambBus = c.createGain(); this.ambBus.connect(this.master);
        // shared soft reverb (synthetic impulse)
        this.reverb = c.createConvolver(); this.reverb.buffer = this.impulse(2.6, 2.2);
        this.revGain = c.createGain(); this.revGain.gain.value = 0.35;
        this.reverb.connect(this.revGain).connect(this.master);
        this.noiseBuf = this.makeNoise(2);
        this.applyVolumes();
        this.startAmbienceNodes();
        this.ready = true;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    } catch (e) { console.warn('audio unlock failed', e); return false; }
  }

  impulse(sec, decay) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  makeNoise(sec) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; }
    return buf;
  }

  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  setMuted(m) { this.muted = !!m; this.applyVolumes(); }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.master, t, 0.08);
    this.musicBus.gain.setTargetAtTime(this.vol.music * (this.calm ? 0.7 : 1), t, 0.1);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    this.ambBus.gain.setTargetAtTime(Math.max(this.vol.music, this.vol.sfx) * 0.9, t, 0.2);
  }

  // ---------------- music ----------------
  /** Crossfade to a named style ('menu' | 'game' | 'night' | 'silent'). */
  playMusic(style, fade = 2.5) {
    if (!this.ready) { this.pendingStyle = style; return; }
    try {
      if (this.current === style) return;
      for (const [name, pl] of Object.entries(this.players)) { if (name !== style) pl.fadeOut(fade); }
      if (style === 'silent') { this.current = style; return; }
      let pl = this.players[style];
      if (!pl || pl.dead) { pl = new MusicBox(this, STYLES[style] || STYLES.menu); this.players[style] = pl; }
      pl.fadeIn(fade);
      this.current = style;
    } catch (e) { console.warn(e); }
  }
  setMood(m) { for (const p of Object.values(this.players)) p.mood = m; }
  /** Adaptive music: gently steer tempo, busyness, brightness and colour from mood, weather and time. */
  setAdaptive(a) {
    const cur = this.adapt || (this.adapt = { tempo: 1, density: 1, bright: 0, sparkle: 0, drops: 0, soft: 1 });
    for (const k of Object.keys(a)) cur[k] = a[k];
  }

  // ---------------- ambience ----------------
  startAmbienceNodes() {
    const c = this.ctx;
    // rain: looping noise -> bandpass + lowpass
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 2400;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400;
    this.rainGain = c.createGain(); this.rainGain.gain.value = 0;
    src.connect(bp).connect(hp).connect(this.rainGain).connect(this.ambBus); src.start();
    // wind: slow noise through a wobbling lowpass
    const ws = c.createBufferSource(); ws.buffer = this.noiseBuf; ws.loop = true; ws.playbackRate.value = 0.5;
    this.windFilter = c.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 500; this.windFilter.Q.value = 0.7;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    ws.connect(this.windFilter).connect(this.windGain).connect(this.ambBus); ws.start();
    this.ambTimer = setInterval(() => this.ambienceTick(), 120);
  }
  setAmbience(a) { Object.assign(this.ambience, a); if (this.ctx) { const t = this.ctx.currentTime; this.rainGain.gain.setTargetAtTime(this.ambience.rain * 0.22, t, 0.8); this.windGain.gain.setTargetAtTime(this.ambience.wind * 0.12, t, 1); } }
  ambienceTick() {
    try {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const t = this.ctx.currentTime;
      if (this.windFilter) this.windFilter.frequency.setTargetAtTime(350 + Math.sin(t * 0.3) * 200 + Math.sin(t * 0.13) * 120, t, 0.5);
      if (this.ambience.crickets > 0 && chance(0.12 * this.ambience.crickets)) this.cricket(t + rand(0, 0.1));
      if (this.ambience.birds > 0 && chance(0.035 * this.ambience.birds)) this.bird(t + rand(0, 0.1));
    } catch { /* ignore */ }
  }
  cricket(t) {
    const c = this.ctx, f = rand(4200, 5200), n = 2 + Math.floor(rand(0, 3));
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    const g = c.createGain(); g.gain.value = 0;
    if (pan) { pan.pan.value = rand(-0.8, 0.8); g.connect(pan).connect(this.ambBus); } else g.connect(this.ambBus);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g);
    for (let i = 0; i < n; i++) { const s = t + i * 0.07; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.025, s + 0.01); g.gain.linearRampToValueAtTime(0, s + 0.045); }
    o.start(t); o.stop(t + n * 0.07 + 0.05);
  }
  bird(t) {
    const c = this.ctx; const g = c.createGain(); g.gain.value = 0;
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) { pan.pan.value = rand(-0.9, 0.9); g.connect(pan).connect(this.ambBus); } else g.connect(this.ambBus);
    g.connect(this.reverb);
    const o = c.createOscillator(); o.type = 'sine'; o.connect(g);
    const base = rand(2200, 3400), notes = 2 + Math.floor(rand(0, 4));
    let s = t;
    for (let i = 0; i < notes; i++) {
      const d = rand(0.06, 0.14);
      o.frequency.setValueAtTime(base * rand(0.9, 1.1), s);
      o.frequency.exponentialRampToValueAtTime(base * rand(1.15, 1.5), s + d);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.03, s + 0.015); g.gain.linearRampToValueAtTime(0, s + d);
      s += d + rand(0.03, 0.09);
    }
    o.start(t); o.stop(s + 0.05);
  }

  // ---------------- sfx ----------------
  tone({ f = 440, f2, type = 'sine', dur = 0.15, vol = 0.2, attack = 0.005, when = 0, rev = 0.15, bus } = {}) {
    if (!this.ready || this.muted) return;
    try {
      const c = this.ctx, t = c.currentTime + when;
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(Math.min(18000, f), t);
      if (f2) o.frequency.exponentialRampToValueAtTime(Math.min(18000, Math.max(20, f2)), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(bus || this.sfxBus);
      if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r).connect(this.reverb); }
      o.start(t); o.stop(t + dur + 0.05);
    } catch { /* ignore */ }
  }
  noise({ dur = 0.1, vol = 0.15, freq = 1200, q = 1, type = 'bandpass', when = 0, f2 } = {}) {
    if (!this.ready || this.muted) return;
    try {
      const c = this.ctx, t = c.currentTime + when;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rand(0.8, 1.2);
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
      if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl).connect(g).connect(this.sfxBus); s.start(t, rand(0, 1.5)); s.stop(t + dur + 0.05);
    } catch { /* ignore */ }
  }
  bell(f, when = 0, vol = 0.12, dur = 1.6, bus) {
    // FM bell / celesta
    if (!this.ready) return;
    try {
      const c = this.ctx, t = c.currentTime + when;
      const car = c.createOscillator(); car.type = 'sine'; car.frequency.value = f;
      const mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.value = Math.min(18000, f * 3.5);
      const mg = c.createGain(); mg.gain.setValueAtTime(f * 1.8, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.6);
      mod.connect(mg).connect(car.frequency);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      car.connect(g).connect(bus || this.sfxBus);
      if (!bus) { const r = c.createGain(); r.gain.value = 0.5; g.connect(r).connect(this.reverb); }
      car.start(t); mod.start(t); car.stop(t + dur + 0.1); mod.stop(t + dur + 0.1);
    } catch { /* ignore */ }
  }

  /** Play a note on a real-sounding instrument: name is an item name ('violin', 'drum') or a voice kind. */
  instrument(name, note = 67, opt = {}) { playInstrument(this, instrumentKind(name), note, opt); }
  sfx(name, opt = {}) {
    if (!this.ready || this.muted) return;
    const p = opt.pitch || 1;
    switch (name) {
      case 'note': this.bell(MIDI(opt.note || 72), 0, opt.vol || 0.09, opt.dur || 0.9); break;   // instruments: a pentatonic note
      case 'drum': this.noise({ dur: 0.12, vol: 0.16, freq: 140 * p, q: 1.5, type: 'lowpass' }); this.tone({ f: 120 * p, f2: 60 * p, dur: 0.14, vol: 0.16, type: 'sine' }); break;
      case 'hover': this.tone({ f: 880 * p, f2: 1180 * p, dur: 0.07, vol: 0.05, type: 'sine', rev: 0.05 }); break;
      case 'click': this.tone({ f: 420 * p, f2: 180 * p, dur: 0.12, vol: 0.18, type: 'sine', rev: 0.1 }); this.noise({ dur: 0.05, vol: 0.05, freq: 900, type: 'lowpass' }); break;
      case 'play': [0, 4, 7, 12, 16].forEach((n, i) => this.bell(MIDI(72 + n), i * 0.09, 0.09, 1.4)); break;
      case 'open': this.tone({ f: 520, f2: 780, dur: 0.18, vol: 0.08, rev: 0.25 }); break;
      case 'close': this.tone({ f: 700, f2: 420, dur: 0.16, vol: 0.07, rev: 0.25 }); break;
      case 'pop': this.tone({ f: 300 * p, f2: 900 * p, dur: 0.09, vol: 0.2 }); this.noise({ dur: 0.06, vol: 0.06, freq: 2500 }); this.bell(MIDI(84 + pick([0, 2, 4, 7])), 0.04, 0.04, 0.6); break;
      case 'boing': this.tone({ f: 200 * p, f2: 520 * p, dur: 0.22, vol: 0.14, type: 'triangle' }); break;
      case 'squeak': this.tone({ f: 900 * p, f2: 1400 * p, dur: 0.12, vol: 0.09, type: 'triangle' }); this.tone({ f: 1300 * p, f2: 1000 * p, dur: 0.1, vol: 0.06, when: 0.1, type: 'triangle' }); break;
      case 'purr': for (let i = 0; i < 6; i++) this.noise({ dur: 0.09, vol: 0.05, freq: 160, q: 3, when: i * 0.11, type: 'lowpass' }); break;
      case 'munch': for (let i = 0; i < 3; i++) this.noise({ dur: 0.07, vol: 0.12, freq: 1800 + i * 300, q: 2, when: i * 0.16 }); break;
      case 'yawn': this.tone({ f: 380 * p, f2: 210 * p, dur: 0.8, vol: 0.07, type: 'triangle', attack: 0.15, rev: 0.3 }); break;
      case 'giggle': for (let i = 0; i < 4; i++) this.tone({ f: (900 + i * 60) * p, f2: (1100 + i * 40) * p, dur: 0.06, vol: 0.06, when: i * 0.08, type: 'triangle' }); break;
      case 'gasp': this.tone({ f: 600 * p, f2: 1100 * p, dur: 0.14, vol: 0.09, type: 'triangle' }); this.noise({ dur: 0.12, vol: 0.04, freq: 3000 }); break;
      case 'sad': this.tone({ f: 520 * p, f2: 340 * p, dur: 0.45, vol: 0.07, type: 'triangle', attack: 0.05 }); break;
      case 'step': this.noise({ dur: 0.04, vol: 0.025, freq: 700 + rand(0, 300), q: 2 }); break;
      case 'sparkle': [0, 4, 7].forEach((n, i) => this.bell(MIDI(88 + n + pick([0, 2])), i * 0.05, 0.035, 0.7)); break;
      case 'chime': this.bell(MIDI(79 + pick(PENTA)), 0, 0.06, 1.5); break;
      case 'tap': this.tone({ f: 620, f2: 500, dur: 0.07, vol: 0.06 }); break;
      case 'whoosh': this.noise({ dur: 0.5, vol: 0.06, freq: 400, f2: 2400, q: 0.8 }); break;
      case 'heart': this.bell(MIDI(84), 0, 0.05, 0.8); this.bell(MIDI(91), 0.08, 0.04, 0.8); break;
      case 'error': this.tone({ f: 330, f2: 260, dur: 0.2, vol: 0.08, type: 'triangle' }); break;
      case 'hatch': [0, 2, 4, 7, 9, 12].forEach((n, i) => this.bell(MIDI(76 + n), i * 0.07, 0.08, 1.2)); break;
      // magic (phase 15)
      case 'cast': [0, 2, 4, 7, 9].forEach((n, i) => this.bell(MIDI(76 + n + (opt.note || 0)), i * 0.05, 0.045, 0.9)); this.noise({ dur: 0.35, vol: 0.035, freq: 2200, f2: 5200, q: 1.2 }); break;
      case 'charge': this.tone({ f: 260 * p, f2: 780 * p, dur: opt.dur || 0.9, vol: 0.05, type: 'sine', attack: 0.2, rev: 0.35 }); break;
      case 'fizzle': this.noise({ dur: 0.45, vol: 0.07, freq: 1600, f2: 300, q: 1 }); this.tone({ f: 500 * p, f2: 180 * p, dur: 0.4, vol: 0.06, type: 'triangle' }); break;
      case 'crit': [0, 4, 7, 12, 16, 19].forEach((n, i) => this.bell(MIDI(79 + n + (opt.note || 0)), i * 0.06, 0.07, 1.6)); break;
      case 'poof': this.noise({ dur: 0.25, vol: 0.09, freq: 900, f2: 300, q: 0.8 }); this.tone({ f: 340 * p, f2: 160 * p, dur: 0.18, vol: 0.07 }); break;
      case 'quack': this.tone({ f: 520, f2: 380, dur: 0.12, vol: 0.12, type: 'sawtooth' }); this.tone({ f: 500, f2: 360, dur: 0.12, vol: 0.1, when: 0.16, type: 'sawtooth' }); break;
      case 'hic': this.tone({ f: 700 * p, f2: 1200 * p, dur: 0.07, vol: 0.08, type: 'triangle' }); break;
      case 'page': this.noise({ dur: 0.28, vol: 0.06, freq: 3200, f2: 1400, q: 0.7, type: 'highpass' }); break;
      case 'sneeze': this.noise({ dur: 0.08, vol: 0.06, freq: 2600, when: 0 }); this.tone({ f: 880 * p, f2: 300 * p, dur: 0.16, vol: 0.08, when: 0.08, type: 'triangle' }); break;
      case 'wake': this.tone({ f: 300, f2: 700, dur: 0.35, vol: 0.1, type: 'triangle', rev: 0.3 }); this.bell(MIDI(84), 0.3, 0.07, 1.4); break;
      // attack spells: one short, soft sound per element (no harsh noise; everything stays music-box friendly)
      case 'fire': this.noise({ dur: 0.45, vol: 0.07, freq: 500, f2: 1800, q: 0.7 }); this.tone({ f: 180 * p, f2: 420 * p, dur: 0.3, vol: 0.07, type: 'triangle' }); break;
      case 'fireHit': this.noise({ dur: 0.4, vol: 0.09, freq: 900, f2: 200, q: 0.6, type: 'lowpass' }); this.tone({ f: 220 * p, f2: 90 * p, dur: 0.3, vol: 0.1 }); this.bell(MIDI(79 + pick(PENTA)), 0.05, 0.04, 0.8); break;
      case 'zap': this.noise({ dur: 0.18, vol: 0.1, freq: 3200, f2: 600, q: 1.2 }); this.tone({ f: 1400 * p, f2: 240 * p, dur: 0.22, vol: 0.06, type: 'square' }); this.tone({ f: 90, f2: 50, dur: 0.4, vol: 0.12, when: 0.05 }); break;
      case 'charge2': this.tone({ f: 600 * p, f2: 1500 * p, dur: opt.dur || 0.4, vol: 0.035, type: 'triangle', attack: 0.15 }); break;
      case 'splash': this.noise({ dur: 0.5, vol: 0.09, freq: 1400, f2: 500, q: 0.6, type: 'lowpass' }); for (let i = 0; i < 3; i++) this.tone({ f: (700 + i * 180) * p, f2: (1100 + i * 200) * p, dur: 0.08, vol: 0.04, when: 0.08 + i * 0.07, type: 'sine' }); break;
      case 'slice': this.noise({ dur: 0.22, vol: 0.08, freq: 2400, f2: 5200, q: 2, type: 'bandpass' }); this.tone({ f: 1800 * p, f2: 900 * p, dur: 0.12, vol: 0.025, type: 'sine' }); break;
      case 'rumble': this.noise({ dur: 0.6, vol: 0.12, freq: 220, f2: 90, q: 0.8, type: 'lowpass' }); this.tone({ f: 70, f2: 45, dur: 0.5, vol: 0.12 }); break;
      case 'freeze': [0, 7, 12, 19].forEach((n, i) => this.bell(MIDI(91 + n), i * 0.035, 0.035, 0.6)); this.noise({ dur: 0.2, vol: 0.05, freq: 5000, q: 1.5, type: 'highpass' }); break;
      case 'orb': this.tone({ f: 330 * p, f2: 660 * p, dur: 0.5, vol: 0.06, type: 'sine', attack: 0.08, rev: 0.4 }); this.tone({ f: 335 * p, f2: 670 * p, dur: 0.5, vol: 0.04, type: 'sine', attack: 0.08 }); break;
      case 'meteor': this.noise({ dur: 0.9, vol: 0.06, freq: 300, f2: 1600, q: 0.7 }); break;
      case 'boom': this.noise({ dur: 0.7, vol: 0.13, freq: 600, f2: 80, q: 0.6, type: 'lowpass' }); this.tone({ f: 110, f2: 40, dur: 0.6, vol: 0.14 }); [0, 4, 7, 12].forEach((n, i) => this.bell(MIDI(84 + n), 0.12 + i * 0.06, 0.04, 1.2)); break;
      case 'heal': [0, 4, 7, 11, 14].forEach((n, i) => this.bell(MIDI(79 + n), i * 0.08, 0.05, 1.4)); this.tone({ f: 400, f2: 800, dur: 0.6, vol: 0.03, type: 'sine', attack: 0.2, rev: 0.4 }); break;
      case 'shieldUp': this.tone({ f: 500 * p, f2: 1000 * p, dur: 0.35, vol: 0.06, type: 'sine', rev: 0.5 }); this.bell(MIDI(88), 0.1, 0.05, 1.2); break;
      case 'shieldPop': this.tone({ f: 900 * p, f2: 300 * p, dur: 0.15, vol: 0.08, type: 'triangle' }); this.noise({ dur: 0.1, vol: 0.05, freq: 3000 }); break;
      case 'critter': this.critter(opt.v || 'squeak', p, opt.vol ?? 0.5); break;
      // little object sounds (object behaviour pass 2)
      case 'scrub': for (let i = 0; i < 3; i++) this.noise({ dur: 0.08, vol: 0.03, freq: 2600 + i * 400, when: i * 0.09 }); break;
      case 'ring': for (let i = 0; i < 8; i++) this.tone({ f: 1320, dur: 0.06, vol: 0.05, type: 'square', when: i * 0.08 }); break;
      case 'beep': this.tone({ f: 880 * p, dur: 0.07, vol: 0.05, type: 'square' }); this.tone({ f: 1320 * p, dur: 0.07, vol: 0.04, type: 'square', when: 0.09 }); break;
      case 'choo': this.tone({ f: 520, f2: 500, dur: 0.35, vol: 0.06, type: 'triangle' }); this.tone({ f: 660, f2: 640, dur: 0.35, vol: 0.05, type: 'triangle' }); this.noise({ dur: 0.3, vol: 0.04, freq: 1800, when: 0.4 }); break;
      case 'launch': this.noise({ dur: 0.9, vol: 0.08, freq: 900, f2: 3000 }); this.tone({ f: 200, f2: 900, dur: 0.8, vol: 0.05, type: 'triangle' }); break;
      case 'thud': this.tone({ f: 140, f2: 50, dur: 0.22, vol: 0.2, type: 'sine' }); this.noise({ dur: 0.12, vol: 0.1, freq: 400, type: 'lowpass' }); break;
      case 'splat': this.noise({ dur: 0.18, vol: 0.22 * (opt.vol ?? 1), freq: 500, q: 0.8, type: 'lowpass' }); this.tone({ f: 220, f2: 60, dur: 0.16, vol: 0.12 * (opt.vol ?? 1), type: 'sine' }); this.noise({ dur: 0.3, vol: 0.06 * (opt.vol ?? 1), freq: 1800, q: 1.2, type: 'bandpass', when: 0.05 }); break;
      case 'rustle': for (let i = 0; i < 5; i++) this.noise({ dur: 0.12 + i * 0.03, vol: 0.06 * (opt.vol ?? 1), freq: 2600 - i * 250, q: 0.7, type: 'bandpass', when: i * 0.06 }); break;
      case 'dig': this.noise({ dur: 0.16, vol: 0.12 * (opt.vol ?? 1), freq: 700 * p, q: 0.6, type: 'lowpass' }); this.tone({ f: 110 * p, f2: 70, dur: 0.1, vol: 0.08, type: 'triangle' }); break;
      case 'saw': this.noise({ dur: 0.18, vol: 0.08 * (opt.vol ?? 1), freq: 2400 * p, f2: 1500 * p, q: 3 }); break;
      case 'clink': this.tone({ f: 1800 * p, f2: 1500 * p, dur: 0.06, vol: 0.07 * (opt.vol ?? 1), type: 'triangle' }); this.bell(2600 * p, 0, 0.03, 0.35); this.noise({ dur: 0.03, vol: 0.05, freq: 3000 }); break;
      case 'snip': this.noise({ dur: 0.04, vol: 0.07 * (opt.vol ?? 1), freq: 5200 * p, q: 2 }); this.tone({ f: 2400 * p, f2: 1800 * p, dur: 0.03, vol: 0.03, type: 'square' }); break;
      case 'knock': for (let i = 0; i < 3; i++) this.tone({ f: 180, f2: 120, dur: 0.06, vol: 0.12, type: 'triangle', when: i * 0.16 }); break;
      case 'sip': this.noise({ dur: 0.25, vol: 0.04, freq: 1500, q: 3 }); break;
      case 'dice': for (let i = 0; i < 4; i++) this.tone({ f: rand(900, 1400), dur: 0.03, vol: 0.05, type: 'triangle', when: i * rand(0.05, 0.09) }); break;
      case 'click2': this.tone({ f: 1200 * p, f2: 900 * p, dur: 0.04, vol: 0.06, type: 'triangle' }); break;
      case 'tick': this.tone({ f: 2000, dur: 0.02, vol: 0.04, type: 'triangle' }); this.tone({ f: 1600, dur: 0.02, vol: 0.04, type: 'triangle', when: 0.5 }); break;
      case 'crackle': for (let i = 0; i < 5; i++) this.noise({ dur: 0.03, vol: 0.04, freq: rand(1500, 4000), when: rand(0, 0.5) }); break;
      case 'tv': this.noise({ dur: 0.3, vol: 0.025, freq: 4000, q: 0.5 }); this.tone({ f: 600, f2: 900, dur: 0.2, vol: 0.03, when: 0.3 }); break;
    }
  }

  /** Little animal voices for spawned pets (pets.js). */
  critter(v, p = 1, vol = 0.5) {
    const V = vol;
    switch (v) {
      case 'meow': this.tone({ f: 620 * p, f2: 880 * p, dur: 0.14, vol: 0.06 * V, type: 'triangle' }); this.tone({ f: 880 * p, f2: 520 * p, dur: 0.22, vol: 0.06 * V, type: 'triangle', when: 0.13 }); break;
      case 'woof': this.noise({ dur: 0.09, vol: 0.08 * V, freq: 500 * p }); this.tone({ f: 330 * p, f2: 200 * p, dur: 0.12, vol: 0.08 * V, type: 'triangle' }); break;
      case 'chirp': for (let i = 0; i < 2; i++) this.tone({ f: 2400 * p, f2: 3200 * p, dur: 0.06, vol: 0.04 * V, when: i * 0.09 }); break;
      case 'hoot': for (let i = 0; i < 2; i++) this.tone({ f: 420 * p, f2: 380 * p, dur: 0.22, vol: 0.07 * V, when: i * 0.3 }); break;
      case 'ribbit': for (let i = 0; i < 2; i++) this.tone({ f: 180 * p, f2: 260 * p, dur: 0.08, vol: 0.09 * V, type: 'square', when: i * 0.11 }); break;
      case 'moo': this.tone({ f: 170 * p, f2: 130 * p, dur: 0.7, vol: 0.08 * V, type: 'triangle' }); break;
      case 'baa': for (let i = 0; i < 4; i++) this.tone({ f: (420 + (i % 2) * 30) * p, dur: 0.09, vol: 0.06 * V, type: 'triangle', when: i * 0.08 }); break;
      case 'oink': this.tone({ f: 300 * p, f2: 220 * p, dur: 0.1, vol: 0.07 * V, type: 'square' }); this.noise({ dur: 0.08, vol: 0.04 * V, freq: 600 }); break;
      case 'buzz': this.tone({ f: 210 * p, f2: 240 * p, dur: 0.35, vol: 0.03 * V, type: 'sawtooth' }); break;
      case 'rawr': this.tone({ f: 260 * p, f2: 520 * p, dur: 0.18, vol: 0.07 * V, type: 'triangle' }); this.tone({ f: 520 * p, f2: 300 * p, dur: 0.25, vol: 0.06 * V, type: 'triangle', when: 0.17 }); break;
      case 'boo': this.tone({ f: 500 * p, f2: 300 * p, dur: 0.7, vol: 0.05 * V }); break;
      case 'neigh': for (let i = 0; i < 5; i++) this.tone({ f: (700 - i * 60) * p, dur: 0.07, vol: 0.05 * V, type: 'triangle', when: i * 0.06 }); break;
      case 'twinkle': [0, 4, 7].forEach((n, i) => this.bell(MIDI(88 + n), i * 0.06, 0.03 * V, 0.6)); break;
      case 'blub': for (let i = 0; i < 3; i++) this.tone({ f: 300 * p, f2: 700 * p, dur: 0.06, vol: 0.05 * V, when: i * 0.1 }); break;
      case 'quack': this.tone({ f: 520 * p, f2: 380 * p, dur: 0.12, vol: 0.07 * V, type: 'square' }); break;
      default: this.tone({ f: 900 * p, f2: 1400 * p, dur: 0.08, vol: 0.05 * V });
    }
  }

  /** Babble blip per character for typewriter text. */
  blip(pitch = 1, vowel = 0) {
    if (!this.ready || this.muted) return;
    const f = (420 + vowel * 70) * pitch;
    this.tone({ f, f2: f * rand(0.92, 1.12), dur: 0.055, vol: 0.045, type: 'triangle', rev: 0.04 });
  }
}

// ---------------- Music box generator ----------------
const STYLES = {
  menu: { bpm: 70, root: 60, melodyOct: 2, padVol: 0.05, bassVol: 0.06, bellVol: 0.07, chimeRate: 0.08, swing: 0.06, density: 0.62, prog: [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2]] },
  game: { bpm: 84, root: 62, melodyOct: 1, padVol: 0.04, bassVol: 0.05, bellVol: 0.05, chimeRate: 0.05, swing: 0.1, density: 0.5, prog: [[0, 4, 7], [5, 9, 0], [9, 0, 4], [7, 11, 2], [0, 4, 7], [2, 5, 9], [5, 9, 0], [7, 11, 2]] },
  night: { bpm: 60, root: 57, melodyOct: 2, padVol: 0.05, bassVol: 0.04, bellVol: 0.05, chimeRate: 0.1, swing: 0.04, density: 0.4, prog: [[0, 3, 7], [8, 0, 3], [5, 8, 0], [7, 10, 2]] },
};

class MusicBox {
  constructor(engine, style) {
    this.e = engine; this.s = style; this.c = engine.ctx;
    this.out = this.c.createGain(); this.out.gain.value = 0.0001; this.out.connect(engine.musicBus);
    this.revSend = this.c.createGain(); this.revSend.gain.value = 0.55; this.out.connect(this.revSend).connect(engine.reverb);
    this.step = 0; this.bar = 0; this.nextTime = this.c.currentTime + 0.1;
    this.motif = this.newMotif(); this.lastNote = 2;
    this.mood = 'happy';
    this.alive = true;
    this.timer = setInterval(() => this.schedule(), 60);
  }
  dens() { const A = this.s === STYLES.menu ? null : this.e.adapt; return clamp(this.s.density * (A?.density || 1), 0.15, 0.9); }
  newMotif() { return Array.from({ length: 8 }, () => (chance(this.dens()) ? Math.floor(rand(-2, 3)) : null)); }
  fadeIn(d) { const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), t); this.out.gain.exponentialRampToValueAtTime(1, t + d); this.alive = true; clearTimeout(this.killT); }
  fadeOut(d) {
    const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), t); this.out.gain.exponentialRampToValueAtTime(0.0001, t + d);
    clearTimeout(this.killT);
    this.killT = setTimeout(() => { clearInterval(this.timer); this.dead = true; try { this.out.disconnect(); } catch { /* */ } }, d * 1000 + 300);
  }
  schedule() {
    try {
      if (this.c.state !== 'running') { this.nextTime = this.c.currentTime + 0.1; return; }
      const A = this.e.adapt || {};
      const spb = 60 / (this.s.bpm * (this.s === STYLES.menu ? 1 : (A.tempo || 1))) / 2; // eighth notes
      while (this.nextTime < this.c.currentTime + 0.25) {
        this.playStep(this.nextTime, spb);
        const sw = (this.step % 2 === 0 ? 1 + this.s.swing : 1 - this.s.swing);
        this.nextTime += spb * sw; this.step++;
        if (this.step % 8 === 0) { this.bar++; if (this.bar % 4 === 0) this.mutate(); }
      }
    } catch { /* never throw from timers */ }
  }
  mutate() {
    // evolve the motif rather than looping it: change 2-3 notes, sometimes start fresh
    if (chance(0.2)) { this.motif = this.newMotif(); return; }
    for (let i = 0; i < 3; i++) { const k = Math.floor(rand(0, 8)); this.motif[k] = chance(this.dens()) ? Math.floor(rand(-3, 4)) : null; }
  }
  playStep(t, spb) {
    const s = this.s, chord = s.prog[this.bar % s.prog.length];
    const stepInBar = this.step % 8;
    const root = s.root;
    // pad: new chord each bar
    if (stepInBar === 0) {
      for (const n of chord) this.pad(MIDI(root - 12 + n), t, spb * 8, s.padVol);
      this.bass(MIDI(root - 24 + chord[0]), t, spb * 3, s.bassVol);
    }
    if (stepInBar === 4 && chance(0.6)) this.bass(MIDI(root - 24 + chord[chance(0.5) ? 1 : 2]), t, spb * 2.5, s.bassVol * 0.8);
    // melody: walk the pentatonic scale guided by the motif
    const A0 = s === STYLES.menu ? null : this.e.adapt;
    const m = this.motif[stepInBar];
    if (m !== null && m !== undefined) {
      this.lastNote = clamp(this.lastNote + m, -2, 9);
      // gravitate to chord tones on strong beats
      let deg = this.lastNote;
      const oct = Math.floor(deg / 5), idx = ((deg % 5) + 5) % 5;
      let note = root + s.melodyOct * 12 + oct * 12 + PENTA[idx];
      if (stepInBar % 4 === 0) { const ct = chord.map((c) => root + s.melodyOct * 12 + c); note = ct.reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a)); }
      this.e.bell(MIDI(note), t - this.e.ctx.currentTime, s.bellVol * rand(0.75, 1.05) * (A0?.soft ?? 1), 1.8, this.out);
      if (chance(0.12)) this.e.bell(MIDI(note + 12), t - this.e.ctx.currentTime + spb * 0.5, s.bellVol * 0.35, 1.2, this.out);
    }
    // adaptive colour: high sparkles (snow, joy), soft raindrop plucks, brighter octave when happy
    const A = s === STYLES.menu ? null : this.e.adapt;
    if (A) {
      const now = t - this.e.ctx.currentTime;
      if (A.sparkle > 0 && chance(A.sparkle * 0.18)) this.e.bell(MIDI(root + 48 + pick(PENTA)), now + rand(0, spb), 0.018, 1.6, this.out);
      if (A.drops > 0 && chance(A.drops * 0.35)) this.e.tone({ f: MIDI(root + 24 + pick(PENTA)), type: 'sine', dur: 0.12, vol: 0.022, when: now + rand(0, spb), rev: 0.4, bus: this.out });
      if (A.bright > 0 && m !== null && m !== undefined && stepInBar % 2 === 1 && chance(A.bright * 0.25)) this.e.bell(MIDI(root + s.melodyOct * 12 + 12 + pick(PENTA)), now + spb * 0.5, s.bellVol * 0.3, 1.0, this.out);
    }
    // random chimes
    if (chance(s.chimeRate / 2)) this.e.bell(MIDI(root + 36 + pick(PENTA)), t - this.e.ctx.currentTime + rand(0, spb), 0.025, 2.4, this.out);
  }
  pad(f, t, dur, vol) {
    const c = this.c;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.1);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    g.connect(lp).connect(this.out);
    for (const d of [-6, 5]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(t); o.stop(t + dur * 1.15); }
    const o3 = c.createOscillator(); o3.type = 'triangle'; o3.frequency.value = f * 2; const g3 = c.createGain(); g3.gain.value = 0.15; o3.connect(g3).connect(g); o3.start(t); o3.stop(t + dur * 1.15);
  }
  bass(f, t, dur, vol) {
    const c = this.c;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }
}
