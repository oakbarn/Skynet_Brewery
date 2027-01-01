// Load firmware and back up, for every board that has Skynet firmware (Rules 6.34 and 6.54): one place that knows which loader each board
// needs. The ESP32 chips: Espressif's loader (lib/espflash.js). The Arduino Mega 2560: its STK500v2 bootloader (lib/avrflash.js). The
// Adafruit Grand Central M4 and Feather M0: their SAM-BA bootloader (lib/samflash.js). The ESP8266: Espressif's loader too.
// The Skynet board firmware (firmware/Skynet_Board) is one program built for the Mega, Grand Central, ESP8266 and Feather M0; its files are
// in firmware/Skynet_Board/bin/<board>/ with flash.json (the firmware's version and its file).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { FW_CHIPS, loadFirmware, talk, wifiLine, NodeSerialPort } from './espflash.js';
import { writeMega, backupMega } from './avrflash.js';
import { writeSam, backupSam, SAM, listPorts, isBootloader } from './samflash.js';
import { loadByDrive } from './uf2drive.js';
import { BOARD_INFO } from '../public/boards.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BOARD_FW_DIR = path.join(ROOT, 'firmware', 'Skynet_Board', 'bin');

// The boards of the Skynet board firmware: its folder, the file kind, and the loader
export const BOARD_FW = {
  mega: { dir: 'mega', file: 'Skynet_Board.hex', loader: 'stk500v2' },
  grandCentral: { dir: 'grandcentral', file: 'Skynet_Board.bin', loader: 'samba' },
  // the ESP8266 (NodeMCU ESP-12E, Wemos / LOLIN D1 Mini ESP-12F): Espressif's loader, one file at 0x0 (OakBarn Brewery, 2026-12-22: "Continue
  // with the 8266 as I will have it tommow so I can test it as well")
  esp8266: { dir: 'esp8266', file: 'Skynet_Board.bin', loader: 'esptool', chip: 'ESP8266', address: 0 },
  // the Adafruit Feather M0 (WiFi): its SAM-BA bootloader, like the Grand Central (OakBarn Brewery, 2026-12-22: "write the firmware for it,
  // but with the Caveat that the hardware has not been tested")
  featherM0: { dir: 'featherm0', file: 'Skynet_Board.bin', loader: 'samba' },
};
// every board the Panel can load, the ESP32 chips first
export const LOADABLE = [...Object.keys(FW_CHIPS), ...Object.keys(BOARD_FW)];
export const canLoad = board => LOADABLE.includes(board);
// the boards with no WiFi (their network is an Ethernet shield): the WiFi of the 🔁 switch is not sent to them
export const NO_WIFI = [];      // a Mega or Grand Central joins WiFi too, with a WINC1500 WiFi shield (firmware mega-1.1, gc-1.1)
export const WIFI_SHIELD_BOARDS = ['mega', 'grandCentral'];
// never run on a real board yet (OakBarn Brewery, 2026-12-22: "write the firmware for it, but with the Caveat that the hardware has not been
// tested"): BOARD_INFO's fwUntested, taken off a board once its bench test passes (Rule 6.54)
export const untested = board => !!BOARD_INFO[board]?.fwUntested;

export function boardFiles(board, dir = BOARD_FW_DIR) {
  const b = BOARD_FW[board]; if (!b) throw new Error(`No Skynet firmware for the board ${board}`);
  const d = path.join(dir, b.dir), m = JSON.parse(fs.readFileSync(path.join(d, 'flash.json'), 'utf8'));
  return { version: m.firmware, data: fs.readFileSync(path.join(d, m.file ?? b.file)) };
}
// the firmware's version for a board ('' when its files are not on this Brain)
export function versionOf(board, dir = BOARD_FW_DIR) {
  try {
    if (FW_CHIPS[board]) return JSON.parse(fs.readFileSync(path.join(ROOT, 'firmware', 'ESP32_Skynet', 'bin', FW_CHIPS[board].dir, 'flash.json'), 'utf8')).firmware ?? '';
    return boardFiles(board, dir).version ?? '';
  } catch { return ''; }
}

