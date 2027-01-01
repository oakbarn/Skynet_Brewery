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
// Load firmware with no board found: the box says so (it no longer sits on Look again as if that were the answer), and Load says why
assert.ok(app.includes("'No board found. Plug it in, then pick 🔄 Look again'"));
assert.equal((app.match(/\.filter\(\(\[v\], _, all\) => v !== '' \|\| all\.length === 2\)/g) || []).length, 3, 'all three firmware pages keep the no-board line');
assert.match(app, /No board found on this Brain\\'s USB\. Plug it in \(with a cable that carries data\), then pick 🔄 Look again/);
{
  const USB_LOOK = '\0lookAgain', USB_NONE = 'None for now', comNum = v => v;
  const fn = /function usbPortChoices\(ports, cur, win, \{ none = false \} = \{\}\) \{[\s\S]*?\n\}\n/.exec(app)[0];
  const usbPortChoices = new Function('USB_LOOK', 'USB_NONE', 'comNum', fn + 'return usbPortChoices;')(USB_LOOK, USB_NONE, comNum);
  const keep = l => l.filter(([v], _, all) => v !== '' || all.length === 2);
  assert.deepEqual(keep(usbPortChoices([], '', true)).map(x => x[1]), ['No board found. Plug it in, then pick 🔄 Look again', '🔄 Look again']);
  assert.deepEqual(keep(usbPortChoices([{ path: 'COM7' }], '', true)).map(x => x[0]), ['COM7', USB_LOOK]);
}
console.log('usbport4100 ok');
