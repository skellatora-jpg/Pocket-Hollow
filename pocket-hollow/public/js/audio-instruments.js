// Instrument voices: every instrument sounds like what it is (synthesised live in WebAudio, no sample files).
//   bowed strings: sawtooth through body resonances, slow bow attack, delayed vibrato, a little bow rosin noise
//   flutes: sine + soft 2nd harmonic, breath noise tuned to the note, gentle vibrato
//   brass: sawtooth with a filter that "blats" open on the attack (the lip buzz), a touch of growl
//   plucked strings: Karplus-Strong (a noise burst in a tuned, damped delay loop), rendered to a cached buffer
//   keys: hammered partials with fast decay (piano), wooden bar (xylophone), metal bar (glockenspiel)
//   drums: kick / snare / hi-hat / toms, played as a little pattern; shakers, tambourine, triangle, bells
//   voice: a sawtooth through two vowel formants with vibrato ("la", "oo", "ah")
//
//   import { playInstrument, instrumentKind } from './audio-instruments.js';
//   playInstrument(audio, instrumentKind('violin'), 67, { vol: 1, step: 3, miss: false });

const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);

/** Map an item / instrument name to a voice. */
export function instrumentKind(name) {
  const n = String(name || '').toLowerCase();
  if (/cello|double bass/.test(n)) return 'cello';
  if (/violin|fiddle|viola/.test(n)) return 'violin';
  if (/harp|lyre/.test(n)) return 'harp';
  if (/banjo/.test(n)) return 'banjo';
  if (/ukulele|\buke\b|mandolin/.test(n)) return 'uke';
  if (/guitar|lute/.test(n)) return 'guitar';
  if (/piccolo|whistle|pan ?pipe|flute/.test(n)) return 'flute';
  if (/recorder|ocarina|pipe/.test(n)) return 'recorder';
  if (/clarinet|oboe/.test(n)) return 'clarinet';
  if (/saxophone|\bsax\b/.test(n)) return 'sax';
  if (/tuba|trombone|sousaphone/.test(n)) return 'tuba';
  if (/trumpet|bugle|horn|cornet/.test(n)) return 'trumpet';
  if (/xylophone|marimba/.test(n)) return 'xylophone';
  if (/glockenspiel|music box|chime/.test(n)) return 'glock';
  if (/piano|keyboard|keys|organ/.test(n)) return 'piano';
  if (/bongo|conga/.test(n)) return 'bongo';
  if (/drum/.test(n)) return 'drums';
  if (/tambourine/.test(n)) return 'tambourine';
  if (/maraca|shaker|rattle/.test(n)) return 'maracas';
  if (/triangle/.test(n)) return 'triangle';
  if (/bell/.test(n)) return 'bells';
  if (/microphone|\bmic\b|sing/.test(n)) return 'voice';
  if (/accordion|harmonica/.test(n)) return 'accordion';
  return 'glock';
}
/** Does this instrument keep a beat rather than play a tune? */
export const isRhythm = (kind) => ['drums', 'bongo', 'tambourine', 'maracas'].includes(kind);

// ---------- helpers ----------
function out(A, g, rev = 0.3) {
  g.connect(A.sfxBus);
  if (rev && A.reverb) { const r = A.ctx.createGain(); r.gain.value = rev; g.connect(r).connect(A.reverb); }
}
function env(c, g, t, { a = 0.01, peak = 0.1, d = 0.3, sus = 0, s = 0, r = 0.1 }) {
  const p = g.gain; p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  if (sus > 0) { p.exponentialRampToValueAtTime(Math.max(0.0002, peak * sus), t + a + d); p.setValueAtTime(Math.max(0.0002, peak * sus), t + a + d + s); p.exponentialRampToValueAtTime(0.0001, t + a + d + s + r); return t + a + d + s + r; }
  p.exponentialRampToValueAtTime(0.0001, t + a + d); return t + a + d;
}
function osc(c, type, f, t, end) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end + 0.05); return o; }
function vibrato(c, o, f, t, end, { rate = 5.5, depth = 0.006, delay = 0.12 } = {}) {
  const l = osc(c, 'sine', rate, t, end), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * depth, t + delay + 0.15);
  l.connect(lg).connect(o.frequency);
}
function noiseSrc(A, t, end, rate = 1) { const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.playbackRate.value = rate; s.start(t, Math.random() * 1.2); s.stop(end + 0.05); return s; }
function filt(c, type, f, q = 1) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

