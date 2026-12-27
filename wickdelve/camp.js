/* Life at the camp: three people to talk to, the healing flask, the bonfires where the hero rests,
   the map of the country and of each land, bounties, and the story, which is told a page at a time as guardians fall. */
import { pool } from './run.js';
import { person } from './folk.js';
import { drawHold } from './holdplans.js';
import { soon } from './soon.js';
import { simplerBody, stillBody } from './coarse.js';
import { FOLK_SKINS, dress } from './campfolk.js';

export const CAMP_CSS = `
#talk{position:fixed;z-index:7;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);min-height:46px;padding:8px 20px;border-radius:6px;font-size:16px;font-weight:700;border:2px solid #ffcf6b;background:linear-gradient(180deg,#6d3c14,#3a1d0b);color:#ffe2a6;white-space:nowrap}
#talk[hidden]{display:none}body.menuing #talk{display:none}
#flask[data-empty="1"]{opacity:.55}
@media(max-width:560px){#talk{bottom:calc(286px + env(safe-area-inset-bottom))}}
.wmap{position:relative;width:100%;height:min(46vh,330px);min-height:230px;border:2px solid #5d4a30;border-radius:4px;background:radial-gradient(ellipse at 30% 30%,#4a3c28,#2a2118 70%);overflow:hidden}
.wmap svg{position:absolute;inset:0;width:100%;height:100%}
.card .wmap button{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;min-height:46px;padding:0;border-radius:50%;font-size:15px;z-index:1}
.card .wmap button:active{transform:translate(-50%,-50%) scale(.95)}
.wmap span{position:absolute;transform:translate(-50%,28px);font:600 12px/1.15 system-ui,-apple-system,sans-serif;color:#e8d9b5;text-align:center;white-space:nowrap;text-shadow:0 1px 2px #000,0 0 4px #000;pointer-events:none}
.wmap span.far{color:#8d8168}
.lmap{position:relative;width:min(100%,calc(60vh * 316 / 240));margin:0 auto;aspect-ratio:316/240;border:2px solid #5d4a30;border-radius:4px;background:#17130f;overflow:hidden}.lmap.small{width:min(100%,calc(40vh * 316 / 240))}
.lmap svg{position:absolute;inset:0;width:100%;height:100%}
@media(max-height:480px){.lmap{width:min(100%,calc((100dvh - 206px - env(safe-area-inset-bottom)) * 316 / 240))}.lmap.small{width:min(100%,calc(29vh * 316 / 240))}}
@media(max-width:560px){.wmap{height:min(62vh,520px)}}
/* a phone on its side: the land lies on the left, its fires on the right */
@media(max-height:480px) and (min-width:600px){.sheet .card:has(.lmap.small){width:min(860px,100%);grid-template-columns:auto minmax(0,1fr);align-items:center}.card:has(.lmap.small)>h2{grid-column:1/3}.card .lmap.small{width:calc((100dvh - 118px - env(safe-area-inset-bottom)) * 316 / 240);max-width:52vw;grid-column:1;grid-row:2/6}.card:has(.lmap.small)>:not(h2):not(.lmap){grid-column:2}.card:has(.lmap.small) button.side{min-height:46px;padding:4px 8px}.card:has(.lmap.small) button.main{min-height:46px}}`;

