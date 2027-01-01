// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// An External HERMS (OakBarn Brewery, 2026-12-31: "I have an external Counter Flow that is a Modified HERMS"; "The Hot water from the HLT
// runs through the outer tube while the wort goes through the inner tube"; it is moved by the "HLT Pump"): 13. on the vessel box picks it,
// it puts no coil in the vessel, the Manifold Grid's Counterflow Chiller is its exchanger, and the mash runs the HERMS Bath pump with the
// Mash Pump. The HLT heater heats only while both run, and never past its own Setpoint + 15 °F.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { POT_HERMS, potHermsKeys, hermsInVessel, isExternalHerms, potStart, potSpots } from '../public/vesselpot.js';
import { Store } from '../lib/store.js'; import { Control } from '../lib/control.js';
import { compile } from '../lib/engine.js'; import { expand, FIELDS, fieldFits } from '../lib/brewprocess.js';
import { brewJobsFromBuild } from '../public/rolematch.js';
import { addCannedSets } from '../lib/manifoldcatchup.js';
import { CANNED_SETS, findSet } from '../public/manifoldsets.js';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const app = rd('public/app.js'), eng = rd('lib/engine.js');

// 1. the choice, and no coil, IPs or wall places for it
assert.deepEqual(POT_HERMS.find(([k]) => k === 'external'), ['external', 'External (Counterflow, on the Manifold)']);
assert.ok(isExternalHerms('external') && !hermsInVessel('external') && hermsInVessel('lr') && !hermsInVessel('none'));
assert.deepEqual(potHermsKeys('external'), []);
assert.deepEqual(potSpots(potStart({ herms: 'external' })), potSpots(potStart({ herms: 'none' })), 'no wall place taken');
// its metal and Inlet rows only for a coil in the vessel; the built vessel is marked for the HERMS Bath job; the probe goes in a pipe
assert.equal((app.match(/\.\.\.\(hermsInVessel\(w\.herms\) \?/g) || []).length, 2, '11a/13A only for a coil');
assert.ok(app.includes("if (isExternalHerms(w.herms)) g.hermsExternal = true; else delete g.hermsExternal;"));
assert.equal((app.match(/typeof b === 'object' && hermsInVessel\(b\.herms\); \}\);/g) || []).length, 2, 'the HERMS probe is not put on the HLT for an External HERMS');
// 2. the Manifold Grid: a hint to place the Counterflow Chiller circle; the first one built is the HERMS Counterflow
assert.ok(app.includes("...(extHerms && !hasCode('CH') ? [h('div', { class: 'mgHint' }, `Your HLT has an External HERMS: put a Counterflow Chiller circle"));
assert.ok(app.includes("g.label = 'HERMS Counterflow'; }"));

// 3. the HERMS Bath job and the Mash Template
assert.ok(FIELDS.HERMS_Bath_Pump && fieldFits('HERMS_Bath_Pump', { type: 'digitalOut', subtype: 'pump' }));
const tpl = rd('templates/process/Mash/Skynet_Mash.txt');
const f = { HLT_Heater: 'HLT_Heat', HLT_Probe: 'HLT_Temp', Mash_Probe: 'MT_Temp', Mash_Pump: 'MashPump', HERMS_Probe: 'HERMS_Temp', HERMS_Bath_Pump: 'HLTPump', Sparge_Pump: 'HLTPump' };
for (const x of [f, { ...f, HERMS_Bath_Pump: '' }, { ...f, HERMS_Probe: '' }, { ...f, Mash_Pump: '' }]) assert.deepEqual(compile(expand(tpl, x)).errors, [], JSON.stringify(x));
const ext = expand(tpl, f), coil = expand(tpl, { ...f, HERMS_Bath_Pump: '' });
assert.match(ext, /MashPump = true\n(?:\/\/.*\n)*set_manifold "HERMS Bath"\nHLTPump = true/, 'the valves first, then the HERMS Bath pump, with the Mash Pump');
assert.match(ext, /HLT_Heat\.followpump = "MashPump,HLTPump"/, 'heats only while both pumps run');
const off = ext.indexOf('HLTPump = false'), first = ext.indexOf('step "First wort"');
assert.ok(off > ext.indexOf('MashPump = false') && off < first, 'the mash is done: the HERMS Bath pump stops before the sparge uses the same pump');
assert.ok(!/HERMS Bath/.test(coil) && /followpump = "MashPump"\n/.test(coil) && !/MashPump,/.test(coil), 'a coil HERMS: as before');

