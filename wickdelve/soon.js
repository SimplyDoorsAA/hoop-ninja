/* Work that can wait a moment: the big painted pictures, the monsters' bodies. It is done in small slices while the title screen is already showing, and all of it before the first step into the land.
   A job is a function, or a generator that stops for breath now and then. */
const jobs = []; let done = 0, now = null;
export const soon = (fn, first) => { if (first) jobs.unshift(fn); else jobs.push(fn); };
export const waiting = () => jobs.length + (now ? 1 : 0), share = () => { const n = done + waiting(); return n ? done / n : 1; };
/* works for about so many milliseconds; true while there is more */
export function work(ms = Infinity) { const t0 = performance.now(); while (waiting() && performance.now() - t0 < ms) { if (now) { if (now.next().done) { now = null; done++; } } else { const r = jobs.shift()(); if (r && r.next) now = r; else done++; } } return waiting() > 0; }
