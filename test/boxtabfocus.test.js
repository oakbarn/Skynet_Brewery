// The vessel box: the Tab key goes the same way as Enter (OakBarn Brewery, 2026-12-13, his Vessel # 2 picture: "if a vessel has a sparge
// Arm those fields should get focus before the next button"; "Both should work the same"; "Except on Next or save type button. Tab changes
// focus only on a button")
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const at = app.indexOf('const chain = () => BOX_FOCUS.map(([x]) => x).filter(inOrder);');
assert.ok(at > 0, 'the focus order shown is one list');
const blk = app.slice(at, at + 1600);
assert.match(blk, /e\.key !== 'Tab'[^\n]*!BOX_FOCUS\.some\(\(\[x\]\) => x === k\)\) return;\n\s*if \(e\.shiftKey\) \{ if \(goBack\(k\)\) e\.preventDefault\(\); return; \}\n\s*e\.preventDefault\(\); keep\(\); goOn\(k\); \}\);/, 'Tab in a field of the order: as Enter; Shift+Tab back');
assert.match(blk, /vb\._boxFocus\(e\.shiftKey \? l\[l\.length - 1\] : l\[0\]\)/, 'Tab on Next ▶ only moves the focus, back to the first one');
assert.ok(!/next\.addEventListener\('keydown'[^\n]*'Enter'/.test(blk), 'Enter on Next ▶ still presses it');
const goOn = app.slice(app.indexOf('const goOn = k =>'), app.indexOf('const goOn = k =>') + 300);
assert.match(goOn, /setupProceed button\.primary/, 'after the last one: Next ▶');
const { BOX_FOCUS, boxShows } = await import('../public/setupinterview.js');
const keys = BOX_FOCUS.map(([k]) => k);
assert.ok(keys.indexOf('falseBottom') < keys.indexOf('spargeShut') && keys.indexOf('spargeShut') < keys.indexOf('spargeTee'), '3B, 11A, 11B');
const w = { sparge: 'right', outlet: 'bottom', tempKind: 'electronic' };
assert.ok(boxShows(w, 'spargeShut') && boxShows(w, 'spargeTee'), 'a Sparge Return puts 11A and 11B in the order');
console.log('Vessel box Tab focus ok');
