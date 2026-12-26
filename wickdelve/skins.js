/* The sculpted bodies of the monsters and guardians (bodies.js wears them). Until one is there, or if it never comes, the monster's older shaped body is used */
import { sculpted, wear } from './bodies.js';
const twoLegs = { pelvis: 'bod', neck: 'trunk', clavL: 'trunk', clavR: 'trunk', handL: 'foreL', handR: 'foreR', footL: 'shinL', footR: 'shinR' }, give = { pelvis: ['bod', 'trunk', 0.4], neck: ['trunk', 'head', 0.5], clavL: ['trunk', 'armL', 0.3], clavR: ['trunk', 'armR', 0.3] };
export const SKINS = {
  mud: sculpted({ dir: 'rot-ghoul', name: 'Rot Ghoul', tint: [0.65, 0.84, 0.54], turn: { jaw: -0.24 }, paint: [[0, 1.62, -0.08, 0.13, 0.21, 0.22], [0.13, 1.64, 0.04, 0.05, 0.12, 0.45]], home: twoLegs, soft: give }),   /* the mouth was sculpted this far open (radians) */
  chant: sculpted({ dir: 'dirge-ghoul', name: 'Dirge Ghoul', tint: [0.56, 0.6, 0.5], turn: { jaw: 0.23 }, home: twoLegs, soft: give }),
  frog: sculpted({ dir: 'bog-stalker', name: 'Bog Stalker', tint: [0.72, 0.82, 0.62], glow: [4.5, 0.4, 0.1], seek: [0.02, 0.09], home: { neck: 'trunk', clavL: 'trunk', clavR: 'trunk' }, soft: { neck: ['trunk', 'head', 0.5], clavL: ['trunk', 'armL', 0.3], clavR: ['trunk', 'armR', 0.3] } }),
  puff: sculpted({ dir: 'sporemaw', name: 'Sporemaw', tint: [0.74, 0.7, 0.66], glow: [2.6, 0.35, 0.2], seek: [0.015, 0.06], turn: { jaw: -0.18 }, metal: 0.05 }),
  twin: sculpted({ dir: 'twinwick', name: 'Twinwick', tint: [0.53, 0.53, 0.55], glow: [0.1, 0.22, 0.75], seek: [0.03, 0.2], hue: 'blue', mirror: true }),
  shell: sculpted({ dir: 'bonehide', name: 'Bonehide', tint: [0.68, 0.68, 0.64], glow: [3, 0.3, 0.1], seek: [0.012, 0.06] }),
  dig: sculpted({ dir: 'burrower', name: 'Burrower', tint: [0.95, 0.86, 0.8], glow: [5, 0.3, 0.08], seek: [-0.03, 0.02], paint: [[0.05, 0.64, 1.15, 0.12, 0.2, [2.1, 1.75, 1.9]], [0.3, 0.02, 0.72, 0.1, 0.26, [2, 2.1, 2]], [0.03, 0.44, 0.93, 0.07, 0.14, [1.7, 1.8, 1.7]]] }),
  moth: sculpted({ dir: 'grave-moth', name: 'Grave Moth', tint: [0.86, 0.8, 0.7], turn: { jaw: -0.46 }, glow: [3.4, 0.22, 0.08], seek: [0.03, 0.14] }),
  soot: sculpted({ dir: 'ashwing', name: 'Ashwing', tint: [1, 0.95, 0.93], glow: [2.4, 0.6, 0.12], seek: [0.02, 0.12], turn: { jaw: -0.44 } }),
  tick: sculpted({ dir: 'blast-tick', name: 'Blast Tick', tint: [0.68, 0.62, 0.6], glow: [6, 0.4, 0.1], seek: [0.01, 0.06] }),
  /* the guardians */
  mire: sculpted({ dir: 'mother-mire', name: 'Mother Mire', tint: [0.8, 0.86, 0.7], turn: { jaw: -0.3 }, metal: 0.05, home: twoLegs, soft: give }),
  warden: sculpted({ dir: 'warden', name: 'Wick Warden', tint: [1.5, 1.45, 1.4], metal: 0.3, glow: [1.6, 0.8, 0.2], seek: [-0.05, 0.05] }),
  dim: sculpted({ dir: 'dimkeeper', name: 'Dimkeeper', tint: [1.3, 1.25, 1.3], metal: 0.05, glow: [4, 0.35, 0.1], seek: [0.02, 0.1] }),
  bell: sculpted({ dir: 'bellwright', name: 'Bellwright', tint: [1.25, 1.3, 1.25], metal: 0.3, glow: [4, 0.6, 0.15], seek: [0.02, 0.12] }),
  bellows: sculpted({ dir: 'bellows', name: 'Great Bellows', tint: [0.95, 0.9, 0.85], metal: 0.25, glow: [3.5, 0.5, 0.12], seek: [0.05, 0.2] }),
  astro: sculpted({ dir: 'astronomer', name: 'Pale Astronomer', tint: [1.15, 1.2, 1.35], metal: 0.2, glow: [2.2, 0.5, 0.4], seek: [0.05, 0.2] }),
  wright: sculpted({ dir: 'threadwright', name: 'Threadwright', tint: [1.05, 1.0, 1.1], metal: 0.15, glow: [4, 0.6, 0.15], seek: [0.05, 0.2] }),
  eel: sculpted({ dir: 'eel', name: 'Silt Eel', tint: [1.15, 1.2, 1.15], metal: 0.1, glow: [0.55, 0.75, 0.4], seek: [-0.6, -0.3] }),
  tide: sculpted({ dir: 'tide', name: 'Gloam Tide', tint: [1.35, 1.4, 1.4], metal: 0.3 }),
  pilgrim: sculpted({ dir: 'pilgrim', name: 'Glass Pilgrim', plain: true }),
};
export const rotGhoul = () => SKINS.mud.body;
/* the names of a two-legged monster's joints */
export const limbs = m => ({ trunk: m.trunk, head: m.head, jaw: m.jaw, armL: m.arms[0], armR: m.arms[1], foreL: m.arms[0].low, foreR: m.arms[1].low, legL: m.legs[0], legR: m.legs[1], shinL: m.legs[0].low || m.legs[0].shin, shinR: m.legs[1].low || m.legs[1].shin, ...(m.hands && { handL: m.hands[0], handR: m.hands[1] }), ...(m.feet && { footL: m.feet[0], footR: m.feet[1] }) });
export { wear };
