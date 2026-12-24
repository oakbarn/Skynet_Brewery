// An All in One's External pump (Rule 5.52; OakBarn Brewery, 2026-12-24: "Could have a Manual or automatic pump and even a manifold.
// That could also be true for an All In One"): "Pump run by" a pump on a Port = Skynet turns it On and Off; a Manual Pump Widget or By
// hand = a person is asked. Pump None skips the step; Built In asks for the pump on the unit.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { rolePump } from '../public/vesselroles.js';

const three = JSON.parse(fs.readFileSync('samples/configs/three-vessel-one-pump/config.json', 'utf8'));
const PUMP = 'BM_22_DO@Pump_Pump_BH';
const cfgOf = ves => ({ ...three, brewDefaults: { units: 'US' }, elements: [...three.elements, { name: 'wgt_MPmp_Pump~1_BH', label: 'Pump 1', type: 'manualPump' }],
  graphics: [{ kind: 'vessel', id: 'a', name: 'AIO', label: 'BIAB Pot', vtype: 'All In One', ...ves }] });

assert.equal(rolePump(cfgOf({ aioPump: 'external', aioPumpDev: PUMP }), { aioPump: 'external', aioPumpDev: PUMP })?.name, PUMP);
assert.equal(rolePump(three, { aioPump: 'builtin', aioPumpDev: PUMP }), null, 'only an External pump');
assert.equal(rolePump(three, { aioPump: 'external', aioPumpDev: 'BM_8_DO@H_Element_HLT~element_BH' }), null, 'a heater is no pump');
assert.equal(rolePump(three, { aioPump: 'external', aioPumpDev: 'Gone' }), null);

async function run(cfg, code) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skp-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify(cfg));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load(); fs.mkdirSync(path.join(d, 's'));
  const eng = new Engine(store, path.join(d, 's'), { logNow() {} });
  const out = [], asked = []; eng.on('print', p => out.push(String(p.text)));
  fs.writeFileSync(path.join(d, 's', 't.txt'), code + '\nprint "end"\n'); eng.start('t');
  const t0 = Date.now(); let state = [];
  while (!out.includes('end')) {
    for (const v of eng.valveAsks.values()) if (v.ask && !v.done) { asked.push(v.label); v.done = true; }
    const s = eng.list().find(x => x.name === 't'); if (s?.state === 'error') { out.push('ERROR ' + s.error); break; }
    if (Date.now() - t0 > 5000) throw new Error('never ended: ' + out.join(' | '));
    if (code.includes('print "on"') && out.includes('on') && !state.length) state.push(!!store.getProp(PUMP, 'state'));
    await new Promise(r => setTimeout(r, 20));
  }
  state.push(!!store.getProp(PUMP, 'state'));
  eng.stopAll(); clearTimeout(store._persistTimer);
  return { out, asked, state };
}
const code = 'skn_Mash~Tun_1.pump = on\nprint "on"\nsleep 100\nskn_Mash~Tun_1.pump = off';
{ const r = await run(cfgOf({ aioPump: 'external', aioPumpDev: PUMP }), code);
  assert.deepEqual(r.asked, [], 'on a Port: Skynet runs it, nothing asked'); assert.deepEqual(r.state, [true, false], 'On, then Off'); }
{ const r = await run(cfgOf({ aioPump: 'external', aioPumpDev: 'wgt_MPmp_Pump~1_BH' }), code);
  assert.deepEqual(r.asked, ['Turn Pump 1 ON.', 'Turn Pump 1 OFF.'], 'a Manual Pump: asked by its Label'); }
{ const r = await run(cfgOf({ aioPump: 'external' }), code);
  assert.deepEqual(r.asked, ['Turn the pump beside your BIAB Pot ON.', 'Turn the pump beside your BIAB Pot OFF.'], 'by hand'); }
{ const r = await run(cfgOf({ aioPump: 'builtin', aioPumpDev: PUMP }), code);
  assert.deepEqual(r.asked, ['Turn the pump on your BIAB Pot ON.', 'Turn the pump on your BIAB Pot OFF.'], 'Built In: its own pump'); assert.deepEqual(r.state, [false, false]); }
{ const r = await run(cfgOf({ aioPump: 'none' }), code);
  assert.deepEqual(r.asked, []); assert.ok(r.out.some(x => /has no pump: line 1 skipped/.test(x))); }
// the Properties row: only with an External pump; its picks are By hand, the pumps on a Port and the Manual Pumps
const app = fs.readFileSync('public/app.js', 'utf8');
assert.match(app, /\['aioPumpDev', 'Pump run by', 'sel', aioPumpChoices\(\), false, false, \{ tip: T\.aioPumpDev, showIf: v => v\.aioPump === 'external' \}\]/);
assert.match(app, /\['', 'By hand \(Skynet asks you\)'\], \.\.\.els\.filter\(isPortPump\)/);
console.log('aiopump ok');
