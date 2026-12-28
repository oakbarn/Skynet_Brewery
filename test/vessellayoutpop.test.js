// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The vessel's parts Tick Boxes open the Vessel Layout pop-up (OakBarn Brewery, 2026-12-28, his 4.2 picture: "Click any of these and the
// Vessel Layout pops up"); no element drawn on a vessel not heated by one; readable names
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { vesselMatchSvg } from '../public/setupinterview.js';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.ok(app.includes('function setupPartRows(mrows, v, redraw, pop = null) {') && app.includes("const after = () => { redraw(); pop?.(); };"), 'a click redraws, then opens the pop-up');
assert.equal((app.match(/after\(\); \}/g) || []).length, 3, 'the Tick Box, the Sight Glass sides and the Where on the vessel? list all open it');
assert.ok(app.includes('body.append(...setupPartRows(mrows, v, () => { persist(); draw(); }, layout),'), 'on the vessel page (Interview and Build a Vessel)');
assert.ok(app.includes("if (v.element && a[q.id.replace(/Parts$/, 'Heat')] !== 'element') { delete v.element; persist(); }"), 'no element place left on a Gas Burner vessel');
assert.ok(!vesselMatchSvg({ probe: 'fmlc' }).includes('Heating Element'), 'nothing drawn that is not ticked');
assert.match(vesselMatchSvg({ probe: 'fmlc' }), /font-size="20"/, 'names large enough to read');
assert.ok(css.includes('.vesselLayout .vesselLayoutOne svg { height: 290px;') && css.includes('grid-template-columns: repeat(auto-fill, minmax(11.5em, 1fr))'), 'a set height; the whole place name in each list');
console.log('vessellayoutpop tests passed');
