// Vessel parts (OakBarn Brewery, 2026-12-18, his 6.3 picture): a Fermentors column, a drop down of which one when there are 2 or more of a
// kind (BK, HLT, Mash Tun, Fermentors), else a Tick; fixed rules only (no AI): Ferm1Heat, Ferm1Cool and Ferm1TempProbe go to Fermentor 1
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VESSEL_ROLES, PART_ROLES, fermGuesses, fermentorsOf, pickLists, rolePicks, importPortsClean, vesselPartOrder, vesselPartItems } from '../public/importports.js';
import { deviceList } from '../public/setupinterview.js';
assert.deepEqual(VESSEL_ROLES.map(([r]) => r), ['bk', 'hlt', 'bkhlt', 'mlt', 'fv', 'other', 'none', 'discard']);
assert.deepEqual(PART_ROLES, ['bk', 'hlt', 'bkhlt', 'mlt', 'fv']);
const items = [
  { key: 'c2', name: 'Ferm2Cool', type: 'hysteresis', iface: 'LR', port: 12, probe: 'p2' }, { key: 'h2', name: 'Ferm2Heat', type: 'hysteresis', iface: 'LR', port: 13, probe: 'p2' },
  { key: 'p2', name: 'Ferm2TempProbe', type: 'temperature', iface: 'LR', probeIndex: 3 },
  { key: 'h1', name: 'Ferm1Heat', type: 'hysteresis', iface: 'LR', port: 33, probe: 'p1' }, { key: 'c1', name: 'Ferm1Cool', type: 'hysteresis', iface: 'LR', port: 32, probe: 'p1' },
  { key: 'p1', name: 'Ferm1TempProbe', type: 'temperature', iface: 'LR', probeIndex: 4 },
  { key: 'amb', name: 'Fermenter Ambient', type: 'temperature', iface: 'LR', probeIndex: 1 }, { key: 'led', name: 'BoardLED', type: 'digitalOut', iface: 'LR', port: 25 },
  { key: 'f9', name: 'Ferm9Heat', type: 'hysteresis', iface: 'LR', port: 40 }];
const a2 = { fermentorCount: '2', f1Label: 'Conical' };
assert.deepEqual(fermentorsOf(a2), [{ t: 'f1', n: 1, label: 'Conical' }, { t: 'f2', n: 2, label: 'Fermentor 2' }]);
const g = fermGuesses(items, { amb: 'none' }, a2);
assert.deepEqual(g.roles, { c2: 'fv', h2: 'fv', p2: 'fv', h1: 'fv', c1: 'fv', p1: 'fv' }, 'numbered Heat, Cool and probe; no number, a number the Interview lacks, or not a part: none');
assert.deepEqual(g.vessels, { c2: 'f2', h2: 'f2', p2: 'f2', h1: 'f1', c1: 'f1', p1: 'f1' });
assert.deepEqual(fermGuesses(items, { h1: 'hlt' }, a2).roles.h1, undefined, 'a row ticked already is kept');
const one = fermGuesses(items, {}, { fermentorCount: '1' });
assert.deepEqual(Object.keys(one.roles).sort(), ['c1', 'h1', 'p1'], 'one fermentor: only Ferm1 rows');
assert.deepEqual(one.vessels, {}, 'one fermentor: a Tick, no pick');
assert.deepEqual(fermGuesses(items, {}, {}).roles, {}, 'no fermentors: no column');
// the drop down lists: a use with 2 or more, and Fermentors with 2 or more
const a = { vesselCount: '3', v1Use: 'bk', v1Label: 'Kettle', v2Use: 'bk', v2Label: 'Small Kettle', v3Use: 'hlt', fermentorCount: '2' };
assert.deepEqual(Object.keys(pickLists(a)).sort(), ['bk', 'fv']);
assert.deepEqual(Object.keys(pickLists({ ...a, fermentorCount: '1' })), ['bk']);
// a fermentor's Devices take its rows: the Cool for the glycol, the Heat for the Dead Band heat, the probe for the probe
const fa = { ...a, f1Type: 'conical', f1Cool: 'glycoljacket', f1ChMethod: 'deadband', f1Skynet: true, f2Type: 'conical', f2Cool: 'glycoljacket', f2ChMethod: 'deadband', f2Skynet: true };
const list = deviceList(fa).filter(x => /^f\d$/.test(x.t));
assert.ok(list.length >= 6, 'both fermentors have Cool, Heat and probe rows: ' + list.map(x => x.id).join(' '));
const ip = { items, roles: { ...g.roles }, vessels: { ...g.vessels }, picks: {} };
const picks = rolePicks(fa, list, ip);
assert.equal(picks.f1_glycol, 'c1'); assert.equal(picks.f1_fermHeat, 'h1'); assert.equal(picks.f1_probe, 'p1');
assert.equal(picks.f2_glycol, 'c2'); assert.equal(picks.f2_fermHeat, 'h2'); assert.equal(picks.f2_probe, 'p2');
// kept on the answers
const kept = importPortsClean({ items, roles: { h1: 'fv', led: 'fv' }, vessels: { h1: 'f1', led: 'f1' } });
assert.equal(kept.roles.h1, 'fv'); assert.equal(kept.vessels.h1, 'f1'); assert.equal(kept.roles.led, 'fv', 'a plain output can belong to a fermentor (2026-12-24: the Fermentors drop down is open on every plain output)');
assert.equal(importPortsClean({ items: [...items, { key: 'sw', name: 'Door', type: 'digitalIn', iface: 'LR', port: 30 }], roles: { sw: 'fv' }, vessels: { sw: 'f1' } }).roles.sw, 'none', 'an input is not a part: no Fermentors tick');
// fermentor rows come after the hot side rows, before the rest
const order = vesselPartOrder(vesselPartItems(items), { ...g.roles, led: 'none', amb: 'none' }).map(x => x.key);
assert.ok(order.indexOf('p1') < order.indexOf('amb') && order.indexOf('c2') < order.indexOf('led'));
// the pop-up: a drop down where there are 2 or more, wide enough for 4 of them, no Which vessel column
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.match(app, /if \(reps\[r\]\) return h\('td', \{ class: 'ivRoleTick' \}, h\('select', \{ class: 'ivWhich'/);
assert.ok(!app.includes("'Which vessel'"));
assert.match(css, /\.ivPartsDlg \.wiringTable \{ width: auto; \}/, 'columns close together');
assert.match(app, /\['Element = Device', 'Type', 'Interface', 'Port', \.\.\.cols/, 'Port, not Pin\/Port');
console.log('Vessel parts Fermentors tests passed');
{
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(cls === 'ivPartsDlg'\) dlg\.append\(h\('div', \{ class: 'ivBottomSave' \}, h\('b', \{\}, 'Click to save:'\), h\('button', \{ type: 'button', class: 'primary', onclick: \(\) => ok\.click\(\) \}, saveWord\)\)\);/, 'a Save at the bottom');
  console.log('Vessel parts bottom Save test passed');
}
