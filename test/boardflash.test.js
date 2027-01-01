// The Skynet board firmware loaders (Rule 6.54): the Mega's STK500v2 bootloader and the Grand Central / Feather M0's SAM-BA bootloader,
// each tested against a pretend board with its own flash, then the dispatcher (lib/boardflash.js), the firmware files, the Brain lines
// for scales and the ADS1115, the Grand Central's analog numbers, and the untested-hardware words.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import { hexToBin, frame, unframe, writeMega, backupMega, MEGA } from '../lib/avrflash.js';
import { crc16, writeSam, backupSam, SAM } from '../lib/samflash.js';
import { loadBoard, backupBoard, restoreBoard, LOADABLE, canLoad, boardFiles, versionOf, BOARD_FW, NO_WIFI, untested } from '../lib/boardflash.js';
import { SWITCH_READY, runsSkynet } from '../lib/fwswitch.js';
import { BOARD_INFO, fwUntestedWords } from '../public/boards.js';
import { analogIndex } from '../lib/sensors.js';
import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';

// ---- Intel HEX ----
const hexLine = (addr, type, data) => {
  const b = [data.length, addr >> 8, addr & 0xff, type, ...data];
  return ':' + Buffer.from([...b, (-b.reduce((t, x) => t + x, 0)) & 0xff]).toString('hex').toUpperCase();
};
{
  const hex = [hexLine(0, 0, [1, 2, 3, 4]), hexLine(0x100, 0, [5]), hexLine(0, 1, [])].join('\n');
  const b = hexToBin(hex);
  assert.equal(b.length, 512, 'rounded up to whole 256-byte pages');
  assert.deepEqual([...b.subarray(0, 5)], [1, 2, 3, 4, 0xff]);
  assert.equal(b[0x100], 5);
  // an extended address (type 2 / 4) moves the base
  const ext = [hexLine(0, 4, [0, 1]), hexLine(0x10, 0, [9]), hexLine(0, 1, [])].join('\n');
  assert.equal(hexToBin(ext)[0x10010], 9);
  assert.throws(() => hexToBin(':10000000FF'), /broken|check/, 'a short line is refused');
  assert.throws(() => hexToBin(hexLine(0, 0, [1]).slice(0, -2) + '00'), /check/, 'a bad check byte is refused');
  // over the bootloader (the top 8 KB) is refused
  assert.throws(() => hexToBin([hexLine(0, 4, [0, 3]), hexLine(0xe000, 0, [1]), hexLine(0, 1, [])].join('\n')), /bootloader/);
}

// ---- STK500v2 frames ----
{
  const m = frame(7, [1, 2, 3]);
  assert.deepEqual([...m.subarray(0, 5)], [0x1b, 7, 0, 3, 0x0e]);
  assert.equal(m.reduce((x, y) => x ^ y, 0), 0, 'the last byte makes the XOR zero');
  const { bodies, rest } = unframe(Buffer.concat([Buffer.from([0x55]), m, frame(8, [9]).subarray(0, 4)]));
  assert.equal(bodies.length, 1); assert.equal(bodies[0].seq, 7); assert.deepEqual([...bodies[0].body], [1, 2, 3]);
  assert.equal(rest.length, 4, 'a half answer waits for the rest');
}

