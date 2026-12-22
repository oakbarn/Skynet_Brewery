// A Motorized valve on a vessel's Outlet, Tangential Inlet or an Additional IP gets its own row on Match each Device to a Port, and Save and
// Build all builds it on its opening (OakBarn Brewery, 2026-12-22: his HLT Tangential "Motorized Ball Valve with Elbow" had no row, so nothing
// was built). Every row has ➕ Add a new ... in its drop down and a 🗑 Discard button, Importer's file or not ("Any Device.").
import assert from 'node:assert/strict';
import fs from 'node:fs';
const m = await import('../public/setupinterview.js');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const keys = (a, t = 'v1') => m.portNeeds(a, t);
const base = { vesselCount: '3', v1Heat: 'noheat', v1Parts: { tangential: 'fll', skirt: 'flc' } };
{ const none = keys({ ...base, v1Box: { outletValve: 'bflyElbow', tangentialValve: 'elbowMball' } }).map(([k]) => k);
  assert.ok(!none.includes('outletValve') && !none.includes('tangentialValve'), 'a Manual valve has no Port');
  const l = keys({ ...base, v1Box: { outletValve: 'bflyElbow', tangentialValve: 'motorElbow' } });
  const row = l.find(([k]) => k === 'tangentialValve');
  assert.ok(row, 'his HLT: Motorized Ball Valve with Elbow on the Tangential Inlet has a row');
  assert.deepEqual(row, ['tangentialValve', 'valve', 'Tangential Inlet Motorized Ball Valve']);
  const o = keys({ ...base, v1Box: { outletValve: 'mbfly' } }).find(([k]) => k === 'outletValve');
  assert.ok(o && /Motorized Butterfly Valve$/.test(o[2]), 'a Motorized Butterfly on the Outlet has a row');
  assert.ok(m.deviceList({ ...base, v1Box: { tangentialValve: 'motorElbow' } }).some(x => x.id === 'v1_tangentialValve'), 'on the Device list');
}
assert.equal(m.openingValveKey('outlet'), 'outletValve'); assert.equal(m.openingValveKey('tangential'), 'tangentialValve'); assert.equal(m.openingValveKey('xfhl'), 'xfhlValve');
assert.ok(m.isOpeningValve('xfhlValve') && m.isOpeningValve('outletValve') && !m.isOpeningValve('spargeValve') && !m.isOpeningValve('steamValve'));
// the build: the list's Device goes to its opening, with an Elbow before or after it as picked
const pb = app.slice(app.indexOf('function potBuild('), app.indexOf('function potChainDev('));
assert.match(pb, /if \(has && potFitMotor\(fit\) && w\._devs\?\.\[openingValveKey\(k\)\]\) \{ const r = potMotorValve\(g, w, k, fit\);/);
assert.match(app, /const pieces = \[\.\.\.\(first \? \['elbow'\] : \[\]\), 'valve', \.\.\.\(after \? \['elbow'\] : \[\]\)\];/);
assert.match(app, /isOpeningValve\(x\.k\) \? x\.words\.replace\(/, 'its Label starts from the vessel Label and the opening');
// every row: the drop down (Add a new, Leave it out) and Discard
assert.match(app, /h\('td', \{\}, ip \? fromFile\(x\) : addSel\(x\)\)/, 'a drop down on every row, Importer\'s file or not');
assert.equal((app.match(/\.\.\.handBtn\(x\), \.\.\.discardBtn\(x\)\)/g) || []).length, 2, 'Discard on every row');
assert.match(app, /h\('option', \{ value: IV_ADD_NEW \}, `➕ Add a new \$\{what\}…`\), h\('option', \{ value: IV_LEAVE_OUT/);
console.log('opening valves tests passed');
