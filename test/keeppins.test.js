// CFG KEEP (2027-01-02, Fritz's ESP32: GPIO 13 stayed HIGH after its Device moved to GPIO 2, because the board remembered GPIO 13 and its
// Invert in flash): after its set-up the Brain sends every output pin it has a Device on; the board forgets the rest, which rest as inputs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../lib/store.js';
import { Hardware, keepOk, keepLine } from '../lib/hardware.js';
import { explainLine } from '../public/boardtalk.js';

// only firmware that knows the line gets it
for (const h of ['ESP32-6400 esp32-1.6', 'ESP32-6400 esp32-2.0', 'MEGA-C480 mega-1.3', 'GC-1A2B gc-1.3', 'ESP8266-0001 esp8266-1.4', 'M0-0001 m0-1.3']) assert.ok(keepOk(h), h);
for (const h of ['ESP32-6400 esp32-1.5', 'MEGA-C480 mega-1.2', 'GC-1A2B gc-1.1', 'MegaBrew v12', '', undefined]) assert.ok(!keepOk(h), String(h));
assert.equal(keepLine([2, 25]), 'CFG KEEP 2000004', 'bit n = pin n, as hex');
assert.equal(keepLine([]), 'CFG KEEP 0', 'no output Devices: forget them all');
assert.equal(keepLine([69]), 'CFG KEEP 200000000000000000', 'a Mega pin above 63 fits');

// the Brain: a new HELLO from new firmware sends the pins of every output Device (a pump on 2, a PWM on 25), none from older firmware
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'keep'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'xyz', board: 'esp32', connection: 'simulator' }],
  elements: [{ name: 'new pump', type: 'digitalOut', device: 'xyz', channel: 2, activeLow: true }, { name: 'Fan', type: 'pwmOut', device: 'xyz', channel: 25 },
    { name: 'Door', type: 'digitalIn', device: 'xyz', channel: 4 }] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const hw = new Hardware(store);
hw.add(store.config.devices[0]);
const dev = hw.devices.get('xyz');
const keeps = () => hw.talkSince('xyz').lines.filter(l => l.dir === 'out' && /^CFG KEEP/.test(l.line)).map(l => l.line);
dev.emit('line', 'HELLO ESP32-6400 esp32-1.5');
assert.deepEqual(keeps(), [], 'esp32-1.5 does not know CFG KEEP');
dev.emit('line', 'HELLO ESP32-6400 esp32-1.6');
assert.deepEqual(keeps(), ['CFG KEEP 2000004'], 'new firmware: GPIO 2 and 25 are kept, the input on 4 is not an output');
dev.emit('line', 'HELLO ESP32-6400 esp32-1.6');
assert.equal(keeps().length, 1, 'the same HELLO again sends nothing more');
hw.pause('xyz', true); hw.pause('xyz', false);
assert.equal(keeps().length, 2, 'every full resend ends with it');
assert.match(explainLine('CFG KEEP 2000004', 'out'), /forget any other output pin/);
assert.match(explainLine('KEEP 1', 'in'), /forgot 1 output pin that no Device uses/);

// the firmware: both programs forget every other remembered output and its Invert, rest it as an input, keep a held fermentor's pins
const esp = fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8');
const brd = fs.readFileSync(new URL('../firmware/Skynet_Board/Skynet_Board.cpp', import.meta.url), 'utf8');
assert.match(esp, /const char\* FIRMWARE = "esp32-1\.6";/);
for (const v of ['mega-1.3', 'gc-1.3', 'esp8266-1.3', 'm0-1.3']) assert.ok(brd.includes(`FIRMWARE = "${v}"`), v);
for (const [name, src] of [['ESP32', esp], ['Skynet_Board', brd]]) {
  assert.match(src, /if \(cmd\.startsWith\("CFG KEEP "\)\) \{ keepOnly\(cmd\.substring\(9\)\); return; \}/, name + ': read before the other CFG lines (its hex is not a pin number)');
  const fn = src.slice(src.indexOf('void keepOnly('), src.indexOf('void keepOnly(') + 1800);
  assert.match(fn, /pinMode\(p, INPUT\)/, name + ': a forgotten pin rests as an input, no pull-up');
  assert.doesNotMatch(fn, /INPUT_PULLUP/, name + ': never a pull-up (a relay board could see it as a signal)');
  assert.match(fn, /(keptForHold|heldPin)\(p\)\) continue;/, name + ': a held fermentor keeps its pins');
  assert.match(fn, /otherJob\(p\)/, name + ': a pin with another job (input, 1-Wire, flow meter) keeps that job');
  assert.match(fn, /(inv &= ~BIT\(p\)|setBit\(S\.inv, p, false\))/, name + ': its Invert is forgotten too');
  assert.match(fn, /out\(String\("KEEP "\) \+ gone\)|L\.print\("KEEP "\); L\.println\(gone\);/, name + ': answers KEEP <count>');
}
assert.match(brd, /if \(p == 4 && S\.useEth\) \{ pinMode\(4, OUTPUT\); digitalWrite\(4, HIGH\); \}/, 'D4 goes back to keeping the SD slot unselected');
console.log('CFG KEEP ok');
process.exit(0);
