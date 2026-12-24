// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// What Emergency Off stops (OakBarn Brewery, 2026-12-23, Rule 6.41 changed, Help 244): Everything (the start), Hot Side only, or By
// the List, picked ahead of time and kept with the Schema. Emergency Off stays one click, no pop-up.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EOFF_SCOPES, eoffScopeOf, fermTabs, fermItems, eoffSpared, eoffSwitches, processNames, processSpared } from '../public/eoffscope.js';
import { Hardware } from '../lib/hardware.js';

const els = [
  { name: 'BH_HLT_HE', label: 'HLT Element', type: 'digitalOut', subtype: 'element', workspace: 'Brew House' },
  { name: 'BH_Pump_1', type: 'digitalOut', subtype: 'pump', workspace: 'Brew House' },
  { name: 'BH_V_1', type: 'digitalOut', subtype: 'valve', workspace: 'Brew House' },
  { name: 'BH_MV_1', type: 'digitalOut', subtype: 'valve', valveType: 'manual', workspace: 'Brew House' },
  { name: 'FV1', type: 'fermentor', heat: 'FV1_Heat', cool: 'FV1_Cool', input: 'FV1_T', workspace: 'Cellar' },
  { name: 'FV1_Heat', type: 'digitalOut', subtype: 'element', workspace: 'Brew House' },      // its heater, even on another Tab
  { name: 'FV1_Cool', type: 'digitalOut', workspace: 'Cellar' },
  { name: 'FV1_T', type: 'temperature', workspace: 'Cellar' },
  { name: 'Glycol', type: 'digitalOut', subtype: 'fermChiller', workspace: 'Brew House' },
  { name: 'FT_Pump', type: 'digitalOut', subtype: 'pump', workspace: 'Fermentor Tab' },
];
const config = { workspaces: [{ name: 'Brew House' }, { name: 'Cellar' }, { name: 'Fermentor Tab' }], elements: els, graphics: [] };

// ---- the choices; Everything is the start ----
assert.deepEqual(EOFF_SCOPES.map(x => x[0]), ['all', 'hot', 'list']);
assert.equal(eoffScopeOf(config), 'all', 'Everything until changed');
assert.equal(eoffScopeOf({ emergencyOff: { scope: 'nonsense' } }), 'all');
assert.equal(eoffSpared(config).size, 0, 'Everything: nothing left running');

// ---- Hot Side / Fermentation ----
assert.deepEqual([...fermTabs(config)].sort(), ['Cellar', 'Fermentor Tab'], 'named Ferment..., or holds a Fermentor Control');
assert.deepEqual([...fermItems(config)].sort(), ['FT_Pump', 'FV1', 'FV1_Cool', 'FV1_Heat', 'FV1_T', 'Glycol']);
assert.ok(!fermItems(config).has('BH_HLT_HE') && !fermItems(config).has('BH_Pump_1'), 'anything else is Hot Side');
assert.ok(!eoffSwitches(els[3]) && !eoffSwitches(els[7]), 'manual valves and probes are not switched');

// ---- Hardware: what is left alone, and the Fermentor Control goes Off with Everything ----
const run = spare => {
  const vals = new Map(els.map(e => [e.name, true])), order = [];
  const store = { config: {}, list: () => els, getProp: n => vals.get(n), setProp: (n, p, v) => { order.push(n); vals.set(n, v); } };
  const n = Hardware.prototype.emergencyOff.call({ store }, 'emergency', spare);
  return { n, order, vals };
};
{
  const { order } = run(null);
  assert.ok(order.includes('FV1'), 'Everything: the Fermentor Control is turned Off, so it switches nothing back on');
  assert.ok(order.indexOf('FV1') < order.indexOf('BH_Pump_1'), 'with the heaters, before the pumps');
  assert.ok(!order.includes('BH_MV_1'), 'a manual valve stays');
}
{
  const hot = { ...config, emergencyOff: { scope: 'hot' } }, { order } = run(eoffSpared(hot));
  for (const n of ['BH_HLT_HE', 'BH_Pump_1', 'BH_V_1']) assert.ok(order.includes(n), n + ' stops');
  for (const n of ['FV1', 'FV1_Heat', 'FV1_Cool', 'Glycol', 'FT_Pump']) assert.ok(!order.includes(n), n + ' keeps running');
}
{
  const list = { ...config, emergencyOff: { scope: 'list', keep: ['Glycol', 'BH_Pump_1'] } }, sp = eoffSpared(list), { order } = run(sp);
  assert.deepEqual([...sp].sort(), ['BH_Pump_1', 'Glycol'], 'By the List: only the unticked stay; a new item is ticked');
  assert.ok(order.includes('FV1') && order.includes('BH_HLT_HE') && !order.includes('Glycol') && !order.includes('BH_Pump_1'));
}