// after a restart, a board on its own USB (Grand Central, Feather M0) can come back under another Port name: find it by its USB id
async function portBack(SerialPort, portPath, vendor) {
  if (typeof SerialPort.list !== 'function') return portPath;
  for (let i = 0; i < 20; i++) {
    const l = await listPorts(SerialPort);      // at most 5 seconds: a Brain whose Port list hangs never holds the load
    if (l.some(x => x.path === portPath && !isBootloader(x))) return portPath;
    const n = vendor && l.find(x => String(x.vendorId ?? '').toLowerCase() === vendor && !isBootloader(x));
    if (n) return n.path;
    await new Promise(r => setTimeout(r, 500));
  }
  return portPath;
}

// the board now runs the Skynet firmware: say hello, check its Board, then its network (WiFi or Ethernet). Returns the result the Panel shows.
async function setUp({ SerialPort, portPath, board, version, wifi, ethIp, progress, talkTo: talkRaw = talk }) {
  progress(`Setting the board up on ${portPath}`, 99);
  // the Grand Central and Feather M0 talk on their own native USB: their USB serial sends nothing while DTR is off (2026-12-31)
  const opts = { keepDtr: BOARD_FW[board]?.loader === 'samba' };
  const talkTo = (sp, pp, steps, log) => talkRaw(sp, pp, steps, log, opts);
  const quiet = l => progress(`Board: ${l.replace(/^WIFI [0-9a-f]+ [0-9a-f]*/i, 'WIFI ...')}`, null);
  const r = await talkTo(SerialPort, portPath, [{ key: 'hello', line: 'HELLO', expect: /^HELLO /, ms: 8000 }, { key: 'board', line: `CFG BOARD ${board}`, expect: /^ERR CFG BOARD/, ms: 1500 }], quiet);
  if (!r.hello) throw new Error('The firmware was written, but the board does not answer. Unplug the USB cable, plug it in again, and look at Board Talk.');
  const out = {};
  const useWifi = wifi?.ssid && !NO_WIFI.includes(board) && !(ethIp && WIFI_SHIELD_BOARDS.includes(board));      // a WiFi shield never with the Ethernet shield
  if (useWifi) { progress('Joining the WiFi (up to 40 seconds)', 99); out.wifi = (await talkTo(SerialPort, portPath, [{ key: 'wifi', line: wifiLine(wifi.ssid, wifi.password, wifi.fixed), expect: /^WIFI (OK|FAIL)/, ms: 50000 }], quiet)).wifi ?? ''; }
  if (ethIp) { progress('Starting the Ethernet shield', 99); out.eth = (await talkTo(SerialPort, portPath, [{ key: 'eth', line: `ETHIP ${ethIp}`, expect: /^ETHIP (OK|FAIL)/, ms: 15000 }], quiet)).eth ?? ''; }
  const tries = Array.from({ length: useWifi || ethIp ? 6 : 1 }, (_, i) => ({ key: 'net' + i, line: 'NET', expect: /^NET /, ms: 3000 }));
  const n = await talkTo(SerialPort, portPath, tries, quiet);
  const line = tries.map(t => n[t.key]).find(l => l && !/^NET\s+none/i.test(l)) ?? n.net0 ?? '';
  const [net, via = ''] = line.replace(/^NET\s*/, '').trim().split(/\s+/);
  return { chip: board, version, hello: r.hello.replace(/^HELLO\s*/, ''), wifi: out.wifi ?? '', eth: out.eth ?? '', net: net && net !== 'none' ? net : '', via: via.toLowerCase() };
}

