/* Wickdelve elements: five kinds of damage, what each does to a foe and to the hero, brands for the weapon and wards for the gear.
   Joined to the game by plug-elements.py. Everything the rest of the game needs hangs on world.EL. The elites are in elites.js. */
import { MELT } from './deaths.js';
import { makeElites } from './elites.js';

/* ----- the five kinds ----- */
export const TYPES = {
  phys: { name: 'Physical', hex: 0xdcae72, css: '#eadcc4', brand: 'Razor', ward: 'Armour', does: 'Special moves and Razor brands open wounds. A bleeding foe loses life, twice as fast while it moves.', you: 'Bleeding', cure: 'It runs faster while you run. Stand and fight, or drink.' },
  fire: { name: 'Fire', hex: 0xff7a2a, css: '#ff9a50', brand: 'Cinder', ward: 'Fire ward', does: 'Sets foes burning. The harder the blow, the hotter the fire.', you: 'Burning', cure: 'Roll to beat the flames out.' },
  cold: { name: 'Cold', hex: 0x8fe0ff, css: '#a8e8ff', brand: 'Rime', ward: 'Cold ward', does: 'Chills foes so they slow down. Enough of it freezes them solid. Guardians are only numbed.', you: 'Chilled', cure: 'A second cold blow freezes you for a moment. Keep away until it passes.' },
  light: { name: 'Lightning', hex: 0xa89cff, css: '#c9c0ff', brand: 'Storm', ward: 'Lightning ward', does: 'Strikes unevenly, sometimes very hard. A shocked foe takes more from every blow.', you: 'Shocked', cure: 'You take more from every blow until it passes.' },
  chaos: { name: 'Chaos', hex: 0x9fdc3c, css: '#b8ee62', brand: 'Blight', ward: 'Chaos ward', does: 'Poisons foes. Poison builds up to five deep, and each layer makes chaos bite harder.', you: 'Poisoned', cure: 'Your flask washes it out.' } };
export const KEYS = ['phys', 'fire', 'cold', 'light', 'chaos'];
const TIER = [['Plain', '#d6e3e7'], ['Bright', '#7fc4ff'], ['Gleaming', '#ffd95a'], ['Radiant', '#ff9a5a']];
const SIGN = {   /* what a Radiant brand adds */
  phys: ['Flaying', 'bleeding foes take 15% more from this weapon'], fire: ['Wildfire', 'a burning foe that falls sets others near it alight'], cold: ['Shatter', 'a frozen or chilled foe that falls bursts into ice'],
  light: ['Forked', 'every third blow on a shocked foe leaps to two more'], chaos: ['Contagion', 'a poisoned foe that falls passes its poison on'] };

/* ----- what each monster deals, and how much it shrugs off (in hundredths; below nothing means it is weak to it) ----- */
export const MON = {
  mud: ['phys', { fire: -25, cold: 15 }], moth: ['chaos', { light: -25, chaos: 20 }], frog: ['phys', { cold: -25, chaos: 20 }], puff: ['chaos', { fire: -25, chaos: 40 }], shell: ['phys', { light: -25, phys: 15 }],
  tick: ['fire', { cold: -25, fire: 40 }], chant: ['cold', { fire: -25, cold: 25 }], soot: ['fire', { cold: -25, fire: 40 }], dig: ['phys', { cold: -25, phys: 10 }], twin: ['light', { chaos: -25, light: 40 }],
  mire: ['chaos', { fire: -20, chaos: 30 }], warden: ['fire', { cold: -20, fire: 30 }], bell: ['phys', { light: -20, phys: 10 }], eel: ['light', { fire: -20, light: 30 }], dim: ['chaos', { light: -20, chaos: 30 }],
  bellows: ['fire', { cold: -20, fire: 40 }], wright: ['phys', { fire: -20, chaos: 20 }], astro: ['cold', { chaos: -20, cold: 30 }], pilgrim: ['light', { phys: -15, light: 30 }], tide: ['cold', { light: -20, cold: 30 }] };
const FOIL = { phys: 'chaos', fire: 'cold', cold: 'fire', light: 'chaos', chaos: 'light' };   /* what an elite's own element is weak to */
export { FOIL };
const ARTS = { flare: 'fire', skyfall: 'light', gale: 'phys', frost: 'cold', cinder: 'fire', bloom: 'phys' }, RODS = { bolt: 'phys', frost: 'cold', ember: 'fire', storm: 'light', gloom: 'chaos' };

