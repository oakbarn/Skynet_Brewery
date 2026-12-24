// Rule 6.60 (OakBarn Brewery, 2026-12-24): a classic ESP32's start-up pins GPIO 0, 2, 5, 12 and 15 stay offered, tagged "start-up pin ⚠",
// and picking one in any Port list opens one RED pop-up with that pin's words, then Use anyway / Cancel.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOARD_INFO, START_PIN_WARN, START_PIN_SAFETY, startPinOf } from '../public/boards.js';
import { pinLabel } from '../public/naming.js';

for (const p of ['0', '2', '5', '12', '15']) {
  assert.ok(BOARD_INFO.esp32.pins.includes(p), `GPIO ${p} still offered`);
  const l = pinLabel(p, 'esp32');
  assert.match(l, /^GPIO\u00a0\d+ .*start-up pin ⚠/, l);
  assert.equal(startPinOf(l), p, `GPIO ${p}: the pop-up knows it`);
}
for (const p of ['2', '5', '12', '15']) assert.equal(startPinOf(pinLabel(p, 'esp32evb')), p, `EVB GPIO ${p}`);
for (const p of ['4', '13', '25', '32']) assert.equal(startPinOf(pinLabel(p, 'esp32')), null, `GPIO ${p}: no pop-up`);
for (const [b, p] of [['esp8266', '0'], ['esp8266', '15'], ['esp32s3', '0'], ['pi', '2'], ['mega', '12']]) assert.equal(startPinOf(pinLabel(p, b)), null, `${b} ${p}: not a classic ESP32`);
assert.match(START_PIN_WARN[12], /will not start/); assert.match(START_PIN_WARN[0], /waits for firmware/); assert.match(START_PIN_WARN[2], /loading firmware by USB/);
assert.equal(START_PIN_WARN[5], START_PIN_WARN[15]); assert.match(START_PIN_WARN[5], /heater, gas valve or pump/);
assert.match(START_PIN_SAFETY, /You are responsible for the safety of your brewery/);
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /document\.addEventListener\('change', startPinGate, true\)/, 'every Port list, caught before its own handler');
assert.match(app, /setupPop\('red', `GPIO\\u00a0\$\{n\} is a start-up pin of the ESP32`/);
assert.match(app, /else s\.value = prev/, 'Cancel puts the list back');
const rules = fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
assert.match(rules, /^6\.60 \*\*A classic ESP32's start-up pins ask first, on a RED pop-up\*\*/m);
for (const f of ['help/206-skynet-boards.md', 'help/fr/206-skynet-boards.md']) assert.match(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /start-up pin ⚠/, f);
console.log('startpins ok');
