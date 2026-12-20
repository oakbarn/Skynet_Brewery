// The Brew Day step panel of the 3 Vessel Brew House (Rule 16.19, lib/steppanel.js): node --no-warnings test/steppanel.test.js
// (npm test runs it from test/defaultschema.test.js)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { STEP_RENAMES, STEP_PANEL_MOVES, catchUpStepPanel, BREW_NAME_LINE, SHIPPED_BEFORE, textStamp } from '../lib/steppanel.js';
import { execSync } from 'node:child_process';
import { renameInProcess } from '../lib/renames.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLE = path.join(ROOT, 'samples', 'configs', 'three-vessel-one-pump');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const all = c => [...c.elements, ...c.graphics];
const byName = (c, n) => all(c).find(e => e.name === n);
const box = e => ({ x: e.x, y: e.y, w: e.w, h: e.h });
const PROCS = ['BrewDay_Flow', 'BrewDay_Stop', 'BrewDay_New', 'looper_Advance_Switch'];

// 1. the sample and the default Schema ship the new panel
for (const [cfg, dir] of [[path.join(SAMPLE, 'config.json'), path.join(SAMPLE, 'processes')], [path.join(ROOT, 'config', 'brewery.json'), path.join(ROOT, 'processes')]]) {
  const c = read(cfg), flow = fs.readFileSync(path.join(dir, 'BrewDay_Flow.txt'), 'utf8');
  for (const [from, to] of Object.entries(STEP_RENAMES)) {
    assert.ok(!byName(c, `${from}_BH`), `${from}_BH is gone`);
    assert.ok(byName(c, `${to}_BH`), `${to}_BH is there`);
    assert.ok(!flow.includes(`${from}_BH`), `BrewDay_Flow no longer names ${from}_BH`);
  }
  assert.equal(byName(c, 'wgt_TXT_Brew_BH')?.kind, 'text', 'the Name of Brew Text Widget');
  assert.equal(byName(c, 'wgt_TXT_Step~Text~BTM_BH')?.visible, false, 'the bottom step text starts with Visible off');
  assert.ok(flow.includes(BREW_NAME_LINE('BH')), 'BrewDay_Flow shows the Recipe name');
  assert.ok(flow.indexOf(BREW_NAME_LINE('BH')) > flow.indexOf('ask_recipe'), '... after the Recipe is asked for');
  assert.equal(byName(c, 'wgt_TXT_Step~Next_BH').backColor, '#27ae60', 'the question sits on a green bar');
  assert.ok(c.workspaces.find(w => w.id === 'BH').stepPanel, 'the Tab is marked');
  // nothing that shows overlaps anything else that shows in the left column; everything is on the Tab
  const shown = all(c).filter(e => e.workspace === 'Brew House' && e.visibility !== 'hidden' && e.visible !== false && Number.isFinite(+e.x) && Number.isFinite(+e.w) && e.kind !== 'pipe' && e.kind !== 'ip' && e.kind !== 'vessel');
  const left = shown.filter(e => e.x < 540);
  for (const a of left) {
    assert.ok(a.x + a.w <= 520 && a.y + a.h <= 1040, `${a.name} is inside the left column`);
    for (const b of left) if (a !== b) assert.ok(!(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${a.name} and ${b.name} do not overlap`);
  }
  for (const e of shown) assert.ok(e.x + e.w <= 1920, `${e.name} is on the Tab`);
}

// 2. a Schema saved before (the old panel) is brought up to the sample once
const sample = read(path.join(SAMPLE, 'config.json'));
const back = new Map(Object.entries(STEP_RENAMES).map(([f, t]) => [`${t}_BH`, `${f}_BH`]));
function oldSchema(edit = () => { }) {
  const c = structuredClone(sample);
  c.graphics = c.graphics.filter(g => !['wgt_TXT_Brew_BH', 'wgt_TXT_Step~Text~BTM_BH'].includes(g.name));
  for (const [base, [from]] of Object.entries(STEP_PANEL_MOVES)) { const e = byName(c, `${base}_BH`); if (e) Object.assign(e, from); }
  for (const e of all(c)) { if (back.has(e.name)) e.name = back.get(e.name); delete e.valueFont; delete e.nameFontSize; delete e.nameBold; }
  delete c.workspaces.find(w => w.id === 'BH').stepPanel;
  edit(c);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'steppanel')); fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'p'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify(c));
  for (const p of PROCS) fs.writeFileSync(path.join(d, 'p', p + '.txt'), renameInProcess(fs.readFileSync(path.join(SAMPLE, 'processes', p + '.txt'), 'utf8'), back).replace(BREW_NAME_LINE('BH') + '\n', ''));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'p'), { logNow() { }, scriptStarted() { } }) };
}
{
  const { store, engine } = oldSchema();
  const r = catchUpStepPanel(store, engine);
  assert.deepEqual(r.renamed.map(([a]) => a).sort(), ['wgt_TXT_Advance~label_BH', 'wgt_TXT_Step~text_BH']);
  assert.ok(r.tabs.BH.includes('wgt_TXT_Brew_BH'), 'the new Text Widgets are added');
  for (const p of PROCS) assert.equal(engine.read(p), fs.readFileSync(path.join(SAMPLE, 'processes', p + '.txt'), 'utf8'), `${p} is the sample's`);
  for (const p of PROCS) assert.deepEqual(engine.check(engine.read(p)).errors, [], `${p} checks clean`);
  const c = store.config;
  for (const e of all(sample).filter(e => e.workspace === 'Brew House' && e.name && (STEP_PANEL_MOVES[e.name.replace(/_BH$/, '')] || /^wgt_TXT_(Brew|Step~Text~BTM)_BH$/.test(e.name))))
    assert.deepEqual(box(byName(c, e.name)), box(e), `${e.name} is where the sample has it`);
  assert.ok(store.has('wgt_TXT_Step~Text~Top_BH') && store.has('wgt_TXT_Brew_BH'), 'the Brain knows the new names at once');
  const again = catchUpStepPanel(store, engine);
  assert.deepEqual([again.renamed, again.tabs, again.processes], [[], {}, []], 'done once only');
}
// an item the brewer moved stays where it is
{
  const { store, engine } = oldSchema(c => Object.assign(byName(c, 'wgt_ALM~SB_Step~alarm_BH'), { x: 900, y: 900 }));
  catchUpStepPanel(store, engine);
  assert.deepEqual([byName(store.config, 'wgt_ALM~SB_Step~alarm_BH').x, byName(store.config, 'wgt_ALM~SB_Step~alarm_BH').y], [900, 900], 'a moved alarm stays');
  assert.equal(byName(store.config, 'wgt_TMR_Step~timer_BH').y, STEP_PANEL_MOVES['wgt_TMR_Step~timer'][1].y, 'the rest moves');
}
// a Brew House the brewer laid out himself: only the names change (so every Process still finds them), nothing moves or is added
{
  const { store, engine } = oldSchema(c => Object.assign(byName(c, 'wgt_TMR_Step~timer_BH'), { x: 10 }));
  const r = catchUpStepPanel(store, engine);
  assert.equal(r.renamed.length, 2, 'renamed');
  assert.deepEqual(r.tabs, {}, 'not laid out');
  assert.ok(!byName(store.config, 'wgt_TXT_Brew_BH'), 'nothing added');
  assert.ok(!engine.read('BrewDay_Flow').includes(BREW_NAME_LINE('BH')), 'no Recipe name line');
  assert.deepEqual(engine.check(engine.read('BrewDay_Flow')).errors, [], 'BrewDay_Flow checks clean');
}
// a Brew Day still exactly as Skynet shipped it before the step panel gets the sample's new one (green / red / blue, the lamp)
{
  let before = null; try { before = Object.fromEntries(['BrewDay_Flow', 'BrewDay_Stop', 'BrewDay_New'].map(n => [n, execSync(`git show e975e95:processes/${n}.txt`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })])); } catch { }
  if (before) {
    for (const [n, t] of Object.entries(before)) assert.equal(textStamp(t), SHIPPED_BEFORE[n], `${n} as shipped before`);
    const { store, engine } = oldSchema();
    // the Alarm names as the Brain renames them when the Schema loads (the Widget Type codes, Rule 3.14, lib/store.js)
    const codes = new Map(all(read(path.join(SAMPLE, 'config.json'))).filter(e => /^wgt_ALM~[A-Z]+_/.test(e.name)).map(e => [e.name.replace(/^wgt_ALM~[A-Z]+_/, 'wgt_ALM_'), e.name]));
    for (const [n, t] of Object.entries(before)) engine.write(n, renameInProcess(renameInProcess(t, back), codes).replace(BREW_NAME_LINE('BH') + '\n', '').replace(/\n/g, '\r\n'));
    const r = catchUpStepPanel(store, engine);
    for (const n of Object.keys(before)) {
      assert.ok(r.processes.includes(n), `${n} is replaced`);
      assert.equal(engine.read(n), fs.readFileSync(path.join(SAMPLE, 'processes', n + '.txt'), 'utf8'), `${n} is the sample's`);
    }
    assert.ok(engine.read('BrewDay_Flow').includes('wgt_SW_Advance_BH.forecolor = "Green"'), 'the green lamp');
  }
}
console.log('step panel tests passed');
if (process.argv[1]?.endsWith('steppanel.test.js')) process.exit(0);      // also run from test/defaultschema.test.js
