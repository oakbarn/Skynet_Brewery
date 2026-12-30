// Sample setups: node --no-warnings test/samples.test.js
// Loads each sample into a scratch folder, checks its pipes, pictures and scripts, then runs each brew day
// in Testing mode with a pretend brewer who clicks the advance switch and taps the alarms.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { listSamples, loadSample, simulated } from '../lib/samples.js';
import { HopAlerts } from '../lib/recipe.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLES = path.join(ROOT, 'samples', 'configs');
const list = listSamples(SAMPLES);
// only the 3 Vessel 1 Pump sample (the test bed) ships; the others wait in Sandbox/ (Fritz, 2026-11-08, Rule 16.8)
assert.deepEqual(list.map(s => s.id), ['three-vessel-one-pump']);

// Rule 9.13: the extra Sample Schemas (sample_schemas/, from the Sample Schemas Setup) are listed after the panel's own, and a name
// the panel already has wins. The repo's sample_schemas/ holds the Brewzilla 3 sample (OakBarn Brewery, 2026-11-28: "Brewzilla 3 No
// Automation everything manual but add the Water Tab and associated from 3 vessel") and its ReadMe.
assert.deepEqual(listSamples([SAMPLES, path.join(ROOT, 'sample_schemas')]).map(s => s.id), ['three-vessel-one-pump', 'three-vessel-two-pump', 'two-vessel-one-pump', 'brewzilla-3', 'brewzilla-4', 'all-in-one', 'digiboil-biab']);
assert.ok(fs.existsSync(path.join(ROOT, 'sample_schemas', 'ReadMe.txt')));
{
  const extra = fs.mkdtempSync(path.join(os.tmpdir(), 'bpx'));
  fs.mkdirSync(path.join(extra, 'from-a-brewer')); fs.writeFileSync(path.join(extra, 'from-a-brewer', 'sample.json'), JSON.stringify({ name: 'A brewer', order: 9 }));
  fs.mkdirSync(path.join(extra, 'three-vessel-one-pump')); fs.writeFileSync(path.join(extra, 'three-vessel-one-pump', 'sample.json'), JSON.stringify({ name: 'Not this one' }));
  fs.mkdirSync(path.join(extra, 'broken')); fs.writeFileSync(path.join(extra, 'broken', 'sample.json'), '{ not json');
  const both = listSamples([SAMPLES, extra]);
  assert.deepEqual(both.map(s => s.id), ['three-vessel-one-pump', 'from-a-brewer']);
  assert.equal(both[0].name, list[0].name);
  fs.rmSync(extra, { recursive: true, force: true });
}

// a sample's Interfaces always come in on the simulator, keeping the real connection to switch to later (Fritz, 2026-10-28)
assert.deepEqual(simulated([{ name: 'M', connection: 'serial', port: 'COM3' }, { name: 'S', connection: 'simulator', realConnection: 'tcp' }]),
  [{ name: 'M', connection: 'simulator', realConnection: 'serial', port: 'COM3' }, { name: 'S', connection: 'simulator', realConnection: 'tcp' }]);

function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bps'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [{ name: 'Old', type: 'gGlobal', kind: 'value' }] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  const engine = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
  const hw = new Hardware(store);
  return { d, store, engine, hw };
}

