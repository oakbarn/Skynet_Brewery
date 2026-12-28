// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Every imported Device is built (Rule 2.75, 2026-12-23): the ones the Setup Interview has no page for go on the Hot Side (manifold items),
// the Fermentor Tab (anything to do with fermentation) or the Hold Tab (the rest)
import assert from 'node:assert/strict';
import { leftoverTabOf, leftoverDevices, LEFTOVER_TABS, portsFromFile, importPortsClean, DISCARD } from '../public/importports.js';

assert.deepEqual(LEFTOVER_TABS, { hot: 'Brew House', ferm: 'Fermentor', hold: 'Hold' });
// the manifold items: Hot Side
assert.equal(leftoverTabOf({ type: 'digitalIn', name: 'BR_4_DI_FLOAT~SWITCH_BD', bru: { name: 'SPARGE FLOAT SW' } }), 'hot');
assert.equal(leftoverTabOf({ type: 'flowMeter', name: 'BR_15_FLOW@FlowM_SPARGE~FLOW_BD' }), 'hot');
assert.equal(leftoverTabOf({ type: 'digitalOut', subtype: 'pump', name: 'PUMP 1' }), 'hot');
assert.equal(leftoverTabOf({ type: 'digitalOut', subtype: 'valve', name: 'Mash out' }), 'hot');
assert.equal(leftoverTabOf({ type: 'digitalOut', name: 'X' }, 'pump'), 'hot');
// fermentation: the Fermentor Tab, a glycol pump too
assert.equal(leftoverTabOf({ type: 'hydrometer', name: 'TI_220_Hydro_Hydrometer~1_FE' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'digitalOut', subtype: 'fermChiller', name: 'CHILLER' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'digitalOut', subtype: 'pump', name: 'Glycol Pump' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'digitalOut', name: 'X' }, 'gchiller'), 'ferm');
assert.equal(leftoverTabOf({ type: 'temperature', name: 'ChillerTemp', workspace: 'Fermentation' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'temperature', name: 'Ferm2TempProbe' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'temperature', name: 'Room', brewSide: 'cold' }), 'ferm');
// the ambient and control box probes: the Brew House, in a Gauge Area place (2026-12-28: "why on Hold?"; "Also the CTRL Box Temp")
assert.equal(leftoverTabOf({ type: 'temperature', name: 'BR_1wire_1x1_Cntl~Box~Temp_BD', workspace: 'Brew Day' }), 'hot');
assert.equal(leftoverTabOf({ type: 'temperature', name: 'Ambient Temp', workspace: 'Brew Day', brewSide: 'hot' }), 'hot');
// a Skynet Tab picked in the Importer wins (2026-12-28: "make the Skynet Tab a DDLB")
assert.equal(leftoverTabOf({ type: 'temperature', name: 'Cntl Box Temp', skyTab: 'ferm' }), 'ferm');
assert.equal(leftoverTabOf({ type: 'digitalOut', subtype: 'pump', name: 'PUMP 1', skyTab: 'hold' }), 'hold');
// the rest: the Hold Tab
assert.equal(leftoverTabOf({ type: 'digitalIn', name: 'Start Button' }), 'hold');

// the file: what the Interview did not build
const el = (o) => ({ device: 'BR', ...o });
const file = { schema: { devices: [{ name: 'BR', id: 'BR', board: 'esp32' }, { name: 'TI', id: 'TI', board: 'esp32' }], elements: [
  el({ name: 'P1', type: 'digitalOut', subtype: 'pump', channel: 25 }),
  el({ name: 'Float', type: 'digitalIn', channel: 4, label: 'FLOAT SWITCH' }),
  el({ name: 'Ambient', type: 'temperature', probeIndex: 2, owCircuit: 1 }),
  el({ name: 'Shared', type: 'digitalOut', channel: 4 }),                      // the same Port as the Float: one Device (Rule 6.1)
  el({ name: 'Inside', type: 'temperature', channel: 9, instanceOf: 'Kettle' }),     // built into a vessel: not on its own
  el({ name: 'Old', type: 'digitalOut', channel: 30 }),
  { name: 'Tilt', type: 'hydrometer', device: 'TI', channel: 220 },
  { name: 'Graph', type: 'graph', ch1Element: 'Tilt' },
  { name: 'Lost', type: 'digitalOut', device: 'Nope', channel: 1 }] } };
const p = portsFromFile(file);
const ip = importPortsClean({ file: 'import.json', path: 'C:\\Brewing\\Import\\import.json', items: p.items, picks: { p1_pump: 'BR|25' }, roles: { 'BR|30': DISCARD } });
assert.equal(ip.path, 'C:\\Brewing\\Import\\import.json');      // its Path is kept, to read the file again at the build
const L = leftoverDevices(file, ip);
assert.deepEqual(L.devices.map(x => [x.el.name, x.key, x.tab]), [['Float', 'BR|4', 'hot'], ['Ambient', 'BR|1w1_2', 'hot'], ['Tilt', 'TI|h220', 'ferm']]);
assert.equal(L.devices[0].it.display || L.devices[0].it.lbl, 'FLOAT SWITCH');
assert.equal(L.devices[2].it, null);                             // a Hydrometer has no item on the Interview's list
assert.deepEqual(L.ifaces.map(d => d.name), ['BR', 'TI']);
L.devices[0].el.name = 'changed'; assert.equal(file.schema.elements[1].name, 'Float');      // copies, not the file's own
// one already on its Port in the Schema: not built twice
assert.deepEqual(leftoverDevices(file, ip, e => e.name === 'Ambient').devices.map(x => x.el.name), ['Float', 'Tilt']);
assert.deepEqual(leftoverDevices(file, null).devices, []);
assert.deepEqual(leftoverDevices(null, ip).devices, []);
console.log('importleftovers ok');
