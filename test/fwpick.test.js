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
console.log('fwpick: all tests passed');