// ---- Processes ----
const texts = {
  Ferm_Hold: '// hold\nFV1 = on\nFV1_Cool = on\nsleep 1000\nstart Ferm_Log',
  Ferm_Log: 'print FV1_T',
  Brew: 'BH_HLT_HE = on\nFV1 = on',
  Wide: 'all_pumps_off\nFV1 = on',
  Quiet: 'new value x = 1',
  Starter: 'FV1 = on\nstart Brew',
};
const read = n => texts[n], procs = Object.keys(texts);
assert.deepEqual(processNames('// BH_HLT_HE = on\nFV1 = on', config), ['FV1'], 'comments do not count');
assert.deepEqual(processNames('HLT_Vessel.BH_HLT_HE = on', config), ['BH_HLT_HE'], 'a part built into a vessel, called through it');
const hot = { ...config, emergencyOff: { scope: 'hot' } };
assert.equal(processSpared('Ferm_Hold', hot, read, procs), true, 'drives only Fermentation items: keeps running');
assert.equal(processSpared('Brew', hot, read, procs), false, 'touches both sides: stops');
assert.equal(processSpared('Wide', hot, read, procs), false, 'a command that switches unnamed items: stops');
assert.equal(processSpared('Quiet', hot, read, procs), false, 'names nothing: unclear, so it stops');
assert.equal(processSpared('Starter', hot, read, procs), false, 'starts a Process that stops');
assert.equal(processSpared('Ferm_Hold', config, read, procs), false, 'Everything: every Process stops');
const list = { ...config, emergencyOff: { scope: 'list', keep: ['FV1', 'FV1_Cool', 'proc:Ferm_Hold'] } };
assert.equal(processSpared('Ferm_Hold', { ...list, emergencyOff: { scope: 'list', keep: ['FV1', 'FV1_Cool'] } }, read, procs), false, 'By the List: a ticked Process stops');
assert.equal(processSpared('Ferm_Hold', list, read, procs), false, 'it starts Ferm_Log, which is ticked, so it stops');
assert.equal(processSpared('Ferm_Hold', { ...list, emergencyOff: { scope: 'list', keep: ['FV1', 'FV1_Cool', 'proc:Ferm_Hold', 'proc:Ferm_Log'] } }, read, procs), true, 'both unticked: a probe is never switched, so reading it is fine');
assert.equal(processSpared('Ferm_Log', { ...hot, elements: [...els, { name: 'BH_T', type: 'temperature', workspace: 'Brew House' }] }, n => 'print BH_T', procs), false, 'Hot Side only: reading a Hot Side probe is Hot Side, so it stops');
assert.equal(processSpared('Ferm_Hold', { ...list, emergencyOff: { scope: 'list', keep: ['FV1', 'FV1_Cool', 'proc:Ferm_Hold'] } }, n => n === 'Ferm_Hold' ? 'FV1 = on\nFV1_Cool = on' : read(n), procs), true, 'unticked, and drives only unticked items');

// ---- the Brain and the Panel ----
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(server, /p === '\/ui\/emergencyscope' && m === 'PUT'/);
assert.ok(!/p === '\/ui\/emergencyscope'[^\n]*return 'operator'/.test(server), 'only admins change it');
assert.match(server, /const n = hw\.emergencyOff\('emergency', spared\);/);
assert.match(server, /hw\.emergencyOff\('fwback'\);/, 'writing a board still stops everything');
assert.match(app, /function eoffScopeSection\(admin\)/);
assert.match(app, /if \(scope === 'list'\) bluePopup\(EOFF_RED\[0\], EOFF_RED\[1\], 'bad'\);/, 'the red pop-up when By the List is picked');
assert.match(app, /\.\.\.mani\.nodes, \.\.\.eoff\.nodes\)/);
console.log('eoffscope.test: all passed');
