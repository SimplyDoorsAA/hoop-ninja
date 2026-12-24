/* Every sound and all the music, made on the spot (no sound files). Nothing plays until the player has touched or pressed something, as browsers require. */
const AC = window.AudioContext || window.webkitAudioContext, rnd = (a, b) => a + Math.random() * (b - a);
let ctx = null, E = null, muted = false, musicOn = true, lastAt = {};
/* the desk everything runs through: effects and music each have a slider, both feed one echo and one limiter, so many blows at once never crackle */
export function makeDesk(ac) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.18; lim.connect(ac.destination);
  const out = gain(0.8, lim), fxBus = gain(1.8, out), mus = gain(0, out), echo = ac.createConvolver(), wet = gain(0.5, out); echo.connect(wet);
  { const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * u); d[i] = lp * Math.pow(1 - u, 3.2); } } echo.buffer = b; }   /* a long, dark, stony echo */
  const send = gain(0.22, echo), musSend = gain(0.6, echo); fxBus.connect(send); mus.connect(musSend);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const curve = (() => { const c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.6); return c; })();
  const env = (g, t, at, dur, vol) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(at + 0.02, dur)); };
  const D = { ac, out, fxBus, mus,
    tone(type, f0, f1, dur, vol, o = {}) { const t = (o.t || ac.currentTime) + (o.delay || 0), q = ac.createOscillator(), g = ac.createGain(); q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur); env(g, t, o.at || 0.006, dur, vol); let n = q; if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; } if (o.grit) { const s = ac.createWaveShaper(); s.curve = curve; n.connect(s); n = s; } n.connect(g).connect(o.to || fxBus); q.start(t); q.stop(t + dur + 0.05); return q; },
    hiss(dur, vol, f0, f1, o = {}) { const t = (o.t || ac.currentTime) + (o.delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = o.kind || 'lowpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, o.at || 0.004, dur, vol); s.connect(f).connect(g).connect(o.to || fxBus); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); },
    metal(f, dur, vol, o = {}) { for (const [k, v] of [[1, 1], [2.32, 0.6], [3.87, 0.42], [5.41, 0.25]]) D.tone('sine', f * k, f * k * 0.995, dur / Math.sqrt(k), vol * v, o); }   /* struck iron: the notes in it do not fit each other */
  };
  return D;
}
/* a: how big the thing is, 0 small to 1 a guardian */
const SOUNDS = {
  swing: d => d.hiss(rnd(0.17, 0.22), 0.3, rnd(500, 700), 2400, { kind: 'bandpass', q: 1.1, at: 0.07 }),
  heave: d => { d.hiss(0.36, 0.34, 300, 1700, { kind: 'bandpass', q: 1, at: 0.15 }); d.tone('sine', 80, 55, 0.3, 0.07, { at: 0.1 }); },
  hit: (d, a = 0) => { const p = rnd(0.88, 1.12); d.tone('sine', 150 * p, 48, 0.17, 0.36); d.hiss(0.11, 0.55, 2100 * p, 320); d.hiss(0.16, 0.2, 900, 200, { delay: 0.03 }); if (a > 0.6) d.tone('sine', 70, 34, 0.3, 0.22); },   /* a thump, a crack, and something wet after it */
  crunch: d => { const p = rnd(0.9, 1.1); d.tone('sine', 120 * p, 32, 0.34, 0.5); d.hiss(0.07, 0.42, 3200, 500); for (const t of [0.02, 0.05, 0.085]) d.hiss(0.05, 0.16, rnd(900, 1900), 300, { delay: t, kind: 'bandpass', q: 2 }); d.hiss(0.24, 0.13, 520, 120, { delay: 0.06 }); },
  clang: d => { d.metal(rnd(290, 340), 0.5, 0.085); d.hiss(0.05, 0.22, 5200, 1800); d.tone('sine', 170, 80, 0.12, 0.2); },
  die: (d, a = 0) => { const p = (1.15 - 0.5 * a) * rnd(0.88, 1.1); d.tone('sawtooth', 165 * p, 48 * p, 0.62, 0.2, { lp: 620, grit: true, at: 0.04 }); d.tone('sawtooth', 174 * p, 45 * p, 0.6, 0.12, { lp: 500, at: 0.05 }); d.hiss(0.5, 0.12, 900 * p, 150, { at: 0.05 }); d.tone('sine', 85, 36, 0.3, 0.32, { delay: 0.42 }); d.hiss(0.18, 0.14, 420, 90, { delay: 0.42 }); },   /* the last breath, then the body landing */
  growl: (d, a = 0) => { const p = (1.2 - 0.6 * a) * rnd(0.85, 1.15), q = d.tone('sawtooth', 62 * p, 96 * p, 0.55, 0.14 + 0.08 * a, { lp: 520, grit: true, at: 0.16 }), l = d.ac.createOscillator(), lg = d.ac.createGain(), t = d.ac.currentTime; l.frequency.value = rnd(21, 29); lg.gain.value = 20 * p; l.connect(lg).connect(q.frequency); l.start(t); l.stop(t + 0.6); d.hiss(0.5, 0.07, 420 * p, 800, { kind: 'bandpass', q: 1.6, at: 0.2 }); },
  knell: d => { for (const [f, v] of [[82, 0.16], [98.5, 0.1], [131, 0.08], [196, 0.05], [247, 0.035]]) d.metal(f, 3.2, v, {}); d.tone('sine', 55, 41, 2.6, 0.2, { lp: 200 }); },   /* the Bellwright's great bell */
  toll: d => { for (const [f, t] of [[415, 0], [523, 0.13], [370, 0.3], [415, 0.52], [523, 0.68]]) d.metal(f, 0.8, 0.06, { delay: t }); d.tone('sawtooth', 98, 104, 1.2, 0.08, { lp: 420, at: 0.4 }); },   /* the Dirge Ghoul's bells, and its one low note */
  hurt: d => { d.tone('sine', 130, 42, 0.26, 0.42); d.hiss(0.12, 0.26, 1100, 200); d.tone('sawtooth', 210, 105, 0.2, 0.1, { lp: 900, at: 0.02 }); },
  dash: d => { d.hiss(0.26, 0.3, 1500, 260, { kind: 'bandpass', q: 0.8, at: 0.04 }); d.tone('sine', 95, 50, 0.14, 0.12); },
  slam: d => { d.tone('sine', 88, 26, 0.6, 0.55); d.hiss(0.34, 0.32, 700, 80); d.hiss(0.5, 0.08, 2200, 300, { delay: 0.05 }); },
  loose: d => { d.tone('triangle', 210, 78, 0.16, 0.2); d.hiss(0.2, 0.13, 2600, 700, { kind: 'bandpass', q: 1.4 }); },
  bolt: d => { d.tone('sawtooth', 300, 90, 0.3, 0.09, { lp: 1200 }); d.tone('sine', 140, 60, 0.28, 0.2); d.hiss(0.32, 0.11, 700, 2600, { kind: 'bandpass', q: 1.6, at: 0.03 }); },
  finish: d => { d.tone('sine', 72, 22, 0.95, 0.6); d.hiss(0.1, 0.42, 4200, 400); d.metal(196, 1.1, 0.07); d.hiss(0.6, 0.12, 600, 90, { delay: 0.08 }); },
  level: d => [147, 175, 220, 294].forEach((f, i) => { d.tone('triangle', f, f, 1.1 - i * 0.1, 0.14, { delay: i * 0.13, at: 0.03 }); d.tone('sine', f * 2, f * 2, 0.8, 0.05, { delay: i * 0.13, at: 0.03 }); }),
  clear: d => { d.metal(110, 2.6, 0.12); [147, 220].forEach((f, i) => d.tone('triangle', f, f, 1.4, 0.1, { delay: 0.12 + i * 0.16, at: 0.08 })); },
  pick: d => { d.tone('triangle', 330, 326, 0.16, 0.16); d.tone('sine', 660, 655, 0.24, 0.05, { delay: 0.03 }); d.hiss(0.03, 0.08, 3000, 900); },
  boss: d => { d.metal(55, 4, 0.24); d.tone('sawtooth', 58, 41, 2.2, 0.24, { lp: 360, grit: true, at: 0.3 }); d.tone('sine', 41, 30, 2.4, 0.4, { at: 0.02 }); },
  fall: d => { d.metal(73, 3.4, 0.18); [147, 139, 110, 73].forEach((f, i) => d.tone('sawtooth', f, f * 0.97, 1, 0.1, { delay: i * 0.34, at: 0.08, lp: 600 })); },
  heal: d => { d.hiss(0.3, 0.08, 500, 1500, { kind: 'bandpass', q: 3, at: 0.06 }); [220, 330].forEach((f, i) => d.tone('sine', f, f, 0.6, 0.11, { delay: i * 0.1, at: 0.05 })); }
};
export const NAMES = Object.keys(SOUNDS);
export function playOn(d, name, a) { SOUNDS[name](d, a); }
/* ---------- the music: a low drone for each land, wind, a far bell; drums and strings come in when a fight starts, and harder ones for a guardian ---------- */
const LANDS = [[36.7, [0, 3, 7, 8]], [34.6, [0, 1, 5, 7]], [32.7, [0, 3, 6, 7]], [41.2, [0, 2, 3, 7]], [38.9, [0, 3, 5, 8]], [30.9, [0, 1, 6, 8]]];   // the root note and the notes the strings may use
export function makeMusic(d) {
  const ac = d.ac, g = v => { const x = ac.createGain(); x.gain.value = v; x.connect(d.mus); return x; }, calmG = g(0), fightG = g(0), windG = g(0);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 2; lp.connect(calmG); const os = [[1, 'sawtooth', 0.16], [1.006, 'sawtooth', 0.16], [2.003, 'triangle', 0.12], [3.01, 'sine', 0.05]].map(([k, type, v]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; q.gain.value = v; o.connect(q).connect(lp); o.start(); o.k = k; return o; });
  { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = 0.07; a.gain.value = 90; l.connect(a).connect(lp.frequency); l.start(); }   /* the drone breathes */
  { const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 1.8; l.frequency.value = 0.11; a.gain.value = 190; l.connect(a).connect(f.frequency); s.connect(f).connect(windG); s.start(); l.start(); }
  let land = -1, root = 36.7, scale = LANDS[0][1], mode = '', next = 0, beat = 0, bell = 0, line = 0;
  return { tick(L, m, now = ac.currentTime) {   /* m: menu, camp, wild, fight, boss */
    L = ((L % 6) + 6) % 6; if (L !== land) { land = L; [root, scale] = LANDS[L]; for (const o of os) o.frequency.setTargetAtTime(root * o.k, now, 1.2); }
    if (m !== mode) { const fight = m === 'fight' || m === 'boss', was = mode; mode = m; calmG.gain.setTargetAtTime(fight ? 0.5 : m === 'camp' ? 0.42 : 0.72, now, 1.4); windG.gain.setTargetAtTime(m === 'menu' ? 0.05 : m === 'camp' ? 0.045 : fight ? 0.04 : 0.1, now, 1.5); fightG.gain.setTargetAtTime(fight ? 1 : 0, now, fight ? 0.25 : 1.6); if (fight && was !== 'fight' && was !== 'boss') { next = now + 0.1; beat = 0; } if (!bell) bell = now + 6; }
    if (now > bell) { bell = now + rnd(17, 31); if (mode !== 'fight' && mode !== 'boss') { d.metal(root * 3, 5, 0.05, { t: now + 0.05, to: d.mus, at: 0.02 }); if (Math.random() < 0.6) { const f = root * 6 * Math.pow(2, scale[Math.random() * 4 | 0] / 12); d.tone('triangle', f, f * 0.995, 3.2, 0.045, { t: now + 1.6, to: d.mus, at: 0.9 }); } } }
    if (mode !== 'fight' && mode !== 'boss') return;
    const big = mode === 'boss', step = 60 / (big ? 116 : 92) / 2; if (next < now - 1) next = now;
    while (next < now + 0.35) { const b = beat % 16, t = next, drum = (v, f = 62) => { d.tone('sine', f * 1.7, f * 0.62, 0.42, v, { t, to: fightG }); d.hiss(0.09, v * 0.35, 900, 160, { t, to: fightG }); };
      if (big ? [0, 3, 6, 8, 11, 14].includes(b) : [0, 6, 8].includes(b)) drum(b === 0 ? 0.42 : 0.28); if (b % 4 === 2 || (big && b % 2 === 1)) d.hiss(0.05, 0.05, 2600, 900, { t, to: fightG, kind: 'bandpass' }); if (b === 15 || (big && b === 13)) drum(0.16, 96);
      if (b % (big ? 4 : 8) === 0) { line = b === 0 ? 0 : scale[1 + (Math.random() * 3 | 0)]; const f = root * 2 * Math.pow(2, line / 12), len = step * (big ? 3.8 : 7.6); for (const k of [1, 1.007]) d.tone('sawtooth', f * k, f * k, len, 0.085, { t, to: fightG, lp: big ? 620 : 430, at: 0.09 }); if (big && b === 8) d.tone('sawtooth', f * 2, f * 2.12, len * 2, 0.04, { t, to: fightG, lp: 900, at: 0.5 }); }
      beat++; next += step; }
  } };
}
let M = null;
function wake() { if (!AC || muted) return; try { if (!ctx) { ctx = new AC(); E = makeDesk(ctx); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {} }
for (const n of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(n, wake, true);
document.addEventListener('visibilitychange', () => { try { if (ctx) { if (document.hidden) ctx.suspend().catch(() => {}); else if (!muted) ctx.resume().catch(() => {}); } } catch (e) {} });
export function sfx(name, a) {   // never louder than a few a moment: the same sound waits a little before it can play again
  if (muted || !ctx || !E || ctx.state !== 'running' || !SOUNDS[name]) return; const now = ctx.currentTime; if (now - (lastAt[name] === undefined ? -1 : lastAt[name]) < (name === 'growl' ? 0.3 : 0.06)) return; lastAt[name] = now; try { SOUNDS[name](E, a); } catch (e) {}
}
export function mood(land, mode) { if (muted || !musicOn || !ctx || !E || ctx.state !== 'running') return; try { if (!M) { M = makeMusic(E); E.mus.gain.setTargetAtTime(0.42, ctx.currentTime, 1.5); } M.tick(land, mode); } catch (e) {} }
export function setMusic(v) { musicOn = !!v; if (E && M) E.mus.gain.setTargetAtTime(musicOn ? 0.42 : 0, ctx.currentTime, 0.25); }
export function setMuted(v) { muted = !!v; if (muted) { try { if (ctx) ctx.suspend().catch(() => {}); } catch (e) {} } else wake(); }
