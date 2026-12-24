/* Life at the camp: three people to talk to, the healing flask that is filled there, the waystone's map of the country,
   bounties, and the story, which is told a page at a time as guardians fall. */
import { pool } from './run.js';

export const CAMP_CSS = `
#talk{position:fixed;z-index:7;left:50%;bottom:calc(62px + env(safe-area-inset-bottom));transform:translateX(-50%);min-height:46px;padding:8px 20px;border-radius:6px;font-size:16px;font-weight:700;border:2px solid #ffcf6b;background:linear-gradient(180deg,#6d3c14,#3a1d0b);color:#ffe2a6;white-space:nowrap}
#talk[hidden]{display:none}body.menuing #talk{display:none}
#flask{min-width:84px}#flask[data-empty="1"]{opacity:.55}
@media(max-width:560px){#talk{bottom:calc(230px + env(safe-area-inset-bottom))}}
.wmap{position:relative;width:100%;height:min(46vh,330px);min-height:230px;border:2px solid #5d4a30;border-radius:4px;background:radial-gradient(ellipse at 30% 30%,#4a3c28,#2a2118 70%);overflow:hidden}
.wmap svg{position:absolute;inset:0;width:100%;height:100%}
.card .wmap button{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;min-height:46px;padding:0;border-radius:50%;font-size:15px;z-index:1}
.card .wmap button:active{transform:translate(-50%,-50%) scale(.95)}
.wmap span{position:absolute;transform:translate(-50%,28px);font:600 12px/1.15 system-ui,-apple-system,sans-serif;color:#e8d9b5;text-align:center;white-space:nowrap;text-shadow:0 1px 2px #000,0 0 4px #000;pointer-events:none}
.wmap span.far{color:#8d8168}
@media(max-width:560px){.wmap{height:min(62vh,520px)}}`;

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
  { id: 'smith', name: 'Brannoch', job: 'smith', at: [-3.5, 0.1], face: 1.5, skin: 0, tint: 0x8a7a70, robe: 0x4a3626, size: [1.24, 1.03], say: ['Bring me metal and I will bring you teeth.', 'That edge is a disgrace. Give it here.', 'I buried my apprentice this morning. Then he got up. Mind the graves.'] },
  { id: 'odda', name: 'Odda', job: 'storyteller', at: [-1.6, 2.7], face: 2.3, skin: 1, tint: 0x8a80a8, robe: 0x352c4a, size: [0.94, 0.95], say: ['Sit. The dead can wait, they are good at it.', 'Every one of them was a person first. Remember that, after.', 'You talk in your sleep. You say sorry.'] },
  { id: 'peddler', name: 'Quill', job: 'peddler', at: [1.9, -3.5], face: -0.3, skin: 1, tint: 0x8c9468, robe: 0x4c5c34, size: [0.98, 0.98], say: ['Everything here was found. Do not ask where.', 'No refunds. The last owner was not using it.', 'Buy two and I will tell you which one bites.'] }];
export const FOLK_SOLID = FOLK.map(f => [f.at[0], f.at[1], 0.2]);
const MAX_FLASK = 5, FLASK_COST = [120, 260, 520];

export function cleanCamp(save) {   /* a damaged or older save still loads */
  const whole = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
  const f = save.flask && typeof save.flask === 'object' ? save.flask : {}; save.flask = { n: whole(f.n, 2, MAX_FLASK) };
  const b = save.bounty; save.bounty = b && typeof b === 'object' && typeof b.k === 'string' && Object.prototype.hasOwnProperty.call(save.beaten, b.k) && b.n > 0 ? { k: b.k, n: whole(b.n, 1, 99), at: whole(b.at, 0, 1e9), pay: whole(b.pay, 0, 5000) } : null;
}

