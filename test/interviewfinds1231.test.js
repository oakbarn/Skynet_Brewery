// Setup Interview test finds of 2026-12-31 (OakBarn Brewery testing PR1094 with his imported brewery): each fails if the fix is undone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

// 1. 4.2: "I changed the Element location but it did not change on the layout". On the joined vessel page the parts question copies the
// vessel's parts after the Heat question drew, so the element's Where on the vessel? wrote to a copy nobody kept: the Vessel Layout and the
// built vessel kept the old place. It writes to the vessel's parts as they are now, saves and redraws.
assert.ok(app.includes("onchange: e => { (a[pl.parts] = a[pl.parts] || {})[pl.part] = e.target.value; persist(); draw(); } }, ...ELEMENT_SPOT_GROUPS"), 'element place goes into the live parts');
assert.ok(!app.includes("onchange: e => { pv[pl.part] = e.target.value; }"), 'never into the stale copy');
console.log('interviewfinds1231 ok');
