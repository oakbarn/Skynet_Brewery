// Bundle or Chimera by what is in it (OakBarn Brewery, 2026-12-20, Rule 1.12a): .groupType is set by Skynet from the parts
import assert from 'node:assert/strict';
import { groupKind, groupTypeOf, piecesKind } from '../public/groups.js';

assert.equal(groupKind({ devices: 2 }), 'Bundle', 'a Gas Burner: two Devices, no Widgets');
assert.equal(groupKind({ widgets: 4 }, 'widget'), 'Bundle', 'a chiller with its fittings and hoses');
assert.equal(groupKind({ devices: 1, widgets: 4 }, 'widget'), 'Chimera', 'add a Pump and it is a Chimera');
assert.equal(groupKind({}, 'widget'), '', 'a plain Widget:Vessel has no Group Type');
const v = { id: 'v1', kind: 'vessel', vesselType: 'vessel', name: 'BK_Vessel' };
const cfg = { graphics: [v, { id: 'i1', kind: 'ip', attachTo: 'v1' }], elements: [] };
assert.equal(groupTypeOf(v, cfg), 'Bundle', 'a pot with only an IP');
cfg.elements.push({ name: 'TP_BK', type: 'temperature', integratedIn: 'v1' });
assert.equal(groupTypeOf(v, cfg), 'Chimera', 'a probe built in: a Chimera');
assert.equal(groupTypeOf({ id: 'v2' }, cfg), '', 'nothing joined');
assert.equal(piecesKind({ graphics: [{}], elements: [{ type: 'digitalOut' }] }), 'Chimera', 'a Chiller with its Sump Pump on a Port');
assert.equal(piecesKind({ graphics: [{}], elements: [] }), 'Bundle');
console.log('groups ok');
