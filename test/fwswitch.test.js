// Switch every board to the Skynet firmware, all or none (Rule 6.52, Help 261; lib/fwswitch.js): the check, the settings to write
// down, the backup (read, then checked against the board's own MD5), the user's pick when a backup fails, and the Interface after.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { goBackRows, goBackCheck, readFwBackup, afterGoBack, goBackBoard, backupFor, switchRows, switchCheck, settingsRows, settingsText, settingsFileName, backupFolder, saveBackup, listBackups, headerSize, backupEsp32, switchBoard, afterSwitch, runsSkynet, SWITCH_READY } from '../lib/fwswitch.js';

const devs = [
  { name: 'Hot_ESP', board: 'esp32', connection: 'esp32', host: '192.168.1.50', port: 5000, module: 'WROOM' },
  { name: 'Ferm_EVB', board: 'esp32evb', connection: 'ethernet', host: '192.168.1.51', port: 5000 },
  { name: 'Pi_GPIO', board: 'pi', connection: 'pi' },
];
// 1. all or none: ESP32 boards are ready, a Pi is skipped
let rows = switchRows(devs);
assert.deepEqual(rows.map(r => r.state), ['ready', 'ready', 'skip']);
assert.equal(switchCheck(rows).canStart, true);
// one board with no Skynet firmware (an Uno) = nothing starts, and it is named
rows = switchRows([...devs, { name: 'Main_Uno', board: 'uno', connection: 'serial', port: 'COM3' }]);
const c = switchCheck(rows);
assert.equal(c.canStart, false);
assert.match(c.why, /Nothing is switched: Main_Uno \(Arduino Uno R3\) has no Skynet firmware yet\. Every board switches, or none does\./);
// the Mega and Grand Central have it now (Rule 6.54)
assert.ok(SWITCH_READY.includes('mega') && SWITCH_READY.includes('grandCentral') && SWITCH_READY.includes('esp32c6') && !SWITCH_READY.includes('uno'));
assert.equal(switchCheck(switchRows([...devs, { name: 'Main_Mega', board: 'mega', connection: 'serial', port: 'COM3' }])).canStart, true);
// a board done earlier, or one that says it runs the Skynet firmware, is Done; all Done = nothing to do
assert.ok(runsSkynet('ESP32-ABCD esp32-1.1') && !runsSkynet('BruControl 46A'));
rows = switchRows(devs, ['Hot_ESP'], { Ferm_EVB: 'EVB-1 esp32-1.0' });
assert.deepEqual(rows.map(r => r.state), ['done', 'done', 'skip']);
assert.match(switchCheck(rows).why, /already has the Skynet firmware/);
assert.match(switchCheck(switchRows([])).why, /no board to switch/);

// 2. the settings to write down: every board but the Pi, its address and module
const st = settingsRows(devs);
assert.deepEqual(st.map(r => r.name), ['Hot_ESP', 'Ferm_EVB']);
assert.equal(st[0].where, '192.168.1.50:5000'); assert.equal(st[0].connection, 'WiFi'); assert.equal(st[0].extra, 'Module WROOM');
assert.equal(st[1].connection, 'Ethernet');
const when = new Date('2026-12-22T15:30:05Z');
const txt = settingsText(st, when);
assert.match(txt, /Hot_ESP\r\n {2}Board: ESP32\r\n {2}Connection: WiFi\r\n {2}Address: 192\.168\.1\.50:5000/);
assert.match(txt, /WiFi name and password/);
assert.equal(settingsFileName(when), 'Board_Settings_2026-12-22.txt');
assert.ok(!/BruControl/.test(txt), 'the Panel never names the other program (Rule 11.3)');

// the backup folder: ISO date, a name a folder can have, kept in the data folder
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'fwsw-'));
assert.equal(path.basename(backupFolder(data, 'My ESP:1', when)), '2026-12-22_15-30-05_My_ESP_1');
assert.equal(headerSize(Uint8Array.from([0xe9, 3, 2, 0x20])), 4 * 0x100000, 'the bootloader header says 4 MB');
assert.equal(headerSize(Uint8Array.from([0xff, 0, 0, 0])), 0);

