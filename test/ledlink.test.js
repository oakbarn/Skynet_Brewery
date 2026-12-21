// An LED linked to a Boolean Widget that is not an LED follows it one way (OakBarn Brewery, 2026-12-20, Rule 1.20)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { apiPut } from '../lib/itemapi.js';
import { Engine } from '../lib/engine.js';
import { linkableWidgetNames, checkControlled, ledLinkGroups, ledProcessStates, followProcessRenameLed, LED_NONE } from '../public/semi.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ledlink'));
const cfg = path.join(d, 'c.json');
const elements = [
  { name: 'Pump_1', type: 'digitalOut', subtype: 'pump', device: 'sim', channel: 6 },
  { name: 'sw_Pump', type: 'switch', deviceControlled: 'Pump_1' },
  { name: 'sw_Sld', type: 'switch', boolStyle: 'slider' },
  { name: 'pb_Hold', type: 'pushButton' },
  { name: 'led_Pump', type: 'led', deviceControlled: 'sw_Pump', api: 'getput' },
  { name: 'led_Sld', type: 'led', deviceControlled: 'sw_Sld' },
  { name: 'led_Hold', type: 'led', deviceControlled: 'pb_Hold' },
  { name: 'led_Plain', type: 'led' },
  { name: 'HLT_Element', type: 'digitalOut', subtype: 'element', device: 'sim', channel: 9 },
  { name: 'BK_Burner', type: 'digitalOut', subtype: 'valve', gasValve: 'solenoid', typeCode: 'Valve_Sgas', device: 'sim', channel: 10 },
  { name: 'HLT_PID', type: 'pid', device: 'sim', channel: 11 },
  { name: 'wgt_PSW_Mash_BH', type: 'processWidget', process: 'Mash' },
  { name: 'led_Mash', type: 'led', deviceControlled: 'wgt_PSW_Mash_BH' },
  { name: 'led_Boil', type: 'led', deviceControlled: 'Boil' },
];
// the dropdown: an LED lists the Boolean Widgets that are not LEDs, never itself or another LED; a Switch lists none
const led = elements.find(e => e.name === 'led_Plain');
assert.deepEqual(linkableWidgetNames(led, elements), ['pb_Hold', 'sw_Pump', 'sw_Sld', 'wgt_PSW_Mash_BH']);
assert.equal(LED_NONE, 'None (Process Only)');
assert.deepEqual(ledLinkGroups(led, elements, ['Mash', 'Boil', 'Boil']), [
  ['Devices with ON / OFF', ['Pump_1']], ['Heating Elements', ['HLT_Element', 'HLT_PID']], ['Gas Burners', ['BK_Burner']],
  ['Boolean Widgets', ['pb_Hold', 'sw_Pump', 'sw_Sld']], ['Process Switches', ['wgt_PSW_Mash_BH']], ['Processes', ['Boil', 'Mash']]]);
assert.deepEqual(linkableWidgetNames(elements[1], elements), []);
// the check: LED -> Widget is fine; LED -> LED, LED -> itself and Switch -> Widget are errors
assert.deepEqual(checkControlled(elements.map(e => ({ ...e })), ['Mash', 'Boil']), { errors: [], cleared: [] });
// a Process: ON while it runs (or waits), by name or through its Process Widget
assert.deepEqual(ledProcessStates(elements, [{ name: 'Mash', state: 'running' }, { name: 'Boil', state: 'stopped' }]), [['led_Mash', true], ['led_Boil', false]]);
assert.deepEqual(ledProcessStates(elements, []), [['led_Mash', false]], 'a Process that is gone: the LED by name is left alone');
const ren = [{ name: 'led_Boil', type: 'led', deviceControlled: 'Boil' }];
assert.equal(followProcessRenameLed(ren, 'Boil', 'Boil_60'), 1); assert.equal(ren[0].deviceControlled, 'Boil_60');
const bad = checkControlled([{ name: 'led_A', type: 'led', deviceControlled: 'led_B' }, { name: 'led_B', type: 'led', deviceControlled: 'led_B' }, { name: 'sw_X', type: 'switch', deviceControlled: 'sw_Y' }, { name: 'sw_Y', type: 'switch' }]).errors;
assert.equal(bad.length, 3); assert.match(bad[0], /another LED/); assert.match(bad[1], /itself/); assert.match(bad[2], /sw_X/);

fs.writeFileSync(cfg, JSON.stringify({ elements }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const st = n => store.getProp(n, 'state');
// a tap on the Slider lights its LED, and off again
store.setProp('sw_Sld', 'state', true, 'ui'); assert.equal(st('led_Sld'), true);
store.setProp('sw_Sld', 'state', false, 'ui'); assert.equal(st('led_Sld'), false);
// the Push Button held: its LED lit
store.setProp('pb_Hold', 'state', true, 'ui'); assert.equal(st('led_Hold'), true);
store.setProp('pb_Hold', 'state', false, 'ui'); assert.equal(st('led_Hold'), false);
// the Device changes -> its Switch follows -> the LED on that Switch follows (a chain, still one way at the LED)
store.setProp('Pump_1', 'state', true, 'script'); assert.equal(st('sw_Pump'), true); assert.equal(st('led_Pump'), true);
// a Process setting the LED changes only the LED, never the Widget or the Device
store.setProp('led_Pump', 'state', false, 'script');
assert.equal(st('led_Pump'), false); assert.equal(st('sw_Pump'), true); assert.equal(st('Pump_1'), true);
// from outside (.API) it is allowed (the Widget's own .API does not matter) and still changes only the LED
apiPut(store, 'led_Pump', 'state', true); assert.equal(st('Pump_1'), true);
apiPut(store, 'led_Pump', 'state', false); assert.equal(st('sw_Pump'), true);
// a layout save (and start) puts the LED back in step with its Widget
store.saveLayout({ elements: elements.map(e => ({ ...e })) });
assert.equal(st('led_Pump'), true);
store.setProp('Pump_1', 'state', false, 'script'); assert.equal(st('led_Pump'), false);
// the Brain tells the store when Processes start and stop
store.followProcesses([{ name: 'Mash', state: 'running' }, { name: 'Boil', state: 'running', waiting: true }]);
assert.equal(st('led_Mash'), true); assert.equal(st('led_Boil'), true);
store.followProcesses([{ name: 'Mash', state: 'stopped' }, { name: 'Boil', state: 'error' }]);
assert.equal(st('led_Mash'), false); assert.equal(st('led_Boil'), false);
// with the real Brain: the LED lights while the Process runs and goes out when it ends (server.js wires 'scripts' the same way)
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
eng.on('scripts', () => store.followProcesses(eng.list()));
eng.write('Boil', 'sleep 300\n');
eng.start('Boil'); await new Promise(r => setTimeout(r, 100));
assert.equal(st('led_Boil'), true, 'running');
await new Promise(r => setTimeout(r, 500));
assert.equal(st('led_Boil'), false, 'ended');
eng.stopAll?.();
console.log('ledlink ok');
