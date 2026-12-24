// The Gas Burner (OakBarn Brewery, 2026-12-21: "Gas Burner as sort of a bundled Skynet Device type (that cannot be un bundled", Rule 6.49):
// one Device with Burner kind, Method, one Igniter and flame safety list, its probe; saved Schemas changed over once on load; an Electronic
// igniter relights at every opening in Hysteresis or Duty Cycle; ONE warning for that, none with a Pilot
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import * as G from '../public/gasburner.js';
import { isMethodDevice, methodKeysOf, allowedMethods, offsetSignProblem } from '../public/heatmethod.js';
import { isGasBurner, flameSettings } from '../public/flameout.js';
import { BurnerLight } from '../lib/burnerlight.js';

// Burner kind, Igniter list (safety folded in), Methods
assert.deepEqual(G.BURNER_KINDS.map(([k]) => k), ['separate', 'integrated']);
assert.deepEqual(G.IGNITIONS.map(i => i[0]), ['pilotTc', 'pilotCut', 'pilot', 'elecCut', 'elec', 'hand']);
assert.deepEqual(G.IGNITER_10B[0], ['integrated', 'Integrated (Control and Ignition)'], 'Integrated is a 10B tick choice');
const b = { type: 'digitalOut', subtype: 'valve', typeCode: 'Valve_Sgas', gasValve: 'solenoid', burnerKind: 'separate', ignition: 'elec', heatMethod: 'hysteresis', methodSpot_dutyCycle: true };
assert.ok(isMethodDevice(b) && isGasBurner(b));
assert.deepEqual(methodKeysOf(b), ['onoff', 'hysteresis', 'dutyCycle'], 'no PID or Deadband for gas');
assert.deepEqual(allowedMethods(b), ['onoff', 'hysteresis', 'dutyCycle']);
assert.deepEqual(methodKeysOf({ ...b, burnerKind: 'integrated' }), ['onoff'], 'Integrated: Direct only');
assert.match(offsetSignProblem(b, 'onoffset', 2) ?? '', /heats/, 'a burner only heats: its Offset has a minus');
// the safety, asked once on the Igniter
assert.equal(G.flameSafetyOf({ ...b, ignition: 'pilotTc' }), 'thermocouple'); assert.equal(G.flameSafetyOf({ ...b, ignition: 'elecCut' }), 'cutoff');
assert.equal(flameSettings({ ...b, ignition: 'pilotTc', flameSafety: 'none' }).safety, 'thermocouple', 'the Igniter list wins over an old Flame safety');
assert.ok(G.needsIgniterDevice(b) && !G.needsIgniterDevice({ ...b, ignition: 'pilot' }) && !G.needsIgniterDevice({ ...b, burnerKind: 'integrated' }));
// ONE warning: Duty Cycle or Hysteresis with an Electronic igniter, never with a Pilot or Direct
assert.ok(G.relightWarns('hysteresis', b) && G.relightWarns('dutyCycle', { ...b, ignition: 'elecCut' }));
assert.ok(!G.relightWarns('onoff', b) && !G.relightWarns('hysteresis', { ...b, ignition: 'pilotTc' }) && !G.relightWarns('hysteresis', { ...b, burnerKind: 'integrated' }));
assert.match(G.RELIGHT_WARNING, /safety risk/); assert.match(G.RELIGHT_WARNING, /wears out the igniter/); assert.match(G.RELIGHT_WARNING, /wider Hysteresis Offset/);
assert.match(G.BURNER_CAVEAT, /solely responsible for the safety .* wear and tear/);
assert.ok(G.probeControls('hysteresis') && !G.probeControls('dutyCycle') && !G.probeControls('onoff'));
assert.deepEqual(G.gasPowersOf('thermocouple').map(([k]) => k), ['24vdc', '24vac', 'mv']);

