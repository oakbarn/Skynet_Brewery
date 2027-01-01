// No Boil water and sanitizer (Rule 17.33; OakBarn Brewery, 2026-12-30, typos fixed: "It would be Branches in the Sanitize step. It could
// be boil the water and cool it, use RO Water. Use hot water to sanitize the Pot, other methods of sanitation ... we will tell the user to
// choose a method in the Pre Brew or make his own. And what kind of water also in the PreBrew. The steps would be in the sanitize
// regardless"): the picks, their words, the Recipe values, the Templates, the sample Brew Days and a Brain's Brew Day caught up once
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { NO_BOIL_WATER, NO_BOIL_SANITIZER, noBoilWaterText, noBoilSanitizerText, noBoilWaterMin, noBoilCoolC, noBoilSanitize, recipeFieldValues } from '../public/recipecalc.js';
import { interviewRecipe } from '../public/recipeinterview.js';
import { cleanRecipe, HopAlerts } from '../lib/recipe.js';
import { noBoilFlowText, NO_BOIL_FIXES } from '../lib/noboilflow.js';
import { catchUpFlow } from '../lib/flowcatchup.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- the picks and their words
assert.deepEqual(NO_BOIL_WATER.map(x => x[0]), ['now', 'ahead', 'ro', 'bottled', 'tap', 'own']);
assert.deepEqual(NO_BOIL_SANITIZER.map(x => x[0]), ['norinse', 'iodophor', 'hot', 'own']);
const nb = (o = {}) => ({ noBoil: true, pitchTempC: 20, ...o });
assert.match(noBoilWaterText(nb()), /boils the water/, 'none picked: boil and cool it now');
assert.match(noBoilWaterText(nb({ noBoilWater: 'ro' })), /RO or distilled/);
assert.equal(noBoilWaterText(nb({ noBoilWater: 'own', noBoilWaterText: 'Spring water from the well.' })), 'Spring water from the well.', 'the brewer\'s own words');
assert.match(noBoilSanitizerText(nb({ noBoilSanitizer: 'hot' })), /170 °F \(77 °C\)/);
assert.match(noBoilSanitize(nb({ noBoilSanitizer: 'iodophor' })), /^No Boil: nothing is boiled, so sanitize everything[\s\S]*iodophor[\s\S]*Press Done when it is all sanitized\.$/, 'the Sanitize step branches on the sanitizer');
assert.equal(noBoilWaterMin(nb()), 10, 'no minutes: 10'); assert.equal(noBoilWaterMin(nb({ interview: { waterBoilMinutes: 15 } })), 15, 'the Interview\'s answer');
assert.equal(noBoilWaterMin(nb({ waterBoilMin: 5, interview: { waterBoilMinutes: 15 } })), 5, 'the Recipe box first');
assert.equal(noBoilCoolC(nb()), 20, 'cooled to the Pitch At'); assert.equal(noBoilCoolC(nb({ waterCoolTempC: 18 })), 18);
{ const v = recipeFieldValues(nb({ noBoilWater: 'tap', noBoilSanitizer: 'norinse', waterBoilMin: 12, waterCoolTempC: 20 }), { units: 'US' });
  assert.equal(v.skn_rcp_No_Boil_Water, 'tap'); assert.match(v.skn_rcp_No_Boil_Water_Text, /Campden/); assert.equal(v.skn_rcp_No_Boil_Sanitizer, 'norinse');
  assert.equal(v.skn_rcp_Water_Boil_Minutes, 12); assert.equal(v.skn_rcp_Water_Cool_Temp, 68, 'in the brewer\'s units'); }
// kept on the Recipe only when set (an old Recipe is unchanged)
{ const c = cleanRecipe({ noBoil: true, noBoilWater: 'bottled', noBoilSanitizer: 'x', noBoilSanitizerText: 'Mine', waterBoilMin: 7, waterCoolTempC: 19 });
  assert.equal(c.noBoilWater, 'bottled'); assert.equal(c.noBoilSanitizer, 'norinse', 'an unknown pick: the first'); assert.equal(c.noBoilSanitizerText, 'Mine'); assert.equal(c.waterBoilMin, 7); assert.equal(c.waterCoolTempC, 19);
  assert.ok(!('noBoilWater' in cleanRecipe({})) && !('waterBoilMin' in cleanRecipe({}))); }
// the Recipe Interview at Pre Brew: 0 minutes of boil = No Boil, with its picks; the minutes only when boiled now
{ const a = { brewType: 'kit', E2_kind: 'can', kitUnits: 'metric', boilMin: 0, nbWater: 'ro', nbSanitizer: 'own', nbSanitizerText: 'Oven for the jars', waterBoilMin: 9 };
  const r = interviewRecipe(a, { metric: true });
  assert.equal(r.noBoil, true); assert.equal(r.noBoilWater, 'ro'); assert.equal(r.noBoilSanitizer, 'own'); assert.equal(r.noBoilSanitizerText, 'Oven for the jars');
  assert.ok(!('waterBoilMin' in r), 'RO water: no boil minutes');
  const r2 = interviewRecipe({ ...a, nbWater: 'now' }, { metric: true }); assert.equal(r2.waterBoilMin, 9, 'boiled now: its minutes');
  assert.ok(!interviewRecipe({ ...a, boilMin: 60 }, { metric: true }).noBoil, 'a boil: not No Boil'); }
