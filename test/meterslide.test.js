// A Flow Meter slid along its own pipes keeps its joins (OakBarn Brewery, 2026-12-28: "Moved the valve and the IP on the left no rejoin"),
// and its reading moves on its own (same day: "Flow meter display should be independent of the meter in placement, goes on the gauge
// level. Right now it is locked to the meter"). A Playwright run (Flow Meter cut into a straight pipe, 🔓 Unlock its IPs, slid 15, 30
// and 45 px both ways) lost both joins at 30 px before and kept both after; at 15 px its IPs were left behind before.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
// lineJoin, run on its own code: a meter 1190..1265 on a pipe line at y 515, the let-go ends at 1165 and 1240 (it slid 25 px right)
const src = cut('function lineJoin(it) {', '// ---- Grab pop-up');
const run = graphics => { const draft = { graphics }, ipc = { a: [1190, 515], b: [1265, 515] };
  const tcArms = () => ({ arms: [{ id: 'a', c: [...ipc.a], v: [-1, 0] }, { id: 'b', c: [...ipc.b], v: [1, 0] }] });
  const pipesOn = id => graphics.filter(p => p.kind === 'pipe' && (p.from === id || p.to === id));
  return new Function('draft', 'isBfit', 'tcArms', 'pipesOn', 'ownCoupling', 'joinIpType', src + '\nreturn lineJoin(draft.graphics[0]);')(draft, () => true, tcArms, pipesOn, () => null, () => {}); };
{ const m = { id: 'm', kind: 'vessel', workspace: 'B' }, L = { kind: 'pipe', workspace: 'B', straight: true, from: 'x', to: null, plainTo: true, points: [[1080, 515], [1165, 515]] },
    R = { kind: 'pipe', workspace: 'B', straight: true, from: null, plainFrom: true, to: 'y', points: [[1240, 515], [1355, 515]] };
  assert.equal(run([m, L, R]), 2, 'both open ends on its line join');
  assert.deepEqual([L.to, L.points[1], R.from, R.points[0]], ['a', [1190, 515], 'b', [1265, 515]], 'the left pipe longer, the right one shorter, both level');
  assert.ok(!L.plainTo && !R.plainFrom); }
{ const m = { id: 'm', kind: 'vessel', workspace: 'B' }, back = { kind: 'pipe', workspace: 'B', straight: true, from: null, plainFrom: true, to: 'y', points: [[1170, 515], [1300, 515]] };
  assert.equal(run([m, back]), 0, 'a pipe that runs back across the meter is not taken'); }
{ const m = { id: 'm', kind: 'vessel', workspace: 'B' }, off = { kind: 'pipe', workspace: 'B', straight: true, from: 'x', to: null, plainTo: true, points: [[1080, 560], [1165, 560]] };
  assert.equal(run([m, off]), 0, 'a pipe on another line is not taken'); }
assert.match(app, /rejoinLetGo\(drag\.item\) \+ lineJoin\(drag\.item\) \+ rejoinEnds\(ids\)/, 'on every drop, before the near-end rejoin');
// a short slide snaps back onto the open end: the fitting's own IPs come along
assert.match(cut('function snapOpenEnd(it) {', '\n}\n'), /for \(const g of \[it, \.\.\.\(it\.kind === 'vessel' \? draft\.graphics\.filter\(g => g\.kind === 'ip' && g\.attachTo === it\.id\) : \[\]\)\]\)/);
// the reading and its meter each move alone
assert.doesNotMatch(app, /drag\.pal\b/);
// Save and Build all: a Sight Glass (or other fitting) built on its vessel keeps no lone Start IP beside it (the stray
// "Start (vessel side) (TC 1.5)" red dot left of the Boil Kettle)
assert.match(app, /g\.kind === 'ip' && g\.port === 'start' && onV\.has\(g\.attachTo\) && !draft\.graphics\.some\(p => p\.kind === 'pipe' && \(p\.from === g\.id \|\| p\.to === g\.id\)\)/);
console.log('meterslide ok');
