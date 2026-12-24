// ☰ Menu > Import my Workspaces and Scripts (lib/ownimport.js, OakBarn Brewery 2026-12-18): a new Schema from the base one, with the
// Importer's Workspaces as Tabs and its Scripts as Processes, by fixed rules only.
import assert from 'node:assert/strict';
import { importBruControl, analogHint } from '../lib/bruimport.js';
import { buildSchemaFile } from '../lib/importer.js';
import { compile } from '../lib/engine.js';
import { defaultSchemaName, ownImportSummary, mergeOwnImport, translateScript, MARK } from '../lib/ownimport.js';

const xml = `\uFEFF<?xml version="1.0" encoding="utf-8"?>
<Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance">
  <Devices><Device><Name>Mega</Name><ID>d1</ID><Type>Arduino Mega</Type>
    <Ports><DevicePort i:type="DigitalOutPort"><ID>p1</ID><Number>22</Number></DevicePort><DevicePort i:type="DigitalOutPort"><ID>p2</ID><Number>23</Number></DevicePort>
      <DevicePort i:type="CounterPort"><ID>p3</ID><Number>14</Number><CountValue><Calibrations/></CountValue>
        <RateValue><Calibrations><Calibration i:type="DividerCalibration"><Enabled>true</Enabled><Divider>15</Divider></Calibration></Calibrations><Precision>1</Precision><Suffix>QPM</Suffix></RateValue></DevicePort></Ports></Device></Devices>
  <Workspaces><Workspace><Name>Brew Day</Name><Elements>
    <Element i:type="DeviceElement"><ID>e1</ID><Name>Pump One</Name><DisplayName>Pump One</DisplayName><PortID>p1</PortID><X>100</X><Y>200</Y></Element>
    <Element i:type="DeviceElement"><ID>e2</ID><Name>Light</Name><DisplayName>Light</DisplayName><PortID>p2</PortID><X>300</X><Y>200</Y></Element>
    <Element i:type="DeviceElement"><ID>e3</ID><Name>Wort FM</Name><DisplayName>Wort FM</DisplayName><PortID>p3</PortID><X>500</X><Y>200</Y></Element>
    <Element i:type="ButtonElement"><ID>b1</ID><Name>Proceed</Name><DisplayName>Proceed</DisplayName><X>600</X><Y>300</Y></Element>
    <Element i:type="ToggleSwitchElement"><ID>s1</ID><Name>Go</Name><DisplayName>Go</DisplayName></Element>
    <Element i:type="GlobalVariableElement"><ID>g1</ID><Name>Strike Temp</Name><VariableType>Value</VariableType><Value>72</Value><X>10</X><Y>20</Y></Element>
    <Element i:type="GlobalVariableElement"><ID>g2</ID><Name>Spare</Name><VariableType>String</VariableType><Appearance><Visibility>Hidden</Visibility></Appearance></Element>
  </Elements></Workspace></Workspaces>
  <Processes>
    <Process><AutoStart>true</AutoStart><ID>pr1</ID><Name>Main Brew</Name><Script>new value x
[start] //the top
"Pump One" state = on
call "sub"
"Strike Temp" value = 70
wait "Go" state == true 5000
"Nobody" state = off
if "Nobody" state == true
"Light" state = on
endif
display "Mega" 0 data
"Wort FM" enabled = true
"Wort FM" enabled = false
if "Wort FM" total > 9000
x = "Wort FM" total
endif
"Proceed" state = false
wait "Proceed" state == true
stop Other Script
goto start
[sub]
"Light" state = off
return</Script><UserControl>false</UserControl></Process>
    <Process><AutoStart>false</AutoStart><ID>pr2</ID><Name>Other Script</Name><Script>"Light" state = on</Script></Process>
  </Processes>
</Configuration>`;