// ---- a pretend Mega 2560 with its STK500v2 bootloader ----
class FakeMega extends EventEmitter {
  static flash = Buffer.alloc(MEGA.flash, 0xff); static sig = [0x1e, 0x98, 0x01]; static resets = 0; static deaf = false;
  constructor(o) { super(); this.path = o.path; this.isOpen = false; this.buf = Buffer.alloc(0); this.addr = 0; this.boot = false; }
  open(cb) { this.isOpen = true; cb(); }
  close(cb) { this.isOpen = false; cb?.(); }
  set(o, cb) { if (o.dtr) { FakeMega.resets++; this.boot = true; } cb?.(); }
  write(m) {
    this.buf = Buffer.concat([this.buf, Buffer.from(m)]);
    const { bodies, rest } = unframe(this.buf); this.buf = rest;
    for (const { seq, body } of bodies) { const a = this.answer(body); if (a) setImmediate(() => this.emit('data', frame(seq, a))); }
  }
  answer(b) {
    if (!this.boot || FakeMega.deaf) return null;
    const F = FakeMega.flash;
    switch (b[0]) {
      case 0x01: return [0x01, 0, 8, ...Buffer.from('AVRISP_2')];
      case 0x10: case 0x11: return [b[0], 0];
      case 0x1b: return [0x1b, 0, FakeMega.sig[b[4]], 0];
      case 0x06: this.addr = (((b[1] & 0x7f) << 24) | (b[2] << 16) | (b[3] << 8) | b[4]) * 2; return [0x06, 0];
      case 0x13: { const n = (b[1] << 8) | b[2]; Buffer.from(b.subarray(10, 10 + n)).copy(F, this.addr); return [0x13, 0]; }
      case 0x14: { const n = (b[1] << 8) | b[2]; return [0x14, 0, ...F.subarray(this.addr, this.addr + n), 0]; }
      default: return [b[0], 0xc0];
    }
  }
}
{
  const hex = fs.readFileSync(new URL('../firmware/Skynet_Board/bin/mega/Skynet_Board.hex', import.meta.url), 'latin1');
  const bin = hexToBin(hex), seen = [];
  const r = await writeMega({ SerialPort: FakeMega, portPath: '/dev/ttyACM0', hex, progress: (t, p) => seen.push([t, p]) });
  assert.equal(r.pages, bin.length / 256);
  assert.ok(FakeMega.flash.subarray(0, bin.length).equals(Buffer.from(bin)), 'the Mega holds the firmware');
  assert.ok(seen.some(([t]) => /Found an Arduino Mega 2560/.test(t ?? '')));
  assert.ok(FakeMega.resets >= 1, 'DTR moved: the Mega restarted into its bootloader');
  // the backup reads 248 KB (not the bootloader) and gives its md5
  const b = await backupMega({ SerialPort: FakeMega, portPath: '/dev/ttyACM0' });
  assert.equal(b.size, 248 * 1024); assert.equal(b.chip, 'ATmega2560'); assert.match(b.md5, /^[0-9a-f]{32}$/);
  assert.ok(b.data.subarray(0, bin.length).equals(Buffer.from(bin)));
  // another chip: refused with its signature, nothing written
  FakeMega.sig = [0x1e, 0x95, 0x0f];
  await assert.rejects(writeMega({ SerialPort: FakeMega, portPath: 'x', hex }), /not an Arduino Mega 2560 \(its chip says 1e 95 0f\)/);
  FakeMega.sig = [0x1e, 0x98, 0x01];
  // a board that never answers: the reason names the cable, the Port and other programs
  FakeMega.deaf = true;
  await assert.rejects(writeMega({ SerialPort: FakeMega, portPath: 'x', hex }), /did not answer\. Check the USB cable/);
  FakeMega.deaf = false;
}
// going back (Rule 6.52): an old program on the Mega is backed up, the Skynet firmware written, then the backup put back: every byte as before
{
  const hex = fs.readFileSync(new URL('../firmware/Skynet_Board/bin/mega/Skynet_Board.hex', import.meta.url), 'latin1');
  for (let i = 0; i < MEGA.flash - MEGA.boot; i++) FakeMega.flash[i] = (i * 7 + 3) & 0xff;      // the old program fills the memory
  const old = Buffer.from(FakeMega.flash.subarray(0, MEGA.flash - MEGA.boot)), boot = Buffer.from(FakeMega.flash.subarray(MEGA.flash - MEGA.boot));
  const b = await backupMega({ SerialPort: FakeMega, portPath: 'x' });
  await writeMega({ SerialPort: FakeMega, portPath: 'x', hex });
  assert.ok(!FakeMega.flash.subarray(0, old.length).equals(old));
  const r = await restoreBoard({ board: 'mega', SerialPort: FakeMega, portPath: 'COM3', data: b.data });
  assert.equal(r.port, 'COM3');
  assert.ok(FakeMega.flash.subarray(0, old.length).equals(old), 'the old program is back, byte for byte');
  assert.ok(FakeMega.flash.subarray(MEGA.flash - MEGA.boot).equals(boot), 'the bootloader is never touched');
  await assert.rejects(writeMega({ SerialPort: FakeMega, portPath: 'x', bin: Buffer.alloc(300) }), /does not fit a Mega/);
}

