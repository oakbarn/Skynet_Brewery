// Interfaces and Ports from the Importer's file (Rule 6.46)
import assert from 'node:assert/strict';
import { portsFromFile, ifaceFromFile, itemFits, importPortsClean, pickedItem, startFromItem, itemPortWords } from '../public/importports.js';

const file = { kind: 'skynet-schema', schema: {
  devices: [{ name: 'Brew Board', id: 'BR', board: 'esp32', connection: 'esp32', host: '192.168.1.50', port: 5000 },
    { name: 'Mega 1', id: 'mb', board: 'mega', connection: 'serial', port: 'COM4' }, { name: 'Odd', board: 'nope', connection: 'x' }],
  workspaces: [{ name: 'Brew Day' }],
  elements: [
    { name: 'BR_25_DO@Pump_PUMP~1_BD', type: 'digitalOut', device: 'Brew Board', channel: 25, label: 'PUMP 1', bru: { name: 'PUMP 1' } },
    { name: 'BR1w1_2_HLT~Temp_BD', type: 'temperature', device: 'Brew Board', probeIndex: 2, owCircuit: 1, label: 'HLT Temp', bru: { name: 'HLT T', display: 'HLT Temp' } },
    { name: 'MB_17_Hys_HLT_BD', type: 'hysteresis', device: 'Mega 1', channel: 17, label: 'HLT Heat' },
    { name: 'TI_220_Hydro_Red_FE', type: 'hydrometer', device: 'Brew Board', channel: 220 },
    { name: 'wgt_TMR_Boil_BD', type: 'timer' },
    { name: 'XX_3_DO_Lost_BD', type: 'digitalOut', device: 'Gone', channel: 3 }] } };

const r = portsFromFile(file);
assert.equal(r.ifaces.length, 3);
assert.deepEqual(r.ifaces[0], { name: 'Brew Board', id: 'BR', board: 'esp32', connection: 'esp32', port: '', host: '192.168.1.50' }, 'a network Interface keeps its address, no USB Port');
assert.deepEqual(r.ifaces[1], { name: 'Mega 1', id: 'MB', board: 'mega', connection: 'serial', port: 'COM4', host: '' }, 'USB keeps its COM port, ID in capitals');
assert.equal(r.ifaces[2].board, 'mega', 'an unknown board starts on Mega');
assert.equal(r.items.length, 3, 'only items on a Port or 1-Wire Index of an Interface in the file (no Hydrometer, Widget or lost Interface)');
assert.deepEqual(r.items.map(i => [i.name, i.display, i.type]), [['PUMP 1', '', 'digitalOut'], ['HLT T', 'HLT Temp', 'temperature'], ['MB_17_Hys_HLT_BD', 'HLT Heat', 'hysteresis']]);
assert.equal(itemPortWords(r.items[0]), 'Port 25');
assert.equal(itemPortWords(r.items[1]), '1-Wire Index 1w1_2');
assert.throws(() => portsFromFile({ hello: 1 }), /not a Skynet Schema file/);
assert.deepEqual(portsFromFile(file.schema).items.length, 3, 'a plain Schema works too');

assert.ok(itemFits('probe', r.items[1]) && !itemFits('probe', r.items[0]));
assert.ok(itemFits('element', r.items[2]) && itemFits('pump', r.items[0]) && !itemFits('pump', r.items[2]));

// picks
const ip = importPortsClean({ file: 'x.json', items: r.items, picks: { p1_pump: r.items[0].key, v1_probe: r.items[1].key, v2_probe: r.items[1].key, gone: 'nope' } });
assert.deepEqual(Object.keys(ip.picks), ['p1_pump', 'v1_probe'], 'an item is kept by one Device only; a missing item goes');
assert.equal(importPortsClean(null), null);
const e = startFromItem({ name: 'Temp_New', type: 'temperature' }, pickedItem(ip, 'v1_probe'));
assert.deepEqual([e.device, e.probeIndex, e.owCircuit, e._ivBox.label], ['Brew Board', 2, 1, 'HLT Temp']);
const p = startFromItem({ name: 'PumpNew', channel: '9', _ivBox: { cover: 'Red' } }, pickedItem(ip, 'p1_pump'));
assert.deepEqual([p.device, p.channel, p._ivBox.label, p._ivBox.cover], ['Brew Board', '25', 'PUMP 1', 'Red']);
console.log('importports tests passed');
// putIfaces: Keep mine (same ID updates, others fill the next slots) or Replace mine
{ const { putIfaces, typedIfaces } = await import('../public/importports.js');
  const a = { interfaceCount: '1', iface1: { name: 'My Mega', id: 'MB', board: 'mega', connection: 'serial', port: 'COM3' } };
  assert.equal(typedIfaces(a).length, 1);
  const out = putIfaces(a, r.ifaces.slice(0, 2), 'keep');
  assert.deepEqual([out.added, out.updated], [['Brew Board'], ['Mega 1']]);
  assert.equal(a.interfaceCount, '2'); assert.equal(a.iface1.port, 'COM4'); assert.equal(a.iface2.name, 'Brew Board');
  const b = { interfaceCount: '2', iface1: { name: 'X' }, iface2: { name: 'Y' } };
  putIfaces(b, [r.ifaces[0]], 'replace');
  assert.deepEqual([b.interfaceCount, b.iface1.name, b.iface2], ['1', 'Brew Board', undefined]);
  assert.deepEqual(putIfaces({ interfaceCount: '1', iface1: { name: 'A' } }, [{ name: 'B' }], 'keep', 1).full, ['B']); }
console.log('importports keep / replace tests passed');
