// ESP32 GPIO0 and GPIO3 as BruControl's ESP32 wiring map (FW46) allows them (OakBarn Brewery, 2026-11-13: a pin BruControl allows, Skynet
// allows for the same use). GPIO0: a start-up pin, offered last. GPIO3: the USB receive line, a Port only on WiFi or Ethernet; an ESP32 can't
// be changed to USB while a Device uses it (OakBarn Brewery, 2026-11-14, like D10 on an Ethernet Mega, Rule 6.10).
import assert from 'node:assert/strict';
import { busCheck, freePins, usbPinError } from '../public/naming.js';
import { BOARD_INFO } from '../public/boards.js';

const D = [{ name: 'W', board: 'esp32', connection: 'esp32' }, { name: 'U', board: 'esp32', connection: 'serial' }, { name: 'N', board: 'esp32' },
  { name: 'E', board: 'esp32evb', connection: 'ethernet' }, { name: 'S', board: 'esp32', connection: 'simulator', realConnection: 'serial' }];
const out = (device, channel, name = 'Pump') => ({ type: 'digitalOut', device, channel, name });
const list = (dev, type = 'digitalOut') => freePins({ ...out(dev, '', '\0new'), type }, [], D, false).map(String);

assert.ok(list('W').includes('3') && list('W').includes('0'), 'WiFi ESP32: GPIO0 and GPIO3 offered');
assert.ok(!list('U').includes('3') && list('U').includes('0'), 'USB ESP32: no GPIO3');
assert.ok(!list('N').includes('3'), 'no connection yet: no GPIO3');
assert.ok(!list('S').includes('3'), 'in the simulator, going to be USB: no GPIO3');
assert.ok(list('E', 'pwmOut').includes('3') && !list('E', 'pwmOut').includes('0'), 'EVB on Ethernet: GPIO3, but GPIO0 is its Ethernet clock');
const W = list('W'); assert.ok(W.indexOf('0') > W.indexOf('4') && W.indexOf('3') > W.indexOf('4'), 'GPIO0 and GPIO3 offered last');

assert.equal(busCheck(out('W', '3'), [], D)?.error, undefined, 'GPIO3 on a WiFi ESP32 is fine');
assert.match(busCheck(out('U', '3'), [], D)?.error ?? '', /USB receive line .* only when the Interface is on WiFi or Ethernet/);
assert.equal(busCheck(out('U', '0'), [], D)?.error, undefined);

// changing to USB is refused while a Device is on GPIO3, naming it
const els = [out('W', '3', 'Glycol Pump'), out('W', '4', 'Fan')];
assert.equal(usbPinError(D[0], els), null, 'still on WiFi: fine');
assert.match(usbPinError({ ...D[0], connection: 'serial' }, els), /W can't be on USB while GPIO3 is in use.*Move Glycol Pump/);
assert.equal(usbPinError({ ...D[0], connection: 'serial' }, [out('W', '4')]), null);
assert.equal(usbPinError({ name: 'M', board: 'mega', connection: 'serial' }, [out('M', '3')]), null, 'only boards with netOnly Ports');

// the boards' lists hold BruControl's ESP32 Ports
const P = BOARD_INFO.esp32;
for (const p of ['0', '2', '3', '4', '5', '12', '13', '14', '15', '16', '17', '18', '19', '23', '25', '26', '27', '32', '33', '34', '35', '36', '39']) assert.ok(P.pins.includes(p), `GPIO${p}`);
for (const p of ['0', '2', '3', '4', '12', '13', '14', '15', '16', '17', '25', '26', '27', '32', '33']) assert.ok(P.pwm.includes(p), `PWM GPIO${p}`);
console.log('esp32pin3 ok');
