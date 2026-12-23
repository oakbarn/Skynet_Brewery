// The Setup Interview's Fermentor Control takes the band and delays of the BruControl Fermentor Control the Importer made for the same
// Devices, not the defaults (PR 965 test run, item 9). Run: node test/fermimportband.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { portsFromFile, importPortsClean, importedFermSettings } from '../public/importports.js';

const dev = { name: 'Mega', type: 'mega', address: 'COM3' };
const file = { schema: { devices: [dev], workspaces: [{ name: 'Ferm' }], elements: [
  { name: 'P1', type: 'temperature', units: '°F', device: 'Mega', channel: '5', probeIndex: 1, workspace: 'Ferm' },
  { name: 'H1', type: 'digitalOut', subtype: 'element', device: 'Mega', channel: '7', workspace: 'Ferm' },
  { name: 'C1', type: 'digitalOut', device: 'Mega', channel: '8', workspace: 'Ferm' },
  { name: 'F1', type: 'fermentor', label: 'Ferm1 Fermentor', input: 'P1', heat: 'H1', cool: 'C1', target: 40, heatOffset: -0.5, coolOffset: 0.5, changeover: 300, heatDelay: 60, heatMinRun: 60, coolDelay: 600, coolMinRun: 120 }] } };
const got = portsFromFile(file);
assert.equal(got.ferms.length, 1);
assert.deepEqual([got.ferms[0].probe, got.ferms[0].heat, got.ferms[0].cool], [got.items.find(i => i.name === 'P1').key, 'Mega|7', 'Mega|8']);
// kept on the answers as the Interview keeps them
const ip = importPortsClean({ file: 'x.json', items: got.items.map(it => ({ ...it, iface: 'Mega' })), picks: { f1_glycol: 'Mega|8', f1_probe: got.items.find(i => i.name === 'P1').key }, ferms: got.ferms });
assert.equal(ip.ferms.length, 1, 'the Fermentor Controls stay with the Importer\'s picks');
const s = importedFermSettings(ip, ['f1_glycol', 'f1_probe'], '°F');
assert.deepEqual(s, { target: 40, heatOffset: -0.5, coolOffset: 0.5, changeover: 300, heatDelay: 60, heatMinRun: 60, coolDelay: 600, coolMinRun: 120 });
// a probe kept in °C: the Setpoint with the full formula, the Offsets by 5/9 only
const c = importedFermSettings(ip, ['f1_glycol'], '°C');
assert.equal(c.target, 4.44); assert.equal(c.heatOffset, -0.28); assert.equal(c.coolOffset, 0.28); assert.equal(c.coolDelay, 600);
// found by its probe when only the probe was picked; nothing picked: none
assert.ok(importedFermSettings(ip, ['f1_probe']));
assert.equal(importedFermSettings(ip, ['f2_glycol']), null);
// the Interview's build uses it
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /importedFermSettings\(importPortsClean\(S\.config\.brewDefaults\?\.importPorts\)/);
console.log('fermimportband ok');
