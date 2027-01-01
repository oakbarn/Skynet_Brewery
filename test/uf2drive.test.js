// The second way to load a Grand Central / Feather M0 (Rule 6.54): the firmware as a UF2 file copied onto the bootloader's own USB drive
// when its USB serial does not answer. The UF2 blocks, finding the right board's drive, and writeSam turning to it before anything is erased.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeUf2, findUf2Drive, loadByDrive, driveRoots, UF2_FAMILY } from '../lib/uf2drive.js';
import { writeSam } from '../lib/samflash.js';

// 1. the UF2 blocks (github.com/microsoft/uf2): magic words, address, 256 bytes each, block numbers, the SAMD51 family
{
  const bin = Buffer.alloc(600); for (let i = 0; i < bin.length; i++) bin[i] = i & 0xff;
  const u = makeUf2(bin, 0x4000, UF2_FAMILY.grandCentral);
  assert.equal(u.length, 3 * 512);
  for (let i = 0; i < 3; i++) {
    const b = u.subarray(i * 512, i * 512 + 512);
    assert.equal(b.readUInt32LE(0), 0x0a324655); assert.equal(b.readUInt32LE(4), 0x9e5d5157); assert.equal(b.readUInt32LE(508), 0x0ab16f30);
    assert.equal(b.readUInt32LE(8), 0x2000); assert.equal(b.readUInt32LE(12), 0x4000 + i * 256); assert.equal(b.readUInt32LE(16), 256);
    assert.equal(b.readUInt32LE(20), i); assert.equal(b.readUInt32LE(24), 3); assert.equal(b.readUInt32LE(28), 0x55114460);
  }
  assert.ok(u.subarray(512 + 32, 512 + 32 + 256).equals(bin.subarray(256, 512)));
  assert.ok(u.subarray(1024 + 32, 1024 + 32 + 88).equals(bin.subarray(512)), 'the last block holds the rest');
  // the real firmware makes whole blocks too
  const real = fs.readFileSync(new URL('../firmware/Skynet_Board/bin/grandcentral/Skynet_Board.bin', import.meta.url));
  assert.equal(makeUf2(real, 0x4000, UF2_FAMILY.grandCentral).length, Math.ceil(real.length / 256) * 512);
}
// 2. the right board's drive, by its INFO_UF2.TXT (never another board's)
{
  const files = {
    [path.join('E:\\', 'INFO_UF2.TXT')]: 'UF2 Bootloader v3.14.0 SFHWRO\r\nModel: Adafruit Feather M0\r\nBoard-ID: SAMD21G18A-Feather-v0\r\n',
    [path.join('F:\\', 'INFO_UF2.TXT')]: 'UF2 Bootloader v3.10.0 SFHWRO\r\nModel: Adafruit Grand Central M4\r\nBoard-ID: SAMD51P20A-GrandCentral-v0\r\n',
  };
  const read = f => files[f] ?? '';
  assert.equal(findUf2Drive('grandCentral', { roots: ['D:\\', 'E:\\', 'F:\\'], read }).root, 'F:\\');
  assert.equal(findUf2Drive('featherM0', { roots: ['D:\\', 'E:\\', 'F:\\'], read }).root, 'E:\\');
  assert.equal(findUf2Drive('grandCentral', { roots: ['D:\\', 'E:\\'], read }), null);
  assert.deepEqual(driveRoots('win32', { exists: r => r === 'F:\\' || r === 'C:\\' }), ['F:\\'], 'C: is never looked at');
  assert.deepEqual(driveRoots('darwin', { list: d => d === '/Volumes' ? ['GCM4BOOT'] : [] }), ['/Volumes/GCM4BOOT']);
}
// 3. the copy, and a copy that "fails" because the board restarted at once still goes on (its HELLO tells)
{
  const wrote = []; const said = [];
  const r = await loadByDrive({ board: 'grandCentral', bin: Buffer.alloc(1000, 7), progress: t => said.push(t), find: () => ({ root: '/Volumes/GCM4BOOT', info: 'UF2 Bootloader' }),
    write: async (f, d) => { wrote.push([f, d.length]); throw new Error('EIO: i/o error, close'); } });
  assert.deepEqual(wrote, [['/Volumes/GCM4BOOT/SKYNET.UF2', 4 * 512]]); assert.equal(r.bytes, 2048);
  assert.ok(said.some(l => /can happen when the board restarts at once/.test(l)));
  let waited = 0;
  await assert.rejects(loadByDrive({ board: 'grandCentral', bin: Buffer.alloc(10), ms: 30, find: () => null, sleep: async () => { waited++; await new Promise(r => setTimeout(r, 10)); } }), /own USB drive was not found either/);
  assert.ok(waited > 0, 'it looks again for a while');
}
// 4. writeSam turns to the drive when the bootloader's serial does not answer, before anything is erased; never when it answers
{
  const order = [];
  class Mute { constructor() {} async open() { order.push('open'); } async start() { throw new Error('The bootloader does not answer. Answer any antivirus question'); } async erase() { order.push('erase'); } async close() { order.push('close'); } async restart() {} }
  const r = await writeSam({ SerialPort: {}, portPath: 'COM4', board: 'grandCentral', bin: Buffer.alloc(64), Link: Mute, touch: async () => 'COM5',
    drive: async ({ board, bin }) => { order.push(`drive ${board} ${bin.length}`); return { drive: 'F:\\', bytes: 512 }; } });
  assert.deepEqual(order, ['open', 'close', 'drive grandCentral 64']); assert.equal(r.byDrive, 'F:\\');
  class NoOpen extends Mute { async open() { throw new Error('Access denied'); } }
  order.length = 0;
  await writeSam({ SerialPort: {}, portPath: 'COM4', board: 'grandCentral', bin: Buffer.alloc(8), Link: NoOpen, touch: async () => 'COM5', drive: async () => { order.push('drive'); return { drive: 'F:\\', bytes: 512 }; } });
  assert.deepEqual(order, ['close', 'drive']);
  await assert.rejects(writeSam({ SerialPort: {}, portPath: 'COM4', board: 'grandCentral', bin: Buffer.alloc(8), Link: Mute, touch: async () => 'COM5' }), /does not answer/, 'no drive given: the words as before');
}
console.log('uf2drive: all tests passed');
