import { setOf } from './items.js';
import { gemOf } from './gems.js';
import { plan } from './land.js';
/* Feats: badges earned by playing. They give nothing but the badge, so they never change how strong the hero is.
   Earned feats live in the save as save.feats = { id: true }. Most are worked out from what the save already holds
   (deepest floor, level, guardians beaten), so a player with an old save gets those the first time the game opens. */
const MONSTERS = ['mud', 'moth', 'frog', 'puff', 'shell', 'tick', 'chant', 'soot', 'dig', 'twin'];
const GUARDIANS = ['mire', 'warden', 'bell', 'eel', 'dim', 'bellows', 'wright', 'astro', 'pilgrim', 'tide'];
const beat = (s, list) => list.filter(k => s.beaten && s.beaten[k] > 0).length;

/* counting what the save holds. Everything is read with care: these run on every kill, and on old saves */
const bits = n => { let k = 0; for (n = n | 0; n; n >>>= 1) k += n & 1; return k; }, sum = o => (o && typeof o === 'object' ? Object.values(o).reduce((a, n) => a + bits(n), 0) : 0), milesOld = s => (s.land && s.land.old) || 0;
const fires = s => (s.land ? sum(s.land.lit) : 0), places = s => (s.land ? sum(s.land.seen) : 0), found = s => (Array.isArray(s.sets) ? s.sets : []), whole = s => { const on = s.gear && s.gear.on; return !!on && ['cap', 'coat', 'grips', 'boots'].every(k => on[k] && setOf(on[k]) >= 0 && setOf(on[k]) === setOf(on.cap)); };
const gemsOf = s => Object.keys((s.gems && s.gems.own) || {}).filter(k => gemOf(k)), CLASSIC = 4;   /* the four plain cores everybody starts with do not count */
const landWalked = s => { const L = s.land; if (!L || !L.seen) return false; return Object.keys(L.walked || {}).length > 0 || Object.keys(L.seen).some(b => (L.seen[b] & 131071) === 131071 && plan(+b).places.every((q, i) => L.seen[b] >> i & 1)); };

/* `test` is for feats the save can prove on its own. Feats without one are given when the thing happens (see tick) */
export const FEATS = [
  { id: 'step', name: 'First Steps', how: 'Clear your first place', test: s => s.best >= 1 },
  { id: 'f10', name: 'Far from Home', how: 'Beat the guardian of the second land', test: s => s.best >= 10 },
  { id: 'f25', name: 'Long Walker', how: 'Beat the guardian of the fifth land', test: s => s.best >= 25 },
  { id: 'f50', name: 'Where the Road Ends', how: 'Beat the guardian of the tenth land', test: s => s.best >= 50 },
  { id: 'boss1', name: 'Guardian Breaker', how: 'Beat a guardian', test: s => beat(s, GUARDIANS) >= 1 },
  { id: 'boss5', name: 'Five Down', how: 'Beat 5 different guardians', test: s => beat(s, GUARDIANS) >= 5 },
  { id: 'boss10', name: 'Keeper of the Finds', how: 'Beat all 10 guardians', test: s => beat(s, GUARDIANS) >= 10 },
  { id: 'kinds', name: 'Know Them All', how: 'Beat every kind of monster', test: s => beat(s, MONSTERS) >= MONSTERS.length },
  { id: 'k100', name: 'Hundred Hands', how: 'Beat 100 monsters', test: s => s.kills >= 100 },
  { id: 'k1000', name: 'Thousand Lights', how: 'Beat 1,000 monsters', test: s => s.kills >= 1000 },
  { id: 'l10', name: 'Bright Wick', how: 'Reach level 10', test: s => s.level >= 10 },
  { id: 'l20', name: 'Steady Flame', how: 'Reach level 20', test: s => s.level >= 20 },
  { id: 'l40', name: 'Full Blaze', how: 'Reach level 40, the top', test: s => s.level >= 40 },
  { id: 'rank5', name: 'Keen Blade', how: 'Raise Sharpen to rank 5 in Upgrades', test: s => s.rank >= 5 },
  { id: 'clean', name: 'Untouched', how: 'Clear a place in mile 3 or later without being hurt' },
  { id: 'flawless', name: 'Flawless', how: 'Beat a guardian without being hurt' },
  { id: 'hard', name: 'Hard Road', how: 'Beat a guardian on Hard' },
  { id: 'bless5', name: 'Well Blessed', how: 'Hold 5 blessings at once' },
  /* the open country */
  { id: 'fire5', name: 'Keeper of Fires', how: 'Light 5 bonfires', test: s => fires(s) >= 5 || milesOld(s) >= 10 },
  { id: 'fire15', name: 'The Road Is Lit', how: 'Light 15 bonfires', test: s => fires(s) >= 15 || milesOld(s) >= 30 },
  { id: 'see20', name: 'Off the Trail', how: 'Find 20 places on the map', test: s => places(s) >= 20 || milesOld(s) >= 15 },
  { id: 'see60', name: 'No Blank Corners', how: 'Find 60 places on the map', test: s => places(s) >= 60 },
  { id: 'land', name: 'Every Last Stone', how: 'Find every place in one land', test: landWalked },
  /* the great sets */
  { id: 'set1', name: 'A Piece of Something', how: 'Find a piece of a great set', test: s => found(s).some(n => n > 0) },
  { id: 'set4', name: 'Dressed for the Dark', how: 'Wear all four pieces of one great set', test: whole },
  { id: 'set16', name: 'The Full Armoury', how: 'Find every piece of all five great sets', test: s => found(s).length === 5 && found(s).every(n => n === 15) },
  /* gems */
  { id: 'gem5', name: 'Bright Pockets', how: 'Own 5 gems besides the plain ones', test: s => gemsOf(s).length >= CLASSIC + 5 },
  { id: 'gem20', name: 'The Jeweller\u2019s Eye', how: 'Own 20 gems besides the plain ones', test: s => gemsOf(s).length >= CLASSIC + 20 },
  { id: 'gemring', name: 'A Closed Ring', how: 'Fill all four support sockets', test: s => !!(s.gems && Array.isArray(s.gems.sup) && s.gems.sup.length === 4 && s.gems.sup.every(Boolean)) },
  { id: 'gem10', name: 'Cut to Perfection', how: 'Raise a gem to level 10', test: s => gemsOf(s).some(k => s.gems.own[k].l >= 10) }
];
const BY_ID = Object.fromEntries(FEATS.map(f => [f.id, f]));

