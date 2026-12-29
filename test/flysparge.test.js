// Fly sparge in the Skynet_Mash Template (OakBarn Brewery, 2026-12-20: "Use both 2 pump and Float. That is where a wort grant would
// also be handy"; from the Abenaki Scripts): with the mash tun float the sparge water stops while the float is made; with the Wort Grant
// float the wort pump runs only while it is made; with no float both run (the 2 pump way). Override ends it; both are off after.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js';
import { expand, FIELDS, fieldFits } from '../lib/brewprocess.js';

const tpl = fs.readFileSync('templates/process/Mash/Skynet_Mash.txt', 'utf8');
assert.ok(fieldFits('Sparge_Pump', { type: 'digitalOut', subtype: 'valve' }) && fieldFits('Sparge_Pump', { type: 'digitalOut', subtype: 'pump' }), 'a pump or a valve');
assert.ok(fieldFits('Sparge_Float', { type: 'digitalIn' }) && fieldFits('Grant_Float', { type: 'digitalIn' }) && !fieldFits('Sparge_Float', { type: 'digitalOut' }));
assert.ok(fieldFits('Wort_Pump', { type: 'digitalOut', subtype: 'pump' }) && !fieldFits('Wort_Pump', { type: 'digitalOut', subtype: 'valve' }));
for (const f of ['Sparge_Pump', 'Sparge_Float', 'Wort_Pump', 'Grant_Float']) assert.ok(FIELDS[f], f + ' is a job');
const all = { Sparge_Pump: 'SP', Sparge_Float: 'SF', Wort_Pump: 'WP', Grant_Float: 'GF' };
for (const f of [{}, { Sparge_Pump: 'SP', Wort_Pump: 'WP' }, all]) assert.deepEqual(compile(expand(tpl, f)).errors, [], 'compiles: ' + Object.keys(f).join(', '));
// a batch sparge is as before
const plain = expand(tpl, {});
assert.match(plain, /if skn_rcp_Sparge_Type == "fly"[\s\S]*else\nstep "Sparge"\nask "Sparge with water at /);
// the fly part alone, on the engine
const part = fields => { const t = expand(tpl, fields), a = t.indexOf('step "Fly sparge"'), b = t.indexOf('print "Fly sparge done"');
  return t.slice(a, b).split('\n').filter(l => !/^\s*ask /.test(l)).join('\n') + '\nprint "end"\n'; };
const run = async (fields, steps) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skf-'));
  const el = (name, type, subtype) => ({ name, type, ...(subtype ? { subtype } : {}), value: false });
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [el('SP', 'digitalOut', 'valve'), el('WP', 'digitalOut', 'pump'), { ...el('SF', 'digitalIn'), floatRestart: 5 }, el('GF', 'digitalIn')] }));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
  const out = []; eng.on('print', p => out.push(String(p.text)));
  const src = part(fields); assert.deepEqual(eng.check(src).errors, [], 'no errors');
  fs.writeFileSync(path.join(d, 'scripts', 'fs.txt'), src);
  eng.start('fs');
  const v = n => store.getProp(n, 'value') === true, nap = ms => new Promise(r => setTimeout(r, ms));
  await nap(200);
  for (const [set, want, ms = 2300] of steps) {
    for (const [n, x] of Object.entries(set)) store.setProp(n, 'value', x, 'hw');
    await nap(ms);
    assert.deepEqual({ SP: v('SP'), WP: v('WP') }, want, JSON.stringify(set));
  }
  assert.ok(!out.includes('end'), 'it keeps going until Override');
  eng.override('user', 'fs');
  const t0 = Date.now(); while (!out.includes('end')) { if (Date.now() - t0 > 4000) throw new Error('Override did not end it'); await nap(20); }
  assert.deepEqual({ SP: v('SP'), WP: v('WP') }, { SP: false, WP: false }, 'both off after the sparge');
  eng.stopAll(); clearTimeout(store._persistTimer);
};
// float way with a Wort Grant
// the float stops the sparge water at once; clear again, it waits the float's Pump restart delay (here the 15 second minimum) before
// it runs again (OakBarn Brewery, 2026-12-29: a delay "so the pump does not constantly cycle"; "maybe 15 seconds min then")
await run(all, [[{ SF: false, GF: false }, { SP: true, WP: false }], [{ SF: true, GF: true }, { SP: false, WP: true }], [{ SF: false }, { SP: false, WP: true }],
  [{}, { SP: false, WP: true }, 8000], [{}, { SP: true, WP: true }, 8000]]);
// 2 pump way: no floats, both run
await run({ Sparge_Pump: 'SP', Wort_Pump: 'WP' }, [[{ SF: true }, { SP: true, WP: true }]]);
console.log('fly sparge tests passed');
process.exit(0);
