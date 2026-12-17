// The Importer's file carries the BruControl Elements and Scripts as they were (lib/bruscripts.js), and its Media file carries the
// pictures and sounds for the Panel to put in its media folder (lib/importmedia.js). OakBarn Brewery, 2026-12-14.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { importBruControl, stockSwap } from '../lib/bruimport.js';
import { buildSchemaFile, readSchemaFile } from '../lib/importer.js';
import { quotedNames, settleBru } from '../lib/bruscripts.js';
import { buildMediaFile, writeMediaFiles, isMediaFile, mediaFileName, safeTarget } from '../lib/importmedia.js';

const xml = `\uFEFF<?xml version="1.0" encoding="utf-8"?>
<Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance">
  <Devices><Device><Name>Mega</Name><ID>d1</ID><Type>Arduino Mega</Type>
    <Ports><DevicePort i:type="DigitalOutPort"><ID>p1</ID><Number>22</Number></DevicePort></Ports></Device></Devices>
  <Workspaces><Workspace><Name>Brewery</Name><Elements>
    <Element i:type="DeviceElement"><ID>e1</ID><Name>HLT Light</Name><DisplayName>HLT Light</DisplayName><PortID>p1</PortID>
      <Appearance><BackgroundImages><string>C:\\BruControl\\Media\\Pump.png</string><string>C:\\Pics\\mine.png</string></BackgroundImages></Appearance></Element>
    <Element i:type="GlobalVariableElement"><ID>g1</ID><Name>gblTimerOn</Name><VariableType>Boolean</VariableType><Value>true</Value></Element>
    <Element i:type="GlobalVariableElement"><ID>g2</ID><Name>Set Temp</Name><VariableType>Value</VariableType><UserControl>true</UserControl></Element>
    <Element i:type="GlobalVariableElement"><ID>g3</ID><Name>gblS_Note</Name><VariableType>String</VariableType><Appearance><Visibility>Hidden</Visibility></Appearance></Element>
    <Element i:type="ScriptElement"><ID>s1</ID><Name>Start Button</Name><ProcessID>pr1</ProcessID></Element>
    <Element i:type="AlarmElement"><ID>a1</ID><Name>Ding</Name><SoundFile>C:\\Sounds\\ding.wav</SoundFile></Element>
  </Elements></Workspace></Workspaces>
  <Processes>
    <Process><AutoStart>true</AutoStart><ID>pr1</ID><Name>Brew</Name><Script>// "Not Used" in a comment
"HLT Light" state = on
if "gblTimerOn" value == true &amp;&amp; 1 &lt; 2
start "Clean"
"Nobody" state = off
endif</Script><UserControl>false</UserControl></Process>
    <Process><AutoStart>false</AutoStart><ID>pr2</ID><Name>Clean</Name><Script i:nil="true" /></Process>
  </Processes>
</Configuration>`;

const r = importBruControl(xml, { copy: true });
const bru = r.conv.bru;
assert.equal(bru.translated, false);
assert.deepEqual(bru.scripts.map(s => s.name), ['Brew', 'Clean']);
const brew = bru.scripts[0];
assert.equal(brew.autoStart, true); assert.equal(brew.userControl, false); assert.equal(brew.id, 'pr1');
assert.ok(brew.text.includes('"gblTimerOn" value == true && 1 < 2'), 'the Script word for word, XML signs read back');
assert.equal(brew.lines, 6);
const pump = r.conv.elements.find(e => e.bru?.name === 'HLT Light');
assert.deepEqual(brew.uses.map(u => [u.name, u.as, u.skynet]), [['HLT Light', 'device', pump.name], ['gblTimerOn', 'global', ''], ['Clean', 'script', '']],
  'names in quotes it uses, with their Skynet names; a comment and an unknown name are left out');
const widget = r.conv.elements.find(e => e.bru?.script === 'pr1');
assert.deepEqual(brew.startedBy, [widget.name], 'the Process Widget that starts it');
assert.equal(bru.scripts[1].text, ''); assert.equal(bru.scripts[1].lines, 0);
assert.deepEqual(bru.elements.map(e => [e.name, e.as]), [['HLT Light', 'device'], ['gblTimerOn', 'global'], ['Set Temp', 'global'], ['gblS_Note', 'global'], ['Start Button', 'widget'], ['Ding', 'widget']]);
// the Globals sort and names, suggestions for the later Globals step (OakBarn Brewery, 2026-12-17)
assert.equal(bru.version, 2);
assert.deepEqual(bru.elements.filter(e => e.as === 'global').map(e => [e.name, e.shown, e.typable, e.scriptUses, e.suggest, e.suggestName]), [
  ['gblTimerOn', true, false, 1, 'both', 'gB_TimerOn'], ['Set Temp', true, true, 0, 'widget', 'gV_Set~Temp'], ['gblS_Note', false, false, 0, 'leave out', 'gS_Note']]);
