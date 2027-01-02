import fs from 'node:fs';
// Load firmware (Rule 6.34): the Brain writes the Skynet ESP32 firmware with esptool-js through its USB port, checks every file on the
// board (MD5), resets it, then sets its board kind and WiFi over the same cable. Tested here against a pretend ESP32: its ROM loader,
// the loader's stub, its flash, and then the Skynet firmware answering lines.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { EventEmitter } from 'node:events';
import { firmwareFiles, loadFirmware, wifiLine, NodeSerialPort, FW_CHIPS, fwDir, chipProblem, ESP_HOLD_BOOT, ESP_NO_ANSWER, ESP_ROUNDS, SlowReset } from '../lib/espflash.js';
import { BOARD_INFO } from '../public/boards.js';
import { connChoices } from '../public/links.js';

let esptool;
try { esptool = await import('esptool-js'); } catch { console.log('espflash: esptool-js not installed, loader part skipped'); }

// ---- a pretend ESP32 on a USB port ----
const flash = new Map();                 // address -> bytes written
let mode = 'rom', rtsHigh = false, board = 'esp32', wifiSet = null;
const u32 = (b, o) => b.readUInt32LE(o);
function slip(buf) {
  const o = [0xc0];
  for (const c of buf) { if (c === 0xc0) o.push(0xdb, 0xdc); else if (c === 0xdb) o.push(0xdb, 0xdd); else o.push(c); }
  o.push(0xc0); return Buffer.from(o);
}
class FakePort extends EventEmitter {
  constructor({ path }) { super(); this.path = path; this.isOpen = false; this.inPkt = null; this.text = ''; this.defl = null; }
  open(cb) { this.isOpen = true; setImmediate(() => cb(null)); }
  close(cb) { this.isOpen = false; this.emit('close'); setImmediate(() => cb?.(null)); }
  update(o, cb) { setImmediate(() => cb(null)); }
  drain(cb) { setImmediate(cb); }
  set(o, cb) {
    // EN (RTS) held, then let go: the board restarts; after the stub has written the flash it starts the firmware
    if (o.rts === true) rtsHigh = true;
    else if (o.rts === false && rtsHigh) { rtsHigh = false; if (mode === 'stub') mode = 'app'; }
    setImmediate(() => cb?.(null));
  }
  answer(op, val = 0, data = Buffer.alloc(0)) {
    const status = Buffer.from(mode === 'rom' ? [0, 0, 0, 0] : [0, 0]);
    const body = Buffer.concat([data, status]);
    const h = Buffer.alloc(8); h[0] = 1; h[1] = op; h.writeUInt16LE(body.length, 2); h.writeUInt32LE(val >>> 0, 4);
    this.emit('data', slip(Buffer.concat([h, body])));
  }
  packet(p) {
    const op = p[1], d = p.subarray(8);
    if (op === 0x08) { for (let i = 0; i < 8; i++) this.answer(0x08, mode === 'rom' ? 0x20120707 : 0); return; }
    if (op === 0x0a) {      // READ_REG
      const a = u32(d, 0);
      return this.answer(0x0a, a === 0x40001000 ? 0x00f01d83 : 0);
    }
    if (op === 0x14) { const h = Buffer.alloc(8); h[0] = 1; h[1] = 0x14; h.writeUInt16LE(4, 2); this.emit('data', slip(Buffer.concat([h, Buffer.from([1, 5, 0, 0])]))); return; }   // not on an ESP32 ROM
    if (op === 0x06 && mode === 'rom') { this.answer(0x06); mode = 'stub'; setTimeout(() => this.emit('data', slip(Buffer.from('OHAI'))), 20); return; }
    if (op === 0x10) { this.defl = { at: u32(d, 12), parts: [] }; return this.answer(0x10); }
    if (op === 0x11) { this.defl.parts.push(Buffer.from(d.subarray(16, 16 + u32(d, 0)))); return this.answer(0x11); }
    if (op === 0x12) { flash.set(this.defl.at, zlib.inflateSync(Buffer.concat(this.defl.parts))); return this.answer(0x12); }
    if (op === 0x13) {      // SPI_FLASH_MD5 of what was written there
      const at = u32(d, 0), size = u32(d, 4), b = flash.get(at)?.subarray(0, size) ?? Buffer.alloc(size, 0xff);
      return this.answer(0x13, 0, crypto.createHash('md5').update(b).digest());
    }
    this.answer(op);
  }
  line(l) {
    const say = s => setTimeout(() => this.emit('data', Buffer.from(s + '\r\n')), 5);
    if (l === 'HELLO') say(`HELLO ESP32-ABCD ${firmwareFiles().version}`);
    else if (l.startsWith('CFG BOARD ')) { const b = l.slice(10); if (b !== board) { board = b; say(`BOARD ${b} (restarting to use it)`); } }
    else if (l.startsWith('WIFI ')) { const [, s, pw, ip] = l.split(' '); wifiSet = { ssid: Buffer.from(s, 'hex').toString(), pass: Buffer.from(pw, 'hex').toString(), ip }; say(`WIFI OK ${ip || '192.168.1.77'}`); }
    else if (l === 'NET') say(`NET ${wifiSet ? (wifiSet.ip || '192.168.1.77') + ' WIFI' : 'none'}`);
  }
  write(buf, cb) {
    if (mode === 'app') {
      this.text += Buffer.from(buf).toString('latin1');
      let i; while ((i = this.text.indexOf('\n')) >= 0) { this.line(this.text.slice(0, i).trim()); this.text = this.text.slice(i + 1); }
    } else {
      for (const c of Buffer.from(buf)) {
        if (c === 0xc0) { if (this.inPkt?.length) { const p = Buffer.from(this.inPkt.filter(x => x !== null)); this.inPkt = null; this.packet(p); } else this.inPkt = []; continue; }
        if (!this.inPkt) continue;
        if (this.esc) { this.inPkt.push(c === 0xdc ? 0xc0 : 0xdb); this.esc = false; } else if (c === 0xdb) this.esc = true; else this.inPkt.push(c);
      }
    }
    setImmediate(() => cb?.(null));
  }
}

