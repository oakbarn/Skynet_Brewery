// Simulation mode: the faster clock, skipping ahead, the Time jumps table, the Process timeline,
// and that no real board is opened while it is on.  Run: node test/simulation.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { Hardware } from '../lib/hardware.js';
import { clock } from '../lib/simclock.js';
import { Simulation, cleanSimulation } from '../lib/simulation.js';
import { timeline } from '../lib/timeline.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bpsim'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({
  devices: [{ name: 'MEGA1', connection: 'ethernet', host: '127.0.0.1', port: 1 }],
  elements: [{ name: 'tm_Mash', type: 'timer', timerType: 'countup' }, { name: 'Pump', type: 'digitalOut', device: 'MEGA1', channel: 5 },
    { name: 'Mash_Temp', type: 'temperature', device: 'MEGA1', units: '°C' }, { name: 'msg', type: 'gGlobal', kind: 'string' }],
}));
const scripts = path.join(d, 'scripts'); fs.mkdirSync(scripts);
fs.writeFileSync(path.join(scripts, 'Mash.txt'), `tm_Mash.value = 00:00:00
start "tm_Mash"
Pump.state = true
wait tm_Mash.value >= 00:10:00
msg.value = "check pH"
sleep 600000
print "stir"
wait Mash_Temp.value > 150
print "hot"
sleep 5000
print "done"
`);
fs.writeFileSync(path.join(scripts, 'Reach.txt'), 'wait Mash_Temp.value > 500\nprint "reached"\n');
fs.writeFileSync(path.join(scripts, 'Auto.txt'), 'print "a"\nsleep 1200000\nprint "b"\nwait Mash_Temp.value > 500\nsleep 1200000\nprint "c"\n');
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, scripts, { logNow() { } });
const hw = new Hardware(store);
const sim = new Simulation({ store, engine, hw });
const prints = []; engine.on('print', p => prints.push(p.text));
const tick = clock.stepper(); const timers = setInterval(() => store.tickTimers(tick() / 1000), 20);

// settings are cleaned
const c = cleanSimulation({ on: 1, speed: 99999, jumps: [{ when: 'timer', name: 'tm_Mash', after: -3, jump: '50:00' }, { name: '' }] });
assert.equal(c.reachWaits, true, 'waits on readings are pretended by default'); assert.equal(c.reachAfter, 60);
assert.equal(c.speed, 1000); assert.equal(c.jumps.length, 1); assert.equal(c.jumps[0].jump, '00:50:00'); assert.equal(c.jumps[0].after, 0);

// the Process timeline: when each step happens, without running anything
const tl = timeline(engine, 'Mash');
const at = line => tl.rows.find(r => r.line === line);
assert.equal(at(5).at, 600, 'pH check 10 minutes in');
assert.equal(at(7).at, 1200, 'stir after the 10 minute sleep');
assert.equal(at(8).unknown, true, 'a wait on a temperature cannot be known ahead');
assert.equal(at(11).after, 8, 'steps after it are timed from the end of that wait');
assert.equal(at(11).at, 5);
assert.equal(store.getProp('Pump', 'state'), false, 'the timeline switched nothing');
assert.equal(store.getProp('msg', 'value'), '', 'the timeline changed nothing');

// simulation off: skipping is refused, real board type is kept
assert.throws(() => sim.skip(1000), /simulation mode/);

// simulation on: the board is replaced by the simulator
// switching it on starts at 25x with Auto skip on (Fritz, 2026-10-28); a speed sent with it wins
sim.save({ on: true });
assert.equal(sim.cfg.speed, 25); assert.equal(sim.cfg.autoSkip, true);
sim.save({ speed: 5, autoSkip: false });
assert.equal(sim.cfg.speed, 5, 'a later change is kept'); assert.equal(sim.cfg.autoSkip, false);
sim.save({ on: false });
sim.save({ on: true, speed: 10, autoSkip: false, jumps: [{ when: 'timer', name: 'tm_Mash', after: 0.2, jump: '00:09:00' }] });
hw.start();
const dev = hw.list()[0];
assert.equal(dev.connection, 'simulator'); assert.equal(dev.simMode, true); assert.equal(dev.realConnection, 'ethernet');
assert.ok(clock.active); assert.equal(clock.speed, 10);

