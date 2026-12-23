/* The run: floors that go down, waves, guardians on every fifth floor, levels, blessings and the save.
   The save is this game's own (key SAVE_KEY). It never reads or writes another game's saves. */
import { makeFeats, cleanFeats } from './feats.js';
import { makeBuild, cleanBuild, BUILD_CSS } from './build.js';
import { makePad, cleanPad } from './pad.js';
const SAVE_KEY = 'wickdelve_save_v1';
/* Two heroes, a boy and a girl, and four classes. A class is a kind of weapon, chosen on the title screen and kept for the whole run. The girl wears her own picture on the boy's model, a little slimmer */
export const HEROES = [{ name: 'Wren', what: 'the boy', tint: 0xffffff, size: [1, 1] }, { name: 'Sorrel', what: 'the girl', tint: 0xffffff, size: [0.84, 1.02] }];
export const CLASSES = { blade: { name: 'Blade', what: 'sword', weapon: 'sword' }, reaver: { name: 'Reaver', what: 'twin axes', weapon: 'axes' }, archer: { name: 'Archer', what: 'bow', weapon: 'bow' }, mage: { name: 'Mage', what: 'rods: bolt, frost, ember, storm', weapon: 'rod', magic: ['bolt', 'frost', 'ember', 'storm'] } };
export const OUTFITS = { plain: { name: 'Plain', tint: 0xffffff, price: 0 }, moss: { name: 'Moss', tint: 0x8fd88a, price: 60 }, ember: { name: 'Ember', tint: 0xff4a30, price: 60 }, dusk: { name: 'Dusk', tint: 0xa08cff, price: 90 }, frost: { name: 'Frost', tint: 0xa8e8ff, price: 90 }, gold: { name: 'Gold', tint: 0xffe23a, price: 150 }, shadow: { name: 'Shadow', tint: 0x60687a, price: 150 } };
const EXTRAS = { pouch: { name: 'Ember Pouch', text: 'healing embers drop more often', price: 120 } };
/* The upgrade tree: three rows, each opening from left to right. Sharpen is the old 'Sharpen weapons' rank, kept in save.rank */
const TREE = {
  sharpen: { branch: 'might', name: 'Sharpen', text: '+5% damage', c0: 30, c1: 25 }, blows: { branch: 'might', name: 'Heavy Blows', text: '+4% double hits', max: 3, needs: 'sharpen', c0: 80, c1: 50 }, finisher: { branch: 'might', name: 'Giant Slayer', text: '+15% damage to guardians', max: 3, needs: 'blows', c0: 150, c1: 80 },
  tough: { branch: 'guard', name: 'Tough', text: '+10 life', max: 5, c0: 40, c1: 30 }, hide: { branch: 'guard', name: 'Thick Hide', text: '4% less damage taken', max: 3, needs: 'tough', c0: 80, c1: 50 }, wind: { branch: 'guard', name: 'Second Wind', text: 'once a floor, a blow that would fell you leaves 1 life', max: 1, needs: 'hide', c0: 200, c1: 0 },
  hands: { branch: 'wits', name: 'Quick Hands', text: 'Art returns 8% faster', max: 3, c0: 40, c1: 30 }, pockets: { branch: 'wits', name: 'Deep Pockets', text: '+10% Glints', max: 3, needs: 'hands', c0: 80, c1: 50 }, scholar: { branch: 'wits', name: 'Scholar', text: '+10% experience', max: 3, needs: 'pockets', c0: 150, c1: 80 }
};
/* Arts: one chosen special move on its own button. They open by level, which the save already holds */
export const ARTS = { flare: { name: 'Flare', lvl: 1, cd: 8, text: 'A burst of light hits every monster near you.' }, ward: { name: 'Ward', lvl: 5, cd: 14, text: 'Nothing can hurt you for 3 seconds.' }, rush: { name: 'Rush', lvl: 10, cd: 10, text: 'All three dashes come back at once.' }, mend: { name: 'Mend', lvl: 15, cd: 20, text: 'Heals a quarter of your life.' },
  /* found Arts: monsters and guardians drop these, and once found they are yours for good */
  skyfall: { name: 'Skyfall', lvl: 1, found: true, cd: 9, text: 'Lightning strikes the four nearest monsters.' }, gale: { name: 'Gale', lvl: 1, found: true, cd: 8, text: 'A blast of wind hits and throws back every monster around you.' }, frost: { name: 'Frost', lvl: 1, found: true, cd: 10, text: 'A ring of ice hits and slows every monster around you.' }, cinder: { name: 'Cinder', lvl: 1, found: true, cd: 10, text: 'A ring of fire hits every monster around you and sets it burning.' }, bloom: { name: 'Bloom', lvl: 1, found: true, cd: 12, text: 'Hits monsters close to you and heals you for each one.' } };
/* The Daily Delve: one special run a day from floor 1, with a twist picked by the date. Clear three floors for a prize, once a day. */
export const TWISTS = [{ id: 'rush', name: 'Glint Rush', text: 'floors pay double Glints' }, { id: 'glass', name: 'Glass Monsters', text: 'monsters have less life but hit harder' }, { id: 'gift', name: 'Lantern Gifts', text: 'start with two blessings' }, { id: 'hale', name: 'Hale and Hearty', text: 'start with 40 more life' }];
const DAY = /^\d{4}-\d{2}-\d{2}$/, today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }, dayNum = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5), twistOf = day => TWISTS[((dayNum(day) % TWISTS.length) + TWISTS.length) % TWISTS.length];
export const DAILY_FLOORS = 3, FEAT_PAY = 20;
export const DIFF = { gentle: { hp: 0.8, dmg: 0.6, label: 'Gentle' }, normal: { hp: 1, dmg: 1, label: 'Normal' }, hard: { hp: 1.25, dmg: 1.35, label: 'Hard' } };
export const MAX_LEVEL = 40;
export const BLESSINGS = [
  { id: 'coals', name: 'Hot Coals', text: '+15% damage' },
  { id: 'tallow', name: 'Tallow Heart', text: '+25 Life' },
  { id: 'wax', name: 'Thick Wax', text: '8% less damage taken' },
  { id: 'wick', name: 'Swift Wick', text: 'Dashes come back 25% faster' },
  { id: 'mend', name: 'Mending Light', text: '+1 Life every second' },
  { id: 'flick', name: 'Quick Flame', text: 'Swings, chops and bashes are 10% faster' },
  { id: 'keen', name: 'Keen Edge', text: '+8% chance of a double-strength hit' },
  { id: 'breath', name: 'Deep Breath', text: 'Fills your Life right now' },
  { id: 'thirst', name: 'Ember Thirst', text: '+3 Life for every monster you beat' },
  { id: 'glow', name: 'Wide Glow', text: '+25% experience' },
  { id: 'swift', name: 'Swift Feet', text: 'You run 10% faster' },
  { id: 'mind', name: 'Clear Mind', text: 'Your Art comes back 25% faster' },
  { id: 'coin', name: 'Lucky Coin', text: '+30% Glints from every floor' }
];
const XP = { mud: 5, moth: 3, frog: 6, puff: 5, shell: 9, tick: 4, chant: 10, soot: 9, dig: 10, mire: 140, warden: 220, bell: 300, eel: 380, twin: 8, dim: 460, bellows: 540, wright: 620, astro: 700, pilgrim: 780, tide: 900 };
const NAMES = { mud: 'Mudlings', moth: 'Lamp Moths', frog: 'Frog Archers', puff: 'Puffcaps', shell: 'Shellbacks', tick: 'Fuse Ticks' };
const TIPS = { mud: 'Step out of the yellow ring before a Mudling slams.', moth: 'Lamp Moths dive along a pale line. Step off it.', frog: 'Frog Archers aim along a red line. Step off it, or dash through.', puff: 'Puffcaps puff spores in a purple ring, and once more when beaten.',
  shell: 'A Shellback\u2019s front is armour. Hit its side or back.', tick: 'A Fuse Tick stops and bursts. Beat it first, or step out of its ring.',
  chant: 'A golden Chanter sings shields onto other monsters. Beat it first.', soot: 'A Sootwing dives along a pale line, harder than a moth. Step off it.', twin: 'A Twinwick’s sparks circle it with crackling lines. Keep off the lines and beat the glowing knot.', dig: 'An Ashdigger digs under you. Step off the orange circle, then hit it while it is dazed.' };
