// An Admin changes a saved Interface ID or Tab ID; a renamed Interface follows its hidden key (Rule 3.2 changed, OakBarn Brewery,
// 2026-12-28: "A   Admin can change"; "the interface should be by hidden key as well"):  node test/idchange.test.js
import assert from 'node:assert';
import fs from 'node:fs';
import { applyIdChanges, afterIdChanges, idRenames, changedItems } from '../lib/idchange.js';

const cfg = () => ({
  devices: [{ name: 'Brewery Mega', id: 'BM', _key: 'kI1' }, { name: 'Fermentor ESP', id: 'FE', _key: 'kI2' }],
  workspaces: [{ name: 'Brew House', id: 'BH', _key: 'kT1' }, { name: 'Water', id: 'WA', _key: 'kT2' }],
  elements: [
    { name: 'BM_25_DO@Pump_Red~Pump_BH', device: 'Brewery Mega', workspace: 'Brew House', _key: 'k1', api: 'getput' },
    { name: 'BM_8_DO@H_Element_HLT_WA', device: 'Brewery Mega', workspace: 'Water', _key: 'k2', api: 'getput', apiName: 'HLT Heater' },
    { name: 'FE_4_DO@Valve_Out_BH', device: 'Fermentor ESP', workspace: 'Brew House', _key: 'k3' },
    { name: 'skn_HLT_1_BH', device: 'Brewery Mega', workspace: 'Brew House', _key: 'k4' },      // a Skynet name: never changed
    { name: 'wgt_VAL_Strike~volume_BH', type: 'valueWidget', workspace: 'Brew House', _key: 'k5' }],
  graphics: [{ name: 'wgt_TXT_Notes_BH', kind: 'text', workspace: 'Brew House', _key: 'g1' }, { name: 'Pipe_1', kind: 'pipe', workspace: 'Brew House', _key: 'g2' }],
  probes: [{ device: 'Brewery Mega', index: 1 }],
  brewDefaults: { buildIface: 'BM', buildTab: 'BH', brewPending: { jobs: { boil: { name: 'BM_8_DO@H_Element_HLT_WA', device: 'Brewery Mega' } } } },
  buildDraft: { elements: [{ name: 'BM_30_DO@Pump_New_BH', device: 'Brewery Mega' }], graphics: [] },
});

// only an Admin
{ const c = cfg(), body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, id: 'HS' } : d) };
  const r = applyIdChanges(c, body, { admin: false });
  assert.match(r.error, /Only an Admin can change the Interface ID BM of Brewery Mega/); }

// a new Interface ID: every Device on it follows (first part), Skynet names never, other Interfaces never
{ const c = cfg(), body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, id: 'HS' } : d) };
  const r = applyIdChanges(c, body, { admin: true });
  assert.equal(r.error, undefined);
  assert.deepEqual(body.elements.map(e => e.name), ['HS_25_DO@Pump_Red~Pump_BH', 'HS_8_DO@H_Element_HLT_WA', 'FE_4_DO@Valve_Out_BH', 'skn_HLT_1_BH', 'wgt_VAL_Strike~volume_BH']);
  assert.deepEqual(body.elements.map(e => e._key), ['k1', 'k2', 'k3', 'k4', 'k5'], 'the hidden keys stay: the usual rename follows them');
  assert.equal(c.elements[0].name, 'BM_25_DO@Pump_Red~Pump_BH', 'the saved Schema is not touched before the save');
  assert.deepEqual(r.names.map(x => [x.from, x.to, x.api, x.apiName]), [['BM_25_DO@Pump_Red~Pump_BH', 'HS_25_DO@Pump_Red~Pump_BH', true, ''], ['BM_8_DO@H_Element_HLT_WA', 'HS_8_DO@H_Element_HLT_WA', true, 'HLT Heater']]);
  const map = new Map(r.names.map(x => [x.from, x.to]));
  assert.ok(afterIdChanges(c, r.changes, map));
  assert.equal(c.brewDefaults.buildIface, 'HS', 'the Default Interface follows');
  assert.equal(c.buildDraft.elements[0].name, 'HS_30_DO@Pump_New_BH', 'the saved Build follows'); }

// a new Tab ID: every item on that Tab follows (last part), Devices and Widgets and Texts; a pipe's Skynet name never
{ const c = cfg(), body = { workspaces: c.workspaces.map(w => w.id === 'BH' ? { ...w, id: 'B1' } : w) };
  const r = applyIdChanges(c, body, { admin: true });
  assert.deepEqual(body.elements.map(e => e.name), ['BM_25_DO@Pump_Red~Pump_B1', 'BM_8_DO@H_Element_HLT_WA', 'FE_4_DO@Valve_Out_B1', 'skn_HLT_1_BH', 'wgt_VAL_Strike~volume_B1']);
  assert.deepEqual(body.graphics.map(g => g.name), ['wgt_TXT_Notes_B1', 'Pipe_1']);
  afterIdChanges(c, r.changes, new Map(r.names.map(x => [x.from, x.to])));
  assert.equal(c.brewDefaults.buildTab, 'B1', 'the Default Tab follows'); }

// a new name already taken: refused, nothing half done
{ const c = cfg(); c.elements.push({ name: 'FE_25_DO@Pump_Red~Pump_BH', device: 'Fermentor ESP', workspace: 'Brew House', _key: 'k9' });
  const body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, id: 'FE' } : d) };
  assert.match(applyIdChanges(c, body, { admin: true }).error, /FE_25_DO@Pump_Red~Pump_BH is already taken/); }

