/* The heroes on this device. Every hero is a save of its own: a fighter and a weapon picked once and kept for good, with a level, Glints, bag, gems, map and errands that no other hero shares.
   run.js reads and writes the saves; this file is only the screens: the list of heroes, making a new one, and letting one go. */
export const SLOTS_MAX = 8;
/* where a hero is stored. The first place is the one the game always had, so a game from before heroes had places of their own is simply the first hero, never moved or copied */
export const slotKey = (base, n) => (n === 1 ? base : `${base}_${n}`);
export const SLOT_CSS = `
.card.heroes{gap:10px}.card .hrow{display:flex;gap:8px;align-items:stretch}.card .hrow>button:first-child{flex:1 1 auto;text-align:left;padding:10px 16px}.card .hrow>button.del{flex:0 0 auto;min-width:88px;font-size:15px;color:#d9b9a4;border-color:#5d4a30}
.card .hrow>button[aria-current=true]{border-color:#ffcf6b;box-shadow:0 0 12px rgba(255,170,70,.45),inset 0 1px 0 rgba(255,225,170,.2)}
.card .row.quad>button{flex:1 1 40%}.card .step{font-size:14px;letter-spacing:.08em;color:#e0b56a}`;
const HOW = { blade: 'sword \u00b7 fights up close and takes less damage', reaver: 'twin axes \u00b7 fights up close and throws an axe', archer: 'bow \u00b7 strikes from far away', mage: 'rods \u00b7 magic bolts; four more rods to find' };

