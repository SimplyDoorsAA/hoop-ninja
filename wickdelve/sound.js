/* Every sound and all the music, made on the spot (no sound files). Nothing plays until the player has touched or pressed something, as browsers require.
   Each sound is built once, in the background, from many layers (a recipe below), brought to its proper loudness, and kept. Playing it is then almost free,
   however rich it is, so a crowded fight costs the tablet next to nothing. Sounds come from where things are: left, right, near or far. */
const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0], TAU = Math.PI * 2;
const curve = (() => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 2.6); return c; })();
let noise = null; const noiseData = sr => { if (!noise) { noise = new Float32Array(sr * 2); for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1; } return noise; };

/* ---------- the instruments the recipes are made from ---------- */
function makeKit(ac, dest) {
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); nb.copyToChannel ? nb.copyToChannel(noiseData(ac.sampleRate), 0) : nb.getChannelData(0).set(noiseData(ac.sampleRate));
  const env = (g, t, at, dur, vol) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(at + 0.02, dur)); };
  const filt = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; return b; }, gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  const D = { ac, dest, filt, gain,
    tone(type, f0, f1, dur, vol, o = {}) { const t = 0.004 + (o.delay || 0), q = ac.createOscillator(), g = gain(0); q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + (o.fall || dur)); env(g, t, o.at || 0.005, dur, vol); let n = q; if (o.lp) { const f = filt('lowpass', o.lp); n.connect(f); n = f; } if (o.grit) { const s = ac.createWaveShaper(); s.curve = curve; const pre = gain(o.grit === true ? 1 : o.grit); n.connect(pre).connect(s); n = s; } n.connect(g).connect(o.to || dest); q.start(t); q.stop(t + dur + 0.05); return q; },
    hiss(dur, vol, f0, f1, o = {}) { const t = 0.004 + (o.delay || 0), s = ac.createBufferSource(), f = filt(o.kind || 'lowpass', f0, o.q || 0.8), g = gain(0); s.buffer = nb; s.loop = true; f.frequency.setValueAtTime(f0, t); if (o.mid) { f.frequency.exponentialRampToValueAtTime(o.mid, t + dur * 0.45); } f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, o.at || 0.003, dur, vol); s.connect(f).connect(g).connect(o.to || dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return f; },
    metal(f, dur, vol, o = {}) { const set = o.set || [[1, 1], [2.32, 0.6], [3.87, 0.42], [5.41, 0.25], [7.9, 0.12]]; for (const [k, v] of set) { D.tone('sine', f * k, f * k * 0.996, dur / Math.sqrt(k), vol * v, o); D.tone('sine', f * k * 1.006, f * k * 1.002, dur / Math.sqrt(k), vol * v * 0.6, o); } },   /* struck iron: the notes in it do not fit each other, and each one beats slowly against its twin */
    /* a throat: a rough buzzing note pushed through the shape of a mouth, which is what makes a noise sound alive */
    voice(o) { const t = 0.004 + (o.delay || 0), dur = o.dur, end = t + dur, out = gain(0), drive = ac.createWaveShaper(), mix = gain(1), am = gain(1); drive.curve = curve; const F = o.f;
      const place = (q, k) => { q.frequency.setValueAtTime(F[0] * k, t); for (let i = 1; i < F.length; i++) q.frequency.linearRampToValueAtTime(F[i] * k, t + dur * i / (F.length - 1)); };
      for (const [k, v, type] of o.osc || [[1, 0.6, 'sawtooth'], [1.008, 0.4, 'sawtooth'], [0.5, 0.3, 'square']]) { const q = ac.createOscillator(), g = gain(v); q.type = type; place(q, k); if (o.jit) { const j = ac.createBufferSource(), jf = filt('lowpass', o.jitHz || 26), jg = gain(F[0] * o.jit * 9); j.buffer = nb; j.loop = true; j.connect(jf).connect(jg).connect(q.frequency); j.start(t, Math.random()); j.stop(end + 0.05); } if (o.vib) { const l = ac.createOscillator(), lg = gain(F[0] * o.vib); l.frequency.value = o.vibHz || 5.4; l.connect(lg).connect(q.frequency); l.start(t); l.stop(end + 0.05); } q.connect(g).connect(mix); q.start(t); q.stop(end + 0.05); }
      if (o.breath) { const s = ac.createBufferSource(), g = gain(o.breath); s.buffer = nb; s.loop = true; s.connect(g).connect(mix); s.start(t, Math.random()); s.stop(end + 0.05); }
      if (o.rough) { const l = ac.createOscillator(), lg = gain(o.roughK || 0.6); l.type = 'triangle'; l.frequency.setValueAtTime(o.rough, t); l.frequency.linearRampToValueAtTime(o.rough * (o.roughEnd || 0.7), end); am.gain.value = 1 - (o.roughK || 0.6) * 0.5; l.connect(lg).connect(am.gain); l.start(t); l.stop(end + 0.05); }
      const pre = gain(o.drive || 1); mix.connect(am).connect(pre).connect(drive);
      for (const [f, q, v] of o.fm) { const b = filt('bandpass', f, q), g = gain(v * Math.sqrt(q)); b.frequency.setValueAtTime(f * (o.open0 || 1), t); if (o.open) b.frequency.linearRampToValueAtTime(f * o.open, t + dur * 0.35); b.frequency.linearRampToValueAtTime(f * (o.shut || 0.85), end); drive.connect(b).connect(g).connect(out); }
      out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(o.vol, t + (o.at || 0.04)); out.gain.setValueAtTime(o.vol, t + dur * (o.hold || 0.45)); out.gain.exponentialRampToValueAtTime(0.0008, end); out.connect(o.to || dest); return out; },
    crackle(n, span, vol, lo, hi, o = {}) { for (let i = 0; i < n; i++) D.hiss(rnd(0.006, o.long || 0.03), vol * rnd(0.25, 1) ** 1.6, rnd(lo, hi), lo * 0.6, { delay: (o.delay || 0) + span * Math.random() ** (o.early || 1), kind: 'bandpass', q: o.q || 2.5, to: o.to }); },
    bubble(n, span, vol, o = {}) { for (let i = 0; i < n; i++) { const f = rnd(o.lo || 160, o.hi || 520); D.tone('sine', f, f * rnd(1.5, 2.4), rnd(0.03, 0.08), vol * rnd(0.4, 1), { delay: (o.delay || 0) + span * Math.random(), at: 0.008 }); } },
    creak(dur, f0, f1, vol, body = [420, 980, 1900], o = {}) { const t = 0.004 + (o.delay || 0), q = ac.createOscillator(), j = ac.createBufferSource(), jf = filt('lowpass', 9), jg = gain(f0 * 2.4), g = gain(0); q.type = 'sawtooth'; q.frequency.setValueAtTime(f0, t); q.frequency.linearRampToValueAtTime(f1, t + dur); j.buffer = nb; j.loop = true; j.connect(jf).connect(jg).connect(q.frequency); j.start(t, Math.random()); j.stop(t + dur + 0.05); for (const [i, f] of body.entries()) { const b = filt('bandpass', f * rnd(0.93, 1.07), 9), v = gain(2.6 / (i + 1)); q.connect(b).connect(v).connect(g); } g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.linearRampToValueAtTime(vol * 0.7, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur); g.connect(o.to || dest); q.start(t); q.stop(t + dur + 0.05); },   /* wood, rope and hinges: a slow stick and slip, ringing in the body of the thing */
    pluck(f, dur, vol, o = {}) { const sr = ac.sampleRate, n = sr * dur | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.max(2, Math.round(sr / f)), ring = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * (o.bright || 0.5); ring[i] = lp; } const keep = o.keep || 0.996; for (let i = 0, k = 0; i < n; i++, k = (k + 1) % N) { d[i] = ring[k]; ring[k] = keep * 0.5 * (ring[k] + ring[(k + 1) % N]); } for (let i = 0; i < n; i++) d[i] *= 1 - (i / n) ** 2; const s = ac.createBufferSource(), g = gain(vol); s.buffer = b; s.connect(g).connect(o.to || dest); s.start(0.004 + (o.delay || 0)); },
    thump(f, vol, dur = 0.2, o = {}) { D.tone('sine', f * 2.1, f * 0.85, dur, vol * 0.72, { fall: dur * 0.35, grit: 1.8, ...o }); D.tone('triangle', f * 5.2, f * 2, dur * 0.6, vol * 0.8, { fall: dur * 0.3, grit: 1.2, ...o }); D.hiss(dur * 0.45, vol * 0.5, 900, 260, { ...o, kind: 'bandpass', q: 0.9, at: 0.002 }); }   /* a blow with a body to it: enough middle in it that a tablet's small speakers can carry it */
  };
  return D;
}

