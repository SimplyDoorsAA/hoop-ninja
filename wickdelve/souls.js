/* What is left behind at a fall, and two ways to win a fight by skill.
   The mark: a fall takes the third step of every blessing, never the first two, so falls do not add up (a full set is worth three times a hero's strength; losing it whole, or step by step, left no way back up in the late lands). What was lost burns on as a pale flame at that very spot. Walk to it and they are yours again.
   Whoever falls again first loses them for good. Kept in save.land.fell = { b land, x, z, bless, gifts, given }; nothing else is ever lost.
   Turned blows and blows from behind are reckoned in index.html with the numbers in SKILL. */
import * as T from './three.module.min.js';
import { halo, pillar } from './propkit.js';
export const SKILL = { window: 0.2, still: 0.65, boss: 0.3, back: 1.4, backBoss: 1.2, angle: 2.15, far: 14 };

const spot = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)) * 10) / 10;
/* what is left of the blessings after a fall */
export const afterFall = b => { const o = {}; for (const id in b) if (b[id] > 0) o[id] = Math.min(b[id], 2); return o; };
export const losesAny = l => l.gifts > 0 || Object.values(l.bless).some(n => n > 2);

/* older and damaged saves: a mark that makes no sense is dropped */
export function cleanFell(o, ids, top, num, masks) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || ![o.b, o.x, o.z].every(v => typeof v === 'number' && Number.isFinite(v))) return null;
  const f = { b: num(o.b, 0, 1999), x: spot(o.x, -160, 160), z: spot(o.z, -30, 270), bless: {}, gifts: num(o.gifts, 0, 99), given: masks(o.given) }; if (f.b > top) return null;
  const s = o.bless && typeof o.bless === 'object' ? o.bless : {}; for (const id of ids) { const n = num(s[id], 0, 99); if (n) f.bless[id] = n; }
  return f.gifts || Object.keys(f.bless).length ? f : null;
}

export function makeMark(g) {
  const { P, R, world, keep, say, pop, sfx, sheet, land } = g, M = world.maps, C = {}, HUE = 0xbfe4ff; let G = null, bits = [], t = 0, told = false;
  const real = () => (R.guest ? null : sheet().fell || null);
  /* a place whose gift is burning in the flame does not pay a second time: that would make blessings without end */
  C.holds = (l, b, i) => !!(l.fell && (l.fell.given[b] || 0) & (1 << i));
  C.at = b => { const f = real(); return f && f.b === b ? f : null; };
  function make() { G = new T.Group(); const beam = pillar(0.9, 5.2); beam.material.color.set(HUE); G.add(beam); const glow = halo(HUE, 2.4, 0.5); glow.position.y = 0.8; G.add(glow); for (let i = 0; i < 7; i++) { const s = halo(i % 2 ? 0xffffff : HUE, 0.5, 0.9); G.add(s); bits.push(s); } G.beam = beam; G.glow = glow; M.floorRoot().add(G); }
  /* called while the hero still lies there. In the guardian's ring the mark waits just outside, where the fight does not start */
  C.leave = (l, band) => { const n = l.gifts; l.fell = null; if (!losesAny(l) || R.guest) return false;
    let { x, z } = P; if (Math.abs(x) < 11 && z < 11) { x = 0; z = 13.5; } [x, z] = M.blocked(x, z, 0.3) ? M.freeNear(x, z) : [x, z];
    l.fell = { b: band, x: spot(x, -160, 160), z: spot(z, -30, 270), bless: { ...l.bless }, gifts: n, given: { ...l.given } }; told = false; return true; };
  function take(f) { const l = sheet(); l.fell = null; for (const id in f.bless) R.bless[id] = Math.max(R.bless[id] || 0, f.bless[id]); l.bless = { ...R.bless }; l.gifts = Math.min(99, l.gifts + f.gifts); for (const b in f.given) l.given[b] = (l.given[b] || 0) | f.given[b];
    const fx = world.fx; if (fx) { fx.ring(f.x, f.z, 3, HUE, 0.7); fx.beam(f.x, f.z, 0.8, HUE, 0.8); fx.kick(f.x, 1.2, f.z, HUE, 16); } sfx('kindle'); pop(P.x, 2.4, P.z, 'Taken back!', '#d6efff', true); say('Your blessings are whole again.'); keep(); }
  let eased = null; C.tick = dt => { const f = C.at(land.band); if (!f || !M.on) { if (G) G.visible = false; return; } if (!G) make(); if (f !== eased && M.high && M.high()) { eased = f; if (!M.isOpen(f.x, f.z)) [f.x, f.z] = M.freeNear(f.x, f.z); }   /* a stronghold was built anew: the flame may not burn inside a wall */ const d = Math.hypot(P.x - f.x, P.z - f.z); t += dt; G.visible = d < 90; G.position.set(f.x, 0, f.z);
    G.beam.material.uniforms.uT.value = t; G.beam.material.uniforms.uK.value = 0.8 + 0.2 * Math.sin(t * 2.1); G.glow.material.opacity = 0.42 + 0.1 * Math.sin(t * 3.3);
    bits.forEach((s, i) => { const k = (t * 0.45 + i / bits.length) % 1, a = i * 2.4 + t * 0.8; s.position.set(Math.sin(a) * 0.32 * (1 - k), 0.25 + k * 1.5, Math.cos(a) * 0.32 * (1 - k)); s.scale.setScalar(0.62 * (1 - k) + 0.06); s.material.opacity = Math.min(1, k * 8) * (1 - k); });
    if (P.down) return; if (d < 1.5) take(f); else if (d < 16 && !told) { told = true; say('Part of your blessings burns where you fell. Walk to the pale flame.'); } };
  return C;
}
export const SKILL_PAGES = [
  ['Turned blow', 'Start a blow, a draw or a charge just as a foe\u2019s blow lands and you turn it aside. The foe staggers, open to a finisher. You must have stood ready for a moment first, so hammering the button does not do it. A guardian\u2019s blow still does a third of its harm.'],
  ['From behind', 'A blow into a foe\u2019s back, or on one that has not seen you, bites four tenths deeper. On a guardian it is two tenths.'],
  ['Pale flame', 'What a fall takes from you: the third step of every blessing you hold three times, and any you had yet to choose. The first two always stay with you. Walk to the flame and all of it is yours again. Until then the places that gave them give nothing new. Fall once more before you reach it and it is gone. It is marked on the map.'],
  ['Stronghold', 'The great building before each guardian. Ways through it cross and climb over each other. There is a fire at its foot.'],
  ['Barred gate', 'Opens from one side only. Once it is open it stays open, and the way from the fire is short.']];
