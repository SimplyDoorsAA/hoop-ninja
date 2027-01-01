/* Every place on the pale road, in the order the story walks them. */
import harrow from './harrow.js'; import gate from './gate.js'; import moor from './moor.js'; import fen from './fen.js'; import cinder from './cinder.js'; import frost from './frost.js'; import orchard from './orchard.js'; import vale from './vale.js'; import wall from './wall.js'; import shore from './shore.js'; import quarry from './quarry.js';
export const PLACES = { harrow, gate, moor, fen, quarry, cinder, frost, orchard, vale, wall, shore };
/* may this crook be walked to? */
export const known = (s, id) => id === 'harrow' || !!s[PLACES[id]?.pre + 'lit'] || !!PLACES[id]?.opens?.(s);
