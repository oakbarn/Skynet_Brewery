// A fermentor's Glycol Valve takes that fermentor's imported Cool output (OakBarn Brewery, 2026-12-20, his Fermentor 2 Glycol Valve markup:
// "I thought this would be Ferment 2 Cool? Not listed. AND ALSO IF NOT LISTED, WHERE IS DISCARD?"). His Importer file: Ferm1Cool / Ferm2Cool
// are plain On / Off outputs (Display Name COOL), left on None on Vessel parts (a Cool can't be ticked there), ticked Valve on On / Off
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { matchChoices, rolePicks, namePicks, fermNumOf } from '../public/importports.js';
import { deviceList } from '../public/setupinterview.js';
const I = 'LR';
const items = [
  { key: 'LR|1w1_3', name: 'Ferm2TempProbe', display: 'Ferm2 Temp', type: 'temperature', sensor: 'ds18b20', iface: I, probeIndex: 3, owCircuit: 1 },
  { key: 'LR|12', name: 'Ferm2Cool', display: 'COOL', type: 'digitalOut', iface: I, port: '12', probe: 'LR|1w1_3' },
  { key: 'LR|13', name: 'Ferm2Heat', display: 'HEAT', type: 'digitalOut', subtype: 'element', method: 'onoff', iface: I, port: '13', probe: 'LR|1w1_3' },
  { key: 'LR|33', name: 'Ferm1Heat', display: 'HEAT', type: 'digitalOut', subtype: 'element', method: 'onoff', iface: I, port: '33', probe: 'LR|1w1_4' },
  { key: 'LR|32', name: 'Ferm1Cool', display: 'COOL', type: 'digitalOut', iface: I, port: '32', probe: 'LR|1w1_4' },
  { key: 'LR|1w1_4', name: 'Ferm1TempProbe', display: 'Ferm1 Temp', type: 'temperature', sensor: 'ds18b20', iface: I, probeIndex: 4, owCircuit: 1 },
  { key: 'LR|1w1_1', name: 'Fermenter Ambient', display: 'Ambient', type: 'temperature', sensor: 'ds18b20', iface: I, probeIndex: 1, owCircuit: 1 },
  { key: 'LR|18', name: 'Chiller', display: 'CHILLER', type: 'digitalOut', subtype: 'fermChiller', method: 'onoff', iface: I, port: '18' },
  { key: 'B|27', name: 'HERMS Temp', type: 'temperature', iface: I, port: '27' }];
const roles = { 'LR|1w1_3': 'fv', 'LR|13': 'fv', 'LR|33': 'fv', 'LR|1w1_4': 'fv', 'LR|12': 'none', 'LR|32': 'none', 'LR|18': 'none', 'LR|1w1_1': 'none' };
const vessels = { 'LR|1w1_3': 'f2', 'LR|13': 'f2', 'LR|33': 'f1', 'LR|1w1_4': 'f1' };
const kinds = { 'LR|12': 'valve', 'LR|32': 'valve' };
const a = { fermentorCount: '2', f1Label: 'Ferment 1', f2Label: 'Ferment 2', f1Type: 'unitank', f2Type: 'unitank', f1Cool: 'glycoljacket', f2Cool: 'glycoljacket',
  f1ChMethod: 'deadband', f2ChMethod: 'deadband', f1Skynet: true, f2Skynet: true, f1Temp: 'DS18B20', f2Temp: 'DS18B20' };
assert.equal(fermNumOf(items[1]), 2); assert.equal(fermNumOf(items[6]), 0, 'Fermenter Ambient: no number');
const list = deviceList(a).filter(x => x.t[0] === 'f'), here = new Set([I]), ip = { items, picks: {}, roles, vessels, kinds };
const glycol = list.filter(x => x.k === 'glycol');
assert.deepEqual(glycol.map(x => x.id), ['f1_glycol', 'f2_glycol'], 'both fermentors have a Glycol Valve row');
// the picks: each fermentor's own Cool, though Vessel parts left it on None
const picks = rolePicks(a, list, ip, here);
assert.equal(picks.f1_glycol, 'LR|32'); assert.equal(picks.f2_glycol, 'LR|12');
assert.equal(picks.f1_fermHeat, 'LR|33'); assert.equal(picks.f2_fermHeat, 'LR|13');
// from the names alone (no Vessel parts ticks): the fermentor number counts as a word
const byName = namePicks(list, { items, picks: {}, kinds }, here, t => a[t + 'Label']);
assert.equal(byName.f2_glycol, 'LR|12'); assert.equal(byName.f1_glycol, 'LR|32'); assert.equal(byName.f2_probe, 'LR|1w1_3'); assert.equal(byName.f1_probe, 'LR|1w1_4');
// the drop down: Fermentor 2's own Cool first, Fermentor 1's only under Other free Ports that fit; the Glycol Chiller is never its valve
const x2 = glycol[1], ch = matchChoices({ ...x2, owner: 'Ferment 2' }, items, new Map(), here, kinds);
assert.deepEqual(ch.best.map(i => i.name), ['Ferm2Cool']); assert.ok(ch.free.some(i => i.name === 'Ferm1Cool')); assert.ok(!ch.best.some(i => i.name === 'Chiller'));
// the Heat row lists Heat outputs, never a Cool
const h2 = matchChoices({ ...list.find(x => x.id === 'f2_fermHeat'), owner: 'Ferment 2' }, items, new Map(), here, kinds);
assert.deepEqual(h2.best.map(i => i.name), ['Ferm2Heat']);
// the probe row: its own probe first
assert.equal(matchChoices({ ...list.find(x => x.id === 'f1_probe'), owner: 'Ferment 1' }, items, new Map(), here, kinds).best[0].name, 'Ferm1TempProbe');
// 🚫 Leave it out (no Port) is always the last choice of ⚙ Set's Imported Port, and picking it closes the box as left out
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /items: ivPorts\.opts\.filter\(o => o\.group === g\)\.map\(o => \[o\.key, o\.text\]\) \}\)\), \[IV_LEAVE_OUT, IV_LEAVE_WORDS\]\]/);
assert.match(app, /if \(!first && s\.value === IV_LEAVE_OUT\) \{ ivLeftOut = true; return \$\('#dlg'\)\.close\('leaveOut'\); \}/);
// the Manifold: a gas valve (its vessel's Gas Burner Valve) and a fermentor's Cool are never Manifold valves or Manifold Grid circles
// (OakBarn Brewery, 2026-12-20, his Ports for the new Manifold picture: Valve 1 and Valve 2 with no Port)
{ const { importValveItems } = await import('../public/setupinterview.js'); const { gridItems } = await import('../public/importports.js');
  const gas = [{ key: 'B|17', name: 'HLT GAS Cntl', type: 'digitalOut', subtype: 'valve', gas: true, iface: 'B', port: '17' }, { key: 'B|16', name: 'MTun GAS Cntl', type: 'digitalOut', subtype: 'valve', gas: true, iface: 'B', port: '16' }];
  const mv = { key: 'B|5', name: 'MLT Out Valve', type: 'digitalOut', subtype: 'valve', iface: 'B', port: '5' }, fv = { ...items[1], subtype: 'valve' };
  assert.deepEqual(importValveItems([...gas, fv, mv]).map(i => i.name), ['MLT Out Valve']);
  assert.deepEqual(gridItems({ items: [...items, ...gas, mv], kinds, roles: {} }).map(i => i.name), ['MLT Out Valve']); }
console.log('fermentor Cool match tests passed');
