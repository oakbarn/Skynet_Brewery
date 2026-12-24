// ESP32 GPIO0 as BruControl's ESP32 wiring map (FW46) allows it (OakBarn Brewery, 2026-11-13: a pin BruControl allows, Skynet allows for the
// same use): a start-up pin, offered last. GPIO3 (Rule 6.34, changed 2026-12-24: "most of the time BruControl ESP-32 are Wifi connected"):
// a Port on WiFi and Ethernet, offered last; never on USB (refused with why); changing to USB with a Device on it = the red move pop-up;
// a USB firmware load names the Devices on it. The Olimex ESP32-EVB never uses it. Never "IO3" on screen (Rule 2.91).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { busCheck, freePins, linkInTheWay, linkPinError, linkLaterWarning } from '../public/naming.js';
import { BOARD_INFO, gpio3Devices, fwGpio3Words } from '../public/boards.js';

const D = [{ name: 'W', board: 'esp32', connection: 'esp32' }, { name: 'U', board: 'esp32', connection: 'serial' },
  { name: 'E', board: 'esp32evb', connection: 'ethernet' }, { name: 'S3', board: 'esp32s3', connection: 'esp32' }, { name: 'N', board: 'esp32', connection: 'ethernet' }];
const out = (device, channel, name = 'Pump', imp = String(channel) === '3') => ({ type: 'digitalOut', device, channel, name, ...(imp ? { importedGpio3: true } : {}) });
const list = (dev, type = 'digitalOut', imp = false) => freePins({ ...out(dev, '', '\0new', imp), type }, [], D, false).map(String);

for (const d of ['W', 'N']) { const l = list(d, 'digitalOut', true); assert.ok(l.includes('3'), `${d}: GPIO3 for the imported Device on WiFi/Ethernet`); assert.ok(l.indexOf('3') > l.indexOf('4'), `${d}: GPIO3 offered last`); }
for (const d of ['W', 'N', 'U']) assert.ok(!list(d).includes('3'), `${d}: a new Device never gets GPIO3`);
assert.match(busCheck(out('W', '3', 'New', false), [], D)?.error ?? '', /keeps it only for a Device your import had on it/);
assert.ok(!list('U', 'digitalOut', true).includes('3'), 'U: no GPIO3 on USB, even imported'); assert.ok(list('U').includes('0'), 'U: GPIO0');
assert.ok(!list('E', 'pwmOut').includes('3') && !list('E', 'pwmOut').includes('0'), 'EVB: no GPIO3, and GPIO0 is its Ethernet clock');
const W = list('W'); assert.ok(W.indexOf('0') > W.indexOf('4'), 'GPIO0 offered last');
assert.match(busCheck(out('U', '3'), [], D)?.error ?? '', /GPIO\s3 is the ESP32's USB receive line .* can't use it while the ESP32 is connected by USB\. If GPIO\s3 is used, the ESP32 must connect by WiFi or Ethernet\. To use USB, move this Device/);
assert.match(busCheck(out('E', '3'), [], D)?.error ?? '', /never uses it on an Olimex ESP32-EVB/);
for (const d of ['W', 'N']) assert.equal(busCheck(out(d, '3'), [], D)?.error, undefined, `${d}: GPIO3 allowed`);
assert.equal(busCheck(out('W', '0'), [], D)?.error, undefined);
assert.ok(list('S3').includes('3'), 'on an ESP32-S3 GPIO3 is an ordinary Port');
// WiFi -> USB with a Device on GPIO3: in the way (the move pop-up, red), and the plain message names it
const els = [out('W', 3, 'Pump1'), out('W', 4, 'Pump2')];
const toUsb = { ...D[0], connection: 'serial' };
assert.deepEqual(linkInTheWay(toUsb, els).map(r => [r.el.name, r.pin]), [['Pump1', '3']]);
assert.match(linkPinError(toUsb, els) ?? '', /can't be on USB while GPIO\s3 is in use.*Move Pump1/);
assert.deepEqual(linkInTheWay(D[0], els), [], 'staying on WiFi: nothing in the way');
assert.match(linkLaterWarning(out('W', '3'), ['3'], D[0]) ?? '', /^Heads up: GPIO\s3 works on this connection, but not on USB/);
assert.equal(linkLaterWarning(out('W', '4'), ['4'], D[0]), null);
assert.equal(linkLaterWarning(out('W', '21'), ['21'], D[0]), null, 'a WiFi board is not nagged about Ethernet');
// a USB firmware load names the Devices on GPIO3
assert.deepEqual(gpio3Devices(D, [...els, out('S3', 3, 'X'), out('U', 3, 'Y')]).map(e => e.name), ['Pump1', 'Y']);
assert.match(fwGpio3Words(D, els), /Turn off the power to it first\. On GPIO\s3 now: Pump1 \(W\)\./);
assert.equal(fwGpio3Words(D, [els[1]]), '');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /linkMoveRed/, 'the move pop-up turns red for GPIO3 to USB');

