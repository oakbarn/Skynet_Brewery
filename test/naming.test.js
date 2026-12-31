// Interface IDs, Tab IDs and suggested Device names (public/naming.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { suggestName, uniqueName, oneWirePort, parseLabel, upgradeCode, TYPE_CODES, TYPE_NAMES, defaultInterfaceId, cleanInterfaceId, defaultTabId, cleanTabId, lockedIdError, assignIds, checkIds, defaultCode, typeCodes, portClash, busCheck, freePins, pinTag, pinLabel, rtdPinError, RTD_CS_PINS, ethernetPinError } from '../public/naming.js';
import { tokenize } from '../lib/engine.js';
import { temperatureFrom } from '../lib/sensors.js';
import { Store } from '../lib/store.js';

// Fritz, 2026-10-23: InterfaceID_Port_DeviceTypeID_ParsedLabel__TabID (the port always in it, the type third)
assert.equal(suggestName({ iface: 'MB', port: 25, code: 'Valve_L', label: 'Fly Sparge', tab: 'SP' }), 'MB_25_Valve_L_Fly~Sparge_SP');
assert.equal(suggestName({ iface: 'MB', port: 'A0', code: '10KNTC', label: 'Mash/Tun', tab: 'SP' }), 'MB_A0_10KNTC_Mash~Tun_SP');
assert.equal(parseLabel('  Hot  Liquor Tank '), 'Hot~Liquor~Tank', 'spaces at the ends go, spaces inside become ~ (OakBarn Brewery, 2026-11-07)');
assert.equal(parseLabel('a<b>c:d"e/f\\g|h?i*j.k,l'), 'a~b~c~d~e~f~g~h~i~j~k~l', 'each of < > : " / \\ | ? * . , becomes ~');
assert.equal(parseLabel('.Kettle'), '~Kettle', 'a leading dot becomes ~ too');
assert.equal(parseLabel('Mash 🍺 Tun\u0007'), 'Mash~Tun', 'emoji and control characters are dropped');
assert.equal(parseLabel('Mash 👨‍👩‍👧 Tun © 2'), 'Mash~Tun~2', 'joined emoji go, © is dropped (kept for copyright notices, 2026-11-11)');
assert.equal(parseLabel('HLT 170 °F'), 'HLT~170~°F', '° stays (2026-11-11: it "does no interference")');
{ const { cleanLabel, LABEL_NO } = await import('../public/naming.js');
  assert.equal(cleanLabel('Red~Pump® @ HLT™'), 'Red Pump   HLT', '© ® ™ go, @ ~ become a space'); assert.ok(LABEL_NO.test('a~b')); assert.equal((await import('../public/naming.js')).tidyLabel('  HLT ~ '), 'HLT', 'trimmed (Rule 3.3)'); assert.ok(!LABEL_NO.test('170 °F')); }
assert.equal(parseLabel('Kettle #2 (Boil)'), 'Kettle~~2~~Boil~', 'every other mark is a ~ (2026-11-11)');
assert.equal(suggestName({ iface: 'MB', port: '700', code: '1W', label: '', tab: 'BR' }), 'MB_700_1W_BR', 'an empty Label is left out');
assert.equal(suggestName({ iface: 'MB', code: 'Pump', label: 'Wort' }), 'MB_Pump_Wort', 'no tab: no __');
const used = new Set(['MB_Pump_Wort__BR', 'MB_Pump_Wort_2__BR']);
assert.equal(uniqueName('MB_Pump_Wort__BR', n => used.has(n)), 'MB_Pump_Wort_3__BR', 'a name already used gets a number after the Label');
assert.equal(uniqueName('MB_Pump_Mash__BR', n => used.has(n)), 'MB_Pump_Mash__BR');
// Fritz, 2026-11-05: single underscores between the parts; a taken name gets its number before the Tab ID
assert.equal(uniqueName('MB_25_Pump_Wort_BR', n => n === 'MB_25_Pump_Wort_BR', 'BR'), 'MB_25_Pump_Wort_2_BR');
const toks = tokenize('if MB_E_L_Vlv_Fly~Sparge__SP == true', 1);
assert.equal(toks[1].v, 'MB_E_L_Vlv_Fly~Sparge__SP', 'a name with ~ works bare in a Process');

// Device Type IDs: unique (any capitals), Fritz's own longer ones, the added ones 6 or fewer
const ids = Object.keys(TYPE_NAMES);
assert.equal(new Set(ids.map(i => i.toLowerCase())).size, ids.length, 'every Device Type ID is unique');
const fritz7 = ['M_L_Vlv', 'M_H_Vlv', 'Valve_E_H', 'Valve_L', 'Valve_H', 'H_Element', 'Valve_E', 'Valve_Sgas', 'Igniter'];      // Igniter: OakBarn Brewery, 2026-12-31 ("DO@Igniter")      // H_Element, Valve_L, Valve_H, Valve_E_H, Valve_Sgas: OakBarn Brewery, 2026-11-11
for (const i of ids) assert.ok(i.length <= 6 || fritz7.includes(i), `${i} is longer than 6 characters`);
for (const [type, list] of Object.entries(TYPE_CODES)) for (const [c, l] of list) assert.ok(l, `${type} ${c} has a description`);

