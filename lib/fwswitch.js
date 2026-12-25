// Switch every board to the Skynet firmware, all or none (OakBarn Brewery, 2026-12-22: "it need to be an all or none issue. So all
// Boards get the skynet firmware", "Can the Brain store the existing firmware of a board before overwriteing?", "State Skynet will attempt
// to backup the ... firmware, but not guarenteed"; Rule 6.52, Help 261).
//
// 1. Check: every Interface of the Schema is listed. The switch starts only when every board has Skynet firmware (a Raspberry Pi has none
//    to replace, so it is skipped). One board without it = nothing starts.
// 2. Write down: each board's settings (its address, USB Port ...) are shown and can be saved as a file first.
// 3. One board at a time, over USB: Skynet tries to back up the whole program memory of the board into the Brain's data folder (read, then
//    checked against the board's own MD5 of the same memory). A backup that fails is said, and the user picks: load anyway, or stop
//    (Rule 10.14: the user picks, Skynet never decides). Then the Skynet firmware is loaded (lib/espflash.js) and the Interface follows.
// 4. A load that fails stops the switch. The boards already done stay listed, so the switch goes on from there next time.
// A backup holds the board's own program and often its WiFi password: it stays in the Brain's data folder (never on GitHub, never in a
// Schema file) and is not shown in the Panel.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { BOARD_INFO } from '../public/boards.js';
import { NodeSerialPort } from './espflash.js';
import { LOADABLE } from './boardflash.js';

// The boards that have Skynet firmware the Panel can load (Rules 6.34 and 6.54): the ESP32 chips, the Mega and the Grand Central
// (lib/boardflash.js). A board joins when its firmware and loader are built.
export const SWITCH_READY = LOADABLE;
// Boards with no firmware to replace
export const SWITCH_SKIP = { pi: 'A Raspberry Pi has no firmware to replace. It stays as it is.' };
const boardName = b => BOARD_INFO[b]?.name ?? (b || 'Unknown board');
// A board that already runs the Skynet firmware: done by an earlier switch, or its own words say so (HELLO <name> esp32-1.1)
export const runsSkynet = info => /(^|\s)(esp32|mega|gc|esp8266|m0)-\d/i.test(String(info ?? ''));

// Each Interface of the Schema and where it stands. done = the names an earlier switch finished; live = { name: what the board said }.
export function switchRows(devices = [], done = [], live = {}) {
  return devices.filter(d => d?.name).map(d => {
    const board = d.board ?? '', row = { name: d.name, board, boardName: boardName(board) };
    if (SWITCH_SKIP[board]) return { ...row, state: 'skip', why: SWITCH_SKIP[board] };
    if (!SWITCH_READY.includes(board)) return { ...row, state: 'noFw', why: `${boardName(board)}: no Skynet firmware yet, so it can't be switched.` };
    if (done.includes(d.name) || runsSkynet(live[d.name])) return { ...row, state: 'done', why: 'Has the Skynet firmware.' };
    return { ...row, state: 'ready', why: 'Ready to switch.' };
  });
}
// The switch starts only when no board is missing its firmware and one or more are left to do
export function switchCheck(rows) {
  const noFw = rows.filter(r => r.state === 'noFw'), todo = rows.filter(r => r.state === 'ready');
  if (noFw.length) return { canStart: false, why: `Nothing is switched: ${noFw.map(r => `${r.name} (${r.boardName})`).join(', ')} ${noFw.length === 1 ? 'has' : 'have'} no Skynet firmware yet. Every board switches, or none does.` };
  if (!todo.length) return { canStart: false, why: rows.some(r => r.state === 'done') ? 'Every board already has the Skynet firmware.' : 'This Schema has no board to switch.' };
  return { canStart: true, why: '' };
}

