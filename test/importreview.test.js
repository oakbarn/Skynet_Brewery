// Importer Review page (OakBarn Brewery, 2026-12-21: "after this dialog [Assign] we need to list all the Devices found with their
// assigned category for a user to look over and re assign as needed", "2 tickboxes. Hotside (Brewery) and Coldside (Fermentation)",
// "each device gets one, and only one box can be checked", "pre fill them but a User can Change"; Rule 15.4, Help 143)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importBruControl, unusedOf, BOARD_LED } from '../lib/bruimport.js';
import { FERMW, PART_PAGES, genericFits, GENERIC_TYPE } from '../public/importer/connect.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const imp = read('public/importer/importer.js');
// the step comes right after Assign, before the item pages, and is always there when any Device is on a Port
assert.match(imp, /\.\.\.assign, \.\.\.review, \.\.\.parts/);
assert.match(imp, /which === 'review' \? 'Review: every Device and its category'/);
assert.match(imp, /class="sideSel"/);
assert.match(imp, /sideSelect\(v\.side, `class="vd"/);      // the Vessels page uses the same drop-down
assert.match(imp, /return \{ labels, shows, styles, links, skips, kinds, ownTypes, future, burnerAs, chillerAs, chillerProbe, sides, skyTabs, newTabs, generic \}/);
assert.match(imp, /<th>Skynet type<\/th><th title="\$\{esc\(SIDE_TIP\)\}">Side<\/th>/);      // and on Interface/Ports
assert.match(imp, /\.itemLink, \.sideSel, \.skyTabSel'/);
// the server passes only hot / cold on
assert.match(read('importer.js'), /sides: sides && typeof sides === 'object'/);
// the first guess uses the fermentor words
assert.ok(FERMW.test('FV1 Cool') && FERMW.test('Conical heat') && !FERMW.test('HLT Pump'));
// the side reaches the element in the import file
const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices><Device><Name>Brewery</Name><DeviceType>Arduino Mega</DeviceType><Ports>
<DevicePort i:type="DigitalOutPort"><ID>d1</ID><Number>18</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d2</ID><Number>19</Number></DevicePort></Ports></Device></Devices>
<Workspaces><Workspace><Name>Brew</Name><Elements>
<Element i:type="DeviceElement"><DisplayName>HLT Pump</DisplayName><ID>e1</ID><Name>HLT_Pump</Name><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>d1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>Fan</DisplayName><ID>e2</ID><Name>Fan</Name><Width>100</Width><Height>60</Height><X>0</X><Y>100</Y><PortID>d2</PortID></Element>
</Elements></Workspace></Workspaces></Configuration>`;
const els = importBruControl(xml, { names: 'skynet', ids: { Brewery: 'BR' }, sides: { e1: 'hot', e2: 'cold' } }).conv.elements;
assert.equal(els.find(e => e.bru?.id === 'e1')?.brewSide, 'hot');
assert.equal(els.find(e => e.bru?.id === 'e2')?.brewSide, 'cold');
assert.equal(importBruControl(xml, { names: 'skynet', ids: { Brewery: 'BR' }, sides: { e1: 'both' } }).conv.elements.find(e => e.bru?.id === 'e1')?.brewSide, undefined);
// ---- likely not used (2026-12-21): no Script names it, and an on-board LED or turned off -> starts on Do Not Import
assert.ok(BOARD_LED.test('BoardLED') && BOARD_LED.test('Onboard LED') && BOARD_LED.test('LED_BUILTIN') && !BOARD_LED.test('Mash LED'));
const sc = [{ name: 'S1', text: 'HLT_Pump state = on\n// BoardLED state = on' }];
assert.deepEqual(unusedOf({ bru: { name: 'BoardLED' } }, sc), { unused: 'led' }, 'a comment does not count as a use');
assert.deepEqual(unusedOf({ bru: { name: 'HLT_Pump' }, enabled: false }, sc), {}, 'used by a Script: never');
assert.deepEqual(unusedOf({ bru: { name: 'Old', off: true } }, sc), {}, 'turned off but on a Tab: still imported (2026-12-21)');
assert.deepEqual(unusedOf({ bru: { name: 'Hydrometer 1' }, enabled: false }, sc), {});
assert.deepEqual(unusedOf({ bru: { name: 'Fan' } }, sc), {});
assert.match(imp, /typeof pickOf\(e\)\?\.skip === 'boolean' \? pickOf\(e\)\.skip : !!e\.unused/);
// ---- the plain Panel types on Belongs To (2026-12-21, he picked "Plain Panel types")
for (const k of ['gdo', 'gdi', 'gai', 'gpwm']) assert.ok(PART_PAGES.some(p => p.kind === k), k);
assert.equal(PART_PAGES.at(-1).kind, 'other');
assert.ok(genericFits('gdo', 'HysteresisPort') && !genericFits('gdo', 'AnalogInPort') && genericFits('pump', 'AnalogInPort'));
const pr = importBruControl(xml, { names: 'skynet', ids: { Brewery: 'BR' }, generic: { e1: 'gdo' } });
const p1 = pr.conv.elements.find(e => e.bru?.id === 'e1');
assert.equal(p1.type, 'digitalOut'); assert.equal(p1.subtype, undefined); assert.ok(p1.plainType); assert.doesNotMatch(p1.name, /Pump/i.test(p1.label) ? /@Pump/ : /^$/);
assert.equal(importBruControl(xml, { names: 'skynet', ids: { Brewery: 'BR' }, generic: { e1: 'gai' } }).conv.elements.find(e => e.bru?.id === 'e1').type, 'digitalOut', 'an output Port cannot become an Analog Input');
assert.ok(pr.report.portItems.every(i => 'portKind' in i));
console.log('importreview ok');