const CSS = `
#feat{position:fixed;left:0;right:0;margin:0 auto;width:fit-content;top:calc(76px + env(safe-area-inset-top));z-index:30;max-width:min(92vw,460px);opacity:0;padding:10px 18px;border-radius:22px;border:2px solid #ffcf6b;background:rgba(20,16,6,.94);color:#ffe7ae;font-weight:700;font-size:16px;text-align:center;pointer-events:none;text-shadow:0 1px 3px #000}
#feat.on{opacity:1}
@media(max-width:600px){#feat{top:calc(132px + env(safe-area-inset-top))}}
.card ul.feats{list-style:none;margin:0;padding:4px;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;text-align:left;max-height:calc(100vh - 285px);max-height:calc(100dvh - 285px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:110px;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#ffcf6b #141d22}
.card ul.feats li{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;padding:9px 12px;border-radius:14px;border:1px solid #4a5c62;background:#141d22;color:#b9c7cc;font-size:15px}
.card ul.feats li b{color:#d6e3e7;font-size:16px}
.card ul.feats li i{grid-row:span 2;font-style:normal;font-size:22px;width:26px;text-align:center}
.card ul.feats li span{grid-column:2}
.card ul.feats li.got{border-color:#ffcf6b;background:#33280f;color:#f0e2c0}
.card ul.feats li.got b{color:#ffcf6b}
@media(max-height:480px){.card ul.feats{max-height:calc(100dvh - 170px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:90px}.card ul.feats li{padding:6px 10px}}`;

/* Throws away anything in a loaded save's feats that is not a known feat set to true, so a damaged save still loads */
export function cleanFeats(save) {
  const out = {}, f = save.feats;
  if (f && typeof f === 'object') for (const id of Object.keys(BY_ID)) if (f[id] === true) out[id] = true;
  save.feats = out;
}

