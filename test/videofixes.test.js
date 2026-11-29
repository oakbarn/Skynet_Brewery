// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The 3 errors the 3 Vessel sample brew day video showed (2026-11-29, Fritz: "Fix the errors from the video"):
// 1) a Recipe with no sparge temperature set the HLT to 32 °F: it now comes from the Default settings Mash Profile
// 2) a message said "HLT at 73.8 °C" next to gauges in °F: a probe's temperature in a message is in the Units (Rule 2.59)
// 3) the simulated chiller kept cooling the kettle past its water temperature, to about -70 °F
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { Hardware } from '../lib/hardware.js';
import { recipeValues } from '../lib/brewprocess.js';
import { SKYNET_PROFILES } from '../lib/profiles.js';

// ---- 1) sparge temperature
const recipe = { name: 'IPA', boilTime: 60, strikeTempC: 74, ingredients: { fermentables: [], hops: [], yeasts: [] }, mash: { steps: [{ name: 'Sacch', tempC: 66.7, min: 60 }] } };
const prof = { mash: SKYNET_PROFILES.mash };
const kept = c => recipeValues(c, prof, { kept: true });
// no sparge temperature anywhere in the Recipe: the Default settings Mash Profile's (Skynet Single Step, Batch Sparge: 168 °F)
assert.equal(kept({ brewDefaults: { units: 'US', mashProfile: 'skynet-single-batch' }, recipe }).skn_rcp_Sparge_Temp, 75.56);
assert.equal(recipeValues({ brewDefaults: { units: 'US', mashProfile: 'skynet-single-batch' }, recipe }, prof).skn_rcp_Sparge_Temp, 168);
// the Default settings Mash Profile never picked: the new-panel one (NEW_RECIPE) is used
assert.equal(kept({ brewDefaults: { units: 'US' }, recipe }).skn_rcp_Sparge_Temp, 75.56);
// the Recipe's own wins, then its own Mash Profile's
assert.equal(kept({ brewDefaults: { units: 'US' }, recipe: { ...recipe, spargeTempC: 77 } }).skn_rcp_Sparge_Temp, 77);
const own = { id: 'm9', name: 'Mine', units: 'Metric', steps: [{ name: 'S', temp: 65, time: 60 }], sparge: 'batch', spargeTemp: 80 };
assert.equal(recipeValues({ brewDefaults: { units: 'US' }, recipe: { ...recipe, mashProfile: 'm9' } }, { mash: [...SKYNET_PROFILES.mash, own] }, { kept: true }).skn_rcp_Sparge_Temp, 80);
// no Mash Profile at all: 0 as before (a Process never stops on it)
assert.equal(recipeValues({ brewDefaults: { units: 'US' }, recipe }, {}, { kept: true }).skn_rcp_Sparge_Temp, 0);

// ---- 2) a probe's temperature in a message is in the Units
for (const [units, want, wantSet] of [['US', 'HLT at 164.8 °F', 'SV 152 °F'], ['Metric', 'HLT at 73.8 °C', 'SV 66.7 °C']]) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vfix-')), cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ brewDefaults: { units }, graphics: [{ id: 'v1', kind: 'vessel', name: 'HLT_Vessel' }], elements: [
    { name: 'T1', type: 'temperature', units: '°C', device: 'X' },
    { name: 'T2', type: 'temperature', units: '°C', device: 'X', integratedIn: 'v1', vpKind: 'thermowell' },
    { name: 'Out3', type: 'gGlobal', kind: 'string', dataType: 'string' },
    { name: 'T', type: 'gGlobal', kind: 'value', dataType: 'number' },
    { name: 'Out', type: 'gGlobal', kind: 'string', dataType: 'string' }, { name: 'Out2', type: 'gGlobal', kind: 'string', dataType: 'string' }] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  store.setProp('T1', 'value', 73.8, 'hw'); store.setProp('T1', 'setpoint', 66.6667, 'hw'); store.setProp('T2', 'value', 73.8, 'hw');
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
  const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };
  eng.write('m', 'T = T1\nOut = "HLT at " + T1 + " " + skn_rcp_Temp_Units\nOut2 = "SV " + T1.setpoint + " " + skn_rcp_Temp_Units\nOut3 = "HLT at " + HLT_Vessel.T2 + " " + skn_rcp_Temp_Units\n');
  eng.start('m');
  assert.ok(await until(() => store.getProp('Out2', 'value') !== ''), 'the Process ran');
  assert.equal(store.getProp('Out', 'value'), want, `${units}: a probe reading in a message is in the Units`);
  assert.equal(store.getProp('Out2', 'value'), wantSet, `${units}: a setpoint in a message is in the Units`);
  assert.equal(store.getProp('Out3', 'value'), want, `${units}: a probe built into a Vessel (HLT_Vessel.T2) in a message is in the Units`);
  assert.equal(+store.getProp('T', 'value'), 73.8, 'the Process itself still works in °C');
  clearTimeout(store._persistTimer);
}
// the 3 Vessel sample's messages write the Units word, never a fixed °C
for (const f of ['processes/BrewDay_Flow.txt', 'samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt'])
  assert.doesNotMatch(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /" °[CF]/, `${f}: a temperature in a message uses skn_rcp_Temp_Units`);

// ---- 3) the simulated chiller stops at its water temperature
const vals = { K: 80, P: true };
const fake = {
  devices: new Map([['D', { connection: 'simulator', cfg: { ambient: 20 }, name: 'D' }]]),
  _elementsOn: () => [{ name: 'K', type: 'temperature', sim: { cooler: 'P', coolRate: 6, coolTo: 14.4, ambient: 17.8 } }],
  _heatsNow: n => !!vals[n],
  store: { has: n => n in vals, getProp: n => vals[n], setProp: (n, p, v) => { vals[n] = v; } },
};
for (let i = 0; i < 5000; i++) Hardware.prototype._simulate.call(fake);
assert.ok(vals.K >= 14.4 && vals.K < 15, `the chiller cools to its water temperature and stops there (${vals.K})`);
vals.K = 10; Hardware.prototype._simulate.call(fake);
assert.ok(vals.K >= 10, 'below the water temperature the chiller does not cool it more');

console.log('video fixes tests passed');
process.exit(0);