const file = buildSchemaFile(importBruControl(xml, { copy: false }).conv, { name: 'MyBrewery', source: 'MyBrewery.brucfg' });
assert.equal(defaultSchemaName(file), 'MyBrewery', 'the .brucfg file name is the starting name');
assert.equal(defaultSchemaName({ source: 'C:\\x\\mybrewery_2026-12-14T175841.brucfg' }), 'mybrewery');
const sum = ownImportSummary(file);
assert.equal(sum.tabs.length, 1); assert.equal(sum.scripts.length, 2);
assert.deepEqual(sum.globals.map(g => [g.name, g.suggest]), [['Strike Temp', 'both'], ['Spare', 'leave out']]);
assert.deepEqual(sum.globals[0].place, { x: 10, y: 20, w: 250, h: 45 }, 'a Global carries where it stood');
assert.throws(() => ownImportSummary({ schema: {} }), /no Tabs and Scripts/);

// the base Schema (made by the Setup Interview): the same Interface, Pump One on the same Port under its own name, and a Tab with the same ID
const imp = file.schema, pump = imp.elements.find(e => e.bru?.name === 'Pump One');
const iface = imp.devices[0];
const base = { devices: [{ ...iface }], workspaces: [{ name: 'Brew Day', id: imp.workspaces[0].id }], graphics: [], autostart: [],
  elements: [{ name: `${iface.id}_22_DO@Pump_Brew~Pump_HS`, type: pump.type, device: iface.name, channel: pump.channel, workspace: 'Brew Day' }] };
const before = JSON.stringify(base);
const r = mergeOwnImport(base, file, { takenProcesses: ['Other_Script'], source: 'MyBrewery.brucfg', date: '2026-12-18' });
assert.equal(JSON.stringify(base), before, 'the base Schema is never changed');
const s = r.schema;
assert.equal(s.workspaces.length, 2);
const tab = s.workspaces[1];
assert.equal(tab.name, 'Brew Day 2', 'a Tab name already used gets the next number');
assert.notEqual(tab.id, imp.workspaces[0].id, 'a Tab ID already used gets a free one');
assert.equal(s.devices.length, 1, 'the same Interface is not added again');
// Pump One is the base pump: a Clone of it stands on the new Tab where BruControl had it
const clone = s.graphics.find(g => g.kind === 'clone');
assert.equal(clone.of, base.elements[0].name); assert.equal(clone.workspace, 'Brew Day 2'); assert.equal(clone.x, 100);
assert.equal(s.elements.filter(e => e.channel === pump.channel).length, 1, 'one Port, one Device');
// Light came in on the new Tab, its name ending with the new Tab ID
const light = s.elements.find(e => e.bru?.name === 'Light');
assert.equal(light.workspace, 'Brew Day 2'); assert.ok(light.name.endsWith('_' + tab.id), light.name);
// the Global: Both = a gGlobal on its Tab, where it stood; Leave out = not there
const g = s.elements.find(e => e.type === 'gGlobal');
assert.equal(g.name, 'gV_Strike~Temp'); assert.equal(g.workspace, 'Brew Day 2'); assert.equal(g.initial, 72); assert.equal(g.x, 10);
assert.equal(s.elements.filter(e => e.type === 'gGlobal').length, 1);