// ---- SAM-BA ----
assert.equal(crc16(Buffer.from('123456789')), 0x31c3, 'CRC16 XMODEM check value');
class FakeSam extends EventEmitter {
  static flash = Buffer.alloc(1024 * 1024, 0xff); static ram = Buffer.alloc(0x40000); static restarted = 0; static badCrc = false; static nSeen = 0;
  constructor(o) { super(); this.path = o.path; this.isOpen = false; this.cmd = ''; this.need = 0; this.at = 0; }
  open(cb) { this.isOpen = true; cb(); }
  close(cb) { this.isOpen = false; cb?.(); }
  drain(cb) { cb(); }
  set(o, cb) { cb?.(); }
  say(t) { setImmediate(() => this.emit('data', Buffer.from(t, 'latin1'))); }
  write(d, cb) {
    let b = Buffer.from(d);
    while (b.length) {
      if (this.need) { const n = Math.min(this.need, b.length); b.copy(FakeSam.ram, this.at - 0x20000000); this.at += n; this.need -= n; b = b.subarray(n); continue; }
      const c = String.fromCharCode(b[0]); b = b.subarray(1);
      if (c !== '#') { this.cmd += c; continue; }
      this.run(this.cmd); this.cmd = '';
    }
    cb?.();
  }
  run(c) {
    const [a, n] = c.slice(1).split(',').map(x => parseInt(x, 16)), F = FakeSam.flash;
    switch (c[0]) {
      case 'N': FakeSam.nSeen++; return undefined;      // like Adafruit's UF2 bootloader (uf2-samdx1, USE_CDC_TERMINAL 0): N# has no answer
      case 'V': return this.say('v1.1 [Arduino:XYZ] Jun 10 2020 15:30:00\n\r\0');      // its fullVersion, NUL included
      case 'S': this.at = a; this.need = n; return undefined;
      case 'X': F.fill(0xff, a); return this.say('X\n\r');
      case 'Y': if (n === 0) this.src = a; else FakeSam.ram.copy(F, a, this.src - 0x20000000, this.src - 0x20000000 + n); return this.say('Y\n\r');
      case 'R': return setImmediate(() => this.emit('data', Buffer.from(F.subarray(a, a + n))));
      case 'Z': return this.say(`Z${(crc16(F.subarray(a, a + n)) ^ (FakeSam.badCrc ? 1 : 0)).toString(16).toUpperCase().padStart(8, '0')}#\n\r`);
      case 'W': FakeSam.restarted++; return undefined;
      default: return undefined;
    }
  }
}
{
  const bin = fs.readFileSync(new URL('../firmware/Skynet_Board/bin/grandcentral/Skynet_Board.bin', import.meta.url));
  const touched = [];
  const touch = async (SP, p) => { touched.push(p); return '/dev/ttyACM9'; };     // the bootloader came back on another Port
  const r = await writeSam({ SerialPort: FakeSam, portPath: '/dev/ttyACM1', board: 'grandCentral', bin, touch });
  assert.deepEqual(touched, ['/dev/ttyACM1']); assert.equal(r.bootPort, '/dev/ttyACM9');
  assert.ok(FakeSam.flash.subarray(0x4000, 0x4000 + bin.length).equals(bin), 'written from 0x4000, above the bootloader');
  assert.ok(FakeSam.flash.subarray(0, 0x4000).every(x => x === 0xff), 'the bootloader area is never written');
  assert.equal(FakeSam.restarted, 1, 'the board is restarted at the end');
  // the Grand Central's program starts with its stack (RAM) and its start address (above 0x4000)
  assert.equal(bin.readUInt32LE(0) >>> 24, 0x20); assert.ok(bin.readUInt32LE(4) > 0x4000 && bin.readUInt32LE(4) < 0x100000);
  const b = await backupSam({ SerialPort: FakeSam, portPath: '/dev/ttyACM1', board: 'grandCentral', touch });
  assert.equal(b.size, 1024 * 1024 - 0x4000); assert.equal(b.start, 0x4000); assert.match(b.bootloader, /^v1\.1 \[Arduino:XYZ\]/); assert.ok(FakeSam.nSeen > 0, 'N# is sent, its answer never waited for');
  assert.ok(b.data.subarray(0, bin.length).equals(bin));
  FakeSam.badCrc = true;
  await assert.rejects(writeSam({ SerialPort: FakeSam, portPath: 'x', board: 'grandCentral', bin, touch }), /does not match the firmware/);
  FakeSam.badCrc = false;
  await assert.rejects(writeSam({ SerialPort: FakeSam, portPath: 'x', board: 'grandCentral', bin: Buffer.alloc(2 * 1024 * 1024), touch }), /too big/);
  assert.equal(SAM.featherM0.app, 0x2000, 'the Feather M0 program starts at 0x2000');
}
// going back on a Grand Central: the backup (end of the bootloader to the end of the flash) written back, the empty tail not sent
{
  const touch = async () => '/dev/ttyACM9', size = 1024 * 1024 - 0x4000;
  const oldProg = Buffer.alloc(size, 0xff); for (let i = 0; i < 60000; i++) oldProg[i] = (i * 13 + 1) & 0xff;
  await writeSam({ SerialPort: FakeSam, portPath: 'x', board: 'grandCentral', bin: oldProg.subarray(0, 60000), touch });
  const b = await backupSam({ SerialPort: FakeSam, portPath: 'x', board: 'grandCentral', touch });
  const bin = fs.readFileSync(new URL('../firmware/Skynet_Board/bin/grandcentral/Skynet_Board.bin', import.meta.url));
  await writeSam({ SerialPort: FakeSam, portPath: 'x', board: 'grandCentral', bin, touch });
  const seen = [];
  await restoreBoard({ board: 'grandCentral', SerialPort: FakeSam, portPath: '/dev/ttyACM1', data: b.data, touch, settle: 0, writeSam: async o => { seen.push(o.bin.length); return writeSam(o); } });
  assert.equal(seen[0], 60000, 'only up to the last byte of the old program is sent');
  assert.ok(FakeSam.flash.subarray(0x4000).equals(oldProg), 'the old program is back, the rest erased');
  await assert.rejects(restoreBoard({ board: 'grandCentral', SerialPort: FakeSam, portPath: 'x', data: Buffer.alloc(1000, 1), touch, settle: 0 }), /does not fit/);
}
// going back on an ESP32 / ESP8266: the whole flash at 0x0 through Espressif's loader, with the chip checked
{
  const calls = [];
  const writeEsp = async o => { calls.push(o); };
  await restoreBoard({ board: 'esp32s3', data: Buffer.alloc(16, 1), portPath: 'COM5', writeEsp });
  await restoreBoard({ board: 'esp8266', data: Buffer.alloc(16, 2), portPath: 'COM6', writeEsp });
  assert.deepEqual(calls.map(c => [c.chip, c.address, c.what]), [['ESP32-S3', 0, 'the old firmware from its backup'], ['ESP8266', 0, 'the old firmware from its backup']]);
  await assert.rejects(restoreBoard({ board: 'uno', data: Buffer.alloc(4) }), /No loader/);
}

