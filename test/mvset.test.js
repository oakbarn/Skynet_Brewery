// Manual Valve Set from MQTT (OakBarn Brewery, 2026-12-02, Rule 6.14): the same as pressing Done on a Manual valve's pop-up
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { MqttBridge } from '../lib/mqtt.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mvset'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ elements: [
  { name: 'VGC_Kettle_Out', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'Kettle outlet', apiName: 'Kettle Valve' },
  { name: 'VGC_MLT_Out', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'MLT outlet' },
  { name: 'Done', type: 'gGlobal', kind: 'value' },
] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
const said = []; eng.print = (p, m) => said.push(m);
const b = new MqttBridge(store, eng);
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
const send = (topic, text) => b._message(`brewpanel/${topic}`, text);

// nothing showing: nothing happens
await send('cmd/manualvalve/set', '');
assert.match(said.at(-1), /no Manual valve pop-up is showing/);

// open, then close: the one command answers either way
eng.write('brew', 'VGC_Kettle_Out = true\nDone = 1\nVGC_Kettle_Out = false\nDone = 2\n');
eng.start('brew');
assert.ok(await until(() => eng.valveList().length === 1));
await send('cmd/manualvalve/set', 'PRESS');      // a Home Assistant button sends PRESS: the only one waiting
assert.ok(await until(() => store.getProp('Done', 'value') === 1), 'Opened: the Process goes on');
assert.equal(store.getProp('VGC_Kettle_Out', 'state'), true);
assert.ok(await until(() => eng.valveList().length === 1 && eng.valveList()[0].open === false));
await send('cmd/manualvalve/set', 'Wrong valve');
assert.match(said.at(-1), /for "Wrong valve"/);
await new Promise(r => setTimeout(r, 150));
assert.equal(store.getProp('Done', 'value'), 1, 'a wrong name answers nothing');
await send('cmd/manualvalve/set', 'kettle valve');      // its API_Name works too
assert.ok(await until(() => store.getProp('Done', 'value') === 2), 'Closed: the Process goes on');
assert.equal(store.getProp('VGC_Kettle_Out', 'state'), false);

// two waiting: it must be named
eng.write('a', 'VGC_Kettle_Out = true\n'); eng.write('m', 'VGC_MLT_Out = true\n');
eng.start('a'); eng.start('m');
assert.ok(await until(() => eng.valveList().length === 2));
assert.match(eng.manualValveSet(''), /more than one/);
assert.equal(eng.manualValveSet('MLT outlet'), '');
assert.ok(await until(() => store.getProp('VGC_MLT_Out', 'state') === true));
assert.equal(store.getProp('VGC_Kettle_Out', 'state'), false, 'the other one still waits');
assert.equal(eng.manualValveSet('VGC_Kettle_Out'), '');
assert.ok(await until(() => eng.valveList().length === 0));

// a plain ask is not a Manual valve pop-up
eng.write('q', 'ask "Add the grain"\n'); eng.start('q');
assert.ok(await until(() => eng.valveList().length === 1));
assert.match(eng.manualValveSet(''), /no Manual valve/);
eng.stop('q');

// Home Assistant gets a Manual Valve Set button
const btn = b.discoveryConfigs().find(([, x]) => x.unique_id === 'brewpanel_manual_valve_set');
assert.ok(btn && btn[0] === 'button' && btn[1].command_topic === 'brewpanel/cmd/manualvalve/set');
clearTimeout(store._persistTimer);
console.log('manual valve set tests passed');
process.exit(0);
