// Load firmware (Rule 6.34, Help 260): writes the Skynet ESP32 firmware onto a board plugged into the Brain's USB, then sets its board
// kind and its WiFi over the same cable. No Arduino IDE, nothing to type in the firmware.
// The writing is done by esptool-js (Espressif's own loader, Apache-2.0), given the Brain's USB port through a small stand-in for the
// browser's Web Serial port (NodeSerialPort below), so the same proven loader runs on the Brain.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FW_DIR = path.join(ROOT, 'firmware', 'ESP32_Skynet', 'bin');

// The chips the Skynet firmware is built for: the Board picked on the page, the chip esptool finds (its CHIP_NAME) and the folder of its
// files (bin/ for the plain ESP32, bin/<chip>/ for the newer ones). The ESP32-H2 is refused: it has no WiFi (Help 260).
export const FW_CHIPS = {
  esp32: { chip: 'ESP32', dir: '' }, esp32evb: { chip: 'ESP32', dir: '' },
  esp32s2: { chip: 'ESP32-S2', dir: 'esp32s2' }, esp32s3: { chip: 'ESP32-S3', dir: 'esp32s3' },
  esp32c3: { chip: 'ESP32-C3', dir: 'esp32c3' }, esp32c6: { chip: 'ESP32-C6', dir: 'esp32c6' },
};
export const FW_BOARD_NAMES = { esp32: 'ESP32', esp32evb: 'Olimex ESP32-EVB', esp32s2: 'ESP32-S2', esp32s3: 'ESP32-S3', esp32c3: 'ESP32-C3', esp32c6: 'ESP32-C6' };
export const fwDir = (board, dir = FW_DIR) => path.join(dir, FW_CHIPS[board]?.dir ?? '');
// The words when the chip found is not the Board picked (or is a chip Skynet can't use)
export function chipProblem(board, found) {
  const f = String(found || '').toUpperCase();
  if (/H2/.test(f)) return `This board has an ${found}. Skynet can't use it: the ESP32-H2 has no WiFi (only Bluetooth LE, Zigbee and Thread), so it can't reach the Brain. Use an ESP32, ESP32-S3, ESP32-C3 or ESP32-C6 board (Help: Load firmware).`;
  if (f === FW_CHIPS[board]?.chip) return '';
  const fits = Object.keys(FW_CHIPS).find(k => FW_CHIPS[k].chip === f && k !== 'esp32evb');
  if (fits) return `This board has an ${found}, not an ${FW_CHIPS[board]?.chip}. Pick ${FW_BOARD_NAMES[fits]} in Board and press Load again.`;
  return `This board has an ${found || 'unknown chip'}. The Skynet firmware is for the ESP32, ESP32-S2, ESP32-S3, ESP32-C3 and ESP32-C6.`;
}

// The firmware files and where each goes in the board's flash (flash.json in the chip's folder)
export function firmwareFiles(dir = FW_DIR) {
  const m = JSON.parse(fs.readFileSync(path.join(dir, 'flash.json'), 'utf8'));
  return { version: m.firmware, files: m.files.map(f => ({ address: f.address, data: new Uint8Array(fs.readFileSync(path.join(dir, f.file))) })) };
}

// A Web Serial SerialPort made from a serialport (npm) port, enough for esptool-js: open, close, readable, writable, setSignals,
// setBaudRate, getInfo
export class NodeSerialPort {
  constructor(SerialPort, pathName, info = {}) { this.SP = SerialPort; this.path = pathName; this.info = info; this.p = null; this.readable = null; }
  async open({ baudRate = 115200 } = {}) {
    const p = new this.SP({ path: this.path, baudRate, autoOpen: false });
    await new Promise((res, rej) => p.open(e => (e ? rej(e) : res())));
    this.p = p;
    this.readable = new ReadableStream({
      start: c => {
        p.on('data', d => { try { c.enqueue(new Uint8Array(d)); } catch { /* reader gone */ } });
        p.on('close', () => { try { c.close(); } catch { /* already closed */ } });
      },
    });
  }
  get writable() {
    const p = this.p; if (!p) return null;
    // a new stream each time: esptool-js closes its writer after flushing, the port stays open
    return new WritableStream({ write: chunk => new Promise((res, rej) => p.write(Buffer.from(chunk), e => (e ? rej(e) : p.drain(res)))) });
  }
  async setSignals(s = {}) {
    const o = {};
    if (s.dataTerminalReady !== undefined) o.dtr = !!s.dataTerminalReady;
    if (s.requestToSend !== undefined) o.rts = !!s.requestToSend;
    if (s.break !== undefined) o.brk = !!s.break;
    if (!this.p || !Object.keys(o).length) return;
    await new Promise((res, rej) => this.p.set(o, e => (e ? rej(e) : res())));
  }
  async setBaudRate(baudRate) { await new Promise((res, rej) => this.p.update({ baudRate }, e => (e ? rej(e) : res()))); }
  getInfo() { return { usbVendorId: this.info.vendorId ? parseInt(this.info.vendorId, 16) : undefined, usbProductId: this.info.productId ? parseInt(this.info.productId, 16) : undefined }; }
  async close() {
    const p = this.p; this.p = null;
    if (p?.isOpen) await new Promise(res => p.close(() => res()));
    this.readable = null;
  }
}

