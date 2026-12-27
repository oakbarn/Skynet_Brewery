// New Brew Day (Rule 16.16): node --no-warnings test/newbrewday.test.js
// OakBarn Brewery, 2026-12-12: "Need a method to restart a fresh brew day", "also change recipe".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';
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
store.setProp('wgt_ALM~SB_Warning_BH', 'active', true, 'ui');
engine.start('BrewDay_Flow'); await wait(400);
assert.ok(running('BrewDay_Flow'));
store.setProp('gV_Brew_Status', 'value', 101, 'ui'); await wait(400);      // past the Recipe step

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
assert.equal(!!store.getProp('wgt_ALM~SB_Warning_BH', 'active'), false, 'alarms off');
assert.ok(running('BrewDay_Flow'), 'the Brew Day runs again');
assert.equal(store.getProp('gV_Brew_Status', 'value'), 100, 'from step 1 (Brew Status 100: the Recipe step)');
assert.equal(store.config.recipe.name, 'Pale Ale 2026:12:11', 'the Recipe kept');

// another Recipe: one that comes in (opened, IMPORTed or saved) is the new Brew Day's Recipe
engine.start('BrewDay_New'); await wait(300);
assert.ok(asks.some(x => x.recipe && x.process === 'BrewDay_New'));
store.config.recipe = { name: 'Stout 2026:12:12', volumes: { batchLiters: 10 }, ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [] } }; engine.recipeIn(); await wait(1500);
assert.ok(out.some(t => /Recipe for the Brew Day: Stout 2026:12:12$/.test(t)));
assert.ok(running('BrewDay_Flow') && store.getProp('gV_Brew_Status', 'value') === 100, 'started again with the other Recipe');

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