// the Processes: names with no spaces, never one already used; clean to read; ⚠ marks what needs the brewer
assert.deepEqual(r.processes.map(p => p.name), ['Main_Brew', 'Other_Script_1']);
const main = r.processes[0].text;
assert.deepEqual(compile(main).errors, [], main);
assert.match(main, /^\/\/Main_Brew\n\/\/ Made from the Script "Main Brew" in MyBrewery\.brucfg on 2026-12-18/);
assert.match(main, new RegExp(`${base.elements[0].name} = (true|on)`), 'a shared Device is the base Schema\'s');
assert.match(main, /vBack_sub = 1\ngoto sub\n\[back_sub_1\]/, 'call keeps where it came from');
assert.match(main, /if vBack_sub == 1\ngoto back_sub_1\nendif/, 'return goes back');
assert.match(main, /\[wait_1\]\nif wgt_SW_Go_\w+ == true\ngoto waited_1/, 'a wait with a time limit waits until true or the time is up');
assert.match(main, /gV_Strike~Temp = 70/);
assert.match(main, /stop "Other_Script_1"/, 'a Script named without quotes is found');
assert.match(main, /\/\/the top\n\[start\]/, 'a label\'s comment goes on the line above');
assert.match(main, new RegExp(`if false // ${MARK} "Nobody" is not in this Schema`), 'an if on a missing item keeps its place and never runs');
assert.match(main, new RegExp(`// ${MARK} "Nobody" is not in this Schema: "Nobody" = false|// ${MARK} "Nobody" is not in this Schema`));
assert.match(main, new RegExp(`// ${MARK} Do not understand: display`));
// a flow meter (Counter Port) is a Skynet Flow meter: pulses per qt from the Rate Divider (15 a second = 900 a minute); its count was pulses
const fm = s.elements.find(e => e.bru?.name === 'Wort FM');
assert.equal(fm.type, 'flowMeter'); assert.equal(fm.pulsesPerUnit, 900); assert.equal(fm.units, 'qt'); assert.equal(fm.bru.countPulses, true);
assert.match(main, new RegExp(`// was: ${fm.name}\\.enabled = (true|on) \\(it started the count again\\)\n${fm.name}\\.total = 0`), 'enabled = true starts the count again');
assert.match(main, new RegExp(`// not used in Skynet \\(a Flow meter always counts\\): ${fm.name}\\.enabled`));
assert.match(main, new RegExp(`if ${fm.name}\\.total > 10\n`), 'a pulse count compared with the total becomes qt (9000 / 900)');
assert.match(main, new RegExp(`// ${MARK} ${fm.name}\\.total is now in qt, not pulses \\(900 pulses = 1 qt\\)[^\n]*\nx = ${fm.name}\\.total`), 'any other use of the total is marked to check');
// a Button is a Lighted Button: a tap turns it On, the Process turns it Off
const btn = s.elements.find(e => e.bru?.name === 'Proceed');
assert.equal(btn.type, 'switch'); assert.equal(btn.boolStyle, 'lighted'); assert.equal(btn.tap, 'on', 'one way: a tap turns it ON only');
assert.match(main, new RegExp(`${btn.name} = (false|off)\nwait ${btn.name} == (true|on)`), 'its lines are working Process steps');
assert.equal(r.report.autoStartLeft[0], 'Main_Brew', 'Auto Start is never turned on, only listed');
assert.ok(!s.autostart.includes('Main_Brew'));

// a Tab or Script left out
const r2 = mergeOwnImport(base, file, { tabs: [], scripts: ['pr2'], globals: { g1: 'gGlobal' } });
assert.equal(r2.schema.workspaces.length, 1); assert.equal(r2.processes.length, 1);
assert.equal(r2.schema.elements.find(e => e.type === 'gGlobal').workspace, undefined, 'a plain gGlobal is on no Tab');

// translateScript alone: a return no call reaches is marked
const t = translateScript('[a]\nreturn', { names: new Map(), procs: new Map(), typeOf: () => undefined, known: () => true });
assert.match(t.text, new RegExp(`// ${MARK} return: no call comes`)); assert.equal(t.marked.length, 1);
// an Analog In that reads a rate is an Analog flow meter, one that reads a volume a Volume sensor
assert.equal(analogHint({ units: 'GPM' }), 'FlowA'); assert.equal(analogHint({ units: 'L/min' }), 'FlowA'); assert.equal(analogHint({}, 'Mag Flow'), 'FlowA');
assert.equal(analogHint({ units: 'gal' }), 'Volume'); assert.equal(analogHint({}, 'HLT Volume'), 'Volume'); assert.equal(analogHint({ units: '°F' }, 'Probe'), undefined);
console.log('ownimport ok');

