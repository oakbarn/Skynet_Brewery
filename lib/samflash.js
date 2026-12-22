// The Adafruit Grand Central M4 and Feather M0 loader (Rule 6.54): writes the Skynet board firmware onto the board over the Brain's USB, and
// reads its program memory for a backup first. Both boards have Adafruit's UF2 bootloader, which also talks SAM-BA (Microchip's monitor
// protocol, the one the Arduino IDE's bossac uses), so no Arduino IDE is needed and the bootloader is never touched.
//   The board restarts into its bootloader when its USB Port is opened at 1200 baud and closed (the "1200 baud touch"); it then comes back,
//   often under another USB Port name. In the bootloader:  N#  binary mode;  V#  its version;  S<addr>,<n>#  then n bytes into RAM;
//   X<addr>#  erase from addr to the end;  Y<ram>,0#  then Y<addr>,<n>#  write RAM to flash;  R<addr>,<n>#  read;  Z<addr>,<n>#  CRC16;
//   W<addr>,<value>#  write a word (the restart at the end).
import crypto from 'node:crypto';

// app: where the program starts (the bootloader is below it); ram: a free spot in RAM for each block; block: bytes per write
export const SAM = {
  grandCentral: { name: 'Adafruit Grand Central M4', chip: 'ATSAMD51P20', app: 0x4000, flash: 1024 * 1024, ram: 0x20010000, block: 4096, erase: 8192 },
  featherM0: { name: 'Adafruit Feather M0', chip: 'ATSAMD21G18', app: 0x2000, flash: 256 * 1024, ram: 0x20005000, block: 4096, erase: 256 },
};
const ADAFRUIT = '239a';
const hex8 = n => n.toString(16).toUpperCase().padStart(8, '0');

// CRC16-CCITT (XMODEM), what the bootloader's Z works out
export function crc16(data) {
  let c = 0;
  for (const b of data) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c;
}

// the 1200 baud touch, then the Port the bootloader comes back on (an Adafruit USB id that was not there, or the same name)
export async function touch1200(SerialPort, portPath, wait = ms => new Promise(r => setTimeout(r, ms))) {
  const before = (await SerialPort.list().catch(() => [])).map(x => x.path);
  const p = new SerialPort({ path: portPath, baudRate: 1200, autoOpen: false });
  await new Promise((res, rej) => p.open(e => (e ? rej(e) : res())));
  await new Promise(r => p.set({ dtr: false }, () => r()));
  await new Promise(r => p.close(() => r()));
  for (let i = 0; i < 30; i++) {
    await wait(250);
    const l = await SerialPort.list().catch(() => []);
    const fresh = l.find(x => String(x.vendorId ?? '').toLowerCase() === ADAFRUIT && !before.includes(x.path));
    if (fresh) return fresh.path;
    if (i > 8 && l.some(x => x.path === portPath)) return portPath;      // back under the same name
  }
  throw new Error('The board did not come back in its bootloader. Double-press its RESET button (the light pulses), then try again.');
}

