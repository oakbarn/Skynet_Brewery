// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// check_equipment (PR 965 test run, new item 3; Rule 16.21): once on a Brew Day, after the Recipe, ONE blue list with ONE Done: the
// Manual valves and how they start, the pumps, the chillers and the hoses
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine, EQUIP_CHECK_TITLE, compile } from '../lib/engine.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'equip'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ elements: [
  { name: 'M1', type: 'digitalOut', subtype: 'valve', label: 'To HLT' },
  { name: 'H1', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'Mash Out' },
  { name: 'P1', type: 'digitalOut', subtype: 'pump', label: 'Pump 1' },
  { name: 'Done', type: 'gGlobal', kind: 'value' },
], graphics: [{ id: 'c1', kind: 'vessel', vesselType: 'pchiller', label: 'Plate Chiller' }] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
eng.print = () => {};
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
eng.write('eq', 'check_equipment\nDone = 1\n');
eng.start('eq');
assert.ok(await until(() => eng.valveList().length === 1), 'one pop-up');
const p = eng.valveList()[0];
assert.ok(p.good, 'blue');
assert.ok(!p.choices, 'one Done');
assert.ok(p.label.startsWith(EQUIP_CHECK_TITLE));
for (const w of ['✋ Mash Out: Closed', 'Pumps (Pump 1): Off, primed, hoses on', 'Plate Chiller: hoses on', 'Manifold: ready to start the Brew Day']) assert.ok(p.label.includes(w), w);
assert.ok(!p.label.includes('To HLT'), 'a motorized valve is Skynet\'s own: not on the list');
assert.equal(store.getProp('Done', 'value'), 0, 'the Process waits');
eng.pressDone('');
assert.ok(await until(() => store.getProp('Done', 'value') === 1), 'Done: it goes on');
assert.match(compile('check_equipment 3').errors[0].msg, /takes nothing/); assert.deepEqual(compile('check_equipment').errors, []);
// the Brew Day has it once, after the Recipe
const flow = fs.readFileSync('samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'utf8');
assert.equal(flow.match(/^check_equipment$/gm).length, 1);
assert.ok(flow.indexOf('check_equipment') > flow.indexOf('recipe_steps "PreBrew", "end"') && flow.indexOf('check_equipment') < flow.indexOf('[Fill_HLT]'));
console.log('equipment check tests passed');
