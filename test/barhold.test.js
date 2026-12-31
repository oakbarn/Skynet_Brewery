// A double-click on a Tab item lands where its first click did: picking an item must not move the Tab before the second click
// (Rule 2.9). Fails if the Edit layout bar may change height, and the Tab move, in between.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeBarHold, BAR_HOLD_MS } from '../public/barhold.js';
const fakeTimers = () => { const q = new Map(); let n = 0; return { q, setTimeout: (f, ms) => (q.set(++n, { f, ms }), n), clearTimeout: id => q.delete(id), run: () => { const all = [...q.values()]; q.clear(); all.forEach(x => x.f()); } }; };
const fakeBar = h => ({ offsetHeight: h, style: {} });
test('the bar holds its height from the press, through a pick that adds a row, until the hold ends', () => {
  const eb = fakeBar(260), tm = fakeTimers(); let fits = 0;
  const hold = makeBarHold({ bar: () => eb, editing: () => true, refit: () => fits++, timers: tm });
  assert.equal(hold(), true);
  assert.equal(eb.style.height, '260px'); assert.equal(eb.style.overflow, 'hidden');
  eb.offsetHeight = 291;                    // the pick shows the turn buttons: row 3 wants a second line
  hold();                                   // the second click of the double-click
  assert.equal(eb.style.height, '260px', 'still the height it had at the first press');
  assert.equal(tm.q.size, 1, 'one hold, started again by the second press');
  assert.equal([...tm.q.values()][0].ms, BAR_HOLD_MS);
  tm.run();
  assert.equal(eb.style.height, ''); assert.equal(eb.style.overflow, ''); assert.equal(fits, 1, 'the Tab is fitted to the real bar once');
});
test('nothing is held outside Edit layout', () => {
  const eb = fakeBar(100), tm = fakeTimers();
  assert.equal(makeBarHold({ bar: () => eb, editing: () => false, refit: () => {}, timers: tm })(), false);
  assert.equal(eb.style.height, undefined); assert.equal(tm.q.size, 0);
});
test('the hold is longer than the time between the two clicks of a double-click', () => assert.ok(BAR_HOLD_MS >= 500));
test('app.js holds the bar on every left press on the Tab, before the press is handled', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(/import \{ makeBarHold \} from '\.\/barhold\.js';/.test(app));
  assert.ok(/const holdEditBar = makeBarHold\(\{ bar: \(\) => \$\('#editBar'\), editing: \(\) => editing, refit: \(\) => fitZoom\(\) \}\);/.test(app));
  assert.ok(/document\.addEventListener\('pointerdown', ev => \{ if \(ev\.button === 0 && ev\.target\.closest\?\.\('#ws'\)\) holdEditBar\(\); \}, true\);/.test(app));
});
