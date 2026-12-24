// The Manifold Grid (OakBarn Brewery, 2026-12-13): circles with codes joined by lines, Skynet works out the Tees, Elbows and pipes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mgNew, mgAddNode, mgAddLine, mgDelNode, mgDelLine, mgProblems, mgPlan, mgSvg, mgRoute, MG_CODES } from '../public/manifoldgrid.js';

test('the codes Fritz asked for are there, RIMS too', () => {
  for (const c of ['EV', 'MV', 'P', 'HLT', 'MT', 'BK', 'FV', 'CV', 'HB', 'CH', 'RIMS', 'J']) assert.ok(MG_CODES.some(([k]) => k === c), c);
});
test('circles: one per point; lines: not twice, not more than a circle takes', () => {
  const m = mgNew(); const a = mgAddNode(m, 'HLT', 1, 1), b = mgAddNode(m, 'EV', 1, 4), hb = mgAddNode(m, 'HB', 6, 4);
  assert.ok(mgAddNode(m, 'MV', 1, 1).error);
  assert.ok(mgAddLine(m, a.id, b.id).id); assert.ok(mgAddLine(m, a.id, b.id).error);
  assert.ok(mgAddLine(m, hb.id, b.id).id); const j = mgAddNode(m, 'J', 6, 8);
  assert.ok(mgAddLine(m, hb.id, j.id).error, 'a Hose Bib takes one line');
});
test('deleting a circle takes its lines; a line can be deleted alone', () => {
  const m = mgNew(); const a = mgAddNode(m, 'J', 0, 0), b = mgAddNode(m, 'J', 3, 0), c = mgAddNode(m, 'J', 3, 3);
  const l1 = mgAddLine(m, a.id, b.id); mgAddLine(m, b.id, c.id);
  mgDelLine(m, l1.id); assert.equal(m.lines.length, 1);
  mgDelNode(m, b.id); assert.equal(m.lines.length, 0); assert.equal(m.nodes.length, 2);
});
test('a line not on one row or column turns once (an Elbow)', () => {
  const m = mgNew(); const a = mgAddNode(m, 'BK', 0, 0), b = mgAddNode(m, 'J', 4, 3);
  const l = mgAddLine(m, a.id, b.id); assert.deepEqual(mgRoute(m, l), [[0, 0], [4, 0], [4, 3]]);
  const P = mgPlan(m); assert.equal(P.points.find(p => p.key === '4,0').what, 'elbow');
});
test('three lines on a Joint = a Tee, four = a Cross; a valve on a straight line is cut into the pipe', () => {
  const m = mgNew(); const j = mgAddNode(m, 'J', 5, 5);
  const ends = [[5, 1, 'HLT'], [1, 5, 'MT'], [9, 5, 'BK']].map(([c, r, k]) => mgAddNode(m, k, c, r));
  const ev = mgAddNode(m, 'EV', 5, 3);
  mgAddLine(m, ends[0].id, ev.id); mgAddLine(m, ev.id, j.id); mgAddLine(m, ends[1].id, j.id); mgAddLine(m, ends[2].id, j.id);
  let P = mgPlan(m); assert.equal(P.points.find(p => p.key === '5,5').what, 'tee');
  assert.equal(P.points.find(p => p.key === '5,3').what, 'item');
  const run = P.runs.find(r => r.through.includes('5,3')); assert.ok(run, 'the valve is on the run from the HLT to the Tee');
  assert.equal(P.runs.length, 3);
  const p = mgAddNode(m, 'P', 5, 8); mgAddLine(m, j.id, p.id);
  P = mgPlan(m); assert.equal(P.points.find(q => q.key === '5,5').what, 'cross');
  assert.deepEqual(mgProblems(m), []);
});
test('a Check Valve on a Pipe turn and a lonely circle are problems', () => {
  const m = mgNew(); const a = mgAddNode(m, 'J', 0, 0), v = mgAddNode(m, 'CV', 3, 0), b = mgAddNode(m, 'J', 3, 3); mgAddNode(m, 'FV', 8, 8); mgAddNode(m, 'P', 8, 5);
  mgAddLine(m, a.id, v.id); mgAddLine(m, v.id, b.id);
  const pr = mgProblems(m).join(' ');
  // a vessel placeholder with no line is fine (2026-12-14); any other lonely circle is a problem
  assert.match(pr, /CV sits where its Pipe turns a corner/); assert.match(pr, /P has no line/); assert.doesNotMatch(pr, /FV has no line/);
});
test('a valve on a Hose turn is fine; the circles with a problem are named and ringed red (2026-12-18)', () => {
  const m = mgNew(); const a = mgAddNode(m, 'J', 0, 0), v = mgAddNode(m, 'EV', 3, 0), b = mgAddNode(m, 'J', 3, 3); mgAddNode(m, 'P', 8, 5);
  m.hoseNext = true; mgAddLine(m, a.id, v.id); mgAddLine(m, v.id, b.id);
  const bad = new Set(), pr = mgProblems(m, bad).join(' ');
  assert.doesNotMatch(pr, /turns a corner/); assert.ok(!bad.has(v.id)); assert.ok(bad.has(m.nodes.find(n => n.code === 'P').id));
  assert.equal(mgPlan(m).points.find(q => q.key === '3,0').what, 'itemEnd');      // between two Hoses: on its point
  // a Pipe turn: an Elbow at the turn, the valve half way along the longest straight Pipe (2026-12-18: "put in an elbow ... like the build tab")
  m.lines[0].hose = false; m.lines[1].hose = false; assert.doesNotMatch(mgProblems(m).join(' '), /turns a corner/);
  const q = mgPlan(m, { cell: 150 }).points.find(q => q.key === '3,0'); assert.equal(q.what, 'elbowItem');
  assert.deepEqual(q.vAt, [450 - 1.5 * 150, 0]); assert.equal(q.vLevel, true);      // both runs 3 long: the first one (level)
  mgSetDir(m, v.id, 'V'); const q2 = mgPlan(m, { cell: 150 }).points.find(q => q.key === '3,0'); assert.deepEqual(q2.vAt, [450, 225]); assert.equal(q2.vLevel, false);
  assert.doesNotMatch(mgProblems(m).join(' '), /is set Vertical/);
  const bad2 = new Set(); mgProblems(m, bad2); assert.ok(!bad2.has(v.id));
  assert.match(mgSvg(m, { bad: bad2 }), /class="mgBad"/); assert.doesNotMatch(mgSvg(m), /class="mgBad"/);
});
test('the picture has every circle and line', () => {
  const m = mgNew(); const a = mgAddNode(m, 'EV', 0, 0), b = mgAddNode(m, 'MV', 2, 0); mgAddLine(m, a.id, b.id);
  const s = mgSvg(m); assert.match(s, /data-node="1"/); assert.match(s, />EV</); assert.match(s, /data-line="3"/);
  assert.match(s, /<g class="mgSpot" data-c="0" data-r="0"><rect x="6" y="6" width="48" height="48" fill="transparent"\/>/, "a grey dot is clicked anywhere in its square");
});
import { mgToFile, mgFromFile } from '../public/manifoldgrid.js';
test('the file: written and read back the same; an outside AI\'s ```json fence and small mistakes are handled', () => {
  const m = mgNew(); const a = mgAddNode(m, 'HLT', 2, 0), e = mgAddNode(m, 'EV', 2, 3), j = mgAddNode(m, 'J', 2, 6), p = mgAddNode(m, 'P', 6, 6);
  mgAddLine(m, a.id, e.id); mgAddLine(m, e.id, j.id); mgAddLine(m, j.id, p.id);
  const f = mgToFile(m); assert.equal(f.skynetManifoldGrid, 1); assert.equal(f.circles.length, 4); assert.deepEqual(f.lines[0], ['HLT1', 'EV1']);
  const back = mgFromFile('```json\n' + JSON.stringify(f) + '\n```');
  assert.deepEqual(back.problems, []); assert.equal(back.m.nodes.length, 4); assert.equal(back.m.lines.length, 3);
  const bad = mgFromFile({ circles: [{ name: 'A', code: 'ev', col: 1, row: 1 }, { name: 'A', code: 'MV', col: 2, row: 1 }, { name: 'B', code: 'XX', col: 3, row: 1 }], lines: [['A', 'C']] });
  assert.equal(bad.m.nodes[0].code, 'EV'); assert.equal(bad.problems.length, 3);
  assert.match(mgFromFile('hello').problems[0], /not JSON/);
});
import { mgSetDir } from '../public/manifoldgrid.js';
test('a valve set H or V: its turning line leaves it that way, a line the other way is a problem, kept in the file', () => {
  const m = mgNew(); const v = mgAddNode(m, 'EV', 2, 2), j = mgAddNode(m, 'J', 6, 6);
  mgSetDir(m, v.id, 'V'); const l = mgAddLine(m, v.id, j.id);
  assert.deepEqual(mgRoute(m, l), [[2, 2], [2, 6], [6, 6]], 'down from the valve first');
  assert.deepEqual(mgProblems(m).filter(t => /set/.test(t)), []);
  mgSetDir(m, v.id, 'H'); assert.match(mgProblems(m).join(' '), /EV is set Horizontal but its Pipe runs up and down/);
  const f = mgToFile(m); assert.equal(f.circles[0].dir, 'H'); assert.equal(mgFromFile(f).m.nodes[0].dir, 'H');
  mgSetDir(m, j.id, 'H'); assert.equal(m.nodes[1].dir, undefined, 'only a valve takes H or V');
});