// ---- the dispatcher ----
assert.deepEqual(LOADABLE.slice(-4), ['mega', 'grandCentral', 'esp8266', 'featherM0']);
assert.ok(canLoad('mega') && canLoad('grandCentral') && canLoad('esp8266') && canLoad('featherM0') && canLoad('esp32') && !canLoad('uno'));
assert.deepEqual(SWITCH_READY, LOADABLE, 'the all or none switch takes every loadable board');
assert.deepEqual(NO_WIFI, []);      // a Mega or Grand Central joins WiFi with a WINC1500 WiFi shield (mega-1.1, gc-1.1)
for (const b of Object.keys(BOARD_FW)) {
  const f = boardFiles(b);
  assert.ok(f.data.length > 10000, `${b} firmware file is there`);
  assert.equal(versionOf(b), f.version);
  assert.ok(BOARD_INFO[b].skynetFw, `${b} gets CFG BOARD and its pins from the Brain`);
}
assert.match(versionOf('esp8266'), /^esp8266-\d+\.\d+$/); assert.match(versionOf('mega'), /^mega-\d+\.\d+$/); assert.match(versionOf('grandCentral'), /^gc-\d+\.\d+$/);
// the firmware file's version is the one in the code
const code = fs.readFileSync(new URL('../firmware/Skynet_Board/Skynet_Board.cpp', import.meta.url), 'utf8');
assert.ok(code.includes(`FIRMWARE = "${versionOf('mega')}"`) && code.includes(`FIRMWARE = "${versionOf('grandCentral')}"`), 'the built files match the code (the workflow rebuilds them)');
{
  // loadBoard: the Mega's loader, then HELLO, CFG BOARD, ETHIP and NET over the same cable
  const said = [];
  const talkTo = async (SP, p, steps) => {
    const o = {};
    for (const s of steps) {
      said.push(s.line);
      o[s.key] = /^HELLO/.test(s.line) ? 'HELLO MEGA-1A2B mega-1.0' : /^ETHIP/.test(s.line) ? 'ETHIP OK 192.168.1.60' : /^NET/.test(s.line) ? 'NET 192.168.1.60 ETH' : null;
    }
    return o;
  };
  let wrote = null;
  const r = await loadBoard({ board: 'mega', SerialPort: {}, portPath: 'COM5', ethIp: 'DHCP', wifi: { ssid: 'Brewery', password: 'x' }, talkTo, writeMega: async a => { wrote = a; return { pages: 1 }; } });
  assert.match(wrote.hex, /^:/, 'the Mega gets its .hex');
  assert.deepEqual(said.slice(0, 3), ['HELLO', 'CFG BOARD mega', 'ETHIP DHCP'], 'no WiFi line to a Mega on Ethernet: the WiFi shield never goes with the Ethernet shield');
  assert.equal(r.net, '192.168.1.60'); assert.equal(r.via, 'eth'); assert.equal(r.version, versionOf('mega')); assert.equal(r.port, 'COM5');
  // the Grand Central: SAM-BA, and no Ethernet asked = one NET try, USB
  said.length = 0;
  const talkUsb = async (SP, p, steps) => { const o = {}; for (const s of steps) { said.push(s.line); o[s.key] = /^HELLO/.test(s.line) ? 'HELLO GC-0001 gc-1.0' : /^NET/.test(s.line) ? 'NET none' : null; } return o; };
  let sam = null;
  const g = await loadBoard({ board: 'grandCentral', SerialPort: { list: async () => [{ path: 'COM7' }] }, portPath: 'COM7', talkTo: talkUsb, writeSam: async a => { sam = a; return { bytes: 1 }; } });
  assert.equal(sam.board, 'grandCentral'); assert.ok(Buffer.isBuffer(sam.bin));
  assert.deepEqual(said, ['HELLO', 'CFG BOARD grandCentral', 'NET']);
  assert.equal(g.net, ''); assert.equal(g.hello, 'GC-0001 gc-1.0');
  // a board that does not answer after the load
  await assert.rejects(loadBoard({ board: 'mega', SerialPort: {}, portPath: 'x', talkTo: async () => ({}), writeMega: async () => ({}) }), /does not answer/);
  // the ESP8266: Espressif's loader with one file at 0x0, then its WiFi
  said.length = 0;
  let esp = null;
  const talk8266 = async (SP, p, steps) => { const o = {}; for (const s of steps) { said.push(s.line.replace(/^WIFI .*/, 'WIFI ...')); o[s.key] = /^HELLO/.test(s.line) ? 'HELLO ESP8266-00AA esp8266-1.0' : /^WIFI/.test(s.line) ? 'WIFI OK 192.168.1.70' : /^NET/.test(s.line) ? 'NET 192.168.1.70 WIFI' : null; } return o; };
  const e = await loadBoard({ board: 'esp8266', SerialPort: {}, portPath: 'COM8', wifi: { ssid: 'Brewery', password: 'x' }, talkTo: talk8266, writeEsp: async a => { esp = a; } });
  assert.equal(esp.chip, 'ESP8266'); assert.equal(esp.address, 0); assert.ok(esp.data.length > 100000);
  assert.deepEqual(said.slice(0, 3), ['HELLO', 'CFG BOARD esp8266', 'WIFI ...']);
  assert.equal(e.net, '192.168.1.70'); assert.equal(e.via, 'wifi');
  assert.equal((await backupBoard({ board: 'esp8266', backupEsp32: async a => ({ chip: 'ESP8266', board: a.board }) })).board, 'esp8266', 'the ESP32 backup reads an ESP8266 too');
  // the Feather M0: SAM-BA like the Grand Central, then its WiFi (the ATWINC1500)
  let m0 = null; said.length = 0;
  const talkM0 = async (SP, p, steps) => { const o = {}; for (const s of steps) { said.push(s.line.replace(/^WIFI .*/, 'WIFI ...')); o[s.key] = /^HELLO/.test(s.line) ? 'HELLO M0-00BB m0-1.0' : /^WIFI/.test(s.line) ? 'WIFI OK 192.168.1.71' : /^NET/.test(s.line) ? 'NET 192.168.1.71 WIFI' : null; } return o; };
  const f = await loadBoard({ board: 'featherM0', SerialPort: { list: async () => [{ path: 'COM11', vendorId: '239A' }] }, portPath: 'COM10', wifi: { ssid: 'Brewery', password: 'x' }, talkTo: talkM0, writeSam: async a => { m0 = a; } });
  assert.equal(m0.board, 'featherM0'); assert.equal(f.port, 'COM11', 'found again by its Adafruit USB id after the restart');
  assert.deepEqual(said.slice(0, 3), ['HELLO', 'CFG BOARD featherM0', 'WIFI ...']); assert.equal(f.net, '192.168.1.71');
  assert.equal((await backupBoard({ board: 'featherM0', backupSam: async a => ({ board: a.board }) })).board, 'featherM0');
  // backups go to each board's own loader
  assert.equal((await backupBoard({ board: 'mega', backupMega: async () => ({ chip: 'm' }) })).chip, 'm');
  assert.equal((await backupBoard({ board: 'grandCentral', backupSam: async () => ({ chip: 'g' }) })).chip, 'g');
  assert.equal((await backupBoard({ board: 'esp32', backupEsp32: async () => ({ chip: 'e' }) })).chip, 'e');
  await assert.rejects(backupBoard({ board: 'uno' }), /No backup/);
}

