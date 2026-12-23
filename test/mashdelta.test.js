// The Mash Delta and Fermentor Deltas (Rule 2.90): node --no-warnings test/mashdelta.test.js
// OakBarn Brewery, 2026-12-23: "if there is a Mash, A Mash Delta is always good with the BackGround relateing to the Delta > -1 Cold Blue
// > +1 Red Hot On Temp Green"; "1 degree C ... but have the display based on user metric"; "Below and above the Hysteresis Floor and
// Roof"; "Above the Cool Roof (or Cool Floor) where it turn on"; "Fermnetors Good as well".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { deltaLines, deltaZone, deltaText, DELTA_BAND_C, DELTA_ZONES } from '../public/mashdelta.js';
import { deltaTick, catchUpDeltas, mashDeltaFlow, mashDeltaStop, deltaPlace, MASH_DELTA_LINES } from '../lib/mashdelta.js';
import { inspectorPlan, isDeltaPlan } from '../lib/inspectors.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// --- the colors: 1 °C each way, a 0.2 °C gap back to Green, the heater's and cooler's turn-On points
assert.equal(DELTA_BAND_C, 1);
const L = deltaLines(1);
assert.deepEqual(L, { floor: -1, roof: 1 });
assert.equal(deltaZone(-1.2, L), 'cold'); assert.equal(deltaZone(1.2, L), 'hot'); assert.equal(deltaZone(0.4, L), 'on'); assert.equal(deltaZone(-1, L), 'on');
assert.equal(deltaZone(-0.9, L, 'cold'), 'cold', 'still Blue 0.1 °C inside the Floor');
assert.equal(deltaZone(-0.7, L, 'cold'), 'on', 'Green again 0.3 °C inside');
assert.equal(deltaZone(0.85, L, 'hot'), 'hot'); assert.equal(deltaZone(0.7, L, 'hot'), 'on');
assert.equal(deltaZone(null, L), 'none'); assert.equal(deltaZone('', L), 'none');
assert.ok(DELTA_ZONES.none.word === '' && DELTA_ZONES.cold.word === 'Cold' && DELTA_ZONES.on.word === 'On Temp' && DELTA_ZONES.hot.word === 'Hot');
assert.deepEqual(deltaLines(1, [-0.2778]), { floor: -1, roof: 1 }, 'a small Hysteresis Offset keeps the 1 °C Floor');
assert.deepEqual(deltaLines(1, [-1.6667]).floor.toFixed(4), (-2.1667).toFixed(4), 'a big one: 0.5 °C below where it turns On');
assert.deepEqual(deltaLines(1, [-1.5, 2]), { floor: -2, roof: 2.5 }, 'a Fermentor: Heat and Cool Offsets');
// the words in the Units: a difference has no 32
assert.equal(deltaText(1, 'US'), '+1.8 °F'); assert.equal(deltaText(-1, 'Metric'), '−1.0 °C'); assert.equal(deltaText(0.01, 'US'), '0.0 °F');
assert.equal(deltaText(null, 'US'), '---');

// --- the sample: the Mash Delta under the mash tun's probe, the Brew Day sets and clears its Setpoint
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mdelta'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }); const hw = new Hardware(store);
engine.onRecipe = () => '';
loadSample(path.join(ROOT, 'samples', 'configs'), 'three-vessel-one-pump', { store, engine, hw }); hw.stop();
const md = store.get('wgt_VAL_Mash~Delta_BH');
assert.ok(md && md.tempDelta && md.deltaProbe === 'skn_Mash~Tun_1' && md.workspace === 'Brew House', 'the Mash Delta is on the Brew House');
for (const p of ['BrewDay_Flow', 'BrewDay_Stop', 'BrewDay_New']) assert.deepEqual(engine.check(engine.read(p)).errors, [], `${p} checks clean`);
const flow = engine.read('BrewDay_Flow');
for (const [, v] of MASH_DELTA_LINES) assert.ok(flow.includes(`wgt_VAL_Mash~Delta_BH.setpoint = ${v}`), `the flow sets ${v}`);
assert.equal(mashDeltaFlow(flow), flow.replace(/\r\n?/g, '\n'), 'never twice');
assert.equal((flow.match(/Mash~Delta_BH\.setpoint = skn_rcp_Mash_Step_1_Temp/g) || []).length, 1, 'not in the kettle Steep');
assert.match(engine.read('BrewDay_Stop'), /wgt_VAL_Mash~Delta_BH\.setpoint = NULL/);

// no mash: NULL, so it shows --- on grey, never Blue
assert.equal(store.getProp(md.name, 'setpoint'), null);
deltaTick(store);
assert.equal(store.getProp(md.name, 'value'), null);
// mashing at 66.7 °C, the probe at 65.2: 1.5 °C cold
store.setProp('BM1w1_2_Mash_BH', 'value', 65.2, 'hw');
store.setProp(md.name, 'setpoint', 66.7, 'script');
deltaTick(store);
assert.equal(store.getProp(md.name, 'value'), -1.5);
assert.equal(deltaZone(store.getProp(md.name, 'value'), { floor: store.rt.get(md.name).floor, roof: store.rt.get(md.name).roof }), 'cold');
store.setProp(md.name, 'setpoint', null, 'script'); deltaTick(store);
assert.equal(store.getProp(md.name, 'value'), null, 'mash over: blank again');
assert.throws(() => store.setProp('wgt_VAL_Mash~pH_RE', 'setpoint', 5, 'script'), /no property|not used|setpoint/i, 'a plain Value Widget has no Setpoint');