/* ---------- blows, by what lands them ---------- */
const meat = (d, v, delay = 0) => { d.hiss(0.13, v, 1500, 260, { delay, q: 1.2 }); d.crackle(7, 0.12, v * 0.8, 600, 1900, { delay: delay + 0.015, long: 0.035, q: 1.6 }); d.bubble(3, 0.09, v * 0.35, { delay: delay + 0.03 }); };   // something wet giving way
const bone = (d, v, delay = 0) => { for (const t of [0, 0.018, 0.041]) { d.hiss(0.028, v, rnd(1700, 3100), 900, { delay: delay + t + rnd(0, 0.01), kind: 'bandpass', q: 5 }); d.tone('triangle', rnd(700, 1200), 380, 0.03, v * 0.5, { delay: delay + t }); } };
const steel = (d, f, dur, v, delay = 0) => d.metal(f, dur, v, { delay, set: [[1, 1], [1.51, 0.5], [2.76, 0.8], [4.07, 0.35], [5.4, 0.5], [8.1, 0.2]] });
const HE = { f: [128, 150, 96], fm: [[640, 5, 1], [1080, 7, 0.7], [2450, 9, 0.35]], osc: [[1, 0.7, 'sawtooth'], [1.004, 0.4, 'sawtooth']] }, SHE = { f: [225, 262, 178], fm: [[820, 5, 1], [1270, 7, 0.75], [2900, 9, 0.4]], osc: [[1, 0.7, 'sawtooth'], [1.004, 0.4, 'triangle']] };
const hero = (d, V, k, dur, o = {}) => d.voice({ ...V, f: V.f.map(q => q * k * rnd(0.96, 1.05)), dur, vol: 0.5, breath: 0.35, jit: 0.02, rough: 44, roughK: 0.25, open0: 0.8, open: 1.1, shut: 0.8, at: 0.018, hold: 0.35, ...o });

