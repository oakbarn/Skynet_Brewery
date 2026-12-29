// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// A HERMS mash (OakBarn Brewery, 2026-12-29, the recommended way A: "the HLT burner follows the HERMS probe during the mash, only while the
// mash pump runs"): the HLT heater heats by the HERMS coil out probe while .follow is set, and is Off when the pump stops, the probe is
// lost, the HLT water itself gets too hot, or the heater is turned Off (the mash ends). Then it heats by its own probe again.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Control } from '../lib/control.js';
import { compile } from '../lib/engine.js'; import { expand, FIELDS, fieldFits } from '../lib/brewprocess.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'herms'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
  { name: 'HLT_Temp', type: 'temperature', sensor: 'simulated', units: '°F' },
  { name: 'HERMS_Temp', type: 'temperature', sensor: 'simulated', units: '°F' },
  { name: 'HLT_Heat', type: 'digitalOut', subtype: 'element', device: 'MB', channel: 42, input: 'HLT_Temp', heatMethod: 'hysteresis', target: 152, onOffset: -1, onDelay: 0 },
  { name: 'Pump', type: 'digitalOut', subtype: 'pump', device: 'MB', channel: 43 },
] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const ctl = new Control(store), g = p => store.getProp('HLT_Heat', p);
let t = 0; const tick = () => { for (let i = 0; i < 20; i++) ctl.tick(t += 30000); };
const set = (n, v) => store.setProp(n, 'value', v);

// its own probe: the HLT at 158 is above 152, so it does not heat
set('HLT_Temp', 158); set('HERMS_Temp', 148);
store.setProp('HLT_Heat', 'state', true); tick();
assert.equal(g('output'), false, 'by its own probe: HLT 158 > 152, off');
// follows the HERMS probe with the pump running: 148 < 152, it heats
store.setProp('Pump', 'state', true);
store.setProp('HLT_Heat', 'followpump', 'Pump'); store.setProp('HLT_Heat', 'follow', 'HERMS_Temp'); tick();
assert.equal(g('output'), true, 'HERMS 148 < 152 with the pump on: heats');
// the mash comes up to temperature: off
set('HERMS_Temp', 153); tick(); assert.equal(g('output'), false, 'HERMS at temperature: off');
set('HERMS_Temp', 148); tick(); assert.equal(g('output'), true);
// the pump stops: off at once (no flow through the coil)
store.setProp('Pump', 'state', false); tick(); assert.equal(g('output'), false, 'pump off: heater off');
store.setProp('Pump', 'state', true); tick(); assert.equal(g('output'), true, 'pump on again: heats again');
// the HERMS probe is lost: off
set('HERMS_Temp', NaN); tick(); assert.equal(g('output'), false, 'HERMS probe lost: heater off');
set('HERMS_Temp', 148); tick(); assert.equal(g('output'), true);
// the HLT water itself too hot (Setpoint + 15 °F): off
set('HLT_Temp', 167); tick(); assert.equal(g('output'), false, 'HLT water at 152 + 15: off');
set('HLT_Temp', 160); tick(); assert.equal(g('output'), true);
// the mash ends: the heater is turned Off, which clears .follow; On again it heats by its own probe
store.setProp('HLT_Heat', 'state', false); tick();
assert.equal(g('output'), false); assert.equal(g('follow'), '', 'Off clears the follow');
store.setProp('HLT_Heat', 'state', true); tick();
assert.equal(g('output'), false, 'back on its own probe: HLT 160 > 152, off');
set('HLT_Temp', 150); tick(); assert.equal(g('output'), true, 'its own probe again');

// the Template: with a HERMS probe and an HLT heater, the mash steps heat with the HLT heater following it
assert.ok(FIELDS.HERMS_Probe && fieldFits('HERMS_Probe', { type: 'temperature' }), 'HERMS_Probe is a job');
const tpl = fs.readFileSync('templates/process/Mash/Skynet_Mash.txt', 'utf8');
const f = { HLT_Heater: 'HLT_Heat', HLT_Probe: 'HLT_Temp', Mash_Heater: 'MT_Gas', Mash_Probe: 'MT_Temp', Mash_Pump: 'Pump', HERMS_Probe: 'HERMS_Temp' };
for (const x of [f, { ...f, HERMS_Probe: '' }, { ...f, Mash_Pump: '' }, {}]) assert.deepEqual(compile(expand(tpl, x)).errors, [], JSON.stringify(x));
const herms = expand(tpl, f), plain = expand(tpl, { ...f, HERMS_Probe: '' });
assert.match(herms, /HLT_Heat\.followpump = "Pump"\n\s*HLT_Heat\.follow = "HERMS_Temp"/);
assert.doesNotMatch(herms, /MT_Gas = on/, 'the Mash Tun burner is not used with a HERMS');
assert.match(herms, /HLT_Heat\.follow = ""\n(?:\/\/.*\n)?\s*if skn_rcp_Sparge_Type == "none"\n\s*HLT_Heat = off\n\s*else\n\s*HLT_Heat\.setpoint = skn_rcp_Sparge_Temp\n\s*endif/, 'the mash ends: back to the sparge water on its own probe (No Sparge: the HLT heat goes off, Rule 17.32)');
assert.ok(herms.indexOf('HLT_Heat.follow = ""') < herms.indexOf('Pump = false'), 'it stops following before the pump stops');
assert.doesNotMatch(plain, /follow/, 'no HERMS probe: as before');
assert.match(plain, /MT_Gas = on/);
console.log('HERMS follow tests passed');
process.exit(0);
