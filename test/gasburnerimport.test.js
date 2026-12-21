// Gas burners from BruControl (OakBarn Brewery, 2026-12-19, his Importer Gas Burners page: "Fix this", "And a method to change it to a gas
// valve", "They are likely valves", "I want to change it on the confirmation page after it is selected. In Skynet"): a BruControl
// Hysteresis named for gas comes in as a Solenoid Gas Valve (DO@Valve_Sgas, the Burner, Rule 2.75); Comes in as can keep it a Heating Element
// (Gas burner); the Importer's Skynet Name column shows the same name the import makes; Skynet's Gas Burner Valve row takes such an item
import assert from 'node:assert/strict';
import { importBruControl } from '../lib/bruimport.js';
import { itemKind, guessPartDetails, PART_PAGES, burnerAsOf } from '../public/importer/connect.js';
import { matchChoices, itemFits, importSuggested } from '../public/importports.js';
import { isGasBurner, isSgasValve } from '../public/flameout.js';

const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices><Device><Name>BR</Name><Interface>Serial</Interface><Ports>
<DevicePort i:type="AnalogInPort"><ID>t1</ID><Number>54</Number></DevicePort>
<DevicePort i:type="HysteresisPort"><ID>h1</ID><Number>17</Number><InputPortID>t1</InputPortID><Target>170</Target><OnOffset>-2</OnOffset><OnDelay>0</OnDelay></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d1</ID><Number>18</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d2</ID><Number>19</Number></DevicePort></Ports></Device></Devices>
<Workspaces><Workspace><Name>Brew Day</Name><Elements>
<Element i:type="DeviceElement"><DisplayName>HLT Temp</DisplayName><ID>e1</ID><Name>HLT Temp</Name><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>t1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>HLT GAS Cntl</DisplayName><ID>e2</ID><Name>HLT GAS Cntl</Name><Width>100</Width><Height>60</Height><X>0</X><Y>100</Y><PortID>h1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>HLT Ignitor</DisplayName><ID>e3</ID><Name>HLT Ignitor</Name><Width>100</Width><Height>60</Height><X>0</X><Y>200</Y><PortID>d1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>Red Pump</DisplayName><ID>e4</ID><Name>Red Pump</Name><Width>100</Width><Height>60</Height><X>0</X><Y>300</Y><PortID>d2</PortID></Element>
</Elements></Workspace></Workspaces></Configuration>`;

{ // the Gas Burner (Rule 6.49): starts on the way BruControl ran it (Hysteresis), its settings kept for that Method
  const r = importBruControl(xml, { names: 'skynet', ids: { BR: 'BR' } }), by = n => r.conv.elements.find(e => e.bru.name === n);
  const g = by('HLT GAS Cntl');
  assert.equal(g.type, 'digitalOut'); assert.equal(g.subtype, 'valve'); assert.equal(g.typeCode, 'Valve_Sgas'); assert.equal(g.gasValve, 'solenoid');
  assert.ok(isSgasValve(g) && isGasBurner(g), 'a real Gas Burner in the Panel');
  assert.match(g.name, /^BR_17_DO@Valve_Sgas_HLT~GAS~Cntl_/, 'no Hys in its name');
  assert.equal(g.input, by('HLT Temp').name, 'its probe stays, for Flame Out');
  assert.equal(g.heatMethod, 'hysteresis'); assert.equal(g.target, 170); assert.equal(g.burnerKind, 'separate'); assert.equal(g.bru.control.method, 'hysteresis');
  assert.ok(r.conv.warnings.some(w => /one Gas Burner Device/.test(w) && /HLT GAS Cntl/.test(w)), 'listed in the Import notes');
  assert.equal(by('HLT Ignitor').subtype ?? '', '', 'an Igniter is not a burner');
  // the Importer page: its kind, Comes in as and the Skynet Name column made the same way as the name
  const it = r.report.portItems.find(i => i.bru === 'HLT GAS Cntl');
  assert.equal(itemKind(g), 'burner'); assert.equal(guessPartDetails(g, 'burner').as, 'hysteresis');
  assert.equal(it.pre, 'BR_17_DO@Valve_Sgas');
  const pump = r.report.portItems.find(i => i.bru === 'Red Pump');
  assert.ok(by('Red Pump').name.startsWith(pump.pre + '_'), 'every pre matches the name it makes (DO@Pump)');
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'burner').fields[0].list.map(([k]) => k), ['', 'onoff', 'hysteresis', 'dutyCycle', 'integrated']);
}
{ // Comes in as: every choice is the same Gas Burner Device, by its Method or Integrated
  for (const [pick, method, kind] of [['onoff', 'onoff', 'separate'], ['dutyCycle', 'dutyCycle', 'separate'], ['integrated', 'onoff', 'integrated']]) {
    const r = importBruControl(xml, { names: 'skynet', ids: { BR: 'BR' }, burnerAs: { e2: pick } }), g = r.conv.elements.find(e => e.bru.name === 'HLT GAS Cntl');
    assert.equal(g.subtype, 'valve'); assert.ok(isSgasValve(g)); assert.equal(g.heatMethod, method, pick); assert.equal(g.burnerKind, kind, pick);
    assert.match(g.name, /^BR_17_DO@Valve_Sgas_/);
  }
  // a BruControl PID burner starts on Hysteresis (no PID for gas)
  assert.equal(burnerAsOf('pid'), 'hysteresis'); assert.equal(burnerAsOf('deadband'), 'hysteresis'); assert.equal(burnerAsOf('dutyCycle'), 'dutyCycle');
}
{ // In Skynet: an older Importer file's Hysteresis gas burner is offered on the Gas Burner Valve row (Match each Device to a Port)
  const hys = { key: 'BR|17', name: 'BR_17_Hys_HLT~GAS~Cntl_BD', display: 'HLT GAS Cntl', type: 'hysteresis', gas: true, iface: 'BR', port: '17' };
  const ign = { key: 'BR|18', name: 'BR_18_DO_HLT~Ignitor_BD', display: 'HLT Ignitor', type: 'digitalOut', iface: 'BR', port: '18' };
  assert.ok(itemFits('valve', hys)); assert.ok(!itemFits('valve', { ...hys, type: 'temperature' }));
  const c = matchChoices({ id: 'v1_burner', k: 'burner', kind: 'valve', words: 'Gas Burner Valve', owner: 'HLT' }, [hys, ign], new Map(), new Set(['BR']));
  assert.deepEqual(c.best.map(i => i.key), ['BR|17']);
  assert.equal(importSuggested({ ...hys, type: 'digitalOut', subtype: 'valve' }, 'BR', 'HLT Burner'), 'BR_17_DO@Valve_Sgas_HLT~Burner');
}
console.log('gas burner import tests passed');