/* recipe: [seconds, loudness, how many different takes, how much echo, the making of it] */
const S = {
  /* swings */
  swing: [0.34, 0.075, 4, 0.1, d => { d.hiss(0.24, 0.5, 520, 900, { mid: rnd(2300, 3100), kind: 'bandpass', q: 1.3, at: 0.09 }); d.hiss(0.16, 0.16, 4200, 6500, { kind: 'bandpass', q: 3, at: 0.08, delay: 0.03 }); d.tone('sine', rnd(1900, 2300), 2700, 0.2, 0.018, { at: 0.09, delay: 0.03 }); }],   // a long blade: air, and a faint ring along the edge
  swingaxe: [0.32, 0.08, 4, 0.1, d => { d.hiss(0.2, 0.55, 320, 520, { mid: rnd(1200, 1600), kind: 'bandpass', q: 1.2, at: 0.07 }); d.hiss(0.14, 0.25, 700, 2600, { kind: 'bandpass', q: 1.6, at: 0.05, delay: 0.06 }); d.creak(0.09, 60, 90, 0.05); }],
  heave: [0.5, 0.1, 3, 0.12, d => { d.hiss(0.4, 0.55, 240, 420, { mid: rnd(1500, 1900), kind: 'bandpass', q: 1.1, at: 0.17 }); d.hiss(0.3, 0.25, 900, 3300, { kind: 'bandpass', q: 1.5, at: 0.16, delay: 0.05 }); d.tone('sine', 150, 90, 0.34, 0.1, { at: 0.14 }); }],
  effort: [0.3, 0.075, 4, 0.08, d => hero(d, HE, 0.92, rnd(0.17, 0.25))], effortf: [0.3, 0.07, 4, 0.08, d => hero(d, SHE, 0.95, rnd(0.17, 0.24))],
  /* what each weapon does when it lands */
  hit: [0.4, 0.16, 4, 0.1, d => { d.thump(95, 0.5, 0.17); d.hiss(0.05, 0.5, 3600, 900); meat(d, 0.42, 0.012); }],
  cut: [0.45, 0.17, 5, 0.12, d => { d.hiss(0.045, 0.5, 6200, 2400, { kind: 'bandpass', q: 1 }); d.hiss(0.14, 0.34, 2900, 700, { kind: 'bandpass', q: 1.3, delay: 0.01 }); d.thump(100, 0.4, 0.15, { delay: 0.008 }); meat(d, 0.42, 0.03); steel(d, rnd(1050, 1300), 0.28, 0.018, 0.005); }],   // a slice, a thud, and a trace of ringing steel
  chop: [0.45, 0.18, 5, 0.12, d => { d.thump(78, 0.62, 0.21); d.hiss(0.05, 0.5, 2300, 500); bone(d, 0.28, 0.02); meat(d, 0.45, 0.035); steel(d, rnd(560, 680), 0.12, 0.02); }],   // heavier and duller: wood behind iron, and bone under it
  stab: [0.4, 0.15, 5, 0.1, d => { d.thump(140, 0.42, 0.1); d.hiss(0.03, 0.55, 4800, 1400); d.tone('triangle', rnd(270, 320), 190, 0.09, 0.2); for (let i = 0; i < 5; i++) d.tone('triangle', 96 + i, 90, 0.05, 0.1 * (1 - i / 5), { delay: 0.05 + i * 0.026 }); meat(d, 0.24, 0.01); }],   // the arrow goes in, and its shaft shivers
  crunch: [0.6, 0.21, 4, 0.18, d => { d.thump(62, 0.75, 0.3); d.hiss(0.07, 0.55, 3400, 500); bone(d, 0.5, 0.012); bone(d, 0.34, 0.07); meat(d, 0.6, 0.04); }],
  clang: [0.8, 0.13, 4, 0.25, d => { steel(d, rnd(470, 620), 0.7, 0.13); d.hiss(0.035, 0.6, 7000, 2500); d.thump(150, 0.3, 0.1); d.crackle(5, 0.12, 0.12, 4000, 8000, { delay: 0.02 }); }],
  finish: [1.4, 0.24, 2, 0.3, d => { d.thump(52, 0.9, 0.7); d.hiss(0.12, 0.7, 5200, 500); bone(d, 0.6, 0.02); bone(d, 0.4, 0.1); meat(d, 0.8, 0.05); steel(d, 300, 1.2, 0.05); d.hiss(0.9, 0.16, 700, 90, { delay: 0.1 }); }],
  slam: [1, 0.22, 4, 0.22, d => { d.thump(46, 0.9, 0.5); d.hiss(0.05, 0.4, 2600, 500); d.hiss(0.45, 0.4, 800, 90); d.hiss(0.3, 0.5, 700, 300, { kind: 'bandpass', q: 0.8 }); d.crackle(18, 0.6, 0.4, 300, 1700, { delay: 0.06, early: 2, long: 0.05 }); }],   // earth jumping, then stones pattering down
  drop: [0.7, 0.14, 3, 0.12, d => { d.thump(64, 0.6, 0.25); d.hiss(0.2, 0.35, 900, 120); d.thump(80, 0.3, 0.16, { delay: 0.16 }); d.hiss(0.3, 0.12, 1800, 300, { delay: 0.05 }); }],   // a body meeting the ground
  /* bow */
  draw: [0.75, 0.05, 3, 0.04, d => { d.creak(0.6, 24, 52, 0.4, [330, 760, 1500]); d.hiss(0.4, 0.05, 900, 2100, { kind: 'bandpass', q: 2, at: 0.2 }); }],
  loose: [0.5, 0.13, 4, 0.12, d => { d.pluck(rnd(104, 116), 0.4, 0.5, { keep: 0.87, bright: 0.8 }); d.thump(170, 0.3, 0.07); d.hiss(0.28, 0.4, 3400, 900, { kind: 'bandpass', q: 1.8, at: 0.012 }); }],
  /* rods: gathering, letting go, landing */
  gather: [0.8, 0.05, 2, 0.2, d => { d.tone('sine', 196, 392, 0.7, 0.16, { at: 0.4 }); d.tone('sine', 197.5, 396, 0.7, 0.16, { at: 0.4 }); d.hiss(0.7, 0.16, 500, 3200, { kind: 'bandpass', q: 5, at: 0.5 }); }],
  bolt: [0.6, 0.12, 3, 0.2, d => { d.tone('sawtooth', 420, 130, 0.3, 0.2, { lp: 1500 }); d.thump(130, 0.35, 0.16); d.hiss(0.4, 0.34, 900, 700, { mid: 2900, kind: 'bandpass', q: 1.8, at: 0.03 }); d.metal(620, 0.4, 0.03); }],
  frost: [0.8, 0.12, 3, 0.28, d => { d.hiss(0.4, 0.34, 6400, 2600, { kind: 'bandpass', q: 1.2, at: 0.02 }); for (let i = 0; i < 8; i++) d.tone('sine', rnd(2100, 5200), rnd(1900, 4800), rnd(0.12, 0.4), 0.06, { delay: rnd(0, 0.18) }); d.thump(180, 0.22, 0.1); }],
  ember: [0.8, 0.14, 3, 0.18, d => { d.hiss(0.6, 0.7, 300, 260, { mid: 1500, at: 0.05 }); d.thump(80, 0.45, 0.25); d.crackle(18, 0.55, 0.3, 1400, 5000, { early: 1.5, delay: 0.04 }); d.tone('sawtooth', 120, 60, 0.4, 0.12, { lp: 600, grit: true }); }],
  storm: [0.8, 0.13, 3, 0.25, d => { d.crackle(34, 0.36, 0.6, 1800, 8000, { early: 1.8, long: 0.016, q: 1.2 }); d.tone('sawtooth', 118, 92, 0.34, 0.3, { lp: 3400, grit: 2 }); d.hiss(0.05, 0.8, 9000, 2200); d.thump(90, 0.4, 0.2, { delay: 0.01 }); }],
  gloom: [1, 0.12, 3, 0.35, d => { d.voice({ f: [140, 92, 70], dur: 0.8, vol: 0.4, breath: 0.9, jit: 0.03, fm: [[380, 6, 1], [820, 8, 0.7], [2300, 9, 0.2]], open0: 1.5, shut: 0.6 }); d.hiss(0.6, 0.22, 2200, 300, { kind: 'bandpass', q: 3 }); d.bubble(6, 0.5, 0.08, { lo: 120, hi: 340 }); }],
  zap: [0.6, 0.15, 3, 0.16, d => { d.thump(110, 0.5, 0.16); d.hiss(0.08, 0.6, 5200, 900); d.tone('triangle', 500, 170, 0.2, 0.2); meat(d, 0.25, 0.02); }],
  shatter: [0.9, 0.16, 4, 0.25, d => { d.hiss(0.06, 0.7, 8200, 3000, { kind: 'bandpass', q: 0.8 }); for (let i = 0; i < 16; i++) d.tone('sine', rnd(2200, 7200), rnd(2000, 6500), rnd(0.05, 0.3), 0.075, { delay: Math.random() ** 2 * 0.4 }); d.thump(130, 0.45, 0.15); bone(d, 0.3, 0.01); }],
  blaze: [1.1, 0.19, 3, 0.2, d => { d.thump(58, 0.75, 0.4); d.hiss(0.75, 0.75, 1900, 160, { at: 0.02 }); d.crackle(26, 0.8, 0.35, 1200, 5200, { delay: 0.06, early: 1.6 }); }],
  thunder: [1.6, 0.2, 3, 0.35, d => { d.crackle(30, 0.14, 1, 1600, 9000, { long: 0.02, q: 0.9 }); d.hiss(0.1, 0.9, 9000, 1500); d.thump(60, 0.8, 0.5, { delay: 0.02 }); d.hiss(1.3, 0.5, 700, 70, { delay: 0.05 }); d.crackle(20, 0.9, 0.22, 200, 900, { delay: 0.1, long: 0.09, q: 1 }); }],
  rot: [1, 0.14, 3, 0.25, d => { d.bubble(14, 0.7, 0.3, { lo: 110, hi: 420 }); d.hiss(0.7, 0.4, 1300, 260, { kind: 'bandpass', q: 1.5, at: 0.05 }); d.thump(70, 0.4, 0.25); }],
  /* the hero */
  hurt: [0.5, 0.17, 4, 0.12, d => { d.thump(88, 0.5, 0.2); meat(d, 0.35); hero(d, HE, 1.12, 0.3, { vol: 0.62, delay: 0.03 }); }], hurtf: [0.5, 0.17, 4, 0.12, d => { d.thump(88, 0.5, 0.2); meat(d, 0.35); hero(d, SHE, 1.1, 0.29, { vol: 0.62, delay: 0.03 }); }],
  fall: [3.6, 0.15, 1, 0.5, d => { hero(d, HE, 0.9, 0.9, { vol: 0.5, shut: 0.6 }); d.thump(60, 0.5, 0.3, { delay: 0.85 }); d.metal(98, 3, 0.09, { delay: 0.9 }); [196, 185, 147, 98].forEach((f, i) => d.tone('sawtooth', f, f * 0.985, 1.1, 0.12, { delay: 0.95 + i * 0.4, at: 0.12, lp: 800 })); }], fallf: [3.6, 0.15, 1, 0.5, d => { hero(d, SHE, 0.9, 0.9, { vol: 0.5, shut: 0.6 }); d.thump(60, 0.5, 0.3, { delay: 0.85 }); d.metal(98, 3, 0.09, { delay: 0.9 }); [196, 185, 147, 98].forEach((f, i) => d.tone('sawtooth', f, f * 0.985, 1.1, 0.12, { delay: 0.95 + i * 0.4, at: 0.12, lp: 800 })); }],
  dash: [0.4, 0.09, 3, 0.08, d => { d.hiss(0.3, 0.55, 700, 320, { mid: 1900, kind: 'bandpass', q: 0.9, at: 0.05 }); d.hiss(0.1, 0.25, 2600, 900, { delay: 0.01 }); d.crackle(6, 0.2, 0.14, 500, 2000, { delay: 0.05 }); }],
  drink: [0.8, 0.09, 2, 0.05, d => { d.tone('sine', 900, 620, 0.05, 0.3); d.hiss(0.05, 0.3, 2600, 900); for (const t of [0.17, 0.37, 0.57]) { d.tone('sine', 190, 420, 0.09, 0.42, { delay: t, at: 0.03 }); d.hiss(0.08, 0.16, 700, 1500, { delay: t, kind: 'bandpass', q: 3 }); } }],
  heart: [0.6, 0.13, 1, 0, d => { d.thump(58, 0.7, 0.16); d.thump(50, 0.5, 0.18, { delay: 0.23 }); }],
  /* big moments and little ones */
  level: [2, 0.09, 1, 0.45, d => { [147, 175, 220, 294, 440].forEach((f, i) => { d.pluck(f, 1.6, 0.4, { delay: i * 0.1, keep: 0.997, bright: 0.45 }); d.tone('sine', f * 2, f * 2, 1.1, 0.07, { delay: i * 0.1, at: 0.03 }); }); d.hiss(1, 0.05, 3000, 7000, { kind: 'bandpass', q: 2, at: 0.4 }); }],
  clear: [3, 0.1, 1, 0.5, d => { d.metal(147, 2.8, 0.14); [147, 220, 262].forEach((f, i) => d.tone('triangle', f, f, 1.8, 0.16, { delay: 0.1 + i * 0.2, at: 0.1 })); }],
  pick: [0.3, 0.06, 3, 0.1, d => { d.thump(210, 0.3, 0.06); d.tone('triangle', 520, 500, 0.13, 0.2, { delay: 0.012 }); d.tone('sine', 1040, 1030, 0.2, 0.07, { delay: 0.02 }); }],
  gear: [0.7, 0.1, 3, 0.2, d => { d.thump(120, 0.35, 0.12); for (let i = 0; i < 4; i++) steel(d, rnd(900, 1900), 0.22, 0.05, i * 0.06 + rnd(0, 0.03)); d.hiss(0.2, 0.14, 1800, 600); }],
  coin: [0.6, 0.08, 3, 0.15, d => { for (let i = 0; i < 6; i++) d.metal(rnd(2300, 3500), 0.16, 0.1, { delay: i * 0.05 + rnd(0, 0.03), set: [[1, 1], [1.62, 0.6], [2.71, 0.4]] }); }],
  chest: [1.5, 0.12, 1, 0.25, d => { d.thump(130, 0.4, 0.08); steel(d, 700, 0.15, 0.06); d.creak(0.8, 28, 70, 0.6, [310, 720, 1650], { delay: 0.12 }); d.thump(74, 0.5, 0.22, { delay: 0.92 }); d.hiss(0.6, 0.1, 2400, 5200, { kind: 'bandpass', q: 2, delay: 0.7, at: 0.3 }); }],
  heal: [1.2, 0.08, 1, 0.4, d => { d.hiss(0.9, 0.16, 700, 2600, { kind: 'bandpass', q: 3, at: 0.3 }); [220, 330, 440].forEach((f, i) => { d.tone('sine', f, f, 1, 0.16, { delay: i * 0.08, at: 0.12 }); d.tone('sine', f * 1.004, f * 1.004, 1, 0.12, { delay: i * 0.08, at: 0.12 }); }); }],
  boss: [4, 0.2, 1, 0.5, d => { d.metal(73, 3.8, 0.3); d.voice({ f: [58, 74, 66, 40], dur: 2.4, vol: 0.55, breath: 0.6, jit: 0.04, rough: 31, fm: [[260, 4, 1], [620, 6, 0.8], [1500, 7, 0.4], [2900, 8, 0.15]], open0: 0.7, open: 1.25, shut: 0.7, at: 0.25, delay: 0.2 }); d.thump(44, 0.8, 0.8); [98, 104].forEach(f => d.tone('sawtooth', f, f * 0.98, 2.8, 0.2, { at: 0.5, lp: 900, grit: true })); }],
  knell: [3.6, 0.16, 1, 0.5, d => { for (const [f, v] of [[98, 0.3], [116.5, 0.2], [147, 0.2], [233, 0.16], [294, 0.12], [392, 0.08]]) d.metal(f, 3.4, v); d.hiss(0.05, 0.4, 3000, 600); }],   // the Bellwright's great bell
  toll: [1.8, 0.09, 2, 0.4, d => { for (const [f, t] of [[415, 0], [523, 0.13], [370, 0.3], [415, 0.52], [523, 0.68]]) d.metal(f * rnd(0.99, 1.01), 0.9, 0.12, { delay: t }); }],
  /* the way things burn, far things, and the voices of each land */
  crow: [1.3, 0.07, 3, 0.6, d => { for (let i = 0, n = 2 + (Math.random() * 2 | 0); i < n; i++) d.voice({ f: [560, 640, 470], dur: 0.24, vol: 0.4, breath: 0.6, jit: 0.03, rough: 85, roughK: 0.8, fm: [[1150, 5, 1], [1900, 6, 0.9], [3400, 7, 0.4]], delay: i * 0.38, at: 0.03 }); }],
  wolf: [3.6, 0.06, 2, 0.8, d => { const k = rnd(0.9, 1.1); d.voice({ f: [260, 410, 430, 425, 390, 250].map(f => f * k), dur: 3.2, vol: 0.4, breath: 0.1, vib: 0.008, vibHz: 5, osc: [[1, 0.7, 'triangle'], [2, 0.12, 'sine']], fm: [[420, 3, 1], [900, 5, 0.5]], at: 0.5, hold: 0.7, drive: 0.6 }); }],
  owl: [2, 0.06, 2, 0.6, d => { const k = rnd(0.92, 1.06); for (const [t, l] of [[0, 0.22], [0.42, 0.14], [0.6, 0.5]]) d.voice({ f: [330 * k, 352 * k, 318 * k], dur: l + 0.1, vol: 0.4, breath: 0.08, osc: [[1, 0.8, 'sine'], [2, 0.1, 'sine']], fm: [[340, 2, 1]], delay: t, at: 0.06, hold: 0.6, drive: 0.5 }); }],
  toad: [1.4, 0.05, 3, 0.4, d => { const f = rnd(85, 130), n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) d.voice({ f: [f, f * 1.12, f], dur: 0.22, vol: 0.4, rough: 42, roughK: 1, fm: [[520, 7, 1], [1150, 8, 0.7]], delay: i * 0.32 }); }],
  drip: [0.5, 0.045, 4, 0.8, d => { const f = rnd(700, 1300); d.tone('sine', f, f * 1.9, 0.07, 0.4, { at: 0.012 }); if (Math.random() < 0.5) d.tone('sine', f * 0.8, f * 1.4, 0.06, 0.2, { delay: 0.16, at: 0.01 }); }],
  rumble: [3.4, 0.08, 2, 0.5, d => { d.hiss(3, 0.8, 160, 60, { mid: 320, at: 0.9 }); d.crackle(24, 2.2, 0.4, 160, 700, { long: 0.12, q: 1, delay: 0.3 }); }],
  icecrack: [1.6, 0.06, 3, 0.8, d => { d.hiss(0.03, 0.6, 5000, 1500, { kind: 'bandpass', q: 2 }); d.tone('sine', 1900, 240, 0.35, 0.3, { fall: 0.09 }); d.tone('sine', 2600, 420, 0.5, 0.16, { delay: 0.12, fall: 0.08 }); d.crackle(8, 0.7, 0.2, 1500, 5000, { delay: 0.05 }); }],
  branch: [1.6, 0.05, 3, 0.5, d => { d.creak(rnd(0.9, 1.3), rnd(16, 26), rnd(30, 44), 0.5, [260, 610, 1240]); }],
  chime: [2.4, 0.04, 3, 0.8, d => { for (let i = 0; i < 4; i++) d.tone('sine', any([880, 988, 1175, 1319, 1568]), 870, 1.4, 0.14, { delay: i * rnd(0.12, 0.3), at: 0.02, fall: 90 }); }],
  whisper: [2.2, 0.045, 3, 0.8, d => { for (let i = 0; i < 5; i++) d.voice({ f: [100, 100], osc: [], breath: 1, dur: rnd(0.16, 0.34), vol: 0.5, fm: [[rnd(500, 900), 6, 0.8], [rnd(1300, 2200), 8, 1], [rnd(3000, 4200), 7, 0.6]], delay: i * 0.36 + rnd(0, 0.08), open: rnd(0.8, 1.3), at: 0.05 }); }]
};
/* what the ground sounds like underfoot, land by land: dry turf, mud, cinders, snow, fallen leaves, moss */
const GROUND = [
  d => { d.thump(105, 0.32, 0.08); d.hiss(0.09, 0.34, 1500, 420, { at: 0.008 }); d.crackle(5, 0.09, 0.18, 1200, 3600); },
  d => { d.thump(90, 0.3, 0.1); d.hiss(0.12, 0.34, 700, 1700, { kind: 'bandpass', q: 1.8, at: 0.05, delay: 0.03 }); d.bubble(3, 0.11, 0.22, { lo: 240, hi: 620, delay: 0.02 }); },
  d => { d.thump(100, 0.26, 0.07); d.crackle(13, 0.13, 0.42, 900, 3800, { long: 0.018 }); },
  d => { d.hiss(0.15, 0.3, 1900, 1100, { kind: 'bandpass', q: 1.2, at: 0.03 }); d.crackle(17, 0.14, 0.34, 1500, 4300, { long: 0.012 }); d.thump(120, 0.2, 0.08); },
  d => { d.thump(100, 0.28, 0.07); d.crackle(12, 0.17, 0.46, 2200, 6800, { long: 0.02 }); d.hiss(0.14, 0.2, 5200, 2600, { kind: 'bandpass', q: 1, at: 0.02 }); },
  d => { d.thump(98, 0.36, 0.1); d.hiss(0.12, 0.3, 850, 260, { at: 0.012 }); }];
