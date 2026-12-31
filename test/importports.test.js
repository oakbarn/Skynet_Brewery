// Interfaces and Ports from the Importer's file (Rule 6.46)
import assert from 'node:assert/strict';
import { portsFromFile, ifaceFromFile, itemFits, importPortsClean, pickedItem, startFromItem, itemPortWords } from '../public/importports.js';

const file = { kind: 'skynet-schema', schema: {
  devices: [{ name: 'Brew Board', id: 'BR', board: 'esp32', connection: 'esp32', host: '192.168.1.50', port: 5000 },
    { name: 'Mega 1', id: 'mb', board: 'mega', connection: 'serial', port: 'COM4' }, { name: 'Odd', board: 'nope', connection: 'x' }],
  workspaces: [{ name: 'Brew Day' }],
  elements: [
    { name: 'BR_25_DO@Pump_PUMP~1_BD', type: 'digitalOut', device: 'Brew Board', channel: 25, label: 'PUMP 1', bru: { name: 'PUMP 1' } },
    { name: 'BR_1wire_1x2_HLT~Temp_BD', type: 'temperature', device: 'Brew Board', probeIndex: 2, owCircuit: 1, label: 'HLT Temp', bru: { name: 'HLT T', display: 'HLT Temp' } },
    { name: 'MB_17_Hys_HLT_BD', type: 'hysteresis', device: 'Mega 1', channel: 17, label: 'HLT Heat' },
    { name: 'TI_220_Hydro_Red_FE', type: 'hydrometer', device: 'Brew Board', channel: 220 },
    { name: 'wgt_TMR_Boil_BD', type: 'timer' },
    { name: 'XX_3_DO_Lost_BD', type: 'digitalOut', device: 'Gone', channel: 3 }] } };

