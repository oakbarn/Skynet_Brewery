// New Brew Day (Rule 16.16): node --no-warnings test/newbrewday.test.js
// OakBarn Brewery, 2026-12-12: "Need a method to restart a fresh brew day", "also change recipe".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { PROCESS_WORDS } from '../public/names.js';
import { COMMANDS } from '../public/colorize.js';
import { SKYNET_SPECIAL, commandText } from '../public/procinsert.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// the command
assert.ok(compile('pick_recipe').stmts.some(s => s.op === 'pickrecipe'), 'pick_recipe is a command');
assert.match(compile('pick_recipe now').errors[0]?.msg ?? '', /takes nothing after it/);
assert.ok(KEYWORDS.has('pick_recipe') && PROCESS_WORDS.has('pick_recipe') && COMMANDS.includes('pick_recipe'), 'a reserved word, colored');
assert.ok(SKYNET_SPECIAL.includes('pick_recipe') && commandText('pick_recipe') === 'pick_recipe', 'Skynet Special, a whole line');

// the 3 Vessel 1 Pump sample: a New Brew Day button beside Start Brew Day and Stop (all off)
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nbd'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }); const hw = new Hardware(store);
engine.onRecipe = () => '';      // the hop alerts (server.js): nothing to do here
loadSample(path.join(ROOT, 'samples', 'configs'), 'three-vessel-one-pump', { store, engine, hw }); hw.stop();
const els = store.config.elements, btn = els.find(e => e.name === 'wgt_PSW_New~Brew~Day_BH');
assert.ok(btn && btn.process === 'BrewDay_New' && btn.workspace === 'Brew House' && !btn.hideRunning, 'the New Brew Day button');
const row = ['wgt_PSW_Start~Brew~Day_BH', 'wgt_PSW_Stop~all~off_BH', 'wgt_PSW_New~Brew~Day_BH'].map(n => els.find(e => e.name === n));
for (let i = 1; i < row.length; i++) assert.ok(row[i].x >= row[i - 1].x + row[i - 1].w && row[i].y === row[0].y, 'one row, no overlap');
assert.deepEqual(engine.check(engine.read('BrewDay_New')).errors, [], 'BrewDay_New checks clean');
assert.match(engine.read('BrewDay_New'), /^pick_recipe$/m, 'it asks for the Recipe first');

const wait = ms => new Promise(r => setTimeout(r, ms));
let asks = []; engine.on('valves', l => { asks = l; });
const out = []; engine.on('print', p => out.push(String(p.text)));
const running = n => engine.running.has(n) && !engine.running.get(n).stopFlag;

// a brew day under way, with last brew day's numbers on the Reporting Tab
store.config.recipe = { name: 'Pale Ale 2026:12:11', volumes: { batchLiters: 10 }, ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [] } };
store.setProp('wgt_VAL_Strike~volume_RE', 'value', 20, 'ui');
store.setProp('wgt_ALM_Warning_BH', 'active', true, 'ui');
engine.start('BrewDay_Flow'); await wait(400);
assert.ok(running('BrewDay_Flow'));
store.setProp('gblV_Brew_Status', 'value', 101, 'ui'); await wait(400);      // past the Recipe step

// ✕ (stop) on the pop-up: nothing changes, the brew day goes on
engine.start('BrewDay_New'); await wait(300);
let a = asks.find(x => x.recipe && x.process === 'BrewDay_New');
assert.ok(a && a.pick === 'Pale Ale 2026:12:11' && a.label === 'New Brew Day', 'the New Brew Day pop-up, the Recipe now open first');
engine.stop('BrewDay_New'); await wait(300);
assert.ok(!asks.some(x => x.recipe), 'the pop-up is gone');
assert.ok(running('BrewDay_Flow') && store.getProp('wgt_VAL_Strike~volume_RE', 'value') === 20, 'nothing changed');

// Keep: everything off, cleared, and the Brew Day starts again at step 1 with the same Recipe
engine.start('BrewDay_New'); await wait(300);
a = asks.find(x => x.recipe && x.process === 'BrewDay_New');
engine.confirmValve(a.name); await wait(1500);
assert.ok(out.some(t => /Recipe for the Brew Day: Pale Ale 2026:12:11 \(kept\)/.test(t)));
assert.equal(store.getProp('wgt_VAL_Strike~volume_RE', 'value'), null, 'Reporting values cleared');
assert.equal(!!store.getProp('wgt_ALM_Warning_BH', 'active'), false, 'alarms off');
assert.ok(running('BrewDay_Flow'), 'the Brew Day runs again');
assert.equal(store.getProp('gblV_Brew_Status', 'value'), 100, 'from step 1 (Brew Status 100: the Recipe step)');
assert.equal(store.config.recipe.name, 'Pale Ale 2026:12:11', 'the Recipe kept');

// another Recipe: one that comes in (opened, IMPORTed or saved) is the new Brew Day's Recipe
engine.start('BrewDay_New'); await wait(300);
assert.ok(asks.some(x => x.recipe && x.process === 'BrewDay_New'));
store.config.recipe = { name: 'Stout 2026:12:12', volumes: { batchLiters: 10 }, ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [] } }; engine.recipeIn(); await wait(1500);
assert.ok(out.some(t => /Recipe for the Brew Day: Stout 2026:12:12$/.test(t)));
assert.ok(running('BrewDay_Flow') && store.getProp('gblV_Brew_Status', 'value') === 100, 'started again with the other Recipe');

// no Recipe loaded: it is No Recipe Found
engine.stopAll(); await wait(300);
delete store.config.recipe;
engine.write('P', 'pick_recipe\nprint "after"\n'); engine.start('P'); await wait(300);
a = asks.find(x => x.recipe && x.process === 'P');
assert.ok(a && !a.pick, 'No Recipe Found');
store.config.recipe = { name: 'IPA' }; engine.recipeIn(); await wait(300);
assert.ok(out.includes('after'));
// Done by voice never answers it
engine.start('P'); await wait(300);
assert.match(engine.pressDone(), /no pop-up with a Done button/);
engine.stopAll(); await wait(200);
console.log('New Brew Day tests passed');
process.exit(0);
