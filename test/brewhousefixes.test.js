// Brew House fixes of 2026-12-28 (OakBarn Brewery markups after PR 1055)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
// 👁 Preview draws from the Build itself: its Labels and its own pictures (a Playwright Preview showed "Pump_1" and the burners as grey
// boxes before, "Pump 1" and the burner pictures after)
assert.match(app, /const shownName = \(e, v\) => editing \|\| previewing \? \(e\.label \|\| e\.name\)/);
assert.match(cut('function fillEl(n, e0) {', 'setRich(nm, shownName'), /const v = editing \|\| previewing \? \{ \.\.\.v0, image: e0\.backpath/);
// ➖ Red valves to pipes with no red-circled valve joins the valves with open (red) ends (a Playwright run: 3 Manifold valves let go and
// moved 6 px: all 6 ends joined again), and names what is still open
assert.match(cut('function redAllToPipes() {', '\n}\n'), /if \(!all\.length\) return valveEndsJoin\(\);/);
const vj = cut('function valveEndsJoin() {', '\n}\n');
assert.match(vj, /snapOpenEnd\(g\)/); assert.match(vj, /rejoinEnds\(new Set\(ends\.map\(e => e\.id\)\)\)/); assert.match(vj, /splitPipeFor\(g\)/);
assert.match(vj, /Still open \(red\)/);
// the fermentor leg with no Fermentor Tab to link to ends in a QD hose, never a Tab Link with no partner (an "Open end")
const pm = cut('function premadeLay(', '\n}\n');
assert.match(pm, /const fermTab = !!fermWs && fermWs !== ws && draft\.workspaces\.some\(w => w\.name === fermWs\);/);
assert.match(pm, /const linkEnd = c => \{ if \(plan\.fermQd \|\| !fermTab\) \{/);
console.log('brewhousefixes ok');
// back from 👁 Preview no join is let go while the vessel parts are put back to size (an Abenaki import build: Preview then Back to building
// lost the Mash Tun's Sparge Return valve and Elbow joins, 119 joins -> 115; 119 after)
assert.match(cut('function setPreview(on) {', '\n}\n'), /holdJoins = true; try \{ renderTabs\(\); renderWs\(\); \} finally \{ holdJoins = false; \}/);
assert.match(app, /if \(editing && draft && !drag && !holdJoins && !previewing\) dropLooseDirect\(draft\);/);
// every redraw clears the grey gauge places too (each redraw left the old ones behind: 6 grey boxes per gauge, the oldest one moved with it)
assert.match(app, /ws\.querySelectorAll\('\.el,\.gfx,\.flowHot,svg\.pipeL,\.gaugeSlot'\)\.forEach/);
console.log('brewhousefixes preview + gauge places ok');
