// Manifold Sets (OakBarn Brewery, 2026-12-13, Rule 16.17): set_manifold "Name" runs the Set's valves in order; motorized ones by
// themselves, a Manual one with Wait for Done stops the chain; then ALWAYS one blue check (Is the manifold set correctly? Yes / Set it
// No) that lists every valve; the Isolation Valve is set last, after the check and after the flow starts
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { cleanSets, moveStep, findSet, twiceNamed, pickIso } from '../public/manifoldsets.js';

// the order number works like Layer Order: the row moves, the others close up
const st = ['a', 'b', 'c', 'd', 'e'];
assert.deepEqual(moveStep(st, 4, 2), ['a', 'e', 'b', 'c', 'd']);
assert.deepEqual(moveStep(st, 0, 3), ['b', 'c', 'a', 'd', 'e']);
assert.deepEqual(moveStep(st, 1, 99), ['a', 'c', 'd', 'e', 'b'], 'past the end: last');
assert.deepEqual(moveStep(st, 1, 0), ['b', 'a', 'c', 'd', 'e'], '0: first');
assert.equal(twiceNamed(cleanSets([{ name: 'A b' }, { name: 'a~B' }])), 'a~B');
assert.equal(findSet(cleanSets([{ name: 'HLT to Mash tun' }]), 'hlt_to_mash~tun').name, 'HLT to Mash tun');
assert.deepEqual(cleanSets([{ steps: [{ valve: ' V1 ', open: false, wait: 'yes' }] }])[0].steps[0], { valve: 'V1', open: false, wait: false, iso: false });
// one Isolation Valve per Set: the last one ticked
assert.deepEqual(pickIso([{ iso: true }, {}, {}], 2).map(x => x.iso), [false, false, true]);
assert.deepEqual(pickIso([{}, { iso: true }], 1).map(x => x.iso), [false, false], 'ticked again: off');
assert.deepEqual(cleanSets([{ steps: [{ valve: 'A', iso: true }, { valve: 'B', iso: true }] }])[0].steps.map(x => x.iso), [false, true], 'two saved: the last one');

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'msets'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ elements: [
  { name: 'M1', type: 'digitalOut', subtype: 'valve', label: 'To HLT' },
  { name: 'M2', type: 'digitalOut', subtype: 'valve', label: 'HLT out' },
  { name: 'H1', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'Hand 1' },
  { name: 'H2', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'Hand 2' },
  { name: 'H3', type: 'digitalOut', subtype: 'valve', valveType: 'manual', label: 'Hand 3' },
  { name: 'P1', type: 'digitalOut', subtype: 'pump', label: 'Pump' },
  { name: 'Done', type: 'gGlobal', kind: 'value' },
], manifoldSets: [
  { name: 'Mix', steps: [{ valve: 'M2', open: false }, { valve: 'H1', open: true, wait: true }, { valve: 'M1', open: true }, { valve: 'H2', open: true }, { valve: 'H3', open: false, wait: true }] },
  { name: 'All waited', steps: [{ valve: 'H1', open: false, wait: true }, { valve: 'M1', open: false }] },
  { name: 'Motor only', steps: [{ valve: 'M1', open: true }, { valve: 'M2', open: true }] },
  { name: 'Iso', steps: [{ valve: 'M2', open: true, iso: true }, { valve: 'M1', open: false }] },
  { name: 'Bad', steps: [{ valve: 'P1', open: true }] },
  { name: 'Canned', skynet: true, steps: [] },
  { name: 'Mine empty', steps: [] },
] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
store.setProp('H3', 'state', true);
store.setProp('M2', 'state', true);
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
const said = []; eng.print = (p, m) => said.push(m);
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 20 && !f(); i++) await new Promise(r => setTimeout(r, 20)); return f(); };