const r = portsFromFile(file);
assert.equal(r.ifaces.length, 3);
assert.deepEqual(r.ifaces[0], { name: 'Brew Board', id: 'BR', board: 'esp32', connection: 'esp32', port: '', host: '192.168.1.50' }, 'a network Interface keeps its address, no USB Port');
assert.deepEqual(r.ifaces[1], { name: 'Mega 1', id: 'MB', board: 'mega', connection: 'serial', port: 'COM4', host: '' }, 'USB keeps its COM port, ID in capitals');
assert.equal(r.ifaces[2].board, 'mega', 'an unknown board starts on Mega');
assert.equal(portsFromFile({ elements: [{ name: 'Inv', type: 'digitalOut', device: 'Mega 1', channel: 30, activeLow: true }], devices: file.schema.devices }).items[0].invert, true, 'BruControl Active Low comes in as Invert');
assert.equal(r.items[0].invert, undefined);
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
    { name: 'MB_1wire_1x1_T', type: 'temperature', device: 'M', probeIndex: 1, bru: { name: 'HLT Temp' } },
    { name: 'MB_1wire_1x2_T', type: 'temperature', device: 'M', probeIndex: 2, bru: { name: 'MT Temp' } },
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
  assert.deepEqual(roleGuesses(p.items), { [g.key]: 'hlt', [g2.key]: 'bk', [t.key]: 'hlt', [t2.key]: 'bk' }, 'a heater by its name or its probe\'s, else a boil Target; then its Input probe; no pump');
  // every other row starts on None: a probe with a vessel word that no heater runs on is not guessed (OakBarn Brewery, 2026-12-12)
  const lone = portsFromFile({ ...f, elements: [...f.elements, { name: 'BR_3_T', type: 'temperature', sensor: 'pt100', device: 'B', channel: 3, bru: { name: 'Mash Temp' } }] }).items.find(i => i.name === 'Mash Temp');
  assert.equal(roleGuesses([...p.items, lone])[lone.key], undefined, 'a probe alone is not guessed');
  // the rows in vessel order: BK first, each heater with its probe under it, then HLT ..., None last
  const { vesselPartOrder, vesselPartItems } = await import('../public/importports.js');
  const all = [...p.items, lone], r = { ...roleGuesses(all) }; r[lone.key] = 'none';
  assert.deepEqual(vesselPartOrder(vesselPartItems(all), r).map(i => i.key), [g2.key, t2.key, g.key, t.key, lone.key]);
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
{ const { importBruControl } = await import('../lib/bruimport.js');
  const { temperatureFrom } = await import('../lib/sensors.js');
  const { applyCalibrations } = await import('../public/calibrations.js');
  const port = (kind, id, n, inner = '') => `<DevicePort i:type="${kind}"><ID>${id}</ID><Number>${n}</Number>${inner}</DevicePort>`;
  const el = (id, name, p, disp = '') => `<Element i:type="DeviceElement"><ID>${id}</ID><Name>${name}</Name>${disp ? `<DisplayName>${disp}</DisplayName>` : ''}<PortID>${p}</PortID></Element>`;
  const sh = `<CalValue><Calibrations><Calibration i:type="SteinhartHartCalibration"><Enabled>true</Enabled><A>0.001137155</A><B>0.00023259496</B><C>0.0000000954</C><Resistor>9960</Resistor></Calibration><Calibration i:type="KelvinToFahrenheitCalibration"><Enabled>true</Enabled></Calibration></Calibrations></CalValue>`;
  const xml = `<Configuration><Devices><Device><Name>Brewery</Name><Interface>Serial</Interface><SerialPort>COM3</SerialPort><TypeName>Mega</TypeName><ID>d1</ID><Ports>
    ${port('AnalogInPort', 'a57', 57, sh)}${port('AnalogInPort', 'a62', 62)}
    ${port('DigitalOutPort', 'v39', 39)}${port('DigitalOutPort', 'v38', 38)}${port('DigitalOutPort', 'v3', 3)}${port('DigitalOutPort', 'v2', 2)}${port('DigitalOutPort', 'p36', 36)}
    ${port('HysteresisPort', 'h5', 5, '<Target>185</Target><InputPortID>a57</InputPortID>')}${port('PWMOutPort', 'w5', 5)}${port('PWMOutPort', 'w9', 9)}
    </Ports></Device></Devices><Workspaces><Workspace><Name>Brew</Name><Elements>
    ${el('e1', 'MB_57_10kBigMac_B1', 'a57', 'Big Mac °F')}${el('e2', 'MB_62_Volume', 'a62', 'Volume')}
    ${el('e3', 'VGC_39_Back_Drain_On_B1', 'v39')}${el('e4', 'VGC_38_Back_Drain_Off_V1', 'v38')}${el('e5', 'VGC_3_do_RedPumpValve_On_B1', 'v3')}${el('e6', 'VGC_2_do_RedPumpValve_Off_V1', 'v2')}
    ${el('e7', 'MB_36_do_RedPump_B1', 'p36', 'Red Pump')}${el('e8', 'MB_05_Hys_BigMac_H', 'h5', 'Big Mac Hys')}${el('e9', 'MB_05_PWM_BigMac', 'w5')}${el('e10', 'MB_09_PWM_RIMs', 'w9')}
    </Elements></Workspace></Workspaces></Configuration>`;
  const els = importBruControl(xml).conv.elements, by = n => els.find(e => e.bru?.name === n);
  // a 10K thermistor: an NTC Temperature Probe with its own Steinhart-Hart numbers, reading what BruControl read
  const t = by('MB_57_10kBigMac_B1');
  assert.deepEqual([t.type, t.sensor, t.series, t.shA, t.shB, t.shC, t.units, t.calibrations], ['temperature', 'ntc', 9960, 0.001137155, 0.00023259496, 0.0000000954, '°F', undefined], 'a Steinhart-Hart Analog In is an NTC probe');
  const raw = 400, want = applyCalibrations([{ type: 'steinhartHart', a: 0.001137155, b: 0.00023259496, c: 0.0000000954, resistor: 9960 }, { type: 'kelvinToFahrenheit' }], raw);
  assert.ok(Math.abs(temperatureFrom(t, 'A', raw) - want) < 1e-9, 'the probe reads as BruControl did');
  assert.equal(by('MB_62_Volume').type, 'analogIn', 'an Analog In without a thermistor stays an Analog In');
  // a valve with an Open and a Close circuit: one Motorized Valve, Dual Throw second Port = the Close circuit
  const v = by('VGC_39_Back_Drain_On_B1');
  assert.deepEqual([v.subtype, v.channel, v.dualThrowChannel, v.label, v.bru.closePort.name], ['valve', 39, 38, 'Back Drain', 'VGC_38_Back_Drain_Off_V1'], 'an On and Off pair is one valve');
  assert.ok(!by('VGC_38_Back_Drain_Off_V1'), 'the Off one is its Close Port, not a Device');
  const rv = by('VGC_3_do_RedPumpValve_On_B1');
  assert.deepEqual([rv.subtype, rv.dualThrowChannel, rv.label], ['valve', 2, 'Red Pump Valve'], 'a Pump Valve is a valve, not a pump');
  assert.equal(by('MB_36_do_RedPump_B1').subtype, 'pump', 'a pump is still a pump');
  // a PWM output on a port with a Hysteresis: one Heating Element with both methods (Rule 6.19); a PWM alone stays
  const h = els.filter(e => e.channel === 5 && e.type !== 'temperature');
  assert.equal(h.length, 1, 'one Device on port 5');
  assert.deepEqual([h[0].subtype, h[0].heatMethod, h[0].heatControls.map(c => c.method)], ['element', 'hysteresis', ['Hysteresis', 'PWM']], 'Hysteresis + PWM = one Heating Element');
  assert.equal(by('MB_09_PWM_RIMs').type, 'pwmOut', 'a PWM output alone stays as it is'); }
{ const { vesselProposal, proposalAnswers } = await import('../public/importports.js');
  const items = [{ key: 'B|57', name: 'MB_57', display: 'Big Mac °F', type: 'temperature', sensor: 'ntc', also: [] },
    { key: 'B|5', name: 'MB_05_Hys_BigMac_H', display: 'Big Mac Hys', type: 'digitalOut', subtype: 'element', method: 'hysteresis', probe: 'B|57', also: [] },
    { key: 'B|55', name: 'MB_55', display: 'Brew Kettle °F', type: 'temperature', also: [] },
    { key: 'B|24', name: 'MB_24_do_BrewKettleBurner_B1', display: '', type: 'digitalOut', also: [] },
    { key: 'B|60', name: 'MB_60', display: 'Mash Tun Out °F', type: 'temperature', also: [] },
    { key: 'V|39', name: 'VGC_39_Back_Drain_On', display: '', type: 'digitalOut', subtype: 'valve', also: [] }];
  const roles = { 'B|57': 'hlt', 'B|5': 'hlt', 'B|55': 'bk', 'B|24': 'bk', 'B|60': 'mlt', 'V|39': 'mlt' };
  const p = vesselProposal(items, roles);
  assert.deepEqual(p.map(v => [v.use, v.heat, v.sky, v.label, v.heater, v.probe]), [
    ['hlt', 'element', true, 'Big Mac', 'B|5', 'B|57'],
    ['mlt', '', false, 'Mash Tun Out', null, 'B|60'],
    ['bk', 'gasburner', true, 'Brew Kettle', 'B|24', 'B|55']], 'one vessel per use, in brewing order; a valve is not a heater, an output named Burner is');
  items[3].name = 'MB_24_do_Out'; assert.equal(vesselProposal(items, roles)[2].heat, '', 'a plain output is not a heater');
  items[3].name = 'MB_24_do_BrewKettleBurner_B1'; items[3].type = 'hysteresis';
  assert.equal(vesselProposal(items, roles)[2].heat, 'gasburner', 'a burner by its name is a Brewery Gas Burner');
  const a = proposalAnswers(vesselProposal(items, roles));
  assert.deepEqual([a.vesselCount, a.v1Use, a.v1Heat, a.v1Skynet, a.v1Label, a.v2Use, a.v2Heat, a.v3Heat], ['3', 'hlt', 'element', true, 'Big Mac', 'mlt', undefined, 'gasburner'], 'the proposal as Interview answers');
  assert.deepEqual(proposalAnswers([{ use: 'bk', heat: 'element', sky: true, label: 'Kettle' }]), { vesselCount: '1', vesselHeat: 'element', vesselSkynet: true, vesselLabel: 'Kettle' }, 'one vessel has no Use question');
  assert.deepEqual(proposalAnswers([]), {}, 'nothing ticked: nothing proposed'); }
