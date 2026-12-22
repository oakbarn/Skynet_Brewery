// ESP32 GPIO0 as BruControl's ESP32 wiring map (FW46) allows it (OakBarn Brewery, 2026-11-13: a pin BruControl allows, Skynet allows for the
// same use): a start-up pin, offered last. GPIO3 never (OakBarn Brewery, 2026-12-22: "On an esp-32 do not allow IO3"): the USB receive line,
// on any connection, refused with why (an imported BruControl Device on it is asked to move on Save and Build all).
import assert from 'node:assert/strict';
import { busCheck, freePins } from '../public/naming.js';
import { BOARD_INFO } from '../public/boards.js';

const D = [{ name: 'W', board: 'esp32', connection: 'esp32' }, { name: 'U', board: 'esp32', connection: 'serial' },
  { name: 'E', board: 'esp32evb', connection: 'ethernet' }, { name: 'S3', board: 'esp32s3', connection: 'esp32' }];
const out = (device, channel, name = 'Pump') => ({ type: 'digitalOut', device, channel, name });
const list = (dev, type = 'digitalOut') => freePins({ ...out(dev, '', '\0new'), type }, [], D, false).map(String);

for (const d of ['W', 'U']) { assert.ok(!list(d).includes('3'), `${d}: no GPIO3`); assert.ok(list(d).includes('0'), `${d}: GPIO0`); }
assert.ok(!list('E', 'pwmOut').includes('3') && !list('E', 'pwmOut').includes('0'), 'EVB: no GPIO3, and GPIO0 is its Ethernet clock');
const W = list('W'); assert.ok(W.indexOf('0') > W.indexOf('4'), 'GPIO0 offered last');
for (const d of ['W', 'U', 'E']) assert.match(busCheck(out(d, '3'), [], D)?.error ?? '', /GPIO3 is the ESP32's USB receive line .* never uses it, on any connection\. Move this Device/);
assert.equal(busCheck(out('W', '0'), [], D)?.error, undefined);
assert.ok(list('S3').includes('3'), 'only the plain ESP32: on an ESP32-S3 GPIO3 is an ordinary Port');

const P = BOARD_INFO.esp32;
for (const p of ['0', '2', '4', '5', '12', '13', '14', '15', '16', '17', '18', '19', '23', '25', '26', '27', '32', '33', '34', '35', '36', '39']) assert.ok(P.pins.includes(p), `GPIO${p}`);
assert.ok(!P.pins.includes('3') && !P.pwm.includes('3') && !P.counter.includes('3'));
console.log('esp32pin3 ok');
