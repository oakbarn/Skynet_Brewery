// BruControl Inspectors become Skynet Widgets in ☰ Menu > Import my Workspaces and Scripts (lib/inspectors.js, lib/ownimport.js,
// OakBarn Brewery 2026-12-20): the Widget by the kind of variable its Script makes, a Clone when it only copies a Device, a Picture
// Widget when it only showed a background picture; the Process from its Script sets the Widget.
import assert from 'node:assert/strict';
import { importBruControl } from '../lib/bruimport.js';
import { buildSchemaFile } from '../lib/importer.js';
import { compile } from '../lib/engine.js';
import { mergeOwnImport } from '../lib/ownimport.js';
import { inspectorPlan, addWidgetSets } from '../lib/inspectors.js';

// the plan, from the Script's text alone
assert.deepEqual(inspectorPlan('Delta', 'new value Delta\nDelta precision = 2\nDelta = "Mash" value - 3\n// Delta = 9').kind, 'value');
assert.equal(inspectorPlan('Delta', 'new value Delta\nDelta precision = 2').precision, 2);
assert.equal(inspectorPlan('S', 'new string S\nS = " "').constant, ' ', 'one plain text every time: no Process line needed');
assert.equal(inspectorPlan('S', 'new string S\nS = "a"\nS = "b"').constant, null);
assert.equal(inspectorPlan('T', 'new time T\nT = "Boil Timer" value').source, 'Boil Timer');
assert.equal(inspectorPlan('X', 'new datetime X').kind, 'datetime');
assert.equal(inspectorPlan('X', 'new onoff X').kind, 'onoff');
assert.equal(inspectorPlan('X', 'new string Y').decl, false, 'a variable its Script never makes');
assert.equal(inspectorPlan('X', 'if X == 2\nX = 0').sets.length, 1, '== is a test, not a set');
assert.deepEqual(addWidgetSets(['  z = x + y', 'if z == 2', 'z++'], [{ variable: 'z', widget: 'wgt_VAL_Z_FE' }]),
  ['  z = x + y', '  wgt_VAL_Z_FE = z', 'if z == 2', 'z++', 'wgt_VAL_Z_FE = z']);

const insp = (id, name, variable, extra = '') => `<Element i:type="ScriptElement"><Appearance>${extra}</Appearance><DisplayName>${name}</DisplayName><ID>${id}</ID><Name>${name}</Name>
  <UserControl>false</UserControl><X>10</X><Y>20</Y><Width>160</Width><Height>70</Height><ProcessID>pr1</ProcessID><VariableName>${variable}</VariableName></Element>`;
const pics = '<BackgroundImageIndex>0</BackgroundImageIndex><BackgroundImages xmlns:d="http://schemas.microsoft.com/2003/10/Serialization/Arrays"><d:string>C:\\Pics\\Arrow.png</d:string><d:string></d:string><d:string></d:string></BackgroundImages><NameVisibility>Hidden</NameVisibility>';
const xml = `\uFEFF<?xml version="1.0" encoding="utf-8"?>
<Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance">
  <Devices><Device><Name>Mega</Name><ID>d1</ID><Type>Arduino Mega</Type>
    <Ports><DevicePort i:type="DigitalOutPort"><ID>p1</ID><Number>22</Number></DevicePort></Ports></Device></Devices>
  <Workspaces><Workspace><Name>Brew Day</Name><Elements>
    <Element i:type="DeviceElement"><ID>e1</ID><Name>Pump One</Name><DisplayName>Pump One</DisplayName><PortID>p1</PortID><X>100</X><Y>200</Y></Element>
    ${insp('i1', 'Brew Status', 'BrewStatus')}${insp('i2', 'Mash Delta', 'Delta')}${insp('i3', 'Step Time', 'StepT')}${insp('i4', 'Started', 'StartedAt')}
    ${insp('i5', 'Pump Lamp', 'PumpOn')}${insp('i6', 'Pump Copy', 'PumpCopy')}${insp('i7', 'Arrow Pix', 'vSBlank', pics)}${insp('i8', 'Hop 1', 'vSNever')}
    <Element i:type="ScriptElement"><DisplayName>Run</DisplayName><ID>s1</ID><Name>Run</Name><ProcessID>pr1</ProcessID><VariableName></VariableName></Element>
  </Elements></Workspace></Workspaces>
  <Processes><Process><AutoStart>false</AutoStart><ID>pr1</ID><Name>Main Brew</Name><Script>new string BrewStatus
new value Delta
new time StepT
new datetime StartedAt
new onoff PumpOn
new string vSBlank
new value PumpCopy
Delta precision = 2
vSBlank = " "
BrewStatus = "Mashing"
Delta = 5 - 2
PumpOn = true
PumpCopy = "Pump One" value
"Arrow Pix" background = 1
BrewStatus = "Boil"</Script></Process></Processes>
</Configuration>`;

