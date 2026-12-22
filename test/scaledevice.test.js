// The Scale (OakBarn Brewery, 2026-12-21: "Use the (HX711). I just never saw a Scale Device as a Choice"; Rule 6.50): named Scale wherever
// Devices are listed, DT and SCK Ports from Available Ports (both taken), Tare and Calibrate in one Skynet pop-up (no browser box).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { portKeys } from '../public/naming.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const SCALE_ROW = \['Scale: load cells on an HX711 board/, 'one Scale row');
assert.ok(app.indexOf('const SCALE_ROW') < app.indexOf('const ADD_MENU = ['), 'the row is made before the Add Device list uses it');
assert.match(app, /\['Devices: Scale \(HX711 load cells\)', \[SCALE_ROW\]\]/, 'Add Device group named Scale');
assert.match(app, /\['weight', 'Scale \(weight and volume, HX711 load cells\)', amGroup\('Devices: Scale'\)\]/, 'Select Device Type > Scale');
assert.match(app, /\['sensors', 'Sensors \(pressure, level, pH, flow, Scale\)', \[\.\.\.amGroup\('Devices: analog sensors'\), SCALE_ROW\]\]/, 'in Sensors too');
assert.ok(!/'Devices: weight'|HX711 DT pin\(s\)/.test(app), 'no old Weight group or typed DT pins');
assert.match(app, /scale: \[\['device', 'Device', 'dev'\], \['channel', 'DT Port', 'pin', 'digital'\], \['sckPin', 'SCK Port', 'pinsel', 'digital'/, 'Properties: DT and SCK Ports');
assert.match(app, /\['sckPin', n\(\) \+ 'SCK Port', 'pinsel', 'digital'/, 'Add box asks the SCK Port');
assert.match(app, /'Pick the SCK Port \(3\. SCK Port\)'/, 'Add Device waits for the SCK Port');
assert.match(app, /'channel', \.\.\.\(e\.type === 'scale' \? \['sckPin'\] : \[\]\)/, 'the SCK Port is saved from the Add box');
assert.match(app, /const sck = take\(f => f\[0\] === 'sckPin'\)/, 'SCK Port sits under the Interface line');
const sd = app.slice(app.indexOf('function scaleDialog('), app.indexOf('\n}\n', app.indexOf('function scaleDialog(')));
assert.ok(sd.length > 100 && !/prompt\(|confirm\(/.test(sd), 'no browser box in the Scale pop-up');
assert.match(sd, /⚖ Tare \(zero\)/); assert.match(sd, /'Calibrate'/); assert.match(sd, /inp\.focus\(\)/, 'focus in the weight box');
assert.deepEqual(portKeys({ type: 'scale', name: 'S', device: 'BM', channel: '34', sckPin: '35' }), ['BM|34', 'BM|35'], 'both Ports are taken');
assert.deepEqual(portKeys({ type: 'scale', name: 'S', device: 'BM', channel: '34' }), ['BM|34'], 'no SCK yet: the DT Port only');
console.log('scaledevice ok');