// Interface IDs
assert.equal(defaultInterfaceId('Main Brewery Mega USB', []), 'MB');
assert.equal(defaultInterfaceId('Main Brewery Mega Ethernet', ['MB']), 'MBM', 'MB taken: 3 letters from the Name (Rule 3.2)');
assert.equal(defaultInterfaceId('Main Brewery Mega WiFi', ['MB', 'MBM']), 'MBR', 'then the next letters of the Name');
assert.equal(defaultInterfaceId('Hot Side', ['HS']), 'HSI');
assert.equal(defaultInterfaceId('Brewery Mega', ['BM', 'BME', 'BMR', 'BMG', 'BMA']), 'BMEG', '4 letters only when every 3 is taken');
assert.equal(defaultInterfaceId('', []), 'IF', 'no Name yet');
assert.equal(defaultInterfaceId('MEGA1', []), 'ME', 'one word: its first two letters');
assert.equal(cleanInterfaceId('mbub'), 'MBUB');
assert.equal(cleanInterfaceId('MB_'), 'MB', 'the underscore after the ID is not part of it');
assert.throws(() => cleanInterfaceId('MBUSB'), /1 to 4 letters or numbers/);
assert.equal(cleanInterfaceId('m1'), 'M1', 'letters and numbers (Rule 3.2)');
assert.throws(() => cleanInterfaceId('1M'), /starting with a letter/);
assert.throws(() => cleanInterfaceId('MB_2'), /1 to 4/, 'an underscore is not part of an ID');

// Tab IDs
assert.equal(defaultTabId('Sparge', []), 'SP');
assert.equal(defaultTabId('Batch Hops', []), 'BH');
assert.equal(defaultTabId('Sparge 2', ['SP']), 'SA', 'still 2 letters when SP is taken');
assert.equal(cleanTabId('sp'), 'SP');
assert.equal(cleanTabId('S'), 'S', 'a Tab ID is 1 to 4 characters (Rule 3.2)');
assert.equal(cleanTabId('SPA2'), 'SPA2');
assert.throws(() => cleanTabId('SPARG'), /1 to 4 letters or numbers/);

// IDs given to older Schemas, and checked when saved
const c = { devices: [{ name: 'Main Brewery Mega USB' }, { name: 'Main Brewery Mega Ethernet' }, { name: 'X', id: 'bad id' }], workspaces: [{ name: 'Brewery' }, { name: 'Batch Hops' }, { name: 'Boil', id: 'BR' }],
  elements: [{ name: 'MB_25_PmP_Wort_BR', type: 'digitalOut', subtype: 'pump', typeCode: 'PmP' }] };
assert.equal(assignIds(c), true);
assert.equal(c.elements[0].typeCode, 'Pump', 'an old type code is updated');
assert.equal(c.elements[0].name, 'MB_25_PmP_Wort_BR', 'the Device keeps its name');
assert.deepEqual(c.devices.map(d => d.id), ['MB', 'MBM', 'X']);
assert.deepEqual(c.workspaces.map(w => w.id), ['BR', 'BH', 'BO'], 'a second BR gets a new ID');
assert.equal(assignIds(c), false, 'nothing changes the second time');
assert.throws(() => checkIds([{ name: 'A', id: 'MB' }, { name: 'B', id: 'mb' }], 'interface'), /used twice/);
assert.deepEqual(checkIds([{ name: 'Sparge' }, { name: 'S', id: 'sp' }], 'tab').map(w => w.id), ['SA', 'SP'], 'a typed ID wins, the missing one is given');

// 1-Wire Index (Rule 6.37): circuit + probe number, BM_1wire_1x2
assert.equal(oneWirePort(1), '1w1_1', 'probe 1 on circuit 1');
assert.equal(oneWirePort(2, 3), '1w3_2', 'probe 2 on circuit 3');
assert.equal(oneWirePort(''), '', 'no probe picked yet');
assert.equal(suggestName({ iface: 'BM', port: oneWirePort(1, 1), code: '1W', type: 'temperature', label: 'HLT', tab: 'BH' }), 'BM_1wire_1x1_HLT_BH', 'IndexID_Label_Tab, no Port or Type part');
assert.equal(suggestName({ iface: 'BM', port: oneWirePort(1, 2), code: '1W', type: 'temperature', label: 'Mash Tun', tab: 'BH' }), 'BM_1wire_2x1_Mash~Tun_BH', 'a second circuit on the same Interface');

// Device Type IDs a new Device starts with
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'valve' }), 'Valve_E', 'Fritz, 2026-11-05: E_L_Vlv is now Valve_E');
assert.equal(upgradeCode({ type: 'digitalOut', subtype: 'valve', typeCode: 'E_L_Vlv' }), 'Valve_E', 'an older valve gets the new Type ID (its name is kept)');
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'valve', valveType: 'manual' }), 'M_L_Vlv');
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'pump' }), 'Pump');
assert.equal(defaultCode({ type: 'digitalOut' }), 'DO');
// a Heating Element is H_Element (OakBarn Brewery, 2026-11-11; was HE): MB_25_H_Element_HLT_BR
assert.equal(defaultCode({ type: 'digitalOut', subtype: 'element' }), 'H_Element');
assert.equal(suggestName({ iface: 'MB', port: '25', code: defaultCode({ type: 'digitalOut', subtype: 'element' }), label: 'HLT', tab: 'BR' }), 'MB_25_H_Element_HLT_BR');
assert.equal(defaultCode({ type: 'pwmOut' }), 'PWM');
assert.equal(defaultCode({ type: 'pwmOut', subtype: 'element' }), 'H_Element', 'PWM@H_Element (was H_PWM)');
assert.equal(defaultCode({ type: 'analogOut', subtype: 'propValve' }), 'Valve_L');
assert.equal(defaultCode({ type: 'digitalIn' }, 'Float'), 'Float');
assert.equal(defaultCode({ type: 'digitalIn' }, 'Pulse'), 'DIN');
assert.equal(defaultCode({ type: 'hysteresis' }), 'Hys');
assert.equal(defaultCode({ type: 'analogIn' }, 'pH'), 'PH_Met');
assert.equal(defaultCode({ type: 'pid' }), 'PID');
assert.equal(defaultCode({ type: 'temperature' }), '1W', 'DS18B20 when no probe type is set');
assert.equal(defaultCode({ type: 'temperature', sensor: 'ntc', r0: 10000 }), '10KNTC');
assert.equal(defaultCode({ type: 'temperature', sensor: 'ntc', r0: 100000 }), '100KNT');
assert.equal(defaultCode({ type: 'temperature', sensor: 'ntc', r0: 2252 }), 'NTC');
assert.equal(defaultCode({ type: 'temperature', sensor: 'pt100' }), 'RTD');
assert.equal(defaultCode({ type: 'temperature', sensor: 'lm35' }), 'LM35');
assert.ok(typeCodes({ type: 'pwmOut' }).some(([k]) => k === 'Valve_H'));
assert.deepEqual(typeCodes({ type: 'timer' }), [], 'Widgets have no Device Type');
// PR #61 codes are brought up to date
assert.equal(upgradeCode({ type: 'digitalOut', typeCode: 'PmP' }), 'Pump');
assert.equal(upgradeCode({ type: 'pwmOut', typeCode: 'PWM_VlV' }), 'Valve_L');
assert.equal(upgradeCode({ type: 'temperature', sensor: 'ntc', r0: 10000, typeCode: 'TmP' }), '10KNTC');
assert.equal(upgradeCode({ type: 'digitalIn', typeCode: 'DIN' }), 'DIN', 'a new ID stays');
// LM35 and TMP36: 10 mV per degree C
assert.equal(Math.round(temperatureFrom({ sensor: 'lm35', units: '°C' }, 'A', 1023 * 0.25 / 5) * 10) / 10, 25);
assert.equal(Math.round(temperatureFrom({ sensor: 'tmp36', units: '°F' }, 'A', 1023 * 0.75 / 5)), 77);

