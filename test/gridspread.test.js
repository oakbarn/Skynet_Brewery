// The Build Tab's Manifold Grid build (2026-12-30, the manifold how-to video): the vessels stood bunched at the left while the
// manifold spread one wide step a grid column, so long pipes ran back across to them. Now only the used columns and rows take room
// and each vessel of the Build moves over its own line. These fail if it comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mgNew, mgAddNode, mgAddLine, mgPlan, mgSpread, MG } from '../public/manifoldgrid.js';

const classic = () => {      // HLT, MT and BK with an Outlet valve and a Return valve each, one pump (the video's manifold)
  const m = mgNew(), n = (c, x, y) => mgAddNode(m, c, x, y), L = (a, b) => mgAddLine(m, a.id, b.id);
  const v = [n('HLT', 3, 0), n('MT', 13, 0), n('BK', 28, 0)];
  const out = [3, 13, 28].map(c => n('MV', c, 3)), ret = [5, 15, 30].map(c => n('MV', c, 3));
  v.forEach((x, i) => { L(x, out[i]); L(x, ret[i]); });
  const s = [3, 13, 28].map(c => n('J', c, 6)), sp = n('J', 20, 6), pump = n('P', 20, 9), rp = n('J', 20, 11), r = [5, 15, 30].map(c => n('J', c, 11));
  out.forEach((x, i) => L(x, s[i])); L(s[0], s[1]); L(s[1], sp); L(sp, s[2]); L(sp, pump); L(pump, rp);
  ret.forEach((x, i) => L(x, r[i])); L(r[0], r[1]); L(r[1], rp); L(rp, r[2]);
  return m;
};
test('without xOf / yOf, mgPlan is one cell a step, as before', () => {
  const m = classic(), P = mgPlan(m, { cell: 150, x0: 600, y0: 400 });
  for (const p of P.points) assert.deepEqual(p.at, [600 + p.c * 150, 400 + p.r * 150], p.key);
});
test('only the used columns take room: the classic manifold is no longer 28 steps wide', () => {
  const m = classic(), P0 = mgPlan(m), sp = mgSpread(P0.points.map(p => p.c), P0.points.map(p => p.r), { step: 150, x0: 600, y0: 400 });
  const P = mgPlan(m, { xOf: sp.xOf, yOf: sp.yOf }), xs = P.points.map(p => p.at[0]);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 7 * 150, 'seven used columns, one step each');
  for (const p of P.points) for (const q of P.points) if (p.c < q.c) assert.ok(p.at[0] < q.at[0], 'left to right kept');
});
test('rows: a valve and the Tee under it keep two steps between them, never zero length pipe', () => {
  const sp = mgSpread([0], [0, 3, 6, 9, 11], { step: 150, y0: 0 });
  assert.deepEqual([0, 3, 6, 9, 11].map(sp.yOf), [0, 300, 600, 900, 1200]);
  assert.equal(mgSpread([0], [0, 1]).yOf(1), MG.build, 'a row right under is one step');
});
test('two vessels side by side never touch: wide ones push the next column right', () => {
  const sp = mgSpread([3, 5, 13], [0], { step: 150, x0: 0, widths: new Map([[3, 400], [13, 400]]), gap: 100 });
  assert.ok(sp.xOf(13) - sp.xOf(3) >= 500, 'half of each vessel plus the gap');
  assert.ok(sp.xOf(5) > sp.xOf(3) && sp.xOf(5) < sp.xOf(13));
});
test('a fraction of a column (a valve half way along a pipe) falls between its two columns', () => {
  const sp = mgSpread([0, 10], [0], { step: 150 });
  assert.equal(sp.xOf(5), 75);
});
test('the Build Tab only (not a Fermentor Tab, not the Setup Interview placing grid), and a vessel piped to something else stays', () => {
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(src, /spread = !!btab\?\.build && P0\.runs\.length > 0 \? gridSpread\(/);
  assert.match(src, /joined to something outside it: it stays/);
  assert.match(src, /if \(moved\.has\(g\) \|\| g\.locked\) continue;/);
});