/* ----- wards: one on many pieces of gear ----- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), whole = (v, lo, hi) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? clamp(v, lo, hi) : lo; }, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const wardTop = (t, l, r) => Math.round(t === 'phys' ? (18 + r * 5) * (1 + Math.min(l, 60) * 0.06) : 10 * (1 + Math.min(l, 60) * 0.02) + r * 3);
export const rollWard = (l, r, rnd = Math.random) => { const t = KEYS[rnd() * 5 | 0]; return [t, Math.max(1, Math.round(wardTop(t, l, r) * (0.7 + 0.3 * rnd())))]; };
export const cleanWard = (w, l, r) => (Array.isArray(w) && own(TYPES, w[0]) ? { w: [w[0], whole(w[1], 1, wardTop(w[0], l, r))] } : {});
export const wardText = w => (w ? (w[0] === 'phys' ? `+${w[1]} Armour` : `+${w[1]}% ${TYPES[w[0]].ward}`) : '');
export const temperWard = (w, old, l, r) => [w[0], Math.min(wardTop(w[0], l, r), Math.max(w[1], Math.round(w[1] * wardTop(w[0], l, r) / wardTop(w[0], old, r))))];
/* ----- brands: burnt into whatever weapon the hero carries ----- */
export const BRANDS = 12;
const brandTop = (l, r) => Math.round((8 + 5 * r) * (1 + Math.min(l, 60) * 0.012));
export const makeBrand = (l, r, t) => ({ t: t || KEYS[Math.random() * 5 | 0], r, l, v: Math.max(1, Math.round(brandTop(l, r) * (0.8 + 0.2 * Math.random()))) });
const brandName = b => `${TIER[b.r][0]} ${TYPES[b.t].brand} Brand`;
const brandText = b => [`+${b.v}% of your damage again as ${TYPES[b.t].name}`, ...(b.r >= 1 ? ['takes hold 30% sooner'] : []), ...(b.r >= 2 ? [b.t === 'phys' ? 'ignores 15 of their toughness' : 'cuts through 15 of their resistance'] : []), ...(b.r >= 3 ? [`${SIGN[b.t][0]}: ${SIGN[b.t][1]}`] : [])].join(' \u00b7 ');
export function cleanBrands(save) {
  const src = save.brands && typeof save.brands === 'object' && !Array.isArray(save.brands) ? save.brands : {}, one = b => { if (!b || typeof b !== 'object' || !own(TYPES, b.t)) return null; const r = whole(b.r, 0, 3), l = whole(b.l, 1, (Math.floor((Number(save.best) || 0) / 5) + 1) * 5); return { t: b.t, r, l, v: whole(b.v, 1, brandTop(l, r)) }; };
  save.brands = { on: one(src.on), bag: (Array.isArray(src.bag) ? src.bag : []).map(one).filter(Boolean).slice(0, BRANDS), seen: src.seen === true, met: src.met === true };
}

const ICON = { phys: 'M20.500 2.500l-2 6.500-8.300 8.300-2.500-2.500L16 6.500zM6.300 13.300l4.400 4.400-1.500 1.500-1.700-1.300-3.300 3.300-1.400-1.400 3.300-3.300-1.300-1.700z', fire: 'M12.500 1.500c1 4 6.500 6.500 6.500 13a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500.3 1.800 1 2.800 2 3.200-.5-4 .5-7.200 2.500-9.700z', cold: 'M11 1h2v5l3-2 1 1.600-4 2.700V11l2.400-1.300.3-4.700h2l-.2 3.500L22 6.200l1 1.700-4 2.400 3 1.600-1 1.700-4.200-2-2.400 1.400 4.200 2.400 1-.6 1 1.700-2 1.200 3 1.700-1 1.700-4-2.300V22h-2v-5L13 14.500V23h-2v-8.500L8 17v5H6v-3.200l-4 2.300-1-1.700 3-1.700-2-1.200 1-1.700 1 .6 4.200-2.400L5.800 11.600l-4.200 2-1-1.700 3-1.600-4-2.400 1-1.700 3.900 2.300L4.300 5h2l.3 4.700L11 11V8.300L7 5.600 8 4l3 2z', light: 'M14 1.500L4.500 13.500h6L9 22.500l10.500-13h-6.700z', chaos: 'M12 2c4.700 0 8 3.300 8 7.600 0 2.900-1.300 4.700-3 5.900V19h-2.500v-2h-1.500v2h-2v-2H9.500v2H7v-3.500c-1.700-1.200-3-3-3-5.900C4 5.300 7.300 2 12 2zM8.700 8a2 2 0 1 0 .1 4 2 2 0 0 0-.1-4zm6.600 0a2 2 0 1 0 .1 4 2 2 0 0 0-.1-4z' };
const svg = (k, size = 16) => { const NS = 'http://www.w3.org/2000/svg', v = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('width', size); v.setAttribute('height', size); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k]); p.setAttribute('fill', TYPES[k].css); p.setAttribute('fill-rule', 'evenodd'); v.append(p); return v; };
const CSS = `
#ails{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;min-height:0;max-width:230px}
#ails span{position:relative;display:flex;align-items:center;gap:4px;padding:2px 7px 3px 4px;border-radius:4px;background:rgba(8,8,10,.82);border:1px solid currentColor;font:700 12px/1.2 system-ui,-apple-system,sans-serif;overflow:hidden}
#ails i{position:absolute;left:0;bottom:0;height:2px;width:100%;background:currentColor;transform-origin:0 0}
#foe{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);width:min(36vw,360px);text-align:center;pointer-events:none;text-shadow:0 1px 3px #000,0 0 6px #000;font-weight:700;font-size:15px;color:#ffd95a}
#foe[hidden]{display:none}#foe b{display:flex;align-items:center;justify-content:center;gap:6px}#foe small{display:block;font:600 12px/1.25 system-ui,-apple-system,sans-serif;color:#efe3c8;margin-top:3px}
#foe div{height:9px;margin-top:4px;border-radius:5px;background:rgba(10,12,16,.85);border:1px solid #a8873e;overflow:hidden}#foe i{display:block;height:100%;transform-origin:0 0}
body.menuing #foe,body.menuing #ails{visibility:hidden}
.card .types{display:grid;gap:8px;text-align:left}.card .types div{display:grid;grid-template-columns:26px 1fr;gap:8px;align-items:start;font:500 14px/1.35 system-ui,-apple-system,sans-serif;color:#d9cdb8}
@media(max-width:600px){#foe{position:static;transform:none;width:180px;text-align:left;margin-top:6px;font-size:13px}#foe b{justify-content:flex-start}}
@media(max-height:480px){#foe small{font-size:11px}}`;