// 3. the backup: a pretend board's flash read, checked against its own MD5
const FLASH = crypto.randomBytes(0x400000); FLASH[0x1000] = 0xe9; FLASH[0x1003] = 0x20;
const fake = (o = {}) => ({
  Transport: class { constructor() {} async disconnect() {} },
  ESPLoader: class {
    constructor() { this.chip = { CHIP_NAME: 'ESP32', BOOTLOADER_FLASH_OFFSET: 0x1000 }; }
    async main() { return 'ESP32-D0WD-V3 (revision v3.1)'; }
    async detectFlashSize() { if (o.noId) return undefined; return '4MB'; }
    async readFlash(a, n, cb) { if (o.locked) throw new Error('Failed to read memory: 5'); const d = FLASH.subarray(a, a + n); cb?.(d, n, n); return new Uint8Array(d); }
    async flashMd5sum(a, n) { return o.badMd5 ? '00' : crypto.createHash('md5').update(FLASH.subarray(a, a + n)).digest('hex'); }
  },
});
const said = [];
let b = await backupEsp32({ SerialPort: null, portPath: 'COM7', esptool: fake(), progress: t => t && said.push(t) });
assert.equal(b.size, 0x400000); assert.ok(b.data.equals(FLASH)); assert.match(said.join('\n'), /Reading its 4 MB/);
b = await backupEsp32({ SerialPort: null, portPath: 'COM7', esptool: fake({ noId: true }) });
assert.equal(b.size, 0x400000, 'no flash ID: the size comes from the bootloader header');
await assert.rejects(backupEsp32({ SerialPort: null, portPath: 'COM7', esptool: fake({ badMd5: true }) }), /does not match/);
await assert.rejects(backupEsp32({ SerialPort: null, portPath: 'COM7', esptool: fake({ locked: true }) }), /Failed to read memory/);
const dir = saveBackup(data, 'Hot_ESP', { ...b, board: 'esp32' }, when);
assert.ok(fs.readFileSync(path.join(dir, 'flash.bin')).equals(FLASH));
assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'about.json'))).md5, b.md5);
assert.deepEqual(listBackups(data).map(x => x.interface), ['Hot_ESP']);

// 4. one board: backup then load; a failed backup asks, and Stop writes nothing
const loaded = [];
const load = async l => { loaded.push(l.board); return { version: 'esp32-1.1', net: '192.168.1.50', via: 'wifi', hello: 'X esp32-1.1' }; };
let r = await switchBoard({ dev: devs[0], dataDir: data, backup: async () => ({ ...b }), load, askGoOn: async () => { throw new Error('not asked'); }, when: () => new Date('2026-12-22T16:00:00Z'), portPath: 'COM7' });
assert.ok(r.backupDir && !r.backupError && r.result.net === '192.168.1.50' && !r.stopped);
assert.equal(listBackups(data).length, 2);
let asked = '';
r = await switchBoard({ dev: devs[0], dataDir: data, backup: async () => { throw new Error('locked board'); }, load, askGoOn: async why => { asked = why; return false; }, portPath: 'COM7' });
assert.equal(asked, 'locked board'); assert.ok(r.stopped && !r.result); assert.equal(loaded.length, 1, 'Stop: nothing written');
r = await switchBoard({ dev: devs[0], dataDir: data, backup: async () => { throw new Error('locked board'); }, load, askGoOn: async () => true, portPath: 'COM7' });
assert.ok(!r.stopped && r.result && r.backupError === 'locked board' && loaded.length === 2, 'Load without a backup');
r = await switchBoard({ dev: devs[0], dataDir: data, doBackup: false, backup: async () => { throw new Error('no'); }, load, askGoOn: async () => false, portPath: 'COM7' });
assert.ok(r.result && !r.backupError, 'backup unticked: straight to the load');