console.log('importports guesses and SPI RTD tests passed');
// What each On / Off Port runs and Names (OakBarn Brewery, 2026-12-12): the None rows get a kind; the Label starts on the Display Name
{ const { onOffItems, kindGuesses, startLabel, startVoice, importSuggested, importPortsClean } = await import('../public/importports.js');
  const items = [{ key: 'B|24', name: 'MB_24_do_RedPump_B1', display: 'Red Pump', type: 'digitalOut', subtype: 'pump', port: '24', iface: 'B', also: [] },
    { key: 'B|39', name: 'VGC_39_Back_Drain_On_B1', display: '', type: 'digitalOut', subtype: 'valve', port: '39', iface: 'B', also: [] },
    { key: 'B|28', name: 'MB_28_do_ManualAlarm_Light', display: 'Alarm @ Light', type: 'digitalOut', port: '28', iface: 'B', also: [] },
    { key: 'B|30', name: 'Thing', display: '', type: 'digitalOut', port: '30', iface: 'B', also: [] },
    { key: 'B|5', name: 'MB_05_Hys', display: 'Big Mac', type: 'digitalOut', subtype: 'element', method: 'hysteresis', port: '5', iface: 'B', also: [] }];
  const rows = onOffItems(items, { 'B|39': 'none', 'B|30': 'bk' });
  assert.deepEqual(rows.map(i => i.key), ['B|24', 'B|39', 'B|28'], 'On / Off outputs on None (or not on Vessel parts); not a heater, not one ticked to a vessel');
  assert.deepEqual(kindGuesses(items, { 'B|39': 'none' }), { 'B|24': 'pump', 'B|39': 'valve', 'B|28': 'light' }, 'a pump or valve the Importer found, else one word of its name; no word: no guess');
  assert.equal(startLabel(items[2]), 'Alarm Light', 'the Label starts on the Display Name (@ becomes a space)');
  assert.equal(startLabel(items[1]), 'VGC_39_Back_Drain_On_B1', 'a blank Display Name: the Label starts on the imported Name (never blank)');
  assert.equal(startLabel(items[1], { 'B|39': '' }), 'VGC_39_Back_Drain_On_B1', 'a blank Label kept from an earlier Save starts on the imported Name');
  assert.equal(startVoice(items[1], { 'B|39': '' }, { 'B|39': '' }), 'VGC_39_Back_Drain_On_B1', 'its blank Voice Command follows the Label again');
  assert.equal(startVoice(items[2], { 'B|28': 'Mine' }, { 'B|28': '' }), '', 'a Voice Command left blank on purpose stays blank');
  assert.equal(startLabel(items[2], { 'B|28': 'Mine' }), 'Mine');
  assert.equal(importSuggested(items[0], 'BR', 'Red Pump', 'pump'), 'BR_24_DO@Pump_Red~Pump');
  // a Light alone named for an alarm is an Alarm Light, Light Only (OakBarn Brewery, 2026-12-31, Rule 6.63)
  assert.equal(importSuggested(items[2], 'BR', 'Alarm Light', 'light'), 'BR_28_DO@ALight_Alarm~Light');
  assert.equal(importSuggested(items[3], 'BR', 'Panel Light', 'light'), 'BR_30_DO@Light_Panel~Light');
  const c = importPortsClean({ file: 'f', items, picks: {}, roles: {}, kinds: { 'B|24': 'pump', 'B|9': 'pump', 'B|28': 'nope' }, labels: { 'B|28': 'A~b' } });
  assert.deepEqual([c.kinds, c.labels], [{ 'B|24': 'pump' }, { 'B|28': 'A b' }], 'kept: only known items and kinds'); }
console.log('importports On / Off kinds and Names tests passed');
// Two vessels of one use (OakBarn Brewery, 2026-12-12: "if More than one BK, Pop up BK1 (with Vessel Name) and BK2"): which one each row is
{ const { repeatedUses, repeatedWords, rolePicks, importPortsClean } = await import('../public/importports.js');
  const a = { vesselCount: '3', v1Use: 'bk', v1Label: 'Kettle', v2Use: 'hlt', v2Label: 'HLT', v3Use: 'bk', v3Label: '' };
  const r = repeatedUses(a);
  assert.deepEqual(r, { bk: [{ t: 'v1', n: 1, label: 'Kettle' }, { t: 'v3', n: 2, label: 'Vessel 3' }] }, 'only a use two vessels share');
  assert.deepEqual(repeatedUses({ vesselCount: '1', vesselUse: 'bk' }), {});
  assert.equal(repeatedWords('bk', r.bk[1]), 'BK 2 (Vessel 3)');
  const items = [{ key: 'B|1', iface: 'B', type: 'temperature' }, { key: 'B|2', iface: 'B', type: 'temperature' }];
  const list = [{ id: 'v1_probe', t: 'v1', kind: 'probe' }, { id: 'v3_probe', t: 'v3', kind: 'probe' }];
  const ip = { items, picks: {}, roles: { 'B|1': 'bk', 'B|2': 'bk' } };
  assert.deepEqual(rolePicks(a, list, ip), {}, 'no vessel picked: two fit, the brewer picks');
  assert.deepEqual(rolePicks(a, list, { ...ip, vessels: { 'B|1': 'v3', 'B|2': 'v1' } }), { v1_probe: 'B|2', v3_probe: 'B|1' }, 'each goes to its own BK');
  assert.deepEqual(rolePicks(a, list, { items: [items[0]], picks: {}, roles: { 'B|1': 'bk' } }), {}, 'one row, no vessel picked: not put on BK 1');
  const c = importPortsClean({ ...ip, vessels: { 'B|1': 'v3', 'B|2': 'x', 'B|9': 'v1' } });
  assert.deepEqual(c.vessels, { 'B|1': 'v3' }, 'kept: only known items with a vessel'); }