// Mix: M2 closes, H1 waits for its own Done, then M1 opens, H3 waits; H2 goes on the blue list, which lists every Manual valve
eng.write('mix', 'set_manifold "Mix"\nDone = 1\n');
eng.start('mix');
assert.ok(await until(() => eng.valveList().length === 1));
assert.equal(store.getProp('M2', 'state'), false, '1. motorized closes by itself');
assert.equal(eng.valveList()[0].name, 'H1', '2. a Manual valve with Wait for Done stops the chain');
assert.equal(store.getProp('M1', 'state'), false, 'the rest wait');
eng.pressDone('');
assert.ok(await until(() => eng.valveList()[0]?.name === 'H3'), '5. the next waited one');
assert.equal(store.getProp('M1', 'state'), true, '3. motorized after the Done');
assert.equal(store.getProp('H2', 'state'), false, '4. no own Done: not asked yet');
eng.pressDone('');
assert.ok(await until(() => eng.valveList()[0]?.good));
const blue = eng.valveList()[0];
assert.equal(eng.valveList().length, 1, 'ONE blue pop-up');
assert.match(blue.label, /Is the manifold "Mix" set correctly\? Set the valves marked by hand first\./);
// the Set's valves go with the check, so the pop-up opens away from them (2026-12-17: "Cannot see the manifold")
assert.deepEqual(blue.mani, ['M2', 'H1', 'M1', 'H2', 'H3']);
assert.deepEqual(blue.choices.map(c => c[1]), ['yes', 'no']);
for (const w of ['1. HLT out: Closed', '2. Hand 1: Open  ✋ by hand', '3. To HLT: Open', '4. Hand 2: Open  ✋ by hand', '5. Hand 3: Closed  ✋ by hand']) assert.ok(blue.label.includes(w), w);
eng.pressDone('');
assert.ok(await until(() => store.getProp('Done', 'value') === 1));
assert.equal(store.getProp('H2', 'state'), true, 'Done sets the listed Manual valve');
assert.equal(store.getProp('H3', 'state'), false);

// every Manual valve had its own Done: the check is still asked (always, before any flow), with no "by hand" line
eng.write('aw', 'set_manifold All~waited\nDone = 2\n');
eng.start('aw');
assert.ok(await until(() => eng.valveList().length === 1));
assert.ok(!eng.valveList()[0].good);
eng.pressDone('');
assert.ok(await until(() => eng.valveList()[0]?.good), 'the check');
assert.doesNotMatch(eng.valveList()[0].label, /marked by hand first/);
eng.pressDone('');
assert.ok(await until(() => store.getProp('Done', 'value') === 2));
assert.equal(store.getProp('M1', 'state'), false);

// motorized only: set by themselves, then the check; No: a second pop-up says to set them by hand and correct the Set or the
// Process, and its one button (Confirm Manually set: Manifold Ready) lets the flow go on
eng.write('mo', 'set_manifold "Motor only"\nDone = 3\n');
eng.start('mo');
assert.ok(await until(() => eng.valveList()[0]?.good));
assert.equal(store.getProp('M1', 'state') && store.getProp('M2', 'state'), true);
const chk = eng.valveList()[0];
eng.confirmValve(chk.name, 'no');
assert.ok(await until(() => eng.valveList()[0]?.choices?.[0]?.[1] === 'ready'), 'the second pop-up');
assert.match(eng.valveList()[0].label, /Set the manifold "Motor only" by hand, as listed:[\s\S]*correct the Manifold Set or the Process/);
assert.match(eng.valveList()[0].choices[0][0], /Confirm Manually set: Manifold Ready/);
assert.ok(said.some(m => /Motor only: answered No, set by hand\. Correct the Manifold Set or the Process/.test(m)), 'noted in the log');
assert.notEqual(store.getProp('Done', 'value'), 3, 'waits for the confirm');
assert.deepEqual(eng.valveList()[0].choices.map(c => c[1]), ['ready', 'fix']);
eng.confirmValve(eng.valveList()[0].name, 'ready');
assert.ok(await until(() => store.getProp('Done', 'value') === 3));

