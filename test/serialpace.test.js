// Lines to a USB-serial board are never lost silently (Rule 6.54, 2027-01-01): Fritz's first live Mega said
// "ERR unknown command: DPING" because the ~60 lines sent after a connect overran the Mega's 64-byte receive buffer while it wrote
// its EEPROM, so the rest of one line ran into the next PING. The Brain now paces its lines, and checks with SYNC that all arrived.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SerialDevice, SERIAL_GAP_MS, countOut, syncLost, LOST_TRIES } from '../lib/hardware.js';
import { explainLine } from '../public/boardtalk.js';

// ---- a Mega model: bytes arrive at 115200 baud into a ring buffer; the loop takes one byte at a time when it is free, and a line
// can keep it busy (EEPROM writes for a new output pin or Invert: 3.3 ms a byte), and every 2 s it reads its 1-Wire probes
function megaRun(sendTimes, lines, { buf = 64, probes = 4, probeAt = 5 } = {}) {
  const BYTE_MS = 10 / 115.2;                      // 10 bits a byte at 115200 baud
  const arrive = [];                               // [time, char]
  let wire = 0;
  lines.forEach((l, i) => { wire = Math.max(wire, sendTimes[i]); for (const c of l + '\n') { wire += BYTE_MS; arrive.push([wire, c]); } });
  const ring = []; let lost = 0, free = 0, k = 0, line = '', got = [], probeDone = false;
  const cost = l => (/^CFG INV /.test(l) ? 3.3 : 0) + (/^DO /.test(l) ? 6.6 : 0) + 0.2;
  const end = arrive.at(-1)[0] + 2000;
  for (let t = 0; t < end; t += 0.01) {
    while (k < arrive.length && arrive[k][0] <= t) { if (ring.length < buf) ring.push(arrive[k][1]); else lost++; k++; }
    if (t < free) continue;
    if (!probeDone && t >= probeAt) { probeDone = true; free = t + probes * 11; continue; }   // reading the probes: about 11 ms each
    if (!ring.length) { if (k >= arrive.length) break; continue; }
    const c = ring.shift();
    if (c === '\n') { got.push(line); free = t + cost(line); line = ''; } else line += c;
  }
  return { lost, got };
}
const burst = [];
for (let p = 22; p < 49; p++) burst.push(`CFG INV ${p} 0`);
for (let p = 22; p < 49; p++) burst.push(`DO ${p} 0`);
burst.push('PING');

// all at once (the old way): the model loses bytes and lines run together, as on Fritz's Mega
const old = megaRun(burst.map(() => 0), burst);
assert.ok(old.lost > 0, 'the model shows the loss when every line is written at once');
assert.notDeepEqual(old.got, burst);
const glued = megaRun(burst.map(() => 0), burst, { probes: 0 }).got;     // even with no probes read in the middle
assert.ok(glued.some(l => !burst.includes(l)), 'two lines ran together (like DPING)');
// paced: nothing lost, even with the old 64-byte buffer and four probes read in the middle of the burst
const paced = megaRun(burst.map((_, i) => i * SERIAL_GAP_MS), burst);
assert.equal(paced.lost, 0, 'paced lines: nothing lost');
assert.deepEqual(paced.got, burst);
// the new Mega firmware's 256-byte buffer gives room for a longer stall (8 probes) as well
assert.equal(megaRun(burst.map((_, i) => i * SERIAL_GAP_MS), burst, { buf: 256, probes: 8 }).lost, 0);

