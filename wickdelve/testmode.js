/* Wickdelve: the test mode. Pick any mile, foe, guardian, hero, weapon and element, and go straight there.
   It plays on a copy of the saved game that is thrown away afterwards: run.js swaps the copy in and out, and writes nothing while it is in use. */
import { makeBrand, TYPES, KEYS } from './elements.js';
import { ELITES } from './elites.js';
import { makeItem, makeArm, SLOTS, WEB } from './build.js';
const LANDS = ['Ashen Moor', 'Gallowmere Fen', 'Cinder Reach', 'Hoarfrost Barrens', 'Withered Orchard', 'Nightbloom Vale'];
const FOES = { mud: 'Rot Ghoul', moth: 'Grave Moth', frog: 'Bog Stalker', puff: 'Sporemaw', shell: 'Bonehide', tick: 'Blast Tick', chant: 'Dirge Ghoul', soot: 'Ashwing', dig: 'Burrower', twin: 'Twinwick' };
const LORDS = { mire: 'Mother Mire', warden: 'Wick Warden', bell: 'Bellwright', eel: 'Silt Eel', dim: 'Dimkeeper', bellows: 'Great Bellows', wright: 'Threadwright', astro: 'Astronomer', pilgrim: 'Glass Pilgrim', tide: 'Gloam Tide' };
const LAST = 60;
export const TEST_CSS = `
.card .cap{margin:4px 0 -4px;text-align:left;color:#e0b56a;font:700 15px/1.2 Georgia,Palatino,serif}
.card .row.chipsel{gap:7px}.card .row.chipsel button{min-height:46px;padding:5px 12px;font-size:15px;flex:0 1 auto}.card .row.chipsel button[aria-pressed=true]::before{content:"\\2713\\00a0"}
.card .mileat{align-self:center;min-width:96px;font:700 20px/1.1 Georgia,Palatino,serif;color:#ffd98a}`;