GROUND.forEach((f, i) => { S['step' + i] = [0.3, 0.05, 5, 0.03, d => { f(d); if (Math.random() < 0.5) steel(d, rnd(1900, 2600), 0.05, 0.012, 0.03); }]; });

/* ---------- the monsters' voices: [pitch, mouth, roughness, and whatever else makes it that monster] ---------- */
const V = {
  mud: { f: 74, fm: [[330, 4, 1], [760, 6, 0.8], [2000, 7, 0.3]], rough: 27, breath: 0.6, more: (d, L, a) => d.bubble(5 + L * 6 | 0, L, 0.2 * a) },
  frog: { f: 118, fm: [[540, 6, 1], [1180, 8, 0.8], [2400, 8, 0.3]], rough: 46, roughK: 1, breath: 0.2, more: (d, L, a) => d.bubble(3, L, 0.12 * a, { lo: 200, hi: 700 }) },
  puff: { f: 60, fm: [[240, 4, 1], [520, 5, 0.9], [1300, 5, 0.6]], rough: 17, roughK: 0.8, breath: 1.4, more: (d, L, a) => { d.bubble(9, L, 0.26 * a, { lo: 90, hi: 330 }); d.hiss(L, 0.2 * a, 1500, 500, { kind: 'bandpass', q: 1.4, at: L * 0.3 }); } },
  shell: { f: 56, fm: [[270, 4, 1], [590, 5, 0.9], [1500, 6, 0.45]], rough: 23, breath: 0.5, k: 1.25, more: (d, L, a) => { d.creak(L * 0.8, 18, 30, 0.3 * a, [380, 840, 1700]); } },
  dig: { f: 92, fm: [[440, 5, 1], [980, 6, 0.9], [2300, 7, 0.4]], rough: 36, roughK: 0.9, breath: 0.7, k: 0.75, more: (d, L, a) => d.crackle(12, L, 0.3 * a, 500, 2200, { long: 0.04 }) },
  chant: { f: 172, fm: [[430, 7, 1], [840, 9, 0.8], [2500, 10, 0.3]], breath: 0.35, vib: 0.02, k: 1.7, osc: [[1, 0.5, 'sawtooth'], [1.06, 0.45, 'sawtooth'], [0.5, 0.35, 'sawtooth']], at: 0.2, hold: 0.6 },   // two notes a hair apart that never agree
  moth: { f: 620, fm: [[1500, 5, 1], [2700, 7, 0.9], [4600, 8, 0.5]], rough: 34, roughK: 1, breath: 0.9, k: 0.8, more: (d, L, a) => { for (let i = 0; i < L * 26; i++) d.hiss(0.03, 0.14 * a, 1100, 500, { delay: i / 26, kind: 'bandpass', q: 1.2 }); } },
  soot: { f: 430, fm: [[1050, 4, 1], [2100, 6, 1], [3700, 7, 0.5]], rough: 66, roughK: 0.9, breath: 1, more: (d, L, a) => d.crackle(16, L, 0.3 * a, 1800, 5200) },
  tick: { f: 300, fm: [[1900, 7, 0.5], [3600, 8, 0.6]], rough: 90, roughK: 1, breath: 0.5, vol: 0.4, k: 0.8, more: (d, L, a) => { let t = 0; while (t < L) { d.hiss(0.012, 0.8 * a, rnd(2600, 5200), 1800, { delay: t, kind: 'bandpass', q: 6 }); t += rnd(0.02, 0.055); } } },
  twin: { f: 260, fm: [[700, 6, 1], [1700, 8, 0.8], [3300, 8, 0.4]], breath: 1, jit: 0.05, osc: [[1, 0.5, 'sawtooth'], [1.5, 0.4, 'sawtooth']], more: (d, L, a) => d.crackle(10, L, 0.2 * a, 1400, 4600) },
  mire: { f: 47, fm: [[230, 4, 1], [560, 5, 0.9], [1500, 6, 0.4]], rough: 19, breath: 0.8, k: 2, big: true, more: (d, L, a) => d.bubble(L * 16 | 0, L, 0.26 * a, { lo: 70, hi: 360 }) },
  warden: { f: 66, fm: [[560, 4, 1], [960, 6, 0.9], [2300, 7, 0.4]], rough: 29, breath: 0.6, k: 1.7, big: true },
  bell: { f: 58, fm: [[420, 4, 1], [980, 6, 0.8]], rough: 15, breath: 0.4, k: 1.9, big: true, more: (d, L, a) => d.metal(123, L * 1.2, 0.12 * a) },
  eel: { f: 52, fm: [[300, 4, 1], [820, 5, 1], [2600, 6, 0.5]], rough: 33, breath: 1.3, k: 1.8, big: true, more: (d, L, a) => { d.hiss(L, 0.4 * a, 900, 300, { mid: 2600, at: L * 0.3 }); d.bubble(14, L, 0.2 * a); } },
  dim: { f: 49, fm: [[360, 6, 1], [720, 8, 0.9], [2700, 9, 0.5]], breath: 2, rough: 9, roughK: 0.4, k: 2, big: true },
  bellows: { f: 44, fm: [[210, 3, 1], [480, 4, 1], [1250, 5, 0.6]], rough: 13, breath: 2.4, k: 2, big: true, more: (d, L, a) => { d.hiss(L, 0.7 * a, 320, 220, { mid: 1500, at: L * 0.4 }); d.creak(L * 0.8, 14, 26, 0.35 * a, [260, 600, 1300]); d.crackle(14, L, 0.2 * a, 1000, 4000); } },
  wright: { f: 88, fm: [[480, 6, 1], [1350, 8, 1], [3300, 8, 0.6]], rough: 58, roughK: 1, breath: 0.6, k: 1.6, big: true, more: (d, L, a) => { d.creak(L * 0.9, 34, 90, 0.35 * a, [620, 1400, 2900]); d.crackle(26, L, 0.35 * a, 2400, 5200, { long: 0.012, q: 6 }); } },
  astro: { f: 131, fm: [[400, 8, 1], [880, 10, 0.8], [2600, 12, 0.5]], breath: 0.6, vib: 0.015, vibHz: 4, k: 2.2, big: true, osc: [[1, 0.4, 'sawtooth'], [1.5, 0.3, 'sawtooth'], [1.06, 0.3, 'sawtooth'], [0.5, 0.3, 'sawtooth']], at: 0.4, hold: 0.6, more: (d, L, a) => { for (const f of [1568, 1661, 2349]) d.tone('sine', f, f * 0.99, L, 0.05 * a, { at: L * 0.4 }); } },
  pilgrim: { f: 147, fm: [[620, 9, 1], [1240, 10, 0.8], [3100, 12, 0.7]], breath: 0.8, jit: 0.02, k: 1.8, big: true, osc: [[1, 0.5, 'triangle'], [1.06, 0.4, 'sawtooth']], more: (d, L, a) => { for (let i = 0; i < 12; i++) d.tone('sine', rnd(1700, 5200), rnd(1700, 5000), rnd(0.2, 0.7), 0.05 * a, { delay: rnd(0, L * 0.7) }); } },
  tide: { f: 41, fm: [[220, 3, 1], [540, 4, 1], [1700, 5, 0.7]], rough: 11, breath: 2, k: 2.2, big: true, more: (d, L, a) => { d.hiss(L * 1.1, 0.8 * a, 300, 260, { mid: 2300, at: L * 0.45 }); d.bubble(16, L, 0.2 * a, { lo: 80, hi: 420 }); } }
};
const ACT = {   // the shape of the breath: [seconds, pitch over time, how loud its extras are, loudness, takes]
  growl: v => [0.62, [0.8, 1.25, 1.1], 1, v.big ? 0.17 : 0.12, 3], idle: v => [0.8, [0.9, 1, 0.8], 0.7, 0.045, 3], yelp: () => [0.22, [1.5, 1.7, 1.1], 0.6, 0.1, 3], die: v => [1.05, [1.35, 1.5, 0.9, 0.5], 1, v.big ? 0.2 : 0.13, v.big ? 1 : 3] };