// What to write down for each board before it is switched: the settings a board loses with its firmware
const CONN_WORDS = { serial: 'USB', esp32: 'WiFi', ethernet: 'Ethernet', simulator: 'Simulator' };
export function settingsRows(devices = []) {
  return devices.filter(d => d?.name && !SWITCH_SKIP[d.board]).map(d => {
    const conn = d.connection === 'simulator' ? (d.realConnection || 'simulator') : d.connection;
    const where = d.host ? `${d.host}${d.port ? ':' + d.port : ''}` : d.port ? `USB Port ${d.port}` : '';
    return { name: d.name, board: boardName(d.board), connection: CONN_WORDS[conn] ?? (conn || ''), where,
      extra: [d.module ? `Module ${d.module}` : '', d.shield ? `Shield ${d.shield}` : ''].filter(Boolean).join(', ') };
  });
}
// The same as a plain text file the user can save or print (ISO date in its name, Rule 3)
export function settingsText(rows, when = new Date()) {
  const lines = [`Board settings, written down before the switch to the Skynet firmware (${when.toISOString().slice(0, 10)})`, '',
    'Keep this. Also write down each board\'s WiFi name and password: they are not kept by Skynet.', ''];
  for (const r of rows) lines.push(`${r.name}`, `  Board: ${r.board}`, `  Connection: ${r.connection}`, `  Address: ${r.where || '(none)'}`, ...(r.extra ? [`  ${r.extra}`] : []), '');
  return lines.join('\r\n');
}
export const settingsFileName = (when = new Date()) => `Board_Settings_${when.toISOString().slice(0, 10)}.txt`;

// Where a board's backup goes: <data>/firmware-backups/<YYYY-MM-DD_HH-MM-SS>_<Interface>/ (ISO dates, Rule 3; letters the name may have
// that a folder can't are made _)
export const BACKUP_DIR = 'firmware-backups';
export function backupFolder(dataDir, name, when = new Date()) {
  const t = when.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
  return path.join(dataDir, BACKUP_DIR, `${t}_${String(name).replace(/[^A-Za-z0-9_.-]+/g, '_')}`);
}
export function saveBackup(dataDir, name, b, when = new Date()) {
  const dir = backupFolder(dataDir, name, when);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'flash.bin'), b.data);
  fs.writeFileSync(path.join(dir, 'about.json'), JSON.stringify({ interface: name, board: b.board, chip: b.chip, flashSize: b.size,
    md5: b.md5, made: when.toISOString(), note: 'The whole program memory of the board before the Skynet firmware was loaded. Keep it private: it can hold the board\'s WiFi password.' }, null, 1) + '\n');
  return dir;
}
// The backups on this Brain, newest first: { folder, interface, board, made, flashSize }
export function listBackups(dataDir) {
  const root = path.join(dataDir, BACKUP_DIR);
  let l; try { l = fs.readdirSync(root, { withFileTypes: true }); } catch { return []; }
  return l.filter(e => e.isDirectory()).map(e => {
    try { const a = JSON.parse(fs.readFileSync(path.join(root, e.name, 'about.json'), 'utf8')); return { folder: e.name, interface: a.interface, board: a.board, made: a.made, flashSize: a.flashSize }; } catch { return null; }
  }).filter(Boolean).sort((a, b) => String(b.made).localeCompare(String(a.made)));
}

// The flash size from the bootloader's header (byte 3, high half: 0 = 1 MB, 1 = 2 MB, 2 = 4 MB ...), when the chip's flash ID can't be read
export const headerSize = hdr => (hdr?.[0] === 0xe9 ? (1 << ((hdr[3] >> 4) & 0x0f)) * 0x100000 : 0);
const SIZE_BYTES = s => { const m = /^(\d+)(KB|MB)$/.exec(String(s ?? '')); return m ? +m[1] * (m[2] === 'MB' ? 0x100000 : 0x400) : 0; };