export class SamBa {
  constructor(SerialPort, portPath) { this.SP = SerialPort; this.path = portPath; this.buf = Buffer.alloc(0); this.want = null; }
  async open() {
    this.p = new this.SP({ path: this.path, baudRate: 115200, autoOpen: false });
    for (let i = 0; ; i++) { try { await new Promise((res, rej) => this.p.open(e => (e ? rej(e) : res()))); break; } catch (e) { if (i > 12) throw e; await new Promise(r => setTimeout(r, 300)); } }
    this.p.on('data', d => { this.buf = Buffer.concat([this.buf, d]); this._check(); });
  }
  _check() { const w = this.want; if (w && w.test(this.buf)) { this.want = null; w.res(); } }
  async close() { if (this.p?.isOpen) await new Promise(r => this.p.close(() => r())); }
  write(data) { return new Promise((res, rej) => this.p.write(data, e => (e ? rej(e) : this.p.drain(res)))); }
  // send a command and wait until the answer is whole (test), at most ms
  async ask(text, test, ms = 3000) {
    this.buf = Buffer.alloc(0);
    const done = new Promise((res, rej) => { const t = setTimeout(() => { this.want = null; rej(new Error(`No answer from the bootloader (${text.slice(0, 1)})`)); }, ms); this.want = { test, res: () => { clearTimeout(t); res(); } }; });
    await this.write(Buffer.from(text, 'latin1'));
    this._check();
    await done;
    return this.buf;
  }
  async start() { await this.ask('N#', b => b.length >= 2, 2000); const v = await this.ask('V#', b => b.length >= 8, 2000); await new Promise(r => setTimeout(r, 150)); return this.buf.toString('latin1').replace(/[^\x20-\x7e]+/g, ' ').trim(); }
  async read(addr, n) { const b = await this.ask(`R${hex8(addr)},${hex8(n)}#`, x => x.length >= n, 10000); return b.subarray(0, n); }
  async crc(addr, n) { const b = await this.ask(`Z${hex8(addr)},${hex8(n)}#`, x => /Z[0-9A-Fa-f]+#/.test(x.toString('latin1')), 20000); return parseInt(/Z([0-9A-Fa-f]+)#/.exec(b.toString('latin1'))[1], 16); }
  async toRam(addr, data) { await this.write(Buffer.from(`S${hex8(addr)},${hex8(data.length)}#`, 'latin1')); await this.write(Buffer.from(data)); await new Promise(r => setTimeout(r, 5)); }
  async erase(addr) { await this.ask(`X${hex8(addr)}#`, b => b.includes('X\n\r'), 30000); }
  async flash(ram, addr, n) { await this.ask(`Y${hex8(ram)},0#`, b => b.includes('Y\n\r'), 3000); await this.ask(`Y${hex8(addr)},${hex8(n)}#`, b => b.includes('Y\n\r'), 5000); }
  async restart() { try { await this.write(Buffer.from('WE000ED0C,05FA0004#', 'latin1')); } catch { /* the board left at once */ } }
}

// Back up the board's program (from the end of the bootloader to the end of the flash). Resolves { board, chip, size, data, md5 }.
export async function backupSam({ SerialPort, portPath, board, progress = () => {}, Link = SamBa, touch = touch1200 }) {
  const m = SAM[board]; if (!m) throw new Error(`No loader for the board ${board}`);
  progress(`Restarting the ${m.name} into its bootloader to back it up`, 0);
  const s = new Link(SerialPort, await touch(SerialPort, portPath));
  await s.open();
  try {
    const v = await s.start();
    progress(`Bootloader: ${v}. Reading ${Math.round((m.flash - m.app) / 1024)} KB of program memory`, 1);
    const size = m.flash - m.app, data = Buffer.alloc(size), step = 16384;
    for (let a = 0; a < size; a += step) { data.set(await s.read(m.app + a, Math.min(step, size - a)), a); progress(null, Math.min(95, Math.round(1 + 94 * (a + step) / size))); }
    progress('Checking the copy against the board', 95);
    if (await s.crc(m.app, size) !== crc16(data)) throw new Error('The copy does not match the board\'s memory (a bad USB cable?).');
    return { board, chip: m.chip, size, data, md5: crypto.createHash('md5').update(data).digest('hex'), start: m.app, bootloader: v };
  } finally { await s.restart(); await s.close(); }
}

// Write the firmware (a .bin made for the app address) and check it with the bootloader's CRC. Resolves { bytes, port } (the board's
// Port after it restarts can be another name: the caller looks again).
export async function writeSam({ SerialPort, portPath, board, bin, progress = () => {}, Link = SamBa, touch = touch1200 }) {
  const m = SAM[board]; if (!m) throw new Error(`No loader for the board ${board}`);
  if (bin.length > m.flash - m.app) throw new Error(`The firmware is too big for the ${m.name}`);
  progress(`Restarting the ${m.name} into its bootloader`, 0);
  const bootPort = await touch(SerialPort, portPath);
  const s = new Link(SerialPort, bootPort);
  await s.open();
  try {
    const v = await s.start();
    progress(`Bootloader: ${v}. Erasing the old program`, 1);
    await s.erase(m.app);
    const data = Buffer.concat([Buffer.from(bin), Buffer.alloc((4 - (bin.length % 4)) % 4, 0xff)]);
    progress(`Writing ${Math.round(data.length / 1024)} KB`, 5);
    for (let a = 0; a < data.length; a += m.block) {
      const part = data.subarray(a, Math.min(a + m.block, data.length));
      await s.toRam(m.ram, part);
      await s.flash(m.ram, m.app + a, part.length);
      progress(null, Math.round(5 + 85 * (a + part.length) / data.length));
    }
    progress('Checking it', 90);
    if (await s.crc(m.app, data.length) !== crc16(data)) throw new Error('The board\'s memory does not match the firmware (a bad USB cable?). Load it again.');
    progress('Written. Starting the board', 98);
    return { bytes: data.length, bootPort };
  } finally { await s.restart(); await s.close(); }
}