assert.equal(bru.elements[1].value, 'true');
assert.deepEqual(quotedNames('a "x" b "y"\n// "z"\n"x"'), ['x', 'y']);

// the file: under "bru", never under "processes" (opening it must not add an untranslated Script as a Process)
const file = buildSchemaFile(r.conv, { name: 'Test' });
assert.equal(file.processes.length, 0);
assert.equal(file.bru.scripts.length, 2);
assert.equal(readSchemaFile(file).processes.length, 0);
assert.ok(file.warnings.some(w => /2 BruControl Script\(s\) \(1 set to Auto Start\)/.test(w)));
// an item left out of the Schema (its Interface not imported) shows as left out
const left = settleBru(bru, { elements: r.conv.elements.filter(e => e !== pump) });
assert.equal(left.elements[0].as, 'left out'); assert.equal(left.scripts[0].uses[0].as, 'left out');
// renamed on the Build page: found again by its BruControl ID
const renamed = settleBru(bru, { elements: r.conv.elements.map(e => (e === pump ? { ...e, name: 'BR_22_DO_Light_New_BR' } : e)) });
assert.equal(renamed.scripts[0].uses[0].skynet, 'BR_22_DO_Light_New_BR');

// BruControl's stock pictures are not carried: the Skynet backup instead (2026-11-15)
assert.equal(stockSwap('C:\\BruControl\\Media\\Liquid Temp.png'), 'Images/Skynet/Miscellaneous/Skynet_Icon_Liquid_Temp.svg');
assert.equal(stockSwap('C:\\x\\Guage.png'), 'Images/Skynet/Miscellaneous/Skynet_Icon_Gauge.svg');
assert.equal(stockSwap('C:\\x\\Pump 2.png'), '');
assert.equal(pump.backpath, 'Images/Skynet/Miscellaneous/Skynet_Icon_Pump.svg');
assert.equal(pump.backpath_2, 'Images/User/mine.png');
assert.ok(!r.conv.mediaFiles.some(f => /Pump\.png/.test(f.from)));
assert.ok(r.conv.warnings.some(w => /stock picture/.test(w)));

// the Media file: each file read where it is, put in the Panel's media folder, never over a file that is there
assert.deepEqual(r.conv.mediaFiles.map(f => [f.kind, f.to]), [['picture', 'Images/User/mine.png'], ['sound', 'sounds/User/ding.wav']]);
const bytes = { 'C:\\Pics\\mine.png': Buffer.from('PNGDATA'), 'C:\\Sounds\\ding.wav': Buffer.from('RIFFWAVE') };
const mf = buildMediaFile([...r.conv.mediaFiles, { kind: 'picture', from: 'C:\\gone.png', to: 'Images/User/gone.png' }, { kind: 'picture', from: 'C:\\x.png', to: '../evil.png' }],
  { read: f => { if (!bytes[f]) throw new Error('no'); return bytes[f]; } });
assert.ok(isMediaFile(mf));
assert.equal(mf.files.length, 2); assert.equal(mf.missing.length, 1);
assert.equal(mediaFileName('import.json'), 'import_media.json');
assert.equal(mediaFileName('OakBarn_2026-12-14T131553.json'), 'OakBarn_2026-12-14T131553_media.json');
assert.ok(!safeTarget('picture', 'Images/User/../x.png') && !safeTarget('sound', 'Images/User/a.png') && !safeTarget('picture', 'Images/User/a.exe'));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skmedia-'));
let w = writeMediaFiles(JSON.parse(JSON.stringify(mf)), root);
assert.deepEqual(w.added, ['Images/User/mine.png', 'sounds/User/ding.wav']);
assert.equal(fs.readFileSync(path.join(root, 'sounds', 'User', 'ding.wav'), 'utf8'), 'RIFFWAVE');
w = writeMediaFiles(mf, root);
assert.deepEqual(w.same.length, 2, 'opened again: already there');
fs.writeFileSync(path.join(root, 'Images', 'User', 'mine.png'), 'MY OWN');
w = writeMediaFiles(mf, root);
assert.deepEqual(w.kept, ['Images/User/mine.png']);
assert.equal(fs.readFileSync(path.join(root, 'Images', 'User', 'mine.png'), 'utf8'), 'MY OWN', 'never written over');
const tampered = { ...mf, files: [{ ...mf.files[0], to: 'Images/User/other.png', data: Buffer.from('XX').toString('base64') }] };
assert.deepEqual(writeMediaFiles(tampered, root).bad, ['Images/User/other.png'], 'a file that does not match its check is not written');
fs.rmSync(root, { recursive: true, force: true });
console.log('bruscripts tests passed');
