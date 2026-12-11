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
  { name: 'BD_Alarm', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true },      // shows the asks (Rule 16.5)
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
assert.equal(eng.manualValveSet('MLT outlet'), '', 'a name picks that one');
assert.ok(await until(() => store.getProp('VGC_MLT_Out', 'state') === true));
assert.equal(store.getProp('VGC_Kettle_Out', 'state'), false, 'the other one still waits');
assert.equal(eng.manualValveSet(''), '', 'no name: the oldest (the only one left)');
assert.ok(await until(() => eng.valveList().length === 0));

// two waiting, no name: the oldest first, the second stays up (Fritz 2026-12-02)
eng.write('a2', 'VGC_Kettle_Out = false\n'); eng.write('m2', 'VGC_MLT_Out = false\n');
eng.start('a2'); assert.ok(await until(() => eng.valveList().length === 1));
await new Promise(r => setTimeout(r, 30)); eng.start('m2');
assert.ok(await until(() => eng.valveList().length === 2));
assert.equal(eng.pressDone(''), '');
assert.ok(await until(() => store.getProp('VGC_Kettle_Out', 'state') === false && eng.valveList().length === 1));
assert.equal(eng.valveList()[0].name, 'VGC_MLT_Out', 'the second is asked again');
await send('cmd/done', 'PRESS');
assert.ok(await until(() => eng.valveList().length === 0));

// Done answers a plain ask too; Manual Valve Set does not
eng.write('q', 'ask "Add the grain"\nDone = 9\n'); eng.start('q');
assert.ok(await until(() => eng.valveList().length === 1));
assert.match(eng.manualValveSet(''), /no Manual valve/);
await send('cmd/done', '');
assert.ok(await until(() => store.getProp('Done', 'value') === 9), 'Done pressed the ask');

// an ask with an answer box is left for a person
eng.write('n', 'ask "How many minutes?" Done\n'); eng.start('n');
assert.ok(await until(() => eng.valveList().length === 1));
assert.match(eng.pressDone(''), /no pop-up with a Done button/);
eng.stop('n');
assert.ok(await until(() => eng.valveList().length === 0));

// Override from MQTT: the same as the button
eng.write('w', 'wait 600\nDone = 11\n'); eng.start('w');
await new Promise(r => setTimeout(r, 150));
await send('cmd/override', 'PRESS');
assert.ok(await until(() => store.getProp('Done', 'value') === 11), 'Override passed the wait');

// Home Assistant gets a Manual Valve Set button
let acked = 0; b.on('acknowledge', () => acked++);
await send('cmd/acknowledge', 'PRESS'); assert.equal(acked, 1, 'Acknowledge goes to the Brain');
for (const id of ['done', 'override', 'acknowledge']) assert.ok(b.discoveryConfigs().some(([c, x]) => c === 'button' && x.unique_id === 'brewpanel_' + id));
const btn = b.discoveryConfigs().find(([, x]) => x.unique_id === 'brewpanel_manual_valve_set');
assert.ok(btn && btn[0] === 'button' && btn[1].command_topic === 'brewpanel/cmd/manualvalve/set');
// gravity points (Fritz 2026-12-02: "I like the 52")
const { gravityPoints } = await import('../lib/itemapi.js');
for (const [v, want] of [[52, 1.052], ['52', 1.052], ['1052', 1.052], ['1,052', 1.052], [1.052, 1.052]]) assert.equal(gravityPoints({ units: 'SG' }, null, v), want);
assert.equal(gravityPoints({ units: '°F' }, null, 52), 52, 'only an SG item');
assert.equal(gravityPoints({ type: 'hydrometer' }, 'og', 48), 1.048, 'a Hydrometer OG in SG');
assert.equal(gravityPoints({ type: 'hydrometer', gravityUnits: 'Plato' }, 'og', 12), 12, 'a Hydrometer in Plato: as it is');
clearTimeout(store._persistTimer);
console.log('manual valve set tests passed');
process.exit(0);
