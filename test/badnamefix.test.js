// A bad name opens the field to change it, in one click (OakBarn Brewery, 2027-01-02, his picture of the red message 'The item name
// "1_Vessel" can't start with a number ...' on Save layout: "bring up the field where I can change it (one click rule)" and "that
// should have been mandatory in the Build Vessels dialogs"). Save layout opens the Name Change pop-up on a bad new name (with the fix as its
// Suggested Name), a vessel's Label may start with a number, and Skynet never makes 1_Vessel from it.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFix, elementNameError } from '../public/names.js';
import { answerError } from '../public/setupinterview.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const fnText = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i >= 0, name); let d = 0, j = app.indexOf('{', i);
  for (let k = j; k < app.length; k++) { if (app[k] === '{') d++; else if (app[k] === '}' && --d === 0) return app.slice(i, k + 1); } };

// the fix: the number goes to the end, and the fixed name passes the Brain's own check
for (const [bad, good] of [['1_Vessel', 'Vessel_1'], ['2 Mash Tun', 'Mash~Tun_2'], ['1_2_Vessel', 'Vessel_1_2'], ['BK_Vessel', 'BK_Vessel'], ['_x', '_x']]) {
  assert.equal(startFix(bad), good, bad); assert.equal(elementNameError(good, 'item'), '', good + ' is a good name'); }

// Save layout: a new bad name opens the Name Change pop-up at once; a name already saved, a Build Tab item and a Clone are left alone
const make = new Function('elementNameError', 'startFix', `let draft, S, wsName = '', sel = null; const asked = [];
  const renderTabs = () => {}, renderWs = () => {}, isDevice = () => false;
  let answer = null; const nameChange = async (n, o) => { asked.push({ n, ...o }); return typeof answer === 'function' ? answer(n, o) : answer; };
  async ${fnText('fixBadNames')}
  return { set: (d, s) => { draft = d; S = s; }, asked, set answer(a) { answer = a; }, get wsName() { return wsName; }, get sel() { return sel; }, fixBadNames };`);
const T = make(elementNameError, startFix);
const ves = { id: 'g1', kind: 'vessel', name: '1_Vessel', workspace: 'Brew House' }, old = { id: 'g2', kind: 'pipe', name: '9_Old', workspace: 'Brew House' };
const onBuild = { id: 'g3', kind: 'vessel', name: '3_Vessel', workspace: 'Build Tab' }, taken = { id: 'g4', kind: 'vessel', name: 'Vessel_1', workspace: 'Brew House' };
T.set({ workspaces: [{ name: 'Brew House' }, { name: 'Build Tab', build: true }], elements: [], graphics: [ves, old, onBuild, taken] }, { config: { elements: [], graphics: [old] } });
T.answer = null;
assert.equal(await T.fixBadNames(new Set([onBuild])), false, 'Cancel stops the Save');
assert.equal(T.asked.length, 1, 'only the new bad name is asked (the saved 9_Old and the Build Tab item are not)');
assert.equal(T.asked[0].n, '1_Vessel'); assert.match(T.asked[0].why, /can't start with a number/, 'the pop-up says what is wrong');
assert.equal(T.asked[0].suggest, 'Vessel_1_2', 'the Suggested Name is the fix, and never a name already used');
assert.equal(T.wsName, 'Brew House'); assert.deepEqual(T.sel, { kind: 'gfx', id: 'g1' }, 'its Tab is shown and the item picked');
assert.match(T.asked[0].check('2_Bad') || '', /number/, 'the pop-up checks the typed name'); assert.match(T.asked[0].check('Vessel_1') || '', /already used/);
assert.equal(T.asked[0].check('Kettle'), null);
T.answer = (n, o) => o.suggest;
assert.equal(await T.fixBadNames(new Set([onBuild])), true, 'a good name lets the Save go on');
assert.equal(ves.name, 'Vessel_1_2', 'the item takes the new name');
// saveLayout asks before it sends the layout to the Brain
const sl = app.slice(app.indexOf('const saveLayout = guard('), app.indexOf("$('#saveLayout').onclick"));
assert.ok(sl.indexOf('await fixBadNames(onB)') > 0 && sl.indexOf('await fixBadNames(onB)') < sl.indexOf("api('PUT', '/ui/layout'"), 'Save layout opens the pop-up before it saves');
assert.ok(app.includes("h('p', { class: 'nameErr', role: 'alert' }, why)"), 'the pop-up opens showing what is wrong');

// the Build a Vessel / Setup Interview Label may start with a number (OakBarn Brewery, 2027-01-02: "ok merge all ready" to allowing
// "2nd Kettle"): only a blank Label is refused; the Name Skynet makes from it is always a good one
const q = { lbl: 'v1Label' };
for (const ok of ['1', '2nd Kettle', 'HLT', 'Über Kettle']) assert.equal(answerError(q, '', { v1Label: ok }), null, ok);
assert.match(answerError(q, '', { v1Label: '' }) || '', /Type a Label/);
for (const l of ['1', '2nd Kettle', '#3']) { const n = startFix(l.replace(/\s+/g, '~').replace(/[^\w~]/g, '') + '_Vessel'); assert.equal(elementNameError(n, 'item'), '', `${l} -> ${n}`); }
// and Skynet itself never makes 1_Vessel from a Label
assert.ok(fnText('potBuild').includes("const base = startFix(plainLetters(String(w.label).trim())"), 'a vessel name from its Label goes through startFix');
console.log('badnamefix: ok');
