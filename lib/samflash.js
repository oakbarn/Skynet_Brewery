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

// a serial Port step that may never answer: on Windows a Port whose board has just restarted (gone from the USB) can leave set(),
// close() or write() waiting for ever, and the whole load with them (2026-12-31: a real Grand Central stayed at 0 % with its bootloader
// already on the USB). Every such step gets a time limit: within() stops with the words, quietly() just goes on.
export function within(promise, ms, words) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(words)), ms); })]).finally(() => clearTimeout(t));
}
const quietly = (promise, ms) => within(promise, ms, 'late').catch(() => {});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LIST_WORDS = 'This Brain\'s list of USB Ports did not answer. Unplug the board, plug it in again, then press Load again.';
// the Port list in a few words for the steps log: COM4 239A:8031, COM3 10C4:EA60
export const portWords = l => l.map(x => `${x.path}${x.vendorId ? ` ${String(x.vendorId).toUpperCase()}:${String(x.productId ?? '').toUpperCase()}` : ''}`).join(', ') || 'none';
export const listPorts = SerialPort => within(SerialPort.list(), 5000, LIST_WORDS).catch(() => []);
// an Adafruit board in its bootloader: Adafruit's USB id, and a product number below 0x8000 (Adafruit gives a board's bootloader the
// number of its program with the top bit off, for example 0x0031 and 0x8031 on a Grand Central)
export function isBootloader(x) {
  if (String(x?.vendorId ?? '').toLowerCase() !== ADAFRUIT) return false;
  const pid = parseInt(String(x.productId ?? ''), 16);
  return Number.isFinite(pid) && pid < 0x8000;
}

// The 1200 baud touch, then the Port the bootloader comes back on, the way the Arduino IDE does it (arduino-cli serialutils.Reset):
// the Port is opened at 1200 baud and closed (DTR is not set by hand on Windows: closing drops it, and a set() on a board that is
// already restarting can wait for ever); then for up to 10 seconds a Port that was not there a moment before (new, or gone and back),
// steady for 1 second. A board already in its bootloader (RESET pressed twice) is used as it is, with no touch.
// Resolves the bootloader's Port; throws with plain words.
export async function touch1200(SerialPort, portPath, wait = sleep, { progress = () => {}, platform = process.platform, settle = 1000, ms = 10000 } = {}) {
  const before = await listPorts(SerialPort);
  progress(`USB Ports: ${portWords(before)}`, null);
  const boot = before.filter(isBootloader);
  const picked = before.find(x => x.path === portPath);
  if (picked && isBootloader(picked)) { progress('The board is already in its bootloader', null); return portPath; }
  if (boot.length === 1 && !picked) { progress(`The board is already in its bootloader, on ${boot[0].path}`, null); return boot[0].path; }
  if (!picked && before.length) throw new Error(`The board is not on ${portPath} any more. Pick Look again in the USB Port list, pick its Port, then press Load again.`);
  try {
    const p = new SerialPort({ path: portPath, baudRate: 1200, autoOpen: false });
    await within(new Promise((res, rej) => p.open(e => (e ? rej(e) : res()))), 4000, `${portPath} did not open`);
    progress(`Opened ${portPath} at 1200 baud`, null);
    if (platform !== 'win32') await quietly(new Promise(r => p.set({ dtr: false }, () => r())), 2000);
    await quietly(new Promise(r => p.close(() => r())), 3000);      // the board may be gone already: never wait for it
    progress('Closed it: waiting for the bootloader (up to 10 seconds)', null);
  } catch (e) {
    throw new Error(`${portPath} could not be opened (${String(e?.message || e).replace(/^Error:\s*/, '')}). Close any other program that uses it (Board Talk, the Arduino IDE), or press the board's RESET button twice quickly, then press Load again.`);
  }
  let last = new Set(before.map(x => x.path));
  const deadline = Date.now() + ms + 1000;
  for (let i = 0; i < Math.ceil(ms / 250) && Date.now() < deadline; i++) {      // 40 x 250 ms = 10 seconds, even when the Port list is slow
    await wait(250);
    const now = await listPorts(SerialPort);
    const found = now.find(isBootloader) ?? now.find(x => !last.has(x.path));
    if (found) {
      await wait(settle);      // a bootloader Port can come and go once before it stays
      const check = await listPorts(SerialPort);
      if (check.some(x => x.path === found.path)) { progress(`Bootloader found on ${found.path}. USB Ports: ${portWords(check)}`, null); return found.path; }
    }
    last = new Set(now.map(x => x.path));
  }
  const end = await listPorts(SerialPort);
  progress(`No new Port after 10 seconds. USB Ports: ${portWords(end)}`, null);
  if (end.some(x => x.path === portPath)) return portPath;      // the Arduino IDE also tries the same name last
  throw new Error('The board did not come back in its bootloader. Press its RESET button twice quickly (on a Grand Central the larger light near RESET turns solid green; on a Feather M0 the red light fades in and out), pick Look again in the USB Port list, then press Load again.');
}