// the WiFi line: name and password as hex, so spaces and any letter go through
assert.equal(wifiLine('My Net', 'p w', '192.168.1.60'), `WIFI ${Buffer.from('My Net').toString('hex')} ${Buffer.from('p w').toString('hex')} 192.168.1.60`);
assert.equal(wifiLine('a', ''), 'WIFI 61 ');

// the firmware files are there, in their places in the flash
const fw = firmwareFiles();
assert.deepEqual(fw.files.map(f => f.address), [0x1000, 0x8000, 0xe000, 0x10000]);
assert.ok(fw.files[3].data.length > 500000 && fw.files[3].data[0] === 0xe9, 'the app image starts with the ESP image byte');
assert.equal(fw.files[0].data[0], 0xe9, 'and so does the bootloader');

// the Web Serial stand-in
const ns = new NodeSerialPort(FakePort, 'COM9');
await ns.open({ baudRate: 115200 });
assert.ok(ns.readable && ns.writable, 'readable and writable');
await ns.setSignals({ dataTerminalReady: false, requestToSend: false });
await ns.close();

if (esptool) {
  const said = [];
  const r = await loadFirmware({ SerialPort: FakePort, portPath: 'COM9', board: 'esp32evb', wifi: { ssid: 'Brew House', password: 'hops 123', fixed: '192.168.1.61' }, progress: (t) => t && said.push(t), esptool });
  assert.equal(r.chip && typeof r.chip, 'string');
  for (const f of fw.files) assert.ok(flash.get(f.address)?.subarray(0, f.data.length).equals(Buffer.from(f.data)), `the file at 0x${f.address.toString(16)} is on the board`);
  assert.equal(board, "esp32evb", "the board was told it is an Olimex ESP32-EVB");
  assert.deepEqual(wifiSet, { ssid: 'Brew House', pass: 'hops 123', ip: '192.168.1.61' }, 'and its WiFi, with the fixed address');
  assert.equal(r.net, '192.168.1.61'); assert.equal(r.via, 'wifi'); assert.match(r.wifi, /^WIFI OK/);
  assert.match(r.hello, /^ESP32-ABCD esp32-/);
  assert.ok(said.some(t => /Writing the Skynet firmware/.test(t)));
  assert.ok(!said.some(t => /hops 123|686f707320313233/.test(t)), 'the WiFi password is never shown');
}