// ---- the Skynet firmware is known by its HELLO ----
assert.ok(runsSkynet('MEGA-1A2B mega-1.0') && runsSkynet('GC-0001 gc-1.0') && runsSkynet('ESP32-AB12 esp32-1.1') && runsSkynet('ESP8266-1 esp8266-1.0') && runsSkynet('M0-1 m0-1.0'));
assert.ok(!runsSkynet('BruControl Mega') && !runsSkynet('omega-1.0') && !runsSkynet(''));

// ---- the untested-hardware mark (OakBarn Brewery, 2026-12-22: "write the firmware for it, but with the Caveat that the hardware has not been tested") ----
// every board with Skynet firmware has it until its bench test passes: none has run on a real board yet
for (const b of LOADABLE) assert.ok(untested(b), `${b} is marked untested`);
assert.equal(fwUntestedWords('esp32evb'), 'This firmware has not been tested on a real Olimex ESP32-EVB. Test every output with nothing connected before you use it.');
assert.equal(fwUntestedWords('mega'), 'Loading this firmware works on a real Arduino Mega 2560, but its outputs have not been tested yet. Test every output with nothing connected before you use it.', 'his Mega load worked on 2027-01-01');
assert.equal(fwUntestedWords('uno'), '');
assert.equal(fwUntestedWords('grandCentral'), 'Loading this firmware works on a real Adafruit Grand Central M4, but its outputs have not been tested yet. Test every output with nothing connected before you use it.', 'his load worked on 2027-01-01; the outputs are next');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok((app.match(/fwUntestedWords\b/g) ?? []).length >= 5, 'shown where the board is picked, before the load, after it, and on the switch');
assert.match(app, /\['mega', 'Arduino Mega 2560'\], \['grandCentral', 'Adafruit Grand Central M4'\]/, 'both boards on the Load firmware page');