// saved before: changed over once (no old ways)
{ const els = [
    { name: 'HE', type: 'digitalOut', subtype: 'element', gasBurner: true, heatMethod: 'pid', input: 'T', flameIgniter: 'IG', flameSafety: 'cutoff', imageOff: 'Images/Skynet/Other_Equipment/BigMacRElementOff.svg', methodSpot_pid: true },
    { name: 'IG', type: 'digitalOut', igniter: 'flat', burnerOf: 'HE' },
    { name: 'SP', type: 'digitalOut', subtype: 'valve', gasValve: 'standingPilot', gasPower: '24vac' },
    { name: 'EI', type: 'digitalOut', subtype: 'valve', gasValve: 'ignition', heatMethod: 'hysteresis' },
    { name: 'BV', type: 'digitalOut', subtype: 'valve', gasValve: 'ballValve', flameIgniter: 'IG2' },
    { name: 'IG2', type: 'digitalOut', igniter: 'pilot' },
    { name: 'Pump', type: 'digitalOut', subtype: 'pump' }];
  assert.equal(G.burnersToday(els), true);
  const [he, , sp, ei, bv, , pump] = els;
  assert.deepEqual([he.subtype, he.typeCode, he.gasValve, he.heatMethod, he.ignition, he.flameSafety, he.gasBurner, he.methodSpot_pid], ['valve', 'Valve_Sgas', 'solenoid', 'hysteresis', 'elecCut', 'cutoff', undefined, undefined], 'Heating Element (Gas burner): a Gas Burner, PID -> Hysteresis');
  assert.equal(he.name, 'HE', 'its name stays'); assert.equal(he.input, 'T', 'its probe stays'); assert.match(he.imageOff, /Burner No Flame/);
  assert.deepEqual([sp.gasValve, sp.ignition, sp.burnerKind, sp.flameSafety], ['thermocouple', 'pilotTc', 'separate', 'thermocouple'], 'Standing Pilot: Thermocouple combination valve');
  assert.deepEqual([ei.burnerKind, ei.heatMethod], ['integrated', 'onoff'], 'Electronic Ignition valve: Integrated');
  assert.deepEqual([bv.gasValve, bv.ignition], ['ballValve', 'pilot'], 'the Motorized Gas Ball Valve is kept; its Pilot igniter read');
  assert.equal(pump.burnerKind, undefined, 'nothing else changes');
  assert.equal(G.burnersToday(els), false, 'once: a second load changes nothing');
}

// the Brain: an Electronic igniter sparks at EVERY opening in Hysteresis; the Burner Lit Alarm only at the first
{ const els = { B: { name: 'B', ...b, flameIgniter: 'Ign', litAlarm: 'Lit' }, Ign: { name: 'Ign', type: 'digitalOut', igniter: 'flat' }, Lit: { name: 'Lit', type: 'alarm' } };
  const vals = { 'B.method': 'Hysteresis' };
  const store = Object.assign(new EventEmitter(), { get: n => els[n], getProp: (n, p) => vals[`${n}.${p}`], setProp(n, p, v) { vals[`${n}.${p}`] = v; this.emit('change', n, p, v); } });
  let timers = [];
  new BurnerLight({ store, setTimer: (f, ms) => { const t = { f, ms }; timers.push(t); return t; }, clearTimer: t => { timers = timers.filter(x => x !== t); } });
  store.setProp('B', 'state', true);
  assert.equal(vals['Ign.state'], undefined, 'On, but the gas is not open yet (above the Setpoint): no spark');
  store.setProp('B', 'output', true);
  assert.equal(vals['Ign.state'], true, 'the gas opens: it sparks'); timers.shift().f();
  assert.equal(vals['Ign.state'], false); assert.equal(vals['Lit.active'], true, 'first lighting: the Burner Lit Alarm asks');
  vals['Lit.active'] = false;
  store.setProp('B', 'output', false); store.setProp('B', 'output', true);
  assert.equal(vals['Ign.state'], true, 'the gas opens again: a relight'); timers.shift().f();
  assert.equal(vals['Lit.active'], false, 'a relight does not ask again');
  // a Pilot is never sparked
  els.B.ignition = 'pilotTc'; vals['Ign.state'] = 'x';
  store.setProp('B', 'output', false); store.setProp('B', 'output', true);
  assert.equal(vals['Ign.state'], 'x', 'a Pilot stays lit: never sparked');
}

