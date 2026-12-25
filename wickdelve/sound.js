/* Everything you hear passes through here: it wakes the tablet's sound, asks the workshop (forge.js, effects; music.js, the score) for what is needed,
   keeps it, and plays it from where things are: left, right, near or far. No sound files. Nothing plays until the player has touched or pressed something, as browsers require. */
import { S, V, forge } from './forge.js';
import { perform, plan, partSecs, CUE_OF } from './music.js';
import { lookOf } from './items.js';
const AC = window.AudioContext || window.webkitAudioContext, rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0], TAU = Math.PI * 2, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), seed = () => 1 + Math.random() * 1e9 | 0;
const SAME = { mossy: 'mud' }, kindOf = k => has(V, k) ? k : SAME[k] || 'mud', MUSIC_SR = 32000;

/* ---------- the workshop: two helper threads, one for effects and one for music. Where a browser refuses them, the same work is done here in slices of 3 thousandths of a second ---------- */
function lane(slow) {
  const q = []; let w = null, now = null, n = 0, state = 'new', longest = 0; const next = () => { if (now || !q.length || state === 'new') return; now = q.shift(); if (state === 'thread') w.postMessage({ id: now.id, job: now.job, a: now.a }); else slices(now); };
  const done = ch => { const j = now; now = null; if (j) { if (ch) j.ok(ch); else j.no(new Error(j.job)); } next(); };
  const slices = j => { let g; try { g = (j.job === 'music' ? perform : forge)(...j.a); } catch (e) { return done(null); } const go = () => { const t = performance.now(); let r; try { do r = g.next(); while (!r.done && performance.now() - t < 3); } catch (e) { return done(null); } longest = Math.max(longest, performance.now() - t); if (r.done) done(r.value); else setTimeout(go, slow); }; setTimeout(go, 0); };
  const here = () => { if (state === 'slices') return; state = 'slices'; if (w) { try { w.terminate(); } catch (e) {} w = null; } if (now) { const j = now; now = null; q.unshift(j); } next(); };
  const start = () => { if (w || state !== 'new') return; if (lane.off) return here(); try { w = new Worker(new URL('./soundshop.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.ready) { if (state === 'new') { state = 'thread'; next(); } } else if (now && e.data.id === now.id) done(e.data.ch); }; w.onerror = here; w.onmessageerror = here; setTimeout(() => { if (state === 'new') here(); }, 6000); } catch (e) { here(); } };
  return { ask: (job, a, soon) => new Promise((ok, no) => { const j = { id: ++n, job, a, ok, no }; if (soon) q.unshift(j); else q.push(j); start(); next(); }), get state() { return state; }, get left() { return q.length; }, get longest() { return longest; } };
}
const shop = { fx: lane(10), music: lane(12) };
export const helpers = { shop, noThreads() { lane.off = true; } };   // for the tests
const buffer = (ac, ch, sr) => { const b = ac.createBuffer(ch.length, ch[0].length, sr); ch.forEach((c, i) => b.copyToChannel(c, i)); return b; };
const rateFor = (ac, name) => !has(S, name) || S[name][0] > 1.5 ? 32000 : ac.sampleRate;   // long soft things need fewer points
export const NAMES = Object.keys(S), BANDS = [];
export const bake = (ac, name, soon, sr = rateFor(ac, name)) => shop.fx.ask('fx', [name, sr, seed()], soon).then(ch => buffer(ac, ch, sr));

/* ---------- the desk ---------- */
export function makeDesk(ac) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, squash = (th, knee, ratio, at, rel, to) => { const c = ac.createDynamicsCompressor(); c.threshold.value = th; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = at; c.release.value = rel; c.connect(to); return c; };
  /* the music does not go through the squeeze the blows go through, so a hard fight cannot push it under */
  const top = gain(0.86, ac.destination), last = squash(-3, 2, 20, 0.001, 0.09, top), out = gain(1, last), fxAll = squash(-14, 10, 5, 0.004, 0.14, gain(0.86, out)), fxBus = gain(1.15, fxAll), scape = gain(0.9, fxAll), mus = gain(0, out);
  /* a room is an echo cut into short lengths laid end to end, each taken in on its own: taking in a long one whole would hold up a frame */
  const room = (send, to) => { let was = null; return name => bake(ac, name, true, ac.sampleRate).then(async b => { const L = Math.ceil(ac.sampleRate * 0.65), ins = [], g = gain(0, to); for (let i = 0; i < b.length; i += L) { const n = Math.min(L, b.length - i), q = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) q.copyToChannel(b.getChannelData(c).subarray(i, i + n), c); await new Promise(r => setTimeout(r, 30)); const v = ac.createConvolver(), dl = ac.createDelay(4); v.normalize = false; dl.delayTime.value = i / ac.sampleRate; v.buffer = q; dl.connect(v).connect(g); ins.push(dl); } for (const n of ins) send.connect(n); g.gain.setTargetAtTime(1, ac.currentTime, 0.3); if (was) { const [oi, og] = was; og.gain.setTargetAtTime(0, ac.currentTime, 0.4); setTimeout(() => { for (const n of oi) try { send.disconnect(n); } catch (e) {} og.disconnect(); }, 4000); } was = [ins, g]; }, () => {}); };
  const send = gain(1), musSend = gain(0.3), echo = room(send, gain(0.5, fxAll)), hall = room(musSend, out); mus.connect(musSend); let airL = -1;
  const kept = {}, busy = {}, D = { ac, out, fxBus, mus, scape, send, kept, ear: { x: 0, z: 0, yaw: 0, set: false }, playing: 0, top, ready: hall('hall'),
    land(L) { if (L !== airL) { airL = L; return echo('land' + L); } },   // each land answers in its own way
    ask(name, soon) { if (busy[name]) return busy[name]; return busy[name] = bake(ac, name, soon).then(b => { busy[name] = null; D.keep(name, b); const w = D.wait[name]; if (w) { delete D.wait[name]; if (ac.currentTime - w[0] < 0.18) w[1](b); } }, () => { busy[name] = null; }); },
    take(name) {   // a finished take of this sound, or nothing yet
      const list = kept[name]; if (!list || list.length < S[name][2]) D.ask(name, !list);
      D.used[name] = ac.currentTime; if (!list) return null; let i = Math.random() * list.length | 0; if (list.length > 1 && i === list.last) i = (i + 1) % list.length; list.last = i; return list[i]; },
    wait: {}, bytes: 0, used: {},
    keep(name, b) {   // never more takes than the recipe asks for, and never more than 24 million bytes in all: what has not been heard for longest goes first
      const l = kept[name] = kept[name] || [], size = q => q.length * q.numberOfChannels * 4; if (l.length >= S[name][2]) return; l.push(b); D.bytes += size(b); if (!D.used[name]) D.used[name] = ac.currentTime;
      while (D.bytes > 2.4e7) { let old = null; for (const n in kept) if (n !== name && (old === null || (D.used[n] || 0) < (D.used[old] || 0))) old = n; if (!old) break; for (const q of kept[old]) D.bytes -= size(q); delete kept[old]; } },
    play(name, o = {}) {
      const go = b => { const t = Math.max(ac.currentTime, o.t || 0), s = ac.createBufferSource(), g = ac.createGain(); let vol = (o.vol === undefined ? 1 : o.vol) * (o.still ? 1 : rnd(0.86, 1.12)), n = s, wetK = S[name][3]; s.buffer = b; s.playbackRate.value = (o.rate || 1) * (o.still ? 1 : rnd(0.955, 1.05));
        const E = D.ear; let pan = o.pan || 0; if (o.at && E.set) { const dx = o.at.x - E.x, dz = o.at.z - E.z, far = Math.hypot(dx, dz); vol *= 1 / (1 + Math.max(0, far - 2.5) * 0.11); wetK *= 1 + far * 0.06; pan = far > 0.6 ? Math.max(-1, Math.min(1, (dx * Math.cos(E.yaw) - dz * Math.sin(E.yaw)) / Math.max(3.5, far))) * 0.8 : 0; if (far > 7) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 15000 - far * 700); n.connect(f); n = f; } }
        g.gain.value = vol; n.connect(g); n = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(o.to || fxBus); if (wetK && !o.to) { const w = ac.createGain(); w.gain.value = wetK * vol * 1.25; s.connect(w).connect(send); } D.playing++; s.onended = () => { D.playing--; }; s.start(t); };
      if (D.playing > 30 && !o.to) return; const b = D.take(name); if (b) go(b); else if (!o.to) D.wait[name] = [ac.currentTime, go]; }
  };
  return D;
}

