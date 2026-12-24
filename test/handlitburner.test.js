// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// A Hand Lit burner (OakBarn Brewery, 2026-12-24): Direct only, its gas opens only after a person's Done on a screen (one Done, one
// opening); the vessel box's Method list (Hand Lit: Direct; no gas valve Skynet runs: Manual Control; no probe: no Hysteresis)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store, handLitWords } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { gasMethodChoices, gasMethodKeys, manualGasLine, MANUAL_CONTROL } from '../public/gasburner.js';
import { startMethod, methodKeysOf, isHandLitBurner } from '../public/heatmethod.js';

// the vessel box's Method list
assert.deepEqual(gasMethodChoices({ igniter: 'hand', sky: true, probe: true }), ['onoff'], 'Hand Lit with a gas valve: Direct only');
assert.deepEqual(gasMethodChoices({ igniter: 'hand', sky: true, probe: false }), ['onoff']);
assert.deepEqual(gasMethodChoices({ igniter: 'hand', sky: false, probe: false }), [MANUAL_CONTROL], 'no gas valve, no probe: Manual Control');
assert.deepEqual(gasMethodChoices({ igniter: 'hand', sky: false, probe: true }), [MANUAL_CONTROL], 'a probe alone: still Manual Control');
assert.deepEqual(gasMethodChoices({ igniter: 'elec', sky: false, probe: true }), [MANUAL_CONTROL]);
assert.deepEqual(gasMethodChoices({ igniter: 'elec', sky: true, probe: true }), ['onoff', 'hysteresis', 'dutyCycle'], 'as before');
assert.deepEqual(gasMethodChoices({ igniter: 'pilotTc', sky: true, probe: false }), ['onoff', 'dutyCycle'], 'no probe: no Hysteresis');
assert.deepEqual(gasMethodChoices({ igniter: 'integrated', sky: true, probe: true }), [], 'Integrated has no Method');
assert.match(manualGasLine('lplp'), /solely responsible for safety\. Follow all the propane safety instructions from your propane company\./);
assert.match(manualGasLine('ng'), /natural gas safety instructions from your gas company/);
assert.match(manualGasLine(''), /gas safety instructions from your gas supplier/);
// the Build Tab and the Brain: Direct only
const hb = { name: 'B', type: 'digitalOut', gasValve: 'solenoid', ignition: 'hand', heatMethod: 'hysteresis' };
assert.equal(isHandLitBurner(hb), true);
assert.equal(startMethod(hb), 'onoff', 'a saved Hand Lit on Hysteresis runs Direct');
assert.deepEqual(methodKeysOf(hb), ['onoff']);
assert.deepEqual(gasMethodKeys(hb), ['onoff']);
assert.equal(isHandLitBurner({ ...hb, ignition: 'elec' }), false);

function make() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hand')), dir = path.join(d, 'scripts'); fs.mkdirSync(dir);
  const cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
    { name: 'HLT_Burner', label: 'HLT Burner', type: 'digitalOut', typeCode: 'Valve_Sgas', gasValve: 'solenoid', ignition: 'hand', heatMethod: 'onoff', device: 'MB', channel: 5 },
    { name: 'BK_Burner', type: 'digitalOut', typeCode: 'Valve_Sgas', gasValve: 'solenoid', ignition: 'elec', heatMethod: 'onoff', device: 'MB', channel: 6 },
  ] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  return { store, dir };
}
const on = (s, n) => !!s.getProp(n, 'state');
const wait = ms => new Promise(r => setTimeout(r, ms));
// a click, voice or MQTT: refused, the question goes to the screens; Done there opens it, once
{
  const { store, dir } = make();
  const engine = new Engine(store, dir, { logNow() { } });
  assert.equal(store.setProp('BK_Burner', 'state', true, 'ui'), true, 'an Electronic burner is not asked');
  assert.equal(store.setProp('HLT_Burner', 'state', true, 'mqtt'), false, 'voice or MQTT: the gas stays shut');
  assert.equal(on(store, 'HLT_Burner'), false);
  const ask = engine.valveList().find(a => a.light === 'HLT_Burner');
  assert.ok(ask, 'the pop-up is on the screens');
  assert.match(ask.label, /Hand Lit burner HLT Burner: have the lighter ready/);
  assert.match(engine.pressDone(''), /no pop-up with a Done button/, 'voice or MQTT cannot press its Done');
  store.setProp('HLT_Burner', 'state', true, 'ui');
  assert.equal(engine.valveList().filter(a => a.light).length, 1, 'asked once');
  engine.confirmValve(ask.name, 'open'); await wait(250);
  assert.equal(on(store, 'HLT_Burner'), true, 'Done on a screen opens it');
  store.setProp('HLT_Burner', 'state', false, 'ui');
  assert.equal(store.setProp('HLT_Burner', 'state', true, 'ui'), false, 'every later opening asks again');
  const again = engine.valveList().find(a => a.light);
  engine.confirmValve(again.name, 'cancel'); await wait(250);
  assert.equal(on(store, 'HLT_Burner'), false, 'Cancel: it stays shut');
  assert.equal(engine.valveList().filter(a => a.light).length, 0);
  // a restart or the board never opens it
  assert.equal(store.setProp('HLT_Burner', 'state', true, 'hw'), false);
  assert.equal(store.setProp('HLT_Burner', 'state', true, 'schema'), false);
  assert.equal(engine.valveList().filter(a => a.light).length, 0, 'nobody asked: no pop-up');
  assert.throws(() => store.setProp('HLT_Burner', 'state', true, 'script'), new RegExp(handLitWords('HLT_Burner').slice(0, 30)));
  clearTimeout(store._persistTimer);
}
// a Process waits on the pop-up; Brew Day's own lighter ask counts, asked once
{
  const { store, dir } = make();
  const engine = new Engine(store, dir, { logNow() { } });
  engine.write('Heat', ['// Heat', 'HLT_Burner = on', 'print "on"'].join('\n'));
  engine.start('Heat', 'user'); await wait(200);
  assert.equal(on(store, 'HLT_Burner'), false, 'the Process waits, the gas shut');
  const a = engine.valveList().find(x => x.light);
  assert.ok(a && a.ask, 'the lighter pop-up');
  assert.match(engine.pressDone(''), /no pop-up/, 'not by voice');
  engine.confirmValve(a.name); await engine.running.get('Heat')?.done; await wait(50);
  assert.equal(on(store, 'HLT_Burner'), true, 'Done: it opens');
  store.setProp('HLT_Burner', 'state', false, 'ui');
  engine.write('Brew', ['// Brew', 'ask "Hand Lit burner under the HLT: have the lighter ready. The gas opens when you press Done: light it at once."', 'HLT_Burner = on'].join('\n'));
  engine.start('Brew', 'user'); await wait(200);
  const b = engine.valveList().filter(x => x.light);
  assert.equal(b.length, 1, 'one pop-up, not an Alarm');
  engine.confirmValve(b[0].name); await engine.running.get('Brew')?.done; await wait(50);
  assert.equal(on(store, 'HLT_Burner'), true, 'not asked twice');
  // stopped while asking: the gas stays shut
  store.setProp('HLT_Burner', 'state', false, 'ui');
  engine.start('Heat', 'user'); await wait(200);
  engine.stop('Heat'); await wait(200);
  assert.equal(on(store, 'HLT_Burner'), false, 'Stop: shut');
  assert.equal(engine.valveList().filter(x => x.light).length, 0);
  clearTimeout(store._persistTimer);
}
console.log('handlitburner ok');
