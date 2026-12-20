// The motorized valves an import found (OakBarn Brewery, 2026-12-19, his 4.12 Manifold picture: "This needs to be modified if an Import
// is made"; his 5.12 markup): the page says how many it found and asks How many additional Motorized Valves?, Does it have valves in the Manifold? on Yes, and How are the Motorized Valves
// operated? on 3 Wire on/off (2 Ports) when each one has its own Close Port (Rule 6.46 point 14)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importValveItems, importValveWords, importValveWiring } from '../public/setupinterview.js';
const items = [
  { key: 'VG|39', name: 'VGC_39_Back_Drain_On_B1', display: '', lbl: 'Back Drain', type: 'digitalOut', subtype: 'valve', port: '39', close: '38' },
  { key: 'MB|36', name: 'MB_36_do_RedPump_B1', display: 'Red Pump', type: 'digitalOut', subtype: 'pump', port: '36' },
  { key: 'VG|3', name: 'VGC_3_do_RedPumpValve_On_B1', display: '', type: 'digitalOut', subtype: 'valve', port: '3', close: '2' },
  { key: 'MB|57', name: 'Big Mac', display: '', type: 'temperature', port: '57' }];
assert.deepEqual(importValveItems(items).map(it => it.key), ['VG|39', 'VG|3']);      // never a pump or a probe
assert.equal(importValveItems(undefined).length, 0);
assert.equal(importValveWords(items), 'The Importer found 2 motorized valves. You can add more, but they will also need to be physically wired into your system.');
assert.match(importValveWords(items.slice(0, 1)), /found 1 motorized valve\. /);
assert.equal(importValveWords([]), '');
assert.equal(importValveWiring(items), 'separate');      // every one has its Close Port
assert.equal(importValveWiring([...items, { key: 'X|1', name: 'Valve', type: 'digitalOut', subtype: 'valve', port: '1' }]), '');      // one Port: not known
assert.equal(importValveWiring([]), '');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /ctx\.importValves = importValveItems\(r\.items\)/);
assert.match(app, /q\.id === 'mfMotor' && a\.potKind === 'import'/);
assert.match(app, /How many additional Motorized Valves\? /);
assert.match(app, /a\[q\.id\] = String\(impV \+ x\)/);
assert.match(app, /\['mfValves', 'mfMotorWiring'\]\.includes\(q\?\.id\)/);
console.log('importvalves ok');
// an import with no motorized valves skips How many Motorized Valves? (2026-12-19: "if none, skip"); no file read: asked as before
{ const { importNoValves, shownQuestions } = await import('../public/setupinterview.js');
  const a = { potKind: 'import', haveManifold: 'yes', mfValves: 'yes', mfMotor: '0' };
  assert.equal(importNoValves(a, { importRead: true, importValves: [] }), true);
  assert.equal(importNoValves(a, { importRead: true, importValves: items }), false);
  assert.equal(importNoValves(a, { importRead: false, importValves: [] }), false);
  assert.equal(importNoValves({ ...a, potKind: 'three' }, { importRead: true, importValves: [] }), false);
  const ids = ctx => shownQuestions(a, ctx).map(q => q.id);
  assert.ok(!ids({ importRead: true, importValves: [] }).includes('mfMotor'));
  assert.ok(ids({ importRead: true, importValves: items }).includes('mfMotor'));
  assert.ok(ids({}).includes('mfMotor'));
  assert.match(app, /if \(importNoValves\(a, ctx\) && a\.mfMotor !== '0'\)/);
  console.log('no imported valves skip ok'); }