for (const k in V) for (const act in ACT) { const v = V[k], [len, shape, extra, loud, takes] = ACT[act](v), L = len * (v.k || 1) * (act === 'die' && v.big ? 1.25 : 1); if (act === 'yelp' && v.big) continue;
  S[act + '_' + k] = [L + 0.25, loud, takes, act === 'idle' ? 0.35 : 0.16, d => { const p = rnd(0.92, 1.09), D = L * rnd(0.92, 1.05); d.voice({ jit: 0.035, vol: 0.5, ...v, f: shape.map(s => v.f * s * p), dur: D, open0: act === 'growl' ? 0.7 : 1, open: act === 'idle' ? 0.95 : 1.3, shut: 0.7, at: act === 'yelp' ? 0.015 : v.at || D * 0.18, hold: v.hold || 0.45 }); if (v.more) v.more(d, D * 0.78, extra); }]; }
const SAME = { mossy: 'mud' }, kindOf = k => V[k] ? k : SAME[k] || 'mud';

/* ---------- things that go on and on ---------- */
/* a bed for each land, twice as wide as one speaker: wind first, then what lives there */
const swell = (d, node, hz, depth, base) => { const l = d.ac.createOscillator(), g = d.gain(depth); l.frequency.value = hz; l.connect(g).connect(node.gain); node.gain.value = base; l.start(); };
const windy = (d, f, q, vol, hz, drift) => { for (const side of [-1, 1]) { const s = d.ac.createBufferSource(), b = d.filt('bandpass', f * (1 + side * 0.07), q), g = d.gain(vol), p = d.ac.createStereoPanner ? d.ac.createStereoPanner() : d.gain(1); s.buffer = d.long; s.loop = true; if (p.pan) p.pan.value = side * 0.8; const l = d.ac.createOscillator(), lg = d.gain(f * drift); l.frequency.value = hz; l.connect(lg).connect(b.frequency); l.start(side > 0 ? 0 : 0.01); swell(d, g, hz * (side > 0 ? 2 : 1), vol * 0.45, vol); s.connect(b).connect(g).connect(p).connect(d.dest); s.start(0, side > 0 ? 0.3 : 1.7); } };
const crickets = (d, f, vol, rate, pan) => { const p = d.ac.createStereoPanner ? d.ac.createStereoPanner() : d.gain(1); if (p.pan) p.pan.value = pan; p.connect(d.dest); for (let t = rnd(0, 0.4); t < BED; t += rate) for (let i = 0; i < 3; i++) d.tone('sine', f, f * 0.99, 0.035, vol * rnd(0.6, 1), { delay: t + i * 0.045, at: 0.01, to: p }); };
const BED = 8, BEDS = [
  d => { windy(d, 340, 1.1, 0.5, 1 / 8, 0.35); windy(d, 1500, 0.8, 0.07, 1 / 4, 0.3); },
  d => { windy(d, 230, 1, 0.34, 1 / 8, 0.25); crickets(d, 3300, 0.035, 0.62, -0.6); crickets(d, 2750, 0.028, 0.81, 0.7); for (let i = 0; i < 5; i++) d.bubble(2, 0.2, 0.05, { delay: rnd(0, 7), lo: 260, hi: 700 }); },
  d => { windy(d, 180, 0.9, 0.6, 1 / 8, 0.3); windy(d, 700, 1, 0.12, 1 / 4, 0.4); d.crackle(38, 7.8, 0.13, 1100, 4600, { long: 0.02 }); },
  d => { windy(d, 520, 1.4, 0.42, 1 / 8, 0.45); windy(d, 1350, 9, 0.16, 1 / 4, 0.22); windy(d, 3800, 0.7, 0.05, 1 / 8, 0.2); },
  d => { windy(d, 300, 1, 0.34, 1 / 8, 0.3); windy(d, 4200, 0.7, 0.1, 1 / 4, 0.2); d.crackle(20, 7.6, 0.07, 2600, 6200, { long: 0.03 }); crickets(d, 4100, 0.016, 1.13, 0.5); },
  d => { windy(d, 210, 1, 0.3, 1 / 8, 0.25); crickets(d, 4400, 0.024, 0.53, -0.7); crickets(d, 3700, 0.02, 0.71, 0.6); crickets(d, 5200, 0.012, 0.97, 0.1); for (const f of [392, 587]) d.tone('sine', f, f, 7.6, 0.03, { at: 3.8 }); }];
