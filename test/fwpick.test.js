// ⚡ Load firmware opens on the Interface's own board, and the Latest firmware tick is Skynet's alone (OakBarn Brewery, 2027-01-01: "I added
// a board. It knows the type from what I added. This should default to the type", "a Tick mark ... When Ticked, it is the one to get the
// firmware. and another Tick Latest Firmware loaded"; Rule 6.34).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fwVersionOf, fwPickInterface, fwLatestState } from '../public/fwpick.js';

assert.equal(fwVersionOf('GC-1A2B gc-1.1'), 'gc-1.1');
assert.equal(fwVersionOf('ESP32-77AA esp32-1.4'), 'esp32-1.4');
assert.equal(fwVersionOf('MEGA-0001 mega-1.1 extra'), 'mega-1.1');
assert.equal(fwVersionOf('BruControl 46'), '');
assert.equal(fwVersionOf(''), '');

const loadable = ['esp32', 'mega', 'grandCentral', 'featherM0'];
const devs = [{ name: 'Main Brewery', board: 'grandCentral' }, { name: 'Pi', board: 'pi4' }];
assert.equal(fwPickInterface(devs, '', loadable).name, 'Main Brewery', 'one board that can get it: that one, no tick needed');
const two = [...devs, { name: 'Ferm', board: 'esp32' }];
assert.equal(fwPickInterface(two, '', loadable), null, 'two: none until one is ticked');
assert.equal(fwPickInterface(two, 'Ferm', loadable).board, 'esp32');
assert.equal(fwPickInterface(two, 'Pi', loadable), null, 'a Pi has no firmware to load');
assert.equal(fwPickInterface([], 'x', loadable), null);

assert.equal(fwLatestState({ hello: 'GC-1A2B gc-1.1', latest: 'gc-1.1' }).state, 'latest');
assert.deepEqual(fwLatestState({ hello: 'GC-1A2B gc-1.0', latest: 'gc-1.1' }), { state: 'older', text: 'Older: gc-1.0 (latest gc-1.1)' });
assert.equal(fwLatestState({ hello: '', latest: 'gc-1.1' }).state, 'unknown');
assert.equal(fwLatestState({ hello: '', latest: 'gc-1.1', loaded: { version: 'gc-1.1' } }).state, 'latest', 'a load here counts until the board answers');
assert.equal(fwLatestState({ hello: 'GC-1A2B gc-1.0', latest: 'gc-1.1', loaded: { version: 'gc-1.1' } }).state, 'older', 'what the board says wins');
assert.equal(fwLatestState({ hello: 'something else', latest: 'gc-1.1' }).state, 'none');
assert.equal(fwLatestState({ hello: 'GC-1 gc-1.1', latest: '' }).state, 'n/a');

