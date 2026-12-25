// One Brew Day for every All in One and BIAB vessel (OakBarn Brewery, 2026-12-24: "get the All in One and BIAB processes corrected as they will
// be very similar. Create a Brewzilla Gen 4 with Rapt and then and All in One"; Rules 1.18, 5.52): the four samples run the same BrewDay_Flow,
// each to the end in the Simulator, in °F and in °C. The words, switches, pump, outlets and grain holder come from the vessel's own settings,
// and no other make's name shows up.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
import { HopAlerts } from '../lib/recipe.js';
import { panelOf, roleVessel } from '../public/vesselroles.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = [path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')];
const IDS = ['brewzilla-3', 'brewzilla-4', 'all-in-one', 'digiboil-biab'];
const flowOf = id => fs.readFileSync(path.join(ROOT, 'sample_schemas', id, 'processes', 'BrewDay_Flow.txt'), 'utf8');
for (const id of IDS.slice(1)) for (const p of ['BrewDay_Flow', 'BrewDay_Stop']) assert.equal(fs.readFileSync(path.join(ROOT, 'sample_schemas', id, 'processes', p + '.txt'), 'utf8'), fs.readFileSync(path.join(ROOT, 'sample_schemas', 'brewzilla-3', 'processes', p + '.txt'), 'utf8'), `${id}: the same ${p} as every All in One`);
assert.ok(!/Brewzilla/i.test(flowOf('brewzilla-3').split('\n').filter(l => !l.startsWith('//')).join('\n')), 'no make named in the Brew Day itself');

// where its temperature is read and set
const cfgOf = id => JSON.parse(fs.readFileSync(path.join(ROOT, 'sample_schemas', id, 'config.json'), 'utf8'));
const PANEL = { 'brewzilla-3': 'the Brewzilla screen', 'brewzilla-4': 'the RAPT App or the BrewZilla Gen 4 Control Panel', 'all-in-one': 'the All in One Control Panel', 'digiboil-biab': 'the DigiBoil screen' };
for (const id of IDS) { const c = cfgOf(id); assert.equal(panelOf(c, roleVessel(c, 'skn_Mash~Tun_1')), PANEL[id], id); }
assert.equal(panelOf({ graphics: [], elements: [] }, { kind: 'vessel', vtype: 'All In One', aioController: 'separate' }), 'its temperature controller');
assert.equal(panelOf({ graphics: [], elements: [] }, { kind: 'vessel', vtype: 'Brew Kettle', label: 'Pot' }), 'your thermometer', 'a plain pot: nothing to read it on');