// the Importer's Voice Commands page is used as it is on export (2026-12-18): nothing is made blank after it,
// an item not on the page only gets a Voice Command from its Label when that one is free
{
  const { applyPageVoices } = await import('../public/importports.js');
  const els = [{ name: 'a', label: 'Heat', bru: { id: '1' } }, { name: 'b', label: 'Heat', bru: { id: '2' } }, { name: 'c', label: 'FV2 Heat' }, { name: 'd', label: 'Pump' }];
  assert.equal(applyPageVoices(els, { 1: '', 2: 'FV2 Heat' }), undefined, 'no list of blanked items: no pop-up');
  assert.equal(els[0].apiName, undefined, 'unticked: no Voice Command'); assert.equal(els[1].apiName, 'FV2 Heat', 'the page words are kept');
  assert.equal(els[2].apiName, undefined, 'not on the page and taken by the page: none'); assert.equal(els[3].apiName, 'Pump', 'not on the page and free: from its Label');
  console.log('page voices ok');
}

// two items with the same BruControl name (a BruControl glitch, 2026-12-18): grouped top one first; stacked ones keep the top one
{
  const { sameNameGroups } = await import('../lib/bruimport.js');
  const g = sameNameGroups([
    { bru: { id: 'b', name: 'Boil Timer' }, workspace: 'BD', x: 210, y: 10, w: 190, h: 70, layer: 28 },
    { bru: { id: 'a', name: 'Boil Timer' }, workspace: 'BD', x: 210, y: 10, w: 190, h: 70, layer: 5 },
    { bru: { id: 'c', name: 'Sparge' }, workspace: 'BD', x: 0, y: 0, w: 50, h: 50, layer: 1 },
    { bru: { id: 'd', name: 'sparge ' }, workspace: 'BD', x: 500, y: 500, w: 50, h: 50, layer: 2 },
    { bru: { id: 'e', name: 'Pump' }, workspace: 'BD', x: 0, y: 0, w: 50, h: 50, layer: 3 }]);
  assert.equal(g.length, 2);
  assert.deepEqual([g[0].stacked, g[0].keep, g[0].items.map(i => i.bruId)], [true, 'a', ['a', 'b']], 'on top of each other: the top one is kept to start');
  assert.deepEqual([g[1].stacked, g[1].keep], [false, ''], 'apart: none is picked, the brewer ticks one');
  console.log('same names ok');
}

// the same-name dialog's facts (2026-12-19): what each Script line does with the name, and what covers each item
{
  const { scriptUses, sameNameGroups } = await import('../lib/bruimport.js');
  const scripts = [{ name: 'Mon', text: '// "Alarm" active = true\n"Alarm" visibility = visible\n"Alarm" active = true //go\n"Cover" visibility = visible' }];
  assert.deepEqual(scriptUses('Alarm', scripts).map(u => [u.line, u.does]), [[2, 'shows it'], [3, 'turns it on']], 'comments are left out');
  const g = sameNameGroups([{ bru: { id: 'a', name: 'Alarm' }, workspace: 'BD', x: 0, y: 0, w: 50, h: 50, layer: 2 },
    { bru: { id: 'b', name: 'Alarm' }, workspace: 'BD', x: 500, y: 0, w: 50, h: 50, layer: 3 }],
    { scripts, placed: [{ name: 'Cover', id: 'c', tab: 'BD', x: 10, y: 10, w: 50, h: 50, layer: 1, hidden: true }] });
  assert.deepEqual(g[0].items[0].coveredBy, [{ name: 'Cover', hidden: true, shownBy: [{ script: 'Mon', line: 4 }] }]);
  assert.deepEqual(g[0].items[1].coveredBy, []); assert.equal(g[0].scripts.length, 2);
  console.log('same name facts ok');
}

