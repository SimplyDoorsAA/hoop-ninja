/* The opening: the hero digs out of their own grave at Nettlewick, reads the stone, and gives an old gravedigger the surprise of his life. Seen once by each hero, and again whenever Odda is asked how it began. */
import { OPENING, tell } from './staydown.js';
import { ease } from './film.js';
const mix = (a, b, t) => a + (b - a) * t;

/* film, the grave (signs.js), Pell's figure (roads.js). Everything is set in the grave's own ground: x to the right, z away from the stone */
export function openGrave({ film, signs, pell, P, world, sfx, hero, puff }, after) {
  const t = signs.tomb; if (!t) { after(); return false; }
  const at = (x, y, z) => [t.x + x * t.b + z * t.a, y, t.z - x * t.a + z * t.b], say = o => tell(o, hero);
  /* he stands to the left of the stone with his spade. His own figure brings a grave of its own along, so he is set where the two lie one over the other */
  if (pell) { const a = t.turn - 0.12, s = Math.sin(a), c = Math.cos(a); pell.position.set(t.x - (1.0 * c + 0.45 * s), 0, t.z - (-1.0 * s + 0.45 * c)); pell.rotation.set(0, a, 0); pell.visible = true; }
  const [hx, , hz] = at(0, 0, 0.35), face = t.turn; P.x = hx; P.z = hz; P.vx = P.vz = 0; P.face = face; film.sunk = -2.6; P.down = 1.2;
  const knock = (n, name) => { let k = 0; return x => { if (k < n && x > 0.5 + k * 0.62) { k++; sfx(name, 0, { x: P.x, z: P.z }); } }; };
  const out = () => { film.sunk = 0; P.down = 0; }, turned = () => { out(); const [x, , z] = at(0.75, 0, 5.2); P.x = x; P.z = z; P.face = t.turn + Math.PI + 0.32; };
  let dust = 0; const scratch = [knock(3, 'scurry'), knock(4, 'dropbone'), knock(5, 'crunch')];
  return film.play([
    ...OPENING.dark.map((w, i) => ({ black: true, words: w, move: scratch[i] })),
    { words: say(OPENING.up), len: 5.6, eye: k => at(mix(1.55, 1.8, ease(k)), mix(0.55, 1.25, ease(k)), mix(3.1, 3.6, k)), at: k => at(0, mix(0.25, 0.95, ease(k * 1.3)), 0.2), start: () => sfx('slam', 0, { x: P.x, z: P.z }),
      move: (s, dt) => { const k = ease((s - 0.5) / 3.6); film.sunk = mix(-2.0, 0, k); P.down = Math.max(0.0001, 0.62 * (1 - ease((s - 2.6) / 2))); if ((dust += dt) > 0.28 && k < 0.9) { dust = 0; puff(P.x, P.z, 0, 0, 5); if (s < 3) sfx('crunch', 0, { x: P.x, z: P.z }); } }, end: turned },
    { words: say(OPENING.stone), len: 6.8, eye: k => at(mix(0.42, 0.22, k), mix(1.02, 0.94, k), mix(1.15, 0.55, ease(k))), at: () => at(0, 0.8, -1.1), start: turned },
    { words: say(OPENING.pell), len: 5.4, eye: k => at(mix(0.9, 0.7, k), 1.5, mix(1.9, 1.6, k)), at: () => at(-1.0, 1.35, -0.45), start: turned }
  ], () => { out(); after(); });
}
