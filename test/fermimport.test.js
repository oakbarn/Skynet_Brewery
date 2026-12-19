// The BruControl Import of a fermentor (OakBarn Brewery, 2026-11-10, Rule 6.30): a heating and a cooling Hysteresis on the same probe
// become ONE Fermentor Control that runs both outputs, and the two outputs keep their names and Ports
import assert from 'node:assert/strict';
import { importBruControl } from '../lib/bruimport.js';
import { FERM_TYPE, fermProblems } from '../public/fermentor.js';

const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance" xmlns:d="arr">
<Devices><Device><Name>Cellar</Name><Interface>Serial</Interface><SerialPort>4</SerialPort><TypeName>Mega 2560</TypeName><Enabled>true</Enabled>
 <Ports><DevicePort i:type="OWTempPort"><ID>t1</ID><Number>2</Number><SensorIndex>0</SensorIndex></DevicePort>
  <DevicePort i:type="HysteresisPort"><ID>h1</ID><Number>30</Number><InputPortID>t1</InputPortID><Target>64</Target><OnOffset>1.5</OnOffset><OnDelay>0</OnDelay></DevicePort>
  <DevicePort i:type="HysteresisPort"><ID>c1</ID><Number>31</Number><InputPortID>t1</InputPortID><Target>64</Target><OnOffset>-2</OnOffset><OnDelay>600</OnDelay></DevicePort>
 </Ports></Device></Devices>
<Workspaces><Workspace><Name>Ferm Room</Name><Elements>
 <Element i:type="DeviceElement"><ID>e1</ID><Name>FV1 Temp</Name><DisplayName>FV1</DisplayName><PortID>t1</PortID><X>10</X><Y>10</Y><Width>100</Width><Height>60</Height></Element>
 <Element i:type="DeviceElement"><ID>e2</ID><Name>FV1 Lamp</Name><PortID>h1</PortID><X>10</X><Y>100</Y><Width>100</Width><Height>60</Height></Element>
 <Element i:type="DeviceElement"><ID>e3</ID><Name>FV1 Freezer</Name><PortID>c1</PortID><X>200</X><Y>100</Y><Width>100</Width><Height>60</Height></Element>
