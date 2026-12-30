// Low Oxygen brewing (Rule 17.34; OakBarn Brewery, 2026-12-29: "If some use it, we will offer it as a choice"; on BIAB and All in One too,
// never Extract or No Boil) and new Recipes starting on the Setup Interview's Sparge Method and Low Oxygen tick
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { lowOxygenOffered, isLowOxygen, newUserRecipe, recipeFieldValues } from '../public/recipecalc.js';
import { cleanRecipe, HopAlerts } from '../lib/recipe.js';
import { lowOxygenFlowText, LOW_OXYGEN_SECTIONS } from '../lib/lowoxygenflow.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- a choice on mash Recipes only
assert.ok(lowOxygenOffered({ level: 4 }) && lowOxygenOffered({ level: 5 }), 'All Grain, BIAB, All in One');
assert.ok(!lowOxygenOffered({ level: 2 }) && !lowOxygenOffered({ level: 3 }), 'never Extract or Partial Grain');
assert.ok(!lowOxygenOffered({ level: 4, noBoil: true }), 'never No Boil');
assert.equal(isLowOxygen({ level: 4, lowOxygen: true }), true); assert.equal(isLowOxygen({ level: 2, lowOxygen: true }), false, 'ticked on an Extract: not used');
assert.equal(recipeFieldValues({ level: 4, lowOxygen: true, volumes: {}, ingredients: {} }, { units: 'Metric' }).skn_rcp_Low_Oxygen, true);
assert.equal(cleanRecipe({ lowOxygen: true }).lowOxygen, true); assert.ok(!('lowOxygen' in cleanRecipe({})), 'kept only when ticked');
// ---- a new Recipe starts on the Setup Interview's picks
assert.equal(newUserRecipe({ spargeMethod: 'fly' }).spargeType, 'fly'); assert.equal(newUserRecipe({ spargeMethod: 'none' }).spargeType, 'none');
assert.equal(newUserRecipe({}).spargeType, 'batch', 'none picked: Batch as before'); assert.equal(newUserRecipe({ spargeMethod: 'x' }).spargeType, 'batch');
assert.equal(newUserRecipe({ lowOxygen: true }).lowOxygen, true); assert.ok(!('lowOxygen' in newUserRecipe({})));
assert.ok(read('public/app.js').includes("...(lowOxygenOffered(rc) ? [rcBox('g', 'Low Oxygen'"), 'the Recipe tab tick, only where it is offered');

// ---- the sample Brew Days have the words; a Brain's Brew Day gets them once
const THREE = ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'sample_schemas/three-vessel-two-pump/processes/BrewDay_Flow.txt'];
const AIO = ['all-in-one', 'brewzilla-3', 'brewzilla-4', 'digiboil-biab'].map(id => `sample_schemas/${id}/processes/BrewDay_Flow.txt`);
for (const [files, kind] of [[THREE, 'three'], [AIO, 'aio']]) for (const f of files) { const t = read(f).replace(/\r\n/g, '\n');
  assert.deepEqual(lowOxygenFlowText(t).done, [], `${f}: has them`);
  assert.equal(t.split('//Low Oxygen (Rule 17.34)').length - 1, Object.keys(LOW_OXYGEN_SECTIONS[kind].sections).length, `${f}: each section once`);
  let was = null; try { was = execSync(`git show HEAD:${f}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (was && !was.includes('//Low Oxygen (Rule 17.34)')) { const x = lowOxygenFlowText(was.replace(/\r\n/g, '\n')); assert.equal(x.text, t, `${f}: the old one becomes the sample`); } }
assert.ok(read('lib/flowcatchup.js').includes('lowOxygenFlowText(text)'), 'catchUpFlow gives them to a Brain\'s Brew Day');

// ---- a Low Oxygen Brew Day to the end in the Simulator: the words show; without the tick they do not
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'blo'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
async function brewDay(id, lowOxygen) {
  const { store, engine, hw } = scratch();
  loadSample([path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')], id, { store, engine, hw });
  const control = new Control(store); control.start();
  const hops = new HopAlerts({ store, send: () => { }, recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}), units: 'Metric', pushL: 0 };
  store.config.recipe = { name: 'LODO Pils', level: 4, boilTime: 6, spargeType: 'batch', ...(lowOxygen ? { lowOxygen: true } : {}), strikeLiters: 30, strikeTempC: 72, spargeLiters: 10, spargeTempC: 76, pitchTempC: 20,
    volumes: { batchLiters: 20, boilLiters: 26 }, mash: { steps: [{ name: 'Saccharification', tempC: 66, min: 2 }], mashOutC: 76 }, ingredients: { fermentables: [{ name: 'Pils', kg: 4, type: 'grain' }], yeasts: [], miscs: [], hops: [] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const texts = new Set();
  const brewer = setInterval(() => {
    for (const w of ['wgt_TXT_Step~Text~Top_BH', 'wgt_TXT_Step~text_BH']) { let v = null; try { v = store.getProp(w, 'value'); } catch { } if (v) texts.add(String(v)); }
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
  }, 60);
  engine.start('BrewDay_Flow', 'user');
  const t0 = Date.now();
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(`${id}: ${s.error}`);
    if (Date.now() - t0 > 150000) throw new Error(`${id}: stuck at status ${store.getProp('gV_Brew_Status', 'value')}`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
  return [...texts];
}
for (const id of ['three-vessel-one-pump', 'brewzilla-3']) {
  const lo = await brewDay(id, true), plain = await brewDay(id, false);
  assert.ok(lo.some(t => /Low Oxygen: (underlet|stir slowly)/.test(t)), `${id}: the Low Oxygen dough-in words (${lo.filter(t => /ough|grain/i.test(t)).join(' | ')})`);
  assert.ok(!plain.some(t => /Low Oxygen/.test(t)), `${id}: not ticked, no Low Oxygen words`);
  console.log(`${id}: Low Oxygen brew day to the end with its words`);
}
console.log('low oxygen ok');
process.exit(0);