/* ---------- the music ----------
   One clock for each piece, cut into parts two bars long. Each layer of a part is played by the band a few seconds before it is due, laid in on the beat, and let go of afterwards. */
const MIX = { menu: { calm: 1 }, camp: { calm: 0.95 }, wild: { calm: 1 }, fight: { calm: 0.42, fight: 0.85 }, boss: { calm: 0, fight: 0.68, guard: 0.85 } };
let early = null; setTimeout(() => { if (musicOn && !muted && !ctx && AC) early = shop.music.ask('music', ['title', 'calm', 0, MUSIC_SR]); if (early) early.catch(() => {}); }, 1200);   // the title's first bars are ready before the first touch
export function makeMusic(d) {
  const ac = d.ac, at = {}, M = { cur: null, bytes: 0, late: 0, made: 0 }; let mode = '';
  const player = (cue, now) => { const g = ac.createGain(), secs = partSecs(cue), P = { cue, g, secs, from: at[cue] || 0, t0: -1, layers: {}, dead: false }; g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(1, now, 0.35); g.connect(d.mus);
    const layer = name => P.layers[name] = P.layers[name] || (() => { const lg = ac.createGain(); lg.gain.value = 0; lg.connect(g); return { g: lg, got: {}, vol: 0 }; })();
    P.set = (name, v, t, k) => { const l = layer(name); if (l.vol === v) return; l.vol = v; l.g.gain.setTargetAtTime(v, t, k); };
    P.want = (name, part) => { const l = layer(name); if (l.got[part]) return; l.got[part] = 1; const had = early && cue === 'title' && name === 'calm' && !part ? early : null; early = null; (had || shop.music.ask('music', [cue, name, part, MUSIC_SR], name !== 'calm' || part === P.from)).then(ch => { if (P.dead) return; M.made++; const b = buffer(ac, ch, MUSIC_SR), size = ch.length * ch[0].length * 4, s = ac.createBufferSource(), sg = ac.createGain(), t = ac.currentTime; if (P.t0 < 0) P.t0 = t + 0.06 - (part - P.from) * secs; const due = P.t0 + (part - P.from) * secs, start = Math.max(due, t + 0.03), off = start - due; if (off >= b.duration - 0.1) return; if (off > 0.05) { M.late++; sg.gain.setValueAtTime(0.0001, start); sg.gain.linearRampToValueAtTime(1, start + 0.09); } s.buffer = b; s.connect(sg).connect(l.g); M.bytes += size; s.onended = () => { M.bytes -= size; s.disconnect(); sg.disconnect(); l.got[part] = 2; P.live.delete(s); }; s.start(start, off); (P.live = P.live || new Set()).add(s); }, () => { l.got[part] = 0; }); };
    P.tick = (t, names) => { const part = P.t0 < 0 ? P.from : P.from + Math.max(0, Math.floor((t - P.t0) / secs)), left = P.t0 < 0 ? secs : P.t0 + (part - P.from + 1) * secs - t; at[cue] = part + 1; for (const n of names) { P.want(n, part); if (left < 5.5 && P.t0 >= 0) P.want(n, part + 1); } for (const n in P.layers) for (const k in P.layers[n].got) if (+k < part - 1) delete P.layers[n].got[k]; };
    P.end = (t, k) => { P.dead = true; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, k); if (P.live) for (const s of P.live) try { s.stop(t + k * 6); } catch (e) {} setTimeout(() => { try { g.disconnect(); } catch (e) {} }, (k * 6 + 1) * 1000); };
    return P; };
  M.tick = (L, m, now = ac.currentTime, I = {}) => {   /* m: menu, camp, wild, fight, boss */
    L = ((L % 6) + 6) % 6; const cue = m === 'menu' ? 'title' : m === 'camp' ? 'camp' : CUE_OF[L], mix = MIX[m] || MIX.wild; if (!M.cur || M.cur.cue !== cue) { if (M.cur) M.cur.end(now, 0.9); M.cur = player(cue, now); for (const n in mix) M.cur.set(n, mix[n], now, 0.05); }
    const hot = m === 'fight' || m === 'boss'; if (m !== mode) { const was = mode; mode = m; if (hot && was !== 'fight' && was !== 'boss') d.play('sting', { to: d.mus, vol: 0.8, still: true }); }
    for (const n of ['calm', 'fight', 'guard']) if (mix[n] || M.cur.layers[n]) M.cur.set(n, mix[n] || 0, now, hot ? 0.18 : 1.1);
    const names = Object.keys(mix).filter(n => mix[n]); if (m === 'wild' && I.near) names.push('fight'); M.cur.tick(now, names);   // something is close: have the fight ready, so it can break out on the beat
  };
  return M;
}