for (const sm of list) {
  const { d, store, engine, hw } = scratch();
  const r = loadSample(SAMPLES, sm.id, { store, engine, hw });
  hw.stop();
  const c = store.config;
  assert.equal(c.sample, sm.id); assert.equal(c.chooseSample, false);
  assert.ok(fs.existsSync(path.join(d, r.backup)), 'old config backed up');
  assert.ok(!store.has('Old'));
  assert.ok(c.devices.every(x => x.connection === 'simulator'), 'nothing real is switched by a sample');
  // 897 imported, 2 x 3 stacked look-alikes folded into 2, plus the built-in SoundPlayer and the Start Brew Day button
  if (sm.brucontrol) {
    // the brew day starts from a button; scrStart0_0's call to a Process BruControl never had is now a comment
    assert.equal(store.get('btn_Start_Brew_Day')?.tapTarget, 'scrStart0_0');
    assert.deepEqual(engine.check(engine.read('scrStart0_0')).errors, []);
    assert.match(engine.read('scrStart0_0'), /\/\/ skipped, no such Process in BruControl either: start "strt_scrEndAllscripts"/);
  }
  if (sm.brucontrol) { assert.equal(c.elements.length, 895); assert.ok(!c.elements.some(e => e.type === 'global')); assert.ok(c.devices.every(x => x.connection === 'simulator')); continue; }
  assert.deepEqual(r.problems, [], `${sm.id}: script errors ${JSON.stringify(r.problems)}`);
  // every pipe joins two IPs, every picture exists
  const ips = new Set(c.graphics.filter(g => g.kind === 'ip').map(g => g.id));
  for (const e of c.elements) if (e.subtype === 'pump' || e.subtype === 'valve') { ips.add(`dev:${e.name}:in`); ips.add(`dev:${e.name}:out`); }
  // a Clone of a pump or valve has its own IPs on its own Tab (Rule 4.4)
  for (const g of c.graphics) if (g.kind === 'clone' && c.elements.some(e => e.name === g.of && (e.subtype === 'pump' || e.subtype === 'valve'))) { ips.add(`dev:${g.name}:in`); ips.add(`dev:${g.name}:out`); }
  // a Manual Valve Widget's own IPs (a Tap Water Valve has only its hose outlet, Rule 5.33)
  for (const g of c.graphics) if (g.kind === 'ip' && g.fitting === 'manualValve') { ips.add(`eq:${g.id}:in`); ips.add(`eq:${g.id}:out`); }
  for (const p of c.graphics.filter(g => g.kind === 'pipe')) {
    assert.ok(ips.has(p.from) && ips.has(p.to), `${sm.id}: pipe ${p.id} ends ${p.from} -> ${p.to}`);
    assert.ok(!('flowWhen' in p), `${sm.id}: pipe ${p.id} still has the old Only when list`);
  }
  const pics = [...c.elements.flatMap(e => [e.image, e.imageOn, e.imageOff, e.sound]), ...c.graphics.map(g => g.image)].filter(Boolean);
  for (const f of pics) assert.ok(fs.existsSync(path.join(ROOT, 'media', f)), `${sm.id}: missing media ${f}`);
  for (const e of c.elements) if (e.input) assert.ok(store.has(e.input));
}

// The Three Vessel sample is the test bed and follows the latest standard (Fritz, 2026-11-08): Device names
// InterfaceID_Port_TypeID_Label_TabID (Rule 3.1), Widget names wgt_Type_Label_TabID (Rule 3.14), a space in the Label is ~.
// gGlobals keep their names (the Rule 1.16 prefix change is on hold). The Recipe and its hops are the skn_rcp_ values, never gGlobals
// (OakBarn Brewery, 2026-11-21: "Those should be back house skynet variables", "if the gGlobals are no longer needed, trash").
{
  const c3 = JSON.parse(fs.readFileSync(path.join(SAMPLES, 'three-vessel-one-pump', 'config.json'), 'utf8'));
  for (const e of c3.elements) {
    if (e.type === 'gGlobal') continue;
    const dev = ['temperature', 'digitalOut', 'digitalIn', 'flowMeter'].includes(e.type);      // the Water Tab (WA): Process Sample 1, 2026-11-20; the Flow meter (2026-12-27)
    assert.match(e.name, dev ? /^(BM_1wire_1x\d+|BM_\d+_(DO@H_Element|DO@Pump|DO@Chill|DO@Valve_E|DI@Float|FLOW@FlowM))_[A-Za-z0-9~]+_(BH|WA)$/ : /^wgt_[A-Z][A-Za-z0-9~]*_[A-Za-z0-9~]+_(BH|RE|RP|WA)$/, `three-vessel-one-pump: ${e.name} has a Skynet name`);
  }
  assert.ok(!c3.elements.some(e => /^(gbl[A-Z]?_?|g[SVTDB]_)(Hop|TimeHop|BeerName|Style|OG|FG|IBU|BatchSize|BoilSize|Desired|Sparge|Pitch|Whirlpool|Mash|MashOut)|^gblVBoilTime|^gV_BoilTime|^gT_\d_Mash/.test(e.name)), 'no Recipe gGlobals in the sample');
  assert.ok(!c3.beerxml && !c3.elements.some(e => e.workspace === 'Recipe'), 'no BeerXML mapping and nothing on the Recipe Tab: the Recipe is on ☰ Menu > Recipe');
  const flow = fs.readFileSync(path.join(SAMPLES, 'three-vessel-one-pump', 'processes', 'BrewDay_Flow.txt'), 'utf8');
  assert.match(flow, /start_hop_alerts "wgt_TMR_Step~timer_BH", vVScale/);
  assert.doesNotMatch(flow, /(gbl[SVBT]_?|g[SVTDB]_)(Hop|TimeHop|BeerName|Desired|Sparge|Pitch|Whirlpool|Mash_\d)|gblVBoilTime|gV_BoilTime|gT_\d_Mash/);
  for (const g of c3.graphics.filter(g => g.kind === 'text')) assert.match(g.name ?? '', /^wgt_TXT_[A-Za-z0-9~]+_(BH|RE|RP|WA)$/, `three-vessel-one-pump: Text ${g.id} has a Skynet name`);
}

