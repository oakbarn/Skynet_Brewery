// Maximum Brew Length (Rule 17.25): node --no-warnings test/maxbrew.test.js
// OakBarn Brewery, 2026-12-03: "Add a field in the Equipment Profile for the Maximum Beer Length and give the warnings based on that";
// "You could put at the recipe level with an autoset of the Equipment Profile based on the brew length"; "Brewers know their equipment".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { fitBrewOn, maxBatchWarning, tabMaxBatchL } from '../lib/recipe.js';
import { KEY } from '../lib/keys.js';
import { EQUIP_FIELDS } from '../public/brewcalc.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.ok(EQUIP_FIELDS.some(f => f[0] === 'maxBatch' && f[1] === 'Maximum Brew Length' && f[4] === null), 'the field, empty to start');
assert.equal(tabMaxBatchL({ equip: { units: 'US', maxBatch: 10 } }).toFixed(2), '37.85');
assert.equal(tabMaxBatchL({ equip: { units: 'Metric', maxBatch: 40 } }), 40);
assert.equal(tabMaxBatchL({ equip: { units: 'US' } }), null, 'empty = no limit');

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mbl'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }); const hw = new Hardware(store);
loadSample(path.join(ROOT, 'samples', 'configs'), 'three-vessel-one-pump', { store, engine, hw }); hw.stop();
const c = store.config, bh = c.workspaces.find(w => w.name === 'Brew House');
bh.equip = { units: 'US', brewhouseEfficiency: 72, maxBatch: 10 };                       // the Brewzilla-sized brewery
c.workspaces.push({ name: 'Big Vessel', id: 'BV', width: 1920, height: 1040, [KEY]: 'kbigvessel1', equip: { units: 'US', brewhouseEfficiency: 65, maxBatch: 25 } });
c.workspaces.push({ name: 'No limit', id: 'NL', width: 1920, height: 1040, [KEY]: 'knolimit1', equip: { units: 'US', brewhouseEfficiency: 70 } });
const rc = (gal, brewOn) => ({ name: `Beer ${gal}`, volumes: { batchLiters: gal * 3.78541 }, ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [] }, ...(brewOn ? { brewOn } : {}) });
const tabOf = b => c.workspaces.find(w => w[KEY] === b?.[KEY])?.name ?? null;
// the autoset: the smallest Tab it fits
assert.equal(tabOf(fitBrewOn(c, rc(5))), 'Brew House');
assert.equal(tabOf(fitBrewOn(c, rc(10))), 'Brew House');
assert.equal(tabOf(fitBrewOn(c, rc(22))), 'Big Vessel');
assert.equal(fitBrewOn(c, rc(30)), null, 'none fits: Brew on starts as Rule 17.13 says');
// the one warning, in the Units
c.recipe = rc(22, { [KEY]: bh[KEY] });
assert.match(maxBatchWarning(c), /Beer 22 is a 22 gal batch, bigger than the Maximum Brew Length of Brew House, 10 gal\. Press Done to brew anyway/);
c.recipe = rc(22, { [KEY]: 'kbigvessel1' }); assert.equal(maxBatchWarning(c), null);
c.recipe = rc(40, { [KEY]: 'knolimit1' }); assert.equal(maxBatchWarning(c), null, 'no Maximum Brew Length, no warning');
c.brewDefaults = { ...(c.brewDefaults || {}), units: 'Metric' }; c.recipe = rc(22, { [KEY]: bh[KEY] });
assert.match(maxBatchWarning(c), /83\.3 L batch, .* Brew House, 37\.9 L\./);
// on Brew Day: ask_recipe shows it once, with Done, then goes on
fs.writeFileSync(path.join(d, 'scripts', 'T.txt'), '//T\nask_recipe\nprint "after"\n');
engine.start('T', 'user'); await new Promise(r => setTimeout(r, 500));
const asks = [...engine.valveAsks.values()].filter(v => v.ask);
assert.equal(asks.length, 1); assert.match(asks[0].label, /bigger than the Maximum Brew Length/);
asks[0].done = true; await new Promise(r => setTimeout(r, 400));
assert.equal(engine.list().find(x => x.name === 'T').state, 'stopped');
assert.ok(engine.console.some(x => x.text === 'after'), 'the Process went on after Done');
// fits: no pop-up
c.recipe = rc(5, { [KEY]: bh[KEY] });
engine.start('T', 'user'); await new Promise(r => setTimeout(r, 400));
assert.equal([...engine.valveAsks.values()].filter(v => v.ask).length, 0);
engine.stopAll(); clearTimeout(store._persistTimer);
console.log('maxbrew tests passed'); process.exit(0);
