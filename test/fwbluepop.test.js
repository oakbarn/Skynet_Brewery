// The firmware pop-ups (Rule 6.52 changed, OakBarn Brewery, 2026-12-28): after Save and Build all a BLUE pop-up first ("I don't want the user to
// think he has committed yet"), BruControl or new-build words, Test in Simulation First focused, Change / Load Firmware Now top left and click
// only ("never have focus, user must click"); ONE red pop-up before any firmware is loaded, from every way in, Back Out, Change Nothing focused.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = app.slice(app.indexOf('function clickOnlyBtn('), app.indexOf('async function firmwareAfterBuild('));
assert.ok(fn.includes("tabindex: '-1'") && fn.includes("if (!e.isTrusted || e.detail === 0) { e.preventDefault(); return; }") && fn.includes("b.addEventListener('focus', () => b.blur());"), 'click only, never focused');
assert.ok(fn.includes("'You have not committed to anything yet.'") && fn.includes('Nothing in BruControl has changed') && fn.includes("bru ? 'Change Firmware Now' : 'Load Firmware Now'"), 'the blue words');
assert.ok(fn.includes("'setupPop blue fwBluePop'".slice(1, -1)) && fn.includes('sim.focus();'), 'blue; Test in Simulation First focused');
assert.ok(fn.includes("h('div', { class: 'bar' }, fw, h('span', { class: 'spacer' })"), 'the firmware button top left');
assert.ok(fn.includes("'Installing the Skynet Firmware will cause BruControl to stop working with these boards.'") && fn.includes('back.focus();') && fn.includes("clickOnlyBtn('Install the Skynet Firmware'"), 'the red one');
assert.ok(fn.includes("p.addEventListener('cancel', ev => { ev.preventDefault(); end(false); });"), 'Esc backs out');
const after = app.slice(app.indexOf('async function firmwareAfterBuild('), app.indexOf('// ---- ⚡ Load firmware'));
assert.ok(after.includes('if (await fwBluePop(fwFromBru())) await switchBoardsDialog();') && !after.includes("setupPop('red'"), 'blue first, no red after the build');
assert.ok(app.includes("if (!(await fwRedPop(todo.map(r => `${r.name} (${r.boardName})`)))) return;"), 'Switch every board: red before loading');
assert.ok(app.includes("if (!(await fwRedPop([`${BOARD_INFO[w.board]?.name ?? w.board} on ${w.port}`], false))) return;"), 'Load firmware: red before loading');
console.log('fwbluepop: ok');