// No, then Fix the Set: a bar on top (free) with Open the Manifold Set; the Set is fixed and saved, Run it again runs the fixed Set and
// asks the check again
store.setProp('M1', 'state', false); store.setProp('M2', 'state', false);
eng.write('fx', 'set_manifold "Motor only"\nDone = 7\n'); eng.start('fx');
assert.ok(await until(() => eng.valveList()[0]?.good && /set correctly/.test(eng.valveList()[0].label)));
eng.confirmValve(eng.valveList()[0].name, 'no');
assert.ok(await until(() => eng.valveList()[0]?.choices?.some(c => c[1] === 'fix')));
eng.confirmValve(eng.valveList()[0].name, 'fix');
assert.ok(await until(() => eng.valveList()[0]?.fixSet === 'Motor only'), 'the Fix bar');
const fx = eng.valveList()[0];
assert.ok(fx.free, 'a bar, so the Set can be opened and saved'); assert.deepEqual(fx.choices.map(c => c[1]), ['rerun', 'ready']);
store.config.manifoldSets.find(m => m.name === 'Motor only').steps[1].open = false;      // fixed: M2 Close
eng.confirmValve(fx.name, 'rerun');
assert.ok(await until(() => said.some(m => /Motor only: run again/.test(m))));
assert.ok(await until(() => eng.valveList()[0]?.good && /set correctly/.test(eng.valveList()[0].label)), 'the check again');
assert.match(eng.valveList()[0].label, /2\. HLT out: Closed/, 'the fixed Set');
assert.equal(store.getProp('M2', 'state'), false);
assert.equal(eng.pressDone(''), '');
assert.ok(await until(() => store.getProp('Done', 'value') === 7));

// the Isolation Valve: listed with its tag, set only after the check (step 1 in the list, last in time)
store.setProp('M2', 'state', false); store.setProp('M1', 'state', true);
eng.write('iso', 'set_manifold "Iso"\nDone = 6\n'); eng.start('iso');
assert.ok(await until(() => eng.valveList()[0]?.good));
assert.match(eng.valveList()[0].label, /1\. HLT out: Open  \(Isolation Valve: after the flow starts\)/);
assert.equal(store.getProp('M1', 'state'), false, 'the others first');
assert.equal(store.getProp('M2', 'state'), false, 'the Isolation Valve waits for the check');
eng.pressDone('');
assert.ok(await until(() => store.getProp('Done', 'value') === 6));
assert.equal(store.getProp('M2', 'state'), true, 'then it opens');

// an empty Skynet Set: red pop-up with Done, then blue with Done; an empty User Set does nothing
eng.write('can', 'set_manifold "Canned"\nDone = 4\n'); eng.start('can');
assert.ok(await until(() => eng.valveList()[0]?.bad));
assert.match(eng.valveList()[0].label, /The manifold needs to be set: "Canned"/);
eng.pressDone('');
assert.ok(await until(() => eng.valveList()[0]?.good));
assert.match(eng.valveList()[0].label, /"Canned" is set/);
eng.pressDone('');
assert.ok(await until(() => store.getProp('Done', 'value') === 4));
eng.write('me', 'set_manifold "Mine empty"\nDone = 5\n'); eng.start('me');
assert.ok(await until(() => store.getProp('Done', 'value') === 5));

// a pump or an unknown Set: the Process stops with the reason
eng.write('bad', 'set_manifold "Bad"\n'); eng.start('bad');
assert.ok(await until(() => said.some(m => /P1 is not a valve/.test(m))), said.join('\n'));
eng.write('none', 'set_manifold "Nope"\n'); eng.start('none');
assert.ok(await until(() => said.some(m => /no Manifold Set named "Nope"/.test(m))));
eng.stopAll?.();