// --- a Schema loaded before it: the boxes once, the flow lines after
const c2 = { workspaces: [{ name: 'Brew House', id: 'BH', width: 1920 }, { name: 'Fermentors', id: 'FE', width: 1920 }], graphics: [{ kind: 'vessel', id: 'v1', vtype: 'Mash Tun', workspace: 'Brew House', x: 900, y: 40, w: 260, h: 320 }],
  elements: [{ name: 'wgt_PSW_Start_BH', type: 'processWidget', process: 'BrewDay_Flow', workspace: 'Brew House', x: 0, y: 700, w: 125, h: 80 },
    { name: 'MT_probe', type: 'temperature', workspace: 'Brew House', integratedIn: 'v1', x: 950, y: 80, w: 170, h: 74, units: '°C' },
    { name: 'F1_probe', type: 'temperature', workspace: 'Fermentors', x: 100, y: 100, w: 170, h: 74, units: '°F' },
    { name: 'F1_ctl', type: 'fermentor', label: 'Fermentor 1', input: 'F1_probe', workspace: 'Fermentors', x: 100, y: 200, w: 170, h: 74, target: 66, heatOffset: -1, coolOffset: 2 }] };
const saved = []; const fake = { config: c2, saveLayout: u => { saved.push(u); c2.elements = u.elements; }, writeConfig() { } };
const r = catchUpDeltas(fake, null);
assert.deepEqual(r.widgets, ['wgt_VAL_Mash~Delta_BH', 'wgt_VAL_Fermentor~1~Delta_FE']);
const m2 = c2.elements.find(e => e.name === 'wgt_VAL_Mash~Delta_BH'), f2 = c2.elements.find(e => e.name === 'wgt_VAL_Fermentor~1~Delta_FE');
assert.deepEqual([m2.x, m2.y], [950, 165], 'under the mash tun probe (the vessel picture does not count)');
assert.ok(f2.deltaProbe === 'F1_probe' && f2.workspace === 'Fermentors' && f2.x === 280 && f2.y === 100, 'beside its fermentor probe, not over the Control under it');
assert.deepEqual(catchUpDeltas(fake, null).widgets, [], 'once');
c2.elements = c2.elements.filter(e => e.name !== m2.name);
assert.deepEqual(catchUpDeltas(fake, null).widgets, [], 'a deleted box is not put back');
assert.equal(mashDeltaStop('stop "BrewDay_Flow"\nx = 1'), 'stop "BrewDay_Flow"\nwgt_VAL_Mash~Delta_BH.setpoint = NULL\nx = 1');
assert.equal(mashDeltaFlow('a\nb'), 'a\nb', 'a flow the brewer wrote is left alone');
assert.ok(deltaPlace({ elements: [], graphics: [] }, 'T', { x: 10, y: 10, w: 170, h: 74 }).y === 95);

// --- a Fermentor Delta follows its Fermentor Control while it is ON (°F probe, °C on the Brain)
{
  const rt = new Map([['FD', { value: null, setpoint: null }], ['P', { value: 70 }], ['F', { state: false, target: 66, heatoffset: -1, cooloffset: 2 }]]);
  const fs2 = { config: { elements: [{ name: 'FD', type: 'valueWidget', tempDelta: true, deltaProbe: 'P' }, { name: 'P', type: 'temperature', units: '°F' }, { name: 'F', type: 'fermentor', input: 'P', heat: true, cool: true }] },
    rt, getProp: (n, k) => rt.get(n)?.[k], setProp: (n, k, v) => { rt.get(n)[k] = v; }, emit() { } };
  deltaTick(fs2); assert.equal(rt.get('FD').value, null, 'an idle fermentor: no color');
  rt.get('F').state = true; deltaTick(fs2);
  assert.equal(rt.get('FD').value, 2.222, '70 °F against 66 °F is 2.2 °C over');
  assert.equal(rt.get('FD').floor, -1.056); assert.equal(rt.get('FD').roof, 1.611, 'the Roof 0.5 °C past where cooling turns On (+2 °F)');
  assert.equal(deltaZone(rt.get('FD').value, rt.get('FD')), 'hot');
}

// --- the imported MashTempDelta Inspector becomes a Temperature Delta
const p = inspectorPlan('MashTempDelta', 'new value MashTempDelta\nMashTempDelta = "Mash Tun Temp" value - "StrikeTemp" value');
assert.ok(isDeltaPlan('MashTempDelta', p));
assert.ok(!isDeltaPlan('BKspargeVolume', inspectorPlan('BKspargeVolume', 'new value BKspargeVolume\nBKspargeVolume = "Sparge FM" total - 2')));
console.log('mashdelta tests passed');