// one Device per Interface port (A5 and 59 are the same Mega pin)
const els = [{ name: 'MB_25_VlV_Fly_Sparge_SP', type: 'digitalOut', device: 'MEGA', channel: 25 }, { name: 'MB_59_AI_Level_SP', type: 'analogIn', device: 'MEGA', channel: 59 },
  { name: 'Probe1', type: 'temperature', device: 'MEGA', probeIndex: 1 }];
assert.equal(portClash({ name: 'New', type: 'digitalOut', device: 'MEGA', channel: '25' }, els).other, 'MB_25_VlV_Fly_Sparge_SP', 'same Device Type on one port');
assert.equal(portClash({ name: 'New', type: 'pwmOut', device: 'MEGA', channel: '25' }, els), null, 'outputs of different Device Types may share a port');
assert.equal(portClash({ name: 'New', type: 'pid', typeCode: 'PID', device: 'MEGA', channel: '25' }, els), null);
assert.equal(portClash({ name: 'New', type: 'digitalIn', device: 'MEGA', channel: '25' }, els).other, 'MB_25_VlV_Fly_Sparge_SP', 'an input never shares');
assert.equal(portClash({ name: 'New', type: 'analogIn', device: 'MEGA', channel: 'A5' }, els).other, 'MB_59_AI_Level_SP');
assert.equal(portClash({ name: 'New', type: 'pwmOut', device: 'MEGA2', channel: 25 }, els), null, 'same port on another Interface is fine');
assert.equal(portClash({ name: 'Probe2', type: 'temperature', device: 'MEGA', probeIndex: 2 }, els), null, 'DS18B20 probes share one wire');
assert.equal(portClash({ name: 'Probe1b', type: 'temperature', device: 'MEGA', probeIndex: 1 }, els).other, 'Probe1', 'one Device per 1-Wire Index');
assert.equal(portClash({ name: 'Probe1c', type: 'temperature', device: 'MEGA', probeIndex: 1, owCircuit: 2 }, els), null, 'the same number on another circuit is another Index');
assert.equal(portClash({ name: 'Step', type: 'stepper', device: 'MEGA', channel: 30, dirPin: 25 }, els).other, 'MB_25_VlV_Fly_Sparge_SP', 'every stepper pin counts');

