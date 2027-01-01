// A WiFi board's network port (4100) is never shown or saved as a USB Port (OakBarn Brewery, 2027-01-01: ESP-32#1 switched to USB
// said "Real USB Port: COM4100").
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const src = /const usbPortBad = (v => \{[^\n]*\});\n/.exec(app);
assert.ok(src, 'usbPortBad is there');
const usbPortBad = eval(src[1]);
for (const ok of ['', 'COM3', 'com12', '3', '256', '/dev/ttyACM0', '/dev/cu.usbmodem1101']) assert.equal(usbPortBad(ok), '', ok);
for (const bad of ['4100', 'COM4100', '5000']) assert.match(usbPortBad(bad), /network port number, not a USB Port/, bad);
// the dialog starts a network board with no USB Port, and Save refuses a network port number as one
assert.match(app, /if \(pretend\) w\.connection = w\.realConnection \|\| 'serial';\n[^\n]*\n[^\n]*\n  if \(w\.connection !== 'serial'\) w\.port = '';/);
assert.match(app, /if \(w\.connection === 'serial' && usbPortBad\(w\.port\)\) throw new Error\(usbPortBad\(w\.port\)\);\n\s*if \(w\.connection === 'serial'\) d\.port = comPath\(w\.port, win\);/);
console.log('usbport4100 ok');