function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bpa'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
async function brewDay(id, tweak) {
  const { store, engine, hw } = scratch();
  loadSample(DIRS, id, { store, engine, hw });
  const control = new Control(store); control.start();
  const alerts = [], hops = new HopAlerts({ store, send: a => alerts.push(a), recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const prints = []; engine.on('print', p => prints.push(String(p.text)));
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  tweak(store);
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  const seen = [], words = [], asked = [];
  const brewer = setInterval(() => {
    const st = store.getProp('gV_Brew_Status', 'value'); if (!seen.includes(st)) seen.push(st);
    for (const w of [store.getProp('wgt_TXT_Step~text_BH', 'value'), store.getProp('wgt_TXT_Advance~label_BH', 'value'), store.getProp('wgt_TMR_Step~timer_BH', 'label')]) if (w && !words.includes(w)) words.push(String(w));
    if (store.getProp('wgt_SW_Advance_BH', 'visibility') === 'visible' && !store.getProp('wgt_SW_Advance_BH', 'state')) store.setProp('wgt_SW_Advance_BH', 'state', true, 'ui');
    for (const a of ['wgt_ALM~SB_Step~alarm_BH', 'wgt_ALM~SB_Warning_BH']) if (store.getProp(a, 'active')) store.setProp(a, 'active', false, 'ui');
    for (const v of engine.valveAsks.values()) if (!v.ask && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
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
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer); seen.push(999);
  return { seen, words, asked, prints, secs: (Date.now() - t0) / 1000 };
}
const hop = (name, use, time) => ({ name, kg: 0.028, alpha: 8, use, time });
const recipe = units => store => {
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}), units };
  store.config.recipe = { name: 'Sample Pale Ale', boilTime: 12, strikeTempC: 72, spargeTempC: 76, pitchTempC: 20,
    mash: { steps: [{ name: 'Saccharification', tempC: 66, min: 2 }, { name: 'Dextrin', tempC: 72, min: 2 }], mashOutC: 76 },
    ingredients: { fermentables: [], yeasts: [], miscs: [], hops: [hop('Cascade', 'first wort', 0), hop('Centennial', 'boil', 12), hop('Citra', 'boil', 6)] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
};
const OTHERS = { 'brewzilla-3': /BrewZilla Gen 4|All in One|DigiBoil|RAPT/, 'brewzilla-4': /Brewzilla 65|Brewzilla screen|All in One|DigiBoil|Heater \d switch/, 'all-in-one': /Brewzilla|BrewZilla|DigiBoil|RAPT/, 'digiboil-biab': /Brewzilla|BrewZilla|All in One|RAPT/ };
for (const id of IDS) for (const units of ['US', 'Metric']) {
  const r = await brewDay(id, recipe(units)), all = [...r.asked, ...r.words].join('\n'), deg = units === 'US' ? '°F' : '°C';
  for (const st of [100, 120, 150, 230, 300, 400, 500, 600, 612, 999]) assert.ok(r.seen.includes(st), `${id} ${units}: never reached step ${st} (${r.seen})`);
  assert.ok(!OTHERS[id].test(all), `${id} ${units}: another make's name: ${all.match(OTHERS[id])?.[0]}`);
  assert.ok(r.words.some(w => w.includes(`Click when ${PANEL[id]} shows it.`)), `${id} ${units}: where to read it (${r.words.join(' | ')})`);
  assert.ok(r.asked.some(a => a.includes(deg)) && !r.asked.some(a => /\d °[CF]/.test(a) && !a.includes(deg) && !/goes back to °C/.test(a) && id !== 'brewzilla-3'), `${id} ${units}: set points in ${deg} (${r.asked})`);
  if (id === 'brewzilla-3') {
    assert.ok(r.asked.some(a => /Heater 1 switch \(500 W\) ON/.test(a)), `${id}: all three switches to heat (${r.asked})`);
    // the Mash: all but the biggest; the boil, once reached: the 2000 W switch alone (Rule 5.52)
    const i = r.asked.findIndex(a => /Heater 3 switch \(2000 W\) OFF/.test(a)), j = r.asked.findIndex(a => /Heater 1 switch \(500 W\) OFF/.test(a));
    assert.ok(i >= 0 && j > i, `${id}: Mash on 500 + 1000 W, then the boil on 2000 W alone (${r.asked})`);
    assert.ok(r.words.some(w => /Lift the malt pipe/.test(w)) && r.words.includes('Malt Pipe Out?'), `${id}: its malt pipe`);
  }
  if (id === 'brewzilla-4') {
    assert.ok(r.asked.some(a => /^Set the BrewZilla Gen 4 Target to .+, in the RAPT App or on its Control Panel/.test(a)), `${id}: RAPT App or Control Panel (${r.asked})`);
    assert.ok(r.asked.some(a => /^Turn the BrewZilla Gen 4 pump ON, in the RAPT App or with the Pump button/.test(a)), `${id}: its pump`);
  }
  if (id === 'all-in-one') {
    assert.ok(r.asked.some(a => /^Set the temperature on your All in One to [\d.]+ °[CF]\./.test(a)), `${id}: its own Control Panel (${r.asked})`);
    assert.ok(r.asked.some(a => /^Turn the pump on your All in One ON\./.test(a)), `${id}: its built in pump`);
    assert.ok(r.words.some(w => /Lift the grain basket/.test(w)), `${id}: its basket`);
  }
  if (id === 'digiboil-biab') {
    assert.ok(!r.asked.some(a => /pump/i.test(a)), `${id}: no pump, no pump step (${r.asked})`);
    assert.ok(r.prints.some(p => /DigiBoil has no pump: line \d+ skipped/.test(p)) && r.prints.some(p => /DigiBoil has no Pump out valve: line \d+ skipped/.test(p)), `${id}: skipped, in the log`);
    assert.ok(r.words.some(w => /^Lift and drain the BIAB bag/.test(w)) && r.words.includes('Bag Out?'), `${id}: the bag`);
    assert.ok(r.words.some(w => /The BIAB bag is in: lift it off the bottom, or stir/.test(w)), `${id}: lift or stir while it heats`);
    // its switches by their watts, never "Power switch" (that reads like the whole unit), and heat off turns every one that is on off
    if (units === 'US') {
      assert.ok(r.asked.includes('Turn the DigiBoil 1000 W switch ON.') && r.asked.includes('Turn the DigiBoil 500 W switch ON.'), `${id}: switches by watts (${r.asked})`);
      assert.ok(!r.asked.some(a => /Power switch|left switch|right switch/.test(a)), `${id}: no Power, left or right switch words (${r.asked})`);
      const last = r.asked.filter(a => / W switch /.test(a)).slice(-2);
      assert.deepEqual(last, ['Turn the DigiBoil 1000 W switch OFF.', 'Turn the DigiBoil 500 W switch OFF.'], `${id}: both off at the end (${r.asked})`);
    }
  }
  if (process.env.DUMP && units === process.env.DUMP) console.log(`---- ${id}\n` + r.asked.map(a => "ASK " + a).join("\n") + "\n" + r.words.map(w => "SAY " + w).join("\n"));
  console.log(`${id} ${units}: brew day ran in ${r.secs.toFixed(1)} s, ${r.asked.length} pop-ups`);
}
console.log('aiobrewday ok');
process.exit(0);