/* ---------- the land around you: its bed, its creatures far off, the camp fire, and your own heart when you are nearly dead ---------- */
const CALLS = [['crow', 'crow', 'wolf'], ['toad', 'toad', 'drip', 'drip'], ['rumble', 'icecrack'], ['wolf', 'icecrack', 'icecrack'], ['owl', 'branch', 'crow'], ['chime', 'whisper', 'owl']];
function makeScape(d) {
  const ac = d.ac, bedG = ac.createGain(), fireG = ac.createGain(), fireP = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); bedG.gain.value = 0; fireG.gain.value = 0; bedG.connect(d.scape); fireG.connect(fireP).connect(d.scape); let bed = null, bedL = -1, call = 0, idle = 0, beat = 0, fire = null, asked = false;
  const loop = (b, to) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 0.8); s.connect(g).connect(to); s.start(0, Math.random() * b.duration); return { s, g }; };
  return { tick(L, m, I, now = ac.currentTime) {
    L = ((L % 6) + 6) % 6; if (L !== bedL) { bedL = L; d.land(L); const was = bed; bed = null; if (was) { was.g.gain.setTargetAtTime(0, now, 0.8); was.s.stop(now + 5); } bake(ac, 'bed' + L).then(b => { if (bedL === L) bed = loop(b, bedG); }, () => {}); call = now + 7; }
    const loud = m === 'menu' ? 0.3 : m === 'boss' ? 0.25 : m === 'fight' ? 0.45 : m === 'camp' ? 0.5 : 0.8; bedG.gain.setTargetAtTime(loud, now, 1.2);
    if (!asked && I.fire) { asked = true; bake(ac, 'fireloop').then(b => { fire = loop(b, fireG); }, () => { asked = false; }); }
    { let v = 0, pan = 0; if (I.fire) { const E = d.ear, dx = I.fire[0] - E.x, dz = I.fire[1] - E.z, far = Math.hypot(dx, dz); v = far > 22 ? 0 : 1.25 / (1 + Math.max(0, far - 1.5) * 0.45); pan = (dx * Math.cos(E.yaw) - dz * Math.sin(E.yaw)) / Math.max(3, far) * 0.7; } fireG.gain.setTargetAtTime(v, now, 0.25); if (fireP.pan) fireP.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.2); }
    if (now > call) { call = now + rnd(9, 21); if (m === 'wild' || m === 'camp') { const a = rnd(0, TAU); d.play(any(CALLS[L]), { vol: rnd(0.5, 1), pan: Math.sin(a) * 0.8 }); } }   /* something, somewhere out there */
    if (now > idle && I.near) { idle = now + rnd(3.5, 8); d.play('idle_' + kindOf(I.near.kind), { at: I.near, rate: I.near.small ? 1.15 : 1 }); }
    if (I.low && m !== 'menu') { if (now > beat) { beat = now + 0.95 + I.low * 0.5; d.play('heart', { vol: 1 - I.low * 0.6, still: true }); } } else beat = 0;
  } };
}