// "Will you use Voice Commands?" Not now (2026-12-19): numbered behind the curtain, marked voiceFix
{
  const { applyHiddenVoices } = await import('../public/importports.js');
  const els = [{ name: 'a', label: 'Boil Timer' }, { name: 'b', label: 'Boil Timer' }, { name: 'c', label: 'Boil Timer 2' }, { name: 'd', label: 'Red Pump' }];
  assert.equal(applyHiddenVoices(els), 2, 'the second Boil Timer and the Label that was already "Boil Timer 2"');
  assert.equal(els[0].apiName, 'Boil Timer'); assert.equal(els[0].voiceFix, undefined, 'the first keeps the plain Label');
  assert.equal(els[1].apiName, 'Boil Timer 2'); assert.deepEqual(els[1].voiceFix, { was: 'Boil Timer', why: 'duplicate' });
  assert.notEqual(els[2].apiName, 'Boil Timer 2', 'never the same as another'); assert.equal(els[2].voiceFix.why, 'duplicate');
  assert.equal(new Set(els.map(e => e.apiName.toLowerCase())).size, 4);
  console.log('hidden voices ok');
}

// a Fermentor Control on the same Ports as one the base Schema already has: the one already there wins (PR 965 test run, item 9)
{
const dev = { name: 'Mega', id: 'BM1', type: 'mega', address: 'COM3' };
const file = { bru: { elements: [], scripts: [] }, schema: { devices: [dev], workspaces: [{ name: 'Ferm', id: 'FR' }], graphics: [], elements: [
  { name: 'BM1_5_Ferm1_Temp', type: 'temperature', device: 'Mega', channel: '5', probeIndex: 1, workspace: 'Ferm', x: 0, y: 0, w: 100, h: 60 },
  { name: 'BM1_7_Ferm1_Heat', type: 'digitalOut', subtype: 'element', device: 'Mega', channel: '7', workspace: 'Ferm', x: 0, y: 100, w: 100, h: 60 },
  { name: 'BM1_8_Ferm1_Cool', type: 'digitalOut', device: 'Mega', channel: '8', workspace: 'Ferm', x: 0, y: 200, w: 100, h: 60 },
  { name: 'Ferm1_Fermentor', type: 'fermentor', label: 'Ferm1 Fermentor', input: 'BM1_5_Ferm1_Temp', heat: 'BM1_7_Ferm1_Heat', cool: 'BM1_8_Ferm1_Cool', workspace: 'Ferm', x: 300, y: 0, w: 190, h: 60, target: 19 }] } };
const base = { devices: [{ ...dev }], workspaces: [{ name: 'Fermentation', id: 'FT' }], graphics: [], autostart: [], elements: [
  { name: 'BM1_5_F1_Probe', type: 'temperature', device: 'Mega', channel: '5', probeIndex: 1, workspace: 'Fermentation' },
  { name: 'BM1_7_F1_Heat', type: 'digitalOut', subtype: 'element', device: 'Mega', channel: '7', workspace: 'Fermentation' },
  { name: 'BM1_8_F1_Glycol', type: 'digitalOut', device: 'Mega', channel: '8', workspace: 'Fermentation' },
  { name: 'Fermentor_1_Glycol', type: 'fermentor', label: 'Fermentor 1 Glycol', input: 'BM1_5_F1_Probe', heat: 'BM1_7_F1_Heat', cool: 'BM1_8_F1_Glycol', workspace: 'Fermentation' }] };
const r = mergeOwnImport(base, file, {});
const f = r.schema.elements.filter(e => e.type === 'fermentor');
assert.deepEqual(f.map(e => e.name), ['Fermentor_1_Glycol'], 'never two Fermentor Controls on the same Ports');
assert.ok(r.schema.graphics.some(g => g.kind === 'clone' && g.of === 'Fermentor_1_Glycol' && g.workspace === 'Ferm'), 'the one already there is shown on the imported Tab');
assert.ok(r.report.notes.some(n => /already runs .*not made/.test(n)), 'the report says so');
console.log('ownimport fermentor control ok');
}