// Karplus-Strong plucked string, rendered once per (kind, note) and cached
const KS = new Map();
function pluckBuffer(A, f, { decay = 0.996, bright = 0.5, dur = 1.6 } = {}) {
  const key = `${Math.round(f * 10)}|${decay}|${bright}|${dur}`;
  if (KS.has(key)) return KS.get(key);
  const sr = A.ctx.sampleRate, n = Math.floor(sr * dur), buf = A.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const P = Math.max(2, Math.round(sr / f)), line = new Float32Array(P);
  for (let i = 0; i < P; i++) line[i] = (Math.random() * 2 - 1) * (0.6 + bright * 0.4);
  // soften the pick for a rounder start
  for (let k = 0; k < 2 - Math.round(bright * 2); k++) for (let i = 1; i < P; i++) line[i] = (line[i] + line[i - 1]) * 0.5;
  let idx = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const cur = line[idx]; const nv = decay * (cur * (0.5 + bright * 0.15) + prev * (0.5 - bright * 0.15));
    d[i] = cur; prev = cur; line[idx] = nv; idx = (idx + 1) % P;
  }
  if (KS.size > 160) KS.delete(KS.keys().next().value);
  KS.set(key, buf); return buf;
}

// ---------- the voices ----------
const V = {
  violin(A, f, t, o) { return bowed(A, f, t, o, { body: [[480, 3, 6], [1600, 2, 4], [3000, 2, 2]], lp: 5200, dur: 0.55 }); },
  cello(A, f, t, o) { return bowed(A, f / 2, t, o, { body: [[220, 2, 6], [700, 2, 4], [1600, 2, 2]], lp: 2600, dur: 0.7 }); },
  flute(A, f, t, o) { return blown(A, f, t, o, { h2: 0.08, breath: 0.35, vib: 0.005, dur: 0.48 }); },
  recorder(A, f, t, o) { return blown(A, f, t, o, { h2: 0.25, h3: 0.08, breath: 0.15, vib: 0.0015, dur: 0.4 }); },
  clarinet(A, f, t, o) {   // odd harmonics: a square softened by a lowpass
    const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.04, peak: 0.07 * o.vol, d: 0.08, sus: 0.8, s: 0.3, r: 0.12 });
    const x = osc(c, 'square', f, t, end), lp = filt(c, 'lowpass', f * 4, 0.7); vibrato(c, x, f, t, end, { depth: 0.003 });
    x.connect(lp).connect(g); out(A, g, 0.25); return end;
  },
  trumpet(A, f, t, o) { return brass(A, f, t, o, { lp0: f * 1.5, lp1: f * 9, q: 2.5, vol: 0.06, dur: 0.38 }); },
  tuba(A, f, t, o) { return brass(A, f / 4, t, o, { lp0: f * 0.5, lp1: f * 2.4, q: 1.5, vol: 0.09, dur: 0.45 }); },
  sax(A, f, t, o) {
    const end = brass(A, f / 2, t, o, { lp0: f, lp1: f * 5, q: 3, vol: 0.05, dur: 0.42, vibDepth: 0.008 });
    const c = A.ctx, g = c.createGain(); env(c, g, t, { a: 0.02, peak: 0.012 * o.vol, d: 0.3 }); const n = noiseSrc(A, t, end); n.connect(filt(c, 'bandpass', 2600, 2)).connect(g); out(A, g, 0.1);
    return end;
  },
  accordion(A, f, t, o) {   // two reeds slightly apart: that wheezy beating
    const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.06, peak: 0.04 * o.vol, d: 0.1, sus: 0.85, s: 0.3, r: 0.1 });
    const lp = filt(c, 'lowpass', 3000, 0.8); for (const k of [1, 1.006]) osc(c, 'sawtooth', f * k, t, end).connect(lp);
    lp.connect(g); out(A, g, 0.2); return end;
  },
  guitar(A, f, t, o) { return pluck(A, f, t, o, { decay: 0.996, bright: 0.45, dur: 1.6, vol: 0.3, body: 220 }); },
  uke(A, f, t, o) { return pluck(A, f * 2, t, o, { decay: 0.993, bright: 0.55, dur: 1.0, vol: 0.3, body: 420 }); },
  banjo(A, f, t, o) { return pluck(A, f * 2, t, o, { decay: 0.988, bright: 0.95, dur: 0.8, vol: 0.22, body: 900, twang: true }); },
  harp(A, f, t, o) { return pluck(A, f * 2, t, o, { decay: 0.998, bright: 0.25, dur: 2.4, vol: 0.32, body: 0, rev: 0.6 }); },
  piano(A, f, t, o) {
    const c = A.ctx, g = c.createGain(), dur = 1.4, end = env(c, g, t, { a: 0.004, peak: 0.08 * o.vol, d: dur });
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 0.6);
    [[1, 1, 'triangle'], [2, 0.45, 'sine'], [3, 0.18, 'sine'], [1.003, 0.6, 'triangle']].forEach(([k, a, ty]) => { const x = osc(c, ty, f * k, t, end), gg = c.createGain(); gg.gain.value = a; x.connect(gg).connect(lp); });
    lp.connect(g); out(A, g, 0.3);
    const h = c.createGain(); env(c, h, t, { a: 0.001, peak: 0.02 * o.vol, d: 0.03 }); noiseSrc(A, t, t + 0.05).connect(filt(c, 'bandpass', 2500, 1)).connect(h); out(A, h, 0);   // the hammer
    return end;
  },
  xylophone(A, f, t, o) {   // wooden bar: fundamental + a 4th partial, short and woody
    const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.002, peak: 0.11 * o.vol, d: 0.45 });
    osc(c, 'sine', f * 2, t, end).connect(g);
    const g2 = c.createGain(); env(c, g2, t, { a: 0.002, peak: 0.04 * o.vol, d: 0.12 }); osc(c, 'sine', f * 2 * 3.93, t, end).connect(g2); out(A, g2, 0.2);
    const k = c.createGain(); env(c, k, t, { a: 0.001, peak: 0.05 * o.vol, d: 0.025 }); noiseSrc(A, t, t + 0.04).connect(filt(c, 'bandpass', 1800, 1.2)).connect(k); out(A, k, 0);   // the mallet
    out(A, g, 0.3); return end;
  },
  glock(A, f, t, o) { A.bell(f * 4, t - A.ctx.currentTime, 0.06 * o.vol, 1.3); return t + 1.3; },
  voice(A, f, t, o) {   // "la" / "oo" / "ah": a buzzy source shaped by two vowel formants
    const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.05, peak: 0.11 * o.vol, d: 0.1, sus: 0.8, s: 0.28, r: 0.15 });
    const vow = [[800, 1150], [350, 800], [700, 1100], [400, 1700]][o.step % 4];
    const x = osc(c, 'sawtooth', f, t, end); vibrato(c, x, f, t, end, { rate: 5.2, depth: 0.012, delay: 0.1 });
    const mix = c.createGain(); mix.gain.value = 1;
    for (const [fr, a] of [[vow[0], 1], [vow[1], 0.5]]) { const b = filt(c, 'bandpass', fr, 6), gg = c.createGain(); gg.gain.value = a * 2.5; x.connect(b).connect(gg).connect(mix); }
    // "l": the tongue flick at the start
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(5000, t + 0.06);
    mix.connect(lp).connect(g); out(A, g, 0.35); return end;
  },
  // ---- rhythm ----
  drums(A, f, t, o) {   // kick · hat · snare · hat, with a tom fill now and then
    const s = o.step % 8;
    if (s === 0 || s === 5) kick(A, t, o.vol);
    else if (s === 2 || s === 6) snare(A, t, o.vol);
    else if (s === 7 && Math.random() < 0.4) tom(A, t, o.vol, 140);
    hat(A, t, o.vol * (s % 2 ? 0.7 : 0.45));
    return t + 0.3;
  },
  bongo(A, f, t, o) { tom(A, t, o.vol * 0.8, o.step % 2 ? 330 : 240, 0.12); return t + 0.15; },
  tambourine(A, f, t, o) {
    const c = A.ctx; hat(A, t, o.vol * 0.6, 0.12);
    for (let i = 0; i < 3; i++) { const g = c.createGain(); env(c, g, t + i * 0.012, { a: 0.001, peak: 0.02 * o.vol, d: 0.22 }); osc(c, 'square', rand(5200, 7400), t + i * 0.012, t + 0.3).connect(filt(c, 'highpass', 4000)).connect(g); out(A, g, 0.15); }
    return t + 0.3;
  },
  maracas(A, f, t, o) {   // ch-ch: two short sandy hisses
    const c = A.ctx;
    for (const [dt, v] of [[0, 1], [0.09, 0.6]]) { const g = c.createGain(); env(c, g, t + dt, { a: 0.008, peak: 0.07 * v * o.vol, d: 0.07 }); noiseSrc(A, t + dt, t + dt + 0.1, 1.3).connect(filt(c, 'highpass', 5000, 0.8)).connect(g); out(A, g, 0.05); }
    return t + 0.2;
  },
  triangle(A, f, t, o) {
    const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.001, peak: 0.04 * o.vol, d: 2.2 });
    for (const k of [1, 2.76, 5.4]) osc(c, 'sine', 2600 * k, t, end).connect(g);
    out(A, g, 0.6); return end;
  },
  bells(A, f, t, o) { A.bell(f * 2, t - A.ctx.currentTime, 0.07 * o.vol, 2.0); A.bell(f * 3, t - A.ctx.currentTime + 0.03, 0.03 * o.vol, 1.6); return t + 2; },
};

