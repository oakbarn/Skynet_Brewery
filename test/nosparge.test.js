// No Sparge (Rule 17.32; OakBarn Brewery, 2026-12-29: "just add No Sparge which we should have regardless"; "max need for the Boil, a set
// Amount or the Ratio. The Boil Kettle can be topped off"; "No Sparge would skip the Sparge and Second Run is all") and the Manifold push
// ("there could be a good amount of wort in the manifold"; "Yes the HLT to Push it"): the strike water, the Brew Day that skips the sparge
// and the second runnings, and the HLT water that pushes the wort left in the Manifold into the Boil Kettle
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { calculateRecipe, noSpargeStrike, NO_SPARGE_FILL, recipeFieldValues, PUSH_L } from '../public/recipecalc.js';
import { sharedSet, premadeSets } from '../public/premanifold.js';
import { noSpargeFlowText, NO_SPARGE_FIXES, fixFlowText, catchUpFlow } from '../lib/flowcatchup.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
import { HopAlerts } from '../lib/recipe.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- the strike water: the brewer's pick, the PreBoil Volume it gives, one READ pop-up for what is off
assert.deepEqual(Object.keys(NO_SPARGE_FILL), ['boil', 'set', 'ratio']);
const R = (o = {}) => ({ spargeType: 'none', noSpargeFill: 'boil', volumes: { boilLiters: 28 }, waterToGrain: 2.6, ingredients: { fermentables: [{ kg: 5, type: 'grain' }] }, mash: { steps: [{ name: 'Sacch', tempC: 66, min: 60 }] }, ...o });
{ const c = calculateRecipe(R(), {}, null, 1.0, null, 0, 50);
  assert.equal(c.strikeLiters, 33, 'the most the boil needs: PreBoil + what the grain soaks up');
  assert.equal(c.spargeLiters, 0, 'no sparge water');
  assert.deepEqual(c.noSparge.warnings, [], 'it all fits, the PreBoil Volume is met');
  assert.ok(c.strikeTempC < calculateRecipe(R({ spargeType: 'batch' })).strikeTempC, 'a thin mash: the strike temperature from its own ratio'); }
{ const c = calculateRecipe(R(), {}, null, 1.0, null, 0, 30);
  assert.equal(c.strikeLiters, round2(30 - 5 * 0.67), 'never more than the Mash Tun holds with the grain in');
  assert.deepEqual(c.noSparge.warnings, ['mashTun', 'short']); assert.ok(c.noSparge.topOffL > 0, 'top off the Boil Kettle'); }
{ const c = calculateRecipe(R({ noSpargeFill: 'ratio' }));
  assert.equal(c.strikeLiters, 13, 'the Grain Ratio'); assert.deepEqual(c.noSparge.warnings, ['short']); assert.equal(c.noSparge.topOffL, 20); }
{ const c = calculateRecipe(R({ noSpargeFill: 'set', strikeLiters: 40 }), {}, null, 1.0, null, 0, 30);
  assert.equal(c.strikeLiters, 40, 'a set Strike Volume is kept as typed'); assert.deepEqual(c.noSparge.warnings, ['overTun', 'long']); }
assert.deepEqual(calculateRecipe(R(), {}, null, 1.0, null, 0, null).noSparge.warnings, ['noTun']);
assert.equal(calculateRecipe(R({ spargeType: 'batch' })).noSparge, undefined, 'Batch and Fly as before');
assert.equal(calculateRecipe(R({ spargeType: 'batch' })).strikeLiters, 13);
assert.equal(noSpargeStrike(R({ noSpargeFill: 'x' }), { grainKg: 5, strikeL: 13 }, 28).info.fill, 'boil', 'an unknown pick is the most the boil needs');
assert.equal(recipeFieldValues({ spargeType: 'none', spargeLiters: 12, volumes: {}, ingredients: {} }, { units: 'Metric' }).skn_rcp_Sparge_Volume, 0, 'a Process sees no sparge water');
assert.equal(PUSH_L, 1);
function round2(v) { return Math.round(v * 100) / 100; }

