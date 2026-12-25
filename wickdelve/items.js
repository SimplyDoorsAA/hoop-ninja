/* What loot looks like and is called. Shared by the bag (numbers and names), the hero (what is worn is seen) and the glossary.
   A gear piece in the save is { s, r, l, a, w?, b? }: slot, tier, mile, powers, ward, look. A weapon is { t, r, l, a, b }: kind, tier, mile, powers, look.
   b is the look: 0 to 2 are found anywhere, 3 to 7 belong to the five great sets (weapons have only 0 to 2). Older pieces have none, so it is worked out from what they are and never changes. */
export const LOOKS = {
  cap: [['Hood', 'a deep hood of waxed cloth'], ['Half Helm', 'an open iron helm with a nose bar'], ['Horned Helm', 'a heavy closed helm with broken horns']],
  coat: [['Leathers', 'stitched hide and straps'], ['Mail', 'a mail shirt under a torn tabard'], ['Plate', 'dented plates, bolted over padding']],
  grips: [['Wraps', 'bound cloth and studs'], ['Gauntlets', 'jointed iron over the hand'], ['Clawed Gauntlets', 'spiked plates to the elbow']],
  boots: [['Road Boots', 'soft boots with wrapped shins'], ['Greaves', 'iron over the shin'], ['Sabatons', 'plated from toe to knee']] };
export const ARMS = {
  sword: [['Watchman\u2019s Sword', 'a plain straight blade'], ['Butcher\u2019s Falchion', 'a broad, notched, forward-heavy blade'], ['Gravewrought Blade', 'black iron with a jagged back edge']],
  axes: [['Woodcutter\u2019s Pair', 'two bearded axes'], ['Raider\u2019s Pair', 'crescent heads on bone hafts'], ['Bone Cleavers', 'heavy cleavers of iron and jawbone']],
  bow: [['Yew Bow', 'a plain long curve'], ['Horn Bow', 'layered horn with hooked tips'], ['Ribcage Bow', 'limbs of black rib, bound in sinew']],
  rod: [['Ash Rod', 'charred ash wood and a caged light'], ['Antler Rod', 'a forked antler round the light'], ['Hanged Man\u2019s Rod', 'twisted iron, chains and a skull']] };
export const TIER = [['Plain', '#d6e3e7', 0xd6e3e7], ['Bright', '#7fc4ff', 0x7fc4ff], ['Gleaming', '#ffd95a', 0xffd95a], ['Radiant', '#ff9a5a', 0xff9a5a]];
/* The five great sets, light, heavy, rare and two epics: [name on Wren, name on Sorrel], the lowest and highest tier it is found at, its colour, where it is found,
   what two pieces add (add: counted with the rest of the gear in build.js), what all four do (setfight.js), and the pieces themselves: [name, what it is] on Wren, then on Sorrel.
   A piece takes the shape and the name of whoever wears it; what it does is the same for both. */