// Back up an ESP32 board on this Brain's USB: the whole flash, read through Espressif's loader, then checked against the MD5 the board itself
// works out of the same memory (so a byte lost on the cable is caught). Resolves { board, chip, size, data, md5 }; throws with the reason.
export async function backupEsp32({ SerialPort, portPath, portInfo, board = 'esp32', progress = () => {}, esptool = null }) {
  const { ESPLoader, Transport } = esptool ?? await import('esptool-js');
  const port = new NodeSerialPort(SerialPort, portPath, portInfo);
  const transport = new Transport(port, false);
  const terminal = { clean() {}, writeLine: t => progress(String(t), null), write: () => {} };
  const loader = new ESPLoader({ transport, baudrate: 460800, romBaudrate: 115200, terminal });
  try {
    progress('Connecting to the board to back it up (if it waits here, hold its BOOT button down a moment)', 0);
    const chip = await loader.main();
    let size = 0;
    try { size = SIZE_BYTES(await loader.detectFlashSize()); } catch { /* read it from the bootloader below */ }
    if (!size) size = headerSize(await loader.readFlash(loader.chip?.BOOTLOADER_FLASH_OFFSET ?? 0x1000, 16));
    if (!size) throw new Error('The size of the board\'s memory could not be found, so it can\'t be backed up.');
    progress(`Found ${chip}. Reading its ${size / 0x100000} MB of program memory`, 1);
    const data = await loader.readFlash(0, size, (_p, got, total) => progress(null, Math.min(99, Math.round(1 + 98 * got / total))));
    if (data.length < size) throw new Error('Not all of the board\'s memory could be read.');
    const mine = crypto.createHash('md5').update(data.subarray(0, size)).digest('hex');
    progress('Checking the copy against the board', 99);
    const theirs = await loader.flashMd5sum(0, size);
    if (String(theirs).toLowerCase() !== mine) throw new Error('The copy does not match the board\'s memory (a bad USB cable?).');
    return { board, chip, size, data: Buffer.from(data.subarray(0, size)), md5: mine };
  } finally {
    try { await transport.disconnect(); } catch { /* closed */ }
  }
}

// The Interface after its board has the Skynet firmware: the address the board now has, on the Skynet port (4100), or the USB Port when it
// has no network. A board in the simulator keeps the simulator and gets its real link. Its Devices and Ports stay as they were.
export function afterSwitch(dev, r, portPath) {
  const d = { ...dev }, sim = d.connection === 'simulator';
  const conn = r?.net ? (r.via === 'eth' ? 'ethernet' : ['mega', 'grandCentral'].includes(d.board) ? 'wifishield' : 'esp32') : 'serial';
  if (sim) d.realConnection = conn; else d.connection = conn;
  if (conn === 'serial') { d.port = portPath; delete d.host; } else { d.host = r.net; d.port = 4100; }
  d.skynetFw = r?.version || true;
  return d;
}

// One board: back up (when asked), then load. backup / load are lib/fwswitch.backupEsp32 and lib/espflash.loadFirmware (stand-ins in the
// tests); askGoOn(why) resolves true to load without a backup, false to stop. Resolves { backupDir, backupError, result, stopped }.
export async function switchBoard({ dev, dataDir, doBackup = true, backup, load, askGoOn, progress = () => {}, when = () => new Date(), ...link }) {
  let backupDir = '', backupError = '';
  if (doBackup) {
    try { backupDir = saveBackup(dataDir, dev.name, await backup({ ...link, board: dev.board, progress }), when()); progress(`Backed up into ${path.basename(backupDir)}`, 100); }
    catch (e) {
      backupError = String(e?.message || e);
      progress('The backup did not work: ' + backupError, null);
      if (!await askGoOn(backupError)) return { backupDir, backupError, result: null, stopped: true };
    }
  }
  progress('Loading the Skynet firmware', 0);
  const result = await load({ ...link, board: dev.board, progress });
  return { backupDir, backupError, result, stopped: false };
}

