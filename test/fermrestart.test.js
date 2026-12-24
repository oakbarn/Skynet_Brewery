// A Fermentor that was On comes back On after a Brain restart (Rule 6.31.3, its second exception; OakBarn Brewery, 2026-12-24: "I think
// your recomend A for a Fermentor restart is best for now"). Off stays Off, even with a power cut a second later; said once.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { keepFermOn, restoreFermOn, readFermOn } from '../lib/fermrestart.js';

const mk = () => {
  const els = { FV1: { name: 'FV1', type: 'fermentor', label: 'Fermentor 1' }, FV2: { name: 'FV2', type: 'fermentor' }, Pump: { name: 'Pump', type: 'digitalOut' } };
  const props = { FV1: { state: false, target: 66 }, FV2: { state: false, target: 50 }, Pump: { state: false } }, set = [];
  return { els, props, set, config: { schema: { name: 'Oak' } }, list: () => Object.values(els), get: n => els[n], getProp: (n, k) => props[n]?.[k], setProp: (n, k, v, s) => { props[n][k] = v; set.push([n, k, v, s]); } };
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fon-'));
let st = mk(), last = { s: null };
st.props.FV1.state = true; st.props.FV1.target = 68;
assert.ok(keepFermOn(dir, st, last)); assert.deepEqual(readFermOn(dir), { schema: 'Oak', on: { FV1: 68 } });
assert.equal(keepFermOn(dir, st, last), false, 'unchanged: not written again');
// the power fails: the Brain starts again with everything Off
st = mk();
const words = restoreFermOn(dir, st);
assert.equal(st.props.FV1.state, true); assert.equal(st.props.FV1.target, 68, 'at its last Setpoint');
assert.equal(st.props.FV2.state, false, 'one that was Off stays Off'); assert.equal(st.props.Pump.state, false, 'no other device comes back');
assert.equal(words, 'After the Brain restarted, this Fermentor was On, so it is On again: Fermentor 1 at 68.', 'said once');
// turned Off (by hand or Emergency Off), then the power fails a second later: it stays Off
last = { s: null }; st.props.FV1.state = false; keepFermOn(dir, st, last);
assert.deepEqual(readFermOn(dir).on, {}, 'Off is in the file at once');
st = mk(); assert.equal(restoreFermOn(dir, st), '', 'nothing to say'); assert.equal(st.props.FV1.state, false);
// a Fermentor removed since: nothing turned On
fs.writeFileSync(path.join(dir, 'ferm_on.json'), JSON.stringify({ schema: 'Oak', on: { Gone: 60 } })); st = mk(); assert.equal(restoreFermOn(dir, st), ''); assert.equal(st.set.length, 0);
// another Schema open now (a Schema switch since): nothing is turned On
fs.writeFileSync(path.join(dir, 'ferm_on.json'), JSON.stringify({ schema: 'Other', on: { FV1: 60 } })); st = mk(); assert.equal(restoreFermOn(dir, st), ''); assert.equal(st.props.FV1.state, false);
const srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.match(srv, /store\.get\(name\)\?\.type === 'fermentor'\) keepFermOn\(DATA, store, fermOnLast\)/, 'kept on every change');
assert.match(srv, /const w = restoreFermOn\(DATA, store\); if \(w\) \{ engine\.print\('system', w\); broadcast\('alert', \{ text: w \}\); \}/, 'said once, log and alert bar');
console.log('fermrestart ok');
