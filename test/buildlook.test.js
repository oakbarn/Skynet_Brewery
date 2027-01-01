// The Build Tab drawing of Save and Build all (OakBarn Brewery, 2026-12-21, his Build Tab markup): the Manifold Grid's Manual Valves look
// like Ball Valves, the Setup Interview grid's Build Tab is sized to what it placed (not 5000 px wide), the Burner Lit Alarms go on their
// vessels and a hand gas burner is a Burner picture under its vessel.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const grid = app.slice(app.indexOf('function gridBuild('), app.indexOf('function joinOpen(t)'));
assert.equal((grid.match(/fitting: 'manualValve', workspace: ws, w, h: w, color: '#8a8f96', confirmation: true, image: MF_MANUAL_PIC,/g) || []).length, 2, 'both grid Manual Valves get the Manual Ball Valve picture');
assert.ok(!/fitting: 'manualValve', workspace: ws, w, h: w, color: '#8a8f96', confirmation: true, label:/.test(grid), 'no grid Manual Valve is left with the plain drawn valve');
assert.match(grid, /placing = !P\.runs\.length; if \(bt && !placing\)/, 'a grid that only places does not grow the Tab by whole grid steps');
assert.match(grid, /if \(bt && placing\) \{ const b = itemsBox\(/, 'a placing grid sizes the Tab to what is on it');
assert.match(grid, /rowsUsed\.indexOf\(n\.r\)\) \* MG_PLACE_ROW/, 'rows left empty on the grid take no room');
assert.match(app, /const MANUAL_BURNER_HEATS = \['gasburner', 'turkeyfryer', 'gasstove'\]/, 'the gas heats drawn as a Burner');
assert.match(app, /manualCtl\(tg, [^\n]*MANUAL_BURNER_HEATS\.includes\(heat\), STOVE_PICS\[heat\] \|\| null\)/, 'a hand gas heat is built as a Burner (a Stove Top as its own stove picture, 2027-01-01)');
assert.match(app, /function litAlarmSpot\(g, ws, side\)/, 'the Burner Lit Alarm has its spot on its vessel');
console.log('buildlook tests passed');
// the Tangential Inlet's Elbow with ... Manual valve: the Outlet's look, right on its IP (Fritz picked Change the Rule, 2026-12-21)
assert.match(app, /const TANG_ELBOW_AS = \{ elbowMball: 'mballElbow', elbowBfly: 'bflyElbow' \};/, 'Elbow with ... on a Tangential is the front Elbow valve');
assert.match(app, /const fit = k === 'tangential' \? TANG_ELBOW_AS\[f0\] \|\| f0 : f0;/, 'the build uses it on the Tangential Inlet only');
console.log('buildlook tangential tests passed');