// ---- Going back: put the old firmware back from the backups, all or none, over USB (OakBarn Brewery, 2026-12-23: "OK We can do C but
// that does mean over USB. And Only work with Firmware 46"; Rule 6.52, Help 261). Skynet can't tell which version of the old firmware a
// backup holds (the board said nothing Skynet reads, and Skynet does not look inside the old program), so the user ticks that every board
// ran version 46 before it was switched. A board with no backup on this Brain = nothing is put back (the old program's own Firmware Tool).
// The newest backup of an Interface made from the same Board
export function backupFor(backups, name, board) {
  return backups.find(b => b.interface === name && (!b.board || b.board === board)) ?? null;
}
// Each Interface and where it stands for going back. done = the names the switch finished; live = { name: what the board said }.
export function goBackRows(devices = [], done = [], live = {}, backups = []) {
  return devices.filter(d => d?.name).map(d => {
    const board = d.board ?? '', row = { name: d.name, board, boardName: boardName(board) };
    if (SWITCH_SKIP[board]) return { ...row, state: 'skip', why: SWITCH_SKIP[board] };
    if (d.fwBack) return { ...row, state: 'back', why: 'Has its old firmware back.' };
    if (!done.includes(d.name) && !d.skynetFw && !runsSkynet(live[d.name])) return { ...row, state: 'old', why: 'Was never switched: it still has its old firmware.' };
    const b = backupFor(backups, d.name, board);
    if (!b) return { ...row, state: 'noBackup', why: 'No backup of its old firmware on this Brain.' };
    return { ...row, state: 'ready', why: 'Ready to go back.', backup: b.folder, made: b.made };
  });
}
// Going back starts only when every switched board has a backup, and one or more are left to do
export function goBackCheck(rows) {
  const none = rows.filter(r => r.state === 'noBackup'), todo = rows.filter(r => r.state === 'ready');
  if (none.length) return { canStart: false, why: `Nothing is put back: ${none.map(r => `${r.name} (${r.boardName})`).join(', ')} ${none.length === 1 ? 'has' : 'have'} no backup on this Brain. Every board goes back, or none does. Put the old firmware back on every board with the old program's own Firmware Tool instead.` };
  if (!todo.length) return { canStart: false, why: rows.some(r => r.state === 'back') ? 'Every board already has its old firmware back.' : 'No board of this Schema has the Skynet firmware.' };
  return { canStart: true, why: '' };
}
// A backup's bytes, checked against the MD5 written when it was made (a damaged copy is never written to a board)
export function readFwBackup(dataDir, folder) {
  if (!/^[A-Za-z0-9_.-]+$/.test(String(folder)) || folder.startsWith('.')) throw new Error('No such backup');
  const dir = path.join(dataDir, BACKUP_DIR, folder);
  const about = JSON.parse(fs.readFileSync(path.join(dir, 'about.json'), 'utf8')), data = fs.readFileSync(path.join(dir, 'flash.bin'));
  if (!data.length || (about.flashSize && data.length !== about.flashSize)) throw new Error('The backup is not whole, so it can\'t be put back.');
  if (about.md5 && crypto.createHash('md5').update(data).digest('hex') !== about.md5) throw new Error('The backup is damaged (it does not match its own check), so it can\'t be put back.');
  return { about, data };
}
// The Interface after its board has the old firmware back: its link is turned off (so this Brain lets go of the USB Port and stops
// sending it lines; the old program needs the Port), marked fwBack. The 🔁 switch turns it back on when the board gets the Skynet
// firmware again. Its Devices and Ports stay as they were.
export function afterGoBack(dev) {
  const d = { ...dev, enabled: false, fwBack: true };
  delete d.skynetFw;
  return d;
}
// One board: read its backup, then write it. restore is lib/boardflash.restoreBoard (a stand-in in the tests).
export async function goBackBoard({ dataDir, folder, restore, progress = () => {}, ...link }) {
  const { about, data } = readFwBackup(dataDir, folder);
  if (about.board && link.board && about.board !== link.board) throw new Error(`This backup was made from another kind of board (${boardName(about.board)}).`);
  progress(`Putting the old firmware back from the backup of ${String(about.made ?? '').slice(0, 10)}`, 0);
  return restore({ ...link, data, progress });
}