// bus pins: SPI 50-52 for RTD / thermocouple boards, the OneWire data pin 40 for DS18B20 probes
const rtd = { name: 'MB_48_RTD_HLT', type: 'temperature', sensor: 'pt100', device: 'MEGA', channel: 48 };
const pump = { name: 'MB_51_Pump', type: 'digitalOut', device: 'MEGA', channel: 51 };
assert.match(busCheck(pump, [rtd]).error, /blocked/, 'an RTD on the board blocks 50-52');
assert.equal(busCheck(pump, [rtd, { ...rtd, device: 'MEGA2' }].slice(1)).warn !== undefined, true, 'another board: only a heads-up');
assert.match(busCheck(pump, []).warn, /Heads up/);
// PWM and counter pins are few: a free plain pin is suggested, until none is left
assert.equal(busCheck({ ...pump, channel: 5 }, []).pin, '14', 'a relay on a PWM pin is offered a plain pin');
assert.equal(busCheck({ ...pump, channel: 2 }, []).pin, '14');
assert.equal(busCheck({ name: 'P', type: 'pwmOut', device: 'MEGA', channel: 2 }, []).pin, '4', 'a PWM output on a counter pin is offered a PWM-only pin');
assert.equal(busCheck({ name: 'P', type: 'pwmOut', device: 'MEGA', channel: 5 }, []), null);
assert.equal(busCheck({ name: 'F', type: 'flowMeter', device: 'MEGA', channel: 18 }, []), null);
assert.equal(busCheck({ name: 'F', type: 'flowMeter', device: 'MEGA', channel: 2 }, []).pin, '18');
assert.equal(busCheck({ ...pump, channel: 22 }, []), null);
const plain = ['14', '15', '16', '17', ...Array.from({ length: 32 }, (_, i) => String(22 + i))].filter(p => !['40', '44', '45', '46', '50', '51', '52'].includes(p));
const full = plain.map((p, i) => ({ name: 'R' + i, type: 'digitalOut', device: 'MEGA', channel: p }));
assert.equal(busCheck({ ...pump, channel: 5 }, full), null, 'no plain pin left: no heads-up');
assert.deepEqual([2, 5, 18, 22, 51, 40].map(pinTag), ['Best for True PWM + Counter: see Help', 'Best for True PWM: see Help', 'Counter, WiFi bridge (Serial1): not on WiFi', '', 'SPI: not on Ethernet; shared with RTD boards', 'OneWire probes']);   // Rule 6.51 caveats
// the Port list in the New Device box: free pins that fit, best first
assert.deepEqual(freePins({ name: 'N', type: 'digitalOut', device: 'MEGA' }, [pump]).slice(0, 3), ['14', '15', '16'], 'plain pins first');
assert.ok(!freePins({ name: 'N', type: 'digitalOut', device: 'MEGA' }, [rtd]).includes('51'), 'SPI pins gone while an RTD is there');
assert.equal(freePins({ name: 'N', type: 'pwmOut', device: 'MEGA' }, [])[0], '4', 'PWM pins that are not counter pins first');
assert.deepEqual(freePins({ name: 'N', type: 'flowMeter', device: 'MEGA' }, []), ['18', '19', '20', '21', '2', '3']);
assert.equal(freePins({ name: 'N', type: 'analogIn', device: 'MEGA' }, [{ name: 'L', type: 'analogIn', device: 'MEGA', channel: 54 }], [], true)[0], 'A1');
assert.match(busCheck(rtd, [pump]).error, /Move MB_51_Pump/, 'no RTD while a pump holds an SPI pin');
assert.match(busCheck({ ...rtd, channel: 52 }, []).error, /chip-select/);
assert.equal(busCheck(rtd, []), null);
// Skynet Rule 6.9 (Fritz, 2026-10-27): an RTD's CS pin on a Mega only D14-D17, D22-D39, D41-D43, D47-D49, D53
assert.equal(RTD_CS_PINS.join(' '), '14 15 16 17 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 41 42 43 47 48 49 53');
for (const p of [5, 10, 4, 18, 40, 44, 46, 'A0', 59]) assert.match(busCheck({ ...rtd, channel: p }, []).error, /can't be the chip-select/, `pin ${p} refused for an RTD`);
assert.equal(rtdPinError({ ...rtd, channel: 'D53' }), null);
assert.equal(rtdPinError({ ...rtd, channel: 5, sensor: 'thermocouple' }), null, 'thermocouples unchanged');
assert.equal(rtdPinError({ ...rtd, channel: 5, device: 'ESP' }, [{ name: 'ESP', board: 'esp32' }]), null, 'only on a Mega');
// Skynet Rule 6.10 (Fritz, 2026-10-27): an Ethernet Mega keeps pin D10 for its shield
const ethMega = [{ name: 'MEGA', board: 'mega', connection: 'ethernet' }], usbMega = [{ name: 'MEGA', board: 'mega', connection: 'serial' }];
const on10 = { name: 'MB_10_PWM_Fan', type: 'pwmOut', device: 'MEGA', channel: 10 };
assert.match(busCheck(on10, [], ethMega).error, /used by its Ethernet shield/, 'no D10 on an Ethernet Mega');
assert.match(busCheck(on10, [], usbMega)?.warn ?? '', /can't be changed to Ethernet/, 'D10 on USB: allowed, with one warning (OakBarn Brewery, 2026-11-19)');
assert.ok(!freePins({ name: 'N', type: 'pwmOut', device: 'MEGA' }, [], ethMega).includes('10'), 'D10 not offered on an Ethernet Mega');
assert.ok(freePins({ name: 'N', type: 'pwmOut', device: 'MEGA' }, [], usbMega).includes('10'));
assert.match(ethernetPinError(ethMega[0], [on10]), /Move MB_10_PWM_Fan .*then change/, 'USB to Ethernet refused while D10 is used');
assert.equal(ethernetPinError(usbMega[0], [on10]), null);
assert.equal(ethernetPinError(ethMega[0], [{ ...on10, channel: 11 }]), null);
assert.match(ethernetPinError({ name: 'MEGA', board: 'mega', connection: 'simulator', realConnection: 'ethernet' }, [on10]), /D10/, 'a simulator standing in for Ethernet too');
assert.equal(ethernetPinError({ name: 'MEGA', board: 'esp32', connection: 'ethernet' }, [on10]), null, 'only a Mega');
// Skynet Rule 6.11: D4 (the shield's SD card pin) is allowed, with a warning
const on4 = { name: 'MB_04_DO_Light', type: 'digitalOut', device: 'MEGA', channel: 4 };
assert.match(busCheck(on4, [], usbMega).warn, /SD Card Not Supported\. Never insert an SD Card!/);
assert.match(busCheck(on4, [], ethMega).warn, /SD Card Not Supported/, 'warned, not blocked, on Ethernet too');
assert.ok(freePins({ name: 'N', type: 'pwmOut', device: 'MEGA' }, [], ethMega).includes('4'));
assert.equal(busCheck({ ...on4, device: 'ESP' }, [], [{ name: 'ESP', board: 'esp32' }])?.warn?.includes('SD') ?? false, false, 'only a Mega');
assert.equal(pinTag(4), 'Best for True PWM: see Help, SD card pin');
// "Save for PWM" (OakBarn Brewery, 2026-11-12, Rule 4.2), now "Best for True PWM: see Help" on every PWM pin (2026-11-19)
{
  const pump = { type: 'digitalOut', subtype: 'pump' }, pwm = { type: 'pwmOut' };
  assert.equal(pinTag(5, 'mega', pump), 'Best for True PWM: see Help');
  assert.equal(pinTag(2, 'mega', pump), 'Best for True PWM + Counter: see Help');
  assert.equal(pinTag(5, 'mega', pwm), 'Best for True PWM: see Help', 'a PWM Device sees the same words');
  assert.equal(pinTag(4, 'mega', pump), 'Best for True PWM: see Help, SD card pin');
  assert.equal(pinTag(17, 'pi', pump), '', 'a Pi keeps no pin for PWM');
  assert.equal(pinLabel(5, 'mega', pump), 'D5  (Best for True PWM: see Help)');
  assert.equal(pinLabel(22, 'mega', pump), 'D22');
}
assert.deepEqual(freePins({ name: 'N', type: 'temperature', sensor: 'pt1000', device: 'MEGA' }, [rtd]), RTD_CS_PINS.filter(p => p !== '48'), 'the RTD pin list');
const probe = { name: 'MB_1wire_1x1_HLT', type: 'temperature', sensor: 'ds18b20', probeIndex: 1 };
const led = { name: 'MB_40_LED', type: 'digitalOut', device: 'MEGA', channel: 'D40' };
assert.match(busCheck(led, [probe]).error, /1-Wire circuit's data pin/, 'a DS18B20 blocks pin 40');
assert.match(busCheck(led, []).warn, /OneWire/);
assert.match(busCheck(probe, [led]).error, /Move MB_40_LED/);
assert.equal(busCheck({ ...led, channel: 41 }, [probe, rtd]), null);
assert.match(busCheck({ ...led, channel: 41 }, [probe], [{ name: 'MEGA', oneWirePin: 41 }]).error, /41/, 'an Interface may set its own OneWire pin');
{ // two 1-Wire circuits on one Interface (Rule 6.37): each circuit's pin is kept for it
  const devs = [{ name: 'MEGA', oneWire: [{ n: 1, pin: '40' }, { n: 2, pin: '41' }] }];
  const p2 = { ...probe, name: 'MB_1wire_2x1_MLT', device: 'MEGA', owCircuit: 2 };
  assert.match(busCheck({ ...led, channel: 41 }, [p2], devs).error, /41/, 'circuit 2 keeps pin 41');
  assert.equal(busCheck({ ...led, channel: 42 }, [p2], devs), null);
}

// the server gives IDs when a Schema loads, and refuses a Tab ID used twice
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'naming-'));
const cfg = path.join(dir, 'brewery.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'Main Brewery Mega USB', connection: 'simulator' }], workspaces: [{ name: 'Sparge' }], elements: [] }));
const store = new Store(cfg, dir); store.load();
assert.equal(store.config.devices[0].id, 'MB');
assert.deepEqual(store.config.workspaces.map(w => w.id), ['SP', 'EQ'], 'the Equipment tab gets EQ');
assert.throws(() => store.saveLayout({ workspaces: [{ name: 'Sparge', id: 'SP' }, { name: 'Spare', id: 'sp' }] }), /used twice/);
store.saveLayout({ workspaces: [{ name: 'Sparge', id: 'SP' }, { name: 'Boil' }] });
assert.equal(store.config.workspaces[1].id, 'BO', 'a tab saved without an ID gets one');
fs.rmSync(dir, { recursive: true, force: true });

console.log('naming tests passed');

// Widget names (Fritz, 2026-11-06, Rule 3.14): wgt_Type_Label_TabID
{
  const { widgetTypeId, suggestWidgetName, WIDGET_TYPE_IDS } = await import('../public/naming.js');
  assert.equal(suggestWidgetName({ code: 'DT', label: 'DateTime_1', tab: 'BR' }), 'wgt_DT_DateTime_1_BR', "Fritz's example");
  assert.equal(suggestWidgetName({ code: 'PIX', label: 'Kettle Element', tab: '' }), 'wgt_PIX_Kettle~Element', 'no Tab ID yet on the Build Tab');
  assert.equal(widgetTypeId({ type: 'picture' }), 'PIX', 'Fritz: Picture is PIX');
  for (const [t, c] of [['text', 'TXT'], ['valueWidget', 'VAL'], ['timeWidget', 'TM'], ['timer', 'TMR'], ['soundPlayer', 'AUD'], ['switch', 'SW'], ['pushButton', 'PB'], ['pulseButton', 'PL'], ['led', 'LED'], ['alarm', 'ALM~SB']]) assert.equal(widgetTypeId({ type: t }), c);
  // the Alarm subclasses (OakBarn Brewery, 2026-12-20: "ALM_SB becomes ALM~SB") and the Manual Pump in camel case ("Camel Code allowed")
  for (const [k, c] of [['basic', 'ALM~SB'], ['user', 'ALM~USR'], ['prehop', 'ALM~PH'], ['hopdrop', 'ALM~HD']]) assert.equal(widgetTypeId({ type: 'alarm', alarmClass: k }), c);
  assert.equal(widgetTypeId({ type: 'manualPump' }), 'MPmp');
  { const { newWidgetCodeName } = await import('../public/naming.js');
    assert.equal(newWidgetCodeName({ name: 'wgt_ALM_Warning_BH', type: 'alarm' }), 'wgt_ALM~SB_Warning_BH', 'an Alarm made before its subclasses is Basic');
    assert.equal(newWidgetCodeName({ name: 'wgt_ALM_Brew~Day_BH', type: 'alarm', alarmClass: 'user' }), 'wgt_ALM~USR_Brew~Day_BH');
    assert.equal(newWidgetCodeName({ name: 'wgt_ALM_Hop~Alerts_BH', type: 'alarm', kind: 'hop' }), 'wgt_ALM~HD_Hop~Alerts_BH', 'a Hop Alarm becomes a Hop Drop Alarm');
    assert.equal(newWidgetCodeName({ name: 'wgt_MP_Pump~1_BR', type: 'manualPump' }), 'wgt_MPmp_Pump~1_BR');
    assert.equal(newWidgetCodeName({ name: 'wgt_ALM~SB_Warning_BH', type: 'alarm' }), '', 'a new name is left as it is');
    assert.equal(newWidgetCodeName({ name: 'My_Alarm', type: 'alarm' }), '', 'a name of its own is left as it is'); }
  assert.equal(widgetTypeId({ kind: 'override' }), 'OVR'); assert.equal(widgetTypeId({ kind: 'text' }), 'TXT');
  assert.equal(widgetTypeId({ kind: 'ip', fitting: 'manualValve' }), 'MV'); assert.equal(widgetTypeId({ kind: 'ip', fitting: 'manualValve' }, true), 'TWV');
  assert.equal(widgetTypeId({ type: 'digitalOut' }), '', 'a Device is named by Rule 3.1');
  assert.equal(widgetTypeId({ type: 'switch', cloneOf: 'sw_1' }), '', 'a Clone keeps its own name');
  assert.equal(Object.keys(WIDGET_TYPE_IDS).length, 17); assert.equal(widgetTypeId({ type: 'graph' }), 'GPH', 'Graph Widget, was Chart (Rule 1.26)');
}

// The General Type in a Device name (OakBarn Brewery, 2026-11-11: "use @ symbol"): an On/Off Pump is DO@Pump in the Suggested Name
{
  const { nameType, typeAtName } = await import('../public/naming.js');
  const { compile } = await import('../lib/engine.js');
  assert.equal(suggestName({ iface: 'BM', port: 22, code: 'Pump', type: 'digitalOut', label: 'Red Pump', tab: 'BH' }), 'BM_22_DO@Pump_Red~Pump_BH');
  assert.equal(suggestName({ iface: 'BM', port: '1w1_1', code: '1W', type: 'temperature', label: 'HLT', tab: 'BH' }), 'BM_1wire_1x1_HLT_BH');
  assert.equal(nameType('pwmOut', 'Pump'), 'PWM@Pump'); assert.equal(nameType('hysteresis', 'Hys'), 'Hys', 'the same word is written once');
  assert.equal(nameType('digitalOut', 'DO'), 'DO'); assert.equal(nameType(undefined, 'Pump'), 'Pump', 'no type: the Type ID alone');
  // a Process reads the @ as part of the name, with no quotes
  assert.deepEqual(tokenize('BM_22_DO@Pump_Red~Pump_BH.state = true').slice(0, 3).map(t => t.v), ['BM_22_DO@Pump_Red~Pump_BH', '.', 'state']);
  assert.equal(typeAtName({ name: 'BM_22_Pump_Pump_BH', type: 'digitalOut', subtype: 'pump', typeCode: 'Pump' }), 'BM_22_DO@Pump_Pump_BH');
  assert.equal(typeAtName({ name: 'BM_30_Chill_Chiller~water_BH', type: 'digitalOut' }), 'BM_30_DO@Chill_Chiller~water_BH', 'no Type ID saved: found by its name');
  assert.equal(typeAtName({ name: 'Red_Pump', type: 'digitalOut', typeCode: 'Pump' }), '', 'a name of its own stays');
  assert.equal(typeAtName({ name: 'BM_22_DO@Pump_Pump_BH', type: 'digitalOut', typeCode: 'Pump' }), '', 'already has it');
  // once per Schema: older names get it, and what points to them follows
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'typeat')), cfg = path.join(d, 'c.json');
  fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'Brewery Mega', id: 'BM', connection: 'simulator' }], elements: [
    { name: 'BM_22_Pump_Pump_BH', type: 'digitalOut', subtype: 'pump', typeCode: 'Pump', device: 'Brewery Mega', channel: 22 },
    { name: 'sw_1', type: 'switch', follow: 'BM_22_Pump_Pump_BH' }],
    graphics: [{ kind: 'pipe', name: 'p1', from: 'dev:BM_22_Pump_Pump_BH:out', to: 'x', points: [[0, 0], [10, 0]], flowWhen: ['BM_22_Pump_Pump_BH'] }] }));
  const s = new Store(cfg, path.join(d, 'data')); s.load();
  assert.ok(s.has('BM_22_DO@Pump_Pump_BH')); assert.deepEqual([...s.loadRenames], [['BM_22_Pump_Pump_BH', 'BM_22_DO@Pump_Pump_BH']]);
  const c = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  assert.equal(c.elements[1].follow, 'BM_22_DO@Pump_Pump_BH'); assert.equal(c.graphics[0].from, 'dev:BM_22_DO@Pump_Pump_BH:out'); assert.ok(!('flowWhen' in c.graphics[0]), 'the old Only when list is dropped');
  assert.equal(c.typeAtNames, true);
  s.load(); assert.equal(s.loadRenames.size, 0, 'only once');
  assert.equal(compile('BM_22_DO@Pump_Pump_BH = true').errors?.length ?? 0, 0);
  // P_ and H_ IDs are the plain ones under PWM / AO (OakBarn Brewery, 2026-11-11: "PWM@Pump"; "All Get Updated to the new standard")
  assert.equal(upgradeCode({ type: 'pwmOut', typeCode: 'P_Pump' }), 'Pump'); assert.equal(upgradeCode({ type: 'analogOut', typeCode: 'H_AO' }), 'H_Element'); assert.equal(upgradeCode({ type: 'digitalOut', typeCode: 'HE' }), 'H_Element', 'was HE');
  assert.equal(defaultCode({ type: 'pwmOut', subtype: 'pump' }), 'Pump');
  assert.equal(typeAtName({ name: 'BM_5_P_Pump_Wort_BH', type: 'pwmOut', typeCode: 'Pump' }), 'BM_5_PWM@Pump_Wort_BH', 'an older ID in the name is upgraded too');
  assert.equal(typeAtName({ name: 'BM_24_E_L_Vlv_HLT~out_BH', type: 'digitalOut', subtype: 'valve', typeCode: 'Valve_E' }), 'BM_24_DO@Valve_E_HLT~out_BH');
  // OakBarn Brewery, 2026-11-11: "Valve_E_H and Valve_Sgas" (were E_H_Vlv, G_Vlv)
  assert.equal(typeAtName({ name: 'BM_26_E_H_Vlv_Steam_BH', type: 'digitalOut', subtype: 'valve', typeCode: upgradeCode({ type: 'digitalOut', subtype: 'valve', typeCode: 'E_H_Vlv' }) }), 'BM_26_DO@Valve_E_H_Steam_BH');
  assert.equal(typeAtName({ name: 'BM_27_G_Vlv_Burner_BK', type: 'digitalOut', typeCode: upgradeCode({ type: 'digitalOut', typeCode: 'G_Vlv' }) }), 'BM_27_DO@Valve_Sgas_Burner_BK');
  assert.equal(typeAtName({ name: 'BM_8_HE_HLT~element_BH', type: 'digitalOut', subtype: 'element', typeCode: 'H_Element' }), 'BM_8_DO@H_Element_HLT~element_BH', 'HE became H_Element');
  assert.equal(upgradeCode({ type: 'pwmOut', typeCode: 'P_H_Vlv' }), 'Valve_H', 'was P_H_Vlv'); assert.equal(nameType('analogOut', 'Valve_L'), 'AO@Valve_L');
  assert.equal(typeAtName({ name: 'MB_25_P_L_Vlv_Fly~Sparge_SP', type: 'pwmOut', subtype: 'propValve', typeCode: 'Valve_L' }), 'MB_25_PWM@Valve_L_Fly~Sparge_SP');
  console.log('General Type@ name tests passed');
}