const hex = s => Buffer.from(String(s ?? ''), 'utf8').toString('hex');
// the WiFi line for the board: name and password as hex, so spaces and any letter go through
export const wifiLine = (ssid, pass, fixed) => `WIFI ${hex(ssid)} ${hex(pass)}${fixed ? ' ' + String(fixed).trim() : ''}`;

// Talk to the board with the Skynet firmware on it over USB: send lines, wait for an answer that starts with a word
// keepDtr: a board on its own native USB (Grand Central, Feather M0) only sends when the Brain holds DTR on, so DTR is not dropped there
export async function talk(SerialPort, portPath, steps, log = () => {}, { keepDtr = false } = {}) {
  const p = new SerialPort({ path: portPath, baudRate: 115200, autoOpen: false });
  // a board on the chip's own USB port leaves the Brain for a moment when it restarts: try again for a few seconds
  for (let i = 0; ; i++) {
    try { await new Promise((res, rej) => p.open(e => (e ? rej(e) : res()))); break; } catch (e) { if (i >= 15) throw e; await new Promise(r => setTimeout(r, 500)); }
  }
  // a USB-serial board resets when DTR/RTS move on open: let it start
  await new Promise(r => p.set(keepDtr ? { dtr: true, rts: true } : { dtr: false, rts: false }, () => r()));
  let buf = ''; const lines = [];
  p.on('data', d => { buf += d.toString('latin1'); let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1); if (l.trim()) { lines.push(l); log(l); } } });
  const wait = async (re, ms) => {
    const end = Date.now() + ms;
    for (;;) {
      const i = lines.findIndex(l => re.test(l));
      if (i >= 0) return lines.splice(0, i + 1).pop();
      if (Date.now() > end) return null;
      await new Promise(r => setTimeout(r, 100));
    }
  };
  const send = l => new Promise(r => p.write(l + '\n', () => p.drain(r)));
  const out = {};
  try {
    await new Promise(r => setTimeout(r, 2500));
    for (const s of steps) {
      lines.length = 0;
      await send(s.line);
      out[s.key] = s.expect ? await wait(s.expect, s.ms ?? 4000) : null;
    }
  } finally { await new Promise(res => p.close(() => res())); }
  return out;
}

// Load the firmware: progress(text, percent) is called as it goes. Returns { chip, hello, net, wifi }.
// After the restart, a board on the chip's own USB port (Espressif's USB id 303A) can come back under another port name: find it
async function portAfter(SerialPort, portPath, portInfo) {
  const was = String(portInfo?.vendorId ?? '').toLowerCase() === '303a';
  if (!was || typeof SerialPort.list !== 'function') return portPath;
  for (let i = 0; i < 16; i++) {
    const l = await SerialPort.list().catch(() => []);
    if (l.some(x => x.path === portPath)) return portPath;
    const n = l.find(x => String(x.vendorId ?? '').toLowerCase() === '303a');
    if (n) return n.path;
    await new Promise(r => setTimeout(r, 500));
  }
  return portPath;
}

