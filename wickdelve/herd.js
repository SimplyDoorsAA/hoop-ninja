/* Which monsters and guardians are really there. Each land keeps only its own: the kinds that walk in it and its guardian. The others are let go when the hero leaves,
   shapes, pictures and all, so the game can grow by more lands without asking more memory of the device. country.js says who is needed and shows the loading screen.
   A kind that is not there leaves an empty place (a stub) in the list of monsters, which answers to everything and does nothing.
   If a body's files are slow or missing, the kind stands up in its older shaped body after a while (SLOW, for all of them together), and changes over later (bodies.js). */
import { soon } from './soon.js';
const SLOW = 20000, AT_ONCE = 2;
/* an empty place for one monster */
export const stub = kind => ({ kind, stub: true, on: false, alive: false, state: 'off', x: 0, z: 0, r: 0.5, shield: 0, stag: 0, root: null, E: {}, gone() {}, pose() {}, step() { return null; }, hit() { return { dmg: 0, front: false, dead: false }; } });

/* make(kind): a new monster, joined to the world. again(m): the first of its kind has grown its elite's growths anew. all: keep every kind (the tests' stand) */
export function makeHerd({ scene, mobs, make, again, SKINS, all }) {
  const H = {}, jobs = new Map(), full = {}; let wanted = new Set(); for (const m of mobs) full[m.kind] = (full[m.kind] || 0) + 1;
  const there = k => mobs.some(m => m.kind === k && !m.stub);
  /* one more of a kind. What it hangs in the world besides its own body (marks on the ground, things it throws) is noted, so that it can all be taken away again */
  H.build = k => { const was = new Set(scene.children), first = !there(k), m = make(k); if (first) again(m); m.parts = scene.children.filter(o => !was.has(o)); return m; };
  const fill = (k, n) => { let have = 0; for (let i = 0; i < mobs.length && have < n; i++) if (mobs[i].kind === k) { if (mobs[i].stub) { mobs[i] = H.build(k); return true; } have++; } return false; };

  /* ----- fetching: two at a time, so that a phone never holds many opened pictures at once ----- */
  let busy = 0, until = 0; const line = [], turn = () => new Promise(go => { if (busy < AT_ONCE) { busy++; go(); } else line.push(go); }), next = () => { const go = line.shift(); if (go) go(); else busy--; };
  function load(k, n) {
    if (![...jobs.values()].some(j => !j.made)) until = performance.now() + SLOW; const j = { k, n, off: false, made: false, lent: 0 }; jobs.set(k, j);
    j.p = (async () => { await turn(); try { if (!j.off) { let t; await Promise.race([SKINS[k].fetch(), new Promise(r => { t = setTimeout(r, Math.max(0, until - performance.now())); })]); clearTimeout(t); } } finally { next(); } await stand(j); })(); return j;
  }
  /* the bodies are made one by one, in the small slices of soon.js */
  const stand = j => new Promise(done => { const one = () => { if (!j.off && fill(j.k, j.n)) soon(one, true); else { j.made = !j.off; done(); } }; soon(one); });

  /* ----- letting go ----- */
  function drop(k) {
    const j = jobs.get(k); if (j) j.off = true; jobs.delete(k); const parts = [];
    for (let i = mobs.length - 1; i >= 0; i--) { const m = mobs[i]; if (m.kind !== k || m.stub) continue; m.gone(); parts.push(m.root, ...(m.parts || [])); if (mobs.filter(o => o.kind === k).length > full[k]) mobs.splice(i, 1); else mobs[i] = stub(k); }
    for (const o of parts) o.removeFromParent(); free(parts); SKINS[k].drop();
  }
  /* takes shapes and pictures off the graphics chip, but not what others still use. The chip's own instructions for a body stay, so that coming back is quick */
  function free(parts) {
    const mine = new Set(), used = new Set(), note = to => o => { if (o.geometry) to.add(o.geometry); for (const m of [].concat(o.material || [])) { for (const n in m) if (m[n] && m[n].isTexture) to.add(m[n]); if (m.uniforms) for (const n in m.uniforms) { const v = m.uniforms[n].value; if (v && v.isTexture) to.add(v); } } };
    for (const p of parts) p.traverse(o => { note(mine)(o); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isInstancedMesh) o.dispose(); }); if (!mine.size) return; scene.traverse(note(used)); for (const q of mine) if (!used.has(q)) q.dispose();
  }

  /* ----- what the land asks for ----- */
  /* from now on these kinds are the ones to keep. The others go at once, before anything new is fetched */
  H.want = kinds => { wanted = new Set(all ? Object.keys(full) : kinds); for (const [k, j] of [...jobs]) if (!wanted.has(k) && !j.lent) drop(k); for (const k of wanted) { const j = jobs.get(k); if (!j) load(k, full[k]); else if (j.n < full[k]) { j.n = full[k]; j.made = false; j.p = j.p.then(() => stand(j)); } } };
  H.has = kinds => [...kinds].every(k => { const j = jobs.get(k); return j && j.made && j.n >= full[k]; });
  H.busy = () => [...wanted].some(k => !(jobs.get(k) || {}).made);
  H.share = () => { let n = 0; for (const k of wanted) { const j = jobs.get(k); n += j && j.made ? 1 : SKINS[k].body ? 0.6 : 0; } return wanted.size ? n / wanted.size : 1; };
  /* at once, in whatever body there is: for the tests, and so that a fight never finds an empty place */
  H.now = kinds => { for (const k of all ? Object.keys(full) : kinds) { const j = jobs.get(k) || load(k, full[k]); j.n = Math.max(j.n, full[k]); while (fill(k, j.n)); j.made = true; } };
  /* one of a kind for a picture in the glossary. Null if it is there anyway, or a promise of the function that sends it away again */
  H.lend = k => { const j = jobs.get(k) || load(k, 1); if (j.made && wanted.has(k)) return null; j.lent++; return j.p.then(() => () => { if (!--j.lent && !wanted.has(k) && !j.off) drop(k); }); };
  H.kinds = () => [...jobs.keys()]; H.all = !!all; return H;
}
