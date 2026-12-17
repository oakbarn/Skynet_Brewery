// Fix or Ignore in the red error pop-up (OakBarn Brewery, 2026-12-17: "The error message in a code should allow for the user to provide
// an immediate fix or ignore"; "And the fix should re run the code from the fix point including the fix"; Rule 10.14)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'efx')), dir = path.join(d, 'scripts'); fs.mkdirSync(dir);
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [{ name: 'gV_Done', type: 'gGlobal', kind: 'value', value: 0 }, { name: 'gV_Seen', type: 'gGlobal', kind: 'value', value: 0 }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const engine = new Engine(store, dir, { logNow() { } });
const run = async n => { await engine.running.get(n)?.done; await new Promise(r => setTimeout(r, 20)); };

// 1. stopped while running: the fixed line is saved and the Process runs from that line with the fix (variables kept)
engine.write('Brew', ['// Brew', 'new value X = 5', 'new value Y = NULL', '  X = Y + 1', 'gV_Done = X'].join('\n'));
engine.start('Brew'); await run('Brew');
assert.deepEqual(engine.errorStopList().map(e => [e.line, e.lineText]), [[4, 'X = Y + 1']]);
assert.throws(() => engine.fixErrorLine('Brew', 'X = Nope_Thing + 1'), /Not saved: line 4/, 'a fix that fails the Check is not saved');
assert.match(engine.read('Brew'), /\n {2}X = Y \+ 1\n/, 'the file is as it was');
assert.throws(() => engine.fixErrorLine('Brew', '   '), /Type the fixed line/);
assert.equal(engine.fixErrorLine('Brew', 'X = X + 1').ok, true); await run('Brew');
assert.equal(engine.read('Brew').split('\n')[3], '  X = X + 1', 'saved in place of line 4, its indent kept');
assert.equal(store.getProp('gV_Done', 'value'), 6, 'ran from line 4 with the fix, X still 5 from before');
assert.deepEqual(engine.errorStopList(), [], 'the pop-up goes');
assert.ok(fs.existsSync(path.join(dir, 'Brew.txt.bak')), 'the old Process is kept as .bak');

// 2. a Process that did not start (the Check found it) now gets the same pop-up
engine.write('Kind', ['gV_Seen = 1', 'gV_Done = "xyz"', 'gV_Seen = 2'].join('\n'));
assert.equal(engine.start('Kind').ok, false);
const st = engine.errorStopList();
assert.deepEqual(st.map(e => [e.process, e.line, e.notStarted]), [['Kind', 2, true]]);
assert.match(st[0].msg, /gV_Done is a Value gGlobal/);
// ▶ Start without line 2: it runs with that line left out
assert.equal(engine.resumeAfterError('Kind', { skip: true }).ok, true); await run('Kind');
assert.equal(store.getProp('gV_Seen', 'value'), 2);
assert.equal(store.getProp('gV_Done', 'value'), 6, 'line 2 was left out');
// ✔ Save and start: fixes the line, then starts it
store.setProp('gV_Seen', 'value', 0);
assert.equal(engine.start('Kind').ok, false);
assert.equal(engine.fixErrorLine('Kind', 'gV_Done = 42').ok, true); await run('Kind');
assert.equal(store.getProp('gV_Done', 'value'), 42); assert.equal(store.getProp('gV_Seen', 'value'), 2);
assert.deepEqual(engine.errorStopList(), []);
// 🔧 Try again: Checks again (still wrong: the pop-up comes back)
engine.write('Kind', 'gV_Done = "abc"\n');
engine.start('Kind'); assert.equal(engine.resumeAfterError('Kind').ok, false);
assert.deepEqual(engine.errorStopList().map(e => e.line), [1]);
// ⏭ Ignore this error in any Process: the same words no longer stop a start
assert.equal(engine.resumeAfterError('Kind', { ignore: true }).ok, true); await run('Kind');
assert.equal(engine.start('Kind').ok, true, 'Ignored: it starts with the line left out'); await run('Kind');
assert.equal(store.getProp('gV_Done', 'value'), 42);
// a line changed since it stopped is not overwritten
engine.write('Late', 'gV_Done = "q"\n'); engine.start('Late');
engine.write('Late', 'gV_Done = 7\n');
assert.throws(() => engine.fixErrorLine('Late', 'gV_Done = 8'), /was changed since it stopped/);
clearTimeout(store._persistTimer);
console.log('error fix line tests ok');
process.exit(0);