console.log('importports two vessels of one use tests passed');
// The Voice Command on the Names pop-up (OakBarn Brewery, 2026-12-12: "I want the Degrees F to be displayed on the screen but the Voice
// command to be Temperature"): from the Label, a °F said as Temperature; Unique; reserved refused
{ const { voiceFromLabel, voiceProblems, startVoice, startFromItem, importPortsClean } = await import('../public/importports.js');
  assert.equal(voiceFromLabel('Brew Kettle °F'), 'Brew Kettle Temperature');
  assert.equal(voiceFromLabel('Mash Tun Out °C'), 'Mash Tun Out Temperature');
  assert.equal(voiceFromLabel('HLT°'), 'HLT Temperature');
  assert.equal(voiceFromLabel('Red Pump'), 'Red Pump');
  assert.equal(voiceFromLabel('Brew Kettle Burner Lit?'), 'Brew Kettle Burner Lit');
  assert.equal(startVoice({ key: 'a', display: 'Big Mac °F' }), 'Big Mac Temperature');
  assert.equal(startVoice({ key: 'a', display: 'Big Mac °F' }, {}, { a: 'Mac' }), 'Mac', 'a saved one wins');
  const bad = voiceProblems({ a: 'Red Pump', b: 'red  pump', c: 'Done', d: '' });
  assert.deepEqual(Object.keys(bad).sort(), ['a', 'b', 'c'], 'two the same and a reserved one; blank is fine');
  const e = startFromItem({}, { iface: 'B', port: 3, display: 'X °F' }, 'X °F', 'X Temperature');
  assert.equal(e.apiName, 'X Temperature');
  assert.equal(startFromItem({}, { iface: 'B', port: 3 }, 'X', 'Done').apiName, undefined, 'a reserved one is not set');
  assert.deepEqual(importPortsClean({ items: [{ key: 'k', iface: 'B' }], voices: { k: ' A  b ', z: 'Q' } }).voices, { k: 'A b' }); }
console.log('importports Voice Command tests passed');
// a clash cleared: the first keeps it, a later one the same or a reserved one is made blank (OakBarn Brewery, 2026-12-12: "remove the
// offending data in the field")
{ const { clearVoiceClashes } = await import('../public/importports.js');
  const r = clearVoiceClashes(['a', 'b', 'c', 'd'], { a: 'Cooling Water Temperature', b: 'cooling water  temperature', c: 'Done', d: 'Red Pump' });
  assert.deepEqual(r.voices, { a: 'Cooling Water Temperature', b: '', c: '', d: 'Red Pump' });
  assert.deepEqual(r.cleared.map(x => [x.key, x.why === 'a']), [['b', true], ['c', false]]); }
console.log('importports Voice Command clash tests passed');
// Only probes, heaters, gas valves and igniters take a vessel tick; an Igniter follows its Gas Valve (OakBarn Brewery, 2026-12-12)
{ const { vesselTickable, igniterValves, roleGuesses, rolePicks, importPortsClean, vesselPartOrder, vesselPartItems } = await import('../public/importports.js');
  const it = (key, type, name, extra = {}) => ({ key, iface: 'B', type, name, ...extra });
  const items = [it('B|24', 'digitalOut', 'MB_24_do_BrewKettleBurner_B1'), it('B|23', 'digitalOut', 'MB_23_do_BrewKettleIgnitor_Wo1', { display: 'Brew Kettle Ignitor' }),
    it('B|25', 'digitalOut', 'MB_25_do_LittleMacBurner_B1'), it('B|22', 'digitalOut', 'MB_22_do_LittleMacIgnitor_Wo1'),
    it('B|41', 'digitalOut', 'VGC_41_do_BrewKettleIsolation_On_B1', { subtype: 'valve' }), it('B|36', 'digitalOut', 'MB_36_do_RedPump_B1', { subtype: 'pump' }),
    it('B|55', 'temperature', 'MB_55_10K_Brew_Kettle_B1'), it('B|26', 'digitalOut', 'MB_26_do_HotBreakFan_B1')];
  assert.deepEqual(items.map(vesselTickable), [true, true, true, true, false, false, true, false], 'valves, pumps, fans: no vessel tick');
  assert.deepEqual(igniterValves(items), { 'B|23': 'B|24', 'B|22': 'B|25' }, 'each Igniter and its Gas Valve by name');
  const g = roleGuesses(items, {}); assert.equal(g['B|24'], 'bk'); assert.equal(g['B|23'], 'bk', 'the Igniter follows the valve');
  const roles = { 'B|24': 'bk', 'B|23': 'bk', 'B|55': 'bk' };
  assert.deepEqual(vesselPartOrder(vesselPartItems(items), roles).slice(0, 2).map(x => x.key), ['B|24', 'B|23'], 'the Igniter right under its valve');
  const list = [{ id: 'vessel_burner', t: 'vessel', k: 'burner', kind: 'valve' }, { id: 'vessel_igniter', t: 'vessel', k: 'igniter', kind: 'relay' }, { id: 'vessel_probe', t: 'vessel', k: 'probe', kind: 'probe' }];
  assert.deepEqual(rolePicks({ vesselCount: '1' }, list, { items, picks: {}, roles }), { vessel_burner: 'B|24', vessel_igniter: 'B|23', vessel_probe: 'B|55' });
  assert.equal(importPortsClean({ items, roles: { 'B|41': 'bk', 'B|24': 'bk' } }).roles['B|41'], 'none', 'a valve loses a vessel tick'); }
