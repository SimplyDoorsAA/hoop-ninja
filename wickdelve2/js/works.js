/* What Moorgate can be built back into. Each level: what it costs and what it gives. */
export const WORKS = [
  { id: 'forge', name: 'The smithy', lv: [{ c: { oak: 6, stone: 4, gold: 20 }, t: 'A roof and a real bellows. Brannoch can work gear to +3 and wake plain things.' }, { c: { oak: 12, stone: 16, scrap: 8, gold: 120 }, t: 'A great chimney. Gear to +5, and curses can be lifted.' }] },
  { id: 'kitchen', name: "Odda's kitchen", lv: [{ c: { oak: 4, stone: 6 }, t: 'An oven. Odda teaches you the gravedigger\u2019s pie.' }, { c: { oak: 10, stone: 12, gold: 80 }, t: 'A still. Odda teaches you candlemint tonic.' }] },
  { id: 'stall', name: "Quill's stall", lv: [{ c: { oak: 8, gold: 25 }, t: 'A counter and a roof. Quill keeps more, and better.' }, { c: { oak: 14, scrap: 6, gold: 110 }, t: 'A locked cupboard, for the things he found in odder places.' }] },
  { id: 'house', name: 'The long house', lv: [{ c: { oak: 8, stone: 8 }, t: 'A bed of your own. 15 more health.' }, { c: { oak: 16, stone: 14, gold: 100 }, t: 'A hearth that stays lit. 15 more health.' }] },
  { id: 'garden', name: 'The beds', lv: [{ c: { oak: 3, stone: 2 }, t: 'Caps and bitterleaf grow here between your walks.' }, { c: { oak: 6, stone: 6, gold: 40 }, t: 'Twice as many.' }] },
  { id: 'lamps', name: 'The lamps', lv: [{ c: { scrap: 4, gold: 15 }, t: 'Light in the square. You find 15% more pennies on the road.' }, { c: { scrap: 10, gold: 70 }, t: 'Light on the walls, for anybody still out there. 15% more again.' }] } ];
export const level = (s, id) => s.town?.[id] || 0;
export const grown = s => WORKS.reduce((a, w) => a + level(s, w.id), 0);
