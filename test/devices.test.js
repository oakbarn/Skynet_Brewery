// Devices: sensor conversions and the hardware protocol, without hardware.  Run: node test/devices.test.js
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { analogFrom, analogOutLevel, ntcCelsius, pwmDuty, rtdCelsius, scaleFrom, temperatureFrom, pinNumber, analogIndex } from '../lib/sensors.js';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} is not ${b} ±${tol}`);

// PT100 at 0 °C = 100 ohm, at 100 °C = 138.51 ohm (MAX31865 raw = R / Rref * 32768)
near(rtdCelsius(100 / 430 * 32768, 100, 430), 0, 0.05, 'PT100 0C');
near(rtdCelsius(138.51 / 430 * 32768, 100, 430), 100, 0.05, 'PT100 100C');
near(rtdCelsius(1385.1 / 4300 * 32768, 1000, 4300), 100, 0.05, 'PT1000 100C');
near(temperatureFrom({ sensor: 'pt100', units: '°F' }, 'RTD', 138.51 / 430 * 32768), 212, 0.1, 'PT100 in F');
// NTC 10k beta 3950 with 10k series resistor reads half scale at 25 °C
near(ntcCelsius(511.5), 25, 0.01, 'NTC 25C');
assert.ok(Number.isNaN(ntcCelsius(0)), 'NTC shorted');
near(temperatureFrom({ sensor: 'thermocouple', units: '°C', offset: -0.5 }, 'TC', 66.5), 66, 1e-9, 'TC offset');
assert.ok(Number.isNaN(temperatureFrom({ sensor: 'thermocouple' }, 'TC', 'NAN')), 'TC open');
near(temperatureFrom({ offset: 1 }, 'T', 150), 151, 1e-9, 'DS18B20');

// Analog inputs
assert.equal(analogFrom({ scale: 0.1, offset: 2 }, 100).value, 12, 'raw scale/offset unchanged');
near(analogFrom({ signal: '4-20mA', rangeLow: 0, rangeHigh: 100 }, 1023 * 12 / 20).value, 50, 0.01, '12 mA = 50 %');
assert.equal(analogFrom({ signal: '4-20mA' }, 10).fault, true, 'broken 4-20 mA wire');
near(analogFrom({ signal: '0.5-4.5V', rangeLow: 0, rangeHigh: 30 }, 1023 * 2.5 / 5).value, 15, 0.01, 'pressure 2.5 V');
near(analogFrom({ signal: '0-10V', rangeLow: 0, rangeHigh: 200 }, 1023 / 2).value, 100, 0.01, '5 V of 10 V through a 2:1 divider');
near(analogFrom({ adc: 'ads1115', signal: '0-5V', rangeLow: 0, rangeHigh: 100 }, 32767 * 2.5 / 6.144).value, 50, 0.01, 'ADS1115 2.5 V');
near(analogFrom({ signal: 'twoPoint', cal1Raw: 400, cal1Value: 7, cal2Raw: 600, cal2Value: 4 }, 500).value, 5.5, 1e-9, 'pH two-point');

// Scales: weight to volume
near(scaleFrom({ countsPerUnit: 1000 }, 83454).volume, 10, 1e-3, '83.454 lb of water = 10 gal');
near(scaleFrom({ countsPerUnit: 1000 }, 83454, 1.05).volume, 10 / 1.05, 1e-3, 'wort at 1.050');
near(scaleFrom({ countsPerUnit: 100, weightUnits: 'kg', volumeUnits: 'L', tareRaw: 500 }, 1498.2).volume, 10, 1e-3, '9.982 kg = 10 L');
near(scaleFrom({ countsPerUnit: 1000 }, 83454, 0).volume, 10, 1e-3, 'unset gravity falls back to water');

// Mega pin names: A0-A15 and BruControl's 54-69 are the same pins
assert.equal(pinNumber('A5'), 59); assert.equal(pinNumber('a15'), 69); assert.equal(pinNumber('D22'), 22); assert.equal(pinNumber(22), 22); assert.equal(pinNumber('GPIO5'), 5, 'Raspberry Pi pin name'); assert.ok(Number.isNaN(pinNumber('X5')));
assert.equal(analogIndex('A3'), 3); assert.equal(analogIndex(57), 3); assert.equal(analogIndex('3'), 3);

// Outputs
assert.equal(pwmDuty(50), 128); assert.equal(pwmDuty(150), 255);
assert.equal(analogOutLevel({ rangeLow: 0, rangeHigh: 60 }, 30), 500, 'VFD 30 of 60 Hz');

// Protocol: lines out to the device and readings in
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bpdev'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({
  devices: [], probes: [{ index: 1, name: 'HLT probe', rom: '28AA000000000001' }, { index: 2, name: 'Old_T', rom: '28BB000000000009' }], elements: [
    { name: 'HLT_T', type: 'temperature', probeIndex: 1 },
    { name: 'Old_T', type: 'temperature', probeIndex: 2 },
    { name: 'Relay', type: 'digitalOut', device: 'M', channel: 5, activeLow: true },
    { name: 'Pump_Speed', type: 'pwmOut', device: 'M', channel: 44 },
    { name: 'VFD', type: 'analogOut', device: 'M', channel: 45, rangeLow: 0, rangeHigh: 60 },
    { name: 'Float', type: 'digitalIn', device: 'M', channel: 30, activeLow: true },
    { name: 'Press', type: 'analogIn', device: 'M', channel: 1, signal: '4-20mA', rangeLow: 0, rangeHigh: 30, units: 'psi' },
    { name: 'NTC', type: 'temperature', sensor: 'ntc', device: 'M', channel: 2, units: '°C' },
    { name: 'RTD', type: 'temperature', sensor: 'pt100', device: 'M', channel: 49, units: '°C', wires: 4 },
    { name: 'TC', type: 'temperature', sensor: 'thermocouple', tcType: 'J', device: 'M', channel: 48, units: '°F' },
    { name: 'AdsPH', type: 'analogIn', adc: 'ads1115', device: 'M', channel: 1, signal: '0-5V', rangeLow: 0, rangeHigh: 14 },
    { name: 'Kettle', type: 'scale', device: 'M', channel: '26, 28', countsPerUnit: 1000, tareRaw: 0, autoTareSeconds: 10 },
    { name: 'Flow', type: 'flowMeter', device: 'M', channel: 18, pulsesPerUnit: 100 },
  ],
}));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const hw = new Hardware(store);
const sent = [], dev = { name: 'M', send: l => sent.push(l), status: 'connected' };
hw.devices.set('M', dev); hw.probesSeen.set('M', {});

hw._resendOutputs(dev);
// a Mega has the Skynet board firmware (Rule 6.54): its board, the clock and the log ask, the ADS1115 started, and the flow meter's pin
assert.match(sent[2], /^CFG TIME \d+$/);
assert.deepEqual(sent.filter((l, i) => i !== 2), ['CFG WD 10 S', 'CFG BOARD mega', 'LOG?', 'WIFIFW?', 'CFG INV 5 1', 'CFG ADS 0 S', 'DO 5 1', 'PWM 44 0', 'AO 45 0', 'CFG DI 30 PULLUP 20', 'CFG RTD 49 4', 'CFG TC 48 J', 'CFG FLOW 18 S']);
sent.length = 0;
store.setProp('Relay', 'state', true); store.setProp('Pump_Speed', 'value', 50); store.setProp('VFD', 'value', 45);
assert.deepEqual(sent, ['DO 5 0', 'PWM 44 128', 'AO 45 750']);
sent.length = 0;
store.setProp('Pump_Speed', 'enabled', false);
assert.deepEqual(sent, ['PWM 44 0'], 'disabled PWM output goes to 0');

// a Schema switch turns every output off (Relay is active low, so off is a 1 on its pin)
store.setProp('Pump_Speed', 'enabled', true); store.setProp('Relay', 'state', true); store.setProp('Pump_Speed', 'value', 60); sent.length = 0;
assert.equal(hw.allOff(), 3, 'relay, PWM and analog out switched off');
assert.deepEqual(sent, ['DO 5 1', 'PWM 44 0', 'AO 45 0']);
assert.equal(hw.allOff(), 0, 'nothing left on');
sent.length = 0;

hw._onLine(dev, 'DI 30 1'); assert.equal(store.getProp('Float', 'state'), false, 'inverted input');
hw._onLine(dev, `A 1 ${1023 * 12 / 20}`); near(store.getProp('Press', 'value'), 15, 0.01, 'pressure'); assert.equal(store.getProp('Press', 'fault'), false);
{ const seen = []; store.on('sdcard', m => seen.push(m));        // Skynet Rule 6.11: an SD card in an Ethernet Mega's shield
  hw._onLine(dev, 'SD 1'); hw._onLine(dev, 'SD 1'); assert.equal(seen.length, 1, 'one alert per card'); assert.match(seen[0], /SD Card Not Supported/);
  assert.equal(dev.sdCard, true); hw._onLine(dev, 'SD 0'); assert.equal(dev.sdCard, false); }
hw._onLine(dev, 'A 1 3'); assert.equal(store.getProp('Press', 'fault'), true, 'pressure fault');
{ const before = store.getProp('Press', 'value'); hw._onLine(dev, `ADS 1 ${32767 * 2.5 / 6.144}`); near(store.getProp('AdsPH', 'value'), 7, 0.01, 'ADS1115 element'); assert.equal(store.getProp('Press', 'value'), before, 'ADS line leaves board pin 1 alone'); }
hw._onLine(dev, 'A 2 511.5'); near(store.getProp('NTC', 'value'), 25, 0.01, 'NTC element');
hw._onLine(dev, `RTD 49 ${Math.round(138.51 / 430 * 32768)}`); near(store.getProp('RTD', 'value'), 100, 0.1, 'RTD element');
hw._onLine(dev, 'TC 48 100'); near(store.getProp('TC', 'value'), 212, 1e-9, 'TC element');
hw._onLine(dev, 'TC 48 NAN'); assert.equal(store.getProp('TC', 'fault'), true, 'TC open'); near(store.getProp('TC', 'value'), 212, 1e-9, 'keeps last good value');
hw._flow(store.get('Flow'), 1000, 0); hw._flow(store.get('Flow'), 1200, 60000);
near(store.getProp('Flow', 'rate'), 2, 1e-9, 'flow rate per minute'); near(store.getProp('Flow', 'total'), 2, 1e-9, 'flow total');
assert.throws(() => store.setProp('Press', 'value', 1), /cannot be set by a process/);
store.setProp('Flow', 'total', 0); assert.equal(store.getProp('Flow', 'total'), 0, 'scripts can reset the flow total');

// The same pin by either name
assert.match(hw._outLine({ name: 'Relay', type: 'digitalOut', channel: 'A5' }), /^DO 59 [01]$/, 'A5 is sent as pin 59');
{ const before = store.getProp('Press', 'value'); hw._onLine(dev, `A 1 ${1023 * 12 / 20}`);
  store.get('Press').channel = 55; hw._onLine(dev, `A 1 ${1023 * 16 / 20}`); near(store.getProp('Press', 'value'), 22.5, 0.01, 'BruControl 55 = A1');
  store.get('Press').channel = 'A1'; hw._onLine(dev, `A 1 ${1023 * 12 / 20}`); near(store.getProp('Press', 'value'), 15, 0.01, 'A1'); void before; }

// OneWire probe index: elements use the number; replacing a probe = new ROM id on the slot
hw._onLine(dev, 'T 28AA000000000001 150.5'); assert.equal(store.getProp('HLT_T', 'value'), 150.5);
hw._onLine(dev, 'T 28BB000000000009 66'); assert.equal(store.getProp('Old_T', 'value'), 66);
store.saveLayout({ probes: [{ index: 1, name: 'HLT probe', rom: '28aa0000000000ff' }, store.config.probes[1]] });
hw._onLine(dev, 'T 28AA000000000001 99'); assert.equal(store.getProp('HLT_T', 'value'), 150.5, 'old probe no longer feeds slot 1');
hw._onLine(dev, 'T 28AA0000000000FF 152'); assert.equal(store.getProp('HLT_T', 'value'), 152, 'new probe feeds slot 1');
assert.throws(() => store.saveLayout({ probes: [{ index: 1, rom: '28AA0000000000FF' }, { index: 2, rom: '28AA0000000000FF' }] }), /on two 1-Wire Indexes/);
assert.throws(() => store.saveLayout({ probes: [{ index: 1, rom: 'xyz' }] }), /16 hex digits/);

// Digital input modes (as BruControl DINs): switch, toggle, latch, counter, with on delay and reset
{
  const mk = (name, extra) => { store.config.elements.push({ name, type: 'digitalIn', device: 'M', channel: 31, ...extra }); };
  mk('DinSwitch'); mk('DinToggle', { mode: 'toggle' }); mk('DinLatch', { mode: 'latch' }); mk('DinCount', { mode: 'counter' });
  store.saveLayout({ elements: store.config.elements });
  const st = n => store.getProp(n, 'state');
  hw._onLine(dev, 'DI 31 0');                                        // first report: no press counted
  for (const v of [1, 0, 1, 0, 1]) hw._onLine(dev, `DI 31 ${v}`);    // three presses, still held
  assert.equal(st('DinSwitch'), true); assert.equal(st('DinToggle'), true, 'toggle: three presses = on');
  assert.equal(st('DinLatch'), true); assert.equal(store.getProp('DinCount', 'count'), 3, 'counter counted 3');
  hw._onLine(dev, 'DI 31 0');
  assert.equal(st('DinSwitch'), false); assert.equal(st('DinLatch'), true, 'latch stays on');
  store.setProp('DinLatch', 'reset', true); assert.equal(st('DinLatch'), false, 'latch reset'); assert.equal(store.getProp('DinLatch', 'reset'), false);
  store.setProp('DinCount', 'count', 0); assert.equal(store.getProp('DinCount', 'count'), 0, 'count reset by script');
  assert.throws(() => store.setProp('DinSwitch', 'state', true), /cannot be set by a process/);
  store.get('DinSwitch').onDelay = 0.2;
  hw._onLine(dev, 'DI 31 1'); assert.equal(st('DinSwitch'), false, 'on delay: not yet');
  await new Promise(r => setTimeout(r, 300)); assert.equal(st('DinSwitch'), true, 'on delay: after 0.2 s');
  store.get('DinSwitch').offDelay = 0.2;
  hw._onLine(dev, 'DI 31 0'); hw._onLine(dev, 'DI 31 1');
  await new Promise(r => setTimeout(r, 300)); assert.equal(st('DinSwitch'), true, 'off blip shorter than the off delay is ignored');
  // momentary push button (OakBarn Brewery, 2026-12-31: "Act on release works better ... One Press and release then the 3 second delay"):
  // nothing while held, one short ON when let go, presses inside the lockout (counted from the release) ignored
  store.config.elements.push({ name: 'PB', type: 'digitalIn', device: 'M', channel: 32, mode: 'momentary', pulse: 100, lockout: 300 });
  store.saveLayout({ elements: store.config.elements });
  hw._onLine(dev, 'DI 32 0');
  hw._onLine(dev, 'DI 32 1'); assert.equal(st('PB'), false, 'pressed and held: nothing yet'); assert.equal(store.getProp('PB', 'count') ?? 0, 0);
  hw._onLine(dev, 'DI 32 0'); assert.equal(st('PB'), true, 'released = ON'); assert.equal(store.getProp('PB', 'count'), 1);
  await new Promise(r => setTimeout(r, 150)); assert.equal(st('PB'), false, 'ON only for the pulse');
  hw._onLine(dev, 'DI 32 1'); hw._onLine(dev, 'DI 32 0'); assert.equal(store.getProp('PB', 'count'), 1, 'a press inside the lockout after the release is not a press'); assert.equal(st('PB'), false);
  await new Promise(r => setTimeout(r, 200)); hw._onLine(dev, 'DI 32 1'); assert.equal(store.getProp('PB', 'count'), 1, 'still nothing while held');
  hw._onLine(dev, 'DI 32 0'); assert.equal(store.getProp('PB', 'count'), 2, 'next press after the lockout counts on its release'); assert.equal(st('PB'), true);
  await new Promise(r => setTimeout(r, 150));
  // a button already closed when the Brain starts was never seen pressed: opening it sends no pulse
  store.config.elements.push({ name: 'PB2', type: 'digitalIn', device: 'M', channel: 33, mode: 'momentary', pulse: 100, lockout: 300 });
  store.saveLayout({ elements: store.config.elements });
  hw._onLine(dev, 'DI 33 1'); hw._onLine(dev, 'DI 33 0'); assert.equal(store.getProp('PB2', 'count') ?? 0, 0, 'closed at start, then opened: no pulse'); assert.equal(st('PB2'), false);
  hw._onLine(dev, 'DI 33 1'); hw._onLine(dev, 'DI 33 0'); assert.equal(store.getProp('PB2', 'count'), 1, 'the next real press and release counts');
  await new Promise(r => setTimeout(r, 150));
  for (const t of hw.dinTimers.values()) clearTimeout(t);
}

// Scale with two HX711 boards: summed, tared, calibrated, auto tared
hw._onLine(dev, 'W 26 40000'); assert.equal(store.getProp('Kettle', 'volume'), 0, 'waits for both boards');
hw._onLine(dev, 'W 28 43454'); near(store.getProp('Kettle', 'volume'), 10, 1e-3, 'kettle volume'); near(store.getProp('Kettle', 'value'), 83.454, 1e-9, 'kettle weight');
store.setProp('Kettle', 'tare', true);
assert.equal(store.get('Kettle').tareRaw, 83454, 'tare kept in config'); assert.equal(store.getProp('Kettle', 'volume'), 0); assert.equal(store.getProp('Kettle', 'tare'), false, 'tare button resets');
hw._onLine(dev, 'W 26 50000'); near(store.getProp('Kettle', 'value'), 10, 1e-9, '10 lb added');
store.setProp('Kettle', 'calibrate', 5); assert.equal(store.get('Kettle').countsPerUnit, 2000, 'calibrated with a 5 lb weight');
store.setProp('Kettle', 'volume', 0); assert.equal(store.get('Kettle').tareRaw, 93454, 'setting volume to 0 tares');
const k = store.get('Kettle');
hw._scale(k, 93454 + 100, 0); hw._scale(k, 93454 + 100, 5000); assert.equal(k.tareRaw, 93454, 'no auto tare before 10 s');
hw._scale(k, 93454 + 100, 10500); assert.equal(k.tareRaw, 93554, 'auto tare when empty and steady');
hw._scale(k, 93554 + 20000, 11000); hw._scale(k, 93554 + 20000, 30000); assert.equal(k.tareRaw, 93554, 'no auto tare with liquid in it');
assert.throws(() => store.setProp('Kettle', 'value', 1), /cannot be set by a process/);

// A board on Ethernet: the panel connects over TCP, says HELLO, sends settings, and reads its inputs
{
  const net = await import('node:net');
  const got = [];
  const board = net.createServer(sock => {
    sock.on('data', d => { got.push(...d.toString().trim().split('\n')); if (got.includes('HELLO')) sock.write('HELLO ETH1 0.2\nDI 30 0\n'); });
  });
  await new Promise(r => board.listen(0, '127.0.0.1', r));
  const hw2 = new Hardware(store);
  hw2.add({ name: 'M', connection: 'ethernet', host: '127.0.0.1', port: board.address().port });
  hw.devices.delete('M');
  await new Promise(r => setTimeout(r, 400));
  assert.ok(got.includes('HELLO') && got.includes('CFG RTD 49 4'), 'ethernet board got HELLO and settings: ' + got.join(','));
  assert.equal(hw2.devices.get('M').status, 'connected'); assert.equal(hw2.devices.get('M').info, 'ETH1 0.2');
  assert.equal(store.getProp('Float', 'state'), true, 'input read over ethernet (inverted)');
  hw2.stop(); board.close();
  // the BruControl Importer's Build page (OakBarn Brewery, 2026-11-08): no board is ever opened
  const hw3 = new Hardware(store, { off: true });
  hw3.add({ name: 'M3', connection: 'ethernet', host: '127.0.0.1', port: 1 });
  assert.equal(hw3.devices.get('M3').status, 'disabled', 'the Build page never connects a board');
  hw3.stop?.();
}
console.log('devices test: all passed');

// the WINC1500 WiFi chip's own firmware (Feather M0 WiFi, WiFi shield on a Mega or Grand Central): an older one is a caution only
{
  const { wifiFwOld } = await import('../lib/hardware.js');
  assert.match(wifiFwOld('WIFIFW 19.4.4 B 19.6.1'), /older than 19\.6\.1/);
  assert.equal(wifiFwOld('WIFIFW 19.6.1 B 19.6.1'), '');
  assert.equal(wifiFwOld('WIFIFW 19.4.4 A 19.4.4'), '');      // a model A chip's newest is 19.4.4
  assert.equal(wifiFwOld('WIFIFW NONE'), '');
  assert.match(wifiFwOld('WIFIFW -Err- B 19.6.1'), /does not match/);
  console.log('WiFi chip firmware caution ok');
}

// 3.3 V boards (OakBarn Brewery, 2027-01-02, first ESP32): 0-1023 is 0 V to the board's own volts. Blank boxes read as before on every board.
{
  const GC = 3.3, raw = v => v / GC * 1023;          // a pin voltage on a Grand Central -> its reading
  // a Mega reads exactly as before, with and without the board's volts passed
  for (const [el, r] of [[{ signal: '4-20mA', rangeLow: 0, rangeHigh: 100 }, 613.8], [{ signal: '0.5-4.5V', rangeLow: 0, rangeHigh: 30 }, 511.5], [{ signal: '0-10V', rangeLow: 0, rangeHigh: 200 }, 511.5], [{ signal: '0-5V', divider: 3 }, 700], [{ signal: '4-20mA', shunt: 200 }, 700], [{ signal: '1-5V' }, 300]]) {
    assert.deepEqual(analogFrom(el, r, 5), analogFrom(el, r), 'Mega unchanged: ' + el.signal);
  }
  near(analogFrom({ signal: '4-20mA', rangeLow: 0, rangeHigh: 100 }, 1023 * 12 / 20, 5).value, 50, 0.01, 'Mega 12 mA = 50 % as before');
  // Grand Central, blank boxes: a 5 V sensor through a 5 V -> 3.3 V divider, as before
  near(analogFrom({ signal: '0-5V', rangeLow: 0, rangeHigh: 100 }, raw(1.65), GC).value, 50, 0.01, 'GC 0-5 V: 2.5 V sensor = 1.65 V pin = 50 %');
  near(analogFrom({ signal: '0.5-4.5V', rangeLow: 0, rangeHigh: 30 }, raw(1.65), GC).value, 15, 0.01, 'GC 0.5-4.5 V: 2.5 V = 15 psi');
  near(analogFrom({ signal: '0-10V', rangeLow: 0, rangeHigh: 200 }, raw(1.65), GC).value, 100, 0.01, 'GC 0-10 V blank divider = 10 V -> 3.3 V');
  near(analogFrom({ signal: '4-20mA', rangeLow: 0, rangeHigh: 100 }, raw(1.98), GC).value, 50, 0.01, 'GC 4-20 mA blank = 165 ohm: 12 mA = 1.98 V');
  for (const el of [{ signal: '0-5V' }, { signal: '0.5-4.5V' }, { signal: '0-10V' }, { signal: '4-20mA' }, { signal: '0-20mA' }, { signal: '1-5V' }])
    for (const r of [0, 100, 511, 900, 1023]) near(analogFrom(el, r, GC).value, analogFrom(el, r).value, 1e-9, 'blank boxes read as before on a 3.3 V board: ' + el.signal);
  // typed boxes now mean what they say on a 3.3 V board
  near(analogFrom({ signal: '4-20mA', shunt: 250, rangeLow: 0, rangeHigh: 100 }, raw(3.0), GC).value, 50, 0.01, 'GC typed 250 ohm: 12 mA = 3.0 V = 50 % (was 88 %)');
  near(analogFrom({ signal: '4-20mA', shunt: 165, rangeLow: 0, rangeHigh: 100 }, raw(1.98), GC).value, 50, 0.01, 'GC typed 165 ohm: 12 mA (was 18.2 mA)');
  near(analogFrom({ signal: '0-10V', divider: 2, rangeLow: 0, rangeHigh: 200 }, raw(2.5), GC).value, 100, 0.01, 'GC typed divider 2: 2.5 V pin = 5 V sensor = 100 (was 151.5)');
  assert.equal(analogFrom({ signal: '0-5V', divider: 2, rangeLow: 0, rangeHigh: 100 }, 511.5, GC).value, analogFrom({ signal: '0-5V', rangeLow: 0, rangeHigh: 100 }, 511.5, GC).value, 'a divider left from 0-10 V changes nothing on 0-5 V');
  // twoPoint and raw never depend on the board
  assert.deepEqual(analogFrom({ signal: 'twoPoint', cal1Raw: 400, cal1Value: 7, cal2Raw: 600, cal2Value: 4 }, 500, GC), analogFrom({ signal: 'twoPoint', cal1Raw: 400, cal1Value: 7, cal2Raw: 600, cal2Value: 4 }, 500));
  assert.deepEqual(analogFrom({ scale: 0.1, offset: 2 }, 100, GC), analogFrom({ scale: 0.1, offset: 2 }, 100));
  // ADS1115 keeps its own 6.144 V scale on any board
  assert.deepEqual(analogFrom({ adc: 'ads1115', signal: '0-5V' }, 12000, GC), analogFrom({ adc: 'ads1115', signal: '0-5V' }, 12000));
  // LM35: 25 °C = 0.25 V at the pin
  const lm = { type: 'temperature', sensor: 'lm35', units: '°C' };
  near(temperatureFrom(lm, 'A', raw(0.25), GC), 25, 0.01, 'GC LM35 blank Board voltage: 25 °C (was 37.9 °C)');
  near(temperatureFrom({ ...lm, vref: 5 }, 'A', raw(0.25), GC), 37.88, 0.01, 'a saved 5 is kept (it can not be told from a typed 5)');
  near(temperatureFrom(lm, 'A', 0.25 / 5 * 1023, 5), 25, 0.01, 'Mega LM35 as before');
  near(temperatureFrom(lm, 'A', 0.25 / 5 * 1023), 25, 0.01, 'no board: 5 V as before');
  console.log('3.3 V board analog ok');
}
{
  const hw = (await import('node:fs')).readFileSync(new URL('../lib/hardware.js', import.meta.url), 'utf8');
  assert.match(hw, /analogFrom\(e, \+b, bv\)/, 'the Brain passes the board volts to Analog In');
  assert.match(hw, /this\._temp\(e, 'A', b, bv\)/, 'and to LM35 / TMP36 probes');
}