console.log('importports vessel ticks limited tests passed');
// A Contactor follows the Heating Element it powers (OakBarn Brewery, 2026-12-12: "What about contactors associated with a Heating Element?")
{ const { heaterContactors, roleGuesses, rolePicks, onOffItems } = await import('../public/importports.js');
  const it = (key, type, name, extra = {}) => ({ key, iface: 'B', type, name, ...extra });
  const items = [it('B|14', 'digitalOut', 'MB_14_do_RIMs_Contactor_Heat', { display: 'RIMs Contactor' }), it('B|9', 'pwmOut', 'MB_09_PWM_RIMs_Heat', { display: 'RIMs PWM' }),
    it('B|17', 'digitalOut', 'MB_17_do_BigMac2Contactor_Wo1', { display: 'Big Mac Contactor' }), it('B|5', 'digitalOut', 'MB_05_Hys_BigMac_H', { subtype: 'element', method: 'hysteresis', display: 'Big Mac Hystersis' }),
    it('B|2', 'digitalOut', 'old_MB_02_Duty80_BigMacElement2_Wo1', { subtype: 'element', method: 'dutyCycle', display: 'Old Big Mac Duty Cyle' }), it('B|15', 'digitalOut', 'oldMB_15_do_QuadzillaContactor_Wo1'), it('B|7', 'digitalOut', 'MB_07_PID_Quadzilla_WO1', { subtype: 'element', method: 'pid' }),
    it('B|30', 'digitalOut', 'Spare_Contactor')];
  assert.deepEqual(heaterContactors(items), { 'B|14': 'B|9', 'B|17': 'B|5', 'B|15': 'B|7' }, 'each by its name words; no heater found: none');
  const g = roleGuesses(items, { 'B|5': 'mlt' }); assert.equal(g['B|17'], 'mlt', 'the contactor follows its heater');
  assert.ok(onOffItems(items, { 'B|17': 'mlt' }).some(x => x.key === 'B|17'), 'still asked what it is on the On / Off pop-up');
  const list = [{ id: 'v1_element', t: 'v1', k: 'element', kind: 'element' }];
  assert.deepEqual(rolePicks({ vesselCount: '2', v1Use: 'mlt', v2Use: 'bk' }, list, { items, picks: {}, roles: { 'B|5': 'mlt', 'B|17': 'mlt' } }), { v1_element: 'B|5' }, 'the Heating Element never takes its contactor'); }
console.log('importports contactor tests passed');
{ const { heaterContactors } = await import('../public/importports.js');
  const it = (key, name) => ({ key, iface: 'B', type: 'digitalOut', subtype: 'element', method: 'pid', name });
  assert.deepEqual(heaterContactors([{ key: 'c', iface: 'B', type: 'digitalOut', name: 'Mac_Contactor' }, it('a', 'Mac_PID'), it('b', 'Mac_Duty')]), {}, 'two heaters fit the same: none, the brewer ticks it'); }
{ const { matchChoices } = await import('../public/importports.js');
  const p = (key, name, display, iface = 'B') => ({ key, iface, type: 'temperature', sensor: 'ntc', name, display });
  const items = [p('B|55', 'MB_55_10K_Brew_Kettle_B1', 'Brew Kettle °F'), p('B|60', 'MB_60_10K_MLT_Out_B1', 'Mash Tun Out °F'), p('B|59', 'MB_59_10K_MashReturn_B1', 'Mash Return °F'),
    p('V|3', 'X_3_Probe', 'Far', 'V'), { key: 'B|5', iface: 'B', type: 'digitalOut', name: 'Pump' }];
  const r = matchChoices({ id: 'v2_probe', k: 'probe', kind: 'probe', owner: 'Mash Tun' }, items, new Map([['B|55', 'v1_probe']]), new Set(['B']));
  assert.deepEqual(r.best.map(i => i.key), ['B|60', 'B|59'], 'free probes, the ones sharing the vessel\'s words first');
  assert.deepEqual(r.busy.map(i => i.key), ['B|55', 'V|3'], 'taken by another row, or its Interface not used');
  assert.deepEqual(r.rest, [], 'a probe row offers no item that is not a temperature');
  const own = matchChoices({ id: 'v1_probe', k: 'probe', kind: 'probe', owner: 'Brew Kettle' }, items, new Map([['B|55', 'v1_probe']]), new Set(['B']));
  assert.equal(own.best[0].key, 'B|55', 'the row\'s own pick stays available, first');
  const outs = [{ key: 'B|24', iface: 'B', type: 'digitalOut', name: 'MB_24_do_BrewKettleBurner_B1' }, { key: 'B|23', iface: 'B', type: 'digitalOut', name: 'MB_23_do_BrewKettleIgnitor_Wo1' },
    { key: 'B|36', iface: 'B', type: 'digitalOut', name: 'MB_36_do_RedPump_B1' }, { key: 'B|5', iface: 'B', type: 'digitalOut', subtype: 'element', method: 'hys', name: 'MB_05_Hys_BigMac_H' }];
  const g = matchChoices({ id: 'v1_burner', k: 'burner', kind: 'valve', owner: 'Brew Kettle' }, outs, new Map(), new Set(['B']));
  assert.deepEqual(g.best.map(i => i.key), ['B|24'], 'a gas valve row: the gas valves');
  assert.deepEqual(matchChoices({ id: 'v1_igniter', k: 'igniter', kind: 'relay', owner: 'Brew Kettle' }, outs, new Map(), new Set(['B'])).best.map(i => i.key), ['B|23'], 'an igniter row: the igniters');
  assert.deepEqual(matchChoices({ id: 'v3_element', k: 'element', kind: 'element', owner: 'Big Mac' }, outs, new Map(), new Set(['B'])).best.map(i => i.key), ['B|5'], 'a Heating Element row: the heaters');
  assert.deepEqual(matchChoices({ id: 'p1_pump', k: 'pump', kind: 'pump', owner: 'Pump 1' }, outs, new Map(), new Set(['B']), { 'B|36': 'pump' }).best.map(i => i.key), ['B|36'], 'a pump row: the Ports ticked Pump'); }