function bowed(A, f, t, o, { body, lp, dur }) {
  const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.09, peak: 0.085 * o.vol, d: 0.1, sus: 0.85, s: dur, r: 0.18 });
  const x = osc(c, 'sawtooth', f, t, end); vibrato(c, x, f, t, end, { rate: 5.6, depth: o.miss ? 0.02 : 0.007, delay: 0.18 });
  const l = filt(c, 'lowpass', lp, 0.6), mix = c.createGain(); mix.gain.value = 0.6;
  x.connect(l); l.connect(mix);
  // chain the body peaks in series for a woody box
  let node = mix; for (const [fr, q, gain] of body) { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = fr; b.Q.value = q; b.gain.value = gain; node.connect(b); node = b; }
  node.connect(g); out(A, g, 0.4);
  // rosin: the scratch of the bow
  const r = c.createGain(); env(c, r, t, { a: 0.03, peak: 0.008 * o.vol * (o.miss ? 3 : 1), d: 0.1, sus: 0.4, s: dur, r: 0.1 }); noiseSrc(A, t, end).connect(filt(c, 'bandpass', f * 6, 3)).connect(r); out(A, r, 0.1);
  return end;
}
function blown(A, f, t, o, { h2 = 0.1, h3 = 0, breath = 0.3, vib = 0.004, dur = 0.45 }) {
  const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.06, peak: 0.07 * o.vol, d: 0.08, sus: 0.8, s: dur, r: 0.12 });
  const x = osc(c, 'sine', f * 2, t, end); vibrato(c, x, f * 2, t, end, { rate: 5, depth: vib, delay: 0.15 }); x.connect(g);
  for (const [k, a] of [[2, h2], [3, h3]]) if (a) { const y = osc(c, 'sine', f * 2 * k, t, end), gg = c.createGain(); gg.gain.value = a; y.connect(gg).connect(g); }
  out(A, g, 0.4);
  const b = c.createGain(); env(c, b, t, { a: 0.03, peak: 0.02 * breath * o.vol * (o.miss ? 2.5 : 1), d: 0.1, sus: 0.6, s: dur, r: 0.1 });
  noiseSrc(A, t, end).connect(filt(c, 'bandpass', f * 2, 8)).connect(b); out(A, b, 0.2);
  // the "chiff" of the breath starting
  const ch = c.createGain(); env(c, ch, t, { a: 0.005, peak: 0.015 * breath * o.vol, d: 0.06 }); noiseSrc(A, t, t + 0.08).connect(filt(c, 'highpass', 3000)).connect(ch); out(A, ch, 0);
  return end;
}
function brass(A, f, t, o, { lp0, lp1, q, vol, dur, vibDepth = 0.004 }) {
  const c = A.ctx, g = c.createGain(), end = env(c, g, t, { a: 0.03, peak: vol * o.vol, d: 0.08, sus: 0.85, s: dur, r: 0.1 });
  const x = osc(c, 'sawtooth', f * 2, t, end); vibrato(c, x, f * 2, t, end, { rate: 5.3, depth: vibDepth, delay: 0.2 });
  if (o.miss) x.frequency.setValueAtTime(f * 1.9, t), x.frequency.exponentialRampToValueAtTime(f * 2, t + 0.12);   // cracked note
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = q;
  lp.frequency.setValueAtTime(lp0 * 2, t); lp.frequency.exponentialRampToValueAtTime(lp1 * 2, t + 0.05); lp.frequency.exponentialRampToValueAtTime(lp1 * 1.3, t + 0.25);
  x.connect(lp).connect(g); out(A, g, 0.3); return end;
}
function pluck(A, f, t, o, { decay, bright, dur, vol, body, twang = false, rev = 0.3 }) {
  const c = A.ctx, s = c.createBufferSource(); s.buffer = pluckBuffer(A, f, { decay, bright, dur }); s.start(t); s.stop(t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(vol * o.vol * (o.miss ? 0.7 : 1), t); g.gain.setValueAtTime(vol * o.vol, t + dur - 0.1); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  let node = s;
  if (body) { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = body; b.Q.value = 1.2; b.gain.value = twang ? 9 : 5; node.connect(b); node = b; }
  node.connect(g); out(A, g, rev);
  if (o.miss) { const bz = c.createGain(); env(c, bz, t, { a: 0.002, peak: 0.02 * o.vol, d: 0.15 }); osc(c, 'square', f * 1.06, t, t + 0.2).connect(filt(c, 'lowpass', 1500)).connect(bz); out(A, bz, 0); }   // fret buzz
  return t + dur;
}
function kick(A, t, v) {
  const c = A.ctx, g = c.createGain(); env(c, g, t, { a: 0.002, peak: 0.28 * v, d: 0.32 });
  const x = c.createOscillator(); x.type = 'sine'; x.frequency.setValueAtTime(150, t); x.frequency.exponentialRampToValueAtTime(45, t + 0.18); x.start(t); x.stop(t + 0.4); x.connect(g); out(A, g, 0.05);
  const k = c.createGain(); env(c, k, t, { a: 0.001, peak: 0.05 * v, d: 0.02 }); noiseSrc(A, t, t + 0.03).connect(filt(c, 'lowpass', 3000)).connect(k); out(A, k, 0);
}
function snare(A, t, v) {
  const c = A.ctx, g = c.createGain(); env(c, g, t, { a: 0.001, peak: 0.13 * v, d: 0.18 }); noiseSrc(A, t, t + 0.22).connect(filt(c, 'highpass', 1400, 0.7)).connect(g); out(A, g, 0.2);
  const b = c.createGain(); env(c, b, t, { a: 0.001, peak: 0.1 * v, d: 0.1 }); const x = c.createOscillator(); x.type = 'triangle'; x.frequency.setValueAtTime(240, t); x.frequency.exponentialRampToValueAtTime(160, t + 0.08); x.start(t); x.stop(t + 0.15); x.connect(b); out(A, b, 0.1);
}
function hat(A, t, v, d = 0.05) { const c = A.ctx, g = c.createGain(); env(c, g, t, { a: 0.001, peak: 0.05 * v, d }); noiseSrc(A, t, t + d + 0.02, 1.5).connect(filt(c, 'highpass', 7000, 0.8)).connect(g); out(A, g, 0.05); }
function tom(A, t, v, f0 = 180, d = 0.25) {
  const c = A.ctx, g = c.createGain(); env(c, g, t, { a: 0.002, peak: 0.16 * v, d });
  const x = c.createOscillator(); x.type = 'sine'; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + d); x.start(t); x.stop(t + d + 0.05); x.connect(g); out(A, g, 0.15);
  const k = c.createGain(); env(c, k, t, { a: 0.001, peak: 0.03 * v, d: 0.03 }); noiseSrc(A, t, t + 0.04).connect(filt(c, 'bandpass', 1200)).connect(k); out(A, k, 0);
}

/**
 * Play one note (or one beat) on an instrument.
 * @param A     the AudioEngine (needs ctx, sfxBus, reverb, noiseBuf, bell)
 * @param kind  from instrumentKind()
 * @param note  MIDI note number (rhythm instruments ignore it)
 * @param opt   { vol = 1, step = beat counter, miss = a wrong / clumsy note, when = seconds from now }
 */
export function playInstrument(A, kind, note = 67, opt = {}) {
  if (!A?.ready || A.muted || !A.ctx) return;
  try {
    const voice = V[kind] || V.glock, o = { vol: opt.vol ?? 1, step: opt.step || 0, miss: !!opt.miss };
    voice(A, MIDI(note) / 2, A.ctx.currentTime + (opt.when || 0) + 0.005, o);
  } catch (e) { /* a missed note is fine */ }
}
export const INSTRUMENT_KINDS = Object.keys(V);