/* the guardians in the order they stand on the road, and the page of the story each one was sitting on */
const ORDER = ['mire', 'warden', 'bell', 'eel', 'dim', 'bellows', 'wright', 'astro', 'pilgrim', 'tide'];
const NAMES = { mire: 'Mother Mire', warden: 'the Wick Warden', bell: 'the Bellwright', eel: 'the Silt Eel', dim: 'the Dimkeeper', bellows: 'the Great Bellows', wright: 'the Threadwright', astro: 'the Pale Astronomer', pilgrim: 'the Glass Pilgrim', tide: 'the Gloam Tide' };
const FIRST = 'Forty nights ago the sun went down and did not come back. The last lamp in the country is the one in your hand. Ten things in the dark each swallowed a piece of the morning. Cut it out of them.';
const PAGES = {
  mire: 'Mother Mire was a midwife once. When the light went, the unborn of three villages went into the mud with her, and she has been trying to give birth to them ever since. The Rot Ghouls are the ones she finished.',
  warden: 'The Wick Warden kept the beacon on the hill. The book by his chair has one entry for every night, and the last forty are in blood. The final line reads: I did not let it go out. I was told to put it out.',
  bell: 'The Bellwright cast a bell to call the dawn. It worked. Something heard it that was not the dawn, and it has been ringing him ever since.',
  eel: 'In the belly of the Silt Eel you find lanterns like yours. Eleven of them. Each has a name scratched under the handle, in the same careful hand. The last one has your name.',
  dim: 'The Dimkeeper served an order that snuffed one lamp a year, to teach people to be humble before the dark. The robes under the ash are the same cut as the ones you were given when you took the lantern.',
  bellows: 'The Great Bellows was built to feed the dawn, and it was fed with people. The tally marks on its ribs are neat and patient. You know the hand. It scratched your name in the Eel.',
  wright: 'The Threadwright sewed the eyes of the order shut, so that none of them would see what they had done. One set of stitches has been cut from the inside. You touch the scars beside your own eyes.',
  astro: 'The Pale Astronomer worked it out first. The sun was never a fire. It was a lantern, and somebody carried it. Somebody grew tired, and set it down, and walked away to forget.',
  pilgrim: 'The Glass Pilgrim shows you everyone who took the road before you. Eleven faces, all of them yours. Each time you reach the end, you choose to forget and begin again.',
  tide: 'The Gloam Tide goes out, and on the black sand is a lantern as large as a house, quite cold. It fits your hand. You were always the one who carried it. Pick it up, and there will be a morning. The road behind you is long, and it is still dark: walk it again, and this time light it.' };

/* where they stand, measured from the camp fire, and who they are */
const FOLK = [
  { id: 'smith', name: 'Brannoch', job: 'smith', at: [-3.5, 0.1], face: 1.5, size: 1.06, say: ['Bring me metal and I will bring you teeth.', 'That edge is a disgrace. Give it here.', 'I buried my apprentice this morning. Then he got up. Mind the graves.'] },
  { id: 'odda', name: 'Odda', job: 'storyteller', at: [-1.6, 2.7], face: 2.3, size: 1.03, say: ['Sit. The dead can wait, they are good at it.', 'Every one of them was a person first. Remember that, after.', 'You talk in your sleep. You say sorry.'] },
  { id: 'peddler', name: 'Quill', job: 'peddler', at: [1.9, -3.5], face: -0.3, size: 1.03, say: ['Everything here was found. Do not ask where.', 'No refunds. The last owner was not using it.', 'Buy two and I will tell you which one bites.'] }];
export const FOLK_SOLID = [...FOLK.map(f => [f.at[0], f.at[1], 0.2]), [-2.88, 0.12, 0.25], [1.68, -2.78, 0.35]];   /* they, the anvil and the stall */
const FLAME = 'M0-8C1-5 4-4 4-.6A4 4 0 0 1-4-.6C-4-2.6-2.6-3.4-2.2-5-1.4-4.4-1-3.8-.9-3.2-.2-4.4.2-6 0-8Z';
const MAX_FLASK = 5, FLASK_COST = [120, 260, 520];

export function cleanCamp(save) {   /* a damaged or older save still loads */
  const whole = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
  const f = save.flask && typeof save.flask === 'object' ? save.flask : {}; save.flask = { n: whole(f.n, 2, MAX_FLASK) };
  const b = save.bounty; save.bounty = b && typeof b === 'object' && typeof b.k === 'string' && Object.prototype.hasOwnProperty.call(save.beaten, b.k) && b.n > 0 ? { k: b.k, n: whole(b.n, 1, 99), at: whole(b.at, 0, 1e9), pay: whole(b.pay, 0, 5000) } : null;
}

