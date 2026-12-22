/* Small sounds made on the spot (no sound files). Nothing plays until the player has touched or pressed something, as browsers require. */
let ctx = null, muted = false, lastAt = {};
const AC = window.AudioContext || window.webkitAudioContext;
function wake() { if (!AC || muted) return; try { if (!ctx) ctx = new AC(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {} }
for (const n of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(n, wake, true);
document.addEventListener('visibilitychange', () => { try { if (ctx && document.hidden) ctx.suspend().catch(() => {}); } catch (e) {} });
function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.03);
}
let noiseBuf = null;
function noise(dur, vol, freq, delay = 0) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + dur + 0.02);
}
const SOUNDS = {
  hit: () => { noise(0.07, 0.16, 2400); tone('triangle', 320, 150, 0.08, 0.1); },
  hurt: () => { tone('sawtooth', 220, 70, 0.22, 0.14); noise(0.12, 0.12, 900); },
  dash: () => noise(0.14, 0.08, 3200),
  slam: () => { tone('sine', 110, 38, 0.35, 0.3); noise(0.22, 0.16, 500); },
  die: () => tone('triangle', 420, 90, 0.25, 0.1),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.16, 0.12, i * 0.09)),
  clear: () => [392, 523, 659].forEach((f, i) => tone('triangle', f, f, 0.2, 0.11, i * 0.12)),
  pick: () => { tone('sine', 660, 990, 0.18, 0.12); tone('sine', 990, 1320, 0.2, 0.08, 0.1); },
  boss: () => { tone('sawtooth', 82, 62, 0.9, 0.16); tone('sine', 55, 41, 1.1, 0.22); },
  fall: () => [330, 262, 196, 131].forEach((f, i) => tone('triangle', f, f * 0.9, 0.26, 0.12, i * 0.16)),
  heal: () => tone('sine', 520, 880, 0.18, 0.1)
};
export function sfx(name) {   // never louder than a few a moment: the same sound waits 50 ms before it can play again
  if (muted || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return; const now = ctx.currentTime; if (now - (lastAt[name] || -1) < 0.05) return; lastAt[name] = now; try { SOUNDS[name](); } catch (e) {}
}
export function setMuted(v) { muted = !!v; }