// 4. the Brain: both pumps must run; the HLT never past its own Setpoint + 15 °F while the water pump is off
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'extherms')), cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
  { name: 'HLT_Temp', type: 'temperature', sensor: 'simulated', units: '°F' }, { name: 'HERMS_Temp', type: 'temperature', sensor: 'simulated', units: '°F' },
  { name: 'HLT_Heat', type: 'digitalOut', subtype: 'element', device: 'MB', channel: 42, input: 'HLT_Temp', heatMethod: 'hysteresis', target: 152, onOffset: -1, onDelay: 0 },
  { name: 'MashPump', type: 'digitalOut', subtype: 'pump', device: 'MB', channel: 43 }, { name: 'HLTPump', type: 'digitalOut', subtype: 'pump', device: 'MB', channel: 44 }] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const ctl = new Control(store), g = p => store.getProp('HLT_Heat', p); let t = 0; const tick = () => { for (let i = 0; i < 20; i++) ctl.tick(t += 30000); };
const set = (n, v) => store.setProp(n, 'value', v);
set('HLT_Temp', 160); set('HERMS_Temp', 140);
store.setProp('HLT_Heat', 'state', true); store.setProp('MashPump', 'state', true); store.setProp('HLTPump', 'state', true);
store.setProp('HLT_Heat', 'followpump', 'MashPump,HLTPump'); store.setProp('HLT_Heat', 'follow', 'HERMS_Temp'); tick();
assert.equal(g('output'), true, 'both pumps run, the wort is cold: it heats');
store.setProp('HLTPump', 'state', false); tick();
assert.equal(g('output'), false, 'no HLT water through the exchanger: off');
store.setProp('HLTPump', 'state', true); set('HLT_Temp', 167); tick();
assert.equal(g('output'), false, 'the HLT water at its Setpoint + 15 °F: off');

// 5. the job starts on the HLT's pump when its HLT has an External HERMS (never on the Mash Pump)
const build = ext => ({ elements: [{ name: 'P1', type: 'digitalOut', subtype: 'pump' }, { name: 'P2', type: 'digitalOut', subtype: 'pump' }, { name: 'HERMS Temp', type: 'temperature' }],
  graphics: [{ kind: 'vessel', name: 'H', vtype: 'HLT', ...(ext ? { hermsExternal: true } : {}) }, { kind: 'vessel', name: 'M', vtype: 'Mash Tun' }, { kind: 'vessel', name: 'B', vtype: 'Brew Kettle' }],
  transfers: [{ from: 'H', to: 'M', open: ['P1'] }, { from: 'M', to: 'B', open: ['P2'] }] });
assert.equal(brewJobsFromBuild(build(true)).HERMS_Bath_Pump, 'P1');
assert.equal(brewJobsFromBuild(build(false)).HERMS_Bath_Pump, undefined);

// 6. the HERMS Bath Manifold Set: in every Schema (once), and an empty Skynet Set (red, then blue) when a Schema has none
assert.ok(CANNED_SETS.includes('HERMS Bath'));
for (const f of ['config/brewery.json', 'samples/configs/three-vessel-one-pump/config.json']) { const c = JSON.parse(rd(f)); const s = findSet(c.manifoldSets, 'HERMS Bath'); assert.ok(s && s.skynet && !s.steps.length, f); }
const st = { config: { manifoldSets: [] }, writeConfig() { this.w = (this.w || 0) + 1; } };
assert.deepEqual(addCannedSets(st), ['HERMS Bath']); assert.ok(findSet(st.config.manifoldSets, 'HERMS Bath'));
st.config.manifoldSets = []; assert.deepEqual(addCannedSets(st), [], 'deleted by the brewer: not put back'); assert.equal(st.w, 1);
assert.ok(eng.includes('?? (canned ? cannedSet(canned) : null)'), 'a Schema without it: an empty Skynet Set');
console.log('External HERMS tests passed');

