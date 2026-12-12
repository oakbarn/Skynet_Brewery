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
// One Port, One Device (Rule 6.1): items on one Port become one, the Importer's heater merge (.heatControls) kept as .also
{ const { sharedPorts, hysName, rolePicks, vesselPartItems } = await import('../public/importports.js');
  const f = { devices: [{ name: 'M', id: 'MB', board: 'mega', connection: 'serial' }], workspaces: [], elements: [
    { name: 'MB_42_HE_HLT', type: 'digitalOut', subtype: 'element', heatMethod: 'dutyCycle', device: 'M', channel: 42, bru: { name: 'M_HLT Heat' },
      heatControls: [{ name: 'M_HLT_Heat', bruName: 'M_HLT Heat', method: 'Duty Cycle' }, { name: 'HLT_Hys', bruName: 'HLT Hys', method: 'Hysteresis' }] },
    { name: 'MB_42_DO_Dup', type: 'digitalOut', device: 'M', channel: 42, bru: { name: 'HLT Light' } },
    { name: 'MB_17_Hys_MT', type: 'hysteresis', device: 'M', channel: 17, bru: { name: 'MT Heat' } },
    { name: 'MB1w1_1_T', type: 'temperature', device: 'M', probeIndex: 1, bru: { name: 'HLT Temp' } },
    { name: 'MB1w1_2_T', type: 'temperature', device: 'M', probeIndex: 2, bru: { name: 'MT Temp' } },
    { name: 'MB_5_DI', type: 'digitalIn', device: 'M', channel: 5, bru: { name: 'Float' } }] };
  const p = portsFromFile(f);
  assert.equal(p.items.length, 5, 'one item per Port');
  const sh = sharedPorts(p.items);
  assert.deepEqual(sh.map(x => x.names), [['M_HLT Heat', 'HLT Hys', 'HLT Light']]);
  assert.equal(hysName(p.items[0]), 'HLT Hys'); assert.equal(hysName(p.items[1]), '✔');
  assert.equal(vesselPartItems(p.items).length, 4, 'no digital input among vessel parts');
  const [heatH, heatM, tH, tM] = p.items;
  const ip = { items: p.items, picks: {}, roles: { [heatH.key]: 'hlt', [tH.key]: 'hlt', [heatM.key]: 'mlt', [tM.key]: 'mlt' } };
  const a = { v1Use: 'hlt', v2Use: 'mlt' };
  const list = [{ id: 'v1_probe', t: 'v1', kind: 'probe' }, { id: 'v1_element', t: 'v1', kind: 'element' }, { id: 'v2_probe', t: 'v2', kind: 'probe' }, { id: 'v2_element', t: 'v2', kind: 'element' }, { id: 'p1_pump', t: 'p1', kind: 'pump' }];
  assert.deepEqual(rolePicks(a, list, ip), { v1_probe: tH.key, v1_element: heatH.key, v2_probe: tM.key, v2_element: heatM.key });
  assert.deepEqual(rolePicks(a, list, { ...ip, picks: { v1_probe: tM.key } }).v2_probe, undefined, 'a taken item is not picked twice');
  assert.deepEqual(rolePicks({ v1Use: 'hlt', v2Use: 'hlt' }, list, { ...ip, roles: { [tH.key]: 'hlt', [tM.key]: 'hlt' } }).v1_probe, undefined, 'two that fit: the brewer picks'); }
console.log('importports shared Ports and Vessel parts tests passed');
// Skynet's Vessel parts guesses (names, then a heater and its probe), the Importer's SPI RTD probes (Rule 6.46)
{ const { roleGuesses } = await import('../public/importports.js');
  const f = { devices: [{ name: 'B', id: 'BR', board: 'esp32', connection: 'esp32' }], workspaces: [], elements: [
    { name: 'BR_27_TEMP@RTD_HLT~Temp', type: 'temperature', sensor: 'pt100', device: 'B', channel: 27, bru: { name: 'HLT Temp' } },
    { name: 'BR_17_Hys_Gas', type: 'hysteresis', device: 'B', channel: 17, input: 'BR_27_TEMP@RTD_HLT~Temp', bru: { name: 'Gas Cntl 1' } },
    { name: 'BR_2_T', type: 'temperature', sensor: 'pt100', device: 'B', channel: 2, bru: { name: 'Probe 2' } },
    { name: 'BR_16_Hys', type: 'hysteresis', device: 'B', channel: 16, input: 'BR_2_T', target: 212, bru: { name: 'Burner 2' } },
    { name: 'BR_25_DO@Pump', type: 'digitalOut', subtype: 'pump', device: 'B', channel: 25, bru: { name: 'PUMP 1' } }] };
  const p = portsFromFile(f), [t, g, t2, g2] = p.items;
  assert.equal(g.probe, t.key, 'a heater knows the probe it runs on');
  assert.deepEqual(roleGuesses(p.items), { [t.key]: 'hlt', [g2.key]: 'bk', [g.key]: 'hlt', [t2.key]: 'bk' }, 'name, then boil Target, then heater and probe pair; no pump');
  assert.deepEqual(roleGuesses(p.items, { [t.key]: 'mlt' })[g.key], 'mlt', 'the brewer\'s tick wins and is followed'); }
{ const { importBruControl } = await import('../lib/bruimport.js');
  const xml = `<Configuration><Devices><Device><Name>Board</Name><Interface>Network</Interface><Address>1.2.3.4</Address><TypeName>ESP32</TypeName><ID>d1</ID><Ports>
    <DevicePort i:type="SPISensorPort"><ID>p1</ID><Number>27</Number><CalValue><Calibrations><Calibration i:type="RTDCalibration"><Enabled>true</Enabled><Ref>430</Ref></Calibration><Calibration i:type="OffsetCalibration"><Enabled>true</Enabled><Offset>-1</Offset></Calibration></Calibrations></CalValue></DevicePort>
    <DevicePort i:type="SPISensorPort"><ID>p2</ID><Number>26</Number><CalValue><Calibrations><Calibration i:type="RTDCalibration"><Enabled>true</Enabled><Ref>4300</Ref></Calibration></Calibrations></CalValue></DevicePort>
    </Ports></Device></Devices><Workspaces><Workspace><Name>Brew</Name><Elements>
    <Element i:type="DeviceElement"><ID>e1</ID><Name>HLT Temp</Name><PortID>p1</PortID></Element><Element i:type="DeviceElement"><ID>e2</ID><Name>BK Temp</Name><PortID>p2</PortID></Element>
    </Elements></Workspace></Workspaces></Configuration>`;
  const els = importBruControl(xml).conv.elements;
  assert.deepEqual(els.map(e => [e.type, e.sensor, String(e.channel)]), [['temperature', 'pt100', '27'], ['temperature', 'pt1000', '26']], 'an SPI RTD is a PT100 (Ref 430) or PT1000 (Ref 4300) probe on its pin');
  assert.deepEqual(els[0].calibrations?.map(c => c.type), ['offset'], 'the RTD Ref is its sensor type, not a calibration'); }
console.log('importports guesses and SPI RTD tests passed');