export function makeCamp(g) {
  const { T, scene, P, R, world, mobs, say, pop, sfx, show, hide, btn, el, keep, build, maxLife, travel, begin, kinds } = g, land = () => g.land(), S = g.save, C = {};
  const own = k => S().beaten[k] > 0, first = () => btn('Back', '', () => { hide(); }, 'main');

  /* ----- the people: each has their own face, body and clothes, built in folk.js ----- */
  const folk = FOLK.map(f => { const k = person(f.id), grp = k.grp; scene.add(grp); grp.visible = false; grp.scale.setScalar(f.size); return { f, grp, k, x: 0, z: 0, base: 0, on: false }; });
  for (const q of folk) soon(() => { q.lod = simplerBody(q.grp, { bit: 0 }); q.k.act(q.base, true); q.far = stillBody(q.grp); });   /* a simpler shape for their shadows, and for when they stand far off */
  /* their sculpted bodies go on when they have come, once the people on the roads have been copied from the older ones (met: roads.js), and only while nobody sees it: from afar, or with the camera turned away */
  const clothe = (q, d) => { if (q.k.skinned || !q.met || !q.far || !FOLK_SKINS[q.f.id].body) return; const c = g.cam; if (c && d < 30 && !land().fading && R.phase !== 'menu') { const e = c.matrixWorld.elements, x = q.x - c.position.x, z = q.z - c.position.z; if (-(x * e[8] + z * e[10]) > -1.2) return; }
    q.far(false); q.lod.far = false; for (const o of q.grp.children.slice()) if (o.name === 'far' || o.name === 'shadow') { o.removeFromParent(); o.geometry.dispose(); } if (!dress(q.k, q.f.id)) return;
    q.grp.traverse(o => { if (o.isMesh && o.userData.threw) o.castShadow = true; }); q.k.act(q.base, true); q.lod = q.k.skinned.lod = simplerBody(q.grp, { bit: 0 }); q.far = null; };
  let stone = null;

  /* ----- the button that appears beside somebody ----- */
  const talk = el('button', { id: 'talk', type: 'button', hidden: true }); document.body.append(talk); let near = null, tapAt = 0;
  C.talk = () => { if (!near || R.paused || performance.now() - tapAt < 400) return false; if (near === 'look') { const s = world.maps.story(P.x, P.z); if (!s) return false; tapAt = performance.now(); sfx('pick'); show('You look closer', [s.text], [[btn('Back', '', hide, 'main')]]); return true; } tapAt = performance.now(); const n = near; near = null; talk.hidden = true; sfx('pick'); (n === 'light' || n === 'fire' ? atFire() : n === 'ring' ? land().again() : n === 'errand' ? quests().act() : screens[n]()); return true; };
  talk.addEventListener('click', ev => { ev.preventDefault(); C.talk(); });   /* on release only: opening on the press let the same finger land on the new card */

  /* ----- the flask ----- */
  C.refill = () => { R.flask = S().flask.n; }; C.sipping = () => (P.sip || 0) > 0;
  C.drink = () => { if (P.down || R.paused || (P.sip || 0) > 0) return; if (!(R.flask > 0)) { pop(P.x, 2.2, P.z, 'The flask is empty', '#cbbd9f'); return; } if (P.hp >= maxLife()) { pop(P.x, 2.2, P.z, 'Not hurt', '#cbbd9f'); return; } P.sip = 0.95; sfx('drink'); P.sipped = false; P.draw = 0; P.full = false; P.tq = 0; };

  /* ----- what each of them offers ----- */
  const line = f => f.say[(R.floor + f.id.length) % f.say.length], who = id => FOLK.find(f => f.id === id), title = id => `${who(id).name}, the ${who(id).job}`;
  const buy = (label, small, price, fn, again, off) => { const b = btn(label, off || `${small} \u00b7 ${price} Glints`, () => { if (off || S().glints < price || performance.now() - tapAt < 500) return; tapAt = performance.now(); S().glints -= price; fn(); keep(); sfx('coin'); again(); }, 'pick'); b.disabled = !!off || S().glints < price; return b; };
  const quests = () => g.quests && g.quests(), card = (id, lines, rows) => { const q = quests(); if (q) q.join(id, lines, rows, screens[id]); show(title(id), lines, rows); if (q) q.settle(); };   /* errands join each person's own card: quests.js */
  const screens = {
    smith() { const f = S().flask, c = FLASK_COST[f.n - 2]; card('smith', [`\u201c${line(who('smith'))}\u201d`, `You have ${S().glints} Glints.`], [[btn('Workbench', 'wear, polish, temper and break down gear', () => build.gear(screens.smith), 'pick'), buy('Bigger flask', `one more drink at every rest (now ${f.n})`, c, () => { f.n++; R.flask = (R.flask || 0) + 1; }, screens.smith, f.n >= MAX_FLASK ? 'as big as it gets: 5 drinks' : '')], [first()]]); },
    peddler() { const f = R.floor, sold = R.sold || (R.sold = {}), gone = k => (sold[k] ? 'sold' : ''), m = S().mats; card('peddler', [`\u201c${line(who('peddler'))}\u201d`, `You have ${S().glints} Glints. New goods whenever you rest.`], [
      [buy('Wrapped gear', 'one piece, Bright or better', 40 + 5 * Math.min(f, 40), () => { sold.gear = 1; build.give(build.gift(f, 1), P.x, P.z); }, screens.peddler, gone('gear') || (build.full() ? 'your bag is full' : '')), buy('Wound salve', 'heals you fully', 15 + f, () => { sold.salve = 1; P.hp = maxLife(); }, screens.peddler, gone('salve') || (P.hp >= maxLife() ? 'you are not hurt' : ''))],
      [buy('Wickdust', '4 pinches for the workbench', 45, () => { sold.dust = 1; m.dust += 4; }, screens.peddler, gone('dust')), buy('Kindle Stone', 'brightens a piece of gear', 170, () => { sold.kindle = 1; m.kindle++; }, screens.peddler, gone('kindle')), ...(() => { const r = g.rods(), left = r.left(), k = S().cls === 'mage' && (sold.rod || left[R.floor % left.length]); return k ? [buy(r.list[k].name, r.list[k].text, r.price, () => { sold.rod = k; r.give(k); }, screens.peddler, gone('rod'))] : []; })()], [first()]]); },
    odda() { const b = S().bounty, got = ORDER.filter(own), rows = [], lines = [`\u201c${line(who('odda'))}\u201d`];
      if (!b) { const p = pool(R.floor), k = p[(R.floor * 7 + S().kills + (C.turned || 0)) % p.length], n = 5 + Math.min(7, Math.floor(R.floor / 3)), pay = 40 + 6 * Math.min(R.floor, 50), name = kinds[k] || k; lines.push(`She has a name on her list: ${n} ${name}.`); rows.push([btn('Take the bounty', `put down ${n} ${name} for ${pay} Glints`, () => { S().bounty = { k, n, at: S().beaten[k] || 0, pay }; keep(); screens.odda(); }, 'pick')]); }
      else { const have = Math.min(b.n, (S().beaten[b.k] || 0) - b.at), name = kinds[b.k] || b.k; lines.push(`Your bounty: ${Math.max(0, have)} of ${b.n} ${name}.`); if (have < b.n) rows.push([btn('Give up this bounty', 'she will offer another', () => { S().bounty = null; C.turned = (C.turned || 0) + 1; keep(); screens.odda(); }, 'pick')]); if (have >= b.n) rows.push([btn('Collect the bounty', `${b.pay} Glints and 2 Wickdust`, () => { if (S().bounty !== b) return; S().bounty = null; S().glints += b.pay; S().mats.dust += 2; keep(); sfx('level'); screens.odda(); }, 'pick')]); }
      rows.push([btn('Hear the story', got.length ? `${got.length} of ${ORDER.length} pages found` : 'how the dark began', () => C.story(screens.odda, got.length), 'pick')], [first()]); card('odda', lines, rows); } };
  C.story = (back, i) => { const got = ORDER.filter(own), n = Math.max(0, Math.min(got.length, i)), k = got[n - 1]; const row = []; if (n > 0) row.push(btn('Earlier', '', () => C.story(back, n - 1), 'pick')); if (n < got.length) row.push(btn('Later', '', () => C.story(back, n + 1), 'pick')); show(n ? `Page ${n}: ${NAMES[k]}` : 'How the dark began', [n ? PAGES[k] : FIRST, ...(n === got.length && got.length < ORDER.length ? ['The next page is inside the next guardian.'] : [])], [row, [btn('Back', '', back, 'main')]].filter(r => r.length)); };
  C.pageOf = k => PAGES[k] || '';

  /* ----- a bonfire: light it once, then rest there whenever you like ----- */
  const atFire = () => { const l = land(), f = l.fire(); if (!f) return; if (!f.lit) l.kindle(f); P.face = Math.atan2(f.x - P.x, f.z - P.z); l.rest(f); sfx('heal'); C.fireScreen(f); };
  C.fireScreen = f => { const l = land(), n = l.gifts(), back = () => C.fireScreen(f), gems = g.gems && g.gems(), have = g.blessings(), page = R.page, news = R.news || []; R.page = ''; R.news = null;
    show(f.name, [...(page ? [page] : []), ...news, 'You rest. Your wounds close, your flask is full, and the dead get up again.', ...(have ? [`Blessings: ${have}.`] : [])], [
      ...(n ? [[btn(n > 1 ? `Choose a blessing (${n})` : 'Choose a blessing', 'earned out in the country', () => g.bless(back), 'main')]] : []),
      [btn('Travel', 'to any fire you have lit', () => C.map(back), 'pick'), btn('Map', 'what you have found here', () => C.landMap(l.band, back), 'pick')],
      [btn('Bag', 'wear what you found', () => build.gear(back), 'pick'), gems ? btn('Gems', 'change your special move', () => gems(back), 'pick') : btn('Motes', 'change what your moves do', () => (build.motesAt ? build.motesAt(back) : build.motes([btn('Back', '', back, 'tab')], ['weapon', 'special', 'Art'])), 'pick')],
      ...(quests() && !R.guest ? [[btn('Journal', 'errands for the camp people', () => quests().screen(back), 'pick')]] : []),
      [btn('Get up', '', hide, n ? '' : 'main')]]); };

  /* ----- the map of the country: six lands on one road, and round again deeper in the dark ----- */
  C.map = (back, title2, lapAt) => { const s = S(), L = land(), topBand = L.top(), top = Math.floor(topBand / 10) * 10, lap = lapAt === undefined ? Math.floor((R.phase === 'menu' ? topBand : L.band) / 10) * 10 : lapAt, wide = innerWidth > 560, lands = world.maps.lands, spots = [], isOpen = b => b <= topBand;
    for (let i = 0; i < 10; i++) { const row = wide ? Math.floor(i / 5) : Math.floor(i / 2), col = wide ? i % 5 : i % 2, x = wide ? (row ? 4 - col : col) : (row % 2 ? 1 - col : col); spots.push(wide ? [11 + x * 19.5, 27 + row * 43 + Math.sin(i * 2.1) * 6] : [27 + x * 46 + Math.sin(i * 1.7) * 5, 9 + row * 19 + (i % 2) * 3]); }
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), draw = (tag, at) => { const o = document.createElementNS(NS, tag); for (const k of Object.keys(at)) o.setAttribute(k, at[k]); svg.append(o); return o; }; svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    spots.forEach(([x, y], i) => { const l = lands[(lap + i) % lands.length]; draw('ellipse', { cx: x, cy: y, rx: wide ? 11 : 25, ry: wide ? 21 : 10, fill: '#' + l.grass.toString(16).padStart(6, '0'), opacity: isOpen(lap + i) ? 0.75 : 0.18 }); });
    for (let i = 1; i < 10; i++) { const [ax, ay] = spots[i - 1], [bx, by] = spots[i], open = isOpen(lap + i); draw('path', { d: `M${ax} ${ay} Q${(ax + bx) / 2 + (by - ay) * 0.12} ${(ay + by) / 2 + 4} ${bx} ${by}`, fill: 'none', stroke: open ? '#ffcf6b' : '#6b5c44', 'stroke-width': open ? 3 : 2, 'stroke-dasharray': open ? '' : '4 5', 'vector-effect': 'non-scaling-stroke' }); }
    const box = el('div', { className: 'wmap' }); box.append(svg); const here = L.band, again = () => C.map(back, title2, lap);
    spots.forEach(([x, y], i) => { const b0 = lap + i, open = isOpen(b0), l = lands[b0 % lands.length], b = btn(open ? String(b0 + 1) : '?', '', () => { sfx('pick'); C.landMap(b0, again, true); }); b.style.left = x + '%'; b.style.top = y + '%'; b.disabled = !open; b.setAttribute('aria-label', open ? `Land ${b0 + 1}, ${l.name}` : 'Not reached yet'); if (b0 === here) b.setAttribute('aria-pressed', 'true'); const t = el('span', { textContent: open ? l.name.replace(/^The /, '') : 'dark', className: open ? '' : 'far' }); t.style.left = x + '%'; t.style.top = y + '%'; box.append(b, t); });
    show(title2 || 'The country', ['Pick a land, then a fire you have lit. Every guardian you beat opens the way to the next land.'], [[...(lap > 0 ? [btn('Nearer lands', '', () => C.map(back, title2, lap - 10), 'pick')] : []), ...(lap < top ? [btn('Farther lands', '', () => C.map(back, title2, lap + 10), 'pick')] : [])], [btn('Back', '', back, 'main')]].filter(r => r.length)); g.sheet.querySelector('p').after(box); };

  /* ----- the map of one land: what was found is drawn, the rest lies in fog. With `go` its fires can be tapped to travel ----- */
  C.landMap = (band, back, go) => { const L = land(), p = L.plan(band), l = world.maps.lands[band % world.maps.lands.length], inside = L.band === band && R.phase !== 'menu', wide = innerWidth > 560, hex = v => '#' + v.toString(16).padStart(6, '0'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), mk = (tag, at, kids = '') => { const o = document.createElementNS(NS, tag); for (const k of Object.keys(at)) o.setAttribute(k, at[k]); if (kids) o.textContent = kids; svg.append(o); return o; };
    const X0 = -158, Z0 = -25, W = 316, D = 290; svg.setAttribute('viewBox', `${X0} ${Z0} ${W} ${D}`); svg.setAttribute('role', 'img'); const seen = p.places.map(q => L.seen(band, q.i)), lit = p.fires.map((_, k) => L.lit(band, k)), nSeen = seen.filter(Boolean).length; seen[0] = seen[0] || lit[0]; p.fires.forEach((i, k) => { if (lit[k]) seen[i] = true; }); svg.setAttribute('aria-label', `Map of ${l.name}: ${nSeen} of ${p.places.length} places found`);
    mk('rect', { x: X0, y: Z0, width: W, height: D, fill: hex(l.woods), opacity: 0.55 });
    for (const t of p.trails) { const [a, b] = t; if (!seen[a] && !seen[b]) continue; const full = seen[a] && seen[b], pts = seen[a] ? t.pts : t.pts.slice().reverse(), part = full ? pts : pts.slice(0, Math.max(2, Math.round(pts.length * 0.45))); mk('polyline', { points: part.map(e => e.join()).join(' '), fill: 'none', stroke: hex(l.dirt), 'stroke-width': full ? 4 : 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': full ? '' : '3 5', opacity: full ? 1 : 0.7 }); }
    for (const q of p.spurs) { const t = p.trails[q.t]; if (seen[t[0]] && seen[t[1]]) mk('polyline', { points: q.pts.map(e => e.join()).join(' '), fill: 'none', stroke: hex(l.dirt), 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-dasharray': '3 3.4', opacity: 0.85 }); }   /* side paths show once both ends of their road are known */
    let shut = false; if (p.keep !== undefined && seen[p.keep]) drawHold(p.hold, L.gatesOf(band), (a, x, z, w) => (shut = shut || a === 3, mk('rect', { x, y: z, width: w + 0.1, height: 2.1, fill: ['#17120d', '#8b7f6b', '#b9ab8c', '#ff8a4a'][a] })));   /* the stronghold: floors, stairs, and the gates that are still shut */
    /* names are set down last, fires first, each where it covers no other name, fire or edge: under its place, else over it, else beside */
    const names = [], label = (q, t, dy, cls) => names.push([q, t, dy, cls]), setNames = () => { const F = wide ? 6.6 : 8.4, put = [], fire = p.fires.filter((i, k) => lit[k] || seen[i]).map(i => p.places[i]), hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      for (const [q, t, dy, cls] of names.sort((a, b) => (b[3] ? 1 : 0) - (a[3] ? 1 : 0))) { const w = t.length * F * 0.29 + 1.5, up = -(dy - F * 0.72); let best = null, bs = 1e9; for (const [ax, ay, cost] of [[0, dy, 0], [0, up, 0.5], [w * 0.7, dy, 1], [-w * 0.7, dy, 1], [w * 0.7, up, 1.5], [-w * 0.7, up, 1.5], [0, dy + F, 2], [0, up - F, 2], [w + 7, 2, 2], [-w - 7, 2, 2], [w * 0.7, dy + F, 3], [-w * 0.7, dy + F, 3], [w * 0.7, up - F, 3], [-w * 0.7, up - F, 3]]) { const x = Math.max(X0 + w + 1, Math.min(X0 + W - w - 1, q.x + ax)), y = Math.max(Z0 + F, Math.min(Z0 + D - 2, q.z + ay)), r = [x - w, y - F * 0.85, x + w, y + F * 0.3]; let s = cost; for (const b of put) s += hit(r, b) * 20; for (const f of fire) s += hit(r, [f.x - 5, f.z - 5, f.x + 5, f.z + 5]) * (f === q ? 4 : 2); if (s < bs) { bs = s; best = [x, y, r]; } } put.push(best[2]); drawName({ x: best[0], z: best[1] }, t, 0, cls); } };
    const drawName = (q, t, dy, cls) => mk('text', { x: q.x, y: q.z + dy, 'text-anchor': 'middle', 'font-size': wide ? 6.6 : 8.4, 'font-family': 'Georgia,serif', 'font-weight': 700, fill: cls || '#f0dfba', stroke: '#120e0a', 'stroke-width': 1.6, 'paint-order': 'stroke' }, t);
    for (const q of p.places) { if (!seen[q.i] || q.type === 'hold') continue; if (q.type === 'site') mk('path', { d: `M${q.x - 6} ${q.z + 5}v-7l6 -5l6 5v7z`, fill: '#d8c49a', stroke: '#1a0e04', 'stroke-width': 1 }); else mk('circle', { cx: q.x, cy: q.z, r: q.rad, fill: hex(l.grass), stroke: q.type === 'ring' ? '#cfc6b4' : '#1a140e', 'stroke-width': q.type === 'ring' ? 1.6 : 0.8, 'stroke-dasharray': q.type === 'ring' ? '2 2' : '' }); if (q.type === 'glade') mk('path', { d: `M${q.x - 2.2} ${q.z - 1.4}h4.4v3h-4.4z`, fill: '#c89a4a', stroke: '#2a1c0c', 'stroke-width': 0.5 }); if (q.type === 'ring') mk('text', { x: q.x, y: q.z + 3, 'text-anchor': 'middle', 'font-size': 9, fill: L.beaten(band) ? '#9a917e' : '#ff8a5a' }, L.beaten(band) ? '\u25cb' : '\u2620'); }
    const marks = quests() ? quests().pins(band) : []; for (const q of marks) { mk('path', { d: `M${q.x} ${q.z}l-3 -5.4a3.5 3.5 0 1 1 6 0z`, fill: '#ffd95a', stroke: '#1a0e04', 'stroke-width': 0.8 }); mk('circle', { cx: q.x, cy: q.z - 7.2, r: 1.1, fill: '#1a0e04' }); }   /* under the names, so none is covered */
    for (const q of marks) if (!seen[q.i] || go) label(q, q.name, 6, '#ffe9a0');
    for (const q of p.places) if (seen[q.i] && (!go || q.type === 'ring') && q.type !== 'fire' && q.type !== 'camp') label(q, q.name, q.type === 'hold' ? 31 : q.rad + 5.4);
    if (p.mark) { const m = p.mark, x = m.x - m.fx * 9, y = m.z - m.fz * 9; mk('path', { d: 'M-3 5V-3.4H-4V-6.6H-2.4V-5.4H-.8V-6.6H.8V-5.4H2.4V-6.6H4V-3.4H3V5ZM-.9 5V1.6a.9 .9 0 0 1 1.8 0V5Z', fill: '#ffd98a', 'fill-rule': 'evenodd', stroke: '#1a0e04', 'stroke-width': 0.9, transform: `translate(${x} ${y})` }); }   /* the great building of this land is on the map from the start: it can be seen from everywhere */
    { const f = L.fell && L.fell.at(band); if (f) { mk('circle', { cx: f.x, cy: f.z, r: 4.4, fill: '#10202c', stroke: '#bfe4ff', 'stroke-width': 0.9 }); mk('path', { d: FLAME, fill: '#bfe4ff', transform: `translate(${f.x} ${f.z + 1.4}) scale(.55)` }); label({ x: f.x, z: f.z }, 'Where you fell', 9, '#d6efff'); } }
    if (inside) { const c = Math.sin(P.face), d = Math.cos(P.face), pt = (f, r) => `${P.x + c * f + d * r} ${P.z + d * f - c * r}`; mk('path', { d: `M${pt(6, 0)}L${pt(-3.6, 3.6)}L${pt(-1.8, 0)}L${pt(-3.6, -3.6)}Z`, fill: '#fff2c8', stroke: '#1a0e04', 'stroke-width': 1 }); }
    const box = el('div', { className: go ? 'lmap small' : 'lmap' }), stops = []; box.style.setProperty('--ar', (W / D).toFixed(3)); box.append(svg); const guest = R.phase !== 'menu' && R.guest, can = go && !guest, unlit = [];
    p.fires.forEach((i, k) => { const q = p.places[i]; if (!lit[k]) { if (seen[i]) { unlit.push(q.name); mk('circle', { cx: q.x, cy: q.z, r: 3, fill: '#2a2622', stroke: '#8d8168', 'stroke-width': 1 }); label(q, q.name, 10, '#a89a7c'); } return; }
      if (can) { const b = btn(q.name, 'mile ' + q.mile, () => { sfx('pick'); if (R.phase === 'menu') begin([band, k]); else { hide(); travel(band, k); } }, 'side'); b.setAttribute('aria-label', `Travel to ${q.name}`); stops.push(b); } mk('circle', { cx: q.x, cy: q.z, r: 5, fill: '#1c120a', stroke: '#ffcf6b', 'stroke-width': 0.8 }); mk('path', { d: FLAME, fill: '#ff9a34', transform: `translate(${q.x} ${q.z + 1.6}) scale(.62)` }); mk('path', { d: FLAME, fill: '#ffe08a', transform: `translate(${q.x} ${q.z + 1.9}) scale(.3)` }); label(q, q.name, 10, '#ffd98a'); });
    setNames();
    show(l.name, [guest && go ? 'You cannot travel on a Daily or Twisted Hunt, or in a test.' : can ? 'Pick a fire to go there.' : `${nSeen} of ${p.places.length} places found. ${L.beaten(band) ? 'The guardian is beaten.' : 'A guardian waits in the ring of stones in the north.'}`, ...(shut ? ['Orange bars in the stronghold are gates that are still shut.'] : []), ...(marks.length ? [`Yellow marks are for your errands: ${[...new Set(marks.map(q => q.name))].join(', ')}.`] : [])], [...(stops.length ? [stops] : []), [btn('Back', '', back, 'main')]]); g.sheet.querySelector('p').after(box); if (quests()) quests().settle(); };

  /* ----- called by the game ----- */
  C.floor = boss => { P.sip = 0; near = null; talk.hidden = true; const M = world.maps, on = !boss && M && M.camp; stone = null; for (const q of folk) q.on = q.grp.visible = !!on; if (!on) return; const s = M.campSide || 1;
    for (const q of folk) { q.x = M.camp[0] + s * q.f.at[0]; q.z = M.camp[1] + s * q.f.at[1]; q.base = q.f.face + (s < 0 ? Math.PI : 0); q.grp.position.set(q.x, 0, q.z); q.grp.rotation.y = q.base; } stone = [M.camp[0] + s * -0.9, M.camp[1] + s * -4.1]; };
  C.clear = () => { for (const q of folk) q.on = q.grp.visible = false; stone = null; near = null; talk.hidden = true; P.sip = 0; };
  C.tick = dt => {
    if (P.sip > 0) { if (P.ouch > 0.3 || P.down) { P.sip = 0; if (!P.sipped) pop(P.x, 2.5, P.z, 'Drink spilled!', '#ff9a86'); } else { P.sip -= dt; if (!P.sipped && P.sip < 0.4) { P.sipped = true; R.flask--; const h = Math.min(maxLife() - P.hp, Math.round(maxLife() * 0.4)); P.hp += h; sfx('heal'); pop(P.x, 2.2, P.z, `+${h} Life`, '#ffb060', true); if (world.fx) world.fx.ring(P.x, P.z, 1.4, 0xff9a40, 0.4); } } }
    let to = null; const l = land(); if (stone && !P.down && R.phase !== 'fight') { let bd = 1.75; for (const q of folk) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (d < bd) { bd = d; to = q.f.id; } } if (!to) { const f = l.fire(); if (f) to = f.lit ? 'fire' : 'light'; else if (l.canCall()) to = 'ring'; else if (quests() && quests().near()) to = 'errand'; } if (!to && !R.phase.startsWith('menu') && world.maps && world.maps.on && world.maps.story && world.maps.story(P.x, P.z)) to = 'look'; }
    { const w = !to && stone && l.held && l.held(); if (w) { if (near !== 'hold' || talk.textContent !== w.say) { near = 'hold'; talk.hidden = false; talk.textContent = w.say; } return; } }   /* a gate, or a broken edge: holds.js */
    { const w = !to && stone && l.roads && l.roads.near(); if (w) { if (near !== 'road' || talk.textContent !== w) { near = 'road'; talk.hidden = false; talk.textContent = w; } return; } }   /* people and things by the road: roads.js */
    if (to !== near) { near = to; talk.hidden = !to; if (to) talk.textContent = to === 'errand' ? quests().near() : to === 'fire' ? 'Rest at the fire' : to === 'light' ? 'Light the fire' : to === 'ring' ? `Fight ${NAMES[l.lord()]} again` : to === 'look' ? 'Examine' : `Talk to ${who(to).name}`; } };
  C.pose = t => { for (const q of folk) if (q.on) { const d = Math.hypot(P.x - q.x, P.z - q.z); clothe(q, d); q.grp.visible = d < 40; if (q.lod) q.lod.far = d > 11; if (q.far) q.far(d > 20); if (d > 20) continue; const look = d < 5 ? Math.atan2(P.x - q.x, P.z - q.z) - q.base : 0, a = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(look), Math.cos(look)))); q.look = (q.look || 0) + (a - (q.look || 0)) * 0.08; q.k.act(t + q.base, d > 3); q.k.head.rotation.y = q.look; } };
  screens.hold = () => land().holdAct(); screens.road = () => land().roads.act(); C.folk = folk;
  C.near = () => near; return C;
}
