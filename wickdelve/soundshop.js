/* A helper thread for sound.js: it makes effects and music away from the game, so making them never costs a frame. */
import { forge } from './forge.js';
import { perform } from './music.js';
onmessage = e => { const { id, job, a } = e.data; let ch = null; try { const g = (job === 'music' ? perform : forge)(...a); let r; do r = g.next(); while (!r.done); ch = r.value; } catch (x) {} postMessage({ id, ch }, ch ? ch.map(c => c.buffer) : []); };
postMessage({ ready: 1 });