// a renamed Interface is found by its hidden key: its Devices, probes, saved Build and jobs follow; no Admin question (not an ID)
{ const c = cfg(), body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, name: 'Hot Side Mega' } : d) };
  const r = applyIdChanges(c, body, { admin: false });
  assert.equal(r.error, undefined);
  assert.deepEqual(body.elements.filter(e => e.device === 'Hot Side Mega').map(e => e.name), ['BM_25_DO@Pump_Red~Pump_BH', 'BM_8_DO@H_Element_HLT_WA', 'skn_HLT_1_BH'], 'names keep the ID: it did not change');
  afterIdChanges(c, r.changes, new Map());
  assert.equal(c.probes[0].device, 'Hot Side Mega');
  assert.equal(c.buildDraft.elements[0].device, 'Hot Side Mega');
  assert.equal(c.brewDefaults.brewPending.jobs.boil.device, 'Hot Side Mega'); }

// both in one save: a new Name and a new ID
{ const c = cfg(), body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, name: 'Hot Side Mega', id: 'HS' } : d) };
  applyIdChanges(c, body, { admin: true });
  assert.deepEqual(body.elements.filter(e => e.device === 'Hot Side Mega').map(e => e.name), ['HS_25_DO@Pump_Red~Pump_BH', 'HS_8_DO@H_Element_HLT_WA', 'skn_HLT_1_BH']); }

// an Interface ID and a Tab ID in one save: a Device on both gets both
{ const c = cfg(), r = idRenames(c, [...changedItems(c, { devices: [{ ...c.devices[0], id: 'HS' }] }), ...changedItems(c, { workspaces: [{ ...c.workspaces[0], id: 'B1' }] })]);
  assert.equal(r.names.find(x => x.from === 'BM_25_DO@Pump_Red~Pump_BH').to, 'HS_25_DO@Pump_Red~Pump_B1'); }

// a Cloned Device on another Tab follows its Device, and so do the pipe ends on it (the 3 Vessel sample's Fire Hose clone)
{ const c = cfg(); c.graphics.push({ kind: 'clone', of: 'BM_8_DO@H_Element_HLT_WA', name: 'BM_8_DO@H_Element_HLT_WA_Clone_1', workspace: 'Brew House', _key: 'g3' });
  const body = { devices: c.devices.map(d => d.id === 'BM' ? { ...d, id: 'HS' } : d) };
  const r = applyIdChanges(c, body, { admin: true });
  const cl = body.graphics.find(g => g.kind === 'clone');
  assert.deepEqual([cl.name, cl.of], ['HS_8_DO@H_Element_HLT_WA_Clone_1', 'HS_8_DO@H_Element_HLT_WA']);
  assert.ok(r.names.some(n => n.from === 'BM_8_DO@H_Element_HLT_WA_Clone_1'), 'listed, so the pipe ends on it follow'); }

// nothing changed: nothing to do, the lists not sent stay not sent
{ const c = cfg(), body = { devices: c.devices };
  assert.deepEqual(applyIdChanges(c, body, { admin: false }), { changes: [], names: [] }); assert.equal(body.elements, undefined); }

// the Brain uses it on every layout save, and the pop-up asks the Brain first; the Home Assistant ID is from the hidden key
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.match(server, /applyIdChanges\(store\.config, body, \{ admin: me\.role === 'admin' \}\)/);
assert.match(server, /p === '\/ui\/id-change' && m === 'POST'/);
assert.doesNotMatch(server, /lockedIdError/, 'the old lock is gone from the save');
// the Panel: the Interface pop-up's ID box and Name can be changed; a saved Tab ID only by an Admin and never follows a new Tab Name
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /\['id', 'Interface ID', 'text', null, false, false, \{ tip: ifaceIdTip\(o\.name, idNow\(o\), o\.board\) \}\]/);
assert.match(app, /if \(!keep && old\?\.id && id !== String\(old\.id\)\.toUpperCase\(\) && !\(await idChangeOk\('Interface', old, id\)\)\) continue;/);
assert.match(app, /const idLocked = !!savedTab && !can\('admin'\);/);
assert.match(app, /let idOwn = !!idBox && \(!!savedTab \|\|/, 'a saved Tab ID never follows a new Name');
assert.match(app, /if \(savedTab && work\.id !== String\(savedTab\.id\)\.toUpperCase\(\) && !\(await idChangeOk\('Tab', savedTab, work\.id\)\)\) return null;/);
// the pop-up's words (coordinator 2026-12-28: say Voice Command, only programs that use the Device name need changing)
assert.match(app, /A program that uses the Device name must be changed to the new name\. A program that uses the Voice Command keeps working/);
assert.doesNotMatch(app.slice(app.indexOf('async function idChangeOk'), app.indexOf('function adoptSavedNames')), /API_Name|One that uses the Label/);
assert.match(app, /adoptSavedNames\(\);      \/\/ a new ID renamed Devices on the Brain/);
// /api/log?name= takes the Voice Command too, the same as /api/items
assert.match(server, /const q = Object\.fromEntries\(url\.searchParams\); if \(q\.name\) \{ const it = byApiName\(store, q\.name\); if \(it\) q\.name = it\.name; \}/);
// Home Assistant: unique_id from the hidden key; the key secret goes along in a Brain Move file
assert.match(fs.readFileSync(new URL('../lib/keys.js', import.meta.url), 'utf8'), /export const haIdOf = key => crypto\.createHmac\('sha256', secret\)\.update\('ha:' \+ String\(key\)\)/);
assert.match(fs.readFileSync(new URL('../lib/brainmove.js', import.meta.url), 'utf8'), /the hidden-key secret/);
console.log('ID change tests passed');