// ---- the Manifold push on Skynet's 3 vessel 2 pump Manifold: HLT water through the pump the wort ran on
{ const V = [['H', 'out', 0], ['H', 'in', 0], ['M', 'out', 1], ['M', 'in', 1], ['B', 'out', 2], ['B', 'in', 2]].map(([v, s, c]) => ({ name: v + s, vessel: v, side: s, pump: 0, col: c }));
  V.push({ name: 'P1in', side: 'pumpIn', pump: 0 }, { name: 'P2in', side: 'pumpIn', pump: 1 }, { name: 'P1', side: 'pump', pump: 0 }, { name: 'P2', side: 'pump', pump: 1 },
    { name: 'SL', side: 'split', row: 'out' }, { name: 'SU', side: 'split', row: 'in' }, { name: 'TAP', side: 'tap' }, { name: 'F', side: 'fermenter', pump: 1 });
  const o = { idOf: n => n, isTap: n => n === 'Tap', pumpName: p => ['Pump 1', 'Pump 2'][p] };
  const m = sharedSet(V, { from: 'H', to: 'B', via: 'M' }, o), open = m.steps.filter(x => x.open).map(x => x.valve), shut = m.steps.filter(x => !x.open).map(x => x.valve);
  assert.equal(m.pump, 'Pump 2', 'the wort pump'); assert.deepEqual(open, ['Hout', 'P2in', 'P2', 'SL', 'Bin'], 'the HLT Outlet across the lower split to Pump 2');
  assert.ok(shut.includes('Mout') && shut.includes('P1in'), 'the Mash Tun Outlet and Pump 1 shut');
  const plain = sharedSet(V, { from: 'H', to: 'B' }, o); assert.equal(plain.pump, 'Pump 1', 'a row with no via as before');
  const r = premadeSets(V, [{ name: 'Push the Manifold', from: 'H', to: 'B', via: 'M' }], o);
  assert.equal(r.rows[0].set, 'Push the Manifold'); assert.deepEqual(r.rows[0].open, ['Pump 2']); }
const app = read('public/app.js');
assert.ok(app.includes("name: 'Push the Manifold', from: pushFrom, to: bk.name, via: mt.name") && app.includes('const pushFrom = hlt ? hlt.name'), 'a Pre-Made Manifold with an HLT, Mash Tun and Boil Kettle gets the push row');

// ---- the Brew Days: the samples have the lines once; a Brain's shipped one gets them once
const THREE = ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'sample_schemas/three-vessel-two-pump/processes/BrewDay_Flow.txt'];
const AIO = ['all-in-one', 'brewzilla-3', 'brewzilla-4', 'digiboil-biab'].map(id => `sample_schemas/${id}/processes/BrewDay_Flow.txt`);
for (const f of [...THREE, ...AIO]) { const t = read(f); assert.deepEqual(noSpargeFlowText(t).done, [], `${f}: has them already`); assert.deepEqual(fixFlowText(t).done, [], `${f}: nothing else to fix`); }
for (const f of THREE) { const t = read(f);
  assert.ok(t.includes('skn_HLT_1.heater = off\nendif\n') && t.includes('if skn_rcp_Sparge_Type != "none"\n\tskn_HLT_1.setpoint = skn_rcp_Sparge_Temp'), `${f}: the HLT off, no sparge heating`);
  assert.ok(/if skn_rcp_Sparge_Type == "none"\n\trecipe_steps "Mash", "end"\n\trecipe_steps "Boil", "start"\n[\s\S]{0,700}\tpush_manifold\n\tgoto "Pre_Boil_Readings"\nendif\n\[Transfer_Sparge_Water\]/.test(t), `${f}: skips the sparge and second runnings`);
  assert.ok(t.includes('skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume + skn_rcp_Push_Volume'), `${f}: the HLT holds the push water`);
  assert.ok((t.match(/push_manifold\n/g) ?? []).length >= 2, `${f}: the push after every last runnings`); }
