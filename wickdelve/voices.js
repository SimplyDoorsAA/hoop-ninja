/* Who says something, and when: the brother or sister through the lantern (or beside the hero, in the land they walk together), and the people of the camp. The words are in banter.js.
   Nothing here changes the game. It looks on, and speaks when there is something to say and nothing else is being said. */
import { ROAD, BARKS, LORDS, AGAIN, DEEDS, PEOPLE, NAMES, CHAT } from './banter.js';
import { NAME, tell, stage } from './staydown.js';
const DAY = 864e5, rnd = (a, b) => a + Math.random() * (b - a);
export const LEVELS = { all: 'Voices: all', few: 'Voices: a few', off: 'Voices: off' };

export function makeVoices(g) {
  const { P, R, mobs, world, sfx, land, film, maxLife, kin, camp } = g, S = () => g.save(), st = () => S().story, me = () => S().hero, V = {}, maps = world.maps, has = id => st().read.includes(id), beaten = k => S().beaten[k] > 0;
  let quiet = 0, road = 20, still = 0, stillWait = 0, gone = 0, bags = {}, was = {}, script = null, lampT = 0, low = false, lowWait = 0, least = 1, fell = 0, visit = 0, chatT = 0, epics = -1, reads = null, dayT = 0, big = 0, broke = false;
  const level = () => S().chat, on = () => g.tales && level() !== 'off' && !R.guest && !R.test && !R.card && R.phase !== 'menu' && R.phase !== 'dead' && st().open && !g.busy();

  /* which part of the story the two are in, and so whether the lantern answers */
  V.part = () => (has('shore') || st().won ? 'after' : beaten('tide') ? 'none' : beaten('wright') || has('doors') ? 'late' : beaten('bellows') || has('sorry') ? 'taken' : beaten('dim') ? (kin.walks() ? 'beside' : has('sit') ? 'none' : 'knows') : beaten('eel') ? 'hush' : 'before');

  /* ----- saying it ----- */
  const put = (who, text, tag = '') => { const near = V.part() === 'beside'; if (who === 'k') { kin.say(text, NAME[1 - me()], 'kin', near ? null : () => { lampT = 1; sfx(me() ? 'lampm' : 'lampf'); }, tag); } else if (who === 'h') kin.say(text, NAME[me()], 'me', null, tag); else if (who === 'n') kin.say(text, '', 'told', null, tag); else kin.say(text, NAMES[who], who, null, tag); };
  const speak = (who, text) => { put(who, tell(text, me())); quiet = 0; };
  /* one of a pool, and nothing twice until all of it has been said */
  const bark = (kind, odds = 1, gap = 14) => { if (level() !== 'all' || quiet < gap || kin.saying() || Math.random() > odds) return false; const part = V.part(), pool = kind === 'again' ? AGAIN : BARKS[part] && BARKS[part][kind]; if (!pool || kind === 'again' && part !== 'after') return false; const key = part + kind + me(); let b = bags[key]; if (!b || !b.length) b = bags[key] = pool[me()].slice().sort(() => Math.random() - 0.5); const t = b.pop(); speak(/^\u201c/.test(t) ? 'n' : 'k', t); return true; };
  const said = id => st().said && st().said.includes(id), keep1 = id => { (st().said || (st().said = [])).push(id); g.keep(); };
  /* a whole talk, line after line. A fight breaks it off, and then it is begun again another time */
  const start = (id, lines) => { for (const l of lines) { const i = l.indexOf(':'); put(l.slice(0, i), tell(l.slice(i + 1), me()), 'talk'); } script = id; quiet = 0; };

  /* something else begins: the talk is dropped, not counted as heard, and comes again after a while */
  const cut = wait => { if (!script) return; kin.drop('talk'); script = null; road = wait; quiet = 0; broke = true; };

  /* ----- deeds, for the camp to talk about: { id: who has spoken of it already, as bits } ----- */
  V.note = id => { if (!DEEDS[id] || R.guest || R.test || !g.tales) return; const n = st().news || (st().news = {}); if (LORDS[id]) for (const k of Object.keys(LORDS)) if (k !== id) delete n[k];   /* the newest guardian is the one to talk about */ n[id] = 0; };
  const fresh = p => { const n = st().news, bit = 1 << PEOPLE.indexOf(p); if (!n) return null; return Object.keys(DEEDS).find(id => id in n && !(n[id] & bit)) || null; };
  const comment = p => { const id = fresh(p); if (!id) return ''; const n = st().news; if ((n[id] |= 1 << PEOPLE.indexOf(p)) === 7) delete n[id]; g.keep(); return tell(DEEDS[id][PEOPLE.indexOf(p)], me()); };
  /* somebody is spoken to: the same words stand on their card until it is opened again */
  let card = {}; V.meet = p => { card = {}; if (g.tales && !R.guest && !R.test && PEOPLE.includes(p)) card[p] = comment(p); }; V.words = p => card[p] || '';
  V.kill = m => { if (R.guest || R.test) return; if (m.boss && LORDS[m.kind]) { V.note(m.kind); return; } const E = m.E || {}; if (E.title || E.type || m === R.beast) { big = 0.8; V.note('big'); } };
  V.fire = () => { was.fire = true; };
  V.landed = () => { cut(40); road = Math.min(road, 40); still = 0; visit = 0; chatT = 0; was.boss = null; was.phase = R.phase; low = false; };
  V.fresh = () => { bags = {}; was = {}; reads = null; epics = -1; kin.drop('talk'); script = null; broke = false; low = false; road = 20; quiet = 9; fell = 0; card = {}; dayT = 0; };

  const crowd = r => mobs.some(m => m.on && m.alive && !m.nap && m.kind !== 'kin' && Math.hypot(m.x - P.x, m.z - P.z) < r);
  const talks = () => { const part = V.part(), b = land().band, ok = r => r.in === part && (r.land === undefined || r.land === b) && !said(r.id) && (!r.after || has(r.after) || beaten(r.after)) && !(r.until && (has(r.until) || beaten(r.until))); const first = ROAD[0]; if (part === 'before' && !said(first.id)) return first; return ROAD.filter(ok).sort((x, y) => (y.after ? 1 : 0) - (x.after ? 1 : 0))[0]; };   /* what answers something that has just happened goes first */

  V.tick = dt => {
    if (lampT > 0) lampT = kin.speaking() === 'kin' ? 1 : Math.max(0, lampT - dt * 2); P.lampTalk = lampT;
    if (R.phase === 'dead') { fell = 1; if (script) kin.drop('talk'); script = null; low = false; return; } if (!g.tales || R.guest || R.test || R.phase === 'menu') return;
    /* what happened while nobody was looking */
    { const n = Object.keys(S().epics || {}).length; if (epics >= 0 && n > epics) V.note('epic'); epics = n; const r = ['works', 'doors', 'burnt'].filter(has).length; if (reads !== null && r > reads) { const id = ['burnt', 'doors', 'works'].find(k => has(k) && !(was.read || []).includes(k)); if (id) V.note(id); } if (reads !== r) { reads = r; was.read = ['works', 'doors', 'burnt'].filter(has); } }
    if ((dayT -= dt) <= 0) { dayT = 60; const now = Math.floor(Date.now() / DAY); if (st().day && now - st().day > 2) V.note('back'); if (st().day !== now) { st().day = now; g.keep(); } }
    if (script && g.busy()) cut(45);
    if (kin.saying()) quiet = 0; else { quiet += dt; if (script) { keep1(script); script = null; road = rnd(60, 95); } }
    lowWait = Math.max(0, lowWait - dt); const fight = R.phase === 'fight', boss = fight ? R.boss : null, life = P.hp / maxLife();
    if (fight) least = Math.min(least, life); if ((R.streak || 0) >= 9 && was.streak !== R.streakAt) { was.streak = R.streakAt; V.note('streak'); }
    if (fight && script && crowd(16)) { cut(60); quiet = 9; }
    if (!on()) { was.phase = R.phase; was.boss = boss; return; }

    /* a guardian */
    if (boss && was.boss !== boss) { was.half = false; const l = LORDS[boss.kind], part = V.part(), again = S().beaten[boss.kind] > 0; kin.hush(); script = null; quiet = 9; if (l && !again && l[me()][0] && part !== 'none' && part !== 'taken') speak('k', l[me()][0]); else if (again) bark('again', 0.7, 0); was.lord = again ? '' : boss.kind; }
    if (boss && boss.alive && !was.half && boss.hp < boss.top * 0.5) { was.half = true; bark('half', 0.7, 6); }
    if (!boss && was.lord && beaten(was.lord)) { const l = LORDS[was.lord]; if (R.phase !== 'fight' && quiet > 1.5) { const part = V.part(); if (l && l[me()][1] && (part !== 'none' && part !== 'taken' || was.lord === 'bellows')) speak('k', l[me()][1]); was.lord = ''; } }
    was.boss = boss;
    /* an ordinary fight */
    if (fight && was.phase !== 'fight' && !boss) { least = life; bark('wake', 0.5, 16); }
    if (fight && !low && life < 0.3 && lowWait <= 0 && life > 0) { low = true; lowWait = 45; if (quiet > 3 || !kin.saying()) { quiet = 99; bark(R.flask > 0 ? 'low' : 'dry'); } }
    if (fight && !boss && (R.streak || 0) >= 5 && was.five !== Math.floor(R.streakAt / 9e3)) { was.five = Math.floor(R.streakAt / 9e3); bark('streak', 0.6); }
    if (big > 0 && (big -= dt) <= 0) bark('big', 0.7, 5);
    if (!fight && was.phase === 'fight') { if (least < 0.12) V.note('close'); was.safe = low ? 1.2 : 0; low = false; least = 1; } if (was.safe > 0 && !fight && (was.safe -= dt) <= 0) bark('safe', 1, 3);
    was.phase = R.phase; if (fight || R.phase !== 'in' && R.phase !== 'clear' || P.down) { still = 0; return; }

    /* the camp */
    const folk = camp.folk.filter(q => q.on), at = folk.length ? Math.min(...folk.map(q => Math.hypot(q.x - P.x, q.z - P.z))) : 99, home = at < 9;
    if (home) { visit += dt; if (at < 6.5 && visit > 1.6 && visit < 900 && !was.hailed && !kin.saying() && !fell) { was.hailed = true; const q = folk.filter(q => fresh(q.f.id)).sort((x, y) => Math.hypot(x.x - P.x, x.z - P.z) - Math.hypot(y.x - P.x, y.z - P.z))[0]; if (q) speak(q.f.id, comment(q.f.id)); }
      if (at < 6.5 && !was.chatted && quiet > 9 && (chatT += dt) > 7) { was.chatted = true; const n = stage(S()), c = CHAT.filter(c => n >= c.from && n <= c.to && !said('c_' + c.id)); if (c.length && level() === 'all') { const k = c[Math.random() * c.length | 0]; start('c_' + k.id, k.say); } } }
    else if (at > 22) { visit = chatT = 0; was.hailed = was.chatted = false; }

    /* the road */
    if (fell && quiet > 5) { fell = 0; bark('fell', 0.85, 0); }
    const inHold = maps.rooms[R.place] && maps.rooms[R.place].type === 'hold'; if (inHold && was.hold !== land().band) { was.hold = land().band; bark('hold', 0.8, 5); }
    if (was.fire && quiet > 2.5) { was.fire = false; if (!home) bark('fire', 0.4, 0); }
    const moving = Math.hypot(P.vx || 0, P.vz || 0) > 0.6; still = moving ? 0 : still + dt; stillWait -= dt; if (still > 38 && stillWait <= 0 && !home && quiet > 20) { stillWait = 260; still = 0; bark('idle'); }
    gone = home ? 0 : gone + dt; if (home || maps.sealed() || !moving || crowd(12)) return; road -= dt;
    if (gone > 9 && quiet > 10 && (road <= 0 || V.part() === 'before' && !broke && !said('lamp') && at > 14)) { const t = talks(); road = 30; if (t) start(t.id, t.say[me()]); }
  };
  V.forget = ids => { if (st().said) st().said = st().said.filter(id => !ids.includes(id)); };   /* for the tests */
  V.state = () => ({ part: V.part(), quiet, road, script, still, level: level(), on: on(), next: (talks() || {}).id, low, fell, visit });
  return V;
}

/* what the save keeps of it: the talks that were heard, what the camp has not spoken of yet, and the day of the last visit */
export function cleanVoices(src, out) {
  const ids = new Set([...ROAD.map(r => r.id), ...CHAT.map(c => 'c_' + c.id)]); if (Array.isArray(src.said)) { const l = [...new Set(src.said)].filter(id => ids.has(id)); if (l.length) out.said = l; }
  if (src.news && typeof src.news === 'object' && !Array.isArray(src.news)) { const n = {}; for (const k of Object.keys(DEEDS)) if (Object.prototype.hasOwnProperty.call(src.news, k) && Number.isInteger(src.news[k]) && src.news[k] >= 0 && src.news[k] < 7) n[k] = src.news[k]; if (Object.keys(n).length) out.news = n; }
  if (Number.isInteger(src.day) && src.day > 0 && src.day < 1e6) out.day = src.day; return out;
}