// An ESP8266 through Espressif's loader (esptool-js, the same as the ESP32 chips): the chip is checked first, the file is read back
// (MD5), then the board is restarted into the new firmware
export async function writeEsp({ SerialPort, portPath, portInfo, chip: want, address = 0, data, version, what = '', progress = () => {}, esptool = null }) {
  const { ESPLoader, Transport } = esptool ?? await import('esptool-js');
  const transport = new Transport(new NodeSerialPort(SerialPort, portPath, portInfo), false);
  const terminal = { clean() {}, writeLine: t => progress(String(t), null), write: () => {} };
  const loader = new ESPLoader({ transport, baudrate: 460800, romBaudrate: 115200, terminal });
  try {
    progress('Connecting to the board (if it waits here, hold its FLASH button down a moment)', 0);
    const chip = await loader.main();
    const found = String(loader.chip?.CHIP_NAME || chip || '');
    if (found.toUpperCase() !== want) throw new Error(`This board has an ${found || 'unknown chip'}, not an ${want}. Pick its own Board and press Load again.`);
    progress(`Found ${chip}. Writing ${what || `the Skynet firmware ${version}`}`, 1);
    await loader.writeFlash({
      fileArray: [{ address, data: new Uint8Array(data) }], flashSize: 'keep', flashMode: 'keep', flashFreq: 'keep', eraseAll: false, compress: true,
      calculateMD5Hash: img => crypto.createHash('md5').update(img).digest('hex'),
      reportProgress: (_i, written, total) => progress(null, Math.min(98, Math.round(1 + 97 * written / Math.max(1, total)))),
    });
    progress('Written. Starting the board', 99);
    await transport.setDTR(false); await transport.setRTS(true);      // RESET held a moment, FLASH up: it starts the new firmware
    await new Promise(r => setTimeout(r, 120));
    await transport.setRTS(false);
  } finally {
    try { await transport.disconnect(); } catch { /* closed */ }
  }
}

// Load the Skynet firmware onto a board on this Brain's USB. ethIp: on a Mega or Grand Central with an Ethernet shield, 'DHCP' or a fixed
// address (sent as ETHIP once the firmware runs). progress(text, percent). Resolves what the Panel shows (chip, version, hello, net, via ...).
export async function loadBoard(a) {
  const { board } = a, progress = a.progress ?? (() => {});
  if (FW_CHIPS[board]) return loadFirmware(a);
  const b = BOARD_FW[board]; if (!b) throw new Error(`No Skynet firmware for the board ${board}`);
  const fw = boardFiles(board, a.dir);
  let portPath = a.portPath;
  if (b.loader === 'esptool') {
    await (a.writeEsp ?? writeEsp)({ ...a, chip: b.chip, address: b.address, data: fw.data, version: fw.version, progress });
    await new Promise(r => setTimeout(r, 2500));
  } else if (b.loader === 'stk500v2') {
    progress(`Writing the Skynet firmware ${fw.version}`, 0);
    await (a.writeMega ?? writeMega)({ SerialPort: a.SerialPort, portPath, hex: fw.data.toString('latin1'), progress });
    await new Promise(r => setTimeout(r, 1500));
  } else {
    progress(`Writing the Skynet firmware ${fw.version}`, 0);
    const w = await (a.writeSam ?? writeSam)({ SerialPort: a.SerialPort, portPath, board, bin: fw.data, progress, ready: a.ready ?? null,      // ready: the two-step load
      drive: a.drive === undefined ? loadByDrive : a.drive });      // drive: the bootloader's USB drive when its serial does not answer
    await new Promise(r => setTimeout(r, w?.byDrive ? (a.driveSettle ?? 6000) : 2500));
    portPath = await portBack(a.SerialPort, portPath, '239a');
  }
  const r = await setUp({ ...a, portPath, version: fw.version, progress });
  return { ...r, port: portPath };
}

// Back up a board on this Brain's USB before its firmware is replaced. Resolves { board, chip, size, data, md5 }; throws with the reason.
export async function backupBoard(a) {
  const { board } = a;
  if (FW_CHIPS[board]) return (a.backupEsp32 ?? (await import('./fwswitch.js')).backupEsp32)(a);      // (imported here: fwswitch.js imports this file)
  const b = BOARD_FW[board]; if (!b) throw new Error(`No backup for the board ${board}`);
  if (b.loader === 'esptool') return (a.backupEsp32 ?? (await import('./fwswitch.js')).backupEsp32)(a);      // the same reading works on an ESP8266
  if (b.loader === 'stk500v2') return (a.backupMega ?? backupMega)(a);
  return (a.backupSam ?? backupSam)(a);
}

