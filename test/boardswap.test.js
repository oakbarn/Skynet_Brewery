// A Mega 2560 and a Grand Central M4 may take each other's place, with a list and a big caveat (OakBarn Brewery, 2027-01-01: "switch to a
// Grand Central for a Mega has little issues except for peripherals that are limited to 3.3 V", "The change of a Grand Central for a Mega
// has more issues, the Pins and possibility of rewiring and ensure any inputs are 3.3 V", "And that if any are not, it will toast the board").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SWAP_BOARDS, canSwap, swapCheck, SWAP_TICK } from '../public/boardswap.js';
import { fwUseRows } from '../public/fwpick.js';

assert.ok(canSwap('mega', 'grandCentral') && canSwap('grandCentral', 'mega') && canSwap('esp32', 'esp32'));
assert.ok(!canSwap('esp32', 'mega') && !canSwap('mega', 'uno'), 'only the Mega and the Grand Central');
const els = [
  { name: 'Pump', type: 'digitalOut', device: 'V', channel: '22' },
  { name: 'Flow', type: 'flowMeter', device: 'V', channel: '20' },
  { name: 'Heat', type: 'pwmOut', device: 'V', channel: '10' },
  { name: 'Level', type: 'analogIn', device: 'V', channel: 'A3' },
  { name: 'Flow2', type: 'flowMeter', device: 'V', channel: '6' },
  { name: 'Light', type: 'digitalOut', device: 'V', channel: '1' },
  { name: 'Burner', type: 'pwmOut', device: 'V', channel: '30' },
  { name: 'Elsewhere', type: 'digitalIn', device: 'Other', channel: '5' },
];
// a Grand Central in place of a Mega: the 3.3 V caveat in red, a Tick Box, every input and output listed
const g = swapCheck({ from: 'mega', to: 'grandCentral', device: 'V', elements: els });
assert.equal(g.head, 'An Adafruit Grand Central M4 in place of an Arduino Mega 2560');
assert.equal(g.caveat, 'Make sure that every input is 3.3 V. If any are not, it will toast the board. Pins may differ, and some rewiring may be needed.');
assert.equal(g.red, true); assert.equal(g.tick, SWAP_TICK);
const row = n => g.issues.find(x => x.name === n);
assert.match(row('Flow').why, /Can't count pulses on D20/); assert.match(row('Flow').why, /An input: make sure it is 3\.3 V/);
assert.match(row('Heat').why, /D10 has no PWM on an Adafruit Grand Central M4/);
assert.match(row('Heat').why, /check the maker's papers that it works with a 3\.3 V signal/);
assert.equal(row('Level').port, 'A3', 'an analog Port keeps its A-name');
assert.match(row('Pump').why, /3\.3 V signal/, 'every output: the maker\'s papers, no more advice');
assert.equal(row('Flow2').why, 'An input: make sure it is 3.3 V', 'D6 counts on a Grand Central');
assert.ok(!g.issues.some(x => x.name === 'Elsewhere'), 'only this Interface');
assert.ok(g.always.some(t => /calibrate every analog Device on it again/.test(t)));
assert.ok(g.always.some(t => /A0 is 54 on a Mega, 67 on a Grand Central/.test(t)));
// a Mega in place of a Grand Central: the 5 V caveat, a plain OK, only what must move
const m = swapCheck({ from: 'grandCentral', to: 'mega', device: 'V', elements: els });
assert.equal(m.caveat, 'The Arduino Mega 2560 puts out 5 V. Anything on it that is limited to 3.3 V must not be used with an Arduino Mega 2560.');
assert.equal(m.red, false); assert.equal(m.tick, '');
assert.deepEqual(m.issues.map(x => [x.name, x.port]), [['Flow2', 'D6'], ['Light', 'D1'], ['Burner', 'D30']]);
assert.match(m.issues.find(x => x.name === 'Burner').why, /or use Pseudo PWM/);
assert.match(m.issues.find(x => x.name === 'Light').why, /USB line/);
assert.equal(swapCheck({ from: 'grandCentral', to: 'mega', device: 'V', elements: [els[0]] }).issues.length, 0, 'a plain output on D22: nothing to move');
// the Which Interface list offers the other board, named
const u = fwUseRows({ devices: [{ id: 'VGC', name: 'Valves', board: 'grandCentral', connection: 'serial', port: 'COM4' }, { id: 'E', name: 'Ferm', board: 'esp32' }],
  board: 'mega', also: SWAP_BOARDS.mega, boardName: b => ({ grandCentral: 'Adafruit Grand Central M4' })[b], links: { serial: 'USB' } });
assert.deepEqual(u.rows.map(r => r.label), ['VGC Valves (now Adafruit Grand Central M4): USB COM4, 0 Devices, firmware not known yet']);
assert.equal(u.rows[0].board, 'grandCentral');
// the page: the check before ⚙ Change, OK waits for the tick, the new board filled in, the Help page in both languages
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(/if \(row && row\.board !== w\.board && !await swapDialog\(swapCheck\(/.test(app));
assert.ok(app.includes("const ok = h('button', { type: 'button', class: 'big primary', disabled: !!box,"), 'OK waits for the 3.3 V tick');
assert.ok(app.includes("if (box) box.onchange = () => { ok.disabled = !box.checked; };"));
assert.ok(app.includes("fill: { board: w.board, connection: via, ...where }"));
assert.ok(/h\('label', \{ class: 'tickLbl' \}, box, ' ' \+ c\.tick\)/.test(app), 'the Tick Box before its words, one space');
for (const f of ['../help/276-mega-grand-central-swap.md', '../help/fr/276-mega-grand-central-swap.md']) {
  const t = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.ok(/toast the board|grillera la carte/.test(t), f);
}
console.log('boardswap: all tests passed');