// Rule 3.2 (OakBarn Brewery, 2026-11-15): once saved, an ID never changes, not even by an Admin
{
  const before = [{ name: 'Brew House', id: 'BH', _key: 'k1' }, { name: 'Sparge', id: 'SP', _key: 'k2' }];
  assert.equal(lockedIdError(before, [{ name: 'Brew House', id: 'BH', _key: 'k1' }, { name: 'Sparge', id: 'SP', _key: 'k2' }], 'Tab'), '', 'same IDs: fine');
  assert.equal(lockedIdError(before, [{ name: 'Brewhouse', id: 'bh', _key: 'k1' }], 'Tab'), '', 'renamed Tab keeps its ID');
  assert.match(lockedIdError(before, [{ name: 'Brew House', id: 'BR', _key: 'k1' }], 'Tab'), /can never be changed/);
  assert.match(lockedIdError(before, [{ name: 'Brew House', id: '', _key: 'k1' }], 'Tab'), /can never be changed/, 'a saved ID can not be emptied');
  assert.equal(lockedIdError(before, [{ name: 'Brew House', id: 'BR', _key: 'k9' }], 'Tab'), '', 'a new Tab (new key) with an old name is a new item');
  assert.equal(lockedIdError(before, [{ name: 'Mash', id: 'MA', _key: 'k3' }], 'Tab'), '', 'a new Tab picks its own');
  assert.match(lockedIdError([{ name: 'Mega', id: 'MB' }], [{ name: 'Mega', id: 'MX' }], 'Interface'), /Interface ID MB of Mega/, 'no keys: found by name');
}

