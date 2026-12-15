// A stepper's other Ports (IN2-IN4, DIR, ENABLE, Home switch) are the same Available Ports dropdown as every Port box (OakBarn
// Brewery, 2026-12-13: "all choose Ports should be the same between Dialogs"); a Port picked in another box of the dialog is not offered.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const st = app.slice(app.indexOf('function stepperFields('), app.indexOf('\n}\n', app.indexOf('function stepperFields(')));
for (const k of ['pin2', 'pin3', 'pin4', 'dirPin', 'enablePin', 'homePin']) assert.match(st, new RegExp(`\\['${k}', '[^']+ Port', 'pinsel', 'digital'`), k);
assert.ok(!/\['(dirPin|enablePin|homePin|pin[234])', '[^']+', 'pin',/.test(st), 'no typed Port box left');
assert.match(app, /const picked = \[\.\.\.\(input\.closest\('dialog'\)\?\.querySelectorAll\('\[data-kind="pin"\]'\)/, 'a Port picked in the dialog is left out');
assert.match(app, /const extra = !dual && key !== 'channel'/, 'a second Port is judged as a pin of its own');
console.log('stepperports ok');