export class SamBa {
  constructor(SerialPort, portPath) { this.SP = SerialPort; this.path = portPath; this.buf = Buffer.alloc(0); this.want = null; }
  async open() {
    this.p = new this.SP({ path: this.path, baudRate: 115200, autoOpen: false });
    for (let i = 0; ; i++) {
      try { await within(new Promise((res, rej) => this.p.open(e => (e ? rej(e) : res()))), 3000, `The bootloader's Port ${this.path} did not open`); break; }
      catch (e) { if (i > 12) throw new Error(`The bootloader's Port ${this.path} could not be opened (${String(e?.message || e)}). Unplug the board, plug it in again, press its RESET button twice quickly, then press Load again.`); await sleep(300); }
    }
    this.p.on('data', d => { this.buf = Buffer.concat([this.buf, d]); this._check(); });
  }
  _check() { const w = this.want; if (w && w.test(this.buf)) { this.want = null; w.res(); } }
  async close() { if (this.p?.isOpen) await quietly(new Promise(r => this.p.close(() => r())), 3000); }
  write(data) { return within(new Promise((res, rej) => this.p.write(data, e => (e ? rej(e) : this.p.drain(res)))), this.writeMs ?? 5000, 'The board stopped taking data over USB'); }
  // send a command and wait until the answer is whole (test), at most ms
  async ask(text, test, ms = 3000) {
    this.buf = Buffer.alloc(0);
    let t;
    const done = new Promise((res, rej) => { t = setTimeout(() => { this.want = null; rej(new Error(`No answer from the bootloader (${text.slice(0, 1)})`)); }, ms); this.want = { test, res: () => { clearTimeout(t); res(); } }; });
    done.catch(() => {});      // a write that stops first is the error, never a loose one
    try { await this.write(Buffer.from(text, 'latin1')); } catch (e) { clearTimeout(t); this.want = null; throw e; }
    this._check();
    await done;
    return this.buf;
  }
  // Say hello to the bootloader the way bossac does on a USB board: empty whatever is waiting, N# (binary mode), then V# (its version)
  // must answer. N# gets NO answer from Adafruit's UF2 bootloader (uf2-samdx1 is built with USE_CDC_TERMINAL 0, so its "\n\r" reply
  // is left out; bossac never waits for it). Waiting for that answer is what stopped the first real Grand Central at 0 % (2026-12-31,
  // "No answer from the bootloader (N)"). V# answers "v1.1 [Arduino:XYZ] <date> <time>\n\r". DTR and RTS are held on, and V# is
  // asked again for up to about 2 minutes (the Port opened again now and then), each try in the steps log with the bytes that came.
  async start(log = () => {}, { tries = 24, gap = 1500 } = {}) {
    const words = b => b.toString('latin1').replace(/[^\x20-\x7e]+/g, ' ').trim();
    const hexOf = b => b.subarray(0, 24).toString('hex').replace(/(..)/g, '$1 ').trim();
    let lastErr = null;
    for (let i = 1; i <= tries; i++) {
      if (i > 1 && i % 6 === 1) { log(`Opening ${this.path} again`); await this.close(); await sleep(500); await this.open(); }
      if (this.p?.set) await quietly(new Promise(r => this.p.set({ dtr: true, rts: true }, () => r())), 1000);
      await sleep(i === 1 ? 300 : 100);
      if (this.buf.length) log(`The bootloader said first: ${hexOf(this.buf)}`);
      try {
        await this.write(Buffer.from('N#', 'latin1'));      // no answer is expected
        await sleep(100);
        await this.ask('V#', b => /\n\r/.test(b.toString('latin1')), 2000);
        await sleep(20);
        return words(this.buf);
      } catch (e) {
        lastErr = e;
        log(`No answer to V# yet (try ${i} of ${tries}${this.buf.length ? `, got: ${hexOf(this.buf)}` : ', nothing came back'}${/stopped taking/.test(e.message) ? ', the Port took no data' : ''}). If your antivirus asks about a drive, answer it.`);
      }
      await sleep(gap);
    }
    throw new Error(`The bootloader does not answer${lastErr && /stopped taking/.test(lastErr.message) ? ' (its USB Port takes no data)' : ''}. Answer any antivirus question about the board's drive, unplug the board and plug it in again, press its RESET button twice quickly (on a Grand Central the larger light near RESET turns solid green), then press Load again.`);
  }
  async read(addr, n) { const b = await this.ask(`R${hex8(addr)},${hex8(n)}#`, x => x.length >= n, 10000); return b.subarray(0, n); }
  async crc(addr, n) { const b = await this.ask(`Z${hex8(addr)},${hex8(n)}#`, x => /Z[0-9A-Fa-f]+#/.test(x.toString('latin1')), 20000); return parseInt(/Z([0-9A-Fa-f]+)#/.exec(b.toString('latin1'))[1], 16); }
  async toRam(addr, data) { await this.write(Buffer.from(`S${hex8(addr)},${hex8(data.length)}#`, 'latin1')); await this.write(Buffer.from(data)); await new Promise(r => setTimeout(r, 5)); }
  async erase(addr) { await this.ask(`X${hex8(addr)}#`, b => b.includes('X\n\r'), 30000); }
  async flash(ram, addr, n) { await this.ask(`Y${hex8(ram)},0#`, b => b.includes('Y\n\r'), 3000); await this.ask(`Y${hex8(addr)},${hex8(n)}#`, b => b.includes('Y\n\r'), 5000); }
  async restart() { if (!this.p?.isOpen) return; try { await within(this.write(Buffer.from('WE000ED0C,05FA0004#', 'latin1')), 2000, 'late'); } catch { /* the board left at once */ } }
}

// The two-step load (OakBarn Brewery, 2027-01-01: "Maybe add a delay before the load starts and say if external program asks to scan disk,
// answer no, and then another button to start the load", "and you might have to reset the board with double clicks"): the board is put
// into its bootloader (or the user double-presses RESET when it can't be), then nothing is written until ready() says Start.
// ready(find, first): first = the bootloader's Port found by the touch ('' = none); find() = the bootloader's Port now ('' = none),
// looked for again by itself. Resolves the Port to load on.
export async function loaderReady({ SerialPort, portPath, touch = touch1200, progress = () => {}, ready }) {
  let first = '';
  try { first = await touch(SerialPort, portPath, undefined, { progress }); }
  catch (e) { progress(String(e?.message || e), null); }
  const find = async () => {
    const l = await listPorts(SerialPort);
    const boot = l.find(x => x.path === first && isBootloader(x)) ?? l.find(isBootloader);
    return boot ? boot.path : first && l.some(x => x.path === first) ? first : '';
  };
  return ready(find, first ? await find() : '');
}

// Back up the board's program (from the end of the bootloader to the end of the flash). Resolves { board, chip, size, data, md5 }.
export async function backupSam({ SerialPort, portPath, board, progress = () => {}, Link = SamBa, touch = touch1200 }) {
  const m = SAM[board]; if (!m) throw new Error(`No loader for the board ${board}`);
  progress(`Restarting the ${m.name} into its bootloader to back it up`, 0);
  const s = new Link(SerialPort, await touch(SerialPort, portPath, undefined, { progress }));
  await s.open();
  try {
    const v = await s.start(t => progress(t, null));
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
export async function writeSam({ SerialPort, portPath, board, bin, progress = () => {}, Link = SamBa, touch = touch1200, ready = null, drive = null }) {
  const m = SAM[board]; if (!m) throw new Error(`No loader for the board ${board}`);
  if (bin.length > m.flash - m.app) throw new Error(`The firmware is too big for the ${m.name}`);
  progress(`Restarting the ${m.name} into its bootloader`, 0);
  const bootPort = ready ? await loaderReady({ SerialPort, portPath, touch, progress, ready }) : await touch(SerialPort, portPath, undefined, { progress });
  // drive: the second way (lib/uf2drive.js), when the bootloader's USB serial can't be opened or does not answer: the firmware is copied
  // onto the bootloader's own USB drive instead. Nothing has been erased at that point.
  const s = new Link(SerialPort, bootPort);
  let v;
  try {
    await s.open();
    progress(`Opened the bootloader on ${bootPort}`, null);
    v = await s.start(t => progress(t, null));
  } catch (e) {
    try { await s.close(); } catch { /* already closed */ }
    if (!drive) throw e;
    progress(`The bootloader's USB serial did not answer (${String(e?.message || e).split('. ')[0]}). Trying its USB drive instead`, null);
    const r = await drive({ board, bin, progress });
    return { bytes: r.bytes, bootPort, byDrive: r.drive };
  }
  try {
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
