// A probe taken off a vessel never comes back (OakBarn Brewery, 2026-12-28: "I went back and changed to none for the probe on the BK and then
// jumped here with the blue hot spot but it was not updated here"): unticking the last part of Vessel 2 and on put the Hot Side Vessel Default's
// parts back (its probe too), so Match each Device to a Port still listed it. The Default fills a parts page only on its first showing, never
// once answered, and never with a probe when 4. Probe Type is None. A step of the strip saves the answers before it jumps
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deviceList, devPortsClean, partsClean } from '../public/setupinterview.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
// the seed block of the parts page, run as it is in app.js
const at = app.indexOf('if (!partsSeeded.has(q.id)) {'); assert.ok(at > 0, 'the parts page seeds once');
const end = app.indexOf('persist(); } }', at) + 'persist(); } }'.length;
const seed = new Function('q', 'v', 'a', 'answered', 'partsSeeded', 'S', 'isVesselOne', 'partsClean', 'spotTakenBy', 'persist', app.slice(at, end));
const run = (v, a, answered = new Set(), seeded = new Set()) => { seed({ id: 'v3Parts' }, v, a, answered, seeded, { config: { brewDefaults: { hsvParts: { probe: 'fmlc', sight: 'left' } } } },
  x => x === 'vessel' || x === 'v1', partsClean, () => null, () => { }); return v; };
assert.deepEqual(run({}, {}), { probe: 'fmlc', sight: 'left' }, 'a new vessel starts on the Default');
const seeded = new Set(), v = run({ probe: 'fmlc' }, {}, new Set(), seeded); delete v.probe;
assert.deepEqual(run(v, {}, new Set(), seeded), {}, 'its last part unticked: nothing comes back');
assert.deepEqual(run({}, {}, new Set(['v3Parts'])), {}, 'answered with nothing ticked stays nothing');
assert.deepEqual(run({}, { v3Box: { tempKind: 'none' } }), { sight: 'left' }, '4. Probe Type None: no probe from the Default');
// the Boil Kettle's probe off: its row leaves the list, and a saved one is dropped (its Port free again)
const a = { vesselCount: '3', v3Use: 'bk', v3Label: 'Boil Kettle', v3Heat: 'noheat', automation: 'wired', v3Parts: { probe: 'fmlc' },
  interfaceCount: '1', iface1: { name: 'Mega1', id: 'A1', board: 'mega', connection: 'simulator' } };
assert.ok(deviceList(a).some(x => x.id === 'v3_probe'));
const saved = { v3_probe: { name: 'BK_Temp', device: 'Mega1', type: 'temperature', channel: '4', probeIndex: '1' } };
assert.ok(devPortsClean(saved, a).v3_probe);
for (const b of [{ ...a, v3Parts: {} }, { ...a, v3Box: { tempKind: 'none' } }]) {
  assert.ok(!deviceList(b).some(x => x.id === 'v3_probe'), 'no probe row');
  assert.equal(devPortsClean(saved, b).v3_probe, undefined, 'the saved probe is removed');
}
// the strip's step saves the answers first, as Next ▶ does
assert.match(app, /title: 'Go to this step', onclick: \(\) => \{ persist\(\); if \(s === 'Help Language' && q\?\.step/);
console.log('partsreseed ok');