test('the import fills the grid and the Ports pop-up (Rule 5.48)', async () => {
  const fs = await import('node:fs');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /'📥 From the import'/, 'the grid has a From the import button');
  assert.match(app, /gridPortsDlg\(ports, start\)/, 'the Build Tab path passes the starting Ports');
  assert.match(app, /gridPortsDlg\(gridAfter\.ports, gridAfter\.start\)/, 'the Setup Interview path too');
  assert.match(app, /if \(n\.port\) out\.start\.set\(it\.name, n\.port\)/, 'a valve keeps its circle\'s Port');
  assert.match(app, /if \(n\.port\) out\.start\.set\(e\.name, n\.port\)/, 'a pump too');
  assert.match(app, /if \(p\.close\) e\.dualThrowChannel = p\.close/, 'a Dual Throw valve gets its second Port');
});

import { mgPicOf, MG_PALETTE } from '../public/manifoldgrid.js';
test('his picture row, Tee and Elbow pictures turned to their lines, and Hose lines (2026-12-14)', () => {
  assert.deepEqual(MG_PALETTE.map(t => t.code + (t.dir || '')), ['EVV', 'EVH', 'MVV', 'MVH', 'HB', 'P', 'RIMS', 'FM', 'TP', 'T', 'E']);
  const m = mgNew(); const l = mgAddNode(m, 'MV', 0, 2), t = mgAddNode(m, 'T', 3, 2), r = mgAddNode(m, 'MV', 6, 2), d = mgAddNode(m, 'E', 3, 5), e = mgAddNode(m, 'HB', 6, 5);
  mgAddLine(m, l.id, t.id); mgAddLine(m, t.id, r.id);
  assert.match(mgProblems(m).join(' '), /Tee has two lines/);
  assert.equal(mgPicOf(t, m).rot, 0);                     // run left and right: branch up
  mgAddLine(m, t.id, d.id); assert.equal(mgPicOf(t, m).rot, 180);      // a line from below: the branch turns down
  m.hoseNext = true; const h = mgAddLine(m, d.id, e.id); assert.equal(h.hose, true);
  assert.equal(mgPicOf(d, m).rot, 270);                   // the Elbow goes up and right
  assert.deepEqual(mgProblems(m), []);
  const back = mgFromFile(mgToFile(m)).m; assert.equal(back.lines.filter(x => x.hose).length, 1);
  assert.ok(mgPlan(m).runs.some(x => x.hose));
  assert.match(mgPicOf({ code: 'FM' }).src, /Fitting_Flow_Meter/);
});
test('Use this is never greyed and the grid is part of the Interview page chain (2026-12-18)', async () => {
  const fs = await import('node:fs');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /bld\.disabled = !!pr\.length/);            // greyed Use this did nothing when clicked
  assert.match(app, /bluePopup\(`\$\{build \? 'Not built' : 'Not used'\} yet: /);      // a click with a problem left says what it is, until ✔ Acknowledge (2026-12-18)
  assert.match(app, /showBad = true; draw\(\);/);                       // and rings the circles red
  assert.match(app, /const toGrid = n !== at && qs\[n\]\?\.id === 'mfPick' && a\.mfPick === 'own'/);      // Next or Back onto it opens the grid
  assert.match(app, /if \(r && r !== 'vessel'\) \{ const j = shownQuestions\(a, ctx\)\.findIndex\(x => x\.id === 'mfPick'\)/);      // Use this goes on
});

// ---- Filled from the answers, and Elbows and Tees shown on the grid (OakBarn Brewery, 2026-12-19)
import { mgPrefill, mgVesselCols, mgFitTurns, mgBare, mgNodeAt as nodeAt } from '../public/manifoldgrid.js';
test('a classic 3 vessel brewery is laid out like his picture', () => {
  const m = mgPrefill({ vessels: [{ code: 'HLT', label: 'HLT' }, { code: 'MT', label: 'Mash Tun' }, { code: 'BK', label: 'Boil Kettle' }], manual: 4, pumps: [{ label: 'Pump 1' }, { label: 'Pump 2' }] });
  assert.deepEqual(mgVesselCols(3), [3, 13, 28]);
  assert.equal(nodeAt(m, 3, 0).code, 'HLT'); assert.equal(nodeAt(m, 13, 0).label, 'Mash Tun'); assert.equal(nodeAt(m, 28, 0).code, 'BK');
  for (const c of [1, 3, 11, 13]) { const v = nodeAt(m, c, 3); assert.equal(v?.code, 'MV', `MV at ${c}`); assert.equal(v.dir, 'V'); }
  assert.equal(nodeAt(m, 0, 10).code, 'P'); assert.equal(nodeAt(m, 10, 10).label, 'Pump 2');
  assert.equal(m.lines.length, 0); assert.ok(!mgBare(m));
});
test('imported motorized valves go under their own vessel; the rest fill in from the left', () => {
  const m = mgPrefill({ vessels: [{ code: 'HLT' }, { code: 'MT' }, { code: 'BK' }], manual: 0,
    motor: [{ label: 'BK Out', vessel: 2, port: { iface: 'VG', port: '30' } }, { label: 'BK In', vessel: 2 }, { label: 'x' }] });
  assert.equal(nodeAt(m, 26, 3).label, 'BK Out'); assert.deepEqual(nodeAt(m, 26, 3).port, { iface: 'VG', port: '30' });
  assert.equal(nodeAt(m, 28, 3).label, 'BK In'); assert.equal(nodeAt(m, 1, 3).label, 'x');
});
test('more vessels spread across the grid, every circle on the grid', () => {
  for (let n = 1; n <= 8; n++) {
    const m = mgPrefill({ vessels: Array.from({ length: n }, () => ({ code: 'BK' })), manual: 2 * n + 3, motor: Array.from({ length: n }, () => ({})), pumps: Array.from({ length: n + 1 }, () => ({})) });
    assert.equal(m.nodes.length, n + 2 * n + 3 + n + n + 1, `${n} vessels`);
  }
});
test('a Pipe that turns gets an Elbow; three Pipes on a Joint show a Tee; a Hose gets none', () => {
  const m = mgNew(); const a = mgAddNode(m, 'BK', 0, 0), b = mgAddNode(m, 'MV', 4, 3);
  mgAddLine(m, a.id, b.id); assert.ok(mgFitTurns(m));
  const e = nodeAt(m, 4, 0); assert.equal(e.code, 'E'); assert.equal(m.lines.length, 2);
  const c = mgAddNode(m, 'HLT', 8, 0); assert.ok(mgAddLine(m, e.id, c.id).id, 'an Elbow Skynet put in takes a third line');
  mgFitTurns(m); assert.equal(nodeAt(m, 4, 0).code, 'T'); assert.deepEqual(mgProblems(m), []);
  const h = mgNew(); const x = mgAddNode(h, 'P', 0, 0), y = mgAddNode(h, 'MV', 4, 3); m.hoseNext = false;
  h.hoseNext = true; mgAddLine(h, x.id, y.id); assert.ok(!mgFitTurns(h)); assert.equal(h.nodes.length, 2);
});
test('an Elbow Skynet put in goes again when its Pipes run straight', () => {
  const m = mgNew(); const a = mgAddNode(m, 'BK', 0, 0), b = mgAddNode(m, 'MV', 4, 3);
  mgAddLine(m, a.id, b.id); mgFitTurns(m);
  const e = nodeAt(m, 4, 0); assert.equal(e?.code, 'E');
  // moved in line with the BK: a straight run, no Elbow
  b.c = 6; b.r = 0; mgFitTurns(m); assert.ok(!m.nodes.some(n => n.code === 'E')); assert.equal(m.lines.length, 1);
});
test('too many valves stay on the same row', () => {
  const m = mgPrefill({ vessels: [{ code: 'HLT' }, { code: 'MT' }, { code: 'BK' }], manual: 9, motor: Array.from({ length: 8 }, () => ({})) });
  assert.ok(m.nodes.filter(x => x.code === 'MV').every(x => x.r === 3)); assert.ok(m.nodes.filter(x => x.code === 'EV').every(x => x.r === 6));
});
// a picked circle goes to the other tab's grid (OakBarn Brewery, 2026-12-21: "able to move to different tab in same position, if conflict
// move Right or Left till open, shortest way")
test('a circle moves to the other grid at the same point, else the nearest free one on its row', async () => {
  const { mgMoveToGrid } = await import('../public/manifoldgrid.js');
  const hot = mgNew(), ferm = mgNew();
  const ev = mgAddNode(hot, 'EV', 4, 6); ev.label = 'Glycol'; ev.dir = 'V';
  const q = mgMoveToGrid(hot, ferm, ev.id);
  assert.deepEqual([q.code, q.c, q.r, q.label, q.dir], ['EV', 4, 6, 'Glycol', 'V']); assert.equal(hot.nodes.length, 0);
  // taken: one to the Left is nearer than the Right
  mgAddNode(ferm, 'MV', 10, 3); mgAddNode(ferm, 'MV', 11, 3); mgAddNode(ferm, 'MV', 12, 3); const mv = mgAddNode(hot, 'MV', 11, 3);
  assert.equal(mgMoveToGrid(hot, ferm, mv.id).c, 13);      // 12 and 10 taken: Right 13 and Left 9 both 2 away, Right first
  mgAddNode(ferm, 'P', 5, 10); mgAddNode(ferm, 'P', 6, 10); const p = mgAddNode(hot, 'P', 5, 10);
  assert.equal(mgMoveToGrid(hot, ferm, p.id).c, 4);      // Right is 2 away (7), Left 1 (4)
  const bk = mgAddNode(hot, 'BK', 3, 0); assert.ok(mgMoveToGrid(hot, ferm, bk.id).error, 'a vessel stays');
});
