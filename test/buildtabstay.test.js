// After Save and Build all, every way out of the pop-ups ends on the 🔨 Build Tab (OakBarn Brewery, 2026-12-28: "the red Later and next
// Popup after the manifold did not land on the Build Tab. I had to click the Build tab upper left. It should land on the build tab").
// The cause: any reload of the Schema (load(): the firmware and Interface pop-ups, Save layout, a change sent by the Brain) put the first
// Tab back when the Tab shown was not a saved one, and the Build Tab never is. A Playwright check (build, then load()) showed Brew House
// before the fix and the Build Tab after it
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const ld = app.slice(app.indexOf('async function load() {'), app.indexOf('fillAddType();', app.indexOf('async function load() {')));
assert.match(ld, /const onBuild = \(editing \|\| buildSaving\) && draft\?\.workspaces\?\.some\(w => w\.build && w\.name === wsName\);/, 'the Build Tab shown is kept by load()');
assert.match(ld, /if \(!onBuild && \(!wsName \|\| !S\.config\.workspaces\.some\(w => w\.name === wsName\)\)\) wsName = S\.config\.workspaces\[0\]\?\.name;/, 'only then the first Tab');
assert.match(app, /editing = false; buildSaving = !!keepOpen; try \{ await load\(\); \} finally \{ buildSaving = false; \}/, 'Save layout with the Build kept open');
assert.match(app, /es\.addEventListener\('config', \(\) => \{ if \(!editing && !buildSaving\) load\(\)/, 'a change from the Brain while it saves waits');
const bb = app.slice(app.indexOf('async function buildBrewery(a, how) {'), app.indexOf('// Skynet\'s Pre-Made Manifold on the Build Tab'));
const fw = bb.indexOf('await firmwareAfterBuild()'), back = bb.indexOf("const b = editing && buildWs(); if (b && wsName !== b.name) { wsName = b.name;");
assert.ok(fw > 0 && back > fw, 'the build ends on the Build Tab, after the firmware pop-ups and Save layout');
console.log('buildtabstay ok');