const BOSS_TIPS = { mire: 'Mother Mire! She lobs mud at the yellow circles. Keep moving, and step back when she lifts her arms.', warden: 'The Wick Warden! Right next to it is safe from the fire spokes. Dash through its ember rings.', bell: 'The Bellwright! Dash through its rings. Step off the pale line, or its chain drags you in for a slam.', eel: 'The Silt Eel! Watch for the rattling grate and stay off its circle. Hit it while it is up, and keep out of the dark silt.', dim: 'The Dimkeeper! The braziers are out. Walk up to two corner braziers to light them, or your hits barely mark it.', bellows: 'The Great Bellows! When it draws breath, get out of the ring. Step out of its ember blast and away from falling cinders.', wright: 'The Threadwright! Threads cross the hall and flare. Stand in the gap. Its webs slow you.', astro: 'The Pale Astronomer! When starlight falls, stand inside a bright circle.', pilgrim: 'The Glass Pilgrim! Step out of the glass pane and between the shards. When it splits, the real one has a flame inside.', tide: 'The Gloam Tide! When one side goes dark, cross the line into the light. Walk through the gap in each ring, or dash through.' };
export const xpNeed = l => 40 + 26 * l;
export const pool = f => { const p = ['mud', 'moth']; if (f >= 2) p.push('frog'); if (f >= 3) p.push('puff'); if (f >= 4) p.push('shell'); if (f >= 6) p.push('tick'); if (f >= 7) p.push('chant'); if (f >= 8) p.push('soot'); if (f >= 11) p.push('dig'); if (f >= 13) p.push('twin'); return p; };
export const isBoss = f => f % 5 === 0;
export const bossFor = f => ['mire', 'warden', 'bell', 'eel', 'dim', 'bellows', 'wright', 'astro', 'pilgrim', 'tide'][(f / 5 - 1) % 10];

const CSS = `
.sheet{touch-action:pan-y;position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));background:rgba(4,7,12,.82);overflow:auto;-webkit-user-select:none;user-select:none}
.card{width:min(560px,100%);display:grid;gap:14px;text-align:center}@media(min-width:900px) and (min-height:700px){.card{zoom:1.3}}
.card h2{margin:0;font-size:30px;line-height:1.15;color:#ffcf6b;text-shadow:0 2px 6px #000}
.card p{margin:0;color:#d6e3e7;font-size:16px}
.card .row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.card button{touch-action:manipulation;min-height:52px;padding:8px 20px;border-radius:26px;font-size:17px;line-height:1.25}
.card button.main{border-color:#ffcf6b;background:#6b4f17;font-size:19px;min-height:58px}
.card button small{display:block;font-weight:500;font-size:14px;color:#d6e3e7;margin-top:3px}
.card button.tab{min-height:44px;padding:6px 16px;font-size:16px;border-radius:22px}.card button.pick{flex:1 1 150px;border-radius:18px;padding:14px 10px}
.card button:disabled{color:#8fa0a6;border-color:#4a5c62;background:#141d22}.card button:disabled small{color:#8fa0a6}.card button[aria-pressed=true]{border-color:#ffcf6b;border-width:3px}
.card a.homelink{display:inline-block;min-height:44px;padding:11px 18px;color:#9fd8e0;font-weight:700;font-size:16px}
#runhud{margin-top:6px;font-size:14px;color:#e6eff2;font-weight:600}
#xpbar{width:170px;height:6px;margin-top:5px;border-radius:3px;background:rgba(10,15,20,.8);overflow:hidden}#xpbar i{display:block;height:100%;background:#8fd6ff;transform-origin:0 0}
#bossbar{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);width:min(38vw,420px);text-align:center;pointer-events:none;text-shadow:0 1px 3px #000;font-weight:700;font-size:15px}
#bossbar div{height:14px;margin-top:4px;border-radius:7px;background:rgba(10,15,20,.85);border:1px solid #b98a4a;overflow:hidden}#bossbar i{display:block;height:100%;background:#e2603c;transform-origin:0 0}
#pause{position:fixed;right:calc(16px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));height:44px;padding:0 16px;border-radius:22px;font-size:15px}
@media(min-width:601px){#top>div:first-child{max-width:28vw}}
@media(max-width:600px){#top>div:first-child{max-width:calc(100% - 104px)}#bossbar{position:static;transform:none;width:170px;text-align:left;margin-top:6px}}
@media(max-height:480px){.card{gap:8px}.card h2{font-size:22px}.card button{min-height:46px}#bossbar{width:34vw}}`;

