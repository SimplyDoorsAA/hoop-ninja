// Lanternfall's automated checks. From this folder: npm ci && node run.mjs     PART=0/3 runs a third of them; ONLY=word runs matching ones
import { boot, ROOT } from './harness.mjs';
import fs from 'fs'; import path from 'path';
let failed = 0, passed = 0, nth = 0; const [part, parts] = (process.env.PART || '0/1').split('/').map(Number);
async function check(name, fn) {
  if (nth++ % parts !== part || (process.env.ONLY && !name.includes(process.env.ONLY))) return;
  try { await fn(); passed++; } catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + (e && e.message || e)); }
}
const ok = (c, m) => { if (!c) throw new Error(m || 'expected true'); }, eq = (a, b, m) => { if (a !== b) throw new Error((m ? m + ': ' : '') + 'expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); };
const onboarded = { 'hoopninja-household': '{"v":2,"order":["a"],"profiles":{"a":{"id":"a","name":"KID","t":5,"dojo":{"coins":9}}}}', poe2_companion_ui: '{"onboarded":true}', other: 'x' };
const T = 'Lanternfall._t', src = fs.readFileSync(path.join(ROOT, 'lanternfall/lanternfall.js'), 'utf8');
const game = async storage => { const a = await boot({ storage }); a.w.eval(src); a.run('mountGame()'); return a; };
const others = a => JSON.stringify(Object.keys(a.w.localStorage).filter(k => !k.startsWith('lanternfall_')).sort().map(k => [k, a.w.localStorage.getItem(k)]));

await check('own page: the words no longer speak about the leveling app\'s progress', async () => { ok(!/leveling progress|leveling backups|sync codes/.test(src)); });
await check('own page: a hero saved by the leveling app\'s tab (3.8.0) opens unchanged', async () => {
  const old = fs.readFileSync(path.join(ROOT, 'tests/lanternfall/save-3.8.0.json'), 'utf8'), a = await game({ ...onboarded, lanternfall_save_v1: old }), before = others(a), was = JSON.parse(old);
  eq(a.run(`${T}.save.hero.name`), was.hero.name); eq(a.run(`${T}.save.level`), was.level); a.run(`${T}.writeSave()`);
  eq(a.w.localStorage.getItem('lanternfall_save_v1'), old, 'saved again: the same, byte for byte'); eq(others(a), before, 'other games\' saves'); eq(a.errors.length, 0, a.errors.join(' / ')); a.close();
});
await check('own page: a new device can load a save code before making a hero, and undo it', async () => {
  const code = fs.readFileSync(path.join(ROOT, 'tests/lanternfall/code-3.8.0.txt'), 'utf8'), a = await game(onboarded);
  ok(/Already have a hero\?/.test(a.$('game').textContent), 'offered on the first screen'); ok(!a.w.document.querySelector('[data-k=showcode]'), 'nothing to copy yet');
  a.$('lfCodeIn').value = code; a.w.document.querySelector('[data-k=checkcode]').click(); const b = a.w.document.querySelector('[data-k=loadcode]'); ok(b, 'load button'); b.click(); a.w.document.querySelector('[data-k=loadcode]').click();
  const was = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/lanternfall/save-3.8.0.json'), 'utf8')); eq(a.run(`${T}.save.level`), was.level); eq(a.run(`${T}.save.bag.length`), was.bag.length); ok(a.$('game').textContent.includes(was.hero.name), 'hero shows');
  a.run('Lanternfall.openMove()'); ok(a.w.document.querySelector('[data-k=undocode]'), 'undo offered'); a.w.document.querySelector('[data-k=undocode]').click(); ok(!a.run(`${T}.save.hero`), 'back to no hero'); eq(a.errors.length, 0, a.errors.join(' / ')); a.close();
});
await check('own page: #move opens Settings at the save code', async () => { const old = fs.readFileSync(path.join(ROOT, 'tests/lanternfall/save-3.8.0.json'), 'utf8'), a = await game({ lanternfall_save_v1: old }); a.run('Lanternfall.openMove()'); ok(a.$('lfMove') && a.w.document.querySelector('[data-k=showcode]')); a.close(); });
await (await import('./checks.mjs')).gameChecks({ check, ok, eq, boot, ROOT, onboarded });
console.log(failed ? failed + ' of ' + (passed + failed) + ' checks FAILED' : 'All ' + passed + ' Lanternfall checks passed'); process.exit(failed ? 1 : 0);
