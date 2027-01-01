// A Grand Central / Feather M0 load always ends (2026-12-31: the first real Grand Central load stayed at 0 % with the board already in
// its bootloader, and every later Load said "A board is being loaded now"). Tested against a pretend Windows USB list:
// - the 1200 baud touch never waits for set() or close() on a board that has left the USB, and sets no DTR on Windows (as the Arduino IDE)
// - a board already in its bootloader (RESET pressed twice) is used as it is, with no touch, even under another Port name
// - a Port name still listed after the board left is not taken while the bootloader comes back under a new name
// - a write that never ends stops with plain words, never a loose error; the last guard stops a load that does not move
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { touch1200, isBootloader, within, SamBa } from '../lib/samflash.js';
import { guardLoad, loadBoard } from '../lib/boardflash.js';
import { talk } from '../lib/espflash.js';

const fast = () => new Promise(r => setImmediate(r));
const app = (path, pid = '8031') => ({ path, vendorId: '239A', productId: pid, manufacturer: 'Microsoft' });
const boot = path => app(path, '0031');

assert.ok(isBootloader(boot('COM5')) && !isBootloader(app('COM4')) && !isBootloader({ path: 'COM3', vendorId: '10C4', productId: '0031' }));

// 1. Windows: the board restarts at once, set() is never called, close() never answers: the bootloader's new Port is still found
{
  const seen = [];
  let lists = 0;
  class SP {
    static async list() { lists++; return lists <= 1 ? [app('COM4'), { path: 'COM3' }] : lists <= 4 ? [app('COM4'), { path: 'COM3' }] : [{ path: 'COM3' }, boot('COM5')]; }
    constructor(o) { seen.push(['new', o.path, o.baudRate]); }
    open(cb) { seen.push(['open']); cb(); }
    set(o, cb) { seen.push(['set']); }      // never answers
    close(cb) { seen.push(['close']); }     // never answers (the Port has gone)
  }
  const t0 = Date.now();
  const p = await touch1200(SP, 'COM4', fast, { platform: 'win32', settle: 0 });
  assert.equal(p, 'COM5', 'the bootloader on its new Port');
  assert.deepEqual(seen.map(x => x[0]), ['new', 'open', 'close'], 'no DTR set on Windows, close not waited for');
  assert.equal(seen[0][2], 1200);
  assert.ok(Date.now() - t0 < 4500, 'a close that never answers holds it at most 3 seconds');
}
// 2. on Linux / Mac the DTR is set Off, but a set() that never answers does not hold it
{
  const seen = []; let lists = 0;
  class SP {
    static async list() { lists++; return lists === 1 ? [app('/dev/ttyACM0')] : [boot('/dev/ttyACM1')]; }
    open(cb) { cb(); } set() { seen.push('set'); } close(cb) { seen.push('close'); cb(); }
  }
  assert.equal(await touch1200(SP, '/dev/ttyACM0', fast, { platform: 'linux', settle: 0 }), '/dev/ttyACM1');
  assert.deepEqual(seen, ['set', 'close']);
}
// 3. already in its bootloader: no touch at all, on the same Port or (RESET pressed twice) on the only bootloader Port there is
{
  let opened = 0;
  class SP { static async list() { return SP.ports; } open(cb) { opened++; cb(); } set(o, cb) { cb(); } close(cb) { cb(); } }
  SP.ports = [boot('COM4'), { path: 'COM3' }];
  const said = [];
  assert.equal(await touch1200(SP, 'COM4', fast, { progress: t => said.push(t), settle: 0 }), 'COM4');
  assert.match(said[0], /^USB Ports: COM4 239A:0031, COM3$/); assert.match(said[1], /already in its bootloader/);
  SP.ports = [boot('COM6'), { path: 'COM3' }];
  assert.equal(await touch1200(SP, 'COM4', fast, { settle: 0 }), 'COM6', 'the picked Port has gone: the bootloader is on COM6');
  assert.equal(opened, 0, 'nothing opened at 1200 baud');
  SP.ports = [{ path: 'COM3' }];
  await assert.rejects(touch1200(SP, 'COM4', fast, { settle: 0 }), /not on COM4 any more/);
}
// 4. the old name still listed for a while (Windows is slow to drop it): the new bootloader Port wins, not the stale name
{
  let lists = 0;
  class SP {
    static async list() { lists++; return lists < 15 ? [app('COM4')] : [app('COM4'), { path: 'COM5', vendorId: '239A', productId: '0031' }]; }
    open(cb) { cb(); } close(cb) { cb(); }
  }
  assert.equal(await touch1200(SP, 'COM4', fast, { platform: 'win32', settle: 0 }), 'COM5');
}
// 5. gone and back under the same name counts as new (what the Arduino IDE does), but only once it is steady
{
  let lists = 0;
  class SP {
    static async list() { lists++; return lists === 1 ? [{ path: 'COM4' }] : lists < 5 ? [] : [{ path: 'COM4' }]; }
    open(cb) { cb(); } close(cb) { cb(); }
  }
  assert.equal(await touch1200(SP, 'COM4', fast, { platform: 'win32', settle: 0 }), 'COM4');
}
// 6. a Port that can't be opened, and a board that never comes back: plain words
{
  class Busy { static async list() { return [app('COM4')]; } open(cb) { cb(new Error('Access denied')); } }
  await assert.rejects(touch1200(Busy, 'COM4', fast, { settle: 0 }), /COM4 could not be opened \(Access denied\)\. Close any other program/);
  class Gone { static async list() { Gone.n = (Gone.n ?? 0) + 1; return Gone.n === 1 ? [{ path: 'COM4' }] : []; } open(cb) { cb(); } close(cb) { cb(); } }
  await assert.rejects(touch1200(Gone, 'COM4', fast, { settle: 0 }), /did not come back in its bootloader\. Press its RESET button twice/);
  class Never { static list() { return new Promise(() => {}); } open(cb) { cb(); } close(cb) { cb(); } }
  const t0 = Date.now();
  await assert.rejects(touch1200(Never, 'COM4', fast, { settle: 0, ms: 250 }), /could not be opened|did not come back/);
  assert.ok(Date.now() - t0 < 20000, 'a Port list that never answers holds it at most 5 seconds a look');
}
// 7. a write that never ends: ask() stops with words (no loose error left behind)
{
  let loose = 0; const onLoose = () => loose++;
  process.on('unhandledRejection', onLoose);
  const s = new SamBa(null, 'COM5');
  s.p = { isOpen: true, write() {}, drain() {}, close(cb) {} };
  s.writeMs = 150;
  await assert.rejects(s.ask('N#', b => b.length >= 2, 100), /stopped taking data over USB/);
  await new Promise(r => setTimeout(r, 300));
  assert.equal(loose, 0, 'the answer timer never throws on its own');
  await s.close();      // a close that never answers does not hold it either (at most 3 s)
  process.off('unhandledRejection', onLoose);
  await assert.rejects(within(new Promise(() => {}), 20, 'too slow'), /too slow/);
}
// 8. the last guard: a load that stops moving ends with the last step and what to do; one that moves is left alone
{
  const job = { percent: 0, lines: ['Writing the Skynet firmware gc-1.1', 'Restarting the Adafruit Grand Central M4 into its bootloader'] };
  await assert.rejects(guardLoad(new Promise(() => {}), job, { stallMs: 60, tick: 10 }),
    /stopped answering for 0 seconds \(at: Restarting the Adafruit Grand Central M4 into its bootloader\)\. Unplug the board's USB cable/);
  const moving = { percent: 0, lines: [] };
  const iv = setInterval(() => moving.percent++, 5);
  const v = await guardLoad(new Promise(r => setTimeout(() => r('done'), 150)), moving, { stallMs: 60, tick: 10 });
  clearInterval(iv);
  assert.equal(v, 'done');
  await assert.rejects(guardLoad(new Promise(() => {}), { percent: 0, lines: [] }, { stallMs: 1e6, maxMs: 30, tick: 10 }), /took longer than/);
  await assert.rejects(guardLoad(Promise.reject(new Error('own words')), { percent: 0, lines: [] }), /own words/);
}
// 9. after the load, a Grand Central is talked to with DTR held on (its native USB sends nothing while DTR is off); an ESP32 keeps DTR off
{
  const sets = [];
  class SP { constructor() { this.h = {}; } open(cb) { cb(); } set(o, cb) { sets.push(o); cb(); } on(e, f) { this.h[e] = f; }
    write(l, cb) { if (/^HELLO/.test(l)) setImmediate(() => this.h.data(Buffer.from('HELLO GC-1A2B gc-1.1\n'))); cb(); } drain(cb) { cb(); } close(cb) { cb(); } }
  const r = await talk(SP, 'COM5', [{ key: 'hello', line: 'HELLO', expect: /^HELLO /, ms: 1000 }], () => {}, { keepDtr: true });
  assert.match(r.hello, /gc-1.1/); assert.deepEqual(sets[0], { dtr: true, rts: true });
  let opts = null;
  const res = await loadBoard({ board: 'grandCentral', SerialPort: { list: async () => [] }, portPath: 'COM5', writeSam: async () => ({}),
    talkTo: async (sp, pp, steps, log, o) => { opts = o; return { hello: 'HELLO GC-1A2B gc-1.1', net0: 'NET none' }; } });
  assert.equal(opts.keepDtr, true); assert.equal(res.port, 'COM5');
}
// 10. a bootloader that says nothing for a while (an antivirus reading its drive), then answers V#: the load goes on, each try logged
{
  let opens = 0, vAsked = 0;
  class Slow extends EventEmitter {
    constructor() { super(); this.isOpen = false; }
    open(cb) { opens++; this.isOpen = true; cb(); } close(cb) { this.isOpen = false; cb?.(); } set(o, cb) { cb(); } drain(cb) { cb(); }
    write(d, cb) { const t = Buffer.from(d).toString('latin1'); if (t === 'V#' && ++vAsked >= 3) setImmediate(() => this.emit('data', Buffer.from('v1.1 [Arduino:XYZ] Jun 10 2020\n\r\0', 'latin1'))); cb?.(); }
  }
  const s = new SamBa(Slow, 'COM5'); await s.open();
  const said = [];
  const v = await s.start(t => said.push(t), { tries: 5, gap: 10 });
  assert.match(v, /^v1\.1 \[Arduino:XYZ\]/);
  assert.equal(said.filter(l => /No answer to V# yet \(try \d of 5, nothing came back\)/.test(l)).length, 2);
  class Dead extends Slow { write(d, cb) { cb?.(); } }
  const d = new SamBa(Dead, 'COM5'); await d.open();
  const t0 = Date.now(), log2 = [];
  await assert.rejects(d.start(t => log2.push(t), { tries: 7, gap: 10 }), /The bootloader does not answer\. Answer any antivirus question/);
  assert.ok(log2.includes('Opening COM5 again'), 'the Port is opened again now and then');
  assert.ok(Date.now() - t0 < 30000);
}
// 11. the two-step load: nothing is written until Start; no bootloader at first = it waits for a double-press of RESET and finds it
{
  const { loaderReady } = await import('../lib/samflash.js');
  let ports = [app('COM4')];
  const SP = { list: async () => ports };
  const said = [];
  const failTouch = async () => { throw new Error('The board did not come back in its bootloader.'); };
  const got = await loaderReady({ SerialPort: SP, portPath: 'COM4', touch: failTouch, progress: t => said.push(t), ready: async (find, first) => {
    assert.equal(first, '', 'no bootloader yet');
    assert.equal(await find(), '');
    ports = [boot('COM7')];      // the user double-pressed RESET
    return find();
  } });
  assert.equal(got, 'COM7'); assert.match(said[0], /did not come back/);
  // writeSam with ready: the touch's Port is offered, and nothing is erased before ready answers
  const order = [];
  const { writeSam } = await import('../lib/samflash.js');
  class L { constructor(sp, p) { order.push('link ' + p); } async open() {} async start() { return 'v1.1'; } async erase() { order.push('erase'); } async toRam() {} async flash() {} async crc() { return -1; } async restart() {} async close() {} }
  ports = [boot('COM5')];
  await assert.rejects(writeSam({ SerialPort: SP, portPath: 'COM4', board: 'grandCentral', bin: Buffer.alloc(8), Link: L, touch: async () => 'COM5',
    ready: async (find, first) => { order.push('ready ' + first); return first; } }), /does not match/);
  assert.deepEqual(order.slice(0, 3), ['ready COM5', 'link COM5', 'erase']);
  // the last guard has no clock while it waits for Start
  const job = { percent: 0, lines: [], waiting: true };
  let done = false;
  const g = guardLoad(new Promise(r => setTimeout(() => { done = true; r('ok'); }, 200)), job, { stallMs: 50, maxMs: 80, tick: 10 });
  assert.equal(await g, 'ok'); assert.ok(done);
}
console.log('samstuck: all tests passed');