export async function loadFirmware({ SerialPort, portPath, portInfo, board = 'esp32', wifi = null, ethIp = '', progress = () => {}, esptool = null, dir = FW_DIR }) {
  const { ESPLoader, Transport } = esptool ?? await import('esptool-js');
  if (!FW_CHIPS[board]) throw new Error(`No Skynet firmware for the board ${board}`);
  const fw = firmwareFiles(fwDir(board, dir));
  const port = new NodeSerialPort(SerialPort, portPath, portInfo);
  const transport = new Transport(port, false);
  const terminal = { clean() {}, writeLine: t => progress(String(t), null), write: () => {} };
  const loader = new ESPLoader({ transport, baudrate: 460800, romBaudrate: 115200, terminal });
  let chip;
  try {
    progress('Connecting to the board (if it waits here, hold its BOOT button down a moment)', 0);
    chip = await loader.main();
    const why = chipProblem(board, loader.chip?.CHIP_NAME || chip);
    if (why) throw new Error(why);
    progress(`Found ${chip}. Writing the Skynet firmware ${fw.version}`, 1);
    await loader.writeFlash({
      fileArray: fw.files, flashSize: 'keep', flashMode: 'keep', flashFreq: 'keep', eraseAll: false, compress: true,
      calculateMD5Hash: img => crypto.createHash('md5').update(img).digest('hex'),      // each file read back and checked on the board
      reportProgress: (i, written, total) => {
        const done = fw.files.slice(0, i).reduce((t, f) => t + f.data.length, 0) + written * (fw.files[i].data.length / Math.max(1, total));
        const all = fw.files.reduce((t, f) => t + f.data.length, 0);
        progress(null, Math.min(99, Math.round(1 + 98 * done / all)));
      },
    });
    progress('Written. Starting the board', 99);
    // restart the board into the new firmware: EN (RTS) held low a moment, then let go, with BOOT (DTR) up (esptool's hard reset)
    await transport.setDTR(false);
    await transport.setRTS(true);
    await new Promise(r => setTimeout(r, 120));
    await transport.setRTS(false);
  } finally {
    try { await transport.disconnect(); } catch { /* closed */ }
  }
  // now the Skynet firmware runs: tell it which board it is on, then its WiFi
  progress('Setting the board up', 99);
  portPath = await portAfter(SerialPort, portPath, portInfo);
  const steps = [{ key: 'hello', line: 'HELLO', expect: /^HELLO /, ms: 6000 }, { key: 'board', line: `CFG BOARD ${board}`, expect: /^BOARD |^ERR/, ms: 3000 }];
  let r = await talk(SerialPort, portPath, steps, l => progress(`Board: ${l}`, null));
  if (r.board && /^BOARD /.test(r.board)) {     // it restarted to use the board kind
    await new Promise(res => setTimeout(res, 4000));
    r = { ...r, ...(await talk(SerialPort, portPath, [{ key: 'hello', line: 'HELLO', expect: /^HELLO /, ms: 6000 }], l => progress(`Board: ${l}`, null))) };
  }
  const quiet = l => progress(`Board: ${l.replace(/^WIFI [0-9a-f]+ [0-9a-f]*/i, 'WIFI ...')}`, null);
  let r2 = {};
  if (wifi?.ssid) {
    progress('Joining the WiFi (up to 40 seconds)', 99);
    r2 = await talk(SerialPort, portPath, [{ key: 'wifi', line: wifiLine(wifi.ssid, wifi.password, wifi.fixed), expect: /^WIFI (OK|FAIL)/, ms: 50000 }], quiet);
  }
  if (ethIp) {      // a fixed Ethernet address: the board restarts to use it
    const e = await talk(SerialPort, portPath, [{ key: 'eth', line: `ETHIP ${ethIp}`, expect: /^ETHIP (OK|FAIL)/, ms: 5000 }], quiet);
    r2.eth = e.eth ?? '';
    if (/^ETHIP OK/.test(r2.eth)) await new Promise(res => setTimeout(res, 6000));
  }
  // its address: Ethernet or WiFi can take a few seconds to get one
  const tries = Array.from({ length: 6 }, (_, i) => ({ key: 'net' + i, line: 'NET', expect: /^NET /, ms: 3000 }));
  const n = await talk(SerialPort, portPath, tries, quiet);
  r2.net = tries.map(t => n[t.key]).find(l => l && !/^NET\s+none/i.test(l)) ?? n.net0;
  const [net, via = ''] = (r2.net ?? '').replace(/^NET\s*/, '').trim().split(/\s+/);
  return { chip, version: fw.version, hello: r.hello ? r.hello.replace(/^HELLO\s*/, '') : '', wifi: r2.wifi ?? '', eth: r2.eth ?? '', net: net && net !== 'none' ? net : '', via: via.toLowerCase() };
}