export function makeRun(g) {
  const { T, scene, P, mobs, world, say, pop, spark, SPOTS } = g, $ = id => document.getElementById(id), el = (tag, props = {}, kids = []) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o; };
  document.head.append(el('style', { textContent: CSS + BUILD_CSS }));
  /* ----- the save ----- */
  /* Epic items: every beaten guardian drops one at random. You own all you find, but wear only one charm, one ring and one relic. */
  const EPICS = {
    emberheart: ['Emberheart Charm', 'charm', '+40 life'], moonveil: ['Moonveil Charm', 'charm', '12% less damage taken'], quickwick: ['Quickwick Charm', 'charm', 'dashes come back 30% faster'], cinderbloom: ['Cinderbloom Charm', 'charm', 'Arts are ready 25% sooner'],
    fang: ['Gloamfang Ring', 'ring', '+18% damage'], twinspark: ['Twinspark Ring', 'ring', '+12% chance of a double hit'], gale: ['Galeband', 'ring', 'attacks 14% faster'], giant: ['Giantbane Ring', 'ring', '+35% damage to guardians'],
    stride: ['Lantern of Strides', 'relic', 'move 12% faster'], purse: ['Glintfinder Purse', 'relic', '+40% Glints from floors'], idol: ['Hale Idol', 'relic', '+20 life and 6% less damage taken'], horn: ['Stormcaller Horn', 'relic', '+10% damage and attacks 8% faster'] };
  const SLOTS = { charm: 'Charm', ring: 'Ring', relic: 'Relic' }, ep = id => (save.wear && save.wear[EPICS[id][1]] === id ? 1 : 0);
  const FINDS_KEYS = { mire: 1, warden: 1, bell: 1, eel: 1, dim: 1, bellows: 1, wright: 1, astro: 1, pilgrim: 1, tide: 1 };
  const fresh = () => ({ v: 1, mute: false, level: 1, xp: 0, best: 0, gate: 1, glints: 0, rank: 0, diff: 'normal', beaten: {}, kills: 0, art: 'flare', hero: 0, cls: 'blade', outfit: 'plain', own: {}, tree: {}, feats: {}, pad: null, calm: false, daily: null, featPaid: 0, epics: {}, wear: {}, gear: { on: {}, bag: [] }, mats: { dust: 0, shuffle: 0, kindle: 0 }, motes: {}, sock: { attack: [null, null, null], special: [null, null, null] }, web: {}, b19: false, arts: {}, twists: [] });
  let save = fresh(), canSave = true;
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const o = JSON.parse(raw); if (o && o.v === 1) save = Object.assign(fresh(), o); } } catch (e) { canSave = false; }
  { const num = (v, lo, hi) => { v = typeof v === 'number' || typeof v === 'string' ? Math.floor(Number(v)) : NaN; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };   // a save that was damaged or edited must still load
    if (typeof save.diff !== 'string' || !Object.prototype.hasOwnProperty.call(DIFF, save.diff)) save.diff = 'normal'; save.level = num(save.level, 1, MAX_LEVEL); save.xp = num(save.xp, 0, xpNeed(save.level) - 1); save.best = num(save.best, 0, 9999); save.gate = num(save.gate, 1, 9999); save.gate = Math.min(save.gate, Math.floor(save.best / 5) * 5 + 1); save.glints = num(save.glints, 0, 9999999); save.rank = num(save.rank, 0, 200); save.kills = num(save.kills, 0, 1e9);
    save.mute = save.mute === true; if (typeof save.art !== 'string' || !Object.prototype.hasOwnProperty.call(ARTS, save.art) || ARTS[save.art].lvl > save.level || (ARTS[save.art].found && !(save.arts && save.arts[save.art] === true))) save.art = 'flare'; { const a = {}; if (save.arts && typeof save.arts === 'object') for (const k of Object.keys(ARTS)) if (ARTS[k].found && save.arts[k] === true) a[k] = true; save.arts = a; }
    { const ok = {}, src = save.own && typeof save.own === 'object' && !Array.isArray(save.own) ? save.own : {}; for (const k of [...Object.keys(OUTFITS).filter(k => k !== 'plain').map(k => 'fit_' + k), ...Object.keys(EXTRAS)]) if (src[k]) ok[k] = 1; save.own = ok;
      const t = {}, ts = save.tree && typeof save.tree === 'object' && !Array.isArray(save.tree) ? save.tree : {}; for (const k of Object.keys(TREE)) if (k !== 'sharpen') { const v = num(ts[k], 0, TREE[k].max); if (v) t[k] = v; } save.tree = t;
      save.hero = num(save.hero, 0, HEROES.length - 1); if (typeof save.cls !== 'string' || !Object.prototype.hasOwnProperty.call(CLASSES, save.cls)) save.cls = 'blade';
      if (typeof save.outfit !== 'string' || !Object.prototype.hasOwnProperty.call(OUTFITS, save.outfit) || (save.outfit !== 'plain' && !save.own['fit_' + save.outfit])) save.outfit = 'plain'; }
    const b = {}; if (save.beaten && typeof save.beaten === 'object') for (const k of Object.keys(XP)) b[k] = num(save.beaten[k], 0, 1e9); save.beaten = b; cleanFeats(save); save.pad = cleanPad(save.pad); save.calm = save.calm === true; { const e = {}, w = {}; if (save.epics && typeof save.epics === 'object') for (const k of Object.keys(EPICS)) if (save.epics[k] === true) e[k] = true; if (save.wear && typeof save.wear === 'object') for (const s of Object.keys(SLOTS)) { const id = save.wear[s]; if (typeof id === 'string' && e[id] && EPICS[id][1] === s) w[s] = id; } save.epics = e; save.wear = w; } save.featPaid = num(save.featPaid, 0, 999); cleanBuild(save, save.level + Object.keys(FINDS_KEYS).filter(k => save.beaten[k] > 0).length + 1);
    { const d = save.daily && typeof save.daily === 'object' && !Array.isArray(save.daily) ? save.daily : {}, ok = v => (typeof v === 'string' && DAY.test(v) && Number.isFinite(dayNum(v)) ? v : ''); save.daily = { day: ok(d.day), best: num(d.best, 0, 9999), paid: d.paid === true, streak: num(d.streak, 0, 9999), last: ok(d.last) }; } }
  const keep = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); canSave = true; } catch (e) { canSave = false; } };
  const pad = makePad({ get: () => save.pad, set: p => { save.pad = p; keep(); }, freeze: () => g.freeze() }), controls = back => btn('Controls', 'move and resize them', () => { sheet.hidden = true; pad.open(() => { sheet.hidden = false; back(); }); });
  const calmFx = () => { if (world.fx) world.fx.calm = !!g.calm || save.calm; }, effects = () => btn(save.calm ? 'Effects: calm' : 'Effects: full', 'tap to change', e => { save.calm = !save.calm; keep(); calmFx(); const b = e.currentTarget; b.firstChild.textContent = save.calm ? 'Effects: calm' : 'Effects: full'; sfx('pick'); }); calmFx();
  const sfx = g.sfx || (() => {}), sound = () => btn(save.mute ? 'Sound: off' : 'Sound: on', 'tap to change', e => { save.mute = !save.mute; keep(); if (g.setMuted) g.setMuted(save.mute); const b = e.currentTarget; b.firstChild.textContent = save.mute ? 'Sound: off' : 'Sound: on'; b.setAttribute('aria-pressed', String(!save.mute)); sfx('pick'); }); if (g.setMuted) g.setMuted(save.mute);
  /* ----- what the hero has this run ----- */
  const R = { floor: 1, wave: 0, waves: 2, phase: 'menu', t: 0, bless: {}, boss: null, queue: [], paused: true, mendT: 0, met: {} };
  /* Fabled finds: each guardian drops one the first time you beat it, and it stays for good. Owning one is simply having beaten that guardian, so the save needs nothing new */
  const FINDS = { mire: ['Mire Heart', '+20 life'], warden: ['Warden’s Wick', '+10% damage'], bell: ['Hushed Bell', '8% less damage taken'], eel: ['Eelskin Boots', 'dashes come back 20% faster'], dim: ['Snuffer’s Hood', '+1 life each second'], bellows: ['Bellows Lung', 'attacks 8% faster'], wright: ['Spindle Ring', '+6% chance of a double hit'], astro: ['Star Lens', '+20% experience'], pilgrim: ['Glass Flame', '+2 life for each monster beaten'], tide: ['Tide Pearl', '+30 life'] };
  const dropEpic = () => { const left = Object.keys(EPICS).filter(k => !save.epics[k]); if (!left.length) { save.glints += 80; return ['the guardian\u2019s hoard', '', '+80 Glints']; } const id = left[Math.random() * left.length | 0], e = EPICS[id]; save.epics[id] = true; let worn = false; if (!save.wear[e[1]]) { save.wear[e[1]] = id; worn = true; } return [e[0], worn ? 'You are wearing it.' : `Wear it from the Hero tab (${SLOTS[e[1]]}).`, e[2]]; };
  const own = k => (save.beaten[k] > 0 ? 1 : 0);
  const tr = k => save.tree[k] || 0;
  const has = id => R.bless[id] || 0, artsOpen = () => Object.keys(ARTS).filter(k => ARTS[k].lvl <= save.level && (!ARTS[k].found || save.arts[k])), rankCost = () => 30 + save.rank * 25;
  const run = {
    R, get save() { return save; }, get paused() { return R.paused; },
    art: () => { const id = typeof save.art === 'string' && Object.prototype.hasOwnProperty.call(ARTS, save.art) && ARTS[save.art].lvl <= save.level && (!ARTS[save.art].found || save.arts[save.art]) ? save.art : 'flare'; return Object.assign({ id }, ARTS[id]); },
    secondWind: () => { if (!tr('wind') || R.windUsed) return false; R.windUsed = true; return true; }, look: () => look(),
    maxLife: () => Math.max(20, 100 + (R.daily === 'hale' ? 40 : 0) + tr('tough') * 10 + (save.level - 1) * 5 + has('tallow') * 25 + own('mire') * 20 + own('tide') * 30 + ep('emberheart') * 40 + ep('idol') * 20 + build.sum().life),
    power: m => (m && m.boss ? 1 + tr('finisher') * 0.15 : 1) * (1 + (save.level - 1) * 0.03 + save.rank * 0.05) * (1 + has('coals') * 0.15) * (1 + own('warden') * 0.1) * (1 + ep('fang') * 0.18 + ep('horn') * 0.1) * (m && m.boss ? 1 + ep('giant') * 0.35 : 1) * Math.max(0.2, 1 + build.sum().dmg / 100) * (m && m.boss ? 1 + build.sum().boss / 100 : 1),
    crit: (more = 0) => Math.random() < tr('blows') * 0.04 + has('keen') * 0.08 + own('wright') * 0.06 + ep('twinspark') * 0.12 + build.sum().crit / 100 + more,
    haste: () => 1 / (1 + has('flick') * 0.1 + own('bellows') * 0.08 + ep('gale') * 0.14 + ep('horn') * 0.08 + build.sum().haste / 100),
    speedK: () => Math.max(0.6, 1 + has('swift') * 0.1 + ep('stride') * 0.12 + build.sum().speed / 100), artK: () => 1 / (1 + has('mind') * 0.25 + tr('hands') * 0.08 + ep('cinderbloom') * 0.25 + build.sum().art / 100),
    dashK: () => 1 / (1 + has('wick') * 0.25 + own('eel') * 0.2 + ep('quickwick') * 0.3 + build.sum().dash / 100),
    taken: dmg => Math.max(1, Math.round(dmg * (R.daily === 'glass' ? 1.25 : 1) * (R.curse === 'glass' ? 1.3 : 1) * (R.twist && R.twist.includes('claws') ? 1.35 : 1) * DIFF[save.diff].dmg * Math.pow(1.08, Math.min(R.floor, 20) - 1) * Math.pow(1.03, Math.max(0, R.floor - 20)) * Math.pow(0.92, has('wax') + own('bell')) * Math.pow(0.96, tr('hide')) * (1 - ep('moonveil') * 0.12) * (1 - ep('idol') * 0.06) * (1 - build.sum().less / 100))),
    hpMul: (f = R.floor) => Math.pow(1.12, Math.min(f, 20) - 1) * Math.pow(1.04, Math.max(0, f - 20)) * DIFF[save.diff].hp * (R.daily === 'glass' ? 0.65 : 1) * (R.curse === 'giant' ? 1.4 : 1) * (R.twist && R.twist.includes('shells') ? 1.5 : 1)   // past floor 20 life and damage grow more slowly, so deep floors stay playable
  };
  const feats = makeFeats({ R, P, save: () => save, keep, sfx });
  /* ----- things on the floor: the stairs down, and healing embers ----- */
  const glowTex = g.puffTex, stairs = new T.Group(); scene.add(stairs); stairs.visible = false;
  { const slab = new T.Mesh(new T.BoxGeometry(1.7, 0.06, 1.7), new T.MeshStandardMaterial({ color: 0x12161c, roughness: 0.9 })); slab.position.y = 0.03; stairs.add(slab);
    for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.BoxGeometry(1.4, 0.05, 0.3), new T.MeshBasicMaterial({ color: new T.Color(0xffcf6b).multiplyScalar(1 - i * 0.2), toneMapped: false })); s.position.set(0, 0.07, 0.5 - i * 0.34); stairs.add(s); }
    const beam = new T.Mesh(new T.CylinderGeometry(0.75, 0.9, 3.2, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffcf6b, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.AdditiveBlending })); beam.position.y = 1.6; stairs.add(beam); stairs.beam = beam; stairs.position.set(0, 0, -0.2); }
  const embers = [0, 1, 2, 3].map(() => { const o = new T.Mesh(new T.SphereGeometry(0.17, 10, 8), new T.MeshBasicMaterial({ color: 0x8ee59a, toneMapped: false })); o.visible = false; scene.add(o); return { o, on: false, x: 0, z: 0, t: 0 }; });
  const dropEmber = (x, z) => { const e = embers.find(q => !q.on); if (e) { e.on = true; e.x = x; e.z = z; e.t = 0; } };
  /* ----- the screen furniture ----- */
  const hud = el('div', { id: 'runhud' }), xpbar = el('div', { id: 'xpbar' }, [el('i')]); $('life').after(hud, xpbar);
  const bossbar = el('div', { id: 'bossbar', hidden: true }, [el('span'), el('div', {}, [el('i')])]); bossbar.setAttribute('role', 'img'); xpbar.after(bossbar);
  const pause = el('button', { id: 'pause', type: 'button', textContent: 'Pause' }); document.body.append(pause);
  let tapGuard = 0; const sheet = el('div', { className: 'sheet', hidden: true }); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'sheetTitle'); document.body.append(sheet);
  const btn = (label, small, fn, cls = '') => { const b = el('button', { type: 'button', className: cls }, [label]); if (small) b.append(el('small', { textContent: small })); b.addEventListener('click', e => { if (e.detail !== 0 && performance.now() < tapGuard) return; /* the tap that opened Pause must not also press what appears under the finger */ if (e.detail === 0 && (stale.size || (performance.now() - shownAt < 500 && performance.now() - keyAt < 500))) return; fn(e); }); return b; };   // a key held for the fight must not press a button the moment a screen opens
  function show(title, lines, rows) { sheet.replaceChildren(el('div', { className: 'card' }, [el('h2', { id: 'sheetTitle', textContent: title }), ...lines.map(t => el('p', { textContent: t })), ...rows.map(r => el('div', { className: 'row' }, r))])); sheet.hidden = false; R.paused = true; shownAt = performance.now(); stale = new Set(downKeys); g.freeze(); const b = sheet.querySelector('button.main') || sheet.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function hide() { sheet.hidden = true; R.paused = false; R.pausedBy = false; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
  let shownAt = 0, keyAt = -1e9, stale = new Set(); const downKeys = new Set(); addEventListener('keydown', e => { keyAt = performance.now(); downKeys.add(e.code); }, true); addEventListener('keyup', e => { downKeys.delete(e.code); stale.delete(e.code); }, true); addEventListener('blur', () => { downKeys.clear(); stale.clear(); });
  const build = makeBuild({ T, scene, P, mobs, pop, spark, world, sfx, show, hide, say, btn, el, keep, R, sheet, save: () => save, guardians: () => Object.keys(FINDS).filter(own).length, maxLife: () => run.maxLife() }); run.build = build;
  document.addEventListener('focusin', e => { if (!sheet.hidden && !sheet.contains(e.target)) { const b = sheet.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll: true }); } });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !sheet.contains(b) && e.detail) b.blur(); });   // a tapped button must not keep the keyboard, or Space would press it again
  sheet.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const b = [...sheet.querySelectorAll('button:not(:disabled)')]; if (!b.length) return; const i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); });
  function paint() {
    hud.textContent = `Floor ${R.floor} \u00b7 Level ${save.level}${save.level >= MAX_LEVEL ? ' (top)' : ''}`; xpbar.firstChild.style.transform = `scaleX(${save.level >= MAX_LEVEL ? 1 : save.xp / xpNeed(save.level)})`;
    const b = R.boss && R.boss.alive ? R.boss : null; bossbar.hidden = !b; if (b) { bossbar.firstChild.textContent = b.name; bossbar.lastChild.firstChild.style.transform = `scaleX(${Math.max(0, b.hp / b.top)})`; bossbar.setAttribute('aria-label', `${b.name}: ${Math.max(0, Math.round(b.hp / b.top * 100))}% life`); }
  }
  /* ----- screens ----- */
  let tab = 'play';
  const cost = (k) => { const n = TREE[k], r = k === 'sharpen' ? save.rank : save.tree[k] || 0; return n.c0 + n.c1 * r; };
  const rankOf = k => (k === 'sharpen' ? save.rank : save.tree[k] || 0), openNode = k => !TREE[k].needs || rankOf(TREE[k].needs) > 0;
  const refocus = sel => { const q = sheet.querySelector(sel) || sheet.querySelector('[data-tab][aria-pressed=true]'); if (q) q.focus({ preventScroll: true }); };
  let boughtAt = -1e9;   // a double tap must not buy the next thing that slides under the finger
  function menu(to) {
    if (world.fx) world.fx.clear(); if (typeof to === 'string') tab = to; else if (to) tab = 'play'; /* a button hands over its click, which must not become the tab */ keep(); world.layout(0, true); world.tint(0); R.found = null; R.phase = 'menu'; R.pausedBy = false; feats.check(); for (const m of mobs) m.gone(); stairs.visible = false; for (const e of embers) e.on = false; build.sweep(); build.clear(); R.twist = []; R.loot = 0; R.curse = ''; R.boss = null; paint(); look(); { const w = build.welcome(); if (w) R.note2 = w; }
    const tabs = [['play', 'Play'], ['hero', 'Hero'], ['gear', 'Gear'], ['motes', 'Motes'], ['web', 'Web'], ['shop', 'Shop']].map(([k, n]) => { const b = btn(n, '', () => { menu(k); refocus(`[data-tab=${k}]`); }, 'tab'); b.dataset.tab = k; b.setAttribute('aria-pressed', String(tab === k)); return b; });
    R.daily = null; { const fc = feats.count(); if (fc > save.featPaid) { const n = fc - save.featPaid; save.glints += n * FEAT_PAY; save.featPaid = fc; keep(); R.note = `Feat reward: +${n * FEAT_PAY} Glints for ${n} ${n === 1 ? 'badge' : 'badges'}.`; } else if (fc < save.featPaid) save.featPaid = fc; }   /* every badge pays once, old ones too */
    if (tab === 'gear') return build.gear(null, tabs); if (tab === 'motes') return build.motes(tabs, [CLASSES[save.cls].what, { sword: 'spin', axes: 'axe throw', bow: 'full-draw shot', rod: 'full-charge bolt' }[CLASSES[save.cls].weapon] || 'special', run.art().name]); if (tab === 'web') return build.web(tabs);
    const lines = [`Level ${save.level} \u00b7 Deepest floor: ${save.best || 'none yet'} \u00b7 Glints: ${save.glints}`], rows = [tabs]; let after = null;
    if (tab === 'play') {
      const d = btnDiff(), h = HEROES[save.hero], c = CLASSES[save.cls]; lines.push(`${h.name} the ${c.name} (${c.what}). A guardian waits on every fifth floor.`);
      if (innerHeight >= 500 || !Object.keys(FINDS).some(own)) { const got = Object.keys(FINDS).filter(own); lines.push(got.length && (innerHeight < 500 || (innerWidth < 500 && got.length > 3)) ? `Fabled finds: ${got.length} of 10` : got.length ? `Fabled finds (${got.length} of 10): ` + got.map(k => `${FINDS[k][0]}, ${FINDS[k][1]}`).join(' \u00b7 ') : 'Each guardian drops a Fabled find the first time you beat it.'); }
      else lines[lines.length - 1] += ` Fabled finds: ${Object.keys(FINDS).filter(own).length} of 10.`;
      if (!canSave) lines.push('This browser is not keeping saves, so progress lasts only until you close the page.');
      rows.push([btn(save.gate > 1 ? `Start at floor ${save.gate}` : 'Start', save.gate > 1 ? 'past the last guardian you beat' : 'floor 1', () => begin(save.gate), 'main')]);
      if (save.gate > 1) rows[1].push(btn('Start at floor 1', 'from the top', () => begin(1)));
      { const d = rollDaily(), tw = twistOf(d.day); rows.push([btn('Daily Delve: ' + tw.name, d.paid ? `prize won \u00b7 best floor ${d.best} \u00b7 ${d.streak} day${d.streak === 1 ? '' : 's'} in a row` : `${tw.id === 'rush' ? 'first run today pays double Glints' : tw.text} \u00b7 clear ${DAILY_FLOORS} floors for ${dailyPrize(d)} Glints`, () => { const now = rollDaily(); begin(1, twistOf(now.day).id); })]);   /* the date is read again at the tap, in case the screen sat open overnight */ if (R.note) { lines.push(R.note); R.note = ''; } if (R.note2) { lines.push(R.note2); R.note2 = ''; } }
      if (save.best >= 10) { const b = btn('Twisted Delve', innerHeight < 500 ? 'harder rules, better loot' : 'pick harder rules for more and better loot', () => build.twisted(() => { menu('play'); refocus('[data-twd]'); }, tw => begin(save.gate, null, tw))); b.dataset.twd = '1'; rows[rows.length - 1].push(b); }
      rows.push(d, [sound(), effects(), controls(() => menu('play'))]);
      { const open = artsOpen(), cur = run.art(), next = Object.keys(ARTS).find(k => ARTS[k].lvl > save.level), hid = Object.keys(ARTS).filter(k => ARTS[k].found && !save.arts[k]).length, b = btn(`Art: ${cur.name}`, innerHeight < 500 ? (open.length > 1 ? 'tap to change' : `next at level ${ARTS[next].lvl}`) : cur.text + (open.length > 1 ? ' Tap to change.' : '') + (next ? ` Next Art at level ${ARTS[next].lvl}.` : '') + (hid ? ` ${hid} more to find in the delve.` : ''), () => { save.art = open[(open.indexOf(cur.id) + 1) % open.length]; keep(); menu(); refocus('[data-art]'); }); b.dataset.art = '1'; rows[rows.length - 1].push(b); }
      { const b = btn(`Feats: ${feats.count()} of ${feats.total}`, innerHeight < 500 || innerWidth < 500 ? '' : 'badges you have earned', () => feats.open(show, btn, () => { menu('play'); refocus('[data-feats]'); })); b.dataset.feats = '1'; rows[rows.length - 1].push(b); }
    } else if (tab === 'hero') {
      lines.push('Pick your hero and a class. The class is your weapon for the whole run. Outfits are in the Shop.');
      rows.push(HEROES.map((h, i) => { const b = btn((save.hero === i ? '\u2713 ' : '') + h.name, h.what, () => { save.hero = i; keep(); menu(); refocus(`[data-h="${i}"]`); }, 'pick'); b.dataset.h = i; b.setAttribute('aria-pressed', String(save.hero === i)); return b; }));
      rows.push(Object.keys(CLASSES).map(k => { const c = CLASSES[k], b = btn((save.cls === k ? '\u2713 ' : '') + c.name, c.what, () => { save.cls = k; keep(); menu(); refocus(`[data-c=${k}]`); }, 'pick'); b.dataset.c = k; b.setAttribute('aria-pressed', String(save.cls === k)); return b; }));
      rows.push(Object.keys(OUTFITS).filter(k => k === 'plain' || save.own['fit_' + k]).map(k => { const b = btn((save.outfit === k ? '\u2713 ' : '') + OUTFITS[k].name, 'outfit', () => { save.outfit = k; keep(); menu(); refocus(`[data-o=${k}]`); }); b.dataset.o = k; b.setAttribute('aria-pressed', String(save.outfit === k)); return b; }));
      { const mine = Object.keys(EPICS).filter(k => save.epics[k]); lines.push(mine.length ? 'Epic items: wear one charm, one ring and one relic. Guardians drop them.' : 'Epic items: beat a guardian to find your first.');
        for (const s of Object.keys(SLOTS)) { const list = mine.filter(k => EPICS[k][1] === s); if (list.length) rows.push(list.map(k => { const on = save.wear[s] === k, b = btn((on ? '\u2713 ' : '') + EPICS[k][0], `${SLOTS[s]} \u00b7 ${EPICS[k][2]}`, () => { save.wear[s] = k; keep(); menu(); refocus(`[data-e=${k}]`); }, 'pick'); b.dataset.e = k; b.setAttribute('aria-pressed', String(on)); return b; })); } }
    } else if (tab === 'shop') {
      lines.push('Everything here is bought with Glints you earn by clearing floors. Nothing costs real money.');
      const sell = (id, name, small, price) => { const b = btn(name, `${small} \u00b7 ${price} Glints`, () => { if (save.own[id] || save.glints < price || performance.now() - boughtAt < 600) return; boughtAt = performance.now(); save.glints -= price; save.own[id] = 1; keep(); sfx('level'); menu(); refocus('[data-shop]:not(:disabled)'); }); b.dataset.shop = id; b.disabled = save.glints < price; return b; };
      const hs = [], os = Object.keys(OUTFITS).filter(k => k !== 'plain' && !save.own['fit_' + k]).map(k => sell('fit_' + k, OUTFITS[k].name + ' outfit', 'a new look', OUTFITS[k].price));
      const ex = Object.keys(EXTRAS).filter(k => !save.own[k]).map(k => sell(k, EXTRAS[k].name, EXTRAS[k].text, EXTRAS[k].price));
      if (hs.length) rows.push(hs); if (os.length) rows.push(os); if (ex.length) rows.push(ex); if (!hs.length && !os.length && !ex.length) lines.push('You own every outfit and extra.');
      lines.push('Training: lasting upgrades for Glints. Each row opens from left to right.');
      for (const branch of ['might', 'guard', 'wits']) rows.push(Object.keys(TREE).filter(k => TREE[k].branch === branch).map(k => { const n = TREE[k], r = rankOf(k), full = n.max && r >= n.max, b = btn(`${n.name} ${n.max ? r + '/' + n.max : 'rank ' + r}`, !openNode(k) ? `needs ${TREE[n.needs].name}` : full ? n.text + ' \u00b7 full' : `${n.text} \u00b7 ${cost(k)} Glints`, () => { if (!openNode(k) || (n.max && rankOf(k) >= n.max) || save.glints < cost(k)) return; save.glints -= cost(k); if (k === 'sharpen') save.rank++; else save.tree[k] = rankOf(k) + 1; keep(); sfx('pick'); menu(); refocus(`[data-n=${k}]`); }, 'pick'); b.dataset.n = k; b.disabled = !openNode(k) || full || save.glints < cost(k); return b; }));
    }
    show('Wickdelve', lines, rows); const cur = sheet.querySelector('button.main'); if (!cur) refocus('[data-tab][aria-pressed=true]');
    if (g.home && tab === 'play') sheet.querySelector('.card').append(el('div', { className: 'row' }, [el('a', { href: g.home, textContent: 'All games', className: 'homelink' })]));
  }
  function look() { const h = HEROES[save.hero], c = CLASSES[save.cls], o = OUTFITS[save.outfit] || OUTFITS.plain; if (g.setLook) g.setLook({ hero: save.hero, weapon: c.weapon, magic: c.magic || null, tint: h.tint, size: h.size, cape: o.tint }); }
  function btnDiff() { return Object.keys(DIFF).map(k => { const b = btn(DIFF[k].label, k === 'gentle' ? 'softer monsters' : k === 'hard' ? 'tougher monsters' : 'as designed', () => { save.diff = k; keep(); menu(); sheet.querySelector(`[data-d=${k}]`).focus(); }); b.dataset.d = k; b.setAttribute('aria-pressed', String(save.diff === k)); if (save.diff === k) b.prepend('\u2713 '); return b; }); }
  const rollDaily = ref => { const t = today(), d = save.daily; if (d.day !== t) { d.day = t; d.best = 0; } if (d.last && dayNum(d.last) - dayNum(t) > 7) { d.last = ''; d.streak = 0; }   /* a date set far ahead by mistake must not lock the prize for good */
      if (d.last && dayNum(ref || t) - dayNum(d.last) > 1) d.streak = 0; d.paid = !!d.last && dayNum(d.last) >= dayNum(t); return d; },   /* paid means: a prize was already given for today or a later day, so turning the clock back earns nothing */
    dailyPrize = (d, day = today()) => 40 + 10 * Math.min(6, (d.last && dayNum(day) - dayNum(d.last) === 1 ? d.streak : 0) + 1);
  function begin(f, daily, twist) { R.twist = Array.isArray(twist) ? twist : []; R.loot = build.lootOf(R.twist); R.daily = typeof daily === 'string' ? daily : null; R.dailyDay = R.daily ? today() : ''; R.dailyPaid = false; R.rush = R.daily === 'rush' && !rollDaily().paid; R.bless = {}; if (R.daily === 'gift') { const bag = BLESSINGS.filter(b => b.id !== 'breath'); for (let i = 0; i < 2; i++) { const b = bag.splice(Math.random() * bag.length | 0, 1)[0]; R.bless[b.id] = 1; } } R.met = {}; g.resetHero(); look(); P.hp = run.maxLife(); hide(); startFloor(f); }
  function startFloor(f) { if (world.fx) world.fx.clear();
    R.floor = f; R.wave = 0; R.waves = isBoss(f) ? 1 : f < 3 ? 2 : 3; R.phase = 'in'; R.t = 1.4; R.windUsed = false; R.boss = null; stairs.visible = false; for (const e of embers) e.on = false; world.layout(f, isBoss(f), R.waves + 1); R.told = false; R.epic = ''; R.moteNote = ''; R.src = ''; build.sweep(); build.clear(); build.floor(f, isBoss(f)); g.homeHero(); world.tint(Math.floor((f - 1) / 5)); if (isBoss(f) && bossFor(f) === 'dim') world.unlight();
    if (isBoss(f)) { const k = bossFor(f); say(`Floor ${f}. A guardian is waking\u2026`); R.tip = BOSS_TIPS[k]; } else say(`Floor ${f}. Something is under the floor\u2026`);
    paint();
  }
  function spawnWave() {
    const f = R.floor, far = SPOTS.map(q => [...q, Math.hypot(q[0] - P.x, q[1] - P.z)]).sort((a, b) => Math.abs(a[2] - 6) - Math.abs(b[2] - 6)), used = new Set(); R.wave++;
    if (isBoss(f)) { const k = bossFor(f), b = mobs.find(m => m.kind === k), lap = Math.floor((f - 1) / 50); b.spawn(0, -2.2, 0, 0.6); b.hp = b.top = Math.round(b.spec.hp * DIFF[save.diff].hp * (R.daily === 'glass' ? 0.65 : 1) * Math.pow(2, lap) * (1 + 0.06 * Math.max(0, f - 20)) * (R.twist.includes('shells') ? 1.5 : 1)); R.boss = b; say(R.tip); sfx('boss'); R.phase = 'fight'; paint(); return; }
    const rareAt = f >= 3 && Math.random() < (R.twist.includes('pack') ? 0.36 : 0.12) ? (Math.random() * 3 | 0) : -1; const p = pool(f), n = Math.min(6, 2 + Math.ceil(f / 3) + (R.wave === R.waves ? 1 : 0)), list = []; let fresh = p.find(k => !R.met[k]);
    for (let i = 0; i < n; i++) { let k = i === 0 && fresh ? fresh : p[Math.random() * p.length | 0]; const m = mobs.find(o => o.kind === k && !o.on && !used.has(o)) || mobs.find(o => !o.boss && !o.on && !used.has(o) && p.includes(o.kind)); if (!m) break; used.add(m); list.push(m.kind); const [x, z] = far[i % far.length]; m.spawn(x, z, Math.atan2(P.x - x, P.z - z), i * 0.9); m.hp = m.top = Math.round(m.spec.hp * run.hpMul()); if (i === rareAt) build.rare(m); }
    const newKinds = [...new Set(list)].filter(k => !R.met[k]).slice(0, 2); for (const k of newKinds) R.met[k] = true;
    say(`Floor ${f}, wave ${R.wave} of ${R.waves}. ${newKinds.map(k => TIPS[k]).join(' ')}`); R.phase = 'fight';
  }
  function cleared() {
    if (world.fx) { world.fx.ring(P.x, P.z, 5, 0xffe08a, 0.8); world.fx.ring(P.x, P.z, 2.5, 0xfff0c8, 0.5); world.fx.beam(P.x, P.z, 0.6, 0xffe08a, 0.9); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; world.fx.wisp(P.x + Math.sin(a) * 5, 1.5, P.z + Math.cos(a) * 5, 1); } }   /* the floor's reward flies in from all sides */
    const f = R.floor, boss = isBoss(f), pay = Math.round((boss ? 40 + f * 2 : 6 + f * 2) * (1 + has('coin') * 0.3 + tr('pockets') * 0.1 + (boss ? 0 : ep('purse') * 0.4)) * (1 + build.sum().glint / 100) * (1 + (R.loot || 0) / 2) * (R.curse === 'giant' ? 2 : 1) * (R.rush ? 2 : 1)); const dare = build.reward(); build.sweep(); save.glints += pay; let prize = 0; if (R.daily) { const day = R.dailyDay, d = rollDaily(day);   /* the run counts for the day it began on, and pays once */
      if (d.day === day) d.best = Math.max(d.best, f); if (f >= DAILY_FLOORS && !R.dailyPaid && (!d.last || dayNum(day) > dayNum(d.last))) { prize = dailyPrize(d, day); d.streak = d.last && dayNum(day) - dayNum(d.last) === 1 ? d.streak + 1 : 1; d.last = day; R.dailyPaid = true; rollDaily(); save.glints += prize; pop(P.x, 3.2, P.z, 'Daily prize! +' + prize, '#ffd27a', true); sfx('level'); } } if (f > save.best) save.best = f; if (boss) save.gate = Math.max(save.gate, f + 1); keep();
    P.hp = Math.min(run.maxLife(), P.hp + Math.round(run.maxLife() * 0.15)); sfx('clear'); R.phase = 'clear'; { const [x, z] = world.exit(); stairs.position.set(x, 0, z); } stairs.visible = true; R.boss = null; paint();
    let found = R.found ? ` You found the ${R.found[0]}: ${R.found[1]}. It is yours to keep.` : ''; R.found = null; found += dare; if (R.moteNote) { found += R.moteNote; R.moteNote = ''; } if (R.epic) { found += R.epic; R.epic = ''; if (world.fx && !world.fx.calm) world.fx.slow = Math.max(world.fx.slow, 0.5); }
    say(`${boss ? 'The guardian is beaten!' : 'Floor cleared.'}${found} +${pay} Glints.${prize ? ` Daily prize: +${prize} Glints!` : ''} Step onto the glowing stairs${world.maps.on ? '' : ' in the middle of the hall'}.`);
  }
  function choose() {
    const bag = BLESSINGS.filter(b => !(b.id === 'breath' && P.hp >= run.maxLife())), three = []; while (three.length < 3) three.push(bag.splice(Math.random() * bag.length | 0, 1)[0]);
    R.phase = 'pick'; show(`Floor ${R.floor} cleared`, ['Pick a blessing. It lasts until you fall.'], [three.map(b => btn(b.name, b.text + (has(b.id) ? ` (you have ${has(b.id)})` : ''), () => { R.bless[b.id] = has(b.id) + 1; if (b.id === 'tallow') P.hp = Math.min(run.maxLife(), P.hp + 25); if (b.id === 'breath') { P.hp = run.maxLife(); R.bless.breath = 0; } sfx('pick'); hide(); startFloor(R.floor + 1); }, 'pick'))]);
  }
  function fallen() { build.sweep(); sfx('fall'); R.phase = 'dead'; keep(); show('You fell', [`You reached floor ${R.floor}. Your level and Glints are kept.`], [[btn('Back to the start', '', menu, 'main')]]); }
  { let t = -1e9; pause.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || performance.now() - t < 700) return; t = performance.now(); pause.click(); }); }   // Pause answers on touch-down, so it works while another finger is on the stick
  function paused() { tapGuard = performance.now() + 450; const prev = R.phase; show('Paused', [`Floor ${R.floor} \u00b7 Level ${save.level}`, Object.keys(R.bless).filter(has).map(id => BLESSINGS.find(b => b.id === id).name + (has(id) > 1 ? ' x' + has(id) : '')).join(', ') || 'No blessings yet.'], [[btn('Keep playing', '', hide, 'main'), btn('Give up this run', 'back to the start', menu), sound(), effects(), controls(paused), btn('Gear', 'wear what you found', () => build.gear(paused)), btn('Feats', `${feats.count()} of ${feats.total}`, () => feats.open(show, btn, paused))]]); R.phase = prev; R.pausedBy = true; }
  pause.addEventListener('click', () => { if (R.paused || P.down) return; paused(); });
  addEventListener('keydown', e => { if (e.repeat || pad.editing()) return; const k = e.key.toLowerCase(); if (R.pausedBy && (k === 'p' || k === 'escape')) { e.preventDefault(); hide(); } else if (k === 'p') pause.click(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !R.paused && !P.down) pause.click(); else if (!document.hidden && R.phase === 'menu' && !sheet.hidden && save.daily.day !== today()) menu(); });   /* a title screen left open overnight shows the new day's Daily */
  /* ----- called by the game ----- */
  run.gain = (m) => {   // a monster was beaten
    { const now = performance.now(); R.streak = now - (R.streakAt || 0) < 2600 ? (R.streak || 0) + 1 : 1; R.streakAt = now; if (R.streak >= 3 && !m.boss) R.streakShow = 0.22; }   /* quick kills one after another are called out */
    save.kills++; const first = !save.beaten[m.kind]; save.beaten[m.kind] = (save.beaten[m.kind] || 0) + 1; if (first && FINDS[m.kind]) { R.found = FINDS[m.kind]; pop(m.x, 2.6, m.z, FINDS[m.kind][0] + '!', '#ffd27a'); sfx('level'); }
    if (m.boss) { const e = dropEpic(); R.epic = ` Epic find: ${e[0]}${e[2] ? ` (${e[2]})` : ''}. ${e[1]}`; pop(m.x, 3.2, m.z, e[0] + '!', '#c9a0ff'); keep(); } build.kill(m); { const left = Object.keys(ARTS).filter(k => ARTS[k].found && !save.arts[k]); if (left.length && Math.random() < (m.boss ? (Object.keys(save.arts).length ? 0.4 : 1) : 0.006)) { const id = left[Math.random() * left.length | 0]; save.arts[id] = true; pop(m.x, 4, m.z, 'New Art: ' + ARTS[id].name + '!', '#8fd6ff', true); sfx('level'); R.moteNote = (R.moteNote || '') + ` New Art: ${ARTS[id].name} (${ARTS[id].text}) Choose it on the Play tab.`; keep(); } }   /* the drop is yours the moment the guardian falls */
    const sip = 3 * has('thirst') + 2 * own('pilgrim'); if (sip && !P.down) P.hp = Math.min(run.maxLife(), P.hp + sip);
    if (!m.boss && !R.twist.includes('dry') && Math.random() < (save.own.pouch ? 0.22 : 0.14)) dropEmber(m.x, m.z);
    if (save.level < MAX_LEVEL) { save.xp += Math.round((XP[m.kind] || 4) * (1 + 0.1 * (R.floor - 1)) * (1 + has('glow') * 0.25) * (1 + own('astro') * 0.2) * (1 + tr('scholar') * 0.1) * (1 + build.sum().xp / 100)); while (save.level < MAX_LEVEL && save.xp >= xpNeed(save.level)) { save.xp -= xpNeed(save.level); save.level++; P.hp = Math.min(run.maxLife(), P.hp + 5); sfx('level'); if (world.fx) { world.fx.ring(P.x, P.z, 2.6, 0x9fe8ff, 0.6); world.fx.beam(P.x, P.z, 0.7, 0x9fe8ff, 0.8); world.fx.kick(P.x, 1.5, P.z, 0x9fe8ff, 30); } pop(P.x, 2.3, P.z, 'Level ' + save.level + '!', '#8fd6ff', true); spark(P.x, 1.2, P.z, 0, 0, 18, 0x8fd6ff); } if (save.level >= MAX_LEVEL) save.xp = 0; }
    paint(); keep();
  };
  run.tick = dt => {
    if (R.streakShow > 0 && (R.streakShow -= dt) <= 0) pop(P.x, 3.1, P.z, R.streak + ' in a row!', R.streak >= 6 ? '#ff9a5a' : '#ffe08a', true);   /* one call-out for a burst of kills, with the final count */
    if (R.phase === 'in') { if ((R.t -= dt) <= 0) { if (world.ready(R.wave + 1)) spawnWave(); else if (!R.told) { R.told = true; say(R.wave ? 'This chamber is clear. Follow the golden marks to the next one.' : `${world.maps.name} \u00b7 Floor ${R.floor}. Follow the golden marks to the first chamber.`); } } }
    else if (R.phase === 'fight') { if (!mobs.some(m => m.alive)) { if (world.fx && !world.fx.calm) world.fx.slow = Math.max(world.fx.slow, 0.45); if (R.wave < R.waves) { R.phase = 'in'; R.t = world.maps.on ? 0.6 : 1.6; R.told = false; if (!world.maps.on) say('More are coming\u2026'); } else cleared(); } else if (R.boss) paint(); }
    else if (R.phase === 'clear') { if (!P.down && Math.hypot(P.x - stairs.position.x, P.z - stairs.position.z) < 1) choose(); }
    if ((has('mend') || own('dim')) && !P.down && P.hp < run.maxLife() && (R.mendT += dt * (has('mend') + own('dim'))) >= 1) { R.mendT = 0; P.hp++; }
    feats.tick(); build.tick(dt); if (R.phase === 'in' || R.phase === 'fight' || R.phase === 'clear') build.surprises(dt);
    for (const e of embers) if (e.on) { e.t += dt; if (!P.down && Math.hypot(P.x - e.x, P.z - e.z) < 0.9) { e.on = false; const h = Math.min(run.maxLife() - P.hp, Math.round(20 * (1 + build.sum().ember / 100))); P.hp += h; sfx('heal'); pop(P.x, 2, P.z, '+' + h + ' Life', '#8ee59a', true); spark(e.x, 0.7, e.z, 0, 0, 10, 0x8ee59a); } else if (e.t > 25) e.on = false; }
  };
  run.pose = t => { if (stairs.visible) { stairs.beam.material.opacity = 0.13 + 0.06 * Math.sin(t * 3); if (g.calm) stairs.beam.material.opacity = 0.16; else stairs.beam.rotation.y = t * 0.4; } for (const e of embers) { e.o.visible = e.on; if (e.on) e.o.position.set(e.x, 0.55 + Math.sin(e.t * 3) * 0.12, e.z); } build.pose(t); };
  run.pad = pad; run.down = fallen; run.menu = menu; run.begin = begin; run.startFloor = startFloor; run.stairs = stairs; run.keep = keep; run.choose = choose; run.feats = feats;
  run.reset = () => { save = fresh(); build.dirty(); };
  return run;
}
