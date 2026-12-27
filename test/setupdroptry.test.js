// Setup Interview 1.4, the Drop Down to try (OakBarn Brewery, 2026-12-27: "I clicked Cookie but the box kept Chocolate. It needs to be
// dynamic"): the list's rows were remade on every mouse move, so the row under the mouse was swapped away and the click was lost. The
// rows are now made once and only the highlight moves; a click on a flavor in the drawing beside it makes the same pick in the box.
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const i = app.indexOf('const tryDrop = () => {'); assert.ok(i > 0);
const src = app.slice(i, app.indexOf('\n      };', i));
assert.doesNotMatch(src, /replaceChildren/, 'the rows are never remade');
assert.match(src, /list\.append\(\.\.\.rows\)/);
assert.match(src, /const paint = \(\) => rows\.forEach/);
assert.match(src, /onmousedown: e => \{ e\.preventDefault\(\); pick\(i\); \}/);
assert.match(src, /wrap\.pickAt = pick/);
assert.match(app, /onclick: \(\) => tryBox\.pickAt\(i \+ 1\)/, 'the drawing picks in the box to try');
assert.match(app, /SETUP_DROP[\s\S]{0,40}|I am choosing Chocolate/);
console.log('setupdroptry: picks stick, drawing picks too');