const CALLS = [['crow', 'crow', 'wolf'], ['toad', 'toad', 'drip', 'drip'], ['rumble', 'icecrack'], ['wolf', 'icecrack', 'icecrack'], ['owl', 'branch', 'crow'], ['chime', 'whisper', 'owl']];
const FIRE = d => { const s = d.ac.createBufferSource(), f = d.filt('lowpass', 420), g = d.gain(0.4); s.buffer = d.long; s.loop = true; swell(d, g, 1 / 2, 0.1, 0.36); s.connect(f).connect(g).connect(d.dest); s.start(); d.crackle(70, 7.8, 0.6, 900, 5200, { long: 0.022 }); d.crackle(9, 7.6, 0.9, 500, 1900, { long: 0.05 }); };

/* ---------- the players in the band: one note each, played at any pitch ---------- */
const mouth = (d, f, dur, vow, vol) => { for (const [k, v] of [[1, 1], [1.007, 0.8], [0.994, 0.8]]) d.voice({ f: [f * k, f * k], dur, vol: vol * v, breath: 0.12, vib: 0.007, vibHz: rnd(4.6, 5.8), osc: [[1, 0.6, 'sawtooth']], fm: vow, at: dur * 0.28, hold: 0.62, shut: 0.92, drive: 0.7 }); };
const BAND = {
  drum: [1.2, 0.26, 2, d => { d.thump(66, 0.9, 0.55); d.hiss(0.06, 0.5, 1600, 300); d.hiss(0.4, 0.12, 420, 90); }], tom: [0.7, 0.18, 2, d => { d.thump(116, 0.8, 0.3); d.hiss(0.05, 0.4, 2300, 600); }], rim: [0.2, 0.07, 3, d => { d.hiss(0.03, 0.6, 3600, 1900, { kind: 'bandpass', q: 3 }); d.tone('triangle', 820, 700, 0.03, 0.4); }],
  low: [5, 0.12, 1, d => { for (const [k, v] of [[1, 0.5], [1.005, 0.4], [0.995, 0.4], [2.003, 0.22]]) d.tone('sawtooth', 110 * k, 110 * k, 4.8, v * 0.4, { at: 1.4, lp: 900, fall: 99 }); }],   // bowed, slow
  saw: [0.42, 0.13, 3, d => { for (const k of [1, 1.006, 2.01]) d.tone('sawtooth', 110 * k, 110 * k, 0.3, 0.3 / k, { at: 0.016, lp: 1500, fall: 99 }); d.hiss(0.05, 0.16, 2400, 1200, { kind: 'bandpass', q: 1.5 }); }],   // bowed, short and hard
  choir: [6, 0.11, 1, d => mouth(d, 220, 5.8, [[400, 8, 1], [800, 10, 0.55], [2600, 12, 0.18]], 0.3)], ah: [2.6, 0.13, 1, d => mouth(d, 220, 2.4, [[700, 6, 1], [1150, 8, 0.7], [2700, 10, 0.3]], 0.3)],
  harp: [2.6, 0.1, 2, d => d.pluck(220, 2.5, 0.6, { keep: 0.9975, bright: 0.35 })], bell: [4.4, 0.07, 1, d => d.metal(220, 4.2, 0.3)],
  horn: [2.6, 0.12, 1, d => { for (const k of [1, 1.004]) d.tone('sawtooth', 110 * k, 110 * k, 2.4, 0.4, { at: 0.22, lp: 700, fall: 99, grit: 0.8 }); d.hiss(0.3, 0.04, 500, 900, { kind: 'bandpass', q: 2, at: 0.1 }); }]
};

/* ---------- building a sound ahead of time ---------- */
let long = null;
function render(ac, secs, make, loud, wide) {
  const sr = ac.sampleRate, oc = new OAC(wide ? 2 : 1, Math.ceil(secs * sr), sr), d = makeKit(oc, oc.destination);
  if (wide || secs > 6) { if (!long) { const n = sr * 4; long = new Float32Array(n); for (let i = 0; i < n; i++) long[i] = Math.random() * 2 - 1; } const b = oc.createBuffer(1, long.length, sr); b.getChannelData(0).set(long); d.long = b; }
  make(d); const done = b => { if (loud) level(b, loud); return b; };
  return new Promise((ok, no) => { oc.oncomplete = e => ok(done(e.renderedBuffer)); try { const p = oc.startRendering(); if (p && p.catch) p.catch(no); } catch (e) { no(e); } });
}
function level(b, loud) {   // bring it to its place: the loudest 40 thousandths of a second decide, as they do for the ear
  const w = b.sampleRate * 0.04 | 0; let top = 0, peak = 0; for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = new Float32Array(x.length); let lp = 0; const kk = 1 - Math.exp(-TAU * 170 / b.sampleRate); for (let i = 0; i < x.length; i++) { lp += (x[i] - lp) * kk; y[i] = x[i] - lp * 0.8; }   /* the deep end counts for little: a tablet hardly plays it */ for (let i = 0; i + w <= y.length; i += w >> 1) { let s = 0; for (let j = i; j < i + w; j += 2) s += y[j] * y[j]; if (s > top) top = s; } for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > peak) peak = v; } }
  const k = Math.min(loud / Math.max(1e-5, Math.sqrt(top / (w / 2))), 0.97 / Math.max(1e-5, peak)), end = b.sampleRate * 0.012 | 0; for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), n = x.length; for (let i = 0; i < n; i++) x[i] *= k * (i >= n - end ? (n - i) / end : 1); }
}
function seamless(ac, b, tail) {   // folds the end over the start, so a loop has no join
  const n = b.length - (tail * b.sampleRate | 0), o = ac.createBuffer(b.numberOfChannels, n, b.sampleRate), m = b.length - n; for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < n; i++) { const u = i < m ? i / m : 1; y[i] = i < m ? x[i] * Math.sin(u * Math.PI / 2) + x[n + i] * Math.cos(u * Math.PI / 2) : x[i]; } } return o;
}
export const NAMES = Object.keys(S), BANDS = Object.keys(BAND);
export const bake = (ac, name) => { const s = S[name] || null, b = BAND[name]; return s ? render(ac, s[0], s[4], s[1]) : b ? render(ac, b[0], b[3], b[1]) : name === 'fire' ? render(ac, BED + 1, FIRE, 0.1).then(q => seamless(ac, q, 1)) : render(ac, BED + 1, BEDS[+name.slice(3)], 0.1, true).then(q => seamless(ac, q, 1)); };