export function makeCamp(g) {
  const { T, scene, P, R, world, mobs, say, pop, sfx, show, hide, btn, el, keep, makeHero, skins, build, maxLife, travel, begin, kinds } = g, S = g.save, C = {};
  const own = k => S().beaten[k] > 0, first = () => btn('Back', '', () => { hide(); }, 'main');

  /* ----- the people: the hero's own body in other clothes, under a long robe ----- */
  const folk = FOLK.map(f => {
    const grp = new T.Group(), k = makeHero(skins[f.skin]); scene.add(grp); grp.add(k.rig); grp.visible = false; k.rig.scale.set(f.size[0] * 1.05, f.size[1] * 1.08, f.size[0]);
    let m = null; k.rig.traverse(o => { if (o.isMesh && o.material.map === skins[f.skin]) m = o.material; }); if (m) { m.color.setHex(f.tint); m.emissive.setHex(f.tint); m.emissiveIntensity = 0.05; }
    k.hood.visible = f.skin === 0; k.bare.visible = f.skin === 1; for (const l of k.lids) l.visible = false; k.head.scale.setScalar(f.skin ? 0.92 : 0.8);
    const cloth = new T.MeshStandardMaterial({ color: f.robe, roughness: 0.95, side: T.DoubleSide }), skirt = new T.Mesh(new T.CylinderGeometry(0.2, 0.36, 0.86, 14, 4, true), cloth), p = skirt.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), low = 0.5 - p.getY(i) / 0.86, w = 1 + 0.09 * low * Math.sin(a * 7); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } skirt.geometry.computeVertexNormals(); skirt.position.y = 0.5; skirt.castShadow = true; grp.add(skirt);
    const std = (c, r = 0.8, me = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: me }), put = (geo, mat, x, y, z, up = grp) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; up.add(o); return o; };
    if (f.id === 'smith') { const iron = std(0x4a4d54, 0.45, 0.7); put(new T.CylinderGeometry(0.2, 0.25, 0.5, 9), std(0x4a3524), 0.15, 0.25, 0.75); put(new T.BoxGeometry(0.56, 0.16, 0.24), iron, 0.15, 0.58, 0.75); const horn = put(new T.ConeGeometry(0.09, 0.28, 8), iron, 0.55, 0.6, 0.75); horn.rotation.z = -Math.PI / 2; put(new T.BoxGeometry(0.34, 0.03, 0.06), new T.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }), 0.1, 0.68, 0.75); const h = new T.Group(); k.R.hand.add(h); put(new T.CylinderGeometry(0.018, 0.018, 0.4, 6), std(0x5a4030), 0, 0, 0.1, h).rotation.x = Math.PI / 2; put(new T.BoxGeometry(0.09, 0.16, 0.09), iron, 0, 0, 0.3, h); }
    const drape = (r0, r1, h, col, y) => { const o = put(new T.CylinderGeometry(r0, r1, h, 16, 3, true), new T.MeshStandardMaterial({ color: col, roughness: 0.95, side: T.DoubleSide }), 0, y, 0), v = o.geometry.attributes.position; for (let i = 0; i < v.count; i++) { const a = Math.atan2(v.getZ(i), v.getX(i)), w = 1 + 0.07 * Math.sin(a * 6 + y * 9) * (0.5 - v.getY(i) / h); v.setX(i, v.getX(i) * w); v.setZ(i, v.getZ(i) * w * 0.82); } o.geometry.computeVertexNormals(); return o; };
    if (f.id === 'smith') { const ap = put(new T.CylinderGeometry(0.25, 0.33, 0.95, 12, 1, true, -0.85, 1.7), std(0x6a4326, 0.9), 0, 0.82, 0.03); ap.material.side = T.DoubleSide; const strap = put(new T.TorusGeometry(0.27, 0.025, 6, 18), std(0x2c1c10), 0, 1.06, 0); strap.rotation.x = Math.PI / 2; }
    if (f.id === 'odda') { drape(0.13, 0.4, 0.44, 0x3c3252, 1.36); const cowl = put(new T.SphereGeometry(0.2, 16, 10, 0, 6.283, 0, 1.75), std(0x3c3252, 0.95), 0, 1.66, -0.035); cowl.material.side = T.DoubleSide; cowl.rotation.x = -0.5; cowl.scale.set(0.95, 1.08, 1.05); }
    if (f.id === 'peddler') { drape(0.13, 0.36, 0.34, 0x7a5a2c, 1.42); const felt = std(0x3c2f22, 0.95), brim = put(new T.CylinderGeometry(0.31, 0.33, 0.025, 20), felt, 0, 1.79, 0.01); brim.rotation.x = 0.08; put(new T.CylinderGeometry(0.1, 0.165, 0.2, 14), felt, 0, 1.89, 0); put(new T.CylinderGeometry(0.168, 0.17, 0.04, 14), std(0x8a2f22), 0, 1.815, 0); const quill = put(new T.ConeGeometry(0.03, 0.36, 5), std(0xd8d0b8), 0.15, 1.97, -0.05); quill.rotation.z = -0.5; }
    if (f.id === 'odda') { const st = put(new T.CylinderGeometry(0.02, 0.028, 1.9, 7), std(0x4a3828), -0.42, 0.95, 0.22); st.rotation.z = 0.04; put(new T.OctahedronGeometry(0.09), new T.MeshBasicMaterial({ color: 0xc9a0ff, toneMapped: false }), -0.46, 1.98, 0.22); const book = put(new T.BoxGeometry(0.22, 0.05, 0.28), std(0x5a1f1f), 0.18, 1.02, 0.3); book.rotation.x = 0.5; }
    if (f.id === 'peddler') { put(new T.BoxGeometry(0.62, 0.72, 0.34), std(0x5c4630), 0, 1.15, -0.36); for (const [x, y, c] of [[-0.2, 1.62, 0x7a3028], [0.06, 1.66, 0x4a5a64], [0.22, 1.6, 0x8a7a40]]) { const r = put(new T.CylinderGeometry(0.08, 0.08, 0.5, 8), std(c), x, y, -0.36); r.rotation.z = Math.PI / 2 * 0.9; } put(new T.BoxGeometry(0.9, 0.42, 0.5), std(0x5a4128), 0.1, 0.21, 0.85); for (let i = 0; i < 5; i++) put(new T.CylinderGeometry(0.035, 0.05, 0.15, 7), new T.MeshStandardMaterial({ color: [0xa03028, 0x3a7a50, 0x4060a0, 0xa07a2a, 0x7a3a8a][i], roughness: 0.25, emissive: [0x300804, 0x04200c, 0x081030, 0x302004, 0x200828][i] }), -0.22 + i * 0.16, 0.5, 0.85); }
    k.R.a.rotation.x = f.id === 'smith' ? -0.7 : -0.15; k.L.a.rotation.x = f.id === 'odda' ? -0.7 : -0.12; k.R.e.rotation.x = f.id === 'smith' ? -0.8 : -0.2; k.L.e.rotation.x = f.id === 'odda' ? -0.7 : -0.2;
    return { f, grp, k, x: 0, z: 0, base: 0 }; });
  let stone = null;

  /* ----- the button that appears beside somebody ----- */
  const talk = el('button', { id: 'talk', type: 'button', hidden: true }); document.body.append(talk); let near = null, tapAt = 0;
  C.talk = () => { if (!near || R.paused || performance.now() - tapAt < 400) return false; tapAt = performance.now(); const n = near; near = null; talk.hidden = true; sfx('pick'); (n === 'stone' ? C.map(() => { hide(); }) : screens[n]()); return true; };
  for (const e of ['pointerdown', 'click']) talk.addEventListener(e, ev => { ev.preventDefault(); C.talk(); });

  /* ----- the flask ----- */
  C.refill = () => { R.flask = S().flask.n; }; C.sipping = () => (P.sip || 0) > 0;
  C.drink = () => { if (P.down || R.paused || (P.sip || 0) > 0) return; if (!(R.flask > 0)) { pop(P.x, 2.2, P.z, 'The flask is empty', '#cbbd9f'); return; } if (P.hp >= maxLife()) { pop(P.x, 2.2, P.z, 'Not hurt', '#cbbd9f'); return; } P.sip = 0.95; P.sipped = false; P.draw = 0; P.full = false; P.tq = 0; };

  /* ----- what each of them offers ----- */
  const line = f => f.say[(R.floor + f.id.length) % f.say.length], who = id => FOLK.find(f => f.id === id), title = id => `${who(id).name}, the ${who(id).job}`;
  const buy = (label, small, price, fn, again, off) => { const b = btn(label, off || `${small} \u00b7 ${price} Glints`, () => { if (off || S().glints < price || performance.now() - tapAt < 500) return; tapAt = performance.now(); S().glints -= price; fn(); keep(); sfx('level'); again(); }, 'pick'); b.disabled = !!off || S().glints < price; return b; };
  const screens = {
    smith() { const f = S().flask, c = FLASK_COST[f.n - 2]; show(title('smith'), [`\u201c${line(who('smith'))}\u201d`, `You have ${S().glints} Glints.`], [[btn('Workbench', 'wear, polish, temper and break down gear', () => build.gear(screens.smith), 'pick'), buy('Bigger flask', `one more drink at every camp (now ${f.n})`, c, () => { f.n++; R.flask = (R.flask || 0) + 1; }, screens.smith, f.n >= MAX_FLASK ? 'as big as it gets: 5 drinks' : '')], [first()]]); },
    peddler() { const f = R.floor, sold = R.sold || (R.sold = {}), gone = k => (sold[k] ? 'sold' : ''), m = S().mats; show(title('peddler'), [`\u201c${line(who('peddler'))}\u201d`, `You have ${S().glints} Glints. New goods at every camp.`], [
      [buy('Wrapped gear', 'one piece, Bright or better', 40 + 5 * Math.min(f, 40), () => { sold.gear = 1; build.give(build.make(f, 1), P.x, P.z); }, screens.peddler, gone('gear') || (S().gear.bag.length >= 30 ? 'your bag is full' : '')), buy('Wound salve', 'heals you fully', 15 + f, () => { sold.salve = 1; P.hp = maxLife(); }, screens.peddler, gone('salve') || (P.hp >= maxLife() ? 'you are not hurt' : ''))],
      [buy('Wickdust', '4 pinches for the workbench', 45, () => { sold.dust = 1; m.dust += 4; }, screens.peddler, gone('dust')), buy('Kindle Stone', 'brightens a piece of gear', 170, () => { sold.kindle = 1; m.kindle++; }, screens.peddler, gone('kindle'))], [first()]]); },
    odda() { const b = S().bounty, got = ORDER.filter(own), rows = [], lines = [`\u201c${line(who('odda'))}\u201d`];
      if (!b) { const p = pool(R.floor), k = p[(R.floor * 7 + S().kills + (C.turned || 0)) % p.length], n = 5 + Math.min(7, Math.floor(R.floor / 3)), pay = 40 + 6 * Math.min(R.floor, 50), name = kinds[k] || k; lines.push(`She has a name on her list: ${n} ${name}.`); rows.push([btn('Take the bounty', `put down ${n} ${name} for ${pay} Glints`, () => { S().bounty = { k, n, at: S().beaten[k] || 0, pay }; keep(); screens.odda(); }, 'pick')]); }
      else { const have = Math.min(b.n, (S().beaten[b.k] || 0) - b.at), name = kinds[b.k] || b.k; lines.push(`Your bounty: ${Math.max(0, have)} of ${b.n} ${name}.`); if (have < b.n) rows.push([btn('Give up this bounty', 'she will offer another', () => { S().bounty = null; C.turned = (C.turned || 0) + 1; keep(); screens.odda(); }, 'pick')]); if (have >= b.n) rows.push([btn('Collect the bounty', `${b.pay} Glints and 2 Wickdust`, () => { if (S().bounty !== b) return; S().bounty = null; S().glints += b.pay; S().mats.dust += 2; keep(); sfx('level'); screens.odda(); }, 'pick')]); }
      rows.push([btn('Hear the story', got.length ? `${got.length} of ${ORDER.length} pages found` : 'how the dark began', () => C.story(screens.odda, got.length), 'pick')], [first()]); show(title('odda'), lines, rows); } };
  C.story = (back, i) => { const got = ORDER.filter(own), n = Math.max(0, Math.min(got.length, i)), k = got[n - 1]; const row = []; if (n > 0) row.push(btn('Earlier', '', () => C.story(back, n - 1), 'pick')); if (n < got.length) row.push(btn('Later', '', () => C.story(back, n + 1), 'pick')); show(n ? `Page ${n}: ${NAMES[k]}` : 'How the dark began', [n ? PAGES[k] : FIRST, ...(n === got.length && got.length < ORDER.length ? ['The next page is inside the next guardian.'] : [])], [row, [btn('Back', '', back, 'main')]].filter(r => r.length)); };
  C.pageOf = k => PAGES[k] || '';

  /* ----- the map of the country: one waystone for every stretch of five miles ----- */
  C.map = (back, title2, lapAt) => { const s = S(), top = Math.floor((s.gate - 1) / 50) * 50, lap = lapAt === undefined ? top : lapAt, wide = innerWidth > 560, lands = world.maps.lands, spots = [];
    for (let i = 0; i < 10; i++) { const row = wide ? Math.floor(i / 5) : Math.floor(i / 2), col = wide ? i % 5 : i % 2, x = wide ? (row ? 4 - col : col) : (row % 2 ? 1 - col : col); spots.push(wide ? [11 + x * 19.5, 27 + row * 43 + Math.sin(i * 2.1) * 6] : [27 + x * 46 + Math.sin(i * 1.7) * 5, 9 + row * 19 + (i % 2) * 3]); }
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), draw = (tag, at) => { const o = document.createElementNS(NS, tag); for (const k of Object.keys(at)) o.setAttribute(k, at[k]); svg.append(o); return o; }; svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    spots.forEach(([x, y], i) => { const l = lands[(lap / 5 + i) % lands.length]; draw('ellipse', { cx: x, cy: y, rx: wide ? 11 : 25, ry: wide ? 21 : 10, fill: '#' + l.grass.toString(16).padStart(6, '0'), opacity: lap + i * 5 + 1 <= s.gate ? 0.75 : 0.18 }); });
    for (let i = 1; i < 10; i++) { const [ax, ay] = spots[i - 1], [bx, by] = spots[i], open = lap + i * 5 + 1 <= s.gate; draw('path', { d: `M${ax} ${ay} Q${(ax + bx) / 2 + (by - ay) * 0.12} ${(ay + by) / 2 + 4} ${bx} ${by}`, fill: 'none', stroke: open ? '#ffcf6b' : '#6b5c44', 'stroke-width': open ? 3 : 2, 'stroke-dasharray': open ? '' : '4 5', 'vector-effect': 'non-scaling-stroke' }); }
    const box = el('div', { className: 'wmap' }); box.append(svg); const here = R.phase === 'menu' ? -1 : Math.floor((R.floor - 1) / 5) * 5 + 1, locked = R.phase !== 'menu' && (R.daily || (R.twist && R.twist.length));
    spots.forEach(([x, y], i) => { const f = lap + i * 5 + 1, open = f <= s.gate, l = lands[(lap / 5 + i) % lands.length], b = btn(open ? String(f) : '?', '', () => { sfx('pick'); if (R.phase === 'menu') begin(f); else { hide(); travel(f); } }); b.style.left = x + '%'; b.style.top = y + '%'; b.disabled = !open || !!locked; b.setAttribute('aria-label', open ? `Travel to mile ${f}, ${l.name}` : 'Not reached yet'); if (f === here) b.setAttribute('aria-pressed', 'true'); const t = el('span', { textContent: open ? l.name.replace(/^The /, '') : 'dark', className: open ? '' : 'far' }); t.style.left = x + '%'; t.style.top = y + '%'; box.append(b, t); });
    show(title2 || 'The waystone', [locked ? 'The stone is silent on a Daily or Twisted run.' : R.phase === 'menu' ? 'Every guardian you beat wakes the next waystone. Pick where to begin.' : 'Pick a waystone to travel there. Your blessings come with you.'], [[...(lap > 0 ? [btn('Earlier miles', '', () => C.map(back, title2, lap - 50), 'pick')] : []), ...(lap < top ? [btn('Later miles', '', () => C.map(back, title2, lap + 50), 'pick')] : [])], [btn('Back', '', back, 'main')]].filter(r => r.length)); g.sheet.querySelector('p').after(box); };

  /* ----- called by the game ----- */
  C.floor = boss => { if (!R.been) R.been = {}; if (!R.been[R.floor]) { R.been[R.floor] = {}; C.refill(); } R.sold = R.been[R.floor];   /* a camp fills the flask and lays out its goods once in a run */ P.sip = 0; near = null; talk.hidden = true; const M = world.maps, on = !boss && M && M.on && M.camp; stone = null; for (const q of folk) q.grp.visible = !!on; if (!on) return; const s = M.campSide || 1;
    for (const q of folk) { q.x = M.camp[0] + s * q.f.at[0]; q.z = M.camp[1] + s * q.f.at[1]; q.base = q.f.face + (s < 0 ? Math.PI : 0); q.grp.position.set(q.x, 0, q.z); q.grp.rotation.y = q.base; } stone = [M.camp[0] + s * -0.9, M.camp[1] + s * -4.1]; };
  C.clear = () => { for (const q of folk) q.grp.visible = false; stone = null; near = null; talk.hidden = true; P.sip = 0; };
  C.tick = dt => {
    if (P.sip > 0) { if (P.ouch > 0.3 || P.down) { P.sip = 0; if (!P.sipped) pop(P.x, 2.5, P.z, 'Drink spilled!', '#ff9a86'); } else { P.sip -= dt; if (!P.sipped && P.sip < 0.4) { P.sipped = true; R.flask--; const h = Math.min(maxLife() - P.hp, Math.round(maxLife() * 0.4)); P.hp += h; sfx('heal'); pop(P.x, 2.2, P.z, `+${h} Life`, '#ffb060', true); if (world.fx) world.fx.ring(P.x, P.z, 1.4, 0xff9a40, 0.4); } } }
    let to = null; if (stone && !P.down && !mobs.some(m => m.alive && m.on)) { let bd = 1.75; for (const q of folk) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (d < bd) { bd = d; to = q.f.id; } } if (Math.hypot(P.x - stone[0], P.z - stone[1]) < Math.min(bd, 1.75)) to = 'stone'; }
    if (to !== near) { near = to; talk.hidden = !to; if (to) talk.textContent = to === 'stone' ? 'Touch the waystone' : `Talk to ${who(to).name}`; } };
  C.pose = t => { for (const q of folk) if (q.grp.visible) { const d = Math.hypot(P.x - q.x, P.z - q.z); q.k.rig.visible = d < 40; const look = d < 5 ? Math.atan2(P.x - q.x, P.z - q.z) - q.base : 0, a = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(look), Math.cos(look)))); q.k.head.rotation.y += (a - q.k.head.rotation.y) * 0.08; q.k.chest.rotation.x = Math.sin(t * 1.6 + q.base) * 0.02; if (q.f.id === 'smith' && d > 3) { const h = (t * 0.9) % 1; q.k.R.a.rotation.x = -0.7 - (h < 0.6 ? h / 0.6 : 1 - (h - 0.6) / 0.4) * 0.8; } } };
  C.near = () => near; return C;
}
