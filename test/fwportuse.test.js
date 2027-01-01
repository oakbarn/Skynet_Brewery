// ⚡ Load firmware turns the Interface on that USB Port Off for the load, and On again after, also when it fails (OakBarn Brewery,
// 2027-01-01: his red stop "Turn Grand Central Valves M4 Off on the Devices page first"; Rule 6.54). Every board type: the check is the
// USB Port, not the board.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { portUse, fwOffBack } from '../lib/fwportuse.js';

const gc = { name: 'Grand Central Valves M4', board: 'grandCentral', connection: 'serial', port: 'COM4' };
const esp = { name: 'Ferm', board: 'esp32', connection: 'serial', port: 'COM7' };
const devs = [gc, esp, { name: 'Net', board: 'esp32', connection: 'esp32', host: '192.168.1.60' }];
const real = () => ({ connection: 'serial', status: 'connected' });

assert.deepEqual(portUse({ devices: devs, portPath: 'COM4', live: real }), { off: 'Grand Central Valves M4', sim: '', refuse: '' }, 'real and On: turned Off');
assert.equal(portUse({ devices: devs, portPath: 'com7', live: real }).off, 'Ferm', 'an ESP32 the same, any case of the port name');
assert.deepEqual(portUse({ devices: devs, portPath: 'COM9', live: real }), { off: '', sim: '', refuse: '' }, 'nobody on that port');
assert.equal(portUse({ devices: [{ ...gc, enabled: false }], portPath: 'COM4', live: real }).off, '', 'already Off: nothing to do');
// simulation mode: the stand-in never opens the real board, so nothing is turned Off, and a running Process does not stop the load
const sim = () => ({ connection: 'simulator', status: 'connected' });
assert.deepEqual(portUse({ devices: devs, portPath: 'COM4', live: sim, running: ['Brew Day'] }), { off: '', sim: 'Grand Central Valves M4', refuse: '' });
// a real board while a Process runs: stop before anything is written, and say why
const r = portUse({ devices: devs, portPath: 'COM4', live: real, running: ['Brew Day'] });
assert.equal(r.off, ''); assert.match(r.refuse, /Process is running \(Brew Day\)\. Stop the Process first/);
assert.doesNotMatch(r.refuse, /Devices page/, 'no more "turn it Off on the Devices page"');
// a Brain that stopped mid-load turns the Interface On again when it starts
const left = [{ ...gc, enabled: false, fwOff: true }, { ...esp, enabled: false }];
assert.equal(fwOffBack(left), true);
assert.equal(left[0].enabled, undefined); assert.equal(left[0].fwOff, undefined);
assert.equal(left[1].enabled, false, 'an Interface the user turned Off stays Off');
assert.equal(fwOffBack(left), false);

// the Brain: Off before the load, On again in finally (done, stopped or failed), back On at start; the old red stop is gone
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.ok(!server.includes('Off on the Devices page first, then load the firmware'));
assert.ok(/if \(fwOffBack\(store\.config\.devices \?\? \[\]\)\) store\.writeConfig\(\);[\s\S]{0,400}const hw = new Hardware/.test(server), 'before any board is opened');
assert.ok(/usedBy\.enabled = false; usedBy\.fwOff = true; store\.writeConfig\(\); hw\.restart\(\)/.test(server));
assert.ok(/\.finally\(\(\) => \{\s*job\.running = false;\s*const d = offName[\s\S]{0,200}delete d\.fwOff; delete d\.enabled;/.test(server), 'On again however the load ends');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(app.includes('It is On: Skynet turns it Off while the firmware loads, and On again after'));
console.log('fwportuse: all tests passed');