/* ---------- waking the tablet's sound ----------
   An iPhone or iPad treats a web page's sound as a mere effect: the ringer switch, or silent mode, turns it all off. Saying "this is playback", as a film or a song would, stops that.
   Older ones do not know the word, so a silent sound clip is also kept playing, which has the same result. */
let ctx = null, E = null, muted = false, musicOn = true, MU = null, Z = null, lastAt = {}, girl = false, heavy = 0, queue = [], warmed = 0, hush = null, touched = false, tried = 0, clock = [0, 0];
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
const playback = () => { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} };
function silentClip() {
  if (!APPLE && !silentClip.force) return; try { if (!hush) { const n = 4000, u = new Uint8Array(44 + n).fill(128), v = new DataView(u.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      hush = document.createElement('audio'); hush.loop = true; hush.preload = 'auto'; hush.setAttribute('playsinline', ''); hush.setAttribute('x-webkit-airplay', 'deny'); hush.disableRemotePlayback = true; hush.onerror = () => { hush.onerror = null; hush.src = URL.createObjectURL(new Blob([u], { type: 'audio/wav' })); }; hush.src = 'data:audio/wav;base64,' + btoa(String.fromCharCode(...u)); try { if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: 'Wickdelve' }); } catch (e) {} }
    if (hush.paused) { const p = hush.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} }