console.log('importports match choices tests passed');
{ const { namePicks } = await import('../public/importports.js');
  const p = (key, name, display, iface = 'B') => ({ key, iface, type: 'temperature', sensor: 'ntc', name, display });
  const d = (key, name, display, extra = {}) => ({ key, iface: 'B', type: 'digitalOut', name, display, ...extra });
  const items = [p('B|55', 'MB_55_10K_Brew_Kettle_B1', 'Brew Kettle °F'), p('B|60', 'MB_60_10K_MLT_Out_B1', 'Mash Tun Out  °F'), p('B|59', 'MB_59_10K_MashReturn_B1', 'Mash Return °F'),
    p('B|58', 'MB_58_10KRadiator_B1', 'Radiator °F'), p('I|1w1_1', 'OneW_200_RadiatorBody_B1', 'Radiator Body  °F', 'B'),
    d('B|32', 'MB_32_do_WhitePump_B1', 'White Pump'), d('B|34', 'MB_34_do_GreenPump_B1', 'Green Pump'), d('V|39', 'VGC_39_Back_Drain_On_B1', '', { iface: 'V' })];
  const lab = { v2: 'Mash Tun', v5: 'Radiator', v6: 'Brewzilla', p1: 'White Pump', p2: 'Green Pump' };
  const list = [{ id: 'v2_probe', t: 'v2', k: 'probe', kind: 'probe', words: 'Temperature Probe' }, { id: 'v2_spargeProbe', t: 'v2', k: 'spargeProbe', kind: 'probe', words: 'Sparge Return Temperature Probe' },
    { id: 'v5_probe', t: 'v5', k: 'probe', kind: 'probe', words: 'Temperature Probe' }, { id: 'v6_probe', t: 'v6', k: 'probe', kind: 'probe', words: 'Temperature Probe' },
    { id: 'p1_pump', t: 'p1', k: 'pump', kind: 'pump', words: 'Pump' }, { id: 'p2_pump', t: 'p2', k: 'pump', kind: 'pump', words: 'Pump' }];
  const ip = { items, picks: {}, kinds: { 'B|32': 'pump', 'B|34': 'pump' } };
  const got = namePicks(list, ip, new Set(['B', 'V']), t => lab[t]);
  assert.deepEqual(got, { v2_probe: 'B|60', v2_spargeProbe: 'B|59', v5_probe: 'B|58', p1_pump: 'B|32', p2_pump: 'B|34' }, 'each row filled from the names; Brewzilla has no match, never the valve');
  assert.deepEqual(namePicks(list, { ...ip, none: ['p1_pump'] }, new Set(['B']), t => lab[t]).p1_pump, undefined, 'a row set to none by the brewer stays empty'); }
console.log('importports name picks tests passed');

