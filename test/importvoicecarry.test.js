// The Voice Commands the Importer's Voice Commands page left reach the Setup Interview (PR 965 test run, item 13: "a fix anywhere is a
// fix everywhere"): changed words come over as typed, a row whose Voice tick was taken off comes over with none (not its Label, which
// made two "HEAT" Devices that could not be saved). Run: node test/importvoicecarry.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { portsFromFile, startVoice, startFromItem } from '../public/importports.js';

const dev = { name: 'LR', type: 'esp32', address: '192.168.1.2' };
const el = (name, channel, label, apiName) => ({ name, type: 'digitalOut', device: 'LR', channel, label, workspace: 'Ferm', ...(apiName !== undefined ? { apiName } : {}) });
const file = { voiceCommands: true, schema: { devices: [dev], workspaces: [{ name: 'Ferm' }], elements: [
  el('LR_13_HEAT', '13', 'HEAT', 'Fermentor 2 Heating'), el('LR_33_HEAT', '33', 'HEAT'), el('LR_25_PUMP', '25', 'PUMP 1', 'PUMP 1')] } };
const { items } = portsFromFile(file), by = n => items.find(i => i.name === n);
assert.equal(startVoice(by('LR_13_HEAT')), 'Fermentor 2 Heating', 'the words changed on the Importer page');
assert.equal(startVoice(by('LR_33_HEAT')), '', 'Voice ticked off in the Importer: none, not the Label');
assert.equal(startVoice(by('LR_25_PUMP')), 'PUMP 1');
assert.equal(startVoice(by('LR_33_HEAT'), {}, { [by('LR_33_HEAT').key]: 'Fermentor 1 Heating' }), 'Fermentor 1 Heating', 'typed on the Names pop-up wins');
// the Device starts with no Voice Command, and the Add Device box does not fill it from the Label
const e = startFromItem({}, { ...by('LR_33_HEAT'), iface: 'LR' }, undefined, '');
assert.equal(e.apiName, ''); assert.equal(e._voiceNone, true);
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /: w\._voiceNone \? false : voiceOn\(\); \};/, 'Voice Command same as Label starts unticked for it');
// a file made with Use Voice Commands off: as before, from the Label
const off = portsFromFile({ ...file, voiceCommands: false, schema: { ...file.schema, elements: [el('LR_33_HEAT', '33', 'HEAT')] } }).items[0];
assert.equal(startVoice(off), 'HEAT');
// found on the same walk: an imported RTD on a Mega select pin outside Rule 6.9's list was refused on the Match page's Save (the
// import exception was only applied at Save and Build all), and the Graphs Tab kept its usual height with Graphs below it
assert.match(app, /if \(wired && isRtd\(\{ \.\.\.e, \.\.\.work \}\) && e\.importedCs === undefined\) e\.importedCs = String\(work\.channel\);/, 'Match page Save keeps the imported select pin');
assert.match(app, /const bottom = Math\.max\(0, \.\.\.made\.map\(e => e\.y \+ e\.h\)\) \+ 20; if \(\+ws\.height && bottom > \+ws\.height\) ws\.height = bottom;/, 'Graphs Tab tall enough for its Graphs');
console.log('importvoicecarry ok');