/* ---------- the desk ---------- */
export function makeDesk(ac) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.16; { const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.6; const top = gain(0.88, ac.destination); lim.connect(hp).connect(top); }
  const out = gain(1, lim), fxBus = gain(1.25, out), mus = gain(0, out), scape = gain(1, out), echo = ac.createConvolver(), wet = gain(0.55, out); echo.connect(wet);
  { const n = ac.sampleRate * 2.2 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.4 * u); d[i] = lp * Math.pow(1 - u, 3.4); } for (const [t, v] of [[0.061, 0.5], [0.097, -0.4], [0.143, 0.34], [0.21, -0.24]]) { const at = (t + c * 0.007) * ac.sampleRate | 0; for (let i = 0; i < 90; i++) d[at + i] += v * (1 - i / 90) * (Math.random() * 2 - 1); } } echo.buffer = b; }   /* open country: a few early answers from trees and rock, then a long dark tail */
  const send = gain(1, echo), musSend = gain(0.5, echo); mus.connect(musSend);
  const kept = {}, busy = {}, D = { ac, out, fxBus, mus, scape, send, kept, ear: { x: 0, z: 0, yaw: 0, set: false }, playing: 0,
    take(name) {   // a finished take of this sound, or nothing yet
      const list = kept[name], want = S[name] ? S[name][2] : BAND[name][2]; if ((!list || list.length < want) && !busy[name]) { busy[name] = true; bake(ac, name).then(b => { D.keep(name, b); busy[name] = false; const w = D.wait[name]; if (w) { delete D.wait[name]; if (ac.currentTime - w[0] < 0.16) w[1](b); } }, () => {}); }
      D.used[name] = ac.currentTime; if (!list) return null; let i = Math.random() * list.length | 0; if (list.length > 1 && i === list.last) i = (i + 1) % list.length; list.last = i; return list[i]; },
    wait: {}, bytes: 0, used: {},
    keep(name, b) {   // never more takes than the recipe asks for, and never more than 40 million bytes in all: what has not been heard for longest goes first
      const want = S[name] ? S[name][2] : BAND[name][2], l = kept[name] = kept[name] || [], size = q => q.length * q.numberOfChannels * 4; if (l.length >= want) return; l.push(b); D.bytes += size(b); if (!D.used[name]) D.used[name] = ac.currentTime;
      while (D.bytes > 4e7) { let old = null; for (const n in kept) if (n !== name && S[n] && (old === null || (D.used[n] || 0) < (D.used[old] || 0))) old = n; if (!old) break; for (const q of kept[old]) D.bytes -= size(q); delete kept[old]; } },
    play(name, o = {}) {
      const go = b => { const t = Math.max(ac.currentTime, o.t || 0), s = ac.createBufferSource(), g = ac.createGain(); let vol = o.vol === undefined ? 1 : o.vol, n = s, wetK = S[name] ? S[name][3] : 0; s.buffer = b; s.playbackRate.value = (o.rate || 1) * (o.still ? 1 : rnd(0.955, 1.05));
        const E = D.ear; let pan = o.pan || 0; if (o.at && E.set) { const dx = o.at.x - E.x, dz = o.at.z - E.z, far = Math.hypot(dx, dz); vol *= 1 / (1 + Math.max(0, far - 2.5) * 0.11); wetK *= 1 + far * 0.06; pan = far > 0.6 ? Math.max(-1, Math.min(1, (dx * Math.cos(E.yaw) - dz * Math.sin(E.yaw)) / Math.max(3.5, far))) * 0.8 : 0; if (far > 7) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 15000 - far * 700); n.connect(f); n = f; } }
        g.gain.value = vol; n.connect(g); n = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(o.to || fxBus); if (wetK && !o.to) { const w = ac.createGain(); w.gain.value = wetK * vol * 1.25; s.connect(w).connect(send); } D.playing++; s.onended = () => { D.playing--; }; s.start(t); };
      if (D.playing > 30 && !o.to) return; const b = D.take(name); if (b) go(b); else if (!o.to) D.wait[name] = [ac.currentTime, go]; }
  };
  return D;
}

/* ---------- the music ----------
   Bowed strings and voices move slowly through each land's own chords, with a bell or a horn far off. By the camp fire someone plucks a harp.
   When a fight starts drums and short hard strings come in, and a guardian brings the choir and the horns. */
const LANDS = [   // root (against A = 220), the scale, and the chords as steps of it
  { r: -7, s: [0, 2, 3, 5, 7, 8, 10], c: [0, 5, 3, 4] }, { r: -8, s: [0, 1, 3, 5, 7, 8, 10], c: [0, 1, 0, 6] }, { r: -9, s: [0, 1, 4, 5, 7, 8, 10], c: [0, 1, 3, 1] },
  { r: -5, s: [0, 2, 3, 5, 7, 9, 10], c: [0, 3, 0, 6] }, { r: -6, s: [0, 2, 3, 5, 7, 8, 11], c: [0, 3, 5, 4] }, { r: -10, s: [0, 2, 3, 6, 7, 8, 10], c: [0, 2, 5, 1] }];
export function makeMusic(d) {
  const ac = d.ac, bus = v => { const x = ac.createGain(); x.gain.value = v; x.connect(d.mus); return x; }, calmG = bus(0), fightG = bus(0); let land = -1, A = LANDS[0], mode = '', next = 0, beat = 0, slow = 0, chord = 0, line = 0, motif = 0, riff = [];
  const note = (step, oct = 0) => { const n = A.s.length, o = Math.floor(step / n); return Math.pow(2, (A.r + A.s[((step % n) + n) % n] + 12 * (o + oct)) / 12); };
  const on = (name, t, rate, vol, to) => d.play(name, { t, rate, vol, to, still: true });
  const newRiff = () => { riff = [0, 0, any([2, 4, 1]), 0, 0, any([4, 5]), any([2, 3]), 1]; };
  return { tick(L, m, now = ac.currentTime) {   /* m: menu, camp, wild, fight, boss */
    L = ((L % 6) + 6) % 6; if (L !== land) { land = L; A = LANDS[L]; slow = Math.min(slow, now + 0.5); newRiff(); }
    if (m !== mode) { const fight = m === 'fight' || m === 'boss', was = mode; mode = m; calmG.gain.setTargetAtTime(fight ? 0.35 : m === 'camp' ? 0.8 : m === 'menu' ? 1 : 0.75, now, 1.2); fightG.gain.setTargetAtTime(fight ? 1 : 0, now, fight ? 0.2 : 1.1); if (fight && was !== 'fight' && was !== 'boss') { next = now + 0.08; beat = 0; newRiff(); on('drum', now + 0.05, 0.8, 1, fightG); } if (was === '') { slow = now + 0.6; motif = now + 9; } }
    if (now > slow - 0.3) { const t = Math.max(now, slow), c = A.c[chord++ % 4], bar = mode === 'menu' ? 6.4 : 7.2;   /* the slow layer: root and fifth low down, one voice moving above */
      on('low', t, note(c, -1) * 1, 0.8, calmG); on('low', t + 0.4, note(c + 4, -1), 0.5, calmG); on('low', t + 0.8, note(c, 0), 0.32, calmG); const top = any([c + 2, c + 4, c + 6]); if (mode !== 'camp') { on('choir', t + 1, note(top, -1), 0.5, calmG); if (Math.random() < 0.55) on('choir', t + bar / 2, note(top + any([-1, 1]), -1), 0.34, calmG); }
      if (mode === 'camp' || mode === 'menu') { const run = [0, 2, 4, 7, 6, 4, 2, 4]; for (let i = 0; i < 8; i++) if (i % 2 === 0 || Math.random() < 0.6) on('harp', t + 0.5 + i * bar / 8 + rnd(0, 0.03), note(c + run[i], 0), rnd(0.3, 0.55), calmG); }
      slow = t + bar; }
    if (now > motif && mode !== 'fight' && mode !== 'boss') { motif = now + rnd(19, 34); const s = any([[0, 4, 3], [7, 6, 4], [4, 5, 2], [0, 2, 1]]); if (Math.random() < 0.5) s.forEach((q, i) => on('bell', now + 0.1 + i * 1.5, note(q, 0), 0.6 - i * 0.12, calmG)); else s.forEach((q, i) => on('horn', now + 0.1 + i * 1.35, note(q, 0), 0.34, calmG)); }
    if (mode !== 'fight' && mode !== 'boss') return;
    const big = mode === 'boss', step = 60 / (big ? 126 : 104) / 2; if (next < now - 1) next = now;
    while (next < now + 0.35) { const b = beat % 16, bar = beat >> 4, t = next, c = A.c[(bar >> 1) % 4];
      if ((big ? [0, 3, 6, 8, 11, 14] : bar % 2 ? [0, 6, 8, 14] : [0, 6, 8]).includes(b)) on('drum', t, b === 0 ? 0.95 : 1.05, b === 0 ? 1 : 0.7, fightG); if (big ? [2, 5, 10, 13, 15].includes(b) : [4, 12, 15].includes(b)) on('tom', t, b === 15 ? 1.2 : 1, 0.6, fightG); if (b % 2 === 1 || b % 4 === 2) on('rim', t, 1, b % 4 === 2 ? 0.7 : 0.35, fightG); if (bar % 4 === 3 && b >= 12) on('tom', t + step / 2, 1.1 + (b - 12) * 0.08, 0.5, fightG);
      if (big || b % 2 === 0 || b === 7) on('saw', t, note(c + riff[b % 8], b % 8 === 0 ? -1 : 0), b % 4 === 0 ? 0.85 : 0.55, fightG);
      if (b === 0 && (big || bar % 2 === 0)) { on('low', t, note(c, -1) * 1, 0.7, fightG); if (big) { on('ah', t, note(c, 0), 0.7, fightG); on('ah', t, note(c + 2, 0), 0.5, fightG); } }
      if (big && b === 8) { on('ah', t, note(c + any([3, 4, 1]), 0), 0.6, fightG); if (bar % 2) on('horn', t, note(c, 0), 0.7, fightG); } else if (!big && bar % 4 === 2 && b === 0) on('horn', t, note(c, 0), 0.5, fightG);
      beat++; next += step; if (b === 15 && bar % 8 === 7) newRiff(); }
  } };
}