export const SETS = [
  { who: ['Moorwalker', 'Thornrunner'], min: 0, max: 1, hex: 0x8fd8a0, css: '#9fe3ae', kind: 'light', where: 'Plain and Bright finds, from any monster or chest. The first miles are full of it.', add: { speed: 6 },
    two: 'You run 6% faster.', name4: 'From the Heather', four: 'Your first blow in the two seconds after a roll bites twice as hard.', worn: [
    { cap: ['Moorwalker Hood', 'green wool, patched and stitched, over a leather half mask'], coat: ['Moorwalker Coat', 'a quilted blue coat with a wolf-fur collar and crossed straps'], grips: ['Moorwalker Gloves', 'laced leather with an iron plate along the arm'], boots: ['Moorwalker Boots', 'old road boots with turned-down tops'] },
    { cap: ['Thornrunner Hood', 'red wool held by a steel brow plate'], coat: ['Thornrunner Coat', 'tooled red leather, steel on the shoulders'], grips: ['Thornrunner Bracers', 'dark gloves under steel edged with brass'], boots: ['Thornrunner Boots', 'tall soft boots with a steel knee'] }] },
  { who: ['Gravewall', 'Emberwing'], min: 1, max: 2, hex: 0xe8b070, css: '#f0bd84', kind: 'heavy', where: 'Bright and Gleaming finds. Elites and guarded chests give it up most often.', add: { less: 4 },
    two: 'You take 4% less damage.', name4: 'Old Stone', four: 'Every sixth blow that would land on you breaks on your armour: it does no harm, and throws the foes round you back.', worn: [
    { cap: ['Gravewall Helm', 'dented iron with a crest of backbone and a brass flame'], coat: ['Gravewall Plate', 'scarred plate over mail, hung with teeth'], grips: ['Gravewall Fists', 'jointed iron with bone spikes on the knuckles'], boots: ['Gravewall Greaves', 'iron to the knee, a flame on each shin'] },
    { cap: ['Emberwing Helm', 'black steel edged in brass, with a wing at each ear'], coat: ['Emberwing Plate', 'black plate chased with brass fire, over a red skirt'], grips: ['Emberwing Gauntlets', 'brass flames run from the wrist to the elbow'], boots: ['Emberwing Greaves', 'black steel buckled over tall boots'] }] },
  { who: ['Cragborn', 'Stormwarden'], min: 2, max: 3, kind: 'rare', where: 'Gleaming and Radiant finds. Guardians, elites and guarded chests are the surest way.', add: { crit: 5 },
    two: '+5% double hits.', as: [
      { hex: 0xff8038, css: '#ff9f66', name4: 'The Ground Gives', four: 'Every fifth hit splits the ground: burning cracks hurt the foe and any beside it.' },
      { hex: 0x4fe0da, css: '#7feae4', name4: 'Fifth Bell', four: 'Every fifth hit calls down a small bolt of lightning on the foe and on any beside it.' }], worn: [
    { cap: ['Cragborn Helm', 'black stone with a face guard and two great ram\u2019s horns'], coat: ['Cragborn Plate', 'slabs of cracked black stone, still hot inside, held on by crossed straps'], grips: ['Cragborn Claws', 'stone to the elbow, a row of claws over the knuckles'], boots: ['Cragborn Boots', 'black stone to the knee, a horn at each side'] },
    { cap: ['Stormwarden Helm', 'silver steel with lightning caught in it'], coat: ['Stormwarden Cuirass', 'silver plate, teal light running through its seams'], grips: ['Stormwarden Gauntlets', 'silver steel; sparks crawl between the fingers'], boots: ['Stormwarden Greaves', 'silver to the knee, each step leaves a faint teal print'] }] },
  { who: ['The Drowned Crown', 'The Crimson Queen'], min: 3, max: 3, kind: 'epic', where: 'Radiant finds only, and those are rare. The farther out you go, the more of them there are.', add: { dmg: 7 },
    two: '+7% damage.', as: [
      { hex: 0x35dcc0, css: '#6ff0d8', name4: 'Cold Light Rising', four: 'When your life falls below a third, pale teal fire breaks out of the armour for 6 seconds and burns every foe near you. It can happen again after 25 seconds.' },
      { hex: 0xff3a58, css: '#ff8095', name4: 'Burn Before You Break', four: 'When your life falls below a third, you burst into ruby flame for 6 seconds and burn every foe near you. It can happen again after 25 seconds.' }], worn: [
    { cap: ['Helm of the Drowned Crown', 'a tall gold crown on a black helm, with teal light behind the eyes'], coat: ['Plate of the Drowned Crown', 'black plate veined with teal light, a crystal at the heart and a torn cloak'], grips: ['Hands of the Drowned Crown', 'black and gold gauntlets set with teal crystal'], boots: ['Tread of the Drowned Crown', 'black greaves chased with gold, a crystal at each knee'] },
    { cap: ['The Queen\u2019s Crown', 'a crimson helm crowned with spikes'], coat: ['The Queen\u2019s Plate', 'crimson steel, scorched along every edge'], grips: ['The Queen\u2019s Hands', 'red gauntlets, still wet to look at'], boots: ['The Queen\u2019s Tread', 'crimson greaves with a hem of black iron'] }] },
  { who: ['The Last Flame', 'Bloodhawk'], min: 3, max: 3, kind: 'epic', where: 'Radiant finds only. As scarce as the other epic set, and just as strong.', add: { haste: 6 },
    two: 'You attack 6% faster.', as: [
      { hex: 0xffa234, css: '#ffc070', name4: 'Fed by Every Blow', four: 'Each hit makes your next ones 2% stronger, up to 20%. Go 4 seconds without a hit and it dies down.' },
      { hex: 0xe05a48, css: '#f59283', name4: 'The Long Stoop', four: 'Each hit makes your next ones 2% stronger, up to 20%. Go 4 seconds without a hit and it is lost.' }], worn: [
    { cap: ['Crown of the Last Flame', 'a burning crown on a blackened helm'], coat: ['Plate of the Last Flame', 'coals still glow behind the breastplate'], grips: ['Hands of the Last Flame', 'gauntlets that never cooled after the forge'], boots: ['Tread of the Last Flame', 'the grass smokes where they have stood'] },
    { cap: ['Bloodhawk Helm', 'a beaked helm with a swept crest'], coat: ['Bloodhawk Cuirass', 'plate laid close like feathers'], grips: ['Bloodhawk Talons', 'every finger ends in a hooked point'], boots: ['Bloodhawk Greaves', 'light plate, made to stoop and strike'] }] }];
/* where a set is not the same on both heroes (as: its colour and the words for its power), it answers for whoever is being played */
for (const q of SETS) if (q.as) for (const k of ['hex', 'css', 'name4', 'four']) Object.defineProperty(q, k, { enumerable: true, get: () => q.as[heroNow()][k] });
/* which hero is being played, 0 Wren or 1 Sorrel. build.js says; anyone who asks before that gets Wren */
let wearer = () => 0; export const setWearer = fn => { wearer = fn; };
export const heroNow = () => (wearer() === 1 ? 1 : 0), setName = (n, h = heroNow()) => SETS[n].who[h];
export const setOf = it => (it && it.s && it.b >= 3 && it.b < 3 + SETS.length ? it.b - 3 : -1);
export const lookOf = it => (it && Number.isInteger(it.b) && it.b >= 0 && it.b <= (it.s ? 2 + SETS.length : 2) ? it.b : it ? Math.abs((it.l || 1) * 7 + (it.r || 0) * 3 + String((it.a && it.a[0] && it.a[0][0]) || '').length * 5 + String(it.s || it.t || '').length) % 3 : 0);
/* the name and the few words for how a find looks: [name, words] */
export const lookWords = it => { const n = lookOf(it); return it.t ? ARMS[it.t][n] : n > 2 ? SETS[n - 3].worn[heroNow()][it.s] : LOOKS[it.s][n]; };
export const baseName = it => lookWords(it)[0];