export function makeElements(o) {
  const { T, scene, P, mobs, world, pop, spark, sfx, say, calm } = o, fx = world.fx, EL = { TYPES, last: '', clock: { value: 0 } }; let run = null, ui = null;
  const S = () => { const s = run.save; if (!s.brands) cleanBrands(s); return s; }, brand = () => (run && S().brands ? S().brands.on : null), mile = () => (run ? run.R.floor : 1);
  const still = () => calm || fx.calm;

  /* ----- a body takes on colour: veins for an elite, a tint for whatever ails it. Added to the skin the monster already wears ----- */
  const dress = m => { const U = { ...MELT.uniforms(), uElC: { value: new T.Color(0) }, uElV: { value: 0 }, uStC: { value: new T.Color(0) }, uStA: { value: 0 }, uElT: EL.clock }; m.E = { U, fill: {}, pn: 0, res: null }; const seen = new Set();
    m.root.traverse(q => { const mt = q.isMesh && q.material; if (!mt || !mt.userData || !mt.userData.wound || seen.has(mt)) return; seen.add(mt); const was = mt.onBeforeCompile, key = mt.customProgramCacheKey; mt.customProgramCacheKey = () => key.call(mt) + '|el';
      mt.onBeforeCompile = (sh, r) => { was.call(mt, sh, r); Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('void main() {', MELT.head + 'void main() {').replace('#include <project_vertex>', MELT.body + '#include <project_vertex>');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', MELT.frag + 'uniform vec3 uElC, uStC; uniform float uElV, uStA, uElT;\nvoid main() {').replace('#include <lights_physical_fragment>', MELT.paint + `
if (uElV + uStA > 0.001) { float eR = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
  if (uElV > 0.001) { vec3 q = vGp * 5.5; float w = gN(q * 0.55 + 7.0), v = abs(gN(q + w * 1.6) - 0.5), s = smoothstep(0.34, 0.56, gN(q * 0.4 + 2.0)), n = smoothstep(0.045, 0.006, v) * s, h = smoothstep(0.13, 0.0, v) * s, beat = 0.55 + 0.45 * sin(uElT * 2.6 + vGp.y * 5.0 + w * 6.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.34)) * (uElC * 0.9 + 0.12), 0.42 * uElV); diffuseColor.rgb *= 1.0 - 0.6 * h * uElV; totalEmissiveRadiance += uElC * uElV * (n * (0.4 + 0.8 * beat) + h * 0.08 + eR * 0.12); }
  if (uStA > 0.001) { diffuseColor.rgb = mix(diffuseColor.rgb, uStC * (0.25 + dot(diffuseColor.rgb, vec3(0.6))), 0.6 * uStA); totalEmissiveRadiance += uStC * uStA * (0.05 + 0.45 * eR); } }
#include <lights_physical_fragment>
` + MELT.dull); }; mt.needsUpdate = true; }); };

  /* ----- each monster fights through its own small view of the world, so a blow is known by who dealt it ----- */
  const ownWorld = m => { const w = Object.create(world); w.hurt = (dmg, x, z, push) => EL.hurt(m, dmg, x, z, push); Object.defineProperty(w, 'calmDown', { get: () => world.calmDown, set: v => { world.calmDown = v; } }); m.E.w = w; m.E.kind = m.kind;
    const inner = m.hit, spawn = m.spawn; m.hit = (dmg, hx, hz, kb) => strike(m, inner, dmg, hx, hz, kb); m.spawn = (...a) => { fresh(m); spawn(...a); }; };
  const fresh = m => { const E = m.E; for (const k of KEYS) E.fill[k] = 0; E.pn = E.pt = E.shock = E.bleed = E.frozen = E.ice = E.fork = E.mire = E.gt = 0; E.iceK = 1; E.burnD = 0; E.U.uStA.value = 0; E.res = null; elites.reset(m); };

  /* ----- resistances ----- */
  const res = (m, t) => { const E = m.E; if (!E.res) { const base = (MON[m.kind] || MON.mud)[1], e = E.type; E.res = {}; for (const k of KEYS) E.res[k] = (base[k] || 0); if (e) { E.res[e] = Math.max(E.res[e], 0) + 35; E.res[FOIL[e]] = Math.min(E.res[FOIL[e]], 0) - 20; } if (E.mods && E.mods.has('ward')) for (const k of KEYS) E.res[k] += k === e ? 20 : 15; for (const k of KEYS) E.res[k] = clamp(E.res[k], -50, 75) / 100; }
    let v = E.res[t]; const b = brand(); if (v > 0 && b && b.t === t && b.r >= 2) v = Math.max(0, v - 0.15); return v; };
  EL.weakTo = m => { res(m, 'phys'); return KEYS.filter(k => m.E.res[k] <= -0.15); };

  /* ----- the hero strikes ----- */
  const part = { phys: 0, fire: 0, cold: 0, light: 0, chaos: 0 };
  function split(src) { for (const k of KEYS) part[k] = 0; if (src === 'art') { part[ARTS[run.art().id] || 'phys'] = 1; return; } part[P.rod ? RODS[P.magic] || 'phys' : 'phys'] = 1; const b = brand(); if (src && b) part[b.t] += b.v / 100;
    if (src === 'special' && run.R.turn) { const k = EL.baseType(); part[k] -= 0.5; part[run.R.turn] += 0.5; }   /* a heart gem turns half of the special's harm into its own kind */
  }
  EL.baseType = () => (P.rod ? RODS[P.magic] || 'phys' : 'phys');
  function strike(m, inner, dmg, hx, hz, kb) {
    if (!run || !m.alive || m.shield > 0) return inner(dmg, hx, hz, kb); const E = m.E, src = run.R.src; split(src); let sum = 0, top = 0, dom = 'phys'; const mine = {}, b = brand();
    for (const k of KEYS) if (part[k]) { let v = part[k] * (1 - res(m, k)); if (k === 'light') v *= 0.6 + Math.random() * 0.8; if (k === 'chaos') v *= 1 + 0.06 * E.pn; mine[k] = v; sum += v; const w = k === EL.baseType() && src !== 'art' ? v * 0.22 : v; if (w > top) { top = w; dom = k; } }   /* the number takes the colour of the brand, not of the plain steel */
    let mul = sum; if (E.shock > 0) mul *= m.boss ? 1.1 : 1.2; if (E.bleed > 0 && b && b.r >= 3 && b.t === 'phys' && src) mul *= 1.15;
    const poise = m.poise || 0, was = E.frozen > 0 || m.chill > 0, burning = m.burn > 0, shocked = E.shock > 0, ill = E.pn, r = inner(dmg * mul, hx, hz, kb); EL.last = r.front ? '' : TYPES[dom].css; EL.lastAt = P.t; if (r.dmg > 0) E.calmT = 0;
    if (E.mods && E.mods.has('stone') && m.poise > poise) m.poise = poise + (m.poise - poise) * 0.5;
    if (r.dead) { const G = elites.ground; if (G) G.fell(m, { fire: burning || dom === 'fire' && src, cold: was, light: shocked || dom === 'light' && src, chaos: ill > 0 || dom === 'chaos' && src }); if (b && b.r >= 3 && src) parting(m, b, was, burning, ill, r.dmg || dmg); elites.fell(m); return r; }
    if (r.dmg > 0 && src && !r.front) { if (mine.fire) elites.ground.touch(m.x, m.z, 'fire'); if (mine.light) elites.ground.touch(m.x, m.z, 'light'); if (!m.alive) return r; }
    if (r.dmg > 0 && src) { const big = m.boss ? 0.1 : E.type ? 0.26 : 0.2, haste = b && b.r >= 1 ? 1.3 : 1;
      for (const k of KEYS) if (mine[k]) { let sh = mine[k] / sum; if (k === 'phys') { const cut = src === 'special' ? 0.5 : 0, br = b && b.t === 'phys' ? b.v / 100 * 1.6 : 0; sh = cut + br; if (!sh) continue; } const add = Math.min(0.7, r.dmg * Math.sqrt(sh) / (m.top * big)) * (b && b.t === k ? haste : 1) / (k === 'cold' ? E.iceK : 1); if (k === 'cold') m.chill = Math.max(m.chill || 0, 1.4); E.fill[k] += add; E.fillT = 4; if (E.fill[k] >= 1) { E.fill[k] = 0; ail(m, k, r.dmg); } }
      if (P.rod && P.magic === 'gloom' && src !== 'art') poison(m, r.dmg);
      if (b && b.r >= 3 && b.t === 'light' && E.shock > 0 && ++E.fork >= 3) { E.fork = 0; let n = 0; const keep = run.R.src; run.R.src = ''; for (const q of mobs) if (n < 2 && q !== m && q.alive && q.on && q.state !== 'rise' && Math.hypot(q.x - m.x, q.z - m.z) < 5) { n++; elites.arc(m.x, 1, m.z, q.x, 1, q.z, TYPES.light.hex); const a = q.hit(Math.max(1, Math.round(dmg * 0.4)), m.x, m.z, 1); if (a.dmg) pop(q.x, 1.5, q.z, String(a.dmg), TYPES.light.css); } run.R.src = keep; } }
    return r; }
  const near = (m, d) => mobs.filter(q => q !== m && q.alive && q.on && q.state !== 'rise' && Math.hypot(q.x - m.x, q.z - m.z) < d + q.r);
  function parting(m, b, cold, burning, ill, dmg) { if (EL.inPart) return; EL.inPart = true; const keep = run.R.src; run.R.src = '';
    if (b.t === 'fire' && burning) { fx.ring(m.x, m.z, 3, TYPES.fire.hex, 0.4); for (const q of near(m, 3)) burn(q, dmg); }
    else if (b.t === 'cold' && cold) { elites.spires(m.x, m.z, 1.6, 7, 'cold', 0.9); fx.ring(m.x, m.z, 2.8, TYPES.cold.hex, 0.4); for (const q of near(m, 2.8)) { const r = q.hit(12, m.x, m.z, 3); if (r.dmg) pop(q.x, 1.5, q.z, String(r.dmg), TYPES.cold.css); if (!r.dead) q.chill = Math.max(q.chill || 0, 2); } }
    else if (b.t === 'chaos' && ill) { fx.ring(m.x, m.z, 3, TYPES.chaos.hex, 0.4); for (const q of near(m, 3)) for (let i = 0; i < ill; i++) poison(q, dmg); }
    run.R.src = keep; EL.inPart = false; }
  const burn = (m, dmg) => { if (!(m.burn > 0)) m.burnT = 0.6; m.burn = Math.max(m.burn || 0, 4); m.E.burnD = Math.max(m.E.burnD || 0, dmg * 0.2); };
  const poison = (m, dmg) => { const E = m.E; E.pn = Math.min(5, (E.pn || 0) + 1); E.pt = 5; E.pd = Math.max(E.pd && E.pn > 1 ? E.pd : 0, dmg * 0.07); if (!(E.pk > 0)) E.pk = 0.6; };
  function ail(m, k, dmg) { const E = m.E;
    if (k === 'fire') { if (!(m.burn > 0)) pop(m.x, 2.2, m.z, 'Burning', TYPES.fire.css); burn(m, dmg); fx.flash(m.x, 0.9, m.z, TYPES.fire.hex, 1.8, 0.2); }
    else if (k === 'cold') { E.iceK = Math.min(4, E.iceK * 1.5); if (m.boss) { m.chill = 4; pop(m.x, 2.4, m.z, 'Numbed', TYPES.cold.css); } else { E.frozen = E.type ? 0.9 : 1.6; m.chill = E.frozen + 1; pop(m.x, 2.3, m.z, 'Frozen!', TYPES.cold.css, true); fx.ring(m.x, m.z, m.r + 0.8, TYPES.cold.hex, 0.35); sfx('shatter', 0, m); } }
    else if (k === 'light') { E.shock = 5; m.reel = Math.max(m.reel || 0, 0.3); pop(m.x, 2.2, m.z, 'Shocked', TYPES.light.css); fx.flash(m.x, 1, m.z, TYPES.light.hex, 1.8, 0.16); }
    else if (k === 'chaos') { poison(m, dmg); if (E.pn === 1) pop(m.x, 2.2, m.z, 'Poisoned', TYPES.chaos.css); }
    else { if (!(E.bleed > 0)) pop(m.x, 2.2, m.z, 'Bleeding', '#ff8a7a'); E.bleed = 5; E.bd = Math.max(E.bd && E.bleed > 0 ? E.bd * 0.5 : 0, dmg * 0.11); if (!(E.bk > 0)) E.bk = 0.6; } }
  EL.ail = ail; EL.seep = (...a) => seep(...a);
  /* harm that comes a little at a time. It cannot get past a shield, and it can finish a foe */
  function seep(m, d, css, hex) { if (!m.alive || m.shield > 0) return; d = Math.max(1, Math.round(d * (m.kind === 'dim' && world.litCount() < 2 ? 0.25 : 1))); if (!still()) spark(m.x, 0.9, m.z, 0, 0, 2, hex); pop(m.x + (Math.random() - 0.5) * 0.5, 1.3, m.z, String(d), css);
    if (m.hp - d <= 0) { m.hp = 0.01; const keep = run.R.src; run.R.src = ''; m.hit(25, m.x, m.z, 0); run.R.src = keep; } else { m.hp -= d; m.seen = true; m.E.calmT = 0; } }

  /* one monster's turn: what ails it, how fast its own clock runs, and then its move */
  EL.run = (m, dt, foot) => { const E = m.E; if (!m.on) { m.step(dt, E.w); return; } if (!m.alive || m.state === 'rise') { if (!m.dug) { m.burn = 0; m.chill = 0; E.pn = E.bleed = E.shock = E.frozen = 0; } m.step(dt * foot, E.w); if (m.alive && m.state === 'daze') elites.surfaced(m); else elites.after(m, dt); return; }
    let k = 1; if (E.fillT > 0) E.fillT -= dt; else for (const q of KEYS) E.fill[q] = Math.max(0, E.fill[q] - dt * 0.2);
    if (m.chill > 0) { m.chill -= dt; k *= m.boss ? 0.7 : 0.55; if (!still() && Math.random() < 0.12) spark(m.x, 0.8, m.z, 0, 0, 1, TYPES.cold.hex); }
    if (m.burn > 0) { m.burn -= dt; if ((m.burnT -= dt) <= 0) { m.burnT = 0.6; seep(m, Math.max(E.burnD || 0, 2 * run.power()), TYPES.fire.css, TYPES.fire.hex); } if (m.burn <= 0) E.burnD = 0; }
    if (E.pn > 0) { if ((E.pt -= dt) <= 0) E.pn = E.pd = 0; else if ((E.pk -= dt) <= 0) { E.pk = 0.6; seep(m, E.pd * E.pn, TYPES.chaos.css, TYPES.chaos.hex); } }
    if (E.bleed > 0) { E.bleed -= dt; if ((E.bk -= dt) <= 0) { E.bk = 0.6; seep(m, E.bd * (Math.abs(m.v) > 0.6 ? 2 : 1), '#ff8a7a', 0xa01010); if (world.gore) world.gore.trail(m, 0.1); } }
    if (E.mire > 0) { E.mire -= dt; k *= m.boss ? 0.85 : 0.7; }
    if (E.shock > 0) E.shock -= dt; if (E.frozen > 0) { E.frozen -= dt; k = 0.02; if (E.frozen <= 0 && m.alive) { elites.spires(m.x, m.z, 0.5, 4, 'cold', 0.35); } }
    elites.turn(m, dt, dt * k * foot, k * foot); };

  /* ----- the hero is struck ----- */
  const H = { fill: {}, burn: 0, chill: 0, ice: 0, shock: 0, pois: 0, bleed: 0 }; EL.H = H;
  const clearHero = () => { for (const k of KEYS) H.fill[k] = 0; H.burn = H.chill = H.ice = H.shock = H.pois = H.bleed = 0; H.bR = H.pR = H.dR = H.acc = H.accP = H.accD = 0; }; clearHero();
  EL.penalty = f => -5 * Math.min(5, Math.floor((Math.max(1, f) - 1) / 10));   /* the country itself wears wards down, the farther you go */
  EL.ward = (t, f = mile()) => { let v = 0; if (run) for (const it of Object.values(S().gear.on)) if (it && it.w && it.w[0] === t) v += it.w[1]; return t === 'phys' ? v : clamp(v + (t === 'chaos' ? 0 : EL.penalty(f)), 0, 75); };
  /* how much of a blow gets through. Armour turns small blows aside well and great ones poorly; wards take a plain share */
  EL.through = (t, share, est) => { const arm = EL.ward('phys'), ph = 1 - Math.min(0.6, arm / (arm + 6 * Math.max(1, est))); return t === 'phys' ? ph : (1 - share) * ph + share * (1 - EL.ward(t) / 100); };
  EL.typeOf = m => m.E.type || (MON[m.kind] || MON.mud)[0];
  EL.shareOf = m => (m.E.type ? 0.7 : m.boss || m.E.mark ? 0.5 : 0.4);
  const force = m => (!m ? 1 : (m.E.type ? 1.1 : 1) * (m.E.mods && m.E.mods.has('brute') ? 1.3 : 1) * (m.E.heat > 0 ? 1.15 : 1));
  const EASE = { gentle: 0.8, normal: 0.9, hard: 0.94 };   /* a blow is a little softer than it was, because some of its harm now comes afterwards */
  EL.hurt = (m, dmg, x, z, push, share, type) => { if (!run) return world.hurt(dmg, x, z, push); const t = type || EL.typeOf(m), d0 = dmg * force(m) * (EASE[S().diff] || 0.9), f = EL.through(t, share || EL.shareOf(m), run.taken(d0)) * (H.shock > 0 ? 1.15 : 1), hp = P.hp, hit = world.hurt(d0 * f, x, z, push), loss = hp - P.hp; if (loss > 0 && !P.down) hurtBy(t, loss, m.E.type ? 1 : m.boss ? 0.7 : 0.55); return hit; };
  /* standing in something: small harm, no flinch */
  EL.sting = (m, dmg, t, fill = 0.34) => { if (!run || P.down || P.dodge > 0 || P.ward > 0) return; const d = Math.max(1, Math.round(run.taken(dmg * force(m)) * EL.through(t, 1, 5))); P.hp = Math.max(1, P.hp - d); pop(P.x, 1.9, P.z, '-' + d, TYPES[t].css); if (t === 'cold') H.chill = Math.max(H.chill, 0.7); else hurtBy(t, d * 2, fill); };
  function hurtBy(t, loss, amt) { if ((H.fill[t] += amt) < 1) return; H.fill[t] = 0; const first = k => { if (H[k] <= 0) pop(P.x, 2.5, P.z, TYPES[t].you, TYPES[t].css, true); };
    if (t === 'fire') { first('burn'); H.burn = 3; H.bR = Math.max(H.bR || 0, loss * 0.3 / 3); }
    else if (t === 'cold') { if (H.chill > 0 && H.ice <= 0 && !(H.iceRest > 0)) { H.ice = 0.65; H.iceRest = 6; H.chill = 0; P.safe = Math.max(P.safe, 0.9); pop(P.x, 2.5, P.z, 'Frozen!', TYPES.cold.css, true); sfx('shatter'); fx.ring(P.x, P.z, 1.4, TYPES.cold.hex, 0.4); } else { first('chill'); H.chill = 1.8; H.fill.cold = 0.5; } }
    else if (t === 'light') { first('shock'); H.shock = 4; }
    else if (t === 'chaos') { first('pois'); H.pois = 5; H.pR = Math.min((H.pR || 0) + loss * 0.3 / 5, loss * 0.2); }
    else { first('bleed'); H.bleed = 4; H.dR = Math.max(H.dR || 0, loss * 0.2 / 4); } }
  const drip = (acc, rate, dt, css) => { if (P.ward > 0) return; H[acc] = (H[acc] || 0) + rate * dt; if (H[acc] >= 1 && P.t - (H[acc + 'T'] || -9) > 0.55) { const n = Math.floor(H[acc]); H[acc] -= n; H[acc + 'T'] = P.t; const d = Math.min(n, P.hp - 1); if (d > 0) { P.hp -= d; pop(P.x + (Math.random() - 0.5) * 0.4, 1.8, P.z, '-' + d, css); } } };   /* it can bring you to your last breath but never takes it */
  let dashWas = 0, sipWas = false;
  let phase = '';
  EL.tick = dt => { if (!run) return; if (run.R.phase !== phase) { phase = run.R.phase; if (phase === 'clear' || phase === 'dead') EL.clear(phase === 'clear'); }   /* the mile is won: nothing left over may still hurt */ EL.clock.value += dt; if (P.down) { clearHero(); elites.tick(dt); return; }
    for (const k of KEYS) H.fill[k] = Math.max(0, H.fill[k] - dt * 0.14); if (H.iceRest > 0) H.iceRest -= dt;
    if (P.dash > 0 && dashWas <= 0 && H.burn > 0) { H.burn = 0; H.bR = 0; H.acc = 0; pop(P.x, 2.4, P.z, 'Flames out', '#ffd0a0'); } dashWas = P.dash;
    const sip = P.sip > 0 && !!P.sipped; if (sip && !sipWas && (H.pois > 0 || H.bleed > 0)) { H.pois = H.bleed = 0; H.pR = H.dR = 0; pop(P.x, 2.6, P.z, 'Washed clean', '#c8f0b0'); } sipWas = sip;
    if (H.burn > 0) { H.burn -= dt; drip('acc', H.bR, dt, TYPES.fire.css); if (!still() && Math.random() < 0.3) world.trail(P.x + (Math.random() - 0.5) * 0.5, 0.5 + Math.random(), P.z + (Math.random() - 0.5) * 0.5, TYPES.fire.hex); if (H.burn <= 0) H.bR = 0; }
    if (H.pois > 0) { H.pois -= dt; drip('accP', H.pR, dt, TYPES.chaos.css); if (H.pois <= 0) H.pR = 0; }
    if (H.bleed > 0) { H.bleed -= dt; drip('accD', H.dR * (P.dash <= 0 && Math.hypot(P.vx, P.vz) > 2.8 ? 2 : 1), dt, '#ff8a7a'); if (H.bleed <= 0) H.dR = 0; }
    if (H.shock > 0) { H.shock -= dt; if (!still() && Math.random() < 0.12) spark(P.x, 1.1, P.z, 0, 0, 1, TYPES.light.hex); }
    if (H.chill > 0) { H.chill -= dt; world.slowFor(0.06); }
    if (H.ice > 0) { H.ice -= dt; P.vx = P.vz = 0; P.dash = P.swing = P.draw = P.throw = 0; P.ouch = Math.max(P.ouch, 0.16); if (H.ice <= 0) { elites.spires(P.x, P.z, 0.5, 4, 'cold', 0.35); } }
    elites.tick(dt); };

  /* ----- what falls: a brand for the weapon ----- */
  EL.give = (b, x, z) => { const B = S().brands; let note = brandName(b); if (!B.on) { B.on = b; note += ' (on your weapon)'; } else if (B.bag.length < BRANDS) B.bag.push(b); else { S().mats.dust += 2 + b.r; note = `No room for a brand: +${2 + b.r} Wickdust`; } pop(x, 3, z, note, TYPES[b.t].css, true); fx.ring(x, z, 1.8, TYPES[b.t].hex, 0.6); fx.wisp(x, 0.8, z, 5, TYPES[b.t].hex); sfx('level'); if (!B.seen) { B.seen = true; say('A brand burns a new kind of damage into your weapon. See it in the Bag.'); } ui.keep(); };
  const rollR = (f, up) => { const x = Math.random() * 100, d = Math.min(f, 40); return x < 1 + d * 0.15 + up * 5 ? 3 : x < 10 + d * 0.45 + up * 18 ? 2 : x < 42 + d * 0.4 + up * 30 ? 1 : 0; };
  EL.loot = m => { if (!run || !S().brands) return; const f = mile(), B = S().brands, first = !B.on && !B.bag.length, E = m.E, odds = m.boss ? 0.5 : E.type ? (first ? 1 : 0.4) : E.mark ? 0.07 : first && f >= 2 ? 0.05 : 0.012; if (Math.random() < odds * (1 + (run.R.loot || 0))) EL.give(makeBrand(f, rollR(f, m.boss || E.type ? 1 : 0), m.boss || E.type || Math.random() < 0.5 ? EL.typeOf(m) : undefined), m.x, m.z); };
  EL.xp = m => (m.E.type ? 4 : m.E.mark ? 1.8 : 1);

  /* ----- screens ----- */
  EL.rows = back => { const b = brand(), B = S().brands, a = ui.btn(b ? brandName(b) : 'Weapon brand', b ? 'on your weapon \u00b7 ' + brandText(b) : B.bag.length ? 'none burnt in \u00b7 tap to choose' : 'none yet \u00b7 elites carry them', () => brands(back), 'pick gear'); if (b) { a.style.borderColor = TYPES[b.t].css; a.style.color = TYPES[b.t].css; } a.dataset.g = 'brand';
    const w = ui.btn('Damage and wards', KEYS.map(k => (k === 'phys' ? `Armour ${EL.ward(k)}` : `${TYPES[k].name} ${EL.ward(k)}%`)).join(' \u00b7 '), () => guide(back), 'pick'); w.dataset.g = 'wards'; return [a, w]; };
  let armed = null;
  function brands(back) { armed = null; const B = S().brands, again = () => brands(back), one = (b, small, fn) => { const q = ui.btn(brandName(b), small, fn, 'pick gear'); q.style.color = q.style.borderColor = TYPES[b.t].css; return q; }, rows = [];
    if (B.on) rows.push([one(B.on, 'on your weapon \u00b7 ' + brandText(B.on), () => {})]); for (let i = 0; i < B.bag.length; i += 2) rows.push(B.bag.slice(i, i + 2).map((b, j) => { const q = one(b, brandText(b), () => view(i + j)); q.dataset.b = i + j; return q; }));
    rows.push([ui.btn('Back', '', back, 'main')]); ui.show('Weapon brands', ['A brand is burnt into whatever weapon you carry, so it stays with you if you change class. Elites carry the brand of their own element.', `Kept: ${B.bag.length} of ${BRANDS}.`], rows);
    function view(i) { const b = B.bag[i]; if (!b) return again(); const row = [ui.btn('Burn it in', B.on ? 'the one you use now goes into the bag' : '', () => { B.bag.splice(i, 1); if (B.on) B.bag.push(B.on); B.on = b; armed = null; ui.keep(); sfx('level'); again(); }, 'main'), ui.btn(armed === b ? 'Tap again to melt it' : 'Melt it down', `gives ${2 + b.r} Wickdust`, () => { if (armed !== b) { armed = b; view(i); return; } armed = null; B.bag.splice(i, 1); S().mats.dust += 2 + b.r; ui.keep(); sfx('pick'); again(); }), ui.btn('Back', '', () => { armed = null; again(); })]; ui.show(brandName(b), [brandText(b), TYPES[b.t].does, B.on ? `On your weapon now: ${brandName(B.on)} (${brandText(B.on)}).` : ''].filter(Boolean), [row]); ui.sheet.querySelector('h2').style.color = TYPES[b.t].css; } }
  function guide(back) { const f = Math.max(1, S().gate || 1), pen = EL.penalty(mile()); ui.show('Damage and wards', [`Gear can carry a ward. Wards cut one kind of damage, up to 75%. Armour cuts physical blows, small ones best.${pen ? ` This far out the land itself takes ${-pen} from your fire, cold and lightning wards.` : f < 11 ? ' From mile 11 the land starts to wear them down.' : ''}`], [[ui.btn('Back', '', back, 'main')]]);
    const box = ui.el('div', { className: 'types' }, KEYS.map(k => { const t = TYPES[k], n = ui.el('b', { textContent: `${t.name}. ` }); n.style.color = t.css; return ui.el('div', {}, [svg(k, 22), ui.el('span', {}, [n, `${t.does} On you: ${t.you.toLowerCase()}. ${t.cure} You have ${k === 'phys' ? `${EL.ward(k)} Armour` : `${EL.ward(k)}%`}.`])]); })); ui.sheet.querySelector('p').after(box); }

  /* ----- signs on the screen ----- */
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const ails = Object.assign(document.createElement('div'), { id: 'ails' }), foe = Object.assign(document.createElement('div'), { id: 'foe', hidden: true }); ails.setAttribute('role', 'status'); foe.innerHTML = '<b></b><div><i></i></div><small></small>';
  const life = document.getElementById('life'); if (life) life.after(ails); { const top = document.querySelector('#top > div'); if (top) top.append(foe); }
  const SHOW = [['burn', 'fire', 3], ['chill', 'cold', 1.8], ['ice', 'cold', 0.65], ['shock', 'light', 4], ['pois', 'chaos', 5], ['bleed', 'phys', 4]], chips = SHOW.map(([k, t]) => { const c = document.createElement('span'), bar = document.createElement('i'); c.style.color = TYPES[t].css; c.append(svg(t, 14), k === 'ice' ? 'Frozen' : TYPES[t].you, bar); c.bar = bar; c.on = false; return c; });
  let foeWas = null, foeHp = -1;
  const signs = () => { SHOW.forEach(([k, , full], i) => { const c = chips[i], on = H[k] > 0; if (on !== c.on) { c.on = on; if (on) ails.append(c); else c.remove(); } if (on) c.bar.style.transform = `scaleX(${clamp(H[k] / full, 0, 1).toFixed(2)})`; });
    let best = null, bd = 13; for (const m of mobs) if (m.on && m.alive && m.E.type && m.state !== 'rise') { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; best = m; } }
    if (best !== foeWas) { foeWas = best; foeHp = -1; foe.hidden = !best; if (best) { const t = best.E.type, w = EL.weakTo(best); foe.firstChild.replaceChildren(svg(t, 17), best.E.title); foe.children[1].firstChild.style.background = TYPES[t].css; foe.lastChild.textContent = [...elites.modNames(best), ...(w.length ? ['weak to ' + w.map(k => TYPES[k].name.toLowerCase()).join(' and ')] : [])].join(' \u00b7 '); } }
    if (best && best.hp !== foeHp) { foeHp = best.hp; foe.children[1].firstChild.style.transform = `scaleX(${clamp(best.hp / best.top, 0, 1).toFixed(3)})`; } };
  /* the shell of ice round a frozen hero, and round frozen foes */
  const iceM = new T.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x1f5a78, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.36, depthWrite: false, flatShading: true }), iceG = (() => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 437.5) % 1, k = 0.86 + 0.3 * h; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })(), shells = [0, 1, 2, 3].map(() => { const q = new T.Mesh(iceG, iceM); q.visible = false; q.renderOrder = 3; scene.add(q); return q; });
  const FL = { fire: new T.Color(TYPES.fire.hex), cold: new T.Color(TYPES.cold.hex), light: new T.Color(TYPES.light.hex), chaos: new T.Color(TYPES.chaos.hex) }, glowC = new T.Color();
  EL.pose = (dt, K, cam) => { if (!run) return; let n = 0; const t = EL.clock.value; if (H.ice > 0) { const q = shells[n++]; q.visible = true; q.position.set(P.x, 0.95, P.z); q.scale.set(0.52, 1, 0.52); }
    for (const m of mobs) { if (!m.on) continue; const E = m.E, U = E.U; let c = null, a = 0; if (m.alive) { if (E.frozen > 0) { c = FL.cold; a = 0.95; if (n < shells.length) { const q = shells[n++]; q.visible = true; q.position.set(m.x, m.r * 1.1, m.z); q.scale.set(m.r * 1.35, m.r * 1.5, m.r * 1.35); q.rotation.y = m.r * 7; } } else if (E.shock > 0) { c = FL.light; a = still() ? 0.3 : Math.sin(t * 37 + m.x * 9) > 0.35 ? 0.75 : 0.18; if (!still() && Math.random() < 0.06) elites.arc(m.x + (Math.random() - 0.5) * m.r, 0.2, m.z + (Math.random() - 0.5) * m.r, m.x + (Math.random() - 0.5) * m.r * 2, 1.5, m.z + (Math.random() - 0.5) * m.r * 2, TYPES.light.hex); } else if (m.burn > 0) { c = FL.fire; a = still() ? 0.35 : 0.35 + 0.15 * Math.sin(t * 17); if (!still() && Math.random() < 0.35) world.trail(m.x + (Math.random() - 0.5) * m.r * 1.6, 0.4 + Math.random() * 0.9, m.z + (Math.random() - 0.5) * m.r * 1.6, TYPES.fire.hex); } else if (E.pn > 0) { c = FL.chaos; a = 0.15 + 0.08 * E.pn; } else if (m.chill > 0) { c = FL.cold; a = 0.38; } }
      if (c) U.uStC.value.copy(c); U.uStA.value += (a - U.uStA.value) * Math.min(1, dt * 14); }
    for (; n < shells.length; n++) shells[n].visible = false; elites.pose(dt, cam); signs();
    const b = brand(); if (K && K.arms && K.arms.tint) { const c = b ? TYPES[b.t].hex : null; if (c !== tinted) { tinted = c; K.arms.tint(c); } } else if (K && b && !P.down) { const c = glowC.set(TYPES[b.t].hex), k = (0.1 + 0.07 * b.r) * (still() ? 1 : b.t === 'light' ? 0.6 + 0.8 * Math.random() : 0.8 + 0.25 * Math.sin(t * 4)); for (const s of [K.steel, K.steel2, K.bowM]) if (s && s.emissive) { s.emissive.r += c.r * k; s.emissive.g += c.g * k; s.emissive.b += c.b * k; } } };   /* the brand glows in the metal */
  let tinted;
  EL.edge = hex => { const b = brand(); return b ? TYPES[b.t].hex : hex; };
  EL.ink = (text, css) => (css === '#ffe08a' && EL.last && P.t - EL.lastAt < 0.02 && /^\d/.test(text) ? EL.last : css);   /* a number is written in the colour of what did the harm */

  EL.clear = won => { clearHero(); elites.clear(won); };
  { const fc = fx.clear; fx.clear = () => { fc(); EL.clear(); }; }
  EL.bind = (r, u) => { run = r; ui = u; cleanBrands(r.save); if (!r.save.gear) r.save.gear = { on: {}, bag: [] }; };
  const elites = makeElites({ ...o, EL, fx, KEYS, TYPES, run: () => run, mile, still, S }); EL.elites = elites; EL.elite = elites.make; EL.mark = elites.mark; EL.due = f => f >= 3 && !S().brands.met; EL.join = m => { m.w = world; dress(m); ownWorld(m); fresh(m); elites.warm(m); };   /* a monster is taken in as soon as its body is made */ for (const m of mobs) if (!m.stub) EL.join(m);
  return EL;
}