// After an update (OakBarn Brewery, 2026-12-12: the Three Vessel Brewery he had loaded showed no New Brew Day): a Schema with a
// Start Brew Day gets the button and BrewDay_New once, made from its own BrewDay_Stop, without loading the sample again
{
  const { addNewBrewDay } = await import('../lib/newbrewday.js');
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'nbd2'));
  fs.mkdirSync(path.join(d2, 'config')); fs.mkdirSync(path.join(d2, 'scripts'));
  // the 3 Vessel sample as it was before PR 759: Start Brew Day 200 wide, Stop (all off) 180, no New Brew Day, no BrewDay_New
  // (its Brew House as it was before the Skynet Manifold for 3 vessels and 1 pump filled the left side, 2026-12-27; git keeps it)
  const SD = path.join(ROOT, 'samples', 'configs', 'three-vessel-one-pump');
  let before = null; try { before = execSync('git show 666c48b0:samples/configs/three-vessel-one-pump/config.json', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch { }
  const old = JSON.parse(before ?? fs.readFileSync(path.join(SD, 'config.json'), 'utf8'));
  if (before) {      // the Devices the sample's Processes now name (the Pump out valve, the Flow meter), off the Tab
    const now = JSON.parse(fs.readFileSync(path.join(SD, 'config.json'), 'utf8'));
    for (const e of now.elements) if (!old.elements.some(x => x.name === e.name)) { const { x, y, workspace, ...rest } = e; old.elements.push(rest); }
  }
  old.elements = old.elements.filter(e => e.process !== 'BrewDay_New');
  for (const e of old.elements) { if (e.process === 'BrewDay_Flow') Object.assign(e, { x: 0, w: 200 }); if (e.process === 'BrewDay_Stop') Object.assign(e, { x: 210, w: 180 }); }
  fs.writeFileSync(path.join(d2, 'config', 'brewery.json'), JSON.stringify(old));
  for (const f of fs.readdirSync(path.join(SD, 'processes'))) if (f !== 'BrewDay_New.txt') fs.copyFileSync(path.join(SD, 'processes', f), path.join(d2, 'scripts', f));
  fs.appendFileSync(path.join(d2, 'scripts', 'BrewDay_Stop.txt'), 'BM_99_DO@Gone_BH = false\n');      // a line naming what this Schema does not have
  const st = new Store(path.join(d2, 'config', 'brewery.json'), path.join(d2, 'data')); st.load();
  const en = new Engine(st, path.join(d2, 'scripts'), { logNow() { }, scriptStarted() { } }); en.onRecipe = () => '';
  assert.ok(!st.config.elements.some(e => e.process === 'BrewDay_New') && !en.exists('BrewDay_New'), 'none yet');
  const r = addNewBrewDay(st, en);
  assert.deepEqual(r.widgets, ['wgt_PSW_New~Brew~Day_BH']); assert.equal(r.process, true);
  const nb = st.config.elements.find(e => e.name === 'wgt_PSW_New~Brew~Day_BH'), stop = st.config.elements.find(e => e.name === 'wgt_PSW_Stop~all~off_BH');
  assert.ok(nb.w === stop.w && nb.h === stop.h, 'the size of Stop (all off)');
  if (before) for (const e of [...st.config.elements, ...st.config.graphics].filter(e => e.workspace === 'Brew House' && e !== nb && [e.x, e.y, e.w, e.h].every(Number.isFinite)))
    assert.ok(!(e.x < nb.x + nb.w && nb.x < e.x + e.w && e.y < nb.y + nb.h && nb.y < e.y + e.h), `not on top of ${e.name}`);
  const txt = en.read('BrewDay_New');
  assert.deepEqual(en.check(txt).errors, [], 'it checks clean');
  assert.match(txt, /^pick_recipe$/m); assert.match(txt, /^restart "BrewDay_Flow"$/m); assert.match(txt, /^wgt_VAL_Strike~volume_RE = null$/m); assert.match(txt, /^wgt_ALM~HD_Hop~Alerts_BH = false$/m);
  assert.match(txt, /^BM_22_DO@Pump_Pump_BH = false$/m, 'its own BrewDay_Stop lines');
  assert.doesNotMatch(txt, /BM_99_DO@Gone_BH/, 'a line naming what this Schema does not have is left out');
  // kept: after a restart of the Brain it is still there, and it is added only once (a deleted button is not put back)
  const st2 = new Store(path.join(d2, 'config', 'brewery.json'), path.join(d2, 'data')); st2.load();
  assert.ok(st2.config.elements.some(e => e.name === 'wgt_PSW_New~Brew~Day_BH') && st2.config.workspaces.find(w => w.name === 'Brew House').newBrewDay);
  st2.saveLayout({ elements: st2.config.elements.filter(e => e.name !== 'wgt_PSW_New~Brew~Day_BH') });
  const r2 = addNewBrewDay(st2, en); assert.deepEqual(r2.widgets, []); assert.equal(r2.process, false);
  // it runs: Keep, then the Brew Day from step 1
  en.start('BrewDay_Flow'); await wait(300); st.setProp('gV_Brew_Status', 'value', 101, 'ui'); await wait(300);
  st.config.recipe = { name: 'Bitter', volumes: { batchLiters: 10 }, ingredients: { fermentables: [], hops: [], yeasts: [], miscs: [] } };
  let got = []; en.on('valves', l => { got = l; });
  en.start('BrewDay_New'); await wait(300);
  const k = got.find(x => x.recipe && x.process === 'BrewDay_New'); assert.ok(k?.pick === 'Bitter');
  en.confirmValve(k.name); await wait(1500);
  assert.ok(en.running.has('BrewDay_Flow') && st.getProp('gV_Brew_Status', 'value') === 100, 'started again at step 1');
  en.stopAll(); await wait(200);
  // Processes are shared: a Skynet-made BrewDay_New that names what this Schema does not have is made again; the brewer's own is kept
  en.write('BrewDay_New', en.read('BrewDay_New') + 'BM_98_DO@Other_BH = false\n');
  st.config.workspaces.find(w => w.name === 'Brew House').newBrewDay = false;
  assert.equal(addNewBrewDay(st, en).process, true); assert.deepEqual(en.check(en.read('BrewDay_New')).errors, []);
  en.write('BrewDay_New', '//mine\nBM_98_DO@Other_BH = false\n'); st.config.workspaces.find(w => w.name === 'Brew House').newBrewDay = false;
  assert.equal(addNewBrewDay(st, en).process, false); assert.match(en.read('BrewDay_New'), /^\/\/mine/);
  // the sample loaded now already has both: nothing added
  const r3 = addNewBrewDay(store, engine); assert.deepEqual(r3.widgets, []); assert.equal(r3.process, false);
}
console.log('New Brew Day tests passed');
process.exit(0);
