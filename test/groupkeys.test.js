// Rule 1.12a: a Schema, Profile or Template saved before gets `grouped` for `bundled` and grp1_ for bndl1_, once (lib/groupkeys.js)
import assert from 'node:assert/strict';
import { groupKeys, catchUpGroupKeys, newName } from '../lib/groupkeys.js';

const c = { graphics: [{ id: 'v1', name: 'BK', bundled: true }, { id: 'i1', name: 'bndl1_Tee_BK', attachTo: 'v1' }],
  buildDraft: { graphics: [{ bundled: false, buildFrom: { bundled: true } }] }, ports: [{ bundleName: 'bndl2_Elbow_HLT' }], list: ['bndl3_X'] };
assert.ok(groupKeys(c) >= 6);
assert.equal(c.graphics[0].grouped, true); assert.ok(!('bundled' in c.graphics[0]));
assert.equal(c.graphics[1].name, 'grp1_Tee_BK');
assert.equal(c.buildDraft.graphics[0].grouped, false); assert.equal(c.buildDraft.graphics[0].buildFrom.grouped, true);
assert.equal(c.ports[0].bundleName, 'grp2_Elbow_HLT'); assert.equal(c.list[0], 'grp3_X');
assert.equal(groupKeys(c), 0, 'once only');
assert.equal(newName('set bndl1_Tee_BK.x = 1'), 'set grp1_Tee_BK.x = 1');

let wrote = 0; const texts = { A: 'x = bndl1_Tee_BK.open', B: 'nothing' }, out = {};
const r = catchUpGroupKeys({ config: { graphics: [{ bundled: true }] }, writeConfig: () => wrote++ }, { names: () => Object.keys(texts), read: n => texts[n], write: (n, t) => { out[n] = t; } });
assert.deepEqual(r, ['Schema', 'A']); assert.equal(wrote, 1); assert.equal(out.A, 'x = grp1_Tee_BK.open'); assert.ok(!('B' in out));
console.log('groupkeys ok');