const FIRST = ['pick', 'step0', 'swing', 'cut', 'swingaxe', 'chop', 'loose', 'draw', 'stab', 'dash', 'hop', 'hit', 'hurt', 'hurtf', 'sting', 'slam', 'drop', 'effort', 'effortf', 'heave', 'bolt', 'zap', 'gather', 'growl_mud', 'die_mud', 'yelp_mud', 'growl_moth', 'die_moth', 'clang', 'crunch', 'finish', 'level', 'heal', 'drink', 'page', 'latch', 'gear', 'coin', 'gem', 'chest', 'kindle', 'fire', 'frost', 'ember', 'storm', 'gloom', 'shatter', 'blaze', 'thunder', 'rot', 'heart', 'rig0', 'rig1', 'rig2', 'boss', 'clear', 'toll', 'growl_frog', 'die_frog', 'growl_shell', 'die_shell', 'growl_puff', 'die_puff', 'growl_tick', 'die_tick', 'growl_chant', 'die_chant', 'growl_soot', 'die_soot', 'growl_dig', 'die_dig', 'gear_blade', 'gear_leather', 'gear_mail', 'gear_plate', 'socket', 'map'];
function warm() {   // makes the common sounds one after another, the most needed first; the rest are made the first time they are wanted, and more takes of each as they are used
  if (!E || warmed) return; warmed = 1; queue = [...FIRST, ...FIRST.slice(0, 26)]; const go = () => { const n = queue.shift(); if (!n) { warmed = 2; return; } if ((E.kept[n] || []).length >= S[n][2]) return go(); E.ask(n).then(() => setTimeout(go, 5)); }; go();
}
function wake() { touched = true; if (!AC || muted) return; try { playback(); if (!ctx) { ctx = new AC(); E = makeDesk(ctx); ctx.onstatechange = () => { if (ctx.state !== 'running' && !document.hidden && !muted) setTimeout(back, 350); }; warm(); } silentClip(); if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} }
/* after a phone call, another app, a locked screen: come back as soon as we are let, and again at the next touch if we were refused */
function back() { try { if (!ctx || muted || document.hidden) return; playback(); silentClip(); if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} }
function rest() { try { if (hush) hush.pause(); if (ctx && ctx.state !== 'closed') ctx.suspend().catch(() => {}); } catch (e) {} }
for (const n of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown']) addEventListener(n, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else back(); }); addEventListener('pagehide', rest); addEventListener('pageshow', back); addEventListener('focus', back);
function watch() {   // now and then an iPad says it is playing while its clock stands still: give it a nudge
  if (!ctx || muted || document.hidden) return; const t = performance.now(); if (t - tried < 1600) return; tried = t; if (ctx.state !== 'running') return back(); if (clock[0] === ctx.currentTime && t - clock[1] > 1500) ctx.suspend().then(() => ctx.resume()).catch(() => {}); clock = [ctx.currentTime, t]; }
const live = () => !muted && ctx && E && ctx.state === 'running', GAP = { hit: 0.06, step: 0.1, growl: 0.22, yelp: 0.35, idle: 1, pick: 0.05, effort: 0.6, fire: 1.4, kindle: 1, gear: 0.1 };

/* ---------- what the game calls ---------- */
export const heard = [];   // the last few sounds asked for, for the tests
const ALSO = { click: 'pick', tap: 'pick', tab: 'page', open: 'latch', close: 'latch', book: 'page', equip: 'gear', wear: 'gear', bonfire: 'kindle', light: 'kindle', lidthump: 'lid', thump: 'lid', error: 'deny', no: 'deny', buy: 'coin', sell: 'coin', arrowhit: 'stab', arrow: 'stuck', parry: 'clang', guard: 'block', gempick: 'gem', gemin: 'socket', roar: 'boss', levelup: 'level', heartbeat: 'heart', footstep: 'step0' };
const MADE = { sword: 'blade', axes: 'blade', bow: 'wood', rod: 'wood', cap: ['cloth', 'plate', 'plate'], coat: ['leather', 'mail', 'plate'], grips: ['cloth', 'plate', 'plate'], boots: ['leather', 'plate', 'plate'] }, madeOf = it => { if (typeof it === 'string') return has(S, 'gear_' + it) ? it : has(MADE, it) ? [].concat(MADE[it])[0] : ''; const m = MADE[it.t || it.s]; return Array.isArray(m) ? m[lookOf(it)] : m || ''; };   // what a thing is made of decides how it sounds
/* name, how big the thing is (0 small to 1 a guardian), and where it happens: anything with x and z, and a kind if it is a monster. For 'gear' the second one may be the item itself, or cloth, leather, mail, plate, blade or wood */
export function sfx(name, a, at) {
  if (has(ALSO, name)) name = ALSO[name]; if (name === 'gear' && a && typeof a !== 'number') { let m = ''; try { m = madeOf(a); } catch (e) {} a = 0; if (m) name = 'gear_' + m; }
  if (at && at.kind && (name === 'growl' || name === 'die' || name === 'yelp')) { const k = kindOf(at.kind), v = V[k]; if (name === 'yelp' && v.big) return; if (name === 'die') play1(v.big ? 'dropbig' : k === 'shell' || k === 'tick' || k === 'dig' ? 'dropbone' : 'drop', { at, vol: v.big ? 1 : 0.8, t: E ? E.ac.currentTime + (v.big ? 1.05 : 0.45) : 0 }, 0.1); return play1(name + '_' + k, { at, rate: at.elite ? 0.86 : 1 }, GAP[name] || 0.06, name); }
  if (name === 'growl') name = 'growl_mud'; else if (name === 'die') name = 'die_mud'; else if (name === 'yelp') name = 'yelp_mud'; else if (girl && (name === 'hurt' || name === 'fall' || name === 'effort')) name += 'f';
  play1(name, { at, rate: typeof a === 'number' && a ? 1.06 - 0.16 * a : 1 }, GAP[name] || (/^step/.test(name) ? 0.1 : 0.05));
}
function play1(name, o, gap, key = name) { if (heard.push(name) > 60) heard.shift(); if (!has(S, name) || !live()) return; const now = ctx.currentTime; if (now - (lastAt[key] === undefined ? -9 : lastAt[key]) < gap) return; lastAt[key] = now; try { E.play(name, o); } catch (e) {} }
/* a footfall: the ground, and whatever you wear moving with it. weight: 0 cloth and leather, 1 mail, 2 plate; left out, it goes by what mood() was told you wear */
export function step(land, hard, at, weight = heavy) { play1('step' + (((land % 6) + 6) % 6), { at, vol: hard * (1 + weight * 0.12), rate: 1 - weight * 0.05 }, 0.1); if (live() && (weight || Math.random() < 0.4)) try { E.play('rig' + weight, { at, vol: hard * (weight ? 0.9 : 0.6) * rnd(0.6, 1), t: ctx.currentTime + rnd(0.01, 0.04) }); } catch (e) {} }
const weightOf = w => { const k = w && w.look, n = s => k && w[s] >= 0 ? k[s] || 0 : 0; return Math.min(2, Math.max(n('coat'), n('boots') ? 2 : 0, n('coat') ? 0 : n('grips') ? 1 : 0)); };
/* called several times a second. I: { ear: [x, z, yaw], fire: [x, z] or null, near: a monster not fighting yet, low: 0 to 1 how much of the last third of life is left, girl, worn: what run.build.worn() gives } */
export function mood(land, mode, I = {}) { girl = !!I.girl; if (I.worn) heavy = weightOf(I.worn); watch(); if (!live()) return; try { if (I.ear) { [E.ear.x, E.ear.z, E.ear.yaw] = I.ear; E.ear.set = true; } if (musicOn) { if (!MU) { MU = makeMusic(E); E.mus.gain.setTargetAtTime(1, ctx.currentTime, 0.4); } MU.tick(land, mode, ctx.currentTime, I); } (Z = Z || makeScape(E)).tick(land, mode, I); } catch (e) {} }
export function setMusic(v) { musicOn = !!v; if (E && MU) E.mus.gain.setTargetAtTime(musicOn ? 1 : 0, ctx.currentTime, 0.2); }
export function setMuted(v) { muted = !!v; if (muted) rest(); else if (touched) wake(); }
export const desk = () => ({ ctx, E, M: MU, Z, warmed, shop, hush });   // for the tests