// the page: two columns, the Load next tick before its words (one space), the Brain's pick endpoint and the Latest record after a load
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.ok(/>Load next<\/th><th [^>]*>Latest firmware<\/th>/.test(html));
assert.ok(/h\('label', \{ class: 'tickLbl' \}, h\('input', \{ type: 'checkbox'[\s\S]{0,400}?\}\) \}\), ' Load next'\)/.test(app), 'the tick comes before its words');
assert.ok(/fwPickInterface\(S\.config\.devices, S\.config\.fwNext/.test(app), 'the dialog opens on the picked Interface');
assert.ok(server.includes("'/ui/firmware/pick'"));
assert.ok(server.includes('store.config.fwLoaded = {'));
assert.ok(fs.readFileSync(new URL('../lib/hardware.js', import.meta.url), 'utf8').includes('dev.hello = line.slice(6)'));

// the Done page: which Interface the loaded board takes the place of (2027-01-01: "abenaki has 3 esp-32 so he would need to know which one")
import { fwUseRows } from '../public/fwpick.js';
{
  const devices = [{ id: 'HS', name: 'Hot Side', board: 'esp32', connection: 'esp32' }, { id: 'CS', name: 'Cold Side', board: 'esp32', connection: 'esp32' },
    { id: 'FM', name: 'Fermentation', board: 'esp32', connection: 'serial', port: 'COM6' }, { id: 'VGC', name: 'Valves', board: 'grandCentral', connection: 'serial', port: 'COM4' }];
  const elements = [{ device: 'Hot Side' }, { device: 'Hot Side' }, { device: 'Cold Side' }];
  const live = n => ({ 'Hot Side': { hello: 'ESP32-11AA esp32-1.4' }, 'Cold Side': { hello: '' }, Fermentation: { hello: 'BruControl 46' } })[n];
  const u = fwUseRows({ devices, board: 'esp32', elements, live, latest: 'esp32-1.4', next: 'Cold Side', links: { esp32: 'WiFi', serial: 'USB' }, newName: 'ESP32-77AA' });
  assert.deepEqual(u.rows.map(r => r.name), ['Hot Side', 'Cold Side', 'Fermentation'], 'only Interfaces of the same board');
  assert.equal(u.rows[0].label, 'HS Hot Side: WiFi, 2 Devices, Skynet firmware esp32-1.4');
  assert.equal(u.rows[1].label, 'CS Cold Side: WiFi, 1 Device, firmware not known yet');
  assert.equal(u.rows[2].label, 'FM Fermentation: USB COM6, 0 Devices, no Skynet firmware');
  assert.equal(u.rows[0].other, 'ESP32-11AA', 'another board already has the firmware there: asked first');
  assert.equal(u.rows[1].other, ''); assert.equal(u.rows[2].other, '');
  assert.equal(u.start, 'Cold Side', 'starts on the Load next tick');
  assert.equal(fwUseRows({ devices, board: 'esp32', elements, live, latest: 'esp32-1.4' }).start, '', 'no tick: Choose');
  assert.equal(fwUseRows({ devices, board: 'esp32', live: () => ({ hello: 'ESP32-11AA esp32-1.4' }), latest: 'esp32-1.4', newName: 'ESP32-11AA' }).rows[0].other, '', 'the same board loaded again: no question');
  assert.equal(fwUseRows({ devices, board: 'mega' }).rows.length, 0);
  // the page: Use it for ... first with the focus and its meaning; then Add as a new Interface; the pop-up with a drop-down and OK
  assert.ok(/'🔌 Use it for an Interface I already have…'\);\s*setTimeout\(\(\) => useBtn\.focus\(\), 50\);\s*return \[h\('p', \{ class: 'fwWay' \}, useBtn,[\s\S]{0,200}stay as they are\.'\)\), addLine\]/.test(app), 'Use it for first, with the focus');
  assert.ok(app.includes("'This is an extra board: a new Interface, with no Devices yet.'"));
  assert.ok(/chooseDrop\('Which Interface is this board\?', rows\.map\(x => \[x\.label, x\.name\]\), start \|\| undefined, 'Choose',/.test(app));
  assert.ok(app.includes('write the Interface ID on the board once it is picked'));
  assert.ok(/if \(row\?\.other && await choose\(/.test(app), 'ask first when another board has the firmware');
}
// the Latest firmware tick after a load with no Load next tick: the Interface of that board on that USB Port; and after Use it for
assert.ok(server.includes("sameBoard.find(d => d.connection === 'serial' && String(d.port ?? '').toLowerCase() === portPath.toLowerCase())?.name"));
assert.ok(server.includes("'/ui/firmware/loaded'") && /const r = fwJob && !fwJob\.running && fwJob\.result;/.test(server), 'the version is the Brain\'s own record');
assert.ok(app.includes("await api('POST', '/ui/firmware/loaded', { name: made })"));
// the Connection column: the real link on one line (2027-01-01: "is it possible on this to show the Connection")
assert.ok(app.includes("if (!d.port) return `${kind}, no Port picked`;") && app.includes("`${kind} ${d.port}${gone ? ' (not plugged in)' : ''}`"));
assert.ok(app.includes("class: 'connCell'") && fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8').includes('#devBody td.connCell { white-space: nowrap; }'));
// a sample's pretend Mega has no board saved (2027-01-01: his second Mega was offered only Add as an Interface)
assert.deepEqual(fwUseRows({ devices: [{ id: 'BM', name: 'Brewery Mega', connection: 'simulator', realConnection: 'serial' }], board: 'mega' }).rows.map(r => r.name), ['Brewery Mega']);
assert.ok(app.includes('const same = S.config.devices.filter(d => canSwap(boardOf(d), w.board));'));
console.log('fwpick: all tests passed');