// a Schema saved before Manifold Sets (lib/manifoldcatchup.js): its Transfer rows get Skynet Sets once
{
  const { addManifoldSets } = await import('../lib/manifoldcatchup.js');
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'mscatch')), c2 = path.join(d2, 'c.json');
  fs.writeFileSync(c2, JSON.stringify({ elements: [
    { name: 'V1', type: 'digitalOut', subtype: 'valve' }, { name: 'V2', type: 'digitalOut', subtype: 'valve' }, { name: 'MV', type: 'digitalOut', subtype: 'valve', valveType: 'manual' },
    { name: 'P1', type: 'digitalOut', subtype: 'pump' }],
    transfers: [{ name: 'A to B', from: 'Tap Water', to: 'B', open: ['MV', 'V1', 'P1'], close: ['V2'] }, { name: 'Empty', open: [], close: [] }, { name: 'Picked', set: 'X', open: ['P1'], close: [] }],
    manifoldSets: [{ name: 'X', steps: [] }] }));
  const s2 = new Store(c2, path.join(d2, 'data')); s2.load();
  const r = addManifoldSets(s2);
  assert.deepEqual(r, { sets: ['A to B'], rows: ['A to B'] });
  const row = s2.config.transfers[0], set = s2.config.manifoldSets.find(m => m.name === 'A to B');
  assert.equal(row.set, 'A to B'); assert.deepEqual(row.open, ['P1'], 'the pump stays on the row'); assert.deepEqual(row.close, []);
  assert.ok(set.skynet); assert.deepEqual(set.steps.map(x => `${x.valve}:${x.open}`), ['V2:false', 'MV:true', 'V1:true'], 'Close first, then the valves in order');
  assert.equal(s2.config.transfers[1].set, undefined, 'a row with no valves gets none'); assert.equal(s2.config.transfers[2].set, 'X', 'a picked Set is kept');
  assert.ok(s2.config.manifoldSetsMade);
  s2.config.transfers[0].set = ''; assert.deepEqual(addManifoldSets(s2), { sets: [], rows: [] }, 'once: a row set back to None stays');
}
// the Isolation Valve catch-up: a Skynet Set a row picks gets its last motorized Open valve ticked, once; a hand valve last: none
{
  const { addManifoldIso } = await import('../lib/manifoldcatchup.js');
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'msiso')), c3 = path.join(d3, 'c.json');
  fs.writeFileSync(c3, JSON.stringify({ elements: [
    { name: 'V1', type: 'digitalOut', subtype: 'valve' }, { name: 'V2', type: 'digitalOut', subtype: 'valve' }, { name: 'MV', type: 'digitalOut', subtype: 'valve', valveType: 'manual' }],
    transfers: [{ name: 'A', set: 'A' }, { name: 'B', set: 'B' }, { name: 'U', set: 'U' }],
    manifoldSets: [{ name: 'A', skynet: true, steps: [{ valve: 'V1', open: true }, { valve: 'V2', open: false }] },
      { name: 'B', skynet: true, steps: [{ valve: 'V1', open: true }, { valve: 'MV', open: true }] },
      { name: 'U', steps: [{ valve: 'V1', open: true }] }, { name: 'Unused', skynet: true, steps: [{ valve: 'V2', open: true }] }] }));
  const s3 = new Store(c3, path.join(d3, 'data')); s3.load();
  assert.deepEqual(addManifoldIso(s3), ['A']);
  assert.equal(s3.config.manifoldSets[0].steps[0].iso, true, 'the last Open one');
  assert.ok(!s3.config.manifoldSets[1].steps.some(x => x.iso), 'a hand valve last: left for the brewer');
  assert.ok(!s3.config.manifoldSets[2].steps[0].iso, 'a User Set is never changed');
  assert.ok(s3.config.manifoldIsoMade);
  s3.config.manifoldSets[0].steps[0].iso = false; assert.deepEqual(addManifoldIso(s3), [], 'once');
}
console.log('manifoldsets ok');
process.exit(0);
