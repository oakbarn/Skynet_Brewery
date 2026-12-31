// A Grand Central / Feather M0 load always ends (2026-12-31: the first real Grand Central load stayed at 0 % with the board already in
// its bootloader, and every later Load said "A board is being loaded now"). Tested against a pretend Windows USB list:
// - the 1200 baud touch never waits for set() or close() on a board that has left the USB, and sets no DTR on Windows (as the Arduino IDE)
// - a board already in its bootloader (RESET pressed twice) is used as it is, with no touch, even under another Port name
// - a Port name still listed after the board left is not taken while the bootloader comes back under a new name
// - a write that never ends stops with plain words, never a loose error; the last guard stops a load that does not move
import assert from 'node:assert/strict';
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
console.log('samstuck: all tests passed');
