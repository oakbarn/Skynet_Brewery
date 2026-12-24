// The Arduino Mega 2560's loader (Rule 6.54): writes the Skynet board firmware onto a Mega plugged into the Brain's USB, and reads its program
// memory for a backup first. The Mega's own bootloader talks STK500v2 (Atmel's AVR068 protocol), the same one the Arduino IDE (avrdude
// -c wiring) and BruControl's Firmware Tool use, so no Arduino IDE is needed and the bootloader is never touched.
//   message: 0x1B, sequence, size (2 bytes), 0x0E, the command, an XOR of every byte
// The board restarts into its bootloader when DTR moves (the USB-serial chip's reset), and listens for about a second.
import fs from 'node:fs';
import crypto from 'node:crypto';

export const MEGA = { signature: [0x1e, 0x98, 0x01], flash: 256 * 1024, boot: 8 * 1024, page: 256 };   // ATmega2560: 248 KB for programs
const CMD = { SIGN_ON: 0x01, LOAD_ADDRESS: 0x06, ENTER_PROG: 0x10, LEAVE_PROG: 0x11, PROGRAM_FLASH: 0x13, READ_FLASH: 0x14, READ_SIGNATURE: 0x1b };
const OK = 0x00;

// Intel HEX (what the Arduino tools make) into one block of bytes from address 0, empty bytes 0xFF
export function hexToBin(text) {
  const out = new Uint8Array(MEGA.flash).fill(0xff); let base = 0, top = 0;
  for (const raw of String(text).split(/\r?\n/)) {
    const l = raw.trim(); if (!l) continue;
    if (l[0] !== ':') throw new Error('Not an Intel HEX file');
    const b = Buffer.from(l.slice(1), 'hex'), n = b[0], addr = (b[1] << 8) | b[2], type = b[3];
    if (b.length !== n + 5) throw new Error('A broken line in the HEX file');
    if (b.reduce((t, x) => (t + x) & 0xff, 0) !== 0) throw new Error('A line of the HEX file fails its check');
    if (type === 0) { const at = base + addr; if (at + n > MEGA.flash) throw new Error('The HEX file is too big for a Mega'); out.set(b.subarray(4, 4 + n), at); top = Math.max(top, at + n); }
    else if (type === 1) break;
    else if (type === 2) base = ((b[4] << 8) | b[5]) << 4;
    else if (type === 4) base = ((b[4] << 8) | b[5]) << 16;
  }
  if (top > MEGA.flash - MEGA.boot) throw new Error('The program would write over the Mega\'s bootloader');
  return out.subarray(0, Math.ceil(top / MEGA.page) * MEGA.page);
}

export const frame = (seq, body) => {
  const m = Buffer.alloc(body.length + 6);
  m[0] = 0x1b; m[1] = seq & 0xff; m[2] = body.length >> 8; m[3] = body.length & 0xff; m[4] = 0x0e;
  Buffer.from(body).copy(m, 5);
  m[m.length - 1] = m.subarray(0, m.length - 1).reduce((x, y) => x ^ y, 0);
  return m;
};
// read whole answers out of what has come in so far: { bodies, rest }
export function unframe(buf) {
  const bodies = []; let b = buf;
  for (;;) {
    const i = b.indexOf(0x1b); if (i < 0) return { bodies, rest: Buffer.alloc(0) };
    b = b.subarray(i);
    if (b.length < 6) return { bodies, rest: b };
    const n = (b[2] << 8) | b[3];
    if (b[4] !== 0x0e || n > 600) { b = b.subarray(1); continue; }
    if (b.length < n + 6) return { bodies, rest: b };
    const m = b.subarray(0, n + 6);
    if (m.reduce((x, y) => x ^ y, 0) === 0) bodies.push({ seq: m[1], body: Buffer.from(m.subarray(5, 5 + n)) });
    b = b.subarray(n + 6);
  }
}

// One STK500v2 conversation on a serial port (serialport npm)
export class Stk500v2 {
  constructor(SerialPort, portPath) { this.SP = SerialPort; this.path = portPath; this.seq = 0; this.buf = Buffer.alloc(0); this.waiters = []; }
  async open() {
    this.p = new this.SP({ path: this.path, baudRate: 115200, autoOpen: false });
    await new Promise((res, rej) => this.p.open(e => (e ? rej(e) : res())));
    this.p.on('data', d => { this.buf = Buffer.concat([this.buf, d]); this._pump(); });
  }
  _pump() {
    const { bodies, rest } = unframe(this.buf); this.buf = rest;
    for (const a of bodies) { const w = this.waiters.find(x => x.seq === a.seq); if (w) { this.waiters.splice(this.waiters.indexOf(w), 1); w.res(a.body); } }
  }
  async reset() {          // DTR low then high: the USB-serial chip pulls RESET, the bootloader starts
    await new Promise(r => this.p.set({ dtr: false, rts: false }, () => r()));
    await new Promise(r => setTimeout(r, 250));
    await new Promise(r => this.p.set({ dtr: true, rts: true }, () => r()));
    await new Promise(r => setTimeout(r, 50));
    this.buf = Buffer.alloc(0);
  }
  send(body, ms = 1000) {
    const seq = this.seq = (this.seq + 1) & 0xff;
    return new Promise((res, rej) => {
      const w = { seq, res: b => { clearTimeout(t); res(b); } };
      const t = setTimeout(() => { this.waiters.splice(this.waiters.indexOf(w), 1); rej(new Error('no answer')); }, ms);
      this.waiters.push(w);
      this.p.write(frame(seq, body));
    });
  }
  async cmd(body, ms) {
    const a = await this.send(body, ms);
    if (a[0] !== body[0] || a[1] !== OK) throw new Error(`The Mega's bootloader refused command 0x${body[0].toString(16)}`);
    return a;
  }
  async close() { if (this.p?.isOpen) await new Promise(r => this.p.close(() => r())); }

