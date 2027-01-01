// No Boil matched to OakBarn Brewery's No Boil Steps (2027-01-01, typos fixed: "start by bringing 3 qts of water above 140 ℉ (60 ℃)";
// "place any liquid Malt Container in a Hot water bath"; "Add any sugar {RECIPE}"; "Let cool to 130 ℉ (55 ℃)"; "Add sanitized water to
// bring to full volume"; "Shake the Fermenter"; "Wash your hands"; "sanitized scissors"; "sanitized water or vodka"): the Recipe values,
// the lines added to every sample Brew Day, a Brain's Brew Day caught up once, and a No Boil Brew Day to the end in the Simulator
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { recipeFieldValues, noBoilWaterBoiled, noBoilSanitize, noBoilMixC, recipeSugarsText, hasLiquidExtract } from '../public/recipecalc.js';
import { HopAlerts } from '../lib/recipe.js';
import { noBoilFlowText, NO_BOIL_STEP_FIXES } from '../lib/noboilflow.js';
import { catchUpFlow } from '../lib/flowcatchup.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- the Recipe values
assert.deepEqual(['now', 'ahead', 'ro', 'bottled', 'tap', 'own'].map(w => noBoilWaterBoiled({ noBoilWater: w })), [true, false, false, false, true, false], 'tap water is boiled too (Campden only for chlorine and chloramines)');
assert.equal(recipeFieldValues({ noBoil: true, noBoilWater: 'tap' }, { units: 'US' }).skn_rcp_No_Boil_Water_Boil, true);
{ const r = { noBoil: true, pitchTempC: 20, ingredients: { fermentables: [{ name: 'Kit', kg: 1.7, type: 'extract' }, { name: 'Dextrose', kg: 1, type: 'sugar' }] } };
  assert.equal(noBoilMixC(r), 60, 'no Heat to: 60 °C (140 °F)'); assert.equal(noBoilMixC({ interview: { extractAddTempC: 65 } }), 65, 'the Interview\'s Heat to');
  const us = recipeFieldValues(r, { units: 'US' }), si = recipeFieldValues(r, { units: 'Metric' });
  assert.equal(us.skn_rcp_Mix_Temp, 140); assert.equal(si.skn_rcp_Mix_Temp, 60); assert.equal(us.skn_rcp_Pour_Temp, 130, 'his 130 °F'); assert.equal(si.skn_rcp_Pour_Temp, 55);
  assert.equal(si.skn_rcp_Sugars, '1 kg Dextrose'); assert.equal(si.skn_rcp_Extract_Liquid, true); assert.equal(si.skn_rcp_Prefill_Volume, 0);
  assert.equal(recipeSugarsText({}, {}), '', 'no sugar: empty'); assert.equal(hasLiquidExtract({ ingredients: { fermentables: [{ type: 'dry extract' }] } }), false, 'dry malt only');
  assert.equal(recipeFieldValues({ ...r, interview: { prefillL: 10 } }, { units: 'Metric' }).skn_rcp_Prefill_Volume, 10);
  const s = noBoilSanitize(r); for (const w of ['scissors', 'thermometer', 'yeast pack', 'Wash your hands', 'siphon']) assert.ok(s.includes(w), `sanitize list: ${w}`); }

// ---- every sample Brew Day has the lines; the Brew Day shipped before gets them once
const THREE = ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'sample_schemas/three-vessel-two-pump/processes/BrewDay_Flow.txt'];
const AIO = ['all-in-one', 'brewzilla-3', 'brewzilla-4', 'digiboil-biab'].map(id => `sample_schemas/${id}/processes/BrewDay_Flow.txt`);
for (const f of [...THREE, ...AIO]) { const t = read(f);
  assert.deepEqual(noBoilFlowText(t).done, [], `${f}: has them all`);
  for (const w of ['skn_rcp_Mix_Temp', 'skn_rcp_Pour_Temp', 'skn_rcp_Sugars', 'skn_rcp_Extract_Liquid', 'Top off the fermentor', 'sanitized scissors', 'sanitized water or vodka', 'shake the fermentor', 'The top off water must be sanitized too']) assert.ok(t.includes(w), `${f}: ${w}`); }