for (const f of AIO) assert.ok(read(f).includes('if skn_Mash~Tun_1.fillRow != "" and skn_rcp_Sparge_Type != "none"'), f);
for (const id of ['three-vessel-two-pump']) assert.ok(read(`sample_schemas/${id}/config.json`).includes('"name": "Push the Manifold"'), id);
assert.ok(read('samples/configs/three-vessel-one-pump/config.json').includes('"name": "Push the Manifold"'));
// a Brain's copy as shipped before (the last commit before this change): caught up once, a changed line left alone
{ let was = null; try { was = execSync('git show HEAD:processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  // the push first shipped as an if around a transfer: it becomes push_manifold (2026-12-29)
  if (was && was.includes('\ttransfer skn_Brew~Kettle_1.pushRow, skn_rcp_Push_Volume\n')) {
    let out = null; catchUpFlow({ exists: () => true, read: () => was, write: (_, x) => { out = x; } });
    assert.equal(out, read('processes/BrewDay_Flow.txt'), 'the if and transfer become push_manifold'); }
  if (was && !was.includes('skn_rcp_Push_Volume')) {
    let out = null; catchUpFlow({ exists: () => true, read: () => was, write: (_, x) => { out = x; } });
    assert.equal(out, read('processes/BrewDay_Flow.txt'), 'becomes the sample');
    let again = 0; catchUpFlow({ exists: () => true, read: () => out, write: () => { again++; } }); assert.equal(again, 0, 'once only');
    const mine = was.replace('skn_HLT_1.setpoint = skn_rcp_Sparge_Temp\n', 'skn_HLT_1.setpoint = skn_rcp_Sparge_Temp + 1\n');
    let o2 = null; catchUpFlow({ exists: () => true, read: () => mine, write: (_, x) => { o2 = x; } });
    assert.ok(o2.includes('skn_rcp_Sparge_Temp + 1\n') && !o2.includes('//No Sparge (Rule 17.32): no sparge water to heat in the HLT'), 'a line the brewer changed is left alone'); } }
assert.ok(NO_SPARGE_FIXES.every(f => f.mark && f.old && f.now));
// the Templates
assert.ok(read('templates/process/Mash/Skynet_Mash.txt').includes('elseif skn_rcp_Sparge_Type == "none"\n  // No Sparge'));
assert.ok(read('templates/process/Mash/Skynet_Mash.txt').includes('step "Push the Manifold"\n  push_manifold\n'));
assert.ok(read('templates/process/Mash/Skynet_Mash_2_Vessel.txt').includes('step "Push the Manifold"\n  push_manifold\n'), 'the 2 vessel Mash pushes its own way');
assert.ok(read('templates/process/Mash/Skynet_Mash_2_Vessel.txt').includes('if skn_rcp_Sparge_Type != "none"\nstep "Sparge water"'));
assert.ok(read('templates/process/Mash/Skynet_Mash_1_Vessel.txt').includes('elseif skn_rcp_Sparge_Type == "none"\n  ask "Lift the "'));
assert.ok(read('templates/process/Strike/Skynet_Strike.txt').includes('if skn_rcp_Sparge_Type == "none"\n{{HLT_Heater}} = off'));

// ---- a No Sparge Brew Day on the 3 Vessel samples, to the end in the Simulator: no sparge, no second runnings, the push
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bns'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
async function brewDay(id, sparge) {
  const { store, engine, hw } = scratch();
  loadSample([path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')], id, { store, engine, hw });
  const control = new Control(store); control.start();
  const hops = new HopAlerts({ store, send: () => { }, recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const prints = []; engine.on('print', p => prints.push(String(p.text)));
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}), units: 'Metric', pushL: 1 };
  store.config.recipe = { name: 'No Sparge Pale', boilTime: 6, spargeType: sparge, strikeLiters: 30, strikeTempC: 72, spargeLiters: sparge === 'none' ? 0 : 10, spargeTempC: 76, pitchTempC: 20,
    volumes: { batchLiters: 20, boilLiters: 26 }, mash: { steps: [{ name: 'Saccharification', tempC: 66, min: 2 }], mashOutC: 76 }, ingredients: { fermentables: [{ name: 'Pale', kg: 4, type: 'grain' }], yeasts: [], miscs: [], hops: [] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const seen = [];
  const brewer = setInterval(() => {
    const st = store.getProp('gV_Brew_Status', 'value'); if (!seen.includes(st)) seen.push(st);
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
  }, 120);
  engine.start('BrewDay_Flow', 'user');
  const t0 = Date.now();
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(`${id}: ${s.error}`);
    if (Date.now() - t0 > 150000) throw new Error(`${id} ${sparge}: stuck at status ${store.getProp('gV_Brew_Status', 'value')}`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
  return { seen, prints };
}
for (const id of ['three-vessel-one-pump', 'three-vessel-two-pump']) {
  const b = await brewDay(id, 'batch');
  for (const st of [304, 306, 308]) assert.ok(b.seen.includes(st), `${id}: a Batch Sparge as before (${b.seen})`);
  assert.ok(b.prints.some(p => /^Transfer Push the Manifold: 1 L/.test(p)), `${id}: Batch Sparge pushes the Manifold too`);
  const r = await brewDay(id, 'none');
  assert.ok(r.seen.includes(302), `${id}: the first runnings`);
  for (const st of [304, 306, 308]) assert.ok(!r.seen.includes(st), `${id}: No Sparge never reaches ${st} (${r.seen}) ${r.prints.filter(p => /ransfer|parge|Push/.test(p)).join(" / ")}`);
  assert.ok(r.prints.some(p => /^Transfer Push the Manifold: 1 L/.test(p)), `${id}: the Manifold pushed with 1 L of HLT water`);
  assert.ok(!r.prints.some(p => /^Transfer HLT to Mash tun: (?!30 L)/.test(p)), `${id}: only the strike water goes to the Mash Tun`);
  console.log(`${id}: No Sparge brew day to the end, statuses ${r.seen.filter(s => s >= 300 && s < 320).join(' ')}`);
}
console.log('no sparge: ok');