// the Olimex ESP32-EVB board: relays by name, Ethernet pins never offered, Ethernet built in
const evb = BOARD_INFO.esp32evb;
assert.equal(evb.label('32'), 'Relay 1 (GPIO\u00a032)'); assert.equal(evb.label('33'), 'Relay 2 (GPIO\u00a033)');
for (const p of ['0', '18', '19', '21', '22', '23', '25', '26', '27', '1', '3']) assert.ok(!evb.pins.includes(p), `GPIO${p} is not offered on the EVB`);
assert.ok(connChoices('esp32evb').some(([c, l]) => c === 'ethernet' && /built in/.test(l)));
assert.ok(BOARD_INFO.esp32.skynetFw && evb.skynetFw);
// the newer chips (S2, S3, C3, C6): each its own files, the bootloader where that chip starts (0x1000 on the ESP32 and S2, 0 on the rest)
for (const [b, want] of [['esp32', 0x1000], ['esp32s2', 0x1000], ['esp32s3', 0], ['esp32c3', 0], ['esp32c6', 0]]) {
  const f = firmwareFiles(fwDir(b));
  assert.equal(f.files.length, 4, `${b}: four files`);
  assert.equal(f.files[0].address, want, `${b}: bootloader address`);
  assert.deepEqual(f.files.slice(1).map(x => x.address), [0x8000, 0xe000, 0x10000]);
  assert.ok(f.files.every(x => x.data.length > 0) && f.files[3].data.length > 500000, `${b}: the program is there`);
  // the program's image header names the chip (byte 12-13: chip id 0 ESP32, 2 S2, 9 S3, 5 C3, 13 C6)
  assert.equal(f.files[3].data[12] | (f.files[3].data[13] << 8), { esp32: 0, esp32s2: 2, esp32s3: 9, esp32c3: 5, esp32c6: 13 }[b], `${b}: built for that chip`);
  assert.ok(BOARD_INFO[b].skynetFw, `${b}: in the Board list with the Skynet firmware`);
}
assert.equal(fwDir('esp32evb'), fwDir('esp32'), 'the EVB uses the ESP32 files');
// the chip check: right chip, wrong Board (says which to pick), the H2 (refused with why), something else
assert.equal(chipProblem('esp32s3', 'ESP32-S3'), '');
assert.equal(chipProblem('esp32evb', 'ESP32'), '');
assert.match(chipProblem('esp32', 'ESP32-C3'), /Pick ESP32-C3 in Board/);
assert.match(chipProblem('esp32c6', 'ESP32-H2'), /no WiFi.*Bluetooth LE, Zigbee and Thread/);
assert.match(chipProblem('esp32', 'ESP32-P4'), /is for the ESP32, ESP32-S2, ESP32-S3, ESP32-C3 and ESP32-C6/);
assert.ok(!('esp32h2' in FW_CHIPS) && !BOARD_INFO.esp32h2, 'no ESP32-H2 Board');
// nothing is written when the chip is not the Board picked
{
  let wrote = false;
  const fake = { Transport: class { constructor() {} async disconnect() {} async setDTR() {} async setRTS() {} },
    ESPLoader: class { constructor() { this.chip = { CHIP_NAME: 'ESP32-H2' }; } async main() { return 'ESP32-H2 (revision v0.1)'; } async writeFlash() { wrote = true; } } };
  await assert.rejects(loadFirmware({ SerialPort: FakePort, portPath: 'COM9', board: 'esp32c6', esptool: fake }), /no WiFi/);
  assert.ok(!wrote, 'an H2 gets nothing written');
}
// the newer boards' Ports: never USB, UART0 or flash pins; analog only on ADC1
const never = { esp32s2: ['19', '20', '43', '44', '26', '32', '45'], esp32s3: ['19', '20', '43', '44', '26', '33', '37', '45'], esp32c3: ['18', '19', '20', '21', '11', '12', '17'], esp32c6: ['12', '13', '16', '17', '24', '30'] };
for (const [b, l] of Object.entries(never)) for (const p of l) assert.ok(!BOARD_INFO[b].pins.includes(p), `${b}: GPIO${p} never offered`);
assert.deepEqual(Object.values(BOARD_INFO.esp32c3.aGpio), [0, 1, 2, 3, 4], 'C3 analog: ADC1 only (GPIO5 is ADC2)');
for (const b of Object.keys(never)) assert.ok(!connChoices(b).some(([c]) => c === 'ethernet'), `${b}: no Ethernet choice`);
// ---- getting into the loading mode (2027-01-02: Fritz's ESP32 on a CP2102 said "Failed to connect with the device" after 4 s) ----
// DTR and RTS always go together: serialport's set() turns any line it is not given back ON
{
  const sets = [];
  class RecPort extends FakePort { set(o, cb) { sets.push({ ...o }); setImmediate(() => cb?.(null)); } }
  const p = new NodeSerialPort(RecPort, 'COM7');
  await p.open({ baudRate: 115200 });
  await p.setSignals({ dataTerminalReady: false, requestToSend: true });
  await p.setSignals({ requestToSend: false });        // esptool-js's setRTS(false): DTR must stay off
  await p.setSignals({ dataTerminalReady: true });     // its setDTR(true): RTS (EN) must stay off, or the board is held in reset
  assert.deepEqual(sets, [{ dtr: false, rts: true, brk: false }, { dtr: false, rts: false, brk: false }, { dtr: true, rts: false, brk: false }]);
  await p.close();
  // the slower reset: EN held, BOOT down before EN is let go, then BOOT let go
  const seq = []; await new SlowReset({ setSignals: async (d, r) => seq.push([d, r]) }, 5).reset();
  assert.deepEqual(seq, [[false, true], [true, true], [true, false], [false, false]]);
}
// the rounds: esptool-js's resets, a slower reset, then no reset for 20 s while BOOT is held; the last one asks for BOOT plainly
assert.equal(ESP_ROUNDS.length, 3);
assert.deepEqual(ESP_ROUNDS.map(r => r.mode), ['default_reset', 'default_reset', 'no_reset']);
assert.ok(ESP_ROUNDS[1].slow?.length && ESP_ROUNDS[2].holdMs >= 15000);
assert.equal(ESP_ROUNDS[2].words, ESP_HOLD_BOOT);
assert.match(ESP_HOLD_BOOT, /Hold the BOOT button/);
assert.match(ESP_NO_ANSWER, /Hold its BOOT button down, press ⚡ Load again/);
if (esptool) {
  // a board whose auto-reset never works: it answers only once BOOT is held, which the person does when asked
  let held = false;
  class StubbornPort extends FakePort { packet(p) { if (p[1] === 0x08 && !held) return; super.packet(p); } }
  const quick = [{ words: 'Connecting to the board', mode: 'default_reset' }, { words: 'slower', mode: 'default_reset', slow: [20] }, { words: ESP_HOLD_BOOT, mode: 'no_reset', holdMs: 15000 }];
  mode = 'rom'; flash.clear(); wifiSet = null;
  const said = [];
  const r = await loadFirmware({ SerialPort: StubbornPort, portPath: 'COM7', board: 'esp32', progress: t => { if (t) { said.push(t); if (t === ESP_HOLD_BOOT) setTimeout(() => { held = true; }, 300); } }, esptool, rounds: quick });
  assert.ok(said.includes(ESP_HOLD_BOOT), 'it asked for the BOOT button');
  assert.ok(said.indexOf('Connecting to the board') < said.indexOf(ESP_HOLD_BOOT));
  for (const f of fw.files) assert.ok(flash.get(f.address)?.subarray(0, f.data.length).equals(Buffer.from(f.data)), `held BOOT: the file at 0x${f.address.toString(16)} is on the board`);
  assert.match(r.hello, /^ESP32-ABCD esp32-/);
  // a board that never answers: the plain words, with the BOOT button in them
  held = false; mode = 'rom';
  // written, but the board never answers afterwards (BOOT still held when it restarted): said plainly, no 20 s wait for an address
  held = true; mode = 'rom';
  class SilentPort extends StubbornPort { line() { } }
  const t0 = Date.now();
  const q = await loadFirmware({ SerialPort: SilentPort, portPath: 'COM7', board: 'esp32', wifi: { ssid: 'Brew House', password: 'x' }, esptool, rounds: quick.slice(0, 1) });
  assert.equal(q.noAnswer, true); assert.equal(q.hello, ''); assert.equal(q.net, '');
  assert.ok(Date.now() - t0 < 25000, 'no long wait for WiFi or an address from a board that is not running');
  held = false; mode = 'rom';
  await assert.rejects(loadFirmware({ SerialPort: StubbornPort, portPath: 'COM7', board: 'esp32', esptool, rounds: [{ words: 'Connecting to the board', mode: 'default_reset' }] }), e => e.message === ESP_NO_ANSWER);
}
const appJs = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(appJs, /r\.noAnswer \? \[h\('p', \{ class: 'bad fwNoAnswer' \}, `⚠ The Skynet firmware \$\{r\.version\} is written and checked, but the board has not answered yet\. Let go of the BOOT button, then press the EN \(or RST\) button on the board once, or unplug its USB cable and plug it back in/);
assert.match(appJs, /\.\.\.\(r\.noAnswer \? \[\] : \[h\('p', \{\}, r\.net \?/, 'no "No network" line for a board that is not running');
assert.match(appJs, /Hold the BOOT button on the board down now/, 'the big red BOOT ask while it waits');
console.log('espflash ok');