// the Brain changes a saved Schema over when it loads it
{ const { Store } = await import('../lib/store.js');
  const os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gasburner-')), cfg = path.join(dir, 'config.json');
  fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
    { name: 'BK_Temp', type: 'temperature', sensor: 'simulated', units: '°F' },
    { name: 'BK_Burner', type: 'digitalOut', subtype: 'element', gasBurner: true, heatMethod: 'deadband', flameSafety: 'thermocouple', device: 'MB', channel: 5, input: 'BK_Temp' },
    { name: 'HLT_Burner', type: 'digitalOut', subtype: 'element', gasBurner: true, heatMethod: 'hysteresis', device: 'MB', channel: 6 }] }));
  const store = new Store(cfg, path.join(dir, 'data')); store.load();
  const el = store.get('BK_Burner');
  assert.equal(el.subtype, 'valve'); assert.equal(el.gasValve, 'solenoid'); assert.equal(el.heatMethod, 'hysteresis');
  assert.equal(JSON.parse(fs.readFileSync(cfg, 'utf8')).elements[1].typeCode, 'Valve_Sgas', 'written back: changed over once');
  assert.equal(store.getProp('BK_Burner', 'method'), 'Hysteresis', 'it runs by its Method on the Brain');
  assert.equal(store.get('HLT_Burner').ignition, 'hand', 'no igniter: Hand Lit');
  assert.equal(store.get('HLT_Burner').heatMethod, 'onoff', 'a Hand Lit burner is Direct only (2026-12-24)');
  fs.rmSync(dir, { recursive: true, force: true });
}

// the Panel: Burner kind first, Integrated hides the rows, the caveat on the page, the one warning
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const kind = await choose\('Burner kind', BURNER_KINDS/);
assert.match(app, /\['_burnCaveat', BURNER_CAVEAT, 'note', null, false, false, \{ keep: true \}\],\n    \['_burnGroup', 'Group Type', 'ro', 'Bundle \(Skynet made: never un-bundled\)'/);      // kept ON THE PAGE, not moved into a hover balloon
assert.match(app, /const mbvTitle = e => e\?\.gasValve \? e\._title \|\| 'Gas Burner'/);
assert.match(app, /\.\.\.\(integ \? \[\] : \[\['gasValve', 'Gas Valve Type'/, 'Integrated hides Gas Valve, Igniter and Method');
assert.match(app, /if \(relightNeeded\(e\) && !\(await relightAsk\(e, heatMethodKey\(e\.heatMethod\)\)\)\) e\.heatMethod = 'onoff';/);
assert.doesNotMatch(app, /\['gasBurner', 'Gas burner', 'bool'/, 'no Gas burner switch on a Heating Element');
assert.doesNotMatch(app, /\['flameSafety', 'Flame safety', 'sel'/, 'the flame safety is asked once, on the Igniter');
// an Equipment Profile and a User Template saved before Rule 6.49 are brought up on read too, at any depth
{
  const prof = { slots: [{ device: { type: 'digitalOut', subtype: 'element', gasBurner: true, heatMethod: 'pid', flameSafety: 'cutoff', name: 'BK_Burner' } }],
    elements: [{ type: 'digitalOut', subtype: 'valve', gasValve: 'standingPilot', name: 'HLT_Burner' }, { type: 'digitalOut', subtype: 'pump', name: 'P1' }] };
  assert.equal(G.burnersDeep(prof), true);
  const a = prof.slots[0].device, b = prof.elements[0];
  assert.equal(a.subtype, 'valve'); assert.equal(a.typeCode, 'Valve_Sgas'); assert.equal(a.heatMethod, 'hysteresis'); assert.equal(a.gasBurner, undefined);
  assert.equal(b.gasValve, 'thermocouple'); assert.equal(b.ignition, 'pilotTc');
  assert.equal(prof.elements[1].subtype, 'pump');
  assert.equal(G.burnersDeep(prof), false, 'once only');
  for (const f of ['lib/equipment.js', 'lib/templates.js']) assert.match(fs.readFileSync(f, 'utf8'), /groupKeys\(o\); burnersDeep\(o\); return o;/, f);
}
console.log('gas burner tests passed');