// ---- the real SerialDevice writes one line at a time, SERIAL_GAP_MS apart, in order, and counts them for SYNC
{
  const d = new SerialDevice({ name: 'BM', port: 'COM3' });
  const out = [];
  d.conn = { isOpen: true, write: s => out.push([performance.now(), s]) };
  for (const l of ['CFG WD 10 S', 'DO 22 0', 'DO 23 0', 'SYNC 1', 'PING']) d.send(l);
  assert.equal(out.length, 1, 'only the first line goes out at once');
  await new Promise(r => setTimeout(r, SERIAL_GAP_MS * 8));
  assert.deepEqual(out.map(x => x[1]), ['CFG WD 10 S\n', 'DO 22 0\n', 'DO 23 0\n', 'SYNC 1\n', 'PING\n']);
  for (let i = 1; i < out.length; i++) assert.ok(out[i][0] - out[i - 1][0] >= SERIAL_GAP_MS - 2, `gap ${i}`);
  assert.equal(syncLost(d, 1, 3), 0, 'three lines went before SYNC 1 and the board got three');
  assert.equal(syncLost(d, 1, 3), null, 'answered once only');
  assert.equal(d.linesOut, 1, 'PING counts toward the next SYNC');
  d.send('DO 24 1'); d._ended();
  assert.equal(d.queue.length, 0, 'a closed port drops what was waiting');
}
// SYNC arithmetic: short answers name the lost lines
{
  const d = {};
  ['A', 'B', 'C', 'D'].forEach(l => countOut(d, l)); countOut(d, 'SYNC 7');
  assert.equal(syncLost(d, 7, 2), 2);
  assert.equal(syncLost(d, 8, 0), null, 'a SYNC never sent');
  assert.ok(LOST_TRIES >= 2);
}
// ---- the Brain side: SYNC after every setting burst and every 30 s, a broken line on older firmware resends, a SYNC answer checked
const hw = fs.readFileSync(new URL('../lib/hardware.js', import.meta.url), 'utf8');
assert.match(hw, /this\._holdSend\(dev, true\);\n(\s*if \(keepOk\(dev\.hello\)\)[^\n]*\n)?\s*this\._sync\(dev\);/, 'SYNC follows the settings sent after a connect (CFG KEEP, when the firmware has it, is the last setting)');
assert.match(hw, /SYNC_EVERY_MS\) this\._sync\(d\)/);
assert.match(hw, /case 'SYNC':/);
assert.match(hw, /ERR unknown command: SYNC\\b\/\.test\(line\)\) \{ dev\.noSync = true/, 'older firmware: SYNC is not shown as an error');
assert.match(hw, /ERR unknown command:\/\.test\(line\) && dev instanceof SerialDevice/, 'a broken line on older firmware sends everything again');
// ---- the firmware: SYNC on every Skynet board program, a bigger USB receive buffer, and new version numbers
const sb = fs.readFileSync(new URL('../firmware/Skynet_Board/Skynet_Board.cpp', import.meta.url), 'utf8');
const e32 = fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8');
for (const [name, src] of [['Skynet_Board', sb], ['ESP32_Skynet', e32]]) {
  assert.match(src, /cmd\.startsWith\("SYNC "\)/, `${name} answers SYNC`);
  assert.match(src, /lines\+\+; linesNow = &lines;/, `${name} counts each line`);
}
assert.match(sb, /Serial\.setRxBufferSize\(1024\)/, 'ESP8266: 1 KB receive buffer');
assert.match(e32, /Serial\.setRxBufferSize\(1024\);[^\n]*\n#if CONFIG_IDF_TARGET_ESP32\n/, 'ESP32: 1 KB receive buffer before Serial.begin');
// SYNC came with mega/gc/esp8266/m0-1.2 and esp32-1.5: the firmware is that version or later
const atLeast = (src, pre, maj, min) => { const m = new RegExp(`"${pre}-(\\d+)\\.(\\d+)"`).exec(src); return !!m && (+m[1] > maj || (+m[1] === maj && +m[2] >= min)); };
for (const v of ['mega', 'gc', 'esp8266', 'm0']) assert.ok(atLeast(sb, v, 1, 2), v + '-1.2 or later');
assert.ok(atLeast(e32, 'esp32', 1, 5), 'esp32-1.5 or later');
const wf = fs.readFileSync(new URL('../.github/workflows/board-firmware.yml', import.meta.url), 'utf8');
assert.match(wf, /\[ "\$DIR" = mega \] && EXTRA=\(--build-property "compiler\.cpp\.extra_flags=-DSERIAL_RX_BUFFER_SIZE=256"\)/, 'Mega: 256-byte receive buffer');
// Board Talk has plain words for it
assert.match(explainLine('SYNC 3', 'out'), /Lost-line check/);
assert.match(explainLine('SYNC 3 57', 'in'), /57 lines/);
console.log('serialpace: all tests passed');
