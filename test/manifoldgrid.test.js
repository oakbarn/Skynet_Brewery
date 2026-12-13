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
test('a valve on a turn and a lonely circle are problems', () => {
  const m = mgNew(); const a = mgAddNode(m, 'J', 0, 0), v = mgAddNode(m, 'MV', 3, 0), b = mgAddNode(m, 'J', 3, 3); mgAddNode(m, 'FV', 8, 8);
  mgAddLine(m, a.id, v.id); mgAddLine(m, v.id, b.id);
  const pr = mgProblems(m).join(' ');
  assert.match(pr, /MV is on a turn/); assert.match(pr, /FV has no line/);
});
test('the picture has every circle and line', () => {
  const m = mgNew(); const a = mgAddNode(m, 'EV', 0, 0), b = mgAddNode(m, 'MV', 2, 0); mgAddLine(m, a.id, b.id);
  const s = mgSvg(m); assert.match(s, /data-node="1"/); assert.match(s, />EV</); assert.match(s, /data-line="3"/);
});