// Put a board's old firmware back from its backup (Rule 6.52, going back), over the Brain's USB, with the same loaders: the ESP32 chips and
// the ESP8266 get their whole flash back from address 0 (their own WiFi settings with it), the Mega its 248 KB of program memory, the
// Grand Central and Feather M0 their program from the end of the bootloader. The bootloaders are never touched. data = the backup's
// bytes (lib/fwswitch.readFwBackup has checked them). Resolves { port } (a Grand Central or Feather M0 can come back under another Port).
export async function restoreBoard(a) {
  const { board, data } = a, progress = a.progress ?? (() => {}), what = 'the old firmware from its backup';
  const b = BOARD_FW[board];
  if (FW_CHIPS[board] || b?.loader === 'esptool') {
    await (a.writeEsp ?? writeEsp)({ ...a, chip: FW_CHIPS[board]?.chip ?? b.chip, address: 0, data, what, progress });
    return { port: a.portPath };
  }
  if (!b) throw new Error(`No loader for the board ${board}`);
  progress(`Writing ${what}`, 0);
  if (b.loader === 'stk500v2') { await (a.writeMega ?? writeMega)({ SerialPort: a.SerialPort, portPath: a.portPath, bin: data, progress }); return { port: a.portPath }; }
  let end = data.length; while (end > 0 && data[end - 1] === 0xff) end--;      // the bootloader erases to the end first: the empty tail is not sent
  if (data.length !== SAM[board].flash - SAM[board].app) throw new Error(`This backup does not fit the ${SAM[board].name}'s program memory`);
  await (a.writeSam ?? writeSam)({ SerialPort: a.SerialPort, portPath: a.portPath, board, bin: data.subarray(0, Math.max(4, end)), progress, ...(a.touch ? { touch: a.touch } : {}) });
  await new Promise(r => setTimeout(r, a.settle ?? 2500));
  return { port: await portBack(a.SerialPort, a.portPath, '239a') };
}

export { SAM, NodeSerialPort };

// A load always ends (2026-12-31: a Grand Central load stayed at 0 % for ever, and every later Load answered "A board is being loaded
// now"). job = { percent, lines }: when neither moves for stallMs, or the whole load takes longer than maxMs, the load stops with
// plain words and the next Load can start. The steps inside have their own time limits too; this is the last guard.
export function guardLoad(promise, job, { stallMs = 120000, maxMs = 6 * 60000, tick = 1000, now = Date.now } = {}) {
  return new Promise((res, rej) => {
    let start = now(), seen = '', at = start, prev = start;
    const t = setInterval(() => {
      const n = now();
      if (job.waiting) { start += n - prev; at = n; prev = n; return; }      // waiting for the user's ▶ Start the load: no clock runs
      prev = n;
      const mark = `${job.percent}|${job.lines.length}`;
      if (mark !== seen) { seen = mark; at = now(); }
      const stalled = now() - at > stallMs, long = now() - start > maxMs;
      if (!stalled && !long) return;
      clearInterval(t);
      const last = job.lines.filter(l => !/^(\d\d:\d\d:\d\d )?Board:/.test(l)).slice(-1)[0] ?? '';
      rej(new Error(`${stalled ? `The board stopped answering for ${Math.round(stallMs / 1000)} seconds` : `The load took longer than ${Math.round(maxMs / 60000)} minutes`}${last ? ` (at: ${last})` : ''}. Unplug the board's USB cable, plug it in again, pick Look again in the USB Port list, then press Load again.`));
    }, tick);
    promise.then(v => { clearInterval(t); res(v); }, e => { clearInterval(t); rej(e); });
  });
}