const conv = importBruControl(xml, { copy: false }).conv;
// the Importer only carries an Inspector's background pictures, for this later step
assert.ok(conv.elements.find(e => e.bru?.name === 'Arrow Pix').bru.pictures.bg[0], 'its background picture rides along');
const file = buildSchemaFile(conv, { name: 'MyBrewery', source: 'MyBrewery.brucfg' });
const r = mergeOwnImport({ devices: [], workspaces: [], elements: [], graphics: [], autostart: [] }, file, { source: 'MyBrewery.brucfg', date: '2026-12-20' });
const s = r.schema, byBru = n => [...s.elements, ...s.graphics].find(x => x.bru?.name === n);
const as = Object.fromEntries(r.report.inspectors.map(x => [x.inspector, x.as]));
assert.equal(as['Brew Status'], 'Text Widget');
assert.equal(as['Mash Delta'], 'Value Widget');
assert.equal(as['Step Time'], 'Time Widget');
assert.equal(as['Started'], 'DateTime Widget');
assert.equal(as['Pump Lamp'], 'LED Widget');
assert.match(as['Pump Copy'], /^Clone of /, 'a variable that only copies a Device is a Clone of it');
assert.equal(as['Arrow Pix'], 'Picture Widget', 'only a background picture: a Picture Widget');
assert.equal(as['Hop 1'], 'Text Widget', 'its Script never makes it: its Label only');
assert.equal(r.report.inspectors.length, 8, 'a Script element with no variable is not an Inspector');
assert.equal(s.elements.filter(e => e.type === 'processWidget').length, 1, '... it stays a Process Widget');

const txt = byBru('Brew Status');
assert.equal(txt.kind, 'text'); assert.match(txt.name, /^wgt_TXT_/); assert.equal(txt.x, 10); assert.equal(txt.label, 'Brew Status');
const val = byBru('Mash Delta');
assert.equal(val.type, 'valueWidget'); assert.equal(val.precision, 2, 'its precision line'); assert.match(val.name, /^wgt_VAL_/);
const pix = byBru('Arrow Pix');
assert.equal(pix.type, 'picture'); assert.ok(pix.backpath); assert.equal(pix.background, 1); assert.equal(pix.hideName, true);
const hop = byBru('Hop 1');
assert.equal(hop.text, ''); assert.equal(s.graphics.filter(g => g.kind === 'clone').length, 1);

// the Process sets each Widget after each line that sets its variable; label-only ones get no lines
const main = r.processes[0].text;
assert.deepEqual(compile(main).errors, [], main);
assert.ok(!main.includes('⚠'), main);
assert.match(main, new RegExp(`BrewStatus = "Mashing"\n${txt.name} = BrewStatus`));
assert.match(main, new RegExp(`BrewStatus = "Boil"\n${txt.name} = BrewStatus`));
assert.match(main, new RegExp(`Delta = 5 - 2\n${val.name} = Delta`));
assert.match(main, new RegExp(`PumpOn = (true|on)\n${byBru('Pump Lamp').name} = PumpOn`));
assert.match(main, new RegExp(`${pix.name}\\.background = 1`), 'a Script that picked its background picks the Picture Widget\'s');
assert.ok(!new RegExp(`${pix.name} = vSBlank`).test(main), 'a label-only Inspector needs no Process line');
console.log('inspectors ok');

// the Importer's Widgets table counts each Script element once (2026-12-24): one that shows a variable is an Inspector, a Run button is not
{
  const items = importBruControl(xml, { copy: false }).report.appItems;
  assert.equal(items.find(e => e.bruId === 'i1').inspector, true);
  assert.equal(items.find(e => e.bruId === 's1').inspector, undefined, 'a Script button with no variable is a Process Widget');
}