// Rule 6.10 (OakBarn Brewery, 2026-11-19): D10 on a USB Mega keeps its place in another color, with one warning about Ethernet
{
  const { freePins: fp, busCheck: bc } = await import('../public/naming.js');
  const usb = [{ name: 'M', board: 'mega', connection: 'serial' }];
  const pw = fp({ type: 'pwmOut', device: 'M', name: '\0new' }, [], usb);
  assert.ok(pw.indexOf('10') === pw.indexOf('9') + 1, 'D10 keeps its place in number order ("It can be in order")');
  const { pinKept: pk } = await import('../public/naming.js');
  assert.ok(pk('10', usb[0]) && !pk('10', { name: 'M', board: 'mega', connection: 'ethernet' }) && !pk('9', usb[0]) && !pk('10', { name: 'U', board: 'uno', connection: 'serial' }), 'only D10, only a Mega not on Ethernet');
  assert.match(bc({ type: 'digitalOut', device: 'M', channel: '10', name: 'a' }, [], usb)?.warn ?? '', /can't be changed to Ethernet/, 'one warning, not a refusal');
  assert.match(bc({ type: 'digitalOut', device: 'M', channel: '10', name: 'a' }, [], [{ name: 'M', board: 'mega', connection: 'ethernet' }])?.error ?? '', /used by its Ethernet shield/, 'an Ethernet Mega still refuses D10');
  const { isPwmPin } = await import('../public/naming.js');
  assert.ok(isPwmPin('5', 'mega') && isPwmPin('44', 'mega') && !isPwmPin('22', 'mega'), 'the Mega\'s PWM pins get their color');
  assert.ok(!isPwmPin('17', 'pi') && !isPwmPin('13', 'esp32'), 'every pin does PWM on a Pi or ESP32: none colored');
  console.log('D10 on a USB Mega tests passed');
}
// Rules 6.35 and 6.11 (OakBarn Brewery, 2026-11-19, answers 1-9 after checking every maker's pinout)
{
  const n = await import('../public/naming.js'), { BOARD_INFO } = await import('../public/boards.js');
  const D = [{ name: 'L', board: 'leonardo', connection: 'serial' }, { name: 'N', board: 'nanoEsp32', connection: 'esp32' }, { name: 'NU', board: 'nanoEsp32', connection: 'serial' },
    { name: 'E', board: 'esp32', connection: 'serial' }, { name: 'U', board: 'uno', connection: 'serial' }, { name: 'NA', board: 'nano', connection: 'serial' }];
  // 1 Leonardo / Micro A6-A11 = D4, D6, D8, D9, D10, D12: one pin, two names
  assert.deepEqual(n.freePins({ type: 'analogIn', device: 'L', name: '\0new' }, [], D, true).slice(-6), ['A6', 'A7', 'A8', 'A9', 'A10', 'A11']);
  assert.match(n.pinLabel('A6', 'leonardo'), /A6\/24 on D4/);
  const onD4 = [{ name: 'x', type: 'digitalOut', device: 'L', channel: '4' }];
  assert.ok(!n.freePins({ type: 'analogIn', device: 'L', name: '\0new' }, onD4, D, true).includes('A6'), 'A6 is D4: not offered while D4 is used');
  assert.ok(!n.freePins({ type: 'digitalOut', device: 'L', name: '\0new' }, [{ name: 'a', type: 'analogIn', device: 'L', channel: 'A7' }], D).includes('6'), 'and the other way round');
  // 2, 3 Nano ESP32: D1 last for outputs; A4-A7 one warning on WiFi only
  assert.equal(n.freePins({ type: 'digitalOut', device: 'N', name: '\0new' }, [], D).at(-1), '1');
  assert.match(n.busCheck({ type: 'analogIn', device: 'N', channel: 'A5', name: 'a' }, [], D)?.warn ?? '', /can't read while its WiFi is on/);
  assert.equal(n.busCheck({ type: 'analogIn', device: 'NU', channel: 'A5', name: 'a' }, [], D)?.warn, undefined, 'no warning on USB');
  // 4, 5 Grand Central: 16 counter Ports, PWM on D20 and D21
  assert.equal(BOARD_INFO.grandCentral.counter.length, 16);
  assert.ok(BOARD_INFO.grandCentral.pwm.includes('20') && BOARD_INFO.grandCentral.pwm.includes('21'));
  // 6 ESP32 GPIO16/17: last, one warning
  assert.match(n.busCheck({ type: 'digitalOut', device: 'E', channel: '17', name: 'a' }, [], D)?.warn ?? '', /WROVER/);
  assert.match(n.pinLabel('16', 'esp32'), /not on WROVER boards, use last/);
  // 7 Pi hardware PWM pins colored
  assert.ok(n.isPwmPin('18', 'pi') && n.isPwmPin('12', 'pi') && !n.isPwmPin('17', 'pi'));
  // 8 D4 SD card warning on every board that takes a shield (not a W5500 module board)
  assert.match(n.busCheck({ type: 'digitalOut', device: 'U', channel: '4', name: 'a' }, [], D)?.warn ?? '', /SD Card Not Supported/);
  assert.equal(n.busCheck({ type: 'digitalOut', device: 'NA', channel: '4', name: 'a' }, [], D)?.warn, undefined);
  console.log('Board pinout answers tests passed');
}
// Rule 6.36 (OakBarn Brewery, 2026-11-19: "Opta can be built now as well"): Relay 1-4 On/Off only, inputs I1-I8
{
  const n = await import('../public/naming.js');
  const D = [{ name: 'O', board: 'opta', connection: 'ethernet' }];
  assert.deepEqual(n.freePins({ type: 'digitalOut', device: 'O', name: '\0new' }, [], D), ['R1', 'R2', 'R3', 'R4'], 'outputs: the 4 relays');
  assert.deepEqual(n.freePins({ type: 'digitalIn', device: 'O', name: '\0new' }, [], D), ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8'], 'inputs: I1-I8');
  assert.match(n.busCheck({ type: 'pwmOut', device: 'O', channel: 'R1', name: 'a' }, [], D)?.warn ?? '', /D1608S[\s\S]*Licensed Electrician/, 'PWM on a relay: one warning naming the SSR module, like a Mega (OakBarn Brewery)');
  assert.match(n.busCheck({ type: 'digitalOut', device: 'O', channel: 'R1', name: 'a' }, [], D)?.warn ?? '', /Normally Open[\s\S]*Licensed Electrician/, 'one relay warning with the electrical warning');
  assert.match(n.busCheck({ type: 'analogIn', device: 'O', channel: 'I3', name: 'a' }, [], D)?.warn ?? '', /0-10 V/);
  assert.match(n.busCheck({ type: 'temperature', sensor: 'pt100', device: 'O', channel: 'I2', name: 'a' }, [], D)?.warn ?? '', /A0602[\s\S]*transmitter/, 'a probe goes on, with one warning saying what to add');
  assert.match(n.busCheck({ type: 'temperature', sensor: 'ds18b20', device: 'O', name: 'a' }, [], D)?.warn ?? '', /no OneWire[\s\S]*RS485/);
  assert.match(n.busCheck({ type: 'temperature', sensor: 'ntc', device: 'O', channel: 'I1', name: 'a' }, [], D)?.warn ?? '', /10K NTC[\s\S]*NTC temperature transmitter/, 'the added circuit by probe type');
  assert.match(n.busCheck({ type: 'temperature', sensor: 'lm35', device: 'O', channel: 'I1', name: 'a' }, [], D)?.warn ?? '', /5 V supply/);
  assert.ok(n.freePins({ type: 'temperature', sensor: 'ntc', device: 'O', name: '\0new' }, [], D).includes('I1'));
  assert.match(n.busCheck({ type: 'digitalIn', device: 'O', channel: 'R1', name: 'a' }, [], D)?.error ?? '', /can't read/, 'only a reading on a relay is refused');
  assert.match(n.pinLabel('R2', 'opta'), /Relay 2 +\(relay\)/);
  console.log('Arduino Opta tests passed');
}

// a Suggested Name never starts with a number (OakBarn Brewery, 2026-12-18: "OK how about One-Wire")
{ assert.equal(suggestName({ iface: 'LR', port: '1w1_4', label: 'Ferm1 Temp', tab: 'FE' }), 'LR_1wire_1x4_Ferm1~Temp_FE');
  assert.equal(suggestName({ iface: '', port: '1w1_4', label: 'Ferm1 Temp', tab: '' }), 'OneWire_1x4_Ferm1~Temp');
  assert.equal(suggestName({ iface: '', port: '17', type: 'digitalOut', code: 'Pump', label: 'X' }), 'P17_DO@Pump_X');
  console.log('no leading number tests passed'); }