/* g: { HEROES, CLASSES, btn, el, sheet, show, menu, look, sfx, save, slot, list, canSave, open, draft, commit, remove, restore, gone, stored } */
export function makeSlots(g) {
  const { HEROES, CLASSES, btn, el, sheet, show } = g, X = {}, nameOf = s => `${HEROES[s.hero].name} the ${CLASSES[s.cls].name}`, line = s => (s.best > 0 || s.level > 1 || s.kills > 0 ? `Level ${s.level} \u00b7 ${s.best ? `mile ${s.best}` : 'first mile'} \u00b7 ${s.glints} Glints` : 'Not set out yet');
  X.nameOf = nameOf; X.title = t => TITLES.has(t); const TITLES = new Set(['Your heroes', 'Choose your hero', 'Choose your weapon', 'Save this hero?']);
  let from = 0;   /* the hero that was in play when a new one was begun */
  const free = l => { for (let n = 1; n <= SLOTS_MAX; n++) if (!l.some(q => q.n === n)) return n; return 0; };
  const fail = back => show('Not saved', ['This device did not let the game save. It may be full, or saving may be switched off. Nothing was changed.'], [[btn('Back', '', back, 'main')]]);

  /* ----- the list ----- */
  X.list = () => {
    const l = g.list(), n = free(l), gone = g.gone(), cur = g.slot(), bad = l.some(q => q.bad);
    show('Your heroes', ['Each hero is a separate game. Nothing is shared between them.', ...(bad ? ['A save that could not be read has not been touched.'] : [])], []); const card = sheet.querySelector('.card'); card.classList.add('heroes');
    for (const q of l) { const b = q.bad ? btn(`Save ${q.n}`, 'could not be read just now', () => {}) : btn(nameOf(q), line(q) + (q.made ? '' : ' \u00b7 hero not fixed yet'), () => { if (g.open(q.n)) g.menu('play'); else X.list(); }); b.disabled = !!q.bad; b.dataset.slot = q.n; if (q.n === cur && !q.bad) { b.setAttribute('aria-current', 'true'); b.querySelector('small').textContent += ' \u00b7 chosen now'; }
      const d = btn('Delete', '', () => ask(q), 'del'); d.setAttribute('aria-label', `Delete ${q.bad ? 'save ' + q.n : nameOf(q)}`); card.append(el('div', { className: 'hrow' }, [b, d])); }
    const row = []; if (n && !g.canSave()) card.append(el('p', { textContent: 'This device is not keeping saves just now, so no second hero can be made.' })); else if (n) { const b = btn('New hero', `${l.length} of ${SLOTS_MAX} places used`, () => X.create(), l.length ? '' : 'main'); b.dataset.slotnew = '1'; b.style.flex = '1 1 100%'; row.push(b); } if (gone && n) { const b = btn('Bring back', `${gone.bad ? 'the save' : nameOf(gone)} you deleted last`, () => { const to = g.restore(); if (to) X.list(); else fail(X.list); }); b.style.flex = '1 1 100%'; row.push(b); }
    if (row.length) card.append(el('div', { className: 'row' }, row)); if (!n) card.append(el('p', { textContent: 'All places are used. Delete a hero to make a new one.' }));
    if (l.some(q => q.n === cur && !q.bad)) card.append(el('div', { className: 'row' }, [btn('Back', '', () => g.menu('play'), 'main')])); const f = card.querySelector('[aria-current=true]') || card.querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true });
  };
  const ask = q => show(`Delete ${q.bad ? `save ${q.n}` : nameOf(q)}?`, [q.bad ? 'This save could not be read just now.' : line(q) + '.', 'The hero and everything it carries go. You can bring back only the last one you deleted.'], [[btn('Back', '', X.list, 'main'), btn('Yes, delete', '', () => { if (!g.remove(q.n, q.now)) return fail(X.list); g.sfx('pick'); X.list(); })]]);

  /* ----- making one: hero, weapon, save. The hero by the fire shows every choice at once ----- */
  X.create = () => { const l = g.list(), n = free(l); if (!n) return X.list(); from = l.some(q => q.n === g.slot() && !q.bad) ? g.slot() : 0; g.draft(n); g.menu('play'); };
  /* a game from before heroes were kept for good: it picks once and keeps everything it has */
  const old = () => { const s = g.save(); return g.stored() ? s : null; };
  const leave = () => { if (from && g.open(from)) { from = 0; g.menu('play'); } else { from = 0; X.list(); } };
  const picks = (list, now, on) => list.map(([k, name, what]) => { const b = btn((now() === k ? '\u2713 ' : '') + name, what, () => { on(k); g.look(); g.sfx('pick'); for (const [i, o] of [...b.parentNode.children].entries()) { const me = list[i][0] === k; o.setAttribute('aria-pressed', String(me)); o.firstChild.textContent = (me ? '\u2713 ' : '') + list[i][1]; } }, 'pick'); b.dataset.pick = k; b.setAttribute('aria-pressed', String(now() === k)); return b; });
  const focus = () => { const b = sheet.querySelector('[aria-pressed=true]'); if (b) b.focus({ preventScroll: true }); };
  X.make = () => {
    const s = g.save(), o = old(), others = g.list().filter(q => q.n !== g.slot()).length, rows = [picks(HEROES.map((h, i) => [i, h.name, h.what]), () => s.hero, k => { s.hero = k; }), [btn('Next: weapon', '', weapon, 'main')]];
    if (o) { if (others) rows.push([btn('Your heroes', '', X.list)]); } else if (from || others) rows.push([btn('Back', '', leave)]);
    show('Choose your hero', o ? [`From now on each save keeps one hero and one weapon. Yours keeps everything: ${line(s).replace(/ \u00b7 /g, ', ').replace(/^L/, 'l')}.`, 'Pick who it is.'] : ['Who goes out into the dark?'], rows); focus(); };
  const weapon = () => { const s = g.save(); show('Choose your weapon', [`What does ${HEROES[s.hero].name} carry? You will find weapons of every kind on the way, but only this kind can be used.`], [picks(Object.keys(CLASSES).map(k => [k, CLASSES[k].name, HOW[k]]), () => s.cls, k => { s.cls = k; }), [btn('Next: save', '', confirm, 'main')], [btn('Back', '', X.make)]]); sheet.querySelector('.row').classList.add('quad'); focus(); };
  const confirm = () => { const s = g.save(), o = old(); show('Save this hero?', [`${nameOf(s)}, with ${{ blade: 'a sword', reaver: 'twin axes', archer: 'a bow', mage: 'a rod' }[s.cls]}.`, 'The hero and the weapon cannot be changed afterwards. To try another, make another hero.', ...(o ? ['Weapons of other kinds stay in the bag, to break down for dust.'] : [])], [[btn('Save hero', '', () => { from = 0; g.commit(); g.sfx('level'); g.menu('play'); }, 'main')], [btn('Back', '', weapon)]]); };
  return X;
}