// The Manifold Grid from the import (Rule 5.48): each motorized valve and pump where it sat, the vessels over their probes, Ports kept
import { gridFromImport, gridModelFromImport, gridItems } from '../public/importports.js';
import { MG, mgToFile, mgFromFile, mgSvg } from '../public/manifoldgrid.js';
{ const f = { schema: { devices: [{ name: 'VG', id: 'VG', board: 'grandCentral', connection: 'serial' }, { name: 'BR', id: 'BR', board: 'mega', connection: 'serial' }], workspaces: [{ name: 'B1' }, { name: 'Other' }],
    elements: [
      { name: 'v1', type: 'digitalOut', subtype: 'valve', device: 'VG', channel: 39, dualThrowChannel: 38, workspace: 'B1', x: 100, y: 500, w: 50, h: 50, label: 'Back Drain', bru: { name: 'VGC_39_Back_Drain_On' } },
      { name: 'v2', type: 'digitalOut', subtype: 'valve', device: 'VG', channel: 5, dualThrowChannel: 4, workspace: 'B1', x: 1100, y: 500, w: 50, h: 50, label: 'Ferment Fill', bru: { name: 'VGC_5_FermentFill_On' } },
      { name: 'v3', type: 'digitalOut', subtype: 'valve', device: 'VG', channel: 7, workspace: 'B1', x: 1102, y: 502, w: 50, h: 50, label: 'Same Spot', bru: { name: 'VGC_7' } },
      { name: 'p1', type: 'digitalOut', subtype: 'pump', device: 'BR', channel: 36, workspace: 'B1', x: 525, y: 700, w: 150, h: 150, label: 'Red Pump', bru: { name: 'MB_36', display: 'Red Pump' } },
      { name: 'p2', type: 'digitalOut', device: 'BR', channel: 33, workspace: 'Other', x: 0, y: 0, w: 150, h: 150, label: 'Odd Pump', bru: { name: 'MB_33' } },
      { name: 't1', type: 'temperature', sensor: 'ntc', device: 'BR', channel: 54, workspace: 'B1', x: 1000, y: 0, w: 250, h: 90, label: 'Kettle °F', bru: { name: 'BK T' } },
      { name: 'l1', type: 'digitalOut', device: 'BR', channel: 20, workspace: 'B1', x: 600, y: 600, label: 'Light', bru: { name: 'Light' } }] } };
  const ip = portsFromFile(f);
  const v1 = ip.items.find(it => it.port === '39');
  assert.deepEqual(v1.at, { ws: 'B1', x: 100, y: 500, w: 50, h: 50 }, 'an item keeps where it sat');
  assert.equal(v1.close, '38', 'a Dual Throw valve keeps its second Port'); assert.equal(v1.lbl, 'Back Drain');
  ip.kinds = { 'BR|33': 'pump' }; ip.roles = { 'BR|54': 'bk' };
  assert.deepEqual(gridItems(ip).map(it => it.port).sort(), ['33', '36', '39', '5', '7'], 'valves and pumps only, a pump picked on the On / Off pop-up too; never the light');
  const g = gridFromImport(ip);
  assert.equal(g.tab, 'B1'); assert.equal(g.placed, 6); assert.deepEqual(g.left, []);
  const at = n => g.file.circles.find(c => c.label === n);
  assert.deepEqual([at('Back Drain').col, at('Back Drain').row], [0, 2], 'the left-most, top-most valve: column 0, row 2');
  assert.deepEqual([at('Ferment Fill').col, at('Ferment Fill').row], [MG.cols - 1, 2], 'the right-most: the last column');
  assert.ok(at('Same Spot') && !(at('Same Spot').col === MG.cols - 1 && at('Same Spot').row === 2), 'two on one point: the second takes the nearest free one');
  assert.deepEqual([at('Red Pump').code, at('Red Pump').row], ['P', MG.rows - 1], 'the lowest is on the bottom row');
  assert.deepEqual(at('Back Drain').port, { iface: 'VG', port: '39', close: '38' });
  assert.equal(at('Odd Pump').row, MG.rows - 1, 'one on another Tab goes on a free point of the bottom row');
  assert.deepEqual([at('Kettle').code, at('Kettle').row], ['BK', 0], 'the vessel over its probe on row 0, its Label without °F');
  assert.equal(at('Kettle').port, undefined, 'a vessel has no Port');
  const r = gridModelFromImport(ip);
  assert.deepEqual(r.problems, []); assert.equal(r.m.nodes.length, 6);
  const back = mgFromFile(mgToFile(r.m)).m.nodes.find(n => n.label === 'Back Drain');
  assert.deepEqual(back.port, { iface: 'VG', port: '39', close: '38' }, 'Label and Port go through the file and back');
  assert.match(mgSvg(r.m), /<title>Back Drain: VG Port 39 \+ 38<\/title>/, 'hover a circle: its Label and Port');
  assert.equal(mgFromFile({ circles: [{ name: 'J1', code: 'J', col: 1, row: 1, label: 'x', port: { iface: 'VG', port: '2' } }] }).m.nodes[0].port, undefined, 'only an EV or P keeps a Port');
  assert.equal(gridFromImport({ items: [] }).placed, 0); }
console.log('importports manifold grid tests passed');

// the Importer's file list is read again from its folder while the pop-up is open (Rule 6.46)
{ const fs = await import('node:fs'); const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const f = app.slice(app.indexOf('async function ivPortsFile('), app.indexOf('const ivBoardWords'));
  assert.match(f, /for \(const k of \['mouseenter', 'focus'\]\) sb\.addEventListener\(k, \(\) => relist\(true\)\)/, 'mouse over or focus reads the folder again');
  assert.match(f, /setInterval\(\(\) => \{[^}]*relist\(true\)/, 'and every few seconds');
  assert.match(f, /shown\.finally\(\(\) => clearInterval\(tick\)\)/, 'stopped when the pop-up closes'); }
console.log('importports file list refresh tests passed');

// Vessel parts: names are hints (OakBarn Brewery, 2026-12-13 markup), heaters and probes listed first, alike names together
{ const { roleGuesses, vesselNames, vesselPartOrder, vesselPartItems, nameStem } = await import('../public/importports.js');
  const it = (key, name, type = 'digitalOut', x = {}) => ({ key, name, type, iface: 'B', port: key, ...x });
  const items = [it('28', 'MB_28_do_ManualAlarm_B1'), it('61', 'MB_61_10kWortOut_B1', 'temperature'), it('34', 'VGC_34_do_BigMac_Isolation_On_B1', 'digitalOut', { subtype: 'valve' }),
    it('57', 'MB_57_10kBigMac_B1', 'temperature', { display: 'Big Mac °F' }), it('3', 'VGC_3_do_RedPumpValve_On_B1', 'digitalOut', { subtype: 'valve' }), it('47', 'VGC_47_do_BigMacTangental_On_B1', 'digitalOut', { subtype: 'valve' }),
    it('55', 'MB_55_10K_Brew_Kettle_B1', 'temperature', { display: 'Brew Kettle °F' }), it('24', 'MB_24_do_BrewKettleBurner_B1'), it('5', 'MB_05_Hys_BigMac_H', 'digitalOut', { subtype: 'element', method: 'hysteresis', probe: '57' }),
    it('9', 'VGC_9_do_GasSolenoid_On_B1'), it('8', 'VGC_8_do_BluePumpValve_On_B1', 'digitalOut', { subtype: 'valve' })];
  assert.deepEqual(nameStem(items[3]), ['big', 'mac'], 'the part words dropped');
  const a = { vesselCount: '2', v1Label: 'Big Mac', v1Use: 'hlt', v2Label: 'Kettle', v2Use: 'bk' };
  assert.deepEqual(vesselNames(a), [{ label: 'Big Mac', role: 'hlt' }, { label: 'Kettle', role: 'bk' }]);
  const g = roleGuesses(items, {}, vesselNames(a));
  assert.equal(g['5'], 'hlt', 'a heater named after a vessel (BigMac: Big Mac, the HLT)'); assert.equal(g['57'], 'hlt', 'and its probe');
  assert.equal(g['24'], 'bk', 'a burner by its word'); assert.equal(g['55'], 'bk', 'a probe named like a heater (Brew Kettle °F, BrewKettleBurner)');
  assert.equal(g['34'], undefined, 'a valve is never guessed'); assert.equal(g['61'], undefined, 'a probe named like nothing');
  assert.equal(roleGuesses(items, {})['5'], undefined, 'no vessel named Big Mac: no guess from that name');
  assert.equal(roleGuesses(items, {}, [{ label: 'Big Mac', role: 'hlt' }, { label: 'Mac', role: 'mlt' }])['5'], undefined, 'two vessels fit: no guess');
  const order = vesselPartOrder(vesselPartItems(items), {}).map(x => x.key);
  assert.deepEqual(order.slice(0, 4), ['24', '55', '5', '57'], 'heaters first, each with its probe (its Input, else the one named like it)');
  assert.equal(order[4], '61', 'then the other probes'); assert.equal(order[5], '9', 'then the gas and solenoid valves');
  const rest = order.slice(6); assert.equal(Math.abs(rest.indexOf('34') - rest.indexOf('47')), 1, 'BigMac Isolation and BigMac Tangental together');
  assert.equal(Math.abs(rest.indexOf('3') - rest.indexOf('8')), 1, 'the Pump Valves together'); }
console.log('importports vessel parts name hints tests passed');
{ const fs = await import('node:fs'); const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /roleGuesses\(ip\.items, ip\.roles \|\| \{\}, vesselNames\(a\)\)/, 'Vessel parts guesses from the Interview vessels too');
  assert.match(app, /const rows = \[\.\.\.vesselPartOrder\(all\.filter\(it => !kinds\[it\.key\]\), \{\}\), \.\.\.vesselPartOrder\(all\.filter\(it => kinds\[it\.key\]\), \{\}\)\];/, 'On / Off: the rows with no tick first'); }
