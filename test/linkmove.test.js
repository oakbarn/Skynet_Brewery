// An Interface changed to a connection that can't use some of its Ports: the Devices in the way are listed to be moved (one pop-up),
// a switch with nothing in the way goes straight through, and a Port that would block a later switch gets one heads-up when picked
// (Rule 6.51; OakBarn Brewery, 2026-12-22: "That was a huge issue in BruControl, in that you could not switch even if no denied ports
// were used"; "The most common would be when some one sets up on usb and later adds a ethernet shield")
import assert from 'node:assert/strict';
import { busCheck, freePins, linkInTheWay, linkPinError, ethernetPinError, isLinkLaterWarning } from '../public/naming.js';

const MU = { name: 'MU', board: 'mega', connection: 'serial' }, ME = { ...MU, connection: 'ethernet' };
const els = [
  { name: 'Pump 1', type: 'digitalOut', device: 'MU', channel: 10 },
  { name: 'Valve 1', type: 'digitalOut', device: 'MU', channel: 52 },
  { name: 'Float 1', type: 'digitalIn', device: 'MU', channel: 53 },
  { name: 'Light 1', type: 'digitalOut', device: 'MU', channel: 51, dualThrowChannel: 30 },
  { name: 'Heater 1', type: 'digitalOut', device: 'MU', channel: 53 },
  { name: 'Alarm 1', type: 'digitalOut', device: 'MU', channel: 4 },
  { name: 'RTD 1', type: 'temperature', sensor: 'pt100', device: 'MU', channel: 22 },
  { name: 'Flow 1', type: 'flowMeter', device: 'MU', channel: 2 },
];
// Mega USB -> Ethernet shield: D10, the SPI pins D50-D52 and an input on D53 are in the way; an output on D53, D4 (SD card pin, no
// use to Skynet, Rule 6.11) and the RTD board's own CS pin are not
const rows = linkInTheWay(ME, els.map(e => ({ ...e, device: 'MU' })));
assert.deepEqual(rows.map(r => `${r.el.name}:${r.field}:${r.pin}`).sort(), ['Float 1:channel:53', 'Light 1:channel:51', 'Pump 1:channel:10', 'Valve 1:channel:52']);
assert.match(linkPinError(ME, els) ?? '', /MU can't be on Ethernet while/);
assert.match(ethernetPinError(ME, els) ?? '', /D10/);
// nothing in the way: the switch just goes through
const clear = els.filter(e => ['Heater 1', 'Alarm 1', 'RTD 1', 'Flow 1'].includes(e.name));
assert.deepEqual(linkInTheWay(ME, clear), []);
assert.equal(linkPinError(ME, clear), null); assert.equal(ethernetPinError(ME, clear), null);
// on Ethernet those Ports are not offered, and are refused with why
const free = freePins({ type: 'digitalOut', device: 'MU', name: '\0new', channel: '' }, [], [ME], false).map(String);
for (const p of ['10', '50', '51', '52']) assert.ok(!free.includes(p), `Ethernet Mega: no D${p}`);
assert.ok(free.includes('53'), 'D53 stays a choice for an output');
assert.equal(busCheck({ type: 'digitalOut', device: 'MU', channel: '4', name: 'x' }, [], [ME])?.error, undefined, 'D4 stays a choice (Rule 6.11)');
assert.match(busCheck({ type: 'digitalOut', device: 'MU', channel: '4', name: 'x' }, [], [ME])?.warn ?? '', /Leave the SD card out: it could interfere with the connection to the Brain\. Skynet has no code to read or write an SD card, so it is of NO use in Skynet on a Mega/);
assert.match(busCheck({ type: 'digitalIn', device: 'MU', channel: '53', name: 'x' }, [], [ME])?.error ?? '', /SPI select pin.*an input can't be on it/);
assert.equal(busCheck({ type: 'digitalOut', device: 'MU', channel: '53', name: 'x' }, [], [ME])?.error, undefined);
// on USB: one heads-up when a Port that would block Ethernet later is picked; none for D4 (its SD card words) or a plain pin
const warn = (ch, type = 'digitalOut', dv = MU) => busCheck({ type, device: dv.name, channel: ch, name: 'x' }, [], [dv])?.warn ?? '';
assert.ok(isLinkLaterWarning(warn('52')) && /D52 works on this connection, but not on Ethernet.*If you later switch MU to Ethernet/.test(warn('52')));
assert.ok(isLinkLaterWarning(warn('53', 'digitalIn')), 'an input on D53');
assert.ok(!isLinkLaterWarning(warn('52', 'digitalOut', { ...MU, connection: 'esp32' })), 'a Mega on the WiFi bridge is not told about Ethernet');
assert.ok(!isLinkLaterWarning(warn('53')), 'an output on D53 is fine on Ethernet');
assert.ok(!isLinkLaterWarning(warn('4')) && !isLinkLaterWarning(warn('30')));
assert.match(warn('10'), /Ethernet shield needs|Pin D10/, 'D10 keeps its own warning (Rule 6.10)');
// Mega USB -> WiFi bridge (D18, D19); ESP32 USB/WiFi -> Ethernet
assert.match(warn('18', 'flowMeter'), /not on WiFi/);
const EU = { name: 'EU', board: 'esp32', connection: 'serial' };
assert.match(warn('21', 'digitalOut', EU), /GPIO\s21 works on this connection, but not on Ethernet/);
assert.ok(!isLinkLaterWarning(warn('21', 'digitalOut', { ...EU, connection: 'esp32' })), 'a WiFi ESP32 is not nagged');
assert.deepEqual(linkInTheWay({ ...EU, connection: 'ethernet' }, [{ name: 'R', type: 'digitalOut', device: 'EU', channel: 21 }]).map(r => r.pin), ['21']);
assert.deepEqual(linkInTheWay({ ...EU, connection: 'esp32' }, [{ name: 'R', type: 'digitalOut', device: 'EU', channel: 21 }]), [], 'USB -> WiFi: nothing in the way');
console.log('linkmove ok');