// the clock runs 10x and a Process sleep follows it
let t0 = clock.now(); await wait(200);
const ran = clock.now() - t0;
assert.ok(ran > 1500 && ran < 3500, `10x speed: 200 ms real is about 2 s, got ${ran}`);

// Time jumps table: 0.2 s after tm_Mash starts, jump 9 minutes; then skip to next event
engine.start('Mash', 'test');
await wait(600);
assert.ok(store.getProp('tm_Mash', 'value').s >= 540, 'mash timer jumped ahead ' + store.getProp('tm_Mash', 'value'));
await wait(6500);    // the last 60 s at 10x
assert.equal(store.getProp('msg', 'value'), 'check pH', 'the wait on the timer passed');
const up = sim.upcoming();
assert.ok(up[0].what.includes('sleep ends'), 'next event is the 10 minute sleep: ' + JSON.stringify(up));
const r = sim.skipToNext();
assert.ok(r.skipped > 500000, 'skipped most of the 10 minute sleep');
await wait(1200);    // 5 s lead at 10x
assert.ok(prints.includes('stir'), 'the sleep ended: ' + prints.join(' | '));
store.setProp('Mash_Temp', 'value', 155, 'ui');
await wait(300);
assert.ok(prints.includes('hot'));
assert.ok(sim.upcoming()[0]?.what.includes('sleep'), 'the 5 s sleep is the next event');
assert.throws(() => sim.skipToNext(), /only/, 'too close to skip to');

// Auto skip: each step runs "watch" seconds, then skips to just before the next; a wait on a reading is not skipped
sim.save({ autoSkip: true, watch: 1, reachWaits: false });
const ap = []; engine.on('print', p => { if (p.script === 'Auto' && !p.text.startsWith('Waiting: no Override button')) ap.push(p.text); }); engine.start('Auto', 'test');      // its one 'no Override button' line (Rule 2.26) is left out
await wait(4000);
assert.deepEqual(ap, ['a', 'b'], 'auto skip passed the 20 minute sleep: ' + ap.join(' | '));
await wait(1500);
assert.deepEqual(ap, ['a', 'b'], 'nothing skips a wait on a reading');
store.setProp('Mash_Temp', 'value', 600, 'ui');
await wait(4000);
assert.deepEqual(ap, ['a', 'b', 'c'], 'after the reading, auto skip carries on: ' + ap.join(' | '));
sim.save({ autoSkip: false });

// Pretend readings are reached (Fritz, 2026-10-27): a wait on a reading moves on by itself after reachAfter clock seconds
store.setProp('Mash_Temp', 'value', 100, 'ui');
sim.save({ reachWaits: true, reachAfter: 30 });
const rp = []; engine.on('print', p => { if (p.script === 'Reach') rp.push(p.text); }); engine.start('Reach', 'test');
await wait(300);
assert.ok(sim.upcoming().some(e => e.what.includes('pretended reached')), 'skip to next event sees it: ' + JSON.stringify(sim.upcoming()));
assert.deepEqual(rp, [], 'not reached yet');
await wait(3500);      // 30 s at 10x
assert.ok(rp.includes('reached'), 'the wait moved on by itself: ' + rp.join(' | '));
assert.ok(rp.some(t => /pretended reached after 30 s/.test(t)), 'the output says so');

// turning it off stops processes, turns outputs off and brings the real board back
sim.save({ on: false });
await wait(50);
assert.equal(engine.running.size, 0, 'processes stopped');
assert.equal(store.getProp('Pump', 'state'), false, 'outputs off');
assert.equal(clock.active, false); assert.equal(clock.speed, 1);
assert.notEqual(hw.list()[0].connection, 'simulator', 'real board Connection again');
t0 = clock.now(); const real0 = Date.now(); await wait(100);
assert.ok(Math.abs((clock.now() - t0) - (Date.now() - real0)) < 30, 'clock back to real time');

clearInterval(timers); clearInterval(sim.autoTimer); hw.stop(); for (const t of sim.pending) clearTimeout(t);
console.log('simulation tests passed');
process.exit(0);
