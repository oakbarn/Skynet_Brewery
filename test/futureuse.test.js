// Future Use: No Hardware Yet (Rule 6.55; PR 965 test run, items 6 and 8; OakBarn Brewery, 2026-12-22): the Port is held, nothing turns
// it on, a Process stops with one message, a Fermentor Control runs on its other side only, and Start Brew Day warns once.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Control } from '../lib/control.js';
import { Engine } from '../lib/engine.js';
import { canFutureUse, FUTURE_USE_WORDS } from '../public/futureuse.js';
import { chillerDutyShort, CHILLER_DUTY_START_MS } from '../public/heatmethod.js';

assert.equal(canFutureUse({ type: 'digitalOut', device: 'MB' }), true);
assert.equal(canFutureUse({ type: 'temperature', device: 'MB' }), true, 'an input can be marked too (2026-12-23: "why not on all entries?")');
for (const type of ['digitalIn', 'flowMeter', 'hydrometer', 'analogIn', 'scale']) assert.equal(canFutureUse({ type, device: 'MB' }), true, type);
assert.equal(FUTURE_USE_WORDS, 'Tick if not wired yet');
assert.equal(canFutureUse({ type: 'digitalOut' }), false, 'only on a Port');

function make(extra = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fut')), dir = path.join(d, 'scripts'); fs.mkdirSync(dir);
  const cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator' }], elements: [
    { name: 'T', type: 'temperature', sensor: 'simulated', units: '°F' },
    { name: 'Mat', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', device: 'MB', channel: 5, input: 'T', target: 150, onOffset: -1, futureUse: extra.heat ?? true },
    { name: 'Freezer', type: 'digitalOut', device: 'MB', channel: 6, futureUse: extra.cool ?? false },
    { name: 'Pump', type: 'digitalOut', device: 'MB', channel: 7, futureUse: true },
    { name: 'FV1', type: 'fermentor', input: 'T', heat: 'Mat', cool: 'Freezer', target: 66, heatOffset: 1, coolOffset: 1, changeover: 0, heatDelay: 0, heatMinRun: 0, coolDelay: 0, coolMinRun: 0, predictive: false },
  ] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  return { store, ctl: new Control(store), dir };
}
// nothing turns it on; Off is always allowed
{
  const { store } = make();
  assert.throws(() => store.setProp('Pump', 'state', true, 'ui'), /Pump is marked Not wired yet, so Skynet never turns it on/);
  assert.throws(() => store.setProp('Pump', 'state', true, 'mqtt'), /Not wired yet/, 'voice or MQTT gets the same answer');
  assert.throws(() => store.setProp('Pump', 'value', 1, 'script'), /Not wired yet/);
  assert.equal(store.setProp('Pump', 'state', false, 'ui'), false, 'Off is fine');
  assert.equal(!!store.getProp('Pump', 'state'), false);
  clearTimeout(store._persistTimer);
}
// a Fermentor Control: heater Future Use = Cool only; cooler Future Use = Heat only; both = Off; unticked = both again
{
  const { store, ctl } = make();
  const on = n => !!store.getProp(n, 'state');
  store.setProp('FV1', 'state', true);
  store.setProp('T', 'value', 60); ctl.tick(1000); ctl.tick(2000);
  assert.equal(on('Mat'), false, 'the heater is Future Use: never switched, so it runs Cool only');
  store.setProp('T', 'value', 70); ctl.tick(3000); ctl.tick(4000);
  assert.equal(on('Freezer'), true, 'it still cools');
  clearTimeout(store._persistTimer);
}
{
  const { store, ctl } = make({ heat: false, cool: true });
  const on = n => !!store.getProp(n, 'state');
  store.setProp('FV1', 'state', true);
  store.setProp('T', 'value', 70); ctl.tick(1000); ctl.tick(2000);
  assert.equal(on('Freezer'), false, 'the cooler is Future Use: Heat only');
  store.setProp('T', 'value', 60); ctl.tick(3000); ctl.tick(4000);
  assert.equal(on('Mat'), true, 'it still heats');
  clearTimeout(store._persistTimer);
}
{
  const { store, ctl } = make({ heat: true, cool: true });
  store.setProp('FV1', 'state', true);
  store.setProp('T', 'value', 70); ctl.tick(1000); ctl.tick(2000);
  assert.equal(store.getProp('FV1', 'doing'), 'Off', 'both Future Use: it stays Off');
  assert.equal(!!store.getProp('Freezer', 'state') || !!store.getProp('Mat', 'state'), false);
  clearTimeout(store._persistTimer);
}
{
  const { store, ctl } = make({ heat: false, cool: false });
  const on = n => !!store.getProp(n, 'state');
  store.setProp('FV1', 'state', true);
  store.setProp('T', 'value', 60); ctl.tick(1000); ctl.tick(2000);
  assert.equal(on('Mat'), true, 'unticked: it heats and cools again');
  clearTimeout(store._persistTimer);
}
// a Process that reaches it stops with one plain message; Start Brew Day warns once
{
  const { store, dir } = make();
  const engine = new Engine(store, dir, { logNow() { } });
  const alerts = []; engine.on('alert', a => alerts.push(a));
  engine.write('Fill', ['// Fill', 'Pump.state = true', 'print "never"'].join('\n'));
  engine.write('BrewDay_Flow', ['// BrewDay_Flow', 'print "brew"'].join('\n'));
  const run = async n => { await engine.running.get(n)?.done; await new Promise(r => setTimeout(r, 20)); };
  engine.start('Fill', 'user'); await run('Fill');
  assert.equal(engine.list().find(x => x.name === 'Fill').state, 'error');
  assert.match(engine.errorStopList()[0].msg, /Pump is marked Not wired yet/);
  assert.deepEqual(engine.futureUseIn(), [{ device: 'Pump', processes: ['Fill'] }], 'Mat is not named in any Process');
  engine.start('BrewDay_Flow', 'user'); await run('BrewDay_Flow');
  assert.equal(alerts.length, 1, 'one warning at Start Brew Day');
  assert.match(alerts[0].text, /Not wired yet: Pump \(used by Fill\)/);
  clearTimeout(store._persistTimer);
}
// a Ferment Chiller on Duty Cycle: a 30 minute start, one warning once its Off time is under 5 minutes (PR 965 item 12)
{
  const c = { name: 'Chiller', type: 'digitalOut', subtype: 'fermChiller', heatMethod: 'dutyCycle', dutyCycle: 50 };
  assert.equal(CHILLER_DUTY_START_MS, 1800000);
  assert.equal(chillerDutyShort(c), null, '15 minutes Off of a 30 minute cycle: fine');
  assert.match(chillerDutyShort({ ...c, interval: 60000 }), /Off for only 30 seconds .* Fine for a pump\. Hard on a compressor\./);
  assert.equal(chillerDutyShort({ ...c, heatMethod: 'hysteresis', interval: 1000 }), null, 'only Duty Cycle');
  assert.equal(chillerDutyShort({ ...c, interval: 1000, dutyCycle: 0 }), null, 'never On: nothing to warn');
}
console.log('futureuse tests passed');
// a marked input (2026-12-23): no reading is taken, a Process that reads it stops with one message, a Fermentor Control on it stays Off
{
  const { store, ctl, dir } = make({ heat: false });
  store.get('T').futureUse = true;
  assert.equal(store.setProp('T', 'value', 150, 'hw'), false, 'no reading from the board');
  assert.equal(Number.isFinite(Number(store.getProp('T', 'value'))) && store.getProp('T', 'value') !== null && store.getProp('T', 'value') !== undefined, false, 'it shows no reading');
  store.setProp('FV1', 'state', true); ctl.tick(1000); ctl.tick(2000);
  assert.equal(!!store.getProp('Mat', 'state') || !!store.getProp('Freezer', 'state'), false, 'nothing controls by it');
  const engine = new Engine(store, dir, { logNow() { } });
  engine.write('Heat', ['// Heat', 'wait T.value > 140', 'print "never"'].join('\n'));
  engine.start('Heat', 'user'); await engine.running.get('Heat')?.done; await new Promise(r => setTimeout(r, 20));
  assert.equal(engine.list().find(x => x.name === 'Heat').state, 'error', 'it never waits on nothing');
  assert.match(engine.errorStopList()[0].msg, /T is marked Not wired yet, so Skynet takes no reading from it/);
  store.get('T').futureUse = false; store.setProp('T', 'value', 150, 'hw');
  assert.equal(Number(store.getProp('T', 'value')), 150, 'unticked: read again');
  clearTimeout(store._persistTimer);
}
console.log('future use inputs ok');