console.log('importports on/off order tests passed');

// Importer export: every Device and Widget gets its Voice Command from its Label; a duplicate is made blank (2026-12-18, Rule 15.4)
{ const { applyVoices } = await import('../public/importports.js');
  const els = [{ name: 'a', label: 'Red Pump' }, { name: 'b', label: 'red  pump' }, { name: 'c', label: 'Big Mac °F' }, { name: 'd', label: 'Brew Pump', apiName: 'Pump Two' }];
  const blank = applyVoices(els);
  assert.equal(els[0].apiName, 'Red Pump');
  assert.equal(els[1].apiName, undefined);
  assert.equal(els[2].apiName, 'Big Mac Temperature');
  assert.equal(els[3].apiName, 'Pump Two');
  assert.deepEqual(blank, [{ label: 'red  pump', voice: 'red pump', keptBy: 'Red Pump' }]);
  console.log('importer Voice Commands ok');
}
// The Label set in the Importer comes over to the Names pop-up (OakBarn Brewery, 2026-12-21: "Skynet Labels did not come over as I set in
// Importer but as they were before I changed any"): the file's element .label is the Importer's Skynet Label; .bru keeps BruControl's own
{ const { portsFromFile, startLabel, startVoice, startFromItem } = await import('../public/importports.js');
  const file = { devices: [{ name: 'BR', type: 'arduino-mega' }], elements: [
    { name: 'BR_2_TEMP@RTD_Mash~Tun~Temperature_BD', label: 'Mash Tun Temperature', type: 'temperature', sensor: 'pt100', device: 'BR', channel: 2, bru: { name: 'Mash Tun Temp', display: 'Mash Tun Temp' } },
    { name: 'BR_17_DO@Valve_Sgas_HLT~Burner_BD', label: 'HLT Burner', type: 'digitalOut', device: 'BR', channel: '17', bru: { name: 'HLT GAS Cntl', display: null } },
    { name: 'BR_1wire_1x1_Control~Box~Temperature_BD', label: 'Control Box Temperature', type: 'temperature', device: 'BR', probeIndex: 1, bru: { name: 'Cntl Box Temp', display: null } },
    { name: 'BR_25_DO@Pump_PUMP~1_BD', label: '', type: 'digitalOut', device: 'BR', channel: '25', bru: { name: 'PUMP 1', display: 'P One' } }] };
  const { items } = portsFromFile(file), by = n => items.find(it => it.name === n);
  assert.equal(startLabel(by('Mash Tun Temp')), 'Mash Tun Temperature', 'the Importer\'s Label, not the BruControl Display Name');
  assert.equal(startLabel(by('HLT GAS Cntl')), 'HLT Burner', 'the Importer\'s Label, not the BruControl Name');
  assert.equal(startLabel(by('Cntl Box Temp')), 'Control Box Temperature', 'a 1-Wire probe too');
  assert.equal(startLabel(by('PUMP 1')), 'P One', 'no Importer Label: the Display Name as before');
  assert.equal(startLabel(by('HLT GAS Cntl'), { [by('HLT GAS Cntl').key]: 'Mine' }), 'Mine', 'a Label typed on the Names pop-up still wins');
  assert.equal(startVoice(by('Mash Tun Temp')), 'Mash Tun Temperature', 'the Voice Command follows the Importer\'s Label');
  assert.equal(startFromItem({}, by('HLT GAS Cntl'))._ivBox.label, 'HLT Burner', 'a Device matched to it with no Names Save gets the Importer\'s Label');
  console.log('importer Labels carried into the Interview ok');
}