assert.equal(NO_BOIL_STEP_FIXES.length, 20);
{ let was = null; try { was = execSync('git show HEAD~0:processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (was && !was.includes('skn_rcp_Mix_Temp')) {
    let out = null; catchUpFlow({ exists: () => true, read: () => was, write: (_, x) => { out = x; } });
    assert.equal(out, read('processes/BrewDay_Flow.txt'), 'becomes the sample');
    let again = 0; catchUpFlow({ exists: () => true, read: () => out, write: () => { again++; } }); assert.equal(again, 0, 'once only'); } }
// a line the brewer changed there is left alone (his own airlock words get no Skynet line)
{ const t = read('processes/BrewDay_Flow.txt').replace(/\/\/No Boil mixing \(OakBarn Brewery, 2027-01-01\): the airlock filled\nif skn_rcp_No_Boil == true\n\tvSMsg = "Fill the sanitized airlock with sanitized water or vodka. " \+ vSMsg\nendif\n/, '')
    .replace('vSMsg = "Put the airlock (or a blow off tube) on the fermentor and set it', 'vSMsg = "My own airlock words, and set it');
  assert.ok(!t.includes('"Fill the sanitized airlock') && !noBoilFlowText(t).text.includes('"Fill the sanitized airlock'), 'changed: left alone'); }

function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bnb'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
async function brewDay(id, water) {
  const { store, engine, hw } = scratch();
  loadSample([path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')], id, { store, engine, hw });
  const control = new Control(store); control.start();
  const hops = new HopAlerts({ store, send: () => { }, recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const prints = [], asks = []; engine.on('print', p => prints.push(String(p.text)));
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}), units: 'Metric' };
  store.config.recipe = { name: 'Can Kit Lager', level: 1, boilTime: 0, noBoil: true, noBoilWater: water, noBoilSanitizer: 'hot', waterBoilMin: 0.05, waterCoolTempC: 20, pitchTempC: 20, interview: { extractAddTempC: 60 },
    volumes: { batchLiters: 20, boilLiters: 20 }, ingredients: { fermentables: [{ name: 'Kit', kg: 1.7, type: 'extract' }, { name: 'Dextrose', kg: 1, type: 'sugar' }], yeasts: [], miscs: [], hops: [] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const seen = [], texts = [];
  const brewer = setInterval(() => {
    const st = store.getProp('gV_Brew_Status', 'value'); if (!seen.includes(st)) seen.push(st);
    for (const w of ['wgt_TXT_Step~Text~Top_BH', 'wgt_TXT_Step~text_BH']) { let x; try { x = String(store.getProp(w, 'value') ?? ''); } catch { x = ''; } if (x && texts.at(-1) !== x) texts.push(x); }
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { asks.push(String(v.label ?? '')); if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
  }, 120);
  { const orig = engine._ask.bind(engine); engine._ask = (inst, text, ...x) => { asks.push(String(text)); return orig(inst, text, ...x); }; }
  engine.start('BrewDay_Flow', 'user');
  const t0 = Date.now();
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(`${id}: ${s.error}`);
    if (Date.now() - t0 > 150000) throw new Error(`${id} ${water}: stuck at status ${store.getProp('gV_Brew_Status', 'value')} (${seen})`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
  return { seen, prints, asks, texts };
}
for (const id of ['three-vessel-one-pump', 'brewzilla-3']) {
  for (const water of ['now', 'ro', 'tap']) {
    const b = await brewDay(id, water), all = b.texts.join(' | ');
    assert.ok(b.prints.some(p => /^No Boil: the mixing water at 60 °C/.test(p)), `${id} ${water}: the mixing water step (${b.prints})`);
    for (const st of [344, 600, 612]) assert.ok(b.seen.includes(st), `${id} ${water}: reaches ${st} (${b.seen})`);
    assert.equal(b.asks.some(a => /The top off water must be sanitized too: boil all the water you will use plus ½ gallon \(2 L\)/.test(a)), water !== 'ro', `${id} ${water}: top off water boiled too, only when Skynet boils`);
    assert.equal(b.asks.some(a => /Campden tablet into the tap water for the chlorine and chloramines[\s\S]*Press Done when the tablet is stirred in/.test(a)), water === 'tap', `${id} ${water}: the Campden tablet first, only on tap water`);
    if (water !== 'ro') assert.ok(b.prints.some(p => /cooled to the mixing temperature/.test(p)) && !b.prints.some(p => /water boiled and cooled$/.test(p)), `${id}: boiled, cooled only to 60 (${b.prints})`);
        assert.ok(/the kit and the sugar \(1 kg Dextrose\)/.test(all), `${id} ${water}: the sugar with the kit`);
    assert.ok(b.asks.some(a => /^Top off the fermentor with the rest of the sanitized water, to 20 /.test(a)), `${id} ${water}: top off (${b.asks.join(' | ').slice(0, 400)})`);
    assert.ok(/sanitized scissors/.test(all) && /sanitized water or vodka/.test(all), `${id} ${water}: pitch and airlock words`);
    console.log(`${id} No Boil steps (${water}): statuses ${b.seen.filter(s => s >= 100 && s < 999).join(' ')}`);
  }
}
console.log('no boil steps ok');
process.exit(0);
