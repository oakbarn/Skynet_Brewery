// No pipe under a Manifold valve (OakBarn Brewery, 2026-12-28: "I move these pipes from the older fermenter link: the smaller pipe was under
// the longer one"; the valve he then put on that pipe did not join). Valves put in their places before the rows moved together could be
// joined the wrong way round: the pipe from the fitting above on the valve's lower IP, the one below on its upper IP, each running on under
// the valve. A Playwright check of every sample build (3 vessels 1 to 3 pumps, Fermentor outlet, Tap Water) found 4 such pairs before, none after
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const src = app.slice(app.indexOf('function premadeUncross('), app.indexOf('// more than 3 vessels', app.indexOf('function premadeUncross(')));
const run = (graphics, ends) => { const draft = { graphics };
  new Function('draft', 'mvEnds', 'isMv', 'isTapMv', 'loose', src + '\npremadeUncross("B", new Set(), loose);')(draft, g => ends[g.id], g => g.fitting === 'manualValve', () => false, !!run.loose); return graphics; };
// a valve 663..738 under a Tee arm at 663, a pipe on down to 755: joined crossed, as the build left it
const v = { id: 'v', fitting: 'manualValve', workspace: 'B' }, ends = { v: [{ id: 'v:in', c: [0, 663] }, { id: 'v:out', c: [0, 738] }] };
const p1 = { id: 'p1', kind: 'pipe', workspace: 'B', from: 'tee', to: 'v:out', points: [[0, 663], [0, 738]] };
const p2 = { id: 'p2', kind: 'pipe', workspace: 'B', from: 'v:in', to: 'pump', points: [[0, 663], [0, 755]] };
run([v, p1, p2], ends);
assert.deepEqual([p1.to, p1.points], ['v:in', [[0, 663], [0, 663]]], 'the pipe from the Tee on the upper IP');
assert.deepEqual([p2.from, p2.points], ['v:out', [[0, 738], [0, 755]]], 'the pipe below on the lower IP');
// already right: nothing changes
const q1 = { id: 'q1', kind: 'pipe', workspace: 'B', from: 'tee', to: 'v:in', points: [[0, 600], [0, 663]] }, q2 = { id: 'q2', kind: 'pipe', workspace: 'B', from: 'v:out', to: 'x', points: [[0, 738], [0, 800]] };
run([v, q1, q2], ends); assert.equal(q1.to, 'v:in'); assert.equal(q2.from, 'v:out');
// called for each Skynet Manifold and again at the end of the build, after every move
assert.match(app, /premadeReturns\(vessels, plan, ws, info\);\n  premadeUncross\(ws, g0\);/);
assert.match(app, /for \(const w of new Set\(mine\.map\(x => x\.workspace\)\)\) premadeUncross\(w, old, true\);/);
// at the end of the build, a tap valve whose fittings' ends sit just inside it (722 and 805 around 740..815) is joined the right way round too
{ const t = { id: 't', fitting: 'manualValve', workspace: 'B' }, te = { t: [{ id: 't:in', c: [740, 565] }, { id: 't:out', c: [815, 565] }] };
  const a1 = { id: 'a1', kind: 'pipe', workspace: 'B', from: 'tee', to: 't:in', points: [[805, 565], [740, 565]] }, a2 = { id: 'a2', kind: 'pipe', workspace: 'B', from: 't:out', to: 'el', points: [[815, 565], [722, 565]] };
  run([t, a1, a2], te); assert.equal(a1.to, 't:in', 'while it is made: only a full cross');
  run.loose = true; run([t, a1, a2], te); run.loose = false; assert.equal(a1.to, 't:out'); assert.equal(a2.from, 't:in'); }
// a Playwright check of the joins (every pipe end on its IP) and overlaps on 11 sample builds: none off, none over another
console.log('pmuncross ok');
