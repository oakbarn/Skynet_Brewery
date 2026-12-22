// Ports shared with Ethernet, WiFi, USB or an SD card always say so; Ports that can't work on the connection are never offered (Rule 6.51,
// OakBarn Brewery, 2026-12-22: "Ethernet, Wifi, USB, and SD cards should always have a Caveat"; "PIns that cannot work, do not even offer them")
import assert from 'node:assert/strict';
import { busCheck, freePins, linkPinError, pinLabel } from '../public/naming.js';

const D = [{ name: 'MW', board: 'mega', connection: 'esp32' }, { name: 'MU', board: 'mega', connection: 'serial' }, { name: 'EE', board: 'esp32', connection: 'ethernet' },
  { name: 'EW', board: 'esp32', connection: 'esp32' }, { name: 'U', board: 'uno', connection: 'serial' }];
const L = (d, type = 'digitalIn') => freePins({ type, device: d, channel: '', name: '\0new' }, [], D, false).map(String);
// caveats in the Port list
assert.match(pinLabel('18', 'mega'), /WiFi bridge \(Serial1\): not on WiFi/);
assert.match(pinLabel('53', 'mega'), /SPI select pin: outputs only/);
assert.match(pinLabel('51', 'mega'), /SPI: shared with the Ethernet shield and RTD boards/);
assert.match(pinLabel('12', 'uno'), /SPI: shared with the Ethernet shield/);
assert.match(pinLabel('21', 'esp32'), /Ethernet: not on an Ethernet connection/);
assert.match(pinLabel('14', 'esp32evb'), /microSD slot/);
assert.match(pinLabel('4', 'mega'), /SD card pin/, 'D4 keeps its words (Rule 6.11)');
// Ports that can't work on the connection: not offered, refused, and the Interface can't change to it
assert.ok(!L('MW', 'flowMeter').includes('18') && !L('MW', 'flowMeter').includes('19'), 'Mega on the WiFi bridge: no D18 / D19');
assert.ok(L('MU', 'flowMeter').includes('18'), 'Mega on USB: D18 offered');
for (const p of ['19', '21', '22', '25', '26', '27']) { assert.ok(!L('EE').includes(p), `ESP32 on Ethernet: no GPIO${p}`); assert.ok(L('EW').includes(p), `ESP32 on WiFi: GPIO${p}`); }
assert.match(busCheck({ type: 'digitalIn', device: 'MW', channel: '18', name: 'x' }, [], D)?.error ?? '', /D18 on MW is used by its WiFi connection, so it can't work/);
assert.match(linkPinError(D[0], [{ type: 'flowMeter', device: 'MW', channel: '19', name: 'Flow 1' }]) ?? '', /MW can't be on WiFi while D19 is in use.*Move Flow 1/);
assert.equal(linkPinError(D[1], [{ type: 'flowMeter', device: 'MU', channel: '19', name: 'Flow 1' }]), null, 'on USB: fine');
console.log('sharedports ok');