</Elements></Workspace></Workspaces><Processes/></Configuration>`;

const r = importBruControl(xml), els = r.conv.elements;
const ferm = els.filter(e => e.type === FERM_TYPE);
assert.equal(ferm.length, 1, 'one Fermentor Control for the two Hysteresis controls on one probe');
const f = ferm[0], by = n => els.find(e => e.name === n);
const probe = els.find(e => e.bru?.name === 'FV1 Temp'), heat = by(f.heat), cool = by(f.cool);
assert.equal(f.input, probe.name, 'it reads the same probe');
assert.equal(heat.bru.name, 'FV1 Lamp'); assert.equal(cool.bru.name, 'FV1 Freezer');
assert.deepEqual([heat.type, heat.subtype, heat.heatMethod, heat.channel], ['digitalOut', 'element', 'onoff', 30], 'the heater is a Heating Element in Direct on its Port');
assert.deepEqual([cool.type, cool.subtype, cool.channel], ['digitalOut', undefined, 31], 'the cooling is a plain output on its Port');
assert.deepEqual([f.target, f.heatOffset, f.coolOffset, f.mode], [64, -1.5, 2, 'auto'], 'the Setpoint and both offsets come over');
assert.equal(f.coolDelay, 600, 'a longer BruControl On delay is kept');
assert.equal(f.heatDelay, 60, 'a shorter one gets the safe start');
assert.deepEqual(fermProblems(f, n => !!by(n)), [], 'it can be saved as it is');
assert.ok(r.conv.warnings.some(n => /Fermentor Control \(Rule 6\.30\)/.test(n)), 'it is listed in the Import notes');

// one Hysteresis alone stays as it was
const one = importBruControl(xml.replace(/<DevicePort i:type="HysteresisPort"><ID>c1<\/ID>.*?<\/DevicePort>/s, '').replace(/<Element i:type="DeviceElement"><ID>e3<\/ID>.*?<\/Element>/s, ''));
assert.equal(one.conv.elements.filter(e => e.type === FERM_TYPE).length, 0, 'a heater alone is not a fermentor');

// no Offset that says which (OakBarn Brewery, 2026-12-19, Abenaki): Heat and Cool both On Offset 0, targets 39.5 and 40.5 moved by a Script;
// the names say which, so it is still ONE Fermentor Control (the Interview starts it on Dead Band), Setpoint half way, Offsets half the gap
{
  const zero = xml.replace('<Target>64</Target><OnOffset>1.5</OnOffset>', '<Target>39.5</Target><OnOffset>0</OnOffset>').replace('<Target>64</Target><OnOffset>-2</OnOffset>', '<Target>40.5</Target><OnOffset>0</OnOffset>')
    .replace('<Name>FV1 Lamp</Name>', '<Name>Ferm1Heat</Name><DisplayName>HEAT</DisplayName>').replace('<Name>FV1 Freezer</Name>', '<Name>Ferm1Cool</Name><DisplayName>COOL</DisplayName>');
  const e0 = importBruControl(zero).conv.elements, f0 = e0.filter(e => e.type === FERM_TYPE);
  assert.equal(f0.length, 1, 'Heat and Cool by name on one probe: one Fermentor Control');
  const by0 = n => e0.find(e => e.name === n);
  assert.deepEqual([by0(f0[0].heat).bru.name, by0(f0[0].cool).bru.name], ['Ferm1Heat', 'Ferm1Cool']);
  assert.deepEqual([f0[0].target, f0[0].heatOffset, f0[0].coolOffset], [40, -0.5, 0.5], 'Setpoint 40, Offsets -0.5 and +0.5');
  assert.deepEqual(fermProblems(f0[0], n => !!by0(n)), [], 'it can be saved as it is');
  // names that do not say which, and no Offset: left as two Hysteresis controls (never guessed)
  const blind = zero.replace('<Name>Ferm1Heat</Name><DisplayName>HEAT</DisplayName>', '<Name>Out A</Name>').replace('<Name>Ferm1Cool</Name><DisplayName>COOL</DisplayName>', '<Name>Out B</Name>');
  assert.equal(importBruControl(blind).conv.elements.filter(e => e.type === FERM_TYPE).length, 0, 'nothing says which: not joined');
}
console.log('fermimport tests passed');

// 1-Wire probes are never shared (OakBarn Brewery, 2026-12-12: "the one wire are different virtual Ports and not the same"): two BruControl
// 1-Wire Ports with the same SensorIndex get their own probe numbers (Rule 6.37), and the Interview keeps them as two items
{
  const two = xml.replace('<DevicePort i:type="HysteresisPort"><ID>h1</ID>', '<DevicePort i:type="OWTempPort"><ID>t2</ID><Number>201</Number><SensorIndex>0</SensorIndex></DevicePort><DevicePort i:type="HysteresisPort"><ID>h1</ID>')
    .replace('<Element i:type="DeviceElement"><ID>e2</ID>', '<Element i:type="DeviceElement"><ID>e9</ID><Name>Radiator Temp</Name><PortID>t2</PortID><X>300</X><Y>10</Y><Width>100</Width><Height>60</Height></Element><Element i:type="DeviceElement"><ID>e2</ID>');
  const els2 = importBruControl(two).conv.elements;
  const a = els2.find(e => e.bru?.name === 'FV1 Temp'), b = els2.find(e => e.bru?.name === 'Radiator Temp');
  assert.deepEqual([a.probeIndex, b.probeIndex], [1, 2], 'the second probe with SensorIndex 0 gets the next free probe number');
  assert.notEqual(a.name, b.name);
  const { portsFromFile } = await import('../public/importports.js');
  // a file from the older Importer: both on 1w1_1
  const old = { schema: { devices: [{ name: 'Cellar', id: 'CE', board: 'mega' }], elements: [{ ...a, probeIndex: 1 }, { ...b, probeIndex: 1 }] } };
  const its = portsFromFile(old).items.filter(i => i.probeIndex);
  assert.deepEqual(its.map(i => [i.probeIndex, i.also.length]), [[1, 0], [2, 0]], 'never merged: the second gets 1w1_2');
}
console.log('1-Wire probes never shared tests passed');

// the Importer's Electric Temperature Control page (OakBarn Brewery, 2026-12-16: "when Both Heating and Cooling in Fermentation, Deadband
// Recommended"): the heater and the cooler of a Fermentor Control carry it, so their Primary Control is the Dead Band (heat and cool)
{
  const pi = r.report.portItems, lamp = pi.find(x => x.bru === 'FV1 Lamp'), fr = pi.find(x => x.bru === 'FV1 Freezer');
  assert.deepEqual([lamp.ferm, lamp.fermSide, lamp.fermWith], [f.label, 'heat', 'FV1 Freezer']);
  assert.deepEqual([fr.ferm, fr.fermSide, fr.fermWith], [f.label, 'cool', 'FV1 Lamp']);
  assert.equal(pi.find(x => x.bru === 'FV1 Temp').ferm, undefined, 'the probe is not one of them');
  console.log('fermentor Dead Band on the Importer page tests passed');
}
