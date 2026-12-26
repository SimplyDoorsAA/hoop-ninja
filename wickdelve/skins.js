/* The sculpted bodies of the ordinary monsters (bodies.js wears them). Until one is there, or if it never comes, the monster's older shaped body is used */
import { sculpted, wear } from './bodies.js';
const twoLegs = { pelvis: 'bod', neck: 'trunk', clavL: 'trunk', clavR: 'trunk', handL: 'foreL', handR: 'foreR', footL: 'shinL', footR: 'shinR' }, give = { pelvis: ['bod', 'trunk', 0.4], neck: ['trunk', 'head', 0.5], clavL: ['trunk', 'armL', 0.3], clavR: ['trunk', 'armR', 0.3] };
export const SKINS = {
  mud: sculpted({ dir: 'rot-ghoul', name: 'Rot Ghoul', tint: [0.65, 0.84, 0.54], turn: { jaw: -0.24 }, shade: [0, 1.62, -0.08, 0.13, 0.21, 0.22], home: twoLegs, soft: give }),   /* the mouth was sculpted this far open (radians) */
  chant: sculpted({ dir: 'dirge-ghoul', name: 'Dirge Ghoul', tint: [0.56, 0.6, 0.5], turn: { jaw: -0.2 }, home: twoLegs, soft: give }),
  frog: sculpted({ dir: 'bog-stalker', name: 'Bog Stalker', tint: [0.72, 0.82, 0.62], glow: [4.5, 0.4, 0.1], seek: [0.02, 0.09], home: { neck: 'trunk', clavL: 'trunk', clavR: 'trunk' }, soft: { neck: ['trunk', 'head', 0.5], clavL: ['trunk', 'armL', 0.3], clavR: ['trunk', 'armR', 0.3] } }),
  puff: sculpted({ dir: 'sporemaw', name: 'Sporemaw', tint: [0.74, 0.7, 0.66], glow: [2.6, 0.35, 0.2], seek: [0.015, 0.06], turn: { jaw: -0.18 }, metal: 0.05 }),
  twin: sculpted({ dir: 'twinwick', name: 'Twinwick', tint: [0.53, 0.53, 0.55], glow: [0.5, 0.85, 2.6], seek: [0.01, 0.09], hue: 'blue', mirror: true }),
  shell: sculpted({ dir: 'bonehide', name: 'Bonehide', tint: [0.68, 0.68, 0.64], glow: [3, 0.3, 0.1], seek: [0.012, 0.06] }),
  dig: sculpted({ dir: 'burrower', name: 'Burrower', tint: [0.6, 0.57, 0.54], glow: [2.6, 0.35, 0.12], seek: [0.0, 0.05] }),
  moth: sculpted({ dir: 'grave-moth', name: 'Grave Moth', tint: [0.56, 0.52, 0.45], turn: { jaw: -0.46 }, glow: [3.4, 0.22, 0.08], seek: [0.03, 0.14] }),
  soot: sculpted({ dir: 'ashwing', name: 'Ashwing', tint: [0.74, 0.71, 0.71], glow: [2.4, 0.6, 0.12], seek: [0.02, 0.12], turn: { jaw: -0.44 } }),
  tick: sculpted({ dir: 'blast-tick', name: 'Blast Tick', tint: [0.68, 0.62, 0.6], glow: [6, 0.4, 0.1], seek: [0.01, 0.06] }),
};
export const rotGhoul = () => SKINS.mud.body;
/* the names of a two-legged monster's joints */
export const limbs = m => ({ trunk: m.trunk, head: m.head, jaw: m.jaw, armL: m.arms[0], armR: m.arms[1], foreL: m.arms[0].low, foreR: m.arms[1].low, legL: m.legs[0], legR: m.legs[1], shinL: m.legs[0].low || m.legs[0].shin, shinR: m.legs[1].low || m.legs[1].shin, ...(m.hands && { handL: m.hands[0], handR: m.hands[1] }), ...(m.feet && { footL: m.feet[0], footR: m.feet[1] }) });
export { wear };