// a Gas Burner on a °F probe: a Process's Setpoint (°C) is turned into the probe's °F, as an element's is (2026-12-31, a simulated External
// HERMS mash: the HLT burner got 66.7 for 152 °F and never heated); a Fermentor Chiller too
{ const { procTemp, fromProc, tempKind } = await import('../lib/proctemp.js');
  const probe = { name: 'HLT_Temp', type: 'temperature', units: '°F' }, get = n => (n === 'HLT_Temp' ? probe : null);
  const burner = { name: 'HLT_Gas', type: 'digitalOut', typeCode: 'Valve_Sgas', gasValve: 'solenoid', input: 'HLT_Temp' };
  const t = procTemp(burner, 'setpoint', get);
  assert.ok(t && t.kind === 'abs', 'a burner Setpoint is a temperature');
  assert.equal(Math.round(fromProc(t, 66.7)), 152, '66.7 °C is set as 152 °F');
  assert.equal(tempKind(burner, 'onoffset'), 'diff');
  assert.equal(tempKind({ type: 'digitalOut', subtype: 'fermChiller', input: 'HLT_Temp' }, 'setpoint'), 'abs'); }

// 13A. Exchanger Wort Out probe (2026-12-31: "I am not sure so I will see it on the Build"): the imported probes to pick from, Choose Probe
// first and never a guess; kept on the vessel box and the built vessel; the Brew Process job takes it; none set: the Mash says so
{ assert.ok(app.includes("...(isExternalHerms(w.herms) ? [['hermsProbe', '13A. Exchanger Wort Out probe', 'sel', [['', 'Choose Probe'], ...(w._extProbes || [])"), '13A row, Choose Probe first');
  assert.ok(app.includes("work._extProbes = ivProbeChoices(a, ctx.importItems);"));
  assert.ok(app.includes("if (isExternalHerms(w.herms) && w.hermsProbe) g.hermsProbe = String(w.hermsProbe); else delete g.hermsProbe;"));
  const { VESSEL_BOX_KEYS } = await import('../public/setupinterview.js'); assert.ok(VESSEL_BOX_KEYS.includes('hermsProbe'));
  const base = { elements: [{ name: 'BM_59', type: 'temperature', bru: { name: 'MB_59_10K_MashReturn_B1' } }, { name: 'BM_61', type: 'temperature', label: 'Wort Out', bru: { name: 'MB_61_10kWortOut_B1' } },
      { name: 'HLTPump', type: 'digitalOut', subtype: 'pump' }, { name: 'MashPump', type: 'digitalOut', subtype: 'pump' }],
    transfers: [{ from: 'HLT', to: 'MT', open: ['HLTPump'] }, { from: 'MT', to: 'BK', open: ['MashPump'] }] };
  const vs = p => [{ kind: 'vessel', vtype: 'HLT', name: 'HLT', hermsExternal: true, ...(p ? { hermsProbe: p } : {}) }, { kind: 'vessel', vtype: 'Mash Tun', name: 'MT' }, { kind: 'vessel', vtype: 'Brew Kettle', name: 'BK' }];
  const picked = brewJobsFromBuild({ ...base, graphics: vs('MB_61_10kWortOut_B1') });
  assert.equal(picked.HERMS_Probe, 'BM_61', 'the picked probe, by its imported name'); assert.equal(picked.HERMS_Bath_Pump, 'HLTPump');
  assert.equal(brewJobsFromBuild({ ...base, graphics: vs('Wort Out') }).HERMS_Probe, 'BM_61', 'or by its Label');
  const open = brewJobsFromBuild({ ...base, graphics: vs('') });
  assert.equal(open.HERMS_Probe, undefined, 'two probes could fit: never guessed'); assert.equal(open.HERMS_Bath_Pump, 'HLTPump', 'the HERMS Bath pump is still set');
  const tplNow = rd('templates/process/Mash/Skynet_Mash.txt'), g0 = { Mash_Probe: 'MT_Temp', Mash_Pump: 'MashPump', HLT_Heater: 'HLT_Heat', HERMS_Bath_Pump: 'HLTPump' };
  const miss = expand(tplNow, g0), set = expand(tplNow, { ...g0, HERMS_Probe: 'HERMS_Temp' });
  assert.match(miss, /step "HERMS probe missing"\nask "Your HLT has an External HERMS, but no probe is set/, 'no probe: the Mash says so first');
  assert.ok(miss.indexOf('HERMS probe missing') < miss.indexOf('MashPump = true'));
  assert.doesNotMatch(miss, /set_manifold "HERMS Bath"/, 'and runs without the HERMS');
  assert.doesNotMatch(set, /HERMS probe missing/); assert.doesNotMatch(expand(tplNow, { ...g0, HERMS_Bath_Pump: '' }), /HERMS probe missing/, 'no External HERMS: nothing said');
  for (const x of [g0, { ...g0, HERMS_Probe: 'HERMS_Temp' }]) assert.deepEqual(compile(expand(tplNow, x)).errors, []); }