// ---- run each brew day, fast
const OLD_NAMES = { testing: 'sw_Status_Testing', advance: 'sw_Advance_BrewStatus', alarms: ['alm_Hops', 'alm_Step', 'alm_Warning'] };
const SKYNET_NAMES = { testing: 'wgt_SW_Testing_BH', advance: 'wgt_SW_Advance_BH', alarms: ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH'] };
const NAMES = { "three-vessel-one-pump": SKYNET_NAMES, "three-vessel-two-pump": SKYNET_NAMES, "two-vessel-one-pump": SKYNET_NAMES, "brewzilla-3": SKYNET_NAMES, "brewzilla-4": SKYNET_NAMES, "all-in-one": SKYNET_NAMES, "digiboil-biab": SKYNET_NAMES };
async function brewDay(id, tweak) {
  const { store, engine, hw } = scratch();
  loadSample([SAMPLES, path.join(ROOT, 'sample_schemas')], id, { store, engine, hw });
  const control = new Control(store); control.start();
  const alerts = [], hops = new HopAlerts({ store, send: a => alerts.push(a), recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const tick = setInterval(() => store.tickTimers(0.05), 50);
  const sim = setInterval(() => hw._simulate(), 50);
  tweak(store, engine);
  // the Three Vessel sample has the Skynet names (Rule 3.14, Fritz 2026-11-08: "bring anything on 3 Vessel up to latest standard")
  const n = NAMES[id] ?? OLD_NAMES;
  store.setProp(n.testing, 'state', true);
  const seen = [], labels = [], asked = [];
  const brewer = setInterval(() => {                       // clicks whatever the panel asks for
    const st = store.getProp('gV_Brew_Status', 'value');
    if (!seen.includes(st)) seen.push(st);
    const lb = store.getProp('wgt_TMR_Step~timer_BH', 'label'); if (!labels.includes(lb)) labels.push(lb);
    if (store.getProp(n.advance, 'visibility') === 'visible' && !store.getProp(n.advance, 'state')) store.setProp(n.advance, 'state', true, 'ui');
    for (const a of n.alarms) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    // and turns the Manual Butterfly Valves by hand when asked (OakBarn Brewery, 2026-11-26: the vessels' Low Center Outlets)
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
    // and presses Done on a pop-up that asks for something done by hand (the Brewzilla's set point, heaters, pump, screen: Rule 5.39)
    // a timed transfer (Rule 16.15): the Measured Volume as Skynet filled it in, and Save the new rate
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { asked.push(v.label); if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
  }, 120);
  engine.start('BrewDay_Flow', 'user');
  const t0 = Date.now();
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(`${id}: ${s.error}`);
    if (Date.now() - t0 > 120000) throw new Error(`${id}: stuck at status ${store.getProp('gV_Brew_Status', 'value')}`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  hops.stop();
  seen.push(999);
  control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
  return { seen, labels, alerts, asked, secs: (Date.now() - t0) / 1000 };
}
const hop = (name, use, time, extra = {}) => ({ name, kg: 0.028, alpha: 8, use, time, ...extra });
const fast = store => {   // short recipe (the Skynet Recipe, read as skn_rcp_ values); heaters very quick
  store.config.recipe = { name: 'Sample Pale Ale', boilTime: 12, strikeTempC: 72, spargeTempC: 76, pitchTempC: 20,
    mash: { steps: [{ name: 'Saccharification', tempC: 66, min: 2 }] },
    ingredients: { fermentables: [], yeasts: [], miscs: [], hops: [hop('Magnum', 'mash', 0), hop('Cascade', 'first wort', 0), hop('Centennial', 'boil', 12),
      hop('Citra', 'boil', 6), hop('Mosaic', 'boil', 1), hop('Amarillo', 'whirlpool', 10), hop('Galaxy', 'dry hop', 0, { dryDays: 4 })] } };
  for (const e of store.list('temperature')) if (e.sim) { e.sim.heatRate = 40; e.sim.coolRate = 200; e.sim.followRate = 0.9; }
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }      // timed fills (Rule 16.15): quick
};
// Recipe Steps (Rule 17.24) show on the 3 Vessel brew day too: a recipe_steps line at the start and end of each major step (all grain
// brew day check, OakBarn Brewery 2026-12-03, finding 6)
const withSteps = store => { fast(store); Object.assign(store.config.recipe, { batchL: 19, grainKg: 4.5, waterToGrain: 2.6, strikeLiters: 12, spargeLiters: 16, ingredients: { ...store.config.recipe.ingredients, fermentables: [{ name: 'Pale', type: 'grain', kg: 4.5, yieldPct: 80, color: 2 }] } }); store.config.recipe.recipeSteps = [{ what: 'Add 5 g gypsum to the mash', step: 'Mash', when: 'start' }, { what: 'Check the pH', step: 'Mash', when: 'end' }, { what: 'Store the hoses dry', step: 'Clean', when: 'end' }]; };
for (const id of ['three-vessel-one-pump', 'three-vessel-two-pump']) {
  const r = await brewDay(id, withSteps);
  for (const t of ['Add 5 g gypsum to the mash', 'Check the pH', 'Store the hoses dry']) assert.ok(r.asked.some(a => a.includes(t)), `${id}: Recipe Step "${t}" never showed (${r.asked})`);
  for (const st of [100, 150, 400, 500, 600, 608, 610, 700, 999]) assert.ok(r.seen.includes(st), `${id}: never reached step ${st} (${r.seen})`);
  // the standard Brew Day steps (Rule 16.1, 2026-12-20): Start of Brew Day (Brew day timer), Heat Strike, Airlock before Clean
  for (const st of [120, 612]) assert.ok(r.seen.includes(st), `${id}: never reached step ${st} (${r.seen})`);
  for (const l of ['Heat Strike Start', 'Start of Brew Day', 'Airlock']) assert.ok(r.labels.includes(l), `${id}: no ${l} step (${r.labels})`);
  assert.ok(r.asked.some(a => a.startsWith('Heat the strike water now?')), `${id}: never asked when to heat (${r.asked})`);
  // the HLT fill, the strike and the sparge water are timed transfers (Rule 16.15): each asks the Measured Volume
  for (const t of ['Tap Water to HLT', 'HLT to Mash tun']) assert.ok(r.asked.some(a => a.startsWith(t + ': the flow ran')), `${id}: no timed transfer ${t} (${r.asked})`);
  assert.equal(r.asked.filter(a => a.startsWith('HLT to Mash tun: the flow ran')).length, 2, `${id}: strike and sparge water both moved by time`);
  // the Step timer says what the brew is doing (OakBarn Brewery, 2026-11-25: "Change the label of the Step time to say what it is doing
  // i.e. Transferring 1st Run"); the Schema keeps its own Label
  for (const l of ['Transferring Strike Water', 'Mashing Step 1', 'Transferring 1st Run', 'Transferring 2nd Run', 'Boiling', 'Transferring to the Fermentor', 'Aerating', 'Pitching the Yeast']) assert.ok(r.labels.includes(l), `${id}: Step timer never said "${l}" (${r.labels})`);
  // Skynet's hop alerts followed the sped-up boil timer: a drop for each boil hop and the Whirlpool, in order
  const drops = r.alerts.filter(a => a.kind === 'drop').map(a => a.text).join(' | ');
  for (const h of ['Centennial', 'Citra', 'Mosaic', 'Amarillo']) assert.match(drops, new RegExp(h), `${id}: no drop alert for ${h} (${drops})`);
  assert.ok(drops.indexOf('Centennial') < drops.indexOf('Citra') && drops.indexOf('Citra') < drops.indexOf('Mosaic'), `${id}: drops in boil order (${drops})`);
  console.log(`${id}: brew day ran in ${r.secs.toFixed(1)} s through ${r.seen.length} steps`);
}
// The 3 vessel 2 pump sample's Fly Sparge (OakBarn Brewery, 2026-12-27: "the fly sparge Version"): a Fly Recipe runs the fly sparge (step
// 350) instead of the two runnings and the batch sparge, asks for the drop in float first, and the Wort flow meter stops it at the Boil Volume
{ const r = await brewDay('three-vessel-two-pump', store => { withSteps(store); Object.assign(store.config.recipe, { spargeType: 'fly', volumes: { batchLiters: 19, boilLiters: 24 } });
    for (const e of store.list('flowMeter')) if (e.sim) e.sim.rate = 120; });
  assert.ok(r.seen.includes(350) && r.seen.includes(310) && r.seen.includes(999), `fly sparge, then the boil (${r.seen})`);
  for (const st of [302, 304, 308]) assert.ok(!r.seen.includes(st), `no runnings or batch sparge with a fly sparge (${r.seen})`);
  assert.ok(r.labels.includes('Fly Sparging'), `Step timer said Fly Sparging (${r.labels})`);
  console.log(`three-vessel-two-pump: fly sparge brew day ran in ${r.secs.toFixed(1)} s`);
}
// The 2 vessel 1 pump sample (OakBarn Brewery, 2026-12-30: "And there is no two vessel one pump sample"): one pot is the HLT and the boil
// kettle, so the kettle takes the strike and the sparge water at once (step 104), the strike goes to the mash tun, all of the sparge water
// follows after the mash (300), the mash settles (302) and all of the wort comes back to the kettle (306) for the boil. No HLT, no 2nd run.
{ const r = await brewDay('two-vessel-one-pump', withSteps);
  for (const t of ['Add 5 g gypsum to the mash', 'Check the pH', 'Store the hoses dry']) assert.ok(r.asked.some(a => a.includes(t)), `two-vessel-one-pump: Recipe Step "${t}" never showed (${r.asked})`);
  for (const st of [100, 104, 120, 150, 300, 302, 306, 400, 500, 600, 608, 610, 612, 700, 999]) assert.ok(r.seen.includes(st), `two-vessel-one-pump: never reached step ${st} (${r.seen})`);
  for (const l of ['Filling the Kettle', 'Transferring Strike Water', 'Mashing Step 1', 'Transferring Sparge Water', 'Settling the Mash', 'Transferring the Wort', 'Boiling', 'Transferring to the Fermentor', 'Pitching the Yeast']) assert.ok(r.labels.includes(l), `two-vessel-one-pump: Step timer never said "${l}" (${r.labels})`);
  assert.ok(!r.labels.includes('Transferring 2nd Run'), 'two-vessel-one-pump: one drain, no 2nd run');
  for (const t of ['Tap Water to HLT and Boil kettle', 'HLT and Boil kettle to Mash tun']) assert.ok(r.asked.some(a => a.startsWith(t + ': the flow ran')), `two-vessel-one-pump: no timed transfer ${t} (${r.asked})`);
  assert.equal(r.asked.filter(a => a.startsWith('HLT and Boil kettle to Mash tun: the flow ran')).length, 2, 'two-vessel-one-pump: strike and sparge water both moved by time');
  const drops = r.alerts.filter(a => a.kind === 'drop').map(a => a.text).join(' | ');
  for (const h of ['Centennial', 'Citra', 'Mosaic', 'Amarillo']) assert.match(drops, new RegExp(h), `two-vessel-one-pump: no drop alert for ${h} (${drops})`);
  console.log(`two-vessel-one-pump: brew day ran in ${r.secs.toFixed(1)} s through ${r.seen.length} steps`);
}
// The Brew Day water steps (Rule 17.28 pt 6; OakBarn Brewery, 2026-12-20: "At Set Waters the Brew Day shows each step ... and waits for Done";
// "New RO Source like a Tap Source. If none then Fill by Hand"): half RO (no RO Water row: by hand), half tap (its row), the salts with Done,
// and the Flow's own tap water fill of the HLT skipped
{ const r = await brewDay('three-vessel-one-pump', (store, engine) => { withSteps(store); store.config.recipe.recipeSteps = [];
    Object.assign(store.config.recipe, { waterTarget: 'own', targetWater: { ca: 110, mg: 18, na: 15, so4: 250, cl: 50, hco3: 0 } });
    engine.waterList = () => [{ id: 'tap-water', tap: true, ca: 40, mg: 8, na: 10, so4: 30, cl: 20, hco3: 120, distilledPct: 50 }]; });
  assert.ok(r.asked.some(a => /^Set Waters: fill the .+ of RO or distilled water by hand/.test(a)), `RO by hand (${r.asked})`);
  assert.ok(r.asked.some(a => /^Set Waters: add to the .+\n- [\d.]+ g Gypsum/.test(a)), `the salts (${r.asked})`);
  assert.equal(r.asked.filter(a => a.startsWith('Tap Water to HLT: the flow ran')).length, 1, `the tap half by its row, the Flow's tap fill skipped (${r.asked})`);
  console.log('three-vessel-one-pump: the water was built at Set Waters');
}
// no Tap Water row on the Transfer Profile: the HLT is filled with tap water by hand (OakBarn Brewery, 2026-12-20: "And if No Tap Source, Fill
// vessels with Tap Manually")
{ const r = await brewDay('three-vessel-one-pump', store => { withSteps(store); store.config.transfers = (store.config.transfers ?? []).filter(x => x.name !== 'Tap Water to HLT'); });
  assert.ok(r.asked.some(a => /^Fill the Hot liquor tank with [\d.]+ gal of tap water by hand/.test(a)), `tap water by hand (${r.asked})`);
  console.log('three-vessel-one-pump: no Tap Water row, filled by hand');
}
// Extract and Partial Grain on the 3 Vessel (OakBarn Brewery, 2026-12-20/21, Rule 16.1): no strike, mash, runnings or sparge; the water goes
// in the kettle; a Partial Grain steeps (step 10), a plain Extract does not; then the boil as always. The heat goes by the vessel roles (Rule 1.18).
for (const [kind, type, steeps] of [['Extract', 'Extract', false], ['Partial Grain', 'Partial Mash', true]]) {
  const r = await brewDay('three-vessel-one-pump', store => { fast(store); Object.assign(store.config.recipe, { type, volumes: { batchLiters: 19, boilLiters: 24 }, mash: { steps: [{ name: 'Steep', tempC: 66, min: 2 }] } }); });
  for (const st of [100, 332, 338, 400, 480, 600, 612, 700, 999]) assert.ok(r.seen.includes(st), `3 Vessel ${kind}: never reached step ${st} (${r.seen})`);
  for (const st of [104, 150, 300, 304]) assert.ok(!r.seen.includes(st), `3 Vessel ${kind}: no strike, grain, runnings or sparge (${r.seen})`);
  assert.equal(r.seen.includes(334), steeps, `3 Vessel ${kind}: steeps only with steeping grain (${r.seen})`);
  assert.ok(r.asked.some(a => a.startsWith('Tap Water to Boil kettle: the flow ran')), `3 Vessel ${kind}: the kettle filled by time (${r.asked})`);
  assert.ok(r.labels.includes('Boiling'), `3 Vessel ${kind}: Step timer said Boiling`);
  console.log(`three-vessel-one-pump ${kind}: brew day ran in ${r.secs.toFixed(1)} s through ${r.seen.length} steps`);
}
// ---- Brewzilla 3 (OakBarn Brewery, 2026-11-28: "Brewzilla 3 No Automation everything manual but add the Water Tab and associated from
// 3 vessel"): every Brewzilla setting is a pop-up with Done; All Grain mashes in the basket, an extract brew goes straight to the boil
{ const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'sample_schemas', 'brewzilla-3', 'config.json'), 'utf8'));
  assert.deepEqual(c.workspaces.map(w => w.name), ['Brew House', 'Reporting', 'Water'], 'the Water Tab of the 3 Vessel sample');
  assert.ok(c.elements.some(e => e.name === 'Brewzilla_Controls' && e.appliance === 'brewzilla65'), 'the 65 L Brewzilla, set by hand');
  assert.ok(!c.elements.some(e => e.type === 'temperature' || e.subtype === 'element' || e.subtype === 'pump'), 'no automation on the Brewzilla');
  for (const n of ['BM_31_DO@Valve_E_Firehose~Valve_WA', 'BM_33_DO@Valve_E_Manifold~Valve_WA']) assert.ok(c.elements.some(e => e.name === n), `the Water Tab valve ${n}`); }
const extract = store => { fast(store); Object.assign(store.config.recipe, { name: 'Sample Hefeweizen', type: 'Extract', mash: { steps: [{ name: 'Mash In', tempC: 66.7, min: 60 }] } }); };
const partial = store => { extract(store); store.config.recipe.type = 'Partial Mash'; store.config.recipe.mash.steps[0].min = 2; };
// the standard Brew Day steps on an All in One (Rule 16.1, 2026-12-21): Start of Brew Day (120), the sparge water heated elsewhere once the
// mash begins (160), a Steep only for a Partial Grain (316), the Airlock (612) before Clean
for (const [kind, tweak, must] of [['All Grain', fast, [100, 102, 104, 120, 150, 160, 230, 300, 400, 480, 500, 600, 602, 604, 612, 700, 702, 999]], ['Extract', extract, [100, 102, 120, 320, 322, 400, 480, 500, 600, 612, 999]], ['Partial Grain', partial, [100, 120, 316, 318, 320, 322, 400, 612, 999]]]) {
  const r = await brewDay('brewzilla-3', tweak);
  for (const st of must) assert.ok(r.seen.includes(st), `brewzilla-3 ${kind}: never reached step ${st} (${r.seen})`);
  if (kind !== 'All Grain') assert.ok(!r.seen.includes(150) && !r.seen.includes(160), 'an extract brew has no dough in and no sparge');
  if (kind === 'Extract') assert.ok(!r.seen.includes(316), 'a plain Extract does not steep');
  if (kind === 'All Grain') assert.ok(r.labels.includes('Heating Sparge Water') && !r.seen.includes(316), 'All Grain heats the sparge water elsewhere, no steep');
  assert.ok(r.asked.some(t => /Set the Brewzilla 65 L temperature set point/.test(t)), `brewzilla-3 ${kind}: the set point pop-up (${r.asked})`);
  assert.ok(r.asked.some(t => /Heater 1 switch \(500 W\) ON/.test(t)), `brewzilla-3 ${kind}: the heater pop-up, with its watts (${r.asked})`);
  assert.ok(r.labels.includes('Boiling'), `brewzilla-3 ${kind}: Step timer said Boiling`);
  const drops = r.alerts.filter(a => a.kind === 'drop').map(a => a.text).join(' | ');
  for (const h of ['Centennial', 'Citra', 'Mosaic']) assert.match(drops, new RegExp(h), `brewzilla-3 ${kind}: no drop alert for ${h}`);
  console.log(`brewzilla-3 ${kind}: brew day ran in ${r.secs.toFixed(1)} s through ${r.seen.length} steps, ${r.asked.length} pop-ups`);
}
console.log('samples tests passed');
process.exit(0);

// the 3 Vessel sample and the default Schema carry the same Schema version, set by OakBarn Brewery
{
  const meta = JSON.parse(fs.readFileSync(new URL('../samples/configs/three-vessel-one-pump/sample.json', import.meta.url), 'utf8'));
  const def = JSON.parse(fs.readFileSync(new URL('../config/brewery.json', import.meta.url), 'utf8'));
  assert.match(meta.version, /^Three_Vessel_Brewery_\d{8}T\d{4}$/);
  assert.equal(def.schema.version, meta.version);
}