// the Recipe tab shows the picks with No Boil ticked
const app = read('public/app.js');
for (const w of ["rcBox('g', 'No Boil Water'", "rcBox('g', 'No Boil Sanitizer'", "...(['now', 'tap'].includes(noBoilWater(rc)) ? [rcBox('g', 'Boil the water'"]) assert.ok(app.includes(w), w);

// ---- the Templates: the water branches in the Sanitize step, boiled for the Recipe's minutes, cooled to its temperature
for (const f of ['Skynet_Heat_Strike', 'Skynet_Heat_Strike_1_Vessel', 'Skynet_Heat_Strike_2_Vessel']) { const t = read(`templates/process/Heat_Strike/${f}.txt`);
  assert.ok(t.includes('step "Sanitize: the water"\n  // tap water with a Campden tablet') && t.includes('  if skn_rcp_No_Boil_Water_Boil == false\n    ask skn_rcp_No_Boil_Water_Text'), f);
  assert.ok(t.includes('  if skn_rcp_No_Boil_Water == "tap"\n    ask skn_rcp_No_Boil_Water_Text + " Press Done when the tablet is stirred in."'), `${f}: the Campden tablet first, then the boil`);
  assert.ok(t.includes('sleep skn_rcp_Water_Boil_Minutes * 60000') && !t.includes('boil for 10 minutes'), `${f}: the Recipe's minutes`);
  assert.ok(t.includes('skn_rcp_Water_Cool_Temp'), f); }

// ---- the sample Brew Days have the No Boil way; a Brain's Brew Day as shipped before gets it once
const THREE = ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'sample_schemas/three-vessel-two-pump/processes/BrewDay_Flow.txt'];
const AIO = ['all-in-one', 'brewzilla-3', 'brewzilla-4', 'digiboil-biab'].map(id => `sample_schemas/${id}/processes/BrewDay_Flow.txt`);
for (const f of [...THREE, ...AIO]) { const t = read(f).replace(/\r\n/g, '\n');
  assert.deepEqual(noBoilFlowText(t).done, [], `${f}: has it`); assert.ok(t.includes('if skn_rcp_No_Boil == true\n\tgoto "No_Boil"\nendif\n') && t.includes('\n[No_Boil]\n'), f); }
{ let was = null; try { was = execSync('git show HEAD:processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (was && !was.includes('goto "No_Boil"')) {
    let out = null; catchUpFlow({ exists: () => true, read: () => was, write: (_, x) => { out = x; } });
    assert.equal(out, read('processes/BrewDay_Flow.txt'), 'becomes the sample');
    let again = 0; catchUpFlow({ exists: () => true, read: () => out, write: () => { again++; } }); assert.equal(again, 0, 'once only'); } }
assert.ok(NO_BOIL_FIXES.every(f => f.mark && f.old && f.now));

// ---- a No Boil Brew Day to the end in the Simulator: the Sanitize step, the water, the kit, the fermentor; no strike, mash, boil or chill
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
  store.config.recipe = { name: 'Can Kit Lager', level: 1, boilTime: 0, noBoil: true, noBoilWater: water, noBoilSanitizer: 'hot', waterBoilMin: 0.05, waterCoolTempC: 60, pitchTempC: 20,
    volumes: { batchLiters: 20, boilLiters: 20 }, ingredients: { fermentables: [{ name: 'Kit', kg: 1.7, type: 'extract' }], yeasts: [], miscs: [], hops: [] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const seen = [];
  const brewer = setInterval(() => {
    const st = store.getProp('gV_Brew_Status', 'value'); if (!seen.includes(st)) seen.push(st);
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
    for (const v of engine.valveAsks.values()) if (v.ask && !v.done) { asks.push(String(v.label ?? '')); if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
  }, 120);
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
  return { seen, prints, asks };
}
for (const id of ['three-vessel-one-pump', 'brewzilla-3']) {
  for (const water of ['now', 'ro']) {
    const b = await brewDay(id, water);
    assert.ok(b.asks.some(a => /^No Boil: nothing is boiled, so sanitize everything[\s\S]*170 °F/.test(a)), `${id}: the Sanitize step with the hot water words (${b.asks.join(' | ').slice(0, 300)})`);
    for (const st of [344, 600, 612]) assert.ok(b.seen.includes(st), `${id} ${water}: reaches ${st} (${b.seen})`);
    for (const st of [104, 150, 400, 480, 500]) assert.ok(!b.seen.includes(st), `${id} ${water}: never ${st} (${b.seen})`);
    if (water === 'now') assert.ok(b.prints.some(p => /No Boil: water boiled and cooled/.test(p)), `${id}: the water boiled for the Recipe's minutes`);
    else assert.ok(b.asks.some(a => /RO or distilled/.test(a)) || !id.startsWith('three'), `${id}: the RO words`);
    console.log(`${id} No Boil (${water}): brew day to the end, statuses ${b.seen.filter(s => s >= 100 && s < 999).join(' ')}`);
  }
}
console.log('no boil ok');
process.exit(0);