  // reach the bootloader (it listens about a second after the reset), check it is a Mega 2560
  async start(progress = () => {}) {
    for (let tries = 0; tries < 4; tries++) {
      await this.reset();
      for (let i = 0; i < 8; i++) {
        let a = null;
        try { a = await this.send([CMD.SIGN_ON], 200); } catch { /* not yet */ }
        if (a?.[0] === CMD.SIGN_ON && a[1] === OK) { await this._prog(); return await this._sig(); }      // (a wrong chip throws its own reason)
      }
      progress('The bootloader did not answer yet. Trying again', null);
    }
    throw new Error('The Mega\'s bootloader did not answer. Check the USB cable, pick the right USB Port, and close any program that uses it (the Arduino IDE, BruControl).');
  }
  async _prog() { await this.cmd([CMD.ENTER_PROG, 200, 100, 25, 32, 0, 0x53, 3, 0xac, 0x53, 0, 0]); }
  async _sig() {
    const sig = [];
    for (let i = 0; i < 3; i++) sig.push((await this.cmd([CMD.READ_SIGNATURE, 4, 0x30, 0, i, 0]))[2]);
    if (sig.join() !== MEGA.signature.join()) throw new Error(`This board is not an Arduino Mega 2560 (its chip says ${sig.map(x => x.toString(16).padStart(2, '0')).join(' ')}). Pick its own Board.`);
    return sig;
  }
  async address(byteAddr) { const w = byteAddr >>> 1; await this.cmd([CMD.LOAD_ADDRESS, 0x80 | ((w >>> 24) & 0x7f), (w >>> 16) & 0xff, (w >>> 8) & 0xff, w & 0xff]); }
  async readPage(byteAddr, n = MEGA.page) {
    await this.address(byteAddr);
    const a = await this.cmd([CMD.READ_FLASH, n >> 8, n & 0xff, 0x20], 2000);
    return a.subarray(2, 2 + n);
  }
  async writePage(byteAddr, data) {
    await this.address(byteAddr);
    await this.cmd([CMD.PROGRAM_FLASH, data.length >> 8, data.length & 0xff, 0xc1, 10, 0x40, 0x4c, 0x20, 0, 0, ...data], 3000);
  }
  async leave() { try { await this.cmd([CMD.LEAVE_PROG, 1, 1]); } catch { /* the board starts anyway after its timeout */ } }
}

// Back up a Mega: the whole program memory (248 KB, not the bootloader), read twice and compared (so a byte lost on the cable is caught).
// Resolves { board, chip, size, data, md5 }; throws with the reason.
export async function backupMega({ SerialPort, portPath, board = 'mega', progress = () => {}, Link = Stk500v2 }) {
  const s = new Link(SerialPort, portPath);
  await s.open();
  try {
    progress('Connecting to the Mega to back it up', 0);
    await s.start(progress);
    const size = MEGA.flash - MEGA.boot, data = Buffer.alloc(size);
    progress(`Found an Arduino Mega 2560. Reading its ${size / 1024} KB of program memory`, 1);
    for (let a = 0; a < size; a += MEGA.page) {
      data.set(await s.readPage(a), a);
      if (a % 8192 === 0) progress(null, Math.min(90, Math.round(1 + 89 * a / size)));
    }
    progress('Checking the copy against the board', 90);
    for (let a = 0; a < size; a += MEGA.page * 16) {           // every 16th page read again
      if (!Buffer.from(await s.readPage(a)).equals(data.subarray(a, a + MEGA.page))) throw new Error('The copy does not match the board\'s memory (a bad USB cable?).');
    }
    await s.leave();
    return { board, chip: 'ATmega2560', size, data, md5: crypto.createHash('md5').update(data).digest('hex') };
  } finally { await s.close(); }
}

// Write the firmware (an Intel HEX file, or bin: the bytes of a backup from address 0) and read every page back. Resolves { pages }.
export async function writeMega({ SerialPort, portPath, hex, bin: raw, progress = () => {}, Link = Stk500v2 }) {
  if (raw && (raw.length % MEGA.page || raw.length > MEGA.flash - MEGA.boot)) throw new Error('This backup does not fit a Mega\'s program memory');
  const bin = raw ? new Uint8Array(raw) : hexToBin(hex), s = new Link(SerialPort, portPath);
  await s.open();
  try {
    progress('Connecting to the Mega (it restarts into its bootloader)', 0);
    await s.start(progress);
    const pages = bin.length / MEGA.page;
    progress(`Found an Arduino Mega 2560. Writing ${Math.round(bin.length / 1024)} KB`, 1);
    for (let i = 0; i < pages; i++) { await s.writePage(i * MEGA.page, bin.subarray(i * MEGA.page, (i + 1) * MEGA.page)); progress(null, Math.round(1 + 70 * (i + 1) / pages)); }
    progress('Reading it back to check it', 71);
    for (let i = 0; i < pages; i++) {
      const got = Buffer.from(await s.readPage(i * MEGA.page));
      if (!got.equals(Buffer.from(bin.subarray(i * MEGA.page, (i + 1) * MEGA.page)))) throw new Error(`The board's memory does not match the firmware at 0x${(i * MEGA.page).toString(16)} (a bad USB cable?). Load it again.`);
      progress(null, Math.round(71 + 27 * (i + 1) / pages));
    }
    await s.leave();
    return { pages };
  } finally { await s.close(); }
}

export const readHex = f => fs.readFileSync(f, 'utf8');