const P = BOARD_INFO.esp32;
for (const p of ['0', '2', '3', '4', '5', '12', '13', '14', '15', '16', '17', '18', '19', '23', '25', '26', '27', '32', '33', '34', '35', '36', '39']) assert.ok(P.pins.includes(p), `GPIO${p}`);
assert.ok(P.pwm.includes('3') && P.counter.includes('3') && P.linkPins.serial.includes('3'));
assert.ok(!BOARD_INFO.esp32evb.pins.includes('3'));
// Rule 2.91: never "IO" + a number on screen
for (const f of ['public/importer/index.html', 'public/importer/importer.js', 'help/143-brucontrol-importer.md', 'help/260-load-firmware.md', 'help/261-switch-every-board.md',
  'help/fr/143-brucontrol-importer.md', 'help/fr/260-load-firmware.md', 'help/fr/261-switch-every-board.md']) {
  const t = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  assert.doesNotMatch(t, /\bIO\d/, `${f}: GPIO, never IO + number`);
  assert.doesNotMatch(t, /GPIO\d/, `${f}: a space between GPIO and its number (Rule 2.91)`);
}

// The firmware keeps GPIO3 for an imported Device on WiFi / Ethernet (CFG U3, firmware esp32-1.2): the Brain tells it after every connect,
// before any pin line; 0 on USB or with nothing on GPIO3
{
  const { Store } = await import('../lib/store.js'); const { Hardware } = await import('../lib/hardware.js');
  const os = await import('node:os'); const path = await import('node:path');
  const run = (connection, elements, board = 'esp32') => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'u3-'));
    fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ devices: [{ name: 'E', board, connection, host: '1.2.3.4' }], elements }));
    const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
    const hw = new Hardware(store), sent = [], dev = { name: 'E', cfg: store.config.devices[0], connection, send: l => sent.push(l), status: 'connected' };
    hw.devices.set('E', dev); hw.probesSeen.set('E', {}); hw._resendOutputs(dev); return sent;
  };
  const on3 = [{ name: 'Pump_1', type: 'digitalOut', device: 'E', channel: 3 }, { name: 'Relay_1', type: 'digitalOut', device: 'E', channel: 25 }];
  let sent = run('esp32', on3);
  assert.ok(sent.includes('CFG U3 1'), sent.join(' | '));
  assert.ok(sent.indexOf('CFG U3 1') < sent.findIndex(l => l.startsWith('DO 3')), 'told before GPIO3 gets its job');
  assert.ok(run('serial', on3).includes('CFG U3 0'), 'never on USB');
  assert.ok(run('esp32', [on3[1]]).includes('CFG U3 0'), 'nothing on GPIO3: back to USB');
  assert.ok(!run('esp32', on3, 'esp32evb').some(l => l.startsWith('CFG U3')), 'only a classic ESP32');
  const fw = fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8');
  assert.match(fw, /kind == "U3"/); assert.match(fw, /u3Port\(p\)/); assert.match(fw, /on && !fromNet/, 'CFG U3 1 refused over USB');
  assert.match(fw, /Serial\.begin\(115200, SERIAL_8N1, -1, UART_TX\)/, 'after a restart USB never takes GPIO3 back');
  assert.match(fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8'), /DO 1 drives the pin HIGH on every board \(Rule 6\.53\)/);
}
// Rule 2.91: "GPIO 25", with a no-break space, wherever a person reads it
for (const b of ['esp32', 'esp32evb', 'esp32s3', 'esp32c3', 'esp8266', 'pi']) assert.match(BOARD_INFO[b].label('4'), /^GPIO\u00a04\b/, `${b} Port list`);
for (const f of ['help/206-skynet-boards.md', 'help/fr/206-skynet-boards.md', 'help/27-minimum-equipment.md', 'help/78-raspberry-pi-gpio-pins.md', 'media/help_pictures/ESP32_WROOM_Board.svg', 'public/importer/index.html'])
  assert.doesNotMatch(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), /GPIO\d/, `${f}: GPIO and a space`);
assert.match(fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8'), /"ERR GPIO "/);
console.log('esp32pin3 ok');