/* g: { R, P, save: () => the save, keep: () => write it, sfx } */
export function makeFeats(g) {
  const { R, P } = g, sfx = g.sfx || (() => {});
  const el = (tag, props = {}, kids = []) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o; };
  document.head.append(el('style', { textContent: CSS }));
  const toast = el('div', { id: 'feat' });   /* always on the page and filled when needed, so screen readers announce it */
  toast.setAttribute('role', 'status'); document.body.append(toast);
  const queue = []; let showing = false;
  /* finds a free strip near the top, clear of every heading, line and button; if there is none, the news waits until there is */
  const SKIP = new Set(['stage', 'vig', 'hurt', 'low', 'feat', 'fps', 'gptip']), seen = (e, top) => { for (let q = e; q; q = q.parentElement) { const c = getComputedStyle(q); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; if (q === top) return true; } return true; };
  function place() {   /* never over an open menu or the name of a place; only the title may keep its own line */
    const sheet = document.querySelector('.sheet:not([hidden])'), title = sheet && (sheet.classList.contains('title') || sheet.classList.contains('scene')); if ((sheet && !title) || document.getElementById('padedit')) return false; const name = document.getElementById('place'); if (name && name.textContent && seen(name, name)) return false;
    const busy = []; for (const top of document.body.children) { if (SKIP.has(top.id) || top.className === 'pop' || top.className === 'loot' || /SCRIPT|STYLE/.test(top.tagName) || top.hidden || (title && top !== sheet)) continue; for (const e of [top, ...top.querySelectorAll('*')]) { const text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!text && !/^(BUTTON|CANVAS|svg|I|IMG|INPUT)$/.test(e.tagName)) continue; const c = e.getBoundingClientRect(); if (c.width && c.height && c.bottom > 0 && c.top < innerHeight * 0.62 && seen(e, top)) busy.push(c); } }
    for (const top of innerWidth <= 600 ? [132, 176, 220, 264, 308, 76] : [76, 20, 124]) { toast.style.top = `calc(${top}px + env(safe-area-inset-top))`; const a = toast.getBoundingClientRect(); if (!busy.some(c => c.left < a.right + 6 && c.right > a.left - 6 && c.top < a.bottom + 4 && c.bottom > a.top - 4)) return true; }
    return false;
  }
  function nextToast() {
    if (!queue.length) { showing = false; toast.classList.remove('on'); toast.textContent = ''; return; }
    showing = true; toast.textContent = queue[0]; if (!place()) { toast.textContent = ''; toast.classList.remove('on'); setTimeout(nextToast, 700); return; } const text = queue.shift(); toast.classList.add('on'); let n = 0;
    const watch = setInterval(() => { if (++n * 200 >= 3200) { clearInterval(watch); nextToast(); } else if (!place()) { clearInterval(watch); queue.unshift(text); toast.textContent = ''; toast.classList.remove('on'); setTimeout(nextToast, 700); } }, 200);   /* a menu may open underneath it: then it steps aside and comes back later */
  }
  const tell = text => { queue.push(text); if (!showing) { showing = true; setTimeout(nextToast, 0); } };   // a moment later, so a screen that is just opening is already up

  const count = () => FEATS.filter(f => g.save().feats[f.id]).length;
  let fresh = [];
  function grant(id) { if (R.test) return; /* a test earns nothing */ const s = g.save(); if (!s.feats || typeof s.feats !== 'object') s.feats = {}; if (!s.feats[id]) { s.feats[id] = true; fresh.push(id); } }
  function announce() {
    if (!fresh.length) return;
    g.keep(); sfx('level');
    if (fresh.length > 2) tell(`${fresh.length} Feats earned! See them under Feats.`);
    else for (const id of fresh) tell(`Feat earned: ${BY_ID[id].name}`);
    fresh = [];
  }
  /* Gives every feat the save can already prove */
  function check() { const s = g.save(); for (const f of FEATS) if (f.test && f.test(s)) grant(f.id); announce(); }

  let hurt = false, hpWas = P.hp, ouchWas = 0, phaseWas = R.phase, killsWas = -1;
  function tick() {
    const s = g.save();
    if (R.phase === 'in' && R.wave === 0) hurt = false;        // a new floor is opening, before any monster is up
    else if (P.hp < hpWas || P.ouch > ouchWas) hurt = true;   // life went down, or the hurt flash started again (a heal in the same moment can hide the first)
    hpWas = P.hp; ouchWas = P.ouch || 0;
    if (R.phase !== phaseWas) {
      if (R.phase === 'clear') {
        const boss = R.floor % 5 === 0;
        if (!hurt && R.floor >= 3) { grant('clean'); if (boss) grant('flawless'); }
        if (boss && s.diff === 'hard') grant('hard');
        check();
      }
      if (R.phase === 'in' && Object.values(R.bless).reduce((a, n) => a + (Number(n) || 0), 0) >= 5) { grant('bless5'); announce(); }
      phaseWas = R.phase;
    }
    if (s.kills !== killsWas) { killsWas = s.kills; check(); }
  }

  /* The Feats screen. `show` and `btn` are the game's own screen and button makers, `back` is where Back goes */
  function open(show, btn, back) {
    check();
    const s = g.save(), list = el('ul', { className: 'feats' }); list.setAttribute('aria-label', 'All feats');
    for (const f of FEATS) {
      const got = !!s.feats[f.id];
      list.append(el('li', { className: got ? 'got' : '' }, [el('i', { textContent: got ? '\u2605' : '\u2606' }), el('b', { textContent: f.name }), el('span', { textContent: (got ? 'Earned: ' : 'To earn: ') + f.how })]));
      list.lastChild.firstChild.setAttribute('aria-hidden', 'true');
    }
    show('Feats', [`${count()} of ${FEATS.length} earned`], [[btn('Back', '', back, 'main')]]);
    const card = document.querySelector('.sheet .card'); card.lastElementChild.before(list);
    if (list.scrollHeight > list.clientHeight + 4) card.querySelector('p').textContent += ' \u00b7 scroll for more';
    /* keys: arrows and Page keys scroll the list; Escape or P goes Back (and must not reach the game, which would resume play) */
    card.addEventListener('keydown', e => {
      const k = e.key, page = list.clientHeight * 0.8, by = { ArrowDown: 70, ArrowUp: -70, PageDown: page, PageUp: -page, Home: -1e6, End: 1e6 }[k];
      if (by) { e.preventDefault(); list.scrollTop += by; }
      else if (k === 'Escape' || k.toLowerCase() === 'p') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) back(); }
    });
  }
  return { tell, tick, check, open, count, total: FEATS.length, grant: id => { grant(id); announce(); } };
}
