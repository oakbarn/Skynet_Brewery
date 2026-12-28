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
// a Flow Meter place with no meter built in it: one solid pipe at the end of Save and Build all, so the upper pipe still flows
{
  const src = app.slice(app.indexOf('function closeFlowPlaces'), app.indexOf('function meterFitsIntoPipes'));
  const T = new Function(`let draft = { graphics: [] }; let n = 0; const ipCenter = g => [g.x + 15, g.y + 15]; const clone = o => JSON.parse(JSON.stringify(o));
    const newId = () => 'n' + (++n); const giveName = g => { g.name = 'Pipe_new'; };
    ${src} return { closeFlowPlaces, get draft() { return draft; } };`)();
  const A = { id: 'A', kind: 'ip', fitting: 'coupling', flowPlace: 'sparge', workspace: 'B', x: 85, y: 85 }, B = { id: 'B', kind: 'ip', fitting: 'coupling', flowPlace: 'sparge', workspace: 'B', x: 145, y: 85 };
  const pa = { id: 'pa', kind: 'pipe', workspace: 'B', points: [[0, 100], [100, 100]], from: 'tee1', to: 'A', size: '1.5' }, pb = { id: 'pb', kind: 'pipe', workspace: 'B', points: [[160, 100], [300, 100]], from: 'B', to: 'tee2' };
  const lone = { id: 'C', kind: 'ip', fitting: 'coupling', flowPlace: 'wort', workspace: 'B', x: 0, y: 0 };      // its partner already taken by a meter
  T.draft.graphics.push(A, B, pa, pb, lone); T.closeFlowPlaces();
  const g = T.draft.graphics; assert.ok(!g.includes(A) && !g.includes(B) && !g.includes(pa) && !g.includes(pb), 'the open ends and their two pipes are gone');
  const one = g.find(p => p.kind === 'pipe'); assert.deepEqual([one.from, one.to, one.points, one.straight, one.size], ['tee1', 'tee2', [[0, 100], [300, 100]], true, '1.5'], 'one straight pipe from fitting to fitting');
  assert.ok(g.includes(lone), 'a place with one end left (its meter put in) is not touched');
  assert.match(app, /meterFitsIntoPipes\(draft\.graphics\.filter\(x => !was0\.has\(x\.id\) && isMeterFit\(x\)\)\);[^\n]*\n  closeFlowPlaces\(\);/, 'after the meters went in');
}