export function makeTest(g) {
  const { R, P, mobs, world, show, btn, el, sheet, say, HEROES, CLASSES, RODS, enter, leave, begin, look, maxLife } = g;
  const S = { mile: 1, meet: 'road', n: 1, form: 'plain', hero: 0, cls: 'blade', rod: 'bolt', el: '', power: 'fit', diff: 'normal', safe: true, still: false }, X = { on: () => !!R.test };
  let set = false, was = '';
  /* one row of choices: tapping one marks it, without drawing the screen again */
  function pick(key, list, after) { const row = el('div', { className: 'row chipsel' }, list.map(([v, name]) => { const b = btn(name, '', () => { S[key] = v; if (after) after(v); refresh(); }); b.dataset.t = key + ':' + v; b.pick = () => S[key] === v; return b; })); row.showIf = () => true; return row; }
  let rows = [], mileAt = null;
  function refresh() { for (const r of rows) { const on = r.showIf ? r.showIf() : true; r.hidden = !on; if (r.capEl) r.capEl.hidden = !on; for (const b of r.querySelectorAll('button')) if (b.pick) b.setAttribute('aria-pressed', String(!!b.pick())); } mileAt.textContent = `Mile ${S.mile}`; const none = sheet.querySelector('[data-t="el:"]') || rows.flatMap(r => [...r.querySelectorAll('button')]).find(b => b.dataset.t === 'el:'); if (none) none.textContent = S.power === 'mine' ? 'My own' : 'None'; }
  const goMile = m => { S.mile = Math.max(1, Math.min(LAST, m)); if (LORDS[S.meet]) S.meet = 'road'; refresh(); };
  X.open = back => {
    { const s = g.save(), now = s.hero + s.cls; if (!R.test && now !== was) { was = now; S.hero = s.hero; S.cls = s.cls; } }   /* the hero last chosen for the real game, unless another was picked here since */
    if (!set) { set = true; const s = g.save(); S.diff = s.diff; S.mile = Math.min(LAST, s.gate); }
    mileAt = el('span', { className: 'mileat' }); const cap = (t, r) => { r.capEl = el('p', { className: 'cap', textContent: t }); return r; }, miles = el('div', { className: 'row chipsel' }, [btn('−5', '', () => goMile(S.mile - 5)), btn('−1', '', () => goMile(S.mile - 1)), mileAt, btn('+1', '', () => goMile(S.mile + 1)), btn('+5', '', () => goMile(S.mile + 5))]);
    const lands = el('div', { className: 'row chipsel' }, LANDS.map((n, i) => { const b = btn(n, '', () => goMile(i * 5 + 1)); b.pick = () => Math.floor((S.mile - 1) / 5) % 6 === i; return b; }));
    const meet = pick('meet', [['road', 'The land as normal'], ['none', 'Nobody, just walk']]), foes = pick('meet', Object.entries(FOES)), lords = pick('meet', Object.entries(LORDS), k => { S.mile = (Object.keys(LORDS).indexOf(k) + 1) * 5; });
    const one = () => !!FOES[S.meet], n = pick('n', [1, 2, 3].map(k => [k, String(k)])), form = pick('form', [['plain', 'Ordinary'], ['mark', 'Marked'], ['elite', 'Elite']]); n.showIf = form.showIf = one;
    const rod = pick('rod', [['bolt', 'Plain rod'], ...Object.keys(RODS).map(k => [k, RODS[k].name])]); rod.showIf = () => S.cls === 'mage';
    rows = [cap('Where', miles), lands, cap('Who you meet', meet), foes, cap('How many', n), cap('What kind', form), cap('Or a guardian', lords), cap('Hero', pick('hero', HEROES.map((h, i) => [i, h.name]))), cap('Weapon', pick('cls', Object.keys(CLASSES).map(k => [k, CLASSES[k].what === 'rods' ? 'Rod' : CLASSES[k].what[0].toUpperCase() + CLASSES[k].what.slice(1)]))), rod, cap('Element on the weapon', pick('el', [['', 'None'], ...KEYS.map(k => [k, TYPES[k].name])])),
      cap('How strong you are', pick('power', [['fit', 'Right for the mile'], ['mine', 'As in my own game']])), cap('How hard they hit', pick('diff', [['gentle', 'Gentle'], ['normal', 'Normal'], ['hard', 'Hard']])), cap('Can they beat you', pick('safe', [[true, 'No, I cannot fall'], [false, 'Yes']])), cap('Do they move', pick('still', [[false, 'Yes, they fight'], [true, 'No, hold them still']]))];
    show('Test mode', ['Go straight to anything. Your real game is set aside: nothing here changes it.'], [[btn('Start', '', () => X.go(), 'main')], ...rows.map(() => []), [btn('Start', '', () => X.go()), btn('Back', '', back)]]);
    const card = sheet.querySelector('.card'), slots = [...card.querySelectorAll('.row')]; rows.forEach((r, i) => { const at = slots[i + 1]; if (r.capEl) at.before(r.capEl); at.replaceWith(r); }); refresh(); R.pausedBy = R.phase !== 'menu' && R.phase !== 'dead';   /* Escape goes back to the fight */
  };
  /* the Web, lit from the middle outwards */
  const lights = n => { const lit = {}, line = ['wick']; for (const k of line) for (const t of WEB[k].to) if (!line.includes(t)) { line.push(t); if (line.length <= n + 1) lit[t] = true; } return lit; };
  /* a hero as strong as someone who has just walked here: level, a full set of gear and training for the mile */
  function fit(s) {
    const f = S.mile; s.level = Math.max(1, Math.min(40, Math.round(f * 1.1))); s.xp = 0; s.rank = Math.min(10, Math.floor(f * 0.45)); s.tree = f >= 5 ? { tough: Math.min(5, Math.floor(f / 4)), hide: Math.min(3, Math.floor(f / 7)), blows: Math.min(3, Math.floor(f / 7)), finisher: Math.min(3, Math.floor(f / 10)) } : {}; s.beaten = Object.assign({}, s.beaten); Object.keys(LORDS).forEach((k, i) => { s.beaten[k] = (i + 1) * 5 < f ? 1 : 0; });
    const r = f >= 25 ? 2 : f >= 8 ? 1 : 0; s.gear = { on: f >= 2 ? Object.fromEntries(Object.keys(SLOTS).map(k => [k, makeItem(f, r, k)])) : {}, bag: [] }; s.arsenal = { on: f >= 2 ? Object.fromEntries(['sword', 'axes', 'bow', 'rod'].map(k => [k, makeArm(f, r, k)])) : {}, bag: [] }; s.wear = {}; s.web = lights(s.level + Math.floor(f / 5)); s.motes = {}; s.sock = { attack: [null, null, null], special: [null, null, null], art: [null, null] };
  }
  /* pressed before everything is readied, it waits like Play does */
  X.go = () => { if (g.ready) g.ready(start); else start(); };
  const start = () => {
    enter(); const s = g.save(), f = S.mile; g.land.extra = FOES[S.meet] ? [S.meet] : [];   /* a foe from another land is sent for as well */ s.best = Math.max(s.best, LAST); s.gate = Math.max(s.gate, LAST - 4); if (S.power === 'fit') fit(s);
    s.hero = S.hero; s.cls = S.cls; s.diff = S.diff; s.rods = Object.fromEntries(Object.keys(RODS).map(k => [k, true])); if (S.el || S.power === 'fit') s.brands = { on: S.el ? makeBrand(f, 2, S.el) : null, bag: [], seen: true, met: true };
    g.dirty(); R.test = { safe: S.safe, still: S.still, only: '' }; begin(f, () => { if (R.test) arrive(f); });
  };
  /* the rest waits until the hero stands there: another land is loaded behind a short fade, which would wipe away whatever was set up before it */
  const arrive = f => {
    g.land.packs.off = false; if (LORDS[S.meet]) { world.put(0, 6, 0, 0); g.guardian(); } if (S.cls === 'mage') g.rod(S.rod); document.getElementById('test').hidden = false;
    if (S.meet === 'none' || FOES[S.meet]) { R.test.only = S.meet; g.land.packs.off = true; g.land.packs.drop(); const M = world.maps, q = f % 5 ? M.rooms.find(o => o.type === 'fight' && o.mile === f) : M.rooms[M.plan.ring]; if (q) { const [x, z] = M.freeNear(q.x, q.z); world.put(x, z, x, z - 5); } R.phase = 'fight'; R.test.t = 0.8; say(S.meet === 'none' ? 'Test mode: nobody is here.' : `Test mode: ${FOES[S.meet]}.`); }
    P.hp = maxLife();
  };
  /* the chosen foes stand up round the hero, and again a little after the last one falls */
  /* facing a thicket, the free spot found may be the far-off camp (or the hero's own feet): then it rises to one side instead, as near to straight ahead as there is room */
  const near = (q, a) => { const far = Math.hypot(q[0] - P.x, q[1] - P.z); if (far > 1.5 && far < 9) return q; for (let k = 1; k <= 12; k++) for (const sd of [1, -1]) { const b = a + sd * k * 0.26, at = [P.x + Math.sin(b) * 5.5, P.z + Math.cos(b) * 5.5]; if (!world.maps.blocked(at[0], at[1], 0.6)) return at; } return world.maps.freeNear(P.x, P.z); };
  function call() {
    const k = R.test.only; if (k === 'none') return; const M = world.maps; 
    for (let i = 0; i < S.n; i++) { const m = world.spare(k, true); if (!m) break; const a = P.face + (i - (S.n - 1) / 2) * 0.9, at = [P.x + Math.sin(a) * 5.5, P.z + Math.cos(a) * 5.5], [x, z] = M.blocked(at[0], at[1], 0.6) ? near(M.freeNear(at[0], at[1]), a) : at; m.spawn(x, z, Math.atan2(P.x - x, P.z - z), i * 0.5); m.hp = m.top = Math.round(m.spec.hp * g.hpMul() * 1.7); if (S.form === 'elite' && ELITES[k]) world.EL.elite(m); else if (S.form === 'mark') world.EL.mark(m); }
  }
  /* true while the test decides who is here, so that no place is ever counted as cleared */
  X.tick = dt => { const t = R.test; if (!t) return false; if (!t.only) return false; if (R.phase !== 'fight') { t.only = ''; return false; } if (mobs.some(m => m.alive && m.on)) { t.t = 2.6; return true; } if ((t.t -= dt) <= 0) { t.t = 2.6; call(); } return true; };
  X.leave = leave; X.set = S; return X;
}