/* ---------- the land around you: its bed, its creatures far off, the camp fire, and your own heart when you are nearly dead ---------- */
function makeScape(d) {
  const ac = d.ac, bedG = ac.createGain(), fireG = ac.createGain(), fireP = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); bedG.gain.value = 0; fireG.gain.value = 0; bedG.connect(d.scape); fireG.connect(fireP).connect(d.scape); let bed = null, bedL = -1, call = 0, idle = 0, beat = 0, fire = null, asked = false;
  const loop = (b, to) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 0.8); s.connect(g).connect(to); s.start(); return { s, g }; };
  return { tick(L, m, I, now = ac.currentTime) {
    L = ((L % 6) + 6) % 6; if (L !== bedL) { bedL = L; const was = bed; bed = null; if (was) { was.g.gain.setTargetAtTime(0, now, 0.8); was.s.stop(now + 5); } bake(ac, 'bed' + L).then(b => { if (bedL === L) bed = loop(b, bedG); }, () => {}); call = now + 7; }
    const loud = m === 'menu' ? 0.25 : m === 'boss' ? 0.22 : m === 'fight' ? 0.4 : m === 'camp' ? 0.5 : 0.8; bedG.gain.setTargetAtTime(loud, now, 1.2);
    if (!asked) { asked = true; bake(ac, 'fire').then(b => { fire = loop(b, fireG); }, () => {}); }
    { let v = 0, pan = 0; if (I.fire) { const E = d.ear, dx = I.fire[0] - E.x, dz = I.fire[1] - E.z, far = Math.hypot(dx, dz); v = far > 22 ? 0 : 1.1 / (1 + Math.max(0, far - 1.5) * 0.45); pan = (dx * Math.cos(E.yaw) - dz * Math.sin(E.yaw)) / Math.max(3, far) * 0.7; } fireG.gain.setTargetAtTime(v, now, 0.25); if (fireP.pan) fireP.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.2); }
    if (now > call) { call = now + rnd(9, 21); if (m === 'wild' || m === 'camp') { const a = rnd(0, TAU); d.play(any(CALLS[L]), { vol: rnd(0.5, 1), pan: Math.sin(a) * 0.8 }); } }   /* something, somewhere out there */
    if (now > idle && I.near) { idle = now + rnd(3.5, 8); d.play('idle_' + kindOf(I.near.kind), { at: I.near, rate: I.near.small ? 1.15 : 1 }); }
    if (I.low && m !== 'menu') { if (now > beat) { beat = now + 0.95 + I.low * 0.5; d.play('heart', { vol: 1 - I.low * 0.6, still: true }); } } else beat = 0;
  } };
}

/* ---------- what the game calls ---------- */
let ctx = null, E = null, muted = false, musicOn = true, M = null, Z = null, lastAt = {}, girl = false, queue = [], warmed = 0;
const FIRST = ['pick', 'step0', 'swing', 'cut', 'swingaxe', 'chop', 'loose', 'draw', 'stab', 'dash', 'hit', 'hurt', 'hurtf', 'slam', 'drop', 'effort', 'effortf', 'heave', 'bolt', 'zap', 'gather', 'growl_mud', 'die_mud', 'growl_moth', 'die_moth', 'low', 'choir', 'harp', 'drum', 'tom', 'rim', 'saw', 'clang', 'crunch', 'finish', 'level', 'heal', 'drink', 'frost', 'ember', 'storm', 'gloom', 'shatter', 'blaze', 'thunder', 'rot', 'gear', 'coin', 'heart', 'boss', 'ah', 'horn', 'bell', 'clear', 'chest', 'toll', 'knell', 'growl_frog', 'die_frog', 'growl_shell', 'die_shell', 'growl_puff', 'die_puff', 'growl_tick', 'die_tick', 'growl_chant', 'die_chant', 'growl_soot', 'die_soot', 'growl_dig', 'die_dig'];
function warm() {   // builds the common sounds one after another in the background, the most needed first; the rest are built the first time they are heard of
  if (!E || warmed) return; warmed = 1; queue = [...FIRST]; for (let i = 1; i < 3; i++) for (const n of FIRST) if ((S[n] ? S[n][2] : BAND[n][2]) > i) queue.push(n);
  const go = () => { const n = queue.shift(); if (!n) { warmed = 2; return; } const e = E; if ((e.kept[n] || []).length >= (S[n] ? S[n][2] : BAND[n][2])) { setTimeout(go, 0); return; } bake(e.ac, n).then(b => { e.keep(n, b); setTimeout(go, 15); }, () => setTimeout(go, 200)); }; go();
}
function wake() { if (!AC || !OAC || muted) return; try { if (!ctx) { ctx = new AC(); E = makeDesk(ctx); warm(); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {} }
for (const n of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(n, wake, true);
document.addEventListener('visibilitychange', () => { try { if (ctx) { if (document.hidden) ctx.suspend().catch(() => {}); else if (!muted) ctx.resume().catch(() => {}); } } catch (e) {} });
const live = () => !muted && ctx && E && ctx.state === 'running', GAP = { hit: 0.06, step: 0.1, growl: 0.22, yelp: 0.35, idle: 1, pick: 0.05, effort: 0.6 };
export const heard = [];   // the last few sounds asked for, for the tests
/* name, how big the thing is (0 small to 1 a guardian), and where it happens: anything with x and z, and a kind if it is a monster */
export function sfx(name, a, at) {
  if (at && at.kind && (name === 'growl' || name === 'die' || name === 'yelp')) { const k = kindOf(at.kind), v = V[k]; if (name === 'yelp' && v.big) return; if (name === 'die') play1('drop', { at, vol: v.big ? 1.3 : 0.8, rate: v.big ? 0.75 : 1.05, t: E ? E.ac.currentTime + (v.big ? 1.05 : 0.45) : 0 }, 0.1); return play1(name + '_' + k, { at, rate: at.elite ? 0.86 : 1 }, GAP[name] || 0.06, name); }
  if (name === 'growl') name = 'growl_mud'; else if (name === 'die') name = 'die_mud'; else if (girl && (name === 'hurt' || name === 'fall' || name === 'effort')) name += 'f';
  play1(name, { at, rate: a ? 1.06 - 0.16 * a : 1 }, GAP[name] || (/^step/.test(name) ? 0.1 : 0.05));
}
function play1(name, o, gap, key = name) { if (heard.push(name) > 60) heard.shift(); if (!S[name] || !live()) return; const now = ctx.currentTime; if (now - (lastAt[key] === undefined ? -9 : lastAt[key]) < gap) return; lastAt[key] = now; try { E.play(name, o); } catch (e) {} }
export function step(land, hard, at) { play1('step' + (((land % 6) + 6) % 6), { vol: hard, rate: 1 }, 0.1); }
/* called several times a second. I: { ear: [x, z, yaw], fire: [x, z] or null, near: a monster not fighting yet, low: 0 to 1 how much of the last third of life is left, girl } */
export function mood(land, mode, I = {}) { girl = !!I.girl; if (!live()) return; try { if (I.ear) { [E.ear.x, E.ear.z, E.ear.yaw] = I.ear; E.ear.set = true; } if (musicOn) { if (!M) { M = makeMusic(E); E.mus.gain.setTargetAtTime(0.42, ctx.currentTime, 1.5); } M.tick(land, mode); } (Z = Z || makeScape(E)).tick(land, mode, I); } catch (e) {} }
export function setMusic(v) { musicOn = !!v; if (E && M) E.mus.gain.setTargetAtTime(musicOn ? 0.42 : 0, ctx.currentTime, 0.25); }
export function setMuted(v) { muted = !!v; if (muted) { try { if (ctx) ctx.suspend().catch(() => {}); } catch (e) {} } else wake(); }
export const desk = () => ({ ctx, E, M, Z, warmed });   // for the tests