// ---- the Grand Central's analog numbers (A0-A7 = 67-74, A8-A15 = 54-61) ----
assert.equal(analogIndex('67', 'grandCentral'), 0); assert.equal(analogIndex('74', 'grandCentral'), 7);
assert.equal(analogIndex('54', 'grandCentral'), 8); assert.equal(analogIndex('61', 'grandCentral'), 15);
assert.equal(analogIndex('A3', 'grandCentral'), 3);
assert.equal(analogIndex('14', 'featherM0'), 0); assert.equal(analogIndex('19', 'featherM0'), 5);
assert.equal(analogIndex('54'), 0, 'a Mega keeps A0 = 54'); assert.equal(analogIndex('69', 'mega'), 15);

// ---- the Brain's lines to a Grand Central: a Scale's HX711 boards, an ADS1115, and its analog numbers coming back ----
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bpgc'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ devices: [{ name: 'GC', board: 'grandCentral', connection: 'serial', port: 'COM9' }], elements: [
    { name: 'Kettle_Scale', type: 'scale', device: 'GC', channel: '26, 28', sckPin: 30, countsPerUnit: 1000, tareRaw: 0 },
    { name: 'Press', type: 'analogIn', device: 'GC', channel: 67, signal: '0-5V', rangeLow: 0, rangeHigh: 30 },
    { name: 'Level', type: 'analogIn', device: 'GC', channel: 1, adc: 'ads1115', signal: '0-5V', rangeLow: 0, rangeHigh: 30 },
  ] }));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  const hw = new Hardware(store), sent = [], dev = { name: 'GC', cfg: store.config.devices[0], send: l => sent.push(l), status: 'connected' };
  hw.devices.set('GC', dev); hw.probesSeen.set('GC', {});
  hw._resendOutputs(dev);
  assert.ok(sent.includes('CFG BOARD grandCentral'));
  assert.ok(sent.includes('CFG HX 26 30') && sent.includes('CFG HX 28 30'), 'one CFG HX per DT pin, the SCK pin shared: ' + sent.join(' | '));
  assert.ok(sent.includes('CFG ADS 0 S'), 'the ADS1115 is started because an analog input uses it');
  hw._onLine(dev, 'A 0 512');
  assert.equal(store.getProp('Press', 'raw'), 512, 'A0 of a Grand Central is its pin 67');
  hw._onLine(dev, 'A 8 100'); assert.equal(store.getProp('Press', 'raw'), 512, 'A8 (pin 54) is not pin 67');
}