// the Interface after: its address on port 4100, Ethernet stays Ethernet, no network = its USB Port; Devices untouched
assert.deepEqual(afterSwitch(devs[0], { net: '192.168.1.50', via: 'wifi', version: 'esp32-1.1' }, 'COM7'), { ...devs[0], connection: 'esp32', host: '192.168.1.50', port: 4100, skynetFw: 'esp32-1.1' });
assert.equal(afterSwitch(devs[1], { net: '192.168.1.51', via: 'eth', version: 'v' }, 'COM8').connection, 'ethernet');
const usb = afterSwitch(devs[0], { net: '', version: 'v' }, 'COM7');
assert.equal(usb.connection, 'serial'); assert.equal(usb.port, 'COM7'); assert.ok(!('host' in usb));
const sim = afterSwitch({ ...devs[0], connection: 'simulator', realConnection: 'esp32' }, { net: '10.0.0.9', via: 'wifi' }, 'COM7');
assert.equal(sim.connection, 'simulator'); assert.equal(sim.realConnection, 'esp32'); assert.equal(sim.host, '10.0.0.9');

// the words people see: no BruControl in the Panel (Rule 11.3), and the Help says it is all or none and not guaranteed
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const part = app.slice(app.indexOf('const SW_BACK_WORDS'), app.indexOf("$('#switchFwBtn')"));
const backWords = "const SW_BACK_WORDS = 'Skynet will attempt to back up the BruControl firmware, but this is not guaranteed. You can still put BruControl\\'s firmware back with BruControl\\'s own Firmware Tool.';";
assert.ok(part.includes(backWords), 'the switch page has the one sentence that names it (Rule 11.3 exception)');
assert.ok(part.length > 1000 && !/BruControl/.test(part.replace(backWords, '').replace(/^\s*\/\/.*$/gm, '')), 'nothing else on the switch pages names it');
assert.equal((app.match(/SW_BACK_WORDS/g) || []).length, 2, 'used on the switch page only');
const help = fs.readFileSync(new URL('../help/261-switch-every-board.md', import.meta.url), 'utf8');
assert.match(help, /all of them or none/); assert.match(help, /not guaranteed/); assert.ok(!/BruControl/.test(help));
// the Importer says going back takes steps, and never that both run side by side
for (const f of ['../public/importer/index.html', '../public/importer/importer.js', '../help/143-brucontrol-importer.md']) {
  const t = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.ok(!/live side by side|choosing which program to use on a Brew Day/.test(t), `${f}: no side by side`);
}
assert.match(fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8'), /Going back to BruControl is possible, but steps need to be taken/);
fs.rmSync(data, { recursive: true, force: true });
console.log('fwswitch ok');
// the Importer's IO3 pop-up: only Devices on IO3 of a classic ESP32
{
  const src = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const fn = new Function(`${src.slice(src.indexOf('export const io3Devices'), src.indexOf('async function io3Pop')).replace('export const', 'const')} return io3Devices;`)();
  const conv = { devices: [{ name: 'E1', board: 'esp32' }, { name: 'M1', board: 'mega' }, { name: 'S3', board: 'esp32s3' }],
    elements: [{ name: 'a', device: 'E1', channel: '3' }, { name: 'b', device: 'E1', channel: 33 }, { name: 'c', device: 'M1', channel: '3' }, { name: 'd', device: 'S3', channel: '3' }] };
  assert.deepEqual(fn(conv).map(e => e.name), ['a']);
  assert.match(src, /😳 Well, this is embarrassing/);
  assert.match(src, /GPIO\\u00a03 is pulled high before any program runs/, 'the power-up warning for an imported GPIO 3 (Fritz 2026-12-24)');
  console.log('fwswitch io3 ok');
}
// Rule 6.9 import exception: an imported RTD keeps its CS pin; moved or new, the Rule again
{
  const { rtdPinError } = await import('../public/naming.js');
  const md = [{ name: 'MB', board: 'mega', connection: 'serial', port: 'COM3' }];
  const rtd = { name: 'R', device: 'MB', type: 'temperature', sensor: 'pt100', channel: 7 };
  assert.match(rtdPinError(rtd, md), /can't be the chip-select/, 'new RTD on D7: refused');
  assert.equal(rtdPinError({ ...rtd, importedCs: '7' }, md), null, 'imported on D7: kept');
  assert.match(rtdPinError({ ...rtd, importedCs: '7', channel: 8 }, md), /can't be the chip-select/, 'moved to D8: the Rule again');
  console.log('fwswitch rtd ok');
}

// ---- going back: the old firmware put back from the backups, all or none (Rule 6.52, Help 261) ----
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fwback-'));
  const mk = (name, board, when, data) => saveBackup(dir, name, { board, chip: 'x', size: data.length, data, md5: crypto.createHash('md5').update(data).digest('hex') }, new Date(when));
  mk('Main_Mega', 'mega', '2026-12-22T10:00:00Z', Buffer.alloc(256, 1));
  mk('Main_Mega', 'mega', '2026-12-23T10:00:00Z', Buffer.alloc(256, 2));      // the newest is the one put back
  mk('Hot_ESP', 'esp32', '2026-12-23T11:00:00Z', Buffer.alloc(64, 3));
  const backups = listBackups(dir);
  assert.equal(backupFor(backups, 'Main_Mega', 'mega').made, '2026-12-23T10:00:00.000Z');
  assert.equal(backupFor(backups, 'Main_Mega', 'grandCentral'), null, 'a backup of another kind of board is never used');
  const devs2 = [{ name: 'Main_Mega', board: 'mega', skynetFw: 'mega-1.0' }, { name: 'Hot_ESP', board: 'esp32' }, { name: 'Pi_GPIO', board: 'pi' }, { name: 'Old_Uno', board: 'uno' }];
  let rows = goBackRows(devs2, ['Hot_ESP'], {}, backups);
  assert.deepEqual(rows.map(r => r.state), ['ready', 'ready', 'skip', 'old']);
  assert.equal(goBackCheck(rows).canStart, true);
  // a switched board with no backup = nothing is put back, and it is named, with the other way
  rows = goBackRows([...devs2, { name: 'Valve_GC', board: 'grandCentral' }], ['Hot_ESP', 'Valve_GC'], {}, backups);
  const c2 = goBackCheck(rows);
  assert.equal(c2.canStart, false);
  assert.match(c2.why, /Nothing is put back: Valve_GC \(Adafruit Grand Central M4\) has no backup on this Brain\. Every board goes back, or none does\./);
  assert.match(c2.why, /own Firmware Tool/); assert.doesNotMatch(c2.why, /BruControl/, 'the word is never in the Panel (Rule 11.3)');
  // a board that says it runs the Skynet firmware counts as switched
  assert.equal(goBackRows([{ name: 'Hot_ESP', board: 'esp32' }], [], { Hot_ESP: 'ESP32-1 esp32-1.1' }, backups)[0].state, 'ready');
  // after: link off, marked, the switch sees it as To switch again
  const after = afterGoBack({ name: 'Main_Mega', board: 'mega', skynetFw: 'mega-1.0', connection: 'serial', port: 'COM3' });
  assert.equal(after.enabled, false); assert.equal(after.fwBack, true); assert.equal(after.skynetFw, undefined); assert.equal(after.port, 'COM3');
  rows = goBackRows([after], [], {}, backups);
  assert.equal(rows[0].state, 'back'); assert.match(goBackCheck(rows).why, /already has its old firmware back/);
  assert.equal(switchRows([after], [], {})[0].state, 'ready');
  assert.match(goBackCheck(goBackRows([{ name: 'A', board: 'esp32' }], [], {}, [])).why, /No board of this Schema has the Skynet firmware/);
  // the backup is checked before it is written: damaged or short = refused; another board = refused
  const f = rows.length && backupFor(backups, 'Main_Mega', 'mega').folder;
  assert.equal(readFwBackup(dir, f).data[0], 2);
  assert.throws(() => readFwBackup(dir, '../x'), /No such backup/);
  fs.writeFileSync(path.join(dir, 'firmware-backups', f, 'flash.bin'), Buffer.alloc(256, 9));
  assert.throws(() => readFwBackup(dir, f), /damaged/);
  fs.writeFileSync(path.join(dir, 'firmware-backups', f, 'flash.bin'), Buffer.alloc(100, 2));
  assert.throws(() => readFwBackup(dir, f), /not whole/);
  const esp = backupFor(backups, 'Hot_ESP', 'esp32').folder;
  let got = null;
  await goBackBoard({ dataDir: dir, folder: esp, board: 'esp32', portPath: 'COM5', restore: async o => { got = o; return { port: o.portPath }; } });
  assert.equal(got.data.length, 64); assert.equal(got.board, 'esp32');
  await assert.rejects(goBackBoard({ dataDir: dir, folder: esp, board: 'esp32s3', restore: async () => ({}) }), /another kind of board/);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('fwswitch going back ok');
}