// ---- writeEsp against a pretend esptool-js ----
{
  const { writeEsp } = await import('../lib/boardflash.js');
  const calls = [];
  const fake = chipName => ({
    Transport: class { constructor() {} async setDTR(v) { calls.push('dtr' + +v); } async setRTS(v) { calls.push('rts' + +v); } async disconnect() { calls.push('bye'); } },
    ESPLoader: class { constructor() { this.chip = { CHIP_NAME: chipName }; } async main() { return chipName; } async writeFlash(o) { calls.push(['write', o.fileArray[0].address, o.fileArray[0].data.length, typeof o.calculateMD5Hash]); } },
  });
  await writeEsp({ SerialPort: {}, portPath: 'x', chip: 'ESP8266', address: 0, data: Buffer.alloc(1000), version: 'esp8266-1.0', esptool: fake('ESP8266') });
  assert.deepEqual(calls[0], ['write', 0, 1000, 'function'], 'one file at 0x0, each part checked by MD5');
  assert.ok(calls.includes('rts1') && calls.at(-1) === 'bye', 'restarted, then let go of the Port');
  calls.length = 0;
  await assert.rejects(writeEsp({ SerialPort: {}, portPath: 'x', chip: 'ESP8266', data: Buffer.alloc(10), esptool: fake('ESP32') }), /has an ESP32, not an ESP8266/);
  assert.ok(!calls.some(c => Array.isArray(c)), 'nothing written to the wrong chip');
}

console.log('boardflash: all tests passed');
